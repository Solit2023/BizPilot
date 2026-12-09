
"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      window.location.assign("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F5F7FB] px-5 py-10 sm:px-8 md:justify-end md:px-12 lg:px-20">

      {/* Full-screen background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/bizpilot-auth-background.webp')",
          backgroundPosition: "center center",
        }}
      />

      {/* Fade on both edges and behind the form */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#F5F7FB] md:bg-[linear-gradient(90deg,#F5F7FB_0%,rgba(245,247,251,0.12)_13%,rgba(245,247,251,0.05)_43%,rgba(245,247,251,0.72)_68%,#F5F7FB_100%)]" />

      {/* Additional subtle mobile readability overlay */}
      <div className="absolute inset-0 bg-[#F5F7FB]/20 md:hidden" />

      {/* Login card */}
      <section className="relative z-10 w-full max-w-md">
        <div className="rounded-2xl border border-white/80 bg-white/95 p-8 shadow-2xl shadow-slate-900/10 backdrop-blur-xl sm:p-10">

          <div className="text-3xl font-bold text-[#0B1730]">
            Biz<span className="text-[#10B981]">Pilot</span>
          </div>

          <p className="mt-1 text-xs font-semibold tracking-[0.2em] text-gray-500">
            PROJECT MECA
          </p>

          <h1 className="mt-9 text-3xl font-bold text-[#0B1730]">
            Welcome back
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Sign in to manage your business.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-gray-200 bg-white p-3.5 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="w-full rounded-xl border border-gray-200 bg-white p-3.5 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#10B981] p-3.5 font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-gray-500">
            New to BizPilot?{" "}
            <a
              href="/signup"
              className="font-semibold text-emerald-600 transition hover:text-emerald-700"
            >
              Create an account
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
