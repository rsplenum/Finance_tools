-- SUBS8 (D-BIZ-39): a yearly plan bought by Razorpay, and what it has used this month. No email, no name: Razorpay keeps
-- who paid and emails the receipt; this keeps the random account id, Razorpay's ids, the sum and the days it opens.
-- One row a payment: a renewal runs from the end of the plan it extends, so the plan's end is the latest `until`.
CREATE TABLE IF NOT EXISTS plans (
  payment TEXT PRIMARY KEY,
  orderid TEXT NOT NULL UNIQUE,
  account TEXT NOT NULL,
  plan TEXT NOT NULL,
  -- What was charged, in paise (engine/price.ts planPriceOf), and when (ms).
  paise INTEGER NOT NULL,
  paid INTEGER NOT NULL,
  -- The days it opens: from the payment, or from the end of the plan it extends.
  start INTEGER NOT NULL,
  until INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS plans_account ON plans (account, until);
-- Counts by month (India's calendar month, yyyy-mm): papers loosely, AI statement reads strictly, since each read costs money.
CREATE TABLE IF NOT EXISTS uses (
  account TEXT NOT NULL,
  month TEXT NOT NULL,
  kind TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (account, month, kind)
);
