/**
 * A passkey for tests, made as an authenticator makes one: a real key pair, the browser's word (clientDataJSON), the
 * authenticator's data (the site's hash, the flags, the count, at making the credential's id) and a signature over both,
 * DER-encoded for ES256 as authenticators send it. `prf` stands in for the passkey's own secret for our salt.
 */
import { b64u } from '../src/passkey';

const enc = new TextEncoder();
const sha256 = async (b: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
const cat = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of p) { o.set(x, at); at += x.length; } return o; };

/** WebCrypto's r‖s as an authenticator's DER: two INTEGERs, each without leading zeros and with one where its top bit is set. */
export function rawToDer(raw: Uint8Array): Uint8Array {
  const int = (b: Uint8Array) => { let i = 0; while (i < b.length - 1 && b[i] === 0) i++; let v = b.subarray(i); if (v[0] & 0x80) v = cat(new Uint8Array([0]), v); return cat(new Uint8Array([2, v.length]), v); };
  const body = cat(int(raw.subarray(0, 32)), int(raw.subarray(32)));
  return cat(new Uint8Array([0x30, body.length]), body);
}

export async function authenticator(rpId: string, origin: string, opts: { alg?: -7 | -8; counts?: boolean } = {}) {
  const alg = opts.alg ?? -7;
  const keys = await crypto.subtle.generateKey(alg === -7 ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'Ed25519' }, true, ['sign', 'verify']) as CryptoKeyPair;
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', keys.publicKey) as ArrayBuffer);
  const cred = crypto.getRandomValues(new Uint8Array(16)), id = b64u.enc(cred);
  const prf = crypto.getRandomValues(new Uint8Array(32));
  const rp = await sha256(enc.encode(rpId));
  let count = 0;
  const counter = () => { if (opts.counts) count++; const c = new Uint8Array(4); new DataView(c.buffer).setUint32(0, count); return c; };
  const word = (type: string, challenge: string, from = origin) => enc.encode(JSON.stringify({ type, challenge, origin: from, crossOrigin: false }));
  return {
    id, prf, alg,
    /** Sets the count, as a copy of this authenticator made earlier would hold it. */
    at(n: number) { count = n; },
    async create(challenge: string, from = origin) {
      const ad = cat(rp, new Uint8Array([0x45]), counter(), new Uint8Array(16), new Uint8Array([0, cred.length]), cred, new Uint8Array([0xa5]));
      return { id, key: b64u.enc(spki), alg, clientData: b64u.enc(word('webauthn.create', challenge, from)), authData: b64u.enc(ad), challenge };
    },
    async get(challenge: string, from = origin, flags = 0x05) {
      const ad = cat(rp, new Uint8Array([flags]), counter()), cd = word('webauthn.get', challenge, from);
      const signed = cat(ad, await sha256(cd));
      const raw = new Uint8Array(await crypto.subtle.sign(alg === -7 ? { name: 'ECDSA', hash: 'SHA-256' } : { name: 'Ed25519' }, keys.privateKey, signed));
      return { id, clientData: b64u.enc(cd), authData: b64u.enc(ad), signature: b64u.enc(alg === -7 ? rawToDer(raw) : raw), challenge };
    },
  };
}
