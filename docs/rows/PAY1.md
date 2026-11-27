# PAY1 and PRO1: the paid plans

Rahul sent the file below on 27-11-2026 with the words "For paid plans". It is the spec for what is paid and at what price. Read it whole; the plan follows from it.

## What it settles (Rahul's file, 27-11-2026)

- **Two prices at launch, A and C; B (credit packs) is held** until DSAs ask.
- **A, pay per paper:** the DSCR ₹199; the project report ₹499 (it carries the DSCR and a CMA summary); the full CMA (Forms I to VI) ₹499. One clean PDF, Excel and Word, and **30 days of free revisions to that file** (banks ask for changes).
- **C, ArthaGanit Pro:** ₹8,999 a year or ₹999 a month; a founding price of ₹4,999 for year one to the first 100 professionals; a firm add-on at ₹17,999 a year for 3 users and white-label. Unlocked by a licence key, not an account, so no login and nothing leaves the device. *Superseded by D-BIZ-34 (27-11-2026): accounts, optional; the key may ride on one.*
- **Free stays free:** all the tools with results on screen and no login, the DSCR eligibility answer, the home's demo, and a watermarked preview of every paper.
- Still off until the final launch (D-BIZ-29): the gate is built and tested, and every download stays free until Rahul says go live.

## What the file leaves to Rahul (flag, do not decide)

- The estimate: the file leans to keeping it fully free (homeowners will not buy Pro). Until Rahul says, build it free.
- Pro at ₹8,999 as written; the file asks whether to test ₹7,999 or ₹11,999 first.
- GST: shown included (borrowers) or plus GST (professionals). Rahul's CA decides; show neither until then.
- The eligibility and the repayment schedule (D-BIZ-32) are not in the file: they stay free, with no paid paper, until Rahul says.
- **Pro's "formula-intact Excel" meets D-DOC-21 (no formulas in any Excel copy, Rahul, 13-11-2026).** D-DOC-21 stands until Rahul says otherwise; Pro's Excel holds the engine's figures, as every copy does.
- Before charging: the Terms and Refunds pages are final (they are drafts), and a cap on AI drafts in Pro (the file suggests 30 a month).

## The rows

- **PAY1 (M, Extra):** rework PR #265 (branch `pay1-gate`, built at ₹499 a paper for 30 days) to A: the per-paper prices above, the 30 days as revisions to that one file, the watermarked preview free, Razorpay (D-TECH-01) in test mode, the gate off until go live. Prices live in a dated data file with this file as their source (rule 13). Money paths get the money-maths-checks.
- **PRO1 (L, Extra), after PAY1 merges:** Pro's licence key on the device, saved client files on the device, the firm's letterhead and a UDIN block on the papers, bank-norm overrides and a sensitivity table, the founding price. Start from brief-first; Rahul's open questions above stay open.

## Rahul's answers of 27-11-2026 (they replace the ones above where they differ)

1. Prices are shown **plus GST**, never with GST in it: the DSCR paper Rs. 199, the project report Rs. 499, the full CMA Rs. 499, each plus GST. The prices live only in `engine/data/price.json` with source and date (rule 13); the GST and the sum come from the engine (`engine/price.ts`, rule 12).
2. Pro is PRO1's row. Its test price is Rs. 4,999 a year; Rs. 999 a month is held. PAY1 writes nothing for Pro and prices it nowhere on the site.
3. The Excel copy keeps no formulas (D-DOC-21); the writer is untouched.
4. The site opens on Monday 30-11-2026 but stays **locked**: `live` stays false until Rahul says "go live". Razorpay stays in test mode.
5. The Terms and Refunds pages: finished to these prices and to what one payment opens, still drafts; what is legal and unsettled is under "For Rahul" below.

## What PAY1 built (PR #265)

- **One price file, one engine.** `engine/data/price.json` (dated 27-11-2026, `sure` illustrative, GST `sure` review): the three papers in rupees, the 30 days, `live` false, the free tools, and GST at 18% with its source (CBIC's rate list from Notification 11/2017-CT(Rate), and the GST Council's 56th meeting, 03-09-2025). `engine/price.ts` works each sum two ways to the paisa (the GST added; the price times 1.18 in one step) and gives none if they differ: Rs. 199 + Rs. 35.82 = Rs. 234.82 (23482 paise); Rs. 499 + Rs. 89.82 = Rs. 588.82 (58882 paise), held in `tests/price.test.ts`.
- **A paper is its tool and the borrower named on it.** One payment opens that borrower's paper on the device it was paid on, for 30 days: PDF, Excel, Word and Print, again and again while its figures change. The name is read from the paper's file name (every tool already writes it there); it stays on the device beside the pass and never goes to our server. Another name is another paper.
- **The gate** (`site/src/Downloads.tsx`, the same on the DSCR, the report and the CMA): the price large ("Rs. 499 + GST"), a small bill under it (the paper, GST at 18%, to pay), what one payment opens, [Pay Rs. 499 + GST] and [See the free preview], "UPI, card or net banking, by Razorpay · Refunds". Each file shows a lock; a tap on one starts the payment. With no name yet it says to add it first. Once paid: "Paid for K Steel Furniture Pvt Ltd. Change a figure and download again, free, until 01-11-2026", and other papers paid on the device are named.
- **The free preview:** the same PDF with "PREVIEW" faint across every page and "Preview" in the corner mark, opened like Print. Only the PDF carries it; the Excel and Word writers are untouched.
- **The Worker** charges `price.total` from the engine, never what a browser sends, and checks the order's amount before it signs a pass.
- **The project report's pages** on the screen open with that borrower's paid report too (`report/gate.ts`), as soon as the payment lands.
- **Go live is one line:** `live` true in `engine/data/price.json`. The site's footers then show Refunds (`PAID` in `site.ts` follows it), the gate shuts for everyone, and the Terms and Refunds lose their "free until" lines. Until then `?pay=on` shows the gate on a preview, for review.
- **Checks:** the site check pays for the CMA end to end with a stand-in for Razorpay and the Worker (price, bill, locks, preview marked on every page, the name asked first, paid, another name a new paper) at 390 and 1440 px, and holds the estimate and the schedule free. The privacy page says what a payment sends and keeps.

## For Rahul (PAY1)

These are yours (money, law, customers); nothing waits on them while the gate is off.

1. **GST registration first.** GST can be charged only once the firm is registered, and an invoice must carry the GSTIN. The GSTIN stays off the site and out of the repo (rule 19), so the invoice should come from Razorpay's invoicing or your accountant. Your CA to confirm the rate (18%, read from CBIC) and the heading (9983 or 9984).
2. **Invoices for professionals.** A CA or DSA paying for a client's paper may want a B2B invoice with their own GSTIN for input credit. Today Razorpay's receipt is all they get. The Terms show a gap for "how a GST invoice reaches you".
3. **Place of supply.** A buyer in another state means IGST, not CGST + SGST. Razorpay's invoicing can take the buyer's state; the price is the same.
4. **Paise.** The sum is worked to the paisa (Rs. 234.82), as Razorpay charges. If your CA prefers whole rupees (Rs. 235), say so: it is one line in the engine.
5. **The refund terms** (drafted on the Refunds page): a full refund if charged twice or if the files did not open, written within 7 days, paid back within 7 working days; a full refund if the browser's data is cleared before the days end; none once the paper has opened, unless a figure is wrong through our working. The 7 and 7 are my proposal.
6. **A name corrected after paying is a new paper.** Someone who fixes a typo in the borrower's name loses the payment's 30 days for that paper. The Refunds page's "write to us" covers it by hand; an "edit the name once" rule is possible later.
7. **The estimate stays free** until you say (your file leans that way); the eligibility and the repayment schedule have no paid paper.
8. **At go live, other pages' words.** The home and other pages say "free" in places other lanes own; read them when you say go live.
9. **The keys.** `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` go in Cloudflare's secrets for the Worker (test keys now), never in the repo or a chat.
10. **No webhook yet.** A payment that went through while the browser closed before the pass came back opens nothing; the Refunds page's "files did not open" covers it. A Razorpay webhook would close that gap later.
11. **PRO1.** Its row starts after PAY1 merges; nothing of Pro's price is on the site.
12. **What a determined user could do (accepted, as D-TECH-31 accepts the files being made in the browser).** Nothing checks the pass's signature, and the pass does not name the paper: someone who edits their browser's storage can open a paper unpaid. Our server keeps no list of the orders it has already checked, so one payment's numbers sent again give a fresh pass. Closing that takes a store on the Worker (Cloudflare KV) and a pass that names the paper by a hash. It is worth doing if paid papers sell; at Rs. 199 to Rs. 499 it is not needed before go live. Our server also does not check that Razorpay captured the payment; keep Razorpay's automatic capture on.
13. **Go live is three lines, not one.** Set `live` to true in `engine/data/price.json`, and change the test that holds it false (`tests/price.test.ts`). The site check also downloads the DSCR's files without paying (`scripts/site-check.mjs`, its DSCR download steps): at go live they need a paid pass seeded first. The row that goes live does both in one commit.

## The review of PAY1 (27-11-2026)

An independent read of the row's code found five points. Fixed in the PR:
- **A payment whose check failed could be paid twice.** If the line dropped after Razorpay took the money, the ids were lost and the button asked to pay again. Now the ids are kept in the browser before the check; the button reads "Open the paper you paid for" and checks again with no new payment, and the error gives the payment number for Refunds. The site check walks it: the first check fails, the second opens the paper, and Razorpay opens once.
- **Two tabs could lose a pass.** Each tab now reads the browser's storage afresh, and keeps its own copy only when storage refuses.
- **The paper's key dropped letters' marks.** "राम" and "रोम" were one paper; now marks are kept, and é typed either way is one é.
- **A private window forgets the pass when it closes.** The Terms, Refunds and Privacy pages now say so.

Accepted and written above: the unchecked pass and the reused order (For Rahul 12), and the go-live steps (13).

## Main's rows met on the way (27-11-2026)

- **NEW3** put the CMA's files under the page's one More options, so the site check opens it before the gate.
- **REC1** numbers each project report and keeps every version made on the device. The free preview makes the same paper, so it is now stamped as the paper would be but never kept: a paper marked PREVIEW is not a version handed to anyone (`reportDoc(…, preview)`, tested in `tests/report-record.test.ts`). The privacy page names both the report's record and the paid pass.

## Rahul's file, as sent

# ArthaGanit paid plans for professionals

Nov 27, 2026 · @Rahul Sharma

Launch two prices: **pay per report at ₹499** (DSCR alone ₹199) for one-time borrowers, and **ArthaGanit Pro at ₹8,999 a year** (or ₹999 a month) for CAs, credit consultants and DSAs. Hold credit packs back unless DSAs ask for them.

## What stays free

Everything that builds trust and search traffic stays free, so the paywall sits only on the finished, bank-ready file.

- All four tools, with results on screen and no login.
- The DSCR eligibility answer and the homepage demo.
- A watermarked preview of every document.

Your reviews of Nov 25–26 describe the site as free today, with Terms and Refunds pages still marked as drafts. I couldn't load arthaganit.com on Nov 27: my browser was sent to a Cloudflare sign-in page instead, so it's worth checking the site is open to the public.

## What the market charges

Online tools cluster at ₹299–₹1,500 per report and ₹999–₹3,499 a month, while CA firms charge ₹2,999 and up for the same paper.

| Who | What they sell | Price |
| --- | --- | --- |
| [MudraReady](https://mudraready.in/pricing) | Single project report | ₹499 one-time |
| [MudraReady](https://mudraready.in/pricing) | Professional / Business / Agency (unlimited, white-label) | ₹999 / ₹1,499 / ₹3,499 a month for 5 / 10 / unlimited reports |
| [Cred by Fastlegal](https://cred.fastlegal.in/) | Same four tiers; PDF, Word and Excel only on paid plans; first report free with watermark | ₹499 single, ₹999–₹3,499 a month |
| [Skara Financial](https://app.skarafinancial.com/help-center) | Project report by loan size; CMA report | ₹399 (under ₹5L), ₹999 (above ₹5L); CMA ₹1,500 |
| [JS Consultancy CMA tool](https://www.jsconsultancy.co.in/tools/cma/) | Free preview; Pro passes (day to year) with Excel export; CA-signed CMA | Pro from ₹299; CA-signed ₹699 a report |
| [EasyOFFICE CMA software](https://m.indiamart.com/proddetail/cma-data-software-service-2855393571830.html) | Desktop CMA and MPBF software | ₹3,900 a year plus tax |
| [Sharda Associates](https://shardaassociates.in/project-report-for-bank-loan/) (CA firm) | CA-certified project report | From ₹2,999 |
| [Company Mitra](https://companymitra.com/services/customized-quote-for-cma-data) | Done-for-you CMA data | ₹5,000 plus fees and GST |

All prices are as the vendors list them on Nov 27, 2026, unverified beyond their own pages.

## The three options

|  | A. Pay per report | B. Credit packs | C. ArthaGanit Pro |
| --- | --- | --- | --- |
| Who it's for | Borrowers needing one document every few years | DSAs and part-time consultants with uneven volume | CAs and credit consultants filing every week |
| What's included | One clean PDF, Excel and Word, plus 30 days of free revisions to that file | Credits for any document, valid 12 months, same files as A | Unlimited reports in all four tools, saved client files on the device, formula-intact Excel, Word, firm letterhead and UDIN block, bank-norm overrides, sensitivity table |
| Price | DSCR ₹199; project report (with DSCR and CMA summary) ₹499; full CMA Forms I–VI ₹499 | 10 for ₹2,999 (₹300 each); 30 for ₹6,999 (₹233 each) | ₹8,999 a year or ₹999 a month; firm add-on ₹17,999 a year for 3 users and white-label |
| Price range | ₹199–₹499 | ₹2,999–₹6,999 | ₹7,999–₹11,999 a year |
| Main trade-off | Low lifetime value; borrowers whose bank wants a CA's signature may skip it | No recurring revenue; buyers can sit on unused credits | Needs saved files, Excel/Word export and branding built before it's worth the price |

**Why A is priced there:** ₹499 matches MudraReady and Cred's single report and sits far below a CA's ₹2,999. The 30-day revision window matters because banks ask for changes.

**Why B is priced there:** each credit costs less than A but more than Pro works out to for a busy user, so packs never undercut the subscription.

**Why C is priced there:** ₹8,999 a year is less than MudraReady's 5-report plan (₹11,988 a year) yet unlimited. That's safe for you because the maths runs on the user's device, so an extra report costs you almost nothing. One client fee of ₹2,999 pays for a third of the year. Annual billing also matches how CAs already buy desktop practice software.

## My pick

I'd go with **A plus C**: Pro is the recurring revenue your reviews point to, and pay per report catches the one-time borrower who would never subscribe.

- Start with the project report, since it carries DSCR and CMA inside it, as you planned.
- Offer the first 100 professionals a founding price of ₹4,999 for year one while saved files and Excel export roll out.
- Leave B out at launch; a third price confuses the page, and you can add packs if DSAs ask.

## Before you charge

- Finish the Terms and Refunds pages, which your reviews say are still drafts.
- Decide whether prices show GST included (borrowers) or plus GST (professionals claiming input credit); your CA can confirm when registration applies.
- Unlock Pro with a licence key rather than an account, so the no-login, on-device promise holds.
- Cap AI narratives in Pro (for example 30 a month), since those calls cost you per use.

## Open questions

- Should the construction estimate stay fully free, since its homeowner audience won't buy a professional plan?
- Would you rather test Pro at ₹7,999 or ₹11,999 first?

## Sources

- [MudraReady pricing](https://mudraready.in/pricing)
- [Cred by Fastlegal](https://cred.fastlegal.in/)
- [Skara Financial help centre](https://app.skarafinancial.com/help-center)
- [JS Consultancy CMA tool](https://www.jsconsultancy.co.in/tools/cma/)
- [EasyOFFICE CMA software on IndiaMART](https://m.indiamart.com/proddetail/cma-data-software-service-2855393571830.html)
- [Sharda Associates project report](https://shardaassociates.in/project-report-for-bank-loan/)
- [Company Mitra CMA data](https://companymitra.com/services/customized-quote-for-cma-data)
- Your Drive reviews: "Https://arthaganit.com/" and "ArthaGanit — Comprehensive Website, Product & Commercial Audit"
