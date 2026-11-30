/**
 * A tool for a client (SUBS2): the one part every tool takes to fill its answers from a client typed once. A quiet
 * "For a client" beside the tool's other ways in opens a sheet of the clients; a tap lays the client's facts and books
 * over the answers (the tool's own `map-<tool>.ts`, loaded only then) and a band stays at the top: "For: <name>", what came over, Change, Undo, and, on the CMA
 * and the projections, "Keep these books in <name>'s card" when the tool holds books the card does not. A link from the
 * client book (`/<tool>/?for=<id>`) does the same on opening, once: the pick is remembered for the visit, so a reload
 * keeps the band and never fills again over what was typed since. The figures are worked by the engine each time from
 * what the tool then holds (CLAUDE.md 12).
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BAND_BUTTON, Band } from '../LoadExample';
import { BUTTON, INPUT, LINK_BUTTON, keepYears } from '../fields';
import { Sheet } from '../worked/Sheet';
import type { Client, YearBooks } from './client';
import { addsBooks, brought, withBooks, type ToolId } from './books';
import { getClient, listClients, saveClient, type ClientRecord } from './store';

const KEY = (tool: ToolId) => `for:${tool}`;
const read = (k: string) => { try { return sessionStorage.getItem(k) ?? undefined; } catch { return undefined; } };
const write = (k: string, v?: string) => { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch { /* kept for this view only */ } };

export interface ClientFor {
  tool: ToolId;
  /** The client picked, while there is one. */
  client?: ClientRecord;
  /** Every client, the last changed first; undefined while the store opens. */
  clients?: ClientRecord[];
  pick: (r?: ClientRecord) => void;
  /** The answers as they were before the last fill, while it can be undone. */
  undoable: boolean;
  undo: () => void;
  /** The books the tool holds that the card does not, on the CMA and the projections. */
  newBooks?: Record<string, YearBooks>;
  keepBooks: () => void;
  kept: boolean;
  /** The tool's map could not load (no network): nothing was filled, and the tool is as it was. */
  failed: boolean;
  /** What the tool takes, as the engine finds the books (`told.ts`), once it has loaded; the light line until then. */
  told?: (c: Client, tool: ToolId) => string;
  sheet: boolean;
  setSheet: (open: boolean) => void;
}

/**
 * `set` is the tool's own setter (never the worked example's), `load` brings the map that lays a client over its state
 * (a chunk of its own, fetched only when a client is picked, so the band adds little to the page), and `blank` is the
 * state a different client's case starts from, so one client's loan never rides into another's. `books` reads the
 * tool's books, on the tools that hold them.
 */
export function useClientFor<S>(tool: ToolId, s: S, set: (f: (p: S) => S) => void, load: () => Promise<(c: Client, s: S) => S>, blank: () => S,
  books?: (s: S) => Record<string, YearBooks>): ClientFor {
  const [clients, setClients] = useState<ClientRecord[]>();
  const [client, setClient] = useState<ClientRecord>();
  const [sheet, setSheet] = useState(false);
  const [kept, setKept] = useState(false);
  const before = useRef<{ s: S; client?: ClientRecord }>();
  const [undoable, setUndoable] = useState(false);
  const [failed, setFailed] = useState(false);
  const [told, setTold] = useState<(c: Client, tool: ToolId) => string>();
  useEffect(() => { if (client && !told) import('./told').then((m) => setTold(() => m.told)).catch(() => { /* the light line stays */ }); }, [client]);
  /** Fills the tool; when its map cannot load, puts the pick back as it was and says so. */
  const fill = async (r: ClientRecord, was?: ClientRecord) => {
    let map: (c: Client, s: S) => S;
    try { map = await load(); } catch { write(KEY(tool), was?.id); setClient(was); setFailed(true); return; }
    setFailed(false);
    set((p) => { before.current = { s: p, client: was }; return map(r.body, was && was.id !== r.id ? blank() : p); });
    setUndoable(true);
  };
  // After the tool's kept answers are back (its own mount effect runs first; the store answers later still).
  useEffect(() => {
    let live = true;
    (async () => {
      const all = await listClients().catch(() => [] as ClientRecord[]);
      if (!live) return;
      setClients(all);
      const url = new URL(location.href), asked = url.searchParams.get('for') ?? undefined;
      if (asked) {
        url.searchParams.delete('for');
        history.replaceState(history.state, '', url.pathname + url.search + url.hash);
        const r = all.find((x) => x.id === asked) ?? (await getClient(asked));
        if (!r || !live) return;
        const was = all.find((x) => x.id === read(KEY(tool)));
        write(KEY(tool), r.id); setClient(r); await fill(r, was);
        return;
      }
      const id = read(KEY(tool)), r = id ? all.find((x) => x.id === id) : undefined;
      if (r) setClient(r); else if (id) write(KEY(tool));
    })();
    return () => { live = false; };
  }, []);
  const pick = (r?: ClientRecord) => {
    setSheet(false); setKept(false); setFailed(false);
    if (!r) { write(KEY(tool)); setClient(undefined); setUndoable(false); return; }
    const was = client;
    write(KEY(tool), r.id); setClient(r); fill(r, was);
  };
  const undo = () => {
    const b = before.current;
    if (!b) return;
    set(() => b.s); setClient(b.client); write(KEY(tool), b.client?.id); setUndoable(false);
  };
  const newBooks = useMemo(() => {
    if (!client || !books) return undefined;
    const b = books(s);
    return addsBooks(client.body, b) ? b : undefined;
  }, [client, s]);
  const keepBooks = async () => {
    if (!client || !newBooks) return;
    const r = await saveClient(withBooks(client.body, newBooks), client.id);
    setClient(r); setClients((all) => [r, ...(all ?? []).filter((x) => x.id !== r.id)]); setKept(true);
  };
  return { tool, client, clients, pick, undoable, undo, newBooks, keepBooks, kept, failed, told, sheet, setSheet };
}

/** Beside the tool's other ways in: "For a client", once there is one. */
export function ClientLink({ f }: { f: ClientFor }) {
  if (!f.clients?.length || f.client) return f.sheet ? <ClientSheet f={f} /> : null;
  return <>
    {f.failed && <Failed />}
    <button type="button" data-testid="client-pick" class={LINK_BUTTON} onClick={() => f.setSheet(true)}>For a client</button>
    {f.sheet && <ClientSheet f={f} />}
  </>;
}

/** At the top while the tool is for a client: who, what came over, and the ways back. */
export function ClientBand({ f }: { f: ClientFor }) {
  const c = f.client;
  if (!c) return null;
  const line = (f.told ?? brought)(c.body, f.tool);
  return <Band testid="client-band" label="For a client" tone="plain">
    <div class="min-w-0">
      <p class="text-base font-semibold [overflow-wrap:anywhere]">For: {c.body.name}{c.body.example ? ' (fictional)' : ''}</p>
      <p class="text-sm text-ink-muted" data-testid="client-brought">{keepYears(f.undoable ? `Filled from the card: ${lower(line)}` : line)}</p>
    </div>
    <div class="flex flex-wrap items-center gap-x-3">
      {f.newBooks && <button type="button" data-testid="client-keep-books" class={BUTTON} onClick={f.keepBooks}>Keep these books in the card</button>}
      {f.kept && !f.newBooks && <p role="status" class="text-sm text-ink">Kept in the card.</p>}
      {f.undoable && <button type="button" data-testid="client-undo" class={BAND_BUTTON} onClick={f.undo}>Undo</button>}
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
  return <Sheet title="For which client?" testid="client-sheet" onClose={() => f.setSheet(false)}>
    {all.length > 10 && <label class="mb-3 block"><span class="sr-only">Find a client</span>
      <input type="search" data-testid="client-find" class={INPUT} placeholder="Find a client" value={q} onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)} /></label>}
    <ul class="max-h-[50vh] divide-y divide-line overflow-y-auto" data-testid="client-list">
      {shown.map((r) => <li key={r.id}>
        <button type="button" class="flex min-h-11 w-full flex-col items-start py-2 text-left hover:bg-ink/6" onClick={() => f.pick(r)} aria-current={f.client?.id === r.id || undefined}>
          <span class="font-medium text-ink [overflow-wrap:anywhere]">{r.body.name}{r.body.example ? ' (fictional)' : ''}{f.client?.id === r.id ? ' · now' : ''}</span>
          {(r.body.trade || r.body.place) && <span class="text-sm text-ink-muted">{[r.body.trade, r.body.place].filter(Boolean).join(' · ')}</span>}
        </button>
      </li>)}
      {!shown.length && <li class="py-2 text-ink-muted">No client by that name.</li>}
    </ul>
    <div class="mt-3 flex flex-wrap gap-x-5 text-sm">
      <a class={LINK_BUTTON} href="/clients/">Your clients</a>
      {f.client && <button type="button" class={LINK_BUTTON} data-testid="client-none" onClick={() => f.pick(undefined)}>Not for a client</button>}
    </div>
  </Sheet>;
}
