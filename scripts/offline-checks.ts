// DB-free checks: pricing, gating, template completeness. Run: npx tsx scripts/offline-checks.ts
import { priceCart, SELLABLE_OBLIGATION_KEYS, MODULE_COUNT, OBLIGATION_COUNT, getProduct, productForObligation } from "../src/lib/catalogue";
import { STEP_TEMPLATES, templateFor } from "../src/lib/stepTemplates";
import { MODULES } from "../src/lib/modules";

const out: Record<string, unknown> = {};
out.counts = { MODULE_COUNT, OBLIGATION_COUNT };
out.templates = Object.fromEntries(Object.entries(STEP_TEMPLATES).map(([k, v]) => [k, v.length]));
const problems: string[] = [];
for (const [k, steps] of Object.entries(STEP_TEMPLATES)) {
  steps.forEach((s, i) => {
    if (!s.title || !s.description) problems.push(`${k} step ${i}: missing title/description`);
  });
  if (!steps.some((s) => s.customer_prompt) && !k.startsWith("monitoring") && !k.startsWith("addon"))
    problems.push(`${k}: no customer prompt anywhere`);
}
out.templateProblems = problems;
// Every sellable product must have a template
const sellable = ["pack::simpler-recycling", "addon::human-review", "monitoring::monthly", "monitoring::annual", ...SELLABLE_OBLIGATION_KEYS];
out.sellableWithoutTemplate = sellable.filter((k) => !templateFor(k));
// Un-templated obligations (waitlist only)
const waitlist: string[] = [];
for (const m of MODULES) for (const o of m.evaluate(m.initialAnswers).obligations) {
  if (!productForObligation(m.regulationName, o.id)) waitlist.push(`${m.regulationName}::${o.id}`);
}
out.waitlistOnlyCount = waitlist.length;
out.pricing = {
  pack: priceCart(["pack::simpler-recycling"]),
  packReview: priceCart(["pack::simpler-recycling", "addon::human-review"]),
  packMonthly: priceCart(["pack::simpler-recycling", "monitoring::monthly"]),
  annual: priceCart(["monitoring::annual"]),
  fiveObligations: priceCart(SELLABLE_OBLIGATION_KEYS),
  nonTemplated: priceCart(["Hazardous waste::O1"]),
  reviewNoPack: priceCart(["addon::human-review"]),
  twoMonitoring: priceCart(["monitoring::monthly", "monitoring::annual"]),
};
const p = out.pricing as Record<string, any>; for (const k of Object.keys(p)) p[k] = p[k].ok ? { ok: true, totals: p[k].totals, items: p[k].items.map((i: any) => i.pricePence) } : p[k]; console.log(JSON.stringify(out));
