import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = { title: "Page not found — Renewmere" };

export default function NotFound() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <section className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="mb-3 text-3xl font-bold text-ink">We can&apos;t find that page</h1>
        <p className="mb-6 text-muted">It may have moved. Try the free check or head home.</p>
        <Link href="/pre-check" className="mr-3 rounded-md bg-accent px-5 py-2.5 text-[14px] font-semibold text-white">
          Free 60-second check
        </Link>
        <Link href="/" className="text-[14px] text-accent underline">Home</Link>
      </section>
      <SiteFooter />
    </div>
  );
}
