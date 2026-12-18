export const GOVUK_SR_URL = "https://www.gov.uk/government/publications/simpler-recycling-workplace-recycling-in-england";
export const GOVUK_SR_LABEL = "GOV.UK: Simpler recycling, workplace recycling in England";
export const WRAP_URL = "https://wrap.ngo/resources/guide/simpler-recycling";
export const WRAP_LABEL = "WRAP: Simpler recycling guidance";

export type SectorPage = {
  slug: string;
  name: string;
  title: string;
  description: string;
  intro: string;
  wasteStreams: string[];
  tips: string[];
};

export const SECTOR_PAGES: SectorPage[] = [
  {
    slug: "cafe-restaurant",
    name: "Cafés and restaurants",
    title: "Simpler Recycling for cafés and restaurants in England",
    description:
      "What a café or restaurant with fewer than 10 staff must do before 31 March 2027: food waste, dry recycling and residual waste, in plain English.",
    intro:
      "Food businesses produce the most separable waste of any sector, so the new rules touch you more than most. Most small cafés and restaurants have until 31 March 2027.",
    wasteStreams: [
      "Food waste: plate scrapings, prep off-cuts, spoiled stock and used coffee grounds.",
      "Dry recycling: glass bottles, cans, plastic bottles and containers, paper and card (boxes, menus).",
      "Residual waste: what is left, such as dirty wrappers and non-recyclable items.",
      "Plastic film and flexibles (bags, wrap): collection is scheduled to follow later; check the GOV.UK page for the current date.",
    ],
    tips: [
      "Put a food waste caddy where food is prepared, not only by the back door.",
      "Ask your collector whether glass is collected separately or with other dry recycling.",
      "Used cooking oil already has its own rules and collectors; keep it out of food waste.",
      "Brief every shift once and put signage on every bin.",
    ],
  },
  {
    slug: "retail",
    name: "Shops and retail",
    title: "Simpler Recycling for small shops in England",
    description:
      "A plain-English guide for small retailers with fewer than 10 staff: what to separate, what to ask your collector, and the 31 March 2027 deadline.",
    intro:
      "Retail waste is mostly cardboard, plastic wrap and staff-room food waste. Small shops with fewer than 10 full-time equivalent staff have until 31 March 2027.",
    wasteStreams: [
      "Paper and card: delivery boxes and packaging, usually your biggest stream.",
      "Plastic, metal and glass: drink bottles, cans and containers from staff and customers.",
      "Food waste: staff-room waste if you produce any.",
      "Residual waste: everything that cannot be recycled.",
    ],
    tips: [
      "Flatten cardboard at the point of delivery and keep it dry.",
      "Check whether your landlord or centre manager runs the collection contract; the duty may sit with them.",
      "Count staff as full-time equivalents across all sites in England.",
      "Keep a copy of your collector's service confirmation as evidence.",
    ],
  },
  {
    slug: "salon-barber",
    name: "Salons and barbers",
    title: "Simpler Recycling for salons and barbers in England",
    description:
      "What hair and beauty businesses with fewer than 10 staff need to separate by 31 March 2027, and what to ask your waste collector.",
    intro:
      "Salons and barbers produce a mix of packaging, product bottles and hair, with little food waste. Most have until 31 March 2027.",
    wasteStreams: [
      "Dry recycling: empty plastic and metal product containers, cans, paper and card.",
      "Food waste: staff-room food waste, if you produce any.",
      "Residual waste: hair clippings, foils, towels and non-recyclable items.",
      "Clinical or chemical waste (colour, bleach) has separate rules; do not put it in recycling.",
    ],
    tips: [
      "Rinse and empty product bottles before they go in the recycling bin.",
      "Keep foils and colour waste out of recycling.",
      "If you rent a chair, agree with the salon owner who holds the waste contract.",
      "Put a one-page bin guide in the back room.",
    ],
  },
];

export function getSectorPage(slug: string) {
  return SECTOR_PAGES.find((s) => s.slug === slug);
}
