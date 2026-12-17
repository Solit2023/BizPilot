import Link from "next/link";
import {
  Shield,
  Zap,
  Users,
  Lightbulb,
  Globe,
  Heart,
  ArrowRight,
  CheckCircle2,
  Target,
  ArrowLeft,
  type LucideIcon,
} from "lucide-react";

const values = [
  {
    icon: Heart,
    title: "Merchant-first",
    description: "Every decision starts with the shop owner. If it doesn't save time or make money, we don't build it.",
  },
  {
    icon: Shield,
    title: "Trust by default",
    description: "Your data is yours. Business-isolated access controls, no selling your data, and CSV/PDF exports of your records.",
  },
  {
    icon: Zap,
    title: "Speed matters",
    description: "Fast, tap-friendly sales on any phone, with an offline queue so a dropped connection doesn't stop the counter.",
  },
  {
    icon: Lightbulb,
    title: "Practical innovation",
    description: "No feature bloat. Tools that solve real problems: recording M-Pesa and other payments, low-stock alerts, multi-currency records.",
  },
  {
    icon: Globe,
    title: "Local context, global standards",
    description: "Built in Kenya, for businesses everywhere. KES-first with USD, GBP, EUR and more currencies supported.",
  },
  {
    icon: Users,
    title: "Community driven",
    description: "We listen to duka owners. Feature requests from real shops ship faster than boardroom ideas.",
  },
];

const team = [
  { name: "Theophilus Kibet", role: "Founder & CEO", bio: "Started BizPilot after watching shop owners juggle notebooks, payment messages and spreadsheets.", avatar: "TK" },
  { name: "Grace Wanjiku", role: "Head of Product", bio: "Focused on making everyday duka workflows — sales, stock and payments — effortless on a phone.", avatar: "GW" },
  { name: "Peter Ochieng", role: "Lead Engineer", bio: "Builds the reliable, mobile-first platform behind sales, inventory, invoices and reports.", avatar: "PO" },
  { name: "Jane Mwangi", role: "Customer Success", bio: "Talks to shop owners every week so new features solve real counter and back-office problems.", avatar: "JM" },
];

const differentiators = [
  { title: "Offline sales queue", description: "Sales recorded without a connection are queued on your device and sync automatically when you're back online." },
  { title: "True multi-currency", description: "Every amount stored in exact minor units. Never sums KES + USD without explicit conversion." },
  { title: "Records how Kenya pays", description: "Record M-Pesa, cash, card, bank transfer and cheque against sales, invoices and supplier payments." },
  { title: "PDF invoices & statements", description: "Download professional invoice PDFs and customer/supplier statements (PDF or CSV) to share or print." },
  { title: "Low-stock alerts", description: "Set a reorder level per product and see low-stock warnings on your dashboard and in notifications." },
  { title: "Data ownership", description: "Export reports, cash flow and statements as CSV, and invoices as PDF. No vendor lock-in. Your business, your data." },
];

export const metadata = {
  title: "About | BizPilot",
  description: "Learn about BizPilot's mission to empower Kenyan retailers with simple, powerful business tools. Meet the team and our values.",
};

export default function AboutPage() {
  return (
    <>
      {/* Back button */}
      <div className="bg-white dark:bg-navy-950 border-b border-slate-200 dark:border-white/10 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition-colors">
          <ArrowLeft size={16} aria-hidden />
          Back to home
        </Link>
      </div>

      {/* Hero */}
      <section className="relative bg-gradient-to-b from-slate-50 to-white dark:from-navy-950 dark:to-navy-900 pt-24 pb-16 sm:pt-32 sm:pb-24">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_10%_0%,rgb(16_185_129/0.15),transparent),radial-gradient(50rem_30rem_at_90%_100%,rgb(37_99_235/0.1),transparent)]" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-1.5 text-xs sm:text-sm font-semibold text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300 mb-6">
              <CheckCircle2 size={16} aria-hidden />
              Built for Kenyan retailers
            </span>
            <h1 className="mt-6 text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-5xl">
              Simple tools.<br />
              <span className="text-brand-500">Smarter businesses.</span>
            </h1>
            <p className="mt-6 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-7">
              BizPilot was born from frustration — watching duka owners juggle notebooks, M-Pesa messages,
              and spreadsheets. We believe running a shop should be simple, not a second full-time job.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/signup" className="bp-btn-primary text-lg px-8 py-4">
                Create your free account
                <ArrowRight size={20} className="ml-2" aria-hidden />
              </Link>
              <Link href="/contact" className="bp-btn-secondary text-lg px-8 py-4">
                Talk to us
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-24 bg-white dark:bg-navy-950" aria-labelledby="mission-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <h2 id="mission-heading" className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white">
                Our mission: empower every Kenyan retailer
              </h2>
              <p className="mt-6 text-base sm:text-base sm:text-base sm:text-lg text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-7">
                Over 80% of Kenya&rsquo;s retail economy runs through informal shops &mdash; dukas, kiosks, mini-marts.
                These businesses create millions of jobs but lack tools designed for their reality:
                intermittent internet, multi-currency customers, M-Pesa payments, and thin margins.
              </p>
              <p className="mt-4 text-base sm:text-base sm:text-base sm:text-lg text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-7">
                BizPilot gives them the same power as a supermarket chain: real-time inventory,
                professional invoicing, multi-currency accounting, and actionable insights — all from a phone.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <span className="bp-chip bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <CheckCircle2 size={14} aria-hidden /> Offline sales queue
                </span>
                <span className="bp-chip bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                  <CheckCircle2 size={14} aria-hidden /> Multi-currency
                </span>
                <span className="bp-chip bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300">
                  <CheckCircle2 size={14} aria-hidden /> M-Pesa recording
                </span>
                <span className="bp-chip bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                  <CheckCircle2 size={14} aria-hidden /> Data export
                </span>
              </div>
            </div>
            <div className="relative">
              <div className="aspect-square bg-gradient-to-br from-brand-500/20 to-blue-500/10 dark:from-emerald-500/20 dark:to-blue-500/10 rounded-3xl p-1">
                <div className="aspect-square bg-white/80 dark:bg-navy-800/80 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
                  <div className="text-6xl font-bold text-brand-500 mb-2">14</div>
                  <div className="text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300">Currencies supported</div>
                  <div className="mt-8 grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-2xl font-bold text-navy-900 dark:text-white">11</div>
                      <div className="text-xs sm:text-xs sm:text-sm text-slate-500">Business modules</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-navy-900 dark:text-white">CSV+PDF</div>
                      <div className="text-xs sm:text-xs sm:text-sm text-slate-500">Exports</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-navy-900 dark:text-white">1</div>
                      <div className="text-xs sm:text-xs sm:text-sm text-slate-500">Workspace per business</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-24 bg-slate-50 dark:bg-navy-900" aria-labelledby="values-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 id="values-heading" className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white">
              Our values
            </h2>
            <p className="mt-4 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300">
              These aren&rsquo;t wall posters. They&rsquo;re the lens every product decision passes through.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {values.map((value, i) => (
              <article key={i} className="bp-card p-6 sm:p-8 group">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-500 group-hover:text-white dark:bg-emerald-500/10 dark:text-emerald-300 dark:group-hover:bg-emerald-500 dark:group-hover:text-navy-950 transition-colors mb-4">
                  <value.icon size={24} aria-hidden />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-navy-900 dark:text-white">{value.title}</h3>
                <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-6">{value.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Differentiators */}
      <section className="py-24 bg-white dark:bg-navy-950" aria-labelledby="diff-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 id="diff-heading" className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white">
              Why BizPilot is different
            </h2>
            <p className="mt-4 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300">
              Not just features — fundamental architecture choices that matter for Kenyan retail.
            </p>
          </div>
          <div className="space-y-6 max-w-4xl mx-auto">
            {differentiators.map((diff, i) => (
              <article key={i} className="flex gap-4 group bp-card p-6 hover:border-brand-500/50 transition-colors">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-500 group-hover:text-white dark:bg-emerald-500/10 dark:text-emerald-300 dark:group-hover:bg-emerald-500 dark:group-hover:text-navy-950 transition-colors">
                  <Target size={24} aria-hidden />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-navy-900 dark:text-white">{diff.title}</h3>
                  <p className="mt-2 text-slate-600 dark:text-slate-300">{diff.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-24 bg-slate-50 dark:bg-navy-900" aria-labelledby="team-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 id="team-heading" className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white">
              The team behind BizPilot
            </h2>
            <p className="mt-4 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300">
              A small team in Kenya, united by one mission: simpler tools for growing businesses.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {team.map((member, i) => (
              <article key={i} className="bp-card p-6 text-center group">
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-500 text-white font-bold text-3xl mx-auto mb-4 group-hover:scale-105 transition-transform">
                  {member.avatar}
                </div>
                <h3 className="text-lg font-bold text-navy-900 dark:text-white">{member.name}</h3>
                <p className="text-sm text-brand-600 dark:text-brand-500 font-medium mb-3">{member.role}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">{member.bio}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-navy-900 dark:bg-navy-950 relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_50%_50%,rgb(16_185_129/0.15),transparent)]" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white">
            Ready to run a smarter business?
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto">
            Create a free BizPilot account and replace the notebook with one calm workspace for sales, stock and money.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup" className="bp-btn-primary text-lg px-8 py-4">
              Create your free account
              <ArrowRight size={20} className="ml-2" aria-hidden />
            </Link>
            <Link href="/contact" className="bp-btn-secondary border-white/20 text-white hover:bg-white/10 text-lg px-8 py-4">
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}