/**
 * SUBS7: two devices of one person kept in step through the real Worker, run in process over the real migrations, with
 * passkeys signed by real keys. The same passkey on a second device opens the same workspace; without its secret, the
 * recovery code does; a change travels both ways; two changes to one project keep the newer answers and every version;
 * a change wins over a removal; a PDF too large for one record stays on its device; a device signed out elsewhere, or an
 * account deleted, leaves each device its workspace. The server holds nothing it can read.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FRESH_MS, RECORD_BYTES } from '../engine/account';
import { Stopped, addPasskey, deleteAccount, makeAccount, recover, removePasskey, shown, signIn, signOut, type Deps } from '../site/src/account/account';
import { AccountError, post, useFetch } from '../site/src/account/api';
import { memoryMe } from '../site/src/account/local';
import type { MadePasskey, UsedPasskey } from '../site/src/account/passkey';
import { settle, syncNow } from '../site/src/account/sync';
import { memoryBackend, type Project, type WorkRecord } from '../site/src/clients/store';

// The Worker, its database and a passkey, from the Worker's own tests, loaded by path: the Worker is typed by its own config.
interface Key { id: string; prf: Uint8Array; create(c: string): Promise<MadePasskey>; get(c: string): Promise<UsedPasskey> }
interface Db { raw: { prepare(sql: string): { all(): Record<string, unknown>[] } } }
const at = (p: string) => new URL(p, import.meta.url).pathname;
/** The clock moved past FRESH_MS: a device signed in so far must show it is the person again (ACCT2b). */
const age = () => vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + FRESH_MS + 1000 });
afterEach(() => { vi.useRealTimers(); });
const { default: worker } = await import(/* @vite-ignore */ at('../worker/src/index.ts')) as { default: { fetch(r: Request, env: unknown): Promise<Response> } };
const { d1 } = await import(/* @vite-ignore */ at('../worker/test/d1.ts')) as { d1(dir: string): Db };
const { authenticator } = await import(/* @vite-ignore */ at('../worker/test/authenticator.ts')) as { authenticator(rp: string, origin: string): Promise<Key> };

const SITE = 'https://subs7.finance-tools-9if.pages.dev', RP = 'subs7.finance-tools-9if.pages.dev';
let db: Db;
beforeEach(() => {
  db = d1(at('../worker/migrations-accounts'));
  const yes = { limit: async () => ({ success: true }) }, kv = new Map<string, string>();
  const env = { READ_ORIGINS: 'https://arthaganit.com,.finance-tools-9if.pages.dev', ACCOUNTS: db, EVENTS_LIMIT: yes, ACCOUNT_LIMIT: yes, ACCOUNT_GUESS: yes,
    KV: { get: async (k: string) => kv.get(k) ?? null, put: async (k: string, v: string) => void kv.set(k, v) } };
  // A browser sends the page's origin with each call; the Worker answers only ours.
  useFetch(((url: string, init: RequestInit) => worker.fetch(new Request(url, { ...init, headers: { ...init.headers as Record<string, string>, origin: SITE } }), env)) as typeof fetch);
});

let clock = Date.parse('2026-11-30T10:00:00Z');
const tick = () => new Date((clock += 60_000));
function device(label: string, key: Key, secret = true, mix?: Deps['mix']) {
  const records = memoryBackend(), me = memoryMe();
  const deps: Deps = {
    post, me, device: label, records, mix,
    make: async (c) => ({ passkey: await key.create(c), prf: secret ? key.prf : undefined }),
    use: async (c, only) => { if (only && !only.includes(key.id)) throw new Error('not this passkey'); return { passkey: await key.get(c), prf: secret ? key.prf : undefined }; },
  };
  return { records, me, deps, sync: (only?: string[]) => syncNow({ records, post, me, now: tick }, only) };
}
const rec = <B>(id: string, kind: WorkRecord['kind'], body: B, client = id, version = 1): WorkRecord<B> => ({ id, kind, client, updated: tick().toISOString(), version, body });
const client = (id: string, name: string) => rec(id, 'client', { name, borrower: 'proprietor', trade: 'Grocery', place: 'Pune', books: {} });
const versions = (n: number, made = '') => ({ no: 'DS-2026-ABCDEF', versions: Array.from({ length: n }, (_, i) => ({ v: i + 1, date: `2026-11-${10 + i}`, answers: `${i ? made : ''}${i + 1}`, edition: '2026-11' })) }) as Project['record'];
const project = (state: unknown, n: number, version = 1) => rec<Project>('p1', 'project', { tool: 'dscr', name: 'DSCR for the new shop', state, record: versions(n) }, 'c1', version);
const changed = <B>(r: WorkRecord<B>, body: Partial<B>): WorkRecord<B> => ({ ...r, body: { ...r.body, ...body }, version: r.version + 1, updated: tick().toISOString() });
const all = async (d: ReturnType<typeof device>) => (await Promise.all((['client', 'project', 'paper', 'firm', 'file'] as const).map((k) => d.records.all(k)))).flat().sort((a, b) => a.id.localeCompare(b.id));
const refused = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e instanceof AccountError ? e.status : -1; } return 200; };

/** A person with an account made on their phone, its clients sent, and the recovery code they kept. */
async function made() {
  const key = await authenticator(RP, SITE), phone = device('Chrome on Android', key);
  await phone.records.put(client('c1', 'Sharma Traders'));
  await phone.records.put(project({ sales: 1800000 }, 1));
  await phone.records.put(rec('firm', 'firm', { name: 'Mehta & Co', address: 'Pune', colour: '#1c335c' }, ''));
  const { code, unlocks } = await makeAccount(phone.deps);
  return { key, phone, code, unlocks, first: await phone.sync() };
}

describe('one workspace on every device', () => {
  it('opens on a second device with the same passkey, and the server holds nothing it can read', async () => {
    const { key, phone, code, unlocks, first } = await made();
    expect(code).toMatch(/^([0-9A-Z]{5}-){4}[0-9A-Z]{5}$/);
    expect(unlocks).toBe(true);
    expect(first).toMatchObject({ sent: 3, took: 0, large: [], full: [] });
    const laptop = device('Safari on Mac', key);
    expect(await signIn(laptop.deps)).toEqual({});
    expect(await laptop.sync()).toMatchObject({ sent: 0, took: 3, changed: true });
    expect(await all(laptop)).toEqual(await all(phone));
    const kept = JSON.stringify(['accounts', 'passkeys', 'sessions', 'records'].flatMap((t) => db.raw.prepare(`SELECT * FROM ${t}`).all()));
    for (const plain of ['Sharma Traders', 'Mehta & Co', '1800000', 'DSCR for the new shop']) expect(kept).not.toContain(plain);
    for (const x of db.raw.prepare('SELECT id FROM records').all()) expect(x.id).toMatch(/^[0-9a-f]{64}$/);
  });
  it('asks for the recovery code where the passkey gives no secret, and takes only the right one', async () => {
    const { key, code } = await made(), laptop = device('Firefox on Windows', key, false);
    const r = await signIn(laptop.deps);
    expect(r.needsCode).toBeDefined();
    expect(await refused(r.needsCode!('00000-00000-00000-00000-00000'))).toBe(401);
    expect(await laptop.me.read()).toBeUndefined();
    await r.needsCode!(code.toLowerCase().replace(/-/g, ' '));
    expect((await laptop.sync()).took).toBe(3);
  });
  it('signs in by the recovery code alone, then a passkey of this device opens it next time', async () => {
    const { phone, code } = await made(), own = await authenticator(RP, SITE), lost = device('Edge on Windows', own);
    expect(await refused(recover(lost.deps, '11111-11111-11111-11111-11111'))).toBe(401);
    await recover(lost.deps, code);
    expect(await addPasskey(lost.deps)).toEqual({ unlocks: true });
    expect((await lost.sync()).took).toBe(3);
    expect(await signIn(device('Edge on Windows', own).deps)).toEqual({});
    expect((await shown(phone.deps)).passkeys).toHaveLength(2);
    expect((await shown(phone.deps)).devices.map((d) => d.label).sort()).toEqual(['Chrome on Android', 'Edge on Windows', 'Edge on Windows']);
  });
});

describe('changes on two devices', () => {
  async function two() {
    const m = await made(), laptop = device('Safari on Mac', m.key);
    await signIn(laptop.deps);
    await laptop.sync();
    return { ...m, laptop };
  }
  it('travel both ways, the records named alone or the whole workspace', async () => {
    const { phone, laptop } = await two();
    await laptop.records.put(client('c2', 'Gupta Steel'));
    expect((await laptop.sync(['c2'])).sent).toBe(1);
    await phone.records.put(changed((await phone.records.get('c1')) as WorkRecord<{ place: string }>, { place: 'Nashik' }));
    expect(await phone.sync()).toMatchObject({ sent: 1, took: 1 });
    expect(await laptop.sync()).toMatchObject({ took: 1, sent: 0 });
    expect(await phone.sync(['nothing'])).toMatchObject({ took: 0, sent: 0 });
    expect(await all(laptop)).toEqual(await all(phone));
    expect(await laptop.sync()).toMatchObject({ took: 0, sent: 0, changed: false });
  });
  it('keep a project\'s newer answers and every version made on either', async () => {
    const { phone, laptop } = await two();
    const base = (await phone.records.get('p1')) as WorkRecord<Project>;
    await laptop.records.put(changed(base, { record: versions(2) })); // a second version, made on the laptop
    await phone.records.put(changed(base, { state: { sales: 2400000 } })); // newer answers, typed on the phone after
    await phone.sync();
    const r = await laptop.sync();
    expect(r.changed).toBe(true);
    await phone.sync();
    for (const d of [phone, laptop]) {
      const p = (await d.records.get('p1')) as WorkRecord<Project>;
      expect(p.body.state).toEqual({ sales: 2400000 });
      expect(p.body.record?.versions).toHaveLength(2);
    }
    expect(await all(laptop)).toEqual(await all(phone));
  });
  it('keep the newer of two firms\' looks', async () => {
    const { phone, laptop } = await two();
    await laptop.records.put(changed((await laptop.records.get('firm')) as WorkRecord<{ colour: string }>, { colour: '#1c7a3a' }));
    await phone.records.put(changed((await phone.records.get('firm')) as WorkRecord<{ colour: string }>, { colour: '#7a1c1c' })); // the later
    await laptop.sync(); await phone.sync(); await laptop.sync();
    for (const d of [phone, laptop]) expect(((await d.records.get('firm')) as WorkRecord<{ colour: string }>).body.colour).toBe('#7a1c1c');
  });
  it('let a change win over a removal, and a removal travel when nothing changed', async () => {
    const { phone, laptop } = await two();
    await phone.records.put(client('c3', 'Rao Dairy'));
    await phone.sync(); await laptop.sync();
    await phone.records.remove('c1');
    await phone.records.remove('c3');
    await laptop.records.put(changed((await laptop.records.get('c1')) as WorkRecord<{ place: string }>, { place: 'Satara' }));
    await phone.sync(); await laptop.sync(); await phone.sync();
    for (const d of [phone, laptop]) {
      expect(((await d.records.get('c1')) as WorkRecord<{ place: string }>).body.place).toBe('Satara');
      expect(await d.records.get('c3')).toBeUndefined();
    }
  });
  it('keep a PDF too large for one record on its device; its project still travels', async () => {
    const { phone, laptop } = await two();
    const big = new Uint8Array(Math.ceil(RECORD_BYTES * 1.1)); // random, so sealing cannot shrink it
    for (let i = 0; i < big.length; i += 65536) crypto.getRandomValues(big.subarray(i, i + 65536));
    await phone.records.put(rec('file:p1', 'file', { project: 'p1', tool: 'dscr', name: 'DSCR for the new shop', no: 'DS-2026-ABCDEF', v: 1, date: '2026-11-30', pdf: big }, 'c1'));
    await phone.records.put(rec('file:p2', 'file', { project: 'p2', tool: 'dscr', name: 'A small one', no: 'DS-2026-GHJKMN', v: 1, date: '2026-11-30', pdf: big.slice(0, 5000) }, 'c1'));
    const r = await phone.sync();
    expect(r.large).toEqual(['file:p1']);
    expect(r.sent).toBe(1);
    await laptop.sync();
    expect(await laptop.records.get('file:p1')).toBeUndefined();
    expect(((await laptop.records.get('file:p2')) as WorkRecord<{ pdf: Uint8Array }>).body.pdf).toEqual(big.slice(0, 5000));
  });
});

describe('signing out and deleting', () => {
  it('signs a lost device out from another; each keeps its own workspace', async () => {
    const { key, phone } = await made(), laptop = device('Safari on Mac', key);
    await signIn(laptop.deps); await laptop.sync();
    const theirs = (await shown(phone.deps)).devices.find((d) => !d.me)!;
    age();
    expect(await refused(signOut(phone.deps, theirs.id))).toBe(403);
    await signOut(phone.deps, theirs.id, { passkeys: [key.id] });
    expect(await refused(laptop.sync())).toBe(401);
    expect(await all(laptop)).toHaveLength(3);
    await signOut(phone.deps);
    expect(await phone.me.read()).toBeUndefined();
    expect(await all(phone)).toHaveLength(3);
  });
  it('deletes the account and everything the server held, at once; this device keeps its copy', async () => {
    const { key, phone } = await made(), laptop = device('Safari on Mac', key);
    await signIn(laptop.deps); await laptop.sync();
    await deleteAccount(phone.deps, { passkeys: [key.id] });
    expect(await phone.me.read()).toBeUndefined();
    expect(await all(phone)).toHaveLength(3);
    expect(await refused(laptop.sync())).toBe(401);
    for (const t of ['accounts', 'passkeys', 'sessions', 'records']) expect(db.raw.prepare(`SELECT * FROM ${t}`).all()).toEqual([]);
    expect(await refused(signIn(device('Safari on Mac', key).deps))).toBe(401);
  });
});

describe('ACCT2: the safety of the account, on the device', () => {
  it('keeps both versions made offline on two devices, numbered as printed', async () => {
    const { phone, key } = await made(), laptop = device('Safari on Mac', key);
    await signIn(laptop.deps); await laptop.sync();
    const base = (await phone.records.get('p1')) as WorkRecord<Project>;
    await phone.records.put(changed(base, { record: versions(2, 'phone') }));
    await laptop.records.put(changed(base, { record: versions(2, 'laptop') }));
    await phone.sync(); await laptop.sync(); await phone.sync();
    for (const d of [phone, laptop]) {
      const v = ((await d.records.get('p1')) as WorkRecord<Project>).body.record!.versions;
      expect(v.map((x) => [x.v, x.answers])).toEqual([[1, '1'], [2, 'laptop2'], [2, 'phone2']]);
    }
  });
  it('takes the server\'s copy where both hold the same one: no conflict', () => {
    const c = client('c9', 'Rao Foods');
    expect(settle(c, { ...c }, new Date())).toEqual({ keep: c, asRemote: true });
  });
  it('signs out the session a passkey made when the step for its code is left', async () => {
    const { key } = await made(), laptop = device('Firefox on Windows', key, false);
    const before = db.raw.prepare('SELECT * FROM sessions').all().length;
    const r = await signIn(laptop.deps);
    expect(db.raw.prepare('SELECT * FROM sessions').all()).toHaveLength(before + 1);
    await r.leave!();
    expect(db.raw.prepare('SELECT * FROM sessions').all()).toHaveLength(before);
  });
  it('removes a lost device\'s passkey after a fresh touch: that device is signed out and cannot sign back in', async () => {
    const { phone, key, code } = await made(), lost = await authenticator(RP, SITE), laptop = device('Safari on Mac', lost);
    await recover(laptop.deps, code); await addPasskey(laptop.deps);
    await signIn(laptop.deps); await laptop.sync();
    const theirs = (await shown(phone.deps)).passkeys.find((k) => !k.here)!;
    expect(theirs.id).toBe(lost.id);
    age();
    expect(await refused(removePasskey(phone.deps, theirs.id, { code: '00000-00000-00000-00000-00000' }))).toBe(403);
    expect(await removePasskey(phone.deps, theirs.id, { code })).toEqual(expect.objectContaining({ here: false }));
    expect(await refused(laptop.sync())).toBe(401);
    expect(await refused(signIn(device('Safari on Mac', lost).deps))).toBe(401);
    expect(await refused(removePasskey(phone.deps, key.id, { passkeys: [key.id] }))).toBe(409);
  });
  it('adds a passkey on a device signed in a while ago only after a fresh touch (ACCT2b)', async () => {
    const { phone, code } = await made(), spare = await authenticator(RP, SITE), laptop = device('Safari on Mac', spare);
    await recover(laptop.deps, code);
    age();
    expect(await refused(addPasskey(laptop.deps))).toBe(403);
    expect(await addPasskey(laptop.deps, { code })).toEqual(expect.objectContaining({ unlocks: expect.any(Boolean) }));
    expect((await shown(phone.deps)).passkeys).toHaveLength(2);
  });
  it('asks before another account\'s clients go into this one: stop, keep apart, or add', async () => {
    const { phone } = await made();
    await signOut(phone.deps);
    const other = await authenticator(RP, SITE);
    const second = await makeAccount({ ...device('Safari on Mac', other).deps });
    expect(second.code).toBeTruthy();
    const asked: number[] = [];
    for (const answer of ['stop', 'apart', 'add'] as const) {
      const d = { ...phone.deps, use: async (c: string) => ({ passkey: await other.get(c), prf: other.prf }), mix: async (n: number) => { asked.push(n); return answer; } };
      if (answer === 'stop') {
        const sessions = db.raw.prepare('SELECT * FROM sessions').all().length;
        await expect(signIn(d)).rejects.toBeInstanceOf(Stopped);
        expect(await phone.me.read()).toBeUndefined();
        expect(db.raw.prepare('SELECT * FROM sessions').all()).toHaveLength(sessions);
        expect(await all(phone)).toHaveLength(3);
      } else if (answer === 'apart') {
        await signIn(d);
        expect(await all(phone)).toEqual([]);
        await signOut(phone.deps);
      } else {
        // Clients typed since, while this browser was last the second account's: into the first one, on the person's word.
        await phone.records.put(client('c7', 'Iyer Prints'));
        await signIn({ ...phone.deps, mix: d.mix });
        expect(await phone.sync()).toMatchObject({ sent: 1 });
        expect(asked).toEqual([1, 1, 1]);
      }
    }
  });
  it('never mixes unasked: without a question to ask, it stops', async () => {
    const { phone } = await made();
    await signOut(phone.deps);
    const other = await authenticator(RP, SITE);
    await makeAccount(device('Safari on Mac', other).deps);
    await expect(signIn({ ...phone.deps, mix: undefined, use: async (c) => ({ passkey: await other.get(c), prf: other.prf }) })).rejects.toBeInstanceOf(Stopped);
  });
});

describe('ACCT2: a name never takes a file out of its folder', () => {
  it('drops `..` and `.` from every path, keeps Word’s own `.rels`, and a client named `..` stays inside', async () => {
    const { safeName, safePath, zip } = await import('../site/src/doc/zip');
    expect(['..', '../evil', '.hidden', 'Sharma & Co.'].map(safeName)).toEqual(['', 'evil', 'hidden', 'Sharma & Co']);
    // ACCT2b: trailing dots and spaces go, and Windows' reserved names get a mark.
    expect(['Gupta . ', 'CON', 'nul.pdf', 'com1', 'Console', 'Aux Traders'].map(safeName)).toEqual(['Gupta', 'CON_', 'nul_.pdf', 'com1_', 'Console', 'Aux Traders']);
    expect(['../x/../../y.pdf', 'a\\..\\b', '..', '_rels/.rels'].map(safePath)).toEqual(['x/y.pdf', 'a/b', 'file', '_rels/.rels']);
    const z = new TextDecoder().decode(zip([{ name: '../../etc/x', data: new Uint8Array([1]) }], new Date(2026, 11, 1)));
    expect(z).toContain('etc/x');
    expect(z).not.toContain('../');
    // ACCT2b: a name outside plain ASCII is marked UTF-8 (bit 11) in both headers; a plain one is not, so Word's files stay as they were.
    const flagsOf = (name: string) => { const b = zip([{ name, data: new Uint8Array([1]) }], new Date(2026, 11, 1)), v = new DataView(b.buffer);
      const cd = v.getUint32(b.length - 6, true); return [v.getUint16(6, true), v.getUint16(cd + 8, true)]; };
    expect(flagsOf('शर्मा ट्रेडर्स/₹ report.pdf')).toEqual([0x800, 0x800]);
    expect(flagsOf('word/document.xml')).toEqual([0, 0]);
  });
});
