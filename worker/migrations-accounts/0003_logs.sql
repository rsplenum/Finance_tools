-- LOGS1 (D-BIZ-44, Rahul 05-12-2026: "one year of sign-in and security logs, with the IP address, sealed"): the address
-- an act came from, sealed with AES-GCM under the Worker's secret LOG_SEAL (worker/src/log-seal.ts), never in the clear;
-- null when the secret is not set. It goes with its row, a year from the row's own event (accounts.json `logDays`).
ALTER TABLE account_log ADD COLUMN address TEXT;
