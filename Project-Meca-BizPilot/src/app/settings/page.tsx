
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Sidebar from "../../components/Sidebar";

type BusinessProfile = {
  id: string;
  name: string;
  business_type: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  country_code: string;
  base_currency: string;
};

export default function SettingsPage() {
  const supabase = createClient();
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountMessage, setAccountMessage] = useState("");
  const [accountError, setAccountError] = useState("");

  useEffect(() => {
    loadBusiness();
  }, []);

  async function loadBusiness() {
    setLoading(true);
    setError("");

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      setError("Please sign in to access business settings.");
      setLoading(false);
      return;
    }

    setAccountEmail(authData.user.email || "");

    const { data: membership, error: membershipError } = await supabase
      .from("business_members")
      .select("business_id")
      .eq("user_id", authData.user.id)
      .limit(1)
      .single();

    if (membershipError || !membership) {
      setError("Could not find your business workspace.");
      setLoading(false);
      return;
    }

    const { data, error: businessError } = await supabase
      .from("businesses")
      .select(
        "id, name, business_type, phone, email, address, country_code, base_currency"
      )
      .eq("id", membership.business_id)
      .single();

    if (businessError || !data) {
      setError("Could not load your business information.");
      setLoading(false);
      return;
    }

    setBusiness(data as BusinessProfile);
    setLoading(false);
  }

  async function saveBusiness() {
    if (!business) return;

    setSaving(true);
    setMessage("");
    setError("");

    const { error: saveError } = await supabase
      .from("businesses")
      .update({
        name: business.name.trim(),
        business_type: business.business_type?.trim() || null,
        phone: business.phone?.trim() || null,
        email: business.email?.trim() || null,
        address: business.address?.trim() || null,
        country_code: business.country_code.trim().toUpperCase(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", business.id);

    if (saveError) {
      console.error("Business profile save error:", saveError);
      setError(`Save failed: ${saveError.message}`);
    } else {
      setMessage("Business profile updated successfully.");
    }

    setSaving(false);
  }

async function changePassword() {
  setAccountMessage("");
  setAccountError("");

  if (newPassword.length < 8) {
    setAccountError("Your new password must be at least 8 characters.");
    return;
  }

  if (newPassword !== confirmPassword) {
    setAccountError("The passwords do not match.");
    return;
  }

  setAccountLoading(true);

  const { error: passwordError } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (passwordError) {
    setAccountError(passwordError.message);
  } else {
    setAccountMessage("Password updated successfully.");
    setNewPassword("");
    setConfirmPassword("");
  }

  setAccountLoading(false);
}

async function changeAccountEmail() {
  setAccountMessage("");
  setAccountError("");

  const newEmail = accountEmail.trim();

  if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    setAccountError("Please enter a valid email address.");
    return;
  }

  setAccountLoading(true);

  const { error: emailError } = await supabase.auth.updateUser({
    email: newEmail,
  });

  if (emailError) {
    setAccountError(emailError.message);
  } else {
    setAccountMessage(
      "Email change requested. Please check your new email address for a confirmation link."
    );
  }

  setAccountLoading(false);
}


async function handleSignOut() {
  setAccountError("");
  setAccountMessage("");
  setAccountLoading(true);

  const { error: signOutError } = await supabase.auth.signOut();

  if (signOutError) {
    setAccountError(signOutError.message);
    setAccountLoading(false);
    return;
  }

  window.location.assign("/login");
}


  function updateField(field: keyof BusinessProfile, value: string) {
    if (!business) return;
    setBusiness({ ...business, [field]: value });
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <p className="text-sm text-slate-500">Loading settings...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-4xl">        
        <header className="relative mb-8 rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-100 to-blue-50 p-6 pr-16 shadow-sm">
  <Sidebar />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold tracking-wider text-slate-600">
                BIZPILOT / SETTINGS
              </p>

              <h1 className="mt-2 text-3xl font-bold text-[#0B1730]">
                Business Settings
              </h1>

              <p className="mt-2 text-slate-500">
                Manage your business workspace.
              </p>
            </div>

            <Link
              href="/"
              className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-700 hover:text-white hover:shadow-md"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </header>
        {error && (
          <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {business && (
  <>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-[#0b1730]">
              Business profile
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Update your business details and contact information.
            </p>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Business name
                </label>
                <input
                  value={business.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Business type
                </label>
                <input
                  value={business.business_type || ""}
                  onChange={(e) => updateField("business_type", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Phone number
                </label>
                <input
                  value={business.phone || ""}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Business email
                </label>
                <input
                  type="email"
                  value={business.email || ""}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Business address
                </label>
                <textarea
                  rows={3}
                  value={business.address || ""}
                  onChange={(e) => updateField("address", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Country code
                </label>
                <input
                  value={business.country_code}
                  onChange={(e) => updateField("country_code", e.target.value)}
                  maxLength={2}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Base currency
                </label>
                <input
                  value={business.base_currency}
                  disabled
                  className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
                />
                <p className="mt-1 text-xs text-slate-400">
                  Currency changes will be handled separately to protect financial records.
                </p>
              </div>
            </div>

            {message && (
              <p className="mt-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                {message}
              </p>
            )}

            <div className="mt-6 flex justify-end">
              <button
                onClick={saveBusiness}
                disabled={saving || !business.name.trim() || !business.country_code.trim()}
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </section>
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-[#0b1730]">
              Account settings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage your login details and account security.
            </p>

            <div className="mt-6">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Account email
              </label>
              <input
                type="email"
                value={accountEmail}
                onChange={(e) => setAccountEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
              />
              <p className="mt-1 text-xs text-slate-400">
                This is the email address used to sign in to BizPilot.
              </p>
            </div>

            <div className="mt-8 border-t border-slate-100 pt-6">
              <h3 className="font-semibold text-[#142544]">Change password</h3>
              <p className="mt-1 text-sm text-slate-500">
                Choose a new password with at least 8 characters.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    New password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Confirm new password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {accountError && (
                <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {accountError}
                </p>
              )}

              {accountMessage && (
                <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                  {accountMessage}
                </p>
              )}

              <div className="mt-5 flex justify-end">
                <button
                  onClick={changePassword}
                  disabled={accountLoading || !newPassword || !confirmPassword}
                  className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {accountLoading ? "Updating..." : "Update password"}
                </button>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={changeAccountEmail}
                  disabled={accountLoading || !accountEmail.trim()}
                  className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {accountLoading ? "Updating..." : "Update email"}
                </button>
              </div>
            </div>
            <div className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="font-semibold text-[#142544]">Sign out</h3>
              <p className="mt-1 text-sm text-slate-500">
                Sign out of your BizPilot account on this device.
              </p>

              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleSignOut}
                  disabled={accountLoading}
                  className="rounded-lg border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  {accountLoading ? "Signing out..." : "Sign out"}
                </button>
              </div>
            </div>
          </section>
            </>
          )}
      </div>
    </main>
  );
}
