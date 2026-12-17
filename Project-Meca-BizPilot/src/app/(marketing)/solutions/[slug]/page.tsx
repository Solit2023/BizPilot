import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Store,
  Truck,
  Shirt,
  Smartphone,
  Globe,
  AlertTriangle,
  ArrowRight,
  Check,
  type LucideIcon,
} from "lucide-react";
import { INDUSTRY_SOLUTIONS, solutionBySlug } from "@/lib/solutions";
import { PageHero, FaqList, CtaBand } from "@/components/marketing/shared";

export const dynamicParams = false;

const ICONS: Record<string, LucideIcon> = {
  retail: Store,
  wholesale: Truck,
  fashion: Shirt,
  electronics: Smartphone,
  "online-businesses": Globe,
};

export function generateStaticParams() {
  return INDUSTRY_SOLUTIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const solution = solutionBySlug(slug);
  if (!solution) return { title: "Solution not found" };
  return {
    title: `${solution.name} | Solutions`,
    description: solution.tagline,
    alternates: { canonical: `/solutions/${solution.slug}` },
    openGraph: {
      title: `${solution.name} | BizPilot Solutions`,
      description: solution.tagline,
      type: "website",
    },
  };
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const solution = solutionBySlug(slug);
  if (!solution) notFound();

  const Icon = ICONS[solution.slug] ?? Store;
  const others = INDUSTRY_SOLUTIONS.filter((s) => s.slug !== solution.slug);

  return (
    <>
      <PageHero
        eyebrow={`Solutions · ${solution.name}`}
        title={<>{solution.tagline}</>}
        intro={solution.intro}
      />

      <section className="bg-white py-14 dark:bg-navy-950 sm:py-16" aria-labelledby="challenges-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-emerald-500/10 dark:text-emerald-300">
              <Icon size={22} aria-hidden />
            </span>
            <h2 id="challenges-heading" className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
              Challenges {solution.name.toLowerCase()} businesses know well
            </h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {solution.challenges.map((challenge) => (
              <article key={challenge} className="bp-card flex gap-3 p-5">
                <AlertTriangle size={19} className="mt-0.5 shrink-0 text-amber-500" aria-hidden />
                <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">{challenge}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-14 dark:bg-navy-900 sm:py-16" aria-labelledby="workflows-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="workflows-heading" className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            How BizPilot handles it
          </h2>
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {solution.workflows.map((workflow, index) => (
              <article key={workflow.title} className="bp-card p-6">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <h3 className="mt-4 text-base font-bold text-navy-900 dark:text-white">{workflow.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{workflow.text}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <div className="bp-card p-6">
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Features you will use
              </h3>
              <ul className="mt-3 space-y-2">
                {solution.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <Check size={16} className="mt-0.5 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href="/features" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
                See all features <ArrowRight size={15} aria-hidden />
              </Link>
            </div>
            <div className="bp-card p-6 lg:col-span-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Typical use cases
              </h3>
              <ul className="mt-3 space-y-3">
                {solution.useCases.map((useCase) => (
                  <li key={useCase} className="text-sm leading-6 text-slate-700 dark:text-slate-200">
                    {useCase}
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/demo" className="bp-btn-primary min-h-10 px-4 py-2 text-sm">
                  Try the demo
                </Link>
                <Link href={`/help`} className="bp-btn-secondary min-h-10 px-4 py-2 text-sm">
                  Read setup guides
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 dark:bg-navy-950 sm:py-16" aria-labelledby="solution-faq-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="solution-faq-heading" className="text-center text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            {solution.name} questions, answered honestly
          </h2>
          <div className="mt-8">
            <FaqList items={solution.faqs.map((f) => ({ question: f.question, answer: f.answer }))} />
          </div>
          <nav className="mt-10" aria-label="Other solutions">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Other business types
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {others.map((other) => (
                <Link
                  key={other.slug}
                  href={`/solutions/${other.slug}`}
                  className="bp-chip bg-slate-100 text-slate-700 transition hover:bg-brand-50 hover:text-brand-700 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-emerald-500/10"
                >
                  {other.name}
                </Link>
              ))}
              <Link
                href="/pricing"
                className="bp-chip bg-brand-50 text-brand-700 transition hover:bg-brand-500 hover:text-white dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                See pricing
              </Link>
            </div>
          </nav>
        </div>
      </section>

      <CtaBand heading={`Built for ${solution.name.toLowerCase()} like yours`} />
    </>
  );
}
