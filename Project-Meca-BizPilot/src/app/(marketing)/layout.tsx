import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import MarketingHeader from "@/components/MarketingHeader";

// NOTE: this is a route-group layout nested inside the root layout
// (src/app/layout.tsx), which already renders <html>/<body>, the theme
// init script, Toaster and the service-worker registration. It must NOT
// render its own document element.
export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <MarketingHeader signedIn={Boolean(user)} />

      <main id="main-content">{children}</main>

      <footer className="bp-no-print border-t border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-navy-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-6">
            <div className="col-span-2 md:col-span-3 lg:col-span-2">
              <Link href="/" className="flex items-center gap-2.5" aria-label="BizPilot home">
                <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm">
                  <img src="/bizpilot-mark.svg" alt="" className="h-full w-full object-contain" />
                </span>
                <span className="text-lg sm:text-xl font-bold tracking-tight text-navy-900 dark:text-white">
                  Biz<span className="text-brand-500">Pilot</span>
                </span>
              </Link>
              <p className="mt-4 max-w-xs text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Simple tools. Smarter businesses. Mobile-first management for Kenyan retail shops.
              </p>
            </div>

            <nav aria-label="Product">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Product</h3>
              <ul className="mt-4 space-y-3">
                <li><Link href="/features" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Features</Link></li>
                <li><Link href="/demo" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Interactive Demo</Link></li>
                <li><Link href="/pricing" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Pricing</Link></li>
                <li><Link href="/integrations" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Integrations</Link></li>
              </ul>
            </nav>

            <nav aria-label="Solutions">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Solutions</h3>
              <ul className="mt-4 space-y-3">
                <li><Link href="/solutions/retail" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Retail</Link></li>
                <li><Link href="/solutions/wholesale" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Wholesale</Link></li>
                <li><Link href="/solutions/fashion" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Fashion</Link></li>
                <li><Link href="/solutions/electronics" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Electronics</Link></li>
                <li><Link href="/solutions/online-businesses" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Online Businesses</Link></li>
              </ul>
            </nav>

            <nav aria-label="Resources">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Resources</h3>
              <ul className="mt-4 space-y-3">
                <li><Link href="/help" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Help Centre</Link></li>
                <li><Link href="/blog" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Blog</Link></li>
                <li><Link href="/calculator" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Savings Calculator</Link></li>
                <li><Link href="/compare" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Compare</Link></li>
              </ul>
            </nav>

            <nav aria-label="Company">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Company</h3>
              <ul className="mt-4 space-y-3">
                <li><Link href="/about" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">About</Link></li>
                <li><Link href="/stories" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Customer Stories</Link></li>
                <li><Link href="/contact" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Contact</Link></li>
                <li><Link href="/security" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Security &amp; Trust</Link></li>
              </ul>
            </nav>

            <nav aria-label="Legal">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Legal</h3>
              <ul className="mt-4 space-y-3">
                <li><Link href="/privacy" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Privacy Policy</Link></li>
                <li><Link href="/terms" className="text-xs sm:text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition">Terms of Service</Link></li>
              </ul>
            </nav>
          </div>

          <div className="mt-12 border-t border-slate-200 pt-8 dark:border-white/10">
            <p className="text-center text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              &copy; {new Date().getFullYear()} BizPilot. All rights reserved. Powered by <a href="https://solitech.co.ke" className="text-brand-600 hover:text-brand-500 dark:hover:text-brand-400 transition">SoliTech</a>.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
