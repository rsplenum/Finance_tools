/**
 * Accounts (SUBS7, D-BIZ-34, D-BIZ-39 point 5): sign in by passkey or by the recovery code, a session per device, and the
 * workspace's records kept in step, each sealed on the device before it is sent (AES-GCM, site/src/account/seal.ts). This
 * Worker never holds a key that opens one: it keeps who (a random account id), the passkeys' public keys, a hash of each
 * device's session and of the recovery code's sign-in half, the workspace key wrapped by keys only the person holds, and
 * each record as an opaque id, a number and a sealed text. No email, no name, no address (IP), no client's figure.
 * Shut while engine/data/accounts.json's `live` is false, but for a branch preview or a local run (engine/account.ts).
 * Its own database, ACCOUNTS (`arthaganit-accounts`, D-TECH-128), apart from the events' (worker/migrations-accounts/).
 */
import { ACCOUNT_BYTES, RECORD_BYTES, SESSION_DAYS, accountsOpen, cleanLabel, rpIdOf } from '../../engine/account';
import { capped } from './body';
import { ALGS, b64u, bytesOf, checkAuthData, checkClientData, importable, verifySignature } from './passkey';

export type AccountEnv = Env & { ACCOUNTS?: D1Database };
type Reply = (body: unknown, status: number, headers?: Record<string, string>) => Response;
type Body = Record<string, unknown>;

export const ACCOUNT_PATHS = ['/account/challenge', '/account/new', '/account/in', '/account/recover', '/account/passkey',
  '/account/me', '/account/out', '/account/sync', '/account/delete'] as const;
/** A sync's request (a push of up to 50 sealed records, as text) and its answer's records, in bytes. */
const SYNC_BYTES = 8_000_000, PULL_BYTES = 6_000_000, PUSH_MAX = 50;
const DAY = 86_400_000;

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const hashOf = async (s: string | Uint8Array) => hex(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? enc.encode(s) : s));
const random = (n: number) => b64u.enc(crypto.getRandomValues(new Uint8Array(n)));
/** A sealed text's bytes: base64url, four characters for three bytes. */
const sizeOf = (t: string) => Math.floor((t.length * 3) / 4);
const isText = (s: unknown, max: number): s is string => typeof s === 'string' && s.length <= max && /^[\w-]+$/.test(s);

export async function account(req: Request, env: AccountEnv, json: Reply, path: string, allowed: boolean): Promise<Response> {
  const origin = req.headers.get('origin') ?? '';
  const host = (() => { try { return new URL(origin).hostname; } catch { return ''; } })();
  if (!allowed || !host || !accountsOpen(host)) return json({ error: 'accounts are not open yet' }, 403);
  const db = env.ACCOUNTS;
  if (!db) return json({ error: 'accounts are not set up' }, 503);
  if (env.EVENTS_LIMIT && !(await env.EVENTS_LIMIT.limit({ key: `acct:${req.headers.get('cf-connecting-ip') ?? 'unknown'}` })).success)
    return json({ error: 'too many tries; wait a minute' }, 429);
  const text = await capped(req, path === '/account/sync' ? SYNC_BYTES : 64_000);
  if (text === undefined) return json({ error: 'too large' }, 413);
  let body: Body;
  try { body = text ? JSON.parse(text) as Body : {}; } catch { return json({ error: 'bad request' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'bad request' }, 400);
  const now = Date.now(), rpId = rpIdOf(host);

  if (path === '/account/challenge') {
    const challenge = random(32);
    await db.batch([db.prepare('DELETE FROM challenges WHERE expires < ?').bind(now), db.prepare('INSERT INTO challenges (id, expires) VALUES (?, ?)').bind(challenge, now + 300_000)]);
    return json({ challenge, rpId }, 200);
  }

  if (path === '/account/new') {
    const id = isText(body.account, 64) && body.account.length >= 16 ? body.account : undefined;
    const pk = await made(body.passkey, origin, rpId, db, now);
    const rec = await recoveryOf(body.recovery);
    const wrapped = body.wrapped === undefined || body.wrapped === null ? null : isText(body.wrapped, 400) ? body.wrapped : undefined;
    if (!id || !pk || !rec || wrapped === undefined) return json({ error: 'the account could not be made' }, 400);
    const s = await newSession(id, body.device, now);
    try {
      await db.batch([
        db.prepare('INSERT INTO accounts (id, created, seq, bytes, recovery_auth, recovery_key) VALUES (?, ?, 0, 0, ?, ?)').bind(id, now, rec.auth, rec.key),
        db.prepare('INSERT INTO passkeys (id, account, public_key, alg, sign_count, wrapped, label, created, used) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(pk.id, id, pk.key, pk.alg, pk.count, wrapped, s.label, now, now),
        s.insert(db),
      ]);
    } catch { return json({ error: 'that account is taken' }, 409); }
    return json({ token: s.token, device: s.id, account: id }, 200);
  }

  if (path === '/account/in') {
    const { id, clientData, authData, signature, challenge } = body;
    const cd = bytesOf(clientData, 4096), ad = bytesOf(authData, 4096), sig = bytesOf(signature, 1024);
    if (!isText(id, 1400) || !cd || !ad || !sig || !isText(challenge, 64)) return json({ error: 'bad request' }, 400);
    const row = await db.prepare('SELECT p.account, p.public_key, p.alg, p.sign_count, p.wrapped, a.recovery_key FROM passkeys p JOIN accounts a ON a.id = p.account WHERE p.id = ?')
      .bind(id).first<{ account: string; public_key: string; alg: number; sign_count: number; wrapped: string | null; recovery_key: string }>();
    const auth = row && checkClientData(cd, 'webauthn.get', challenge, origin) ? await checkAuthData(ad, rpId) : undefined;
    if (!row || !auth || !(await verifySignature(b64u.dec(row.public_key), row.alg, ad, cd, sig))) return json({ error: 'that passkey did not sign in' }, 401);
    // A count that does not move up means a copied authenticator; synced passkeys count nothing (0) and pass.
    if (auth.count !== 0 && auth.count <= row.sign_count) return json({ error: 'that passkey did not sign in' }, 401);
    if (!(await spend(db, challenge, now))) return json({ error: 'that sign-in ran out of time; try again' }, 401);
    const s = await newSession(row.account, body.device, now);
    await db.batch([db.prepare('UPDATE passkeys SET sign_count = ?, used = ? WHERE id = ?').bind(auth.count, now, id), s.insert(db)]);
    return json({ token: s.token, device: s.id, account: row.account, wrapped: row.wrapped, recovery: row.recovery_key }, 200);
  }

  if (path === '/account/recover') {
    const half = bytesOf(body.auth, 32);
    if (!half || half.length !== 32) return json({ error: 'bad request' }, 400);
    const row = await db.prepare('SELECT id, recovery_key FROM accounts WHERE recovery_auth = ?').bind(await hashOf(half)).first<{ id: string; recovery_key: string }>();
    if (!row) return json({ error: 'that code is not known here' }, 401);
    const s = await newSession(row.id, body.device, now);
    await s.insert(db).run();
    return json({ token: s.token, device: s.id, account: row.id, recovery: row.recovery_key }, 200);
  }

  // Everything below is for a signed-in device.
  const me = await sessionOf(req, db, now);
  if (!me) return json({ error: 'signed out' }, 401);

  if (path === '/account/passkey') {
    const pk = await made(body.passkey, origin, rpId, db, now);
    const wrapped = body.wrapped === undefined || body.wrapped === null ? null : isText(body.wrapped, 400) ? body.wrapped : undefined;
    if (!pk || wrapped === undefined) return json({ error: 'the passkey could not be added' }, 400);
    const label = (await db.prepare('SELECT label FROM sessions WHERE id = ?').bind(me.device).first<{ label: string }>())?.label ?? 'A device';
    try {
      await db.prepare('INSERT INTO passkeys (id, account, public_key, alg, sign_count, wrapped, label, created, used) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(pk.id, me.account, pk.key, pk.alg, pk.count, wrapped, label, now, now).run();
    } catch { return json({ error: 'that passkey is kept already' }, 409); }
    return json({ ok: true }, 200);
  }

  if (path === '/account/me') {
    const [a, devices, keys, n] = await db.batch([
      db.prepare('SELECT created, bytes FROM accounts WHERE id = ?').bind(me.account),
      db.prepare('SELECT id, label, created, seen FROM sessions WHERE account = ? ORDER BY seen DESC').bind(me.account),
      db.prepare('SELECT label, created, used FROM passkeys WHERE account = ? ORDER BY created').bind(me.account),
      db.prepare('SELECT COUNT(*) AS n FROM records WHERE account = ? AND blob IS NOT NULL').bind(me.account),
    ]);
    const acct = a.results[0] as { created: number; bytes: number } | undefined;
    if (!acct) return json({ error: 'signed out' }, 401);
    return json({
      account: me.account, created: acct.created, bytes: acct.bytes, cap: ACCOUNT_BYTES, record: RECORD_BYTES,
      records: (n.results[0] as { n: number }).n,
      devices: (devices.results as { id: string; label: string; created: number; seen: number }[]).map((d) => ({ ...d, me: d.id === me.device })),
      passkeys: keys.results,
    }, 200);
  }

  if (path === '/account/out') {
    const device = body.device === undefined ? me.device : isText(body.device, 32) ? body.device : undefined;
    if (!device) return json({ error: 'bad request' }, 400);
    await db.prepare('DELETE FROM sessions WHERE id = ? AND account = ?').bind(device, me.account).run();
    return json({ ok: true }, 200);
  }

  if (path === '/account/delete') {
    await db.batch(['records', 'sessions', 'passkeys'].map((t) => db.prepare(`DELETE FROM ${t} WHERE account = ?`).bind(me.account))
      .concat(db.prepare('DELETE FROM accounts WHERE id = ?').bind(me.account)));
    return json({ ok: true }, 200);
  }

  if (path === '/account/sync') return sync(db, me.account, body, json);
  return json({ error: 'not found' }, 404);
}

/**
 * One round of keeping in step: the device's changed records go up, each only over the copy it last saw (`base`, the
 * number the server gave that record), and every record changed since `since` comes back. A record changed meanwhile
 * elsewhere is not written: it comes back in `conflicts` for the device to settle and send again. A record that would
 * take the account past its ceiling is not written either (`full`); one that shrinks or is removed always is.
 */
async function sync(db: D1Database, account: string, body: Body, json: Reply): Promise<Response> {
  const since = Number.isSafeInteger(body.since) && (body.since as number) >= 0 ? body.since as number : 0;
  const raw = Array.isArray(body.push) ? body.push : body.push === undefined ? [] : undefined;
  const maxText = Math.ceil((RECORD_BYTES * 4) / 3) + 4;
  const push = raw?.map((p) => {
    const { id, blob, base } = (p ?? {}) as Body;
    return /^[0-9a-f]{64}$/.test(String(id)) && (blob === null || isText(blob, maxText)) && Number.isSafeInteger(base) && (base as number) >= 0
      ? { id: id as string, blob: blob as string | null, base: base as number } : undefined;
  });
  if (!push || push.length > PUSH_MAX || push.some((p) => !p) || new Set(push.map((p) => p!.id)).size !== push.length) return json({ error: 'bad request' }, 400);
  const items = push as { id: string; blob: string | null; base: number }[];

  const written: { id: string; seq: number }[] = [], conflictIds: string[] = [], full: string[] = [];
  if (items.length) {
    const marks = items.map(() => '?').join(', ');
    const [acct, olds] = await db.batch([
      db.prepare('SELECT bytes FROM accounts WHERE id = ?').bind(account),
      db.prepare(`SELECT id, seq, size FROM records WHERE account = ? AND id IN (${marks})`).bind(account, ...items.map((p) => p.id)),
    ]);
    const old = new Map((olds.results as { id: string; seq: number; size: number }[]).map((r) => [r.id, r]));
    let total = (acct.results[0] as { bytes: number } | undefined)?.bytes ?? 0;
    const stmts: D1PreparedStatement[] = [], order: string[] = [];
    for (const p of items) {
      const was = old.get(p.id);
      if ((was?.seq ?? 0) !== p.base) { conflictIds.push(p.id); continue; }
      const size = p.blob ? sizeOf(p.blob) : 0, delta = size - (was?.size ?? 0);
      if (delta > 0 && total + delta > ACCOUNT_BYTES) { full.push(p.id); continue; }
      total += delta;
      order.push(p.id);
      stmts.push(
        db.prepare('UPDATE accounts SET seq = seq + 1 WHERE id = ?').bind(account),
        db.prepare(`INSERT INTO records (account, id, seq, blob, size) VALUES (?1, ?2, (SELECT seq FROM accounts WHERE id = ?1), ?3, ?4)
          ON CONFLICT (account, id) DO UPDATE SET seq = excluded.seq, blob = excluded.blob, size = excluded.size WHERE records.seq = ?5
          RETURNING seq`).bind(account, p.id, p.blob, size, p.base),
      );
    }
    if (stmts.length) {
      stmts.push(db.prepare('UPDATE accounts SET bytes = (SELECT COALESCE(SUM(size), 0) FROM records WHERE account = ?1) WHERE id = ?1').bind(account));
      const res = await db.batch(stmts);
      order.forEach((id, i) => {
        const row = res[i * 2 + 1].results[0] as { seq: number } | undefined;
        if (row) written.push({ id, seq: row.seq }); else conflictIds.push(id);
      });
    }
  }
  const conflicts = conflictIds.length
    ? (await db.prepare(`SELECT id, seq, blob FROM records WHERE account = ? AND id IN (${conflictIds.map(() => '?').join(', ')})`).bind(account, ...conflictIds).all()).results
    : [];
  const rows = (await db.prepare('SELECT id, seq, blob FROM records WHERE account = ? AND seq > ? ORDER BY seq LIMIT 1000').bind(account, since).all()).results as { id: string; seq: number; blob: string | null }[];
  const pulled: typeof rows = [];
  let size = 0;
  for (const r of rows) {
    size += r.blob ? r.blob.length : 0;
    if (pulled.length && size > PULL_BYTES) break;
    pulled.push(r);
  }
  const more = pulled.length < rows.length || rows.length === 1000;
  const bytes = (await db.prepare('SELECT bytes FROM accounts WHERE id = ?').bind(account).first<{ bytes: number }>())?.bytes ?? 0;
  return json({ written, conflicts, full, pulled, seq: pulled.length ? pulled[pulled.length - 1].seq : since, more, bytes, cap: ACCOUNT_BYTES }, 200);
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
async function newSession(account: string, device: unknown, now: number) {
  const token = random(32), id = random(9), label = cleanLabel(device), hash = await hashOf(token);
  return { token, id, label, insert: (db: D1Database) =>
    db.prepare('INSERT INTO sessions (hash, id, account, label, created, seen) VALUES (?, ?, ?, ?, ?, ?)').bind(hash, id, account, label, now, now) };
}
/** The device a request comes from, by its session's token; a session not used for SESSION_DAYS is gone. */
async function sessionOf(req: Request, db: D1Database, now: number) {
  const m = /^Bearer ([\w-]{43})$/.exec(req.headers.get('authorization') ?? '');
  if (!m) return undefined;
  const hash = await hashOf(m[1]);
  const s = await db.prepare('SELECT id, account, seen FROM sessions WHERE hash = ?').bind(hash).first<{ id: string; account: string; seen: number }>();
  if (!s) return undefined;
  if (now - s.seen > SESSION_DAYS * DAY) { await db.prepare('DELETE FROM sessions WHERE hash = ?').bind(hash).run(); return undefined; }
  if (now - s.seen > 3_600_000) await db.prepare('UPDATE sessions SET seen = ? WHERE hash = ?').bind(now, hash).run();
  return { device: s.id, account: s.account };
}

/** The nightly sweep: challenges past their five minutes, and sessions not used for SESSION_DAYS. */
export async function pruneAccounts(env: AccountEnv, now = Date.now()): Promise<void> {
  const db = env.ACCOUNTS;
  if (!db) return;
  await db.batch([db.prepare('DELETE FROM challenges WHERE expires < ?').bind(now), db.prepare('DELETE FROM sessions WHERE seen < ?').bind(now - SESSION_DAYS * DAY)]);
}
