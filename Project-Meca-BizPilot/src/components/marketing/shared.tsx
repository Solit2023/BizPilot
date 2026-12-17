import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

/** Consistent page hero for marketing pages. */
export function PageHero({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: ReactNode;
  intro: string;
}) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white dark:from-navy-950 dark:to-navy-900">
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_10%_0%,rgb(16_185_129/0.15),transparent),radial-gradient(50rem_30rem_at_90%_100%,rgb(37_99_235/0.1),transparent)]"
        aria-hidden
      />
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">
            {eyebrow}
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-5 text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg">
            {intro}
          </p>
        </div>
      </div>
    </section>
  );
}

/** FAQ list using native details/summary — accessible without client JS. */
export function FaqList({ items }: { items: { question: string; answer: ReactNode }[] }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <details key={item.question} className="group bp-card px-5 py-4 sm:px-6">
          <summary className="cursor-pointer list-none text-sm font-semibold text-navy-900 marker:hidden dark:text-white sm:text-base [&::-webkit-details-marker]:hidden">
            {item.question}
          </summary>
          <div className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {item.answer}
          </div>
        </details>
      ))}
    </div>
  );
}

/** Standard closing call-to-action band. */
export function CtaBand({
  heading = "Run your business the smarter way",
  text = "Create a free account, add your products, and record your first sale in minutes. No credit card required.",
  primaryHref = "/signup",
  primaryLabel = "Create your free account",
  secondaryHref = "/demo",
  secondaryLabel = "Try the interactive demo",
}: {
  heading?: string;
  text?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-navy-900 py-16 dark:bg-navy-950 sm:py-20" aria-labelledby="cta-band-heading">
      <div
        className="absolute inset-0 -z-0 bg-[radial-gradient(50rem_30rem_at_50%_50%,rgb(16_185_129/0.15),transparent)]"
        aria-hidden
      />
      <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <h2 id="cta-band-heading" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {heading}
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base text-slate-300">{text}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link href={primaryHref} className="bp-btn-primary w-full px-8 py-4 sm:w-auto">
            {primaryLabel}
            <ArrowRight size={18} className="ml-2" aria-hidden />
          </Link>
          <Link
            href={secondaryHref}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 sm:w-auto"
          >
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
