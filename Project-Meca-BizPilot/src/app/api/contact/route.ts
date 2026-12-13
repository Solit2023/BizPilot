import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(30).optional(),
  subject: z.enum(["sales", "support", "partnership", "press", "other"]),
  message: z.string().trim().min(20).max(5000),
  honeypot: z.string().max(100).optional(),
});

// Simple in-memory rate limiter (5 requests per minute per IP).
// NOTE: per-instance on serverless — resets on cold start. Replace with a
// shared store (e.g. Upstash) if abuse becomes a problem.
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    if (rateLimitMap.size > 1000) rateLimitMap.clear();
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }

  if (record.count >= 5) {
    return false;
  }

  record.count += 1;
  return true;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { message: "Too many requests. Please try again in a minute." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { message: "Invalid request body" },
        { status: 400 }
      );
    }
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid form data", errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    // Honeypot check — pretend success to bots, deliver nothing.
    if (parsed.data.honeypot) {
      return NextResponse.json({ success: true });
    }

    const { name, email, phone, subject, message } = parsed.data;

    const apiKey = process.env.RESEND_API_KEY;
    const toEmail = process.env.CONTACT_TO_EMAIL;
    if (!apiKey || !toEmail) {
      // Never report success for a message we did not deliver. The previous
      // implementation logged the submission and returned { success: true },
      // silently discarding every inquiry in production.
      console.error(
        "Contact form is not configured: set RESEND_API_KEY and CONTACT_TO_EMAIL."
      );
      return NextResponse.json(
        {
          message:
            "We could not send your message right now. Please email us directly instead.",
        },
        { status: 503 }
      );
    }

    const fromEmail =
      process.env.CONTACT_FROM_EMAIL || "BizPilot <onboarding@resend.dev>";

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `[BizPilot Contact] ${subject}: ${name}`,
        html: `
          <h2>New Contact Form Submission</h2>
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>Phone:</strong> ${phone ? escapeHtml(phone) : "Not provided"}</p>
          <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
          <p><strong>Message:</strong></p>
          <p>${escapeHtml(message).replaceAll("\n", "<br>")}</p>
        `,
      }),
    });

    if (!res.ok) {
      console.error("Resend delivery failed:", res.status, await res.text());
      return NextResponse.json(
        { message: "We could not send your message. Please try again shortly." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Contact form error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
