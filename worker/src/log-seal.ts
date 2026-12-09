/**
 * LOGS1 (D-BIZ-44): the address (IP) a logged act came from, kept sealed beside its row of the bare log for the row's
 * year. Sealed with AES-GCM under the Worker's secret LOG_SEAL, so the database alone never shows it: reading one back
 * takes that secret and a reason (misuse, a lawful request), by `npm run log-seal -- open <sealed>` on Rahul's computer.
 * Without the secret, nothing is kept (`/health` says which, `logSeal`): never the address in the clear.
 * A fresh random IV each time, so one address sealed twice reads as two different texts and rows cannot be matched by it.
 */
const enc = new TextEncoder(), dec = new TextDecoder();
/** What a sealed address is bound to: it opens only as a log row's address, never as anything else sealed by this key. */
const AAD = enc.encode('account_log.address.v1');
/** The version mark in front of every sealed text, so a later key or scheme can tell its own apart. */
export const SEAL_MARK = 'v1.';

const b64u = {
  enc: (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
};

/** The secret's text, any length, made into a 256-bit key by SHA-256 (as `openssl rand -base64 32` gives, or any long text). */
async function keyOf(secret: string, use: 'encrypt' | 'decrypt'): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode(secret)), { name: 'AES-GCM' }, false, [use]);
}

/** The address sealed, or null when there is no secret or no address to seal. */
export async function sealAddress(secret: string | undefined, ip: string | null | undefined): Promise<string | null> {
  if (!secret || !ip || ip === 'unknown' || ip.length > 64) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AAD }, await keyOf(secret, 'encrypt'), enc.encode(ip)));
  const out = new Uint8Array(iv.length + ct.length);
  out.set(iv);
  out.set(ct, iv.length);
  return SEAL_MARK + b64u.enc(out);
}

/** The address back from its sealed text, with the same secret; throws when the secret or the text is wrong. */
export async function openAddress(secret: string, sealed: string): Promise<string> {
  if (!sealed.startsWith(SEAL_MARK)) throw new Error('not a sealed address');
  const all = b64u.dec(sealed.slice(SEAL_MARK.length));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12), additionalData: AAD }, await keyOf(secret, 'decrypt'), all.slice(12));
  return dec.decode(plain);
}
