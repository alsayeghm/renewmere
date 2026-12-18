import { PageFrame, H2 } from "@/components/PageFrame";
import { PRICES, formatGBP } from "@/lib/pricing";
import { MICRO_DEADLINE_LABEL } from "@/lib/deadline";

export const metadata = {
  title: "FAQ — Renewmere",
  description: "Answers on the Simpler Recycling deadline, what Renewmere does, pricing, trials and cancellation.",
  alternates: { canonical: "/faq" },
};

const FAQS: [string, string][] = [
  ["Is Renewmere a law firm?", "No. We give guidance based on cited public sources, not legal advice."],
  ["Which parts of the UK do you cover?", "England only. Scotland, Wales and Northern Ireland have their own rules."],
  ["When is the deadline for my business?", `If you have fewer than 10 full-time equivalent staff, ${MICRO_DEADLINE_LABEL}. Larger workplaces were due 31 March 2025.`],
  ["What is free?", "The 60-second check, the full checker, your plan by email and deadline reminders."],
  ["What does the Compliance Pack cost?", `${formatGBP(PRICES.pack)} one-off, or ${formatGBP(PRICES.packWithReview)} with a human review of your evidence.`],
  ["Is there a free trial?", `Monitoring has a ${PRICES.trialDays}-day free trial. We take card details up front and the first charge is on day ${PRICES.trialDays + 1}. Cancel before then and you pay nothing.`],
  ["How do I cancel?", "From your account page, any time. You can also cancel a single item without cancelling everything."],
  ["Do you arrange my waste collection?", "No. We help you specify, question and evidence your arrangement. The contract is between you and your collector."],
  ["My headcount changes through the year. Which date applies?", "Count full-time equivalents across the whole business, with part-timers as a fraction based on hours. If you are close to 10, check GOV.UK's counting rules and consider the Human Review."],
  ["Is this legal advice?", "No. It is guidance based on cited, dated GOV.UK sources. For a binding view, ask your local authority, the Environment Agency or a solicitor."],
  ["Who sees my data?", "GoldenPass Ltd, the data controller. We do not run advertising cookies or retargeting pixels."],
  ["How do I contact you?", "Use the contact page or email hello@renewmere.com."],
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <PageFrame eyebrow="FAQ" title="Frequently asked questions" jsonLd={jsonLd}>
      {FAQS.map(([q, a]) => (
        <div key={q}>
          <H2>{q}</H2>
          <p className="text-muted">{a}</p>
        </div>
      ))}
    </PageFrame>
  );
}
