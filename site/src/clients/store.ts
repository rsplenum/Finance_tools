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
import type { Firm } from '../doc/firm';
import { withoutIds } from '../ids';

export type RecordKind = 'client' | 'project' | 'paper' | 'firm' | 'file';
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
  /** On the eligibility, the partner or director it is for, by their id in the card (SUBS2b). */
  who?: string;
  /** The tool's answers, as the tool keeps them. */
  state: unknown;
  record?: ReportRecord;
  /** The answers the project held when a version's answers were opened over them, while no paper holds them: Undo puts them back, until the next paper. */
  held?: { state: unknown; v: number };
}
export type ProjectRecord = WorkRecord<Project>;
/** A version: the answers it was made from, and what its paper said (for Compare). */
export interface Paper { project: string; tool: ToolId; no: string; v: number; date: string; state: unknown; said?: Digest }
export type PaperRecord = WorkRecord<Paper>;
/** The firm's look (SUBS6): one record for the whole workspace, under its own id; its `client` is none. */
export type FirmRecord = WorkRecord<Firm>;
/**
 * A project's latest paper as its PDF (SUBS6), made at each final download, for a client's papers in one zip: one a project,
 * under the project's own id, so the latest version replaces the last. The answers and the versions stay in the project and
 * its papers; this is only the file the lender was given.
 */
export interface PaperFile { project: string; tool: ToolId; name: string; no: string; v: number; date: string; pdf: Uint8Array }
export type FileRecord = WorkRecord<PaperFile>;

/** Where the records live: IndexedDB, or memory when the browser keeps nothing. */
export interface Backend {
  /** True when the records outlive this visit. */
  kept: boolean;
  all(kind: RecordKind): Promise<WorkRecord[]>;
  get(id: string): Promise<WorkRecord | undefined>;
  put(r: WorkRecord): Promise<void>;
  /** Reads one record and writes what `f` makes of it in one step, so no other write comes between; `f` may throw to write nothing. */
  update(id: string, f: (was: WorkRecord | undefined) => WorkRecord): Promise<WorkRecord>;
  remove(id: string): Promise<void>;
}

export function memoryBackend(): Backend {
  const m = new Map<string, WorkRecord>();
  return {
    kept: false,
    all: async (kind) => [...m.values()].filter((r) => r.kind === kind).map((r) => structuredClone(r)),
    get: async (id) => { const r = m.get(id); return r && structuredClone(r); },
    put: async (r) => { m.set(r.id, structuredClone(r)); },
    update: async (id, f) => { const was = m.get(id), r = f(was && structuredClone(was)); m.set(r.id, structuredClone(r)); return structuredClone(r); },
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
    update: (id, f) => new Promise((ok, no) => {
      const t = db.transaction(STORE, 'readwrite'), s = t.objectStore(STORE), q = s.get(id);
      let r: WorkRecord | undefined, err: unknown;
      q.onsuccess = () => { try { r = f(q.result as WorkRecord | undefined); s.put(r); } catch (e) { err = e; t.abort(); } };
      t.oncomplete = () => ok(r!);
      t.onabort = t.onerror = () => no(err ?? t.error);
    }),
    remove: async (id) => { await done(tx('readwrite').delete(id)); },
  };
}

/**
 * Each write tells who listens which records changed (SUBS7): a signed-in device keeps them in step with its account. On a
 * page where nothing listens yet, the first write of a signed-in device wakes the account's sync (loaded only then).
 */
type Wrote = (ids: string[]) => void;
const listeners = new Set<Wrote>();
export function onWrite(f: Wrote): () => void { listeners.add(f); return () => { listeners.delete(f); }; }
function wrote(ids: string[]) {
  if (listeners.size) { for (const f of listeners) f(ids); return; }
  let signedIn = false;
  try { signedIn = typeof localStorage !== 'undefined' && localStorage.getItem('arthaganit-account') === '1'; } catch { /* nothing kept */ }
  if (signedIn) void import('../account/run').then((m) => m.wake(ids)).catch(() => undefined);
}
function noticed(b: Backend): Backend {
  return {
    ...b,
    put: async (r) => { await b.put(r); wrote([r.id]); },
    update: async (id, f) => { const r = await b.update(id, f); wrote([r.id]); return r; },
    remove: async (id) => { await b.remove(id); wrote([id]); },
  };
}

let opened: Promise<Backend> | undefined, told: Promise<Backend> | undefined;
/** The store, opened once a page: IndexedDB where the browser allows it, else memory. Every write is told (`onWrite`). */
export function backend(): Promise<Backend> {
  return told ??= quietBackend().then(noticed);
}
/** The same store, its writes untold: the account's sync writes what it takes through it, so taking wakes no new sync. */
export function quietBackend(): Promise<Backend> {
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
export const useBackend = (b: Backend) => { opened = Promise.resolve(b); told = undefined; };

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
/** Removes a client with its projects, their papers and their files; gives back all it removed, for Undo. */
export async function removeClient(id: string): Promise<WorkRecord[]> {
  const b = await backend(), r = await b.get(id);
  const work = [...await b.all('project'), ...await b.all('paper'), ...await b.all('file')].filter((x) => x.client === id);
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
/** A tool's answers as kept: plain data, as its own draft keeps them, less any PAN, GSTIN, Udyam or Aadhaar number, by its key or
 * in a text (CLAUDE.md 19, D-BIZ-39 point 7, `ids.ts`). */
export const keptOf = (s: unknown) => withoutIds(JSON.parse(JSON.stringify(s ?? null)) as unknown);
/** A project kept before is no longer kept (deleted, or its client removed): a tab still open on it does not make it again. */
export class Gone extends Error {}
/** Of two records of one paper, the one with more versions: versions only ever add, so the longer holds the other. */
export const longer = (a?: ReportRecord, b?: ReportRecord) => (!a ? b : !b ? a : b.versions.length > a.versions.length ? b : a);
type Change = Partial<Project> | ((was: Project) => Partial<Project>);
/**
 * Keeps a project. A new one (no id) takes its whole body. A kept one takes only what changed, laid over the copy kept,
 * read in the same step: a stale copy (a card opened before the last paper, a tab behind another) never writes back what it
 * does not change, and the record kept is the longer of the two. `held: undefined` lets the held answers go. A project
 * whose client is gone, or kept before and gone since, is never made again (`Gone`): a tab left open writes nothing.
 */
export async function saveProject(change: Change, client: string, id?: string, now = new Date()): Promise<ProjectRecord> {
  const b = await backend(), at = now.toISOString();
  if (!id) {
    if ((await b.get(client))?.kind !== 'client') throw new Gone();
    const body = { ...(change as Project), state: keptOf((change as Project).state) }, r: ProjectRecord = { id: newId(), kind: 'project', client, updated: at, version: 1, body };
    await b.put(r);
    return r;
  }
  return (await b.update(id, (was) => {
    if (was?.kind !== 'project') throw new Gone();
    const p = was as ProjectRecord, c = typeof change === 'function' ? change(p.body) : change;
    if (!Object.keys(c).length) return p;
    const body: Project = { ...p.body, ...c, ...('state' in c ? { state: keptOf(c.state) } : {}), record: longer(p.body.record, c.record) };
    if (!body.record) delete body.record;
    if ('held' in c && !c.held) delete body.held;
    return { ...p, updated: at, version: p.version + 1, body };
  })) as ProjectRecord;
}
/** A project's papers, the first version first. */
export async function listPapers(project: string): Promise<PaperRecord[]> {
  const all = (await (await backend()).all('paper')) as PaperRecord[];
  return all.filter((r) => r.body.project === project).sort((a, b) => a.body.v - b.body.v);
}
/** A new version of a project's paper: the answers it was made from, and the project's record with it; none for a project gone. */
export async function addPaper(p: ProjectRecord, stamp: Stamp, record: ReportRecord, answers: unknown, said?: Digest, now = new Date()): Promise<ProjectRecord> {
  const state = keptOf(answers), r = await saveProject({ state, record, held: undefined }, p.client, p.id, now);
  const paper: PaperRecord = { id: newId(), kind: 'paper', client: p.client, updated: now.toISOString(), version: 1,
    body: { project: p.id, tool: p.body.tool, no: stamp.no, v: stamp.version, date: stamp.date, state, ...(said ? { said } : {}) } };
  await (await backend()).put(paper);
  return r;
}
/** Removes a project, its papers and its file; gives back all it removed, for Undo. */
export async function removeProject(id: string): Promise<WorkRecord[]> {
  const b = await backend(), r = await b.get(id), f = await b.get(fileId(id)), papers: WorkRecord[] = [...await listPapers(id), ...(f ? [f] : [])];
  for (const x of [...papers, ...(r ? [r] : [])]) await b.remove(x.id);
  return [...(r ? [r] : []), ...papers];
}
/** A copy of a project's answers as a new project, under a new name: its first paper is version 1 of a new number. */
export async function copyProject(p: ProjectRecord, name: string, now = new Date()): Promise<ProjectRecord> {
  const kept = (await getProject(p.id)) ?? p;
  return saveProject({ tool: kept.body.tool, name, state: structuredClone(kept.body.state) }, p.client, undefined, now);
}

/* ---------- The firm's look, and each project's latest PDF (SUBS6) ---------- */

const FIRM = 'firm';
export async function getFirm(): Promise<FirmRecord | undefined> {
  const r = await (await backend()).get(FIRM);
  return r?.kind === 'firm' ? (r as FirmRecord) : undefined;
}
/** Keeps the firm's look, one record, up a version at each change. */
export async function saveFirm(body: Firm, now = new Date()): Promise<FirmRecord> {
  return (await (await backend()).update(FIRM, (was) => ({ id: FIRM, kind: 'firm', client: '', updated: now.toISOString(), version: (was?.version ?? 0) + 1, body }))) as FirmRecord;
}
/** The firm's look taken off every paper; gives it back, for Undo. */
export async function removeFirm(): Promise<FirmRecord | undefined> {
  const b = await backend(), r = await getFirm();
  if (r) await b.remove(FIRM);
  return r;
}

const fileId = (project: string) => `file:${project}`;
/** Keeps a project's latest paper as its PDF; none for a project gone (deleted, or its client removed). */
export async function putFile(body: PaperFile, now = new Date()): Promise<FileRecord | undefined> {
  const b = await backend(), p = await b.get(body.project);
  if (p?.kind !== 'project') return undefined;
  const r: FileRecord = { id: fileId(body.project), kind: 'file', client: p.client, updated: now.toISOString(), version: ((await b.get(fileId(body.project)))?.version ?? 0) + 1, body };
  await b.put(r);
  return r;
}
/** A client's papers as files, one a project, the latest made first. */
export async function listFiles(client: string): Promise<FileRecord[]> {
  const all = (await (await backend()).all('file')) as FileRecord[];
  return all.filter((r) => r.client === client).sort((a, b) => b.updated.localeCompare(a.updated));
}
