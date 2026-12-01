"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { enquiryTopics } from "@/config/site";
import { EmailOptions } from "./EmailOptions";

type Status = "idle" | "sending" | "sent" | "fallback" | "error";

/**
 * Contact form that sends straight to the inbox via /api/contact. If sending
 * isn't available, it keeps the visitor's message and offers Gmail, Outlook,
 * their email app or copy — so the enquiry is never lost.
 */
export function ContactForm({ defaultTopic = "general" }: { defaultTopic?: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  // Pre-select the topic from ?topic=… (used by the enquiry cards).
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("topic");
    const select = formRef.current?.elements.namedItem("topic") as HTMLSelectElement | null;
    if (t && select && enquiryTopics.some((x) => x.id === t)) select.value = t;
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const topic = enquiryTopics.find((t) => t.id === data.topic)?.label ?? "Website enquiry";
    const subject = `${topic} — ${data.name}`;
    const body = `${data.message}\n\n— ${data.name} (${data.email})`;
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        setStatus("sent");
        form.reset();
        return;
      }
      if (json.fallback) {
        setDraft({ subject, body });
        setStatus("fallback");
        return;
      }
      setError(json.error || "Something went wrong. Please try again.");
      setStatus("error");
    } catch {
      setDraft({ subject, body });
      setStatus("fallback");
    }
  }

  const field =
    "mt-1.5 w-full rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base text-navy outline-none transition-colors placeholder:text-muted/70 focus:border-sky-deep focus:ring-2 focus:ring-sky/30";

  if (status === "sent") {
    return (
      <div className="surface flex flex-col items-start gap-3 p-8" role="status">
        <CheckCircle2 size={28} className="text-sky-deep" aria-hidden="true" />
        <p className="text-2xl font-extrabold text-navy">Message sent. Thank you.</p>
        <p className="text-navy-soft">I&apos;ll reply to the email address you gave as soon as I can.</p>
        <button type="button" onClick={() => setStatus("idle")} className="mt-2 text-sm font-semibold text-sky-deep underline underline-offset-4 hover:text-navy">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="surface grid gap-5 p-6 sm:grid-cols-2 sm:p-8" aria-describedby={`${id}-note`} noValidate={false}>
      <div>
        <label htmlFor={`${id}-name`} className="text-sm font-semibold text-navy">Your name</label>
        <input id={`${id}-name`} name="name" required maxLength={100} autoComplete="name" className={field} />
      </div>
      <div>
        <label htmlFor={`${id}-email`} className="text-sm font-semibold text-navy">Your email</label>
        <input id={`${id}-email`} name="email" type="email" required maxLength={200} autoComplete="email" className={field} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`${id}-topic`} className="text-sm font-semibold text-navy">What&apos;s it about?</label>
        <select id={`${id}-topic`} name="topic" defaultValue={defaultTopic} className={field}>
          {enquiryTopics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`${id}-message`} className="text-sm font-semibold text-navy">Message</label>
        <textarea id={`${id}-message`} name="message" required minLength={10} maxLength={5000} rows={5} className={field} />
      </div>
      {/* Honeypot — hidden from people, tempting to bots */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-navy px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1b2c4f] disabled:opacity-60"
        >
          {status === "sending" ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
          {status === "sending" ? "Sending…" : "Send message"}
        </button>
        <p id={`${id}-note`} className="text-xs text-muted">Your details are only used to reply to you.</p>
      </div>

      <div className="sm:col-span-2" aria-live="polite">
        {status === "error" && <p className="rounded-xl bg-peach/40 p-3 text-sm text-[#7a3d10]">{error}</p>}
        {status === "fallback" && draft && (
          <div className="rounded-2xl border border-sky-deep/20 bg-ice/70 p-5">
            <p className="font-semibold text-navy">Almost there: send it from your email.</p>
            <p className="mt-1 text-sm text-navy-soft">The form couldn&apos;t send directly right now, so your message is ready to go. Choose how to send it:</p>
            <div className="mt-4">
              <EmailOptions label="Send my message" subject={draft.subject} body={draft.body} variant="solid" />
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
