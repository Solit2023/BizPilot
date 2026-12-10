
"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { jsPDF } from "jspdf";
import Sidebar from "../../components/Sidebar";

type Supplier = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
};


type SupplierPurchase = {
  id: string;
  supplier_id: string;
  purchase_number: string;
  purchased_at: string;
  total_minor: number;
  amount_paid_minor: number;
};

type SupplierPaymentRecord = {
  id: string;
  purchase_id: string;
  amount_minor: number;
  payment_method: string;
  notes: string | null;
  paid_at: string;
};

type SupplierFinancials = {
  purchases: SupplierPurchase[];
  payments: SupplierPaymentRecord[];
};


export default function SuppliersPage() {
  const supabase = createClient();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [businessId, setBusinessId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [supplierFinancials, setSupplierFinancials] = useState<SupplierFinancials | null>(null);
  const [allSupplierPurchases, setAllSupplierPurchases] = useState<SupplierPurchase[]>([]);
  const [loadingSupplierReports, setLoadingSupplierReports] = useState(false);
  const [loadingFinancials, setLoadingFinancials] = useState(false);
  const [currency, setCurrency] = useState("KES");

  useEffect(() => {
    loadSuppliers();
  }, []);

  useEffect(() => {
  if (businessId) {
    loadSupplierReports();
  }
}, [businessId]);

  function formatFinancialAmount(amountMinor: number) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}

  async function loadSuppliers() {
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

    setBusinessId(membership.business_id);
    const { data: business } = await supabase
  .from("businesses")
  .select("base_currency")
  .eq("id", membership.business_id)
  .single();

if (business?.base_currency) {
  setCurrency(business.base_currency);
}

    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .eq("business_id", membership.business_id)
      .order("created_at", { ascending: false });

    if (error) {
      alert(error.message);
    } else {
      setSuppliers(data || []);
    }

    setLoading(false);
  }

  function resetForm() {
    setName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setNotes("");
    setEditingId(null);
  }

  async function loadSupplierFinancials(supplier: Supplier) {
  if (!businessId) {
    alert("Business information is missing.");
    return;
  }

  setSelectedSupplier(supplier);
  setLoadingFinancials(true);
  setSupplierFinancials(null);

  try {
    const { data: purchases, error: purchasesError } = await supabase
      .from("purchases")
      .select(
        "id, supplier_id, purchase_number, purchased_at, total_minor, amount_paid_minor"
      )
      .eq("business_id", businessId)
      .eq("supplier_id", supplier.id)
      .order("purchased_at", { ascending: false });

    if (purchasesError) throw purchasesError;

    const supplierPurchases = (purchases || []) as SupplierPurchase[];
    const purchaseIds = supplierPurchases.map((purchase) => purchase.id);

    let payments: SupplierPaymentRecord[] = [];

    if (purchaseIds.length > 0) {
      const { data: paymentData, error: paymentsError } = await supabase
        .from("supplier_payments")
        .select(
          "id, purchase_id, amount_minor, payment_method, notes, paid_at"
        )
        .in("purchase_id", purchaseIds)
        .order("paid_at", { ascending: false });

      if (paymentsError) throw paymentsError;

      payments = (paymentData || []) as SupplierPaymentRecord[];
    }

    setSupplierFinancials({
      purchases: supplierPurchases,
      payments,
    });
  } catch (error) {
    console.error("Error loading supplier financials:", error);
    alert("Could not load supplier financial information.");
  } finally {
    setLoadingFinancials(false);
  }
}

async function loadSupplierReports() {
  if (!businessId) {
    alert("Business information is missing.");
    return;
  }

  setLoadingSupplierReports(true);

  try {
    const { data, error } = await supabase
      .from("purchases")
      .select(
        "id, supplier_id, purchase_number, purchased_at, total_minor, amount_paid_minor"
      )
      .eq("business_id", businessId);

    if (error) throw error;

    setAllSupplierPurchases((data || []) as SupplierPurchase[]);
  } catch (error) {
    console.error("Error loading supplier reports:", error);
    alert("Could not load supplier reports.");
  } finally {
    setLoadingSupplierReports(false);
  }
}

function downloadSupplierStatement(supplier: Supplier) {
  const purchases = allSupplierPurchases.filter(
    (purchase) => purchase.supplier_id === supplier.id
  );

  const totalPurchased = purchases.reduce(
    (total, purchase) => total + purchase.total_minor,
    0
  );

  const totalPaid = purchases.reduce(
    (total, purchase) => total + purchase.amount_paid_minor,
    0
  );

  const rows = [
    ["Supplier Statement"],
    ["Supplier", supplier.name],
    ["Statement Date", new Date().toLocaleDateString(undefined)],
    ["Currency", currency],
    [],
    ["Purchase Number", "Purchase Date", "Purchase Amount", "Amount Paid", "Outstanding"],
    ...purchases.map((purchase) => [
      purchase.purchase_number,
      new Date(purchase.purchased_at).toLocaleDateString(undefined),
      (purchase.total_minor / 100).toFixed(2),
      (purchase.amount_paid_minor / 100).toFixed(2),
      ((purchase.total_minor - purchase.amount_paid_minor) / 100).toFixed(2),
    ]),
    [],
    ["Total Purchases", (totalPurchased / 100).toFixed(2)],
    ["Total Paid", (totalPaid / 100).toFixed(2)],
    ["Outstanding Balance", ((totalPurchased - totalPaid) / 100).toFixed(2)],
  ];

  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? "");
          return `"${value.replace(/"/g, '""')}"`;
        })
        .join(",")
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${supplier.name.replace(/[^a-z0-9]/gi, "_")}_statement.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

function downloadSupplierStatementPDF(supplier: Supplier) {
  const doc = new jsPDF();

  const purchases = allSupplierPurchases.filter(
    (purchase) => purchase.supplier_id === supplier.id
  );

  const totalPurchased = purchases.reduce(
    (total, purchase) => total + purchase.total_minor,
    0
  );

  const totalPaid = purchases.reduce(
    (total, purchase) => total + purchase.amount_paid_minor,
    0
  );

  const outstanding = totalPurchased - totalPaid;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  let y = 20;

  // Document heading
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("BIZPILOT", 15, y);

  y += 9;

  doc.setFontSize(15);
  doc.text("SUPPLIER STATEMENT", 15, y);

  y += 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Supplier: ${supplier.name}`, 15, y);

  y += 6;
  doc.text(
    `Statement Date: ${new Date().toLocaleDateString(undefined)}`,
    15,
    y
  );

  y += 6;
  doc.text(`Currency: ${currency}`, 15, y);

  y += 12;

  // Purchase table heading
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);

  doc.text("Purchase", 15, y);
  doc.text("Date", 55, y);
  doc.text("Amount", 88, y);
  doc.text("Paid", 130, y);
  doc.text("Balance", 168, y);

  y += 3;
  doc.line(15, y, pageWidth - 15, y);
  y += 7;

  // Purchase records
  doc.setFont("helvetica", "normal");

  purchases.forEach((purchase) => {
    if (y > pageHeight - 35) {
      doc.addPage();
      y = 20;
    }

    const balance =
      purchase.total_minor - purchase.amount_paid_minor;

    doc.text(
      String(purchase.purchase_number).slice(0, 18),
      15,
      y
    );

    doc.text(
      new Date(purchase.purchased_at).toLocaleDateString(undefined),
      55,
      y
    );

    doc.text(
      formatFinancialAmount(purchase.total_minor),
      88,
      y
    );

    doc.text(
      formatFinancialAmount(purchase.amount_paid_minor),
      130,
      y
    );

    doc.text(
      formatFinancialAmount(balance),
      168,
      y
    );

    y += 8;
  });

  // Financial summary
  if (y > pageHeight - 45) {
    doc.addPage();
    y = 20;
  }

  y += 8;
  doc.line(15, y, pageWidth - 15, y);
  y += 10;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);

  doc.text(
    `Total Purchases: ${formatFinancialAmount(totalPurchased)}`,
    15,
    y
  );

  y += 8;

  doc.text(
    `Total Paid: ${formatFinancialAmount(totalPaid)}`,
    15,
    y
  );

  y += 8;

  doc.text(
    `Outstanding Balance: ${formatFinancialAmount(outstanding)}`,
    15,
    y
  );

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);

  doc.text(
    "Generated by BizPilot",
    15,
    pageHeight - 12
  );

  const filename = `${supplier.name.replace(
    /[^a-z0-9]/gi,
    "_"
  )}_statement.pdf`;

  doc.save(filename);
}

  async function saveSupplier(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim()) {
      alert("Supplier name is required.");
      return;
    }

    if (!businessId) {
      alert("Business information is missing.");
      return;
    }

    setSaving(true);

    const supplierData = {
      business_id: businessId,
      name: name.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      address: address.trim() || null,
      notes: notes.trim() || null,
    };

    let error;

    if (editingId) {
      const result = await supabase
        .from("suppliers")
        .update(supplierData)
        .eq("id", editingId)
        .eq("business_id", businessId);

      error = result.error;
    } else {
      const result = await supabase
        .from("suppliers")
        .insert(supplierData);

      error = result.error;
    }

    if (error) {
      alert(error.message);
    } else {
      alert(editingId ? "Supplier updated." : "Supplier added.");
      resetForm();
      await loadSuppliers();
    }

    setSaving(false);
  }

  function editSupplier(supplier: Supplier) {
    setEditingId(supplier.id);
    setName(supplier.name);
    setPhone(supplier.phone || "");
    setEmail(supplier.email || "");
    setAddress(supplier.address || "");
    setNotes(supplier.notes || "");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleSupplier(supplier: Supplier) {
    const action = supplier.is_active ? "deactivate" : "reactivate";

    if (!confirm(`Are you sure you want to ${action} ${supplier.name}?`)) {
      return;
    }

    const { error } = await supabase
      .from("suppliers")
      .update({ is_active: !supplier.is_active })
      .eq("id", supplier.id)
      .eq("business_id", businessId);

    if (error) {
      alert(error.message);
    } else {
      await loadSuppliers();
    }
  }

  const filteredSuppliers = suppliers.filter((supplier) => {
    const term = search.toLowerCase();

    return (
      supplier.name.toLowerCase().includes(term) ||
      (supplier.phone || "").toLowerCase().includes(term) ||
      (supplier.email || "").toLowerCase().includes(term)
    );
  });

  const activeCount = suppliers.filter((s) => s.is_active).length;

  const totalPurchasesMinor =
  supplierFinancials?.purchases.reduce(
    (total, purchase) => total + purchase.total_minor,
    0
  ) || 0;

const totalPaidMinor =
  supplierFinancials?.purchases.reduce(
    (total, purchase) => total + purchase.amount_paid_minor,
    0
  ) || 0;

const outstandingMinor = totalPurchasesMinor - totalPaidMinor;

const businessTotalPurchasesMinor = allSupplierPurchases.reduce(
  (total, purchase) => total + purchase.total_minor,
  0
);

const businessTotalPaidMinor = allSupplierPurchases.reduce(
  (total, purchase) => total + purchase.amount_paid_minor,
  0
);

const businessOutstandingMinor =
  businessTotalPurchasesMinor - businessTotalPaidMinor;

const supplierBalances = suppliers
  .map((supplier) => {
    const purchases = allSupplierPurchases.filter(
      (purchase) => purchase.supplier_id === supplier.id
    );

    const totalPurchased = purchases.reduce(
      (total, purchase) => total + purchase.total_minor,
      0
    );

    const totalPaid = purchases.reduce(
      (total, purchase) => total + purchase.amount_paid_minor,
      0
    );

    return {
      ...supplier,
      totalPurchased,
      totalPaid,
      outstanding: totalPurchased - totalPaid,
    };
  })
  .sort((a, b) => b.outstanding - a.outstanding);

const fullyPaidSuppliers = supplierBalances.filter(
  (supplier) => supplier.totalPurchased > 0 && supplier.outstanding === 0
);

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl space-y-6">        
          <header className="relative rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 to-cyan-50 p-6 pr-16 shadow-sm">
  <Sidebar />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold tracking-wider text-teal-600">
                  BIZPILOT / SUPPLIERS
                </p>

                <h1 className="mt-2 text-3xl font-bold text-[#0B1730]">
                  Supplier Management
                </h1>

                <p className="mt-2 text-gray-500">
                  Manage your suppliers and their contact information.
                </p>
              </div>

              <a
                href="/"
                className="rounded-xl border border-teal-200 bg-white px-5 py-2.5 text-sm font-semibold text-teal-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-600 hover:text-white hover:shadow-md"
              >
                ← Back to Dashboard
              </a>
            </div>
          </header>        
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-teal-300">
                <p className="text-xs sm:text-sm font-semibold text-teal-700">
                  Total Suppliers
                </p>
                <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-[#0B1730]">
                  {suppliers.length}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-300">
                <p className="text-xs sm:text-sm font-semibold text-emerald-700">
                  Active Suppliers
                </p>
                <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-emerald-800">
                  {activeCount}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-slate-300">
                <p className="text-xs sm:text-sm font-semibold text-slate-600">
                  Inactive Suppliers
                </p>
                <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-slate-700">
                  {suppliers.length - activeCount}
                </p>
              </div>
            </div>

                <section className="rounded-xl border bg-white p-6">
          <div className="mb-5">
            <h2 className="text-xl font-semibold">
              Supplier Financial Reports
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Business-wide supplier spending and outstanding balances.
            </p>
          </div>

          {loadingSupplierReports ? (
            <p className="py-6 text-center text-gray-500">
              Loading supplier reports...
            </p>
          ) : (
            <>
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border bg-gray-50 p-5">
                  <p className="text-sm text-gray-500">Total Purchases</p>
                  <p className="mt-2 text-xl font-bold">
                    {formatFinancialAmount(businessTotalPurchasesMinor)}
                  </p>
                </div>

                <div className="rounded-xl border bg-gray-50 p-5">
                  <p className="text-sm text-gray-500">Total Paid</p>
                  <p className="mt-2 text-xl font-bold text-green-600">
                    {formatFinancialAmount(businessTotalPaidMinor)}
                  </p>
                </div>

                <div className="rounded-xl border bg-gray-50 p-5">
                  <p className="text-sm text-gray-500">Outstanding Debt</p>
                  <p className="mt-2 text-xl font-bold text-red-600">
                    {formatFinancialAmount(businessOutstandingMinor)}
                  </p>
                </div>
              </div>

              <h3 className="mb-3 text-lg font-semibold">
                Suppliers Ranked by Outstanding Balance
              </h3>

              {supplierBalances.length === 0 ? (
                <p className="py-4 text-gray-500">
                  No supplier records available.
                </p>
              ) : (
                <div className="mb-8 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b text-gray-500">
                        <th className="p-3">Supplier</th>
                        <th className="p-3">Total Purchases</th>
                        <th className="p-3">Total Paid</th>
                        <th className="p-3">Outstanding</th>
                        <th className="p-3">Statement</th>
                      </tr>
                    </thead>
                    <tbody>
                      {supplierBalances.map((supplier) => (
                        <tr key={supplier.id} className="border-b last:border-0">
                          <td className="p-3 font-medium">{supplier.name}</td>
                          <td className="p-3">
                            {formatFinancialAmount(supplier.totalPurchased)}
                          </td>
                          <td className="p-3 text-green-600">
                            {formatFinancialAmount(supplier.totalPaid)}
                          </td>
                          <td className="p-3 font-semibold text-red-600">
                            {formatFinancialAmount(supplier.outstanding)}
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => downloadSupplierStatement(supplier)}
                              className="rounded-lg bg-blue-500 px-3 py-1 text-white hover:bg-blue-600"
                            >
                              Download CSV
                            </button>
                            <button
                            type="button"
                            onClick={() => downloadSupplierStatementPDF(supplier)}
                            className="mt-2 rounded-lg bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                          >
                            Print PDF
                          </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h3 className="mb-3 text-lg font-semibold">
                Fully Paid Suppliers
              </h3>

              {fullyPaidSuppliers.length === 0 ? (
                <p className="py-4 text-gray-500">
                  No fully paid supplier accounts yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {fullyPaidSuppliers.map((supplier) => (
                    <div
                      key={supplier.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                    >
                      <span className="font-medium">{supplier.name}</span>
                      <span className="text-sm font-medium text-green-600">
                        Fully Paid
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <section className="rounded-xl border bg-white p-6">
          <h2 className="mb-4 text-xl font-semibold">
            {editingId ? "Edit Supplier" : "Add New Supplier"}
          </h2>

          <form onSubmit={saveSupplier} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Supplier Name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter supplier name"
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Phone Number
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 0712345678"
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="supplier@example.com"
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Address
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Supplier location"
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional information about this supplier"
                rows={3}
                className="w-full rounded-lg border px-3 py-2"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Supplier"
                  : "Add Supplier"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border px-5 py-2"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-xl border bg-white p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-xl font-semibold">Your Suppliers</h2>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search suppliers..."
              className="rounded-lg border px-3 py-2"
            />
          </div>

          {loading ? (
            <p className="py-8 text-center text-gray-500">
              Loading suppliers...
            </p>
          ) : filteredSuppliers.length === 0 ? (
            <p className="py-8 text-center text-gray-500">
              No suppliers found. Add your first supplier above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="p-3">Supplier</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSuppliers.map((supplier) => (
                    <tr key={supplier.id} className="border-b last:border-0">
                      <td className="p-3 font-medium">{supplier.name}</td>
                      <td className="p-3">{supplier.phone || "—"}</td>
                      <td className="p-3">{supplier.email || "—"}</td>
                      <td className="p-3">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${
                            supplier.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {supplier.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={() => editSupplier(supplier)}
                            className="font-medium text-blue-600 hover:underline"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => toggleSupplier(supplier)}
                            className="font-medium text-gray-600 hover:underline"
                          >
                            {supplier.is_active ? "Deactivate" : "Reactivate"}
                          </button>

                          <button
                            type="button"
                            onClick={() => loadSupplierFinancials(supplier)}
                            className="rounded-md bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
                          >
                            View Financials
                          </button>

                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
                </section>

        {selectedSupplier && (
          <section className="rounded-xl border bg-white p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">
                  Supplier Financials
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Financial overview for {selectedSupplier.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedSupplier(null);
                  setSupplierFinancials(null);
                }}
                className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            {loadingFinancials ? (
              <p className="py-8 text-center text-gray-500">
                Loading supplier financials...
              </p>
            ) : supplierFinancials ? (
              <>
                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border bg-gray-50 p-5">
                    <p className="text-sm text-gray-500">Total Purchases</p>
                    <p className="mt-2 text-xl font-bold">
                      {formatFinancialAmount(totalPurchasesMinor)}
                    </p>
                  </div>

                  <div className="rounded-xl border bg-gray-50 p-5">
                    <p className="text-sm text-gray-500">Total Paid</p>
                    <p className="mt-2 text-xl font-bold text-green-600">
                      {formatFinancialAmount(totalPaidMinor)}
                    </p>
                  </div>

                  <div className="rounded-xl border bg-gray-50 p-5">
                    <p className="text-sm text-gray-500">Outstanding Balance</p>
                    <p className="mt-2 text-xl font-bold text-red-600">
                      {formatFinancialAmount(outstandingMinor)}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="mb-4 text-lg font-semibold">
                    Payment History
                  </h3>

                  {supplierFinancials.payments.length === 0 ? (
                    <p className="py-6 text-center text-gray-500">
                      No payments recorded for this supplier yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b text-gray-500">
                            <th className="p-3">Date</th>
                            <th className="p-3">Purchase</th>
                            <th className="p-3">Payment Method</th>
                            <th className="p-3">Notes</th>
                            <th className="p-3 text-right">Amount Paid</th>
                          </tr>
                        </thead>

                        <tbody>
                          {supplierFinancials.payments.map((payment) => {
                            const purchase = supplierFinancials.purchases.find(
                              (item) => item.id === payment.purchase_id
                            );

                            return (
                              <tr key={payment.id} className="border-b last:border-0">
                                <td className="p-3">
                                  {new Date(payment.paid_at).toLocaleDateString(undefined)}
                                </td>
                                <td className="p-3">
                                  {purchase?.purchase_number || "—"}
                                </td>
                                <td className="p-3">
                                  {payment.payment_method.replace(/_/g, " ")}
                                </td>
                                <td className="p-3">
                                  {payment.notes || "—"}
                                </td>
                                <td className="p-3 text-right font-medium">
                                  {formatFinancialAmount(payment.amount_minor)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </section>
        )}

      </div>
    </main>
  );
}
