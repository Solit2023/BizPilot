"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          // Route through the server-side confirm handler so the recovery
          // link works on any device (no PKCE verifier required). Requires
          // the Supabase recovery email template to link to
          // /auth/confirm?token_hash={{ .TokenHash }}&type=recovery —
          // see src/app/auth/confirm/route.ts.
          redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
        }
      );
      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-navy-900 px-5 py-10">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60rem_40rem_at_20%_10%,rgb(16_185_129/0.25),transparent),radial-gradient(50rem_32rem_at_85%_90%,rgb(37_99_235/0.18),transparent)]" />
      <section className="bp-card relative z-10 w-full max-w-md p-7 sm:p-10">
        <div className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white">
          Biz<span className="text-brand-500">Pilot</span>
        </div>
        <p className="mt-1 text-xs font-semibold tracking-[0.2em] text-slate-400">PROJECT MECA</p>
        <h1 className="mt-8 text-2xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-3xl">
          Reset your password
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          Enter the email you signed up with and we will send you a link to choose a new password.
        </p>

        {sent ? (
          <div role="status" className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950 dark:text-emerald-200">
            If an account exists for <span className="font-semibold">{email.trim()}</span>, a password reset
            email is on its way. Check your inbox (and spam folder) and follow the link within the time it
            remains valid.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="forgot-email" className="bp-label">Email address</label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="bp-input"
              />
            </div>
            {error && (
              <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950 dark:text-red-200">
                {error}
              </div>
            )}
            <button type="submit" disabled={loading} className="bp-btn-primary w-full">
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}

        <p className="mt-7 border-t border-slate-100 pt-6 text-center text-xs sm:text-xs sm:text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
          Remembered it?{" "}
          <Link href="/login" className="font-bold text-brand-600 hover:underline dark:text-brand-500">
            Back to sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
