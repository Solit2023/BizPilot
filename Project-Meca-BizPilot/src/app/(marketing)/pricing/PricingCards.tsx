"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { PLANS, formatPlanPrice, type Plan } from "@/lib/plans";

type BillingCycle = "monthly" | "annual";

function priceLabel(plan: Plan, cycle: BillingCycle): { amount: string; suffix: string; note: string } {
  if (plan.billing === "once_off") {
    return {
      amount: formatPlanPrice(plan.priceMinor, plan.currency),
      suffix: "once-off",
      note: "One-time payment · yours for this business, no subscription",
    };
  }
  if (cycle === "annual") {
    return {
      amount: formatPlanPrice(plan.priceMinor * 12, plan.currency),
      suffix: "/ year",
      note: `Billed annually at ${formatPlanPrice(plan.priceMinor, plan.currency)}/month equivalent — annual billing coming soon`,
    };
  }
  return {
    amount: formatPlanPrice(plan.priceMinor, plan.currency),
    suffix: "/ month",
    note: "Billed monthly · cancel anytime",
  };
}

export default function PricingCards() {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");

  return (
    <div>
      {/* Billing cycle toggle */}
      <div className="flex items-center justify-center gap-3" role="group" aria-label="Billing period">
        <button
          type="button"
          onClick={() => setCycle("monthly")}
          aria-pressed={cycle === "monthly"}
          className={`min-h-11 rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
            cycle === "monthly"
              ? "bg-navy-900 text-white dark:bg-white dark:text-navy-900"
              : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-600 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10"
          }`}
        >
          Monthly
        </button>
        <button
          type="button"
          onClick={() => setCycle("annual")}
          aria-pressed={cycle === "annual"}
          className={`min-h-11 rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
            cycle === "annual"
              ? "bg-navy-900 text-white dark:bg-white dark:text-navy-900"
              : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-600 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10"
          }`}
        >
          Annual
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
        Annual billing is coming soon — shown as 12 × the monthly price, with no discount applied yet.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const price = priceLabel(plan, cycle);
          return (
            <article
              key={plan.id}
              className={`bp-card relative flex flex-col p-6 sm:p-8 ${
                plan.recommended ? "border-2 border-brand-500 shadow-xl" : ""
              }`}
              aria-labelledby={`plan-${plan.id}-heading`}
            >
              {plan.recommended && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-1 text-xs font-bold text-white">
                  Recommended
                </span>
              )}
              <h2 id={`plan-${plan.id}-heading`} className="text-xl font-bold text-navy-900 dark:text-white">
                {plan.name}
              </h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600 dark:text-slate-300">{plan.tagline}</p>
              <p className="mt-5">
                <span className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-4xl">
                  {price.amount}
                </span>{" "}
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{price.suffix}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{price.note}</p>
              <ul className="mt-6 flex-1 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <Check size={16} className="mt-0.5 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={`/signup?plan=${plan.id}`}
                className={`mt-8 w-full ${plan.recommended ? "bp-btn-primary" : "bp-btn-secondary"}`}
                aria-label={`${plan.ctaLabel} — create your account to get started`}
              >
                {plan.ctaLabel}
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
