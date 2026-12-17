"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { notify } from "@/lib/toast";
import { PageHeader } from "@/components/ui";
import Link from "next/link";
import ScrollReveal from "@/components/ScrollReveal";

type Business = {
  id: string;
  name: string;
  base_currency: string;
};

type Sale = {
  id: string;
  sale_number: string;
  sold_at: string;
  currency: string;
  subtotal_minor: number;
  discount_minor: number;
  tax_minor: number;
  total_minor: number;
  amount_paid_minor: number;
};

type SaleItem = {
  id: string;
  sale_id: string;
  product_id: string | null;
  description: string;
  quantity: number;
  unit_price_minor: number;
  line_total_minor: number;
  cost_price_minor: number;
};

type CustomerPayment = {
  id: string;
  sale_id: string;
  amount_minor: number;
  received_at: string;
};

type Expense = {
  id: string;
  category: string;
  description: string | null;
  amount_minor: number;
  currency: string;
  payment_method: string;
  spent_at: string;
};

type InventoryProduct = {
  id: string;
  name: string;
  sku: string | null;
  quantity_on_hand: number;
  cost_price_minor: number;
  currency: string;
};

type OpenInvoice = {
  id: string;
  invoice_number: string;
  customer_id: string | null;
  status: string;
  issued_at: string;
  due_at: string | null;
  currency: string;
  total_minor: number;
  amount_paid_minor: number;
};

/** Local YYYY-MM-DD bucket key. (toISOString().slice(0,10) is UTC and
 *  shifts early-morning local sales into the previous trend day.) */
function localDateKey(value: string) {
  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getPeriodRange(
  period: string,
  customStart?: string,
  customEnd?: string
) {
  const now = new Date();

  let start = new Date(now);
  let end = new Date(now);

  if (period === "custom" && customStart && customEnd) {
    const [startYear, startMonth, startDay] = customStart
      .split("-")
      .map(Number);

    const [endYear, endMonth, endDay] = customEnd
      .split("-")
      .map(Number);

    start = new Date(startYear, startMonth - 1, startDay);
    end = new Date(endYear, endMonth - 1, endDay + 1);
  } else if (period === "day") {
    start.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() + 1);
    end.setHours(0, 0, 0, 0);
  } else if (period === "week") {
    const day = start.getDay();
    const daysSinceMonday = (day + 6) % 7;

    start.setDate(start.getDate() - daysSinceMonday);
    start.setHours(0, 0, 0, 0);

    end = new Date(start);
    end.setDate(end.getDate() + 7);
  } else {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    end = new Date(
      start.getFullYear(),
      start.getMonth() + 1,
      1
    );
  }

  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
}

    function formatReportMoney(
      amountMinor: number,
      currency: string
    ) {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
      }).format(amountMinor / 100);
    }

    export default function ReportsPage() {
      const supabase = createClient();
      async function loadReportData(
      businessId: string,
      selectedPeriod: string,
      customStart?: string,
      customEnd?: string,
      currencyCode?: string
    ) {
      setReportLoading(true);
      setError("");

      try {
        const range = getPeriodRange(
      selectedPeriod,
      customStart,
      customEnd
    );

    // Load sales made during the selected period
    let salesQuery = supabase
      .from("sales")
      .select(
        "id, sale_number, sold_at, currency, subtotal_minor, discount_minor, tax_minor, total_minor, amount_paid_minor"
      )
      .eq("business_id", businessId);
    if (currencyCode) salesQuery = salesQuery.eq("currency", currencyCode);
    const { data: salesData, error: salesError } = await salesQuery
      .gte("sold_at", range.start)
      .lt("sold_at", range.end)
      .order("sold_at", { ascending: false });

    if (salesError) throw salesError;

    const loadedSales = (salesData || []) as Sale[];
    setSales(loadedSales);

    // Load sale items for those sales
    if (loadedSales.length > 0) {
      const saleIds = loadedSales.map((sale) => sale.id);

      const { data: itemsData, error: itemsError } = await supabase
        .from("sale_items")
        .select(
          "id, sale_id, product_id, description, quantity, unit_price_minor, line_total_minor, cost_price_minor"
        )
        .eq("business_id", businessId)
        .in("sale_id", saleIds);

      if (itemsError) throw itemsError;

      setSaleItems((itemsData || []) as SaleItem[]);
    } else {
      setSaleItems([]);
    }

    // Load additional payments received during this period.
    // These may belong to sales made in earlier periods.
    const paymentsQuery = supabase
      .from("customer_payments")
      .select("id, sale_id, amount_minor, received_at")
      .eq("business_id", businessId);
    // Note: currency filter removed as customer_payments may not have currency column
    const { data: paymentsData, error: paymentsError } = await paymentsQuery
      .gte("received_at", range.start)
      .lt("received_at", range.end);

    if (paymentsError) throw paymentsError;

    setCustomerPayments((paymentsData || []) as CustomerPayment[]);
    let expensesQuery = supabase
  .from("expenses")
  .select(
    "id, category, description, amount_minor, currency, payment_method, spent_at"
  )
  .eq("business_id", businessId);
    if (currencyCode) expensesQuery = expensesQuery.eq("currency", currencyCode);
    const { data: expensesData, error: expensesError } = await expensesQuery
  .gte("spent_at", range.start)
  .lt("spent_at", range.end)
  .order("spent_at", { ascending: false });

if (expensesError) throw expensesError;

setExpenses((expensesData || []) as Expense[]);
  } catch (err) {
    setSales([]);
    setSaleItems([]);
    setCustomerPayments([]);
    setExpenses([]);

    setError(
      err instanceof Error
        ? err.message
        : "Could not load report data."
    );
  } finally {
    setReportLoading(false);
  }
}

  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("month");
  const [selectedCurrency, setSelectedCurrency] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sales, setSales] = useState<Sale[]>([]);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [customerPayments, setCustomerPayments] = useState<CustomerPayment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [inventoryProducts, setInventoryProducts] = useState<InventoryProduct[]>([]);
  const [openInvoices, setOpenInvoices] = useState<OpenInvoice[]>([]);
  const [customerNames, setCustomerNames] = useState<Record<string, string>>({});

const [reportLoading, setReportLoading] = useState(false);
  const reportCurrency = selectedCurrency || business?.base_currency || "KES";
  const totalSalesValue = sales.reduce(
  (sum, sale) => sum + Number(sale.total_minor),
  0
);

const netSales = sales.reduce(
  (sum, sale) =>
    sum +
    Number(sale.subtotal_minor) -
    Number(sale.discount_minor),
  0
);

const totalCollected =
  sales.reduce(
    (sum, sale) => sum + Number(sale.amount_paid_minor),
    0
  ) +
  customerPayments.reduce(
    (sum, payment) => sum + Number(payment.amount_minor),
    0
  );

const totalCost = saleItems.reduce(
  (sum, item) =>
    sum +
    Number(item.quantity) * Number(item.cost_price_minor),
  0
);

const grossProfit = netSales - totalCost;
const totalExpenses = expenses.reduce(
  (sum, expense) =>
    sum + Number(expense.amount_minor),
  0
);

const netProfit = grossProfit - totalExpenses;
const profitabilityTrend = (() => {
  const grouped: Record<
    string,
    {
      date: string;
      sales: number;
      cost: number;
      expenses: number;
    }
  > = {};

  sales.forEach((sale) => {
    const date = localDateKey(sale.sold_at);

    if (!grouped[date]) {
      grouped[date] = {
        date,
        sales: 0,
        cost: 0,
        expenses: 0,
      };
    }

    grouped[date].sales +=
      Number(sale.subtotal_minor) -
      Number(sale.discount_minor);
  });

  const saleDates: Record<string, string> = {};

  sales.forEach((sale) => {
    saleDates[sale.id] = localDateKey(sale.sold_at);
  });

  saleItems.forEach((item) => {
    const date = saleDates[item.sale_id];

    if (!date || !grouped[date]) return;

    grouped[date].cost +=
      Number(item.quantity) * Number(item.cost_price_minor);
  });

  expenses.forEach((expense) => {
    const date = localDateKey(expense.spent_at);

    if (!grouped[date]) {
      grouped[date] = {
        date,
        sales: 0,
        cost: 0,
        expenses: 0,
      };
    }

    grouped[date].expenses += Number(expense.amount_minor);
  });

  return Object.values(grouped)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((item) => ({
      ...item,
      netProfit: item.sales - item.cost - item.expenses,
    }));
})();
const expensesByCategory = Object.values(
  expenses.reduce((groups, expense) => {
    const category = expense.category;

    if (!groups[category]) {
      groups[category] = {
        category,
        amount: 0,
      };
    }

    groups[category].amount += Number(expense.amount_minor);

    return groups;
  }, {} as Record<string, { category: string; amount: number }>)
).sort((a, b) => b.amount - a.amount);
const grossProfitMargin =
  netSales > 0
    ? (grossProfit / netSales) * 100
    : 0;
const bestSellingProducts = Object.values(
  saleItems.reduce((groups, item) => {
    const key = item.product_id || item.description;

    if (!groups[key]) {
      groups[key] = {
        name: item.description,
        quantity: 0,
        sales: 0,
        cost: 0,
      };
    }

    groups[key].quantity += Number(item.quantity);
    groups[key].sales += Number(item.line_total_minor);
    groups[key].cost +=
      Number(item.quantity) * Number(item.cost_price_minor);

    return groups;
  }, {} as Record<
    string,
    {
      name: string;
      quantity: number;
      sales: number;
      cost: number;
    }
  >)
).sort((a, b) => b.quantity - a.quantity);
const productProfitability = Object.values(
  saleItems.reduce((groups, item) => {
    const key = item.product_id || item.description;

    const relatedSale = sales.find(
      (sale) => sale.id === item.sale_id
    );

    const saleSubtotal = Number(
      relatedSale?.subtotal_minor || 0
    );

    const saleDiscount = Number(
      relatedSale?.discount_minor || 0
    );

    const allocatedDiscount =
      saleSubtotal > 0
        ? saleDiscount *
          (Number(item.line_total_minor) / saleSubtotal)
        : 0;

    const netProductSales =
      Number(item.line_total_minor) - allocatedDiscount;

    const productCost =
      Number(item.quantity) * Number(item.cost_price_minor);

    if (!groups[key]) {
      groups[key] = {
        name: item.description,
        quantity: 0,
        sales: 0,
        cost: 0,
        profit: 0,
        margin: 0,
      };
    }

    groups[key].quantity += Number(item.quantity);
    groups[key].sales += netProductSales;
    groups[key].cost += productCost;
    groups[key].profit += netProductSales - productCost;

    return groups;
  }, {} as Record<
    string,
    {
      name: string;
      quantity: number;
      sales: number;
      cost: number;
      profit: number;
      margin: number;
    }
  >)
).map((product) => ({
  ...product,
  margin:
    product.sales > 0
      ? (product.profit / product.sales) * 100
      : 0,
})).sort((a, b) => b.profit - a.profit);
const lowestProfitProducts = [...productProfitability]
  .sort((a, b) => a.profit - b.profit)
  .slice(0, 5);

// --- Current-state insights (stock value, slow movers, receivables) ---
// All amounts stay in their own currency; only the selected report
// currency is totalled here, matching the period report above.
const stockLines = inventoryProducts
  .filter((p) => p.currency === reportCurrency)
  .map((p) => ({
    ...p,
    qty: Number(p.quantity_on_hand),
    valueMinor: Math.round(Number(p.quantity_on_hand) * Number(p.cost_price_minor)),
  }));
const stockValueMinor = stockLines.reduce((sum, p) => sum + p.valueMinor, 0);
const topStockLines = [...stockLines].sort((a, b) => b.valueMinor - a.valueMinor).slice(0, 5);

const soldProductIds = new Set(
  saleItems.map((item) => item.product_id).filter((id): id is string => Boolean(id)),
);
const slowMovingProducts = stockLines
  .filter((p) => p.qty > 0 && !soldProductIds.has(p.id))
  .sort((a, b) => b.valueMinor - a.valueMinor)
  .slice(0, 8);

const receivables = openInvoices
  .filter((inv) => inv.currency === reportCurrency)
  .map((inv) => ({
    ...inv,
    balanceMinor: Number(inv.total_minor) - Number(inv.amount_paid_minor),
  }))
  .filter((inv) => inv.balanceMinor > 0);
const totalReceivablesMinor = receivables.reduce((sum, inv) => sum + inv.balanceMinor, 0);

const ageingBuckets = (() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets = [
    { label: "Not yet due", amountMinor: 0, count: 0 },
    { label: "1–30 days overdue", amountMinor: 0, count: 0 },
    { label: "31–60 days overdue", amountMinor: 0, count: 0 },
    { label: "61–90 days overdue", amountMinor: 0, count: 0 },
    { label: "Over 90 days overdue", amountMinor: 0, count: 0 },
  ];
  for (const inv of receivables) {
    const dueRaw = inv.due_at || inv.issued_at;
    const due = new Date(dueRaw);
    due.setHours(0, 0, 0, 0);
    const daysOverdue = Math.floor((today.getTime() - due.getTime()) / 86_400_000);
    const index =
      daysOverdue <= 0 ? 0 : daysOverdue <= 30 ? 1 : daysOverdue <= 60 ? 2 : daysOverdue <= 90 ? 3 : 4;
    buckets[index].amountMinor += inv.balanceMinor;
    buckets[index].count += 1;
  }
  return buckets;
})();

const receivablesByCustomer = Object.values(
  receivables.reduce((groups, inv) => {
    const key = inv.customer_id || "walk-in";
    if (!groups[key]) {
      groups[key] = {
        name: inv.customer_id ? (customerNames[inv.customer_id] ?? "Unknown customer") : "No customer recorded",
        amountMinor: 0,
        count: 0,
      };
    }
    groups[key].amountMinor += inv.balanceMinor;
    groups[key].count += 1;
    return groups;
  }, {} as Record<string, { name: string; amountMinor: number; count: number }>),
).sort((a, b) => b.amountMinor - a.amountMinor).slice(0, 5);
function exportCSV() {
  const rows = [
    ["BIZPILOT SALES REPORT"],
    ["Business", business?.name || ""],
    ["Period", period],
    [],
    ["Financial Summary"],
    ["Total Sales", totalSalesValue / 100],
    ["Net Sales", netSales / 100],
    ["Money Collected", totalCollected / 100],
    ["Cost of Goods Sold", totalCost / 100],
    ["Gross Profit", grossProfit / 100],
    ["Total Business Expenses", totalExpenses / 100],
    ["Net Profit After Expenses", netProfit / 100],
    [],
    ["Expenses by Category"],
    ["Category", "Amount"],
    ...Array.from(new Set(expenses.map((expense) => expense.category))).map(
      (category) => [
        category,
        expenses
          .filter((expense) => expense.category === category)
          .reduce((sum, expense) => sum + Number(expense.amount_minor), 0) / 100,
      ]
    ),
    [],
    ["Best-Selling Products"],
    ["Product", "Quantity Sold", "Sales Value", "Cost"],
    ...bestSellingProducts.map((product) => [
      product.name,
      product.quantity,
      product.sales / 100,
      product.cost / 100,
    ]),
  ];

  const csvContent = rows
    .map((row) =>
      row
        .map((value) =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        )
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `bizpilot-sales-report-${period}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}
function printReport() {
  window.print();
}

  /**
   * Current-state insight data (independent of the selected period):
   * live stock for valuation/slow-movers, open invoices for receivables
   * ageing, and customer names. Failures degrade to empty sections
   * rather than blocking the period report.
   */
  async function loadInsightData(businessId: string) {
    const [productsRes, invoicesRes, customersRes] = await Promise.all([
      supabase
        .from("products")
        .select("id, name, sku, quantity_on_hand, cost_price_minor, currency")
        .eq("business_id", businessId)
        .eq("is_active", true)
        .limit(5000),
      supabase
        .from("invoices")
        .select("id, invoice_number, customer_id, status, issued_at, due_at, currency, total_minor, amount_paid_minor")
        .eq("business_id", businessId)
        .in("status", ["sent", "partially_paid", "overdue"])
        .limit(5000),
      supabase
        .from("customers")
        .select("id, name")
        .eq("business_id", businessId)
        .limit(5000),
    ]);

    if (!productsRes.error) setInventoryProducts((productsRes.data || []) as InventoryProduct[]);
    if (!invoicesRes.error) setOpenInvoices((invoicesRes.data || []) as OpenInvoice[]);
    if (!customersRes.error) {
      const names: Record<string, string> = {};
      ((customersRes.data || []) as { id: string; name: string }[]).forEach((c) => {
        names[c.id] = c.name;
      });
      setCustomerNames(names);
    }
  }

  useEffect(() => {
    loadBusiness();
  }, []);

  async function loadBusiness() {
    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please sign in to view reports.");
      }

      const { data: membership, error: membershipError } =
        await supabase
          .from("business_members")
          .select("business_id")
          .eq("user_id", user.id)
          .limit(1)
          .single();

      if (membershipError || !membership) {
        throw new Error("No business membership found.");
      }

      const { data: businessData, error: businessError } =
        await supabase
          .from("businesses")
          .select("id, name, base_currency")
          .eq("id", membership.business_id)
          .single();

      if (businessError || !businessData) {
        throw new Error("Could not load business information.");
      }

      setBusiness(businessData);
      await loadReportData(businessData.id, period, undefined, undefined, businessData.base_currency);
      await loadInsightData(businessData.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
   <div className="space-y-6">
    <style jsx global>{`
  @media print {
    body {
      background: white !important;
    }

    main {
      background: white !important;
      padding: 0 !important;
    }

    button,
    select,
    input {
      display: none !important;
    }

    .bg-white {
      background: white !important;
      box-shadow: none !important;
    }

    .report-reveal {
      opacity: 1 !important;
      transform: none !important;
    }

    section,
    table,
    tr {
      break-inside: avoid;
    }

    h1,
    h2,
    h3 {
      color: black !important;
    }

    @page {
      size: A4;
      margin: 15mm;
    }
  }
`}</style>
      <div className="max-w-7xl mx-auto">
          <PageHeader eyebrow="BizPilot / Reports" title="Sales Reports" subtitle={business?.name || "Your business"} />
        {loading && (
          <p className="text-slate-500 dark:text-slate-400">Loading reports...</p>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg">
            {error}
          </div>
        )}

        {!loading && !error && business && (
        <div className="space-y-6">
          <ScrollReveal className="report-reveal">
          <div className="bg-white rounded-xl border p-6 dark:bg-navy-800 dark:border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Sales overview
                </h2>

                <p className="text-slate-500 dark:text-slate-400 mt-1">
                  Choose a reporting period.
                </p>
              </div>

              <select
                value={period}
                onChange={(e) => {
                  const selected = e.target.value;
                  setPeriod(selected);

                  if (selected !== "custom") {
                    loadReportData(business.id, selected, undefined, undefined, reportCurrency);
                  }
                }}
                className="border border-slate-300 rounded-lg px-4 py-2 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
              >
                <option value="day">Today</option>
                <option value="week">This week</option>
                <option value="month">This month</option>
                <option value="custom">Custom date range</option>
              </select>
              <label className="sr-only" htmlFor="report-currency">Report currency</label>
              <select
                id="report-currency"
                value={reportCurrency}
                onChange={(e) => {
                  const value = e.target.value;
                  setSelectedCurrency(value);
                  if (period !== "custom") {
                    loadReportData(business.id, period, undefined, undefined, value);
                  } else if (startDate && endDate) {
                    loadReportData(business.id, "custom", startDate, endDate, value);
                  }
                }}
                className="border border-slate-300 rounded-lg px-4 py-2 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
              >
                {Array.from(new Set([business.base_currency, "KES", "USD", "GBP", "EUR"])).map((code) => (
                  <option key={code} value={code}>
                    {code} only
                  </option>
                ))}
              </select>
              {period === "custom" && (
              <div className="flex flex-col sm:flex-row gap-3">
                <div>
                  <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">
                    Start date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-2 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">
                    End date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-2 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!startDate || !endDate) {
                      notify("Please select both dates.");
                      return;
                    }

                    if (startDate > endDate) {
                      notify("Start date cannot be after end date.");
                      return;
                    }

                    loadReportData(business.id, "custom", startDate, endDate, reportCurrency);
                  }}
                  disabled={reportLoading}
                  className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 self-end"
                >
                  Apply dates
                </button>
              </div>
            )}
              <button
                type="button"
                onClick={exportCSV}
                disabled={reportLoading}
                className="bg-emerald-600 text-white px-5 py-2 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
              >
                Export CSV
              </button>
              <button
              type="button"
              onClick={printReport}
              disabled={reportLoading}
              className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              Print / Save PDF
            </button>
            </div>
          </div>
          </ScrollReveal>
            {reportLoading ? (
    <p className="text-slate-500 dark:text-slate-400">Loading report data...</p>
  ) : (      
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">

          <ScrollReveal className="report-reveal" delay={0}>
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-indigo-300">
            <p className="text-[11px] sm:text-sm font-semibold text-indigo-700">
              Total sales
            </p>
            <h3 className="mt-2 text-sm sm:text-lg sm:text-xl font-bold text-[#0B1730] break-words">
              {formatReportMoney(totalSalesValue, reportCurrency)}
            </h3>
          </div>
          </ScrollReveal>

          <ScrollReveal className="report-reveal" delay={0.06}>
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-indigo-300">
            <p className="text-[11px] sm:text-sm font-semibold text-indigo-700">
              Net sales (excluding tax)
            </p>
            <h3 className="mt-2 text-sm sm:text-lg sm:text-xl font-bold text-[#0B1730] break-words">
              {formatReportMoney(netSales, reportCurrency)}
            </h3>
          </div>
          </ScrollReveal>

          <ScrollReveal className="report-reveal" delay={0.12}>
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-blue-300">
            <p className="text-[11px] sm:text-sm font-semibold text-blue-700">
              Money collected
            </p>
            <h3 className="mt-2 text-sm sm:text-lg sm:text-xl font-bold text-[#0B1730] break-words">
              {formatReportMoney(totalCollected, reportCurrency)}
            </h3>
          </div>
          </ScrollReveal>

          <ScrollReveal className="report-reveal" delay={0.18}>
          <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-amber-300">
            <p className="text-[11px] sm:text-sm font-semibold text-amber-700">
              Cost of goods sold
            </p>
            <h3 className="mt-2 text-sm sm:text-lg sm:text-xl font-bold text-[#0B1730] break-words">
              {formatReportMoney(totalCost, reportCurrency)}
            </h3>
          </div>
          </ScrollReveal>

          <ScrollReveal className="report-reveal" delay={0.24}>
          <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-300">
            <p className="text-[11px] sm:text-sm font-semibold text-emerald-700">
              Gross profit
            </p>
            <h3 className="mt-2 text-sm sm:text-lg sm:text-xl font-bold text-emerald-800">
              {formatReportMoney(grossProfit, reportCurrency)}
            </h3>
          </div>
          </ScrollReveal>

          <ScrollReveal className="report-reveal" delay={0.3}>
          <div className="rounded-2xl border border-cyan-100 bg-gradient-to-br from-cyan-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-cyan-300">
            <p className="text-[11px] sm:text-sm font-semibold text-cyan-700">
              Gross profit margin
            </p>
            <h3 className="mt-2 text-sm sm:text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {grossProfitMargin.toFixed(2)}%
            </h3>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Profit as a percentage of net sales
            </p>
          </div>
          </ScrollReveal>

          <ScrollReveal className="report-reveal" delay={0.36}>
          <div className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-rose-300">
            <p className="text-[11px] sm:text-sm font-semibold text-rose-700">
              Total business expenses
            </p>
            <h3 className="mt-2 text-sm sm:text-lg sm:text-xl font-bold text-rose-700">

              {formatReportMoney(totalExpenses, reportCurrency)}
            </h3>
          </div>
          </ScrollReveal>

          <ScrollReveal className="report-reveal" delay={0.42}>
          <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-teal-300">
            <p className="text-[11px] sm:text-sm font-semibold text-teal-700">Net profit after expenses</p>
            <h3 className="mt-2 text-sm sm:text-lg sm:text-xl font-bold text-teal-800">
              {formatReportMoney(netProfit, reportCurrency)}
            </h3>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Gross profit minus business expenses
            </p>
          </div>
          </ScrollReveal>

        </section>

  )}
    {!reportLoading && (
  <div className="space-y-6">
    <ScrollReveal className="report-reveal">
    <div className="bg-white border rounded-xl p-6 dark:bg-navy-800 dark:border-white/10">
      <h2 className="text-xl font-semibold mb-4 text-slate-900 dark:text-white">
        Best-selling products
      </h2>

      {bestSellingProducts.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">
          No product sales found for this period.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-navy-800/50 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Quantity sold</th>
                <th className="p-3">Sales value</th>
                <th className="p-3">Cost</th>
              </tr>
            </thead>

            <tbody>
              {bestSellingProducts.map((product, index) => (
                <tr key={index} className="border-t">
                  <td className="p-3 font-medium">
                    {product.name}
                  </td>

                  <td className="p-3">
                    {product.quantity}
                  </td>

                  <td className="p-3">
                    {formatReportMoney(
                      product.sales,
                      reportCurrency
                    )}
                  </td>

                  <td className="p-3">
                    {formatReportMoney(
                      product.cost,
                      reportCurrency
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
        </table>
        </div>
      )}
    </div>
    </ScrollReveal>
    <ScrollReveal className="report-reveal">
    <div className="bg-white border rounded-xl p-6 dark:bg-navy-800 dark:border-white/10">
      <h2 className="text-xl font-semibold mb-4 text-slate-900 dark:text-white">
        Expenses by Category
      </h2>

      {expensesByCategory.length === 0 ? (
      <p className="text-slate-500 dark:text-slate-400">
      No expenses found for this period.
      </p>
  ) : (
    <div className="space-y-4">
      {expensesByCategory.map((item) => {
        const percentage =
          totalExpenses > 0
            ? (item.amount / totalExpenses) * 100
            : 0;

        return (
          <div key={item.category}>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {item.category}
              </span>

              <span className="text-slate-600 dark:text-slate-400">
                {formatReportMoney(item.amount, reportCurrency)}
                {" "}({percentage.toFixed(1)}%)
              </span>
            </div>

            <div className="w-full bg-slate-100 dark:bg-navy-700 rounded-full h-3">
              <div
                className="bg-blue-600 h-3 rounded-full"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  )}
    </div>
    </ScrollReveal>
    <ScrollReveal className="report-reveal">
    <div className="bg-white border rounded-xl p-6 dark:bg-navy-800 dark:border-white/10">
  <h2 className="text-xl font-semibold mb-4 text-slate-900 dark:text-white">
    Profitability Trend
  </h2>

  {profitabilityTrend.length === 0 ? (
    <p className="text-slate-500 dark:text-slate-400">
      No sales or expenses found for this period.
    </p>
  ) : (
    <div className="space-y-6">
      {(() => {
        const maxValue = Math.max(
          1,
          ...profitabilityTrend.flatMap((item) => [
            item.sales,
            item.cost,
            item.expenses,
            Math.abs(item.netProfit),
          ])
        );

        return profitabilityTrend.map((item) => (
          <div key={item.date} className="border-b border-slate-200 dark:border-white/10 pb-4">
            <h3 className="font-semibold text-slate-700 dark:text-slate-200 mb-3">
              {new Date(item.date + "T00:00:00").toLocaleDateString(
                undefined,
                {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                }
              )}
            </h3>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Sales</span>
                  <span>
                    {formatReportMoney(item.sales, reportCurrency)}
                  </span>
                </div>
                <div className="bg-gray-100 rounded-full h-3">
                  <div
                    className="bg-blue-600 h-3 rounded-full"
                    style={{
                      width: `${(item.sales / maxValue) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Cost of Goods Sold */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Cost of Goods Sold (COGS)</span>
                  <span>
                    {formatReportMoney(item.cost, reportCurrency)}
                  </span>
                </div>

                <div className="bg-gray-100 rounded-full h-3">
                  <div
                    className="bg-purple-600 h-3 rounded-full"
                    style={{
                      width: `${(item.cost / maxValue) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Business Expenses */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Expenses</span>
                  <span>
                    {formatReportMoney(item.expenses, reportCurrency)}
                  </span>
                </div>

                <div className="bg-gray-100 rounded-full h-3">
                  <div
                    className="bg-amber-500 h-3 rounded-full"
                    style={{
                      width: `${(item.expenses / maxValue) * 100}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Net Profit</span>
                  <span className={item.netProfit < 0 ? "text-red-600" : "text-green-600"}>
                    {formatReportMoney(item.netProfit, reportCurrency)}
                  </span>
                </div>
                <div className="bg-gray-100 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full ${
                      item.netProfit < 0 ? "bg-red-500" : "bg-green-600"
                    }`}
                    style={{
                      width: `${(Math.abs(item.netProfit) / maxValue) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        ));
      })()}
    </div>
  )}
</div>
    </ScrollReveal>
  </div>
)}

  {!reportLoading && (
  <ScrollReveal className="report-reveal">
  <div className="bg-white border rounded-xl p-6 dark:bg-navy-800 dark:border-white/10">
    <h2 className="text-xl font-semibold mb-2 text-slate-900 dark:text-white">
      Product profitability
    </h2>

    <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-4">
      Products ranked by gross profit after allocated discounts.
    </p>

    {productProfitability.length === 0 ? (
      <p className="text-slate-500 dark:text-slate-400">
        No product profitability data available for this period.
      </p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-navy-800/50 text-slate-600 dark:text-slate-400">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">Quantity</th>
              <th className="p-3">Net sales</th>
              <th className="p-3">Cost</th>
              <th className="p-3">Gross profit</th>
              <th className="p-3">Margin</th>
            </tr>
          </thead>

          <tbody>
            {productProfitability.map((product, index) => (
              <tr key={index} className="border-t">
                <td className="p-3 font-medium">
                  {product.name}
                </td>

                <td className="p-3">
                  {product.quantity}
                </td>

                <td className="p-3">
                  {formatReportMoney(
                    product.sales,
                    reportCurrency
                  )}
                </td>

                <td className="p-3">
                  {formatReportMoney(
                    product.cost,
                    reportCurrency
                  )}
                </td>

                <td className="p-3 font-semibold">
                  {formatReportMoney(
                    product.profit,
                    reportCurrency
                  )}
                </td>

                <td className="p-3">
                  {product.margin.toFixed(2)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
  </ScrollReveal>
)}
{!reportLoading && lowestProfitProducts.length > 0 && (
  <ScrollReveal className="report-reveal">
  <div className="bg-white border rounded-xl p-6 dark:bg-navy-800 dark:border-white/10">
    <h2 className="text-xl font-semibold mb-2 text-slate-900 dark:text-white">
      Lowest-profit products
    </h2>

    <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-4">
      Products ranked from lowest to highest gross profit.
    </p>

    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 dark:bg-navy-800/50 text-slate-600 dark:text-slate-400">
          <tr>
            <th className="p-3">Product</th>
            <th className="p-3">Gross profit</th>
            <th className="p-3">Margin</th>
          </tr>
        </thead>

        <tbody>
          {lowestProfitProducts.map((product, index) => (
            <tr key={index} className="border-t">
              <td className="p-3 font-medium">
                {product.name}
              </td>

              <td className="p-3">
                {formatReportMoney(
                  product.profit,
                  reportCurrency
                )}
              </td>

              <td className="p-3">
                {product.margin.toFixed(2)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
  </ScrollReveal>
)}

  {/* Current-state insights: stock value, slow movers, receivables ageing.
      These are as of today (not the selected period) except slow movers,
      which use the selected period's sales. Amounts show only the
      selected report currency. */}
  <ScrollReveal className="report-reveal">
  <div className="bg-white border rounded-xl p-6 dark:bg-navy-800 dark:border-white/10">
    <h2 className="text-xl font-semibold mb-2 text-slate-900 dark:text-white">
      Stock valuation
    </h2>
    <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-4">
      Current stock valued at each product&apos;s latest cost price, in {reportCurrency}.
      Products priced at zero cost contribute zero — keep cost prices current for a reliable figure.
    </p>
    <p className="text-2xl font-bold text-slate-900 dark:text-white">
      {formatReportMoney(stockValueMinor, reportCurrency)}
      <span className="ml-2 text-sm font-medium text-slate-500 dark:text-slate-400">
        across {stockLines.length} product{stockLines.length === 1 ? "" : "s"} in stock counts
      </span>
    </p>
    {topStockLines.length > 0 && (
      <div className="overflow-x-auto mt-4">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-navy-800/50 text-slate-600 dark:text-slate-400">
            <tr><th className="p-3">Most valuable stock</th><th className="p-3">Quantity</th><th className="p-3">Unit cost</th><th className="p-3">Stock value</th></tr>
          </thead>
          <tbody>
            {topStockLines.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3 font-medium">{p.name}{p.sku ? <span className="text-slate-400"> · {p.sku}</span> : null}</td>
                <td className="p-3">{p.qty}</td>
                <td className="p-3">{formatReportMoney(Number(p.cost_price_minor), reportCurrency)}</td>
                <td className="p-3 font-semibold">{formatReportMoney(p.valueMinor, reportCurrency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
  </ScrollReveal>

  <ScrollReveal className="report-reveal">
  <div className="bg-white border rounded-xl p-6 dark:bg-navy-800 dark:border-white/10">
    <h2 className="text-xl font-semibold mb-2 text-slate-900 dark:text-white">
      Slow-moving stock
    </h2>
    <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-4">
      Products with stock on hand but no sales in the selected period, ranked by stock value.
      A product that just arrived will appear here until it sells — judge with context.
    </p>
    {slowMovingProducts.length === 0 ? (
      <p className="text-slate-500 dark:text-slate-400">
        {stockLines.some((p) => p.qty > 0)
          ? "Every stocked product sold at least once in this period."
          : "No stock on hand to assess."}
      </p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-navy-800/50 text-slate-600 dark:text-slate-400">
            <tr><th className="p-3">Product</th><th className="p-3">Quantity on hand</th><th className="p-3">Stock value</th></tr>
          </thead>
          <tbody>
            {slowMovingProducts.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3 font-medium">{p.name}{p.sku ? <span className="text-slate-400"> · {p.sku}</span> : null}</td>
                <td className="p-3">{p.qty}</td>
                <td className="p-3">{formatReportMoney(p.valueMinor, reportCurrency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
  </ScrollReveal>

  <ScrollReveal className="report-reveal">
  <div className="bg-white border rounded-xl p-6 dark:bg-navy-800 dark:border-white/10">
    <h2 className="text-xl font-semibold mb-2 text-slate-900 dark:text-white">
      Invoice receivables ageing
    </h2>
    <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-4">
      Open invoice balances in {reportCurrency} by how far past the due date they are
      (invoices without a due date age from the issue date). Total outstanding:{" "}
      <span className="font-semibold text-slate-900 dark:text-white">{formatReportMoney(totalReceivablesMinor, reportCurrency)}</span>{" "}
      across {receivables.length} invoice{receivables.length === 1 ? "" : "s"}.
    </p>
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 dark:bg-navy-800/50 text-slate-600 dark:text-slate-400">
          <tr><th className="p-3">Ageing bucket</th><th className="p-3">Invoices</th><th className="p-3">Amount outstanding</th></tr>
        </thead>
        <tbody>
          {ageingBuckets.map((bucket) => (
            <tr key={bucket.label} className="border-t">
              <td className="p-3 font-medium">{bucket.label}</td>
              <td className="p-3">{bucket.count}</td>
              <td className="p-3">{formatReportMoney(bucket.amountMinor, reportCurrency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {receivablesByCustomer.length > 0 && (
      <>
        <h3 className="mt-5 text-sm font-semibold text-slate-900 dark:text-white">Largest outstanding balances</h3>
        <ul className="mt-2 space-y-1.5 text-sm">
          {receivablesByCustomer.map((row) => (
            <li key={row.name} className="flex items-center justify-between gap-3">
              <span className="text-slate-700 dark:text-slate-200">{row.name} <span className="text-slate-400">({row.count} invoice{row.count === 1 ? "" : "s"})</span></span>
              <span className="font-semibold text-slate-900 dark:text-white">{formatReportMoney(row.amountMinor, reportCurrency)}</span>
            </li>
          ))}
        </ul>
      </>
    )}
  </div>
  </ScrollReveal>
          </div>
        )}
      </div>
    </div>
  );
}