import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import Toaster from "@/components/Toaster";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BizPilot | Simple tools. Smarter businesses.",
    template: "%s | BizPilot",
  },
  description:
    "BizPilot is a mobile-first business management app for retail shops: sales, inventory, invoices, customers, expenses and reports — in KES, USD, GBP, EUR and more.",
  applicationName: "BizPilot",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "BizPilot | Simple tools. Smarter businesses.",
    description:
      "Record sales, track stock, invoice customers and see your profit — from your phone or desktop.",
    type: "website",
    siteName: "BizPilot",
  },
  twitter: {
    card: "summary",
    title: "BizPilot | Simple tools. Smarter businesses.",
    description: "Mobile-first business management for retail shops.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0b1730" },
    { media: "(prefers-color-scheme: dark)", color: "#060f24" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <Script id="bp-theme-init" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem('bp-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`}
        </Script>
      </head>
      <body className="font-sans">
        {children}
        <Toaster />
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  );
}
