# BizPilot Technical Specification — MVP 1.0

## Product scope
A responsive web app for Kenyan owner-operated retail shops. First release modules: authentication, business dashboard, sales, expenses, inventory, customers, invoice generation and reports. Supported currencies at launch: KES, USD, GBP and EUR. Default locale/currency for Kenyan businesses: en-KE / KES.

## Roles
- Owner: full control, billing, staff and settings.
- Admin: operational configuration and records.
- Manager: sales, inventory, customers, invoices and reports.
- Cashier: record sales and view permitted customer/product information.
- Viewer: read-only access.

## Core workflows
1. Sign up → create business → choose country and base currency → invite staff.
2. Add products with SKU, unit, selling price, cost price, currency and stock threshold.
3. Record sale with line items, payment method and optional customer.
4. Record expenses with category, amount, currency and date.
5. Track inventory movements with immutable movement history.
6. Create invoice, add items, issue, record payment and export/print.
7. View reports filtered by date range and currency.

## Currency and money rules
- Supported codes: KES, USD, GBP, EUR.
- Store monetary values as integer minor units plus currency code.
- Do not aggregate different currencies in one total.
- Conversion must use an explicit exchange rate, source, effective timestamp and snapshot on the transaction/report.
- Never rewrite historical transaction values when exchange rates change.
- UI displays the business base currency by default and clearly labels foreign-currency records.

## Inventory rules
- Every stock change creates a stock movement.
- Sale completion and stock decrement must happen atomically in a database transaction.
- Do not allow negative stock unless the business explicitly enables it.
- Product quantity is a cached balance; stock movement ledger is the audit source.

## Security and privacy
- Every tenant-owned row has business_id.
- Supabase RLS must isolate businesses; never trust a client-supplied business_id without membership verification.
- Keep service-role secrets server-side only.
- Validate all inputs on the server.
- Add audit events for sensitive actions, backups, rate limits and tested role policies before production.

## Explicitly out of scope for MVP
Automatic M-Pesa statement ingestion, bank integrations, payroll, tax filing, full double-entry accounting, AI forecasts, multi-branch consolidation and native mobile apps.
