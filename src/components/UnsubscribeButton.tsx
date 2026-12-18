"use client";

import { useState } from "react";

export function UnsubscribeButton({ token }: { token: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");

  async function go() {
    setState("busy");
    const res = await fetch(`/api/unsubscribe?token=${encodeURIComponent(token)}`, { method: "POST" }).catch(() => null);
    setState(res?.ok ? "done" : "error");
  }

  if (state === "done") return <p className="text-[14px] text-ink">You are unsubscribed. No more emails from us on this.</p>;
  return (
    <div>
      <button
        onClick={go}
        disabled={state === "busy"}
        className="rounded-md bg-accent px-5 py-2.5 text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {state === "busy" ? "Working…" : "Unsubscribe me"}
      </button>
      {state === "error" && <p className="mt-3 text-[13px] text-danger">That did not work. Email hello@renewmere.com.</p>}
    </div>
  );
}
