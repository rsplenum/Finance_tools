/**
 * The workspace store (SUBS2): the clients, kept on this device in IndexedDB, as records shaped for a sync to come
 * (id, kind, client, updated, version, body), so a later row can carry them to an account without reshaping them.
 * Nothing leaves the device: no server holds a client (docs/rows/SUBS1.md). Where the browser keeps nothing (storage
 * blocked, a private window that refuses IndexedDB) the store holds the clients in memory for this visit and says so.
 * SUBS3 adds a client's projects (a tool's answers for that client, kept as they change) and each project's papers
 * (the answers each version of its paper was made from, never changed again).
 */
import type { ReportRecord, Stamp } from '../../../engine/report-record';
import type { ToolId } from './books';
import type { Client } from './client';
import type { Digest } from '../doc/digest';

export type RecordKind = 'client' | 'project' | 'paper';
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
/** A tool's work for a client (SUBS3): its answers as they now stand, and its paper's number and versions once it has one. */
export interface Project {
  tool: ToolId;
  name: string;
  /** The tool's answers, as the tool keeps them. */
  state: unknown;
  record?: ReportRecord;
}
export type ProjectRecord = WorkRecord<Project>;
/** One version of a project's paper: the answers it was made from. Kept as it was; restoring one copies it back. */
/** A version: the answers it was made from, and what its paper said (for Compare). */
export interface Paper { project: string; tool: ToolId; no: string; v: number; date: string; state: unknown; said?: Digest }
export type PaperRecord = WorkRecord<Paper>;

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
/** Removes a client with its projects and their papers; gives back all it removed, for Undo. */
export async function removeClient(id: string): Promise<WorkRecord[]> {
  const b = await backend(), r = await b.get(id);
  const work = [...await b.all('project'), ...await b.all('paper')].filter((x) => x.client === id);
  for (const x of [...work, ...(r ? [r] : [])]) await b.remove(x.id);
  return [...(r ? [r] : []), ...work];
}
/** A removed client put back as it was, for Undo. */
export async function restoreClient(r: ClientRecord): Promise<void> {
  await (await backend()).put(r);
}
/** Records removed put back as they were, for Undo. */
export async function restoreRecords(rs: WorkRecord[]): Promise<void> {
  const b = await backend();
  for (const r of rs) await b.put(r);
}

/* ---------- Projects and their papers (SUBS3) ---------- */

/** A client's projects, or every project, the last changed first. */
export async function listProjects(client?: string): Promise<ProjectRecord[]> {
  const all = (await (await backend()).all('project')) as ProjectRecord[];
  return all.filter((r) => !client || r.client === client).sort((a, b) => b.updated.localeCompare(a.updated));
}
export async function getProject(id: string): Promise<ProjectRecord | undefined> {
  const r = await (await backend()).get(id);
  return r?.kind === 'project' ? (r as ProjectRecord) : undefined;
}
/** Keep a project's answers: a new one gets an id; a kept one goes up a version. */
export async function saveProject(body: Project, client: string, id?: string, now = new Date()): Promise<ProjectRecord> {
  const b = await backend(), was = id ? await b.get(id) : undefined, key = id ?? newId();
  const r: ProjectRecord = { id: key, kind: 'project', client, updated: now.toISOString(), version: (was?.version ?? 0) + 1, body };
  await b.put(r);
  return r;
}
/** A project's papers, the first version first. */
export async function listPapers(project: string): Promise<PaperRecord[]> {
  const all = (await (await backend()).all('paper')) as PaperRecord[];
  return all.filter((r) => r.body.project === project).sort((a, b) => a.body.v - b.body.v);
}
/** A new version of a project's paper: the answers it was made from, and the project's record with it. */
export async function addPaper(p: ProjectRecord, stamp: Stamp, record: ReportRecord, state: unknown, said?: Digest, now = new Date()): Promise<ProjectRecord> {
  const b = await backend();
  const paper: PaperRecord = { id: newId(), kind: 'paper', client: p.client, updated: now.toISOString(), version: 1,
    body: { project: p.id, tool: p.body.tool, no: stamp.no, v: stamp.version, date: stamp.date, state, ...(said ? { said } : {}) } };
  await b.put(paper);
  return saveProject({ ...p.body, state, record }, p.client, p.id, now);
}
/** Removes a project and its papers; gives back all it removed, for Undo. */
export async function removeProject(id: string): Promise<WorkRecord[]> {
  const b = await backend(), r = await b.get(id), papers = await listPapers(id);
  for (const x of [...papers, ...(r ? [r] : [])]) await b.remove(x.id);
  return [...(r ? [r] : []), ...papers];
}
/** A copy of a project's answers as a new project, under a new name: its first paper is version 1 of a new number. */
export async function copyProject(p: ProjectRecord, name: string, now = new Date()): Promise<ProjectRecord> {
  return saveProject({ tool: p.body.tool, name, state: structuredClone(p.body.state) }, p.client, undefined, now);
}
