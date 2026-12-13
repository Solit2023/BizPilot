"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { StatCard } from "@/components/ui";
import {
  type LucideIcon,
  Menu,
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Package,
  Users,
  FileText,
  BarChart3,
  Wallet,
  Store,
  Settings,
  Truck,
  LogOut,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  CircleDollarSign,
  FilePlus2,
  Plus,
} from "lucide-react";

function getLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

type DashboardInvoice = {
  id: string;
  invoice_number: string;
  status: string;
  issued_at: string;
  due_at: string | null;
  currency: string;
  total_minor: number;
  amount_paid_minor: number;
  customer_id: string | null;
};

type CurrencySummary = {
  currency: string;
  amount: number;
};

type DashboardSale = {
  id: string;
  sold_at: string;
  currency: string;
  total_minor: number;
  subtotal_minor: number;
  discount_minor: number;
  tax_minor: number;
};

type DashboardSaleItem = {
  sale_id: string;
  quantity: number;
  cost_price_minor: number;
  currency: string;
};

type DashboardExpense = {
  id: string;
  spent_at: string;
  currency: string;
  amount_minor: number;
};

type DashboardProduct = {
  id: string;
  name: string;
  quantity_on_hand: number;
  reorder_level: number;
};

const modules = [
  {
    name: "Sales management",
    description: "Record sales and payment methods",
    href: "/sales",
  },
  {
    name: "Expense management",
    description: "Capture operating costs",
    href: "/expenses",
  },
  {
    name: "Inventory",
    description: "Products, quantities and reorder levels",
    href: "/inventory",
  },
  {
    name: "Customers",
    description: "Profiles and outstanding balances",
    href: "/customers",
  },
  {
    name: "Invoices",
    description: "Create and track customer invoices",
    href: "/invoices",
  },

  {
    name: "Suppliers",
    description: "Manage supplier contacts and balances",
    href: "/suppliers",
  },

  {
    name: "Reports",
    description: "Daily and monthly summaries",
    href: "/reports",
  },

  {
    name: "Cash Flow",
    description: "Track cash inflows and outflows",
    href: "/cashflow",
  },

];

export default function DashboardPage() {
    const [businessName, setBusinessName] = useState("Loading business...");
    const [baseCurrency, setBaseCurrency] = useState("KES");
    const [dashboardError, setDashboardError] = useState("");
    const [dashboardInvoices, setDashboardInvoices] = useState<DashboardInvoice[]>([]);
    const [invoicePaymentsTotal, setInvoicePaymentsTotal] = useState<CurrencySummary[]>([]);
    const [loadingInvoiceSummary, setLoadingInvoiceSummary] = useState(true);
    const [dashboardSales, setDashboardSales] = useState<DashboardSale[]>([]);
    const [dashboardSaleItems, setDashboardSaleItems] = useState<DashboardSaleItem[]>([]);
    const [dashboardExpenses, setDashboardExpenses] = useState<DashboardExpense[]>([]);
    const [lowStockProducts, setLowStockProducts] = useState<DashboardProduct[]>([]);
    const supabase = createClient();


  useEffect(() => {
    async function loadBusiness() {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        setDashboardError("Unable to verify your sign-in. Please try again.");
        setLoadingInvoiceSummary(false);
        return;
      }

      if (!user) {
        window.location.replace("/login");
        return;
      }

      const { data: membership, error: membershipError } = await supabase
        .from("business_members")
        .select("business_id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (membershipError) {
        setDashboardError("Unable to load your business workspace.");
        setLoadingInvoiceSummary(false);
        return;
      }

      if (!membership) {
        window.location.replace("/onboarding");
        return;
      }

      const { data: businessData, error: businessError } = await supabase
        .from("businesses")
        .select("name, base_currency")
        .eq("id", membership.business_id)
        .single();

      if (businessError || !businessData) {
        setDashboardError("Could not load your business information.");
        setLoadingInvoiceSummary(false);
        return;
      }

      setBusinessName(businessData.name);
      setBaseCurrency(businessData.base_currency);
            const { data: invoiceData, error: invoiceError } = await supabase
        .from("invoices")
        .select(
          "id, invoice_number, status, issued_at, due_at, currency, total_minor, amount_paid_minor, customer_id"
        )
        .eq("business_id", membership.business_id)
        .order("issued_at", { ascending: false });

      // Do not bail out here: a failed invoice load must not blank the
      // sales/expenses/inventory sections below.
      if (invoiceError) {
        setDashboardError("Could not load invoice information.");
      } else {
        setDashboardInvoices(invoiceData || []);
      }

      const { data: paymentData, error: paymentError } = await supabase
        .from("invoice_payments")
        .select("amount_minor, currency")
        .eq("business_id", membership.business_id);

      if (paymentError) {
        setDashboardError("Could not load invoice payment information.");
      } else {
        const paymentTotals = (paymentData || []).reduce<
          Record<string, number>
        >((totals, payment) => {
          totals[payment.currency] =
            (totals[payment.currency] || 0) + Number(payment.amount_minor);

          return totals;
        }, {});

        setInvoicePaymentsTotal(
          Object.entries(paymentTotals).map(([currency, amount]) => ({
            currency,
            amount,
          }))
        );
      }

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      sevenDaysAgo.setHours(0, 0, 0, 0);

            const { data: salesData, error: salesError } = await supabase
        .from("sales")
        .select("id, sold_at, currency, total_minor, subtotal_minor, discount_minor, tax_minor")
        .eq("business_id", membership.business_id)
        .gte("sold_at", sevenDaysAgo.toISOString())
        .order("sold_at", { ascending: false });

        if (salesError) {
          setDashboardError("Could not load sales information.");
        } else {
          setDashboardSales(salesData || []);

          const saleIds = (salesData || []).map((sale) => sale.id);

          if (saleIds.length > 0) {
            const { data: saleItemsData, error: saleItemsError } = await supabase
              .from("sale_items")
              .select("sale_id, quantity, cost_price_minor, currency")
              .eq("business_id", membership.business_id)
              .in("sale_id", saleIds);

            if (saleItemsError) {
              setDashboardError("Could not load cost of goods sold.");
            } else {
              setDashboardSaleItems(saleItemsData || []);
            }
          } else {
            setDashboardSaleItems([]);
          }
        }


      const { data: expensesData, error: expensesError } = await supabase
        .from("expenses")
        .select("id, spent_at, currency, amount_minor")
        .eq("business_id", membership.business_id)
        .gte("spent_at", sevenDaysAgo.toISOString())
        .order("spent_at", { ascending: false });

      if (expensesError) {
        setDashboardError("Could not load expense information.");
      } else {
        setDashboardExpenses(expensesData || []);
      }

      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("id, name, quantity_on_hand, reorder_level")
        .eq("business_id", membership.business_id)
        .eq("is_active", true);

      if (productsError) {
        setDashboardError("Could not load inventory information.");
      } else {
        setLowStockProducts(productsData || []);
      }
      setLoadingInvoiceSummary(false);
    }

    void loadBusiness();
  }, []);

    const today = getLocalDateKey(new Date());

  const activeInvoices = dashboardInvoices.filter(
    (invoice) => invoice.status !== "void"
  );

  const unpaidInvoices = activeInvoices.filter(
    (invoice) =>
      Number(invoice.total_minor) > Number(invoice.amount_paid_minor)
  );

  const overdueInvoices = unpaidInvoices.filter(
    (invoice) =>
      invoice.due_at !== null && invoice.due_at < today
  );

  const outstandingByCurrency = unpaidInvoices.reduce<
    Record<string, number>
  >((totals, invoice) => {
    const balance =
      Number(invoice.total_minor) - Number(invoice.amount_paid_minor);

    totals[invoice.currency] =
      (totals[invoice.currency] || 0) + balance;

    return totals;
  }, {});

  const outstandingSummaries = Object.entries(outstandingByCurrency).map(
    ([currency, amount]) => ({
      currency,
      amount,
    })
  );

  const recentInvoices = dashboardInvoices.slice(0, 5);
    const todaySales = dashboardSales.filter(
    (sale) =>
      new Date(sale.sold_at).toLocaleDateString("en-CA") === today
  );

const todayExpenses = dashboardExpenses.filter((expense) => {
  const expenseDate = expense.spent_at.match(/^\d{4}-\d{2}-\d{2}$/)
    ? expense.spent_at
    : getLocalDateKey(new Date(expense.spent_at));

  return expenseDate === today;
});

  const salesByCurrency = todaySales.reduce<Record<string, number>>(
    (totals, sale) => {
      totals[sale.currency] =
        (totals[sale.currency] || 0) + Number(sale.total_minor);
      return totals;
    },
    {}
  );

  const expensesByCurrency = todayExpenses.reduce<Record<string, number>>(
    (totals, expense) => {
      totals[expense.currency] =
        (totals[expense.currency] || 0) + Number(expense.amount_minor);
      return totals;
    },
    {}
  );

  const todayBusinessCurrencies = Array.from(
    new Set([
      ...Object.keys(salesByCurrency),
      ...Object.keys(expensesByCurrency),
    ])
  );

  const lowStockCount = lowStockProducts.filter(
    (product) =>
      Number(product.quantity_on_hand) <= Number(product.reorder_level)
  ).length;

  const formatMoney = (amountMinor: number) =>
    (amountMinor / 100).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const reportCurrencies =
    todayBusinessCurrencies.length > 0
      ? todayBusinessCurrencies
      : [baseCurrency];

  const otherCurrencies = reportCurrencies.filter((c) => c !== baseCurrency);

  const liveStats = [
    {
      label: "Today's sales",
      value: reportCurrencies
        .map(
          (currency) =>
            `${currency} ${formatMoney(salesByCurrency[currency] || 0)}`
        )
        .join(" \u00b7 "),
      note: `${todaySales.length} transactions today${otherCurrencies.length ? ` \u00b7 +${otherCurrencies.join(", ")}` : ""}`,
    },
    {
      label: "Today's expenses",
      value: reportCurrencies
        .map(
          (currency) =>
            `${currency} ${formatMoney(expensesByCurrency[currency] || 0)}`
        )
        .join(" \u00b7 "),
      note: `${todayExpenses.length} expenses today`,
    },
    {
      label: "Estimated gross movement",
      value: reportCurrencies
        .map(
          (currency) =>
            `${currency} ${formatMoney(
              (salesByCurrency[currency] || 0) -
                (expensesByCurrency[currency] || 0)
            )}`
        )
        .join(" \u00b7 "),
      note: "Sales less recorded expenses, by currency",
    },
    {
      label: "Low-stock products",
      value: String(lowStockCount),
      note: "Products at or below reorder level",
    },
  ];

    const weeklySales = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));

    const dateKey = date.toLocaleDateString("en-CA");

    const total = dashboardSales
      .filter(
        (sale) =>
          sale.currency === baseCurrency &&
          new Date(sale.sold_at).toLocaleDateString("en-CA") === dateKey
      )
      .reduce(
        (sum, sale) => sum + Number(sale.total_minor),
        0
      );

    return {
      date: dateKey,
      label: date.toLocaleString(undefined, { weekday: "short" }),
      total,
    };
  });

  const maxWeeklySales = Math.max(
    ...weeklySales.map((day) => day.total),
    1
  );

  const financialCurrencies = Array.from(
  new Set([
    ...dashboardSales.map((sale) => sale.currency),
    ...dashboardSaleItems.map((item) => item.currency),
    ...dashboardExpenses.map((expense) => expense.currency),
  ])
);

const financialBreakdown = financialCurrencies.map((currency) => {
  const sales = dashboardSales
    .filter((sale) => sale.currency === currency)
    .reduce(
      (sum, sale) =>
        sum +
        Number(sale.subtotal_minor) -
        Number(sale.discount_minor),
      0
    );

  const cogs = dashboardSaleItems
    .filter((item) => item.currency === currency)
    .reduce(
      (sum, item) =>
        sum +
        Number(item.quantity) * Number(item.cost_price_minor),
      0
    );

  const expenses = dashboardExpenses
    .filter((expense) => expense.currency === currency)
    .reduce(
      (sum, expense) => sum + Number(expense.amount_minor),
      0
    );

  const result = sales - cogs - expenses;

  return {
    currency,
    sales,
    cogs,
    expenses,
    profit: Math.max(result, 0),
    loss: Math.max(-result, 0),
  };
});

    const todayLabel = new Date().toLocaleDateString("en-KE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = yesterdayDate.toLocaleDateString("en-CA");
  const yesterdaySalesBase = dashboardSales
    .filter(
      (sale) =>
        sale.currency === baseCurrency &&
        new Date(sale.sold_at).toLocaleDateString("en-CA") === yesterdayKey
    )
    .reduce((sum, sale) => sum + Number(sale.total_minor), 0);
  const todaySalesBase = salesByCurrency[baseCurrency] || 0;
  const salesTrend =
    yesterdaySalesBase > 0
      ? ((todaySalesBase - yesterdaySalesBase) / yesterdaySalesBase) * 100
      : null;
  const todayExpensesBase = expensesByCurrency[baseCurrency] || 0;
  const grossMovementBase = todaySalesBase - todayExpensesBase;
  const lowStockItems = lowStockProducts.filter(
    (p) => Number(p.quantity_on_hand) <= Number(p.reorder_level)
  );

  const moduleIcons: Record<string, LucideIcon> = {
    "/sales": ShoppingCart,
    "/expenses": Receipt,
    "/inventory": Package,
    "/customers": Users,
    "/invoices": FileText,
    "/suppliers": Truck,
    "/reports": BarChart3,
    "/cashflow": Wallet,
  };

  const quickActions = [
    { label: "Record a sale", href: "/sales", icon: ShoppingCart },
    { label: "New invoice", href: "/invoices", icon: FilePlus2 },
    { label: "Add expense", href: "/expenses", icon: Receipt },
    { label: "Add product", href: "/inventory", icon: Package },
    { label: "New purchase", href: "/purchases", icon: ShoppingBag },
    { label: "View reports", href: "/reports", icon: BarChart3 },
  ];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="bp-fade-in relative overflow-hidden rounded-3xl bg-navy-900 p-6 text-white shadow-xl sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand-500/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-500">
              {todayLabel}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-4xl">
              Welcome back{ businessName && businessName !== "Loading business..." ? `, ${businessName}` : "" }
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
              Here is what is happening in your shop today sales, cash, stock and payments that need attention.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/sales"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm text-sm sm:text-base font-semibold text-white shadow-lg shadow-brand-500/30 transition hover:bg-brand-600 active:scale-[0.99]"
            >
              <Plus size={18} aria-hidden /> Record a sale
            </Link>
            <Link
              href="/invoices"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm text-sm sm:text-base font-semibold text-white backdrop-blur transition hover:bg-white/20 active:scale-[0.99]"
            >
              <FilePlus2 size={18} aria-hidden /> New invoice
            </Link>
          </div>
        </div>
      </section>

      {dashboardError && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-950 dark:text-red-200">
          {dashboardError}
        </p>
      )}

      {/* KPI widgets */}
      <section aria-label="Today at a glance" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Today sales"
          icon={TrendingUp}
          tone="emerald"
          trend={salesTrend}
          value={`${baseCurrency} ${formatMoney(todaySalesBase)}`}
          note={`${todaySales.length} transactions today${otherCurrencies.length ? ` \u00b7 +${otherCurrencies.join(", ")}` : ""}`}
          href="/sales"
        />
        <StatCard
          label="Today expenses"
          icon={Receipt}
          tone="rose"
          value={`${baseCurrency} ${formatMoney(todayExpensesBase)}`}
          note={`${todayExpenses.length} expenses today`}
          href="/expenses"
        />
        <StatCard
          label="Gross movement"
          icon={CircleDollarSign}
          tone="blue"
          value={`${baseCurrency} ${formatMoney(grossMovementBase)}`}
          note="Sales less expenses (before stock cost)"
        />
        <StatCard
          label="Low-stock products"
          icon={Package}
          tone="amber"
          value={String(lowStockCount)}
          note={lowStockCount ? "At or below reorder level tap to restock" : "All stock levels healthy"}
          href="/inventory"
        />
      </section>

      {/* Alerts */}
      {(overdueInvoices.length > 0 || lowStockItems.length > 0) && (
        <section aria-label="Needs attention" className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {overdueInvoices.length > 0 && (
            <Link href="/invoices" className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 transition hover:shadow-md dark:border-rose-500/25 dark:bg-rose-950/40 sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                <AlertTriangle size={19} aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-bold text-rose-800 dark:text-rose-200">
                  {overdueInvoices.length} overdue invoice{overdueInvoices.length === 1 ? "" : "s"}
                </span>
                <span className="mt-0.5 block text-sm text-rose-700 dark:text-rose-300">
                  Follow up with customers to get paid faster.
                </span>
              </span>
            </Link>
          )}
          {lowStockItems.length > 0 && (
            <Link href="/inventory" className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 transition hover:shadow-md dark:border-amber-500/25 dark:bg-amber-950/40 sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <Package size={19} aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-bold text-amber-800 dark:text-amber-200">
                  {lowStockItems.length} product{lowStockItems.length === 1 ? "" : "s"} running low
                </span>
                <span className="mt-0.5 block text-sm text-amber-700 dark:text-amber-300">
                  {lowStockItems.slice(0, 3).map((p) => p.name).join(", ")}{lowStockItems.length > 3 ? ` and ${lowStockItems.length - 3} more` : ""} restock before you sell out.
                </span>
              </span>
            </Link>
          )}
        </section>
      )}

      {/* Chart + quick actions */}
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr] sm:gap-5">
        <article className="bp-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-navy-900 dark:text-white">Sales activity</h2>
              <p className="text-xs text-slate-400 dark:text-slate-500">Daily sales in {baseCurrency}, last 7 days</p>
            </div>
            <span className="bp-chip bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300">Last 7 days</span>
          </div>
          <div className="mt-6 flex h-48 items-end justify-around gap-1 border-b border-slate-100 px-1 dark:border-white/10" role="img" aria-label={`Sales chart for the last 7 days in ${baseCurrency}`}>
            {weeklySales.map((day) => {
              const isToday = day.date === today;
              return (
                <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  {day.total > 0 && (
                    <span className={`hidden text-[10px] font-semibold sm:block ${isToday ? "text-brand-600 dark:text-brand-500" : "text-slate-400"}`}>
                      {formatMoney(day.total)}
                    </span>
                  )}
                  <div
                    className={`w-full max-w-9 rounded-t-lg transition-all duration-500 ${isToday ? "bg-brand-500" : "bg-brand-500/45"}`}
                    style={{ height: `${day.total > 0 ? Math.max((day.total / maxWeeklySales) * 100, 4) : 0}%` }}
                    title={`${baseCurrency} ${formatMoney(day.total)} on ${day.date}`}
                  />
                  <span className={`text-xs ${isToday ? "font-bold text-brand-600 dark:text-brand-500" : "text-slate-400"}`}>{day.label}</span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="bp-card p-5 sm:p-6">
          <h2 className="text-lg font-bold tracking-tight text-navy-900 dark:text-white">Quick actions</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">The tasks shops do most, one tap away.</p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="flex min-h-14 items-center gap-2.5 rounded-2xl border border-slate-200 px-3.5 py-3 text-sm font-semibold text-navy-800 transition hover:border-brand-500 hover:bg-brand-50 active:scale-[0.99] dark:border-white/10 dark:text-slate-100 dark:hover:bg-emerald-500/10"
                >
                  <Icon size={18} className="shrink-0 text-brand-600 dark:text-brand-500" aria-hidden />
                  <span>{action.label}</span>
                </Link>
              );
            })}
          </div>
        </article>
      </div>

      {/* Invoices */}
      <section aria-label="Invoice overview" className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight text-navy-900 dark:text-white">Invoice overview</h2>
        {loadingInvoiceSummary ? (
          <div className="bp-card space-y-3 p-5" role="status" aria-label="Loading invoice summary">
            <div className="bp-skeleton h-5 w-40" />
            <div className="bp-skeleton h-10 w-full" />
            <div className="bp-skeleton h-10 w-full" />
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
              <StatCard label="Unpaid invoices" icon={FileText} tone="amber" value={String(unpaidInvoices.length)} note="Issued and not fully paid" href="/invoices" />
              <StatCard label="Overdue invoices" icon={AlertTriangle} tone="rose" value={String(overdueInvoices.length)} note="Past their due date" href="/invoices" />
              <article className="bp-card p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 sm:text-sm sm:normal-case sm:tracking-normal">Outstanding balances</p>
                <div className="mt-2 space-y-1">
                  {outstandingSummaries.length > 0 ? (
                    outstandingSummaries.map((summary) => (
                      <p key={summary.currency} className="text-lg sm:text-xl font-bold tracking-tight text-navy-900 dark:text-white">
                        {summary.currency} {formatMoney(summary.amount)}
                      </p>
                    ))
                  ) : (
                    <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">Nothing outstanding all paid.</p>
                  )}
                </div>
              </article>
            </div>

            <div className="grid gap-4 lg:grid-cols-5 sm:gap-5">
              <article className="bp-card p-5 sm:p-6 lg:col-span-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-bold text-navy-900 dark:text-white">Recent invoices</h3>
                  <Link href="/invoices" className="text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-500">View all</Link>
                </div>
                {recentInvoices.length > 0 ? (
                  <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/10">
                    {recentInvoices.map((invoice) => (
                      <li key={invoice.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{invoice.invoice_number}</p>
                          <p className="text-xs text-slate-400">{invoice.issued_at?.slice(0, 10)}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold tabular-nums text-navy-900 dark:text-white">
                            {invoice.currency} {formatMoney(Number(invoice.total_minor))}
                          </p>
                          <p className="text-xs capitalize text-slate-400">{invoice.status.replace("_", " ")}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">No invoices created yet. Create your first invoice to bill a customer.</p>
                )}
              </article>

              <article className="bp-card p-5 sm:p-6 lg:col-span-2">
                <h3 className="font-bold text-navy-900 dark:text-white">Invoice payments received</h3>
                <div className="mt-3 space-y-2.5">
                  {invoicePaymentsTotal.length > 0 ? (
                    invoicePaymentsTotal.map((summary) => (
                      <p key={summary.currency} className="flex items-center justify-between text-sm">
                        <span className="bp-chip bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300">{summary.currency}</span>
                        <span className="font-bold tabular-nums text-navy-900 dark:text-white">{formatMoney(summary.amount)}</span>
                      </p>
                    ))
                  ) : (
                    <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">No invoice payments recorded yet.</p>
                  )}
                </div>
              </article>
            </div>
          </>
        )}
      </section>

      {/* Financial breakdown */}
      <section className="bp-card p-5 sm:p-6" aria-label="Financial breakdown">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-navy-900 dark:text-white">Financial breakdown</h2>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">Sales, stock cost and expenses over the last 7 days, per currency</p>
          </div>
          <Link href="/reports" className="text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-500">Open reports</Link>
        </div>
        {financialBreakdown.length === 0 ? (
          <p className="mt-5 text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">No financial activity recorded in the last seven days.</p>
        ) : (
          <div className="mt-6 space-y-8">
            {financialBreakdown.map((item) => {
              const maxValue = Math.max(item.sales, item.cogs, item.expenses, item.profit, item.loss, 1);
              const metrics = [
                { label: "Sales", value: item.sales, color: "bg-blue-500" },
                { label: "Cost of goods sold", value: item.cogs, color: "bg-amber-500" },
                { label: "Expenses", value: item.expenses, color: "bg-orange-500" },
                { label: "Net profit", value: item.profit, color: "bg-brand-500" },
              ];
              return (
                <div key={item.currency}>
                  <h3 className="mb-3 text-sm font-bold text-navy-900 dark:text-white">{item.currency}</h3>
                  <div className="space-y-3.5">
                    {metrics.map((metric) => (
                      <div key={metric.label}>
                        <div className="mb-1 flex items-center justify-between gap-3">
                          <span className="text-sm text-slate-600 dark:text-slate-300">{metric.label}</span>
                          <span className="text-sm font-semibold tabular-nums text-navy-900 dark:text-white">
                            {item.currency} {formatMoney(metric.value)}
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${metric.color}`}
                            style={{ width: `${metric.value > 0 ? (metric.value / maxValue) * 100 : 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                    {item.loss > 0 && (
                      <p className="text-sm font-semibold text-rose-600 dark:text-rose-300">
                        Loss {item.currency} {formatMoney(item.loss)} costs exceeded sales this week.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Business tools */}
      <section aria-label="Business tools">
        <h2 className="mb-4 text-lg font-bold tracking-tight text-navy-900 dark:text-white">Your business tools</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {modules.map((module) => {
            const Icon = moduleIcons[module.href] ?? LayoutDashboard;
            return (
              <Link
                key={module.name}
                href={module.href}
                className="bp-card group p-4 transition duration-200 hover:-translate-y-0.5 hover:border-brand-500/50 hover:shadow-lg sm:p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white dark:bg-emerald-500/10 dark:text-emerald-300">
                  <Icon size={19} aria-hidden />
                </span>
                <span className="mt-3 block text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{module.name}</span>
                <span className="mt-1 block text-sm leading-5 text-slate-500 dark:text-slate-400">{module.description}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}