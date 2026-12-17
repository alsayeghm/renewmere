import { BillingType } from "@/lib/modules/types";

/**
 * Single source of truth for what Renewmere charges (owner-approved
 * 18 Dec 2026). All amounts in pence, GBP. Test-mode Stripe only until the
 * owner reconnects live mode — prices are sent to Stripe as inline price_data
 * computed server-side from this file, so changing a number here changes both
 * the site and what Checkout charges.
 */
export const PRICES = {
  /** Simpler Recycling Compliance Pack — one-off, paid up front. */
  pack: 14900,
  /** Pack + Human Review bundle price (what the customer sees). */
  packWithReview: 29900,
  /** Human Review add-on = bundle minus pack. Only sold alongside the pack. */
  reviewAddon: 29900 - 14900,
  /** Ongoing monitoring + deadline reminders, per business. */
  monitoringMonthly: 2900,
  monitoringAnnual: 24900,
  /** Free trial applies to the monitoring (subscription) leg only. */
  trialDays: 7,
  /** Second and later additional obligations in one cart are discounted. */
  additionalObligationDiscount: 0.5,
} as const;

/** Per-obligation prices for the templated, individually sold obligations (£99–£180 band). */
export const OBLIGATION_PRICES = {
  "Water pollution offence (controlled waters)::O1": 15000,
  "Waste Electrical and Electronic Equipment Regulations::O2": 18000,
  "Landfill Tax, Finance Act 1996 Part III::O1": 9900,
  "Contaminated Land Regime, EPA 1990 Part 2A::O1": 12000,
  "Plastic Packaging Tax::O2": 9900,
} as const;

export const BILLING_LABEL: Record<BillingType, string> = {
  one_time: "one-off",
  annual: "per year",
  recurring: "per month",
};

export function formatGBP(pence: number): string {
  return `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}
