
"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ShoppingCart,
  Package,
  FileText,
  TrendingUp,
  Users,
  Wallet,
  Menu,
  Bell,
  ArrowUpRight,
} from "lucide-react";

export default function DeviceShowcase() {
  const reduceMotion = useReducedMotion();

  const enter = (delay = 0) => ({
    initial: reduceMotion ? { opacity: 1 } : { opacity: 0, y: 35 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: {
      duration: reduceMotion ? 0 : 0.8,
      delay: reduceMotion ? 0 : delay,
      ease: "easeOut" as const,
    },
  });

  const floating = (duration = 5) =>
    reduceMotion
      ? {}
      : {
          animate: { y: [0, -10, 0] },
          transition: {
            duration,
            repeat: Infinity,
            ease: "easeInOut" as const,
          },
        };

  const kpis = [
    { label: "Total sales", value: "KSh 47,320", color: "text-emerald-400" },
    { label: "Expenses", value: "KSh 5,200", color: "text-blue-400" },
    { label: "Customers", value: "248", color: "text-purple-400" },
  ];

  const actions = [
    { icon: ShoppingCart, label: "New sale" },
    { icon: Package, label: "Inventory" },
    { icon: FileText, label: "Invoices" },
  ];

  return (
    <div className="relative mx-auto w-full max-w-[1050px] px-1 sm:px-4">

      {/* Showcase background */}
      <div className="absolute inset-10 rounded-full bg-emerald-500/10 blur-[90px]" />

      <div className="relative isolate h-[420px] sm:h-[540px] lg:h-[620px]">

        {/* Main desktop monitor */}
        <motion.div
          {...enter(0)}
          {...floating(7)}
          className="absolute left-1/2 top-[3%] z-10 w-[82%] -translate-x-1/2 sm:w-[72%] lg:w-[65%]"
        >
          <div className="rounded-t-xl border-[5px] border-slate-700 bg-[#071326] p-2 shadow-2xl sm:rounded-t-2xl sm:border-[8px] sm:p-3">
            <div className="flex min-h-[185px] flex-col rounded bg-[#0b1930] p-3 sm:min-h-[260px] sm:p-5 lg:min-h-[300px]">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-md bg-white">
                    <img src="/bizpilot-mark.svg" alt="" className="h-full w-full object-contain" />
                  </span>
                  <span className="text-xs font-bold text-white sm:text-sm">BizPilot</span>
                </div>
                <div className="flex gap-3 text-[8px] text-slate-400 sm:text-xs">
                  <span>Dashboard</span>
                  <span>Reports</span>
                  <span>Inventory</span>
                  <span>Settings</span>
                </div>
                <Bell size={13} className="text-slate-400" />
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div>
                  <p className="text-[9px] text-slate-400 sm:text-xs">BUSINESS OVERVIEW</p>
                  <p className="mt-1 text-sm font-bold text-white sm:text-xl">Welcome back!</p>
                </div>
                <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-[8px] text-emerald-400 sm:text-xs">
                  Business active
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {kpis.map((item) => (
                  <div key={item.label} className="rounded-lg border border-white/10 bg-[#10223e] p-2 sm:p-3">
                    <p className="text-[8px] text-slate-400 sm:text-xs">{item.label}</p>
                    <p className={`mt-2 text-[10px] font-bold sm:text-base ${item.color}`}>
                      {item.value}
                    </p>
                    <p className="mt-1 text-[7px] text-emerald-400 sm:text-[10px]">↑ Growing</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-1 gap-3">
                <div className="flex flex-1 flex-col rounded-lg border border-white/10 bg-[#10223e] p-2 sm:p-3">
                  <p className="text-[8px] text-slate-400 sm:text-xs">Sales performance</p>
                  <div className="mt-auto flex h-16 items-end justify-around gap-1 sm:h-24">
                    {[35, 55, 42, 75, 60, 90, 72, 100].map((height, i) => (
                      <motion.div
                        key={i}
                        initial={{ height: 0 }}
                        whileInView={{ height: `${height}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.3 + i * 0.08 }}
                        className="w-full rounded-t-sm bg-gradient-to-t from-emerald-600 to-emerald-400"
                      />
                    ))}
                  </div>
                </div>
                <div className="hidden w-[32%] rounded-lg border border-white/10 bg-[#10223e] p-3 sm:block">
                  <p className="text-xs text-slate-400">Recent activity</p>
                  <div className="mt-3 space-y-3">
                    {["New sale recorded", "Stock updated", "Invoice created"].map((item) => (
                      <div key={item} className="border-b border-white/5 pb-2 text-[10px] text-slate-300">
                        <span className="mr-2 text-emerald-400">●</span>{item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="mx-auto h-5 w-[28%] bg-gradient-to-b from-slate-500 to-slate-800 sm:h-8" />
          <div className="mx-auto h-2 w-[45%] rounded-b-xl bg-slate-600" />
        </motion.div>

        {/* Laptop */}
        <motion.div
          {...enter(0.2)}
          {...floating(6)}
          className="absolute bottom-[7%] left-0 z-20 w-[53%] sm:bottom-[5%] sm:left-[1%] sm:w-[48%] lg:left-[2%] lg:w-[46%]"
        >
          <div className="rounded-t-lg border-[4px] border-slate-700 bg-[#071326] p-1.5 shadow-2xl sm:border-[6px] sm:p-2">
            <div className="min-h-[115px] rounded bg-[#0c1b33] p-2 sm:min-h-[175px] sm:p-3">
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-bold text-white sm:text-xs">BizPilot</span>
                <span className="text-[7px] text-emerald-400 sm:text-[10px]">Business dashboard</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded bg-[#172d49] p-2">
                  <p className="text-[7px] text-slate-400 sm:text-[9px]">Revenue</p>
                  <p className="text-[10px] font-bold text-white sm:text-sm">KSh 124K</p>
                </div>
                <div className="rounded bg-[#172d49] p-2">
                  <p className="text-[7px] text-slate-400 sm:text-[9px]">Orders</p>
                  <p className="text-[10px] font-bold text-white sm:text-sm">1,248</p>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-around text-emerald-400">
                <TrendingUp size={14} />
                <Users size={14} />
                <Wallet size={14} />
              </div>
            </div>
          </div>
          <div className="h-2 rounded-b-lg bg-gradient-to-b from-slate-500 to-slate-800 sm:h-3" />
        </motion.div>

        {/* Tablet */}
        <motion.div
          {...enter(0.4)}
          {...floating(5)}
          className="absolute bottom-[14%] right-[2%] z-30 w-[35%] sm:right-[4%] sm:w-[32%] lg:right-[5%] lg:w-[29%]"
        >
          <div className="rounded-xl border-[4px] border-slate-700 bg-[#071326] p-1.5 shadow-2xl sm:rounded-2xl sm:border-[6px] sm:p-2">
            <div className="min-h-[165px] rounded-lg bg-[#0c1b33] p-2 sm:min-h-[230px] sm:p-3">
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-bold text-white sm:text-xs">BizPilot</span>
                <Menu size={12} className="text-slate-400" />
              </div>
              <p className="mt-3 text-[8px] text-slate-400 sm:text-xs">Stock overview</p>
              <div className="mt-2 rounded-lg bg-[#172d49] p-2">
                <p className="text-[8px] text-slate-400">Available stock</p>
                <p className="text-sm font-bold text-white sm:text-xl">1,420</p>
                <p className="text-[7px] text-emerald-400 sm:text-[10px]">Stock healthy</p>
              </div>
              <div className="mt-2 space-y-2">
                {["Products", "Sales", "Customers"].map((item) => (
                  <div key={item} className="flex justify-between rounded bg-[#172d49] p-2 text-[7px] text-slate-300 sm:text-[10px]">
                    {item}<ArrowUpRight size={11} className="text-emerald-400" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Smartphone */}
        <motion.div
          {...enter(0.6)}
          {...floating(4)}
          className="absolute bottom-[4%] right-[1%] z-40 w-[18%] sm:right-[1%] sm:w-[17%] lg:right-[1%] lg:w-[16%]"
        >
          <div className="rounded-[1rem] border-[3px] border-slate-600 bg-[#071326] p-1 shadow-2xl sm:rounded-[1.5rem] sm:border-[5px] sm:p-1.5">
            <div className="relative aspect-[9/18] overflow-hidden rounded-[0.8rem] bg-[#0c1b33] p-2 sm:rounded-[1.2rem] sm:p-3">
              <div className="mx-auto mb-3 h-1 w-7 rounded-full bg-slate-600" />
              <div className="flex items-center gap-1">
                <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-500 text-[8px] font-black text-white">B</span>
                <span className="text-[7px] font-bold text-white sm:text-[9px]">BizPilot</span>
              </div>
              <p className="mt-4 text-[7px] text-slate-400 sm:text-[9px]">Today&apos;s sales</p>
              <p className="text-[10px] font-bold text-white sm:text-sm">KSh 47,320</p>
              <div className="mt-3 space-y-2">
                {actions.map((action) => (
                  <div key={action.label} className="flex flex-col items-center gap-1 rounded bg-[#172d49] p-1.5">
                    <action.icon size={13} className="text-emerald-400" />
                    <span className="text-[6px] text-slate-300 sm:text-[8px]">{action.label}</span>
                  </div>
                ))}
              </div>
              <div className="absolute bottom-2 left-2 right-2 h-1 rounded-full bg-slate-600" />
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
