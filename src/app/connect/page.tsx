import Link from "next/link";
import { ArrowRight, Briefcase, GraduationCap, Handshake, LineChart, MessageCircle } from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/Reveal";
import { ConnectHub } from "@/components/connect/ConnectHub";
import { ContactForm } from "@/components/connect/ContactForm";
import { EmailOptions } from "@/components/connect/EmailOptions";

export const metadata = pageMetadata({
  title: "Connect",
  description:
    "Connect with TheTobyAce on Telegram, by email or across social platforms — for collaborations, brand partnerships, trading-related, educational and general enquiries.",
  path: "/connect",
});

const enquiries = [
  { icon: Handshake, title: "Professional collaborations", topic: "collaboration" },
  { icon: Briefcase, title: "Brand partnerships", topic: "partnership" },
  { icon: LineChart, title: "Trading-related enquiries", topic: "trading" },
  { icon: GraduationCap, title: "Educational enquiries", topic: "education" },
  { icon: MessageCircle, title: "General communication", topic: "general" },
];

export default function ConnectPage() {
  return (
    <>
      <PageHero
        eyebrow="Connect"
        title={
          <>
            Let&apos;s <span className="text-gradient">connect.</span>
          </>
        }
        lede="Telegram is the most direct way to reach me. For collaborations and anything more detailed, email works best."
      />

      <Section className="pt-12 sm:pt-16">
        <h2 className="sr-only">Contact options</h2>
        <ConnectHub />
      </Section>

      <section aria-labelledby="enquiry-title" className="border-y border-line bg-white py-20 sm:py-28">
        <Container>
          <SectionHeading
            id="enquiry-title"
            eyebrow="Enquiries"
            title="What can I help with?"
            lede="Pick a topic, write your message below and it comes straight to my inbox."
            className="mb-12"
          />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {enquiries.map((e, i) => (
              <Reveal as="li" key={e.title} delay={0.04 * i}>
                <a
                  href={`?topic=${e.topic}#enquire`}
                  className="group flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-canvas p-5 transition-all duration-300 hover:-translate-y-1 hover:border-sky-deep/25 hover:bg-white hover:shadow-[var(--shadow-lift)]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sky-deep shadow-[var(--shadow-soft)] transition-colors group-hover:bg-navy group-hover:text-sky">
                    <e.icon size={19} aria-hidden="true" />
                  </span>
                  <span className="mt-5 font-bold leading-snug text-navy">{e.title}</span>
                  <span className="mt-auto pt-4 text-sm font-semibold text-sky-deep">Write to me →</span>
                </a>
              </Reveal>
            ))}
          </ul>

          <div id="enquire" className="mt-12 grid scroll-mt-28 gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
            <ContactForm />
            <aside className="panel-ice p-6 sm:p-7">
              <p className="font-bold text-navy">Prefer your own email?</p>
              <p className="mt-2 text-sm text-navy-soft">Open a new message in Gmail, Outlook or your email app, or copy the address.</p>
              <div className="mt-5">
                <EmailOptions label="Email directly" subject="Enquiry via thetobyace.com" />
              </div>
            </aside>
          </div>
        </Container>
      </section>

      <Section>
        <Reveal>
          <Link
            href="/mentorship"
            className="panel-ice group flex flex-col gap-6 p-7 transition-shadow hover:shadow-[var(--shadow-lift)] sm:flex-row sm:items-center sm:justify-between sm:p-10"
          >
            <div>
              <p className="eyebrow text-sky-deep!">Mentorship</p>
              <p className="mt-3 text-2xl font-extrabold text-navy sm:text-3xl">Two ways to learn the TOBYACE Model™</p>
              <p className="mt-2 max-w-xl text-navy-soft">
                The Liquidity Room group programme ($75 / ₦100,000) or private one-to-one mentorship in three tiers, from $750. Education, not signals.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-navy px-6 py-3 text-sm font-semibold text-white">
              Learn more <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </Reveal>
      </Section>
    </>
  );
}
