/**
 * BizPilot plan definitions — presentation layer only.
 *
 * There is currently NO billing integration: no checkout, no entitlements
 * enforcement, and no subscription table. These prices are the proposed
 * Kenyan launch prices and must be confirmed by the owner before paid
 * billing is activated. Prices are stored as integer minor units in KES
 * minor units (cents) to match the rest of the product: KSh 299 = 29900.
 * Regional pricing can be added later by adding price books per currency
 * without changing the pricing UI.
 */

export type PlanId = "toolkit" | "basic" | "pro";
export type PlanBilling = "once_off" | "monthly";

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  billing: PlanBilling;
  /** Price in integer minor units of `currency` (KES cents at launch). */
  priceMinor: number;
  currency: string;
  recommended?: boolean;
  ctaLabel: string;
  features: string[];
}

export const LAUNCH_CURRENCY = "KES";

export const PLANS: Plan[] = [
  {
    id: "toolkit",
    name: "Toolkit",
    tagline: "A simple one-time purchase for a single business — no subscription.",
    billing: "once_off",
    priceMinor: 29900,
    currency: LAUNCH_CURRENCY,
    ctaLabel: "Choose Toolkit",
    features: [
      "Sales recording with offline queue",
      "Inventory & low-stock alerts",
      "Customers & payment recording",
      "Expenses & cash flow overview",
      "Invoices with PDF download",
      "One business workspace",
    ],
  },
  {
    id: "basic",
    name: "Basic",
    tagline: "Everyday business management for growing shops and small teams.",
    billing: "monthly",
    priceMinor: 19900,
    currency: LAUNCH_CURRENCY,
    ctaLabel: "Choose Basic",
    features: [
      "Everything in Toolkit",
      "Purchases & supplier records",
      "Supplier payments & balances",
      "Customer statements (CSV & PDF)",
      "Dashboard insights",
      "Email support",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Advanced management, reporting and operational visibility.",
    billing: "monthly",
    priceMinor: 49900,
    currency: LAUNCH_CURRENCY,
    recommended: true,
    ctaLabel: "Choose Pro — recommended",
    features: [
      "Everything in Basic",
      "Profit & margin reports per product",
      "Cash flow reports & exports (CSV)",
      "Invoice & purchase payment tracking",
      "Priority support",
      "Early access to new features",
    ],
  },
];

export interface PlanComparisonRow {
  feature: string;
  toolkit: string;
  basic: string;
  pro: string;
}

/** Feature-by-feature comparison. Only describes features that ship today. */
export const PLAN_COMPARISON: PlanComparisonRow[] = [
  { feature: "Business workspaces", toolkit: "1", basic: "1", pro: "1" },
  { feature: "Sales recording (incl. offline queue)", toolkit: "Included", basic: "Included", pro: "Included" },
  { feature: "Inventory & stock movements", toolkit: "Included", basic: "Included", pro: "Included" },
  { feature: "Low-stock alerts", toolkit: "Included", basic: "Included", pro: "Included" },
  { feature: "Customers & customer payments", toolkit: "Included", basic: "Included", pro: "Included" },
  { feature: "Expenses & cash flow", toolkit: "Included", basic: "Included", pro: "Included" },
  { feature: "Invoices (PDF download)", toolkit: "Included", basic: "Included", pro: "Included" },
  { feature: "Purchases & suppliers", toolkit: "—", basic: "Included", pro: "Included" },
  { feature: "Customer & supplier statements", toolkit: "—", basic: "CSV & PDF", pro: "CSV & PDF" },
  { feature: "Profit & margin reports", toolkit: "—", basic: "—", pro: "Included" },
  { feature: "Report & cash-flow CSV exports", toolkit: "—", basic: "—", pro: "Included" },
  { feature: "Support", toolkit: "Standard", basic: "Email", pro: "Priority" },
];

export function isPlanId(value: string | null | undefined): value is PlanId {
  return value === "toolkit" || value === "basic" || value === "pro";
}

export function planById(id: PlanId): Plan {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) throw new Error(`Unknown plan: ${id}`);
  return plan;
}

/** Format integer minor units for display (never floats in storage). */
export function formatPlanPrice(priceMinor: number, currency: string, locale = "en-KE"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(priceMinor / 100);
}
