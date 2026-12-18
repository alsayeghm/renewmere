// Funnel + billing-event checks against the LOCAL stand-in database (see scripts/local-supabase).
// Usage: node scripts/funnel-check.mjs http://localhost:3055   (env: NEXT_PUBLIC_SUPABASE_URL etc. from .env.rehearsal)
import fs from "node:fs";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const fileEnv = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
  }),
);
const env = { ...fileEnv, ...process.env };
if (!env.STRIPE_SECRET_KEY.startsWith("sk_test_")) throw new Error("refusing: not a test key");
if (!env.NEXT_PUBLIC_SUPABASE_URL.startsWith("http://localhost")) throw new Error("refusing: not the local database");
const BASE = process.argv[2] ?? "http://localhost:3055";
const stripe = new Stripe(env.STRIPE_SECRET_KEY);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const out = {};
const post = (p, body, headers = {}) =>
  fetch(BASE + p, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => ({})) }));
const signed = async (event) => {
  const payload = JSON.stringify({ id: "evt_local_" + Math.random().toString(36).slice(2), object: "event", ...event });
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET });
  const r = await fetch(BASE + "/api/webhooks/stripe", { method: "POST", headers: { "stripe-signature": header, "Content-Type": "application/json" }, body: payload });
  return r.status;
};

// 1) Events, waitlist, contact
out.events = (await post("/api/events", { name: "precheck_start", props: { sector: "Hospitality" } })).status;
out.eventsBad = (await post("/api/events", { name: "not_an_event" })).status;
out.waitlist = (await post("/api/waitlist", { email: "wafrassist+wl@gmail.com", fteBand: "under10", sector: "Hospitality", moduleName: "Hazardous waste", obligation: "O1" })).json;
out.contact = (await post("/api/contact", { name: "Rehearsal", email: "wafrassist+c@gmail.com", message: "hello" })).status;
out.waitlistRows = (await sb.from("waitlist").select("email,fte_band,module_name")).data;
out.eventRows = (await sb.from("analytics_events").select("name")).data?.map((r) => r.name);

// 2) Plan email, reminders opt-in, unsubscribe, no re-subscribe
const p1 = await post("/api/plan-email", { email: "wafrassist+p1@gmail.com", fteBand: "under10", sector: "Hospitality", headline: "Some work to do", postcodeArea: "BN", remindersOptIn: true, source: "precheck", partner: "acct-firm-1" });
const row = (await sb.from("plan_emails").select("*").eq("email", "wafrassist+p1@gmail.com").single()).data;
out.planEmail = { status: p1.status, optIn: row.reminders_opt_in, consentText: row.consent_text, partner: row.partner };
const un = await fetch(`${BASE}/api/unsubscribe?token=${row.unsub_token}`, { method: "POST" });
const row2 = (await sb.from("plan_emails").select("unsubscribed_at,reminders_opt_in").eq("id", row.id).single()).data;
const again = await post("/api/plan-email", { email: "wafrassist+p1@gmail.com", fteBand: "under10", remindersOptIn: true });
const row3 = (await sb.from("plan_emails").select("reminders_opt_in,unsubscribed_at").eq("id", row.id).single()).data;
out.unsubscribe = { status: un.status, unsubscribedAt: !!row2.unsubscribed_at, optInAfter: row2.reminders_opt_in, resubscribeAttempt: { status: again.status, sent: again.json.sent, optInStillFalse: row3.reminders_opt_in === false, stillUnsubscribed: !!row3.unsubscribed_at } };
await post("/api/plan-email", { email: "wafrassist+p2@gmail.com", fteBand: "under10", sector: "Retail", headline: "x", remindersOptIn: true });
await post("/api/plan-email", { email: "wafrassist+p3@gmail.com", fteBand: "10to49", sector: "Retail", headline: "x", remindersOptIn: true });

// 3) Reminder cron: auth, dry run now, and a forced-window dry run
out.cronNoAuth = (await fetch(BASE + "/api/cron/reminders")).status;
const cron = await fetch(BASE + "/api/cron/reminders", { headers: { authorization: "Bearer " + env.CRON_SECRET } });
out.cronToday = { status: cron.status, body: await cron.json() };

const cron2 = await fetch(BASE + "/api/cron/reminders?asOf=2027-01-01", { headers: { authorization: "Bearer " + env.CRON_SECRET } });
out.cronWindowDryRun = { status: cron2.status, body: await cron2.json(), note: "expect due d90, would_send 1 (p2 only: p1 unsubscribed, p3 is 10-49 FTE), sent 0" };
const cron3 = await fetch(BASE + "/api/cron/reminders?asOf=2027-02-15", { headers: { authorization: "Bearer " + env.CRON_SECRET } });
out.cronOffWindow = await cron3.json();

// 4) Billing events against a real rehearsal order
const { data: payOrder } = await sb.from("orders").select("id,stripe_payment_intent_id,stripe_customer_id,user_id").not("stripe_payment_intent_id", "is", null).limit(1).single();
const { data: subOrder } = await sb.from("orders").select("id,stripe_subscription_id,stripe_customer_id").not("stripe_subscription_id", "is", null).limit(1).single();
const failedInvoice = { id: "in_local_failed_1", amount_due: 2900, customer: subOrder.stripe_customer_id, customer_email: "wafrassist+rh3@gmail.com", subscription: subOrder.stripe_subscription_id };
out.paymentFailed = { webhook: await signed({ type: "invoice.payment_failed", data: { object: failedInvoice } }) };
await signed({ type: "invoice.payment_failed", data: { object: failedInvoice } }); // duplicate delivery must not double-record
const o1 = (await sb.from("orders").select("payment_failed_at").eq("id", subOrder.id).single()).data;
out.paymentFailed.flagSet = !!o1.payment_failed_at;
out.paymentFailed.eventRows = (await sb.from("billing_events").select("kind,stripe_ref").eq("kind", "payment_failed")).data.length;
out.paymentFailed.paidThenClears = await signed({ type: "invoice.paid", data: { object: { subscription: subOrder.stripe_subscription_id } } });
out.paymentFailed.flagCleared = !(await sb.from("orders").select("payment_failed_at").eq("id", subOrder.id).single()).data.payment_failed_at;

const refund = await stripe.refunds.create({ payment_intent: payOrder.stripe_payment_intent_id, amount: 5000 });
const charge = await stripe.charges.retrieve(refund.charge);
out.refund = { stripeRefund: refund.status, webhook: await signed({ type: "charge.refunded", data: { object: charge } }) };
const o2 = (await sb.from("orders").select("refunded_pence").eq("id", payOrder.id).single()).data;
out.refund.refundedPence = o2.refunded_pence;
out.refund.eventRows = (await sb.from("billing_events").select("kind,amount_pence").eq("kind", "refund")).data;

// 5) Captured emails (nothing is sent) and captured DB webhooks
const emails = fs.existsSync(env.EMAIL_CAPTURE_FILE) ? fs.readFileSync(env.EMAIL_CAPTURE_FILE, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
const bySubject = {};
for (const e of emails) bySubject[e.subject] = (bySubject[e.subject] ?? 0) + 1;
out.capturedEmailCount = emails.length;
out.capturedEmailsBySubject = bySubject;
out.capturedRecipients = [...new Set(emails.map((e) => e.to))];
fs.writeFileSync("scripts/funnel-results.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
