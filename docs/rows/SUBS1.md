# SUBS1: the paid tier, planned

The row: `docs/HANDOFF.md`. Rahul, 29-11-2026: "write the subscription plan and start implementing it one by one": multiple client profiles; unlimited or higher document-generation limits; saved projects; financial statement import; Excel and PDF exports; scenario modelling; custom report branding; client sharing; revision history; client information entered once, available for every module. "Make sure to use only typescript unless something else is better and efficient in the long run"; "reuse the existing engine features functionality if needed".

Written 29-11-2026 by the SUBS1 lane (Orchestrator 15). The plan only: nothing here is built. Read with `docs/rows/ACCT1.md` (D-BIZ-34), `docs/rows/PAY1.md` (PRO1's old plan, Rahul's prices), `docs/rows/TIERS.md`, the PRO2 row of `docs/HANDOFF.md` and `docs/TWINS.md`.

## The contract (brief-first)

- **Who:** a CA, a DSA or a consultant who makes papers for many borrowers, on a desktop at the office and a phone at the client's. A borrower with one loan stays on the free path and pays per paper, as today.
- **Inputs:** none new on any tool's default path (rule 17). A client is typed once, on its own card; every tool then opens with that client's facts filled. Choosing a client is a pick at the top of a tool, not a question.
- **Outputs:** the same papers in PDF, Excel and Word, clean and in the firm's own look; a client book; each client's projects and their versions; scenarios side by side; a link to share a paper.
- **Without an account nothing changes** (D-BIZ-34): every tool, its answer and its watermarked preview stay free with no sign-up.

## The one idea under all ten

One **workspace** on the device: clients, their projects, each project's versions and scenarios, the firm's look. It works with no account. An account adds three things only: the workspace kept in step across devices (encrypted on the device first, so we can read none of it), sharing, and the plan that opens clean papers without paying for each. So the first five rows are built on the device and need none of Rahul's answers; the server rows come after, behind a switch that stays off until Rahul says, as the payment gate was (`price.json` `live`).

Generalised, I add four to Rahul's ten, each needed by his: **the account itself** (sign-in, devices), **the firm's seats** (PRO1's "3 users"), **your data out and gone** (export everything, delete the account: the DPDP Act's rights) and **a client's papers in one bundle** for the lender (one zip, `site/src/doc/zip.ts`).

## Each feature

| # | What the user gets, in plain words | What exists today | What must be built | Row |
|---|---|---|---|---|
| 1 | **Client profiles.** A list of my clients; open one and see its papers. | Nothing: each tool keeps one set of answers per device (`fields.tsx` `useKept`, `draft:<tool>:v…`; the DSCR's own copy `worked/kept.ts`). | The workspace store (IndexedDB, records shaped for sync: id, kind, client, updated, version, body); the client card; the client list. | SUBS2 |
| 2 | **Client details typed once, in every tool.** Name, constitution, trade, place, the year end, the audited years' books: every tool opens with them. | PROJ1 hands the CMA's books to the projections (`fields.tsx` `handDraft`, `otherDraft`); CASE1 (one case across the four tools) was planned and never built. | One client shape (the books in the CMA's heads, `engine/cma.ts` `HEADS`, `YEARS`) and one map from it to each tool's blank, pure and tested; a tool's own answers stay its own. CASE1 folds in here. | SUBS2 |
| 3 | **Saved projects.** Each paper I make is kept under its client: the DSCR for the term loan, the CMA for renewal. | Each tool keeps only the latest answers; the report keeps its records on the device (`report/record.ts`, REC1, D-DOC-26). | A project is one tool's answers and level under a client, named; open, rename, copy, delete. | SUBS3 |
| 4 | **Revision history.** Every version I sent to the bank, what changed between two, and back to any of them. | REC1 numbers a report, adds versions, prints a fingerprint of the answers (`engine/report-record.ts`); the report only. | REC1's record for every tool's paper; a version saved at each download; a compare: the answers changed, old → new, and the engine's key figures side by side; restore as a new version (never overwrite). | SUBS3 |
| 5 | **Scenarios.** The same project as asked, as the bank wants it, and in a bad year, side by side. | The stresses and What if (`engine/what-if.ts`, TWINS "If things go worse", two copies); the report's best, base and worse cases (TIERS). | A scenario is a named copy of a project's answers; up to four side by side, each worked by the engine; one chart of the level against its benchmark (`worked/Levels.tsx` `levelScale`). Merges the two "If things go worse" copies first (TWINS rank 7). | SUBS4 |
| 6 | **Statement import.** Give the audited statement; its figures land in the right heads, each shown with where it came from, checked, and counted only once I tick it. | PDF: the AI points to page and line, the engine copies the digits and checks the totals, the borrower ticks (`engine/read.ts`, `site/src/cma/Read.tsx`, U1, D-UX-44); off until the `ANTHROPIC_API_KEY` secret is set. Excel: nothing (CMA4's plan). | Excel import with no AI: each figure with its sheet and cell, the same checks and ticks (`CheckStep.tsx`); the import fills the client's books, so every tool has them (feature 2). PDF reads counted per month (feature 7). | SUBS5 |
| 7 | **More papers.** Clean papers without paying for each, and enough AI reads. | Pay per paper (PAY1, `worker/src/pay.ts`): a pass per borrower's paper for 30 days, signed by the Worker. | The plan's pass from the same Worker: an account with a live plan gets each paper's pass without a payment; papers and AI reads counted in D1 by month; a meter ("AI reads: 12 of 30 this month"). | SUBS8 |
| 8 | **Excel and PDF exports.** | Built: PDF, Excel and Word for the DSCR, the report, the CMA, the estimate, the eligibility and the projections; the schedule free (`site/src/doc/`, `Downloads.tsx`). | Nothing new in the writers; the plan opens them clean (7), in the firm's look (9); plus the bundle: one client's papers in one zip. | SUBS6, SUBS8 |
| 9 | **Report branding.** My firm's name, logo, address line and colour on every paper. | None (PRO1's letterhead never built); every paper carries our footer. | One "look" record in the workspace, read by `doc/pdf.ts`, `docx.ts`, `xlsx.ts` (cover, header, footer); a preview beside the form; refuses "architect" and any PAN, GSTIN or Udyam number. | SUBS6 |
| 10 | **Client sharing.** A link to a paper for my client or the lender; my colleagues see the firm's clients. | Nothing. | A read-only link to one paper or a project's papers: the paper encrypted, its key in the link after `#` (never sent to us), 30 days, revocable. Seats: the firm's clients for each member. | SUBS9, SUBS10 |
| + | **The account** (added): sign in on any device, the workspace in step. | ACCT1's plan (D-BIZ-34); D1 (`finance-tools`, events only) and KV bound to `finance-tools-api`; no R2. | Sign-in by passkey, the recovery code as the fallback, no email (D-BIZ-41: Razorpay asks the payer for one at payment, SUBS10 for an invite); the workspace key made on the device, kept behind a recovery code shown once; records sealed with AES-GCM (WebCrypto) before they leave; D1 holds who, the plan and each record's id, size and date; the sealed records sit in D1 too while each is under 1.4 MB (D-TECH-128), R2 only past that. | SUBS7 |
| + | **My data out, and gone** (added). | The privacy page tied to code (`site/src/privacy.ts`, D-BIZ-22). | Export: the whole workspace as one zip (readable JSON and each paper); delete: the account and every record at once; the privacy page's new section held by `tests/privacy.test.ts`. | SUBS7 |

## What the user sees (show-dont-tell, smooth-flow)

Walked first at the extremes: 300 clients; a client's name of 80 letters; a client with no books; books in crores beside one in thousands; a loss year; a project with 40 versions; four scenarios where one fails; no network; the plan lapsed mid-month.

- **The client pick:** on every tool, one line under the head, beside Carry on and Start fresh (TWINS "Carry on or start fresh"): "For: Meera Foods ▾". Picking fills the page only on a tap (smooth-flow 1), and a band names the client with a way to clear it: the "Load a worked example" band (`LoadExample.tsx`), widened, never a copy. A figure from the client card carries the grey line under it that a worked example's figures carry, and changes in place (`worked/Sheet.tsx`); a change asks once: "this paper only" or "the client too".
- **The client book** (`/clients/`): at 390 px a list, one row per client: the name, the trade, the last paper and when; a search box from 10 clients. At 1440 px the list on the left, the open client on the right: its card, its projects as rows (tool, level, versions as dots on a line), the books as a bar a year (sales, profit). Empty: one line and [Add a client], with the worked example's client to try.
- **Versions:** a line of dots, newest right; tap two to compare: the answers changed as rows, old → new, and the paper's key figures (the DSCR's average and least, the loan, the limit) as two bars each. Restore makes a new dot.
- **Scenarios:** at 1440 px up to four columns; at 390 px cards that swipe (TWINS "Year strips that swipe"); one chart above them: each scenario's level against the benchmark, the failing one marked, its break point under it.
- **The meter and the plan:** one line in the account sheet; a bar only for what is capped.
- **Sharing:** one sheet: who it is for, how long (30 days), [Copy link]; the list of live links with [Stop].

## The order: one row, one fresh session, one thing Rahul can open

Each row on its own branch `<row>-<word>`, with the money and the papers' checks where it touches them. Rows 2 to 6 need **none** of Rahul's answers: they go first, in this order. Each is free and on the device until the plan exists; nothing is gated, so nothing waits.

| Row | Deliverable Rahul can open | Size, effort | Needs Rahul? | Builds on |
|---|---|---|---|---|
| SUBS2 | **Clients, typed once.** `/clients/` on the preview: add a client (or the worked example's), open the DSCR, the report, the CMA, the projections and the eligibility each filled with its facts and books. The workspace store under it. Folds CASE1 in, and the DSCR's own kept answers onto `useKept` (TWINS rank 14). | L, Extra | No | `fields.tsx`, `LoadExample.tsx`, `engine/cma.ts`, PROJ1 |
| SUBS3 | **Projects and versions.** Each paper saved under its client at download; the version line; compare two; restore. REC1's record on every tool's paper. | L, high | No | SUBS2, `engine/report-record.ts`, `report/record.ts` |
| SUBS2b | **A partner's or a director's own income into the loan eligibility**: a firm's or a company's client on `/clients/` brings the person's own income over to the eligibility, never the firm's or the company's profit (D-UX-402, `site/src/clients/map-eligibility.ts`). | M, Extra (money) | No (answered 30-11-2026) | SUBS2, `map-eligibility.ts`, `engine/` eligibility |
| SUBS4 | **Scenarios side by side**, on the DSCR and the report first, then the CMA. First merges the two "If things go worse" copies into one part. | M, Extra (money) | No | SUBS3, `engine/what-if.ts`, `worked/Levels.tsx` |
| SUBS5 | **Excel statement import** into the client's books, sheet and cell beside each figure, the engine's checks, a tick each. CMA4's import, done once for every tool. | L, Extra (money) | No (no AI in it) | SUBS2, `engine/read.ts` checks, `CheckStep.tsx` |
| SUBS6 | **The firm's look on every paper**, and a client's papers in one zip. On the device; Pro and Enterprise decide later who gets it. | M, high | No (answered: "Made with Arthaganit" on free papers only, D-BIZ-40) | `site/src/doc/`, `zip.ts` |
| SUBS7 | **Accounts and the encrypted workspace**: passkey sign-in, the key on the device, sync to D1 (no R2 yet), devices, export all, delete; the privacy page's new section. Behind a switch, off on the live site until Rahul says. | L, Extra | Yes to switch on (5): built on the recommendations | SUBS2–6; ACCT1 |
| SUBS8 | **The plan**: buy Pro or Enterprise by Razorpay (the yearly sum from `price.json` and `engine/price.ts`, worked twice), the plan's pass, the counts and the meter, no ads for payers, no "Made with Arthaganit" on a payer's papers (D-BIZ-40), invoices by email. Gate off, test mode, as PAY1. | M, Extra (money) | Yes (1–4) | SUBS7, `worker/src/pay.ts` |
| SUBS9 | **Sharing a paper**: the sealed link, 30 days, stop it. | M, high | Yes (6) | SUBS7 |
| SUBS10 | **The firm's seats**: invite by email, the firm's clients for each member, a member removed loses them. | M, high | Yes (1, 6) | SUBS7, SUBS9 |

Then PRO2 (bank formats) builds on SUBS6 and CMA4; it keeps D-BIZ-01 (point 10).

### Carried to SUBS6 (MUSTs only, Rahul 30-11-2026)

From #344 (Orchestrator 24's review of 48932ab):
- `site/src/cma/Read.tsx` about :223: "Also needed … not in the statement" asks for drawings and the 12-month instalments while the Notes sheet that holds both still waits for its unit; a Nil tapped then sits under the real figure.
- `site/src/cma/gaps.ts` :35-37, `Front.tsx` :348: any text counts as filled; a refused figure ("(5.00)", "-600000") makes its gap row vanish, and the −6,00,000 is carried into the next year as pencil. Treat it as a gap and say why at the box.
- `gaps.ts` :35: an audited year wholly empty between two filled years is not listed, yet the engine (yearsGiven) blocks on it.
- The CMA report prints "₹45,76,304.75 more than the limit" with paise.

From #340: Orchestrator 22's SHOULDs and MINORs on 7ad23e5 (W3 ✕ on failing lines, the minus sign at `dscr/model.ts` :1668-1675, `dscr/document.ts` :434, `lender.ts` :264), unless SUBS4 fixed them before Rahul's word.

### SUBS6, done (#348, 30-11-2026)

- **Merged:** the firm's name, address line, colour and logo on every paper of every tool (PDF and Word with the logo, Excel the name and address), from one record on the device, set on Your clients with a preview above the boxes. The form refuses "architect" and any PAN, GSTIN, Udyam or Aadhaar number. Each final clean PDF for a client's project is kept, and the client's card sends them all in one zip. The #344 MUSTs above came in by cherry-pick (146e29c).
- **Carried** (the review's SHOULDs and MINORs, file:line at 92c299d): with a long address the paper's own header on the PDF band is cut to a word with no ellipsis (`doc/pdf.ts` :58); the form's preview text is too small to read at 390 px and always says "DSCR statement" (`clients/Firm.tsx` PaperTop); the hidden logo input takes focus (`Firm.tsx` :124, needs tabindex -1); focus drops to the page after Undo and stays on Keep after a refusal (`Firm.tsx` :66); the Word headers share picture id 9001 when a paper has a cover (`doc/docx.ts` :215); no site check drives the form, a branded download or the zip; WebP and SVG logos are taken though the hint says PNG or JPEG; a download tapped before the firm is read, or after it is changed in another tab, goes out without the change (`Downloads.tsx` useFirm). Still open from #340: W3 ✕, the minus sign at `dscr/model.ts` :1668-1675, `dscr/document.ts` :434, `lender.ts` :264.
- **For Rahul:** add your firm on Your clients and download any paper to see it; say whether Pro keeps the small "Made with Arthaganit" line under your band. Answered 30-11-2026: free papers only (D-BIZ-40), built in SUBS8.

### SUBS7, done (30-11-2026)

- **Built:** on `/clients/`, an Account button beside Your clients (previews and localhost only; `engine/data/accounts.json` `live` false keeps it off the live site, and the Worker answers 403 there). Make an account with a passkey alone, no email (D-BIZ-41); a 25-symbol recovery code shown once, the loss said once in plain words. The key is made on the device; every client, project, version and paper is sealed there (JSON, gzip, AES-GCM, the record's id as its tag) and synced to D1 `arthaganit-accounts` through `/api/account/*` (`worker/src/account.ts`, `passkey.ts`; WebAuthn checked with WebCrypto). A second device signs in with the passkey (and the code when its passkey cannot open the key); its clients arrive by sync. The sheet lists passkeys and devices (each signed out alone), the space used (50 MB an account, 1.4 MB a record), "Download everything" (one zip, a folder a client) and "Delete my account" (every row at once). The privacy page has an Accounts section, held word by word by `tests/privacy.test.ts` against the code that sends and stores. Firm look and DSCR "kept" lines say "on all your devices, sealed" once signed in.
- **Checked:** `tests/account-seal.test.ts` (8), `tests/account-sync.test.ts` (10), `worker/test/account.test.ts` (the Worker's routes against a real D1 shape and a software authenticator), the privacy test (15); a walk with a virtual passkey at 390 light and dark: make, code, sign in on a laptop, the example client synced, the devices named.
- **From SUBS6's Carried, fixed:** the Word headers' shared picture id (a cover's header now 9002), the hidden logo input out of the tab order, focus on Change after Undo.
- **Carried:** sharing (SUBS9) and seats (SUBS10) build on the sealed records; R2 only when a record passes 1.4 MB; the bare preview host `finance-tools-9if.pages.dev` makes passkeys under its own address.
- **For Rahul:** the lawyer's question on DPDP's year of logs, trying it after the merge, the switch, and the sheet's edge (`docs/OWNER.md`).

Accounts database (D-TECH-128; 30-11-2026, at Rahul's word "We would need a database on cloudflare to save users info"): D1 `arthaganit-accounts`, id c3c663d3-d78d-45d1-96bc-e39bf30999a9, region APAC, empty. It is kept apart from `finance-tools` (events only). SUBS7 binds it to `finance-tools-api` as ACCOUNTS, with its own migrations. The sealed workspace records go in D1 as blobs while they are small. R2 is not needed yet, and the API token has no R2 access.

## Traps for the rows

- **One store, one map**: the client's books are the CMA's heads; each tool reads them through one pure map with a test per tool. No tool gets its own client copy (TWINS; Rahul, 28-11-2026).
- **IndexedDB, not localStorage**: 300 clients with versions pass localStorage's few megabytes. Storage blocked (a private window) leaves the tool working as today, with one line saying nothing is kept.
- **Figures stay the engine's** (rule 12): a client's books, an import or a restored version are answers; every figure shown is worked again by the engine, never read from the store.
- **The papers are made in the browser** (D-TECH-31): a plan's pass is honest, not a lock; count what costs money (AI reads) strictly and papers loosely.
- **Encrypted means unrecoverable**: a lost key and a lost recovery code lose the workspace. Say it at sign-up, in plain words, once.
- **Rule 19**: no PAN, GSTIN, Udyam or Aadhaar field in a client, a look or a share; the boxes refuse one by `report/read.ts`'s `ID_NUMBER`. The DSCR paper's optional GSTIN (D-DOC-10) stays typed per paper and never syncs.
- **The question ceiling**: picking a client is not a field; the site check's counts must not move.
- **Merges**: SUBS2 touches every tool's page; it runs alone, with no other lane on those pages (`docs/LANES.md`, MERGE1).

## For Rahul

Answered, 30-11-2026: Rahul, "I accept your recommendations (change firm to enterprise)" (D-BIZ-39). Each stands as written below, with "Firm" named "Enterprise".

1. **Price and tiers.** Free as now, with pay per paper beside it (DSCR ₹199, report ₹299/399/499 by level, CMA ₹499, + GST). **Pro ₹4,999 a year + GST** for one person (your test price, 27-11-2026), every level of every paper. **Enterprise ₹17,999 a year + GST for 3 people** (your file), with your look on papers and no Arthaganit line. Monthly (₹999) held. *Recommend: yes as written.*
2. **Limits.** Papers unlimited for Pro and Enterprise (they are made in the browser anyway, D-TECH-31); AI statement reads 30 a month per person (your file's figure), since each read costs us money. *Recommend: yes.*
3. **Paying means no ads.** Ads sit only on guide pages (ADS1); we hide even those for a signed-in payer. *Recommend: yes.*
4. **Payment, GST, invoices.** Razorpay, as for papers: one yearly payment (UPI, card, net banking), a reminder 15 days before it ends; auto-renew later. GST 18% on top from `price.json`; the invoice by email from Razorpay (D-BIZ-35); a firm's GSTIN for input credit goes into Razorpay's invoice form, never stored by us (rule 19). Before the first charge: GST registration, your CA on the heading and IGST (PAY1's points 1–3). *Recommend: yes.*
5. **Where data lives, consent, the privacy page.** Cloudflare (D1 and R2), sealed on the device first, so neither we nor Cloudflare can read a client's figures. At sign-up, one plain consent: what is kept, why, where, for how long, how to take it out or delete it. A CA confirms they have their client's consent for the client's figures; for those we keep them only for the CA. A closed account is deleted at once, backups within 30 days (your 30, D-BIZ-35). A lapsed plan keeps the workspace readable and exportable for a year, with two emails before deletion. The privacy page gains an "Accounts" section, held to the code by its test. The DPDP Rules' current text is read by the row before the words are final. *Recommend: yes.*
6. **Sharing: who sees what.** A read-only link to one paper, or one project's papers, for the client or the lender; 30 days; you can stop it; the key is in the link, so we cannot read it. In an Enterprise plan, each member sees all the firm's clients; nobody sees another firm's. A client never edits. *Recommend: yes.*
7. **No PAN or GSTIN (rule 19).** Client profiles have no field for PAN, GSTIN, Udyam or Aadhaar, and every box refuses a number shaped like one. *Recommend: yes; nothing for you to do.*
8. **Statement import (rule 12, D-UX-44).** Excel needs no AI: each figure with its sheet and cell, checked, ticked. PDF: the AI only points to page and line; the engine copies the digits and checks the totals; each figure counts only when ticked. It is built and waits on the `ANTHROPIC_API_KEY` secret: your money, set it when you want PDF reads. *Recommend: Excel first; the key when Pro goes live.*
9. **Branding (rule 21).** Name, logo, address line and colour on every paper; the word "architect" refused anywhere a firm types it, even in its own name. *Recommend: yes.*
10. **Your employer bank (D-BIZ-01).** Pro is sold to professionals across India on the internet; no page, campaign or share aimed at that bank's customers; when bank formats come (PRO2), none of that bank's, each bank's format added only on your yes. *Recommend: yes.*
11. **The names.** "Pro" and "Enterprise" (Rahul's name for "Firm"). *Recommend: yes, or give yours.*
