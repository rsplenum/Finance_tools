/**
 * SUBS7: accounts on the Worker, run against the real migrations (worker/test/d1.ts) with passkeys signed by real keys
 * (worker/test/authenticator.ts): open on the live site by the switch, shut to other origins; made by a passkey; signed in by it or by
 * the recovery code's sign-in half; refused for a wrong origin, challenge, flag or signature, and a challenge used twice;
 * records kept in step with conflicts and the ceiling; a device signed out; the account deleted whole.
 */
import { describe, expect, it } from 'vitest';
import worker from '../src/index';
import { b64u, derToRaw } from '../src/passkey';
import { ACCOUNT_BYTES } from '../../engine/account';
import ACCOUNTS from '../../engine/data/accounts.json';
import { authenticator, rawToDer } from './authenticator';
import { d1, type FakeD1 } from './d1';

const SITE = 'https://subs7.finance-tools-9if.pages.dev', RP = 'subs7.finance-tools-9if.pages.dev';
const envOf = (db: FakeD1) => ({ READ_ORIGINS: 'https://arthaganit.com,.finance-tools-9if.pages.dev', ACCOUNTS: db, EVENTS_LIMIT: { limit: async () => ({ success: true }) } }) as unknown as Env;
const fresh = () => { const db = d1(new URL('../migrations-accounts', import.meta.url).pathname); return { db, env: envOf(db) }; };
async function call(env: Env, path: string, body: unknown = {}, token?: string, origin = SITE) {
  const r = await worker.fetch(new Request(`https://api.test/api${path}`, { method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', origin, ...(token ? { authorization: `Bearer ${token}` } : {}) } }) as Parameters<typeof worker.fetch>[0], env);
  return { status: r.status, body: await r.json() as Record<string, any> };
}
const challenge = async (env: Env) => (await call(env, '/account/challenge')).body.challenge as string;
const half = () => b64u.enc(crypto.getRandomValues(new Uint8Array(32)));
async function signUp(env: Env, key?: Awaited<ReturnType<typeof authenticator>>) {
  const k = key ?? await authenticator(RP, SITE), recovery = half(), account = b64u.enc(crypto.getRandomValues(new Uint8Array(16)));
  const r = await call(env, '/account/new', { account, passkey: await k.create(await challenge(env)), wrapped: 'd3JhcHBlZA', recovery: { auth: recovery, key: 'cmVjb3Zlcnk' }, device: 'Chrome on Android' });
  return { k, recovery, account, ...r };
}
const hexId = (n: number) => n.toString(16).padStart(64, '0');

describe('accounts open on the live site by Rahul\'s switch, never to an origin not ours', () => {
  it('answers the live origin as the switch says (on since 01-12-2026), and refuses an origin not ours', async () => {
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
    expect((await call(env, '/account/new', { account: b64u.enc(new Uint8Array(16)), passkey: await k2.create(half()), recovery: { auth: half(), key: 'eA' } })).status).toBe(400);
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
    await call(env, '/account/out', { device: b.body.device }, a);
    expect((await call(env, '/account/me', {}, b.body.token)).status).toBe(401);
    expect((await call(env, '/account/me', {}, a)).status).toBe(200);
    expect((await call(env, '/account/me', {}, half().slice(0, 43))).status).toBe(401);
  });
  it('deletes the account and every record at once', async () => {
    const { env, db } = fresh(), u = await signUp(env), a = u.body.token;
    await call(env, '/account/sync', { push: [{ id: hexId(1), blob: 'b25l', base: 0 }] }, a);
    expect((await call(env, '/account/delete', {}, a)).status).toBe(200);
    for (const t of ['accounts', 'passkeys', 'sessions', 'records']) expect(db.raw.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get()).toEqual({ n: 0 });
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
