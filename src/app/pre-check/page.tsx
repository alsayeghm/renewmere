import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PreCheck } from "@/components/PreCheck";

export const metadata: Metadata = {
  title: "60-second Simpler Recycling pre-check — Renewmere",
  description:
    "Four quick questions, no account needed: see whether your England business is on track for Simpler Recycling and which deadline applies.",
  alternates: { canonical: "/pre-check" },
};

export default function PreCheckPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <section className="mx-auto max-w-xl px-6 py-14">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-wide text-accent">60-second pre-check</p>
        <h1 className="mb-3 text-3xl font-bold text-pine">Are you ready for Simpler Recycling?</h1>
        <p className="mb-8 text-muted">
          Four quick questions, no account. You get an instant red / amber / green headline and the deadline that applies
          to your business. Guidance, not legal advice.
        </p>
        <PreCheck />
      </section>
      <SiteFooter />
    </div>
  );
}
