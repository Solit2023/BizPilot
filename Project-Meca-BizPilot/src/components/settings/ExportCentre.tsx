"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { downloadCsv, moneyDecimal, dateStamp, toCsv } from "@/lib/exportCsv";
import { Download, Loader2 } from "lucide-react";

const PAGE_SIZE = 1000;
const MAX_PAGES = 50; // 50,000 rows hard cap per export

type DatasetId = "sales" | "expenses" | "inventory" | "customers" | "suppliers" | "invoices" | "purchases";

const DATASETS: { id: DatasetId; label: string; hint: string }[] = [
  { id: "sales", label: "Sales", hint: "Every sale with totals, paid amount and payment method" },
  { id: "expenses", label: "Expenses", hint: "All recorded business spending by category" },
  { id: "inventory", label: "Inventory", hint: "Products, SKUs, prices, stock and reorder levels" },
  { id: "customers", label: "Customers", hint: "Customer records and contact details" },
  { id: "suppliers", label: "Suppliers", hint: "Supplier records and contact details" },
  { id: "invoices", label: "Invoices", hint: "Invoice numbers, statuses, totals and balances" },
  { id: "purchases", label: "Purchases", hint: "Stock purchases with totals and amounts paid" },
];

/**
 * Fetch all rows for a business dataset, paging past PostgREST's default
 * 1000-row limit. Every query is pinned to the caller's business_id and
 * protected by RLS; nothing crosses workspaces.
 */
async function fetchAll(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  table: string,
  columns: string,
  businessId: string,
  orderBy: string,
): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq("business_id", businessId)
      .order(orderBy, { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as Record<string, unknown>[]));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return rows;
}

export default function ExportCentre({
  businessId,
  businessName,
}: {
  businessId: string;
  businessName: string;
}) {
  const [busy, setBusy] = useState<DatasetId | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const slug = businessName.replace(/[^a-z0-9]/gi, "_").replace(/^_+|_+$/g, "") || "business";

  async function exportDataset(id: DatasetId) {
    setBusy(id);
    setMessage("");
    setError("");
    try {
      const supabase = createClient();
      let headers: string[] = [];
      let rows: unknown[][] = [];
      let filename = "";

      if (id === "sales") {
        const [sales, customers] = await Promise.all([
          fetchAll(supabase, "sales", "sale_number, sold_at, customer_id, currency, subtotal_minor, discount_minor, tax_minor, total_minor, amount_paid_minor, payment_method, notes", businessId, "sold_at"),
          fetchAll(supabase, "customers", "id, name", businessId, "created_at"),
        ]);
        const customerNames = new Map(customers.map((c) => [String(c.id), String(c.name ?? "")]));
        headers = ["Sale number", "Date", "Customer", "Currency", "Subtotal", "Discount", "Tax", "Total", "Amount paid", "Balance", "Payment method", "Notes"];
        rows = sales.map((s) => [
          s.sale_number, s.sold_at, s.customer_id ? (customerNames.get(String(s.customer_id)) ?? "") : "Walk-in",
          s.currency, moneyDecimal(Number(s.subtotal_minor ?? 0)), moneyDecimal(Number(s.discount_minor ?? 0)),
          moneyDecimal(Number(s.tax_minor ?? 0)), moneyDecimal(Number(s.total_minor ?? 0)),
          moneyDecimal(Number(s.amount_paid_minor ?? 0)),
          moneyDecimal(Number(s.total_minor ?? 0) - Number(s.amount_paid_minor ?? 0)),
          s.payment_method, s.notes,
        ]);
        filename = `${slug}_sales_${dateStamp()}.csv`;
      } else if (id === "expenses") {
        const expenses = await fetchAll(supabase, "expenses", "spent_at, category, description, amount_minor, currency, payment_method, receipt_reference", businessId, "spent_at");
        headers = ["Date", "Category", "Description", "Amount", "Currency", "Payment method", "Receipt reference"];
        rows = expenses.map((e) => [e.spent_at, e.category, e.description, moneyDecimal(Number(e.amount_minor ?? 0)), e.currency, e.payment_method, e.receipt_reference]);
        filename = `${slug}_expenses_${dateStamp()}.csv`;
      } else if (id === "inventory") {
        const products = await fetchAll(supabase, "products", "name, sku, barcode, description, unit, sale_price_minor, cost_price_minor, currency, quantity_on_hand, reorder_level, target_stock_level, is_active", businessId, "name");
        headers = ["Product", "SKU", "Barcode", "Description", "Unit", "Sale price", "Cost price", "Currency", "Quantity on hand", "Reorder level", "Target stock", "Active"];
        rows = products.map((p) => [
          p.name, p.sku, p.barcode, p.description, p.unit, moneyDecimal(Number(p.sale_price_minor ?? 0)),
          moneyDecimal(Number(p.cost_price_minor ?? 0)), p.currency, p.quantity_on_hand,
          p.reorder_level, p.target_stock_level, p.is_active ? "Yes" : "No",
        ]);
        filename = `${slug}_inventory_${dateStamp()}.csv`;
      } else if (id === "customers") {
        const customers = await fetchAll(supabase, "customers", "name, phone, email, notes, created_at", businessId, "name");
        headers = ["Name", "Phone", "Email", "Notes", "Created"];
        rows = customers.map((c) => [c.name, c.phone, c.email, c.notes, c.created_at]);
        filename = `${slug}_customers_${dateStamp()}.csv`;
      } else if (id === "suppliers") {
        const suppliers = await fetchAll(supabase, "suppliers", "name, phone, email, address, notes, is_active, created_at", businessId, "name");
        headers = ["Name", "Phone", "Email", "Address", "Notes", "Active", "Created"];
        rows = suppliers.map((s) => [s.name, s.phone, s.email, s.address, s.notes, s.is_active ? "Yes" : "No", s.created_at]);
        filename = `${slug}_suppliers_${dateStamp()}.csv`;
      } else if (id === "invoices") {
        const [invoices, customers] = await Promise.all([
          fetchAll(supabase, "invoices", "invoice_number, customer_id, status, issued_at, due_at, currency, subtotal_minor, tax_minor, total_minor, amount_paid_minor, notes", businessId, "issued_at"),
          fetchAll(supabase, "customers", "id, name", businessId, "created_at"),
        ]);
        const customerNames = new Map(customers.map((c) => [String(c.id), String(c.name ?? "")]));
        headers = ["Invoice number", "Customer", "Status", "Issued", "Due", "Currency", "Subtotal", "Tax", "Total", "Amount paid", "Balance", "Notes"];
        rows = invoices.map((inv) => [
          inv.invoice_number, inv.customer_id ? (customerNames.get(String(inv.customer_id)) ?? "") : "",
          inv.status, inv.issued_at, inv.due_at, inv.currency,
          moneyDecimal(Number(inv.subtotal_minor ?? 0)), moneyDecimal(Number(inv.tax_minor ?? 0)),
          moneyDecimal(Number(inv.total_minor ?? 0)), moneyDecimal(Number(inv.amount_paid_minor ?? 0)),
          moneyDecimal(Number(inv.total_minor ?? 0) - Number(inv.amount_paid_minor ?? 0)), inv.notes,
        ]);
        filename = `${slug}_invoices_${dateStamp()}.csv`;
      } else if (id === "purchases") {
        const [purchases, suppliers] = await Promise.all([
          fetchAll(supabase, "purchases", "purchase_number, supplier_id, purchased_at, currency, total_minor, amount_paid_minor, notes", businessId, "purchased_at"),
          fetchAll(supabase, "suppliers", "id, name", businessId, "created_at"),
        ]);
        const supplierNames = new Map(suppliers.map((s) => [String(s.id), String(s.name ?? "")]));
        headers = ["Purchase number", "Supplier", "Date", "Currency", "Total", "Amount paid", "Balance owed", "Notes"];
        rows = purchases.map((p) => [
          p.purchase_number, supplierNames.get(String(p.supplier_id)) ?? "", p.purchased_at, p.currency,
          moneyDecimal(Number(p.total_minor ?? 0)), moneyDecimal(Number(p.amount_paid_minor ?? 0)),
          moneyDecimal(Number(p.total_minor ?? 0) - Number(p.amount_paid_minor ?? 0)), p.notes,
        ]);
        filename = `${slug}_purchases_${dateStamp()}.csv`;
      }

      downloadCsv(filename, toCsv(headers, rows));
      setMessage(`${DATASETS.find((d) => d.id === id)?.label} exported — ${rows.length} row${rows.length === 1 ? "" : "s"} in ${filename}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-navy-800" aria-labelledby="export-centre-heading">
      <h2 id="export-centre-heading" className="text-lg font-semibold text-[#0b1730] dark:text-white">
        Export your business data
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Download CSV copies of your records for spreadsheets, your accountant, or your own backup.
        Amounts are exported in their original currency — never converted or merged.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {DATASETS.map((dataset) => (
          <div key={dataset.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-white/10">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{dataset.label}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400" title={dataset.hint}>{dataset.hint}</p>
            </div>
            <button
              type="button"
              onClick={() => void exportDataset(dataset.id)}
              disabled={busy !== null}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              aria-label={`Download ${dataset.label} as CSV`}
            >
              {busy === dataset.id ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Download size={16} aria-hidden />}
              {busy === dataset.id ? "Exporting…" : "CSV"}
            </button>
          </div>
        ))}
      </div>

      {message && (
        <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
          Export failed: {error}
        </p>
      )}
      <p className="mt-4 text-xs text-slate-400">
        Exports include up to 50,000 rows per dataset and only records from this business workspace.
        For customer/supplier statements with running balances, use the buttons on the Customers and Suppliers screens.
      </p>
    </section>
  );
}
