import type { Metadata } from "next";
import Link from "next/link";
import PricingCards from "./PricingCards";
import { PLAN_COMPARISON } from "@/lib/plans";
import { PageHero, FaqList, CtaBand } from "@/components/marketing/shared";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Simple BizPilot pricing for growing businesses: Toolkit from KSh 299 once-off, Basic KSh 199/month, Pro KSh 499/month. Compare features and start free.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Pricing | BizPilot",
    description:
      "Toolkit KSh 299 once-off · Basic KSh 199/month · Pro KSh 499/month. Simple tools. Smarter businesses.",
    type: "website",
  },
};

const FAQS = [
  {
    question: "Is BizPilot free to start?",
    answer:
      "Yes. You can create an account and use BizPilot today without a credit card. Paid plans are launching soon — choosing a plan on this page simply tells us which one you are interested in, and your account remains free until paid billing starts.",
  },
  {
    question: "What is Toolkit?",
    answer:
      "Toolkit is a one-time KSh 299 purchase for a single business workspace. It is not a subscription: you pay once and get the core tools (sales, inventory, customers, expenses, cash flow overview and PDF invoices) without a monthly fee.",
  },
  {
    question: "How will monthly and annual billing work?",
    answer:
      "Basic is KSh 199/month and Pro is KSh 499/month. Annual billing will present the same monthly price multiplied by 12 — we are not offering an invented discount today, and the annual option is labelled “coming soon” until billing goes live. Prices are shown in Kenyan shillings for launch; international pricing will follow with local currencies.",
  },
  {
    question: "Can I upgrade, downgrade or cancel?",
    answer:
      "Yes. When paid billing launches you will be able to move between plans or cancel from your account settings, and cancelling will not delete your business records — your data remains exportable (CSV reports/statements and PDF invoices). Until billing launches there is nothing to cancel: every account is currently free.",
  },
  {
    question: "Which payment methods does BizPilot accept?",
    answer:
      "Paid billing is not active yet, so we are not collecting payments on this page. When it launches we will confirm the accepted methods (expected to include M-Pesa and card options for Kenyan customers) before any charge. Inside the product today you can already record M-Pesa, cash, card, bank transfer and cheque against sales and payments.",
  },
  {
    question: "I already have an account. How do I choose a plan?",
    answer: (
      <>
        Sign in and continue using your workspace as normal. When paid plans go live, existing
        customers will choose a plan from their account — nothing changes automatically and no
        card details are required today. Questions? <Link href="/contact" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">Talk to us</Link>.
      </>
    ),
  },
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title={
          <>
            Honest pricing for <span className="text-brand-500">growing businesses</span>
          </>
        }
        intro="Start free today. Toolkit is a simple one-time purchase, and Basic and Pro cover everyday to advanced business management. These are our proposed Kenyan launch prices — paid billing is launching soon, so nothing is charged today."
      />

      <section className="bg-white py-14 dark:bg-navy-950 sm:py-16" aria-label="Plans">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PricingCards />
          <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
            Prices in Kenyan shillings (KES), excluding any applicable taxes. Paid billing is not yet
            active: creating an account is free, and selecting a plan records your interest only — no
            payment is taken and no paid features are locked today.
          </p>
        </div>
      </section>

      {/* Comparison table */}
      <section className="bg-slate-50 py-16 dark:bg-navy-900 sm:py-20" aria-labelledby="compare-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 id="compare-heading" className="text-center text-2xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-3xl">
            Compare plans
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
            Every plan includes the core workspace. Toolkit covers the essentials with a one-time
            payment; Basic adds purchases, suppliers and statements; Pro adds profit reporting and exports.
          </p>
          <div className="bp-card mt-8 overflow-x-auto p-0">
            <table className="min-w-[640px] w-full text-left text-sm">
              <caption className="sr-only">Feature comparison between Toolkit, Basic and Pro plans</caption>
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/5">
                  <th scope="col" className="px-5 py-4 font-semibold text-navy-900 dark:text-white">Feature</th>
                  <th scope="col" className="px-5 py-4 font-semibold text-navy-900 dark:text-white">Toolkit</th>
                  <th scope="col" className="px-5 py-4 font-semibold text-navy-900 dark:text-white">Basic</th>
                  <th scope="col" className="px-5 py-4 font-semibold text-navy-900 dark:text-white">
                    Pro <span className="bp-chip ml-1 bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300">Recommended</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {PLAN_COMPARISON.map((row) => (
                  <tr key={row.feature} className="border-b border-slate-100 last:border-0 dark:border-white/5">
                    <th scope="row" className="px-5 py-3 font-medium text-slate-700 dark:text-slate-200">{row.feature}</th>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.toolkit}</td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.basic}</td>
                    <td className="px-5 py-3 font-medium text-slate-700 dark:text-slate-200">{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Feature allocation reflects the product today and will be confirmed when paid billing launches.{" "}
            <Link href="/features" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
              See everything BizPilot does
            </Link>
          </p>
        </div>
      </section>

      {/* Billing reassurance */}
      <section className="bg-white py-16 dark:bg-navy-950" aria-labelledby="billing-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 id="billing-heading" className="text-center text-2xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-3xl">
            Simple, safe billing
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "No card needed today",
                text: "Create your free account now. We will never charge a card we do not have, and paid plans start only after billing is live.",
              },
              {
                title: "Upgrade or cancel anytime",
                text: "When billing launches, plan changes and cancellation will be available from your account, and your records stay exportable.",
              },
              {
                title: "Toolkit never expires into a subscription",
                text: "Toolkit is a one-time purchase for one business workspace — clearly separate from the monthly Basic and Pro plans.",
              },
            ].map((card) => (
              <article key={card.title} className="bp-card p-6">
                <h3 className="text-base font-bold text-navy-900 dark:text-white">{card.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{card.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-slate-50 py-16 dark:bg-navy-900 sm:py-20" aria-labelledby="pricing-faq-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="pricing-faq-heading" className="text-center text-2xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-3xl">
            Pricing questions
          </h2>
          <div className="mt-8">
            <FaqList items={FAQS} />
          </div>
          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-300">
            Already a customer?{" "}
            <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
              Sign in
            </Link>{" "}
            to open your workspace.
          </p>
        </div>
      </section>

      <CtaBand heading="Start free — choose a plan when billing launches" />
    </>
  );
}
