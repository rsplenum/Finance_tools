/**
 * SUBS7: accounts on the Worker, run against the real migrations (worker/test/d1.ts) with passkeys signed by real keys
 * (worker/test/authenticator.ts): open on the live site by the switch, shut to other origins; made by a passkey; signed in by it or by
 * the recovery code's sign-in half; refused for a wrong origin, challenge, flag or signature, and a challenge used twice;
 * records kept in step with conflicts and the ceiling; a device signed out; the account deleted whole.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import { b64u, derToRaw } from '../src/passkey';
import { ACCOUNT_BYTES, FRESH_MS, LOG_CAPS, LOG_DAYS, NEW_CAPS, NOTICE, PASSKEYS_MAX, PAUSED, PAUSE_KEY, RECORDS_MAX, RECORD_FLOOR, SESSIONS_MAX, STORE_BYTES } from '../../engine/account';
import { readFileSync } from 'node:fs';
import { pruneAccounts } from '../src/account';
import { SEAL_MARK, openAddress, sealAddress } from '../src/log-seal';
import ACCOUNTS from '../../engine/data/accounts.json';
import { authenticator, rawToDer } from './authenticator';
import { d1, type FakeD1 } from './d1';

const SITE = 'https://subs7.finance-tools-9if.pages.dev', RP = 'subs7.finance-tools-9if.pages.dev';
const kv = () => { const m = new Map<string, string>(); return { m, get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v), delete: async (k: string) => void m.delete(k) }; };
/** A limiter that lets `n` through a key, then refuses (Cloudflare's rate limiting, by key). */
const limiter = (n = Infinity) => { const used = new Map<string, number>(); return { used, limit: async ({ key }: { key: string }) => { const u = (used.get(key) ?? 0) + 1; used.set(key, u); return { success: u <= n }; } }; };
const envOf = (db: FakeD1, over: Record<string, unknown> = {}) => ({ READ_ORIGINS: 'https://arthaganit.com,.finance-tools-9if.pages.dev', ACCOUNTS: db, KV: kv(),
  EVENTS_LIMIT: limiter(), ACCOUNT_LIMIT: limiter(), ACCOUNT_GUESS: limiter(), ...over }) as unknown as Env & { KV: ReturnType<typeof kv> };
const fresh = (over: Record<string, unknown> = {}) => { const db = d1(new URL('../migrations-accounts', import.meta.url).pathname); return { db, env: envOf(db, over) }; };
async function call(env: Env, path: string, body: unknown = {}, token?: string, origin = SITE, ip = '203.0.113.7') {
  const r = await worker.fetch(new Request(`https://api.test/api${path}`, { method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', origin, 'cf-connecting-ip': ip, ...(token ? { authorization: `Bearer ${token}` } : {}) } }) as Parameters<typeof worker.fetch>[0], env);
  return { status: r.status, body: await r.json() as Record<string, any> };
}
const challenge = async (env: Env) => (await call(env, '/account/challenge')).body.challenge as string;
const half = () => b64u.enc(crypto.getRandomValues(new Uint8Array(32)));
async function signUp(env: Env, key?: Awaited<ReturnType<typeof authenticator>>, ip?: string) {
  const k = key ?? await authenticator(RP, SITE), recovery = half(), account = b64u.enc(crypto.getRandomValues(new Uint8Array(16)));
  const r = await call(env, '/account/new', { account, passkey: await k.create(await challenge(env)), wrapped: 'd3JhcHBlZA', recovery: { auth: recovery, key: 'cmVjb3Zlcnk' }, device: 'Chrome on Android', notice: NOTICE }, undefined, SITE, ip);
  return { k, recovery, account, ...r };
}
const hexId = (n: number) => n.toString(16).padStart(64, '0');
/** The clock moved past FRESH_MS: every session made so far is no longer a fresh touch (ACCT2b). */
const age = (ms = FRESH_MS + 1000) => vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + ms });
afterEach(() => { vi.useRealTimers(); });

describe('accounts open on the live site by Rahul\'s switch, never to an origin not ours', () => {
  it('answers the live origin as the switch says (on since 03-12-2026), and refuses an origin not ours', async () => {
    const { env } = fresh();
    expect((await call(env, '/account/challenge', {}, undefined, 'https://arthaganit.com')).status).toBe(ACCOUNTS.live ? 200 : 403);
    expect((await call(env, '/account/challenge', {}, undefined, 'https://evil.example')).status).toBe(403);
    expect((await call(env, '/account/challenge')).status).toBe(200);
  });
});

describe('a passkey makes an account and signs in', () => {
  it('makes the account with one device and its passkey; nothing about the person is kept', async () => {
    const { env, db } = fresh(), u = await signUp(env);
    expect(u.status).toBe(200);
    expect(u.body.token).toMatch(/^[\w-]{43}$/);
    const me = await call(env, '/account/me', {}, u.body.token);
    expect(me.body.devices).toHaveLength(1);
    expect(me.body.devices[0]).toMatchObject({ label: 'Chrome on Android', me: true });
    expect(me.body.passkeys).toHaveLength(1);
    expect(me.body.cap).toBe(ACCOUNT_BYTES);
    // The session is kept as a hash, the recovery half as a hash: neither the token nor the half is in the database.
    const dump = JSON.stringify([...['accounts', 'sessions', 'passkeys'].flatMap((t) => db.raw.prepare(`SELECT * FROM ${t}`).all())]);
    expect(dump).not.toContain(u.body.token);
    expect(dump).not.toContain(u.recovery);
  });
  it('signs in on a second device and hands back the wrapped keys', async () => {
    const { env } = fresh(), u = await signUp(env);
    const r = await call(env, '/account/in', { ...await u.k.get(await challenge(env)), device: 'Safari on Mac' });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ account: u.account, wrapped: 'd3JhcHBlZA', recovery: 'cmVjb3Zlcnk' });
    expect((await call(env, '/account/me', {}, r.body.token)).body.devices).toHaveLength(2);
  });
  it('signs in with an Ed25519 passkey and with a counting one', async () => {
    for (const opts of [{ alg: -8 as const }, { counts: true }]) {
      const { env } = fresh(), u = await signUp(env, await authenticator(RP, SITE, opts));
      expect(u.status).toBe(200);
      expect((await call(env, '/account/in', await u.k.get(await challenge(env)))).status).toBe(200);
      expect((await call(env, '/account/in', await u.k.get(await challenge(env)))).status).toBe(200);
    }
  });
  it('refuses another origin, another challenge, a challenge used twice, no verified person, a forged signature', async () => {
    const { env } = fresh(), u = await signUp(env);
    expect((await call(env, '/account/in', await u.k.get(await challenge(env), 'https://evil.example'))).status).toBe(401);
    expect((await call(env, '/account/in', await u.k.get(half()))).status).toBe(401);
    const once = await u.k.get(await challenge(env));
    expect((await call(env, '/account/in', once)).status).toBe(200);
    expect((await call(env, '/account/in', once)).status).toBe(401);
    expect((await call(env, '/account/in', await u.k.get(await challenge(env), SITE, 0x01))).status).toBe(401);
    const other = await authenticator(RP, SITE), forged = await other.get(await challenge(env));
    expect((await call(env, '/account/in', { ...forged, id: u.k.id })).status).toBe(401);
  });
  it('refuses a passkey made for another site or a challenge it did not give', async () => {
    const { env } = fresh(), k = await authenticator('evil.example', SITE);
    expect((await signUp(env, k)).status).toBe(400);
    const k2 = await authenticator(RP, SITE);
    expect((await call(env, '/account/new', { account: b64u.enc(new Uint8Array(16)), passkey: await k2.create(half()), recovery: { auth: half(), key: 'eA' }, notice: NOTICE })).status).toBe(400);
  });
  it('signs in by the recovery code and adds a passkey on that device', async () => {
    const { env } = fresh(), u = await signUp(env);
    expect((await call(env, '/account/recover', { auth: half() })).status).toBe(401);
    const r = await call(env, '/account/recover', { auth: u.recovery, device: 'Edge on Windows' });
    expect(r.status).toBe(200);
    expect(r.body.recovery).toBe('cmVjb3Zlcnk');
    const k = await authenticator(RP, SITE);
    expect((await call(env, '/account/passkey', { passkey: await k.create(await challenge(env)), wrapped: 'bmV3' }, r.body.token)).status).toBe(200);
    expect((await call(env, '/account/in', await k.get(await challenge(env)))).body.wrapped).toBe('bmV3');
  });
});

describe('the sealed records keep in step', () => {
  it('pushes, pulls, settles a conflict, removes, and keeps to the ceiling', async () => {
    const { env } = fresh(), u = await signUp(env), a = u.body.token;
    const b = (await call(env, '/account/in', await u.k.get(await challenge(env)))).body.token;
    const one = await call(env, '/account/sync', { since: 0, push: [{ id: hexId(1), blob: 'b25l', base: 0 }, { id: hexId(2), blob: 'dHdv', base: 0 }] }, a);
    expect(one.body.written.map((w: { seq: number }) => w.seq)).toEqual([1, 2]);
    const pulled = await call(env, '/account/sync', { since: 0 }, b);
    expect(pulled.body.pulled.map((p: { blob: string }) => p.blob)).toEqual(['b25l', 'dHdv']);
    expect(pulled.body.seq).toBe(2);
    // B changes record 1 over seq 1; A, still on seq 1, is refused and handed B's copy.
    expect((await call(env, '/account/sync', { since: 2, push: [{ id: hexId(1), blob: 'Yi1vbmU', base: 1 }] }, b)).body.written).toEqual([{ id: hexId(1), seq: 3 }]);
    const late = await call(env, '/account/sync', { since: 2, push: [{ id: hexId(1), blob: 'YS1vbmU', base: 1 }] }, a);
    expect(late.body.written).toEqual([]);
    expect(late.body.conflicts).toEqual([{ id: hexId(1), seq: 3, blob: 'Yi1vbmU' }]);
    // A new record whose id is already kept is a conflict too, never an overwrite.
    expect((await call(env, '/account/sync', { push: [{ id: hexId(2), blob: 'eA', base: 0 }] }, a)).body.conflicts).toHaveLength(1);
    // Removed: kept as a mark with no record, so other devices remove it too.
    expect((await call(env, '/account/sync', { since: 3, push: [{ id: hexId(2), blob: null, base: 2 }] }, a)).body.written).toEqual([{ id: hexId(2), seq: 4 }]);
    expect((await call(env, '/account/sync', { since: 3 }, b)).body.pulled).toEqual([{ id: hexId(2), seq: 4, blob: null }]);
    // The ceiling: a record that would pass it waits (`full`); one that shrinks is written.
    const big = 'A'.repeat(Math.ceil((1_400_000 * 4) / 3));
    let i = 10, last;
    do last = await call(env, '/account/sync', { push: [{ id: hexId(i++), blob: big, base: 0 }] }, a); while (!last.body.full.length && i < 100);
    expect(last.body.full).toHaveLength(1);
    expect(last.body.bytes).toBeLessThanOrEqual(ACCOUNT_BYTES);
    expect((await call(env, '/account/sync', { push: [{ id: hexId(10), blob: 'eA', base: 5 }] }, a)).body.written).toHaveLength(1);
  });
  it('refuses a push of the wrong shape', async () => {
    const { env } = fresh(), a = (await signUp(env)).body.token;
    for (const push of [[{ id: 'x', blob: 'eA', base: 0 }], [{ id: hexId(1), blob: 'e A', base: 0 }], [{ id: hexId(1), blob: 'eA', base: -1 }],
      [{ id: hexId(1), blob: 'eA', base: 0 }, { id: hexId(1), blob: 'eA', base: 0 }], Array.from({ length: 51 }, (_, n) => ({ id: hexId(n), blob: 'eA', base: 0 }))])
      expect((await call(env, '/account/sync', { push }, a)).status).toBe(400);
  });
});

describe('devices and the account end', () => {
  it('signs another device out, and refuses a token it does not know', async () => {
    const { env } = fresh(), u = await signUp(env), a = u.body.token;
    const b = await call(env, '/account/in', await u.k.get(await challenge(env)));
    age();
    expect((await call(env, '/account/out', { device: b.body.device }, a)).status).toBe(403);
    expect((await call(env, '/account/out', { device: b.body.device, fresh: await u.k.get(await challenge(env)) }, a)).status).toBe(200);
    expect((await call(env, '/account/me', {}, b.body.token)).status).toBe(401);
    expect((await call(env, '/account/me', {}, a)).status).toBe(200);
    expect((await call(env, '/account/me', {}, half().slice(0, 43))).status).toBe(401);
  });
  it('deletes the account and every record at once', async () => {
    const { env, db } = fresh(), u = await signUp(env), a = u.body.token;
    await call(env, '/account/sync', { push: [{ id: hexId(1), blob: 'b25l', base: 0 }] }, a);
    age();
    expect((await call(env, '/account/delete', {}, a)).status).toBe(403);
    expect((await call(env, '/account/delete', { fresh: { code: u.recovery } }, a)).status).toBe(200);
    for (const t of ['accounts', 'passkeys', 'sessions', 'records']) expect(db.raw.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get()).toEqual({ n: 0 });
    expect(db.raw.prepare('SELECT bytes FROM totals').get()).toEqual({ bytes: 0 });
    expect((await call(env, '/account/in', await u.k.get(await challenge(env)))).status).toBe(401);
  });
});

describe('signature shapes', () => {
  it('reads an authenticator DER signature back into r‖s, with and without leading zeros', () => {
    for (const raw of [new Uint8Array(64).fill(0x81), Uint8Array.from({ length: 64 }, (_, i) => (i === 0 || i === 32 ? 0 : i)), new Uint8Array(64).fill(1)])
      expect(derToRaw(rawToDer(raw))).toEqual(raw);
    expect(derToRaw(new Uint8Array([0x30, 2, 2, 0]))).toBeUndefined();
  });
});

describe('ACCT2: the checks before accounts go live', () => {
  it('a passkey removed signs out every device it signed in, after a fresh touch; the last passkey stays', async () => {
    const { env } = fresh(), u = await signUp(env), a = u.body.token;
    const k2 = await authenticator(RP, SITE);
    expect((await call(env, '/account/passkey', { passkey: await k2.create(await challenge(env)) }, a)).status).toBe(200);
    const b = (await call(env, '/account/in', await k2.get(await challenge(env)))).body.token;
    const me = (await call(env, '/account/me', {}, b)).body;
    expect(me.passkeys.find((p: { here: boolean }) => p.here).id).toBe(k2.id);
    age();
    // No fresh touch, a touch of a passkey from another account, a wrong recovery code: each refused.
    expect((await call(env, '/account/passkey-remove', { id: k2.id }, a)).status).toBe(403);
    const other = await signUp(env);
    expect((await call(env, '/account/passkey-remove', { id: k2.id, fresh: await other.k.get(await challenge(env)) }, a)).status).toBe(403);
    expect((await call(env, '/account/passkey-remove', { id: k2.id, fresh: { code: half() } }, a)).status).toBe(403);
    const r = await call(env, '/account/passkey-remove', { id: k2.id, fresh: await u.k.get(await challenge(env)) }, a);
    expect(r.body).toMatchObject({ ok: true, signedOut: 1, here: false });
    expect((await call(env, '/account/me', {}, b)).status).toBe(401);
    expect((await call(env, '/account/me', {}, a)).status).toBe(200);
    expect((await call(env, '/account/in', await k2.get(await challenge(env)))).status).toBe(401);
    expect((await call(env, '/account/passkey-remove', { id: u.k.id, fresh: { code: u.recovery } }, a)).status).toBe(409);
  });
  it('refuses a copied passkey: a count that does not move up', async () => {
    const { env, db } = fresh(), u = await signUp(env, await authenticator(RP, SITE, { counts: true }));
    expect((await call(env, '/account/in', await u.k.get(await challenge(env)))).status).toBe(200);
    u.k.at(1);
    const r = await call(env, '/account/in', await u.k.get(await challenge(env)));
    expect(r.status).toBe(401);
    expect(r.body.error).toMatch(/copied/);
    expect(db.raw.prepare('SELECT sign_count FROM passkeys').get()).toEqual({ sign_count: 2 });
    expect(db.raw.prepare("SELECT COUNT(*) AS n FROM account_log WHERE kind = 'refused'").get()).toEqual({ n: 1 });
    // One that counts nothing stays welcome; one that once counted and now says 0 is refused.
    const z = await signUp(env);
    expect((await call(env, '/account/in', await z.k.get(await challenge(env)))).status).toBe(200);
    u.k.at(-1);
    expect((await call(env, '/account/in', await u.k.get(await challenge(env)))).status).toBe(401);
  });
  it('has limits of its own, tighter for signing in, and says so in plain words', async () => {
    const { env } = fresh({ ACCOUNT_LIMIT: limiter(ACCOUNTS.perMinute), ACCOUNT_GUESS: limiter(ACCOUNTS.guessPerMinute) });
    let last;
    for (let i = 0; i <= ACCOUNTS.guessPerMinute; i++) last = await call(env, '/account/recover', { auth: half() });
    expect(last!.status).toBe(429);
    expect(last!.body.error).toBe('too many tries; wait a minute');
    expect((await call(env, '/account/challenge')).status).toBe(200);
    expect((await call(env, '/account/challenge', {}, undefined, SITE, '198.51.100.2')).status).toBe(200);
    const { env: bare } = fresh({ ACCOUNT_LIMIT: undefined });
    expect((await call(bare, '/account/challenge')).status).toBe(503);
  });
  it('keeps the limits in wrangler.jsonc as accounts.json says', () => {
    const conf = readFileSync(new URL('../wrangler.jsonc', import.meta.url).pathname, 'utf8');
    const of = (name: string) => new RegExp(`"name":\\s*"${name}"[^}]*"limit":\\s*(\\d+),\\s*"period":\\s*(\\d+)`).exec(conf)?.slice(1).map(Number);
    expect(of('ACCOUNT_LIMIT')).toEqual([ACCOUNTS.perMinute, 60]);
    expect(of('ACCOUNT_GUESS')).toEqual([ACCOUNTS.guessPerMinute, 60]);
  });
  it('caps new accounts from one address a day, and needs the notice they were shown', async () => {
    const { env } = fresh();
    for (let i = 0; i < NEW_CAPS[0]; i++) expect((await signUp(env, undefined, '192.0.2.9')).status).toBe(200);
    const r = await signUp(env, undefined, '192.0.2.9');
    expect(r.status).toBe(429);
    expect(r.body.capped).toBe(true);
    expect((await signUp(env, undefined, '192.0.2.10')).status).toBe(200);
    // The address is kept only as a fingerprint with the day, never as itself.
    expect([...env.KV.m.keys()].join()).not.toContain('192.0.2.9');
    const k = await authenticator(RP, SITE);
    // The words shown must be the ones in force: none, or an old version, is asked to reload (ACCT2b).
    for (const notice of [undefined, '2026-01-01']) {
      const old = await call(env, '/account/new', { account: b64u.enc(crypto.getRandomValues(new Uint8Array(16))), passkey: await k.create(await challenge(env)), recovery: { auth: half(), key: 'eA' }, notice }, undefined, SITE, '192.0.2.11');
      expect(old.status).toBe(409);
      expect(old.body.stale).toBe(true);
    }
  });
  it('stops at the storage ceiling and by the stop flag, and the work stays on the device', async () => {
    const { env, db } = fresh(), u = await signUp(env), a = u.body.token;
    expect((await call(env, '/account/sync', { push: [{ id: hexId(1), blob: 'b25l', base: 0 }] }, a)).body.written).toHaveLength(1);
    // A 3-byte record is charged the floor (ACCT2b).
    expect(db.raw.prepare('SELECT bytes FROM totals').get()).toEqual({ bytes: RECORD_FLOOR });
    env.KV.m.set(PAUSE_KEY, '1');
    const held = await call(env, '/account/sync', { push: [{ id: hexId(2), blob: 'dHdv', base: 0 }] }, a);
    expect(held.body).toMatchObject({ written: [], held: [hexId(2)], paused: true });
    expect((await signUp(env)).body).toMatchObject({ error: PAUSED, paused: true });
    // Signing in and reading still work while paused.
    expect((await call(env, '/account/sync', { since: 0 }, a)).body.pulled).toHaveLength(1);
    env.KV.m.delete(PAUSE_KEY);
    db.raw.prepare('UPDATE totals SET bytes = ?').run(STORE_BYTES);
    expect((await signUp(env)).body.closed).toBe(true);
    const shut = await call(env, '/account/sync', { push: [{ id: hexId(2), blob: 'dHdv', base: 0 }, { id: hexId(1), blob: null, base: 1 }] }, a);
    expect(shut.body).toMatchObject({ held: [hexId(2)], closed: true });
    expect(shut.body.written.map((w: { id: string }) => w.id)).toEqual([hexId(1)]);
    // Removed, it still holds a row, charged the floor: the total stays where it was.
    expect(db.raw.prepare('SELECT bytes FROM totals').get()).toEqual({ bytes: STORE_BYTES });
  });
  it('picks what comes back by size before reading it', async () => {
    const { env } = fresh(), u = await signUp(env), a = u.body.token;
    const big = 'A'.repeat(Math.ceil((1_400_000 * 4) / 3));
    for (let i = 0; i < 6; i++) await call(env, '/account/sync', { push: [{ id: hexId(i), blob: big, base: 0 }] }, a);
    const first = await call(env, '/account/sync', { since: 0 }, a);
    expect(first.body.more).toBe(true);
    expect(first.body.pulled.length).toBeLessThan(6);
    const rest = await call(env, '/account/sync', { since: first.body.seq }, a);
    expect(first.body.pulled.length + rest.body.pulled.length).toBe(6);
    expect(rest.body.more).toBe(false);
  });
  it('logs each act bare, a year from each event, and nothing that names a person', async () => {
    const { env, db } = fresh(), u = await signUp(env), a = u.body.token;
    const b = await call(env, '/account/recover', { auth: u.recovery, device: 'Edge on Windows' });
    await call(env, '/account/export', {}, a);
    await call(env, '/account/out', {}, b.body.token);
    const rows = db.raw.prepare('SELECT * FROM account_log ORDER BY rowid').all() as { at: number; kind: string; device: string; notice: string | null; address: string | null }[];
    expect(rows.map((r) => r.kind)).toEqual(['made', 'recovered', 'export', 'out']);
    expect(rows[0].notice).toBe(NOTICE);
    expect(rows.every((r) => r.at % 60_000 === 0)).toBe(true);
    const dump = JSON.stringify(rows);
    for (const secret of [a, b.body.token, u.recovery, '203.0.113.7', u.k.id]) expect(dump).not.toContain(secret);
    expect(Object.keys(rows[0]).sort()).toEqual(['account', 'address', 'at', 'device', 'kind', 'notice']);
    // Without the secret LOG_SEAL, no address at all: never one in the clear (LOGS1).
    expect(rows.every((r) => r.address === null)).toBe(true);
    // Kept LOG_DAYS from each event: still there at 365 days, gone at 367.
    const at = rows[0].at, DAY = 86_400_000;
    await pruneAccounts(env as never, at + 365 * DAY);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM account_log').get()).toEqual({ n: 4 });
    expect(LOG_DAYS).toBeGreaterThanOrEqual(366);
    await pruneAccounts(env as never, at + (LOG_DAYS + 1) * DAY);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM account_log').get()).toEqual({ n: 0 });
  });
  it('keeps the address of each act sealed under LOG_SEAL, opened only with it, a year with its row (LOGS1, D-BIZ-44)', async () => {
    const LOG_SEAL = 'a-test-secret-not-the-real-one-0123456789', { env, db } = fresh({ LOG_SEAL });
    const u = await signUp(env, undefined, '198.51.100.23');
    await call(env, '/account/recover', { auth: u.recovery, device: 'Edge on Windows' }, undefined, SITE, '2001:db8::7');
    await call(env, '/account/export', {}, u.body.token, SITE, '198.51.100.23');
    const rows = db.raw.prepare('SELECT kind, address FROM account_log ORDER BY rowid').all() as { kind: string; address: string }[];
    expect(rows.map((r) => r.kind)).toEqual(['made', 'recovered', 'export']);
    const dump = JSON.stringify(db.raw.prepare('SELECT * FROM account_log').all());
    for (const ip of ['198.51.100.23', '2001:db8::7']) expect(dump).not.toContain(ip);
    expect(rows.every((r) => r.address.startsWith(SEAL_MARK))).toBe(true);
    expect(await Promise.all(rows.map((r) => openAddress(LOG_SEAL, r.address)))).toEqual(['198.51.100.23', '2001:db8::7', '198.51.100.23']);
    // The same address sealed twice reads differently, so rows cannot be matched by it; another key cannot open it.
    expect(rows[0].address).not.toBe(rows[2].address);
    await expect(openAddress('another-secret', rows[0].address)).rejects.toThrow();
    await expect(openAddress(LOG_SEAL, rows[0].address.slice(0, -2) + (rows[0].address.endsWith('AA') ? 'BB' : 'AA'))).rejects.toThrow();
    // An unknown address, or no secret, keeps none.
    expect(await sealAddress(LOG_SEAL, 'unknown')).toBeNull();
    expect(await sealAddress(undefined, '198.51.100.23')).toBeNull();
    // The address goes with its row, a year from its event.
    const at = (db.raw.prepare('SELECT MIN(at) AS at FROM account_log').get() as { at: number }).at;
    await pruneAccounts(env as never, at + (LOG_DAYS + 1) * 86_400_000);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM account_log WHERE address IS NOT NULL').get()).toEqual({ n: 0 });
  });
  it('runs on a database without 0003 while LOG_SEAL is unset, so the Worker can deploy before the migration (LOGS1)', async () => {
    const db = d1(new URL('../migrations-accounts', import.meta.url).pathname, '0003'), env = envOf(db);
    expect((db.raw.prepare('PRAGMA table_info(account_log)').all() as { name: string }[]).map((c) => c.name)).not.toContain('address');
    const u = await signUp(env);
    expect(u.status).toBe(200);
    expect((await call(env, '/account/recover', { auth: u.recovery, device: 'Edge on Windows' })).status).toBe(200);
    expect((await call(env, '/account/export', {}, u.body.token)).status).toBe(200);
    expect((db.raw.prepare('SELECT kind FROM account_log ORDER BY rowid').all() as { kind: string }[]).map((r) => r.kind)).toEqual(['made', 'recovered', 'export']);
  });
  it('keeps the log after the account is deleted', async () => {
    const { env, db } = fresh(), u = await signUp(env);
    await call(env, '/account/delete', { fresh: await u.k.get(await challenge(env)) }, u.body.token);
    expect((db.raw.prepare('SELECT kind FROM account_log ORDER BY rowid').all() as { kind: string }[]).map((r) => r.kind)).toEqual(['made', 'deleted']);
  });
});
describe('ACCT2b: the outside review, fixed', () => {
  it('adding a passkey needs a fresh touch, as removing one does; a device just signed in has given it', async () => {
    const { env, db } = fresh(), u = await signUp(env), a = u.body.token;
    age();
    const k2 = await authenticator(RP, SITE);
    // A borrowed session, signed in long ago, cannot add a passkey of its own to take the account over.
    const bare = await call(env, '/account/passkey', { passkey: await k2.create(await challenge(env)) }, a);
    expect(bare.status).toBe(403);
    expect(bare.body.fresh).toBe(true);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM passkeys').get()).toEqual({ n: 1 });
    expect((await call(env, '/account/passkey', { passkey: await k2.create(await challenge(env)), fresh: { code: half() } }, a)).status).toBe(403);
    expect((await call(env, '/account/passkey', { passkey: await k2.create(await challenge(env)), fresh: await u.k.get(await challenge(env)) }, a)).status).toBe(200);
    const k3 = await authenticator(RP, SITE);
    expect((await call(env, '/account/passkey', { passkey: await k3.create(await challenge(env)), fresh: { code: u.recovery } }, a)).status).toBe(200);
    // A device signed in a moment ago (here by the recovery code) has just shown it is the person: not asked again.
    const b = await call(env, '/account/recover', { auth: u.recovery, device: 'Edge on Windows' });
    const k4 = await authenticator(RP, SITE);
    expect((await call(env, '/account/passkey', { passkey: await k4.create(await challenge(env)) }, b.body.token)).status).toBe(200);
    age(2 * FRESH_MS);
    const k5 = await authenticator(RP, SITE);
    expect((await call(env, '/account/passkey', { passkey: await k5.create(await challenge(env)) }, b.body.token)).status).toBe(403);
  });
  it(`keeps at most ${PASSKEYS_MAX} passkeys and ${SESSIONS_MAX} devices; the device not used the longest is signed out`, async () => {
    const { env, db } = fresh(), u = await signUp(env), a = u.body.token;
    const add = db.raw.prepare('INSERT INTO passkeys (id, account, public_key, alg, sign_count, wrapped, label, created, used) VALUES (?, ?, ?, -7, 0, NULL, ?, 1, 1)');
    for (let i = 1; i < PASSKEYS_MAX; i++) add.run(`spare-passkey-number-${i}`, u.account, 'eA', 'Spare');
    const k2 = await authenticator(RP, SITE);
    const most = await call(env, '/account/passkey', { passkey: await k2.create(await challenge(env)) }, a);
    expect(most.status).toBe(409);
    expect(most.body.error).toMatch(/^This account has \d+ passkeys/);
    const s = db.raw.prepare('INSERT INTO sessions (hash, id, account, label, created, seen, passkey) VALUES (?, ?, ?, ?, ?, ?, NULL)');
    for (let i = 0; i < SESSIONS_MAX; i++) s.run(`h${i}`, `old${i}`, u.account, 'Old', 1, Date.now() - 1000 - i);
    expect((await call(env, '/account/in', await u.k.get(await challenge(env)))).status).toBe(200);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM sessions WHERE account = ?').get(u.account)).toEqual({ n: SESSIONS_MAX });
    // The device not used the longest is the one signed out.
    const left = (db.raw.prepare('SELECT id FROM sessions WHERE account = ?').all(u.account) as { id: string }[]).map((r) => r.id);
    expect(left).not.toContain(`old${SESSIONS_MAX - 1}`);
  });
  it('charges every record a floor, caps the records an account keeps, and keeps no removal of a record it never had', async () => {
    const { env, db } = fresh(), u = await signUp(env), a = u.body.token;
    // Empty and tiny records cannot grow the database unseen.
    const tiny = await call(env, '/account/sync', { push: [{ id: hexId(1), blob: 'eA', base: 0 }, { id: hexId(2), blob: null, base: 0 }] }, a);
    expect(tiny.body.written.map((w: { id: string }) => w.id)).toEqual([hexId(1)]);
    expect(tiny.body.gone).toEqual([hexId(2)]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM records').get()).toEqual({ n: 1 });
    expect(tiny.body.bytes).toBe(RECORD_FLOOR);
    // A removal is charged the floor too: the row stays, so other devices learn of it.
    const gone = await call(env, '/account/sync', { push: [{ id: hexId(1), blob: null, base: 1 }] }, a);
    expect(gone.body.written).toHaveLength(1);
    expect(gone.body.bytes).toBe(RECORD_FLOOR);
    // At RECORDS_MAX records that hold something, a new one is refused as full; a change to one kept is not.
    const put = db.raw.prepare('INSERT INTO records (account, id, seq, blob, size) VALUES (?, ?, 0, ?, ?)');
    for (let i = 10; i < 10 + RECORDS_MAX; i++) put.run(u.account, hexId(i), 'eA', RECORD_FLOOR);
    const over = await call(env, '/account/sync', { push: [{ id: hexId(5), blob: 'eA', base: 0 }, { id: hexId(10), blob: 'eHk', base: 0 }] }, a);
    expect(over.body.full).toEqual([hexId(5)]);
    expect(over.body.written.map((w: { id: string }) => w.id)).toEqual([hexId(10)]);
    // A record removed makes room for one more.
    const room = await call(env, '/account/sync', { push: [{ id: hexId(11), blob: null, base: 0 }, { id: hexId(5), blob: 'eA', base: 0 }] }, a);
    expect(room.body.written.map((w: { id: string }) => w.id)).toEqual([hexId(11), hexId(5)]);
  });
  it('keeps at most a day’s copies and refusals in the log, and never refuses the act for it', async () => {
    const { env, db } = fresh(), u = await signUp(env), a = u.body.token;
    for (let i = 0; i < LOG_CAPS.export + 3; i++) expect((await call(env, '/account/export', {}, a)).status).toBe(200);
    expect(db.raw.prepare("SELECT COUNT(*) AS n FROM account_log WHERE kind = 'export'").get()).toEqual({ n: LOG_CAPS.export });
    const add = db.raw.prepare("INSERT INTO account_log (at, account, kind, device) VALUES (?, ?, 'refused', 'X')");
    for (let i = 0; i < LOG_CAPS.refused; i++) add.run(Date.now() - 60_000, u.account);
    const forged = await u.k.get(await challenge(env));
    forged.signature = b64u.enc(new Uint8Array(64));
    expect((await call(env, '/account/in', forged)).status).toBe(401);
    expect(db.raw.prepare("SELECT COUNT(*) AS n FROM account_log WHERE kind = 'refused'").get()).toEqual({ n: LOG_CAPS.refused });
  });
  it('checks the session before reading a large body, and calls a taken account taken', async () => {
    const { env } = fresh(), u = await signUp(env);
    const r = await worker.fetch(new Request('https://api.test/api/account/sync', { method: 'POST', body: 'x'.repeat(9_000_000),
      headers: { 'content-type': 'application/json', origin: SITE, authorization: `Bearer ${half().slice(0, 43)}` } }) as Parameters<typeof worker.fetch>[0], env);
    expect(r.status).toBe(401);
    const k = await authenticator(RP, SITE);
    const again = await call(env, '/account/new', { account: u.account, passkey: await k.create(await challenge(env)), recovery: { auth: half(), key: 'eA' }, notice: NOTICE });
    expect(again.status).toBe(409);
    expect(again.body.error).toBe('that account is taken');
  });
  it('keys the cap’s fingerprint by a secret, so an address cannot be read back from it', async () => {
    const { fingerprint } = await import('../src/caps');
    const plain = await fingerprint({}, 'acct-new', '192.0.2.9', '2026-12-01');
    const keyed = await fingerprint({ CAP_SECRET: 's3cret-for-the-test' }, 'acct-new', '192.0.2.9', '2026-12-01');
    expect(keyed).not.toBe(plain);
    expect(keyed).not.toBe(await fingerprint({ CAP_SECRET: 'another' }, 'acct-new', '192.0.2.9', '2026-12-01'));
    expect(keyed).toBe(await fingerprint({ CAP_SECRET: 's3cret-for-the-test' }, 'acct-new', '192.0.2.9', '2026-12-01'));
    // The counter is named by today's day, so the address is keyed for today here, never a fixed date (it failed on 02-12-2026).
    const { env } = fresh({ CAP_SECRET: 's3cret-for-the-test' });
    const keyedToday = await fingerprint({ CAP_SECRET: 's3cret-for-the-test' }, 'acct-new', '192.0.2.9');
    await signUp(env, undefined, '192.0.2.9');
    expect([...env.KV.m.keys()].join()).toContain(keyedToday);
    expect([...env.KV.m.keys()].join()).not.toContain('192.0.2.9');
  });
});
