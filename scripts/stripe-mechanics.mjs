// Stripe TEST-mode mechanics checks (no DB). Refuses to run with a non-test key.
import fs from "node:fs";
import Stripe from "stripe";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
  }),
);
if (!env.STRIPE_SECRET_KEY.startsWith("sk_test_")) throw new Error("refusing: not a test key");
const stripe = new Stripe(env.STRIPE_SECRET_KEY);
const DAY = 86400;
const out = {};
const clocks = [];

const bal = await stripe.balance.retrieve();
out.livemodeFlag = bal.livemode;
const hooks = await stripe.webhookEndpoints.list({ limit: 20 });
out.testWebhooks = hooks.data.map((h) => ({ id: h.id, url: h.url, status: h.status, events: h.enabled_events }));

// 1) Checkout session params exactly as the route builds them (subscription + trial + one-time pack)
const sess = await stripe.checkout.sessions.create({
  mode: "subscription",
  line_items: [
    { quantity: 1, price_data: { currency: "gbp", unit_amount: 14900, product_data: { name: "Pack (rehearsal)" } } },
    { quantity: 1, price_data: { currency: "gbp", unit_amount: 2900, recurring: { interval: "month" }, product_data: { name: "Monitoring (rehearsal)" } } },
  ],
  subscription_data: { trial_period_days: 7 },
  success_url: "https://example.com/ok", cancel_url: "https://example.com/no",
});
out.checkoutTrial = { mode: sess.mode, paymentMethodCollection: sess.payment_method_collection, amountTotalDueNow: sess.amount_total, trialDays: 7 };
await stripe.checkout.sessions.expire(sess.id);
out.checkoutExpire = (await stripe.checkout.sessions.retrieve(sess.id)).status;

async function clockCustomer(label, pmToken) {
  const clock = await stripe.testHelpers.testClocks.create({ frozen_time: Math.floor(Date.now() / 1000), name: "rehearsal " + label });
  clocks.push(clock.id);
  const customer = await stripe.customers.create({ email: `rehearsal-${label}@example.com`, test_clock: clock.id });
  const pm = await stripe.paymentMethods.attach(pmToken, { customer: customer.id });
  await stripe.customers.update(customer.id, { invoice_settings: { default_payment_method: pm.id } });
  return { clock, customer };
}
async function advance(clock, days) {
  const c = await stripe.testHelpers.testClocks.advance(clock.id, { frozen_time: clock.frozen_time + days * DAY });
  for (let i = 0; i < 30; i++) {
    const cur = await stripe.testHelpers.testClocks.retrieve(clock.id);
    if (cur.status === "ready") return cur;
    await new Promise((r) => setTimeout(r, 2000));
  }
  return c;
}

// 2) Trial: pack charged upfront, monitoring first charge on day 8
{
  const { clock, customer } = await clockCustomer("trial", "pm_card_visa");
  const prodP = await stripe.products.create({ name: "Pack (rehearsal)" });
  const prodM = await stripe.products.create({ name: "Monitoring (rehearsal)" });
  const sub = await stripe.subscriptions.create({
    customer: customer.id,
    items: [{ price_data: { currency: "gbp", product: prodM.id, unit_amount: 2900, recurring: { interval: "month" } } }],
    add_invoice_items: [{ price_data: { currency: "gbp", product: prodP.id, unit_amount: 14900 } }],
    trial_period_days: 7,
  });
  const invs0 = await stripe.invoices.list({ customer: customer.id });
  out.trialStart = {
    status: sub.status, trialDays: Math.round((sub.trial_end - sub.start_date) / DAY),
    invoicesAtStart: invs0.data.map((i) => ({ total: i.total, paid: i.status })),
  };
  const day3 = await advance(clock, 4);
  const day8 = await advance(day3, 4);
  const invs = await stripe.invoices.list({ customer: customer.id });
  const sub2 = await stripe.subscriptions.retrieve(sub.id);
  out.trialDay8 = { statusAfter8Days: sub2.status, invoices: invs.data.map((i) => ({ total: i.total, status: i.status })).reverse() };
}

// 3) Per-item cancel
{
  const customer = await stripe.customers.create({ email: "rehearsal-cancel@example.com" });
  const pm = await stripe.paymentMethods.attach("pm_card_visa", { customer: customer.id });
  await stripe.customers.update(customer.id, { invoice_settings: { default_payment_method: pm.id } });
  const p1 = await stripe.products.create({ name: "Item A (rehearsal)" });
  const p2 = await stripe.products.create({ name: "Item B (rehearsal)" });
  const sub = await stripe.subscriptions.create({
    customer: customer.id,
    items: [
      { price_data: { currency: "gbp", product: p1.id, unit_amount: 2900, recurring: { interval: "month" } } },
      { price_data: { currency: "gbp", product: p2.id, unit_amount: 2900, recurring: { interval: "month" } } },
    ],
  });
  await stripe.subscriptionItems.del(sub.items.data[0].id, { proration_behavior: "create_prorations" });
  const after = await stripe.subscriptions.retrieve(sub.id);
  out.perItemCancel = { itemsBefore: 2, itemsAfter: after.items.data.length, status: after.status };
  await stripe.subscriptions.cancel(sub.id);
  out.lastItemCancel = (await stripe.subscriptions.retrieve(sub.id)).status;
  await stripe.customers.del(customer.id);
}

// 4) Dunning: card fails on first real charge
{
  const { clock, customer } = await clockCustomer("dunning", "pm_card_visa");
  const prod = await stripe.products.create({ name: "Monitoring dunning (rehearsal)" });
  const sub = await stripe.subscriptions.create({
    customer: customer.id,
    items: [{ price_data: { currency: "gbp", product: prod.id, unit_amount: 2900, recurring: { interval: "month" } } }],
    trial_period_days: 7,
  });
  const bad = await stripe.paymentMethods.attach("pm_card_chargeCustomerFail", { customer: customer.id });
  await stripe.customers.update(customer.id, { invoice_settings: { default_payment_method: bad.id } });
  await stripe.subscriptions.update(sub.id, { default_payment_method: bad.id });
  const c1 = await advance(clock, 8);
  const s = await stripe.subscriptions.retrieve(sub.id);
  const invs = await stripe.invoices.list({ customer: customer.id });
  out.dunning = { subStatus: s.status, invoices: invs.data.map((i) => ({ status: i.status, attempts: i.attempt_count, nextAttempt: i.next_payment_attempt ? "scheduled" : null })) };
}

// 5) Refund path
{
  const customer = await stripe.customers.create({ email: "rehearsal-refund@example.com" });
  const pm = await stripe.paymentMethods.attach("pm_card_visa", { customer: customer.id });
  const pi = await stripe.paymentIntents.create({ amount: 14900, currency: "gbp", customer: customer.id, payment_method: pm.id, confirm: true, automatic_payment_methods: { enabled: true, allow_redirects: "never" } });
  const refund = await stripe.refunds.create({ payment_intent: pi.id });
  out.refund = { paymentIntent: pi.status, refund: refund.status, amount: refund.amount };
  await stripe.customers.del(customer.id);
}

for (const id of clocks) await stripe.testHelpers.testClocks.del(id);
fs.writeFileSync("scripts/stripe-mechanics-results.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
