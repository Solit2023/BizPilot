import type { Metadata } from "next";
import Link from "next/link";
import { Store, Truck, Shirt, Smartphone, Globe, ArrowRight, type LucideIcon } from "lucide-react";
import { INDUSTRY_SOLUTIONS } from "@/lib/solutions";
import { PageHero, CtaBand } from "@/components/marketing/shared";

export const metadata: Metadata = {
  title: "Solutions by Industry",
  description:
    "How BizPilot supports retail shops, wholesalers, fashion, electronics and online businesses with sales, inventory, customers, invoices and reports.",
  alternates: { canonical: "/solutions" },
  openGraph: {
    title: "Solutions | BizPilot",
    description: "BizPilot workflows for retail, wholesale, fashion, electronics and online businesses.",
    type: "website",
  },
};

const ICONS: Record<string, LucideIcon> = {
  retail: Store,
  wholesale: Truck,
  fashion: Shirt,
  electronics: Smartphone,
  "online-businesses": Globe,
};

export default function SolutionsIndexPage() {
  return (
    <>
      <PageHero
        eyebrow="Solutions"
        title={
          <>
            One workspace, <span className="text-brand-500">many kinds of business</span>
          </>
        }
        intro="The record-keeping problems rhyme across industries — stock that drifts, balances kept in memory, profit guessed at month-end. Pick your business type to see the exact BizPilot workflows that fix them."
      />
      <section className="bg-white py-14 dark:bg-navy-950 sm:py-16" aria-label="Industry solutions">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {INDUSTRY_SOLUTIONS.map((solution) => {
              const Icon = ICONS[solution.slug] ?? Store;
              return (
                <Link
                  key={solution.slug}
                  href={`/solutions/${solution.slug}`}
                  className="bp-card group flex flex-col p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand-500/50 hover:shadow-xl sm:p-8"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-500 group-hover:text-white dark:bg-emerald-500/10 dark:text-emerald-300">
                    <Icon size={24} aria-hidden />
                  </span>
                  <h2 className="mt-5 text-lg font-bold text-navy-900 dark:text-white">{solution.name}</h2>
                  <p className="mt-2 flex-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{solution.tagline}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 dark:text-brand-400">
                    Explore <ArrowRight size={15} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
            <div className="bp-card flex flex-col justify-between bg-navy-900 p-6 dark:bg-navy-800 sm:p-8">
              <div>
                <h2 className="text-lg font-bold text-white">Another kind of business?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  If you sell products, track stock and serve customers — BizPilot was built for your day.
                  Try the demo or talk to us about your workflow.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/demo" className="bp-btn-primary min-h-10 px-4 py-2 text-sm">Try the demo</Link>
                <Link href="/contact" className="bp-btn-secondary min-h-10 px-4 py-2 text-sm">Talk to us</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
