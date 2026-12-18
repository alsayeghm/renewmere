# Local Supabase stand-in (rehearsal only)
Embedded Postgres + a small Node emulation of PostgREST, GoTrue (auth) and Storage, with every migration in
`supabase/migrations` applied in order. Outbound `net.http_post` webhooks are captured in `net.captured`, not sent.
No cloud account, no secrets. Keys in `.keys.json` are local-only throwaways.
Run: `npm i && node server.mjs`, then build/start the app with NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 and the keys from `.keys.json`.
This is an approximation of Supabase, not the real thing: it proves the app's journey, not Supabase itself.
