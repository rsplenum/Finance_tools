/**
 * The workspace store (SUBS2): the clients, kept on this device in IndexedDB, as records shaped for a sync to come
 * (id, kind, client, updated, version, body), so a later row can carry them to an account without reshaping them.
 * Nothing leaves the device: no server holds a client (docs/rows/SUBS1.md). Where the browser keeps nothing (storage
 * blocked, a private window that refuses IndexedDB) the store holds the clients in memory for this visit and says so.
 */
import type { Client } from './client';

export type RecordKind = 'client';
export interface WorkRecord<B = unknown> {
  id: string;
  kind: RecordKind;
  /** The client a record belongs to: a client's own record names itself. */
  client: string;
  /** When it last changed, ISO. */
  updated: string;
  /** Up by one at each change, for a sync to tell which copy is newer. */
  version: number;
  body: B;
}
export type ClientRecord = WorkRecord<Client>;

/** Where the records live: IndexedDB, or memory when the browser keeps nothing. */
export interface Backend {
  /** True when the records outlive this visit. */
  kept: boolean;
  all(kind: RecordKind): Promise<WorkRecord[]>;
  get(id: string): Promise<WorkRecord | undefined>;
  put(r: WorkRecord): Promise<void>;
  remove(id: string): Promise<void>;
}

export function memoryBackend(): Backend {
  const m = new Map<string, WorkRecord>();
  return {
    kept: false,
    all: async (kind) => [...m.values()].filter((r) => r.kind === kind).map((r) => structuredClone(r)),
    get: async (id) => { const r = m.get(id); return r && structuredClone(r); },
    put: async (r) => { m.set(r.id, structuredClone(r)); },
    remove: async (id) => { m.delete(id); },
  };
}

const DB = 'workspace', STORE = 'records';
const done = <T>(q: IDBRequest<T>) => new Promise<T>((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });

function idbBackend(db: IDBDatabase): Backend {
  const tx = (mode: IDBTransactionMode) => db.transaction(STORE, mode).objectStore(STORE);
  return {
    kept: true,
    all: (kind) => done(tx('readonly').index('kind').getAll(kind)) as Promise<WorkRecord[]>,
    get: (id) => done(tx('readonly').get(id)) as Promise<WorkRecord | undefined>,
    put: async (r) => { await done(tx('readwrite').put(r)); },
    remove: async (id) => { await done(tx('readwrite').delete(id)); },
  };
}

let opened: Promise<Backend> | undefined;
/** The store, opened once a page: IndexedDB where the browser allows it, else memory. */
export function backend(): Promise<Backend> {
  return opened ??= (async () => {
    try {
      if (typeof indexedDB === 'undefined') return memoryBackend();
      const q = indexedDB.open(DB, 1);
      q.onupgradeneeded = () => {
        const s = q.result.createObjectStore(STORE, { keyPath: 'id' });
        s.createIndex('kind', 'kind');
        s.createIndex('client', 'client');
      };
      return idbBackend(await done(q));
    } catch {
      return memoryBackend();
    }
  })();
}
/** For tests: a store of one's own. */
export const useBackend = (b: Backend) => { opened = Promise.resolve(b); };

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);

/** The clients, the last changed first. */
export async function listClients(): Promise<ClientRecord[]> {
  const all = (await (await backend()).all('client')) as ClientRecord[];
  return all.sort((a, b) => b.updated.localeCompare(a.updated) || a.body.name.localeCompare(b.body.name));
}
export async function getClient(id: string): Promise<ClientRecord | undefined> {
  const r = await (await backend()).get(id);
  return r?.kind === 'client' ? (r as ClientRecord) : undefined;
}
/** Keep a client: a new one gets an id; a kept one goes up a version. */
export async function saveClient(body: Client, id?: string, now = new Date()): Promise<ClientRecord> {
  const b = await backend(), was = id ? await b.get(id) : undefined, key = id ?? newId();
  const r: ClientRecord = { id: key, kind: 'client', client: key, updated: now.toISOString(), version: (was?.version ?? 0) + 1, body };
  await b.put(r);
  return r;
}
export async function removeClient(id: string): Promise<void> {
  await (await backend()).remove(id);
}
/** A removed client put back as it was, for Undo. */
export async function restoreClient(r: ClientRecord): Promise<void> {
  await (await backend()).put(r);
}
