import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const storySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  businessName: z.string().trim().max(120).optional(),
  businessType: z.string().trim().max(60).optional(),
  phone: z.string().trim().max(30).optional(),
  story: z.string().trim().min(30).max(4000),
  outcome: z.string().trim().max(1000).optional(),
  consent: z.literal(true),
  honeypot: z.string().max(100).optional(),
});

// Simple in-memory rate limiter (5 requests per minute per IP), mirroring
// /api/contact. Per-instance on serverless — resets on cold start.
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const nowEntry = rateLimitMap.get(ip);
  if (!nowEntry || nowEntry.resetAt < now) {
    if (rateLimitMap.size > 1000) rateLimitMap.clear();
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (nowEntry.count >= 5) return false;
  nowEntry.count += 1;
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
        { status: 429 },
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const parsed = storySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Please check the form and try again.", errors: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    // Honeypot check — pretend success to bots, deliver nothing.
    if (parsed.data.honeypot) {
      return NextResponse.json({ success: true });
    }

    const { name, email, businessName, businessType, phone, story, outcome } = parsed.data;

    const apiKey = process.env.RESEND_API_KEY;
    const toEmail = process.env.CONTACT_TO_EMAIL;
    if (!apiKey || !toEmail) {
      console.error("Stories endpoint is not configured: set RESEND_API_KEY and CONTACT_TO_EMAIL.");
      return NextResponse.json(
        { message: "We could not receive your story right now. Please email us directly instead." },
        { status: 503 },
      );
    }

    const fromEmail = process.env.CONTACT_FROM_EMAIL || "BizPilot <onboarding@resend.dev>";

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
        subject: `[BizPilot Story] ${businessName ? `${businessName}: ` : ""}${name}`,
        html: `
          <h2>New customer story submission</h2>
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>Phone:</strong> ${phone ? escapeHtml(phone) : "Not provided"}</p>
          <p><strong>Business:</strong> ${businessName ? escapeHtml(businessName) : "Not provided"}</p>
          <p><strong>Business type:</strong> ${businessType ? escapeHtml(businessType) : "Not provided"}</p>
          <p><strong>Consent:</strong> Yes — happy for BizPilot to contact them about publishing (submission made with the permission checkbox ticked).</p>
          <h3>Their story</h3>
          <p>${escapeHtml(story).replaceAll("\n", "<br>")}</p>
          ${outcome ? `<h3>Outcomes they mentioned</h3><p>${escapeHtml(outcome).replaceAll("\n", "<br>")}</p>` : ""}
          <p><em>Do not publish names, photos or figures without confirming them with the customer first.</em></p>
        `,
      }),
    });

    if (!res.ok) {
      console.error("Resend delivery failed:", res.status, await res.text());
      return NextResponse.json(
        { message: "We could not send your story. Please try again shortly." },
        { status: 502 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Stories form error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
