/** Day caps on what the owner pays for (U1's reads, REP2's drafts) and on new accounts (ACCT2): one KV counter a kind per address and one in all. */
/** How long a day's counter, and with it the address's fingerprint in its key, is kept: two days, so a cap spans the day's end (PRIV1). */
export const CAP_DAYS = 2;
const today = () => new Date().toISOString().slice(0, 10);
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

/**
 * The address as it sits in a counter's name: never the address itself. Keyed by the Worker's secret CAP_SECRET (ACCT2b),
 * so the 2^32 IPv4 addresses cannot be tried one by one to read it back; without the secret, a plain hash with the day,
 * as before (`/health` says which, `capKey`).
 */
export async function fingerprint(env: { CAP_SECRET?: string }, kind: string, ip: string, day = today()): Promise<string> {
  const text = enc.encode(`${kind}|${day}|${ip}`);
  if (!env.CAP_SECRET) return hex(await crypto.subtle.digest('SHA-256', text)).slice(0, 32);
  const key = await crypto.subtle.importKey('raw', enc.encode(env.CAP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, text)).slice(0, 32);
}

/** Counts a call against the day's caps; false when either is spent. KV is not atomic, so a burst may pass a cap by a few. */
export async function withinCaps(env: Env & { CAP_SECRET?: string }, kind: string, ip: string, caps: [number, number]) {
  const day = today(), keys = [`${kind}:ip:${await fingerprint(env, kind, ip, day)}:${day}`, `${kind}:all:${day}`];
  const used = await Promise.all(keys.map(async (k) => Number((await env.KV.get(k)) ?? 0)));
  if (used.some((u, i) => !(u < caps[i]))) return false;
  await Promise.all(keys.map((k, i) => env.KV.put(k, String(used[i] + 1), { expirationTtl: CAP_DAYS * 86400 })));
  return true;
}
