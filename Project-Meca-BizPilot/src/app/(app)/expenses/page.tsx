
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { confirmAction } from "@/lib/toast";
import { PageHeader } from "@/components/ui";
import ScrollReveal from "@/components/ScrollReveal";

type Business = {
  id: string;
  name: string;
  base_currency: string;
};

type Expense = {
  id: string;
  category: string;
  description: string;
  amount_minor: number;
  currency: string;
  payment_method: string;
  spent_at: string;
  receipt_reference: string | null;
  recurring_expense_id: string | null;
  created_at: string;
};

type RecurringExpense = {
  id: string;
  category: string;
  description: string | null;
  amount_minor: number;
  currency: string;
  payment_method: string;
  frequency: "weekly" | "monthly" | "quarterly" | "annually";
  next_due_date: string;
  end_date: string | null;
  is_active: boolean;
};

function localTodayForInput() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Local YYYY-MM-DDTHH:mm for <input type="datetime-local">.
 *  Date.toISOString() is UTC and would shift the default by the TZ offset
 *  (3h in Kenya), corrupting early-morning expenses into the previous day. */
function localNowForInput() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export default function ExpensesPage() {
  const supabase = createClient();

  const [business, setBusiness] = useState<Business | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [spentAt, setSpentAt] = useState(
  localNowForInput()
   );
  const [receiptReference, setReceiptReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [recurring, setRecurring] = useState<RecurringExpense[]>([]);
  const [recurringUnavailable, setRecurringUnavailable] = useState(false);
  const [recCategory, setRecCategory] = useState("");
  const [recDescription, setRecDescription] = useState("");
  const [recAmount, setRecAmount] = useState("");
  const [recPaymentMethod, setRecPaymentMethod] = useState("cash");
  const [recFrequency, setRecFrequency] = useState<RecurringExpense["frequency"]>("monthly");
  const [recNextDue, setRecNextDue] = useState(localTodayForInput());
  const [recEndDate, setRecEndDate] = useState("");
  const [recSaving, setRecSaving] = useState(false);
  const [recNotice, setRecNotice] = useState("");

  useEffect(() => {
    loadBusiness();
  }, []);

  async function loadBusiness() {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please sign in to manage expenses.");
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
      // Post any due recurring expenses first (idempotent in the database),
      // then load expenses + schedules. Failures here (e.g. migration not
      // yet applied) must not block the rest of the page.
      const { error: materializeError } = await supabase.rpc(
        "materialize_recurring_expenses",
        { p_business_id: businessData.id },
      );
      if (materializeError) setRecurringUnavailable(true);
      await loadExpenses(businessData.id);
      await loadRecurring(businessData.id);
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
      async function addExpense(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();

      if (!business) return;

      const amountNumber = Number(amount);

      if (!category.trim() || !amount || !Number.isFinite(amountNumber) || amountNumber <= 0) {
        setError("Enter a category and a valid expense amount.");
        return;
      }

      setSaving(true);
      setError("");

      try {
        const { error: insertError } = await supabase
          .from("expenses")
          .insert({
            business_id: business.id,
            category: category.trim(),
            description: description.trim(),
            amount_minor: Math.round(amountNumber * 100),
            currency: business.base_currency,
            payment_method: paymentMethod,
            spent_at: new Date(spentAt).toISOString(),
            receipt_reference: receiptReference.trim() || null,
          });

        if (insertError) throw insertError;

        await loadExpenses(business.id);

          setCategory("");
          setDescription("");
          setAmount("");
          setPaymentMethod("cash");
          setSpentAt(localNowForInput());
          setReceiptReference("");
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Could not save expense."
          );
        } finally {
          setSaving(false);
        }
      }

    async function loadExpenses(businessId: string) {
      const { data, error: fetchError } = await supabase
        .from("expenses")
        .select(
          "id, category, description, amount_minor, currency, payment_method, spent_at, receipt_reference, recurring_expense_id, created_at"
        )
        .eq("business_id", businessId)
        .order("spent_at", { ascending: false })
        .limit(50);

      if (fetchError) {
        setError(fetchError.message);
        return;
      }

      setExpenses(data || []);
    }

    async function loadRecurring(businessId: string) {
      const { data, error: fetchError } = await supabase
        .from("recurring_expenses")
        .select(
          "id, category, description, amount_minor, currency, payment_method, frequency, next_due_date, end_date, is_active",
        )
        .eq("business_id", businessId)
        .order("next_due_date", { ascending: true });

      if (fetchError) {
        setRecurringUnavailable(true);
        return;
      }
      setRecurring((data || []) as RecurringExpense[]);
    }

    async function createRecurring(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();
      if (!business) return;
      setRecNotice("");
      setError("");

      const amountNumber = Number(recAmount);
      if (!recCategory.trim() || !Number.isFinite(amountNumber) || amountNumber <= 0 || !recNextDue) {
        setError("Enter a category, a valid amount and a first due date for the recurring expense.");
        return;
      }
      if (recEndDate && recEndDate < recNextDue) {
        setError("The end date must be on or after the first due date.");
        return;
      }

      setRecSaving(true);
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        const { error: insertError } = await supabase.from("recurring_expenses").insert({
          business_id: business.id,
          category: recCategory.trim(),
          description: recDescription.trim() || null,
          amount_minor: Math.round(amountNumber * 100),
          currency: business.base_currency,
          payment_method: recPaymentMethod,
          frequency: recFrequency,
          next_due_date: recNextDue,
          end_date: recEndDate || null,
          created_by: user?.id ?? null,
        });
        if (insertError) throw insertError;

        // Post anything already due (e.g. a past first due date) right away.
        await supabase.rpc("materialize_recurring_expenses", { p_business_id: business.id });
        await loadExpenses(business.id);
        await loadRecurring(business.id);

        setRecCategory("");
        setRecDescription("");
        setRecAmount("");
        setRecEndDate("");
        setRecNotice("Recurring expense saved. Due amounts post to Expenses automatically — they never post twice for the same date.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save the recurring expense.");
      } finally {
        setRecSaving(false);
      }
    }

    async function toggleRecurringActive(rec: RecurringExpense) {
      if (!business) return;
      setError("");
      const { error: updateError } = await supabase
        .from("recurring_expenses")
        .update({ is_active: !rec.is_active, updated_at: new Date().toISOString() })
        .eq("id", rec.id)
        .eq("business_id", business.id);
      if (updateError) {
        setError(updateError.message);
        return;
      }
      await loadRecurring(business.id);
    }

    async function deleteRecurring(rec: RecurringExpense) {
      if (!business) return;
      const confirmed = await confirmAction(
        `Stop and delete the recurring “${rec.category}” schedule? Expenses already posted stay in your records; only future postings stop.`,
      );
      if (!confirmed) return;
      setError("");
      const { error: deleteError } = await supabase
        .from("recurring_expenses")
        .delete()
        .eq("id", rec.id)
        .eq("business_id", business.id);
      if (deleteError) {
        setError(deleteError.message);
        return;
      }
      await loadRecurring(business.id);
    }
    const totalExpenses = expenses.reduce(
      (total, expense) =>
        total + Number(expense.amount_minor),
      0
    );
    const expenseCategories = Array.from(
      new Set(expenses.map((expense) => expense.category))
    );

    const filteredExpenses = expenses.filter((expense) => {
      const matchesSearch =
        expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (expense.description || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        (expense.receipt_reference || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      const matchesCategory =
        categoryFilter === "all" ||
        expense.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });

    function startEditingExpense(expense: Expense) {
      setEditingExpenseId(expense.id);
      setCategory(expense.category);
      setDescription(expense.description || "");
      setAmount((Number(expense.amount_minor) / 100).toFixed(2));
      setPaymentMethod(expense.payment_method);

      const date = new Date(expense.spent_at);

      const localDateTime = new Date(
        date.getTime() - date.getTimezoneOffset() * 60000
      )
        .toISOString()
        .slice(0, 16);

      setSpentAt(localDateTime);
      setReceiptReference(expense.receipt_reference || "");

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

        async function updateExpense(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();

      if (!business || !editingExpenseId) return;

      const amountNumber = Number(amount);

      if (
        !category.trim() ||
        !Number.isFinite(amountNumber) ||
        amountNumber <= 0
      ) {
        setError("Enter a category and a valid expense amount.");
        return;
      }

      setSaving(true);
      setError("");

      try {
        const { error: updateError } = await supabase
          .from("expenses")
          .update({
            category: category.trim(),
            description: description.trim(),
            amount_minor: Math.round(amountNumber * 100),
            payment_method: paymentMethod,
            spent_at: new Date(spentAt).toISOString(),
            receipt_reference: receiptReference.trim() || null,
          })
          .eq("id", editingExpenseId)
          .eq("business_id", business.id);

        if (updateError) throw updateError;

        setEditingExpenseId(null);
        setCategory("");
        setDescription("");
        setAmount("");
        setPaymentMethod("cash");
        setSpentAt(localNowForInput());
        setReceiptReference("");

        await loadExpenses(business.id);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not update expense."
        );
      } finally {
        setSaving(false);
      }
    }

        async function deleteExpense(expenseId: string) {
      if (!business) return;

      const confirmed = await confirmAction(
        "Are you sure you want to delete this expense? This action cannot be undone."
      );

      if (!confirmed) return;

      setError("");

      const { error: deleteError } = await supabase
        .from("expenses")
        .delete()
        .eq("id", expenseId)
        .eq("business_id", business.id);

      if (deleteError) {
        setError(deleteError.message);
        return;
      }

      await loadExpenses(business.id);
    }

  return (
   <div className="space-y-6">
        <PageHeader eyebrow="BizPilot / Expenses" title="Business Expenses" subtitle={business?.name || "Your business"} />


        {loading && (
          <p className="text-slate-500 dark:text-slate-400">Loading expenses...</p>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg">
            {error}
          </div>
        )}

      {!loading && !error && business && (

      <div className="space-y-6">
       <ScrollReveal>
       <div className="bg-white rounded-xl border p-6 dark:bg-navy-800 dark:border-white/10">
        <h2 className="text-xl font-semibold mb-6 text-slate-900 dark:text-white">
          Record a Business Expense
        </h2>


        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          <ScrollReveal delay={0}>
          <div className="rounded-2xl border border-rose-100 dark:border-rose-900/30 bg-gradient-to-br from-rose-50 to-white dark:from-rose-900/20 dark:to-navy-800 p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-rose-300">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
              Total Recorded Expenses
            </p>

            <h2 className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-2">
              {business.base_currency}{" "}
              {(totalExpenses / 100).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h2>

            <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500 mt-2">
              Based on the latest 50 expenses
            </p>
          </div>
          </ScrollReveal>

          <ScrollReveal delay={0.08}>
          <div className="rounded-2xl border border-orange-100 dark:border-orange-900/30 bg-gradient-to-br from-orange-50 to-white dark:from-orange-900/20 dark:to-navy-800 p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-orange-300">
            <p className="text-sm font-semibold text-orange-700 dark:text-orange-300">
              Number of Recorded Expenses
            </p>

            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
              {expenses.length}
            </h2>

            <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500 mt-2">
              Latest expense records
            </p>
          </div>
          </ScrollReveal>

        </div>


        <form
          onSubmit={editingExpenseId ? updateExpense : addExpense}
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >
          <div>
            <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">
              Expense Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Rent, Transport, Electricity"
              required
              className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">
              Amount ({business.base_currency})
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              required
              className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What was the expense for?"
              className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
            >
              <option value="cash">Cash</option>
              <option value="mpesa">M-Pesa</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="credit">Credit</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">
              Date and Time
            </label>
            <input
              type="datetime-local"
              value={spentAt}
              onChange={(e) => setSpentAt(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">
              Receipt Reference (Optional)
            </label>
            <input
              type="text"
              value={receiptReference}
              onChange={(e) => setReceiptReference(e.target.value)}
              placeholder="Receipt or transaction number"
              className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50"
            >
             {saving
              ? "Saving..."
              : editingExpenseId
                ? "Update Expense"
                : "Record Expense"}
            </button>
            {editingExpenseId && (
            <button
              type="button"
              onClick={() => {
                setEditingExpenseId(null);
                setCategory("");
                setDescription("");
                setAmount("");
                setPaymentMethod("cash");
                setSpentAt(localNowForInput());
                setReceiptReference("");
                setError("");
              }}
              className="ml-3 border border-gray-300 px-6 py-3 rounded-lg font-semibold hover:bg-gray-50"
            >
              Cancel Editing
            </button>
          )}
          </div>
        </form>
      </div>
       </ScrollReveal>

      <ScrollReveal>
      <div className="bg-white rounded-xl border p-6 mt-6 dark:bg-navy-800 dark:border-white/10">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          Recurring Expenses
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          For bills that repeat — rent, data bundles, transport. Due amounts post to Expenses
          automatically when you open this page, and never twice for the same date.
        </p>

        {recurringUnavailable ? (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200" role="status">
            Recurring schedules are not available yet — the database update needs to be applied first.
            Manual expenses below keep working as normal.
          </p>
        ) : (
          <>
            <form onSubmit={createRecurring} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label htmlFor="rec-category" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">Category</label>
                <input id="rec-category" type="text" required value={recCategory} onChange={(e) => setRecCategory(e.target.value)} placeholder="e.g. Rent" className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white" />
              </div>
              <div>
                <label htmlFor="rec-amount" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">Amount ({business.base_currency})</label>
                <input id="rec-amount" type="number" required min="0.01" step="0.01" value={recAmount} onChange={(e) => setRecAmount(e.target.value)} placeholder="Enter amount" className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white" />
              </div>
              <div>
                <label htmlFor="rec-frequency" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">Repeats</label>
                <select id="rec-frequency" value={recFrequency} onChange={(e) => setRecFrequency(e.target.value as RecurringExpense["frequency"])} className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white">
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="annually">Yearly</option>
                </select>
              </div>
              <div>
                <label htmlFor="rec-description" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">Description (optional)</label>
                <input id="rec-description" type="text" value={recDescription} onChange={(e) => setRecDescription(e.target.value)} placeholder="What is it for?" className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white" />
              </div>
              <div>
                <label htmlFor="rec-method" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">Payment Method</label>
                <select id="rec-method" value={recPaymentMethod} onChange={(e) => setRecPaymentMethod(e.target.value)} className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white">
                  <option value="cash">Cash</option>
                  <option value="mpesa">M-Pesa</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="credit">Credit</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rec-next-due" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">First due</label>
                  <input id="rec-next-due" type="date" required value={recNextDue} onChange={(e) => setRecNextDue(e.target.value)} className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white" />
                </div>
                <div>
                  <label htmlFor="rec-end-date" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-200">Ends (optional)</label>
                  <input id="rec-end-date" type="date" value={recEndDate} onChange={(e) => setRecEndDate(e.target.value)} className="w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white" />
                </div>
              </div>
              <div className="md:col-span-3">
                <button type="submit" disabled={recSaving} className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50">
                  {recSaving ? "Saving…" : "Add recurring expense"}
                </button>
              </div>
            </form>

            {recNotice && (
              <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" role="status">
                {recNotice}
              </p>
            )}

            {recurring.length === 0 ? (
              <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">No recurring expenses yet.</p>
            ) : (
              <ul className="mt-5 divide-y divide-slate-100 dark:divide-white/5">
                {recurring.map((rec) => (
                  <li key={rec.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <span className="text-slate-700 dark:text-slate-200">
                      <span className="font-medium text-slate-900 dark:text-white">{rec.category}</span>
                      {rec.description ? ` — ${rec.description}` : ""}{" "}
                      <span className="capitalize text-slate-500 dark:text-slate-400">
                        · {rec.frequency === "annually" ? "yearly" : rec.frequency}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {new Intl.NumberFormat(undefined, { style: "currency", currency: rec.currency }).format(Number(rec.amount_minor) / 100)}
                        {" · next due "}
                        {new Date(`${rec.next_due_date}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                        {rec.end_date ? ` · ends ${new Date(`${rec.end_date}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}` : ""}
                        {!rec.is_active && " · paused/finished"}
                      </span>
                    </span>
                    <span className="flex gap-3">
                      <button type="button" onClick={() => void toggleRecurringActive(rec)} className="font-medium text-blue-600 hover:text-blue-800">
                        {rec.is_active ? "Pause" : "Resume"}
                      </button>
                      <button type="button" onClick={() => void deleteRecurring(rec)} className="font-medium text-red-600 hover:text-red-800">
                        Delete
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      </ScrollReveal>

      <ScrollReveal>
      <div className="bg-white rounded-xl border p-6 mt-6">
        <h2 className="text-xl font-semibold mb-5">
          Recent Expenses
        </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search category, description or receipt..."
          className="w-full border rounded-lg p-3"
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full border rounded-lg p-3"
        >
          <option value="all">All Categories</option>

          {expenseCategories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>


        {expenses.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">
            No expenses recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Description</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3 text-right">Amount</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {new Date(expense.spent_at).toLocaleDateString()}
                    </td>

                    <td className="py-3 pr-4 font-medium">
                      {expense.category}
                      {expense.recurring_expense_id && (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                          Recurring
                        </span>
                      )}
                    </td>

                    <td className="py-3 pr-4">
                      {expense.description || "-"}
                    </td>

                    <td className="py-3 pr-4 capitalize">
                      {expense.payment_method.replace("_", " ")}
                    </td>

                    <td className="py-3 text-right font-semibold whitespace-nowrap">
                      {new Intl.NumberFormat(undefined, {
                        style: "currency",
                        currency: expense.currency,
                      }).format(Number(expense.amount_minor) / 100)}
                    </td>

                    <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => startEditingExpense(expense)}
                      className="text-blue-600 hover:text-blue-800 font-medium">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteExpense(expense.id)}
                      className="ml-3 text-red-600 hover:text-red-800 font-medium"
                    >
                      Delete
                    </button>
                  </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </ScrollReveal>
      </div>

              )}
            </div>
        );
      }
