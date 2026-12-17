import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { FTE_BANDS } from "@/lib/catalogue";
import { sendEmail } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = String(b.email ?? "").trim().toLowerCase();
  const fteBand = String(b.fteBand ?? "");
  const sector = b.sector ? String(b.sector).slice(0, 80) : null;
  const moduleName = String(b.moduleName ?? "").slice(0, 160);
  const obligation = String(b.obligation ?? "").slice(0, 200);
  if (!EMAIL_RE.test(email) || email.length > 200 || !FTE_BANDS.some((x) => x.value === fteBand)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("waitlist")
    .insert({ email, sector, fte_band: fteBand, module_name: moduleName, obligation });

  // If the table is not migrated yet, never lose the lead: copy it to the
  // company inbox (hello@renewmere.com) so it can be added by hand.
  if (error) {
    await sendEmail("hello@renewmere.com", "Waitlist signup (table not migrated)", {
      text: `${email} | ${sector ?? "?"} | ${fteBand} | ${moduleName} | ${obligation}`,
    });
    return NextResponse.json({ ok: true, stored: false });
  }
  return NextResponse.json({ ok: true, stored: true });
}
