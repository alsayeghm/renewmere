import { PageFrame, H2, GUIDANCE_NOTE } from "@/components/PageFrame";
import { MODULE_COUNT, OBLIGATION_COUNT } from "@/lib/catalogue";
import { REGULATIONS } from "@/lib/content";
import { GUIDANCE_CHECKED } from "@/lib/deadline";
import { GOVUK_SR_URL, GOVUK_SR_LABEL, GOVUK_WASTE_URL, GOVUK_WASTE_LABEL } from "@/lib/sectorPages";

export const metadata = {
  title: "Methodology and sources — Renewmere",
  description: "How Renewmere scores each obligation Red, Amber or Green, and the public sources behind it.",
  alternates: { canonical: "/methodology" },
};

export default function Methodology() {
  return (
    <PageFrame
      eyebrow="Methodology"
      title="How we score, and where it comes from"
      intro="Every colour has a reason and a citation. Nothing is blended into a single pass or fail."
    >
      <div>
        <H2>The numbers</H2>
        <p className="text-muted">
          We track {REGULATIONS.length} UK laws. Of those, {MODULE_COUNT} have a scoring module today, covering{" "}
          {OBLIGATION_COUNT} individual obligations. Only Simpler Recycling and a small set of other obligations have a
          guided step-by-step checklist; the rest are free to check.
        </p>
      </div>
      <div>
        <H2>Red, Amber, Green</H2>
        <p className="text-muted">
          Green: the answers you gave satisfy the obligation. Amber: partly satisfied or unclear, so more detail is needed.
          Red: not satisfied on the answers given. Each obligation is scored on its own.
        </p>
      </div>
      <div>
        <H2>Limits</H2>
        <p className="text-muted">
          Results depend on your answers and on the law as we last checked it ({GUIDANCE_CHECKED}). {GUIDANCE_NOTE}
        </p>
      </div>
      <div>
        <H2>Primary sources</H2>
        <ul className="grid gap-1 text-muted">
          <li><a className="underline" href={GOVUK_SR_URL}>{GOVUK_SR_LABEL}</a></li>
          <li><a className="underline" href={GOVUK_WASTE_URL}>{GOVUK_WASTE_LABEL}</a></li>
          <li>The Separation of Waste (England) Regulations and the Environmental Protection Act 1990 (as amended), on legislation.gov.uk.</li>
        </ul>
        <p className="mt-2 text-[13px] text-muted">Per-obligation citations are shown inside each result.</p>
      </div>
    </PageFrame>
  );
}
