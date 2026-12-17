"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";
import { HELP_CATEGORIES, type HelpMeta } from "@/lib/helpCategories";

export default function HelpSearch({ articles }: { articles: HelpMeta[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((article) => {
      if (category && article.category !== category) return false;
      if (!q) return true;
      const haystack = `${article.title} ${article.description} ${article.category} ${article.keywords ?? ""}`.toLowerCase();
      return q.split(/\s+/).every((term) => haystack.includes(term));
    });
  }, [articles, query, category]);

  const categoriesWithArticles = HELP_CATEGORIES.filter((c) =>
    articles.some((a) => a.category === c),
  );

  return (
    <div>
      <div className="relative mx-auto max-w-xl">
        <Search
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <label htmlFor="help-search" className="sr-only">
          Search help articles
        </label>
        <input
          id="help-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search help articles — try “invoice”, “offline”, “statement”…"
          className="bp-input rounded-full pl-11 pr-4 shadow-sm"
          autoComplete="off"
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Filter by category">
        <button
          type="button"
          onClick={() => setCategory(null)}
          aria-pressed={category === null}
          className={`bp-chip min-h-9 px-4 py-2 text-sm transition ${
            category === null
              ? "bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300"
              : "bg-slate-100 text-slate-700 hover:bg-brand-50 hover:text-brand-700 dark:bg-white/10 dark:text-slate-300"
          }`}
        >
          All topics
        </button>
        {categoriesWithArticles.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(category === c ? null : c)}
            aria-pressed={category === c}
            className={`bp-chip min-h-9 px-4 py-2 text-sm transition ${
              category === c
                ? "bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                : "bg-slate-100 text-slate-700 hover:bg-brand-50 hover:text-brand-700 dark:bg-white/10 dark:text-slate-300"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400" role="status">
        {filtered.length === 0
          ? "No articles match your search yet."
          : `${filtered.length} article${filtered.length === 1 ? "" : "s"} found`}
      </p>

      {filtered.length > 0 ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((article) => (
            <article key={article.slug} className="bp-card group flex flex-col p-6 transition hover:border-brand-500/50">
              <span className="bp-chip w-fit bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                {article.category}
              </span>
              <Link href={`/help/${article.slug}`} className="mt-3 block">
                <h3 className="text-base font-bold text-navy-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400 sm:text-lg">
                  {article.title}
                </h3>
              </Link>
              <p className="mt-2 flex-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{article.description}</p>
              <Link
                href={`/help/${article.slug}`}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
              >
                Read guide <ArrowRight size={15} aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="bp-card mx-auto mt-4 max-w-xl p-8 text-center">
          <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            Nothing matched “{query}”. Try fewer words, or browse a category above. Still stuck?{" "}
            <Link href="/contact" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
              Talk to us
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
