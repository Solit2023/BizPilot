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
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ),
  title: {
    default: "BizPilot | Simple tools. Smarter businesses.",
    template: "%s | BizPilot",
  },
  description:
    "BizPilot is a mobile-first business management app for retail shops: sales, inventory, invoices, customers, expenses and reports — in KES, USD, GBP, EUR and more.",
  applicationName: "BizPilot",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192x192.png",
    shortcut: [
      { url: "/icons/sale-192.png", sizes: "192x192" },
      { url: "/icons/inventory-192.png", sizes: "192x192" },
      { url: "/icons/dashboard-192.png", sizes: "192x192" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BizPilot",
  },
  formatDetection: {
    telephone: false,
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
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1730" },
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
