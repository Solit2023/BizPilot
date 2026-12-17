"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { RefreshCw } from "lucide-react";

interface AuditRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

const ENTITY_LABELS: Record<string, string> = {
  sales: "Sale",
  expenses: "Expense",
  stock_movements: "Stock movement",
  customer_payments: "Customer payment",
  invoice_payments: "Invoice payment",
  supplier_payments: "Supplier payment",
  purchases: "Purchase",
  invoices: "Invoice",
  products: "Product",
  customers: "Customer",
  suppliers: "Supplier",
  businesses: "Business",
  business_members: "Team member",
};

function shortId(id: string | null): string {
  if (!id) return "System";
  return `${id.slice(0, 8)}…`;
}

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Read-only activity log. Rows are written by database triggers
 * (see supabase/migrations/20261213180000_audit_trail.sql) and cannot be
 * edited or deleted from the app. Until that migration is applied to the
 * project database, the query fails and we say so plainly.
 */
export default function ActivityLog({ businessId }: { businessId: string }) {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const supabase = createClient();
    const { data, error: queryError } = await supabase
      .from("audit_logs")
      .select("id, actor_id, action, entity_type, entity_id, details, created_at")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (queryError) {
      setError(
        "The activity log is not available yet. If you are the workspace owner, ask us to apply the audit-trail database migration, then refresh.",
      );
      setRows([]);
    } else {
      setRows((data ?? []) as AuditRow[]);
    }
    setLoading(false);
  }, [businessId]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-navy-800" aria-labelledby="activity-log-heading">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="activity-log-heading" className="text-lg font-semibold text-[#0b1730] dark:text-white">
            Activity log
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Recent changes to sales, payments, stock, invoices and team records in this business.
            Entries are recorded automatically by the database and cannot be edited or deleted here.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-emerald-500 hover:text-emerald-700 dark:border-white/10 dark:text-slate-300"
          aria-label="Refresh activity log"
        >
          <RefreshCw size={15} aria-hidden /> Refresh
        </button>
      </div>

      {loading ? (
        <p className="mt-5 text-sm text-slate-500 dark:text-slate-400" role="status">Loading activity…</p>
      ) : error ? (
        <p className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200" role="alert">
          {error}
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-5 text-sm text-slate-500 dark:text-slate-400" role="status">
          No activity recorded yet. Sales, payments, stock changes and edits will appear here.
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-slate-100 dark:divide-white/5">
          {rows.map((row) => (
            <li key={row.id} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="text-slate-800 dark:text-slate-100">
                  <span className="font-medium capitalize">{row.action}</span>{" "}
                  {(ENTITY_LABELS[row.entity_type] ?? row.entity_type).toLowerCase()}
                  {row.entity_id && (
                    <span className="text-slate-400"> · {shortId(row.entity_id)}</span>
                  )}
                </span>
                <time dateTime={row.created_at} className="text-xs text-slate-500 dark:text-slate-400">
                  {formatWhen(row.created_at)} · by {shortId(row.actor_id)}
                </time>
              </div>
              {row.details && (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400">
                    View recorded details
                  </summary>
                  <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-slate-50 p-3 text-[11px] leading-5 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                    {JSON.stringify(row.details, null, 2)}
                  </pre>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
