"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Sun, Moon, ChevronDown } from "lucide-react";

interface NavGroup {
  label: string;
  links: { href: string; label: string; hint?: string }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Product",
    links: [
      { href: "/features", label: "Features", hint: "Everything BizPilot does today" },
      { href: "/demo", label: "Interactive Demo", hint: "Try it with sample data" },
      { href: "/pricing", label: "Pricing", hint: "Toolkit, Basic & Pro" },
      { href: "/integrations", label: "Integrations", hint: "Payments, email & what's planned" },
    ],
  },
  {
    label: "Solutions",
    links: [
      { href: "/solutions/retail", label: "Retail" },
      { href: "/solutions/wholesale", label: "Wholesale" },
      { href: "/solutions/fashion", label: "Fashion" },
      { href: "/solutions/electronics", label: "Electronics" },
      { href: "/solutions/online-businesses", label: "Online Businesses" },
    ],
  },
  {
    label: "Resources",
    links: [
      { href: "/help", label: "Help Centre", hint: "Guides & troubleshooting" },
      { href: "/blog", label: "Blog", hint: "Tips for growing your shop" },
      { href: "/calculator", label: "Savings Calculator", hint: "What manual records cost you" },
      { href: "/compare", label: "Compare", hint: "BizPilot vs spreadsheets, paper & POS" },
    ],
  },
  {
    label: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/security", label: "Security & Trust" },
      { href: "/stories", label: "Customer Stories" },
    ],
  },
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
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [expandedMobileGroup, setExpandedMobileGroup] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
    setOpenGroup(null);
  }, [pathname]);

  useEffect(() => {
    if (!openGroup) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenGroup(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openGroup]);

  const linkClass =
    "flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand-600 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-brand-400";

  return (
    <header className="bp-no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-navy-950/80">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <Link href="/" className="flex items-center gap-2.5" aria-label="BizPilot home">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm">
            <img src="/bizpilot-mark.svg" alt="BizPilot" className="h-full w-full object-contain" />
          </span>
          <span className="block text-base font-bold tracking-tight text-navy-900 dark:text-white sm:text-xl">
            Biz<span className="text-brand-500">Pilot</span>
          </span>
        </Link>

        {/* Desktop navigation with dropdowns */}
        <div className="hidden items-center gap-1 md:flex">
          <Link
            href="/pricing"
            className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-500"
          >
            Pricing
          </Link>
          {NAV_GROUPS.map((group) => {
            const isOpen = openGroup === group.label;
            const groupActive = group.links.some((link) => pathname === link.href || pathname.startsWith(`${link.href}/`));
            return (
              <div
                key={group.label}
                className="relative"
                onMouseEnter={() => setOpenGroup(group.label)}
                onMouseLeave={() => setOpenGroup(null)}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onClick={() => setOpenGroup(isOpen ? null : group.label)}
                  className={`inline-flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    groupActive || isOpen
                      ? "text-brand-600 dark:text-brand-400"
                      : "text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-500"
                  }`}
                >
                  {group.label}
                  <ChevronDown size={15} aria-hidden className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="bp-card absolute left-0 top-full z-40 mt-1 w-72 p-2 shadow-xl">
                    <ul className="space-y-0.5">
                      {group.links.map((link) => (
                        <li key={link.href}>
                          <Link href={link.href} className={linkClass} onClick={() => setOpenGroup(null)}>
                            <span>
                              <span className="block">{link.label}</span>
                              {link.hint && (
                                <span className="block text-xs font-normal text-slate-400 dark:text-slate-500">{link.hint}</span>
                              )}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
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
            className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10 md:hidden"
          >
            {menuOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </button>
        </div>
      </nav>

      {/* Mobile navigation accordion */}
      {menuOpen && (
        <div
          id="mobile-menu"
          role="navigation"
          aria-label="Mobile navigation"
          className="max-h-[70vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 dark:border-white/10 dark:bg-navy-950 md:hidden"
        >
          <Link
            href="/pricing"
            className="block rounded-xl px-3 py-2.5 text-base font-semibold text-slate-800 hover:text-brand-600 dark:text-white"
          >
            Pricing
          </Link>
          <div className="mt-1 space-y-1">
            {NAV_GROUPS.map((group) => {
              const expanded = expandedMobileGroup === group.label;
              return (
                <div key={group.label} className="rounded-xl">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpandedMobileGroup(expanded ? null : group.label)}
                    className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2.5 text-base font-semibold text-slate-800 dark:text-white"
                  >
                    {group.label}
                    <ChevronDown size={17} aria-hidden className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
                  </button>
                  {expanded && (
                    <ul className="space-y-0.5 pb-2 pl-3">
                      {group.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400"
                          >
                            {link.label}
                            {link.hint && (
                              <span className="block text-xs font-normal text-slate-400 dark:text-slate-500">{link.hint}</span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-white/10">
            {signedIn ? (
              <Link href="/dashboard" className="bp-btn-primary w-full text-center">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="bp-btn-secondary block w-full text-center">
                  Sign in
                </Link>
                <Link href="/signup" className="bp-btn-primary block w-full text-center">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
