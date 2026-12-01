/**
 * The account's sync in a page (SUBS7): one round at a time, soon after a write (the store's notice, `onWrite`), on
 * opening, on coming back to the tab and on coming back online. It says how it stands (`account:sync`) and, when it
 * took a change, that the workspace changed (`workspace:changed`), so a page reads its list again. A device signed out
 * elsewhere (or its account deleted) is signed out here too; its workspace stays.
 */
import { accountsOpen } from '../../../engine/account';
import { onWrite, quietBackend } from '../clients/store';
import { AccountError, post } from './api';
import { meStore } from './local';
import { syncNow, type Round } from './sync';

export interface SyncState { state: 'out' | 'syncing' | 'done' | 'offline' | 'error'; at?: string; round?: Round }
let now: SyncState = { state: 'out' };
const tell = (s: SyncState) => { now = s; dispatchEvent(new CustomEvent<SyncState>('account:sync', { detail: s })); };
export const syncState = () => now;

let started = false, timer: ReturnType<typeof setTimeout> | undefined, running = false, again = false, whole = false;
let pending = new Set<string>();

/** Asks for a round: soon for records just written, at once for the whole workspace. */
export function wake(ids?: string[]): void {
  if (typeof window === 'undefined' || !accountsOpen(location.hostname)) return;
  if (!started) {
    started = true; whole = true;
    onWrite((xs) => wake(xs));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
    addEventListener('online', () => wake());
  }
  if (ids) for (const id of ids) pending.add(id); else whole = true;
  clearTimeout(timer);
  timer = setTimeout(go, ids && !whole ? 1500 : 0);
}

async function go(): Promise<void> {
  if (running) { again = true; return; }
  running = true;
  const ids = whole ? undefined : [...pending];
  pending = new Set(); whole = false;
  const me = await meStore();
  try {
    if (!(await me.read())) { tell({ state: 'out' }); return; }
    tell({ ...now, state: 'syncing' });
    const round = await syncNow({ records: await quietBackend(), post, me }, ids);
    tell({ state: 'done', at: new Date().toISOString(), round });
    if (round.changed) dispatchEvent(new Event('workspace:changed'));
  } catch (e) {
    if (e instanceof AccountError && e.status === 401) { await me.write(undefined); tell({ state: 'out' }); }
    else {
      if (ids) for (const id of ids) pending.add(id); else whole = true;
      tell({ ...now, state: e instanceof AccountError && e.status === 0 ? 'offline' : 'error' });
    }
  } finally {
    running = false;
    if (again) { again = false; void go(); }
  }
}
