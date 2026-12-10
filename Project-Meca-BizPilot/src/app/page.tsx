"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";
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

export default function Home() {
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
    const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

    const [signingOut, setSigningOut] = useState(false);

    async function handleSignOut() {
      setSigningOut(true);

      const { error } = await supabase.auth.signOut();

      if (error) {
        setDashboardError(error.message);
        setSigningOut(false);
        return;
      }

      window.location.assign("/login");
    }


  useEffect(() => {
    async function loadBusiness() {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.replace("/login");
        return;
      }

      if (userError) {
        setDashboardError("Unable to verify your sign-in. Please try again.");
        return;
      }

      const { data: membership, error: membershipError } = await supabase
        .from("business_members")
        .select("business_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (membershipError) {
        setDashboardError("Unable to load your business workspace.");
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

      if (invoiceError) {
        setDashboardError("Could not load invoice information.");
        setLoadingInvoiceSummary(false);
        return;
      }

      setDashboardInvoices(invoiceData || []);

      const { data: paymentData, error: paymentError } = await supabase
        .from("invoice_payments")
        .select("amount_minor, currency")
        .eq("business_id", membership.business_id);

      if (paymentError) {
        setDashboardError("Could not load invoice payment information.");
        setLoadingInvoiceSummary(false);
        return;
      }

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
    (amountMinor / 100).toLocaleString("en-KE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

      const reportCurrencies =
    todayBusinessCurrencies.length > 0
      ? todayBusinessCurrencies
      : [baseCurrency];

  const liveStats = [
    {
      label: "Today's sales",
      value: reportCurrencies
        .map(
          (currency) =>
            `${currency} ${formatMoney(salesByCurrency[currency] || 0)}`
        )
        .join(" · "),
      note: `${todaySales.length} transactions today`,
    },
    {
      label: "Today's expenses",
      value: reportCurrencies
        .map(
          (currency) =>
            `${currency} ${formatMoney(expensesByCurrency[currency] || 0)}`
        )
        .join(" · "),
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
        .join(" · "),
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
      label: date.toLocaleDateString("en-KE", { weekday: "short" }),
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

  return <div className="min-h-screen md:flex">

        <aside
          className={`flex min-h-screen flex-shrink-0 flex-col bg-[#0b1730] p-4 pt-20 text-white transition-all duration-300 md:pt-4 ${
            sidebarCollapsed
              ? "hidden"
              : "fixed inset-0 z-50 h-screen w-full overflow-y-auto md:static md:min-h-screen md:h-auto md:w-64"
          }`}


            >
              <div className="mb-8">
                <div className="text-2xl font-bold tracking-tight">
                  Biz<span className="text-emerald-400">Pilot</span>
                </div>
                <div className="mt-1 text-xs text-slate-400">PROJECT MECA</div>
              </div>

              <div className="mb-3 flex items-center gap-3 px-2 text-xs uppercase tracking-widest text-slate-400">
                <LayoutDashboard size={20} />
                {!sidebarCollapsed && <span>Workspace</span>}
              </div>
              <nav className="flex flex-col gap-2 text-sm">
                {[
                  { name: "Overview", href: "/", icon: LayoutDashboard },
                  { name: "Sales", href: "/sales", icon: ShoppingCart },
                  { name: "Expenses", href: "/expenses", icon: Receipt },
                  { name: "Inventory", href: "/inventory", icon: Package },
                  { name: "Customers", href: "/customers", icon: Users },
                  { name: "Invoices", href: "/invoices", icon: FileText },
                  { name: "Suppliers", href: "/suppliers", icon: Truck },
                  { name: "Purchases", href: "/purchases", icon: ShoppingBag },
                  { name: "Reports", href: "/reports", icon: BarChart3 },
                  { name: "Cash Flow", href: "/cashflow", icon: Wallet },
                  { name: "Settings", href: "/settings", icon: Settings },
                ].map((item, index) => {
                  const Icon = item.icon as LucideIcon;

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      style={{ animationDelay: `${index * 65}ms` }}
                      title={sidebarCollapsed ? item.name : ""}
                      className={`workspace-slide-in flex items-center gap-3 rounded-lg px-3 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#142544] hover:text-emerald-300 ${
                        item.name === "Overview"
                          ? "bg-[#1b3153] text-emerald-300"
                          : "text-slate-300"
                      } ${sidebarCollapsed ? "justify-center" : ""}`}
                    >
                      <Icon size={20} className="flex-shrink-0" />
                      {!sidebarCollapsed && <span>{item.name}</span>}
                    </Link>
                  );
                })}
              </nav>
            {!sidebarCollapsed && (
              <div className="mt-10 rounded-xl border border-slate-700 p-3 text-xs text-slate-400">
                Business workspace
                <br />
                <span className="text-white">
                  {businessName} · {baseCurrency}
                </span>
              </div>
            
            )}

            <div className="mt-auto border-t border-slate-700 pt-5">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-300 transition-all duration-200 hover:bg-red-500/10 hover:text-red-200 disabled:opacity-50 ${
                  sidebarCollapsed ? "justify-center" : ""
                }`}
              >
                <LogOut size={20} />
                {!sidebarCollapsed && (
                  <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                )}
              </button>
            </div>
          </aside>              
              <main className="min-w-0 flex-1 px-5 pb-5 pt-2 md:px-9 md:pb-9 md:pt-2 transition-all duration-300">
                <div className="fixed right-5 top-4 z-[60] md:static md:z-auto md:mb-5">
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                  aria-label="Toggle workspace"
                  aria-expanded={!sidebarCollapsed}
                  className="rounded-lg border border-slate-200 bg-white p-2 text-[#0b1730] shadow-sm transition hover:bg-slate-100"
                >
                  <Menu size={24} />
                </button>
              </div>

                <header className="mb-8 overflow-hidden rounded-2xl bg-[#0b1730] p-6 text-white shadow-lg sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-6">
                <div>
                  <p className="text-sm font-medium uppercase tracking-[0.2em] text-emerald-400">
                    Welcome {businessName}
                  </p>

                    <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                      Business overview
                    </h1>

                    <p className="mt-3 max-w-lg text-sm leading-6 text-slate-300">
                      Welcome to your workspace. Here's a clear picture of your business
                      performance and daily operations.
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/10 backdrop-blur-sm sm:h-auto sm:w-auto sm:block sm:rounded-xl sm:px-5 sm:py-4">
                   <p className="hidden text-xs font-medium uppercase tracking-wider text-slate-300 sm:block">
                      Base currency
                    </p>

                    <p className="text-[15px] font-bold text-emerald-400 sm:mt-1 sm:text-2xl">
                      {baseCurrency}
                    </p>
                  </div>
                </div>
              </header>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {liveStats.map((s, index) => {
                    const styles = [
                      { icon: "↗", color: "bg-emerald-50 text-emerald-600", accent: "bg-emerald-500" },
                      { icon: "↘", color: "bg-rose-50 text-rose-600", accent: "bg-rose-500" },
                      { icon: "⇄", color: "bg-blue-50 text-blue-600", accent: "bg-blue-500" },
                      { icon: "◇", color: "bg-amber-50 text-amber-600", accent: "bg-amber-500" },
                    ];

                    const style = styles[index];

                    return (
                      <article
                        key={s.label}
                        className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                      >
                        <div className={`absolute left-0 top-0 h-1 w-full ${style.accent}`} />

                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-slate-500">{s.label}</p>
                          <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold ${style.color}`}>
                            {style.icon}
                          </div>
                        </div>

                        <p className="mt-5 text-2xl font-bold tracking-tight text-[#0b1730]">
                          {s.value}
                        </p>

                        <p className="mt-2 text-xs text-slate-400">{s.note}</p>
                      </article>
                    );
                  })}
                </div>
                <section className="mt-8">
            <h2 className="mb-4 font-semibold text-[#0b1730]">
              Invoice overview
            </h2>

            {dashboardError && (
              <p className="mb-4 text-sm text-red-600">{dashboardError}</p>
            )}

            {loadingInvoiceSummary ? (
              <p className="text-sm text-slate-500">Loading invoice summary...</p>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <article className="relative overflow-hidden rounded-2xl border border-slate-200 border-t-4 border-t-amber-400 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
                    <p className="text-sm text-slate-500">Unpaid invoices</p>
                    <p className="mt-3 text-2xl font-bold text-[#0b1730]">
                      {unpaidInvoices.length}
                    </p>
                  </article>

                  <article className="relative overflow-hidden rounded-2xl border border-slate-200 border-t-4 border-t-rose-500 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
                    <p className="text-sm text-slate-500">Overdue invoices</p>
                    <p className="mt-3 text-2xl font-bold text-red-600">
                      {overdueInvoices.length}
                    </p>
                  </article>

                  <article className="relative overflow-hidden rounded-2xl border border-slate-200 border-t-4 border-t-emerald-500 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
                    <p className="text-sm text-slate-500">Outstanding balances</p>
                    <div className="mt-3 space-y-1">
                      {outstandingSummaries.length > 0 ? (
                        outstandingSummaries.map((summary) => (
                          <p key={summary.currency} className="font-bold text-[#0b1730]">
                            {summary.currency}{" "}
                            {(summary.amount / 100).toLocaleString("en-KE", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </p>
                        ))
                      ) : (
                        <p className="text-sm text-slate-500">No outstanding balances</p>
                      )}
                    </div>
                  </article>
                    </div>

                    <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-md">
                      <h3 className="font-semibold text-[#0b1730]">
                        Invoice payments received
                      </h3>

                      <div className="mt-3 space-y-2">
                        {invoicePaymentsTotal.length > 0 ? (
                          invoicePaymentsTotal.map((summary) => (
                            <p key={summary.currency} className="text-sm text-slate-600">
                              {summary.currency}{" "}
                              {(summary.amount / 100).toLocaleString("en-KE", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </p>
                          ))
                        ) : (
                          <p className="text-sm text-slate-500">
                            No invoice payments recorded yet.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-md">
                      <h3 className="font-semibold text-[#0b1730]">Recent invoices</h3>

                      {recentInvoices.length > 0 ? (
                        <div className="mt-3 space-y-3">
                          {recentInvoices.map((invoice) => (
                            <div
                              key={invoice.id}
                              className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 last:border-0"
                            >
                              <div>
                                <p className="font-medium text-[#142544]">
                                  {invoice.invoice_number}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {invoice.issued_at}
                                </p>
                              </div>

                              <div className="text-right">
                                <p className="text-sm font-medium text-[#0b1730]">
                                  {invoice.currency}{" "}
                                  {(Number(invoice.total_minor) / 100).toLocaleString(
                                    "en-KE",
                                    {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    }
                                  )}
                                </p>
                                <p className="text-xs capitalize text-slate-500">
                                  {invoice.status.replace("_", " ")}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-3 text-sm text-slate-500">
                          No invoices created yet.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </section>
            <div className="mt-8 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold tracking-tight text-[#0b1730]">
                    Sales activity
                  </h2>
                  <span className="text-xs text-slate-400">Last 7 days</span>
                </div>

                <div className="mt-8 flex h-44 items-end justify-around border-b border-l border-slate-100 px-3">
                  {weeklySales.map((day) => (
                    <div
                      key={day.date}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <div
                        className="w-7 rounded-t-md bg-emerald-500/80"
                        style={{
                          height: `${day.total > 0 ? Math.max((day.total / maxWeeklySales) * 100, 3) : 0}%`,
                        }}
                        title={`${baseCurrency} ${formatMoney(day.total)}`}
                      />
                      <span className="text-xs text-slate-400">{day.label}</span>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  Daily sales in {baseCurrency} for the last seven days.
                </p>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
                <h2 className="text-lg font-bold tracking-tight text-[#0b1730]">
                  Quick actions
                </h2>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {[
                    { label: "Record a sale", href: "/sales" },
                    { label: "Add expense", href: "/expenses" },
                    { label: "Add product", href: "/inventory" },
                    { label: "New invoice", href: "/invoices" },
                    { label: "Manage suppliers", href: "/suppliers" },
                    { label: "Cash Flow", href: "/cashflow" },
                  ].map((action) => (
                    <Link
                      key={action.label}
                      href={action.href}
                      className="rounded-xl border border-slate-200 px-3 py-4 text-left text-sm font-medium text-[#142544] hover:border-emerald-400 hover:bg-emerald-50 transition"
                    >
                      ＋ {action.label}
                    </Link>
                  ))}
                </div>
              </article>
            </div>


            <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-[#0b1730]">
                    Financial breakdown
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Sales, costs and financial results over the last 7 days
                  </p>
                </div>
                <span className="text-xs text-slate-400">Last 7 days</span>
              </div>

  {financialBreakdown.length === 0 ? (
    <p className="mt-6 text-sm text-slate-500">
      No financial activity recorded in the last seven days.
    </p>
  ) : (
    <div className="mt-6 space-y-8">
      {financialBreakdown.map((item) => {
        const maxValue = Math.max(
          item.sales,
          item.cogs,
          item.expenses,
          item.profit,
          item.loss,
          1
        );

        const metrics = [
          { label: "Sales", value: item.sales, color: "bg-blue-500" },
          { label: "Cost of goods sold", value: item.cogs, color: "bg-amber-500" },
          { label: "Expenses", value: item.expenses, color: "bg-orange-500" },
          { label: "Net profit", value: item.profit, color: "bg-emerald-500" },
          { label: "Loss", value: item.loss, color: "bg-red-500" },
        ];

        return (
          <div key={item.currency}>
            <h3 className="mb-4 text-sm font-semibold text-[#142544]">
              {item.currency}
            </h3>

            <div className="space-y-4">
              {metrics.map((metric) => (
                <div key={metric.label}>
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-600">
                      {metric.label}
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-[#142544]">
                      {item.currency} {formatMoney(metric.value)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${metric.color}`}
                      style={{
                        width: `${metric.value > 0 ? (metric.value / maxValue) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  )}
</div>
      <section className="mt-8">
        <h2 className="mb-4 font-semibold text-[#0b1730]">
          Your business tools
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => (
            <Link
              key={module.name}
              href={module.href}
              className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:border-emerald-400 hover:bg-emerald-50/50 hover:shadow-lg"
            >
              <div className="font-medium text-[#142544]">
                {module.name}
              </div>

              <p className="mt-1 text-sm text-slate-500">
                {module.description}
              </p>
            </Link>
          ))}
        </div>
      </section>
      <footer className="mt-10 border-t border-slate-200 pt-5 text-xs text-slate-400">
  BizPilot · Simple tools. Smarter businesses. · Powered by SoliTech.
</footer>
    </main>
  </div>;
}
