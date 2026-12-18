"use client";

import { useState } from "react";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("busy");
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: f.get("name"),
        email: f.get("email"),
        message: f.get("message"),
        website: f.get("website"),
      }),
    }).catch(() => null);
    setState(res?.ok ? "done" : "error");
  }

  if (state === "done") return <p className="text-[14px]">Thanks. We&apos;ll reply by email.</p>;
  const field = "w-full rounded-md border border-border bg-surface px-3 py-2.5 text-[14px] text-ink";
  return (
    <form onSubmit={submit} className="grid gap-4">
      <input name="name" required maxLength={100} placeholder="Your name" className={field} />
      <input name="email" type="email" required maxLength={200} placeholder="Email" className={field} />
      <textarea name="message" required maxLength={4000} rows={6} placeholder="How can we help?" className={field} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <button
        disabled={state === "busy"}
        className="justify-self-start rounded-md bg-accent px-5 py-2.5 text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {state === "busy" ? "Sending…" : "Send message"}
      </button>
      {state === "error" && <p className="text-[13px] text-danger">Could not send. Email hello@renewmere.com instead.</p>}
      <p className="text-[12px] text-muted">We use your details only to reply. See our privacy policy.</p>
    </form>
  );
}
