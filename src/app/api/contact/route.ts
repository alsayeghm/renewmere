import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (b.website) return NextResponse.json({ ok: true }); // honeypot
  const email = String(b.email ?? "").trim();
  const name = String(b.name ?? "").slice(0, 100);
  const message = String(b.message ?? "").slice(0, 4000);
  if (!EMAIL_RE.test(email) || !message.trim()) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  // Goes to the company inbox only; nothing is sent to the visitor from here.
  await sendEmail("hello@renewmere.com", `Contact form: ${name || email}`, {
    text: `From: ${name} <${email}>\n\n${message}`,
  });
  return NextResponse.json({ ok: true });
}
