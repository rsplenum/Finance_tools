/**
 * Passkeys in the browser (SUBS7, WebAuthn): one made for the account, and one used to sign in, each asking the passkey for
 * its own secret for our salt (the PRF extension), which wraps the workspace key (`seal.ts`). Discoverable: signing in
 * asks no name; the passkey says whose account it is. Where a browser gives no secret at making, it is asked once more;
 * where it gives none at all, the recovery code opens the workspace on a new device instead.
 */
import { rpIdOf } from '../../../engine/account';
import { b64u, prfSalt } from './seal';

export interface MadePasskey { id: string; key: string; alg: number; clientData: string; authData: string; challenge: string }
export interface UsedPasskey { id: string; clientData: string; authData: string; signature: string; challenge: string }

/** Passkeys in this browser at all. */
export const passkeysHere = () => typeof window !== 'undefined' && typeof window.PublicKeyCredential !== 'undefined' && !!navigator.credentials;

type PrfOut = { enabled?: boolean; results?: { first?: ArrayBuffer | ArrayBufferView } };
const prfOf = (c: PublicKeyCredential): { enabled?: boolean; secret?: Uint8Array } => {
  const p = (c.getClientExtensionResults() as { prf?: PrfOut }).prf, f = p?.results?.first;
  return { enabled: p?.enabled, secret: f ? new Uint8Array(f instanceof ArrayBuffer ? f : f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer) : undefined };
};
const u8 = (b: ArrayBuffer) => b64u.enc(new Uint8Array(b));
const ab = (s: string) => b64u.dec(s) as Uint8Array<ArrayBuffer>;

/** A passkey made for the account `account` (its id, as the passkey's user), over the Worker's challenge. */
export async function makePasskey(challenge: string, account: string): Promise<{ passkey: MadePasskey; prf?: Uint8Array }> {
  const salt = await prfSalt();
  const c = await navigator.credentials.create({ publicKey: {
    challenge: ab(challenge),
    rp: { id: rpIdOf(location.hostname), name: 'Arthaganit' },
    user: { id: ab(account), name: 'Your clients on Arthaganit', displayName: 'Your clients on Arthaganit' },
    pubKeyCredParams: [-7, -8, -257].map((alg) => ({ type: 'public-key' as const, alg })),
    authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
    attestation: 'none', timeout: 180_000,
    extensions: { prf: { eval: { first: salt as Uint8Array<ArrayBuffer> } } } as AuthenticationExtensionsClientInputs,
  } }) as PublicKeyCredential | null;
  if (!c) throw new Error('no passkey');
  const r = c.response as AuthenticatorAttestationResponse, key = r.getPublicKey?.();
  if (!key) throw new Error('This browser does not give the passkey’s key: try another browser.');
  const passkey: MadePasskey = { id: u8(c.rawId), key: u8(key), alg: r.getPublicKeyAlgorithm(), clientData: u8(r.clientDataJSON), authData: u8(r.getAuthenticatorData()), challenge };
  const p = prfOf(c);
  // Some passkeys give their secret only when used: ask once, this passkey only, over a challenge of our own (never sent).
  const prf = p.secret ?? (p.enabled ? (await usePasskey(b64u.enc(crypto.getRandomValues(new Uint8Array(32))), passkey.id).catch(() => undefined))?.prf : undefined);
  return { passkey, prf };
}

/** A passkey used over the Worker's challenge: any of this site's passkeys, or one of those named. */
export async function usePasskey(challenge: string, only?: string | string[]): Promise<{ passkey: UsedPasskey; prf?: Uint8Array }> {
  const c = await navigator.credentials.get({ publicKey: {
    challenge: ab(challenge), rpId: rpIdOf(location.hostname), userVerification: 'required', timeout: 180_000,
    ...(only ? { allowCredentials: [only].flat().map((id) => ({ type: 'public-key' as const, id: ab(id) })) } : {}),
    extensions: { prf: { eval: { first: (await prfSalt()) as Uint8Array<ArrayBuffer> } } } as AuthenticationExtensionsClientInputs,
  } }) as PublicKeyCredential | null;
  if (!c) throw new Error('no passkey');
  const r = c.response as AuthenticatorAssertionResponse;
  return { passkey: { id: u8(c.rawId), clientData: u8(r.clientDataJSON), authData: u8(r.authenticatorData), signature: u8(r.signature), challenge }, prf: prfOf(c).secret };
}
