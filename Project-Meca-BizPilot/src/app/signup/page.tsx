
"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { Eye, EyeOff } from "lucide-react";
import { isPlanId, planById, type PlanId } from "../../lib/plans";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [planIntent, setPlanIntent] = useState<PlanId | null>(null);

  // Pricing CTAs link here with ?plan=basic|pro|toolkit. Paid billing is not
  // live yet, so this is stored as intent only (localStorage + auth metadata)
  // and never gates any feature.
  useEffect(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("plan");
      const stored = window.localStorage.getItem("bizpilot-plan-intent");
      const candidate = isPlanId(fromUrl) ? fromUrl : isPlanId(stored) ? stored : null;
      if (candidate) {
        setPlanIntent(candidate);
        window.localStorage.setItem("bizpilot-plan-intent", candidate);
      }
    } catch {
      // Storage/URL unavailable — signup still works without a plan intent.
    }
  }, []);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          ...(planIntent ? { data: { plan_intent: planIntent } } : {}),
        },
      });

      if (error) {
        const message = error.message.toLowerCase();

        if (
          message.includes("already registered") ||
          message.includes("already exists") ||
          message.includes("user already")
        ) {
          throw new Error(
            "An account with this email already exists. Please sign in instead."
          );
        }

        throw error;
      }

      if (data.session) {
        window.location.assign("/dashboard");
      } else {
        setSuccess(
          "If this email is eligible for registration, you'll receive a confirmation email. Please check your inbox."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create your account."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignup() {
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });

      if (error) throw error;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to register with Google."
      );
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F5F7FB] px-5 py-10 sm:px-8 md:justify-end md:px-12 lg:px-20">

      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/bizpilot-signup-background.webp')",
          backgroundPosition: "center center",
        }}
      />

      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#F5F7FB] md:bg-[linear-gradient(90deg,#F5F7FB_0%,rgba(245,247,251,0.08)_15%,rgba(245,247,251,0.05)_38%,rgba(245,247,251,0.72)_62%,#F5F7FB_100%)]" />

      <div className="absolute inset-0 bg-[#F5F7FB]/20 md:hidden" />

      <section className="relative z-10 w-full max-w-md">
        <div className="rounded-2xl border border-white/80 bg-white/95 p-7 shadow-2xl shadow-slate-900/10 backdrop-blur-xl sm:p-10">

          <div className="text-3xl font-bold tracking-tight text-[#0B1730]">
            Biz<span className="text-[#10B981]">Pilot</span>
          </div>

          <p className="mt-1 text-xs font-semibold tracking-[0.2em] text-gray-500">
            PROJECT MECA
          </p>

          <h1 className="mt-8 text-3xl font-bold tracking-tight text-[#0B1730]">
            Create your account
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Join BizPilot and take control of your business.
          </p>

          {planIntent && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900" role="status">
              <p>
                You selected the <strong>{planById(planIntent).name}</strong> plan. Paid plans are launching
                soon — your account is free to use today, nothing is charged, and no features are locked.
              </p>
            </div>
          )}

          <form onSubmit={handleSignup} className="mt-7 space-y-4">

            <div>
              <label htmlFor="signup-email" className="mb-2 block text-sm font-semibold text-gray-700">
                Email address
              </label>

              <input
                id="signup-email"
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label htmlFor="signup-password" className="mb-2 block text-sm font-semibold text-gray-700">
                Password
              </label>

              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 pr-12 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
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
              <label htmlFor="signup-confirm" className="mb-2 block text-sm font-semibold text-gray-700">
                Confirm password
              </label>

              <input
                id="signup-confirm"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter your password again"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <p>{error}</p>

                {error.includes("already exists") && (
                  <a
                    href="/login"
                    className="mt-2 inline-block font-bold text-red-800 underline"
                  >
                    Go to sign in →
                  </a>
                )}
              </div>
            )}

            {success && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                <p className="font-semibold">
                  Email registration notice
                </p>

                <p>{success}</p>

                <p>
                  Already have an account?{" "}
                  <a
                    href="/login"
                    className="font-bold text-emerald-800 underline"
                  >
                    Sign in here
                  </a>.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 p-4 text-sm sm:text-base font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:from-emerald-700 hover:to-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create account →"}
            </button>

          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs font-medium text-gray-400">
              OR
            </span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

            <button
              type="button"
              onClick={handleGoogleSignup}
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white p-3.5 font-semibold !text-white transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
            <svg
              viewBox="0 0 48 48"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.73 7.18l7.72 5.99c4.51-4.16 7.05-10.3 7.05-17.64Z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.91-5.81l-7.72-5.99c-2.14 1.44-4.89 2.3-8.19 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
              />
            </svg>

            Continue with Google
          </button>

          <div className="mt-7 border-t border-gray-100 pt-6 text-center">
            <p className="text-sm text-gray-500">
              Already have an account?{" "}
              <a
                href="/login"
                className="font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                Sign in here
              </a>
            </p>
          </div>

          <p className="mt-6 text-center text-xs text-gray-400">
            Manage your business. Powered by SoliTech
          </p>

        </div>
      </section>
    </main>
  );
}
