import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordEvent } from "@/lib/events";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/check";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // First-time OAuth sign-in (account created in the last 2 minutes) counts as a signup event.
      const { data: userData } = await supabase.auth.getUser();
      const created = userData.user?.created_at ? new Date(userData.user.created_at).getTime() : 0;
      const provider = userData.user?.app_metadata?.provider;
      if (provider && provider !== "email" && Date.now() - created < 120_000) {
        await recordEvent(createAdminClient(), "signup", { method: provider });
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
