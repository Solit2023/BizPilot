import DeviceShowcase from "@/components/DeviceShowcase";
import { Flutterwave, Paystack } from "@frimaicons/react";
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
  Star,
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
    description: "Tap-to-add products, barcode scanning, split payments, and offline queue — built for counter speed.",
  },
  {
    icon: Package,
    title: "Smart inventory",
    description: "Real-time stock levels, low-stock alerts, reorder suggestions, and barcode labels — never run out.",
  },
  {
    icon: FileText,
    title: "Professional invoices",
    description: "Create, send, and track professional multi-currency invoices, including WhatsApp sharing and thermal printing.",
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
  { value: "10K+", label: "Kenyan retailers" },
  { value: "99.9%", label: "Uptime SLA" },
  { value: "<2s", label: "POS transaction time" },
  { value: "15", label: "Supported currencies" },
];

const testimonials = [
  {
    quote: "BizPilot cut our checkout time in half. The offline queue saved us during the last network outage — not a single sale lost.",
    author: "Jane Mwangi",
    role: "Owner, Mwangi Electronics, Nairobi",
    avatar: "JM",
  },
  {
    quote: "Finally, a tool that understands Kenyan retail. M-Pesa reconciliation used to take hours; now it's automatic.",
    author: "Peter Ochieng",
    role: "Manager, Ochieng Wholesale, Kisumu",
    avatar: "PO",
  },
  {
    quote: "The inventory alerts mean I reorder before stockouts. My customers never hear 'we're out of that' anymore.",
    author: "Grace Wanjiku",
    role: "Proprietor, Wanjiku Mini-Mart, Nakuru",
    avatar: "GW",
  },
];




const trustBrands = [
  { name: "M-PESA", slug: null },
  { name: "Airtel Money", slug: "airtel" },
  { name: "MTN MoMo", slug: null },
  { name: "Orange Money", slug: "orange" },
  { name: "Flutterwave", slug: null },
  { name: "Paystack", slug: null },
  { name: "Pesapal", slug: null },
  { name: "Visa", slug: "visa" },
  { name: "Mastercard", slug: "mastercard" },
  { name: "PayPal", slug: "paypal" },
  { name: "Amazon Pay", slug: null },
  { name: "Equity Bank", slug: null },
  { name: "KCB Bank", slug: null },
  { name: "Co-operative Bank", slug: null },
  { name: "Absa", slug: null },
  { name: "Standard Bank", slug: null },
  { name: "CRDB Bank", slug: null },
  { name: "NMB Bank", slug: null },
  { name: "Stanbic Bank", slug: null },
  { name: "Access Bank", slug: null },
  { name: "Zenith Bank", slug: null },
  { name: "GTBank", slug: null },
  { name: "GCB Bank", slug: null },
  { name: "Ecobank", slug: null },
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
              Now with multi-currency & offline POS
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
                Start free trial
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
              No credit card required · 14-day free trial · Cancel anytime
            </p>
          </div>

          {/* Animated responsive device showcase */}
        <div className="mt-12 sm:mt-16">
          <DeviceShowcase />
        </div>
        </div>
      </section>

      
{/* Trusted payment methods and financial institutions */}
<section className="overflow-hidden border-y border-slate-200 bg-white py-10 dark:border-white/10 dark:bg-navy-950">
  <div className="mb-7 px-4 text-center">
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
      Trusted payment methods & financial institutions
    </p>
  </div>

  <div className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden">
    <div className="flex w-max animate-trust-scroll items-center gap-9 px-5 hover:[animation-play-state:paused] sm:gap-12">
      {[...trustBrands, ...trustBrands, ...trustBrands].map((brand, index) => (
        <div
          key={`${brand.name}-${index}`}
          title={brand.name}
          className="flex h-10 shrink-0 items-center justify-center gap-2 opacity-75 transition-opacity hover:opacity-100"
        >
          {brand.name === "Flutterwave" ? (
            <Flutterwave size={25} color="brand" />
          ) : brand.name === "Paystack" ? (
            <Paystack size={25} color="brand" />
          ) : brand.slug ? (
            <img
              src={`https://cdn.simpleicons.org/${brand.slug}`}
              alt={`${brand.name} logo`}
              loading="lazy"
              className="h-6 w-6 object-contain"
            />
          ) : null}

          <span className="whitespace-nowrap text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {brand.name}
          </span>
        </div>
      ))}
    </div>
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
              Built for Kenyan retail — fast, offline-capable, and multi-currency from day one.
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

      {/* Testimonials */}
      <section className="py-24 bg-slate-50 dark:bg-navy-900" aria-labelledby="testimonials-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 id="testimonials-heading" className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white">
              Trusted by growing businesses
            </h2>
            <p className="mt-4 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300">
              Discover how business owners use BizPilot to simplify sales, manage inventory, and stay in control of their businesses.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, i) => (
              <ScrollReveal key={i} delay={i * 0.12}>
              <article className="bp-card p-6 sm:p-8 relative">
                <div className="absolute top-4 right-4 flex gap-1">
                  {[...Array(5)].map((_, j) => (
                    <Star key={j} size={16} className="text-amber-400 fill-current" aria-hidden />
                  ))}
                </div>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-7 mb-6">&ldquo;{testimonial.quote}&rdquo;</p>
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500 text-white font-bold text-lg">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <p className="text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{testimonial.author}</p>
                    <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">{testimonial.role}</p>
                  </div>
                </div>
              </article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 bg-navy-900 dark:bg-navy-950 relative overflow-hidden" aria-labelledby="cta-heading">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_50%_50%,rgb(16_185_129/0.15),transparent)]" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h2 id="cta-heading" className="text-3xl sm:text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white">
              Join 10,000+ Kenyan retailers running smarter businesses
            </h2>
            <p className="mt-4 text-base sm:text-lg text-slate-300">
              Start your 14-day free trial. No credit card required. Cancel anytime.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-8 py-4 text-base sm:text-lg text-sm sm:text-base font-semibold text-white shadow-lg shadow-brand-500/30 transition hover:bg-brand-600"
              >
                Start free trial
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
                { icon: Shield, label: "Bank-grade security", desc: "Encrypted at rest & in transit" },
                { icon: Zap, label: "Instant setup", desc: "Start selling in minutes" },
                { icon: Smartphone, label: "Mobile-first", desc: "Works on any device" },
                { icon: Wifi, label: "Offline ready", desc: "Sync when back online" },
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
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "KES",
              availability: "https://schema.org/InStock",
            },
            description: "Mobile-first business management for Kenyan retail shops: sales, inventory, invoices, expenses, and reports in KES, USD, GBP, EUR.",
            featureList: [
              "Point of Sale",
              "Inventory Management",
              "Invoicing",
              "Expense Tracking",
              "Multi-currency Reports",
              "Offline Mode",
            ],
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: "4.8",
              reviewCount: "247",
            },
          }),
        }}
      />
    </>
  );
}