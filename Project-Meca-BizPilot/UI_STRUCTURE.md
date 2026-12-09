# BizPilot UI Structure

## Global shell
- Left sidebar: Overview, Sales, Expenses, Inventory, Customers, Invoices, Reports, Settings.
- Top bar: business switcher, date range, currency indicator, notifications and profile.
- Mobile: collapsible navigation / bottom navigation, large touch targets.

## Screens
1. Authentication: sign in, create account, reset password.
2. Business onboarding: shop name, business type, country, base currency, opening inventory choice.
3. Overview: sales, expenses, gross movement, low-stock alerts, recent transactions, quick actions.
4. Sales: sales list, new sale, sale detail, payment status and receipt.
5. Expenses: expense list, add expense, categories and filters.
6. Inventory: product list, add/edit product, stock adjustment, movement history and reorder alerts.
7. Customers: customer list, profile, sales history and outstanding balances.
8. Invoices: invoice list, create/edit, preview, print/PDF, payment recording.
9. Reports: sales, expenses, product performance and stock valuation; each report is currency-specific.
10. Settings: business profile, currency, users/roles, invoice numbering and preferences.

## Visual system
- Navy: #0B1730 (primary navigation and headings)
- Deep navy: #142544 (secondary surfaces)
- Emerald: #10B981 (primary actions and positive indicators)
- Canvas: #F5F7FB
- White cards, subtle slate borders, rounded corners, accessible contrast.

## Interaction principles
- Mobile-first and fast data entry.
- Keep sale entry to a short sequence: select product → quantity → payment → save.
- Clearly distinguish gross sales, expenses and profit; don't label sales minus expenses as accounting profit without cost-of-goods-sold calculation.
- Empty states explain the next action.
- Confirm destructive stock and invoice actions.
