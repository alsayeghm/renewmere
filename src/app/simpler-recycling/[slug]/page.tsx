import Link from "next/link";
import { notFound } from "next/navigation";
import { PageFrame, H2, CtaLink, GUIDANCE_NOTE } from "@/components/PageFrame";
import { SECTOR_PAGES, getSectorPage, GOVUK_SR_URL, GOVUK_SR_LABEL, WRAP_URL, WRAP_LABEL } from "@/lib/sectorPages";
import { GUIDANCE_CHECKED, MICRO_DEADLINE_LABEL } from "@/lib/deadline";

export function generateStaticParams() {
  return SECTOR_PAGES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getSectorPage(slug);
  if (!s) return {};
  return { title: `${s.title} — Renewmere`, description: s.description, alternates: { canonical: `/simpler-recycling/${s.slug}` } };
}

export default async function SectorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getSectorPage(slug);
  if (!s) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: s.title,
    description: s.description,
    dateModified: "2026-12-18",
    publisher: { "@type": "Organization", name: "Renewmere (GoldenPass Ltd)" },
  };
  return (
    <PageFrame eyebrow={s.name} title={s.title} intro={s.intro} jsonLd={jsonLd}>
      <div>
        <H2>The deadline</H2>
        <p className="text-muted">
          Workplaces in England with fewer than 10 full-time equivalent staff must separate their waste by{" "}
          {MICRO_DEADLINE_LABEL}. Larger workplaces were due 31 March 2025.{" "}
          <Link href="/simpler-recycling" className="underline">See the full deadline guide</Link>.
        </p>
      </div>
      <div>
        <H2>What to separate</H2>
        <ul className="grid gap-2 text-muted">
          {s.wasteStreams.map((w) => (
            <li key={w}>• {w}</li>
          ))}
        </ul>
      </div>
      <div>
        <H2>Practical tips</H2>
        <ul className="grid gap-2 text-muted">
          {s.tips.map((t) => (
            <li key={t}>• {t}</li>
          ))}
        </ul>
      </div>
      <CtaLink href="/pre-check">Get my 60-second headline →</CtaLink>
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
