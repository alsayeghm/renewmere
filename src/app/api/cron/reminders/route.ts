import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { MICRO_DEADLINE, MICRO_DEADLINE_LABEL, REMINDER_MILESTONES } from "@/lib/deadline";
import { renderReminderEmail, sendEmail } from "@/lib/email";

const DAY = 86400000;

/** Daily cron. DRY RUN unless REMINDERS_LIVE=1. Only opted-in, non-unsubscribed, under-10-FTE rows. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  const live = process.env.REMINDERS_LIVE === "1";
  // Dry-run only: ?asOf=YYYY-MM-DD lets a rehearsal check the milestone window. Ignored when live.
  const asOf = !live ? new URL(request.url).searchParams.get("asOf") : null;
  const now = asOf && /^\d{4}-\d{2}-\d{2}$/.test(asOf) ? new Date(`${asOf}T00:00:00Z`) : new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  // Milestones that are currently due: today is on/after the milestone date and within 3 days of it.
  const due = REMINDER_MILESTONES.filter((m) => {
    const at = MICRO_DEADLINE.getTime() - m.days * DAY;
    return today >= at && today <= at + 3 * DAY;
  });
  if (due.length === 0) return NextResponse.json({ live, due: [], sent: 0, would_send: 0 });

  const admin = createAdminClient();
  const { data: rows, error } = await admin
    .from("plan_emails")
    .select("id, email, unsub_token, reminders_sent")
    .eq("reminders_opt_in", true)
    .eq("fte_band", "under10")
    .is("unsubscribed_at", null);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sent = 0;
  let wouldSend = 0;
  for (const row of rows ?? []) {
    const done: string[] = row.reminders_sent ?? [];
    const m = due.find((x) => !done.includes(x.id));
    if (!m) continue;
    wouldSend++;
    if (!live) continue;
    await sendEmail(row.email, `${m.days} days to the Simpler Recycling deadline`, {
      html: renderReminderEmail({ daysLeft: m.days, deadlineLabel: MICRO_DEADLINE_LABEL, unsubToken: row.unsub_token }),
    });
    await admin.from("plan_emails").update({ reminders_sent: [...done, m.id] }).eq("id", row.id);
    sent++;
  }
  return NextResponse.json({ live, due: due.map((d) => d.id), sent, would_send: wouldSend });
}
