/**
 * A tool for a client (SUBS2): the one part every tool takes to fill its answers from a client typed once. A quiet
 * "For a client" beside the tool's other ways in opens a sheet of the clients; a tap lays the client's facts and books
 * over the answers (the tool's own `map-<tool>.ts`, loaded only then) and a band stays at the top: "For: <name>", what came over, Change, Undo, and, on the CMA
 * and the projections, "Keep these books in <name>'s card" when the tool holds books the card does not. A link from the
 * client book (`/<tool>/?for=<id>`) does the same on opening, once: the pick is remembered for the visit, so a reload
 * keeps the band and never fills again over what was typed since. The figures are worked by the engine each time from
 * what the tool then holds (CLAUDE.md 12).
 *
 * Projects (SUBS3): while a tool is for a client, its answers are kept under that client as a project, from the first
 * change, and each final paper downloaded is a version of it (`active.ts`, `site/src/record.ts`). Picking the client again,
 * here or from its card, carries on its latest project in this tool; "New from the card" starts another. A link from the
 * card can open a project (`&project=<id>`) or put back one version's answers (`&v=<n>`): the versions stay as they were,
 * and the answers it held that no paper holds are kept aside until the next paper, for Undo. Each keep writes only the
 * answers, over the project as kept (`saveProject`): a name changed on the card or a version another tab made stays.
 *
 * A person (SUBS2b): on the eligibility, a firm's or a company's case is for one of its partners or directors (`&who=<id>`,
 * or a tap on their name in the sheet); their projects are theirs, so one person's case never carries on as another's.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ReportRecord } from '../../../engine/report-record';
import { BAND_BUTTON, Band, ROW_PILL } from '../LoadExample';
import { BUTTON, INPUT, LINK, LINK_BUTTON, keepYears, type Held } from '../fields';
import { READY } from '../site';
import { over } from '../worked/kept';
import { Sheet } from '../worked/Sheet';
import { setActive, type Active } from './active';
import type { Client, YearBooks } from './client';
import { ROLE, addsBooks, brought, withBooks, type ToolId } from './books';
import { Gone, addPaper, putFile, getClient, getProject, keptOf as plain, listClients, listPapers, listProjects, merged, saveClient, saveProject, type ClientRecord, type ProjectRecord } from './store';

const KEY = (tool: ToolId) => `for:${tool}`;
const PROJECT = (tool: ToolId) => `project:${tool}`;
const WHO = (tool: ToolId) => `who:${tool}`;
const read = (k: string) => { try { return sessionStorage.getItem(k) ?? undefined; } catch { return undefined; } };
const write = (k: string, v?: string) => { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch { /* kept for this view only */ } };
const HREF: Record<ToolId, string> = { dscr: '/dscr/', report: '/project-report/', cma: '/cma/', projections: '/projections/', eligibility: '/eligibility/' };
/** The tool's short name, as the site's list of tools gives it. */
export const toolName = (tool: ToolId) => READY.find((t) => t.href === HREF[tool])?.short ?? tool;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** The first name "<tool> <n>" the client's projects in this tool do not hold; on the eligibility, "for <person>" after it. */
export function nameFor(tool: ToolId, taken: string[], person?: string) {
  const at = (n: number) => `${toolName(tool)} ${n}${person ? ` for ${person}` : ''}`;
  let n = 1;
  while (taken.includes(at(n))) n++;
  return at(n);
}
/** The work the tool holds for its client: the project its answers keep to, none until the first change or paper. */
interface Slot { client: ClientRecord; who?: string; p?: ProjectRecord; record?: ReportRecord }
/** A tool's map from a client; `gave`, where the map can clear answers typed before, says which (the eligibility's `gaveWay`). */
export type Lay<S> = ((c: Client, s: S, who?: string) => S) & { gave?: (c: Client, s: S, who?: string) => string | undefined };
/** The partners or directors a client's case can be for, on the eligibility: each with a name. */
export const peopleIn = (c: Client) => (ROLE[c.borrower] ? (c.people ?? []).filter((p) => p.name.trim()) : []);

export interface ClientFor {
  tool: ToolId;
  /** The client picked, while there is one. */
  client?: ClientRecord;
  /** Every client, the last changed first; undefined while the store opens. */
  clients?: ClientRecord[];
  pick: (r?: ClientRecord, who?: string) => void;
  /** On the eligibility, the partner or director the case is for, by their id in the card. */
  who?: string;
  /** A new project for the same client, from its card. */
  fresh: () => void;
  /** The project the answers keep to, once there is one, and this tool's projects for every client, the last changed first. */
  project?: ProjectRecord;
  projects: ProjectRecord[];
  /** The answers came from a project kept (not from the card), and the version put back, until an answer changes. */
  opened: boolean;
  at?: number;
  /** The answers as they were before the last fill, while it can be undone, or the answers held when a version was put back. */
  undoable: boolean;
  undo: () => void;
  /** After a fill from the card, what it cleared among the answers typed before, said beside what came over. */
  gave?: string;
  /** The books the tool holds that the card does not, on the CMA and the projections. */
  newBooks?: Record<string, YearBooks>;
  keepBooks: () => void;
  kept: boolean;
  /** The tool's map could not load (no network): nothing was filled, and the tool is as it was. */
  failed: boolean;
  /** The client or the project was deleted on another page: the answers stay in the tool, kept for no client. */
  lost: boolean;
  /** What the tool takes, as the engine finds the books (`told.ts`), once it has loaded; the light line until then. */
  told?: (c: Client, tool: ToolId, who?: string) => string;
  sheet: boolean;
  setSheet: (open: boolean) => void;
}

/**
 * `set` is the tool's own setter (never the worked example's), `load` brings the map that lays a client over its state
 * (a chunk of its own, fetched only when a client is picked, so the band adds little to the page), and `blank` is the
 * state a different client's case starts from, so one client's loan never rides into another's; a project's answers are
 * laid over it, so answers kept before a tool grew a field still open. `books` reads the tool's books, on the tools that hold them.
 */
export function useClientFor<S>(tool: ToolId, s: S, set: (f: (p: S) => S) => void, load: () => Promise<Lay<S>>, blank: () => S,
  books?: (s: S) => Record<string, YearBooks>, held?: Held): ClientFor {
  const [clients, setClients] = useState<ClientRecord[]>();
  const [client, setClient] = useState<ClientRecord>();
  const [who, setWho] = useState<string>();
  const [project, setProject] = useState<ProjectRecord>();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [at, setAt] = useState<number>();
  const [opened, setOpened] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [kept, setKept] = useState(false);
  const before = useRef<{ s: S; client?: ClientRecord; slot?: Slot; gave?: string }>();
  const [undoable, setUndoable] = useState(false);
  const [failed, setFailed] = useState(false);
  const [lost, setLost] = useState(false);
  const [told, setTold] = useState<(c: Client, tool: ToolId, who?: string) => string>();
  const slot = useRef<Slot>(), sNow = useRef(s), base = useRef<S>(), all = useRef<ProjectRecord[]>([]);
  sNow.current = s;
  // One write at a time, in order, so a project is made once however fast the answers change.
  const queue = useRef(Promise.resolve()), timer = useRef<ReturnType<typeof setTimeout>>(), dirty = useRef(false);
  const run = (f: () => Promise<void>) => (queue.current = queue.current.then(f).catch(() => { /* not kept: the tool's own draft still holds the answers */ }));
  const shown = (p: ProjectRecord) => { all.current = [p, ...all.current.filter((x) => x.id !== p.id)]; setProjects(all.current); };
  const landed = (sl: Slot, p: ProjectRecord) => { sl.p = p; sl.record = merged(sl.record, p.body.record); shown(p); if (slot.current === sl) { setProject(p); write(PROJECT(tool), p.id); } };
  /** Its client or project deleted elsewhere: nothing is made again, and the tool is for no client. */
  const gone = (sl: Slot, e: unknown) => {
    if (!(e instanceof Gone)) throw e;
    all.current = all.current.filter((x) => x.id !== sl.p?.id); setProjects(all.current);
    if (slot.current === sl) { hold(undefined); setUndoable(false); before.current = undefined; setLost(true); }
  };
  const save = (sl: Slot, f: () => Promise<ProjectRecord> | undefined) => run(async () => { try { const p = await f(); if (p) landed(sl, p); } catch (e) { gone(sl, e); } });
  /** Keeps a change not yet kept (or, at a paper, the answers as they are) in the slot's project, made at the first keep. */
  const keepNow = (sl = slot.current, st: unknown = sNow.current, paper = false) => {
    clearTimeout(timer.current);
    if (!sl || (!dirty.current && !paper)) return;
    dirty.current = false;
    const state = plain(st);
    save(sl, () => {
      const rec = sl.record ? { record: sl.record } : {};
      if (sl.p) return saveProject({ state, ...rec }, sl.client.id, sl.p.id);
      const person = sl.who ? sl.client.body.people?.find((x) => x.id === sl.who)?.name.trim() : undefined;
      return saveProject({ tool, name: nameFor(tool, all.current.filter((x) => x.client === sl.client.id).map((x) => x.body.name), person), ...(sl.who ? { who: sl.who } : {}), state, ...rec }, sl.client.id);
    });
  };
  // The paper's record is the project's while the tool is for a client (record.ts reads it at download).
  const act = useMemo<Active>(() => ({
    get project() { return slot.current?.p?.id; },
    get record() { return slot.current?.record; },
    set record(r) { if (slot.current) slot.current.record = r; },
    kept: (stamp, record, said) => {
      const sl = slot.current, st = sNow.current;
      if (!sl) return;
      keepNow(sl, st, true);
      save(sl, () => sl.p && addPaper(sl.p, stamp, record, plain(st), said));
    },
    // After the paper's own keep, in the same queue, so a project made at this first paper is there to hold its file.
    filed: (d, stamp) => {
      const sl = slot.current;
      if (!sl) return;
      run(async () => {
        if (!sl.p) return;
        const { pdfOf } = await import('../doc/pdf'), made = new Date();
        await putFile({ project: sl.p.id, tool, name: sl.p.body.name, no: stamp.no, v: stamp.version, date: stamp.date, pdf: pdfOf(d, made) }, made);
      });
    },
  }), []);
  useEffect(() => { setActive(tool, client ? act : undefined); }, [client]);
  useEffect(() => () => { clearTimeout(timer.current); setActive(tool); }, []);
  // Answers brought back by Carry on (MODE2) are the answers as opened, not a change to keep in the client's project.
  useEffect(() => { if (held?.went) base.current = sNow.current; }, [held?.went]);
  // A changed answer is kept in the project a moment later; the answers as opened or filled are not a change.
  useEffect(() => {
    const sl = slot.current;
    if (!sl || s === base.current) return;
    setAt(undefined);
    clearTimeout(timer.current);
    dirty.current = true;
    timer.current = setTimeout(() => keepNow(sl), 600);
  }, [s]);
  useEffect(() => { if (client && !told) import('./told').then((m) => setTold(() => m.told)).catch(() => { /* the light line stays */ }); }, [client]);
  const hold = (sl?: Slot) => { setOpened(false); if (sl) setLost(false); slot.current = sl; write(KEY(tool), sl?.client.id); write(PROJECT(tool), sl?.p?.id); write(WHO(tool), sl?.who); setClient(sl?.client); setWho(sl?.who); setProject(sl?.p); setAt(undefined); };
  /** Fills the tool from the card; when its map cannot load, puts the pick back as it was and says so. */
  const fill = async (r: ClientRecord, was: Slot | undefined, fresh: boolean, who?: string) => {
    let map: Lay<S>;
    try { map = await load(); } catch { hold(was); setFailed(true); return; }
    setFailed(false);
    held?.go(); // a draft waiting on its card comes back first, so the client lays over it and Undo gives it back (MODE2)
    set((p) => {
      const from = fresh || (was && (was.client.id !== r.id || was.who !== who)) ? blank() : p, n = map(r.body, from, who);
      before.current = { s: p, client: was?.client, slot: was, gave: map.gave?.(r.body, from, who) }; base.current = n; return n;
    });
    setUndoable(true);
  };
  /**
   * Opens a project's answers as kept, or one version's; the versions stay as they were. The answers the project held that
   * no paper holds are kept aside (`held`) before a change is kept over them, so Undo can put them back.
   */
  const open = async (r: ClientRecord, p0: ProjectRecord, v?: number) => {
    const p = (await getProject(p0.id).catch(() => undefined)) ?? p0;
    const papers = v ? await listPapers(p.id).catch(() => []) : [], paper = papers.find((x) => x.body.v === v);
    const was = slot.current;
    keepNow();
    held?.go(); // as in fill: the waiting draft is what Undo gives back, never dropped unseen
    const sl: Slot = { client: r, who: p.body.who, p, record: p.body.record };
    hold(sl);
    setOpened(true); if (paper) setAt(v);
    set((prev) => { before.current = { s: prev, client: was?.client, slot: was }; const n = over(blank(), paper?.body.state ?? p.body.state) as S; base.current = n; return n; });
    setUndoable(true);
    if (paper) save(sl, () => saveProject((k) => (k.held || papers.some((x) => same(x.body.state, k.state)) ? {} : { held: { state: k.state, v: paper.body.v } }), r.id, p.id));
  };
  /** A client picked: its latest project in this tool carried on, else a new one filled from its card. */
  const start = (r: ClientRecord, fresh = false, who?: string) => {
    const was = slot.current, latest = fresh ? undefined : all.current.find((x) => x.client === r.id && x.body.who === who);
    if (latest) return void open(r, latest);
    keepNow();
    hold({ client: r, who });
    fill(r, was, fresh, who);
  };
  // After the tool's kept answers are back (its own mount effect runs first; the store answers later still).
  useEffect(() => {
    let live = true;
    (async () => {
      const [cs, ps] = await Promise.all([listClients().catch(() => [] as ClientRecord[]), listProjects().catch(() => [] as ProjectRecord[])]);
      if (!live) return;
      setClients(cs);
      all.current = ps.filter((p) => p.body.tool === tool); setProjects(all.current);
      const url = new URL(location.href), asked = url.searchParams.get('for') ?? undefined;
      if (asked) {
        const pid = url.searchParams.get('project'), v = Number(url.searchParams.get('v')) || undefined, fresh = url.searchParams.has('new'), person = url.searchParams.get('who') ?? undefined;
        for (const k of ['for', 'project', 'v', 'new', 'who']) url.searchParams.delete(k);
        history.replaceState(history.state, '', url.pathname + url.search + url.hash);
        const r = cs.find((x) => x.id === asked) ?? (await getClient(asked));
        if (!r || !live) return;
        const id = read(KEY(tool)), wasClient = cs.find((x) => x.id === id), wasP = all.current.find((x) => x.id === read(PROJECT(tool)));
        slot.current = wasClient ? { client: wasClient, who: wasP?.body.who ?? read(WHO(tool)), p: wasP, record: wasP?.body.record } : undefined;
        const p = pid ? all.current.find((x) => x.id === pid) ?? (await getProject(pid)) : undefined;
        if (p && p.client === r.id && p.body.tool === tool) await open(r, p, v); else start(r, fresh, person);
        return;
      }
      const id = read(KEY(tool)), r = id ? cs.find((x) => x.id === id) : undefined;
      if (!r) { if (id) write(KEY(tool)); return; }
      const p = all.current.find((x) => x.id === read(PROJECT(tool)) && x.client === r.id);
      base.current = sNow.current;
      hold({ client: r, who: p ? p.body.who : read(WHO(tool)), p, record: p?.body.record });
    })();
    return () => { live = false; };
  }, []);
  const pick = (r?: ClientRecord, person?: string) => {
    setSheet(false); setKept(false); setFailed(false);
    if (!r) { keepNow(); hold(undefined); setUndoable(false); return; }
    start(r, false, person);
  };
  const fresh = () => { if (client) { setSheet(false); setKept(false); start(client, true, who); } };
  const undo = () => {
    const sl = slot.current, held = sl?.p?.body.held, b = before.current;
    clearTimeout(timer.current); dirty.current = false;
    if (sl?.p && held) {
      // The answers held when a version was put back, on the page and in the project again.
      const id = sl.p.id, n = over(blank(), held.state) as S;
      base.current = n; set(() => n); setAt(undefined); setUndoable(false); before.current = undefined;
      save(sl, () => saveProject({ state: held.state, held: undefined }, sl.client.id, id));
      return;
    }
    if (!b) return;
    hold(b.slot); base.current = b.s; set(() => b.s); setUndoable(false);
    // A change kept over the answers put back is undone in the project too.
    if (b.slot?.p) { dirty.current = true; keepNow(b.slot, b.s); }
  };
  const newBooks = useMemo(() => {
    if (!client || !books) return undefined;
    const b = books(s);
    return addsBooks(client.body, b) ? b : undefined;
  }, [client, s]);
  const keepBooks = async () => {
    if (!client || !newBooks) return;
    const r = await saveClient(withBooks(client.body, newBooks), client.id);
    if (slot.current?.client.id === r.id) slot.current.client = r;
    setClient(r); setClients((cs) => [r, ...(cs ?? []).filter((x) => x.id !== r.id)]); setKept(true);
  };
  return { tool, client, who, clients, pick, fresh, project, projects, opened, at, undoable: undoable || !!project?.body.held, undo, gave: undoable && !opened ? before.current?.gave : undefined, newBooks, keepBooks, kept, failed, lost, told, sheet, setSheet };
}

/** Beside the tool's other ways in: "For a client", once there is one. */
/**
 * "Client" in a tool's first row (UX-60, RESET1): shown once the reader is signed in and has clients kept, whether or not
 * the tool is for one now, so the row never changes shape. A tap opens the clients; while the tool is for a client, the
 * band's sheet is the one that opens. `before` runs ahead of a pick (the row takes a sample off), so a client never fills
 * the reader's case behind a sample still on screen.
 */
export function ClientButton({ f, before }: { f: ClientFor; before?: () => void }) {
  if (!f.clients?.length) return null;
  const g: ClientFor = before ? { ...f, pick: (r, who) => { before(); f.pick(r, who); } } : f;
  return <>
    {f.failed && !f.client && <Failed />}
    <button type="button" data-testid="client-pick" class={ROW_PILL} onClick={() => f.setSheet(true)}>Client</button>
    {f.sheet && !f.client && <ClientSheet f={g} />}
  </>;
}

/** At the top while the tool is for a client: who, what came over, and the ways back; once the client is deleted elsewhere, a line saying so. */
export function ClientBand({ f }: { f: ClientFor }) {
  const c = f.client;
  if (!c) return f.lost ? <p role="status" data-testid="client-lost" class="mb-4 text-sm text-ink-muted">That client's work was deleted on another page: these answers stay here, for no client.</p> : null;
  const line = (f.told ?? brought)(c.body, f.tool, f.who), p = f.project, n = p?.body.record?.versions.length ?? 0;
  const person = f.who ? c.body.people?.find((x) => x.id === f.who)?.name.trim() : undefined;
  const what = !f.opened ? keepYears(f.undoable ? `Filled from the card: ${lower(line)}${f.gave ? ` ${f.gave}` : ''}` : line)
    : f.at ? `Version ${f.at}'s answers put back; the versions made stay as they were.` : 'Carried on from where it was kept.';
  return <Band testid="client-band" label="For a client" tone="plain">
    <div class="min-w-0">
      <p class="text-base font-semibold [overflow-wrap:anywhere]">For: {c.body.name}{c.body.example ? ' (sample)' : ''}{person ? ` · ${person}` : ''}</p>
      <p class="text-sm text-ink-muted" data-testid="client-brought">{what}</p>
      {p && <p class="text-sm text-ink-muted [overflow-wrap:anywhere]" data-testid="client-project">Kept in the card as {p.body.name}{n ? `, ${n} version${n > 1 ? 's' : ''} so far` : ''}.</p>}
      {p?.body.held && <p class="text-sm text-ink-muted" data-testid="client-held">The answers you had before version {p.body.held.v} was put back are kept until the next download: Undo puts them back.</p>}
    </div>
    <div class="flex flex-wrap items-center gap-x-3">
      {f.newBooks && <button type="button" data-testid="client-keep-books" class={BUTTON} onClick={f.keepBooks}>Keep these books in the card</button>}
      {f.kept && !f.newBooks && <p role="status" class="text-sm text-ink">Kept in the card.</p>}
      {f.undoable && <button type="button" data-testid="client-undo" class={BAND_BUTTON} onClick={f.undo}>Undo</button>}
      {p && <button type="button" data-testid="client-new" class={BAND_BUTTON} onClick={f.fresh}>New from the card</button>}
      <button type="button" data-testid="client-change" class={BAND_BUTTON} onClick={() => f.setSheet(true)}>Change</button>
    </div>
    {f.failed && <Failed />}
    {f.sheet && <ClientSheet f={f} />}
  </Band>;
}
const Failed = () => <p role="status" data-testid="client-failed" class="basis-full text-sm text-bad">The client could not be opened here: check the connection and try again. Nothing was changed.</p>;
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** The clients to pick from: a search from ten, the last changed first. */
function ClientSheet({ f }: { f: ClientFor }) {
  const [q, setQ] = useState(''), all = f.clients ?? [];
  const shown = q.trim() ? all.filter((r) => `${r.body.name} ${r.body.trade} ${r.body.place}`.toLowerCase().includes(q.trim().toLowerCase())) : all;
  return <Sheet title="Choose a client" testid="client-sheet" onClose={() => f.setSheet(false)}>
    {all.length > 10 && <label class="mb-3 block"><span class="sr-only">Find a client</span>
      <input type="search" data-testid="client-find" class={INPUT} placeholder="Find a client" value={q} onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)} /></label>}
    <ul class="max-h-[50vh] divide-y divide-line overflow-y-auto" data-testid="client-list">
      {shown.map((r) => { const latest = f.projects.find((p) => p.client === r.id), ps = f.tool === 'eligibility' ? peopleIn(r.body) : []; return <li key={r.id}>
        {ps.length ? <People f={f} r={r} people={ps} /> : <button type="button" class="flex min-h-11 w-full flex-col items-start py-2 text-left hover:bg-ink/6" onClick={() => f.pick(r)} aria-current={f.client?.id === r.id || undefined}>
          <span class="font-medium text-ink [overflow-wrap:anywhere]">{r.body.name}{r.body.example ? ' (sample)' : ''}{f.client?.id === r.id ? ' · now' : ''}</span>
          {(r.body.trade || r.body.place) && <span class="text-sm text-ink-muted">{[r.body.trade, r.body.place].filter(Boolean).join(' · ')}</span>}
          {latest && <span class="text-sm text-ink-muted [overflow-wrap:anywhere]" data-testid="client-carries">Carries on {latest.body.name}</span>}
        </button>}
      </li>; })}
      {!shown.length && <li class="py-2 text-ink-muted">No client by that name.</li>}
    </ul>
    <div class="mt-3 flex flex-wrap gap-x-5 text-sm">
      <a class={LINK} href="/clients/">Your clients</a>
      {f.client && <button type="button" class={LINK_BUTTON} data-testid="client-none" onClick={() => f.pick(undefined)}>Not for a client</button>}
    </div>
  </Sheet>;
}

/** A firm's partners or a company's directors in the sheet, on the eligibility: the case is one person's, so each is a pick. */
function People({ f, r, people }: { f: ClientFor; r: ClientRecord; people: NonNullable<Client['people']> }) {
  const role = ROLE[r.body.borrower]?.one ?? '';
  return <div class="py-2" data-testid="client-people">
    <p class="font-medium text-ink [overflow-wrap:anywhere]">{r.body.name}{r.body.example ? ' (sample)' : ''}</p>
    <ul class="mt-1">
      {people.map((p) => { const now = f.client?.id === r.id && f.who === p.id, latest = f.projects.find((x) => x.client === r.id && x.body.who === p.id); return <li key={p.id}>
        <button type="button" data-testid="client-person" class="flex min-h-11 w-full flex-col items-start py-2 pl-4 text-left hover:bg-ink/6" onClick={() => f.pick(r, p.id)} aria-current={now || undefined}>
          <span class="text-ink [overflow-wrap:anywhere]">{p.name.trim()}<span class="text-ink-muted">, {role}</span>{now ? ' · now' : ''}</span>
          {latest && <span class="text-sm text-ink-muted [overflow-wrap:anywhere]">Carries on {latest.body.name}</span>}
        </button>
      </li>; })}
    </ul>
  </div>;
}
