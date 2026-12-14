/**
 * Accounts (SUBS7, D-BIZ-34, D-BIZ-39 point 5): sign in by passkey or by the recovery code, a session per device, and the
 * workspace's records kept in step, each sealed on the device before it is sent (AES-GCM, site/src/account/seal.ts). This
 * Worker never holds a key that opens one: it keeps who (a random account id), the passkeys' public keys, a hash of each
 * device's session and of the recovery code's sign-in half, the workspace key wrapped by keys only the person holds, and
 * each record as an opaque id, a number and a sealed text. No email, no name, no client's figure; the address (IP) only
 * sealed in the bare log (LOGS1).
 * Shut while engine/data/accounts.json's `live` is false, but for a branch preview or a local run (engine/account.ts).
 * Its own database, ACCOUNTS (`arthaganit-accounts`, D-TECH-128), apart from the events' (worker/migrations-accounts/).
 *
 * ACCT2 (D-BIZ-42, "Safety first always"): limits of its own a minute an address, tighter for signing in; a cap on new
 * accounts a day; a ceiling on every account's bytes together; a stop with no deploy (a KV flag); a passkey removed
 * signs its devices out; a fresh touch of a passkey (or the recovery code) before removing one, signing another device
 * out or deleting the account; a copied passkey (its count not moving up) refused; and the bare log a year from each
 * event (DPDP Rules 2025, rules 6(1)(e) and 8(3)), written in the same batch as the act it records.
 *
 * ACCT2b (the outside review): adding a passkey needs the fresh touch too (a device signed in within FRESH_MS has just
 * given it); every record is charged at least RECORD_FLOOR bytes and an account keeps at most RECORDS_MAX records,
 * PASSKEYS_MAX passkeys and SESSIONS_MAX devices; the log keeps at most LOG_CAPS of copies and refusals a day; a session
 * is checked before a signed-in call's body is read; the cap's fingerprint is keyed by a secret (caps.ts).
 *
 * LOGS1 (D-BIZ-44): each log row keeps the address the act came from, sealed under the secret LOG_SEAL (log-seal.ts),
 * for the row's year; without the secret, none.
 */
import { ACCOUNT_BYTES, FRESH_MS, LOG_CAPS, LOG_DAYS, NEW_CAPS, NOTICE, PASSKEYS_MAX, PAUSED, PAUSE_KEY, RECORDS_MAX, RECORD_BYTES, RECORD_FLOOR, SESSIONS_MAX, SESSION_DAYS, STORE_BYTES,
  accountsOpen, cleanLabel, rpIdOf } from '../../engine/account';
import { capped } from './body';
import { withinCaps } from './caps';
import { sealAddress } from './log-seal';
import { PLAN_PATHS, countKey, plan, paymentsOf, planOf, planRowsGone, usesOf } from './plan';
import { ALGS, b64u, bytesOf, checkAuthData, checkClientData, importable, verifySignature } from './passkey';

export type AccountEnv = Env & { ACCOUNTS?: D1Database; LOG_SEAL?: string; RAZORPAY_KEY_ID?: string; RAZORPAY_KEY_SECRET?: string };
type Reply = (body: unknown, status: number, headers?: Record<string, string>) => Response;
type Body = Record<string, unknown>;

export const ACCOUNT_PATHS = ['/account/challenge', '/account/new', '/account/in', '/account/recover', '/account/passkey',
  '/account/passkey-remove', '/account/me', '/account/out', '/account/export', '/account/sync', '/account/delete', ...PLAN_PATHS] as const;
/** A sync's request (a push of up to 50 sealed records, as text) and its answer's records, in bytes. */
const SYNC_BYTES = 8_000_000, PULL_BYTES = 6_000_000, PUSH_MAX = 50;
const DAY = 86_400_000;
/** The kinds of row in the bare log (worker/migrations-accounts/0002_safety.sql). */
export const LOG_KINDS = ['made', 'in', 'recovered', 'passkey-added', 'passkey-removed', 'out', 'export', 'deleted', 'refused'] as const;
type Kind = typeof LOG_KINDS[number];

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const hashOf = async (s: string | Uint8Array) => hex(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? enc.encode(s) : s));
const random = (n: number) => b64u.enc(crypto.getRandomValues(new Uint8Array(n)));
/** A sealed text's bytes: base64url, four characters for three bytes. */
const sizeOf = (t: string) => Math.floor((t.length * 3) / 4);
const textOf = (bytes: number) => Math.ceil((bytes * 4) / 3);
const isText = (s: unknown, max: number): s is string => typeof s === 'string' && s.length <= max && /^[\w-]+$/.test(s);
/** A log row: the minute only, the random account id, the kind, the device's kind, the address sealed (LOGS1); nothing else (D-TECH-37).
 *  The address column is named only when there is a sealed address: with no LOG_SEAL the SQL is the one that ran before
 *  migration 0003, so the Worker never writes to a column the live database may not have yet (docs/CLOUDFLARE.md §4 step 8). */
const logOf = (db: D1Database, account: string, kind: Kind, device: string, now: number, address: string | null, notice: string | null = null) =>
  address === null
    ? db.prepare('INSERT INTO account_log (at, account, kind, device, notice) VALUES (?, ?, ?, ?, ?)').bind(now - (now % 60_000), account, kind, device, notice)
    : db.prepare('INSERT INTO account_log (at, account, kind, device, notice, address) VALUES (?, ?, ?, ?, ?, ?)').bind(now - (now % 60_000), account, kind, device, notice, address);
/** A log row only while the account has fewer than `max` of its kind in the last day: a script cannot fill the log. */
const logCapped = (db: D1Database, account: string, kind: keyof typeof LOG_CAPS, device: string, now: number, address: string | null) =>
  db.prepare(`INSERT INTO account_log (at, account, kind, device${address === null ? '' : ', address'}) SELECT ?1, ?2, ?3, ?4${address === null ? '' : ', ?7'}
    WHERE (SELECT COUNT(*) FROM account_log WHERE at >= ?5 AND account = ?2 AND kind = ?3) < ?6`)
    .bind(...[now - (now % 60_000), account, kind, device, now - DAY, LOG_CAPS[kind], ...(address === null ? [] : [address])]);
const paused = async (env: AccountEnv) => !!env.KV && (await env.KV.get(PAUSE_KEY)) !== null;

export async function account(req: Request, env: AccountEnv, json: Reply, path: string, allowed: boolean): Promise<Response> {
  const origin = req.headers.get('origin') ?? '';
  const host = (() => { try { return new URL(origin).hostname; } catch { return ''; } })();
  if (!allowed || !host || !accountsOpen(host)) return json({ error: 'accounts are not open yet' }, 403);
  const db = env.ACCOUNTS;
  if (!db || !env.ACCOUNT_LIMIT || !env.ACCOUNT_GUESS) return json({ error: 'accounts are not set up' }, 503);
  const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';
  const guessing = path === '/account/in' || path === '/account/recover';
  if (!(await env.ACCOUNT_LIMIT.limit({ key: `acct:${ip}` })).success || (guessing && !(await env.ACCOUNT_GUESS.limit({ key: `guess:${ip}` })).success))
    return json({ error: 'too many tries; wait a minute' }, 429);
  // A signed-in call's session is checked before its body is read (up to 8 MB for a sync).
  const open = path === '/account/challenge' || path === '/account/new' || guessing;
  const me = open ? undefined : await sessionOf(req, db, Date.now());
  if (!open && !me) return json({ error: 'signed out' }, 401);
  const text = await capped(req, path === '/account/sync' ? SYNC_BYTES : 64_000);
  if (text === undefined) return json({ error: 'too large' }, 413);
  let body: Body;
  try { body = text ? JSON.parse(text) as Body : {}; } catch { return json({ error: 'bad request' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'bad request' }, 400);
  const now = Date.now(), rpId = rpIdOf(host);
  // The address as the log keeps it: sealed under LOG_SEAL, or nothing without it (LOGS1, log-seal.ts).
  const addr = await sealAddress(env.LOG_SEAL, ip);

  if (path === '/account/challenge') {
    const challenge = random(32);
    await db.batch([db.prepare('DELETE FROM challenges WHERE expires < ?').bind(now), db.prepare('INSERT INTO challenges (id, expires) VALUES (?, ?)').bind(challenge, now + 300_000)]);
    return json({ challenge, rpId }, 200);
  }

  if (path === '/account/new') {
    if (await paused(env)) return json({ error: PAUSED, paused: true }, 503);
    const id = isText(body.account, 64) && body.account.length >= 16 ? body.account : undefined;
    // The words the person saw must be the ones in force: a page loaded before they changed is asked to reload.
    if (body.notice !== NOTICE) return json({ error: 'This page is out of date. Reload it, then make the account.', stale: true }, 409);
    const notice = NOTICE;
    const pk = await made(body.passkey, origin, rpId, db, now);
    const rec = await recoveryOf(body.recovery);
    const wrapped = body.wrapped === undefined || body.wrapped === null ? null : isText(body.wrapped, 400) ? body.wrapped : undefined;
    if (!id || !notice || !pk || !rec || wrapped === undefined) return json({ error: 'the account could not be made' }, 400);
    if (await storeFull(db)) return json({ error: 'No new accounts can be made just now: our storage is full. Your work is safe on this device.', closed: true }, 503);
    // The address only as a keyed fingerprint with the day, in the counter's name for two days (caps.ts).
    if (!(await withinCaps(env, 'acct-new', ip, NEW_CAPS)))
      return json({ error: 'No more new accounts can be made today from here. Try again tomorrow; your work is safe on this device.', capped: true }, 429);
    const s = await newSession(id, body.device, now, pk.id);
    try {
      await db.batch([
        db.prepare('INSERT INTO accounts (id, created, seq, bytes, recovery_auth, recovery_key) VALUES (?, ?, 0, 0, ?, ?)').bind(id, now, rec.auth, rec.key),
        db.prepare('INSERT INTO passkeys (id, account, public_key, alg, sign_count, wrapped, label, created, used) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(pk.id, id, pk.key, pk.alg, pk.count, wrapped, s.label, now, now),
        ...s.insert(db),
        logOf(db, id, 'made', s.label, now, addr, notice),
      ]);
    } catch {
      // Taken only when the id or the passkey is kept already; any other failure is ours, and says so.
      const [ida, pka] = await db.batch([db.prepare('SELECT 1 FROM accounts WHERE id = ?').bind(id), db.prepare('SELECT 1 FROM passkeys WHERE id = ?').bind(pk.id)]).catch(() => [undefined, undefined]);
      if (ida?.results.length || pka?.results.length) return json({ error: 'that account is taken' }, 409);
      return json({ error: 'The account could not be made just now. Try again in a minute; your work is safe on this device.' }, 500);
    }
    return json({ token: s.token, device: s.id, account: id }, 200);
  }

  if (path === '/account/in') {
    const a = await asserted(db, body, origin, rpId, now);
    if (a === 'bad') return json({ error: 'bad request' }, 400);
    if (a === 'unknown') return json({ error: 'that passkey did not sign in' }, 401);
    if (!a.ok) {
      await logCapped(db, a.account, 'refused', cleanLabel(body.device), now, addr).run();
      return json({ error: a.refused }, 401);
    }
    const s = await newSession(a.account, body.device, now, a.id);
    await db.batch([a.update, ...s.insert(db), logOf(db, a.account, 'in', s.label, now, addr)]);
    return json({ token: s.token, device: s.id, account: a.account, wrapped: a.wrapped, recovery: a.recovery }, 200);
  }

  if (path === '/account/recover') {
    const half = bytesOf(body.auth, 32);
    if (!half || half.length !== 32) return json({ error: 'bad request' }, 400);
    const row = await db.prepare('SELECT id, recovery_key FROM accounts WHERE recovery_auth = ?').bind(await hashOf(half)).first<{ id: string; recovery_key: string }>();
    if (!row) return json({ error: 'that code is not known here' }, 401);
    const s = await newSession(row.id, body.device, now, null);
    await db.batch([...s.insert(db), logOf(db, row.id, 'recovered', s.label, now, addr)]);
    return json({ token: s.token, device: s.id, account: row.id, recovery: row.recovery_key }, 200);
  }

  // Everything below is for a signed-in device.
  if (!me) return json({ error: 'signed out' }, 401);
  /** A fresh touch of one of this account's passkeys, or its recovery code, before an act a borrowed device must not do;
   * a device signed in within FRESH_MS (by a passkey or the code) has just given one. */
  const fresh = async (): Promise<Response | undefined> => {
    if (now - me.created < FRESH_MS) return undefined;
    const f = await freshOf(db, me.account, body.fresh, origin, rpId, now);
    if (f === true) return undefined;
    await logCapped(db, me.account, 'refused', me.label, now, addr).run();
    return json({ error: 'confirm with your passkey or your recovery code first', fresh: true }, 403);
  };

  if (path === '/account/passkey') {
    if (await paused(env)) return json({ error: PAUSED, paused: true }, 503);
    const pk = await made(body.passkey, origin, rpId, db, now);
    const wrapped = body.wrapped === undefined || body.wrapped === null ? null : isText(body.wrapped, 400) ? body.wrapped : undefined;
    if (!pk || wrapped === undefined) return json({ error: 'the passkey could not be added' }, 400);
    const n = (await db.prepare('SELECT COUNT(*) AS n FROM passkeys WHERE account = ?').bind(me.account).first<{ n: number }>())?.n ?? 0;
    if (n >= PASSKEYS_MAX) return json({ error: `This account has ${PASSKEYS_MAX} passkeys, the most it keeps. Remove one you no longer use first.`, most: true }, 409);
    const refused = await fresh();
    if (refused) return refused;
    try {
      await db.batch([
        db.prepare('INSERT INTO passkeys (id, account, public_key, alg, sign_count, wrapped, label, created, used) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(pk.id, me.account, pk.key, pk.alg, pk.count, wrapped, me.label, now, now),
        logOf(db, me.account, 'passkey-added', me.label, now, addr),
      ]);
    } catch { return json({ error: 'that passkey is kept already' }, 409); }
    return json({ ok: true }, 200);
  }

  if (path === '/account/passkey-remove') {
    if (!isText(body.id, 1400)) return json({ error: 'bad request' }, 400);
    const keys = (await db.prepare('SELECT id, label FROM passkeys WHERE account = ?').bind(me.account).all<{ id: string; label: string }>()).results;
    const gone = keys.find((k) => k.id === body.id);
    if (!gone) return json({ error: 'that passkey is not on this account' }, 404);
    if (keys.length < 2) return json({ error: 'the last passkey stays: add another first', last: true }, 409);
    const refused = await fresh();
    if (refused) return refused;
    const out = (await db.prepare('SELECT id FROM sessions WHERE account = ? AND passkey = ?').bind(me.account, gone.id).all<{ id: string }>()).results.map((r) => r.id);
    await db.batch([
      db.prepare('DELETE FROM passkeys WHERE id = ? AND account = ?').bind(gone.id, me.account),
      db.prepare('DELETE FROM sessions WHERE passkey = ? AND account = ?').bind(gone.id, me.account),
      logOf(db, me.account, 'passkey-removed', gone.label, now, addr),
    ]);
    return json({ ok: true, signedOut: out.length, here: out.includes(me.device) }, 200);
  }

  if (path === '/account/me') {
    const [a, devices, keys, n] = await db.batch([
      db.prepare('SELECT created, bytes FROM accounts WHERE id = ?').bind(me.account),
      db.prepare('SELECT id, label, created, seen FROM sessions WHERE account = ? ORDER BY seen DESC').bind(me.account),
      db.prepare('SELECT id, label, created, used FROM passkeys WHERE account = ? ORDER BY created').bind(me.account),
      db.prepare('SELECT COUNT(*) AS n FROM records WHERE account = ? AND blob IS NOT NULL').bind(me.account),
    ]);
    const acct = a.results[0] as { created: number; bytes: number } | undefined;
    if (!acct) return json({ error: 'signed out' }, 401);
    // The plan held and this month's counts (SUBS8); none, and no counts, while the database has no migration 0004.
    const held = await planOf(db, me.account, now), uses = held ? await usesOf(db, me.account, countKey(held, now)) : undefined;
    // ACCT3: the plan payments, for the dashboard; none while the database has no migration 0004.
    const payments = held === undefined ? undefined : await paymentsOf(db, me.account);
    return json({
      plan: held ?? null, ...(uses ? { uses } : {}), ...(payments ? { payments } : {}),
      account: me.account, created: acct.created, bytes: acct.bytes, cap: ACCOUNT_BYTES, record: RECORD_BYTES,
      records: (n.results[0] as { n: number }).n,
      devices: (devices.results as { id: string; label: string; created: number; seen: number }[]).map((d) => ({ ...d, me: d.id === me.device })),
      passkeys: (keys.results as { id: string; label: string; created: number; used: number }[]).map((k) => ({ ...k, here: k.id === me.passkey })),
    }, 200);
  }

  if (path === '/account/out') {
    const device = body.device === undefined ? me.device : isText(body.device, 32) ? body.device : undefined;
    if (!device) return json({ error: 'bad request' }, 400);
    const label = (await db.prepare('SELECT label FROM sessions WHERE id = ? AND account = ?').bind(device, me.account).first<{ label: string }>())?.label;
    if (!label) return json({ ok: true }, 200);
    if (device !== me.device) { const refused = await fresh(); if (refused) return refused; }
    await db.batch([db.prepare('DELETE FROM sessions WHERE id = ? AND account = ?').bind(device, me.account), logOf(db, me.account, 'out', label, now, addr)]);
    return json({ ok: true }, 200);
  }

  if (path === '/account/export') {
    await logCapped(db, me.account, 'export', me.label, now, addr).run();
    return json({ ok: true }, 200);
  }

  if (path === '/account/delete') {
    const refused = await fresh();
    if (refused) return refused;
    // The log is left: its rows go a year from each event, by the nightly sweep (pruneAccounts).
    await db.batch([
      db.prepare('UPDATE totals SET bytes = MAX(0, bytes - COALESCE((SELECT bytes FROM accounts WHERE id = ?), 0)) WHERE one = 1').bind(me.account),
      ...['records', 'sessions', 'passkeys'].map((t) => db.prepare(`DELETE FROM ${t} WHERE account = ?`).bind(me.account)),
      ...(await planRowsGone(db, me.account)),
      db.prepare('DELETE FROM accounts WHERE id = ?').bind(me.account),
      logOf(db, me.account, 'deleted', me.label, now, addr),
    ]);
    return json({ ok: true }, 200);
  }

  if (path === '/account/sync') return sync(db, me.account, body, json, env);
  if ((PLAN_PATHS as readonly string[]).includes(path)) return plan(path as typeof PLAN_PATHS[number], db, me.account, body, env, json, now, () => paused(env));
  return json({ error: 'not found' }, 404);
}

/** Every account's sealed bytes together have reached the ceiling (engine/data/accounts.json `storeMB`). */
async function storeFull(db: D1Database): Promise<boolean> {
  return ((await db.prepare('SELECT bytes FROM totals WHERE one = 1').first<{ bytes: number }>())?.bytes ?? 0) >= STORE_BYTES;
}

/**
 * One round of keeping in step: the device's changed records go up, each only over the copy it last saw (`base`, the
 * number the server gave that record), and every record changed since `since` comes back. A record changed meanwhile
 * elsewhere is not written: it comes back in `conflicts` for the device to settle and send again. A record that would
 * take the account past its ceiling is not written either (`full`); one that shrinks or is removed always is. While
 * accounts are paused (`paused`) or every account's bytes together are at their ceiling (`closed`), nothing that grows is
 * written (`held`): it stays on the device and goes up later. Records are picked by their size before any is read, so
 * an answer stays within PULL_BYTES however many large records wait. Every record is charged at least RECORD_FLOOR bytes,
 * a removed one too; one that would take the account past RECORDS_MAX records is `full`; a removal for a record the
 * account never had is not kept (`gone`).
 */
async function sync(db: D1Database, account: string, body: Body, json: Reply, env: AccountEnv): Promise<Response> {
  const since = Number.isSafeInteger(body.since) && (body.since as number) >= 0 ? body.since as number : 0;
  const raw = Array.isArray(body.push) ? body.push : body.push === undefined ? [] : undefined;
  const maxText = textOf(RECORD_BYTES) + 4;
  const push = raw?.map((p) => {
    const { id, blob, base } = (p ?? {}) as Body;
    return /^[0-9a-f]{64}$/.test(String(id)) && (blob === null || isText(blob, maxText)) && Number.isSafeInteger(base) && (base as number) >= 0
      ? { id: id as string, blob: blob as string | null, base: base as number } : undefined;
  });
  if (!push || push.length > PUSH_MAX || push.some((p) => !p) || new Set(push.map((p) => p!.id)).size !== push.length) return json({ error: 'bad request' }, 400);
  const items = push as { id: string; blob: string | null; base: number }[];

  const written: { id: string; seq: number }[] = [], conflictIds: string[] = [], full: string[] = [], held: string[] = [], gone: string[] = [];
  const stop = items.length ? await paused(env) : false;
  let closed = false;
  if (items.length) {
    const marks = items.map(() => '?').join(', ');
    const [acct, olds, all, count] = await db.batch([
      db.prepare('SELECT bytes FROM accounts WHERE id = ?').bind(account),
      db.prepare(`SELECT id, seq, size, blob IS NOT NULL AS live FROM records WHERE account = ? AND id IN (${marks})`).bind(account, ...items.map((p) => p.id)),
      db.prepare('SELECT bytes FROM totals WHERE one = 1'),
      db.prepare('SELECT COUNT(*) AS n FROM records WHERE account = ? AND blob IS NOT NULL').bind(account),
    ]);
    const old = new Map((olds.results as { id: string; seq: number; size: number; live: number }[]).map((r) => [r.id, r]));
    let live = (count.results[0] as { n: number } | undefined)?.n ?? 0;
    let total = (acct.results[0] as { bytes: number } | undefined)?.bytes ?? 0;
    closed = ((all.results[0] as { bytes: number } | undefined)?.bytes ?? 0) >= STORE_BYTES;
    const stmts: D1PreparedStatement[] = [], order: string[] = [];
    for (const p of items) {
      const was = old.get(p.id);
      if (!p.blob && !was) { gone.push(p.id); continue; }
      if ((was?.seq ?? 0) !== p.base) { conflictIds.push(p.id); continue; }
      const size = Math.max(RECORD_FLOOR, p.blob ? sizeOf(p.blob) : 0), delta = size - (was?.size ?? 0);
      const more = (p.blob ? 1 : 0) - (was?.live ? 1 : 0);
      if (stop || ((delta > 0 || more > 0) && closed)) { held.push(p.id); continue; }
      if ((delta > 0 && total + delta > ACCOUNT_BYTES) || (more > 0 && live + more > RECORDS_MAX)) { full.push(p.id); continue; }
      total += delta; live += more;
      order.push(p.id);
      stmts.push(
        db.prepare('UPDATE accounts SET seq = seq + 1 WHERE id = ?').bind(account),
        db.prepare(`INSERT INTO records (account, id, seq, blob, size) VALUES (?1, ?2, (SELECT seq FROM accounts WHERE id = ?1), ?3, ?4)
          ON CONFLICT (account, id) DO UPDATE SET seq = excluded.seq, blob = excluded.blob, size = excluded.size WHERE records.seq = ?5
          RETURNING seq`).bind(account, p.id, p.blob, size, p.base),
      );
    }
    if (stmts.length) {
      // The account's bytes again from its records, and every account's together moved by the same change.
      stmts.unshift(db.prepare('UPDATE totals SET bytes = bytes - (SELECT bytes FROM accounts WHERE id = ?) WHERE one = 1').bind(account));
      stmts.push(db.prepare('UPDATE accounts SET bytes = (SELECT COALESCE(SUM(size), 0) FROM records WHERE account = ?1) WHERE id = ?1').bind(account),
        db.prepare('UPDATE totals SET bytes = bytes + (SELECT bytes FROM accounts WHERE id = ?) WHERE one = 1').bind(account));
      const res = await db.batch(stmts);
      order.forEach((id, i) => {
        const row = res[1 + i * 2 + 1].results[0] as { seq: number } | undefined;
        if (row) written.push({ id, seq: row.seq }); else conflictIds.push(id);
      });
    }
  }
  // What comes back: first the conflicts, then what changed since `since`, each picked by size before its text is read.
  let budget = PULL_BYTES, more = false;
  const conflicts: { id: string; seq: number; blob: string | null }[] = [];
  if (conflictIds.length) {
    const sized = (await db.prepare(`SELECT id, size FROM records WHERE account = ? AND id IN (${conflictIds.map(() => '?').join(', ')})`).bind(account, ...conflictIds).all<{ id: string; size: number }>()).results;
    const pick: string[] = [];
    for (const r of sized) { if (pick.length && textOf(r.size) > budget) { more = true; continue; } pick.push(r.id); budget -= textOf(r.size); }
    if (pick.length) conflicts.push(...(await db.prepare(`SELECT id, seq, blob FROM records WHERE account = ? AND id IN (${pick.map(() => '?').join(', ')})`).bind(account, ...pick).all<{ id: string; seq: number; blob: string | null }>()).results);
  }
  const heads = (await db.prepare('SELECT seq, size FROM records WHERE account = ? AND seq > ? ORDER BY seq LIMIT 1000').bind(account, since).all<{ seq: number; size: number }>()).results;
  let last = since, taken = 0;
  for (const r of heads) {
    if (taken && textOf(r.size) > budget) break;
    budget -= textOf(r.size); last = r.seq; taken++;
  }
  if (taken < heads.length || heads.length === 1000) more = true;
  const pulled = taken ? (await db.prepare('SELECT id, seq, blob FROM records WHERE account = ? AND seq > ? AND seq <= ? ORDER BY seq').bind(account, since, last).all<{ id: string; seq: number; blob: string | null }>()).results : [];
  const bytes = (await db.prepare('SELECT bytes FROM accounts WHERE id = ?').bind(account).first<{ bytes: number }>())?.bytes ?? 0;
  return json({ written, conflicts, full, held, gone, ...(stop ? { paused: true } : {}), ...(closed && held.length ? { closed: true } : {}),
    pulled, seq: last, more, bytes, cap: ACCOUNT_BYTES }, 200);
}

/**
 * A passkey's signature over our challenge, checked against the passkey kept: `unknown` for a passkey not kept, `refused`
 * with the reason for one kept that did not sign (the log keeps that), else the account and the statement that moves its
 * count. A count that does not move up means a copied authenticator: refused, and the count kept is never lowered. A
 * passkey that counts nothing (0, as synced passkeys do) passes only while it has never counted.
 */
async function asserted(db: D1Database, body: Body, origin: string, rpId: string, now: number, account?: string) {
  const { id, clientData, authData, signature, challenge } = body;
  const cd = bytesOf(clientData, 4096), ad = bytesOf(authData, 4096), sig = bytesOf(signature, 1024);
  if (!isText(id, 1400) || !cd || !ad || !sig || !isText(challenge, 64)) return 'bad' as const;
  const row = await db.prepare(`SELECT p.account, p.public_key, p.alg, p.sign_count, p.wrapped, a.recovery_key FROM passkeys p JOIN accounts a ON a.id = p.account WHERE p.id = ?${account ? ' AND p.account = ?' : ''}`)
    .bind(...(account ? [id, account] : [id])).first<{ account: string; public_key: string; alg: number; sign_count: number; wrapped: string | null; recovery_key: string }>();
  if (!row) return 'unknown' as const;
  const auth = checkClientData(cd, 'webauthn.get', challenge, origin) ? await checkAuthData(ad, rpId) : undefined;
  const no = { ok: false as const, account: row.account, refused: 'that passkey did not sign in' };
  if (!auth || !(await verifySignature(b64u.dec(row.public_key), row.alg, ad, cd, sig))) return no;
  if ((auth.count !== 0 || row.sign_count !== 0) && auth.count <= row.sign_count) return { ...no, refused: 'that passkey did not sign in: it looks copied' };
  if (!(await spend(db, challenge, now))) return { ...no, refused: 'that sign-in ran out of time; try again' };
  return { ok: true as const, account: row.account, id, wrapped: row.wrapped, recovery: row.recovery_key,
    update: db.prepare('UPDATE passkeys SET sign_count = ?, used = ? WHERE id = ?').bind(auth.count, now, id) };
}
/** A fresh touch: one of this account's passkeys over a challenge of the last five minutes, or the recovery code's sign-in half. */
async function freshOf(db: D1Database, account: string, f: unknown, origin: string, rpId: string, now: number): Promise<boolean> {
  if (!f || typeof f !== 'object') return false;
  const b = f as Body;
  if (b.code !== undefined) {
    const half = bytesOf(b.code, 32);
    return !!half && half.length === 32
      && !!(await db.prepare('SELECT 1 AS ok FROM accounts WHERE id = ? AND recovery_auth = ?').bind(account, await hashOf(half)).first());
  }
  const a = await asserted(db, b, origin, rpId, now, account);
  if (typeof a === 'string' || !a.ok) return false;
  await a.update.run();
  return true;
}

/** A passkey just made, checked: our challenge, our origin, our site, a person verified, a key we can use. */
async function made(p: unknown, origin: string, rpId: string, db: D1Database, now: number) {
  if (!p || typeof p !== 'object') return undefined;
  const { id, key, alg, clientData, authData, challenge } = p as Body;
  const cd = bytesOf(clientData, 4096), ad = bytesOf(authData, 4096), spki = bytesOf(key, 2048);
  if (!isText(id, 1400) || id.length < 16 || !cd || !ad || !spki || typeof alg !== 'number' || !(ALGS as readonly number[]).includes(alg) || !isText(challenge, 64)) return undefined;
  if (!checkClientData(cd, 'webauthn.create', challenge, origin)) return undefined;
  const auth = await checkAuthData(ad, rpId);
  if (!auth || !sameCredential(ad, id) || !(await importable(spki, alg))) return undefined;
  if (!(await spend(db, challenge, now))) return undefined;
  return { id, key: b64u.enc(spki), alg, count: auth.count };
}
/** When the authenticator's data carries the new credential (its AT flag), its id is the one the browser named. */
function sameCredential(ad: Uint8Array, id: string): boolean {
  if (!(ad[32] & 0x40)) return true;
  if (ad.length < 55) return false;
  const len = (ad[53] << 8) | ad[54], cred = ad.subarray(55, 55 + len);
  return cred.length === len && b64u.enc(cred) === id;
}
/** The recovery code's two halves as sent at sign-up: a hash of its sign-in half kept, its wrapped key kept as sent. */
async function recoveryOf(r: unknown) {
  if (!r || typeof r !== 'object') return undefined;
  const { auth, key } = r as Body;
  const half = bytesOf(auth, 32);
  return half?.length === 32 && isText(key, 400) ? { auth: await hashOf(half), key } : undefined;
}
/** A challenge used once, within its five minutes. */
async function spend(db: D1Database, challenge: string, now: number) {
  return !!(await db.prepare('DELETE FROM challenges WHERE id = ? AND expires >= ? RETURNING id').bind(challenge, now).first());
}
/** A device's session, and the passkey it was signed in with (none after the recovery code). */
async function newSession(account: string, device: unknown, now: number, passkey: string | null) {
  const token = random(32), id = random(9), label = cleanLabel(device), hash = await hashOf(token);
  return { token, id, label, insert: (db: D1Database) => [
    // Past SESSIONS_MAX devices, the one not used the longest is signed out, so signing in never fails for it.
    db.prepare('DELETE FROM sessions WHERE account = ?1 AND id NOT IN (SELECT id FROM sessions WHERE account = ?1 ORDER BY seen DESC LIMIT ?2)').bind(account, SESSIONS_MAX - 1),
    db.prepare('INSERT INTO sessions (hash, id, account, label, created, seen, passkey) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(hash, id, account, label, now, now, passkey),
  ] };
}
/** The device a request comes from, by its session's token; a session not used for SESSION_DAYS is gone. */
export async function sessionOf(req: Request, db: D1Database, now: number) {
  const m = /^Bearer ([\w-]{43})$/.exec(req.headers.get('authorization') ?? '');
  if (!m) return undefined;
  const hash = await hashOf(m[1]);
  const s = await db.prepare('SELECT id, account, created, seen, label, passkey FROM sessions WHERE hash = ?').bind(hash)
    .first<{ id: string; account: string; created: number; seen: number; label: string; passkey: string | null }>();
  if (!s) return undefined;
  if (now - s.seen > SESSION_DAYS * DAY) { await db.prepare('DELETE FROM sessions WHERE hash = ?').bind(hash).run(); return undefined; }
  if (now - s.seen > 3_600_000) await db.prepare('UPDATE sessions SET seen = ? WHERE hash = ?').bind(now, hash).run();
  return { device: s.id, account: s.account, label: s.label, passkey: s.passkey, created: s.created };
}

/**
 * The nightly sweep: challenges past their five minutes, sessions not used for SESSION_DAYS, and log rows past LOG_DAYS
 * from their own event. Nothing else ever changes or deletes a log row.
 */
export async function pruneAccounts(env: AccountEnv, now = Date.now()): Promise<void> {
  const db = env.ACCOUNTS;
  if (!db) return;
  await db.batch([
    db.prepare('DELETE FROM challenges WHERE expires < ?').bind(now),
    db.prepare('DELETE FROM sessions WHERE seen < ?').bind(now - SESSION_DAYS * DAY),
    db.prepare('DELETE FROM account_log WHERE at < ?').bind(now - LOG_DAYS * DAY),
  ]);
}
