// LOCAL, EPHEMERAL stand-in for Supabase (Postgres + minimal PostgREST/GoTrue/Storage emulation).
// For rehearsals only. Nothing here talks to production. Run: node server.mjs  (see README.md)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import { SignJWT, jwtVerify } from "jose";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS = path.resolve(HERE, "../../supabase/migrations");
const DATA = process.env.LOCAL_SB_DATA ?? path.resolve(HERE, ".data");
const PG_PORT = 54329;
const PORT = 54321;
const SECRET = new TextEncoder().encode("local-rehearsal-secret-not-a-real-secret-0123456789");
const STORAGE = path.join(DATA, "storage");

const sign = (claims, ttl = "7d") =>
  new SignJWT(claims).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setIssuedAt().setExpirationTime(ttl).sign(SECRET);
export const ANON = await sign({ role: "anon", iss: "local" }, "3650d");
export const SERVICE = await sign({ role: "service_role", iss: "local" }, "3650d");

// ---------- Postgres ----------
fs.rmSync(DATA, { recursive: true, force: true });
fs.mkdirSync(STORAGE, { recursive: true });
const epg = new EmbeddedPostgres({ databaseDir: path.join(DATA, "pg"), user: "postgres", password: "postgres", port: PG_PORT, persistent: false });
await epg.initialise();
await epg.start();
const pool = new pg.Pool({ host: "localhost", port: PG_PORT, user: "postgres", password: "postgres", database: "postgres", max: 8 });

const BOOTSTRAP = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage; create schema extensions; create schema net;
create table auth.users (
  id uuid primary key default gen_random_uuid(), aud text default 'authenticated', role text default 'authenticated',
  email text unique, encrypted_password text, email_confirmed_at timestamptz,
  raw_app_meta_data jsonb not null default '{"provider":"email","providers":["email"]}',
  raw_user_meta_data jsonb not null default '{}', created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true), '')::text $$;
create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[], created_at timestamptz default now());
-- pg_net stand-in: every "outbound" webhook is captured in a table instead of being sent.
create table net.captured (id bigint generated always as identity primary key, url text, body jsonb, headers jsonb, at timestamptz default now());
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 1000)
  returns bigint language plpgsql as $$ declare i bigint; begin insert into net.captured(url, body, headers) values (url, body, headers) returning id into i; return i; end $$;
grant usage on schema auth, extensions to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;
`;
await pool.query(BOOTSTRAP);
const files = fs.readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort();
export const applied = [];
for (const f of files) {
  let sql = fs.readFileSync(path.join(MIGRATIONS, f), "utf8");
  sql = sql.replace(/create extension if not exists pg_net[^;]*;/gi, "");
  try {
    await pool.query(sql);
    applied.push(f);
  } catch (e) {
    console.error("MIGRATION FAILED", f, e.message);
    process.exit(1);
  }
}
await pool.query(`
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant usage on schema net to service_role; grant all on all tables in schema net to service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
`);
console.log("migrations applied:", applied.join(", "));

// ---------- schema introspection (FK map) ----------
const fkRes = await pool.query(`
select c.conrelid::regclass::text as child, c.confrelid::regclass::text as parent,
  (select attname from pg_attribute where attrelid = c.conrelid and attnum = c.conkey[1]) as child_col,
  (select attname from pg_attribute where attrelid = c.confrelid and attnum = c.confkey[1]) as parent_col
from pg_constraint c where c.contype = 'f' and c.connamespace = 'public'::regnamespace`);
const FKS = fkRes.rows.map((r) => ({ ...r, child: r.child.replace(/^public\./, ""), parent: r.parent.replace(/^public\./, "") }));

// ---------- PostgREST emulation ----------
const ID = /^[a-z_][a-z0-9_]*$/i;
const q = (n) => {
  if (!ID.test(n)) throw httpErr(400, "PGRST100", `bad identifier ${n}`);
  return `"${n}"`;
};
function httpErr(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

function splitTop(s) {
  const out = []; let d = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") d++;
    if (ch === ")") d--;
    if (ch === "," && d === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function parseSelect(sel) {
  return splitTop(sel || "*").map((p) => {
    const m = p.match(/^([a-z_0-9]+)(!inner)?\((.*)\)$/is);
    if (m) return { rel: m[1], inner: !!m[2], children: parseSelect(m[3]) };
    return { col: p };
  });
}
let aliasN = 0;
// Returns { proj: sql list, inners: [predicates] } for table `table` aliased `a`
function buildProjection(table, a, nodes) {
  const proj = [], inners = [];
  for (const n of nodes) {
    if (n.col === "*") proj.push(`${a}.*`);
    else if (n.col) proj.push(`${a}.${q(n.col)}`);
    else {
      const toOne = FKS.find((f) => f.child === table && f.parent === n.rel);
      const toMany = FKS.find((f) => f.parent === table && f.child === n.rel);
      const fk = toOne ?? toMany;
      if (!fk) throw httpErr(400, "PGRST200", `no relationship between ${table} and ${n.rel}`);
      const b = `r${++aliasN}`;
      const join = toOne ? `${b}.${q(fk.parent_col)} = ${a}.${q(fk.child_col)}` : `${b}.${q(fk.child_col)} = ${a}.${q(fk.parent_col)}`;
      const sub = buildProjection(n.rel, b, n.children);
      const innerWhere = sub.inners.length ? ` and ${sub.inners.join(" and ")}` : "";
      const base = `select ${sub.proj.join(", ")} from ${q(n.rel)} ${b} where ${join}${innerWhere}`;
      proj.push(
        toOne
          ? `(select to_jsonb(s) from (${base} limit 1) s) as ${q(n.rel)}`
          : `(select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from (${base}) s) as ${q(n.rel)}`,
      );
      if (n.inner) inners.push(`exists (select 1 from ${q(n.rel)} ${b}x where ${join.replaceAll(`${b}.`, `${b}x.`)}${sub.inners.length ? " and " + sub.inners.join(" and ").replaceAll(`${b}.`, `${b}x.`) : ""})`);
    }
  }
  return { proj, inners };
}

function filterSql(table, params, args) {
  const where = [];
  for (const [k, v] of params) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) continue;
    const m = v.match(/^(not\.)?([a-z]+)\.(.*)$/s);
    if (!m) continue;
    const [, neg, op, val] = m;
    const col = `t.${q(k)}`;
    let c;
    if (op === "eq") { args.push(val); c = `${col} = $${args.length}`; }
    else if (op === "neq") { args.push(val); c = `${col} <> $${args.length}`; }
    else if (op === "gt") { args.push(val); c = `${col} > $${args.length}`; }
    else if (op === "gte") { args.push(val); c = `${col} >= $${args.length}`; }
    else if (op === "lt") { args.push(val); c = `${col} < $${args.length}`; }
    else if (op === "lte") { args.push(val); c = `${col} <= $${args.length}`; }
    else if (op === "like" || op === "ilike") { args.push(val.replaceAll("*", "%")); c = `${col}::text ${op} $${args.length}`; }
    else if (op === "is") c = val === "null" ? `${col} is null` : `${col} is ${val === "true" ? "true" : "false"}`;
    else if (op === "in") {
      const items = val.replace(/^\(|\)$/g, "").split(",").map((x) => x.replace(/^"|"$/g, ""));
      args.push(items); c = `${col}::text = any($${args.length}::text[])`;
    } else throw httpErr(400, "PGRST100", `unsupported operator ${op}`);
    where.push(neg ? `not (${c})` : c);
  }
  return where.length ? ` where ${where.join(" and ")}` : "";
}

function orderSql(params) {
  const o = params.get("order");
  if (!o) return "";
  return " order by " + o.split(",").map((p) => {
    const [col, ...rest] = p.split(".");
    return `t.${q(col)} ${rest.includes("desc") ? "desc" : "asc"}${rest.includes("nullsfirst") ? " nulls first" : rest.includes("nullslast") ? " nulls last" : ""}`;
  }).join(", ");
}

async function withRole(role, claims, fn) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query(`set local role ${role}`);
    await c.query("select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claim.role', $2, true), set_config('request.jwt.claims', $3, true)", [claims.sub ?? "", claims.role ?? role, JSON.stringify(claims)]);
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

function pgError(e) {
  if (e.status) return e;
  const map = { "23505": 409, "23503": 409, "23502": 400, "42501": 403, "42P01": 404, "42703": 400, "22P02": 400 };
  return Object.assign(new Error(e.message), { status: map[e.code] ?? 400, code: e.code, details: e.detail });
}

async function rest(req, url, body, claims) {
  const table = url.pathname.replace(/^\/rest\/v1\//, "");
  q(table);
  const role = claims.role === "service_role" ? "service_role" : claims.role === "authenticated" ? "authenticated" : "anon";
  const prefer = String(req.headers["prefer"] ?? "");
  const wantsRep = prefer.includes("return=representation") || req.method === "GET";
  const single = String(req.headers["accept"] ?? "").includes("vnd.pgrst.object");
  const params = url.searchParams;
  const nodes = parseSelect(params.get("select") ?? "*");
  const result = await withRole(role, claims, async (c) => {
    const args = [];
    let source = `${q(table)}`;
    let prelude = "";
    if (req.method === "POST") {
      const rows = Array.isArray(body) ? body : [body];
      const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
      args.push(JSON.stringify(rows));
      const onConflict = params.get("on_conflict");
      let conflict = "";
      if (prefer.includes("resolution=ignore-duplicates")) conflict = ` on conflict ${onConflict ? `(${onConflict.split(",").map(q).join(",")})` : ""} do nothing`;
      else if (prefer.includes("resolution=merge-duplicates"))
        conflict = ` on conflict (${(onConflict ?? "id").split(",").map(q).join(",")}) do update set ${cols.map((x) => `${q(x)} = excluded.${q(x)}`).join(", ")}`;
      prelude = `with m as (insert into ${q(table)} (${cols.map(q).join(",")}) select ${cols.map(q).join(",")} from jsonb_populate_recordset(null::${q(table)}, $1::jsonb)${conflict} returning *) `;
      source = "m";
      if (!wantsRep) { await c.query(prelude + "select 1 from m", args); return { rows: [], status: 201 }; }
    } else if (req.method === "PATCH") {
      const cols = Object.keys(body);
      args.push(JSON.stringify(body));
      const where = filterSql(table, params, args).replace(/\bt\./g, `${q(table)}.`);
      prelude = `with m as (update ${q(table)} set ${cols.map((x) => `${q(x)} = (jsonb_populate_record(null::${q(table)}, $1::jsonb)).${q(x)}`).join(", ")}${where} returning *) `;
      source = "m";
      if (!wantsRep) { await c.query(prelude + "select 1 from m", args); return { rows: [], status: 204 }; }
    } else if (req.method === "DELETE") {
      const where = filterSql(table, params, args).replace(/\bt\./g, `${q(table)}.`);
      prelude = `with m as (delete from ${q(table)}${where} returning *) `;
      source = "m";
      if (!wantsRep) { await c.query(prelude + "select 1 from m", args); return { rows: [], status: 204 }; }
    }
    const { proj, inners } = buildProjection(table, "t", nodes);
    const isRead = req.method === "GET" || req.method === "HEAD";
    const whereParts = [];
    let where = "";
    if (isRead) where = filterSql(table, params, args);
    if (inners.length) where += (where ? " and " : " where ") + inners.join(" and ");
    const lim = isRead && params.get("limit") ? ` limit ${parseInt(params.get("limit"), 10)}` : "";
    const off = isRead && params.get("offset") ? ` offset ${parseInt(params.get("offset"), 10)}` : "";
    const ord = isRead ? orderSql(params) : "";
    void whereParts;
    if (req.method === "HEAD") {
      const r = await c.query(`select count(*)::int as n from ${source} t${where}`, args);
      return { rows: [], count: r.rows[0].n, status: 200 };
    }
    const sql = `${prelude}select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) as j from (select ${proj.join(", ")} from ${source} t${where}${ord}${lim}${off}) s`;
    const r = await c.query(sql, args);
    let count;
    if (prefer.includes("count=exact") && isRead) count = (await c.query(`select count(*)::int as n from ${source} t${where}`, args.slice(0, args.length))).rows[0].n;
    return { rows: r.rows[0].j, count, status: req.method === "POST" ? 201 : 200 };
  });
  return result;
}

// ---------- GoTrue emulation ----------
const hashPw = (pw) => "sha256:" + crypto.createHash("sha256").update(pw).digest("hex");
const userJson = (u) => ({
  id: u.id, aud: "authenticated", role: "authenticated", email: u.email, email_confirmed_at: u.email_confirmed_at,
  app_metadata: u.raw_app_meta_data, user_metadata: u.raw_user_meta_data, created_at: u.created_at, updated_at: u.updated_at,
  last_sign_in_at: u.last_sign_in_at, identities: [], factors: [],
});
async function session(u) {
  const access = await sign({ sub: u.id, role: "authenticated", aud: "authenticated", email: u.email, app_metadata: u.raw_app_meta_data, user_metadata: u.raw_user_meta_data }, "1h");
  const refresh = await sign({ sub: u.id, typ: "refresh" }, "30d");
  return { access_token: access, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: refresh, user: userJson(u) };
}
async function userById(id) {
  return (await pool.query("select * from auth.users where id = $1", [id])).rows[0];
}
async function auth(req, url, body, claims) {
  const p = url.pathname.replace(/^\/auth\/v1/, "");
  if (p === "/token" && req.method === "POST") {
    const gt = url.searchParams.get("grant_type");
    if (gt === "password") {
      const u = (await pool.query("select * from auth.users where lower(email) = lower($1)", [body.email])).rows[0];
      if (!u || u.encrypted_password !== hashPw(body.password)) return [400, { error: "invalid_grant", error_description: "Invalid login credentials" }];
      await pool.query("update auth.users set last_sign_in_at = now() where id = $1", [u.id]);
      return [200, await session(u)];
    }
    if (gt === "refresh_token") {
      const { payload } = await jwtVerify(body.refresh_token, SECRET).catch(() => ({ payload: null }));
      if (!payload) return [400, { error: "invalid_grant" }];
      return [200, await session(await userById(payload.sub))];
    }
  }
  if (p === "/user" && req.method === "GET") {
    if (!claims.sub) return [401, { msg: "invalid token" }];
    const u = await userById(claims.sub);
    return u ? [200, userJson(u)] : [404, { msg: "not found" }];
  }
  if (p === "/logout") return [204, null];
  const admin = claims.role === "service_role";
  if (p.startsWith("/admin/users")) {
    if (!admin) return [403, { msg: "not admin" }];
    const id = p.split("/")[3];
    if (!id && req.method === "GET") {
      const r = await pool.query("select * from auth.users order by created_at");
      return [200, { users: r.rows.map(userJson), aud: "authenticated" }];
    }
    if (!id && req.method === "POST") {
      const r = await pool.query(
        "insert into auth.users (email, encrypted_password, email_confirmed_at, raw_user_meta_data) values ($1,$2,$3,$4) returning *",
        [body.email, body.password ? hashPw(body.password) : null, body.email_confirm ? new Date() : null, body.user_metadata ?? {}],
      );
      return [200, userJson(r.rows[0])];
    }
    if (id && req.method === "GET") { const u = await userById(id); return u ? [200, userJson(u)] : [404, { msg: "not found" }]; }
    if (id && req.method === "PUT") {
      if (body.password) await pool.query("update auth.users set encrypted_password=$2 where id=$1", [id, hashPw(body.password)]);
      if (body.email_confirm) await pool.query("update auth.users set email_confirmed_at=now() where id=$1", [id]);
      if (body.user_metadata) await pool.query("update auth.users set raw_user_meta_data=$2 where id=$1", [id, body.user_metadata]);
      return [200, userJson(await userById(id))];
    }
    if (id && req.method === "DELETE") { await pool.query("delete from auth.users where id=$1", [id]); return [200, {}]; }
  }
  return [404, { msg: `unsupported ${req.method} ${p}` }];
}

// ---------- Storage emulation ----------
async function storage(req, url, raw) {
  const p = decodeURIComponent(url.pathname.replace(/^\/storage\/v1/, ""));
  if (p.startsWith("/object/sign/") && req.method === "POST") {
    const rest = p.replace("/object/sign/", "");
    return [200, { signedURL: `/object/sign/${rest}?token=local` }];
  }
  if (p.startsWith("/object/") && (req.method === "POST" || req.method === "PUT")) {
    const rel = p.replace("/object/", "");
    const dest = path.join(STORAGE, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, raw);
    return [200, { Key: rel, Id: crypto.randomUUID() }];
  }
  return [404, { message: "unsupported" }];
}

// ---------- HTTP ----------
const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  const raw = Buffer.concat(chunks);
  const url = new URL(req.url, "http://localhost");
  const send = (status, obj, headers = {}) => {
    res.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*", ...headers });
    res.end(obj == null ? undefined : JSON.stringify(obj));
  };
  try {
    if (req.method === "OPTIONS") return send(204, null, { "access-control-allow-headers": "*", "access-control-allow-methods": "*" });
    // identify caller
    let claims = { role: "anon" };
    const bearer = String(req.headers["authorization"] ?? "").replace(/^Bearer /i, "");
    if (bearer) {
      const v = await jwtVerify(bearer, SECRET).catch(() => null);
      if (v) claims = v.payload;
    }
    if (url.pathname === "/__debug/captured") {
      const r = await pool.query("select id, url, body, at from net.captured order by id");
      return send(200, r.rows);
    }
    if (url.pathname === "/__debug/sql" && req.method === "POST") {
      const r = await pool.query(JSON.parse(raw.toString()).sql);
      return send(200, r.rows);
    }
    if (url.pathname.startsWith("/rest/v1/")) {
      const body = raw.length ? JSON.parse(raw.toString()) : null;
      const r = await rest(req, url, body, claims);
      const headers = {};
      if (r.count != null) headers["content-range"] = `0-${Math.max(0, (r.rows?.length ?? 1) - 1)}/${r.count}`;
      if (req.method === "HEAD") { res.writeHead(200, { ...headers, "access-control-allow-origin": "*" }); return res.end(); }
      if (r.status === 204) { res.writeHead(204, headers); return res.end(); }
      const accept = String(req.headers["accept"] ?? "");
      if (accept.includes("vnd.pgrst.object")) {
        if (r.rows.length !== 1) return send(406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${r.rows.length} rows`, hint: null }, headers);
        return send(r.status, r.rows[0], headers);
      }
      return send(r.status, r.rows, headers);
    }
    if (url.pathname.startsWith("/auth/v1/")) {
      const body = raw.length ? JSON.parse(raw.toString()) : {};
      const [s, o] = await auth(req, url, body, claims);
      return send(s, o);
    }
    if (url.pathname.startsWith("/storage/v1/")) {
      const [s, o] = await storage(req, url, raw);
      return send(s, o);
    }
    send(404, { message: "not found" });
  } catch (e) {
    const err = pgError(e);
    send(err.status ?? 500, { code: err.code ?? "PGRST000", message: err.message, details: err.details ?? null, hint: null });
  }
});
server.listen(PORT, () => {
  fs.writeFileSync(path.join(HERE, ".keys.json"), JSON.stringify({ url: `http://localhost:${PORT}`, anon: ANON, service: SERVICE }));
  console.log("LOCAL SUPABASE READY on", PORT);
});
const stop = async () => { server.close(); await pool.end().catch(() => {}); await epg.stop().catch(() => {}); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
