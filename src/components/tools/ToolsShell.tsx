import Link from "next/link";
import type { ReactNode } from "react";
import { Calculator, Gauge, Trophy } from "lucide-react";
import { toolPages } from "@/config/tools";
import { riskDisclaimer } from "@/config/site";
import { Aurora, Container } from "@/components/ui/primitives";

export const toolIcons = { "lot-size": Calculator, margin: Gauge, "prop-firm": Trophy } as const;

/** Header + calculator tabs + body + explainer, shared by every calculator page. */
export function ToolsShell({
  active,
  title,
  lede,
  children,
  explainer,
}: {
  active: (typeof toolPages)[number]["slug"];
  title: ReactNode;
  lede: string;
  children: ReactNode;
  explainer?: ReactNode;
}) {
  return (
    <>
      <header className="relative overflow-hidden border-b border-line">
        <Aurora className="opacity-70" />
        <div className="chart-grid chart-grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
        <Container className="relative pt-28 pb-10 sm:pt-36 sm:pb-12">
          <nav aria-label="Breadcrumb" className="text-sm text-muted">
            <Link href="/tools" className="hover:text-navy">
              Trading tools
            </Link>
            <span aria-hidden="true"> / </span>
            <span className="text-navy">{toolPages.find((t) => t.slug === active)?.title}</span>
          </nav>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.05] text-navy sm:text-6xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-navy-soft">{lede}</p>
          <nav aria-label="Calculators" className="-mx-4 mt-8 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ul className="flex w-max gap-2 rounded-full border border-line bg-white p-1.5 shadow-[var(--shadow-soft)]">
              {toolPages.map((t) => {
                const Icon = toolIcons[t.slug];
                const current = t.slug === active;
                return (
                  <li key={t.slug}>
                    <Link
                      href={`/tools/${t.slug}`}
                      aria-current={current ? "page" : undefined}
                      className={`inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
                        current ? "bg-navy text-white" : "text-navy-soft hover:text-navy"
                      }`}
                    >
                      <Icon size={15} aria-hidden="true" /> {t.short}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </Container>
      </header>

      <Container className="py-10 sm:py-14">{children}</Container>

      {explainer && (
        <section className="border-t border-line bg-white py-16 sm:py-20" aria-label="How it's calculated">
          <Container>{explainer}</Container>
        </section>
      )}

      <Container className="pb-16 pt-10">
        <p className="max-w-4xl text-xs leading-relaxed text-muted">
          These calculators are educational tools. Results are estimates based on the values you enter and common contract
          specifications. Always confirm contract sizes, pip values, margin requirements and challenge rules with your broker
          or prop firm. {riskDisclaimer}
        </p>
      </Container>
    </>
  );
}

/** Simple two-column "how it works" block. */
export function Explainer({ title, intro, steps, tips }: { title: string; intro: string; steps: { label: string; formula: string; note?: string }[]; tips: string[] }) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
      <div>
        <h2 className="text-3xl font-extrabold text-navy sm:text-4xl">{title}</h2>
        <p className="mt-4 text-navy-soft">{intro}</p>
        <ol className="mt-8 space-y-4">
          {steps.map((s, i) => (
            <li key={s.label} className="panel-ice p-5">
              <p className="font-mono text-xs text-sky-deep">Step {i + 1}</p>
              <p className="mt-1 font-bold text-navy">{s.label}</p>
              <p className="mt-2 rounded-lg bg-white px-3 py-2 font-mono text-sm text-navy">{s.formula}</p>
              {s.note && <p className="mt-2 text-sm text-navy-soft">{s.note}</p>}
            </li>
          ))}
        </ol>
      </div>
      <aside className="surface h-fit p-6">
        <h3 className="eyebrow text-sky-deep!">Good to know</h3>
        <ul className="mt-4 space-y-3 text-sm leading-relaxed text-navy-soft">
          {tips.map((t) => (
            <li key={t} className="flex gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
