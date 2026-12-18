import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { FTE_BANDS } from "@/lib/catalogue";
import { MICRO_DEADLINE_LABEL } from "@/lib/deadline";
import { renderPlanEmail, sendEmail } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CONSENT_PLAN = "Email me this plan (one email).";
const CONSENT_REMINDERS =
  "Also send deadline reminders 90, 30 and 7 days before 31 March 2027, then an annual review. Unsubscribe any time.";

export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = String(b.email ?? "").trim().toLowerCase();
  const fteBand = String(b.fteBand ?? "");
  if (!EMAIL_RE.test(email) || email.length > 200 || !FTE_BANDS.some((x) => x.value === fteBand)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const sector = String(b.sector ?? "").slice(0, 80);
  const headline = String(b.headline ?? "").slice(0, 120);
  const area = b.postcodeArea ? String(b.postcodeArea).slice(0, 2).toUpperCase() : null;
  const remindersOptIn = b.remindersOptIn === true;
  const source = String(b.source ?? "precheck").slice(0, 40);
  const partnerRaw = String(b.partner ?? "");
  const partner = /^[a-z0-9_-]{1,40}$/i.test(partnerRaw) ? partnerRaw : null;

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("plan_emails")
    .select("id, unsub_token, unsubscribed_at, reminders_opt_in")
    .ilike("email", email)
    .maybeSingle();

  let token: string | null = null;
  let suppressed = false;

  if (existing) {
    token = existing.unsub_token;
    suppressed = !!existing.unsubscribed_at;
    // Never re-subscribe someone who unsubscribed, and never upgrade consent silently
    // beyond what they just ticked.
    if (!suppressed && remindersOptIn && !existing.reminders_opt_in) {
      await admin
        .from("plan_emails")
        .update({ reminders_opt_in: true, consent_text: CONSENT_REMINDERS, consent_at: new Date().toISOString() })
        .eq("id", existing.id);
    }
  } else {
    const { data: inserted, error } = await admin
      .from("plan_emails")
      .insert({
        email,
        sector,
        fte_band: fteBand,
        postcode_area: area,
        headline,
        reminders_opt_in: remindersOptIn,
        consent_text: remindersOptIn ? `${CONSENT_PLAN} ${CONSENT_REMINDERS}` : CONSENT_PLAN,
        source,
        partner,
      })
      .select("unsub_token")
      .single();
    if (error || !inserted) {
      // Table not migrated: don't pretend we saved consent, and don't send an email we can't unsubscribe.
      return NextResponse.json({ error: "unavailable" }, { status: 503 });
    }
    token = inserted.unsub_token;
  }

  if (suppressed || !token) return NextResponse.json({ ok: true, sent: false });

  await sendEmail(email, "Your Simpler Recycling plan", {
    html: renderPlanEmail({
      headline: headline || "Your headline result",
      sector: sector || "Your business",
      deadlineLabel: MICRO_DEADLINE_LABEL,
      remindersOptIn,
      unsubToken: token,
    }),
  });
  return NextResponse.json({ ok: true, sent: true });
}
