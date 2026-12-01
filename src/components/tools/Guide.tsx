import { Plus } from "lucide-react";
import type { ReactNode } from "react";

/** Expandable guide sections (native <details>, works without JavaScript). */
export function Guide({ title, intro, sections }: { title: string; intro?: string; sections: { title: string; body: ReactNode; open?: boolean }[] }) {
  return (
    <div className="mx-auto max-w-4xl">
      <h2 className="text-3xl font-extrabold text-navy sm:text-4xl">{title}</h2>
      {intro && <p className="mt-4 text-navy-soft">{intro}</p>}
      <div className="mt-8 divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-soft)]">
        {sections.map((s) => (
          <details key={s.title} className="group" open={s.open}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 text-lg font-bold text-navy hover:text-sky-deep [&::-webkit-details-marker]:hidden">
              {s.title}
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong transition-transform duration-300 group-open:rotate-45 group-open:border-navy group-open:bg-navy group-open:text-white">
                <Plus size={15} aria-hidden="true" />
              </span>
            </summary>
            <div className="space-y-4 px-6 pb-7 text-sm leading-relaxed text-navy-soft sm:text-base [&_h3]:font-bold [&_h3]:text-navy [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">{s.body}</div>
          </details>
        ))}
      </div>
    </div>
  );
}
