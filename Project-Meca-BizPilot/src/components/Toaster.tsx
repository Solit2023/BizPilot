"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import type { ConfirmDetail, ToastDetail } from "@/lib/toast";

export default function Toaster() {
  const [toasts, setToasts] = useState<ToastDetail[]>([]);
  const [confirm, setConfirm] = useState<ConfirmDetail | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onToast(event: Event) {
      const detail = (event as CustomEvent<ToastDetail>).detail;
      setToasts((prev) => [...prev.slice(-3), detail]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== detail.id));
      }, 4200);
    }
    function onConfirm(event: Event) {
      const detail = (event as CustomEvent<ConfirmDetail>).detail;
      // Never drop a pending confirm unresolved: a superseded caller's
      // promise would otherwise hang forever.
      setConfirm((prev) => {
        prev?.resolve(false);
        return detail;
      });
    }
    window.addEventListener("bp-toast", onToast);
    window.addEventListener("bp-confirm", onConfirm);
    return () => {
      window.removeEventListener("bp-toast", onToast);
      window.removeEventListener("bp-confirm", onConfirm);
    };
  }, []);

  useEffect(() => {
    if (confirm) cancelRef.current?.focus();
  }, [confirm]);

  const closeConfirm = useCallback(
    (value: boolean) => {
      confirm?.resolve(value);
      setConfirm(null);
    },
    [confirm]
  );

  useEffect(() => {
    if (!confirm) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeConfirm(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirm, closeConfirm]);

  return (
    <>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[120] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:px-6"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`bp-toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 shadow-xl ${
              toast.kind === "error"
                ? "border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-950 dark:text-red-200"
                : toast.kind === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950 dark:text-emerald-100"
                  : "border-slate-200 bg-white text-slate-800 dark:border-white/15 dark:bg-navy-800 dark:text-slate-100"
            }`}
          >
            {toast.kind === "error" ? (
              <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
            ) : toast.kind === "success" ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden />
            ) : (
              <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
            )}
            <p className="flex-1 text-sm font-medium leading-5">{toast.message}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="shrink-0 rounded-lg p-1 hover:bg-black/5"
            >
              <X size={16} aria-hidden />
            </button>
          </div>
        ))}
      </div>

      {confirm && (
        <div className="fixed inset-0 z-[130] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <button
            type="button"
            aria-label="Cancel"
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-[2px]"
            onClick={() => closeConfirm(false)}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="bp-confirm-title"
            aria-describedby="bp-confirm-message"
            className="bp-toast-in relative w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-navy-800 sm:rounded-3xl"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <AlertTriangle size={20} aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 id="bp-confirm-title" className="text-lg font-bold text-navy-900 dark:text-white">
                  {confirm.title}
                </h2>
                <p id="bp-confirm-message" className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {confirm.message}
                </p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => closeConfirm(false)}
                className="bp-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => closeConfirm(true)}
                className="bp-btn-primary"
              >
                {confirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
