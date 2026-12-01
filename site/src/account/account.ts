/**
 * The account's acts (SUBS7), each from the person's own tap: make one, sign in with a passkey or the recovery code, add
 * a passkey on this device, sign a device out, and delete the account. Each keeps this device's side (`local.ts`); the
 * workspace itself stays on the device through all of them: signing out or deleting the account never removes a client
 * here. The calls and the passkey are given (`Deps`), so a test runs every act against the Worker in process.
 */
import { deviceLabel } from '../../../engine/account';
import { AccountError, type Post } from './api';
import type { Me, MeStore } from './local';
import type { MadePasskey, UsedPasskey } from './passkey';
import { b64u, newRecoveryCode, newWorkspaceKey, recoveryHalves, unwrapByCode, unwrapByPasskey, wrapByCode, wrapByPasskey } from './seal';

export interface Deps {
  post: Post;
  me: MeStore;
  make(challenge: string, account: string): Promise<{ passkey: MadePasskey; prf?: Uint8Array }>;
  use(challenge: string): Promise<{ passkey: UsedPasskey; prf?: Uint8Array }>;
  device?: string;
}
export interface MeShown {
  created: number; bytes: number; cap: number; record: number; records: number;
  devices: { id: string; label: string; created: number; seen: number; me: boolean }[];
  passkeys: { label: string; created: number; used: number }[];
}
const deviceOf = (d: Deps) => d.device ?? deviceLabel(typeof navigator === 'undefined' ? '' : navigator.userAgent);
const challenge = async (d: Deps) => (await d.post<{ challenge: string }>('challenge')).challenge;
const keep = (d: Deps, s: { account: string; token: string; device: string }, key: Uint8Array) =>
  d.me.write({ account: s.account, token: s.token, device: s.device, key, seq: 0, synced: {} } satisfies Me);

/** A new account for this device's workspace: the passkey made, the key wrapped by it and by the recovery code shown once. */
export async function makeAccount(d: Deps): Promise<{ code: string; unlocks: boolean }> {
  const key = newWorkspaceKey(), account = b64u.enc(crypto.getRandomValues(new Uint8Array(16))), code = newRecoveryCode();
  const { passkey, prf } = await d.make(await challenge(d), account);
  const rec = await recoveryHalves(code);
  const s = await d.post<{ token: string; device: string; account: string }>('new', {
    account, passkey, wrapped: prf ? await wrapByPasskey(key, prf) : null,
    recovery: { auth: rec.auth, key: await wrapByCode(key, code) }, device: deviceOf(d),
  });
  await keep(d, s, key);
  return { code, unlocks: !!prf };
}

/** Signs in with a passkey. The workspace key comes from the passkey; where it cannot, `needsCode` asks for the recovery code. */
export async function signIn(d: Deps): Promise<{ needsCode?: (code: string) => Promise<void> }> {
  const { passkey, prf } = await d.use(await challenge(d));
  const s = await d.post<{ token: string; device: string; account: string; wrapped: string | null; recovery: string }>('in', { ...passkey, device: deviceOf(d) });
  if (prf && s.wrapped) {
    const key = await unwrapByPasskey(s.wrapped, prf).catch(() => undefined);
    if (key) { await keep(d, s, key); return {}; }
  }
  return { needsCode: async (code) => keep(d, s, await unwrapByCode(s.recovery, code).catch(() => { throw new AccountError(401, 'that code does not open this workspace'); })) };
}

/** Signs in with the recovery code alone: it signs in and opens the workspace. */
export async function recover(d: Deps, code: string): Promise<void> {
  const { auth } = await recoveryHalves(code);
  const s = await d.post<{ token: string; device: string; account: string; recovery: string }>('recover', { auth, device: deviceOf(d) });
  await keep(d, s, await unwrapByCode(s.recovery, code));
}

/** A passkey for this device, on an account signed in already (after the recovery code, or a second passkey). */
export async function addPasskey(d: Deps): Promise<{ unlocks: boolean }> {
  const me = await d.me.read();
  if (!me) throw new AccountError(401, 'signed out');
  const { passkey, prf } = await d.make(await challenge(d), me.account);
  await d.post('passkey', { passkey, wrapped: prf ? await wrapByPasskey(me.key, prf) : null }, me.token);
  return { unlocks: !!prf };
}

export async function shown(d: Deps): Promise<MeShown> {
  const me = await d.me.read();
  if (!me) throw new AccountError(401, 'signed out');
  return d.post<MeShown>('me', {}, me.token);
}

/** Signs a device out: another one, or this one (which then keeps its workspace, signed out). */
export async function signOut(d: Deps, device?: string): Promise<void> {
  const me = await d.me.read();
  if (!me) return;
  try { await d.post('out', device ? { device } : {}, me.token); } catch (e) { if (!device && e instanceof AccountError && e.status === 401) { /* already out */ } else throw e; }
  if (!device || device === me.device) await d.me.write(undefined);
}

/** Deletes the account and every record it holds, at once. This device keeps its own workspace. */
export async function deleteAccount(d: Deps): Promise<void> {
  const me = await d.me.read();
  if (!me) return;
  await d.post('delete', {}, me.token);
  await d.me.write(undefined);
}
