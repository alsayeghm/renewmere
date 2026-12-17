import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { EVENT_NAMES, recordEvent, type EventName } from "@/lib/events";

export async function POST(request: Request) {
  let body: { name?: string; props?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!body.name || !(EVENT_NAMES as readonly string[]).includes(body.name)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const props: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body.props ?? {}).slice(0, 8)) {
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      props[k] = typeof v === "string" ? v.slice(0, 80) : v;
    }
  }
  await recordEvent(createAdminClient(), body.name as EventName, props);
  return NextResponse.json({ ok: true });
}
