# PAY1: what is paid, at the final launch

Size M, high. Built 27-11-2026 on branch `pay1-gate`.

## Rahul's answers (27-11-2026), for the roll-up to record as a decision (D-BIZ)

1. **Price:** Rs. 499 a paper, GST included in the price shown.
2. **What one payment opens:** that tool's paper (PDF, Excel, Word, Print) on that device for 30 days, so a figure can be changed and the paper downloaded again.
3. **Paid at launch:** the DSCR, the project report, the CMA and the estimate. **Free:** the loan eligibility and the repayment schedule. The answer on every page stays free, with no sign-up.
4. **Provider:** Razorpay, built in test mode; the gate stays off until Rahul says "go live".

All four in `engine/data/price.json` (rule 13), which both the site and the Worker read: the Worker charges from that file only, never from what a browser sends.

## What is built

- `site/src/pay.ts`: the gate's state. `locked(pre)` is true for a paid tool only while `price.json`'s `live` is true or the address has `?pay=on` (for review on a preview), and no pass is held. The pass is kept in the browser (localStorage, and in memory for a private window).
- `site/src/Downloads.tsx`: while locked, a panel above the buttons (the price, what it opens, Pay, Refunds link) and a lock on each button; a tap on any file opens the payment too. Once paid: "Paid. Your files stay open on this device until DD-MM-YYYY." and the buttons work as before. No tool component was touched: the tool is read from Downloads' `pre` ('' DSCR, rep, cma, est and pl estimate); any other `pre` (eligibility, schedule) is free.
- `site/src/report/gate.ts`: `paperOpen()` is also true once the report is paid (D-UX-370 named this one place).
- `worker/src/pay.ts`, routed in `worker/src/index.ts`: POST `/api/pay/order {tool}` opens a Razorpay order at the file's price; POST `/api/pay/done` checks Razorpay's signature (HMAC-SHA256 of `order|payment` with the key secret), that the order was ours for that tool and amount, and hands back a signed 30-day pass. Rate-limited on the existing `EVENTS_LIMIT` under a `pay:` key. Tests: `worker/test/pay.test.ts`.

## What is left (for Rahul, then a short session)

- **Keys:** in Cloudflare, Workers, `finance-tools-api`, Settings, Variables and secrets: add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (test keys from Razorpay's dashboard, Test mode, API keys). Until then Pay answers "payment is not set up". Never in the repo or chat.
- **Go live:** live Razorpay keys in the same two secrets, then set `"live": true` in `engine/data/price.json` (one line, one PR).
- **Home and footer (HOME3's files, after HOME3 merges):** the price on the home and the footer's Refunds link (D-UX-391 took it out while nothing had a price). The gate already links `/refunds/`.
- **Refunds and privacy words** for the lawyer: what a payment covers (30 days, one tool, one device), and that only the tool's name goes to Razorpay with the order.
- **Accepted tradeoffs** (D-TECH-31): the files are made in the browser, so someone reading the page's code could make them unpaid; and the pass is per tool per device, not per paper, so one payment covers any paper of that tool for 30 days on that device. Tighter (per paper, or the paper made on the server, D-DOC-23) is a later row if misuse shows.
- **Not built:** a Razorpay webhook (payment captured after the tab closed); receipts and GST invoices (Razorpay sends a receipt by email if the borrower gives one); the professionals' yearly plan (D-BIZ-11).
