import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";

function csvCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // defuse spreadsheet formulas
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  const supabase = await createServerClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!isAdminEmail(userData.user?.email)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const { data, error } = await createAdminClient().from("waitlist").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const head = ["created_at", "email", "sector", "fte_band", "module_name", "obligation"];
  const lines = [head.join(",")].concat((data ?? []).map((r) => head.map((h) => csvCell((r as Record<string, unknown>)[h])).join(",")));
  return new NextResponse(lines.join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="waitlist.csv"' },
  });
}
