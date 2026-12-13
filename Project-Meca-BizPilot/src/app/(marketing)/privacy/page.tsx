import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How BizPilot collects, uses and protects your business and account data.",
};

export default function PrivacyPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <h1 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-3 text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
        Last updated: 13 December 2026
      </p>

      <div className="mt-10 space-y-8 leading-7 text-slate-600 dark:text-slate-300">
        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">What we collect</h2>
          <p className="mt-2">
            To run your workspace we store your account details (name, email and
            business profile), the business records you create in BizPilot
            (products, sales, customers, invoices, purchases, expenses and
            payments), and basic technical data needed to keep you signed in
            and the app working. If you contact us through the website, we
            receive the details you send in that message.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">How we use it</h2>
          <p className="mt-2">
            Your data is used solely to provide the BizPilot service to your
            business: displaying your records back to you, calculating totals
            and reports, and operating authentication and security. We do not
            sell your business records, and we do not use them for advertising.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">Who can see your data</h2>
          <p className="mt-2">
            Access is restricted by row-level security policies to members of
            your own business workspace. Infrastructure providers that host the
            application and database process data on our behalf under their own
            security obligations; they do not receive direct access to your
            records beyond operating the service.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">Cookies and local storage</h2>
          <p className="mt-2">
            We use cookies required for sign-in and session security, local
            storage for your theme preference, and browser Cache Storage so the
            app remains available offline. Sales recorded while offline are
            stored on your device until they sync to your workspace.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">Your choices</h2>
          <p className="mt-2">
            You can review and edit your business records in the app at any
            time. To request access to, correction of, or deletion of your
            personal data, contact us via the <Link href="/contact" className="text-brand-600 hover:underline">contact page</Link>.
          </p>
        </div>

        <div>
          <h2 className="text-xl text-sm sm:text-base font-semibold text-navy-900 dark:text-white">Changes</h2>
          <p className="mt-2">
            If this policy changes materially, we will update this page and its
            date. Continued use of BizPilot after an update means you accept
            the revised policy.
          </p>
        </div>
      </div>
    </section>
  );
}
