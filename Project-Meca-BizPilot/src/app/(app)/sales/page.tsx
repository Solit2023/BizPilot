
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/ui";
import ScrollReveal from "@/components/ScrollReveal";
import BarcodeScanner from "@/components/BarcodeScanner";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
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
  customer_id: string | null;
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
  const [productSearch, setProductSearch] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [customerId, setCustomerId] = useState("");
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");
  const [newCustomerNotes, setNewCustomerNotes] = useState("");
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [selectedPaymentSale, setSelectedPaymentSale] =
  useState<Sale | null>(null);
  const [additionalPaymentAmount, setAdditionalPaymentAmount] =
    useState("");
  const [additionalPaymentMethod, setAdditionalPaymentMethod] =
    useState("cash");
  const [additionalPaymentNotes, setAdditionalPaymentNotes] =
    useState("");
  const [savingPayment, setSavingPayment] = useState(false);
  const [selectedAssignmentSale, setSelectedAssignmentSale] =
  useState<Sale | null>(null);
  const [assignmentCustomerId, setAssignmentCustomerId] = useState("");
  const [savingAssignment, setSavingAssignment] = useState(false);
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
        "id, name, sku, barcode, unit, sale_price_minor, cost_price_minor, currency, quantity_on_hand"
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
        "id, sale_number, sold_at, currency, total_minor, amount_paid_minor, payment_method, customer_id"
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

      const paymentTotals: Record<string, number> = {};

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

  // Replay sales queued while offline, once the workspace is loaded and
  // the browser is back online.
  useEffect(() => {
    if (!business || typeof navigator === "undefined" || !navigator.onLine) return;
    let cancelled = false;
    void (async () => {
      const raw = window.localStorage.getItem("bizpilot-offline-sales");
      if (!raw) return;
      let queue: Array<Record<string, unknown>> = [];
      try {
        queue = JSON.parse(raw) as Array<Record<string, unknown>>;
      } catch {
        return;
      }
      const remaining: Array<Record<string, unknown>> = [];
      let synced = 0;
      for (let i = 0; i < queue.length; i++) {
        if (cancelled) {
          // Preserve every unprocessed payload — otherwise writing
          // `remaining` back would delete sales queued after this point.
          remaining.push(...queue.slice(i));
          break;
        }
        const payload = queue[i];
        const { queuedAt, ...rpcPayload } = payload;
        void queuedAt;
        const { error } = await supabase.rpc("record_inventory_sale", rpcPayload);
        if (error) {
          remaining.push(payload);
        } else {
          synced += 1;
        }
      }
      window.localStorage.setItem("bizpilot-offline-sales", JSON.stringify(remaining));
      if (synced > 0 && !cancelled) {
        await loadSalesData();
      }
    })();
    return () => {
      cancelled = true;
    };
    // Runs when the workspace first loads (and on remounts while online).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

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
  const changeMinor = Math.max(0, paidMinor - total);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const filteredProducts = products.filter((product) => {
    const term = productSearch.trim().toLowerCase();
    if (!term) return true;
    return (
      product.name.toLowerCase().includes(term) ||
      (product.sku ?? "").toLowerCase().includes(term) ||
      (product.barcode ?? "").toLowerCase().includes(term)
    );
  });

  function addToCart(override?: { productId: string; qty: number }) {
    setError("");
    setSuccess("");

    const product = products.find(
      (p) => p.id === (override?.productId ?? selectedProductId)
    );

    const amount = override?.qty ?? Number(quantity);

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

    // A sale has a single currency: never mix products priced in different
    // currencies into one cart (minor units are not comparable across them).
    const cartCurrencies = new Set(
      cart
        .map((item) => products.find((p) => p.id === item.product_id)?.currency)
        .filter(Boolean)
    );
    if (product.currency && cartCurrencies.size > 0 && !cartCurrencies.has(product.currency)) {
      setError(
        `This sale already contains items in ${[...cartCurrencies][0]}. ${product.name} is priced in ${product.currency} — finish the current sale first or remove those items.`
      );
      return;
    }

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

    if (amount > Number(product.quantity_on_hand)) {
      setError(
        `Only ${product.quantity_on_hand} ${product.unit} of ${product.name} in stock.`
      );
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

  async function addCustomer() {
  setError("");
  setSuccess("");

  if (!business) {
    setError("Business workspace not found.");
    return;
  }

  if (!newCustomerName.trim()) {
    setError("Customer name is required.");
    return;
  }

  setSavingCustomer(true);

  const { data, error: customerError } = await supabase
    .from("customers")
    .insert({
      business_id: business.id,
      name: newCustomerName.trim(),
      phone: newCustomerPhone.trim() || null,
      email: newCustomerEmail.trim() || null,
      notes: newCustomerNotes.trim() || null,
    })
    .select("id, name")
    .single();

  if (customerError) {
    setError(customerError.message);
  } else {
    setCustomers((previous) =>
      [...previous, data as Customer].sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    );

    setCustomerId(data.id);
    setNewCustomerName("");
    setNewCustomerPhone("");
    setNewCustomerEmail("");
    setNewCustomerNotes("");
    setShowAddCustomer(false);

    setSuccess("Customer added successfully and selected for this sale.");
  }

  setSavingCustomer(false);
}

  async function recordAdditionalPayment() {
    setError("");
    setSuccess("");

    if (!business || !selectedPaymentSale) {
      setError("Business or sale not found.");
      return;
    }

    const amount = Number(additionalPaymentAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid payment amount.");
      return;
    }

    const amountMinor = Math.round(amount * 100);

    const totalPaid =
      Number(selectedPaymentSale.amount_paid_minor) +
      Number(selectedPaymentSale.additional_paid_minor);

    const outstanding =
      Number(selectedPaymentSale.total_minor) - totalPaid;

    if (amountMinor > outstanding) {
      setError("Payment cannot exceed the outstanding balance.");
      return;
    }

    setSavingPayment(true);

    const { error: paymentError } = await supabase.rpc(
      "record_customer_payment",
      {
        p_business_id: business.id,
        p_sale_id: selectedPaymentSale.id,
        p_amount_minor: amountMinor,
        p_payment_method: additionalPaymentMethod,
        p_notes: additionalPaymentNotes.trim() || null,
      }
    );

    if (paymentError) {
      setError(paymentError.message);
      setSavingPayment(false);
      return;
    }

    setSuccess("Payment recorded successfully.");
    setAdditionalPaymentAmount("");
    setAdditionalPaymentMethod("cash");
    setAdditionalPaymentNotes("");
    setSelectedPaymentSale(null);

    await loadSalesData();

    setSavingPayment(false);
  }

  async function assignSaleToCustomer() {
  setError("");
  setSuccess("");

  if (!business || !selectedAssignmentSale || !assignmentCustomerId) {
    setError("Please select a customer.");
    return;
  }

  setSavingAssignment(true);

  const { error: assignmentError } = await supabase.rpc(
    "assign_sale_customer",
    {
      p_business_id: business.id,
      p_sale_id: selectedAssignmentSale.id,
      p_customer_id: assignmentCustomerId,
    }
  );

  if (assignmentError) {
    setError(assignmentError.message);
    setSavingAssignment(false);
    return;
  }

  setSuccess("Sale successfully assigned to the customer.");
  setSelectedAssignmentSale(null);
  setAssignmentCustomerId("");

  await loadSalesData();

  setSavingAssignment(false);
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
      paidMinor < 0
    ) {
      setError("Amount paid cannot be negative.");
      return;
    }

    const salePayload = {
      p_business_id: business.id,
      p_items: cart.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price_minor: item.unit_price_minor,
      })),
      p_customer_id: customerId || null,
      p_discount_minor: discountMinor,
      p_tax_minor: taxMinor,
      p_amount_paid_minor: Math.min(paidMinor, total),
      p_payment_method: paymentMethod,
      p_notes: notes.trim() || null,
    };

    // Offline: queue the sale on this device and sync it when back online
    // instead of losing the transaction.
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      try {
        const raw = window.localStorage.getItem("bizpilot-offline-sales");
        const queue = raw ? (JSON.parse(raw) as unknown[]) : [];
        queue.push({ ...salePayload, queuedAt: new Date().toISOString() });
        window.localStorage.setItem("bizpilot-offline-sales", JSON.stringify(queue));
      } catch {
        setError("You appear to be offline and this sale could not be queued on this device. Please reconnect and try again.");
        return;
      }
      setSuccess("You are offline — this sale has been saved on this device and will sync automatically when the connection returns.");
      setCart([]);
      setCustomerId("");
      setDiscount("");
      setTax("");
      setAmountPaid("");
      setPaymentMethod("cash");
      setNotes("");
      return;
    }

    setSaving(true);

    const { data, error: saleError } = await supabase.rpc(
      "record_inventory_sale",
      salePayload
    );

    if (saleError) {
      setError(saleError.message);
    } else {
      setSuccess(`Sale recorded successfully. Sale ID: ${data}`);

      setCart([]);
      setCustomerId("");
      setDiscount("");
      setTax("");
      setAmountPaid("");
      setPaymentMethod("cash");
      setNotes("");

      await loadSalesData();
    }

    setSaving(false);
  }

  const unassignedOutstandingSales = sales.filter(
  (sale) =>
    !sale.customer_id &&
    Number(sale.total_minor) >
      Number(sale.amount_paid_minor) +
        Number(sale.additional_paid_minor)
);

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
 <>
 <div className="space-y-6">
        <PageHeader eyebrow="BizPilot / Sales" title="Sales Management" subtitle={business?.name || "Your business"} />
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
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5 mb-8">

        <ScrollReveal delay={0}>
          <div className="group rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-blue-300">
            <p className="text-xs sm:text-sm font-semibold text-blue-700">
              Recorded sales
            </p>
            <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-[#0B1730]">
              {sales.length}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.06}>
          <div className="group rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-violet-300">
            <p className="text-xs sm:text-sm font-semibold text-violet-700">
              Sales value (last 30)
            </p>
            <p className="mt-2 sm:mt-3 text-sm sm:text-2xl font-bold text-[#0B1730] break-words">
              {business
                ? formatMoney(totalSales, business.base_currency)
                : "—"}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.12}>
          <div className="group rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-amber-300">
            <p className="text-xs sm:text-sm font-semibold text-amber-700">
              Outstanding balances (last 30)
            </p>
            <p className="mt-2 sm:mt-3 text-sm sm:text-2xl font-bold text-amber-800 break-words">
              {business
                ? formatMoney(outstandingTotal, business.base_currency)
                : "—"}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.18}>
          <div className="group rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-300">
            <p className="text-xs sm:text-sm font-semibold text-emerald-700">
              Total collected (last 30)
            </p>
            <p className="mt-2 sm:mt-3 text-sm sm:text-2xl font-bold text-emerald-800 break-words">
              {business
                ? formatMoney(totalCollected, business.base_currency)
                : "—"}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.24}>
          <div className="group rounded-2xl border border-cyan-100 bg-gradient-to-br from-cyan-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-cyan-300">
            <p className="text-xs sm:text-sm font-semibold text-cyan-700">
              Collected today
            </p>
            <p className="mt-2 sm:mt-3 text-sm sm:text-2xl font-bold text-cyan-800 break-words">
              {business
                ? formatMoney(collectedToday, business.base_currency)
                : "—"}
            </p>
          </div>
        </ScrollReveal>

      </section>

        <ScrollReveal>
         <section className="bg-white border rounded-xl p-6 mb-8">

          <h2 className="text-lg sm:text-xl font-bold mb-2">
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
              <div className="mb-6">
                <label htmlFor="pos-product-search" className="bp-label">
                  Search products or scan a barcode
                </label>
                <input
                  id="pos-product-search"
                  type="search"
                  value={productSearch}
                  autoFocus={false}
                  onChange={(e) => setProductSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && filteredProducts.length > 0) {
                      e.preventDefault();
                      addToCart({
                        productId: filteredProducts[0].id,
                        qty: Number(quantity) || 1,
                      });
                    }
                  }}
                  placeholder="Type a product name, SKU or barcode, then tap a product below"
                  className="bp-input"
                />
                <div className="mt-2">
                  <BarcodeScanner
                    label="Scan barcode with camera"
                    onDetected={(code) => {
                      setProductSearch(code);
                      const match = products.find((p) => (p.barcode ?? "") === code);
                      if (match && Number(match.quantity_on_hand) > 0) {
                        setSelectedProductId(match.id);
                        addToCart({ productId: match.id, qty: Number(quantity) || 1 });
                      }
                    }}
                  />
                  <p className="mt-1.5 text-xs text-gray-500">
                    Scanning fills the search (and adds an exact barcode match). No camera? Typing works the same.
                  </p>
                </div>

                <div className="mt-3 grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" role="list" aria-label="Products">
                  {filteredProducts.map((product) => {
                    const outOfStock = Number(product.quantity_on_hand) <= 0;
                    const selected = product.id === selectedProductId;
                    return (
                      <button
                        key={product.id}
                        type="button"
                        disabled={outOfStock}
                        onClick={() => {
                          setSelectedProductId(product.id);
                          addToCart({ productId: product.id, qty: Number(quantity) || 1 });
                        }}
                        aria-pressed={selected}
                        className={`min-h-16 rounded-2xl border p-3 text-left transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${
                          selected
                            ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500 dark:bg-emerald-500/10"
                            : "border-slate-200 bg-white hover:border-brand-500/60 dark:border-white/10 dark:bg-navy-800"
                        }`}
                      >
                        <span className="block truncate text-sm text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{product.name}</span>
                        <span className="mt-0.5 block text-xs text-slate-400">
                          {outOfStock ? "Out of stock" : `${product.quantity_on_hand} ${product.unit} available`}
                        </span>
                        <span className="mt-1 block text-sm font-bold text-brand-600 dark:text-brand-500">
                          {business ? formatMoney(Number(product.sale_price_minor), product.currency || business.base_currency) : "—"}
                        </span>
                      </button>
                    );
                  })}
                  {filteredProducts.length === 0 && (
                    <p className="col-span-full rounded-2xl bg-slate-50 px-4 py-6 text-center text-xs sm:text-xs sm:text-sm text-slate-500 dark:bg-white/5">
                      No products match “{productSearch}”. Try a different name, SKU or barcode.
                    </p>
                  )}
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                  <div>
                    <label htmlFor="pos-product-select" className="bp-label">
                      Selected product
                    </label>
                    <select
                      id="pos-product-select"
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="bp-input"
                    >
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} — {product.quantity_on_hand} {product.unit} available
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pos-quantity" className="bp-label">
                      Quantity
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity((q) => String(Math.max(0.001, (Number(q) || 1) - 1)))}
                        className="bp-btn-secondary min-h-12 w-12 px-0 text-lg font-bold"
                      >
                        −
                      </button>
                      <input
                        id="pos-quantity"
                        type="number"
                        inputMode="decimal"
                        min="0.001"
                        step="0.001"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="bp-input w-24 text-center"
                      />
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQuantity((q) => String((Number(q) || 0) + 1))}
                        className="bp-btn-secondary min-h-12 w-12 px-0 text-lg font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => addToCart()}
                    className="bp-btn-primary min-h-12"
                  >
                    Add to sale
                  </button>
                </div>
              </div>

              <form id="pos-sale-form" onSubmit={recordSale}>

                <h3 className="font-semibold mb-3">
                  Sale items
                </h3>

                {cart.length === 0 ? (
                  <p className="text-gray-500 bg-slate-50 rounded-lg p-5 mb-5">
                    Your sale is empty. Select a product above.
                  </p>
                ) : (
                  <>
                  <div className="mb-6 space-y-3 lg:hidden">
                    {cart.map((item) => {
                      const product = products.find((p) => p.id === item.product_id);
                      if (!product) return null;
                      return (
                        <div key={item.product_id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{product.name}</p>
                              <p className="text-xs text-slate-400">
                                {business ? formatMoney(item.unit_price_minor, business.base_currency) : "—"} × {item.quantity} {product.unit}
                              </p>
                            </div>
                            <p className="shrink-0 font-bold tabular-nums text-navy-900 dark:text-white">
                              {business ? formatMoney(Math.round(item.quantity * item.unit_price_minor), business.base_currency) : "—"}
                            </p>
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            <label className="text-sm font-medium text-slate-500" htmlFor={`cart-qty-${item.product_id}`}>Qty</label>
                            <input
                              id={`cart-qty-${item.product_id}`}
                              type="number"
                              inputMode="decimal"
                              min="0.001"
                              step="0.001"
                              value={item.quantity}
                              onChange={(e) => updateCartQuantity(item.product_id, e.target.value)}
                              className="bp-input w-28"
                            />
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.product_id)}
                              className="ml-auto min-h-12 rounded-xl px-4 text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="overflow-x-auto mb-6 hidden lg:block">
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
                  </>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Customer (optional)

                      <select
                        value={customerId}
                        onChange={(e) => setCustomerId(e.target.value)}
                        className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                      >
                        <option value="">Walk-in customer</option>

                        {customers.map((customer) => (
                          <option key={customer.id} value={customer.id}>
                            {customer.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowAddCustomer((previous) => !previous)}
                      className="mt-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
                    >
                      {showAddCustomer ? "Cancel" : "+ Add New Customer"}
                    </button>
                  </div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Payment method
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                    >
                      <option value="cash">Cash</option>
                      <option value="mpesa">M-Pesa</option>
                      <option value="card">Card</option>
                      <option value="bank_transfer">Bank transfer</option>
                      <option value="credit">Credit</option>
                      <option value="other">Other</option>
                    </select>
                  </label>

                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Discount (%)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      placeholder="Enter discount percentage (e.g. 10)"
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                    />
                  </label>

                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Tax (%)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={tax}
                      onChange={(e) => setTax(e.target.value)}
                      placeholder="Enter tax percentage (e.g. 16)"
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                    />
                  </label>

                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Amount paid ({business?.base_currency || "KES"})

                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      placeholder="Enter amount received"
                      className="bp-input mt-1"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Quick tender amounts">
                      <button
                        type="button"
                        onClick={() => setAmountPaid((total / 100).toFixed(2))}
                        className="min-h-11 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold transition hover:border-brand-500 hover:text-brand-600 dark:border-white/15 dark:bg-navy-800"
                      >
                        Exact
                      </button>
                      {[100, 200, 500, 1000, 2000, 5000, 10000]
                        .filter((v) => v * 100 > total)
                        .slice(0, 3)
                        .map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setAmountPaid(String(v))}
                            className="min-h-11 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold transition hover:border-brand-500 hover:text-brand-600 dark:border-white/15 dark:bg-navy-800"
                          >
                            {v.toLocaleString()}
                          </button>
                        ))}
                    </div>

                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Enter zero if the entire sale is on credit.
                    </span>
                  </label>

                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Notes (optional)

                    <input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Additional sale details"
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                    />
                  </label>

                </div>
                {showAddCustomer && (
                  <div className="mb-6 rounded-lg border border-gray-200 p-4">
                    <h3 className="text-sm font-semibold text-gray-800 mb-3">
                      Add New Customer
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={newCustomerName}
                        onChange={(e) => setNewCustomerName(e.target.value)}
                        placeholder="Customer name (required)"
                        className="w-full border rounded-lg p-3"
                      />

                      <input
                        type="tel"
                        value={newCustomerPhone}
                        onChange={(e) => setNewCustomerPhone(e.target.value)}
                        placeholder="Phone number (optional)"
                        className="w-full border rounded-lg p-3"
                      />

                      <input
                        type="email"
                        value={newCustomerEmail}
                        onChange={(e) => setNewCustomerEmail(e.target.value)}
                        placeholder="Email (optional)"
                        className="w-full border rounded-lg p-3"
                      />

                      <input
                        type="text"
                        value={newCustomerNotes}
                        onChange={(e) => setNewCustomerNotes(e.target.value)}
                        placeholder="Notes (optional)"
                        className="w-full border rounded-lg p-3"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={addCustomer}
                      disabled={savingCustomer || !newCustomerName.trim()}
                      className="mt-4 bg-emerald-600 text-white px-5 py-2 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {savingCustomer ? "Saving..." : "Save Customer"}
                    </button>
                  </div>
                )}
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
                    <span className="text-lg sm:text-xl font-bold">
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

                  {changeMinor > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-emerald-700">
                        Change to give customer
                      </span>
                      <span className="font-bold text-emerald-700">
                        {business
                          ? formatMoney(changeMinor, business.base_currency)
                          : "—"}
                      </span>
                    </div>
                  )}

                </div>

                <button
                  type="submit"
                  disabled={saving || loading || cart.length === 0}
                  className="w-full bg-[#10B981] hover:bg-emerald-600 text-white rounded-lg p-4 font-semibold disabled:opacity-50"
                >
                  {saving ? "Recording sale..." : "Complete sale"}
                </button>

              </form>

              {cart.length > 0 && (
                <div className="fixed inset-x-0 bottom-[4.75rem] z-30 px-4 pb-safe lg:hidden" aria-label="Sale summary">
                  <div className="bp-card mx-auto flex max-w-lg items-center justify-between gap-3 p-3 shadow-2xl">
                    <div className="min-w-0 pl-2">
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {cartItemCount} item{cartItemCount === 1 ? "" : "s"} in sale
                      </p>
                      <p className="truncate text-base font-bold tabular-nums text-navy-900 dark:text-white">
                        {business ? formatMoney(total, business.base_currency) : "—"}
                      </p>
                    </div>
                    <button
                      type="submit"
                      form="pos-sale-form"
                      disabled={saving || loading}
                      className="bp-btn-primary shrink-0"
                    >
                      {saving ? "Recording…" : "Complete sale"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
        </ScrollReveal>

              {unassignedOutstandingSales.length > 0 && (
        <ScrollReveal>
          <section className="bg-white border border-amber-200 rounded-xl p-6">
            <div className="mb-5">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                Unassigned Outstanding Balances
              </h2>

            <p className="text-sm text-gray-500 mt-1">
              These sales have unpaid balances but are not linked to a customer yet.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-gray-500 border-b">
                <tr>
                  <th className="py-3 pr-4">Sale number</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Sale total</th>
                  <th className="py-3 pr-4">Paid</th>
                  <th className="py-3 pr-4">Outstanding</th>
                  <th className="py-3 pr-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {unassignedOutstandingSales.map((sale) => {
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
                        {formatMoney(sale.total_minor, sale.currency)}
                      </td>

                      <td className="py-4 pr-4">
                        {formatMoney(totalPaid, sale.currency)}
                      </td>

                      <td className="py-4 pr-4 font-semibold text-amber-700">
                        {formatMoney(outstanding, sale.currency)}
                      </td>
                      <td className="py-4 pr-4">
                        <button
                          type="button"
                          onClick={() => setSelectedPaymentSale(sale)}
                          className="text-sm font-medium text-blue-600 hover:text-blue-800"
                        >
                          Record payment
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedAssignmentSale(sale)}
                          className="block mt-2 text-sm font-medium text-green-600 hover:text-green-800"
                        >
                          Assign customer
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
                  </table>
                    </div>

                    {selectedPaymentSale && (
                      <div className="mt-6 border-t pt-5">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          Record Payment
                        </h3>

                        <p className="text-sm text-gray-600 mb-4">
                          Sale: {selectedPaymentSale.sale_number}
                        </p>

                        <p className="text-sm text-gray-600 mb-4">
                          Outstanding balance:{" "}
                          <span className="font-semibold text-amber-700">
                            {formatMoney(
                              Number(selectedPaymentSale.total_minor) -
                                Number(selectedPaymentSale.amount_paid_minor) -
                                Number(selectedPaymentSale.additional_paid_minor),
                              selectedPaymentSale.currency
                            )}
                          </span>
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Payment amount
                            </label>
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={additionalPaymentAmount}
                              onChange={(e) => setAdditionalPaymentAmount(e.target.value)}
                              placeholder="Enter amount"
                              className="w-full border rounded-lg px-3 py-2"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Payment method
                            </label>
                            <select
                              value={additionalPaymentMethod}
                              onChange={(e) => setAdditionalPaymentMethod(e.target.value)}
                              className="w-full border rounded-lg px-3 py-2"
                            >
                              <option value="cash">Cash</option>
                              <option value="mpesa">M-Pesa</option>
                              <option value="card">Card</option>
                              <option value="bank_transfer">Bank transfer</option>
                              <option value="other">Other</option>
                            </select>
                          </div>

                          <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Notes (optional)
                            </label>
                            <textarea
                              value={additionalPaymentNotes}
                              onChange={(e) => setAdditionalPaymentNotes(e.target.value)}
                              placeholder="Add payment notes"
                              rows={2}
                              className="w-full border rounded-lg px-3 py-2"
                            />
                          </div>
                        </div>

                        <div className="flex gap-3 mt-4">
                          <button
                            type="button"
                            onClick={recordAdditionalPayment}
                            disabled={savingPayment}
                            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                          >
                            {savingPayment ? "Saving..." : "Save Payment"}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPaymentSale(null);
                              setAdditionalPaymentAmount("");
                              setAdditionalPaymentNotes("");
                            }}
                            className="border px-4 py-2 rounded-lg hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {selectedAssignmentSale && (
                      <div className="mt-6 border-t pt-5">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          Assign Sale to Customer
                        </h3>

                        <p className="text-sm text-gray-600 mb-4">
                          Sale: {selectedAssignmentSale.sale_number}
                        </p>

                        <div className="max-w-md">
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Select customer
                          </label>

                          <select
                            value={assignmentCustomerId}
                            onChange={(e) => setAssignmentCustomerId(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                          >
                            <option value="">Choose a customer</option>
                            {customers.map((customer) => (
                              <option key={customer.id} value={customer.id}>
                                {customer.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex gap-3 mt-4">
                          <button
                            type="button"
                            onClick={assignSaleToCustomer}
                            disabled={savingAssignment || !assignmentCustomerId}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                          >
                            {savingAssignment ? "Assigning..." : "Assign Customer"}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAssignmentSale(null);
                              setAssignmentCustomerId("");
                            }}
                            className="border px-4 py-2 rounded-lg hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
              </ScrollReveal>
                )}
        <ScrollReveal>
          <section className="bg-white border rounded-xl p-6">

          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold">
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
        </ScrollReveal>

      </div>
    
    </>
  );
}
