# Razorpay: the account review, then the switch-on (Rahul, 13-12-2026)

Rahul: "i dont want to get rejected for razorpay account, so prioritize razorpay integration and do all the groundwork". D-BIZ-53.

## What the site shows Razorpay's reviewer (done, 13-12-2026)

Every page's footer links all eight, and each page is live at arthaganit.com once this row merges:

| Razorpay looks for | Our page |
|---|---|
| Products and prices in rupees | `/pricing/`: each paper, its price, GST at 18% and the sum to pay, from `engine/price.ts` |
| Cancellation and refund policy | `/refunds/` "Refunds and cancellation": nothing renews, so nothing to cancel; a double charge or a paper that did not open is refunded in full within 7 working days |
| Shipping and delivery policy | `/delivery/`: nothing shipped; the paper opens on the site as soon as Razorpay confirms the payment |
| Terms and conditions | `/terms/`: paying for a paper, courts at Moradabad |
| Privacy policy | `/privacy/` |
| Contact us | `/contact/`: email, grievance officer, complaints acknowledged in 48 hours and settled in a month (Consumer Protection (E-Commerce) Rules, 2020, rule 4) |
| About us | `/about/`: Arthaganit alone, no firm named (D-BIZ-55) |

Until `live` is true in `engine/data/price.json`, each page says every download is free for now. That is true; the prices and policies still show in full. If the reviewer asks, the answer is that payments start once the account is live.

## What only Rahul can give (still open)

1. ~~**The full postal address and a customer-care phone** for Contact.~~ Done 13-12-2026 (`POSTAL_ADDRESS`, `PHONE` in `site/src/site.ts`). Put them in `site/src/site.ts` (`POSTAL_ADDRESS`, `PHONE`), or send them to a session. The E-commerce Rules ask for both, and so does Razorpay's review. The repo is public, so both will be readable there.
2. **The same business name everywhere**: the site says Arthaganit alone (D-BIZ-55), so Razorpay's form and the bank account should say Arthaganit too (a trade name the business is registered under); where they can say only the legal name, the site names it again on Contact. Rahul, 13-12-2026: Razorpay is applied for as an **individual** (PAN, Aadhaar, his own savings account), the proprietorship with GST later. The site keeps saying Arthaganit alone; the line "Arthaganit is run by [Rahul's name as on PAN]" goes on Contact only if Razorpay's review asks. Added 13-12-2026 on Rahul's word: "Arthaganit, run by Neeti Pathak" on Contact's Post card (`RUN_BY` in `site/src/site.ts`).
3. **On Razorpay's form**: website `https://arthaganit.com`; what you sell: "Downloadable loan documents (DSCR statements, project reports, CMA data) made from the customer's own figures"; delivery: digital, instant.
4. Optional: an email at the domain (for example `support@arthaganit.com`) forwarded to the Gmail by Cloudflare Email Routing. It reads better to a reviewer. Needs Rahul's yes, since it adds mail records to the domain.

## After approval: switching payments on

The pay-per-paper gate is built (PAY1, `worker/src/pay.ts`; `?pay=on` shows it on a preview).

1. ~~In Razorpay, make the **test** keys first. In Cloudflare, Worker `finance-tools-api`, add the secrets `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Never put them in the repo (rule 19).~~ Done (RZP1, Rahul, 14-12-2026): the test keys are the Worker's secrets; checked 14-12-2026, a ₹199 DSCR order opens with a test key and a bad signature is turned away.
2. ~~A session pays once in test mode on the preview with `?pay=on` and checks the paper opens.~~ Done (RZP1, 14-12-2026): Rahul paid in test mode on arthaganit.com/dscr/?pay=on, and the PDF opened.
3. Before the first real charge: GST registration and the CA's word on the heading (PAY1's points 1 to 3). Then the live keys, and `live: true` in `price.json`, on Rahul's "go live".
4. Then SUBS8, the yearly plans (`docs/rows/SUBS1.md`).

## Going live: the order of steps (P1d, 22-12-2026)

What P1d built, and why the real order comes after its merge: the Worker deploys only from `main`, and a branch preview has no Worker address, so no payment can run before the merge. Nothing changes for a visitor while `live` is false.

1. **Rahul merges P1d.** The Worker then opens a paper only when Razorpay itself shows a captured payment for that order and sum, and answers `/api/pay/status` by order, so a phone that reloads after the UPI app finds its payment again.
2. **Rahul, in Razorpay**: the account activated for live payments; Settings → Payment capture on **automatic** (the default). A payment left "authorized" is never opened: the page says the bank has not confirmed yet and keeps checking.
3. **Rahul, in Cloudflare** → Worker `finance-tools-api` → Settings → Variables and Secrets: replace `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` with the **live** pair (type Secret). Never in the repo, a chat or a screenshot (rule 19). Check: `https://api.arthaganit.com/health` says `"pay":"live","payReady":true`. No webhook secret is needed: the Worker asks Razorpay, it is never called by it. **Leave Razorpay's IP whitelist empty** (the key screen offers one, and Live mode warns "High risk" without it): a Worker calls out from Cloudflare's shared addresses, never one fixed IP, so any IP added there blocks most calls and payments fail to start or to check. Choose "Continue without IP whitelist" and accept the terms (D-TECH-154). The guard is the secret itself: only in the Worker secret, two-factor login on Razorpay and Cloudflare, and a fresh pair at the first doubt.
   **Done 24-12-2026** (steps 1 to 3): P1d merged, the live pair in the Worker, no IP whitelist; `/health` says `"pay":"live","payReady":true`. The live pair runs the previews too: there is one Worker.
4. **Rahul pays once, for real**: on his phone, `https://arthaganit.com/dscr/?pay=on`, an own case, ₹199 by UPI. Worth doing on the way back from the UPI app: reload the tab once. The page should say "Payment received" and open the PDF, Excel and Word with no second payment. Then one more download, and one more reload.
   **Done 24-12-2026**: Rahul's real payment went through and his refund from the dashboard worked. The funnel check of step 5 is still to run.
5. **A session reads the funnel** (start prompt P1d-LIVE in `docs/HANDOFF.md`): the visit's rows in D1 and `/counts/`: preview, checkout started, paid, downloaded, each once.
   **Read 24-12-2026 (P1d-CLOSE, ledger UX-83.0), not yet proved**: the payment was captured and opened by the order check after "Yes, exit" (`ondismiss` asks `/pay/status`), as designed. D1 holds no `paper` row at all, and no `/dscr/` row on 23 or 24-12-2026, though the Worker takes a `paper` event: the phone’s browser most likely sent Do Not Track or Global Privacy Control, or blocked `/api/e`. Rahul pays once more in a browser without them; a session then reads the four rows.
6. **Still Rahul's before the public switch** (step 3 above): GST registration and the CA's word on the heading. Then `live: true` in `engine/data/price.json` on his "go live". From then on the Worker refuses a test key (`payReady: false`), so a forgotten test pair can never take a visitor's money into a test account.

A refund in Razorpay's dashboard closes the paper at the next check (`that payment was refunded`); the pass already in a browser runs to its date.
