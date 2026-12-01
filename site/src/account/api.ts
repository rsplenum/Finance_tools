/**
 * The account's calls to the Worker (SUBS7): `POST <api>/api/account/<path>`, the session's token as a bearer. The live
 * site's address comes from the build (`PUBLIC_API_URL`); a branch preview or a local run, which are built without it,
 * call the Worker at its own address, where accounts open for review (engine/account.ts).
 */
import { previewHost } from '../../../engine/account';

const WORKER = 'https://api.arthaganit.com';
export function apiBase(host = typeof location === 'undefined' ? '' : location.hostname): string {
  const built = (import.meta.env.PUBLIC_API_URL ?? '').replace(/\/+$/, '');
  return built || (previewHost(host) ? WORKER : '');
}

/** A call refused: `status` 0 when the Worker was not reached at all (offline, or no address). */
export class AccountError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}
export type Post = <T>(path: string, body?: unknown, token?: string) => Promise<T>;

let send: typeof fetch | undefined;
/** For tests: the Worker's fetch, called in process. */
export const useFetch = (f: typeof fetch | undefined) => { send = f; };

export const post: Post = async <T>(path: string, body: unknown = {}, token?: string) => {
  const base = apiBase();
  if (!base && !send) throw new AccountError(0, 'no address');
  let r: Response;
  try {
    r = await (send ?? fetch)(`${base || 'https://api.test'}/api/account/${path}`, {
      method: 'POST', body: JSON.stringify(body),
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    });
  } catch { throw new AccountError(0, 'offline'); }
  const j = (await r.json().catch(() => ({}))) as { error?: string };
  if (!r.ok) throw new AccountError(r.status, j.error ?? `refused (${r.status})`);
  return j as T;
};
