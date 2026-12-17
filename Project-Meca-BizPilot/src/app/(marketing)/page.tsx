import DeviceShowcase from "@/components/DeviceShowcase";
import ScrollReveal from "@/components/ScrollReveal";
import Link from "next/link";
import {
  ShoppingCart,
  Package,
  FileText,
  Receipt,
  BarChart3,
  Globe,
  Shield,
  Zap,
  Smartphone,
  Users,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  Clock,
  Wifi,
  type LucideIcon,
} from "lucide-react";

const features = [
  {
    icon: ShoppingCart,
    title: "Lightning-fast POS",
    description: "Tap-to-add products, search by name or SKU, record part-payments, and queue sales offline — built for counter speed.",
  },
  {
    icon: Package,
    title: "Smart inventory",
    description: "Live stock levels, reorder levels and low-stock alerts in the dashboard — so you restock before you run out.",
  },
  {
    icon: FileText,
    title: "Professional invoices",
    description: "Create and track professional multi-currency invoices, record payments against them, and download PDF invoices and statements to share.",
  },
  {
    icon: Receipt,
    title: "Expense tracking",
    description: "Categorize spending, attach receipts, and see cash flow at a glance — multi-currency ready.",
  },
  {
    icon: BarChart3,
    title: "Actionable reports",
    description: "Profitability by product, aging receivables, cash flow trends — filtered by period and currency.",
  },
  {
    icon: Globe,
    title: "Multi-currency native",
    description: "Every amount stored in minor units. Never sums across currencies without explicit conversion.",
  },
];

const stats = [
  { value: "14", label: "Supported currencies" },
  { value: "11", label: "Business modules in one app" },
  { value: "CSV + PDF", label: "Reports, statements & invoices" },
  { value: "100%", label: "Amounts stored in exact minor units" },
];
const paymentMethods = [
  "M-Pesa",
  "Airtel Money",
  "Cash",
  "Card",
  "Bank transfer",
  "Cheque",
  "On credit",
];



export const metadata = {
  title: "BizPilot | Simple tools. Smarter businesses.",
  description:
    "Mobile-first business management for Kenyan retail shops. Sales, inventory, invoices, expenses, and reports — in KES, USD, GBP, EUR.",
  openGraph: {
    title: "BizPilot | Simple tools. Smarter businesses.",
    description: "Record sales, track stock, invoice customers and see your profit — from your phone or desktop.",
    type: "website",
    siteName: "BizPilot",
  },
  twitter: {
    card: "summary_large_image",
    title: "BizPilot | Simple tools. Smarter businesses.",
    description: "Mobile-first business management for retail shops.",
  },
};

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white dark:from-navy-950 dark:to-navy-900 pt-20 pb-24 sm:pt-28 sm:pb-32 lg:pt-36 lg:pb-40">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_10%_0%,rgb(16_185_129/0.15),transparent),radial-gradient(50rem_30rem_at_90%_100%,rgb(37_99_235/0.1),transparent)]" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-1.5 text-xs sm:text-sm font-semibold text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300 mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500" />
              </span>
              Multi-currency &amp; mobile-first, with an offline sales queue
            </span>
            <h1 className="mt-6 text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-5xl lg:text-6xl leading-[1.1]">
              Simple tools.<br />
              <span className="text-brand-500">Smarter businesses.</span>
            </h1>
            <p className="mt-6 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-7">
              BizPilot simplifies business management worldwide with tools for sales, inventory, expenses, invoicing, and cash flow — all in one mobile-first platform.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/signup"
                className="bp-btn-primary w-full sm:w-auto text-base sm:text-lg px-8 py-4"
              >
                Create your free account
                <ArrowRight size={20} className="ml-2" aria-hidden />
              </Link>
              <Link
                href="/features"
                className="bp-btn-secondary w-full sm:w-auto text-base sm:text-lg px-8 py-4"
              >
                View features
              </Link>
            </div>
            <p className="mt-6 text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Free to start · No credit card required · Paid plans launching soon
            </p>
          </div>

          {/* Animated responsive device showcase */}
        <div className="mt-12 sm:mt-16">
          <DeviceShowcase />
        </div>
        </div>
      </section>

      
{/* Payment methods you can record against sales and payments */}
<section className="border-y border-slate-200 bg-white py-10 dark:border-white/10 dark:bg-navy-950" aria-labelledby="payments-heading">
  <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
    <p id="payments-heading" className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
      Record the payment methods your customers already use
    </p>
    <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
      {paymentMethods.map((method) => (
        <span key={method} className="bp-chip bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">
          {method}
        </span>
      ))}
    </div>
    <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
      Every sale, customer payment, invoice payment and supplier payment can be recorded with its method.{" "}
      <Link href="/integrations" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
        See how integrations work in BizPilot
      </Link>
    </p>
  </div>
</section>

      {/* Stats */}
      <section className="py-20 bg-slate-50 dark:bg-navy-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
             <ScrollReveal key={i} delay={i * 0.10} className="text-center">
                <div className="text-3xl sm:text-5xl font-bold text-navy-900 dark:text-white tracking-tight">
                  {stat.value}
                </div>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">{stat.label}</p>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-white dark:bg-navy-950" aria-labelledby="features-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 id="features-heading" className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white">
              Everything you need to run your shop
            </h2>
            <p className="mt-4 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300">
              Built for Kenyan retail — fast on any phone, multi-currency from day one, with an offline queue for sales.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <ScrollReveal key={i} delay={i * 0.09}>
               <article className="group bp-card p-6 sm:p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-brand-500/50">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-500 group-hover:text-white dark:bg-emerald-500/10 dark:text-emerald-300 dark:group-hover:bg-emerald-500 dark:group-hover:text-navy-950 transition-colors">
                  <feature.icon size={24} aria-hidden />
                </div>
                <h3 className="mt-5 text-lg sm:text-xl font-bold text-navy-900 dark:text-white">{feature.title}</h3>
                <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-6">{feature.description}</p>
                </article>
             </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Customer stories */}
      <section className="py-24 bg-slate-50 dark:bg-navy-900" aria-labelledby="stories-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 id="stories-heading" className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white">
              Real stories from real businesses — coming soon
            </h2>
            <p className="mt-4 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300">
              We publish only verified customer stories, with permission. Using BizPilot in your
              business? Tell us how it helps — and what would help more.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/stories" className="bp-btn-primary w-full sm:w-auto">
                Share your story
              </Link>
              <Link href="/demo" className="bp-btn-secondary w-full sm:w-auto">
                Try the interactive demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 bg-navy-900 dark:bg-navy-950 relative overflow-hidden" aria-labelledby="cta-heading">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_50%_50%,rgb(16_185_129/0.15),transparent)]" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h2 id="cta-heading" className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white">
              Run a smarter business with BizPilot
            </h2>
            <p className="mt-4 text-base sm:text-lg text-slate-300">
              Create a free account, add your products, and record your first sale in minutes. No credit card required.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-8 py-4 text-base sm:text-lg text-sm sm:text-base font-semibold text-white shadow-lg shadow-brand-500/30 transition hover:bg-brand-600"
              >
                Create your free account
                <ArrowRight size={20} aria-hidden />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/20 bg-white/10 px-8 py-4 text-base sm:text-lg text-sm sm:text-base font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                Contact sales
              </Link>
            </div>
            <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { icon: Shield, label: "Your data, isolated", desc: "Only your business members can access your records" },
                { icon: Zap, label: "Instant setup", desc: "Start selling in minutes" },
                { icon: Smartphone, label: "Mobile-first", desc: "Works on any device" },
                { icon: Wifi, label: "Offline sales queue", desc: "Sales sync when you're back online" },
              ].map((item, i) => (
                <ScrollReveal key={i} delay={i * 0.10} className="px-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 mx-auto mb-3">
                    <item.icon size={24} className="text-brand-500" aria-hidden />
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-white">{item.label}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-400">{item.desc}</p>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "BizPilot",
            applicationCategory: "BusinessApplication",
            operatingSystem: "Cloud, iOS, Android",
            description: "Mobile-first business management for Kenyan retail shops: sales, inventory, invoices, expenses, and reports in KES, USD, GBP, EUR and more.",
            featureList: [
              "Sales recording with an offline queue",
              "Inventory management with low-stock alerts",
              "Invoicing with PDF download",
              "Expense tracking",
              "Multi-currency reports",
            ],
          }),
        }}
      />
    </>
  );
}