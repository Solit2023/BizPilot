
"use client";

import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import { createClient } from "@/lib/supabase/client";
import { confirmAction, notify } from "@/lib/toast";
import { PageHeader } from "@/components/ui";
import Link from "next/link";
import ScrollReveal from "@/components/ScrollReveal";

type Business = {
  id: string;
  name: string;
};

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
};

type Sale = {
  id: string;
  sale_number: string;
  sold_at: string;
  currency: string;
  total_minor: number;
  amount_paid_minor: number;
  payment_method: string;
  additional_paid_minor: number;
};

type CustomerPayment = {
  id: string;
  sale_id: string;
  amount_minor: number;
  payment_method: string;
  notes: string | null;
  received_at: string;
};


function formatCustomerMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}

export default function CustomersPage() {
  const supabase = createClient();

  const [business, setBusiness] = useState<Business | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [customerFilter, setCustomerFilter] = useState("all");
 const [allCustomerSales, setAllCustomerSales] = useState<
  (Sale & { customer_id: string | null })[]
>([]);
  const [loadingCustomerReports, setLoadingCustomerReports] = useState(false);
const customerCurrencyReports = Object.values(
  allCustomerSales.reduce<
    Record<
      string,
      {
        currency: string;
        purchases: number;
        spent: number;
        paid: number;
        outstanding: number;
      }
    >
  >((reports, sale) => {
    const currency = sale.currency;

    if (!reports[currency]) {
      reports[currency] = {
        currency,
        purchases: 0,
        spent: 0,
        paid: 0,
        outstanding: 0,
      };
    }

    const total = Number(sale.total_minor);
    const paid =
      Number(sale.amount_paid_minor) +
      Number(sale.additional_paid_minor);

    reports[currency].purchases += 1;
    reports[currency].spent += total;
    reports[currency].paid += paid;
    reports[currency].outstanding += total - paid;

    return reports;
  }, {})
);

const customerFinancialRows = Object.values(
  allCustomerSales.reduce<
    Record<
      string,
      {
        customerId: string;
        customerName: string;
        currency: string;
        purchases: number;
        spent: number;
        paid: number;
        outstanding: number;
      }
    >
  >((rows, sale) => {
    if (!sale.customer_id) return rows;

    const customer = customers.find(
      (item) => item.id === sale.customer_id
    );

    const key = `${sale.customer_id}-${sale.currency}`;

    if (!rows[key]) {
      rows[key] = {
        customerId: sale.customer_id,
        customerName: customer?.name || "Unknown customer",
        currency: sale.currency,
        purchases: 0,
        spent: 0,
        paid: 0,
        outstanding: 0,
      };
    }

    const total = Number(sale.total_minor);
    const paid =
      Number(sale.amount_paid_minor) +
      Number(sale.additional_paid_minor);

    rows[key].purchases += 1;
    rows[key].spent += total;
    rows[key].paid += paid;
    rows[key].outstanding += total - paid;

    return rows;
  }, {})
)
  .filter((row) => row.outstanding > 0)
  .sort((a, b) => b.outstanding - a.outstanding);

  const [editingCustomer, setEditingCustomer] =
    useState<Customer | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [viewingCustomer, setViewingCustomer] =
  useState<Customer | null>(null);

  const [customerSales, setCustomerSales] = useState<Sale[]>([]);
  const [customerPayments, setCustomerPayments] = useState<CustomerPayment[]>([]);
  const [loadingCustomerPayments, setLoadingCustomerPayments] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);
  const [loadingCustomerSales, setLoadingCustomerSales] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
  if (business?.id) {
    loadCustomerReports();
  }
}, [business?.id]);

  async function loadCustomers() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please sign in to manage customers.");
        return;
      }

      const { data: membership, error: membershipError } =
        await supabase
          .from("business_members")
          .select("business_id")
          .eq("user_id", user.id)
          .limit(1)
          .single();

      if (membershipError || !membership) {
        setError("No business membership found for this account.");
        return;
      }

      const { data: businessData, error: businessError } =
        await supabase
          .from("businesses")
          .select("id, name")
          .eq("id", membership.business_id)
          .single();

      if (businessError || !businessData) {
        setError("Could not load your business details.");
        return;
      }

      setBusiness(businessData);

      const { data: customerData, error: customerError } =
        await supabase
          .from("customers")
          .select("id, name, phone, email, notes, created_at")
          .eq("business_id", businessData.id)
          .order("created_at", { ascending: false });

      if (customerError) {
        setError(customerError.message);
        return;
      }

      setCustomers(customerData || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setEditingCustomer(null);
    setName("");
    setPhone("");
    setEmail("");
    setNotes("");
  }
  async function loadCustomerReports() {
  if (!business) return;

  setLoadingCustomerReports(true);

  try {
    const { data: sales, error: salesError } = await supabase
      .from("sales")
      .select(
        "id, sale_number, sold_at, currency, total_minor, amount_paid_minor, payment_method, customer_id"
      )
      .eq("business_id", business.id)
      .not("customer_id", "is", null)
      .order("sold_at", { ascending: false });

    if (salesError) {
      setError(salesError.message);
      return;
    }

    const allSales = sales || [];

    if (allSales.length === 0) {
      setAllCustomerSales([]);
      return;
    }

    const saleIds = allSales.map((sale) => sale.id);

    const { data: payments, error: paymentsError } = await supabase
      .from("customer_payments")
      .select("sale_id, amount_minor")
      .eq("business_id", business.id)
      .in("sale_id", saleIds);

    if (paymentsError) {
      setError(paymentsError.message);
      return;
    }

    const paymentTotals: Record<string, number> = {};

    (payments || []).forEach((payment) => {
      paymentTotals[payment.sale_id] =
        (paymentTotals[payment.sale_id] || 0) +
        Number(payment.amount_minor);
    });

    const updatedSales = allSales.map((sale) => ({
      ...sale,
      additional_paid_minor: paymentTotals[sale.id] || 0,
    }));

    setAllCustomerSales(updatedSales);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Could not load customer financial reports."
    );
  } finally {
    setLoadingCustomerReports(false);
  }
}

function downloadCustomerStatementCSV(
  customerId: string,
  currency: string
) {
  const customer = customers.find(
    (item) => item.id === customerId
  );

  if (!customer) return;

  const sales = allCustomerSales.filter(
    (sale) =>
      sale.customer_id === customerId &&
      sale.currency === currency
  );

  if (sales.length === 0) return;

  const rows = [
    ["BizPilot Customer Statement"],
    ["Customer", customer.name],
    ["Statement Date", new Date().toISOString().slice(0, 10)],
    ["Currency", currency],
    [],
    [
      "Purchase Number",
      "Purchase Date",
      "Total",
      "Initial Payment",
      "Additional Payments",
      "Total Paid",
      "Outstanding Balance",
    ],
  ];

  let totalSpent = 0;
  let totalPaid = 0;
  let totalOutstanding = 0;

  sales.forEach((sale) => {
    const spent = Number(sale.total_minor);
    const initialPaid = Number(sale.amount_paid_minor);
    const additionalPaid = Number(sale.additional_paid_minor);
    const paid = initialPaid + additionalPaid;
    const outstanding = spent - paid;

    totalSpent += spent;
    totalPaid += paid;
    totalOutstanding += outstanding;

    rows.push([
  sale.sale_number,
  new Date(sale.sold_at).toLocaleDateString(undefined),
  `${currency} ${(spent / 100).toFixed(2)}`,
    `${currency} ${(initialPaid / 100).toFixed(2)}`,
    `${currency} ${(additionalPaid / 100).toFixed(2)}`,
    `${currency} ${(paid / 100).toFixed(2)}`,
    `${currency} ${(outstanding / 100).toFixed(2)}`,
]);
  });

  rows.push([]);
  rows.push([
    "TOTALS",
    "",
    `${currency} ${(totalSpent / 100).toFixed(2)}`,
    "",
    "",
    `${currency} ${(totalPaid / 100).toFixed(2)}`,
    `${currency} ${(totalOutstanding / 100).toFixed(2)}`,
  ]);

  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          const text = String(value ?? "");
          return `"${text.replace(/"/g, '""')}"`;
        })
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${customer.name.replace(/[^a-z0-9]/gi, "_")}_${currency}_statement.csv`;

  link.click();

  URL.revokeObjectURL(url);
}

function downloadCustomerStatementPDF(
  customerId: string,
  currency: string
) {
  const customer = customers.find(
    (item) => item.id === customerId
  );

  if (!customer) return;

  const sales = allCustomerSales.filter(
    (sale) =>
      sale.customer_id === customerId &&
      sale.currency === currency
  );

  if (sales.length === 0) return;

  const doc = new jsPDF();

  let totalSpent = 0;
  let totalPaid = 0;
  let totalOutstanding = 0;

  doc.setFontSize(20);
  doc.text("BizPilot Customer Statement", 14, 20);

  doc.setFontSize(11);
  doc.text(`Customer: ${customer.name}`, 14, 32);
  doc.text(
    `Statement Date: ${new Date().toLocaleDateString(undefined)}`,
    14,
    40
  );
  doc.text(`Currency: ${currency}`, 14, 48);

  let y = 62;

  doc.setFontSize(9);
  doc.text("Purchase Number", 14, y);
  doc.text("Date", 75, y);
  doc.text("Total", 105, y);
  doc.text("Paid", 140, y);
  doc.text("Balance", 170, y);

  y += 7;

  sales.forEach((sale) => {
    const spent = Number(sale.total_minor);
    const paid =
      Number(sale.amount_paid_minor) +
      Number(sale.additional_paid_minor);
    const outstanding = spent - paid;

    totalSpent += spent;
    totalPaid += paid;
    totalOutstanding += outstanding;

    if (y > 270) {
      doc.addPage();
      y = 20;
    }

    doc.setFontSize(8);
    doc.text(sale.sale_number, 14, y);
    doc.text(new Date(sale.sold_at).toLocaleDateString(undefined), 75, y);
    doc.text(formatCustomerMoney(spent, currency), 105, y);
    doc.text(formatCustomerMoney(paid, currency), 140, y);
    doc.text(formatCustomerMoney(outstanding, currency), 170, y);
    doc.setFontSize(9);

    y += 8;
  });

  if (y > 255) {
    doc.addPage();
    y = 20;
  }

  y += 8;

  doc.setFontSize(11);
  doc.text("STATEMENT TOTALS", 14, y);

  y += 9;

  doc.setFontSize(10);
  doc.text(
    `Total spent: ${formatCustomerMoney(totalSpent, currency)}`,
    14,
    y
  );

  y += 8;

  doc.text(
    `Total paid: ${formatCustomerMoney(totalPaid, currency)}`,
    14,
    y
  );

  y += 8;

  doc.text(
    `Outstanding balance: ${formatCustomerMoney(totalOutstanding, currency)}`,
    14,
    y
  );

  doc.setFontSize(8);
  doc.text("Generated by BizPilot", 14, 285);

  doc.save(
    `${customer.name.replace(/[^a-z0-9]/gi, "_")}_${currency}_statement.pdf`
  );
}

  async function saveCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!business) {
      setError("Business information is unavailable.");
      return;
    }

    if (!name.trim()) {
      setError("Customer name is required.");
      return;
    }

    setSaving(true);

    try {
      const customerDetails = {
        name: name.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
        notes: notes.trim() || null,
      };

      if (editingCustomer) {
        const { error: updateError } = await supabase
          .from("customers")
          .update(customerDetails)
          .eq("id", editingCustomer.id)
          .eq("business_id", business.id);

        if (updateError) {
          setError(updateError.message);
          return;
        }

        setSuccess("Customer updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("customers")
          .insert({
            business_id: business.id,
            ...customerDetails,
          });

        if (insertError) {
          setError(insertError.message);
          return;
        }

        setSuccess("Customer added successfully.");
      }

      resetForm();
      await loadCustomers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save customer."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteCustomer(customer: Customer) {
    const confirmed = await confirmAction(
      `Are you sure you want to delete ${customer.name}?`
    );

    if (!confirmed || !business) return;

    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("customers")
      .delete()
      .eq("id", customer.id)
      .eq("business_id", business.id);

    if (deleteError) {
      setError(
        deleteError.message.includes("foreign key")
          ? "This customer has sales records and cannot be deleted. You can edit their details instead."
          : deleteError.message
      );
      return;
    }

    setSuccess("Customer deleted successfully.");
    await loadCustomers();
  }
async function recordCustomerPayment() {
  if (!business || !selectedSale) {
    setError("Please select a sale first.");
    return;
  }

  const amount = Number(paymentAmount);

  if (!Number.isFinite(amount) || amount <= 0) {
    setError("Enter a valid payment amount.");
    return;
  }

  // Tolerance check: binary floats make e.g. 19.99 * 100 ===
  // 1998.9999999999998, so strict equality would reject valid payments.
  if (Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-8) {
    setError("Payment amount cannot have more than 2 decimal places.");
    return;
  }

  const amountMinor = Math.round(amount * 100);

  const balanceMinor =
    selectedSale.total_minor -
    selectedSale.amount_paid_minor -
    selectedSale.additional_paid_minor;

  if (amountMinor > balanceMinor) {
    setError(
      `Payment cannot exceed the outstanding balance of ${formatCustomerMoney(
        balanceMinor,
        selectedSale.currency
      )}.`
    );
    return;
  }

  setSavingPayment(true);
  setError("");

  try {
    const { error: paymentError } = await supabase.rpc(
      "record_customer_payment",
      {
        p_business_id: business.id,
        p_sale_id: selectedSale.id,
        p_amount_minor: amountMinor,
        p_payment_method: paymentMethod,
        p_notes: paymentNotes.trim() || null,
      }
    );

    if (paymentError) {
      throw paymentError;
    }

    notify("Customer payment recorded successfully.");

    setPaymentAmount("");
    setPaymentNotes("");
    setSelectedSale(null);

    if (viewingCustomer) {
      await viewCustomerHistory(viewingCustomer);
    }

    await loadCustomerReports();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Could not record customer payment."
    );
  } finally {
    setSavingPayment(false);
  }
}
async function viewCustomerHistory(customer: Customer) {
  if (!business) {
    setError("Business information is unavailable.");
    return;
  }

  setViewingCustomer(customer);
  setCustomerSales([]);
  setCustomerPayments([]);
  setLoadingCustomerSales(true);
  setError("");

  try {
    const { data, error: salesError } = await supabase
      .from("sales")
      .select(
        "id, sale_number, sold_at, currency, total_minor, amount_paid_minor, payment_method"
      )
      .eq("business_id", business.id)
      .eq("customer_id", customer.id)
      .order("sold_at", { ascending: false });

    if (salesError) {
      setError(salesError.message);
      return;
    }

    const sales = data || [];

    if (sales.length === 0) {
      setCustomerSales([]);
      return;
    }

    const saleIds = sales.map((sale) => sale.id);

    const { data: payments, error: paymentsError } = await supabase
      .from("customer_payments")
      .select(
     "id, sale_id, amount_minor, payment_method, notes, received_at"
      )
      .eq("business_id", business.id)
      .in("sale_id", saleIds);

    if (paymentsError) {
      setError(paymentsError.message);
      return;
    }

    const paymentTotals: Record<string, number> = {};

    (payments || []).forEach((payment) => {
      paymentTotals[payment.sale_id] =
        (paymentTotals[payment.sale_id] || 0) +
        Number(payment.amount_minor);
    });

    const updatedSales: Sale[] = sales.map((sale) => ({
      ...sale,
      additional_paid_minor: paymentTotals[sale.id] || 0,
    }));

    setCustomerSales(updatedSales);
    setCustomerPayments((payments || []) as CustomerPayment[]);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Could not load customer purchase history."
    );
  } finally {
    setLoadingCustomerSales(false);
  }
}


  function startEditing(customer: Customer) {
    setEditingCustomer(customer);
    setName(customer.name);
    setPhone(customer.phone || "");
    setEmail(customer.email || "");
    setNotes(customer.notes || "");
    setError("");
    setSuccess("");
  }

  const filteredCustomers = customers.filter((customer) => {
    const query = search.toLowerCase();

    const matchesSearch =
      customer.name.toLowerCase().includes(query) ||
      (customer.phone || "").toLowerCase().includes(query) ||
      (customer.email || "").toLowerCase().includes(query);

    const customerSales = allCustomerSales.filter(
      (sale) => sale.customer_id === customer.id
    );

    const hasOutstandingBalance = customerSales.some(
      (sale) =>
        Number(sale.total_minor) -
          Number(sale.amount_paid_minor) -
          Number(sale.additional_paid_minor) >
        0
    );

    const matchesFilter =
      customerFilter === "all" ||
      (customerFilter === "outstanding" && hasOutstandingBalance) ||
      (customerFilter === "paid" &&
        customerSales.length > 0 &&
        !hasOutstandingBalance) ||
      (customerFilter === "recent" &&
        new Date(customer.created_at).getTime() >=
          Date.now() - 30 * 24 * 60 * 60 * 1000);

    return matchesSearch && matchesFilter;
  });

  return (
   <div className="space-y-6">
        <PageHeader eyebrow="BizPilot / Customers" title="Customer Management" subtitle="Manage your business customers and their contact information." />


        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-5">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-lg mb-5">
            {success}
          </div>
        )}

                <ScrollReveal>
                <section className="bg-white border rounded-xl p-6 mb-8">
                  <h2 className="text-lg sm:text-xl font-bold mb-5">
                    {editingCustomer ? "Edit customer" : "Add a customer"}
                  </h2>

                  <form
                    onSubmit={saveCustomer}
                    className="grid grid-cols-1 md:grid-cols-2 gap-4"
                  >
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Customer name *
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter customer name"
                        className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                      />
                    </label>

                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Phone number
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 07XXXXXXXX"
                        className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                      />
                    </label>

                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Email address
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="customer@example.com"
                        className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                      />
                    </label>

                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Notes
                      <input
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Optional customer notes"
                        className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={saving}
                      className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg p-3 font-semibold disabled:opacity-50"
                    >
                      {saving
                        ? "Saving..."
                        : editingCustomer
                          ? "Update customer"
                          : "Add customer"}
                    </button>

                    {editingCustomer && (
                      <button
                        type="button"
                        onClick={resetForm}
                        disabled={saving}
                        className="border rounded-lg p-3 font-semibold hover:bg-gray-50"
                      >
                        Cancel editing
                      </button>
                    )}
                  </form>
                </section>
                </ScrollReveal>

                <ScrollReveal>
                <section className="bg-white border rounded-xl p-6 mb-6">
                  <h2 className="text-lg sm:text-xl font-bold mb-2">
                    Customer Financial Reports
                  </h2>

                  <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-5">
                    Business-wide purchases, payments and outstanding balances,
                    grouped by transaction currency.
                  </p>

                  {loadingCustomerReports ? (
                    <p className="text-slate-500 dark:text-slate-400">Loading customer reports...</p>
                  ) : customerCurrencyReports.length === 0 ? (
                    <p className="text-slate-500 dark:text-slate-400">
                      No customer purchases available for reporting yet.
                    </p>
                  ) : (
            <div className="space-y-5">
              {customerCurrencyReports.map((report) => (
                <div
                  key={report.currency}
                  className="rounded-lg border border-slate-200 dark:border-white/10 p-4 bg-white dark:bg-navy-800/50"
                >
                  <h3 className="font-bold text-lg mb-4 text-slate-900 dark:text-white">
                    {report.currency} Summary
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <ScrollReveal key={`${report.currency}-purchases`} delay={0}>
                    <div className="rounded-lg bg-slate-50 dark:bg-navy-800/50 p-3">
                      <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">Total purchases</p>
                      <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        {report.purchases}
                      </p>
                    </div>
                    </ScrollReveal>

                    <ScrollReveal key={`${report.currency}-spent`} delay={0.05}>
                    <div className="rounded-lg bg-slate-50 dark:bg-navy-800/50 p-3">
                      <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">Total spent</p>
                      <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        {formatCustomerMoney(report.spent, report.currency)}
                      </p>
                    </div>
                    </ScrollReveal>

                    <ScrollReveal key={`${report.currency}-paid`} delay={0.1}>
                    <div className="rounded-lg bg-slate-50 dark:bg-navy-800/50 p-3">
                      <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">Total paid</p>
                      <p className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCustomerMoney(report.paid, report.currency)}
                      </p>
                    </div>
                    </ScrollReveal>

                    <ScrollReveal key={`${report.currency}-outstanding`} delay={0.15}>
                    <div className="rounded-lg bg-slate-50 dark:bg-navy-800/50 p-3">
                      <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">Outstanding balance</p>
                      <p className="text-lg sm:text-xl font-bold text-rose-600 dark:text-rose-400">
                        {formatCustomerMoney(
                          report.outstanding,
                          report.currency
                        )}
                      </p>
                    </div>
                    </ScrollReveal>
                  </div>
                </div>
              ))}
            </div>
          )}

                  <div className="mt-6">
            <h3 className="text-lg font-bold mb-4">
              Outstanding Balances by Customer
            </h3>

            {customerFinancialRows.length === 0 ? (
              <p className="text-gray-500">
                No individual customer balances available yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-navy-800/50 text-left">
                      <th className="p-3 border border-slate-200 dark:border-white/10">Customer</th>
                      <th className="p-3 border border-slate-200 dark:border-white/10">Currency</th>
                      <th className="p-3 border border-slate-200 dark:border-white/10">Purchases</th>
                      <th className="p-3 border border-slate-200 dark:border-white/10">Total spent</th>
                      <th className="p-3 border border-slate-200 dark:border-white/10">Total paid</th>
                      <th className="p-3 border border-slate-200 dark:border-white/10">Outstanding</th>
                      <th className="p-3 border border-slate-200 dark:border-white/10">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {customerFinancialRows.map((row) => (
                    <tr key={`${row.customerId}-${row.currency}`}>
                      <td className="p-3 border font-medium">
                        {row.customerName}
                      </td>

                      <td className="p-3 border">
                        {row.currency}
                      </td>

                      <td className="p-3 border">
                        {row.purchases}
                      </td>

                      <td className="p-3 border">
                        {formatCustomerMoney(row.spent, row.currency)}
                      </td>

                      <td className="p-3 border">
                        {formatCustomerMoney(row.paid, row.currency)}
                      </td>

                      <td className="p-3 border font-semibold">
                        {formatCustomerMoney(row.outstanding, row.currency)}
                      </td>

                      <td className="p-3 border">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              downloadCustomerStatementCSV(row.customerId, row.currency)
                            }
                            className="bg-blue-600 text-white px-3 py-2 rounded-lg text-xs font-semibold hover:bg-blue-700"
                          >
                            Download CSV
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              downloadCustomerStatementPDF(row.customerId, row.currency)
                            }
                            className="bg-red-600 text-white px-3 py-2 rounded-lg text-xs font-semibold hover:bg-red-700"
                          >
                            Download PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
        </ScrollReveal>

        <ScrollReveal>
        <section className="bg-white border border-slate-200 dark:border-white/10 dark:bg-navy-800 rounded-xl p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Customers</h2>
              <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {customers.length} registered customers
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, phone or email..."
                className="border border-slate-300 rounded-lg p-3 w-full md:w-80 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
              />

              <select
                value={customerFilter}
                onChange={(e) => setCustomerFilter(e.target.value)}
                className="border border-slate-300 rounded-lg p-3 w-full sm:w-52 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
              >
                <option value="all">All customers</option>
                <option value="outstanding">Outstanding balance</option>
                <option value="paid">Fully paid</option>
                <option value="recent">Recently added (30 days)</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p className="text-slate-500 dark:text-slate-400 py-6">Loading customers...</p>
          ) : filteredCustomers.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400 py-6">
              {search
                ? "No customers match your search."
                : "No customers registered yet. Add your first customer above."}
            </p>
          ) : (

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Phone</th>
                    <th className="py-3 pr-4">Email</th>
                    <th className="py-3 pr-4">Date added</th>
                    <th className="py-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id} className="border-b">
                      <td className="py-4 pr-4 font-medium">
                        {customer.name}
                      </td>
                      <td className="py-4 pr-4">
                        {customer.phone || "—"}
                      </td>
                      <td className="py-4 pr-4">
                        {customer.email || "—"}
                      </td>
                      <td className="py-4 pr-4">
                        {new Date(customer.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEditing(customer)}
                            className="bg-blue-50 text-blue-700 px-3 py-2 rounded-lg hover:bg-blue-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => viewCustomerHistory(customer)}
                            className="bg-green-50 text-green-700 px-3 py-2 rounded-lg hover:bg-green-100"
                          >
                          View History
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteCustomer(customer)}
                            className="bg-red-50 text-red-700 px-3 py-2 rounded-lg hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {viewingCustomer && (
            <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Purchase History: {viewingCustomer.name}
                  </h3>
                  <p className="text-sm text-gray-600">
                    All recorded sales linked to this customer.
                  </p>
                </div>

                  <button
                    type="button"
                    onClick={() => setViewingCustomer(null)}
                    className="rounded-lg bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    Close
                  </button>
                </div>
                {selectedSale && (
              <div className="mb-5 rounded-lg border border-blue-200 bg-white p-4">
                <h4 className="mb-3 font-semibold text-gray-900">
                  Record Payment — {selectedSale.sale_number}
                </h4>

              <p className="mb-4 text-sm text-gray-600">
                Outstanding balance:{" "}
                <strong>
                  {formatCustomerMoney(
                    selectedSale.total_minor -
                      selectedSale.amount_paid_minor -
                      selectedSale.additional_paid_minor,
                    selectedSale.currency
                  )}
                </strong>
              </p>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label className="mb-1 block text-sm font-medium">
          Payment amount ({selectedSale.currency})
        </label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={paymentAmount}
          onChange={(e) => setPaymentAmount(e.target.value)}
          className="w-full rounded-lg border px-3 py-2"
          placeholder="Enter amount"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Payment method
        </label>
        <select
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          className="w-full rounded-lg border px-3 py-2"
        >
          <option value="cash">Cash</option>
          <option value="mpesa">M-Pesa</option>
          <option value="card">Card</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="sm:col-span-2">
        <label className="mb-1 block text-sm font-medium">
          Notes (optional)
        </label>
        <textarea
          value={paymentNotes}
          onChange={(e) => setPaymentNotes(e.target.value)}
          className="w-full rounded-lg border px-3 py-2"
          rows={2}
          placeholder="Payment reference or additional notes"
        />
      </div>
    </div>

    <div className="mt-4 flex gap-2">
      <button
        type="button"
        onClick={recordCustomerPayment}
        disabled={savingPayment}
        className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {savingPayment ? "Saving..." : "Save Payment"}
      </button>

      <button
        type="button"
        onClick={() => setSelectedSale(null)}
        className="rounded-lg bg-gray-100 px-4 py-2 text-gray-700 hover:bg-gray-200"
      >
        Cancel
      </button>
    </div>
  </div>
)}

    {loadingCustomerSales ? (
      <p className="text-gray-600">Loading purchase history...</p>
    ) : customerSales.length === 0 ? (
      <p className="text-gray-600">
        No purchases have been recorded for this customer yet.
      </p>
    ) : (
      <>
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-white p-3">
            <p className="text-sm text-gray-500">Total purchases</p>
            <p className="text-lg sm:text-xl font-bold">{customerSales.length}</p>
          </div>

          <div className="rounded-lg bg-white p-3">
            <p className="text-sm text-gray-500">Total spent</p>
            <p className="text-lg sm:text-xl font-bold">
              {formatCustomerMoney(
                customerSales.reduce(
                  (sum, sale) => sum + Number(sale.total_minor),
                  0
                ),
                customerSales[0].currency
              )}
            </p>
          </div>

          <div className="rounded-lg bg-white p-3">
            <p className="text-sm text-gray-500">Outstanding balance</p>
            <p className="text-lg sm:text-xl font-bold">
                {formatCustomerMoney(
                  customerSales.reduce(
                    (sum, sale) =>
                      sum +
                      sale.total_minor -
                      sale.amount_paid_minor -
                      sale.additional_paid_minor,
                    0
                  ),
                  customerSales[0].currency
                )}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b text-gray-500">
                <th className="py-3 pr-4">Sale number</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3 pr-4">Paid</th>
                <th className="py-3 pr-4">Balance</th>
                <th className="py-3">Payment</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {customerSales.map((sale) => (
                <tr key={sale.id} className="border-b">
                  <td className="py-3 pr-4 font-medium">
                    {sale.sale_number}
                  </td>
                  <td className="py-3 pr-4">
                    {new Date(sale.sold_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 pr-4">
                    {formatCustomerMoney(sale.total_minor, sale.currency)}
                  </td>
                  <td className="py-3 pr-4">
                    {formatCustomerMoney(
                      sale.amount_paid_minor + sale.additional_paid_minor,
                      sale.currency
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    {formatCustomerMoney(
                      sale.total_minor -
                        sale.amount_paid_minor -
                        sale.additional_paid_minor,
                      sale.currency
                    )}
                  </td>
                  <td className="py-3">
                    {sale.payment_method.replace("_", " ")}
                  </td>
                  <td className="py-3">
                  {sale.total_minor -
                    sale.amount_paid_minor -
                    sale.additional_paid_minor >
                  0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSale(sale);
                        setPaymentAmount("");
                        setPaymentMethod("cash");
                        setPaymentNotes("");
                        setError("");
                      }}
                      className="rounded-lg bg-blue-50 px-3 py-2 text-blue-700 hover:bg-blue-100"
                    >
                      Record Payment
                    </button>
                  ) : (
                    <span className="text-green-600 font-medium">Paid</span>
                  )}
                </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6">
  <h4 className="mb-3 text-lg font-semibold text-gray-900">
    Additional Payment History
  </h4>

  {customerPayments.length === 0 ? (
    <p className="text-sm text-gray-500">
      No additional payments have been recorded yet.
    </p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead>
          <tr className="border-b text-gray-500">
            <th className="py-3 pr-4">Date</th>
            <th className="py-3 pr-4">Sale number</th>
            <th className="py-3 pr-4">Amount received</th>
            <th className="py-3 pr-4">Payment method</th>
            <th className="py-3">Notes</th>
          </tr>
        </thead>

        <tbody>
          {customerPayments.map((payment) => {
            const relatedSale = customerSales.find(
              (sale) => sale.id === payment.sale_id
            );

            return (
              <tr key={payment.id} className="border-b">
                <td className="py-3 pr-4">
                  {new Date(payment.received_at).toLocaleString()}
                </td>

                <td className="py-3 pr-4 font-medium">
                  {relatedSale?.sale_number || "—"}
                </td>

                <td className="py-3 pr-4 font-medium text-green-700">
                  {formatCustomerMoney(
                    payment.amount_minor,
                    relatedSale?.currency || "KES"
                  )}
                </td>

                <td className="py-3 pr-4">
                  {payment.payment_method.replace("_", " ")}
                </td>

                <td className="py-3">
                  {payment.notes || "—"}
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
    )}
  </div>
)}
        </section>
        </ScrollReveal>
      </div>
  );
}
