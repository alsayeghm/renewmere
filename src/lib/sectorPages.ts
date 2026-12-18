export const GOVUK_SR_URL = "https://www.gov.uk/guidance/simpler-recycling-workplace-recycling-in-england";
export const GOVUK_SR_LABEL = "GOV.UK: Simpler recycling, workplace recycling in England (last updated 3 October 2025)";
export const GOVUK_WASTE_URL = "https://www.gov.uk/dispose-business-commercial-waste";
export const GOVUK_WASTE_LABEL = "GOV.UK: Dispose of business or commercial waste";

export type SectorPage = {
  slug: string;
  name: string;
  title: string;
  description: string;
  intro: string;
  /** Worked headcount example, shown under "Which date applies". */
  fteExample: string;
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
      "Food waste is a café's biggest stream and its biggest risk. From 31 March 2027 (fewer than 10 full-time equivalent staff) it must be collected separately, and a contaminated food-waste bin can mean a rejected collection.",
    fteExample: "A single café with 7 full-time equivalent staff has until 31 March 2027. A business with two cafés and 6 staff in each has 12 in total, so it is not a micro-firm and is already in scope.",
    wasteStreams: [
      "Food waste: plate scrapings, prep off-cuts, spoiled stock and used coffee grounds.",
      "Dry recycling: glass bottles, cans, plastic bottles and containers, paper and card (boxes, menus).",
      "Residual waste: what is left, such as dirty wrappers and non-recyclable items.",
      "Plastic film and flexibles (bags, wrap): the GOV.UK workplace guidance does not set out a separate date for these. Check it before you plan for them.",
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
      "Cardboard, plastic wrap and customer waste: retail's recycling problem is volume in small spaces. If you employ fewer than 10 full-time equivalent staff across the business, you have until 31 March 2027.",
    fteExample: "A shop with 4 full-time and 4 part-time staff working half hours counts as 6 full-time equivalents. Three shops with 5 staff each count as 15, so the business is already in scope.",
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
      "Small team, mixed waste: foils, colour tubes, hair, general waste. The rules still apply from 31 March 2027 if you have fewer than 10 full-time equivalent staff, and the setup is simpler than you might think.",
    fteExample: "Self-employed chair renters, contractors and volunteers do not count towards the total, but your own employees do. Count part-timers as a fraction based on their hours.",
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

export const COMMON_COLLECTOR_QUESTIONS = [
  "Are you a registered waste carrier? Give me your registration number.",
  "Which streams will you collect (food, dry recycling, general), and on which days?",
  "Do the streams on my contract match the bins on site?",
  "What happens if a bin is contaminated: do you reject it, charge extra, or tell me?",
  "What paperwork do you give me, and how often?",
];

export const COMMON_EVIDENCE = [
  "Your collector's contract or service confirmation, with the streams listed",
  "The collector's waste carrier registration",
  "Photos of labelled bins and signage",
  "A record that staff were briefed (date and who)",
  "Your headcount calculation (full-time equivalents across the whole business)",
];

export const COMMON_MISTAKES = [
  "Counting staff per site instead of across the whole business.",
  "Putting food waste in the general waste bin.",
  "A collector contract whose streams do not match the bins you actually have.",
  "Bins with no signage, so contamination creeps in.",
];
