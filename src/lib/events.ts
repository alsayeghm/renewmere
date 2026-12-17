import type { SupabaseClient } from "@supabase/supabase-js";

export const EVENT_NAMES = [
  "precheck_start",
  "precheck_complete",
  "checker_complete",
  "email_capture",
  "signup",
  "checkout_start",
  "paid",
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

/**
 * First-party conversion events. No third-party scripts, no cookies, no
 * identifiers beyond what the caller passes (never an email). Failure to
 * record must never break a user flow, so errors are swallowed.
 */
export async function recordEvent(
  admin: SupabaseClient,
  name: EventName,
  props: Record<string, unknown> = {},
): Promise<void> {
  try {
    await admin.from("analytics_events").insert({ name, props });
  } catch {
    // table not migrated yet or transient failure — ignore
  }
}
