"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Sun,
  Truck,
  Users,
  Wallet,
  X,
  Globe,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useBusiness, formatMinor } from "@/lib/hooks/useBusiness";

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badgeKey?: "lowStock" | "overdue";
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Dashboard",
    items: [
      { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Sell",
    items: [
      { name: "Sales", href: "/sales", icon: ShoppingCart },
      { name: "Invoices", href: "/invoices", icon: FileText, badgeKey: "overdue" },
      { name: "Customers", href: "/customers", icon: Users },
    ],
  },
  {
    label: "Stock",
    items: [
      { name: "Inventory", href: "/inventory", icon: Package, badgeKey: "lowStock" },
      { name: "Purchases", href: "/purchases", icon: ShoppingBag },
      { name: "Suppliers", href: "/suppliers", icon: Truck },
    ],
  },
  {
    label: "Money",
    items: [
      { name: "Expenses", href: "/expenses", icon: Receipt },
      { name: "Cash Flow", href: "/cashflow", icon: Wallet },
      { name: "Reports", href: "/reports", icon: BarChart3 },
    ],
  },
];

const MOBILE_TABS: { name: string; href: string; icon: LucideIcon }[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Stock", href: "/inventory", icon: Package },
  { name: "Invoices", href: "/invoices", icon: FileText },
];

interface SearchResult {
  kind: string;
  label: string;
  sub?: string;
  href: string;
}

interface AlertItem {
  label: string;
  sub: string;
  href: string;
  tone: "amber" | "rose";
}


function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-lg shadow-brand-500/20">
        <img
          src="/bizpilot-mark.svg"
          alt="BizPilot"
          className="h-full w-full object-contain"
        />
      </span>

      {!compact && (
        <span className="leading-tight">
          <span className="block text-lg font-bold tracking-tight text-white">
            Biz<span className="text-brand-500">Pilot</span>
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Project Meca
          </span>
        </span>
      )}
    </span>
  );
}


export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { business, userEmail, loading: businessLoading, error: businessError } = useBusiness();

  // Signed-in users without a workspace belong in onboarding, not on a
  // dead app page (only the dashboard used to redirect them).
  useEffect(() => {
    if (!businessLoading && businessError === "No business workspace found.") {
      router.replace("/onboarding");
    }
  }, [businessLoading, businessError, router]);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [badges, setBadges] = useState<{ lowStock: number; overdue: number }>({ lowStock: 0, overdue: 0 });
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const alertsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  /* ---------- theme ---------- */
  useEffect(() => {
    const stored = window.localStorage.getItem("bp-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = stored ? stored === "dark" : prefersDark;
    setDark(initial);
    document.documentElement.classList.toggle("dark", initial);
    const savedCollapsed = window.localStorage.getItem("bp-sidebar-collapsed");
    if (savedCollapsed === "1") setCollapsed(true);
  }, []);

  const toggleDark = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("bp-theme", next ? "dark" : "light");
      return next;
    });
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      window.localStorage.setItem("bp-sidebar-collapsed", prev ? "0" : "1");
      return !prev;
    });
  }, []);

  /* ---------- close drawer on navigation / Escape ---------- */
  useEffect(() => {
    setDrawerOpen(false);
    setAlertsOpen(false);
    setProfileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  /* ---------- click outside for panels ---------- */
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (alertsRef.current && !alertsRef.current.contains(event.target as Node)) setAlertsOpen(false);
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setProfileOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  /* ---------- ⌘K focuses search ---------- */
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ---------- badges + notification items ---------- */
  useEffect(() => {
    if (!business) return;
    let cancelled = false;
    async function loadAlerts() {
      const supabase = createClient();
      const [{ data: products }, { data: invoices }] = await Promise.all([
        supabase
          .from("products")
          .select("name, quantity_on_hand, reorder_level, unit")
          .eq("business_id", business!.id)
          .eq("is_active", true)
          .limit(200),
        supabase
          .from("invoices")
          .select("invoice_number, due_at, total_minor, amount_paid_minor, currency, status")
          .eq("business_id", business!.id)
          .neq("status", "void")
          .order("due_at", { ascending: true })
          .limit(200),
      ]);
      if (cancelled) return;
      const low = (products ?? []).filter(
        (p) => Number(p.quantity_on_hand) <= Number(p.reorder_level)
      );
      const today = new Date().toISOString().slice(0, 10);
      const overdue = (invoices ?? []).filter(
        (i) => i.due_at && i.due_at.slice(0, 10) < today && Number(i.total_minor) > Number(i.amount_paid_minor)
      );
      setBadges({ lowStock: low.length, overdue: overdue.length });
      const items: AlertItem[] = [
        ...overdue.slice(0, 4).map((i) => ({
          label: `Invoice ${i.invoice_number} is overdue`,
          sub: `${formatMinor(Number(i.total_minor) - Number(i.amount_paid_minor), i.currency)} outstanding · due ${i.due_at?.slice(0, 10) ?? ""}`,
          href: "/invoices",
          tone: "rose" as const,
        })),
        ...low.slice(0, 4).map((p) => ({
          label: `${p.name} is low on stock`,
          sub: `${p.quantity_on_hand} ${p.unit} left (reorder at ${p.reorder_level})`,
          href: "/inventory",
          tone: "amber" as const,
        })),
      ];
      setAlerts(items);
    }
    void loadAlerts();
    return () => {
      cancelled = true;
    };
  }, [business]);

  /* ---------- global search ---------- */
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2 || !business) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const supabase = createClient();
      const pattern = `%${term}%`;
      const [{ data: products }, { data: customers }, { data: invoices }] = await Promise.all([
        supabase.from("products").select("id, name, sku").eq("business_id", business.id).ilike("name", pattern).limit(5),
        supabase.from("customers").select("id, name").eq("business_id", business.id).ilike("name", pattern).limit(5),
        supabase.from("invoices").select("id, invoice_number, currency, total_minor").eq("business_id", business.id).ilike("invoice_number", pattern).limit(5),
      ]);
      if (cancelled) return;
      setResults([
        ...(products ?? []).map((p) => ({ kind: "Product", label: p.name, sub: p.sku ?? undefined, href: "/inventory" })),
        ...(customers ?? []).map((c) => ({ kind: "Customer", label: c.name, href: "/customers" })),
        ...(invoices ?? []).map((i) => ({
          kind: "Invoice",
          label: i.invoice_number,
          sub: formatMinor(Number(i.total_minor), i.currency),
          href: "/invoices",
        })),
      ]);
      setSearchOpen(true);
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, business]);

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signOut().catch((err) => ({
      error: err as Error,
    }));
    if (error) {
      setSigningOut(false);
      return;
    }
    // Drop cached pages/assets so the next user on this device cannot be
    // served the previous user's app shell from Cache Storage.
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("bizpilot-"))
          .map((key) => caches.delete(key))
      ).catch(() => undefined);
    }
    router.push("/login");
    router.refresh();
  }

  const isActive = (href: string) =>
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname.startsWith(href);
  const alertCount = badges.lowStock + badges.overdue;

  function navLink(item: NavItem, expanded: boolean) {
    const active = isActive(item.href);
    const Icon = item.icon;
    const badge = item.badgeKey ? badges[item.badgeKey] : 0;
    return (
      <Link
        key={item.name}
        href={item.href}
        aria-current={active ? "page" : undefined}
        title={expanded ? undefined : item.name}
        className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
          active
            ? "bg-brand-500 text-white shadow-lg shadow-brand-500/25"
            : "text-slate-300 hover:bg-white/10 hover:text-white"
        } ${expanded ? "" : "justify-center px-0"}`}
      >
        <Icon size={19} className="shrink-0" aria-hidden />
        {expanded && <span className="flex-1 truncate">{item.name}</span>}
        {badge > 0 && (
          <span
            className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
              active ? "bg-white text-brand-700" : "bg-rose-500 text-white"
            } ${expanded ? "" : "absolute right-1.5 top-1.5"}`}
          >
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </Link>
    );
  }

  function drawerNav() {
    return (
      <nav className="space-y-5" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
              {group.label}
            </p>
            <div className="space-y-1">{group.items.map((item) => navLink(item, true))}</div>
          </div>
        ))}
        <div className="space-y-1 border-t border-white/10 pt-4">
          {navLink({ name: "Settings", href: "/settings", icon: Settings }, true)}
        </div>
      </nav>
    );
  }

  const initials = (business?.name || userEmail || "B")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "B";

  return (
    <div className="min-h-screen">
      {/* ---------- Desktop sidebar ---------- */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col bg-navy-900 text-white transition-all duration-300 lg:flex ${
          collapsed ? "w-[76px]" : "w-[264px]"
        }`}
      >
        <div
          className={`shrink-0 border-b border-white/10 ${
            collapsed
              ? "flex flex-col items-center justify-center gap-0.5 px-2 py-2"
              : "flex h-16 items-center justify-between px-5"
          }`}
        >
          <Logo compact={collapsed} />
          {collapsed ? (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronRight size={16} aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft size={18} aria-hidden />
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
          {collapsed ? (
            <div className="space-y-1">
              {NAV_GROUPS.flatMap((g) => g.items).map((item) => navLink(item, false))}
              <div className="pt-2">{navLink({ name: "Settings", href: "/settings", icon: Settings }, false)}</div>
            </div>
          ) : (
            <>
              <div className="mt-6 space-y-6">
                {NAV_GROUPS.map((group) => (
                  <div key={group.label}>
                    <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
                      {group.label}
                    </p>
                    <div className="space-y-1">{group.items.map((item) => navLink(item, true))}</div>
                  </div>
                ))}
              </div>
              <div className="mt-6 border-t border-white/10 pt-4">
                {navLink({ name: "Settings", href: "/settings", icon: Settings }, true)}
              </div>
            </>
          )}
        </div>

        {collapsed ? (
          <div className="shrink-0 border-t border-white/10 p-3">
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex w-full items-center justify-center rounded-xl p-2.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronRight size={18} aria-hidden />
            </button>
          </div>
        ) : (
          <div className="shrink-0 border-t border-white/10 p-4">
            <div className="mb-3 flex items-center gap-3 px-1">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
                {initials}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-semibold">{business?.name ?? "My business"}</span>
                <span className="block truncate text-xs text-slate-400">{business?.base_currency ?? ""}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
            >
              <LogOut size={18} aria-hidden />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        )}
      </aside>

      {/* ---------- Mobile drawer ---------- */}
      {drawerOpen && (
        <>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 z-[55] bg-navy-950/60 backdrop-blur-[2px] lg:hidden"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-[60] flex w-[min(20rem,88vw)] flex-col overflow-y-auto bg-navy-900 p-5 text-white shadow-2xl lg:hidden">
            <div className="mb-7 flex items-center justify-between">
              <Logo />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 text-slate-300 hover:bg-white/10"
              >
                <X size={22} aria-hidden />
              </button>
            </div>
            {drawerNav()}
            <div className="mt-6 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                <LogOut size={19} aria-hidden />
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </aside>
        </>
      )}

      {/* ---------- Content column ---------- */}
      <div className={`transition-all duration-300 ${collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]"}`}>
        {/* Topbar */}
        <header className="bp-no-print sticky top-0 z-30 border-b border-slate-200/80 bg-canvas/85 backdrop-blur-xl dark:border-white/10 dark:bg-navy-950/80">
          <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="rounded-xl p-2.5 text-navy-900 hover:bg-slate-200/70 dark:text-white dark:hover:bg-white/10 lg:hidden"
            >
              <Menu size={22} aria-hidden />
            </button>
            <Link href="/dashboard" className="lg:hidden shrink-0" aria-label="BizPilot home">
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm">
                <img
                  src="/bizpilot-mark.svg"
                  alt="BizPilot"
                  className="h-full w-full object-contain"
                />
              </span>
            </Link>
            <div className="min-w-0 lg:hidden">
              <p className="truncate text-sm font-bold text-navy-900 dark:text-white">{business?.name ?? "BizPilot"}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{business?.base_currency ?? ""}</p>
            </div>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              aria-expanded={mobileSearchOpen}
              className="ml-auto rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10 md:hidden"
            >
              <Search size={20} aria-hidden />
            </button>

            {/* Global search (desktop) */}
            <div className="relative mx-auto hidden w-full max-w-md md:block">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                type="search"
                placeholder="Search products, customers, invoices…"
                aria-label="Search BizPilot"
                className="h-11 w-full rounded-full border border-slate-300 bg-white pl-11 pr-14 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 dark:border-white/15 dark:bg-navy-800 dark:text-white"
              />
              <kbd className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 dark:border-white/15 dark:bg-white/5">
                ⌘K
              </kbd>
              {searchOpen && query.trim().length >= 2 && (
                <div className="bp-card absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto p-2">
                  {results.length === 0 ? (
                    <p className="px-3 py-4 text-xs sm:text-xs sm:text-sm text-slate-500">No matches for “{query.trim()}”.</p>
                  ) : (
                    results.map((r, i) => (
                      <Link
                        key={`${r.kind}-${r.label}-${i}`}
                        href={r.href}
                        className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{r.label}</span>
                          {r.sub && <span className="block truncate text-xs text-slate-400">{r.sub}</span>}
                        </span>
                        <span className="bp-chip shrink-0 bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300">{r.kind}</span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="ml-auto flex items-center gap-1.5 sm:gap-2 md:ml-0">
              <button
                type="button"
                onClick={toggleDark}
                aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10"
              >
                {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
              </button>

              <div className="relative" ref={alertsRef}>
                <button
                  type="button"
                  onClick={() => {
                    setAlertsOpen((v) => !v);
                    setProfileOpen(false);
                  }}
                  aria-label={`Notifications${alertCount ? `, ${alertCount} need attention` : ""}`}
                  aria-expanded={alertsOpen}
                  className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  <Bell size={20} aria-hidden />
                  {alertCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {alertCount > 99 ? "99+" : alertCount}
                    </span>
                  )}
                </button>
                {alertsOpen && (
                  <div className="bp-card absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] p-2">
                    <p className="px-3 pb-1 pt-2 text-sm font-bold text-navy-900 dark:text-white">Needs attention</p>
                    {alerts.length === 0 ? (
                      <p className="px-3 py-4 text-xs sm:text-xs sm:text-sm text-slate-500">All clear — no overdue invoices or low stock right now.</p>
                    ) : (
                      alerts.map((a, i) => (
                        <Link
                          key={i}
                          href={a.href}
                          className="flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5"
                        >
                          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${a.tone === "rose" ? "bg-rose-500" : "bg-amber-500"}`} />
                          <span className="min-w-0">
                            <span className="block text-sm text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{a.label}</span>
                            <span className="block text-xs text-slate-400">{a.sub}</span>
                          </span>
                        </Link>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((v) => !v);
                    setAlertsOpen(false);
                  }}
                  aria-label="Account menu"
                  aria-expanded={profileOpen}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white transition hover:bg-navy-800 dark:bg-brand-500"
                >
                  {initials}
                </button>
                {profileOpen && (
                  <div className="bp-card absolute right-0 top-full z-50 mt-2 w-60 p-2">
                    <div className="px-3 py-2.5">
                      <p className="truncate text-sm font-bold text-navy-900 dark:text-white">{business?.name ?? "My business"}</p>
                      <p className="truncate text-xs text-slate-400">{userEmail}</p>
                      {business && <p className="mt-0.5 text-xs text-slate-400">Base currency: {business.base_currency}</p>}
                    </div>
                    <Link href="/settings" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5">
                      <Settings size={17} aria-hidden /> Settings
                    </Link>
                    <Link
                      href="/"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                    >
                      <Globe size={17} aria-hidden />
                      Visit Website
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-500/10"
                    >
                      <LogOut size={17} aria-hidden /> {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          {mobileSearchOpen && (
            <div className="relative mx-auto w-full max-w-7xl px-4 pb-3 sm:px-6 md:hidden">
              <Search size={18} className="pointer-events-none absolute left-7 top-1/2 -translate-y-[calc(50%+6px)] text-slate-400" aria-hidden />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search products, customers, invoices…"
                aria-label="Search BizPilot"
                className="h-11 w-full rounded-full border border-slate-300 bg-white pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 dark:border-white/15 dark:bg-navy-800 dark:text-white"
              />
              {searchOpen && query.trim().length >= 2 && (
                <div className="bp-card absolute inset-x-4 top-full z-50 mt-1 max-h-96 overflow-y-auto p-2 sm:inset-x-6">
                  {results.length === 0 ? (
                    <p className="px-3 py-4 text-xs sm:text-xs sm:text-sm text-slate-500">No matches for “{query.trim()}”.</p>
                  ) : (
                    results.map((r, i) => (
                      <Link
                        key={`m-${r.kind}-${r.label}-${i}`}
                        href={r.href}
                        className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{r.label}</span>
                          {r.sub && <span className="block truncate text-xs text-slate-400">{r.sub}</span>}
                        </span>
                        <span className="bp-chip shrink-0 bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300">{r.kind}</span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
          {children}
          <footer className="bp-no-print mt-12 border-t border-slate-200 pt-5 text-xs text-slate-400 dark:border-white/10 dark:text-slate-500">
            BizPilot · Simple tools. Smarter businesses. · Powered by SoliTech.
          </footer>
        </main>
      </div>

      {/* ---------- Mobile bottom navigation ---------- */}
      <nav
        aria-label="Primary"
        className="bp-no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-safe shadow-[0_-8px_30px_rgb(11_23_48/0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-navy-900/95 lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-end px-2">
          {MOBILE_TABS.slice(0, 2).map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${active ? "text-brand-600 dark:text-brand-500" : "text-slate-500 dark:text-slate-400"}`}
              >
                <Icon size={21} aria-hidden />
                {tab.name}
              </Link>
            );
          })}
          <div className="flex flex-col items-center">
            <Link
              href="/sales"
              aria-label="Record a sale"
              className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-white shadow-xl shadow-brand-500/40 transition active:scale-95"
            >
              <Plus size={26} strokeWidth={2.5} aria-hidden />
            </Link>
            <span className="pb-1.5 pt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Sale</span>
          </div>
          {MOBILE_TABS.slice(2).map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${active ? "text-brand-600 dark:text-brand-500" : "text-slate-500 dark:text-slate-400"}`}
              >
                <Icon size={21} aria-hidden />
                {tab.name}
                {tab.href === "/invoices" && badges.overdue > 0 && (
                  <span className="absolute right-[calc(50%-18px)] top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                    {badges.overdue > 99 ? "99+" : badges.overdue}
                  </span>
                )}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="More menu"
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
          >
            <Menu size={21} aria-hidden />
            More
          </button>
        </div>
      </nav>
    </div>
  );
}
