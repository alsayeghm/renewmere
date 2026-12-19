// Compares production columns with a clean apply of the repo migrations (local stand-in) and counts orphan rows. No row data printed.
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")]; }));
const K = env.SUPABASE_SERVICE_ROLE_KEY;
const h = { apikey: K, ...(K.startsWith("eyJ") ? { authorization: "Bearer " + K } : {}) };
const prod = async (p) => (await fetch(env.NEXT_PUBLIC_SUPABASE_URL + p, { headers: h })).json();
const spec = await prod("/rest/v1/");
const local = JSON.parse(fs.readFileSync("scripts/local-supabase/.keys.json", "utf8"));
const rows = await (await fetch(local.url + "/__debug/sql", { method: "POST", headers: { authorization: "Bearer " + local.service }, body: JSON.stringify({ sql: "select table_name t, column_name c from information_schema.columns where table_schema='public'" }) })).json();
const want = {};
for (const r of rows) (want[r.t] ??= new Set()).add(r.c);
for (const t of Object.keys(want).sort()) {
  const have = spec.definitions[t] ? new Set(Object.keys(spec.definitions[t].properties)) : null;
  if (!have) { console.log("MISSING TABLE", t); continue; }
  const miss = [...want[t]].filter((c) => !have.has(c)), extra = [...have].filter((c) => !want[t].has(c));
  console.log(t, miss.length || extra.length ? `missing=[${miss}] extra=[${extra}]` : "match");
}
for (const t of Object.keys(spec.definitions)) if (!want[t]) console.log("EXTRA TABLE", t);
const all = async (t, cols) => prod(`/rest/v1/${t}?select=${cols}&limit=1000`);
const [orders, items, steps, checks, fixes] = await Promise.all([all("orders", "id,user_id,check_id,status"), all("order_items", "id,order_id"), all("order_item_steps", "id,order_item_id"), all("checks", "id,user_id"), all("fix_requests", "id,user_id,check_id")]);
const users = new Set((await prod("/auth/v1/admin/users?per_page=1000")).users.map((u) => u.id));
const ids = (a) => new Set(a.map((x) => x.id));
const o = ids(orders), i = ids(items), c = ids(checks);
console.log("orphans:", JSON.stringify({
  orders_no_user: orders.filter((x) => !users.has(x.user_id)).length,
  items_no_order: items.filter((x) => !o.has(x.order_id)).length,
  steps_no_item: steps.filter((x) => !i.has(x.order_item_id)).length,
  checks_no_user: checks.filter((x) => !users.has(x.user_id)).length,
  fix_no_user: fixes.filter((x) => !users.has(x.user_id)).length,
  fix_bad_check: fixes.filter((x) => x.check_id && !c.has(x.check_id)).length,
}));
console.log("order statuses:", JSON.stringify(orders.reduce((a, x) => ((a[x.status] = (a[x.status] ?? 0) + 1), a), {})));
