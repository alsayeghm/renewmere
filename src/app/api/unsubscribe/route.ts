import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID_RE = /^[0-9a-f-]{36}$/i;

async function unsubscribe(token: string) {
  if (!UUID_RE.test(token)) return false;
  const admin = createAdminClient();
  const { error } = await admin
    .from("plan_emails")
    .update({ unsubscribed_at: new Date().toISOString(), reminders_opt_in: false })
    .eq("unsub_token", token);
  return !error;
}

// One-click unsubscribe (RFC 8058 style): POST with token in query or body.
export async function POST(request: Request) {
  const url = new URL(request.url);
  let token = url.searchParams.get("token") ?? "";
  if (!token) {
    const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    token = String(b.token ?? "");
  }
  const ok = await unsubscribe(token);
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
