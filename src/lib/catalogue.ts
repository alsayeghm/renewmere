import { MODULES } from "@/lib/modules";
import type { BillingType } from "@/lib/modules/types";
import { OBLIGATION_PRICES, PRICES } from "@/lib/pricing";

/** Audited counts — derived from the module registry so site copy can never drift. */
export const MODULE_COUNT = MODULES.length;
export const OBLIGATION_COUNT = MODULES.reduce(
  (n, m) => n + m.evaluate(m.initialAnswers).obligations.length,
  0,
);

export const SR_MODULE = "Separation of Waste (England) Regulations";
export const SR_PACK_KEY = "pack::simpler-recycling";
export const REVIEW_KEY = "addon::human-review";
export const MONITORING_MONTHLY_KEY = "monitoring::monthly";
export const MONITORING_ANNUAL_KEY = "monitoring::annual";

export type ProductKind = "pack" | "obligation" | "addon" | "monitoring";

export type Product = {
  key: string;
  kind: ProductKind;
  title: string;
  moduleName: string;
  billing: BillingType;
  basePence: number;
};

export type CartItem = {
  key: string;
  moduleName: string;
  title: string;
  billing: BillingType;
  pricePence: number;
};

const PRODUCTS: Record<string, Product> = {
  [SR_PACK_KEY]: {
    key: SR_PACK_KEY,
    kind: "pack",
    title: "Simpler Recycling Compliance Pack",
    moduleName: SR_MODULE,
    billing: "one_time",
    basePence: PRICES.pack,
  },
  [REVIEW_KEY]: {
    key: REVIEW_KEY,
    kind: "addon",
    title: "Human Review of your Simpler Recycling evidence",
    moduleName: SR_MODULE,
    billing: "one_time",
    basePence: PRICES.reviewAddon,
  },
  [MONITORING_MONTHLY_KEY]: {
    key: MONITORING_MONTHLY_KEY,
    kind: "monitoring",
    title: "Compliance monitoring & deadline reminders (monthly)",
    moduleName: "Renewmere monitoring",
    billing: "recurring",
    basePence: PRICES.monitoringMonthly,
  },
  [MONITORING_ANNUAL_KEY]: {
    key: MONITORING_ANNUAL_KEY,
    kind: "monitoring",
    title: "Compliance monitoring & deadline reminders (annual)",
    moduleName: "Renewmere monitoring",
    billing: "annual",
    basePence: PRICES.monitoringAnnual,
  },
};

// Individually sold, fully-templated obligations (see stepTemplates.ts).
for (const [obKey, pence] of Object.entries(OBLIGATION_PRICES)) {
  const [moduleName, oid] = obKey.split("::");
  const mod = MODULES.find((m) => m.regulationName === moduleName);
  const ob = mod?.evaluate(mod.initialAnswers).obligations.find((o) => o.id === oid);
  if (!mod || !ob) continue;
  PRODUCTS[obKey] = {
    key: obKey,
    kind: "obligation",
    title: ob.title,
    moduleName,
    billing: "one_time",
    basePence: pence,
  };
}

export function getProduct(key: string): Product | undefined {
  return PRODUCTS[key];
}

export const SELLABLE_OBLIGATION_KEYS = Object.values(PRODUCTS)
  .filter((p) => p.kind === "obligation")
  .map((p) => p.key);

/** Which product (if any) buys fulfilment for a checker obligation. null = waitlist only. */
export function productForObligation(moduleName: string, obligationId: string): Product | null {
  if (moduleName === SR_MODULE) return PRODUCTS[SR_PACK_KEY];
  return PRODUCTS[`${moduleName}::${obligationId}`] ?? null;
}

export function toCartItem(p: Product, pricePence = p.basePence): CartItem {
  return { key: p.key, moduleName: p.moduleName, title: p.title, billing: p.billing, pricePence };
}

export type PricedCart =
  | { ok: true; items: CartItem[]; totals: Record<BillingType, number> }
  | { ok: false; error: string };

/**
 * Prices a cart of product keys. Used by the checker UI (display) and by the
 * checkout route (authoritative — client-sent prices are never trusted).
 */
export function priceCart(keys: string[]): PricedCart {
  const unique = [...new Set(keys)];
  const products: Product[] = [];
  for (const k of unique) {
    const p = PRODUCTS[k];
    if (!p) return { ok: false, error: `not_sellable:${k}` };
    products.push(p);
  }
  if (products.length === 0) return { ok: false, error: "empty_cart" };
  const hasPack = products.some((p) => p.kind === "pack");
  if (products.some((p) => p.kind === "addon") && !hasPack) {
    return { ok: false, error: "review_requires_pack" };
  }
  if (products.filter((p) => p.kind === "monitoring").length > 1) {
    return { ok: false, error: "one_monitoring_plan_only" };
  }

  // Additional obligations: highest price at full, 2nd+ at the approved discount.
  const additional = products.filter((p) => p.kind === "obligation").sort((a, b) => b.basePence - a.basePence);
  const priceByKey = new Map<string, number>();
  additional.forEach((p, i) =>
    priceByKey.set(p.key, i === 0 ? p.basePence : Math.round(p.basePence * (1 - PRICES.additionalObligationDiscount))),
  );

  const items = products.map((p) => toCartItem(p, priceByKey.get(p.key) ?? p.basePence));
  const totals: Record<BillingType, number> = { one_time: 0, annual: 0, recurring: 0 };
  for (const i of items) totals[i.billing] += i.pricePence;
  return { ok: true, items, totals };
}

export const FTE_BANDS = [
  { value: "under10", label: "Under 10 (micro)" },
  { value: "10to49", label: "10–49" },
  { value: "50to249", label: "50–249" },
  { value: "250plus", label: "250+" },
] as const;

export function fteBandFromHeadcount(n: number | null | undefined): string | null {
  if (n == null || Number.isNaN(n)) return null;
  if (n < 10) return "under10";
  if (n < 50) return "10to49";
  if (n < 250) return "50to249";
  return "250plus";
}
