import {
  MONITORING_ANNUAL_KEY,
  MONITORING_MONTHLY_KEY,
  REVIEW_KEY,
  SR_PACK_KEY,
} from "@/lib/catalogue";

export type StepTemplate = {
  title: string;
  description: string;
  /** Only set when the step genuinely needs something from the customer. */
  customer_prompt?: string;
};

const MONITORING_STEPS: StepTemplate[] = [
  {
    title: "Monitoring is active",
    description:
      "We track your obligations and email you before key dates: 90, 30 and 7 days before the 31 March 2027 Simpler Recycling deadline for businesses under 10 staff, then an annual review. Unsubscribe any time from any reminder email.",
  },
];

/**
 * Step templates, keyed by catalogue product key. These are the ONLY products
 * sold — a product without a template here must never be purchasable (the
 * catalogue and the checkout route both enforce that via priceCart()).
 */
export const STEP_TEMPLATES: Record<string, StepTemplate[]> = {
  [SR_PACK_KEY]: [
    {
      title: "Confirm eligibility and headcount",
      description:
        "Which Simpler Recycling date applies depends on headcount across all your sites in England: businesses with fewer than 10 full-time equivalent staff must comply from 31 March 2027; larger workplaces were required from 31 March 2025.",
      customer_prompt:
        "How many full-time-equivalent staff work for your business across ALL sites in England (count part-timers as a fraction), and how many sites do you operate?",
    },
    {
      title: "Waste audit",
      description:
        "A short audit of what you throw away and how it is collected today. We use it to work out which of the required streams (food waste, paper and card, plastic/metal/glass, residual) apply to you.",
      customer_prompt:
        "For each waste stream you produce (general waste, paper/card, plastic/metal/glass, food waste), tell us roughly how big the bins are and how often they are collected today. Rough answers are fine.",
    },
    {
      title: "Bin and signage pack",
      description:
        "We prepare a printable pack for your site: bin labels for each stream, a what-goes-where guide and a simple layout suggestion. Delivered to your dashboard when ready — nothing for you to do until it appears.",
    },
    {
      title: "Collector questions and contract check",
      description:
        "Your collector must be a registered waste carrier and must be able to collect the separate streams you need. We give you a short list of questions to put to them and check your contract against it.",
      customer_prompt:
        "Upload your current waste contract or your latest collection invoice (or tell us your collector's name). We will check their registered waste carrier number and that your service covers the separate streams.",
    },
    {
      title: "Staff brief",
      description:
        "A one-page staff brief explaining the new bins and what goes in each, ready to print or send round. Delivered to your dashboard when ready.",
    },
    {
      title: "Evidence checklist",
      description:
        "Keep a small evidence file in case the Environment Agency or your local authority asks: collector registration number, contract or collection note, photos of labelled bins, and the date staff were briefed.",
      customer_prompt:
        "Upload the evidence we listed: a photo of your labelled bins, your collector's registered carrier number, and tell us the date your staff were briefed.",
    },
    {
      title: "Go-live confirmation",
      description:
        "The last step: confirm the date your separated collections start so we can record you as compliant and start your reminders.",
      customer_prompt: "On what date did (or will) your separated collections start? Reply with the date.",
    },
    {
      title: "Monitoring reminders",
      description:
        "After go-live we keep an eye on your deadline: reminders at 90, 30 and 7 days before 31 March 2027 (if you are a micro-business), then an annual review. Included for 12 months with the Pack; continue with a monitoring plan afterwards.",
    },
  ],
  [REVIEW_KEY]: [
    {
      title: "Evidence review",
      description:
        "A person reads the evidence you submitted for the Compliance Pack and checks it against the regulations. Starts once your evidence checklist is submitted.",
    },
    {
      title: "Review feedback",
      description:
        "You receive written feedback on your dashboard: what is in order, and anything to fix before an inspector would ask.",
    },
  ],
  [MONITORING_MONTHLY_KEY]: MONITORING_STEPS,
  [MONITORING_ANNUAL_KEY]: MONITORING_STEPS,

  "Water pollution offence (controlled waters)::O1": [
    {
      title: "Map your site's drainage",
      description:
        "Whether water from your yard, roof or car park can reach a river, ditch or surface-water drain (rather than the foul sewer) decides everything else.",
      customer_prompt:
        "Does water from your yard, roof or car park drain to a river, ditch or surface-water drain, or entirely to the foul sewer? A site plan or drainage survey helps if you have one.",
    },
    {
      title: "Check bunding on stored oil, fuel and chemicals",
      description:
        "More than 200 litres stored outdoors, or anywhere a leak could reach a drain, should sit in a bund holding at least 110% of the largest container.",
      customer_prompt:
        "If you store more than 200 litres of oil, fuel or chemicals, send a photo of the storage and tell us whether it is bunded.",
    },
    {
      title: "Confirm washwater routing",
      description: "Washwater from vehicles, equipment or outdoor cleaning must not go to a surface-water drain.",
      customer_prompt:
        "If you wash vehicles, equipment or outdoor surfaces, where does the washwater go: the foul sewer or a surface-water drain?",
    },
    {
      title: "Spill-response plan",
      description:
        "We draft a short spill-response plan and kit list for your site and put it on your dashboard for you to adopt.",
    },
  ],
  "Waste Electrical and Electronic Equipment Regulations::O2": [
    {
      title: "Confirm your take-back arrangement",
      description:
        "Retailers of electrical equipment must offer free take-back of customers' old items, or join the Distributor Takeback Scheme. Vape retailers must offer their own take-back regardless of scheme membership.",
      customer_prompt:
        "Do you currently take back customers' old electrical items in store or by post, or are you a member of the Distributor Takeback Scheme? If you sell vapes, also tell us how you take back waste vapes.",
    },
    {
      title: "Set up take-back cover",
      description:
        "If you have no arrangement, we explain the options (joining the scheme or in-store take-back) and record which you choose. Nothing for you to do until we post the options.",
    },
    {
      title: "Display the take-back notice",
      description: "Customers must be told take-back is available, at the point of sale and on your website.",
      customer_prompt:
        "Once you have displayed the take-back notice in store and on your website, tell us where it is displayed.",
    },
  ],
  "Landfill Tax, Finance Act 1996 Part III::O1": [
    {
      title: "Confirm whether you operate a disposal site",
      description:
        "This duty only applies to businesses that own or operate a licensed landfill or disposal site themselves. If you use a waste contractor or skip company, the tax is handled by them.",
      customer_prompt:
        "Do you own or operate a licensed landfill site, or dispose of waste into your own land or quarry void under an environmental permit, rather than using a waste contractor?",
    },
    {
      title: "Check your HMRC registration",
      description:
        "Operators of taxable disposal sites must be registered with HMRC for Landfill Tax. We check what you hold against the GOV.UK guidance on registering and accounting for the tax.",
      customer_prompt:
        "Are you registered with HMRC for Landfill Tax? If yes, send your registration number or the date you registered. If you are unsure, say so.",
    },
    {
      title: "Review how waste is classified and recorded",
      description:
        "Waste disposed of is charged at a standard or lower rate depending on what it is, and the rates change each April. We review how you classify loads and what records you keep, using the current GOV.UK rates.",
      customer_prompt:
        "How do you record the type and weight of waste received or disposed of at the site (weighbridge tickets, waste transfer notes, a software system)? Describe it, or attach a sample record.",
    },
    {
      title: "Returns and payment calendar",
      description:
        "Returns are due on a regular cycle set by HMRC. We set out your cycle and the evidence to keep so returns and payments are on time.",
      customer_prompt:
        "When did you last file a Landfill Tax return, and are any returns overdue? Tell us the date.",
    },
  ],
  "Contaminated Land Regime, EPA 1990 Part 2A::O1": [
    {
      title: "Site history and transaction check",
      description:
        "A liability-awareness check under Part 2A of the Environmental Protection Act 1990, not an ongoing licence. The aim is to flag risk early, especially around buying, selling or leasing land.",
      customer_prompt:
        "Are you buying, selling, leasing or developing your site? Do you know of heavy industrial use, fuel or chemical storage, or landfilling at the site, by you or a previous occupier?",
    },
    {
      title: "Gather what you already hold",
      description:
        "Survey reports, previous environmental searches, planning conditions, tank or storage records and lease clauses on contamination all matter. We list what to collect so nothing is missed.",
      customer_prompt:
        "Do you hold any environmental reports, ground investigation, tank or fuel storage records, or lease clauses about contamination? Attach what you have, or say none.",
    },
    {
      title: "Risk summary and next-step options",
      description:
        "We summarise the risk indicators from your answers and explain the usual options: a desk-study by a qualified consultant, asking the seller or landlord for reports, or contacting your local authority. This is guidance, not a site assessment.",
    },
    {
      title: "Record your decision",
      description:
        "Record what you decided and why, and keep it with the property file. This is the evidence you would show a buyer, lender or the local authority.",
      customer_prompt:
        "Tell us what you decided to do (for example commission a desk study, ask for reports, accept the risk) and the date.",
    },
  ],
  "Plastic Packaging Tax::O2": [
    {
      title: "Audit the single-use plastics you supply",
      description:
        "Single-use plastic cutlery, balloon sticks and polystyrene food and drink containers are banned in England. Plastic plates, bowls and trays are restricted unless sold business-to-business or used as packaging for pre-filled food.",
      customer_prompt:
        "Do you supply single-use plastic cutlery, plates, bowls, trays, balloon sticks or polystyrene food or drink containers to customers? If only plates, bowls or trays, are they sold business-to-business or used as packaging for pre-filled food?",
    },
    {
      title: "Check supplier stock and orders",
      description:
        "Banned items often come in through regular supplier orders. We check your current stock and standing orders against the list.",
      customer_prompt:
        "Send your most recent supplier order or product list for takeaway and catering items, or list the items and suppliers.",
    },
    {
      title: "Switch to compliant alternatives",
      description: "We point you to compliant alternatives for anything flagged in the audit.",
      customer_prompt: "Once you have switched any banned items to alternatives, tell us what you switched to.",
    },
  ],
};

export function templateFor(productKey: string): StepTemplate[] | undefined {
  return STEP_TEMPLATES[productKey];
}
