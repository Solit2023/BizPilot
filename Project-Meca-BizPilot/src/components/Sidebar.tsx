
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "../lib/supabase/client";
import {
  Menu,
  X,
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Package,
  Users,
  FileText,
  BarChart3,
  Wallet,
  Settings,
  Truck,
  LogOut,
  ShoppingBag,
} from "lucide-react";

const navItems = [
  { name: "Overview", href: "/", icon: LayoutDashboard },
  { name: "Sales", href: "/sales", icon: ShoppingCart },
  { name: "Expenses", href: "/expenses", icon: Receipt },
  { name: "Inventory", href: "/inventory", icon: Package },
  { name: "Customers", href: "/customers", icon: Users },
  { name: "Invoices", href: "/invoices", icon: FileText },
  { name: "Suppliers", href: "/suppliers", icon: Truck },
  { name: "Purchases", href: "/purchases", icon: ShoppingBag },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Cash Flow", href: "/cashflow", icon: Wallet },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar({
  dashboard = false,
}: {
  dashboard?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={isOpen}
        className={`fixed right-5 top-4 z-[70] rounded-lg border border-slate-200 bg-white p-2 text-[#0b1730] shadow-sm transition hover:bg-slate-100 ${
          dashboard
            ? "right-4 top-3 md:absolute md:right-0.5 md:top-1"
            : "right-7 top-6.5"
        }`}
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[55] bg-black/40"
          />

          <aside className="fixed inset-y-0 left-0 z-[60] flex w-[min(18rem,85vw)] flex-col overflow-y-auto bg-[#0b1730] p-5 pt-6 text-white shadow-xl">
            <div className="mb-8">
              <h2 className="text-2xl font-bold tracking-wide">BizPilot</h2>
              <p className="mt-1 text-xs text-slate-400">
                Simple tools. Smarter businesses.
              </p>
            </div>

            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Workspace
            </p>

            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon size={19} />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-6 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                <LogOut size={19} />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
