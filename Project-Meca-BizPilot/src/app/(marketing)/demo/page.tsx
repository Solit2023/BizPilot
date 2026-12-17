import type { Metadata } from "next";
import DemoExperience from "./DemoExperience";
import { PageHero } from "@/components/marketing/shared";

export const metadata: Metadata = {
  title: "Interactive Demo",
  description:
    "Try BizPilot without an account: record a sample sale, adjust stock, add an expense and see sample cashflow and reports update. Sample data only.",
  alternates: { canonical: "/demo" },
  openGraph: {
    title: "Interactive Demo | BizPilot",
    description: "Experience BizPilot with sample data — sales, inventory, expenses, customers, cashflow and reports. No account needed.",
    type: "website",
  },
};

export default function DemoPage() {
  return (
    <>
      <PageHero
        eyebrow="Interactive demo"
        title={
          <>
            Try BizPilot with <span className="text-brand-500">sample data</span>
          </>
        }
        intro="No account, no card, nothing saved. Record a sample sale, add a product, adjust stock and log an expense — then watch the dashboard, cashflow and reports figures react, just like the real workspace."
      />
      <section className="bg-white py-10 dark:bg-navy-950 sm:py-14" aria-label="Interactive BizPilot demo">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <DemoExperience />
        </div>
      </section>
    </>
  );
}
