/**
 * Passkey checks for accounts (SUBS7), by the WebAuthn rules, with WebCrypto alone (no library): the browser's word
 * (clientDataJSON) names the challenge we gave and the page's origin; the authenticator's data names the site (its hash)
 * and that a person was there and verified (a fingerprint, a face, a PIN); its signature over both checks against the
 * public key kept when the passkey was made. At making, the key is the browser's own reading of it (getPublicKey(), as
 * SPKI), the same trust as "none" attestation, which is all a site like ours asks.
 */
export const b64u = {
  enc: (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0)),
};
/** A base64url text of at most `max` bytes decoded, or undefined. */
export function bytesOf(s: unknown, max: number): Uint8Array | undefined {
  if (typeof s !== 'string' || !/^[\w-]*$/.test(s) || s.length > Math.ceil((max * 4) / 3) + 2) return undefined;
  try { return b64u.dec(s); } catch { return undefined; }
}

export interface ClientData { type: string; challenge: string; origin: string; crossOrigin?: boolean }
const sha256 = async (b: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The browser's word, checked: the ceremony's type, our challenge, the page's origin, not framed by another site. */
export function checkClientData(bytes: Uint8Array, type: 'webauthn.create' | 'webauthn.get', challenge: string, origin: string): boolean {
  let c: ClientData;
  try { c = JSON.parse(new TextDecoder().decode(bytes)) as ClientData; } catch { return false; }
  return c.type === type && c.challenge === challenge && c.origin === origin && c.crossOrigin !== true;
}

/** The authenticator's data, checked: our site's hash, a person present (UP) and verified (UV); its signature count. */
export async function checkAuthData(auth: Uint8Array, rpId: string): Promise<{ count: number } | undefined> {
  if (auth.length < 37) return undefined;
  if (!same(auth.subarray(0, 32), await sha256(new TextEncoder().encode(rpId)))) return undefined;
  const flags = auth[32];
  if (!(flags & 0x01) || !(flags & 0x04)) return undefined;
  return { count: new DataView(auth.buffer, auth.byteOffset + 33, 4).getUint32(0) };
}

/** The signature algorithms a passkey may use (COSE numbers): ES256, EdDSA (Ed25519), RS256. */
export const ALGS = [-7, -8, -257] as const;
export async function verifySignature(spki: Uint8Array, alg: number, auth: Uint8Array, clientData: Uint8Array, sig: Uint8Array): Promise<boolean> {
  const signed = new Uint8Array(auth.length + 32);
  signed.set(auth);
  signed.set(await sha256(clientData), auth.length);
  try {
    if (alg === -7) {
      const key = await crypto.subtle.importKey('spki', spki, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      const raw = derToRaw(sig);
      return !!raw && crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, raw, signed);
    }
    if (alg === -8) {
      const key = await crypto.subtle.importKey('spki', spki, { name: 'Ed25519' }, false, ['verify']);
      return crypto.subtle.verify({ name: 'Ed25519' }, key, sig, signed);
    }
    if (alg === -257) {
      const key = await crypto.subtle.importKey('spki', spki, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      return crypto.subtle.verify({ name: 'RSASSA-PKCS1-v1_5' }, key, sig, signed);
    }
  } catch { /* a key that does not import, or a bad signature's shape */ }
  return false;
}
/** A public key as the browser gave it is one this algorithm can use. */
export async function importable(spki: Uint8Array, alg: number): Promise<boolean> {
  const as = alg === -7 ? { name: 'ECDSA', namedCurve: 'P-256' } : alg === -8 ? { name: 'Ed25519' } : alg === -257 ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } : undefined;
  if (!as) return false;
  try { await crypto.subtle.importKey('spki', spki, as, false, ['verify']); return true; } catch { return false; }
}

/** An ECDSA signature as authenticators give it (DER: SEQUENCE of two INTEGERs) into WebCrypto's r‖s, 32 bytes each. */
export function derToRaw(der: Uint8Array): Uint8Array | undefined {
  if (der[0] !== 0x30 || der[1] !== der.length - 2) return undefined;
  const out = new Uint8Array(64);
  let at = 2;
  for (const half of [0, 32]) {
    if (der[at] !== 0x02) return undefined;
    const len = der[at + 1];
    let int = der.subarray(at + 2, at + 2 + len);
    if (int.length !== len) return undefined;
    while (int.length > 32 && int[0] === 0) int = int.subarray(1);
    if (int.length > 32) return undefined;
    out.set(int, half + 32 - int.length);
    at += 2 + len;
  }
  return at === der.length ? out : undefined;
}
