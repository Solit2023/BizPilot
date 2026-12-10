
"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  sale_price_minor: number;
  cost_price_minor: number;
  currency: string;
  quantity_on_hand: number;
};

type Business = {
  id: string;
  name: string;
  base_currency: string;
};

type Customer = {
  id: string;
  name: string;
};

type CartItem = {
  product_id: string;
  quantity: number;
  unit_price_minor: number;
};

type Sale = {
  id: string;
  sale_number: string;
  sold_at: string;
  currency: string;
  total_minor: number;
  amount_paid_minor: number;
  additional_paid_minor: number;
  payment_method: string;
};

export default function SalesPage() {
  const supabase = createClient();

  const [business, setBusiness] = useState<Business | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [collectedToday, setCollectedToday] = useState(0);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [customerId, setCustomerId] = useState("");
  const [discount, setDiscount] = useState("");
  const [tax, setTax] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");

  async function loadSalesData() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError("Please sign in to access Sales Management.");
      setLoading(false);
      return;
    }

    const { data: memberships, error: memberError } = await supabase
      .from("business_members")
      .select("business_id")
      .eq("user_id", user.id)
      .limit(1);

    if (memberError || !memberships?.length) {
      setError(memberError?.message || "No business workspace found.");
      setLoading(false);
      return;
    }

    const businessId = memberships[0].business_id;

    const { data: businessData, error: businessError } = await supabase
      .from("businesses")
      .select("id, name, base_currency")
      .eq("id", businessId)
      .single();

    if (businessError || !businessData) {
      setError(businessError?.message || "Could not load business.");
      setLoading(false);
      return;
    }

    setBusiness(businessData);

    const { data: productData, error: productError } = await supabase
      .from("products")
      .select(
        "id, name, sku, unit, sale_price_minor, cost_price_minor, currency, quantity_on_hand"
      )
      .eq("business_id", businessId)
      .eq("is_active", true)
      .order("name");

    if (productError) {
      setError(productError.message);
      setLoading(false);
      return;
    }

    const loadedProducts = (productData || []) as Product[];
    setProducts(loadedProducts);

    setSelectedProductId((current) =>
      current && loadedProducts.some((p) => p.id === current)
        ? current
        : loadedProducts[0]?.id || ""
    );

    const { data: customerData, error: customerError } = await supabase
      .from("customers")
      .select("id, name")
      .eq("business_id", businessId)
      .order("name");

    if (customerError) {
      setError(customerError.message);
    } else {
      setCustomers((customerData || []) as Customer[]);
    }

    const { data: salesData, error: salesError } = await supabase
      .from("sales")
      .select(
        "id, sale_number, sold_at, currency, total_minor, amount_paid_minor, payment_method"
      )
      .eq("business_id", businessId)
      .order("sold_at", { ascending: false })
      .limit(30);

    if (salesError) {
      setError((current) =>
        current
          ? `${current} Sales history: ${salesError.message}`
          : salesError.message
      );
        } else {
      const loadedSales = (salesData || []) as Sale[];

      const saleIds = loadedSales.map((sale) => sale.id);

      let paymentTotals: Record<string, number> = {};

      if (saleIds.length > 0) {
        const { data: payments, error: paymentsError } = await supabase
          .from("customer_payments")
          .select("sale_id, amount_minor")
          .eq("business_id", businessId)
          .in("sale_id", saleIds);

        if (paymentsError) {
          setError((current) =>
            current
              ? `${current} Payment history: ${paymentsError.message}`
              : paymentsError.message
          );
        } else {
          (payments || []).forEach((payment) => {
            paymentTotals[payment.sale_id] =
              (paymentTotals[payment.sale_id] || 0) +
              Number(payment.amount_minor);
          });
        }
      }

      const updatedSales = loadedSales.map((sale) => ({
        ...sale,
        additional_paid_minor: paymentTotals[sale.id] || 0,
      }));

      setSales(updatedSales);
            // Get today's start and end using the user's local time
      const today = new Date();
      const startOfToday = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      );
      const startOfTomorrow = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + 1
      );

      // Get initial payments from sales made today
      const { data: todaysSales, error: todaysSalesError } =
        await supabase
          .from("sales")
          .select("amount_paid_minor")
          .eq("business_id", businessId)
          .gte("sold_at", startOfToday.toISOString())
          .lt("sold_at", startOfTomorrow.toISOString());

      // Get additional payments received today, including older sales
      const { data: todaysPayments, error: todaysPaymentsError } =
        await supabase
          .from("customer_payments")
          .select("amount_minor")
          .eq("business_id", businessId)
          .gte("received_at", startOfToday.toISOString())
          .lt("received_at", startOfTomorrow.toISOString());

      if (todaysSalesError || todaysPaymentsError) {
        setError((current) =>
          current
            ? `${current} Today's collections: ${
                todaysSalesError?.message ||
                todaysPaymentsError?.message
              }`
            : todaysSalesError?.message ||
              todaysPaymentsError?.message ||
              "Could not load today's collections."
        );
      } else {
        const initialPayments = (todaysSales || []).reduce(
          (sum, sale) => sum + Number(sale.amount_paid_minor),
          0
        );

        const additionalPayments = (todaysPayments || []).reduce(
          (sum, payment) => sum + Number(payment.amount_minor),
          0
        );

        setCollectedToday(initialPayments + additionalPayments);
      }
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadSalesData();
    // Load the signed-in user's sales workspace once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatMoney = (minor: number, currency: string) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(minor / 100);

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));

  const subtotal = cart.reduce(
    (total, item) =>
      total + Math.round(item.quantity * item.unit_price_minor),
    0
  );

  const discountRate = Number(discount || 0);
  const discountMinor = Math.round((subtotal * discountRate) / 100);
  const taxRate = Number(tax || 0);
  const taxableAmount = Math.max(0, subtotal - discountMinor);
  const taxMinor = Math.round((taxableAmount * taxRate) / 100);

  const total = Math.max(
    0,
    subtotal - discountMinor + taxMinor
  );

  const paidMinor = Math.round(Number(amountPaid || 0) * 100);
  const balance = Math.max(0, total - paidMinor);

  function addToCart() {
    setError("");
    setSuccess("");

    const product = products.find(
      (p) => p.id === selectedProductId
    );

    const amount = Number(quantity);

    if (!product) {
      setError("Please select a product.");
      return;
    }

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      Math.abs(amount * 1000 - Math.round(amount * 1000)) > 1e-8
    ) {
      setError("Enter a valid quantity with up to 3 decimal places.");
      return;
    }

    const existingQuantity = cart
      .filter((item) => item.product_id === product.id)
      .reduce((sum, item) => sum + item.quantity, 0);

    if (
      existingQuantity + amount >
      Number(product.quantity_on_hand)
    ) {
      setError(
        `Insufficient stock for ${product.name}. Available: ${product.quantity_on_hand} ${product.unit}.`
      );
      return;
    }

    setCart((current) => {
      const existing = current.find(
        (item) => item.product_id === product.id
      );

      if (existing) {
        return current.map((item) =>
          item.product_id === product.id
            ? {
                ...item,
                quantity: item.quantity + amount,
              }
            : item
        );
      }

      return [
        ...current,
        {
          product_id: product.id,
          quantity: amount,
          unit_price_minor: Number(product.sale_price_minor),
        },
      ];
    });

    setQuantity("1");
  }

  function removeFromCart(productId: string) {
    setCart((current) =>
      current.filter((item) => item.product_id !== productId)
    );
  }

  function updateCartQuantity(productId: string, value: string) {
    const amount = Number(value);
    const product = products.find((p) => p.id === productId);

    if (
      !product ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      Math.abs(amount * 1000 - Math.round(amount * 1000)) > 1e-8
    ) {
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.product_id === productId
          ? { ...item, quantity: amount }
          : item
      )
    );
  }

  async function recordSale(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!business) {
      setError("Business workspace not found.");
      return;
    }

    if (cart.length === 0) {
      setError("Add at least one product to the sale.");
      return;
    }

    if (
      !Number.isFinite(discountRate) ||
      !Number.isFinite(taxRate) ||
      discountRate < 0 ||
      discountRate > 100 ||
      taxRate < 0 ||
      taxRate > 100
    ) {
      setError("Enter discount and tax percentages between 0 and 100.");
      return;
    }

    if (
      !Number.isFinite(paidMinor) ||
      paidMinor < 0 ||
      paidMinor > total
    ) {
      setError("Amount paid must be between zero and the sale total.");
      return;
    }

    setSaving(true);

    const { data, error: saleError } = await supabase.rpc(
      "record_inventory_sale",
      {
        p_business_id: business.id,
        p_items: cart.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price_minor: item.unit_price_minor,
        })),
        p_customer_id: customerId || null,
        p_discount_minor: discountMinor,
        p_tax_minor: taxMinor,
        p_amount_paid_minor: paidMinor,
        p_payment_method: paymentMethod,
        p_notes: notes.trim() || null,
      }
    );

    if (saleError) {
      setError(saleError.message);
    } else {
      setSuccess(`Sale recorded successfully. Sale ID: ${data}`);

      setCart([]);
      setCustomerId("");
      setDiscount("0");
      setTax("0");
      setAmountPaid("");
      setPaymentMethod("cash");
      setNotes("");

      await loadSalesData();
    }

    setSaving(false);
  }

    const outstandingTotal = sales.reduce(
      (sum, sale) =>
        sum +
        Math.max(
          0,
          Number(sale.total_minor) -
            Number(sale.amount_paid_minor) -
            Number(sale.additional_paid_minor)
        ),
      0
    );

  const totalSales = sales.reduce(
    (sum, sale) => sum + Number(sale.total_minor),
    0
  );
  const totalCollected = sales.reduce(
  (sum, sale) =>
    sum +
    Number(sale.amount_paid_minor) +
    Number(sale.additional_paid_minor),
  0
);

  return (
    <main className="min-h-screen bg-[#F5F7FB] p-6 md:p-10">
      <div className="max-w-7xl mx-auto">        
        <header className="flex flex-wrap items-center justify-between gap-4 mb-8 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-sky-50 p-6 shadow-sm">
          <div>
            <p className="text-sm text-blue-600 font-bold tracking-wider">
              BIZPILOT / SALES
            </p>

            <h1 className="text-3xl font-bold text-[#0B1730] mt-2">
              Sales Management
            </h1>

            <p className="text-gray-500 mt-2">
              {business?.name || "Your business"}
            </p>
          </div>

          <a
            href="/"
            className="h-fit rounded-xl border border-blue-200 bg-white px-5 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-600 hover:text-white hover:shadow-md"
          >
            ← Back to dashboard
          </a>
        </header>
        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-5">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 text-emerald-700 p-4 rounded-lg mb-5">
            {success}
          </div>
        )}


        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-8">

          <div className="group rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-blue-300">
            <p className="text-sm font-semibold text-blue-700">
              Recorded sales
            </p>
            <p className="text-3xl font-bold mt-3 text-[#0B1730]">
              {sales.length}
            </p>
          </div>

          <div className="group rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-violet-300">
            <p className="text-sm font-semibold text-violet-700">
              Sales value (last 30)
            </p>
            <p className="text-2xl font-bold mt-3 text-[#0B1730]">
              {business
                ? formatMoney(totalSales, business.base_currency)
                : "—"}
            </p>
          </div>

          <div className="group rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-amber-300">
            <p className="text-sm font-semibold text-amber-700">
              Outstanding balances (last 30)
            </p>
            <p className="text-2xl font-bold mt-3 text-amber-800">
              {business
                ? formatMoney(outstandingTotal, business.base_currency)
                : "—"}
            </p>
          </div>

          <div className="group rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-300">
            <p className="text-sm font-semibold text-emerald-700">
              Total collected (last 30)
            </p>
            <p className="text-2xl font-bold mt-3 text-emerald-800">
              {business
                ? formatMoney(totalCollected, business.base_currency)
                : "—"}
            </p>
          </div>

          <div className="group rounded-2xl border border-cyan-100 bg-gradient-to-br from-cyan-50 to-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-cyan-300">
            <p className="text-sm font-semibold text-cyan-700">
              Collected today
            </p>
            <p className="text-2xl font-bold mt-3 text-cyan-800">
              {business
                ? formatMoney(collectedToday, business.base_currency)
                : "—"}
            </p>
          </div>

        </section>


        <section className="bg-white border rounded-xl p-6 mb-8">

          <h2 className="text-xl font-bold mb-2">
            Record a sale
          </h2>

          <p className="text-sm text-gray-500 mb-5">
            Select products, add quantities and record payment.
          </p>

          {loading ? (
            <p className="text-gray-500">Loading sales workspace...</p>
          ) : products.length === 0 ? (
            <p className="text-gray-500">
              No active products found. Add products in Inventory first.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">

                <label className="text-sm font-medium text-gray-700">
                  Select product

                  <select
                    value={selectedProductId}
                    onChange={(e) =>
                      setSelectedProductId(e.target.value)
                    }
                    className="mt-1 w-full border rounded-lg p-3 bg-white"
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} — {product.quantity_on_hand} {product.unit} available
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Quantity

                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1 w-full border rounded-lg p-3"
                  />
                </label>

                <button
                  type="button"
                  onClick={addToCart}
                  className="self-end bg-[#0B1730] hover:bg-slate-800 text-white rounded-lg p-3 font-semibold"
                >
                  Add to sale
                </button>

              </div>

              <form onSubmit={recordSale}>

                <h3 className="font-semibold mb-3">
                  Sale items
                </h3>

                {cart.length === 0 ? (
                  <p className="text-gray-500 bg-slate-50 rounded-lg p-5 mb-5">
                    Your sale is empty. Select a product above.
                  </p>
                ) : (
                  <div className="overflow-x-auto mb-6">
                    <table className="w-full text-sm text-left">
                      <thead className="text-gray-500 border-b">
                        <tr>
                          <th className="py-3 pr-4">Product</th>
                          <th className="py-3 pr-4">Quantity</th>
                          <th className="py-3 pr-4">Unit price</th>
                          <th className="py-3 pr-4">Line total</th>
                          <th className="py-3 pr-4">Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {cart.map((item) => {
                          const product = products.find(
                            (p) => p.id === item.product_id
                          );

                          if (!product) return null;

                          return (
                            <tr key={item.product_id} className="border-b">
                              <td className="py-4 pr-4 font-medium">
                                {product.name}
                              </td>

                              <td className="py-4 pr-4">
                                <input
                                  type="number"
                                  min="0.001"
                                  step="0.001"
                                  value={item.quantity}
                                  onChange={(e) =>
                                    updateCartQuantity(
                                      item.product_id,
                                      e.target.value
                                    )
                                  }
                                  className="border rounded p-2 w-24"
                                />

                                <span className="ml-2 text-gray-500">
                                  {product.unit}
                                </span>
                              </td>

                              <td className="py-4 pr-4">
                                {business
                                  ? formatMoney(
                                      item.unit_price_minor,
                                      business.base_currency
                                    )
                                  : "—"}
                              </td>

                              <td className="py-4 pr-4 font-semibold">
                                {business
                                  ? formatMoney(
                                      Math.round(
                                        item.quantity *
                                          item.unit_price_minor
                                      ),
                                      business.base_currency
                                    )
                                  : "—"}
                              </td>

                              <td className="py-4 pr-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeFromCart(item.product_id)
                                  }
                                  className="text-red-600 hover:text-red-800 font-medium"
                                >
                                  Remove
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

                  <label className="text-sm font-medium text-gray-700">
                    Customer (optional)

                    <select
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                      className="mt-1 w-full border rounded-lg p-3 bg-white"
                    >
                      <option value="">Walk-in customer</option>

                      {customers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    Payment method

                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mt-1 w-full border rounded-lg p-3 bg-white"
                    >
                      <option value="cash">Cash</option>
                      <option value="mpesa">M-Pesa</option>
                      <option value="card">Card</option>
                      <option value="bank_transfer">Bank transfer</option>
                      <option value="credit">Credit</option>
                      <option value="other">Other</option>
                    </select>
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    Discount (%)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      placeholder="Enter discount percentage (e.g. 10)"
                      className="mt-1 w-full border rounded-lg p-3"
                    />
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    Tax (%)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={tax}
                      onChange={(e) => setTax(e.target.value)}
                      placeholder="Enter tax percentage (e.g. 16)"
                      className="mt-1 w-full border rounded-lg p-3"
                    />
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    Amount paid ({business?.base_currency || "KES"})

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      placeholder="Enter amount received"
                      className="mt-1 w-full border rounded-lg p-3"
                    />

                    <span className="text-xs text-gray-500">
                      Enter zero if the entire sale is on credit.
                    </span>
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    Notes (optional)

                    <input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Additional sale details"
                      className="mt-1 w-full border rounded-lg p-3"
                    />
                  </label>

                </div>

                <div className="bg-slate-50 rounded-xl p-5 mb-6 space-y-3">

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium">
                      {business
                        ? formatMoney(subtotal, business.base_currency)
                        : "—"}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Discount</span>
                    <span>
                      {business
                        ? formatMoney(discountMinor, business.base_currency)
                        : "—"}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Tax ({taxRate}%)</span>
                    <span>
                      {business
                        ? formatMoney(taxMinor, business.base_currency)
                        : "—"}
                    </span>
                  </div>

                  <div className="border-t pt-3 flex justify-between">
                    <span className="font-bold">Total</span>
                    <span className="text-xl font-bold">
                      {business
                        ? formatMoney(total, business.base_currency)
                        : "—"}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Amount paid</span>
                    <span className="font-medium">
                      {business
                        ? formatMoney(paidMinor, business.base_currency)
                        : "—"}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-amber-700 font-semibold">
                      Outstanding balance
                    </span>
                    <span className="text-amber-700 font-bold">
                      {business
                        ? formatMoney(balance, business.base_currency)
                        : "—"}
                    </span>
                  </div>

                </div>

                <button
                  type="submit"
                  disabled={saving || loading || cart.length === 0}
                  className="w-full bg-[#10B981] hover:bg-emerald-600 text-white rounded-lg p-4 font-semibold disabled:opacity-50"
                >
                  {saving ? "Recording sale..." : "Complete sale"}
                </button>

              </form>
            </>
          )}
        </section>

        <section className="bg-white border rounded-xl p-6">

          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-bold">
                Sales history
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Your 30 most recent sales.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadSalesData()}
              disabled={loading}
              className="border rounded-lg px-4 py-2 text-sm hover:bg-gray-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="text-gray-500">Loading sales history...</p>
          ) : sales.length === 0 ? (
            <p className="text-gray-500">
              No sales recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">

                <thead className="text-gray-500 border-b">
                  <tr>
                    <th className="py-3 pr-4">Sale number</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Paid</th>
                    <th className="py-3 pr-4">Balance</th>
                    <th className="py-3 pr-4">Payment</th>
                  </tr>
                </thead>

                <tbody>
                  {sales.map((sale) => {
                    const totalPaid =
                      Number(sale.amount_paid_minor) +
                      Number(sale.additional_paid_minor);

                    const outstanding =
                      Number(sale.total_minor) - totalPaid;

                    return (
                      <tr key={sale.id} className="border-b">
                        <td className="py-4 pr-4 font-semibold">
                          {sale.sale_number}
                        </td>

                        <td className="py-4 pr-4 whitespace-nowrap">
                          {formatDate(sale.sold_at)}
                        </td>

                        <td className="py-4 pr-4">
                          {formatMoney(
                            sale.total_minor,
                            sale.currency
                          )}
                        </td>

                        <td className="py-4 pr-4">
                          {formatMoney(
                            totalPaid,
                            sale.currency
                          )}
                        </td>

                        <td className="py-4 pr-4 font-semibold text-amber-700">
                          {formatMoney(
                            outstanding,
                            sale.currency
                          )}
                        </td>

                        <td className="py-4 pr-4 capitalize">
                          {sale.payment_method.replace("_", " ")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

              </table>
            </div>
          )}

        </section>

      </div>
    </main>
  );
}
