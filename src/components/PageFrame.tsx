import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export function PageFrame({
  eyebrow,
  title,
  intro,
  children,
  jsonLd,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
  jsonLd?: object;
}) {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <section className="mx-auto max-w-3xl px-6 py-16">
        <p className="mb-4 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wide text-accent">
          <span className="inline-block h-px w-5 bg-accent" />
          {eyebrow}
        </p>
        <h1 className="mb-4 text-balance text-3xl font-bold text-ink sm:text-4xl">{title}</h1>
        {intro && <p className="mb-10 text-[16px] leading-relaxed text-muted">{intro}</p>}
        <div className="flex flex-col gap-8 text-[15px] leading-relaxed text-ink">{children}</div>
      </section>
      <SiteFooter />
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      )}
    </div>
  );
}

export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 text-lg font-semibold text-ink">{children}</h2>;
}

export function CtaLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="inline-block self-start rounded-md bg-accent px-5 py-2.5 text-[14px] font-semibold text-white hover:opacity-90"
    >
      {children}
    </a>
  );
}

export const GUIDANCE_NOTE =
  "This page is guidance, not legal advice. Check the linked GOV.UK sources for the current position.";
