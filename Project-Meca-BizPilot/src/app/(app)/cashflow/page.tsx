
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/ui";
import Link from "next/link";

type Business = {
  id: string;
  name: string;
  base_currency: string;
};

type Sale = {
  id: string;
  sold_at: string;
  total_minor: number;
  amount_paid_minor: number;
  payment_method: string;
};

type CustomerPayment = {
  id: string;
  sale_id: string;
  amount_minor: number;
  payment_method: string;
  received_at: string;
};

type SupplierPayment = {
  id: string;
  amount_minor: number;
  payment_method: string;
  paid_at: string;
};


type Expense = {
  id: string;
  category: string;
  amount_minor: number;
  spent_at: string;
};


function getRange(
  period: string,
  customStart?: string,
  customEnd?: string
) {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);

  if (period === "custom") {
    if (customStart && customEnd) {
      start.setTime(new Date(`${customStart}T00:00:00`).getTime());
      end.setTime(new Date(`${customEnd}T23:59:59.999`).getTime());
    } else {
      // Incomplete custom range: match nothing rather than silently
      // presenting this month's figures as a custom range.
      return { start: "", end: "" };
    }
  } else if (period === "today") {
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
  } else if (period === "week") {
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    end.setTime(start.getTime());
    end.setDate(end.getDate() + 7);
    end.setMilliseconds(-1);
  } else {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    end.setMonth(end.getMonth() + 1, 1);
    end.setHours(0, 0, 0, 0);
    end.setMilliseconds(-1);
  }

  return { start: start.toISOString(), end: end.toISOString() };
}


export default function CashFlowPage() {
  const supabase = createClient();

  const [business, setBusiness] = useState<Business | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [payments, setPayments] = useState<CustomerPayment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [supplierPayments, setSupplierPayments] = useState<SupplierPayment[]>([]);
  const [period, setPeriod] = useState("month");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCashFlow() {
      setLoading(true);
      setError("");

      try {
        const { data: { user }, error: userError } =
          await supabase.auth.getUser();

        if (userError || !user) {
          throw new Error("Please sign in to view cash flow.");
        }

        const { data: membership, error: memberError } = await supabase
          .from("business_members")
          .select("business_id")
          .eq("user_id", user.id)
          .limit(1)
          .single();

        if (memberError || !membership) {
          throw new Error("No business membership was found.");
        }

        const { data: businessData, error: businessError } = await supabase
          .from("businesses")
          .select("id, name, base_currency")
          .eq("id", membership.business_id)
          .single();

        if (businessError || !businessData) {
          throw new Error("Could not load your business.");
        }

        setBusiness(businessData);

        const [
          salesResult,
          paymentsResult,
          expensesResult,
          supplierPaymentsResult,
        ] = await Promise.all([
          supabase
            .from("sales")
            .select("id, sold_at, total_minor, amount_paid_minor, payment_method")
            .eq("business_id", businessData.id),

          supabase
            .from("customer_payments")
            .select("id, sale_id, amount_minor, payment_method, received_at")
            .eq("business_id", businessData.id),

          supabase
            .from("expenses")
            .select("id, category, amount_minor, spent_at")
            .eq("business_id", businessData.id),

          supabase
            .from("supplier_payments")
            .select("id, amount_minor, payment_method, paid_at")
            .eq("business_id", businessData.id),
        ]);


        if (salesResult.error) throw salesResult.error;
        if (paymentsResult.error) throw paymentsResult.error;
        if (expensesResult.error) throw expensesResult.error;
        if (supplierPaymentsResult.error) throw supplierPaymentsResult.error;


        setSales(salesResult.data || []);
        setPayments(paymentsResult.data || []);
        setExpenses(expensesResult.data || []);
        setSupplierPayments(supplierPaymentsResult.data || []);

      } catch (err) {
        setError(
          err instanceof Error && err.message
            ? err.message
            : "Could not load cash flow data."
        );
      } finally {
        setLoading(false);
      }
    }

    loadCashFlow();
  }, [period]);

  const range = getRange(period, startDate, endDate);

  const periodSales = sales.filter(
    (sale) => sale.sold_at >= range.start && sale.sold_at <= range.end
  );

  const periodPayments = payments.filter(
    (payment) =>
      payment.received_at >= range.start &&
      payment.received_at <= range.end
  );

  const periodExpenses = expenses.filter(
    (expense) =>
      expense.spent_at >= range.start &&
      expense.spent_at <= range.end
  );

  const periodSupplierPayments = supplierPayments.filter(
  (payment) =>
    payment.paid_at >= range.start &&
    payment.paid_at <= range.end
);

  const initialCollections = periodSales.reduce(
    (sum, sale) => sum + Number(sale.amount_paid_minor || 0),
    0
  );

  const additionalCollections = periodPayments.reduce(
    (sum, payment) => sum + Number(payment.amount_minor || 0),
    0
  );

  const cashInflows = initialCollections + additionalCollections;

  const cashOutflows =
    periodExpenses.reduce(
      (sum, expense) => sum + Number(expense.amount_minor || 0),
      0
    ) +
    periodSupplierPayments.reduce(
      (sum, payment) => sum + Number(payment.amount_minor || 0),
      0
    );


  const netCashFlow = cashInflows - cashOutflows;

  const dailyTotals: Record<string, { inflows: number; outflows: number }> = {};

  function addDailyAmount(date: string, type: "inflows" | "outflows", amount: number) {
    const day = new Date(date).toLocaleDateString("en-CA");

    if (!dailyTotals[day]) {
      dailyTotals[day] = { inflows: 0, outflows: 0 };
    }

    dailyTotals[day][type] += amount;
  }

  periodSales.forEach((sale) => {
    addDailyAmount(
      sale.sold_at,
      "inflows",
      Number(sale.amount_paid_minor || 0)
    );
  });

  periodSupplierPayments.forEach((payment) => {
    addDailyAmount(
      payment.paid_at,
      "outflows",
      Number(payment.amount_minor || 0)
    );
  });


  periodPayments.forEach((payment) => {
    addDailyAmount(
      payment.received_at,
      "inflows",
      Number(payment.amount_minor || 0)
    );
  });

  periodExpenses.forEach((expense) => {
    addDailyAmount(
      expense.spent_at,
      "outflows",
      Number(expense.amount_minor || 0)
    );
  });

  const dailyCashFlow = Object.entries(dailyTotals)
    .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
    .map(([date, totals]) => ({
      date,
      ...totals,
    }));


  const additionalPaymentsBySale = payments.reduce(
    (totals, payment) => {
      totals[payment.sale_id] =
        (totals[payment.sale_id] || 0) + Number(payment.amount_minor || 0);
      return totals;
    },
    {} as Record<string, number>
  );

  const outstandingBalance = sales.reduce((sum, sale) => {
    const paid =
      Number(sale.amount_paid_minor || 0) +
      (additionalPaymentsBySale[sale.id] || 0);

    return sum + Math.max(0, Number(sale.total_minor || 0) - paid);
  }, 0);

  const paymentMethods: Record<string, number> = {};

  periodSales.forEach((sale) => {
    const method = sale.payment_method || "other";
    paymentMethods[method] =
      (paymentMethods[method] || 0) +
      Number(sale.amount_paid_minor || 0);
  });

  periodPayments.forEach((payment) => {
    const method = payment.payment_method || "other";
    paymentMethods[method] =
      (paymentMethods[method] || 0) +
      Number(payment.amount_minor || 0);
  });

  function money(amount: number) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: business?.base_currency || "KES",
    }).format(amount / 100);
  }


  function exportCSV() {
    const rows = [
      ["BIZPILOT CASH FLOW REPORT"],
      ["Business", business?.name || ""],
      ["Period", period],
      ["Start Date", range.start],
      ["End Date", range.end],
      [],
      ["Financial Summary"],
      ["Cash Inflows", cashInflows / 100],
      ["Cash Outflows", cashOutflows / 100],
      ["Net Cash Flow", netCashFlow / 100],
      ["Outstanding Customer Balances", outstandingBalance / 100],
      [],
      ["Daily Cash Flow"],
      ["Date", "Money Received", "Money Spent"],
      ...dailyCashFlow.map((day) => [
        day.date,
        day.inflows / 100,
        day.outflows / 100,
      ]),
      [],
      ["Payments by Method"],
      ["Payment Method", "Amount"],
      ...Object.entries(paymentMethods).map(([method, amount]) => [
        method,
        amount / 100,
      ]),
      [],
      ["Expenses by Category"],
      ["Category", "Amount"],
      ...Object.entries(
        periodExpenses.reduce((totals, expense) => {
          totals[expense.category] =
            (totals[expense.category] || 0) +
            Number(expense.amount_minor || 0);
          return totals;
        }, {} as Record<string, number>)
      ).map(([category, amount]) => [category, amount / 100]),
    ];

    const csvContent = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "BizPilot-Cash-Flow-Report.csv";
    link.click();

    URL.revokeObjectURL(url);
  }


    if (loading) {
      return <div className="p-8">Loading cash flow...</div>;
    }

    if (error) {
      return <div className="p-8 text-red-600">{error}</div>;
    }

  return (
   <div className="space-y-6">
        <PageHeader eyebrow="BizPilot / Cash Flow" title="Cash Flow" subtitle={(business?.name ? business.name + " · Track money received and spent" : "Track money received and spent")} />
        <div className="bp-card p-4 sm:p-5"><div className="mt-6 flex flex-nowrap items-center justify-between gap-2 sm:gap-4">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:gap-3">
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full min-w-0 rounded-xl border border-cyan-200 bg-white px-2 py-2 text-xs sm:w-auto sm:px-4 sm:py-2.5 sm:text-sm"
              >
                <option value="today">Today</option>
                <option value="week">This week</option>
                <option value="month">This month</option>
                <option value="custom">Custom Range</option>
              </select>

              {period === "custom" && (
                <>
                  <input
                    type="date"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="rounded-xl border border-cyan-200 bg-white px-2 py-2 text-xs sm:px-3 sm:py-2.5 sm:text-sm"
                  />

                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="rounded-xl border border-cyan-200 bg-white px-2 py-2 text-xs sm:px-3 sm:py-2.5 sm:text-sm"
                  />
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              <button
                onClick={exportCSV}
                className="whitespace-nowrap rounded-xl bg-emerald-600 px-2.5 py-2 text-xs text-sm sm:text-base font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-emerald-700 sm:px-5 sm:py-2.5 sm:text-sm"
              >
                Export CSV
              </button>

              <button
                onClick={() => window.print()}
                className="whitespace-nowrap rounded-xl bg-blue-600 px-2.5 py-2 text-xs text-sm sm:text-base font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-blue-700 sm:px-5 sm:py-2.5 sm:text-sm"
              >
                Print PDF
              </button>
            </div>
          </div>

               </div>   
          <div className="grid grid-cols-2 gap-3 sm:gap-4">

            <div className="rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-300">
              <p className="text-xs sm:text-sm font-semibold text-emerald-700">
                Cash Inflows
              </p>
              <p className="mt-2 text-base sm:text-lg sm:text-xl font-bold text-emerald-800 break-words">
                {money(cashInflows)}
              </p>
            </div>

            <div className="rounded-xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-rose-300">
              <p className="text-xs sm:text-sm font-semibold text-rose-700">
                Cash Outflows
              </p>
              <p className="mt-2 text-base sm:text-lg sm:text-xl font-bold text-rose-800 break-words">
                {money(cashOutflows)}
              </p>
            </div>

            <div className="rounded-xl border border-cyan-100 bg-gradient-to-br from-cyan-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-cyan-300">
              <p className="text-xs sm:text-sm font-semibold text-cyan-700">
                Net Cash Flow
              </p>
              <p className={`mt-2 text-base sm:text-lg sm:text-xl font-bold break-words ${
                netCashFlow >= 0 ? "text-emerald-700" : "text-rose-700"
              }`}>
                {money(netCashFlow)}
              </p>
            </div>

            <div className="rounded-xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-amber-300">
              <p className="text-xs sm:text-sm font-semibold text-amber-700">
                Outstanding Customer Balances
              </p>
              <p className="mt-2 text-base sm:text-lg sm:text-xl font-bold text-amber-800 break-words">
                {money(outstandingBalance)}
              </p>
            </div>

          </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border bg-white p-6 dark:bg-navy-800 dark:border-white/10">
            <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Money Received</h2>

            <p className="mb-2 text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">Initial sale payments</p>
            <p className="mb-4 text-xl font-semibold text-emerald-600 dark:text-emerald-400">
              {money(initialCollections)}
            </p>

            <p className="mb-2 text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">Additional customer payments</p>
            <p className="text-xl font-semibold text-emerald-600 dark:text-emerald-400">
              {money(additionalCollections)}
            </p>
          </section>

          <section className="rounded-xl border bg-white p-6 dark:bg-navy-800 dark:border-white/10">
            <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Payments by Method</h2>

            {Object.entries(paymentMethods).length === 0 ? (
              <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">No payments recorded in this period.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(paymentMethods).map(([method, amount]) => (
                  <div key={method} className="flex justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-2">
                    <span className="capitalize text-slate-600 dark:text-slate-400">
                      {method.replace("_", " ")}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{money(amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="mt-6 rounded-xl border bg-white p-6 dark:bg-navy-800 dark:border-white/10">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Daily Cash Flow Trend</h2>
          <p className="mb-6 mt-1 text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Money received compared with money spent each day
          </p>

          {dailyCashFlow.length === 0 ? (
            <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              No cash flow activity recorded in this period.
            </p>
          ) : (
            <div className="space-y-5">
              {dailyCashFlow.map((day) => {
                const maximum = Math.max(
                  day.inflows,
                  day.outflows,
                  1
                );

                return (
                  <div key={day.date}>
                    <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                      {new Date(day.date + "T00:00:00").toLocaleDateString(
                        undefined,
                        { day: "numeric", month: "short" }
                      )}
                    </p>

                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="w-20 text-xs text-green-700">
                          Received
                        </span>
                        <div className="h-3 flex-1 rounded-full bg-gray-100">
                          <div
                            className="h-3 rounded-full bg-green-500"
                            style={{
                              width: `${(day.inflows / maximum) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="w-28 text-right text-xs font-medium">
                          {money(day.inflows)}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="w-20 text-xs text-red-600">
                          Spent
                        </span>
                        <div className="h-3 flex-1 rounded-full bg-gray-100">
                          <div
                            className="h-3 rounded-full bg-red-500"
                            style={{
                              width: `${(day.outflows / maximum) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="w-28 text-right text-xs font-medium">
                          {money(day.outflows)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>


        <section className="mt-6 rounded-xl border bg-white p-6 dark:bg-navy-800 dark:border-white/10">
          <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Cash Outflows by Expense</h2>

          {periodExpenses.length === 0 ? (
            <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">No expenses recorded in this period.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(
                periodExpenses.reduce((totals, expense) => {
                  totals[expense.category] =
                    (totals[expense.category] || 0) +
                    Number(expense.amount_minor || 0);
                  return totals;
                }, {} as Record<string, number>)
              )
                .sort((a, b) => b[1] - a[1])
                .map(([category, amount]) => (
                  <div key={category} className="flex justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-2">
                    <span className="text-slate-600 dark:text-slate-400">{category}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{money(amount)}</span>
                  </div>
                ))}
            </div>
          )}
        </section>

        <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
          Cash flow includes recorded customer payments, business expenses
          and supplier payments made in the selected period.
        </p>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          main {
            background: white !important;
            min-height: auto !important;
            padding: 0 !important;
          }

          button,
          select,
          input {
            display: none !important;
          }

          section,
          article {
            break-inside: avoid;
            box-shadow: none !important;
          }

          h1, h2 {
            color: black !important;
          }
        }
      `}</style>

    </div>
  );
}
