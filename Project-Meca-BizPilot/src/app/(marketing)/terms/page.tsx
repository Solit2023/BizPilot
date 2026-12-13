import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms governing your use of BizPilot.",
};

export default function TermsPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <h1 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-4xl">
        Terms of Service
      </h1>
      <p className="mt-3 text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
        Last updated: 13 December 2026
      </p>

      <div className="mt-10 space-y-8 leading-7 text-slate-600 dark:text-slate-300">
        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">The service</h2>
          <p className="mt-2">
            BizPilot provides mobile-first business record-keeping tools:
            sales, inventory, invoicing, customers, purchases, expenses, cash
            flow and reports. You are responsible for the accuracy of the
            records you enter and for decisions you make based on them.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">Not an accounting or tax system</h2>
          <p className="mt-2">
            BizPilot is an operational record-keeping aid. It is not accounting
            software and does not provide tax advice or guarantee compliance
            with KRA or any other authority. Tax treatment in the app is
            configurable by you; consult a qualified professional for your
            filing obligations.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">Accounts and security</h2>
          <p className="mt-2">
            You must provide accurate account information, keep your
            credentials confidential, and only invite trusted people to your
            business workspace. You are responsible for activity under your
            account. Notify us promptly via the <Link href="/contact" className="text-brand-600 hover:underline">contact page</Link> if
            you suspect unauthorised access.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">Acceptable use</h2>
          <p className="mt-2">
            Do not misuse the service, attempt to access another business&apos;s
            data, probe or disrupt the infrastructure, or use BizPilot for
            unlawful purposes. We may suspend accounts that do so.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">Availability and liability</h2>
          <p className="mt-2">
            The service is provided &ldquo;as is&rdquo; without warranties of
            any kind. While we work to keep BizPilot available and your records
            safe, we recommend keeping your own backups of important records.
            To the maximum extent permitted by law, we are not liable for
            indirect or consequential losses arising from use of the service.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">Changes</h2>
          <p className="mt-2">
            We may update these terms as the product evolves. Material changes
            will be reflected on this page with a new date. Continued use after
            an update constitutes acceptance of the revised terms.
          </p>
        </div>
      </div>
    </section>
  );
}
