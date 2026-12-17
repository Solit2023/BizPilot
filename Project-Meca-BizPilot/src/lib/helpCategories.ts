/**
 * Client-safe help taxonomy. The MDX loader in `help.ts` imports `fs`, so
 * client components must import categories from here instead.
 */
export const HELP_CATEGORIES = [
  "Getting Started",
  "Account and Settings",
  "Sales and Payments",
  "Inventory",
  "Customers",
  "Expenses and Cashflow",
  "Invoices and Purchases",
  "Reports",
  "Security and Privacy",
] as const;

export type HelpCategory = (typeof HELP_CATEGORIES)[number];

export interface HelpMeta {
  title: string;
  description: string;
  category: HelpCategory;
  updated?: string;
  keywords?: string;
  slug: string;
}

export function isHelpCategory(value: unknown): value is HelpCategory {
  return typeof value === "string" && (HELP_CATEGORIES as readonly string[]).includes(value);
}
