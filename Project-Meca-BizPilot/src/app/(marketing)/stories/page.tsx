import type { Metadata } from "next";
import Link from "next/link";
import { Quote, ShieldCheck, PenLine } from "lucide-react";
import StoryForm from "./StoryForm";
import { PageHero, CtaBand } from "@/components/marketing/shared";

export const metadata: Metadata = {
  title: "Customer Stories",
  description:
    "Real BizPilot customer stories are coming soon — published only with permission and verified details. Share your business story with us.",
  alternates: { canonical: "/stories" },
  openGraph: {
    title: "Customer Stories | BizPilot",
    description: "Verified customer stories, coming soon. Share yours — we publish only with permission.",
    type: "website",
  },
};

export default function StoriesPage() {
  return (
    <>
      <PageHero
        eyebrow="Customer stories"
        title={
          <>
            Real stories, <span className="text-brand-500">coming soon — honestly</span>
          </>
        }
        intro="We will publish customer stories only when they are real, verified, and shared with permission — with the business type, the challenge, and outcomes the customer confirms. Until then, this page is a placeholder we will fill properly, not with invented quotes."
      />

      <section className="bg-white py-14 dark:bg-navy-950 sm:py-16" aria-labelledby="stories-status-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            <article className="bp-card p-6">
              <ShieldCheck size={22} className="text-brand-600 dark:text-brand-400" aria-hidden />
              <h2 id="stories-status-heading" className="mt-3 text-base font-bold text-navy-900 dark:text-white">
                Permission first
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                No name, photo, quote or figure appears here without the customer&apos;s explicit
                permission. Submissions are reviewed by a human before anything is published.
              </p>
            </article>
            <article className="bp-card p-6">
              <PenLine size={22} className="text-brand-600 dark:text-brand-400" aria-hidden />
              <h2 className="mt-3 text-base font-bold text-navy-900 dark:text-white">What a story includes</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Business type, the challenge before BizPilot, how they use it day to day, and outcomes
                they confirm — shared in their own words, checked for accuracy.
              </p>
            </article>
            <article className="bp-card p-6">
              <Quote size={22} className="text-brand-600 dark:text-brand-400" aria-hidden />
              <h2 className="mt-3 text-base font-bold text-navy-900 dark:text-white">No invented testimonials</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                We removed placeholder quotes rather than decorate the site with them. When stories
                appear here, every one will trace back to a real submission below.
              </p>
            </article>
          </div>

          <div className="bp-card mt-8 border-dashed p-8 text-center sm:p-10" role="status">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
              Awaiting verified customer submissions
            </p>
            <h2 className="mx-auto mt-3 max-w-xl text-2xl font-bold text-navy-900 dark:text-white">
              Your story could be the first one here
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              Tell us what your business is like, what used to be hard, and how BizPilot fits your day.
              We will reply by email, confirm every detail with you, and only then publish — with your
              permission, in your words.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-14 dark:bg-navy-900 sm:py-16" aria-labelledby="share-story-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="share-story-heading" className="text-center text-2xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-3xl">
            Share your BizPilot story
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
            Fields marked * are required. Anything you send goes to the BizPilot team by email for review —
            it is never posted automatically.
          </p>
          <div className="mt-8">
            <StoryForm />
          </div>
          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-300">
            Just trying BizPilot?{" "}
            <Link href="/demo" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
              Explore the interactive demo
            </Link>{" "}
            instead — no details needed.
          </p>
        </div>
      </section>

      <CtaBand heading="Join the businesses behind the coming stories" />
    </>
  );
}
