import { PageFrame, H2, CtaLink } from "@/components/PageFrame";
import { RagChip } from "@/components/RagChip";

export const metadata = {
  title: "Sample report — Renewmere",
  description: "A redacted example of a Renewmere Simpler Recycling result, with the reasoning behind each colour.",
  alternates: { canonical: "/sample-report" },
};

const ROWS = [
  { rag: "green" as const, title: "Food waste separated", why: "A food waste collection is in place and staff know which bin to use." },
  { rag: "amber" as const, title: "Dry recyclables separated", why: "Paper and card are separated; glass and metal still go into general waste." },
  { rag: "green" as const, title: "Residual waste kept apart", why: "General waste is collected separately from recycling." },
  { rag: "red" as const, title: "Collector confirmed", why: "No written confirmation yet that the collector will take the separated streams." },
];

export default function SampleReport() {
  return (
    <PageFrame
      eyebrow="Sample report"
      title="What a result looks like"
      intro="An example for a fictional business. Names, addresses and contract details are redacted."
    >
      <div className="rounded-lg border border-border bg-surface p-5">
        <p className="mb-1 text-[12px] text-muted">Business: ██████████ Café · England · 6 FTE · Deadline 31 March 2027</p>
        <ul className="grid gap-3">
          {ROWS.map((r) => (
            <li key={r.title} className="flex items-start gap-3 border-b border-border pb-3 last:border-0">
              <RagChip rag={r.rag} />
              <div>
                <p className="text-[14px] font-semibold text-ink">{r.title}</p>
                <p className="text-[13px] text-muted">{r.why}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <H2>What happens next</H2>
        <p className="text-muted">
          Each amber or red row becomes a short step: what to do, what evidence to keep, and who to ask. Every colour links
          to the rule behind it on our <a href="/methodology" className="underline">methodology page</a>.
        </p>
      </div>
      <CtaLink href="/pre-check">Get my own headline →</CtaLink>
    </PageFrame>
  );
}
