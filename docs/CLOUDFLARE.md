# Cloudflare setup (done by the owner in the dashboard)

**§1 worked: the first preview deployed on 30-09-2026. §2's Worker steps were checked against Cloudflare's docs on 19-10-2026 (Workers Builds pages dated 15-10-2026); the D1 Console tab and Retry deployment are not in those docs, so they are from memory.**

## 1. Site: a Pages project connected to GitHub
1. Workers & Pages → **Create application** → the **Pages** option (it may sit under "Looking to deploy Pages?") → **Import an existing Git repository** → GitHub. Give Cloudflare access to `rsplenum/Finance_tools` only, select it, **Begin setup**.
2. Build settings:

   | Field | Value |
   |---|---|
   | Project name | `finance-tools` (the address became `finance-tools-9if.pages.dev`: Cloudflare adds a suffix when a name is taken) |
   | Production branch | `main` |
   | Framework preset | None |
   | Build command | `npm run build` |
   | Build output directory | `site/dist` |
   | Root directory (advanced) | leave empty: the build needs the root `package.json` |
   | Environment variables | none; Node 22 comes from `.node-version` (if the build log shows an older Node, add `NODE_VERSION` = `22`) |

3. **Save and Deploy.**
4. Previews per branch: project → **Settings** → **Builds** → **Branch control**: production branch `main` with automatic deployments on; preview branches **All non-production branches**. Each push to another branch then builds `https://<branch>.finance-tools-9if.pages.dev`, and the link appears on the GitHub pull request.
5. Check: the home page and `/dscr/` open, typing `70 L` shows `Rs. 70,00,000`, and the theme button cycles Auto → Light → Dark.

## 2. Worker (DEP1, D-TECH-38)
1. Done 19-10-2026: the D1 database `finance-tools` and the KV namespace `finance-tools`; their IDs are in `worker/wrangler.jsonc` (merged to `main` before step 3, or the first deploy fails).
2. **The events table, once:** **Storage & databases** → **D1 SQL database** → `finance-tools` → **Console** → paste all of `worker/migrations/0001_events.sql` → **Execute**. It is `IF NOT EXISTS`, so a later `npx wrangler d1 migrations apply finance-tools --remote -c worker/wrangler.jsonc` (which a pasted run does not record) re-runs it harmlessly. Check: `SELECT name FROM sqlite_master WHERE type = 'table';` lists `events`.
3. **Connect the Worker:** **Workers & Pages** → **Create application** → **GitHub** → the repository `rsplenum/Finance_tools`:

   | Field | Value |
   |---|---|
   | Project (Worker) name | `finance-tools-api` (must match `name` in `worker/wrangler.jsonc`, or the build fails) |
   | Build command | empty |
   | Deploy command | `npx wrangler deploy -c worker/wrangler.jsonc` |
   | Preview command (older screens: Non-production branch deploy command) | `npx wrangler versions upload -c worker/wrangler.jsonc` |
   | Root directory | `/` |

   **Save and Deploy**; the build log ends with the Worker's address, `https://finance-tools-api.<your subdomain>.workers.dev` (also under the Worker's **Settings → Domains & Routes**).
4. **Check:** that address with `/health` shows `{"ok":true,"missing":[]}`; a 503 names the missing binding. The rate limiter `EVENTS_LIMIT` (SEC1, D-TECH-61) comes with the deploy from `worker/wrangler.jsonc` (`ratelimits`): nothing to make in the dashboard; after the merge's deploy, `/health` should list nothing missing, and if it names `EVENTS_LIMIT` the batches answer 503 until it does.
5. **Point the site at it:** **Workers & Pages** → `finance-tools` (the Pages project) → **Settings** → **Variables and Secrets** → **Production** → **Add** → Type **Text**, name `PUBLIC_API_URL`, value the address from step 3 (a trailing slash is trimmed) → **Save**. Production only: previews would mix test clicks into the counts. Then **Deployments** → the top Production deployment → **⋯** → **Retry deployment** (if it is not there, the next merge to `main` does the same): the rebuild turns recording on and the footer's line about what is counted.
6. **Check a batch:** open the live site's `/dscr/`, change a field, switch to another tab, then in the D1 console: `SELECT at, page, kind, name FROM events ORDER BY at DESC LIMIT 5;`. `npm run usage` prints the funnels; it asks the D1 API at `api.cloudflare.com` itself (no wrangler login) with `CLOUDFLARE_ACCOUNT_ID` from the environment and an API token with D1 Edit on this account only: in a cloud session a Network secret for `api.cloudflare.com` (the proxy adds `Authorization: Bearer …`, so the session never sees it), elsewhere `CLOUDFLARE_API_TOKEN`. Done 19-10-2026: the Worker is at `https://finance-tools-api.rsplenum.workers.dev`, `/health` ok, a batch from the site's origin stored (204) and one from another origin refused (403); DEP1c (19-10-2026) read the funnels from a session, the token arriving and the account ID given in chat. With a custom domain, add it to `READ_ORIGINS` in `worker/wrangler.jsonc`, or the Worker refuses its batches.

## 3. The domain (LAUNCH, D-BIZ-31), done 23-11-2026
1. `arthaganit.com` is a zone on this account (bought elsewhere: **Add a domain**, Free plan, then the registrar's nameservers set to the two Cloudflare gives; at Cloudflare Registrar it is there already).
2. Pages project `finance-tools` → **Custom domains** → **Set up a custom domain**: `arthaganit.com`, then `www.arthaganit.com`; Cloudflare adds the DNS records and the certificate.
3. Worker `finance-tools-api` → **Settings** → **Domains & Routes** → **Add** → **Custom domain**: `api.arthaganit.com`. Check: `/health` there.
4. Both site addresses are in `READ_ORIGINS` (`worker/wrangler.jsonc`); `site` in `site/astro.config.mjs` is `https://arthaganit.com`.
5. Left: **Rules** → **Redirect Rules** → the "Redirect from WWW to root" template, so search engines see one address; and `PUBLIC_API_URL` (§2 step 5) may become `https://api.arthaganit.com`, then **Retry deployment**. `noindex` (`site/public/_headers`) goes only on the lawyer's word (LEGAL2).

## 4. Accounts (SUBS7, D-TECH-128, D-BIZ-41)
1. The D1 database `arthaganit-accounts` (id in `worker/wrangler.jsonc`, binding `ACCOUNTS`) has its own migrations in `worker/migrations-accounts/`. Applied 30-11-2026 from a cloud session (the proxy adds the token): `CLOUDFLARE_API_TOKEN=dummy npx wrangler d1 migrations apply arthaganit-accounts --remote -c worker/wrangler.jsonc`. A new migration is applied the same way before its PR merges. Check: `npx wrangler d1 execute arthaganit-accounts --remote -c worker/wrangler.jsonc --command "SELECT name FROM sqlite_master WHERE type = 'table'"` lists accounts, challenges, passkeys, records and sessions.
2. One secret (ACCT2b): `CAP_SECRET`, any long random text, keys the fingerprint of an address in the day caps' counters (new accounts, the AI's reads and drafts; `worker/src/caps.ts`), so the address cannot be read back by trying all 2^32. Set: **Workers & Pages** → `finance-tools-api` → **Settings** → **Variables and Secrets** → **Add** → Type **Secret**, name `CAP_SECRET`, value from `openssl rand -base64 32`; or `npx wrangler secret put CAP_SECRET -c worker/wrangler.jsonc`. Check: `/health` shows `"capKey":true`. Without it the counters use a plain hash with the day, as before. Changing it resets the day's counts once. The session's token cannot set Worker secrets (tried 01-12-2026: "No access"). Set by Rahul 01-12-2026. No R2. The Worker opens `/api/account/*` to previews (`*.finance-tools-9if.pages.dev`) and localhost, and to the live site only when `engine/data/accounts.json` `live` is true.
3. A local try: `npx wrangler dev -c worker/wrangler.jsonc --var READ_ORIGINS:http://localhost:<port>`, with the site served at `localhost` (a passkey cannot be made at 127.0.0.1).
4. **The stop (ACCT2), no deploy needed.** Set: `CLOUDFLARE_API_TOKEN=dummy npx wrangler kv key put accounts:paused "<why, today's date>" --binding KV --remote -c worker/wrangler.jsonc`, or in the dashboard **Storage & databases** → **KV** → the namespace bound as `KV` → **Add entry**, key `accounts:paused`, any value. Within a minute (KV's own delay) new accounts, new passkeys and every write that grows are refused with "Accounts are paused; your work is safe on this device"; sign-in, the pull, the download and delete keep working. Clear: `... kv key delete accounts:paused --binding KV --remote -c worker/wrangler.jsonc`, or delete the entry. It stops previews and the live site together: there is one Worker. A session can set and clear it: the token `finance-tools-usage` has D1 Edit and Workers KV Storage: Edit (added by Rahul 01-12-2026). Tried 01-12-2026: refused within 5 s of the set, open again within 50 s of the delete.
5. **The ceilings (ACCT2).** New accounts: 5 an address a day and 100 a day in all; storage: 400 MB of sealed records in all, below D1's 500 MB a database on the free plan (`engine/data/accounts.json`, each with its reason). On the paid plan (10 GB a database), raise `storeMB` there. The limits a minute are the Worker's own rate limits `ACCOUNT_LIMIT` (30 an address) and `ACCOUNT_GUESS` (10 an address, on sign-in and the recovery code), in `worker/wrangler.jsonc`, which a test holds against `accounts.json`. `npm run usage` ends with the accounts: held, MB of the ceiling, and a line a day of made, signed in, recovered, refused and deleted.
6. **Backups: D1 Time Travel**, on for every D1 database without setting anything: any minute of the last 7 days on the free plan, 30 on the paid (the privacy page says sealed backups lapse within 30 days; both agree). Tried 01-12-2026 on a scratch database (made, two rows deleted, restored, two rows back, the scratch deleted). To restore the accounts: `CLOUDFLARE_API_TOKEN=dummy npx wrangler d1 time-travel info arthaganit-accounts -c worker/wrangler.jsonc --timestamp=<ISO time before the harm>` names a bookmark; first set the stop (step 4), then `... d1 time-travel restore arthaganit-accounts -c worker/wrangler.jsonc --bookmark=<it>`; the command prints the bookmark to undo it. A restore brings back accounts deleted since: the log names them (`SELECT account FROM account_log WHERE kind = 'deleted' AND at > <ms>`); delete each again, its rows in accounts, passkeys, sessions and records, and lower `totals` by its bytes. Clear the stop.
7. Migration `0002_safety.sql` (ACCT2) applied to the remote database 01-12-2026, before its PR merged, on Rahul's word ("Migrate the database"). Check: the tables listed include account_log and totals; `sessions` has `passkey`.

Secrets (Razorpay keys, later) go in the Worker's **Settings → Variables and Secrets**, never in the repo.
