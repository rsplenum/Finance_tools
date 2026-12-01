/**
 * The workspace sealed on the device (SUBS7, D-BIZ-39 point 5). One key, made here and never sent as it is: the workspace
 * key (32 random bytes). From it come the key that seals each record (AES-GCM, through HKDF) and the key that names it on
 * the server (HMAC-SHA256), so the server holds neither a client's figure nor a record's own id. The workspace key travels
 * only wrapped: by the passkey's own secret for our salt (the WebAuthn PRF extension), and by the recovery code, 25
 * letters and digits (about 125 bits) the person keeps on paper. From the code come two halves: one wraps the key, the
 * other signs in (the server keeps its hash), so the code alone both signs in and opens the workspace. Pure WebCrypto
 * and CompressionStream: no DOM, no library.
 */
import type { WorkRecord } from '../clients/store';

const enc = new TextEncoder(), dec = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;
const cat = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of p) { o.set(x, at); at += x.length; } return o; };
const bytes = (b: ArrayBuffer | Uint8Array) => (b instanceof Uint8Array ? b : new Uint8Array(b));
/** A view the WebCrypto types accept (an ArrayBuffer-backed Uint8Array). */
const buf = (b: Uint8Array) => b as Uint8Array<ArrayBuffer>;

/* ---------- Base64, as the Worker reads it ---------- */

function b64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
function unb64(s: string): Uint8Array {
  const t = atob(s), o = new Uint8Array(t.length);
  for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i);
  return o;
}
export const b64u = {
  enc: (b: Uint8Array) => b64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s: string) => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)),
};
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

/* ---------- The workspace key and what comes from it ---------- */

export interface Keys { raw: Uint8Array; seal: CryptoKey; ids: CryptoKey }
export const newWorkspaceKey = () => crypto.getRandomValues(new Uint8Array(32));
const info = (s: string) => enc.encode(`arthaganit ${s} v1`);
async function hkdf(raw: Uint8Array, what: string, to: AesKeyGenParams | HmacImportParams, use: KeyUsage[]): Promise<CryptoKey> {
  const base = await subtle().importKey('raw', buf(raw), 'HKDF', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: info(what) }, base, to, false, use);
}
export async function keysOf(raw: Uint8Array): Promise<Keys> {
  return { raw, seal: await hkdf(raw, 'records', { name: 'AES-GCM', length: 256 }, ['encrypt', 'decrypt']), ids: await hkdf(raw, 'ids', { name: 'HMAC', hash: 'SHA-256', length: 256 }, ['sign']) };
}
/** A record's name on the server: 64 hex characters that say nothing of the record. */
export const sidOf = async (k: Keys, id: string) => hex(bytes(await subtle().sign('HMAC', k.ids, enc.encode(id))));

/* ---------- One record sealed, and opened ---------- */

/** Bytes (a paper's PDF) go into the JSON as base64, and come back as bytes. */
const toJson = (_: string, v: unknown) => (v instanceof Uint8Array ? { $u8: b64(v) } : v);
const fromJson = (_: string, v: unknown) => (v && typeof v === 'object' && typeof (v as { $u8?: unknown }).$u8 === 'string' && Object.keys(v).length === 1 ? unb64((v as { $u8: string }).$u8) : v);
async function through(b: Uint8Array, t: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  return bytes(await new Response(new Blob([buf(b)]).stream().pipeThrough(t)).arrayBuffer());
}
/** A record as the server keeps it: gzip of its JSON, sealed with its server name bound in, as base64url text. */
export async function sealRecord(k: Keys, r: WorkRecord): Promise<{ sid: string; blob: string }> {
  const sid = await sidOf(k, r.id), iv = crypto.getRandomValues(new Uint8Array(12));
  const packed = await through(enc.encode(JSON.stringify(r, toJson)), new CompressionStream('gzip'));
  const ct = bytes(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(sid) }, k.seal, buf(packed)));
  return { sid, blob: b64u.enc(cat(iv, ct)) };
}
/** Opens a record the server sent; throws if it was changed, sealed by another key, or put under another name. */
export async function openRecord(k: Keys, sid: string, blob: string): Promise<WorkRecord> {
  const all = b64u.dec(blob);
  const plain = bytes(await subtle().decrypt({ name: 'AES-GCM', iv: buf(all.subarray(0, 12)), additionalData: enc.encode(sid) }, k.seal, buf(all.subarray(12))));
  const r = JSON.parse(dec.decode(await through(plain, new DecompressionStream('gzip'))), fromJson) as WorkRecord;
  if (!r || typeof r.id !== 'string' || (await sidOf(k, r.id)) !== sid) throw new Error('record under another name');
  return r;
}

/* ---------- The workspace key wrapped ---------- */

async function aesOf(secret: Uint8Array, what: string): Promise<CryptoKey> {
  return hkdf(secret, what, { name: 'AES-GCM', length: 256 }, ['encrypt', 'decrypt']);
}
async function wrapWith(key: CryptoKey, raw: Uint8Array): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return b64u.enc(cat(iv, bytes(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: info('workspace key') }, key, buf(raw)))));
}
async function unwrapWith(key: CryptoKey, wrapped: string): Promise<Uint8Array> {
  const all = b64u.dec(wrapped);
  return bytes(await subtle().decrypt({ name: 'AES-GCM', iv: buf(all.subarray(0, 12)), additionalData: info('workspace key') }, key, buf(all.subarray(12))));
}
/** The salt the passkey's own secret is asked for (the PRF extension's first input). */
export const prfSalt = async () => bytes(await subtle().digest('SHA-256', enc.encode('arthaganit workspace key v1')));
export const wrapByPasskey = async (raw: Uint8Array, prf: Uint8Array) => wrapWith(await aesOf(prf, 'prf wrap'), raw);
export const unwrapByPasskey = async (wrapped: string, prf: Uint8Array) => unwrapWith(await aesOf(prf, 'prf wrap'), wrapped);

/* ---------- The recovery code ---------- */

/** Crockford's letters: no I, L, O or U, so nothing reads as another. */
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CODE_LENGTH = 25;
/** 25 symbols, five bits each from a random byte: about 125 bits. Shown in five groups of five. */
export function newRecoveryCode(): string {
  const r = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return [...r].map((x) => CROCKFORD[x & 31]).join('').replace(/(.{5})(?!$)/g, '$1-');
}
/** A code as typed, made plain: any case, spaces or dashes, O for 0 and I or L for 1; none if it cannot be one. */
export function readRecoveryCode(typed: string): string | undefined {
  const s = typed.toUpperCase().replace(/[\s-]+/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return s.length === CODE_LENGTH && [...s].every((c) => CROCKFORD.includes(c)) ? s : undefined;
}
/** The code's two halves: a key that wraps the workspace key, and the half that signs in (the server keeps its hash). */
export async function recoveryHalves(code: string): Promise<{ wrap: CryptoKey; auth: string }> {
  const plain = readRecoveryCode(code);
  if (!plain) throw new Error('not a recovery code');
  const base = await subtle().importKey('raw', enc.encode(plain), 'PBKDF2', false, ['deriveBits']);
  const bits = bytes(await subtle().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: info('recovery code'), iterations: 100_000 }, base, 512));
  return { wrap: await aesOf(bits.subarray(0, 32), 'recovery wrap'), auth: b64u.enc(bits.subarray(32)) };
}
export const wrapByCode = async (raw: Uint8Array, code: string) => wrapWith((await recoveryHalves(code)).wrap, raw);
export const unwrapByCode = async (wrapped: string, code: string) => unwrapWith((await recoveryHalves(code)).wrap, wrapped);
