"use client";

import { useId, type ReactNode } from "react";
import { instrumentGroups, instruments, type Instrument } from "@/config/tools";

/** Parses user input: accepts "1,000.50" and empty strings. */
export function num(v: string): number {
  const n = parseFloat(v.replace(/,/g, ""));
  return isFinite(n) ? n : NaN;
}

export function fmtMoney(v: number, currency: string, digits = 2) {
  if (!isFinite(v)) return "—";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
  } catch {
    return `${v.toFixed(digits)} ${currency}`;
  }
}

export function fmtNum(v: number, digits = 2) {
  if (!isFinite(v)) return "—";
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
}

const inputCls =
  "w-full rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base text-navy outline-none transition-colors placeholder:text-muted/70 focus:border-sky-deep focus:ring-2 focus:ring-sky/30 tabular-nums";

export function NumberField({
  label,
  value,
  onChange,
  suffix,
  prefix,
  hint,
  min = 0,
  step = "any",
  placeholder,
  invalid,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
  prefix?: string;
  hint?: ReactNode;
  min?: number;
  step?: string;
  placeholder?: string;
  invalid?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-navy">
        {label}
      </label>
      <div className="relative mt-1.5">
        {prefix && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">{prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`${inputCls} ${prefix ? "pl-9" : ""} ${suffix ? "pr-16" : ""} ${invalid ? "border-peach-deep" : ""}`}
        />
        {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs uppercase tracking-[0.08em] text-muted">{suffix}</span>}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  children,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-navy">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} mt-1.5 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2355657f%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:14px] bg-[right_1rem_center] bg-no-repeat pr-10`}>
        {children}
      </select>
      {hint && <p className="mt-1.5 text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}

export function InstrumentOptions() {
  return (
    <>
      {instrumentGroups.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {instruments
            .filter((i: Instrument) => g.kinds.includes(i.kind) && (!g.filter || g.filter(i)))
            .map((i) => (
              <option key={i.symbol} value={i.symbol}>
                {i.symbol} — {i.name}
              </option>
            ))}
        </optgroup>
      ))}
    </>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full border border-line-strong bg-canvas p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${value === o.value ? "bg-navy text-white" : "text-navy-soft hover:text-navy"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Results panel (navy) — announced to screen readers when values change. */
export function ResultsPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="panel-navy relative overflow-hidden p-6 sm:p-8 lg:sticky lg:top-28">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky/20 blur-3xl" />
      <h2 className="eyebrow relative text-sky!">{title}</h2>
      <div className="relative mt-5" aria-live="polite">
        {children}
      </div>
    </section>
  );
}

export function Stat({ label, value, sub, big = false }: { label: string; value: ReactNode; sub?: ReactNode; big?: boolean }) {
  return (
    <div className="border-t border-white/10 py-4 first:border-0 first:pt-0">
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-white/55">{label}</p>
      <p className={`mt-1 font-extrabold tabular-nums text-white ${big ? "text-5xl tracking-tight" : "text-2xl"}`}>{value}</p>
      {sub && <p className="mt-1 text-sm text-white/60">{sub}</p>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-white/20 p-5 text-sm text-white/70">{children}</p>;
}
