/**
 * The cockpit of any tool's answer (REPORT37-W4, PR-24 to PR-28): the versions pinned over it, the three stances, the vertical
 * mixer, every ratio with its benchmark to step, and how much each figure can slip. This file owns the order, the look, the
 * words and the viability gate (UX-96.1): while a case does not stand, only why and what mends it shows, and the rest comes
 * in the moment the sliders meet every benchmark. The tool owns the figures: each comes in from its engine (`CockpitAdapter`).
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { roomTones, type Fragility, type StanceId } from '../../../engine/officer';
import type { RoomTone } from '../../../engine/util';
import { Desk, type DeskLever } from '../MakeItWork';
import type { Case } from '../../../engine/ratios';
import { RATIO_SHORT, benchmarkFields, partNote, withBenchmark, type BenchmarkField, type BenchmarkText, type CheckRow } from '../board-model';
import { BUTTON, FILLED, Tick, keepYears } from '../fields';
import { STANCES } from './stances';
import './cockpit.css';

export type { DeskLever };
export interface LeverGroup { id: string; name: string; levers: DeskLever[] }

/** A plan kept by name over the sliders. */
export interface Pinned { id: string; name: string }
export interface VersionsProps<V extends Pinned = Pinned> {
  list: V[]; most: number; nameMost: number;
  /** The one the sliders stand on, if any; `planned`: they stand on the plan as typed. */
  here?: V; planned: boolean;
  /** A name for the next pin, such as the stance in hand. */
  suggest?: string;
  onPlanned: () => void; onOpen: (v: V) => void;
  /** The sliders as they stand, kept under `name`. */
  make: (name: string) => V;
  onList: (f: (list: V[]) => V[]) => void;
  /** The versions side by side (`CompareTable`), drawn only when asked for. */
  compare: () => ComponentChildren;
}
/** What the engine found for a stance: `works`, every benchmark met as planned and under its shock; `meets`, met as planned
 * at least; `asIs`, the plan already holds it. */
export interface StanceFound { works: boolean; meets: boolean; asIs: boolean; room?: Fragility }
/** A stance in the tool's own words, where its levers and tests are not the report's: what it is tested against, the fall in
 * sales it holds, and what one with no such fall offers. `card` is the whole line on its card, for a tool that tests no sales. */
export interface StanceWords { says: string; test: string; shock?: number; bare?: string; card?: string }
export interface StancesProps {
  words?: Record<StanceId, StanceWords>;
  /** What makes the stance in hand fragile, in the tool's words; left out, it is read off its room. */
  thin?: string;
  /** What the stance in hand does first, said after its words. */
  first?: string;
  found: Partial<Record<StanceId, StanceFound>>;
  /** The search is over: a stance still missing has no plan. */
  done: boolean;
  /** The stance the sliders stand on. */
  now?: StanceId;
  /** The sliders have moved off the plan. */
  moved: boolean;
  onPick: (id: StanceId) => void;
  /** What a stance leaves as typed. */
  /** What is kept as entered, each with the sliders it holds: it shows only while one of them is on the desk (`keepsOn`). */
  keeps: { id: string; name: string; levers: string[]; on: boolean; toggle: () => void }[];
}
export interface BenchmarksProps { /** Whose defaults: a new business's unless said. */ of?: Case; /** The tool's own benchmarks to step, in place of the shared ratios'. */ fields?: BenchmarkField[]; set?: BenchmarkText; onSet: (next: BenchmarkText | undefined) => void; note?: string }
/** One figure a plan changes, in words; `text` where was and now cannot say it. */
export interface Moved { key: string; label: string; was: string; now: string; text?: string }

/** One figure of the cushion in the tool's own words; no text while it is worked. */
export interface CushionCell { id: string; name: string; text?: string; tone?: RoomTone }

/** The answer as the tool's engine gives it. What a tool leaves out is not drawn. */
export interface CockpitAdapter {
  /** What its test ids begin with. */
  pre: string;
  /** The anchor it is reached by, its heading, and what the sliders change, by name: 'report', 'CMA data'. */
  id: string; title: string; paper: string;
  /** A benchmark is missed: the cockpit is the way to mend it and shows its heading; else it is fine-tuning. */
  mend: boolean;
  /** The case does not stand yet (`viability`). */
  gated: boolean;
  /** At the sliders, every benchmark is met and the cash does not run out; how many are, in words. */
  ok: boolean; count: string;
  /** The officer's queries open on the case (`queries.length`) and the way to the first of them (`useDesk`'s `review`): said under
   * a full pass, so the tick here and the bar above tell one story. */
  asks?: { n: number; onReview: () => void };
  /** The first full year loses money before the loan: the engine's reason. Its own ways lead, and no stance is offered. */
  loss?: string;
  /** Why the case misses, and each way that mends it alone. */
  why?: ComponentChildren; alone?: ComponentChildren;
  versions?: VersionsProps; stances?: StancesProps;
  levers: LeverGroup[];
  /** A yes or no beside the sliders, under them: never a slider of two stops. */
  under?: ComponentChildren;
  /** The sliders have moved; what each way back or on does. */
  moved: boolean; onBack: () => void; onUse: () => void;
  /** The changes at the sliders, or those last written into the answers with their way back. */
  changes: Moved[]; onUndo?: () => void; onKeep?: () => void;
  /** What those changes move in the statements, closed under them: tax, interest, reserves. */
  effects?: Moved[];
  /** A line under the changes. */
  after?: ComponentChildren;
  checks: CheckRow[]; benchmarks: BenchmarksProps;
  /** What a ratio or its benchmark needs said, under the grid; `reading`, once the case stands. */
  notes?: ComponentChildren; reading?: ComponentChildren;
  /** The cushion: how far each figure can slip; left out by a tool that has none. */
  cushion?: { room?: Fragility; waiting: boolean; cells?: CushionCell[] };
  /** More of the tool's own once the case stands, then what is always at the foot. */
  more?: ComponentChildren; foot?: ComponentChildren;
}

/** What may be kept as entered: only that with a slider of its own on the desk, never a lock over nothing (Rahul, UX-97.3). */
export const keepsOn = (keeps: StancesProps['keeps'], groups: LeverGroup[]) => { const on = new Set(groups.flatMap((g) => g.levers.map((l) => l.id))); return keeps.filter((k) => k.levers.some((id) => on.has(id))); };
/** Every ratio met with a query still open: both said together. */
export const openSaid = (met: number, n: number) => `${met === 1 ? 'The ratio passes' : met === 2 ? 'Both ratios pass' : `All ${met} ratios pass`} · ${n} officer check${n === 1 ? '' : 's'} open`;

const MovedList = ({ of }: { of: Moved[] }) => <dl>{of.map((x) => <div key={x.key}>
  {x.text ? <dt class="cock-whole">{x.text}</dt> : <><dt>{x.label}</dt><dd class="num"><span class="text-ink-muted">{x.was}</span> <span aria-label="to">→</span> <b>{x.now}</b></dd></>}
</div>)}</dl>;

export function CockpitDesk(c: CockpitAdapter) {
  const { pre, gated, ok, moved, checks } = c, met = checks.filter((x) => x.verdict === 'meets').length, loss = c.loss !== undefined, whole = !gated || ok, last = !moved && c.changes.length > 0;
  return <section id={c.id} data-testid={`${pre}-cockpit`} data-result={checks.some((x) => x.verdict === 'wait') ? 'provisional' : 'ready'} aria-labelledby={`${pre}-cockpit-h`} class="cockpit">
    <h3 id={`${pre}-cockpit-h`} tabIndex={-1} class={c.mend ? 'text-sub text-ink' : 'sr-only'}>{c.title}</h3>
    {gated && c.loss && <p data-testid={`${pre}-why-line`} class="cock-reason">{c.loss}</p>}
    {gated && !loss && <Needed pre={pre} checks={checks} open />}
    {c.why && <details class="cock-fold cock-why" data-testid={`${pre}-why`}><summary><span>Shortfall, year by year</span></summary><div class="cock-fold-in">{c.why}</div></details>}
    {loss && c.alone}
    {c.versions && (!gated || c.versions.list.length > 0) && <Versions pre={pre} {...c.versions} />}
    {!loss && c.stances && <Stances pre={pre} {...c.stances} keeps={keepsOn(c.stances.keeps, c.levers)} />}
    <div class="cock-desk">{c.levers.some((g) => g.levers.length > 0) && <Desk testid={`${pre}-dock`} pre={pre} head="Slide up for more, down for less." groups={c.levers} />}{c.under}</div>
    <div class="cock-act" data-testid={`${pre}-act`}>
      <div aria-live="polite"><p data-testid={`${pre}-plan-count`} class={`cock-count ${ok ? 'text-good' : 'text-bad'}`}><span aria-hidden="true">{ok ? '✓' : '✗'}</span> {c.count}</p>
        {ok && c.asks && c.asks.n > 0 && met > 0 && <p data-testid={`${pre}-plan-asks`} class="cock-quiet">{openSaid(met, c.asks.n)}<span class="cock-above"> above</span><button type="button" data-testid={`${pre}-plan-review`} class="cock-review" onClick={c.asks.onReview}>Review</button></p>}
        {gated && ok && moved && <p data-testid={`${pre}-plan-opens`} class="cock-quiet">Use these changes to open the {c.paper}.</p>}</div>
      <div class="cock-buttons">{moved ? <>
        <button type="button" data-testid={`${pre}-plan-back`} class={BUTTON} onClick={c.onBack}>Back to my figures</button>
        <button type="button" data-testid={`${pre}-plan-use`} class={FILLED} onClick={c.onUse}>Use these changes</button>
      </> : last ? <>
        <button type="button" data-testid={`${pre}-undo`} class={BUTTON} onClick={c.onUndo}>Undo</button>
        <button type="button" data-testid={`${pre}-keep`} class={BUTTON} onClick={c.onKeep}>Keep these</button>
      </> : !gated && <p class="cock-quiet">Your {c.paper} stays as it is until you use a change.</p>}</div>
    </div>
    <RatioGrid pre={pre} checks={checks} benchmarks={c.benchmarks} />
    {(moved || last) && <div data-testid={moved ? `${pre}-plan-steps` : `${pre}-used`} role={moved ? undefined : 'status'} class="cock-moves">
      <p class="font-medium text-ink">{moved ? 'Changes' : `Now in your ${c.paper}`}</p>
      <MovedList of={c.changes} />
      {c.after}
      {!!c.effects?.length && <details class="cock-effects" data-testid={`${pre}-effects`}><summary><span>Effect on statements</span></summary><MovedList of={c.effects} /></details>}
    </div>}
    <div class="cock-notes">
      {c.notes}
      {whole && c.reading}
      {partNote(checks) && <p data-testid={`${pre}-part-note`}>{partNote(checks)}</p>}
    </div>
    {!(gated && !loss) && <Needed pre={pre} checks={checks} />}
    {whole && (c.cushion || c.more) && <div class="cock-more">
      {c.cushion && <Cushion pre={pre} {...c.cushion} works={ok} />}
      {c.more}
    </div>}
    {!loss && c.alone}
    {c.foot}
  </section>;
}

/** The versions pinned over the sliders (PR-28): a tap goes to one, its name is typed where it stands, and any two or more
 * are read side by side. */
function Versions({ pre, list, most, nameMost, here, planned, suggest, onPlanned, onOpen, make, onList, compare }: VersionsProps & { pre: string }) {
  const [gone, setGone] = useState<{ v: Pinned; i: number }>(), [open, setOpen] = useState(false);
  const pin = () => {
    const taken = new Set(list.map((v) => v.name)), free = (t: string) => (taken.has(t) ? undefined : t);
    const v = make((suggest && free(suggest)) ?? [1, 2, 3, 4, 5].map((k) => `Version ${k}`).find((t) => free(t)) ?? 'Version');
    setGone(undefined); onList((l) => [...l, v]);
  };
  const drop = (v: Pinned) => { setGone({ v, i: list.indexOf(v) }); onList((l) => l.filter((x) => x.id !== v.id)); };
  return <div class="cock-versions" data-testid={`${pre}-versions`}>
    <div class="cock-pins" role="group" aria-label="Versions of the plan">
      <button type="button" data-testid={`${pre}-pin-planned`} class="cock-pin" aria-pressed={planned} onClick={onPlanned}>As planned</button>
      {list.map((v) => (v === here ? <span key={v.id} data-testid={`${pre}-pin-${v.id}`} class="cock-pin" data-here>
        <PinName pre={pre} v={v} most={nameMost} rename={(t) => onList((l) => l.map((x) => (x.id === v.id ? { ...x, name: t } : x)))} />
        <button type="button" class="cock-x" aria-label={`Delete ${v.name}`} onClick={() => drop(v)}>×</button>
      </span> : <button key={v.id} type="button" data-testid={`${pre}-pin-${v.id}`} class="cock-pin" aria-pressed={false} onClick={() => onOpen(v)}>{v.name}</button>))}
      {list.length < most && !here && <button type="button" data-testid={`${pre}-pin-add`} class="cock-pin" data-add onClick={pin}>+ Pin version</button>}
      {list.length > 0 && <button type="button" data-testid={`${pre}-compare`} class="cock-pin" data-add aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close comparison' : 'Compare'}</button>}
    </div>
    {gone && <p role="status" class="cock-gone"><span>Deleted {gone.v.name}.</span> <button type="button" class={BUTTON} onClick={() => { onList((l) => [...l.slice(0, gone.i), gone.v, ...l.slice(gone.i)]); setGone(undefined); }}>Undo</button></p>}
    {open && list.length > 0 && compare()}
  </div>;
}

/** A pinned version's name, typed where it stands; left blank, it keeps the one it had. */
function PinName({ pre, v, most, rename }: { pre: string; v: Pinned; most: number; rename: (t: string) => void }) {
  const [t, setT] = useState(v.name);
  useEffect(() => setT(v.name), [v.name]);
  const done = () => { const n = t.trim(); if (n && n !== v.name) rename(n); else setT(v.name); };
  return <input data-testid={`${pre}-pin-name`} class="cock-name" aria-label="Name of this version" value={t} maxLength={most} size={Math.max(4, t.length)}
    onInput={(e) => setT(e.currentTarget.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setT(v.name); requestAnimationFrame(() => (e.target as HTMLElement).blur()); } }} />;
}

/** The versions side by side: the tool's own lines first (`rows`), then every ratio, met or missed. */
export function CompareTable<C extends { id: string; name: string; checks?: CheckRow[] }>({ pre, cols, rows }: { pre: string; cols: C[]; rows: { id: string; label: string; cell: (c: C) => ComponentChildren }[] }) {
  const row = (id: string, label: string, cell: (c: C) => ComponentChildren) => <tr key={id}><th scope="row">{label}</th>{cols.map((c) => <td key={c.id} class="num">{cell(c)}</td>)}</tr>;
  return <div class="cock-compare" data-testid={`${pre}-compare-table`} tabIndex={0} role="region" aria-label="Versions side by side">
    <table><thead><tr><th scope="col"><span class="sr-only">Figure</span></th>{cols.map((c) => <th key={c.id} scope="col">{c.name}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => row(r.id, r.label, r.cell))}
        {(cols[0]?.checks ?? []).map((k) => row(k.id, RATIO_SHORT[k.id] ?? k.label, (c) => { const x = c.checks?.find((q) => q.id === k.id), [sign, said, ink] = markOf(x); return <span class={ink}><span class="sr-only">{said}: </span>{x?.value ?? '—'} <span aria-hidden="true">{sign}</span></span>; }))}
      </tbody></table>
  </div>;
}

const UNLOCK = 'Unlock a lever to search';
/** The three stances (PR-25): a tap sets the sliders; what a side is kept out of them is said under them, once. */
function Stances({ pre, found, done, now: at, moved, onPick, keeps, words, thin: own, first }: StancesProps & { pre: string }) {
  const all: (StanceWords & { id: StanceId; label: string })[] = STANCES.map((d) => ({ ...d, ...words?.[d.id] }));
  const now = all.find((d) => d.id === at), seat = now && found[now.id], pct = (n: number) => String(+n.toFixed(1));
  // Every lever kept as entered: there is nothing to search, so the cards say what to do and never wait on a worker.
  const shut = keeps.length > 0 && keeps.every((k) => k.on);
  const cards = all.map((d) => { const x = shut ? undefined : found[d.id];
    return { ...d, x, on: d.id === at, sub: shut ? UNLOCK : !x ? (done ? 'No plan found' : 'Working it out…') : x.asIs && x.works ? 'Already met' : !x.meets ? 'Out of reach' : !x.works ? 'Meets as planned only' : d.card ? d.card : d.shock ? `Meets with sales ${Math.abs(d.shock)}% lower` : d.bare ?? 'Bare minimum' }; });
  // A stance the plan already holds moves nothing: the tap says so, or it would look dead.
  const [tap, setTap] = useState<StanceId>(), same = !moved && tap ? found[tap] : undefined;
  const said = same?.asIs && same.works ? 'Your plan already meets this, so nothing changes.' : !now || !seat ? undefined : !seat.meets ? 'The closest arrangement found still misses a benchmark.' : !seat.works ? `Meets every benchmark as planned, but misses one with ${now.test}.` : now.says;
  const thin = words ? own : now && !now.shock && seat?.room?.salesPct !== undefined ? seat.room.salesPct < 0.05 ? 'Fragile: with any fall in sales or rise in costs, a benchmark is missed.' : `Fragile: a benchmark is missed once sales fall by more than ${pct(seat.room.salesPct)}%${seat.room.costsPct !== undefined ? ` or costs rise by more than ${pct(seat.room.costsPct)}%` : ''}.` : undefined;
  return <div class="cock-stances" data-testid={`${pre}-stances`}>
    <div class="cock-cards" role="group" aria-label="Ways to meet the benchmarks">
      {cards.map((c) => <button key={c.id} type="button" data-testid={`${pre}-stance-${c.id}`} class="cock-card" aria-pressed={c.on} disabled={!c.x} data-state={shut ? 'shut' : !c.x ? 'wait' : c.x.works ? 'works' : 'short'}
        onClick={() => { if (!c.x) return; setTap(c.id); onPick(c.id); }}><b>{c.label}</b><span>{c.sub}</span></button>)}
    </div>
    <p class="cock-said" aria-live="polite" data-testid={`${pre}-stance-says`}>{shut ? 'Every lever is kept as entered. Untick one below to search.' : said ?? 'Choose one to set the sliders.'}{first && <> {first}</>}{thin && <span class="text-warn"> {thin}</span>}</p>
    {keeps.length > 0 && <div class="cock-keep" role="group" aria-label="Keep as entered"><span aria-hidden="true">Keep as entered</span>
      {keeps.map((k) => <button key={k.id} type="button" data-testid={`${pre}-lock-${k.id}`} aria-pressed={k.on} class="cock-chip" onClick={k.toggle}>{k.on && <Tick />}{k.name}</button>)}
    </div>}
  </div>;
}

const markOf = (c?: CheckRow): [sign: string, said: string, ink: string] => (!c || c.verdict === 'wait' ? ['', 'Not worked out yet', 'text-ink-muted'] : c.verdict === 'meets' ? ['✓', 'Meets', 'text-good'] : c.near ? ['≈', 'Near', 'text-warn'] : ['✗', 'Misses', 'text-bad']);
const num = (level: string) => Number(level.split(' ')[0]);

/** Every ratio with its benchmark on the same line (PR-26, UX-96.7): − and + step the benchmark, or type it; each bank sets
 * its own. `benchmarks` left out, they are read only (a stress drawer). */
export function RatioGrid({ checks, pre, benchmarks }: { checks: CheckRow[]; pre: string; benchmarks?: BenchmarksProps }) {
  const own = benchmarks?.set, fields = benchmarks?.fields ?? benchmarkFields(benchmarks?.of, own), edited = !!own && Object.keys(own).length > 0;
  if (!checks.length) return null;
  return <div class="cock-ratios" data-testid={`${pre}-checks`}>
    <ul class="cock-grid">{checks.map((c) => {
      const [sign, said, ink] = markOf(c), f = fields.find((x) => x.id === c.id), def = Number(f?.byDefault), step = def >= 3 ? 0.25 : 0.05, now = num(c.level);
      const to = (t: string) => { const n = Number(t); benchmarks?.onSet(withBenchmark(own, c.id, t.trim() && Math.abs(n - def) < 1e-9 ? '' : t)); };
      const by = (k: number) => to(Math.max(step, Math.round((now + k * step) / step) * step).toFixed(2));
      const name = RATIO_SHORT[c.id] ?? c.label, sym = c.at === 'most' ? '≤' : '≥';
      return <li key={c.id} data-testid={benchmarks ? `${pre}-check-${c.id}` : `${pre}-plan-chip-${c.id}`} data-verdict={c.verdict} data-near={c.near || undefined}>
        <span class="cock-ratio">{name}</span>
        <span class={`cock-value num ${ink}`}><span class="sr-only">{said}: </span>{c.value ?? '—'}<span aria-hidden="true">{sign}</span></span>
        {benchmarks && f ? <span class="cock-step" data-own={c.byDefault !== undefined || undefined}>
          <button type="button" aria-label={`Lower the benchmark for ${name}`} onClick={() => by(-1)}>−</button>
          <label><span aria-hidden="true">{sym}</span><span class="sr-only">Benchmark for {name}, {c.at === 'most' ? 'at most' : 'at least'}</span>
            <StepBox id={`fld-bm-${c.id}`} value={f.error ? f.value : now.toFixed(2)} bad={!!f.error} commit={to} /></label>
          <button type="button" aria-label={`Raise the benchmark for ${name}`} onClick={() => by(1)}>+</button>
        </span> : <span class="cock-level num">{sym} {Number.isFinite(now) ? now.toFixed(2) : c.level.replace(/ or (?:less|more)$/, '')}</span>}
      </li>;
    })}</ul>
    {fields.some((f) => f.error) && <p role="alert" class="mt-2 text-sm text-bad">{fields.find((f) => f.error)?.error}</p>}
    {edited && <p class="cock-own"><span data-testid={`${pre}-benchmarks-note`}>{benchmarks?.note ?? 'Your benchmarks, in place of the defaults.'}</span> <button type="button" data-testid={`${pre}-benchmarks-reset`} class={BUTTON} onClick={() => benchmarks?.onSet(undefined)}>Reset</button></p>}
  </div>;
}

function StepBox({ id, value, bad: wrong, commit }: { id: string; value: string; bad: boolean; commit: (t: string) => void }) {
  const [t, setT] = useState(value);
  useEffect(() => setT(value), [value]);
  return <input id={id} class="num" inputMode="decimal" value={t} aria-invalid={wrong || undefined} onInput={(e) => setT(e.currentTarget.value)} onFocus={(e) => e.currentTarget.select()}
    onBlur={() => t !== value && commit(t)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
}

/** The shortfall of each miss in its worst year, in rupees: closed, since the grid already says which. */
function Needed({ pre, checks, open }: { pre: string; checks: CheckRow[]; open?: boolean }) {
  const rows = checks.filter((c) => c.verdict === 'misses' && c.short);
  if (!rows.length) return null;
  return <details class="cock-fold" data-testid={`${pre}-needed`} open={open}><summary><span>Shortfall against each benchmark</span></summary>
    <ul class="cock-fold-in space-y-1 text-sm">{rows.map((c) => <li key={c.id} data-testid={`${pre}-short-${c.id}`}><span class="font-medium text-ink">{RATIO_SHORT[c.id] ?? c.label}</span> <span class="text-ink-muted">{keepYears(c.short ?? '')}</span></li>)}</ul></details>;
}

/** How far each figure can slip, one at a time, before a benchmark is missed (PR-24, PR-27; engine/officer.ts `fragilityOf`);
 * a thin one says so. */
export function Cushion({ pre, room, works, waiting, cells: own }: { pre: string; room?: Fragility; works: boolean; waiting: boolean; cells?: CushionCell[] }) {
  const tone = room ? roomTones(room) : {}, two = (n: number) => String(+n.toFixed(2));
  const cells: CushionCell[] = own ?? [
    { id: 'sales' as const, name: 'Sales drop', v: room?.salesPct, text: (n: number) => (n ? `−${two(n)}%` : '0%') },
    { id: 'costs' as const, name: 'Cost rise', v: room?.costsPct, text: (n: number) => `${room?.costsCapped ? 'over ' : ''}${n ? '+' : ''}${two(n)}%` },
    { id: 'rate' as const, name: 'ROI rise', v: room?.ratePoints, text: (n: number) => `${room?.rateCapped ? 'over ' : ''}${n ? '+' : ''}${two(n)}%` }].map((c) => ({ id: c.id, name: c.name, tone: tone[c.id], ...(c.v !== undefined ? { text: c.text(c.v) } : {}) }));
  const open = works && (own ? own.some((c) => c.text !== undefined) : !!room);
  if (!open && !waiting) return <p class="cock-cushion cock-none" data-testid={`${pre}-cushion`}>Sensitivity shows here once every benchmark is met and the cash does not run out.</p>;
  return <section class="cock-cushion" data-testid={`${pre}-cushion`} aria-labelledby={`${pre}-cushion-h`}>
    <h4 id={`${pre}-cushion-h`}>Sensitivity: largest change before a benchmark is missed</h4>
    <dl>{cells.map((c) => { const t = open ? c.tone : undefined; return <div key={c.id} data-testid={`${pre}-room-${c.id}`} data-tone={t}>
      <dt>{c.name}</dt><dd class="num">{open && c.text !== undefined ? c.text : '…'}{t && t !== 'fine' && <small>{t === 'thin' ? 'Very low' : 'Low'}</small>}</dd>
    </div>; })}</dl>
  </section>;
}
