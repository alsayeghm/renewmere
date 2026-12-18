/** Simpler Recycling dates for workplaces in England (source: GOV.UK, "Simpler recycling: workplace recycling in England"). */
export const MICRO_DEADLINE = new Date(Date.UTC(2027, 2, 31)); // 31 March 2027 — businesses under 10 FTE
export const LARGER_DEADLINE_LABEL = "31 March 2025";
export const MICRO_DEADLINE_LABEL = "31 March 2027";
export const GUIDANCE_CHECKED = "18 December 2026";

/** 90, 30 and 7 days before the micro-business deadline. */
export const REMINDER_MILESTONES = [
  { id: "d90", days: 90 },
  { id: "d30", days: 30 },
  { id: "d7", days: 7 },
] as const;

export function daysUntilDeadline(from = new Date()): number {
  const today = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  return Math.round((MICRO_DEADLINE.getTime() - today) / 86400000);
}

/** Postcode areas that are in Scotland, Wales or Northern Ireland (England only for now). */
const DEVOLVED_AREAS = new Set([
  "AB","DD","DG","EH","FK","G","HS","IV","KA","KW","KY","ML","PA","PH","TD","ZE",
  "CF","LD","LL","NP","SA","BT",
]);
/** Areas that straddle the England border — ask the user to use the full checker instead of guessing. */
const BORDER_AREAS = new Set(["CH","SY","HR","GL","TF"]);

export function postcodeArea(input: string): string | null {
  const m = input.trim().toUpperCase().match(/^([A-Z]{1,2})\d/);
  return m ? m[1] : null;
}

export function postcodeRegion(area: string | null): "england" | "outside" | "border" | "unknown" {
  if (!area) return "unknown";
  if (DEVOLVED_AREAS.has(area)) return "outside";
  if (BORDER_AREAS.has(area)) return "border";
  return "england";
}
