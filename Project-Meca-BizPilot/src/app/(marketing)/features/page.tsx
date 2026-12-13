import type { Metadata } from "next";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  FileText,
  Wallet,
  Receipt,
  BarChart3,
  Truck,
  ShoppingBag,
  WifiOff,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Sales, inventory, invoices, customers, expenses, cash flow and reports for retail shops — in KES, USD, GBP, EUR and more.",
};

const FEATURES = [
  {
    icon: ShoppingCart,
    title: "Sales & checkout",
    text: "Record sales from your phone in seconds, with discounts, tax, partial payments and customer balances tracked automatically.",
  },
  {
    icon: Package,
    title: "Inventory & stock control",
    text: "Live stock levels, reorder alerts and adjustment history so you always know what is on the shelf and what to restock.",
  },
  {
    icon: FileText,
    title: "Invoices",
    text: "Create, send and track invoices, record payments against them, and print or share professional PDFs.",
  },
  {
    icon: Users,
    title: "Customers",
    text: "A full statement per customer: every sale, every payment, and exactly what is outstanding.",
  },
  {
    icon: ShoppingBag,
    title: "Purchases & suppliers",
    text: "Record stock purchases, track what you owe each supplier, and log supplier payments as they happen.",
  },
  {
    icon: Receipt,
    title: "Expenses",
    text: "Log business expenses by category the moment they happen — rent, transport, airtime and more.",
  },
  {
    icon: Wallet,
    title: "Cash flow",
    text: "See money in and money out over today, this week, this month or a custom range.",
  },
  {
    icon: BarChart3,
    title: "Reports & profit",
    text: "Revenue, cost of goods, margins and net profit per period and per product — grouped correctly by currency.",
  },
  {
    icon: LayoutDashboard,
    title: "Dashboard",
    text: "Today's sales, outstanding balances, overdue invoices and low-stock warnings at a glance.",
  },
  {
    icon: Truck,
    title: "Multi-currency ready",
    text: "Run your books in KES, USD, GBP, EUR and more. Amounts are never mixed across currencies.",
  },
  {
    icon: WifiOff,
    title: "Works offline",
    text: "No connection? Sales are queued on your device and sync automatically when you are back online.",
  },
];

export default function FeaturesPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-4xl">
          Everything a duka needs, in one place
        </h1>
        <p className="mt-4 text-lg leading-8 text-slate-600 dark:text-slate-300">
          BizPilot replaces the exercise book with a mobile-first workspace for
          sales, stock, invoices, customers and money — designed for retail
          shops in Kenya and beyond.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <div key={feature.title} className="bp-card p-6">
            <feature.icon size={26} className="text-brand-500" aria-hidden />
            <h2 className="mt-4 text-lg text-sm sm:text-base font-semibold text-navy-900 dark:text-white">
              {feature.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {feature.text}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-14 flex flex-wrap gap-3">
        <Link href="/signup" className="bp-btn-primary">
          Start free
        </Link>
        <Link href="/contact" className="bp-btn-secondary">
          Talk to us
        </Link>
      </div>
    </section>
  );
}
