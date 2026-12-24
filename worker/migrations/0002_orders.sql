-- Orders (ORDERS1, UX-84.1): one row for each Razorpay order opened for a paid document, written by the Worker itself
-- when it opens the order and when Razorpay holds a captured payment on it, so an order and its payment are counted
-- exactly once whatever the buyer's browser sends or blocks. The order's number is the key: asking about a payment
-- again, a reload or two calls at once can never make a second row or a second payment. No name, no figure typed, no
-- IP, no user agent, and no visit tag: a row ties to no page view in `events`.
-- Times are UTC to the minute; rows older than 400 days are deleted each night (the Worker's cron), as events are.
CREATE TABLE IF NOT EXISTS orders (
  order_id TEXT    PRIMARY KEY, -- Razorpay's order number, order_...
  tool     TEXT    NOT NULL,    -- dscr, report or cma
  level    TEXT,                -- the project report's level, else NULL
  amount   INTEGER NOT NULL,    -- paise: the engine's sum the order was opened at (the difference, for a level moved up)
  started  TEXT    NOT NULL,    -- 2026-12-24T09:41, when the order was opened: "checkout started"
  paid     TEXT                 -- when Razorpay took the payment (its own time for it); NULL until it is captured
);
CREATE INDEX IF NOT EXISTS orders_started ON orders (started);
