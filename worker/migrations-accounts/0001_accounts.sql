-- Accounts (SUBS7, D-BIZ-34): the database `arthaganit-accounts` (D-TECH-128), apart from the events'. No email, no name,
-- no address: an account is a random id; its records are sealed on the device (worker/src/account.ts).
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  created INTEGER NOT NULL,
  -- Up by one at each record written: the number a device syncs from.
  seq INTEGER NOT NULL DEFAULT 0,
  -- The sealed records' bytes in all, against the ceiling (engine/data/accounts.json).
  bytes INTEGER NOT NULL DEFAULT 0,
  -- A hash of the recovery code's sign-in half, and the workspace key wrapped by its other half.
  recovery_auth TEXT NOT NULL UNIQUE,
  recovery_key TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS passkeys (
  id TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  public_key TEXT NOT NULL,
  alg INTEGER NOT NULL,
  sign_count INTEGER NOT NULL DEFAULT 0,
  -- The workspace key wrapped by the passkey's own secret (its PRF), where the passkey gives one.
  wrapped TEXT,
  label TEXT NOT NULL,
  created INTEGER NOT NULL,
  used INTEGER
);
CREATE INDEX IF NOT EXISTS passkeys_account ON passkeys (account);
CREATE TABLE IF NOT EXISTS sessions (
  hash TEXT PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  account TEXT NOT NULL,
  label TEXT NOT NULL,
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_account ON sessions (account);
CREATE TABLE IF NOT EXISTS records (
  account TEXT NOT NULL,
  -- An opaque id (an HMAC of the record's own id under the workspace key) and the record sealed, as text; none once removed.
  id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  blob TEXT,
  size INTEGER NOT NULL,
  PRIMARY KEY (account, id)
);
CREATE INDEX IF NOT EXISTS records_seq ON records (account, seq);
CREATE TABLE IF NOT EXISTS challenges (
  id TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);
