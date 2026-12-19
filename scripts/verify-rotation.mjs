// Proves leaked (old) webhook secrets are dead and new ones work. Sends no email: the body is deliberately invalid JSON.
// Status 401 = secret rejected. Any other status = secret accepted. Prints statuses only, never values.
import fs from "node:fs";
import { execSync } from "node:child_process";
const BASE = process.argv[2] ?? "https://renewmere.com";
const old = (f) => execSync(`git show 7a9defc:supabase/migrations/${f}`).toString().match(/[0-9a-f]{40,}/)[0];
const txt = fs.readFileSync(".rotation/vercel-env.txt", "utf8");
const val = (n) => txt.match(new RegExp(`^${n}=(.+)$`, "m"))[1].trim();
const probe = async (path, secret) => (await fetch(BASE + path, { method: "POST", headers: { "x-webhook-secret": secret, "content-type": "application/json" }, body: "not-json" })).status;
for (const [path, file, name] of [
  ["/api/notify-fix-request", "0003_fix_request_webhook.sql", "FIX_REQUEST_WEBHOOK_SECRET"],
  ["/api/welcome-email", "0004_welcome_email.sql", "FIX_REQUEST_WEBHOOK_SECRET"],
  ["/api/notify-order", "0005_orders.sql", "ORDER_WEBHOOK_SECRET"],
]) console.log(path, "old:", await probe(path, old(file)), "new:", await probe(path, val(name)));
