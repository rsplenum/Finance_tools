# ACCT3: accounts anyone can find

Rahul, 14-12-2026: "Make the accounts live like signup and login etc. user dashboard etc". Accounts were already live (passkey and recovery code, sealed on the device, D-BIZ-42), but only from the sheet on Your clients.

## The contract

- **Who:** anyone on any page: a borrower, a DSA, an accountant.
- **In:** nothing new to type. Sign in is one touch of a passkey (or the recovery code); Sign up is one touch, then the code to keep.
- **Out:** Sign in and Sign up in the header of every page; `/account/` with the doors when signed out, and when signed in one page that holds the plan and when it ends, the documents made this month, the clients and each one's latest document, the devices and passkeys, the payments, Download everything and Delete my account.
- **Questions on the default path:** none added (CLAUDE.md 17).

Kept as it was: passkey-only, no email (D-BIZ-41). Sign-in by an emailed code or by Google is Rahul's to decide (`docs/TODO.md`, "Rahul's to-dos"): it needs an email sender and changes the privacy page.

## Built (14-12-2026)

- **The header** (`site/src/AccountLinks.astro` in `site/src/Base.astro`): signed out, Sign in and Sign up; signed in, Account. Which shows is set before the first paint from the device's mark (`site/src/account/flag.ts` `ACCOUNT_BOOT`, `<html data-account="in">`, hidden by a rule in `global.css`), so no page runs a script for it. On a phone (below 640 px) they are the last row of the Tools sheet, Sign in or Your account, as the bar holds the logo, a name as long as "Project report" and the theme and no more (an icon in the bar covered the logo on four tools at 360 px, found at the review); between 1024 and 1280 px, where the seven tools sit in the bar, Account is the icon alone and Sign up waits, so the bar's last tool never runs under them (measured on 11 pages at 360, 390, 640, 768, 1024, 1279, 1280 and 1440, signed in and out: no overlap).
- **`/account/`** (`site/src/pages/account.astro`, `site/src/account/Dashboard.tsx`): signed out, one panel with Sign in (`#in`) and New here? Make an account (`#new`), what is kept and why before the Make button (`Kept`), and beside it what the page holds once in. Signed in, a 7/5 grid: the plan (until when, documents made this month, AI reads of the month's allowance with a bar; with no plan, the two plans and a Buy where payments are on), the clients (up to six, the busiest first, each with its latest document and date, `site/src/account/dashboard.ts`), the payments; then devices and passkeys (sign a device out, add or remove a passkey, each with a fresh touch), and your data (space used, Download everything, sign out, delete the account).
- **Payments** (`worker/src/plan.ts` `paymentsOf`, read by `/account/me`): each plan bought, newest first, its sum as Razorpay took it, the day paid, and its first day where a renewal starts later. The plan's end is said once, on the plan. A preview calls main's Worker, so before this merges the list shows the plan held without its sum. Documents paid one by one on this device list under it.
- **Your clients' sheet** (`site/src/account/Account.tsx`): signed in, it says where the account stands and links to `/account/`; the plan and devices moved to the account page. Its shared parts (stages, the fresh touch, the recovery code, the warnings) are exported and used by both.
- **The site map** lists Your account under Your work.
- Tests: `tests/account-page.test.ts` (the clients' order and latest documents, this month's count, the header links and the boot script, the page, the site map); `worker/test/plan.test.ts` (payments listed after a renewal, none before migration 0004).

## Carried

One review (a fresh agent, the diff and the preview, 14-12-2026): no MUST. Fixed before merge, though SHOULDs: the phone header (above) and the recovery code, which a sync could swap for the dashboard after signing out and making a new account in one visit (the doors now hold their stage through a sync). Carried:

- SHOULD: a plan that has ended reads "No plan yet" while Payments lists it; say "Your Pro plan ended on <date>" with Renew (the Worker's `planOf` returns live plans only).
- SHOULD: with the Worker unreached or offline, Devices and Payments say "Reading…" for ever; say they wait for the connection, and offer a retry there.
- SHOULD: deleting the account drops to the doors with no word and no focus; say it is deleted and move focus to that line.
- SHOULD: the signed-out page at 1440 px leaves space under the left column beside the tall doors panel.
- MINOR: before the Worker with `payments` is live, a payment row has no sum and no date (goes at merge).
- MINOR: "Delete my account" renders in ink, not red (`LINK_BUTTON` holds `text-ink`; main too).
- MINOR: Devices and Your data each keep their own confirm, so two `account-confirm-input` ids can show at once.
- MINOR: `memoryMe().write` never sets the header's mark, so without IndexedDB the header stays on Sign in.
- MINOR: `paidPapers` drops ended one-by-one passes from "Paid one by one".
- MINOR: at 1440 px a long device label pushes its Sign out onto a second line.
- MINOR: while the recovery code shows, the header already says Account; a tap there reloads and loses the code.
- MINOR (older): signing out of this device fails offline (`signOut` rethrows network errors).

## End

- Merged: PR #581: Sign in and Sign up in every page's header (on a phone, the Tools sheet's last row); Your account at `/account/` with the plan and its end, documents this month, clients with their latest document, devices and passkeys, payments, Download everything and Delete my account; the Worker's list of payments.
- Carried: see above.
- For Rahul: sign in from the header of any page; Your account shows the plan, clients, devices and payments in one place. Two questions wait in `docs/TODO.md`, "Rahul's to-dos". On a phone the account is the last row of the Tools menu; to have it in the bar instead, the theme switch would move into that menu.
