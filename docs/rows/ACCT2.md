# ACCT2

The row: `docs/HANDOFF.md`. Written 01-12-2026, the session that switched accounts on (D-BIZ-42). Budget S to M, high (law and security).

**Accounts, safe to leave on: a year's bare log, a lost device shut out, a cap on new accounts.** Accounts went live on 01-12-2026 on Rahul's word, before the three items below, which SUBS7's review had set as "before the switch". Build all three in one row; each is small.

## 1. A year's bare log (DPDP Rules 2025, Rules 6(1)(e) and 8(3); in force about 13-05-2027, Rule 1(4))
- **What the Rules ask, as read on 01-12-2026** (D-BIZ-22's reading; check the text again before the privacy page's words are final): keep logs of processing a year **from each processing**, not "a year after deletion". The deletion's own row is kept a year from the deletion.
- **Build:** a table `account_log` in a new migration under `worker/migrations-accounts/` (apply it to the remote database before the PR merges, `docs/CLOUDFLARE.md` §4): `at` (to the minute), `account` (the random id already used; it names no one), `kind` (`made` with the consent wording's version, `in`, `recovered`, `passkey-added`, `passkey-removed`, `out`, `export`, `deleted`), `device` (the kind only, `deviceLabel`). **No IP, no user agent, no email**: we keep none today (D-TECH-37, D-BIZ-41).
- One row per route in `worker/src/account.ts` (`ACCOUNT_PATHS`), inside the same `db.batch` as the route's own write, so the deletion and its row land together or not at all. `/account/delete` leaves `account_log` alone; it already names its tables (line 138).
- The nightly cron (`worker/src/index.ts` `scheduled`, beside `events.ts`'s prune) deletes rows past `LOG_DAYS` = 366, named in `engine/data/accounts.json` with its reason and source.
- "Immutable": D1 cannot lock a row; no route updates or deletes `account_log` save the prune, and a test holds that. A hash chain or a locked bucket is not asked by the Rules; leave it unless the lawyer asks.
- The privacy page's Accounts section: one sentence (what, why, a year), held by `tests/privacy.test.ts` against `LOG_DAYS` and the migration.
- Tests (`worker/test/account.test.ts`): each route writes its kind; a deletion leaves only log rows; the prune drops a row of 367 days and keeps one of 365; nothing in a log row matches the session token, the recovery half or the user agent.
- **For the lawyer** (`docs/OWNER.md`): must a security log keep the IP address (weak without it for spotting a break-in; keeping it reverses D-TECH-37)? Do sealed blobs we cannot read count as personal data to keep a year? Either answer changes a column, not the shape.

## 2. Remove a lost device's passkey (SUBS7's carried MUST)
A device signed out can sign back in with its own passkey. The sheet lists passkeys with **Remove** (not the one in use; never the last); the route `DELETE FROM passkeys WHERE id = ? AND account = ?`, which also signs out that passkey's sessions; logged as `passkey-removed`. Ask a fresh passkey touch for Remove and for Delete my account (the review's MINOR).

## 3. A cap on new accounts (SUBS7's carried MUST, now that the switch is on)
A script can make many 50 MB accounts. Use the Worker's rate limit (a binding like `EVENTS_LIMIT` in `worker/wrangler.jsonc`): a few accounts an address a day, and a ceiling of new accounts a day in all, named in `accounts.json` with their reasons. Refused plainly in the sheet ("Too many new accounts from here today; try tomorrow").

## Traps
- `docs/GOTCHAS.md`: grep D1, `batch`, migrations. The test D1 (`worker/test/d1.ts`) binds `?N` as D1 does.
- A new migration must reach the remote `arthaganit-accounts` before the merge, or live sign-ups fail.
- Rule 17: no new question on any page; the log is invisible to the user.
