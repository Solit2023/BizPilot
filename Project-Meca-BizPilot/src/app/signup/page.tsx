
"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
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
        window.location.assign("/onboarding");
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

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F5F7FB] px-5 py-10 sm:px-8 md:justify-end md:px-12 lg:px-20">

      {/* Signup background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/bizpilot-signup-background.webp')",
          backgroundPosition: "center center",
        }}
      />

      {/* Smooth fade from image into signup area */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#F5F7FB] md:bg-[linear-gradient(90deg,#F5F7FB_0%,rgba(245,247,251,0.08)_15%,rgba(245,247,251,0.05)_38%,rgba(245,247,251,0.72)_62%,#F5F7FB_100%)]" />

      {/* Subtle mobile overlay */}
      <div className="absolute inset-0 bg-[#F5F7FB]/20 md:hidden" />

      {/* Signup card */}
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

          <form onSubmit={handleSignup} className="mt-7 space-y-4">

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Email address
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Password
              </label>

              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Confirm password
              </label>

              <input
                type="password"
                required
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
              <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <p className="font-semibold">
                  Email registration notice
                </p>

                <p>{success}</p>

                <p>
                  Already have an account?{" "}
                  <a
                    href="/login"
                    className="font-bold text-red-800 underline"
                  >
                    Sign in here
                  </a>.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 p-4 font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:from-emerald-700 hover:to-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create account →"}
            </button>

          </form>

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
            Manage your business. Grow with confidence.
          </p>

        </div>
      </section>
    </main>
  );
}
