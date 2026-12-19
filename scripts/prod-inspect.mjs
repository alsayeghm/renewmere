// Read-only: schema (from the REST OpenAPI document), row counts, auth user count, bucket list. Prints no row data.
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")]; }));
const U = env.NEXT_PUBLIC_SUPABASE_URL, K = env.SUPABASE_SERVICE_ROLE_KEY;
const h = { apikey: K, ...(K.startsWith("eyJ") ? { authorization: "Bearer " + K } : {}) };
const get = async (p, extra = {}, method = "GET") => fetch(U + p, { method, headers: { ...h, ...extra } });
const spec = await get("/rest/v1/");
console.log("openapi status", spec.status);
const j = await spec.json();
const tables = Object.keys(j.definitions ?? {}).sort();
for (const t of tables) {
  const r = await get(`/rest/v1/${t}?select=*`, { prefer: "count=exact", range: "0-0" }, "HEAD");
  console.log(t, "rows=" + (r.headers.get("content-range") ?? "?").split("/")[1], "cols=" + Object.keys(j.definitions[t].properties).join(","));
}
console.log("rpc:", Object.keys(j.paths ?? {}).filter((p) => p.startsWith("/rpc/")).join(" ") || "none");
const u = await get("/auth/v1/admin/users?per_page=1000");
const users = (await u.json()).users ?? [];
console.log("auth users", u.status, users.length, "test aliases:", users.filter((x) => /^wafrassist/.test(x.email ?? "")).length);
const b = await get("/storage/v1/bucket");
console.log("buckets", b.status, ((await b.json()) || []).map?.((x) => `${x.id}(public=${x.public})`).join(" "));
const s = await (await get("/auth/v1/settings", { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY })).json();
console.log("auth providers:", Object.entries(s.external ?? {}).filter(([, v]) => v).map(([k]) => k).join(","), "autoconfirm:", s.mailer_autoconfirm);
