import type { Metadata } from "next";
import Calculator from "./Calculator";
import { PageHero, CtaBand } from "@/components/marketing/shared";

export const metadata: Metadata = {
  title: "Business Savings Calculator",
  description:
    "Estimate how much administrative time and money your business could save by replacing manual record-keeping with BizPilot. Transparent assumptions, estimate only.",
  alternates: { canonical: "/calculator" },
  openGraph: {
    title: "Business Savings Calculator | BizPilot",
    description: "Estimate the time and money manual record-keeping costs your business each month.",
    type: "website",
  },
};

export default function CalculatorPage() {
  return (
    <>
      <PageHero
        eyebrow="Savings calculator"
        title={
          <>
            What is manual record-keeping <span className="text-brand-500">costing you?</span>
          </>
        }
        intro="Answer four quick questions to estimate the hours your team spends on notebooks, spreadsheets and stock checks — and what getting that time back could be worth. Estimates only, with assumptions shown."
      />
      <section className="bg-white py-12 dark:bg-navy-950 sm:py-16" aria-label="Savings calculator">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Calculator />
        </div>
      </section>
      <CtaBand
        heading="Compare the estimate with KSh 199/month"
        text="Even a few saved hours a month can cover a Basic plan. Start free, measure your own week, then decide."
        secondaryHref="/demo"
        secondaryLabel="See the demo"
      />
    </>
  );
}
