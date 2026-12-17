import type { Metadata } from "next";
import Link from "next/link";
import HelpSearch from "./HelpSearch";
import { getAllHelpArticles, HELP_CATEGORIES } from "@/lib/help";
import { PageHero, CtaBand } from "@/components/marketing/shared";

export const metadata: Metadata = {
  title: "Help Centre",
  description:
    "BizPilot help articles: getting started, sales, inventory, customers, expenses, invoices, purchases, reports, settings and security — written against the real product.",
  alternates: { canonical: "/help" },
  openGraph: {
    title: "Help Centre | BizPilot",
    description: "Step-by-step BizPilot guides for sales, inventory, invoicing, reports and more.",
    type: "website",
  },
};

export default function HelpIndexPage() {
  const articles = getAllHelpArticles();

  return (
    <>
      <PageHero
        eyebrow="Help Centre"
        title={
          <>
            Guides written against <span className="text-brand-500">the real product</span>
          </>
        }
        intro="Step-by-step help for every BizPilot screen — search below or browse by topic. Every article describes behaviour that exists in the app today."
      />

      <section className="bg-white py-10 dark:bg-navy-950 sm:py-12" aria-label="Help articles">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <HelpSearch articles={articles} />

          <div className="mx-auto mt-14 max-w-3xl">
            <h2 className="text-center text-xl font-bold text-navy-900 dark:text-white">Browse by topic</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {HELP_CATEGORIES.map((category) => {
                const inCategory = articles.filter((a) => a.category === category);
                return (
                  <div key={category} className="bp-card p-5">
                    <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {category}
                    </h3>
                    {inCategory.length > 0 ? (
                      <ul className="mt-3 space-y-2">
                        {inCategory.map((article) => (
                          <li key={article.slug}>
                            <Link
                              href={`/help/${article.slug}`}
                              className="text-sm font-medium text-slate-700 hover:text-brand-600 dark:text-slate-200 dark:hover:text-brand-400"
                            >
                              {article.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                        Guides coming soon — the search above covers current topics.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        heading="Stuck? Talk to a human"
        text="If a guide doesn't solve it, send us a message and describe the screen and message you saw. We reply by email."
        primaryHref="/contact"
        primaryLabel="Contact support"
      />
    </>
  );
}
