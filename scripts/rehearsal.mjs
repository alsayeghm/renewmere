// Test-mode customer-journey rehearsal. Reads secrets from .env.local (never printed).
// Usage: node scripts/rehearsal.mjs <BASE_URL> <scenario|all>
// Hosted Stripe Checkout card entry is NOT browser-driven: the checkout session is created by the real route,
// then payment is simulated with Stripe test-mode API calls + a signed synthetic checkout.session.completed.
import fs from "node:fs";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
  }),
);
Object.assign(env, Object.fromEntries(["NEXT_PUBLIC_SUPABASE_URL","NEXT_PUBLIC_SUPABASE_ANON_KEY","SUPABASE_SERVICE_ROLE_KEY"].filter((k) => process.env[k]).map((k) => [k, process.env[k]])));
if (!env.STRIPE_SECRET_KEY.startsWith("sk_test_")) throw new Error("refusing: not a test key");
const BASE = process.argv[2] ?? "http://localhost:3055";
const WHICH = process.argv[3] ?? "all";
const stripe = new Stripe(env.STRIPE_SECRET_KEY);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ref = new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(".")[0];
const PASSWORD = "Rh-" + Math.random().toString(36).slice(2) + "A1!";
// Against a real project, set REHEARSAL_EMAIL to an EXISTING test account: it then plays both customer and admin,
// so no new auth user is created (production triggers send a welcome email for every new user).
const SINGLE = process.env.REHEARSAL_EMAIL;
const ADMIN_EMAIL = SINGLE ?? "wafrassist+rhadmin@gmail.com";
const RUN_STARTED = new Date().toISOString();

const PACK = "pack::simpler-recycling", REVIEW = "addon::human-review";
const MON_M = "monitoring::monthly", MON_A = "monitoring::annual";
const OBS = [
  "Water pollution offence (controlled waters)::O1",
  "Waste Electrical and Electronic Equipment Regulations::O2",
  "Landfill Tax, Finance Act 1996 Part III::O1",
  "Contaminated Land Regime, EPA 1990 Part 2A::O1",
  "Plastic Packaging Tax::O2",
];
const SCENARIOS = {
  R1_pack: [PACK],
  R2_pack_review: [PACK, REVIEW],
  R3_pack_monthly_trial: [PACK, MON_M],
  R4_annual_monitoring: [MON_A],
  R5_all_obligations: OBS,
};

async function sessionCookie(email) {
  const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await anon.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw error;
  const val = "base64-" + Buffer.from(JSON.stringify(data.session)).toString("base64url");
  const name = `sb-${ref}-auth-token`;
  const enc = encodeURIComponent(val);
  const parts = [];
  for (let i = 0; i < enc.length; i += 3180) parts.push(enc.slice(i, i + 3180));
  return parts.length === 1 ? `${name}=${parts[0]}` : parts.map((p, i) => `${name}.${i}=${p}`).join("; ");
}

const ensured = new Map();
// Set the password only once per run: changing it again revokes existing sessions on real Supabase.
async function ensureUser(email) {
  if (!ensured.has(email)) ensured.set(email, await createOrReset(email));
  return ensured.get(email);
}
async function createOrReset(email) {
  const { data } = await sb.auth.admin.listUsers({ perPage: 1000 });
  const ex = data.users.find((u) => u.email === email);
  if (ex) {
    await sb.auth.admin.updateUserById(ex.id, { password: PASSWORD, email_confirm: true });
    return ex.id;
  }
  const { data: c, error } = await sb.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  return c.user.id;
}

async function api(path, cookie, method, body) {
  const res = await fetch(BASE + path, { method, headers: { "Content-Type": "application/json", cookie }, body: JSON.stringify(body) });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

async function product(name) {
  return stripe.products.create({ name });
}

async function simulatePayment(session, lineItems, email, orderId) {
  const customer = await stripe.customers.create({ email, metadata: { rehearsal: "1" } });
  const pm = await stripe.paymentMethods.attach("pm_card_visa", { customer: customer.id });
  await stripe.customers.update(customer.id, { invoice_settings: { default_payment_method: pm.id } });
  let subscription = null, pi = null;
  if (session.mode === "subscription") {
    const rec = [], once = [];
    for (const li of lineItems) {
      const prod = await product(li.description);
      const price = li.price;
      if (price.recurring) rec.push({ price_data: { currency: "gbp", product: prod.id, unit_amount: price.unit_amount, recurring: { interval: price.recurring.interval } } });
      else once.push({ price_data: { currency: "gbp", product: prod.id, unit_amount: price.unit_amount } });
    }
    subscription = await stripe.subscriptions.create({
      customer: customer.id, items: rec, add_invoice_items: once, trial_period_days: 7,
      metadata: { order_id: orderId },
    });
  } else {
    pi = await stripe.paymentIntents.create({
      amount: session.amount_total, currency: "gbp", customer: customer.id, payment_method: pm.id,
      confirm: true, automatic_payment_methods: { enabled: true, allow_redirects: "never" },
    });
  }
  const event = {
    id: "evt_rehearsal_" + Date.now(), object: "event", type: "checkout.session.completed",
    data: { object: {
      id: session.id, object: "checkout.session", mode: session.mode, customer: customer.id,
      subscription: subscription?.id ?? null, payment_intent: pi?.id ?? null,
      client_reference_id: orderId, metadata: { order_id: orderId },
      customer_details: { email }, customer_email: email,
    } },
  };
  const payload = JSON.stringify(event);
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET });
  const res = await fetch(BASE + "/api/webhooks/stripe", { method: "POST", headers: { "stripe-signature": header, "Content-Type": "application/json" }, body: payload });
  return { webhookStatus: res.status, customer, subscription, pi };
}

async function walkItems(orderId, userCookie, adminCookie) {
  const { data: items } = await sb.from("order_items").select("id,title,item_key,fulfillment_status").eq("order_id", orderId);
  const out = [];
  for (const item of items) {
    const row = { item: item.item_key, steps: 0, waitingPrompts: 0, emptyPrompts: 0, finished: null };
    for (let guard = 0; guard < 30; guard++) {
      const { data: steps } = await sb.from("order_item_steps").select("*").eq("order_item_id", item.id).order("position");
      row.steps = steps.length;
      const open = steps.find((s) => s.status !== "done");
      if (!open) break;
      if (open.status === "waiting_on_customer") {
        row.waitingPrompts++;
        if (!open.customer_prompt) row.emptyPrompts++;
        const fd = new FormData();
        fd.append("step_id", open.id);
        fd.append("text", "Rehearsal answer for: " + open.title);
        await fetch(BASE + "/api/order-item-steps/respond", { method: "POST", headers: { cookie: userCookie }, body: fd });
      }
      const r = await api("/api/admin/order-item-steps", adminCookie, "PATCH", { id: open.id, status: "done" });
      if (r.status !== 200) { row.error = `PATCH ${r.status}`; break; }
    }
    const { data: after } = await sb.from("order_items").select("fulfillment_status").eq("id", item.id).single();
    row.finished = after.fulfillment_status;
    out.push(row);
  }
  return out;
}

async function scenario(name, keys, idx) {
  const email = SINGLE ?? `wafrassist+rh${idx}@gmail.com`;
  const uid = await ensureUser(email);
  const userCookie = await sessionCookie(email);
  await ensureUser(ADMIN_EMAIL);
  const adminCookie = await sessionCookie(ADMIN_EMAIL);
  const created = await api("/api/create-checkout-session", userCookie, "POST", { items: keys.map((key) => ({ key })), checkId: null });
  if (created.status !== 200) return { name, error: `checkout ${created.status} ${JSON.stringify(created.json)}` };
  const { data: order } = await sb.from("orders").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(1).single();
  const session = await stripe.checkout.sessions.retrieve(order.stripe_checkout_session_id, { expand: ["line_items.data.price"] });
  const lineItems = session.line_items.data;
  const result = {
    name, orderId: order.id, sessionId: session.id, mode: session.mode, amountTotal: session.amount_total,
    trialDays: session.subscription_data?.trial_period_days ?? null,
    lineItems: lineItems.map((l) => `${l.description}: ${l.price.unit_amount}${l.price.recurring ? "/" + l.price.recurring.interval : ""}`),
  };
  const pay = await simulatePayment(session, lineItems, email, order.id);
  result.webhookStatus = pay.webhookStatus;
  result.stripeCustomer = pay.customer.id;
  result.stripeSubscription = pay.subscription?.id ?? null;
  result.subStatus = pay.subscription?.status ?? null;
  const { data: o2 } = await sb.from("orders").select("status,trial_end_at").eq("id", order.id).single();
  result.orderStatus = o2.status;
  result.trialEnd = o2.trial_end_at;
  const { data: items } = await sb.from("order_items").select("item_key,stripe_subscription_item_id").eq("order_id", order.id);
  result.itemsMapped = items.map((i) => `${i.item_key}:${i.stripe_subscription_item_id ? "subitem" : "-"}`);
  const { data: itemRows } = await sb.from("order_items").select("id").eq("order_id", order.id);
  const { data: seeded } = await sb.from("order_item_steps").select("status,customer_prompt").in("order_item_id", itemRows.map((r) => r.id));
  result.seededSteps = seeded.length;
  result.firstStepsActive = seeded.filter((s) => s.status !== "not_started").length;
  result.walk = await walkItems(order.id, userCookie, adminCookie);
  // The pages a customer and an admin actually see for this order.
  const page = async (path, cookie) => {
    const res = await fetch(BASE + path, { headers: { cookie }, redirect: "manual" });
    const html = (await res.text()).replace(/&amp;/g, "&").replace(/&#x27;/g, "'");
    const titles = lineItems.map((l) => l.description.split(" — ")[0]);
    return `${res.status} titlesShown=${titles.filter((t) => html.includes(t)).length}/${titles.length}`;
  };
  result.dashboardPage = await page("/dashboard", userCookie);
  result.adminPage = await page("/admin/fulfillment", adminCookie);
  // Per-item cancel on any recurring item
  const rec = items.find((i) => i.stripe_subscription_item_id);
  if (rec) {
    const { data: it } = await sb.from("order_items").select("id").eq("order_id", order.id).eq("item_key", rec.item_key).single();
    const c = await api("/api/cancel-order-item", userCookie, "POST", { order_item_id: it.id });
    result.cancelItem = c.status + " " + JSON.stringify(c.json);
    const s = await stripe.subscriptions.retrieve(pay.subscription.id);
    result.subAfterCancel = s.status;
  }
  return result;
}

async function abandoned() {
  const email = SINGLE ?? "wafrassist+rh9@gmail.com";
  const uid = await ensureUser(email);
  const cookie = await sessionCookie(email);
  const created = await api("/api/create-checkout-session", cookie, "POST", { items: [{ key: PACK }], checkId: null });
  const { data: order } = await sb.from("orders").select("id,status,stripe_checkout_session_id").eq("user_id", uid).order("created_at", { ascending: false }).limit(1).single();
  const before = order.status;
  await stripe.checkout.sessions.expire(order.stripe_checkout_session_id);
  const event = { id: "evt_rehearsal_exp_" + Date.now(), object: "event", type: "checkout.session.expired",
    data: { object: { id: order.stripe_checkout_session_id, object: "checkout.session", client_reference_id: order.id, metadata: { order_id: order.id } } } };
  const payload = JSON.stringify(event);
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET });
  const res = await fetch(BASE + "/api/webhooks/stripe", { method: "POST", headers: { "stripe-signature": header, "Content-Type": "application/json" }, body: payload });
  const { data: after } = await sb.from("orders").select("status").eq("id", order.id).single();
  return { name: "R7_abandoned", checkoutStatus: created.status, before, webhookStatus: res.status, after: after.status, orderId: order.id };
}

async function gating() {
  const email = SINGLE ?? "wafrassist+rh9@gmail.com";
  await ensureUser(email);
  const cookie = await sessionCookie(email);
  const bad = await api("/api/create-checkout-session", cookie, "POST", { items: [{ key: "Hazardous waste::O1" }], checkId: null });
  const rev = await api("/api/create-checkout-session", cookie, "POST", { items: [{ key: REVIEW }], checkId: null });
  const price = await api("/api/create-checkout-session", cookie, "POST", { items: [{ key: PACK, pricePence: 1 }], checkId: null });
  return { name: "R6_gating", nonTemplated: `${bad.status} ${JSON.stringify(bad.json)}`, reviewWithoutPack: `${rev.status} ${JSON.stringify(rev.json)}`, clientPriceIgnored: price.status };
}

const results = [];
let idx = 1;
if (WHICH === "all" || WHICH === "gating") results.push(await gating());
for (const [name, keys] of Object.entries(SCENARIOS)) {
  if (WHICH === "all" || WHICH === name) results.push(await scenario(name, keys, idx));
  idx++;
}
if (WHICH === "all" || WHICH === "abandoned") results.push(await abandoned());
if (SINGLE) {
  // Remove only the orders this run created (items and steps cascade).
  const uid = await ensureUser(SINGLE);
  const { data: mine } = await sb.from("orders").select("id").eq("user_id", uid).gte("created_at", RUN_STARTED);
  const ids = (mine ?? []).map((o) => o.id);
  const { error } = ids.length ? await sb.from("orders").delete().in("id", ids) : { error: null };
  results.push({ name: "cleanup", runStarted: RUN_STARTED, ordersRemoved: ids.length, error: error?.message ?? null });
}
fs.writeFileSync("scripts/rehearsal-results.json", JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
