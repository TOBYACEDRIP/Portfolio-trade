"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Send } from "lucide-react";
import { applicationEmailSubject, applicationFields, telegramHref } from "@/config/mentorship";
import { SocialIcon } from "@/components/icons/SocialIcon";
import { EmailOptions } from "@/components/connect/EmailOptions";

/**
 * Short application for private mentorship. "Apply by email" sends it through
 * the site's contact endpoint (falling back to Gmail / Outlook / email app);
 * "Apply on Telegram" copies the answers and opens the Telegram chat.
 */
export function ApplicationForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"idle" | "copied" | "sending" | "sent" | "fallback" | "error">("idle");
  const [fallbackBody, setFallbackBody] = useState("");

  // Pre-select the programme when arriving from a tier card (?tier=premium#apply).
  useEffect(() => {
    const tier = new URLSearchParams(window.location.search).get("tier");
    const select = formRef.current?.elements.namedItem("programme") as HTMLSelectElement | null;
    if (!tier || !select) return;
    const match = Array.from(select.options).find((o) => o.value.toLowerCase().startsWith(tier));
    if (match) select.value = match.value;
  }, []);

  function compose(): string | null {
    const form = formRef.current;
    if (!form || !form.reportValidity()) return null;
    const data = new FormData(form);
    const lines = applicationFields
      .map((f) => {
        const v = String(data.get(f.id) ?? "").trim();
        return v ? `${f.label}\n${v}` : null;
      })
      .filter(Boolean);
    return `${applicationEmailSubject}\n\n${lines.join("\n\n")}`;
  }

  async function sendEmail() {
    const body = compose();
    if (!body) return;
    const data = new FormData(formRef.current!);
    const name = String(data.get("name") ?? "").trim();
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: String(data.get("email") ?? "").trim(),
          topic: "mentorship",
          subject: `${applicationEmailSubject} — ${name}`,
          message: body,
          website: String(data.get("website") ?? ""),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        setStatus("sent");
        formRef.current?.reset();
        return;
      }
      if (!json.fallback && json.error) {
        setStatus("error");
        return;
      }
    } catch {
      /* fall through to the email options */
    }
    setFallbackBody(body);
    setStatus("fallback");
  }

  async function sendTelegram() {
    const body = compose();
    if (!body || !telegramHref) return;
    try {
      await navigator.clipboard.writeText(body);
      setStatus("copied");
    } catch {
      setStatus("idle");
    }
    window.open(telegramHref, "_blank", "noopener,noreferrer");
  }

  const field = "mt-2 w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-white/40 outline-none transition-colors focus:border-sky focus:bg-white/[0.09]";

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        sendEmail();
      }}
      className="grid gap-5 sm:grid-cols-2"
      aria-describedby="application-note"
    >
      {applicationFields.map((f) => (
        <div key={f.id} className={f.type === "textarea" || f.id === "programme" ? "sm:col-span-2" : ""}>
          <label htmlFor={`app-${f.id}`} className="text-sm font-semibold text-white">
            {f.label}
            {f.required && <span className="text-sky" aria-hidden="true"> *</span>}
          </label>
          {f.type === "textarea" ? (
            <textarea id={`app-${f.id}`} name={f.id} required={f.required} rows={3} placeholder={f.placeholder} className={field} />
          ) : f.type === "select" ? (
            <select id={`app-${f.id}`} name={f.id} required={f.required} defaultValue="" className={`${field} [&>option]:text-navy`}>
              <option value="" disabled>
                Select…
              </option>
              {f.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : (
            <input id={`app-${f.id}`} name={f.id} type={f.type === "email" ? "email" : "text"} required={f.required} autoComplete={f.autoComplete} className={field} />
          )}
        </div>
      ))}

      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="app-website">Website</label>
        <input id="app-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:flex-wrap sm:items-center">
        {telegramHref && (
          <button
            type="button"
            onClick={sendTelegram}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-sky px-6 text-sm font-semibold text-navy transition-colors hover:bg-[#86d2f8]"
          >
            <SocialIcon platform="telegram" size={16} /> Apply on Telegram
          </button>
        )}
        <button
          type="submit"
          className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-colors ${
            telegramHref ? "border border-white/25 text-white hover:bg-white/10" : "bg-sky text-navy hover:bg-[#86d2f8]"
          }`}
        >
          <Send size={16} aria-hidden="true" /> {status === "sending" ? "Sending…" : "Apply by email"}
        </button>
      </div>

      <p id="application-note" className="text-xs leading-relaxed text-white/55 sm:col-span-2" aria-live="polite">
        {status === "copied" ? (
          <span className="inline-flex items-center gap-1.5 text-sky">
            <Check size={14} aria-hidden="true" /> Your application has been copied. Paste it into the Telegram chat that just opened.
          </span>
        ) : status === "sent" ? (
          <span className="inline-flex items-center gap-1.5 text-sky">
            <Check size={14} aria-hidden="true" /> Application sent. I&apos;ll reply by email.
          </span>
        ) : status === "error" ? (
          <span className="text-peach">Please check your name, email and answers, then try again.</span>
        ) : (
          "Nothing is stored on this website. Your answers are sent directly to me."
        )}
      </p>
      {status === "fallback" && (
        <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4 sm:col-span-2">
          <p className="text-sm font-semibold text-white">Almost there: send it from your email.</p>
          <p className="mt-1 text-xs text-white/65">Your application is ready. Choose how to send it:</p>
          <div className="mt-3">
            <EmailOptions label="Send my application" subject={applicationEmailSubject} body={fallbackBody} variant="light" />
          </div>
        </div>
      )}
    </form>
  );
}
