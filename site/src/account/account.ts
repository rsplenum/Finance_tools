/**
 * The account's acts (SUBS7), each from the person's own tap: make one, sign in with a passkey or the recovery code, add
 * a passkey on this device, sign a device out, and delete the account. Each keeps this device's side (`local.ts`); the
 * workspace itself stays on the device through all of them: signing out or deleting the account never removes a client
 * here. The calls and the passkey are given (`Deps`), so a test runs every act against the Worker in process.
 *
 * ACCT2: removing a passkey, signing another device out and deleting the account each need a fresh touch of a passkey of
 * this account, or the recovery code (`Fresh`), so a borrowed, unlocked device cannot do them. A browser whose workspace
 * was last tied to another account asks before its clients go into this one (`Deps.mix`): never mixed unasked.
 */
import { NOTICE, deviceLabel } from '../../../engine/account';
import type { Backend, RecordKind } from '../clients/store';
import { AccountError, type Post } from './api';
import type { Me, MeStore } from './local';
import type { PlanHeld, PlanUses } from './plan';
import type { MadePasskey, UsedPasskey } from './passkey';
import { b64u, newRecoveryCode, newWorkspaceKey, recoveryHalves, unwrapByCode, unwrapByPasskey, wrapByCode, wrapByPasskey } from './seal';

export interface Deps {
  post: Post;
  me: MeStore;
  make(challenge: string, account: string): Promise<{ passkey: MadePasskey; prf?: Uint8Array }>;
  use(challenge: string, only?: string[]): Promise<{ passkey: UsedPasskey; prf?: Uint8Array }>;
  device?: string;
  /** This device's workspace, and the question when it was last tied to another account: add its clients, keep them apart
   * (they leave this device), or stop (not signed in). Without it, another account's workspace is never mixed: it stops. */
  records?: Backend;
  mix?(clients: number): Promise<'add' | 'apart' | 'stop'>;
}
/** A fresh touch: one of this account's passkeys (the ids it may be), or the recovery code as typed. */
export type Fresh = { passkeys: string[] } | { code: string };
/** Signing in was stopped by the person, at the question about another account's clients: nothing kept, nothing said. */
export class Stopped extends Error {}
export interface MeShown {
  created: number; bytes: number; cap: number; record: number; records: number;
  devices: { id: string; label: string; created: number; seen: number; me: boolean }[];
  passkeys: { id: string; label: string; created: number; used: number; here: boolean }[];
  /** SUBS8: the plan running now, or null; this month's papers and AI reads, once the Worker counts them. */
  plan?: PlanHeld | null;
  uses?: PlanUses;
  /** ACCT3: each plan payment, the newest first: the sum in paise as paid, the period it bought; none before the Worker lists them. */
  payments?: { payment: string; plan: string; what: string; paise: number; paid: number; start: number; until: number }[];
}
const deviceOf = (d: Deps) => d.device ?? deviceLabel(typeof navigator === 'undefined' ? '' : navigator.userAgent);
const challenge = async (d: Deps) => (await d.post<{ challenge: string }>('challenge')).challenge;
const KINDS: RecordKind[] = ['client', 'project', 'paper', 'firm', 'file'];
/** This device signed in: first, where its workspace was last another account's and holds anything, the person says what to do. */
async function keep(d: Deps, s: { account: string; token: string; device: string }, key: Uint8Array) {
  const owner = await d.me.owner(), rs = owner && owner !== s.account && d.records ? (await Promise.all(KINDS.map((k) => d.records!.all(k)))).flat() : [];
  if (rs.length) {
    const clients = rs.filter((r) => r.kind === 'client').length, say = d.mix ? await d.mix(clients) : 'stop';
    if (say === 'stop') { await d.post('out', {}, s.token).catch(() => undefined); throw new Stopped(); }
    if (say === 'apart') for (const r of rs) await d.records!.remove(r.id);
  }
  await d.me.write({ account: s.account, token: s.token, device: s.device, key, seq: 0, synced: {} } satisfies Me);
}
/** The body that proves a fresh touch: a passkey's signature over a new challenge, or the code's sign-in half. */
async function freshOf(d: Deps, f: Fresh) {
  if ('code' in f) return { code: (await recoveryHalves(f.code)).auth };
  return (await d.use(await challenge(d), f.passkeys)).passkey;
}

/** A new account for this device's workspace: the passkey made, the key wrapped by it and by the recovery code shown once. */
export async function makeAccount(d: Deps): Promise<{ code: string; unlocks: boolean }> {
  const key = newWorkspaceKey(), account = b64u.enc(crypto.getRandomValues(new Uint8Array(16))), code = newRecoveryCode();
  const { passkey, prf } = await d.make(await challenge(d), account);
  const rec = await recoveryHalves(code);
  const s = await d.post<{ token: string; device: string; account: string }>('new', {
    account, passkey, wrapped: prf ? await wrapByPasskey(key, prf) : null,
    recovery: { auth: rec.auth, key: await wrapByCode(key, code) }, device: deviceOf(d), notice: NOTICE,
  });
  await keep(d, s, key);
  return { code, unlocks: !!prf };
}

/** Signs in with a passkey. The workspace key comes from the passkey; where it cannot, `needsCode` asks for the recovery code. */
export async function signIn(d: Deps): Promise<{ needsCode?: (code: string) => Promise<void>; leave?: () => Promise<void> }> {
  const { passkey, prf } = await d.use(await challenge(d));
  const s = await d.post<{ token: string; device: string; account: string; wrapped: string | null; recovery: string }>('in', { ...passkey, device: deviceOf(d) });
  if (prf && s.wrapped) {
    const key = await unwrapByPasskey(s.wrapped, prf).catch(() => undefined);
    if (key) { await keep(d, s, key); return {}; }
  }
  // Left without the code, the session made here is signed out at once: no device stays signed in without its key.
  return { needsCode: async (code) => keep(d, s, await unwrapByCode(s.recovery, code).catch(() => { throw new AccountError(401, 'that code does not open this workspace'); })),
    leave: () => d.post('out', {}, s.token).then(() => undefined, () => undefined) };
}

/** Signs in with the recovery code alone: it signs in and opens the workspace. */
export async function recover(d: Deps, code: string): Promise<void> {
  const { auth } = await recoveryHalves(code);
  const s = await d.post<{ token: string; device: string; account: string; recovery: string }>('recover', { auth, device: deviceOf(d) });
  await keep(d, s, await unwrapByCode(s.recovery, code));
}

/**
 * A passkey for this device, on an account signed in already (after the recovery code, or a second passkey). ACCT2b: a
 * fresh touch first, as for removing one; a device signed in within the last minutes has just given it, so `fresh` is
 * asked only when the Worker refuses without it (403, `fresh`).
 */
export async function addPasskey(d: Deps, fresh?: Fresh): Promise<{ unlocks: boolean }> {
  const me = await d.me.read();
  if (!me) throw new AccountError(401, 'signed out');
  const proof = fresh && await freshOf(d, fresh);
  const { passkey, prf } = await d.make(await challenge(d), me.account);
  await d.post('passkey', { passkey, wrapped: prf ? await wrapByPasskey(me.key, prf) : null, ...(proof ? { fresh: proof } : {}) }, me.token);
  return { unlocks: !!prf };
}

export async function shown(d: Deps): Promise<MeShown> {
  const me = await d.me.read();
  if (!me) throw new AccountError(401, 'signed out');
  return d.post<MeShown>('me', {}, me.token);
}

/** Removes a passkey of this account, after a fresh touch; every device it signed in is signed out (this one too, if so). */
export async function removePasskey(d: Deps, id: string, fresh: Fresh): Promise<{ here: boolean }> {
  const me = await d.me.read();
  if (!me) throw new AccountError(401, 'signed out');
  const r = await d.post<{ here: boolean }>('passkey-remove', { id, fresh: await freshOf(d, fresh) }, me.token);
  if (r.here) await d.me.write(undefined);
  return r;
}

/** Signs a device out: this one (which then keeps its workspace, signed out), or another one after a fresh touch. */
export async function signOut(d: Deps, device?: string, fresh?: Fresh): Promise<void> {
  const me = await d.me.read();
  if (!me) return;
  const other = !!device && device !== me.device;
  try { await d.post('out', other ? { device, fresh: fresh && await freshOf(d, fresh) } : {}, me.token); } catch (e) { if (!other && e instanceof AccountError && e.status === 401) { /* already out */ } else throw e; }
  if (!other) await d.me.write(undefined);
}

/** Deletes the account and every record it holds, at once. This device keeps its own workspace. */
export async function deleteAccount(d: Deps, fresh: Fresh): Promise<void> {
  const me = await d.me.read();
  if (!me) return;
  await d.post('delete', { fresh: await freshOf(d, fresh) }, me.token);
  await d.me.write(undefined);
}

/** Notes a copy of everything taken (the bare log keeps the minute, D-TECH-37); the copy is made on the device either way. */
export async function noteExport(d: Deps): Promise<void> {
  const me = await d.me.read();
  if (me) await d.post('export', {}, me.token).catch(() => undefined);
}
