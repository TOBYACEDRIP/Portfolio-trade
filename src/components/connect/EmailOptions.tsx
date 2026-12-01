"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Mail } from "lucide-react";
import { contact } from "@/config/site";
import { gmailUrl, mailtoUrl, outlookUrl } from "@/lib/email-links";

/**
 * A button that opens a small menu of ways to send an email: Gmail, Outlook,
 * the device's email app, or copying the address. Works even when the visitor
 * has no default email app (where a plain mailto: link silently does nothing).
 */
export function EmailOptions({
  label = "Email me",
  subject,
  body,
  variant = "outline",
  align = "left",
  className = "",
}: {
  label?: string;
  subject?: string;
  body?: string;
  variant?: "solid" | "outline" | "light" | "link";
  align?: "left" | "right";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const compose = { to: contact.email, subject, body };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(body ? `${contact.email}\n\n${subject ?? ""}\n\n${body}` : contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard unavailable */
    }
  }

  const styles = {
    solid: "bg-navy text-white hover:bg-[#1b2c4f]",
    outline: "border border-line-strong bg-white text-navy hover:border-sky-deep hover:text-sky-deep",
    light: "border border-white/25 text-white hover:bg-white/10",
    link: "text-sky-deep underline underline-offset-4 hover:text-navy px-0! min-h-0!",
  };
  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-navy hover:bg-ice focus:bg-ice focus:outline-none";

  return (
    <div ref={wrap} className={`relative inline-block ${className}`}>
      <button
        ref={btn}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold transition-colors ${styles[variant]}`}
      >
        <Mail size={16} aria-hidden="true" /> {label} <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          id={menuId}
          className={`absolute z-40 mt-2 w-64 rounded-2xl border border-line bg-white p-2 shadow-[0_24px_48px_-20px_rgb(16_29_54/0.45)] ${align === "right" ? "right-0" : "left-0"}`}
        >
          <p className="px-3 pb-2 pt-1 text-xs text-muted">Send with:</p>
          <a className={item} href={gmailUrl(compose)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#fce8e6] text-xs font-bold text-[#c5221f]" aria-hidden="true">G</span>
            Gmail<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a className={item} href={outlookUrl(compose)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#deecf9] text-xs font-bold text-[#0f6cbd]" aria-hidden="true">O</span>
            Outlook<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a className={item} href={mailtoUrl(compose)} onClick={() => setOpen(false)}>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ice text-sky-deep" aria-hidden="true">
              <Mail size={14} />
            </span>
            Email app on this device
          </a>
          <button type="button" className={item} onClick={copy}>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-canvas text-navy" aria-hidden="true">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </span>
            {copied ? "Copied!" : body ? "Copy address & message" : "Copy email address"}
          </button>
          <p className="break-all px-3 pb-1 pt-2 font-mono text-[0.6875rem] text-muted" aria-live="polite">
            {contact.email}
          </p>
        </div>
      )}
    </div>
  );
}
