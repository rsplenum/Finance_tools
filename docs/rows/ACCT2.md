# ACCT2

The row: `docs/HANDOFF.md`. Written 01-12-2026 (D-BIZ-42). Budget L, Extra (security, law, people's data). At budget plus a quarter, stop at a finished part and write the rest as ACCT2b; the switch waits for all of it.

**Accounts, safe before they go live; then the switch.** Rahul, 01-12-2026: "Make the accounts live on website", then "Plan all safety checks now in ACCT2 itself. Safety first always." So `engine/data/accounts.json` `live` stays false until every check below passes on the preview; ACCT2's last commit turns it on, after Rahul's yes. Gathered from SUBS7's review (`docs/rows/SUBS1.md`, SUBS7's Carried), the DPDP Rules, and a look at what the live site lacks.

## A. Nobody gets into an account that is not theirs
1. **Remove a passkey** (SUBS7 MUST): a device signed out can sign back in with its own passkey. The sheet lists passkeys with Remove (never the last one); a route `DELETE FROM passkeys WHERE id = ? AND account = ?` that also ends that passkey's sessions.
2. **A fresh passkey touch** before Remove a passkey, Sign out another device and Delete my account (SUBS7 MINOR): a borrowed, unlocked laptop cannot wipe or take over the account.
3. **A cloned passkey refused**: a signature count lower than the stored one (or 0 after a nonzero one) fails sign-in instead of lowering the count (SUBS7 MINOR, `worker/src/passkey.ts`).
4. **Limits of their own for account routes**: today they share the events' 60 a minute an address (`worker/src/account.ts` :38). Give accounts their own binding in `worker/wrangler.jsonc`, tighter on `/account/in` and `/account/recover` (guessing), named with reasons in `accounts.json`.
5. **A Content-Security-Policy on the site** (`site/public/_headers` has none): the session token and the workspace key sit in the browser's storage, so a script injected into any page could read them. Scripts only from our own origin; connections only to the Worker; `frame-ancestors 'none'`. Walk every page and tool after it (the films, the PDF and Excel makers, the AI read) and fix what it blocks; the site check fails on a CSP error in the console.
6. **The "needs code" step's leftover session** signed out when the step is left (SUBS7 MINOR).

## B. Nobody can flood it, and Rahul's bill stays bounded
7. **A cap on new accounts** (SUBS7 MUST): a few an address a day and a ceiling of new accounts a day in all; refused in plain words in the sheet.
8. **A ceiling on all storage**: the Worker refuses new accounts and growth once the database nears a set total (below D1's 5 GB free plan, or a sum Rahul names), so a flood cannot become a bill. Named in `accounts.json` with its reason.
9. **A stop that needs no deploy**: a KV flag the Worker reads on each call; set, it refuses new accounts and writes with a plain "Accounts are paused; your work is safe on this device", while sign-in, export and delete keep working. Steps in `docs/CLOUDFLARE.md`, tried once on the preview.

## C. Nobody loses their work, or sees someone else's
10. **A browser holding a former account's workspace** (SUBS7 SHOULD): signing in with another account would send the first one's clients into it. Ask first; on a shared computer, never mix.
11. **Offline versions on two devices** (SUBS7 SHOULD): today only the longer list is kept (`site/src/clients/store.ts` `longer`): merge by stamp, so no version is lost.
12. **Equal copies** on a fresh sign-in take the server's, not a conflict (`sync.ts` `settle`); the pull picks records by `size` before reading blobs (`worker/src/account.ts` `sync`) (SUBS7 SHOULDs).
13. **A client named `..`** gives the zip a path `../`: clean every name in `site/src/doc/zip.ts` (SUBS7 MINOR).
14. **Backups**: confirm D1 Time Travel covers `arthaganit-accounts` and that a restore works; write the steps in `docs/CLOUDFLARE.md`. The privacy page already says sealed backups lapse within 30 days (D-BIZ-35); check that the two agree.

## D. The law: a year's bare log (DPDP Rules 2025, Rules 6(1)(e) and 8(3); in force about 13-05-2027, Rule 1(4))
15. As read on 01-12-2026 (check the text again before the words are final): logs kept a year **from each event**, not "a year after deletion"; the deletion's own row a year from the deletion.
16. A table `account_log` in a new migration (apply it to the remote database before the merge, `docs/CLOUDFLARE.md` §4): `at` (the minute), `account` (the random id; it names no one), `kind` (`made` with the consent wording's version, `in`, `recovered`, `passkey-added`, `passkey-removed`, `out`, `export`, `deleted`, `refused` for a failed sign-in), `device` (`deviceLabel` only). No IP, no user agent, no email (D-TECH-37, D-BIZ-41).
17. Each route writes its row inside its own `db.batch`, so a deletion and its row land together or not at all; `/account/delete` leaves `account_log` alone. No route updates or deletes a log row; the nightly cron (`worker/src/index.ts` `scheduled`) drops rows past `LOG_DAYS` = 366, named in `accounts.json`. A hash chain or a locked bucket is not asked by the Rules; not built.
18. The privacy page's Accounts section says it in one sentence, held by `tests/privacy.test.ts` against `LOG_DAYS` and the migration.

## E. Proof, then the switch
19. Tests in `worker/test/account.test.ts` for each item: a removed passkey refused; a lower count refused; the caps and the ceiling refused; the stop flag; the log row per route, one deletion leaving only log rows, the prune at 367 days and not at 365; no log row holds the token, the recovery half or the user agent. Client tests for 10 to 13.
20. **An outside review**: a fresh agent given the code, not this plan's conclusions, reviews `worker/src/account.ts`, `passkey.ts`, `site/src/account/` and the CSP; every MUST fixed before the switch.
21. **A walk on the preview**, at 390 and 1440, light and dark: make an account, add a laptop, remove the phone's passkey and see the phone refused, recover by the code, hit the cap, set and clear the stop, delete and see only the log row left.
22. **A daily count** for Rahul: accounts made, bytes held, refusals, in `npm run usage`.
23. **The switch**, the last commit and on Rahul's yes: `live` true, the Worker test's live-origin line expects 200, `docs/OWNER.md`'s line says how to try it.

## Rahul's, not the row's (`docs/OWNER.md`)
- The lawyer: must a security log keep the IP address (weak without it for spotting a break-in; keeping it reverses D-TECH-37)? Do sealed blobs we cannot read count as personal data to keep a year? Either answer changes a column, not the shape.
- The terms of use (TERMS1): whether accounts need a clause before the switch.

## Traps
- `docs/GOTCHAS.md`: grep D1, `batch`, migrations. The test D1 (`worker/test/d1.ts`) binds `?N` as D1 does.
- A new migration must reach the remote `arthaganit-accounts` before the merge, or sign-ups on previews fail.
- The CSP touches every page: run the full site check, not one page.
- Rule 17: no new question on any page's default path; the safety lives in the sheet and the Worker.

## Built in ACCT2 (01-12-2026)
Items 1 to 19 and 22, with their tests (`worker/test/account.test.ts` "ACCT2", `tests/account-sync.test.ts` "ACCT2", `tests/csp.test.ts`, `tests/privacy.test.ts`).
- The CSP (5) is written at build by `site/csp.mjs` into `_headers`: inline scripts by hash, Razorpay's whole domain (it publishes no host list), `blob:` for the PDF opened to print. `scripts/serve-dist.mjs` now applies `_headers`, so the site check meets the policy on every page.
- Backups (14): D1 Time Travel, 7 days on the free plan; a restore tried on a scratch database. Steps in `docs/CLOUDFLARE.md` §4.
- `npm run usage` ends with the accounts (22).
- Migration 0002 applied to the remote `arthaganit-accounts` on 01-12-2026, before the merge (Rahul: "Migrate the database").

## ACCT2b: what is left, then the switch
1. **The outside review's findings** (item 20, done 01-12-2026 by a fresh agent given the code only). Fix the MUSTs first, then the SHOULDs, or name here why not:
   - MUST: **adding a passkey needs no fresh touch** (`worker/src/account.ts` `/account/passkey`): a borrowed session adds its own passkey, which then passes `fresh()` and can remove the owner's passkeys and delete the account. Ask `fresh` there too (a passkey of the account, or the code; a device just signed in by the code passes with the code it typed). `worker/test/account.test.ts` expects 200 without it today: make it 403.
   - MUST: **rows are not capped**: a record of `blob: null` or a 1-character blob counts 0 bytes, so 50 a push, 30 pushes a minute, grow the database without touching `storeMB`. Charge each record a floor (say 256 bytes), cap records per account (say 5,000), passkeys (10), sessions (50), and `export` log rows; refuse a tombstone for an id the account never had. All in `accounts.json` with reasons.
   - SHOULD: the day's 100 new accounts and the 400 MB can be used up by a few addresses (an IPv6 /64 is many): Turnstile on `/account/new` (Rahul's call: a third party's check), and a line in `npm run usage` when either cap was met.
   - SHOULD: the cap's fingerprint `sha256(day|ip)` can be reversed (2^32 addresses): an HMAC with a Worker secret (`worker/src/caps.ts`, the AI caps too).
   - SHOULD: `/account/sync` reads and parses up to 8 MB before the session is checked: check the bearer first.
   - SHOULD: previews use the live `arthaganit-accounts` and KV: a preview's own D1 through a wrangler environment, before the switch.
   - MINOR: `notice` is not compared with `NOTICE`; `/new`'s catch calls every D1 error "taken"; `refused` rows can be written at 10 a minute for a known credential id; non-project records settle by device clocks; the zip has no UTF-8 flag (bit 11) and keeps trailing dots and spaces and Windows' reserved names (CON, NUL).
   - Found fine: the WebAuthn checks, no data crossing accounts, sessions, the recovery code, sealing, the totals, CORS, no logs, the CSP, the pass.
2. The walk on the preview (item 21), at 390 and 1440, light and dark, with a real passkey: make, add a laptop, remove the phone's passkey and see it refused, recover by the code, the cap's message, delete and see only the log rows left (`SELECT kind FROM account_log WHERE account = ?`).
3. The stop flag set and cleared once on the preview (`docs/CLOUDFLARE.md` §4 step 4): a session was refused setting the live KV key on its own; Rahul allows it or sets it himself.
4. The print tab: a PDF opened to print in Chrome, Safari and Firefox under the CSP (`object-src blob:`), and Razorpay's checkout paying a test order under it.
5. The switch (item 23) on Rahul's yes.

## Built in ACCT2b (01-12-2026)
Item 1, with tests (`worker/test/account.test.ts` "ACCT2b", `tests/account-sync.test.ts`):
- MUST, adding a passkey: asks a fresh touch. A session made in the last 5 minutes (`freshMinutes`) counts as one, so a device just signed in by its code adds its passkey at once; later the sheet asks the passkey or the code (`account-confirm` "to add a passkey on this device").
- MUST, rows: each record is charged at least 256 bytes (`recordFloorBytes`), tombstones too; 10,000 live records an account (`recordsMax`), 10 passkeys (`passkeysMax`, the 11th says so), 50 sessions (`sessionsMax`, the oldest seen goes); a tombstone for an id the account never had is not stored but answered `gone`, and the device drops its mark; `export` rows 20 a day, `refused` 100 a day (`exportsPerDay`, `refusedPerDay`), counted in the insert itself.
- SHOULD, the fingerprint: an HMAC with the Worker secret `CAP_SECRET` (`worker/src/caps.ts`, the AI's caps and new accounts alike); set by Rahul 01-12-2026, `/health` says `capKey: true` (`docs/CLOUDFLARE.md` §4 step 2).
- SHOULD, the bearer: checked before the body is read.
- SHOULD, a cap met: `npm run usage` says when the day's new-account cap was met.
- MINOR: `notice` must equal `NOTICE` (an old page is told to reload); `/new` says "taken" only when it is; the zip sets the UTF-8 flag and renames `CON`, `NUL` and trailing dots and spaces.
- Named, not built: **Turnstile** on `/account/new` is Rahul's call (a third party's check); wait until `npm run usage` shows the cap met. **A preview's own D1**: the Worker previews call is always main's, at api.arthaganit.com, so a branch's D1 would need a Worker per branch; a preview's passkeys are bound to its own address and cannot sign in on the live site, and the caps already bound what a preview can spend: not worth the machinery. **Non-project records by device clock**: small records (the firm's look, a client card), and "the last change wins" is what people expect.
- Item 2, walked locally (a preview cannot run new Worker code before the merge): Chromium's virtual passkeys on two devices against `wrangler dev`, phone at 390 light and laptop at 1440 dark: make, recover on the laptop by the code, add its passkey, remove the phone's, the phone refused ("That did not sign in. Try again, or use your recovery code."), the cap's message, delete, and only `account_log` rows left. One fix from it: a refusal now scrolls into view, since on a phone the sheet's end sat below the button tapped.

## ACCT2c: after the merge, then the switch
1. The walk again on a preview with a real phone and laptop, the other way round too (phone dark, laptop light).
2. Item 3 done 01-12-2026 (Rahul added Workers KV Storage: Edit to the token `finance-tools-usage`; a session set `accounts:paused`, `POST /api/account/new` answered 503 "Accounts are paused" within 5 s, then deleted it, 409 again within 50 s). Items 4 and 5 above: the print tab and Razorpay under the CSP, the switch on Rahul's yes.

## Built in ACCT2c (03-12-2026)
- The walk again, on the branch preview against the live Worker and the live `arthaganit-accounts`: Chromium's virtual passkeys (PRF on) on two devices, the other way round from ACCT2b, a phone at 390 dark ("Chrome on Android") and a laptop at 1440 light ("Chrome on Mac"). A client made on the phone; an account made with its passkey; the laptop signed in by the recovery code, the client arrived; the laptop's passkey added with no second touch (signed in within 5 minutes); the phone's passkey removed, confirmed with the laptop's; the phone refused ("That did not sign in. Try again, or use your recovery code."); the account deleted. Left in the database: five rows in `account_log` (made on Android, recovered, passkey-added and deleted on Mac, passkey-removed for Android), none in accounts, passkeys, sessions or records. No CSP refusal on either device; the only console errors were the phone's two 401s once its passkey was gone, as meant. The cap's message was not hit on the live database (5 throwaway accounts); ACCT2b walked it locally on the same code. One fix from it: the refusal had no room under it on the phone's sheet (`scroll-mb-8`).
- A real phone and laptop: Rahul's, after the merge (`docs/OWNER.md`, ACCT2c).
- Item 4, the print tab: in Chrome, the DSCR's Print opens its PDF in a `blob:` tab in Chrome's own viewer, no CSP refusal. Safari and Firefox are not in this container: Rahul's, a minute each (`docs/OWNER.md`); the CSP has been live on every page since ACCT2, so it is not a gate for accounts. Razorpay under the CSP: `checkout.js` loads and its window opens (a frame from api.razorpay.com), no CSP refusal; paying a test order waits for the keys (the Worker answers "payment is not set up"): SUBS8.
- Item 5, the switch: Rahul, 03-12-2026, "Yes, switch on" after the walk. `engine/data/accounts.json` `live` true; the Worker's test expects 200 from the live origin (it follows the switch).
- Traps met: the DSCR's Print sits in the closed `<details id="paper">`; a script opens it first (`scripts/stepped.mjs` does not). A scratch script launches with `executablePath: '/opt/pw-browsers/chromium'` (`docs/GOTCHAS.md`).
