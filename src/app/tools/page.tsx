import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { toolPages } from "@/config/tools";
import { pageMetadata } from "@/lib/seo";
import { PageHero, Section } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/Reveal";
import { toolIcons } from "@/components/tools/ToolsShell";
import { CtaBanner } from "@/components/ui/CtaBanner";

export const metadata = pageMetadata({
  title: "Trading Calculators",
  description: "Free trading calculators from TheTobyAce: lot size, margin and a prop firm pass calculator with win-rate and challenge simulation.",
  path: "/tools",
});

export default function ToolsPage() {
  return (
    <>
      <PageHero
        eyebrow="Trading tools"
        title={
          <>
            Do the maths <span className="text-gradient">before the trade.</span>
          </>
        }
        lede="Free calculators for position sizing, margin and prop firm challenges. Risk is decided before entry, not during it."
      />
      <Section className="pt-12 sm:pt-16">
        <h2 className="sr-only">Calculators</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {toolPages.map((t, i) => {
            const Icon = toolIcons[t.slug];
            return (
              <Reveal as="li" key={t.slug} delay={0.06 * i}>
                <Link
                  href={`/tools/${t.slug}`}
                  className="surface group flex h-full flex-col p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ice text-sky-deep transition-colors group-hover:bg-navy group-hover:text-sky">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <span className="mt-6 text-2xl font-extrabold text-navy">{t.title}</span>
                  <span className="mt-2 text-sm leading-relaxed text-navy-soft">{t.blurb}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-sky-deep group-hover:text-navy">
                    Open calculator <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      </Section>
      <CtaBanner
        eyebrow="Risk first"
        title="Position sizing is the first lesson in the TOBYACE Model™."
        body="Learn how risk, R:R and psychology fit into the full framework, or study it properly in The Liquidity Room."
        primary={{ label: "Explore the Model", href: "/model" }}
        secondary={{ label: "The Liquidity Room", href: "/mentorship" }}
      />
    </>
  );
}
