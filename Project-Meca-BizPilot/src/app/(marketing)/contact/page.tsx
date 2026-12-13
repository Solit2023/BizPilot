"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { Mail, Phone, MessageCircle, CheckCircle2, Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import { notify, notifyError, notifySuccess } from "@/lib/toast";

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().optional(),
  subject: z.enum(["sales", "support", "partnership", "press", "other"], {
    required_error: "Please select a subject",
  }),
  message: z.string().min(20, "Message must be at least 20 characters"),
  honeypot: z.string().optional(),
});

type ContactFormData = z.infer<typeof contactSchema>;

const subjectOptions = [
  { value: "sales", label: "Sales / Pricing" },
  { value: "support", label: "Technical Support" },
  { value: "partnership", label: "Partnership / Integration" },
  { value: "press", label: "Press / Media" },
  { value: "other", label: "Other" },
];

export default function ContactPage() {
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: { honeypot: "" },
  });

  async function onSubmit(data: ContactFormData) {
    if (data.honeypot) {
      setSubmitStatus("success");
      reset();
      return;
    }

    setSubmitting(true);
    setSubmitStatus("idle");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to send message");
      }

      notifySuccess("Message sent! We'll get back to you within 24 hours.");
      setSubmitStatus("success");
      reset();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setSubmitStatus("error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* Back button */}
      <div className="bg-white dark:bg-navy-950 border-b border-slate-200 dark:border-white/10 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition-colors">
          <ArrowLeft size={16} aria-hidden />
          Back to home
        </Link>
      </div>

      {/* Hero */}
      <section className="relative bg-gradient-to-b from-slate-50 to-white dark:from-navy-950 dark:to-navy-900 pt-24 pb-16 sm:pt-32 sm:pb-24">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_10%_0%,rgb(16_185_129/0.15),transparent),radial-gradient(50rem_30rem_at_90%_100%,rgb(37_99_235/0.1),transparent)]" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-5xl">
              Get in touch
            </h1>
            <p className="mt-6 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-7">
              Have questions? Want to partner? Need support? We&rsquo;d love to hear from you.
              Fill out the form and we&rsquo;ll respond within 24 hours.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="py-20 bg-white dark:bg-navy-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mx-auto">
            {submitStatus === "success" ? (
              <div className="bp-card p-8 text-center" role="status">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 mb-4">
                  <CheckCircle2 size={32} aria-hidden />
                </div>
                <h2 className="text-2xl font-bold text-navy-900 dark:text-white mb-2">Message sent!</h2>
                <p className="text-slate-600 dark:text-slate-300 mb-6">
                  Thanks for reaching out. We&rsquo;ll get back to you within 24 hours.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitStatus("idle")}
                  className="bp-btn-primary"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="bp-card p-6 sm:p-8 space-y-6" noValidate>
                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="name" className="bp-label">
                      Full name <span className="text-red-500" aria-hidden>*</span>
                    </label>
                    <input
                      id="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Jane Mwangi"
                      {...register("name")}
                      className="bp-input"
                      aria-invalid={errors.name ? "true" : "false"}
                      aria-describedby={errors.name ? "name-error" : undefined}
                    />
                    {errors.name && (
                      <p id="name-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                        {errors.name.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="email" className="bp-label">
                      Email address <span className="text-red-500" aria-hidden>*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="jane@shop.co.ke"
                      {...register("email")}
                      className="bp-input"
                      aria-invalid={errors.email ? "true" : "false"}
                      aria-describedby={errors.email ? "email-error" : undefined}
                    />
                    {errors.email && (
                      <p id="email-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="phone" className="bp-label">
                    Phone number (optional)
                  </label>
                  <div className="relative">
                    <input
                      id="phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="+254 7XX XXX XXX"
                      {...register("phone")}
                      className="bp-input pl-10"
                    />
                    <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
                  </div>
                </div>

                <div>
                  <label htmlFor="subject" className="bp-label">
                    Subject <span className="text-red-500" aria-hidden>*</span>
                  </label>
                  <select
                    id="subject"
                    {...register("subject")}
                    className="bp-input"
                    aria-invalid={errors.subject ? "true" : "false"}
                    aria-describedby={errors.subject ? "subject-error" : undefined}
                  >
                    <option value="">Select a topic</option>
                    {subjectOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {errors.subject && (
                    <p id="subject-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                      {errors.subject.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="message" className="bp-label">
                    Message <span className="text-red-500" aria-hidden>*</span>
                  </label>
                  <textarea
                    id="message"
                    rows={5}
                    placeholder="Tell us how we can help..."
                    {...register("message")}
                    className="bp-input resize-y min-h-[120px]"
                    aria-invalid={errors.message ? "true" : "false"}
                    aria-describedby={errors.message ? "message-error" : undefined}
                  />
                  {errors.message && (
                    <p id="message-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                {/* Honeypot */}
                <input type="hidden" {...register("honeypot")} tabIndex={-1} autoComplete="off" />

                <button
                  type="submit"
                  disabled={submitting}
                  className="bp-btn-primary w-full py-4 text-lg"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={20} className="animate-spin mr-2" aria-hidden />
                      Sending...
                    </>
                  ) : (
                    <>
                      Send message
                      <Mail size={20} className="ml-2" aria-hidden />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                  By submitting, you agree to our{" "}
                  <a href="/privacy" className="underline hover:text-brand-600 dark:hover:text-brand-500">
                    Privacy Policy
                  </a>
                  {" and "}
                  <a href="/terms" className="underline hover:text-brand-600 dark:hover:text-brand-500">
                    Terms of Service
                  </a>
                  .
                </p>
              </form>
            )}

            {/* Contact info */}
            <div className="mt-12 grid sm:grid-cols-3 gap-6">
              {[
                { icon: Mail, title: "Email", value: "kibetsolit@gmail.com", href: "mailto:kibetsolit@gmail.com" },
                { icon: Phone, title: "Phone", value: "+254 717 5656 13", href: "tel:+254717565613" },
                { icon: MessageCircle, title: "WhatsApp", value: "Chat with us", href: "https://wa.me/254717565613" },
              ].map((item, i) => (
                <a key={i} href={item.href} className="bp-card p-6 text-center hover:border-brand-500/50 transition-colors">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 mb-3 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <item.icon size={24} aria-hidden />
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{item.title}</h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.value}</p>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}