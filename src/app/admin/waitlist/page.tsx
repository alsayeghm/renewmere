import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";

export const metadata = { title: "Waitlist — Renewmere admin", robots: { index: false } };

export default async function AdminWaitlistPage() {
  const supabase = await createServerClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login?next=/admin/waitlist");
  if (!isAdminEmail(userData.user.email)) {
    return (
      <div className="min-h-screen bg-paper">
        <SiteHeader />
        <section className="mx-auto max-w-2xl px-6 py-14 text-center">
          <p className="text-[14px] text-muted">Not authorized.</p>
        </section>
      </div>
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin.from("waitlist").select("*").order("created_at", { ascending: false }).limit(500);

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <section className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-ink">Waitlist ({data?.length ?? 0})</h1>
          <a href="/api/admin/waitlist?format=csv" className="rounded-md border border-border px-3 py-1.5 text-[13px] text-ink">
            Export CSV
          </a>
        </div>
        {error && (
          <p className="mb-4 rounded-md bg-amber-surface p-3 text-[13px] text-ink">
            The waitlist table is not available yet (migration 0015 not applied). Leads are being emailed to
            hello@renewmere.com meanwhile.
          </p>
        )}
        <table className="w-full text-left text-[13px]">
          <thead className="text-muted">
            <tr><th className="py-2">Date</th><th>Email</th><th>Sector</th><th>FTE</th><th>Obligation</th></tr>
          </thead>
          <tbody>
            {(data ?? []).map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="py-2">{new Date(r.created_at).toLocaleDateString("en-GB")}</td>
                <td>{r.email}</td>
                <td>{r.sector ?? ""}</td>
                <td>{r.fte_band}</td>
                <td>{r.module_name} {r.obligation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
