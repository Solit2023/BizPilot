"use client";

import { useState } from "react";

export default function StoryForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("Retail shop");
  const [phone, setPhone] = useState("");
  const [story, setStory] = useState("");
  const [outcome, setOutcome] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!consent) {
      setError("Please tick the permission box so we know we may contact you about publishing your story.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          businessName: businessName || undefined,
          businessType,
          phone: phone || undefined,
          story,
          outcome: outcome || undefined,
          consent: true,
          honeypot,
        }),
      });
      const data = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) {
        throw new Error(data?.message || "We could not send your story. Please try again.");
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not send your story. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="bp-card p-8 text-center" role="status">
        <h3 className="text-lg font-bold text-navy-900 dark:text-white">Thank you — story received</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
          We only publish verified stories with permission, so we will read yours carefully and reply by
          email before anything appears on this page.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bp-card p-6 sm:p-8" aria-label="Share your BizPilot story" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="story-name" className="bp-label">Your name *</label>
          <input id="story-name" className="bp-input" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" placeholder="e.g. Mary Achieng" />
        </div>
        <div>
          <label htmlFor="story-email" className="bp-label">Email *</label>
          <input id="story-email" type="email" className="bp-input" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="story-business" className="bp-label">Business name</label>
          <input id="story-business" className="bp-input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Achieng Stores" />
        </div>
        <div>
          <label htmlFor="story-type" className="bp-label">Business type</label>
          <select id="story-type" className="bp-input" value={businessType} onChange={(e) => setBusinessType(e.target.value)}>
            <option>Retail shop</option>
            <option>Wholesale</option>
            <option>Fashion</option>
            <option>Electronics</option>
            <option>Online business</option>
            <option>Other</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="story-phone" className="bp-label">Phone (optional)</label>
          <input id="story-phone" type="tel" className="bp-input" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="07xx xxx xxx" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="story-text" className="bp-label">Your story *</label>
          <textarea
            id="story-text"
            className="bp-input min-h-36"
            value={story}
            onChange={(e) => setStory(e.target.value)}
            required
            minLength={30}
            maxLength={4000}
            placeholder="What was difficult before BizPilot? What do you use it for now — sales, stock, invoices, reports?"
          />
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">At least 30 characters. Plain words beat polished ones.</p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="story-outcome" className="bp-label">Outcomes you noticed (optional)</label>
          <textarea
            id="story-outcome"
            className="bp-input min-h-24"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            maxLength={1000}
            placeholder="e.g. I check low stock every morning before ordering. No figures required — we verify anything we publish."
          />
        </div>
      </div>

      {/* Honeypot — hidden from people, catches bots */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="story-company">Company</label>
        <input id="story-company" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      <label className="mt-5 flex cursor-pointer items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-emerald-600"
          required
        />
        <span>
          I give BizPilot permission to contact me about publishing my story, and confirm the details are accurate as far as I know. *
        </span>
      </label>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-200" role="alert">
          {error}
        </p>
      )}

      <button type="submit" disabled={loading} className="bp-btn-primary mt-6 w-full sm:w-auto">
        {loading ? "Sending…" : "Send my story"}
      </button>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        We reply by email before publishing anything. Nothing is posted automatically.
      </p>
    </form>
  );
}
