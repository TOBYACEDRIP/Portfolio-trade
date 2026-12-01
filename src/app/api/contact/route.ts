import { contact, enquiryTopics } from "@/config/site";

/**
 * Contact form endpoint. Sends the message to the site's inbox through Resend
 * (https://resend.com) when RESEND_API_KEY is set. Without a key it answers
 * 503 with { fallback: true } and the form offers Gmail / Outlook / email app
 * instead, so a visitor is never left with a form that silently fails.
 *
 * Optional env vars:
 *   RESEND_API_KEY   — required to send
 *   CONTACT_FROM     — verified sender, e.g. "TheTobyAce <hello@thetobyace.com>".
 *                      Defaults to Resend's test sender, which can only deliver
 *                      to the email address that owns the Resend account.
 */

const MAX = { name: 100, email: 200, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Light, best-effort throttle per IP (per server instance).
const recent = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > 5;
}

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(request: Request) {
  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real visitors never fill this hidden field.
  if (clean(data.website, 200)) return Response.json({ ok: true });

  const name = clean(data.name, MAX.name);
  const email = clean(data.email, MAX.email);
  const message = clean(data.message, MAX.message);
  const topicId = clean(data.topic, 40);
  const subjectOverride = clean(data.subject, 150);
  const topic = enquiryTopics.find((t) => t.id === topicId)?.label ?? "Website enquiry";

  if (!name || !EMAIL_RE.test(email) || message.length < 10) {
    return Response.json({ ok: false, error: "Please add your name, a valid email and a message of at least 10 characters." }, { status: 422 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (throttled(ip)) {
    return Response.json({ ok: false, error: "Too many messages. Please try again in a few minutes." }, { status: 429 });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) return Response.json({ ok: false, fallback: true }, { status: 503 });

  const subject = subjectOverride || `${topic} — ${name}`;
  const text = `${message}\n\n—\nFrom: ${name} <${email}>\nTopic: ${topic}\nSent from the contact form on thetobyace.com`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || "TheTobyAce website <onboarding@resend.dev>",
        to: [contact.email],
        reply_to: email,
        subject,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("[contact] Resend error", res.status, await res.text().catch(() => ""));
      return Response.json({ ok: false, fallback: true }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[contact] send failed", err);
    return Response.json({ ok: false, fallback: true }, { status: 502 });
  }
}
