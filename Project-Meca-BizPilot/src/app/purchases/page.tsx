
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "../../lib/supabase/client";
import Sidebar from "../../components/Sidebar";

type Supplier = {
  id: string;
  name: string;
  is_active: boolean;
};

type Product = {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  cost_price_minor: number;
  quantity_on_hand: number;
  currency: string;
  is_active: boolean;
};

type PurchaseLine = {
  product_id: string;
  quantity: string;
  unit_cost: string;
};

type Purchase = {
  id: string;
  supplier_id: string;
  purchase_number: string;
  purchased_at: string;
  total_minor: number;
  amount_paid_minor: number;
  currency: string;
};

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "mpesa", label: "M-Pesa" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "card", label: "Card" },
  { value: "credit", label: "Credit" },
  { value: "other", label: "Other" },
];

export default function PurchasesPage() {
  const supabase = createClient();

  const [businessId, setBusinessId] = useState("");
  const [currency, setCurrency] = useState("KES");

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);

  const [supplierId, setSupplierId] = useState("");
  const [lines, setLines] = useState<PurchaseLine[]>([
    { product_id: "", quantity: "1", unit_cost: "0" },
  ]);

  const [amountPaid, setAmountPaid] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [payingPurchaseId, setPayingPurchaseId] = useState("");
  const [supplierPaymentAmount, setSupplierPaymentAmount] = useState("");
  const [supplierPaymentMethod, setSupplierPaymentMethod] = useState("cash");
  const [supplierPaymentNotes, setSupplierPaymentNotes] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  function formatMoney(amountMinor: number) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amountMinor / 100);
}

  async function loadData() {
    setLoading(true);

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      alert("Please sign in again.");
      setLoading(false);
      return;
    }

    const { data: membership, error: membershipError } =
      await supabase
        .from("business_members")
        .select("business_id")
        .eq("user_id", authData.user.id)
        .limit(1)
        .single();

    if (membershipError || !membership) {
      alert("Could not find your business.");
      setLoading(false);
      return;
    }

    const currentBusinessId = membership.business_id;
    setBusinessId(currentBusinessId);

    const { data: business, error: businessError } =
      await supabase
        .from("businesses")
        .select("base_currency")
        .eq("id", currentBusinessId)
        .single();

    if (businessError) {
      alert(businessError.message);
      setLoading(false);
      return;
    }

    const businessCurrency = business.base_currency || "KES";
    setCurrency(businessCurrency);

    const [supplierResult, productResult, purchaseResult] =
      await Promise.all([
        supabase
          .from("suppliers")
          .select("id, name, is_active")
          .eq("business_id", currentBusinessId)
          .order("name"),

        supabase
          .from("products")
          .select(
            "id, name, sku, unit, cost_price_minor, quantity_on_hand, currency, is_active"
          )
          .eq("business_id", currentBusinessId)
          .eq("is_active", true)
          .order("name"),

        supabase
          .from("purchases")
          .select(
            "id, supplier_id, purchase_number, purchased_at, total_minor, amount_paid_minor, currency"
          )
          .eq("business_id", currentBusinessId)
          .order("purchased_at", { ascending: false })
          .limit(50),
      ]);

    if (supplierResult.error) {
      alert(supplierResult.error.message);
    } else {
      setSuppliers(supplierResult.data || []);
    }

    if (productResult.error) {
      alert(productResult.error.message);
    } else {
      setProducts(productResult.data || []);
    }

    if (purchaseResult.error) {
      alert(purchaseResult.error.message);
    } else {
      setPurchases(purchaseResult.data || []);
    }

    setLoading(false);
  }

  function updateLine(
    index: number,
    field: keyof PurchaseLine,
    value: string
  ) {
    setLines((current) =>
      current.map((line, i) =>
        i === index ? { ...line, [field]: value } : line
      )
    );
  }

  function selectProduct(index: number, productId: string) {
    const product = products.find((p) => p.id === productId);

    setLines((current) =>
      current.map((line, i) =>
        i === index
          ? {
              ...line,
              product_id: productId,
              unit_cost: product
                ? (Number(product.cost_price_minor) / 100).toFixed(2)
                : "0",
            }
          : line
      )
    );
  }

  function addLine() {
    setLines((current) => [
      ...current,
      { product_id: "", quantity: "1", unit_cost: "0" },
    ]);
  }

  function removeLine(index: number) {
    setLines((current) => current.filter((_, i) => i !== index));
  }

  const purchaseTotalMinor = lines.reduce((total, line) => {
    const quantity = Number(line.quantity);
    const unitCostMinor = Math.round(Number(line.unit_cost) * 100);

    if (
      !Number.isFinite(quantity) ||
      !Number.isFinite(unitCostMinor) ||
      quantity <= 0 ||
      unitCostMinor < 0
    ) {
      return total;
    }

    return total + Math.round(quantity * unitCostMinor);
  }, 0);

  const paidMinor = Math.round(Number(amountPaid) * 100);
  const balanceMinor = purchaseTotalMinor - paidMinor;

  async function recordPurchase(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!businessId) {
      alert("Business information is missing.");
      return;
    }

    if (!supplierId) {
      alert("Please select a supplier.");
      return;
    }

    if (lines.length === 0) {
      alert("Add at least one product.");
      return;
    }

    const purchaseItems = [];

    for (const line of lines) {
      if (!line.product_id) {
        alert("Please select a product for every purchase line.");
        return;
      }

      const quantity = Number(line.quantity);
      const unitCost = Number(line.unit_cost);

      if (
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        quantity > 999999999 ||
        !/^\d+(\.\d{1,3})?$/.test(line.quantity.trim())
      ) {
        alert("Enter a valid positive quantity with at most 3 decimal places.");
        return;
      }

      if (
        !Number.isFinite(unitCost) ||
        unitCost < 0 ||
        !/^\d+(\.\d{1,2})?$/.test(line.unit_cost.trim())
      ) {
        alert("Enter a valid unit cost with up to 2 decimal places.");
        return;
      }

      const product = products.find(
        (p) => p.id === line.product_id
      );

      if (!product) {
        alert("One of the selected products could not be found.");
        return;
      }

      if (product.currency !== currency) {
        alert(
          `${product.name} does not use your business currency.`
        );
        return;
      }

      purchaseItems.push({
        product_id: line.product_id,
        quantity,
        unit_cost_minor: Math.round(unitCost * 100),
      });
    }

    const amountPaidMinor = Math.round(Number(amountPaid) * 100);

    if (
      !Number.isFinite(amountPaidMinor) ||
      amountPaidMinor < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(amountPaid.trim())
    ) {
      alert("Enter a valid payment amount.");
      return;
    }

    if (amountPaidMinor > purchaseTotalMinor) {
      alert("Payment cannot exceed the purchase total.");
      return;
    }

    if (amountPaidMinor > 0 && !paymentMethod) {
      alert("Please select a payment method.");
      return;
    }

    setSaving(true);

    const { data, error } = await supabase.rpc(
      "record_inventory_purchase",
      {
        p_business_id: businessId,
        p_supplier_id: supplierId,
        p_items: purchaseItems,
        p_amount_paid_minor: amountPaidMinor,
        p_payment_method: paymentMethod,
        p_notes: notes.trim() || null,
      }
    );

    if (error) {
      alert(error.message);
      setSaving(false);
      return;
    }

    alert(`Purchase recorded successfully! Reference: ${data}`);

    setSupplierId("");
    setLines([
      { product_id: "", quantity: "1", unit_cost: "0" },
    ]);
    setAmountPaid("0");
    setPaymentMethod("cash");
    setNotes("");

    await loadData();
    setSaving(false);
  }


async function recordSupplierPayment(
  e: FormEvent<HTMLFormElement>
) {
  e.preventDefault();

  if (!businessId || !payingPurchaseId) {
    alert("Purchase information is missing.");
    return;
  }

  const amount = Number(supplierPaymentAmount);

  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !/^\d+(\.\d{1,2})?$/.test(supplierPaymentAmount.trim())
  ) {
    alert("Enter a valid payment amount.");
    return;
  }

  const purchase = purchases.find(
    (p) => p.id === payingPurchaseId
  );

  if (!purchase) {
    alert("Purchase not found.");
    return;
  }

  const balance =
    Number(purchase.total_minor) -
    Number(purchase.amount_paid_minor);

  const amountMinor = Math.round(amount * 100);

  if (amountMinor > balance) {
    alert("Payment cannot exceed the outstanding balance.");
    return;
  }

  setSaving(true);

  const { error } = await supabase.rpc(
    "record_supplier_payment",
    {
      p_business_id: businessId,
      p_purchase_id: payingPurchaseId,
      p_amount_minor: amountMinor,
      p_payment_method: supplierPaymentMethod,
      p_notes: supplierPaymentNotes.trim() || null,
    }
  );

  if (error) {
    alert(error.message);
    setSaving(false);
    return;
  }

  alert("Supplier payment recorded successfully!");

  setPayingPurchaseId("");
  setSupplierPaymentAmount("");
  setSupplierPaymentMethod("cash");
  setSupplierPaymentNotes("");

  await loadData();
  setSaving(false);
}


  const filteredPurchases = purchases.filter((purchase) => {
    const supplier = suppliers.find(
      (s) => s.id === purchase.supplier_id
    );

    const term = search.toLowerCase();

    return (
      purchase.purchase_number.toLowerCase().includes(term) ||
      (supplier?.name || "").toLowerCase().includes(term)
    );
  });

  const totalPurchasesMinor = purchases.reduce(
    (sum, purchase) => sum + Number(purchase.total_minor),
    0
  );

  const totalPaidMinor = purchases.reduce(
    (sum, purchase) => sum + Number(purchase.amount_paid_minor),
    0
  );

  const totalOutstandingMinor =
    totalPurchasesMinor - totalPaidMinor;

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl space-y-6">        
        <header className="relative rounded-2xl border border-orange-100 bg-gradient-to-r from-orange-50 to-amber-50 p-6 pr-16 shadow-sm">
  <Sidebar />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold tracking-wider text-orange-600">
                BIZPILOT / PURCHASES
              </p>

              <h1 className="mt-2 text-3xl font-bold text-[#0B1730]">
                Purchase Management
              </h1>

              <p className="mt-2 text-gray-500">
                Record stock purchases and track supplier payments.
              </p>
            </div>

            <a
              href="/"
              className="rounded-xl border border-orange-200 bg-white px-5 py-2.5 text-sm font-semibold text-orange-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-orange-600 hover:text-white hover:shadow-md"
            >
              ← Back to Dashboard
            </a>
          </div>
        </header>        
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">              
              <div className="rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-orange-300">
                <p className="text-xs sm:text-sm font-semibold text-orange-700">
                  Recent Purchases
                </p>
                <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-[#0B1730]">
                  {purchases.length}
                </p>
              </div>

              <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-amber-300">
                <p className="text-xs sm:text-sm font-semibold text-amber-700">
                  Total Purchased (Recent 50)
                </p>
                <p className="mt-2 sm:mt-3 text-base sm:text-2xl font-bold text-[#0B1730] break-words">
                  {formatMoney(totalPurchasesMinor)}
                </p>
              </div>

              <div className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-rose-300">
                <p className="text-xs sm:text-sm font-semibold text-rose-700">
                  Outstanding (Recent 50)
                </p>
                <p className="mt-2 sm:mt-3 text-base sm:text-2xl font-bold text-rose-800 break-words">
                  {formatMoney(totalOutstandingMinor)}
                </p>
              </div>
            </div>



{payingPurchaseId && (
  <section className="mb-6 rounded-xl border bg-white p-6">
    <h2 className="mb-4 text-xl font-semibold">
      Record Supplier Payment
    </h2>

    <form onSubmit={recordSupplierPayment} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">
          Payment Amount ({currency})
        </label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          required
          value={supplierPaymentAmount}
          onChange={(e) =>
            setSupplierPaymentAmount(e.target.value)
          }
          className="w-full rounded-lg border px-3 py-2"
          placeholder="Enter amount"
        />
      </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Payment Method
          </label>
          <select
            value={supplierPaymentMethod}
            onChange={(e) =>
              setSupplierPaymentMethod(e.target.value)
            }
            className="w-full rounded-lg border px-3 py-2"
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Notes (Optional)
          </label>
          <textarea
            value={supplierPaymentNotes}
            onChange={(e) =>
              setSupplierPaymentNotes(e.target.value)
            }
            className="w-full rounded-lg border px-3 py-2"
            rows={2}
            placeholder="Payment reference or notes"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Recording..." : "Save Payment"}
          </button>

          <button
            type="button"
            onClick={() => setPayingPurchaseId("")}
            className="rounded-lg border px-5 py-2"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  )}


        <section className="rounded-xl border bg-white p-6">
          <h2 className="mb-5 text-xl font-semibold">
            Record New Purchase
          </h2>

          {loading ? (
            <p className="text-gray-500">Loading purchase information...</p>
          ) : (
            <form onSubmit={recordPurchase} className="space-y-5">

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Supplier *
                </label>

                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full rounded-lg border bg-white px-3 py-2"
                >
                  <option value="">Select supplier</option>
                  {suppliers
                    .filter((supplier) => supplier.is_active)
                    .map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                </select>

                {suppliers.filter((s) => s.is_active).length === 0 && (
                  <p className="mt-1 text-sm text-red-600">
                    Add an active supplier before recording a purchase.
                    <a href="/suppliers" className="ml-1 underline">
                      Manage suppliers
                    </a>
                  </p>
                )}
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-medium">Products Purchased</h3>

                  <button
                    type="button"
                    onClick={addLine}
                    className="rounded-lg border border-blue-600 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                  >
                    + Add Product
                  </button>
                </div>

                <div className="space-y-4">
                  {lines.map((line, index) => (
                    <div
                      key={index}
                      className="rounded-lg border bg-gray-50 p-4"
                    >
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">

                        <div className="md:col-span-2">
                          <label className="mb-1 block text-sm font-medium">
                            Product *
                          </label>

                          <select
                            required
                            value={line.product_id}
                            onChange={(e) =>
                              selectProduct(index, e.target.value)
                            }
                            className="w-full rounded-lg border bg-white px-3 py-2"
                          >
                            <option value="">Select product</option>

                            {products.map((product) => (
                              <option
                                key={product.id}
                                value={product.id}
                              >
                                {product.name}
                                {product.sku ? ` (${product.sku})` : ""}
                              </option>
                            ))}
                          </select>

                          {line.product_id && (
                            <p className="mt-1 text-xs text-gray-500">
                              Current stock:{" "}
                              {
                                products.find(
                                  (p) => p.id === line.product_id
                                )?.quantity_on_hand
                              }{" "}
                              {
                                products.find(
                                  (p) => p.id === line.product_id
                                )?.unit
                              }
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            Quantity *
                          </label>

                          <input
                            required
                            type="number"
                            min="0.001"
                            step="0.001"
                            value={line.quantity}
                            onChange={(e) =>
                              updateLine(index, "quantity", e.target.value)
                            }
                            className="w-full rounded-lg border px-3 py-2"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            Unit Cost ({currency}) *
                          </label>

                          <input
                            required
                            type="number"
                            min="0"
                            step="0.01"
                            value={line.unit_cost}
                            onChange={(e) =>
                              updateLine(index, "unit_cost", e.target.value)
                            }
                            className="w-full rounded-lg border px-3 py-2"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <p className="text-sm text-gray-600">
                          Line total:{" "}
                          <strong>
                            {formatMoney(
                              Math.round(
                                Number(line.quantity) *
                                Math.round(Number(line.unit_cost) * 100)
                              ) || 0
                            )}
                          </strong>
                        </p>

                        {lines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLine(index)}
                            className="text-sm font-medium text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {products.length === 0 && (
                  <p className="mt-3 text-sm text-red-600">
                    No active products found. Add products in Inventory first.
                  </p>
                )}
              </div>

              <div className="rounded-lg bg-blue-50 p-4">
                <div className="flex justify-between text-lg font-semibold">
                  <span>Purchase Total</span>
                  <span>{formatMoney(purchaseTotalMinor)}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Amount Paid ({currency})
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Payment Method
                  </label>

                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-lg border bg-white px-3 py-2"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method.value} value={method.value}>
                        {method.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-lg border p-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Amount paid</span>
                  <span>{formatMoney(paidMinor || 0)}</span>
                </div>

                <div className="mt-2 flex justify-between font-semibold">
                  <span>Outstanding balance</span>
                  <span className={balanceMinor > 0 ? "text-red-600" : "text-green-600"}>
                    {formatMoney(balanceMinor)}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Notes
                </label>

                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional purchase notes or reference"
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>

              <button
                type="submit"
                disabled={
                  saving ||
                  !supplierId ||
                  products.length === 0 ||
                  purchaseTotalMinor <= 0
                }
                className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Recording Purchase..." : "Record Purchase"}
              </button>

            </form>
          )}
        </section>

        <section className="rounded-xl border bg-white p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-xl font-semibold">
              Recent Purchase History
            </h2>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search purchase or supplier..."
              className="rounded-lg border px-3 py-2"
            />
          </div>

          {loading ? (
            <p className="py-6 text-center text-gray-500">
              Loading purchases...
            </p>
          ) : filteredPurchases.length === 0 ? (
            <p className="py-6 text-center text-gray-500">
              No purchases found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="p-3">Purchase</th>
                    <th className="p-3">Supplier</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Paid</th>
                    <th className="p-3">Balance</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPurchases.map((purchase) => {
                    const supplier = suppliers.find(
                      (s) => s.id === purchase.supplier_id
                    );

                    const total = Number(purchase.total_minor);
                    const paid = Number(purchase.amount_paid_minor);
                    const balance = total - paid;

                    return (
                      <tr key={purchase.id} className="border-b last:border-0">
                        <td className="p-3 font-medium">
                          {purchase.purchase_number}
                        </td>

                        <td className="p-3">
                          {supplier?.name || "Unknown supplier"}
                        </td>

                        <td className="p-3">
                          {new Date(purchase.purchased_at).toLocaleDateString()}
                        </td>

                        <td className="p-3">
                          {formatMoney(total)}
                        </td>

                        <td className="p-3 text-green-700">
                          {formatMoney(paid)}
                        </td>

                        <td className="p-3 text-red-600">
                          {formatMoney(balance)}
                        </td>

                        <td className="p-3">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-medium ${
                              balance <= 0
                                ? "bg-green-100 text-green-700"
                                : paid > 0
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {balance <= 0
                              ? "Paid"
                              : paid > 0
                              ? "Partially Paid"
                              : "Unpaid"}
                          </span>
                        </td>
                        <td className="p-3">
                        {balance > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayingPurchaseId(purchase.id);
                              setSupplierPaymentAmount("");
                            }}
                            className="rounded-lg bg-blue-600 px-3 py-2 text-white hover:bg-blue-700"
                          >
                            Record Payment
                          </button>
                        )}
                      </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-3 text-xs text-gray-500">
            Showing up to the latest 50 purchases.
          </p>
        </section>

      </div>
    </main>
  );
}
