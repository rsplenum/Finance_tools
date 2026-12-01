/**
 * Accounts (SUBS7): what the site and the Worker must agree on, in one place. The switch and the limits are
 * engine/data/accounts.json's; here, which origins may use accounts while the switch is off, which passkey "relying
 * party" a page belongs to, and a device's name from its browser. Pure: no DOM, no fetch.
 */
import ACCOUNTS from './data/accounts.json';

export { ACCOUNTS };
const MB = 1_000_000;
/** A sealed record's ceiling, and an account's, in bytes. */
export const RECORD_BYTES = Math.round(ACCOUNTS.recordMB * MB);
export const ACCOUNT_BYTES = Math.round(ACCOUNTS.accountMB * MB);
export const SESSION_DAYS = ACCOUNTS.sessionDays;

/** The live site's own domain: a passkey made on www works on the bare domain and back. */
const HOME = 'arthaganit.com';
/** A branch preview of the site: `<branch>.finance-tools-9if.pages.dev` (the bare address is main, the live site). */
const PREVIEWS = '.finance-tools-9if.pages.dev';

/** A preview or a local run, where accounts open for review while the switch is off. */
export function previewHost(host: string): boolean {
  return host.endsWith(PREVIEWS) || host === 'localhost' || host === '127.0.0.1';
}
/** Whether accounts are open on a page at this host: Rahul's switch, or a preview. */
export function accountsOpen(host: string, live: boolean = ACCOUNTS.live): boolean {
  return live || previewHost(host);
}
/** The passkey's relying party for a page at this host: the domain for the live site, else the host itself. */
export function rpIdOf(host: string): string {
  return host === HOME || host.endsWith(`.${HOME}`) ? HOME : host;
}

/** A device's name in a few words, from its user agent: "Chrome on Android". Only the browser and the system are kept. */
export function deviceLabel(ua: string): string {
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'A browser';
  const system = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows'
    : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : '';
  return system ? `${browser} on ${system}` : browser;
}
/** A device's name as the Worker keeps it: letters, digits, spaces and a few marks, 40 at most. */
export function cleanLabel(s: unknown): string {
  const t = typeof s === 'string' ? s.replace(/[^\p{L}\p{N} .()'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40) : '';
  return t || 'A device';
}

/** ACCT2's limits, each with its reason in engine/data/accounts.json. */
export const STORE_BYTES = Math.round(ACCOUNTS.storeMB * MB);
export const LOG_DAYS = ACCOUNTS.logDays;
export const NOTICE = ACCOUNTS.notice;
export const NEW_CAPS: [number, number] = [ACCOUNTS.newPerAddress, ACCOUNTS.newPerDay];
export const PAUSE_KEY = ACCOUNTS.pauseKey;
/** What the sheet says while accounts are paused (the KV flag), and the Worker's refusal in the same words. */
export const PAUSED = 'Accounts are paused; your work is safe on this device.';
/** ACCT2b's limits on rows, each with its reason in engine/data/accounts.json. */
export const FRESH_MS = ACCOUNTS.freshMinutes * 60_000;
export const RECORD_FLOOR = ACCOUNTS.recordFloorBytes;
export const RECORDS_MAX = ACCOUNTS.recordsMax;
export const PASSKEYS_MAX = ACCOUNTS.passkeysMax;
export const SESSIONS_MAX = ACCOUNTS.sessionsMax;
export const LOG_CAPS = { export: ACCOUNTS.exportsPerDay, refused: ACCOUNTS.refusedPerDay } as const;
