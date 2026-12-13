"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Sun, Moon } from "lucide-react";

const NAV_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle("dark");
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  try {
    window.localStorage.setItem("bp-theme", isDark ? "dark" : "light");
  } catch {
    // Storage unavailable (private mode) — theme still applies for the visit.
  }
}

export default function MarketingHeader({ signedIn }: { signedIn: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="bp-no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-navy-950/80">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8" aria-label="Main navigation">        
        <Link href="/" className="flex items-center gap-2.5" aria-label="BizPilot home">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm">
            <img
              src="/bizpilot-mark.svg"
              alt="BizPilot"
              className="h-full w-full object-contain"
            />
          </span>

          <span className="block text-base font-bold tracking-tight text-navy-900 dark:text-white sm:text-xl">
            Biz<span className="text-brand-500">Pilot</span>
          </span>
        </Link>

        <div className="hidden md:flex md:items-center md:gap-8">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-500 transition">
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <Sun size={20} className="dark:hidden" aria-hidden />
            <Moon size={20} className="hidden dark:block" aria-hidden />
          </button>

          {signedIn ? (
            <Link href="/dashboard" className="bp-btn-primary hidden sm:inline-flex">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="bp-btn-secondary hidden sm:inline-flex">
                Sign in
              </Link>
              <Link href="/signup" className="bp-btn-primary hidden sm:inline-flex">
                Get started
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="md:hidden rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10"
          >
            {menuOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div
          id="mobile-menu"
          role="navigation"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-4 dark:border-white/10 dark:bg-navy-950"
        >
          <div className="space-y-3">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="block text-base font-medium text-slate-700 hover:text-brand-600 dark:text-slate-200 dark:hover:text-brand-500">
                {link.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
              {signedIn ? (
                <Link href="/dashboard" className="bp-btn-primary w-full text-center">
                  Go to dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" className="bp-btn-secondary w-full text-center">
                    Sign in
                  </Link>
                  <Link href="/signup" className="bp-btn-primary w-full text-center">
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
