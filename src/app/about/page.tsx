import { PageFrame, H2, CtaLink } from "@/components/PageFrame";

export const metadata = {
  title: "About — Renewmere",
  description: "Renewmere is operated by GoldenPass Ltd, a company registered in England and Wales (15877279).",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <PageFrame
      eyebrow="About"
      title="Compliance help for small English businesses"
      intro="Renewmere turns environmental rules into a colour-coded status and a short, ordered to-do list, so a café owner or salon manager doesn't need a consultant to find out where they stand."
    >
      <div>
        <H2>Who is behind it</H2>
        <p className="text-muted">
          Renewmere is a subsidiary of GoldenPass Ltd, a company registered in England and Wales, company number
          15877279, registered office 128 City Road, London EC1V 2NX. GoldenPass Ltd is the data controller and the
          seller of record.
        </p>
      </div>
      <div>
        <H2>What we are not</H2>
        <p className="text-muted">
          We are not a law firm and we do not give legal advice. Our results are guidance based on published GOV.UK
          sources, each cited. For a decision with legal consequences, talk to the regulator or a qualified adviser.
        </p>
      </div>
      <div>
        <H2>Where we operate</H2>
        <p className="text-muted">England only for now. Scotland, Wales and Northern Ireland have their own rules and are not covered.</p>
      </div>
      <div>
        <H2>Contact</H2>
        <p className="text-muted">
          <a href="/contact" className="underline">Contact page</a> or hello@renewmere.com.
        </p>
      </div>
      <CtaLink href="/pre-check">Try the free check →</CtaLink>
    </PageFrame>
  );
}
