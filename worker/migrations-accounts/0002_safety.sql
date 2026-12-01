-- ACCT2 (D-BIZ-42): what safety asks of the accounts' database. Still no email, no name, no address (IP).
-- Which passkey a session was signed in with, so removing a passkey signs its devices out; none after the recovery code.
ALTER TABLE sessions ADD COLUMN passkey TEXT;
CREATE INDEX IF NOT EXISTS sessions_passkey ON sessions (passkey);
-- The bare log (DPDP Rules 2025, rules 6(1)(e) and 8(3)): a row an event, kept a year from it (engine/data/accounts.json
-- `logDays`), never changed, and left when its account is deleted. No address, no browser's full name, no email.
CREATE TABLE IF NOT EXISTS account_log (
  -- The minute of the event, in milliseconds.
  at INTEGER NOT NULL,
  -- The random account id; it names no one.
  account TEXT NOT NULL,
  -- made, in, recovered, passkey-added, passkey-removed, out, export, deleted, refused.
  kind TEXT NOT NULL,
  -- The device's kind in a few words ("Safari on Mac").
  device TEXT NOT NULL,
  -- For `made`: the version of the words shown before the account was made (accounts.json `notice`).
  notice TEXT
);
CREATE INDEX IF NOT EXISTS account_log_at ON account_log (at);
-- Every account's sealed bytes together, against the ceiling (accounts.json `storeMB`), kept in step in each write's batch.
CREATE TABLE IF NOT EXISTS totals (
  one INTEGER PRIMARY KEY CHECK (one = 1),
  bytes INTEGER NOT NULL
);
INSERT OR IGNORE INTO totals (one, bytes) SELECT 1, COALESCE(SUM(bytes), 0) FROM accounts;
