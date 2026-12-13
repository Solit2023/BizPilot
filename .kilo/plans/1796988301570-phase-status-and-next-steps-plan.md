# BizPilot — Phase status & next-steps plan

Question answered: where does the project stand against the Phase 0–3 roadmap?
Basis: code audit of `Project-Meca-BizPilot/src` on 2026-12-11 (not the earlier claims alone).

## Current position

### Phase 0 — Shell & system: ~90% done
Done and verified in code:
- Shared `(app)` layout + `AppShell` (desktop sidebar with collapse/expand fix, mobile bottom nav, sticky topbar, global ⌘K search, notification bell) — `src/components/AppShell.tsx`, `src/app/(app)/layout.tsx`.
- Design tokens + shared UI primitives (`ui.tsx`, `globals.css` `@theme`), Inter font, focus-visible styles.
- Zero native `alert()`/`window.confirm` left in `src` — toast + confirm-dialog system (`lib/toast.ts`, `components/Toaster.tsx`).
- Reports bugs fixed: net-sales card uses `netSales`; all report totals filtered to one currency (`reports/page.tsx` `currencyCode` param on sales/payments/expenses queries).
- Skeletons: Settings, Inventory product list, dashboard invoice panel.
- Mobile card lists: Sales cart, Inventory product list.

Remaining (~10%, still Phase 0):
1. Mobile card lists for the other list pages — `overflow-x-auto` tables remain in Customers, Invoices, Suppliers, Purchases, Expenses, Reports tables, sales history, inventory movements/restock.
2. Skeleton loading on the remaining pages (most still render plain "Loading …" text).
3. Label/`htmlFor`/`inputMode` sweep on legacy forms (done on Auth, POS picker, Inventory search; most other forms still wrap inputs in labels without ids).

### Phase 1 — Core experience: ~55–60% done
Done:
- POS redesign (partial): product search + tap-to-add grid, qty steppers, quick-tender buttons, change-due calculation, sticky mobile checkout bar, mobile cart cards — `sales/page.tsx`.
- PWA: manifest, `icon.svg`, service worker (`public/sw.js`, offline shell + static SWR), registered in production.
- Offline sale queue: sales submitted while offline are queued in `localStorage` and replayed via `record_inventory_sale` — `sales/page.tsx`.
- Dashboard v2 (partial): KPI widgets with vs-yesterday trend, alert strip, chart, quick actions, drill-down links — `page.tsx`.
- Inventory search + stock-status filter; global search in shell.

Not done (the rest of Phase 1):
1. **Barcode scanning** — search input accepts scanner keyboard-wedge input (Enter-to-add), but there is no camera scanning (`BarcodeDetector`/`getUserMedia` absent anywhere in `src`).
2. **Split payment** — single payment method + amount paid only; no multi-tender lines (e.g. part Cash, part M-Pesa).
3. **Receipt / WhatsApp share** — no receipt print view, no `wa.me`/share links anywhere; invoices only offer jsPDF "Download PDF" (`invoices/page.tsx:532,1368`), no thermal (58/80mm) print.
4. **Dashboard date/currency filters** — dashboard is fixed to today + last 7 days in base currency; no period or currency selector (Reports has the currency filter, dashboard does not).
5. **Inventory pagination + barcode labels** — products load in one query (movements capped at 50); no pagination UI, no barcode generation.

### Phase 2 — Growth features: ~15% done (pulled forward early)
Done early: dark mode (shell toggle + persisted preference, `globals.css` dark-variant + legacy card flips — page-level dark styling on legacy pages is still partial).
Partial: notification centre — bell dropdown lists overdue invoices + low stock, but it is a read-only panel in the shell, not a full centre (no read/unread, no per-event history).
Not started: M-Pesa STK verification/payment links, WhatsApp credit reminders + aging buckets, bulk CSV import, saved/favourite reports + period comparison, team roles & business switcher (every page still resolves one membership via `.limit(1)`; Settings has no members UI), full business data export, customisable dashboard widgets.

### Phase 3 — Differentiation: 0%
Not started: AI insights, receipt-photo expense capture, loyalty/credit limits, multi-branch, public marketing/pricing site (unauthenticated root still redirects to `/login` via middleware).

**One-line summary:** Phase 0 essentially complete, Phase 1 a little over halfway (the PWA/offline and POS-grid halves are done; scanning, split tender, sharing/printing, and dashboard filters are the missing half), Phase 2 barely begun except dark mode, Phase 3 untouched.

## Next-steps implementation plan (ordered)

### Step 1 — Finish Phase 0 sweep (no DB changes)
Files: `customers`, `invoices`, `suppliers`, `purchases`, `expenses`, `reports`, `sales` (history), `inventory` (movements/restock) pages.
- Convert each primary list to the established pattern: mobile cards (`lg:hidden`) + existing table (`hidden lg:block`), 44px+ targets.
- Replace remaining "Loading …" paragraphs with `SkeletonPanel`/`SkeletonCards` from `ui.tsx`.
- Add `htmlFor`/`id`/`autoComplete`/`inputMode="decimal"` to legacy form fields.
- Validate: `npx tsc --noEmit`, `npx next build`, manual pass at 360px and 1366px.

### Step 2 — Dashboard filters
Files: `src/app/(app)/page.tsx`.
- Add period state (Today / 7 days / 30 days / This month) + currency selector (base + currencies present in data), threaded into the existing sales/expenses/invoice queries instead of fixed today/7-day windows; KPI trend compares against the equal previous period.
- Keep existing widget layout and drill-down links; filters must never mix currencies in a total.

### Step 3 — Camera barcode scanning (POS + Inventory lookup)
Decision (default, reversible): native `BarcodeDetector` where available, graceful fallback to the existing search input (which already handles USB/Bluetooth scanner wedges) — no new dependency initially.
- Add a "Scan" button by the POS search field (`sales/page.tsx`): `getUserMedia` video overlay, decode → match SKU/barcode → `addToCart({productId, qty})`; handle denied permission with a toast and fallback message. Guard for insecure-context (localhost/HTTPS only).
- Reuse the same matcher in Inventory search.

### Step 4 — Split payment tenders (DB + POS)
Decision needed from owner (default proposed): support multiple tender lines per sale (e.g. Cash 500 + M-Pesa 700), recorded atomically.
- Migration: new `sale_tenders` table (sale_id, method enum, amount_minor, reference) + extend/replace `record_inventory_sale` RPC to accept `p_tenders` while remaining backward-compatible with the current single-method payload (offline queue replays old payloads).
- POS UI: tender-lines editor replacing single method/amount-paid; change computed only on the final cash line; offline queue stores tender lines.
- Depends on Supabase access to apply migration — coordinate before coding.

### Step 5 — Receipts, invoice sharing, thermal print
Decision (default): WhatsApp via `wa.me` deep links with prefilled message text (no Meta app/opt-in infrastructure), printed receipt via a dedicated print stylesheet.
- Receipt view after sale completion + from sales history: business header, items, totals, tender lines, change; actions: Print (80mm thermal CSS `@page size: 80mm`, 58mm variant), Download PDF (existing jsPDF path), WhatsApp/SMS share to customer phone.
- Invoice actions: WhatsApp share (prefilled with invoice number, amount due, payment instructions), thermal/A4 print view reusing the receipt stylesheet.

### Step 6 — Inventory pagination + barcode labels
- Server-side pagination for products (`.range()` + count), page-size selector; keep the existing search/filter (apply filters server-side when paginating).
- Optional barcode label print (SKU rendered as barcode via CSS/serialised SVG) from the product row.

### Step 7 — Phase 2 starter slice (after Phase 1 completes)
- Notification centre proper: persisted notifications table + read/unread in the existing bell panel.
- Customer aging buckets (Current / 1–30 / 31–60 / 60+) on Customers + dashboard widget; WhatsApp reminder deep links from the aging list (manual send, same `wa.me` pattern as Step 5).
- Full data export (all tables as ZIP of CSVs) in Settings.
- Then, in dependency order: bulk import → team roles/business switcher (touches `useBusiness` and every page's `.limit(1)` membership resolution — biggest refactor) → M-Pesa STK (needs Daraja credentials + webhook) → saved reports → customisable dashboard.

## Decisions for the owner (defaults chosen above unless changed)
1. Split payment: multi-tender lines per sale with a DB migration — confirm this is wanted before Step 4 starts.
2. WhatsApp: manual `wa.me` deep links first; automated Cloud API reminders deferred until opt-in/template approval exists.
3. Barcode: camera scanning via native `BarcodeDetector` + wedge fallback, no paid SDK.

## Validation for each step
- `npx tsc --noEmit` clean; `npx next build` green (clear `.next` if the `/_not-found` invariant appears).
- Manual checks at 360px, 768px, 1366px; keyboard-only pass on POS; offline sale → reconnect sync check after Step 4; print preview for 80mm receipt.
