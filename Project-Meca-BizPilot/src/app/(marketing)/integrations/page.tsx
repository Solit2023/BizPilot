import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, MinusCircle, Hammer, CalendarClock } from "lucide-react";
import { PageHero, FaqList, CtaBand } from "@/components/marketing/shared";

export const metadata: Metadata = {
  title: "Integrations",
  description:
    "Honest BizPilot integrations status: payment recording (M-Pesa, card, bank), PDF documents and email today; payment gateways and accounting syncs planned.",
  alternates: { canonical: "/integrations" },
  openGraph: {
    title: "Integrations | BizPilot",
    description: "What connects to BizPilot today, what works with limitations, and what is planned.",
    type: "website",
  },
};

type Status = "operational" | "limited" | "development" | "planned";

const STATUS_META: Record<Status, { label: string; icon: typeof CheckCircle2; className: string }> = {
  operational: {
    label: "Available & operational",
    icon: CheckCircle2,
    className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  limited: {
    label: "Available with limitations",
    icon: MinusCircle,
    className: "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
  },
  development: {
    label: "In development",
    icon: Hammer,
    className: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
  },
  planned: {
    label: "Planned",
    icon: CalendarClock,
    className: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
  },
};

interface Integration {
  name: string;
  status: Status;
  what: string;
  benefit: string;
  scope: string;
}

const INTEGRATIONS: Integration[] = [
  {
    name: "M-Pesa payment recording",
    status: "operational",
    what: "Record M-Pesa against sales, customer payments, invoice payments and supplier payments, with the amount and date kept on each record. This is manual recording — BizPilot does not call Safaricom APIs, send STK pushes, or auto-reconcile till statements.",
    benefit: "Your M-Pesa payments live next to the sale or invoice they settled, instead of in a separate message thread.",
    scope: "All BizPilot workspaces · KES and other supported currencies · no extra setup",
  },
  {
    name: "Cash, card, bank transfer & cheque recording",
    status: "operational",
    what: "The same recording workflows accept cash, card, bank transfer, cheque and credit. Cash-flow and reports group money in/out by period and currency.",
    benefit: "One consistent record of how every payment arrived, across the counter and the bank.",
    scope: "All BizPilot workspaces · all supported currencies · no extra setup",
  },
  {
    name: "PDF invoices & statements (sharing)",
    status: "operational",
    what: "Download PDF invoices, customer statements and supplier statements, then share the file through any channel you already use — email, messaging apps, or print. BizPilot does not send them automatically.",
    benefit: "Professional paperwork your customers can keep, file, or forward to their accounts person.",
    scope: "All BizPilot workspaces · downloads from Invoices, Customers and Suppliers screens",
  },
  {
    name: "CSV exports",
    status: "operational",
    what: "Export sales reports, cash-flow reports and customer/supplier statements as CSV for spreadsheets and accountants.",
    benefit: "Take your numbers anywhere — no vendor lock-in if your needs grow.",
    scope: "Reports, Cashflow, Customers and Suppliers screens · amounts exported in their original currency",
  },
  {
    name: "Email delivery (contact & support)",
    status: "limited",
    what: "Our contact form delivers to the BizPilot team by email. Product email — such as sending invoices to your customers from inside BizPilot — is not available yet.",
    benefit: "A reliable way to reach a human today; in-app email to customers is a future addition.",
    scope: "Marketing site contact form · response by email",
  },
  {
    name: "WhatsApp",
    status: "limited",
    what: "Two honest pieces: you can reach our support team on WhatsApp from the Contact page, and the Invoices screen has a “Share on WhatsApp” button that opens WhatsApp with an invoice summary (number, total, balance due, due date) ready to send. The user picks the contact and presses send — there is no WhatsApp Business API connection, no automatic sending, and the PDF is not attached automatically (download it first and attach it in the chat).",
    benefit: "Invoice balances reach customers on the channel they already answer, without typing the figures twice.",
    scope: "Manual sharing from Invoices screen + support contact · no Business API automation today",
  },
  {
    name: "Google sign-in",
    status: "operational",
    what: "Create your account or sign in with Google, alongside email and password. Sessions are managed securely by our auth provider.",
    benefit: "One less password to remember, with the same business-isolated workspace behind it.",
    scope: "Account access · all workspaces",
  },
  {
    name: "Paystack & Flutterwave payments",
    status: "planned",
    what: "Online checkout for subscriptions (and potentially customer payments) via a payment gateway is planned but not integrated. No card payments are collected by BizPilot today, and the pricing page takes no payments yet.",
    benefit: "When it ships: card and mobile-money subscription payments in more currencies, handled by a PCI-compliant provider.",
    scope: "Planned · Kenya first, then supported gateway countries · provider to be confirmed",
  },
  {
    name: "M-Pesa API / till reconciliation",
    status: "planned",
    what: "Automated Daraja API verification and statement reconciliation are not built. Payments are recorded manually against each transaction today.",
    benefit: "When it ships: till payments matched to sales automatically, saving reconciliation time.",
    scope: "Planned · Kenya (Daraja) · requires your Safaricom credentials and verification setup",
  },
  {
    name: "Bank feeds & accounting sync (QuickBooks, Xero, etc.)",
    status: "planned",
    what: "Direct bank feeds and one-click accounting syncs are not available. CSV/PDF exports are the supported handoff today.",
    benefit: "When it ships: less double-entry between BizPilot and your accountant's tools.",
    scope: "Planned · scope depends on provider availability per country",
  },
];

const FAQS = [
  {
    question: "Can BizPilot take payments from my customers online?",
    answer:
      "Not yet. You record payments in BizPilot (M-Pesa, cash, card, bank transfer, cheque) against sales and invoices, and share PDF invoices for your customers to settle through your existing channels. Gateway checkout is planned — see the statuses above.",
  },
  {
    question: "Does BizPilot connect to my M-Pesa till?",
    answer:
      "No connection exists today, and we won't imply one. M-Pesa is a payment method you select when recording a payment. Automated till reconciliation is on the planned list.",
  },
  {
    question: "Which countries and currencies are supported?",
    answer:
      "Workspaces support KES, USD, GBP, EUR, UGX, TZS, RWF, BIF, SSP, CDF, SOS, ZAR, NGN and GHS, chosen at onboarding. Gateway and bank integrations will roll out country-by-country as providers allow — never assume one country's rails work identically in another.",
  },
];

export default function IntegrationsPage() {
  return (
    <>
      <PageHero
        eyebrow="Integrations"
        title={
          <>
            Honest integrations, <span className="text-brand-500">clearly labelled</span>
          </>
        }
        intro="Some tools connect today, some work with limitations, and some are planned. This page says which is which — we would rather lose a sale than imply an integration that does not exist."
      />

      <section className="bg-white py-14 dark:bg-navy-950 sm:py-16" aria-labelledby="integrations-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 id="integrations-heading" className="sr-only">Integration status list</h2>

          <div className="mb-8 flex flex-wrap gap-2" aria-label="Status legend">
            {Object.values(STATUS_META).map((meta) => (
              <span key={meta.label} className={`bp-chip ${meta.className}`}>
                <meta.icon size={14} aria-hidden /> {meta.label}
              </span>
            ))}
          </div>

          <div className="space-y-5">
            {INTEGRATIONS.map((integration) => {
              const meta = STATUS_META[integration.status];
              const Icon = meta.icon;
              return (
                <article key={integration.name} className="bp-card p-6 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-navy-900 dark:text-white">{integration.name}</h3>
                    <span className={`bp-chip ${meta.className}`}>
                      <Icon size={14} aria-hidden /> {meta.label}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-4 text-sm leading-6 text-slate-600 dark:text-slate-300 md:grid-cols-3">
                    <p>
                      <span className="font-semibold text-navy-900 dark:text-white">What it is: </span>
                      {integration.what}
                    </p>
                    <p>
                      <span className="font-semibold text-navy-900 dark:text-white">Why it matters: </span>
                      {integration.benefit}
                    </p>
                    <p>
                      <span className="font-semibold text-navy-900 dark:text-white">Scope &amp; setup: </span>
                      {integration.scope}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="mt-8 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            Need a specific connection for your business?{" "}
            <Link href="/contact" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
              Tell us what you use
            </Link>{" "}
            — integration priorities follow real customer workflows, not logos.
          </p>
        </div>
      </section>

      <section className="bg-slate-50 py-16 dark:bg-navy-900" aria-labelledby="integrations-faq-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="integrations-faq-heading" className="text-center text-2xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-3xl">
            Integration questions
          </h2>
          <div className="mt-8">
            <FaqList items={FAQS} />
          </div>
        </div>
      </section>

      <CtaBand heading="Record payments properly from day one" />
    </>
  );
}
