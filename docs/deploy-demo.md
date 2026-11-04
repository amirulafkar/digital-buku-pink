# Deploy the demo (free tiers: Vercel + Supabase) - human checklist

Prototype, not MOH-approved. Fictional data only. This is deployment work: no feature, no endpoint, no queue rule changed. You do every account, deploy and database step yourself; nothing in this repository creates accounts, deploys, calls a provider API or holds a secret. Demo URLs are public, with no login gate (human decision 2026-10-17).

Plan (names proposed, change as needed):
- Staff web: Vercel static project `dbp-staff` (Root Directory `web`).
- Mother app: Vercel static project `dbp-mother` (Root Directory `mobile`).
- API: Vercel project `dbp-api` (Root Directory `api`), tried first as a Docker container on Vercel Functions. Fallback only if Vercel will not run it or cuts the live updates: Render, see Appendix A.
- Database: Supabase free Postgres.
- Create these as NEW projects in your own Vercel team. Do not touch any other project in that team.

What is NOT verified (this repo cannot test it): whether the Vercel free plan runs a container, what maximum function duration applies, how Vercel forwards client addresses to a container, Supabase free limits (pausing after inactivity, project count, database size, connection counts), whether the Supabase direct host is IPv6-only on the free plan, and the exact pooler user name format. Section 0 says where to read each. Nothing below states a provider limit as fact.

## 0. Before you start: read the live pages
- **Vercel**: the pricing and limits page and the Functions limits page for the free plan: is the container (Docker) preset available on it, the maximum duration of a function request, request and response body limit (the container guide mentions a 4.5 MB body limit: to verify on the live Vercel page), bandwidth, and any non-commercial use rule. Official guide for the container: https://vercel.com/kb/guide/dot-net-asp-net-on-vercel-with-docker (a root `Dockerfile`, or `Dockerfile.vercel`, selects the Container preset; traffic is routed to the `PORT` environment variable, default 80; only stdout and stderr are logged; there is no persistent disk; background work is not guaranteed between requests).
- **Supabase**: pricing and limits for the free plan: pausing after inactivity, number of free projects, database size, connection limits, and the Connect page for your project (direct, session pooler and transaction pooler strings, and whether the direct host needs IPv6).
- Confirm every plan you pick is free and nothing upgrades on its own.
- Tools on your PC: Git Bash, .NET SDK 10 with `dotnet ef` (`dotnet tool restore` in `api/`), `psql` and `pg_dump` (client 16 or newer), Node and npm. The Vercel CLI is optional (the dashboard works).
- Never commit or paste into chat: connection strings, passwords, `Auth__Key`, `Auth__CodePepper`, the Supabase anon or service keys. Use shell environment variables for one-off commands.

## 1. Supabase (database)
1. Create a project (free plan). Pick a region and remember it; put the Vercel API function in the nearest region if the dashboard lets you. Set a database password and keep it in your own password manager.
2. **Turn the Data API off** (project settings, API / Data API; the setting name may differ). These tables must never be reachable through Supabase's REST API. The SQL below is a second layer, not a replacement.
3. Open the project's Connect page and write down (do not guess the formats): the **session pooler** host, port and user name format (it usually carries the project reference, for example `postgres.<project-ref>`), the **transaction pooler** string, and the **direct** string (the free plan's direct host may be IPv6-only; if your PC has no IPv6, use the session pooler from the PC).
   **TLS certificate.** Also download Supabase's CA certificate from the dashboard (the Connect or Database settings page, SSL configuration; read that page) and save it as `api/certs/supabase-ca.crt`. It is a public certificate, not a secret, and the Docker image copies the `api/certs/` folder to `/app/certs/`. Connections below use **verify-full** (the server certificate must chain to that CA and match the host name you connect to). If your pooler host name does not verify against that certificate, that is something to read about on the Supabase SSL page; the **known weaker fallback** is `sslmode=require` / `SSL Mode=Require`, which encrypts but does not prove who answered. If you use the fallback, say so in `docs/work/results-S7.md`.
4. In Git Bash, for this shell only (psql reads these; no password on a command line):
   ```sh
   export PGHOST='<session pooler host>' PGPORT=5432 PGDATABASE=postgres PGUSER='<postgres user in the pooler format>' PGPASSWORD='<database password>' PGSSLMODE=verify-full PGSSLROOTCERT='<path to the Supabase CA certificate>'
   export DBP_OWNER_PASSWORD='<new strong password, 16+ characters>'
   export DBP_APP_PASSWORD='<a different strong password, 16+ characters>'
   psql -f db/supabase/01-roles.sql
   ```
   Creates `dbp_owner` (migrations and seed, from your PC only) and `dbp_app` (the API: DML only; the migration then removes UPDATE, DELETE and TRUNCATE on `audit_log` and installs the append-only trigger). It also removes `anon` and `authenticated` rights on schema `public` where the platform lets it; read any NOTICE it prints. Schema usage can still come through PUBLIC; the table rights and row level security from step 6 are what protect the data. Run it before the migration.
   Check the default privileges it changed: `psql -c 'ddp'`. The list must show NO entry that grants anything to `anon`, `authenticated` or `service_role` (an empty list is the expected result). If a row for them remains (the platform may have refused a revoke; the script prints a NOTICE), read it before you continue: tables created later by that role would otherwise start out readable by the Data API roles.
5. Migrate as `dbp_owner` through the **session** pooler or the direct host (EF Core takes an advisory lock; never run migrations through the transaction pooler). Use the user name format the Connect page shows for `dbp_owner` (with the project suffix if it has one):
   ```sh
   export DBP_OWNER_CONN='Host=<session pooler host>;Port=5432;Database=postgres;Username=<dbp_owner in the pooler format>;Password='"$DBP_OWNER_PASSWORD"';SSL Mode=VerifyFull;Root Certificate=<path to the Supabase CA certificate>'
   cd api && dotnet ef database update --project Data --startup-project Data && cd ..
   ```
   The API does not migrate at start.
6. Harden, as `dbp_owner` (it owns the tables):
   ```sh
   PGUSER='<dbp_owner in the pooler format>' PGPASSWORD="$DBP_OWNER_PASSWORD" psql -f db/supabase/02-harden.sql
   ```
   It strips every table, sequence and function right from `anon`, `authenticated` and `service_role`, turns row level security on for every table, and gives `dbp_app` (only) one allow policy per table so the API keeps working. (RLS with no policy at all would hide every row from `dbp_app` and break the API, so this differs from "no policies".) The last query prints each table, its RLS flag and who holds rights: only `dbp_app` and `dbp_owner` should appear. Re-run it after any migration that adds a table.
7. Seed from your PC (Development environment, owner connection; no seed code runs on Vercel). `Auth__CodePepper` must equal the value you will set on the API project, or activation codes will not validate:
   ```sh
   export Auth__Key='<32+ characters, same as the API project>'  Auth__CodePepper='<16+ characters, same as the API project>'
   export Seed__StaffPassword='<demo staff password you choose>'
   Seed__ConnectionString="$DBP_OWNER_CONN" ConnectionStrings__Default="$DBP_OWNER_CONN" ASPNETCORE_ENVIRONMENT=Development \
     dotnet run --project api/Api -- seed
   ```
   It prints four activation codes once; note the time. Re-running prints "Already seeded" and does not reissue codes. Activation codes expire after 7 days: issue fresh ones from the staff Codes screen shortly before a demo.
8. Connection string for the API (set in section 2, step 3). Start with the **session** pooler (works like a normal connection, IPv4):
   `Host=<session pooler host>;Port=5432;Database=postgres;Username=<dbp_app in the pooler format>;Password=<DBP_APP_PASSWORD>;SSL Mode=VerifyFull;Root Certificate=/app/certs/supabase-ca.crt;Maximum Pool Size=3;Timeout=15`
   Why: each function instance holds its own Npgsql pool, and the free plan's connection limit (unverified) is small, so keep the pool at 3 or fewer. Transaction mode (usually port 6543) is only for when you hit the connection limit; Npgsql then needs pooling settings that suit it (for example `No Reset On Close=true`; read the Npgsql and Supabase pages) and prepared statements must not be relied on. That path is untested here. If the connection fails with a certificate error, check the certificate file and the host name first; do not enable "Trust Server Certificate". The certificate path is inside the image (`/app/certs/supabase-ca.crt`); this repo tests that the string parses to VerifyFull with that root certificate, not a real handshake with Supabase.

## 2. Vercel: the API project (container)
1. New Project from this repository, **Root Directory `api`**. The root `Dockerfile` there selects the Container preset (check the build log says so; the other accepted file name is `Dockerfile.vercel`). Free plan: if Vercel refuses the container or the plan, stop and use Appendix A.
2. The image runs as a non-root user and binds Kestrel to the `PORT` environment variable (set to 8080 in the image). Set `PORT=8080` in the project too so the route and the process agree. The image does NOT trust `X-Forwarded-For` by itself.
3. Environment variables (Production):

   | Name | Type | Value |
   | --- | --- | --- |
   | `ConnectionStrings__Default` | secret | the `dbp_app` string from section 1 step 8 |
   | `Auth__Key` | secret | 32 or more characters |
   | `Auth__CodePepper` | secret | 16 or more characters, same as the seed |
   | `Cors__AllowedOrigins` | plain | `https://dbp-staff.vercel.app,https://dbp-mother.vercel.app` (the exact production URLs Vercel gives the two static projects; https only, no wildcard, no trailing slash, no preview URLs. A wildcard, path or http entry stops the API at start. An empty list does not stop it: CORS is then off and the apps are blocked, so check here first if they cannot reach the API) |
   | `PORT` | plain | `8080` |
   | `Hub__LongPollSeconds` | plain | optional, default `20` (range 2 to 120). How long the server holds an idle live-update request before answering empty; the client asks again at once. Keep it below the function duration limit you read in section 0 (for example 10 if the limit is short) |
   | `Hosting__TrustForwardedHeaders` | plain | set to `true` for the first deploy, then run smoke D11 straight away. If D11 shows the spoofed address stored, set it back to `false` (or delete it) and accept the limitation below. How Vercel forwards the client address to a container is UNVERIFIED here |
   | `Auth__Issuer`, `Auth__Audience` | plain | optional, default `dbp` |

   Never set `ASPNETCORE_ENVIRONMENT=Development`: seed and the OpenAPI page are for Development only.
   Why `Hosting__TrustForwardedHeaders` matters: when it is off, the API sees only the platform's address, so **every visitor shares one sign-in rate-limit bucket** (default 10 a minute) and one flood can lock everybody out of signing in. When it is on and the platform passes the real client address as the last `X-Forwarded-For` entry, each client has its own bucket. The risk of "on" is a forged header if the platform does not overwrite it; D11 tests exactly that.
4. Deploy. `https://<api-project>.vercel.app/health` must answer 200 (it does not touch the database). Note the URL.
5. Deployment protection: make sure the production URLs of all three projects are public (Vercel's protection settings can put a login in front of a deployment, which would block mothers). Check the setting on each project; the default behaviour is not verified here.

## 3. Vercel: the two static projects
1. Put the API URL into both `web/src/environments/environment.pages.ts` and `mobile/src/environments/environment.pages.ts` as `apiBase` (`https://<api-project>.vercel.app`, no path, no trailing slash). It is not a secret and is the only value the front ends receive. Commit that change on the branch Vercel deploys. (Dev builds keep `apiBase: ''` and the Angular proxy.)
2. New Project from this repository, once for `web` (Root Directory `web`) and once for `mobile` (Root Directory `mobile`), framework preset "Other". The `vercel.json` in each folder sets the install command (`npm ci` for web, `npm install` for mobile because its lock file is out of sync with npm 8), the build command `npm run build:pages`, the output directory `dist/pages/browser`, the single-page rewrite to `/index.html`, and the security headers (HSTS, nosniff, no-referrer, frame denial). `build:pages` also writes the Content-Security-Policy `connect-src 'self' https://<api>` into `index.html` from the same `apiBase` and checks it; the mobile build also confirms the developer paste field is absent. To rebuild by hand: `cd web && npm ci && npm run build:pages` and `cd mobile && npm install && npm run build:pages`, then `npm run check:pages` in each.
3. Put the two real production URLs into `Cors__AllowedOrigins` on the API project and redeploy it if they differ from the proposed names.

## 4. Cold start, warm-up and scale-out
- The API scales to zero: the first request after idle starts the container (dotnet start, then the first database connection). A free Supabase project may be paused after inactivity (unverified): if so, resume it in the dashboard first. The apps show "connecting" or the offline banner, not an error.
- Two minutes before a demo: open `https://<api>/health`, sign in on the staff site once, open the mother app.
- **Live updates on short-lived, scalable functions.** The hub is SignalR over long polling; its groups live in each instance's memory, and there is no shared backplane (no Redis, by decision). If Vercel runs more than one instance, an event raised on one instance does not reach a screen polling another. The screens still converge because they re-read over REST: every 60 s while the live connection looks healthy (that is the worst-case delay when an event is missed), every 5 s (staff board) or 15 s (mother) while it is not. So **push may miss clients; the REST refresh is what guarantees correctness**, and an update can take up to about a minute in that case. If D4 shows that, it is this, not a bug. Options: keep one instance (check whether Vercel lets you cap it on the free plan), or use Appendix A.
- Held requests: each open screen keeps one poll open for up to `Hub__LongPollSeconds` (20 s default) and asks again, about three hub requests a minute per idle screen. Whether that counts toward any Vercel limit is not verified: read the live pages and the usage page after a demo.

## 5. Smoke checks D1 to D14 (do all, record results in `docs/work/results-S7.md`)
| ID | Check | Pass when |
| --- | --- | --- |
| D1 | Cold `GET https://<api>/health` | 200; record the seconds it took |
| D2 | Sign in on both static sites (NFR-02) | works; DevTools Application tab: no token in localStorage or cookies (the staff refresh token is in sessionStorage by design) |
| D3 | Staff issues a QR token (API call from `docs/demo-script.md` step 2.2 against the Vercel API URL); mother scans on a real phone over HTTPS (NFR-05) | check-in 201, scanning again returns 200 with the same number |
| D4 | Staff changes status (Call) | mother's Status updates in 5 s or less without reload (NFR-09). DevTools Network shows `POST /hubs/queue/negotiate` and repeating `GET /hubs/queue?id=...` (long polling), no WebSocket. Repeat 10 times; note any update that took longer (scale-out, section 4) |
| D5 | Block the API host in the browser (DevTools network blocking) | offline banner, scan disabled, last update time shown; unblock and press Retry: banner clears |
| D6 | Sign in as `rina.demo` (other clinic) (NFR-01) | the queue shows none of clinic 1's entries |
| D7 | As `dbp_app` from your PC (session pooler, user in the pooler format, verify-full): run `UPDATE audit_log SET action = 'x' WHERE false;`, then `DELETE FROM audit_log WHERE false;` and `TRUNCATE audit_log;`, each inside `BEGIN; ... ROLLBACK;` (NFR-10). `WHERE false` and the rollback mean a wrongly granted statement cannot destroy data | each is refused with permission denied (a statement that is accepted is a failure: stop and fix the grants) |
| D8 | As `dbp_owner`: `SELECT bool_and(is_demo) FROM patient;` and list `display_name` (NFR-03) | `true`; names are fictional "(demo)" names; no IC number or address column exists |
| D9 | Restore drill (NFR-11): run every step of section 6, including its login and queue read | counts match, login works and `GET /api/v1/staff/queue` returns 200 against the restored copy |
| D10 | Both sites, every screen | "Prototype, not MOH-approved" text visible (staff side panel and login; mother screens) |
| D11 | The real client address reaches the API (NFR-10, rate limits). From your PC: `curl -s -o /dev/null -X POST https://<api>/api/v1/auth/login -H 'X-Forwarded-For: 203.0.113.99' -H 'Content-Type: application/json' -d '{"identifier":"nobody-d11","password":"x"}'`, then as `dbp_owner`: `SELECT ip FROM audit_log ORDER BY id DESC LIMIT 1;` | the stored `ip` is your own public address, NOT `203.0.113.99`. A private or Vercel-internal address means the variable is not set or the platform hides the client (then every visitor shares one rate-limit bucket: a known limitation, see section 8); `203.0.113.99` means the API trusts a forged header: set `Hosting__TrustForwardedHeaders` to `false`, redeploy, and accept the shared bucket |
| D12 | Token never in a URL or in the host log | DevTools Network, filter `hubs`: every request (negotiate, polls, the close DELETE) has an `Authorization: Bearer` header and no URL contains `access_token` or a JWT. Then open the API project's runtime logs in Vercel (they show stdout and stderr and request lines), search the whole retention window for `access_token` and for `eyJ` | no token or JWT text anywhere; request lines show only `?id=` |
| D13 | The free plan really ran the container, and what limit applied | Record: the plan name, the build log line naming the Container preset, the maximum function duration shown in the project's Functions settings or the limits page, and a 3 minute idle on the staff board (DevTools Network: polls end with 200 and are re-issued, no 5xx or 504, banner stays connected) |
| D14 | The Supabase Data API cannot read the tables. From your PC: `curl -s -o /dev/null -w '%{http_code}' "https://<project-ref>.supabase.co/rest/v1/patient?select=*" -H "apikey: <the project's anon key>"` (read the anon key from the dashboard; do not paste it anywhere) | an error status or an empty list, never patient rows; then confirm the Data API setting is off in the dashboard |

## 6. Backup and one restore drill (NFR-11, manual)
Keep dumps outside this repository (they hold password, code, refresh-token and QR-token hashes and audit IP addresses). Retention proposed: 7 days; delete older files yourself. Dump only schema `public` (the application's schema): a whole-database dump would drag in Supabase's own schemas and roles, which a plain Postgres cannot restore.
```sh
mkdir -p "$HOME/dbp-backups"
PGPASSWORD="$DBP_OWNER_PASSWORD" PGSSLMODE=verify-full PGSSLROOTCERT=<path to the Supabase CA certificate> \
  pg_dump --format=custom --schema=public --host=<session pooler host> --port=5432 --username=<dbp_owner in the pooler format> --dbname=postgres \
  --file="$HOME/dbp-backups/dbp-$(date +%Y%m%d-%H%M).dump"
```
Restore drill (do it once; smoke D9). It restores into a throwaway local Postgres, then runs the API against the copy and signs in:
```sh
# 1. a scratch database (the password is generated for this container only)
DRILL_PW="$(openssl rand -hex 12)"
docker run -d --name dbp-drill -e POSTGRES_PASSWORD="$DRILL_PW" -p 127.0.0.1:55440:5432 postgres:16
# 2. the roles (same script, plain Postgres: the Supabase-only parts do nothing), then the data
PGHOST=127.0.0.1 PGPORT=55440 PGUSER=postgres PGPASSWORD="$DRILL_PW" PGDATABASE=postgres PGSSLMODE=disable psql -f db/supabase/01-roles.sql
PGPASSWORD="$DRILL_PW" pg_restore --no-owner --host=127.0.0.1 --port=55440 --username=postgres --dbname=postgres "$HOME/dbp-backups/<the dump>"
# pg_restore prints one harmless error ('schema "public" already exists') and exits 1; any other error is a failure.
# 3. counts: run in the copy and in the source (as dbp_owner); they must match
PGPASSWORD="$DRILL_PW" psql -h 127.0.0.1 -p 55440 -U postgres -d postgres -Atc "select (select count(*) from user_account), (select count(*) from queue_entry), (select count(*) from audit_log)"
# 4. run the API against the copy as dbp_app and sign in (the staff password is the one you chose when seeding)
export ConnectionStrings__Default="Host=127.0.0.1;Port=55440;Database=postgres;Username=dbp_app;Password=$DBP_APP_PASSWORD" Auth__Key="$Auth__Key" Auth__CodePepper="$Auth__CodePepper" ASPNETCORE_URLS=http://127.0.0.1:5082 ASPNETCORE_ENVIRONMENT=Production
dotnet run --project api/Api --no-launch-profile &        # wait for http://127.0.0.1:5082/health to answer 200
T=$(curl -s -X POST http://127.0.0.1:5082/api/v1/auth/login -H 'Content-Type: application/json' -d "{\"identifier\":\"aini.demo\",\"password\":\"$Seed__StaffPassword\"}" | sed 's/.*"accessToken":"\([^"]*\)".*/\1/')
curl -s -o /dev/null -w "queue read: %{http_code}\n" http://127.0.0.1:5082/api/v1/staff/queue -H "Authorization: Bearer $T"     # expect 200
# 5. clean up: stop the API (kill %1), then
docker rm -f -v dbp-drill
```
Pass when the three counts match the source, the login returns a token and the queue read is 200. Record the date, dump size and counts in `docs/work/results-S7.md`.

## 7. Rollback
- Static projects: in Vercel, promote or redeploy the previous deployment.
- API project: promote or redeploy the previous deployment.
- Database: there is no S7 migration. If data is wrong, restore a dump into a fresh Supabase project (run `01-roles.sql`, restore, `02-harden.sql`) and change `ConnectionStrings__Default`.
- Suspected compromise: change `Auth__Key` on the API project (ends every session); rotate the database passwords by re-running `01-roles.sql` with new values and updating `ConnectionStrings__Default`. Rotate the Supabase database password in the dashboard too.

## 8. Known limits of this demo deployment
- Live updates use SignalR over **long polling only** (the server offers no other transport, and the clients ask for it). The 15-minute JWT travels in the `Authorization` header of every hub request (negotiate, each poll, the close call). Proven by tests: no request URL the clients make contains the token, the API refuses a token in a URL (hub included), and the API's own logs do not contain it. NOT proven: Vercel's own request and runtime logs were not inspected; smoke D12 is how you check them. Until you have, treat the token-in-logs limitation as reduced, not closed.
- Scale-out: in-memory hub groups are per instance, so push can miss; the REST refresh (60 s worst case while the hub looks healthy) is what guarantees correctness. No Redis backplane.
- Cost of long polling: about three hub requests a minute per idle screen at the 20 s default (set `Hub__LongPollSeconds` higher for fewer); an update that does reach the instance shows in about half a second (measured locally on the previous 90 s setting).
- Public URLs, no access gate. Fictional data only; do not enter real people's details.
- Free-tier cold starts, possible Supabase pause, no scheduled backups, no custom domain. Any request body or duration limit on Vercel functions (a 4.5 MB body limit was mentioned for containers) is to verify on the live Vercel page; none of our requests should be near a body limit.
- Preview deployment URLs on `vercel.app` are deliberately not allowed by CORS.
- The camera needs HTTPS: test it on the production URL on a real phone (D3).
- The Supabase Data API, anon and authenticated roles exist on the project whatever we do; the protection is: Data API off, rights revoked, row level security on, and `dbp_app` the only role the API uses.

## Appendix A: Render fallback for the API (only if Vercel will not run it)
Static sites and the Supabase database stay as above. Replace section 2 with:
1. Render: new Web Service from this repository, free plan, runtime Docker, build context folder `api`, Dockerfile `api/Dockerfile` (field names may differ; read the live page). Render supplies a `PORT` value and the API now binds to it, so do not hard-code a port. Health check path `/health`.
2. The same environment variables as section 2 step 3 (leave `PORT` to Render). `Hosting__TrustForwardedHeaders=true` is expected behind Render's proxy; run D11. Render's free web service may sleep when idle and wake slowly (unverified; read its page); `Hub__LongPollSeconds` can stay at 20 or go back toward 90.
3. Use the Render URL as `apiBase` and keep CORS origins as the two static production URLs. Smoke D11 and D12 apply with Render's request log instead of Vercel's.

## Appendix B: earlier targets (superseded)
Cloudflare Pages (`_headers`, `_redirects`) and Neon (`db/neon/01-roles.sql`) were the first plan. They were replaced by Vercel (`vercel.json`) and Supabase (`db/supabase/*.sql`); the old files are in git history (commit `ca6e4a6` and later).
