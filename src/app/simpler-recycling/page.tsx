import Link from "next/link";
import { PageFrame, H2, CtaLink, GUIDANCE_NOTE } from "@/components/PageFrame";
import { SECTOR_PAGES, GOVUK_SR_URL, GOVUK_SR_LABEL, WRAP_URL, WRAP_LABEL } from "@/lib/sectorPages";
import { daysUntilDeadline, GUIDANCE_CHECKED, LARGER_DEADLINE_LABEL, MICRO_DEADLINE_LABEL } from "@/lib/deadline";

export const metadata = {
  title: "Simpler Recycling deadline for England: 31 March 2027 — Renewmere",
  description:
    "Who has to separate workplace waste in England, by when, and what changes for businesses under 10 staff. Countdown and plain-English guide.",
  alternates: { canonical: "/simpler-recycling" },
};

// Re-render daily so the countdown stays right without a client script.
export const revalidate = 86400;

export default function DeadlineHub() {
  const days = daysUntilDeadline();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "When must small businesses in England comply with Simpler Recycling?",
        acceptedAnswer: { "@type": "Answer", text: `Workplaces with fewer than 10 full-time equivalent employees must comply by ${MICRO_DEADLINE_LABEL}.` },
      },
      {
        "@type": "Question",
        name: "Does Simpler Recycling apply in Scotland, Wales or Northern Ireland?",
        acceptedAnswer: { "@type": "Answer", text: "No. This guide covers England only." },
      },
    ],
  };
  return (
    <PageFrame
      eyebrow="Simpler Recycling"
      title="The Simpler Recycling deadline for small businesses in England"
      intro="From 31 March 2027, workplaces with fewer than 10 full-time equivalent staff must separate waste for recycling."
      jsonLd={jsonLd}
    >
      <div className="rounded-lg border border-border bg-surface p-6 text-center">
        <p className="text-5xl font-extrabold text-pine">{days > 0 ? days : 0}</p>
        <p className="text-[14px] text-muted">days until {MICRO_DEADLINE_LABEL}</p>
      </div>

      <div>
        <H2>Does it apply to me?</H2>
        <ul className="grid gap-2 text-muted">
          <li>• <strong className="text-ink">Fewer than 10 FTE staff:</strong> deadline {MICRO_DEADLINE_LABEL}.</li>
          <li>• <strong className="text-ink">10 or more FTE staff:</strong> the deadline was {LARGER_DEADLINE_LABEL}; it is already in force.</li>
          <li>• Count full-time equivalents across all your sites in England. Two part-timers can count as one FTE.</li>
          <li>• Scotland, Wales and Northern Ireland have their own rules and are not covered here.</li>
        </ul>
      </div>

      <div>
        <H2>What has to be kept separate</H2>
        <p className="text-muted">
          Food waste, paper and card, glass, metal and plastic, and residual (general) waste. Your collector may take some
          dry streams together, so ask what they collect and how.
        </p>
      </div>

      <div>
        <H2>The plastic film delay</H2>
        <p className="text-muted">
          Collection of plastic film and flexible packaging from workplaces was scheduled to start later than the
          other streams. Check the GOV.UK page below for the current date before you plan for it.
        </p>
      </div>

      <div>
        <H2>Guides by business type</H2>
        <ul className="grid gap-1">
          {SECTOR_PAGES.map((s) => (
            <li key={s.slug}>
              <Link href={`/simpler-recycling/${s.slug}`} className="text-accent underline">
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <CtaLink href="/pre-check">Get my 60-second headline →</CtaLink>
      <Link href="/check" className="text-[14px] text-accent underline">
        Or run the full free checker
      </Link>

      <div className="text-[12.5px] text-muted">
        <p className="mb-1">Sources (checked {GUIDANCE_CHECKED}):</p>
        <ul className="grid gap-1">
          <li><a className="underline" href={GOVUK_SR_URL}>{GOVUK_SR_LABEL}</a></li>
          <li><a className="underline" href={WRAP_URL}>{WRAP_LABEL}</a></li>
        </ul>
        <p className="mt-2">{GUIDANCE_NOTE}</p>
      </div>
    </PageFrame>
  );
}
