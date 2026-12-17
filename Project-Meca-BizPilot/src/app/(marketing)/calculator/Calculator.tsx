"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calculator as CalculatorIcon } from "lucide-react";

const money = (minor: number) =>
  new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(minor / 100);

/**
 * Savings assumptions (transparent + deliberately simple):
 * - BizPilot is assumed to remove 60% of manual record-keeping time and
 *   50% of inventory/admin tracking time, because sales, stock and expense
 *   entries update balances and reports automatically in one place.
 * - No headcount reduction is assumed; time saved is valued at the user's
 *   own hourly labour cost. Results are estimates, not promises.
 */
const RECORD_KEEPING_SAVING_RATE = 0.6;
const INVENTORY_ADMIN_SAVING_RATE = 0.5;

export default function Calculator() {
  const [employees, setEmployees] = useState("3");
  const [recordHours, setRecordHours] = useState("6");
  const [inventoryHours, setInventoryHours] = useState("4");
  const [hourlyCost, setHourlyCost] = useState("350");

  const result = useMemo(() => {
    const parse = (v: string) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? n : 0;
    };
    const weeklyRecord = parse(recordHours);
    const weeklyInventory = parse(inventoryHours);
    const costPerHourMinor = Math.round(parse(hourlyCost) * 100);
    const staff = parse(employees);

    const weeklyHoursNow = weeklyRecord + weeklyInventory;
    const weeklyHoursSaved =
      weeklyRecord * RECORD_KEEPING_SAVING_RATE + weeklyInventory * INVENTORY_ADMIN_SAVING_RATE;
    const monthlyHoursNow = weeklyHoursNow * 4.33;
    const monthlyHoursSaved = weeklyHoursSaved * 4.33;
    const monthlySavingMinor = Math.round(monthlyHoursSaved * costPerHourMinor);
    const annualSavingMinor = monthlySavingMinor * 12;

    return {
      staff,
      weeklyHoursNow,
      monthlyHoursNow,
      monthlyHoursSaved,
      monthlySavingMinor,
      annualSavingMinor,
    };
  }, [employees, recordHours, inventoryHours, hourlyCost]);

  const fields = [
    {
      id: "calc-employees",
      label: "People who handle records (incl. you)",
      hint: "How many people spend time on bookkeeping, stock checks and paperwork?",
      value: employees,
      set: setEmployees,
      min: 1,
    },
    {
      id: "calc-record-hours",
      label: "Hours per week on manual record-keeping",
      hint: "Notebooks, receipts, typing sales into a spreadsheet, chasing balances…",
      value: recordHours,
      set: setRecordHours,
      min: 0,
    },
    {
      id: "calc-inventory-hours",
      label: "Hours per week tracking inventory & admin",
      hint: "Counting stock, checking what is about to run out, supplier follow-ups.",
      value: inventoryHours,
      set: setInventoryHours,
      min: 0,
    },
    {
      id: "calc-hourly-cost",
      label: "Estimated cost per hour (KSh)",
      hint: "What an hour of staff time is worth to your business, in shillings.",
      value: hourlyCost,
      set: setHourlyCost,
      min: 0,
    },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form className="bp-card p-5 sm:p-6" onSubmit={(e) => e.preventDefault()} aria-label="Business savings calculator inputs">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy-900 dark:text-white">
          <CalculatorIcon size={19} className="text-brand-600 dark:text-brand-400" aria-hidden /> Your numbers
        </h2>
        <div className="mt-5 space-y-5">
          {fields.map((field) => (
            <div key={field.id}>
              <label htmlFor={field.id} className="bp-label">{field.label}</label>
              <input
                id={field.id}
                type="number"
                min={field.min}
                inputMode="decimal"
                className="bp-input"
                value={field.value}
                onChange={(e) => field.set(e.target.value)}
                aria-describedby={`${field.id}-hint`}
              />
              <p id={`${field.id}-hint`} className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{field.hint}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-600 dark:bg-white/5 dark:text-slate-300">
          <p className="font-semibold text-navy-900 dark:text-white">Transparent assumptions</p>
          <p className="mt-1">
            We assume BizPilot removes about 60% of manual record-keeping time and about 50% of
            inventory/admin time — because each sale, payment and expense updates stock, balances
            and reports automatically. Your mileage varies; edit the hours above to match your week.
          </p>
        </div>
      </form>

      <div className="bp-card p-5 sm:p-6" aria-live="polite" aria-label="Estimated savings">
        <h2 className="text-base font-bold text-navy-900 dark:text-white">Estimated potential savings</h2>
        <dl className="mt-5 space-y-4">
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-4 dark:border-white/5">
            <dt className="text-sm text-slate-600 dark:text-slate-300">Admin &amp; record-keeping time today</dt>
            <dd className="text-right text-lg font-bold text-navy-900 dark:text-white">
              {result.monthlyHoursNow.toFixed(0)} hrs<span className="block text-xs font-medium text-slate-500 dark:text-slate-400">per month across the team</span>
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-4 dark:border-white/5">
            <dt className="text-sm text-slate-600 dark:text-slate-300">Potential time saved with BizPilot</dt>
            <dd className="text-right text-lg font-bold text-brand-600 dark:text-brand-400">
              {result.monthlyHoursSaved.toFixed(0)} hrs<span className="block text-xs font-medium text-slate-500 dark:text-slate-400">per month (estimate)</span>
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-4 dark:border-white/5">
            <dt className="text-sm text-slate-600 dark:text-slate-300">Estimated value of saved time</dt>
            <dd className="text-right text-lg font-bold text-navy-900 dark:text-white">
              {money(result.monthlySavingMinor)}<span className="block text-xs font-medium text-slate-500 dark:text-slate-400">per month (estimate)</span>
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-sm text-slate-600 dark:text-slate-300">Annualised estimate</dt>
            <dd className="text-right text-2xl font-bold text-navy-900 dark:text-white">
              {money(result.annualSavingMinor)}<span className="block text-xs font-medium text-slate-500 dark:text-slate-400">per year (estimate)</span>
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
          These figures are estimates based on the values and assumptions above — they are not a promise
          of savings for any specific business. Actual time saved depends on how much of your record-keeping moves into BizPilot.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/pricing" className="bp-btn-primary flex-1">
            See plans from KSh 199/mo <ArrowRight size={17} className="ml-2" aria-hidden />
          </Link>
          <Link href="/demo" className="bp-btn-secondary flex-1 sm:flex-none">Try the demo first</Link>
        </div>
      </div>
    </div>
  );
}
