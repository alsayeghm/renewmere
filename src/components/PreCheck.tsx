"use client";

import { useState } from "react";
import Link from "next/link";
import { RagChip } from "@/components/RagChip";
import { FTE_BANDS } from "@/lib/catalogue";
import {
  daysUntilDeadline,
  MICRO_DEADLINE_LABEL,
  LARGER_DEADLINE_LABEL,
  postcodeArea,
  postcodeRegion,
} from "@/lib/deadline";
import { MODULES } from "@/lib/modules";
import { track } from "@/lib/track";
import type { RAG } from "@/lib/modules/types";

const SECTORS = [...new Set(MODULES.flatMap((m) => m.sectors))];
const RECYCLING = [
  { value: "all", label: "Yes: food, paper/card, plastic/metal/glass and general waste are all kept separate" },
  { value: "some", label: "Partly: some streams are separated, some are mixed" },
  { value: "none", label: "No: it mostly goes in one general waste bin" },
  { value: "unsure", label: "I'm not sure" },
];

type Result = { rag: RAG; headline: string; detail: string; outside: boolean };

function evaluate(fte: string, recycling: string, region: ReturnType<typeof postcodeRegion>): Result {
  if (region === "outside") {
    return {
      rag: "amber",
      outside: true,
      headline: "Outside England",
      detail:
        "Simpler Recycling applies in England. Wales, Scotland and Northern Ireland have their own rules, which we don't cover yet.",
    };
  }
  const micro = fte === "under10";
  const deadline = micro
    ? `${MICRO_DEADLINE_LABEL} (${daysUntilDeadline()} days away)`
    : `${LARGER_DEADLINE_LABEL}, already in force`;
  let rag: RAG;
  if (recycling === "all") rag = "green";
  else if (!micro) rag = "red";
  else rag = recycling === "none" ? "red" : "amber";
  const headline =
    rag === "green"
      ? "Looks on track"
      : rag === "amber"
        ? "Some work to do"
        : micro
          ? "Not ready yet, but there is time"
          : "At risk: this is already in force for you";
  const border =
    region === "border"
      ? "Your postcode area straddles the England border, so the full checker confirms where you are. "
      : "";
  return {
    rag,
    outside: false,
    headline,
    detail: `Your deadline: ${deadline}. ${border}The full checker scores each of the four obligations separately, with the citation behind every colour.`,
  };
}

export function PreCheck() {
  const [sector, setSector] = useState("");
  const [fte, setFte] = useState("");
  const [postcode, setPostcode] = useState("");
  const [recycling, setRecycling] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [started, setStarted] = useState(false);

  function touch() {
    if (!started) {
      setStarted(true);
      track("precheck_start");
    }
  }

  const area = postcodeArea(postcode);
  const ready = sector && fte && recycling && area;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    const r = evaluate(fte, recycling, postcodeRegion(area));
    setResult(r);
    track("precheck_complete", { rag: r.rag, fte, sector });
  }

  const field = "w-full rounded-md border border-border bg-surface px-3 py-2.5 text-[14px] text-ink";

  return (
    <div className="grid gap-8">
      <form onSubmit={submit} onChange={touch} className="grid gap-4 rounded-lg border border-border bg-surface p-6">
        <label className="grid gap-1 text-[13px] font-medium text-ink">
          What sector is your business in?
          <select required value={sector} onChange={(e) => setSector(e.target.value)} className={field}>
            <option value="">Choose…</option>
            {SECTORS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-[13px] font-medium text-ink">
          How many staff (full-time equivalent, all sites in England)?
          <select required value={fte} onChange={(e) => setFte(e.target.value)} className={field}>
            <option value="">Choose…</option>
            {FTE_BANDS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-[13px] font-medium text-ink">
          Your postcode
          <input
            required
            value={postcode}
            onChange={(e) => setPostcode(e.target.value)}
            placeholder="e.g. BN1 2AA"
            className={field}
            autoComplete="postal-code"
          />
          <span className="text-[11.5px] font-normal text-muted">Only the area letters are used. Nothing is stored.</span>
        </label>
        <label className="grid gap-1 text-[13px] font-medium text-ink">
          Do you currently separate your waste for recycling?
          <select required value={recycling} onChange={(e) => setRecycling(e.target.value)} className={field}>
            <option value="">Choose…</option>
            {RECYCLING.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={!ready}
          className="justify-self-start rounded-md bg-accent px-5 py-2.5 text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          Show my headline →
        </button>
      </form>

      {result && (
        <div className="rounded-lg border border-border bg-surface p-6">
          <div className="mb-2 flex items-center gap-3">
            <RagChip rag={result.rag} />
            <h2 className="text-xl font-semibold text-pine">{result.headline}</h2>
          </div>
          <p className="mb-5 text-[14px] text-muted">{result.detail}</p>
          {!result.outside && (
            <Link
              href="/check"
              className="mb-6 inline-block rounded-md bg-accent px-5 py-2.5 text-[14px] font-semibold text-white hover:opacity-90"
            >
              Run the full checker (free) →
            </Link>
          )}
          <EmailMyPlan sector={sector} fte={fte} area={area} headline={result.headline} />
        </div>
      )}
    </div>
  );
}

function EmailMyPlan({
  sector,
  fte,
  area,
  headline,
}: {
  sector: string;
  fte: string;
  area: string | null;
  headline: string;
}) {
  const [email, setEmail] = useState("");
  const [reminders, setReminders] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("saving");
    let partner: string | null = null;
    try {
      partner = localStorage.getItem("rm_partner");
    } catch {
      partner = null;
    }
    try {
      const res = await fetch("/api/plan-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          sector,
          fteBand: fte,
          postcodeArea: area,
          headline,
          remindersOptIn: reminders,
          source: "precheck",
          partner,
        }),
      });
      if (!res.ok) throw new Error("failed");
      track("email_capture", { source: "precheck", reminders });
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return <p className="text-[13.5px] text-ink">Done. Your plan is on its way to your inbox.</p>;
  }
  return (
    <form onSubmit={submit} className="grid gap-3 border-t border-border pt-5">
      <p className="text-[14px] font-medium text-ink">Email me this plan</p>
      <div className="flex flex-wrap gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Work email"
          className="min-w-[14rem] flex-1 rounded-md border border-border bg-paper px-3 py-2 text-[13.5px] text-ink"
        />
        <button
          type="submit"
          disabled={state === "saving"}
          className="rounded-md border border-accent px-4 py-2 text-[13.5px] font-semibold text-accent hover:bg-[color-mix(in_srgb,var(--accent)_10%,var(--surface))] disabled:opacity-50"
        >
          {state === "saving" ? "Sending…" : "Send it"}
        </button>
      </div>
      <label className="flex items-start gap-2 text-[12.5px] text-muted">
        <input type="checkbox" className="mt-0.5" checked={reminders} onChange={(e) => setReminders(e.target.checked)} />
        <span>
          Yes, also send me deadline reminders by email: 90, 30 and 7 days before {MICRO_DEADLINE_LABEL}, then an annual
          review. You can unsubscribe at any time with one click. GoldenPass Ltd (Renewmere) will use your email only for
          this; see our{" "}
          <Link href="/privacy" className="underline">
            privacy policy
          </Link>
          .
        </span>
      </label>
      {state === "error" && <p className="text-[12.5px] text-danger">Something went wrong, please try again.</p>}
    </form>
  );
}
