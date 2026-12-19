// Writes paste-ready owner files into .rotation/ (gitignored). Secret values go only into those local files.
import fs from "node:fs";
import crypto from "node:crypto";
if (fs.existsSync(".rotation/vercel-env.txt")) { console.log("already prepared; delete .rotation to regenerate"); process.exit(0); }
fs.mkdirSync(".rotation", { recursive: true });
const fix = crypto.randomBytes(32).toString("hex"), order = crypto.randomBytes(32).toString("hex"), cron = crypto.randomBytes(32).toString("hex");
const fnOnly = (file, value) => {
  const sql = fs.readFileSync(`supabase/migrations/${file}`, "utf8");
  const start = sql.indexOf("create or replace function");
  const end = sql.indexOf("$$;", start) + 3;
  return sql.slice(start, end).replace("REPLACE_WITH_WEBHOOK_SECRET", value);
};
const m15 = fs.readFileSync("supabase/migrations/0015_launch_funnel.sql", "utf8");
const m16 = fs.readFileSync("supabase/migrations/0016_billing_events.sql", "utf8");
fs.writeFileSync(".rotation/1-migrations-0015-0016.sql", `begin;\n${m15}\n${m16}\ncommit;\n`);
fs.writeFileSync(".rotation/2-rotate-trigger-secrets.sql", `-- Run only AFTER the new values are saved in Vercel and production has been redeployed.\nbegin;\n${fnOnly("0003_fix_request_webhook.sql", fix)}\n\n${fnOnly("0004_welcome_email.sql", fix)}\n\n${fnOnly("0005_orders.sql", order)}\ncommit;\n`);
fs.writeFileSync(".rotation/vercel-env.txt", `Vercel > project renewmere > Settings > Environment Variables (Production and Preview).\nFIX_REQUEST_WEBHOOK_SECRET=${fix}\nORDER_WEBHOOK_SECRET=${order}\nCRON_SECRET=${cron}\n`);
console.log("prepared .rotation/ (3 files)");
