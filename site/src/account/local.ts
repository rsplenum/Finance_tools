/**
 * What this device keeps of its account (SUBS7), apart from the workspace: the account's id, this device's session
 * (its token and its id), the workspace key, how far it has kept in step (`seq`), and for each record the copy it last
 * sent or took (`synced`), so it can tell what changed here since. In IndexedDB `account`, or memory where the browser
 * keeps nothing. A flag in localStorage lets any page tell, without opening a database, that this device is signed in.
 */
export interface Synced { sid: string; seq: number; version: number; updated: string; gone?: true }
export interface Me {
  account: string;
  token: string;
  device: string;
  /** The workspace key, as it is: the workspace on this device is not sealed, so neither is its key. */
  key: Uint8Array;
  seq: number;
  synced: Record<string, Synced>;
  /** When it last kept in step, ISO; and the account's bytes against its ceiling then. */
  at?: string;
  bytes?: number;
  cap?: number;
}
/** `owner`: the account this device's workspace was last signed in to, kept after signing out (ACCT2: never mixed unasked). */
export interface MeStore { read(): Promise<Me | undefined>; write(m: Me | undefined): Promise<void>; owner(): Promise<string | undefined> }

const FLAG = 'arthaganit-account';
export function flagged(): boolean {
  try { return localStorage.getItem(FLAG) === '1'; } catch { return false; }
}
function flag(on: boolean) {
  try { if (on) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch { /* nothing kept: the flag only saves a look */ }
}

export function memoryMe(): MeStore {
  let m: Me | undefined, owner: string | undefined;
  return { read: async () => m && structuredClone(m), write: async (x) => { m = x && structuredClone(x); if (x) owner = x.account; }, owner: async () => owner };
}

const DB = 'account', STORE = 'kv', KEY = 'me', OWNER = 'owner';
const done = <T>(q: IDBRequest<T>) => new Promise<T>((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
let opened: Promise<MeStore> | undefined;
/** This device's account store, opened once a page. */
export function meStore(): Promise<MeStore> {
  return opened ??= (async () => {
    try {
      if (typeof indexedDB === 'undefined') return memoryMe();
      const q = indexedDB.open(DB, 1);
      q.onupgradeneeded = () => { q.result.createObjectStore(STORE); };
      const db = await done(q), tx = (mode: IDBTransactionMode) => db.transaction(STORE, mode).objectStore(STORE);
      return {
        read: async () => (await done(tx('readonly').get(KEY))) as Me | undefined,
        write: async (m) => {
          if (m) { await done(tx('readwrite').put(m, KEY)); await done(tx('readwrite').put(m.account, OWNER)); } else await done(tx('readwrite').delete(KEY));
          flag(!!m);
        },
        owner: async () => (await done(tx('readonly').get(OWNER))) as string | undefined,
      };
    } catch { return memoryMe(); }
  })();
}
/** For tests: an account store of one's own. */
export const useMeStore = (s: MeStore) => { opened = Promise.resolve(s); };
