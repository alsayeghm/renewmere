import { PageFrame, H2, CtaLink } from "@/components/PageFrame";
import { PRICES, formatGBP } from "@/lib/pricing";
import { SELLABLE_OBLIGATION_KEYS, getProduct } from "@/lib/catalogue";

export const metadata = {
  title: "Pricing — Renewmere",
  description:
    "Free checker and reminders. Simpler Recycling Compliance Pack £149 one-off. Optional human review and monitoring. Clear prices, no surprise fees.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  const extras = SELLABLE_OBLIGATION_KEYS.map((k) => getProduct(k)).filter(Boolean);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Simpler Recycling Compliance Pack",
    description: "Step-by-step Simpler Recycling compliance for English small businesses.",
    offers: { "@type": "Offer", price: (PRICES.pack / 100).toFixed(2), priceCurrency: "GBP" },
  };
  return (
    <PageFrame
      eyebrow="Pricing"
      title="Simple prices. Free until you want help."
      intro="The checker, your plan and deadline reminders are free. You pay only if you want us to walk you through the work."
      jsonLd={jsonLd}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Card name="Free" price="£0" lines={["Compliance checker with colour-coded results", "Your plan by email", "Deadline reminders (90 / 30 / 7 days)"]} />
        <Card
          name="Simpler Recycling Compliance Pack"
          price={formatGBP(PRICES.pack)}
          note="one-off"
          lines={["Eligibility and staff-count check", "Waste audit prompts", "Bin and signage pack", "Collector questions and contract check", "Staff brief and evidence checklist", "Go-live confirmation"]}
        />
        <Card
          name="Pack + Human Review"
          price={formatGBP(PRICES.packWithReview)}
          note="one-off"
          lines={["Everything in the Pack", "A person reviews your evidence before you sign off"]}
        />
        <Card
          name="Monitoring"
          price={`${formatGBP(PRICES.monitoringMonthly)}/month`}
          note={`or ${formatGBP(PRICES.monitoringAnnual)}/year, per business`}
          lines={[`${PRICES.trialDays}-day free trial (card details taken now, first charge on day ${PRICES.trialDays + 1})`, "Reminders and annual review", "Cancel any time"]}
        />
      </div>

      <div>
        <H2>Other obligations</H2>
        <p className="mb-3 text-muted">
          A small number of other obligations have a guided checklist today. Add more than one and the second and later
          ones are half price.
        </p>
        <ul className="grid gap-1 text-[14px]">
          {extras.map((p) => (
            <li key={p!.key} className="flex justify-between border-b border-border py-1.5">
              <span>
                {p!.title} <span className="text-muted">({p!.moduleName})</span>
              </span>
              <span>{formatGBP(p!.basePence)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-muted">
          Everything else we track is free to check, and you can join the waitlist for a guided checklist.
        </p>
      </div>

      <p className="text-[12.5px] text-muted">
        Prices in GBP. Guidance, not legal advice. Sold by GoldenPass Ltd (company no. 15877279), trading as Renewmere.
        VAT treatment and refund terms are set out in our <a href="/terms" className="underline">terms</a>.
      </p>
      <CtaLink href="/pre-check">Start with the free 60-second check →</CtaLink>
    </PageFrame>
  );
}

function Card({ name, price, note, lines }: { name: string; price: string; note?: string; lines: string[] }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-5">
      <p className="text-[13px] font-semibold text-ink">{name}</p>
      <p className="my-2 text-2xl font-bold text-pine">
        {price} {note && <span className="text-[12px] font-normal text-muted">{note}</span>}
      </p>
      <ul className="grid gap-1 text-[13.5px] text-muted">
        {lines.map((l) => (
          <li key={l}>• {l}</li>
        ))}
      </ul>
    </div>
  );
}
