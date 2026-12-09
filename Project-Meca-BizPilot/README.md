# Project Meca — BizPilot

BizPilot is a mobile-first business management SaaS for Kenyan retail shops, designed to support KES, USD, GBP and EUR.

## MVP modules
- Authentication and business workspace
- Dashboard
- Sales
- Expenses
- Inventory
- Customers and customer balances
- Invoices
- Reports

## Stack
- Next.js App Router + TypeScript
- Tailwind CSS
- Supabase Auth + PostgreSQL
- Zod for server-side validation (add when implementing forms)
- Recharts for reports (add when implementing charts)

## Financial rules
1. Store money as integer minor units (`amount_minor`) and an ISO currency code.
2. Never sum amounts across currencies without an explicit, dated exchange rate.
3. Preserve the transaction's original currency and exchange-rate snapshot.
4. KES is the default currency for Kenyan businesses.
5. Tax treatment is configurable; do not assume a tax rate or claim tax compliance.

## Setup
1. Install Node.js LTS.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and anon key.
4. Run the SQL in `supabase/schema.sql` in the Supabase SQL Editor.
5. Run `npm run dev`.

This is an implementation starter, not a production-ready accounting or tax system. Before production, complete Supabase RLS tests, auth flows, input validation, backups, audit logging, payment verification and security review.
