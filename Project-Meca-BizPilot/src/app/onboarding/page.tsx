
"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [businessType, setBusinessType] = useState("retail");
  const [country, setCountry] = useState("KE");
  const [currency, setCurrency] = useState("KES");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please sign in before registering your business.");
      }


const { data: businessId, error: createError } = await supabase.rpc(src/**/*.tsx
    "create_business_workspace",
  {
    p_name: name.trim(),
    p_business_type: businessType,
    p_country_code: country,
    p_base_currency: currency,
    p_phone: phone.trim() || null,
  }
);

console.log("Workspace creation result:", {
  businessId,
  createError,
});

if (createError) throw createError;

if (!businessId) {
  throw new Error("Business workspace was not created.");
}


      window.location.assign("/");

} catch (err: unknown) {
  const details =
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof err.message === "string"
      ? err.message
      : "An unexpected error occurred.";

  console.error("BizPilot onboarding error:", err);
  setError(details);
}
 finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F7FB] flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-sm border p-8">
        <div className="text-2xl font-bold text-[#0B1730]">
          Biz<span className="text-[#10B981]">Pilot</span>
        </div>

        <p className="text-sm text-gray-500 mt-1">PROJECT MECA</p>

        <h1 className="text-2xl font-bold mt-8 text-[#0B1730]">
          Set up your business
        </h1>

        <p className="text-sm text-gray-500 mt-2">
          Tell us a little about your business to create your workspace.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Business name
            </label>
            <input
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kim's Retail Shop"
              className="w-full border rounded-lg p-3 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Business type
            </label>
            <select
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
              className="w-full border rounded-lg p-3 bg-white"
            >
              <option value="retail">Retail shop</option>
              <option value="supermarket">Supermarket / Mini-market</option>
              <option value="boutique">Boutique / Clothing</option>
              <option value="electronics">Electronics shop</option>
              <option value="salon">Salon / Barbershop</option>
              <option value="distributor">Wholesale / Distribution</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Country
            </label>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full border rounded-lg p-3 bg-white"
            >
              <option value="KE">Kenya</option>
              <option value="US">United States</option>
              <option value="GB">United Kingdom</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Business base currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full border rounded-lg p-3 bg-white"
            >
              <option value="KES">KES — Kenyan Shilling</option>
              <option value="USD">USD — US Dollar</option>
              <option value="GBP">GBP — British Pound</option>
              <option value="EUR">EUR — Euro</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Business phone (optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+254..."
              className="w-full border rounded-lg p-3 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#10B981] hover:bg-emerald-600 text-white font-semibold rounded-lg p-3 disabled:opacity-50"
          >
            {loading ? "Creating workspace..." : "Create business workspace"}
          </button>
        </form>
      </div>
    </main>
  );
}
