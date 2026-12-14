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
