
"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function OnboardingPage() {
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("retail");
  const [countryCode, setCountryCode] = useState("KE");
  const [currency, setCurrency] = useState("KES");
  const countries = [
    { code: "KE", name: "Kenya", currency: "KES", phone: "+254" },
    { code: "UG", name: "Uganda", currency: "UGX", phone: "+256" },
    { code: "TZ", name: "Tanzania", currency: "TZS", phone: "+255" },
    { code: "RW", name: "Rwanda", currency: "RWF", phone: "+250" },
    { code: "BI", name: "Burundi", currency: "BIF", phone: "+257" },
    { code: "SS", name: "South Sudan", currency: "SSP", phone: "+211" },
    { code: "CD", name: "DR Congo", currency: "CDF", phone: "+243" },
    { code: "SO", name: "Somalia", currency: "SOS", phone: "+252" },
    { code: "ZA", name: "South Africa", currency: "ZAR", phone: "+27" },
    { code: "NG", name: "Nigeria", currency: "NGN", phone: "+234" },
    { code: "GH", name: "Ghana", currency: "GHS", phone: "+233" },
    { code: "US", name: "United States", currency: "USD", phone: "+1" },
    { code: "GB", name: "United Kingdom", currency: "GBP", phone: "+44" },
  ];
  const selectedCountry = countries.find(
    (country) => country.code === countryCode
  );
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please sign in before setting up your business.");
      }

      const { data: existingMembership, error: membershipError } =
        await supabase
          .from("business_members")
          .select("business_id")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();

      if (membershipError) throw membershipError;

      if (existingMembership) {
        window.location.assign("/dashboard");
        return;
      }

      const { error: workspaceError } = await supabase.rpc(
        "create_business_workspace",
        {
          p_name: businessName.trim(),
          p_business_type: businessType,
          p_country_code: countryCode,
          p_base_currency: currency,
          p_phone: phone.trim() || null,
        }
      );

      if (workspaceError) throw workspaceError;

      window.location.assign("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to set up your business."
      );
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F5F7FB] px-5 py-10 sm:px-8 md:justify-end md:px-12 lg:px-20">

      {/* Onboarding background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/bizpilot-onboarding-background.webp')",
          backgroundPosition: "center center",
        }}
      />

      {/* Smooth fade into the onboarding card */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/20 to-[#F5F7FB] md:bg-[linear-gradient(90deg,rgba(245,247,251,0.02)_0%,rgba(245,247,251,0.08)_38%,rgba(245,247,251,0.78)_65%,#F5F7FB_100%)]" />

      {/* Mobile readability overlay */}
      <div className="absolute inset-0 bg-[#F5F7FB]/35 md:hidden" />

      {/* Onboarding card */}
      <section className="relative z-10 w-full max-w-xl">
        <div className="rounded-2xl border border-white/80 bg-white/95 p-7 shadow-2xl shadow-slate-900/10 backdrop-blur-xl sm:p-9">

          <div className="text-3xl font-bold tracking-tight text-[#0B1730]">
            Biz<span className="text-[#10B981]">Pilot</span>
          </div>

          <p className="mt-1 text-xs font-semibold tracking-[0.2em] text-gray-500">
            PROJECT MECA
          </p>

          <h1 className="mt-8 text-3xl font-bold tracking-tight text-[#0B1730]">
            Set up your business
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Tell us a little about your business to create your workspace.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Business name
              </label>

              <input
                type="text"
                required
                maxLength={100}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Acme Retail Store"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Business type
                </label>

                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="retail">Retail</option>
                  <option value="wholesale">Wholesale</option>
                  <option value="supermarket">Supermarket</option>
                  <option value="fashion">Fashion & Clothing</option>
                  <option value="electronics">Electronics</option>
                  <option value="pharmacy">Pharmacy</option>
                  <option value="restaurant">Restaurant</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Country
                </label>                
                <select
                  value={countryCode}
                  onChange={(e) => {
                    const selected = countries.find(
                      (country) => country.code === e.target.value
                    );

                    setCountryCode(e.target.value);

                    if (selected) {
                      setCurrency(selected.currency);
                    }
                  }}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                >
                  {countries.map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Base currency
              </label>              
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="KES">KES - Kenyan Shilling</option>
              <option value="UGX">UGX - Ugandan Shilling</option>
              <option value="TZS">TZS - Tanzanian Shilling</option>
              <option value="RWF">RWF - Rwandan Franc</option>
              <option value="BIF">BIF - Burundian Franc</option>
              <option value="SSP">SSP - South Sudanese Pound</option>
              <option value="CDF">CDF - Congolese Franc</option>
              <option value="SOS">SOS - Somali Shilling</option>
              <option value="ZAR">ZAR - South African Rand</option>
              <option value="NGN">NGN - Nigerian Naira</option>
              <option value="GHS">GHS - Ghanaian Cedi</option>
              <option value="USD">USD - US Dollar</option>
              <option value="GBP">GBP - British Pound</option>
              <option value="EUR">EUR - Euro</option>
            </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Business phone number
              </label>

              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={`${selectedCountry?.phone ?? "+254"} XXX XXX XXX`}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 p-4 text-sm sm:text-base font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:from-emerald-700 hover:to-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Setting up your workspace..." : "Create my workspace →"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-400">
            You can update your business information later in Settings.
          </p>

        </div>
      </section>
    </main>
  );
}
