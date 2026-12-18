import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { UnsubscribeButton } from "@/components/UnsubscribeButton";

export const metadata = {
  title: "Unsubscribe — Renewmere",
  robots: { index: false, follow: false },
};

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <section className="mx-auto max-w-xl px-6 py-20">
        <h1 className="mb-3 text-2xl font-bold text-ink">Unsubscribe</h1>
        <p className="mb-6 text-[14px] text-muted">
          Confirm below and we will stop all Renewmere plan and reminder emails to this address.
        </p>
        {token ? (
          <UnsubscribeButton token={token} />
        ) : (
          <p className="text-[14px] text-muted">
            This link is missing its token. Email hello@renewmere.com and we will remove you by hand.
          </p>
        )}
      </section>
      <SiteFooter />
    </div>
  );
}
