"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();
    async function check() {
      // Supabase detects the recovery session from the URL automatically.
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled) return;
      setHasSession(Boolean(user));
      setChecking(false);
    }
    void check();
    // Backstop: pick up a recovery/sign-in session established after mount
    // (e.g. the confirm route exchanging the code in this tab).
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setHasSession(true);
        setChecking(false);
      }
    });
    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSignIn() {
    // End the recovery session so /login is reachable (middleware sends
    // signed-in users away from auth pages).
    const supabase = createClient();
    await supabase.auth.signOut().catch(() => undefined);
    window.location.assign("/login");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Your new password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update your password. Please try the reset link again.");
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
          Choose a new password
        </h1>

        {done ? (
          <div className="mt-7 space-y-5">
            <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950 dark:text-emerald-200">
              Your password has been updated. You can now sign in with it.
            </div>
            <button type="button" onClick={handleSignIn} className="bp-btn-primary w-full">Go to sign in</button>
          </div>
        ) : checking ? (
          <div className="mt-7 space-y-3" role="status" aria-label="Checking reset link">
            <div className="bp-skeleton h-4 w-2/3" />
            <div className="bp-skeleton h-12 w-full" />
            <div className="bp-skeleton h-12 w-full" />
          </div>
        ) : !hasSession ? (
          <div className="mt-7 space-y-5">
            <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950 dark:text-amber-200">
              This reset link is invalid or has expired. Request a new one and open the most recent email.
            </div>
            <Link href="/forgot-password" className="bp-btn-primary w-full">Request a new reset link</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="reset-password" className="bp-label">New password</label>
              <div className="relative">
                <input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="bp-input pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={19} aria-hidden /> : <Eye size={19} aria-hidden />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="reset-confirm" className="bp-label">Confirm new password</label>
              <input
                id="reset-confirm"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter it again"
                className="bp-input"
              />
            </div>
            {error && (
              <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950 dark:text-red-200">
                {error}
              </div>
            )}
            <button type="submit" disabled={loading} className="bp-btn-primary w-full">
              {loading ? "Updating…" : "Update password"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
