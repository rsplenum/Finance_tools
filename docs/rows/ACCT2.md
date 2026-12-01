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
