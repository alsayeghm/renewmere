"use client";

import { useState } from "react";
import { FTE_BANDS } from "@/lib/catalogue";
import { track } from "@/lib/track";

export function WaitlistForm({
  moduleName,
  obligation,
  sector,
  fteBand,
}: {
  moduleName: string;
  obligation: string;
  sector: string | null;
  fteBand: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [band, setBand] = useState(fteBand ?? "");
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("saving");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, sector, fteBand: band, moduleName, obligation }),
      });
      if (!res.ok) throw new Error("failed");
      track("email_capture", { source: "waitlist" });
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className="mt-3 border-t border-border pt-3 text-[13px] text-ink">
        You&apos;re on the list — we&apos;ll email you once when this obligation goes live. No marketing.
      </p>
    );
  }

  return (
    <div className="mt-3 border-t border-border pt-3">
      <p className="mb-2 text-[13px] text-muted">
        We don&apos;t fulfil this one yet. Join the waitlist, or ask us to review it for you.
      </p>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-md border border-accent px-4 py-2 text-[13px] font-semibold text-accent hover:bg-[color-mix(in_srgb,var(--accent)_10%,var(--surface))]"
        >
          Join the waitlist →
        </button>
      ) : (
        <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input
            type="email"
            required
            placeholder="Work email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-md border border-border bg-paper px-3 py-2 text-[13px] text-ink"
          />
          <select
            required
            value={band}
            onChange={(e) => setBand(e.target.value)}
            aria-label="Business size (FTE)"
            className="rounded-md border border-border bg-paper px-3 py-2 text-[13px] text-ink"
          >
            <option value="">Staff (FTE)…</option>
            {FTE_BANDS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={state === "saving"}
            className="rounded-md bg-accent px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {state === "saving" ? "Saving…" : "Notify me"}
          </button>
          <p className="text-[11.5px] text-muted sm:col-span-3">
            One email when this goes live, from GoldenPass Ltd (Renewmere). No marketing, no sharing. See our{" "}
            <a href="/privacy" className="underline">
              privacy policy
            </a>
            .
          </p>
          {state === "error" && (
            <p className="text-[12px] text-danger sm:col-span-3">Couldn&apos;t save — please try again.</p>
          )}
        </form>
      )}
    </div>
  );
}
