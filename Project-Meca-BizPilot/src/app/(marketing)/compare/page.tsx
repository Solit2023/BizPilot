import type { Metadata } from "next";
import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { PageHero, FaqList, CtaBand } from "@/components/marketing/shared";

export const metadata: Metadata = {
  title: "BizPilot vs Spreadsheets, Paper and POS",
  description:
    "A factual comparison of BizPilot with spreadsheets, paper records and standalone POS systems across sales, inventory, expenses, reporting and cost.",
  alternates: { canonical: "/compare" },
  openGraph: {
    title: "Compare BizPilot | BizPilot",
    description: "Spreadsheets vs paper vs standalone POS vs BizPilot — an honest side-by-side.",
    type: "website",
  },
};

type Cell = boolean | string;

interface Row {
  factor: string;
  bizpilot: Cell;
  spreadsheet: Cell;
  paper: Cell;
  pos: Cell;
}

const ROWS: Row[] = [
  { factor: "Sales tracking with customer balances", bizpilot: true, spreadsheet: "Manual formulas", paper: "Notebook totals", pos: "Usually included" },
  { factor: "Live inventory & stock movements", bizpilot: true, spreadsheet: "Manual counts", paper: "Manual counts", pos: "Usually included" },
  { factor: "Low-stock alerts", bizpilot: true, spreadsheet: false, paper: false, pos: "Varies by system" },
  { factor: "Expenses & cash-flow visibility", bizpilot: true, spreadsheet: "Separate workbook", paper: "Separate notebook", pos: "Often limited" },
  { factor: "Customer statements (CSV & PDF)", bizpilot: true, spreadsheet: "Build it yourself", paper: false, pos: "Varies by system" },
  { factor: "Profit by product (revenue − cost)", bizpilot: true, spreadsheet: "Possible, fiddly", paper: false, pos: "Varies by system" },
  { factor: "Invoices with payment tracking", bizpilot: true, spreadsheet: "Templates only", paper: false, pos: "Often extra cost" },
  { factor: "Purchases & supplier balances", bizpilot: true, spreadsheet: "Manual", paper: "Manual", pos: "Often limited" },
  { factor: "Multi-currency records", bizpilot: true, spreadsheet: "One currency per sheet, typically", paper: "Confusing to mix", pos: "Varies by system" },
  { factor: "Accessible on phone & desktop", bizpilot: true, spreadsheet: "Awkward on phones", paper: "One physical book", pos: "Usually a fixed till" },
  { factor: "Multiple team members", bizpilot: "One workspace, controlled access", spreadsheet: "File-sharing friction", paper: false, pos: "Licensed terminals" },
  { factor: "Offline capability", bizpilot: "Sales queue offline, then sync", spreadsheet: false, paper: true, pos: "Depends on hardware" },
  { factor: "Cost", bizpilot: "Free to start · plans from KSh 199/mo", spreadsheet: "Low, but your time adds up", paper: "Cheapest upfront", pos: "Hardware + licences" },
];

function CellValue({ value }: { value: Cell }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-brand-700 dark:text-brand-300">
        <Check size={16} className="shrink-0" aria-hidden /> Included
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
        <Minus size={16} className="shrink-0" aria-hidden /> No
      </span>
    );
  }
  return <span className="text-slate-600 dark:text-slate-300">{value}</span>;
}

const FAQS = [
  {
    question: "Is BizPilot a replacement for my POS hardware?",
    answer:
      "BizPilot runs in the browser on phones, tablets and desktops, so it can handle sales recording without a dedicated till. If you use specialised POS hardware or peripherals, treat BizPilot as the business-record system behind the counter and check hardware compatibility with us before switching anything.",
  },
  {
    question: "We already use M-Pesa till numbers and a spreadsheet. Do we need to change?",
    answer:
      "No — BizPilot records M-Pesa as a payment method against each sale, customer payment, invoice and supplier payment, so your till workflow stays the same. You gain stock updates, customer balances and reports without retyping totals.",
  },
  {
    question: "What does BizPilot not do today?",
    answer:
      "To be direct: there is no payment-gateway checkout, no automated M-Pesa reconciliation, no camera barcode scanning and no WhatsApp Business API sending inside the app today. We would rather tell you that on this page than oversell — see the Integrations page for the current status of each item.",
  },
];

export default function ComparePage() {
  return (
    <>
      <PageHero
        eyebrow="Compare"
        title={
          <>
            BizPilot vs spreadsheets, paper <span className="text-brand-500">&amp; POS systems</span>
          </>
        }
        intro="No exaggerated claims — just an honest side-by-side of how each approach handles the everyday work of running a shop, including where other options are perfectly good."
      />

      <section className="bg-white py-12 dark:bg-navy-950 sm:py-16" aria-labelledby="compare-table-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 id="compare-table-heading" className="sr-only">Comparison table</h2>
          <div className="bp-card overflow-x-auto p-0">
            <table className="min-w-[760px] w-full text-left text-sm">
              <caption className="sr-only">
                Comparison of BizPilot, spreadsheets, paper-based records and standalone POS systems
              </caption>
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/5">
                  <th scope="col" className="px-5 py-4 font-semibold text-navy-900 dark:text-white">What matters</th>
                  <th scope="col" className="px-5 py-4 font-semibold text-brand-700 dark:text-brand-300">BizPilot</th>
                  <th scope="col" className="px-5 py-4 font-semibold text-navy-900 dark:text-white">Spreadsheets</th>
                  <th scope="col" className="px-5 py-4 font-semibold text-navy-900 dark:text-white">Paper records</th>
                  <th scope="col" className="px-5 py-4 font-semibold text-navy-900 dark:text-white">Standalone POS</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.factor} className="border-b border-slate-100 last:border-0 dark:border-white/5">
                    <th scope="row" className="px-5 py-3 font-medium text-slate-700 dark:text-slate-200">{row.factor}</th>
                    <td className="px-5 py-3"><CellValue value={row.bizpilot} /></td>
                    <td className="px-5 py-3"><CellValue value={row.spreadsheet} /></td>
                    <td className="px-5 py-3"><CellValue value={row.paper} /></td>
                    <td className="px-5 py-3"><CellValue value={row.pos} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
            “Standalone POS” varies widely by vendor — entries marked “varies” mean some systems include the
            feature, often at higher licence or hardware cost. Paper needs no power or signal, which is
            genuinely useful; BizPilot queues sales offline and syncs them when you reconnect.
          </p>
        </div>
      </section>

      <section className="bg-slate-50 py-16 dark:bg-navy-900" aria-labelledby="compare-faq-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="compare-faq-heading" className="text-center text-2xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-3xl">
            Straight answers
          </h2>
          <div className="mt-8">
            <FaqList items={FAQS} />
          </div>
          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-300">
            See the{" "}
            <Link href="/integrations" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
              integrations status
            </Link>{" "}
            or{" "}
            <Link href="/pricing" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
              pricing
            </Link>{" "}
            for the full picture.
          </p>
        </div>
      </section>

      <CtaBand heading="Keep your till — upgrade your records" />
    </>
  );
}
