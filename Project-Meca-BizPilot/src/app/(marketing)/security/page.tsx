import type { Metadata } from "next";
import Link from "next/link";
import {
  KeyRound,
  Building2,
  MonitorSmartphone,
  GlobeLock,
  Coins,
  Download,
  ShieldAlert,
  Mail,
} from "lucide-react";
import { PageHero, FaqList, CtaBand } from "@/components/marketing/shared";

export const metadata: Metadata = {
  title: "Security & Trust",
  description:
    "How BizPilot protects your business data: Supabase authentication, business-level row-level security, secure sessions, and honest limits. No unverified certifications.",
  alternates: { canonical: "/security" },
  openGraph: {
    title: "Security & Trust | BizPilot",
    description: "Authentication, business-level data isolation, secure sessions and your data-export rights — stated plainly.",
    type: "website",
  },
};

const CONTROLS = [
  {
    icon: KeyRound,
    title: "Authentication",
    text: "Accounts are protected by Supabase Auth: email and password (minimum 8 characters on sign-up), Google sign-in, and password resets via emailed links. Sensitive write operations re-check that you belong to the business in the database itself.",
  },
  {
    icon: Building2,
    title: "Business-level data isolation",
    text: "Every record carries a business workspace, and database Row Level Security policies only allow members of that business to read or write it. Cross-business references are enforced with composite foreign keys, so one business cannot point records at another's customers or products.",
  },
  {
    icon: MonitorSmartphone,
    title: "Secure sessions",
    text: "Sessions are maintained securely on the server side, and signing out clears cached app data from the browser so the next person on a shared device is not served your workspace. Keep your password private and sign out of shared devices when you finish.",
  },
  {
    icon: GlobeLock,
    title: "Transport & browser protections",
    text: "BizPilot is served over HTTPS. Responses include security headers — content-type protection, referrer policy, frame-ancestors (X-Frame-Options) and a permissions policy that keeps camera available only to this site and blocks microphone, geolocation and payment APIs.",
  },
  {
    icon: Coins,
    title: "Money integrity",
    text: "Amounts are stored as exact integer minor units with their currency, and the product never adds different currencies together without an explicit conversion. Sales snapshot each line's cost at the time of sale, so profit history does not silently rewrite itself.",
  },
  {
    icon: Download,
    title: "Your data stays yours",
    text: "Export sales and cash-flow reports as CSV, customer and supplier statements as CSV or PDF, and invoices as PDF — from inside your workspace. We do not sell your business data. See our Privacy Policy for the full picture.",
  },
];

const FAQS = [
  {
    question: "Who can see my business records?",
    answer:
      "Only signed-in members of your business workspace, enforced by database Row Level Security — not just hidden buttons in the interface. What each member can do depends on their role: owner/admin (full operations and team), manager (operations), cashier (sales and payments), viewer (read-only). The checks live both in direct-write policies and in the database functions behind sales, payments and stock writes.",
  },
  {
    question: "Is BizPilot certified or audited?",
    answer:
      "We make no certification, compliance or penetration-test claims, because we have not verified any. This page describes the controls actually implemented in the product today. If you need formal documentation for a procurement process, contact us and we will share what exists.",
  },
  {
    question: "What happens to my data if I stop using BizPilot?",
    answer: (
      <>
        Your records remain tied to your account, and you can export reports and statements (CSV) and
        invoices (PDF) from your workspace. Our{" "}
        <Link href="/terms" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">Terms of Service</Link>{" "}
        and{" "}
        <Link href="/privacy" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">Privacy Policy</Link>{" "}
        describe account and data handling.
      </>
    ),
  },
  {
    question: "How should I protect my account?",
    answer:
      "Use a unique password you do not reuse elsewhere, never share your login, and always sign out on shared devices. If you suspect your account is compromised, change your password immediately from Settings and contact us.",
  },
];

export default function SecurityPage() {
  return (
    <>
      <PageHero
        eyebrow="Security & trust"
        title={
          <>
            How we protect <span className="text-brand-500">your business data</span>
          </>
        }
        intro="Plain language, verified controls only. BizPilot is built on Supabase authentication and database-level access rules — and where a protection is still on our roadmap, this page says so instead of dressing it up."
      />

      <section className="bg-white py-14 dark:bg-navy-950 sm:py-16" aria-labelledby="controls-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="controls-heading" className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            Controls in place today
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {CONTROLS.map((control) => (
              <article key={control.title} className="bp-card p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <control.icon size={21} aria-hidden />
                </span>
                <h3 className="mt-4 text-base font-bold text-navy-900 dark:text-white">{control.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{control.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-14 dark:bg-navy-900 sm:py-16" aria-labelledby="limits-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="bp-card border-amber-300 bg-amber-50 p-6 dark:border-amber-500/30 dark:bg-amber-950/30 sm:p-8">
            <h2 id="limits-heading" className="flex items-center gap-2 text-xl font-bold text-navy-900 dark:text-white">
              <ShieldAlert size={21} className="text-amber-600 dark:text-amber-400" aria-hidden />
              Honest limits &amp; roadmap
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700 dark:text-slate-200">
              <li>
                <strong>Staff roles are enforced in the database.</strong> Owner and admin manage the
                business and team; managers run operations (sales, stock, purchases, invoices, expenses);
                cashiers record sales and payments; viewers are read-only. These checks live in row-level
                security policies and in the database functions behind sales, payments and stock writes —
                not merely in hidden buttons. Very fine-grained permissions (for example a custom
                permission set per person) are not offered today.
              </li>
              <li>
                <strong>An activity log records changes automatically.</strong> Database triggers write an
                audit entry (who, what action, which record, when) for sales, payments, stock movements,
                expenses, purchases, invoices and team changes. Owners and admins can review it in
                Settings; entries cannot be edited or deleted from the app.
              </li>
              <li>
                <strong>No certifications are claimed.</strong> We do not state encryption standards,
                compliance approvals, penetration tests or backup guarantees that we have not verified.
                Backups and recovery follow our hosting provider&apos;s platform arrangements.
              </li>
            </ul>
            <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-200">
              If a control matters to your purchase decision, ask us — a straight “not yet” now is better
              than a surprise later.
            </p>
          </div>

          <div className="bp-card mt-6 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-navy-900 dark:text-white">
                <Mail size={18} className="text-brand-600 dark:text-brand-400" aria-hidden />
                Responsible disclosure
              </h3>
              <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
                Found a security issue that could affect BizPilot users? Please report it privately via
                our contact form (choose “Other”) instead of disclosing it publicly. We will acknowledge,
                investigate, and follow up. Please do not access or modify other businesses&apos; data while testing.
              </p>
            </div>
            <Link href="/contact" className="bp-btn-primary shrink-0">
              Contact the team
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-white py-16 dark:bg-navy-950" aria-labelledby="security-faq-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="security-faq-heading" className="text-center text-2xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-3xl">
            Security questions
          </h2>
          <div className="mt-8">
            <FaqList items={FAQS} />
          </div>
        </div>
      </section>

      <CtaBand heading="Your records, isolated to your business" />
    </>
  );
}
