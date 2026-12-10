
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import Sidebar from "../../components/Sidebar";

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
  created_at: string;
};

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
  new Date().toISOString().slice(0, 16)
   );
  const [receiptReference, setReceiptReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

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
      await loadExpenses(businessData.id);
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
            description: description.trim() || null,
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
          setSpentAt(new Date().toISOString().slice(0, 16));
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
          "id, category, description, amount_minor, currency, payment_method, spent_at, receipt_reference, created_at"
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
            description: description.trim() || null,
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
        setSpentAt(new Date().toISOString().slice(0, 16));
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

      const confirmed = window.confirm(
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
    <main className="min-h-screen bg-[#F5F7FB] p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <header className="relative mb-8 rounded-2xl border border-amber-100 bg-gradient-to-r from-amber-50 to-orange-50 p-6 pr-16 shadow-sm">
  <Sidebar />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold tracking-wider text-amber-600">
                BIZPILOT / EXPENSES
              </p>

              <h1 className="mt-2 text-3xl font-bold text-[#0B1730]">
                Business Expenses
              </h1>

              <p className="mt-2 text-gray-500">
                {business?.name || "Your business"}
              </p>
            </div>

            <Link
              href="/"
              className="whitespace-nowrap rounded-xl border border-amber-200 bg-white px-5 py-2.5 text-sm font-semibold text-amber-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-600 hover:text-white hover:shadow-md"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </header>


        {loading && (
          <p className="text-gray-500">Loading expenses...</p>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg">
            {error}
          </div>
        )}

      {!loading && !error && business && (

      <div className="space-y-6">
       <div className="bg-white rounded-xl border p-6">
        <h2 className="text-xl font-semibold mb-6">
          Record a Business Expense
        </h2>


        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          <div className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-rose-300">
            <p className="text-sm font-semibold text-rose-700">
              Total Recorded Expenses
            </p>

            <h2 className="text-2xl font-bold text-rose-700 mt-2">
              {business.base_currency}{" "}
              {(totalExpenses / 100).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h2>

            <p className="text-sm text-gray-400 mt-2">
              Based on the latest 50 expenses
            </p>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-orange-300">
            <p className="text-sm font-semibold text-orange-700">
              Number of Recorded Expenses
            </p>

            <h2 className="text-2xl font-bold text-[#0B1730] mt-2">
              {expenses.length}
            </h2>

            <p className="text-sm text-gray-400 mt-2">
              Latest expense records
            </p>
          </div>

        </div>


        <form
          onSubmit={editingExpenseId ? updateExpense : addExpense}
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >
          <div>
            <label className="block text-sm font-medium mb-2">
              Expense Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Rent, Transport, Electricity"
              required
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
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
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What was the expense for?"
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full border rounded-lg p-3"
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
            <label className="block text-sm font-medium mb-2">
              Date and Time
            </label>
            <input
              type="datetime-local"
              value={spentAt}
              onChange={(e) => setSpentAt(e.target.value)}
              required
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Receipt Reference (Optional)
            </label>
            <input
              type="text"
              value={receiptReference}
              onChange={(e) => setReceiptReference(e.target.value)}
              placeholder="Receipt or transaction number"
              className="w-full border rounded-lg p-3"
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
                setSpentAt(new Date().toISOString().slice(0, 16));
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
          <p className="text-gray-500">
            No expenses recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-gray-500">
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
      </div>

              )}
            </div>
          </main>
        );
      }
