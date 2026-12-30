/**
 * The cockpit of any tool's answer (REPORT37-W4, PR-24 to PR-28): the versions pinned over it, the three stances, the vertical
 * mixer, every ratio with its benchmark to step, and how much each figure can slip. This file owns the order, the look, the
 * words and the viability gate (UX-96.1): while a case does not stand, only why and what mends it shows, and the rest comes
 * in the moment the sliders meet every benchmark. The tool owns the figures: each comes in from its engine (`CockpitAdapter`).
 */
import type { ComponentChildren } from 'preact';
import { Fragment } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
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
 * at least; `asIs`, the plan already holds it. `facts`: its own figures in a few words each, for its card (UX-99.2a);
 * `key`: what it sets, so two that set the same say so. */
export interface StanceFound { works: boolean; meets: boolean; asIs: boolean; room?: Fragility; facts?: string[]; key?: string }
/** A stance in the tool's own words, where its levers and tests are not the report's: what it is tested against, the fall in
 * sales it holds, and what one with no such fall offers. */
export interface StanceWords { says: string; test: string }
export interface StancesProps {
  words?: Record<StanceId, StanceWords>;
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
export interface Moved { key: string; label: string; was: string; now: string; text?: string; /** The same move on the trial line, by the slider's own short name. */ brief?: string }

/** One figure of the cushion in the tool's own words; no text while it is worked. */
export interface CushionCell { id: string; name: string; text?: string; tone?: RoomTone; /** No room at all: the figure sits on a benchmark. */ nil?: boolean }

/** One way to repay the same loan: what is paid, the interest over the loan, and whether every benchmark is met. */
export interface RepayWay { value: string; name: string; pay: string; cost: string; meets: boolean; /** The least interest of every way, and it meets. */ least?: boolean }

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
  /** What drives the shortfall, in a sentence or two, over everything else while a benchmark is missed. */
  diagnosis?: string;
  /** What must be put right before any arrangement is relied on, over the stances, with the box that puts it right. */
  callout?: ComponentChildren;
  /** Each way that mends the case alone. */
  alone?: ComponentChildren;
  versions?: VersionsProps; stances?: StancesProps;
  levers: LeverGroup[];
  /** A yes or no of the tool's own, under the ratios: never a slider of two stops, never between the sliders and the verdict. */
  under?: ComponentChildren;
  /** The sliders have moved; what each way back or on does. */
  moved: boolean; onBack: () => void; onUse: () => void;
  /** The changes at the sliders, or those last written into the answers. */
  changes: Moved[];
  /** Every ratio on the answers as they stand, for what a trial moves. */
  before?: CheckRow[];
  /** What those changes move in the statements, closed under them: tax, interest, reserves. */
  effects?: Moved[];
  /** A line under the changes. */
  after?: ComponentChildren;
  checks: CheckRow[]; benchmarks: BenchmarksProps;
  /** What a ratio or its benchmark needs said, under the grid; `reading`, once the case stands. */
  notes?: ComponentChildren; reading?: ComponentChildren;
  /** The cushion: how far each figure can slip; left out by a tool that has none. */
  cushion?: { room?: Fragility; waiting: boolean; cells?: CushionCell[]; /** The benchmark that fails first, when the engine names it. */ floor?: string;
    /** Why a cell stands at nil: the loan is already at its ceiling (UX-118.8), said in place of "Very low" on each. */ full?: string };
  /** The tool's own controls in place of the stances, the trial line, the locks and the sliders (the eligibility's deck, ELIG-BOOST). */
  board?: ComponentChildren;
  /** The ways to repay side by side (`RepayWays`), under the verdict and the cushion. */
  ways?: ComponentChildren;
  /** More of the tool's own once the case stands. */
  more?: ComponentChildren;
  /** The most the owners can bring in, typed: it bounds the stances as a lock does, so it sits with the locks. */
  most?: ComponentChildren;
}

/** What may be kept as entered: only that with a slider of its own on the desk, never a lock over nothing (Rahul, UX-97.3). */
export const keepsOn = (keeps: StancesProps['keeps'], groups: LeverGroup[]) => { const on = new Set(groups.flatMap((g) => g.levers.map((l) => l.id))); return keeps.filter((k) => k.levers.some((id) => on.has(id))); };
/** Every ratio met with a query still open: both said together. */
export const openSaid = (met: number, n: number) => `${met === 1 ? 'The ratio passes' : met === 2 ? 'Both ratios pass' : `All ${met} ratios pass`} · ${n} officer check${n === 1 ? '' : 's'} open`;

const MovedList = ({ of }: { of: Moved[] }) => <dl>{of.map((x) => <div key={x.key}>
  {x.text ? <dt class="cock-whole">{x.text}</dt> : <><dt>{x.label}</dt><dd class="num"><span class="text-ink-muted">{x.was}</span> <span aria-label="to">→</span> <b>{x.now}</b></dd></>}
</div>)}</dl>;

/** "60 → 84 months": the unit once, when both figures end in the same one. */
export function shortMove(x: Moved): string {
  if (x.brief ?? x.text) return (x.brief ?? x.text)!;
  const a = x.was.split(' '), b = x.now.split(' ');
  return `${x.label} ${a.length > 1 && a.length === b.length && a.slice(1).join() === b.slice(1).join() ? a[0] : x.was} → ${x.now}`;
}
/** The ratio a trial is told by: the lowest year's DSCR where it was missed, else the first one missed as entered, else the lowest year's DSCR, else the first with a figure. */
export const leadOf = (before: CheckRow[] | undefined, checks: CheckRow[]) => {
  const at = (id?: string) => checks.find((k) => k.id === id && k.value !== undefined);
  const missed = before?.filter((k) => k.verdict === 'misses').map((k) => k.id) ?? [];
  return at(missed.find((k) => k === 'lowest' || k === 'dscrLowest') ?? missed[0]) ?? at('lowest') ?? at('dscrLowest') ?? checks.find((k) => k.value !== undefined);
};

/** What is being tried, in one line, with the two ways on beside it (UX-99.2b); with nothing tried, the line alone (UX-100): no button
 * that does nothing. */
function Trial({ c, stance, held, used }: { c: CockpitAdapter; stance?: string; held?: string; used: boolean }) {
  const { pre, moved, changes, before, checks, ok } = c, box = useRef<HTMLDivElement>(null);
  const lead = moved ? leadOf(before, checks) : undefined, was = lead && before?.find((k) => k.id === lead.id)?.value, [sign, said, ink] = markOf(lead);
  // The line grows by its buttons as a slider first moves: the page follows by as much, so the slider stays under the finger.
  const tall = useRef<number>();
  useLayoutEffect(() => {
    const el = box.current, h = el?.offsetHeight, was = tall.current;
    tall.current = h;
    if (el && h !== undefined && was !== undefined && h !== was && document.activeElement?.closest('.fader-desk') && el.closest('.cockpit')?.contains(document.activeElement)) window.scrollBy(0, h - was);
  }, [moved]);
  // Every lever it moves, never "1 more" (UX-104.4): what is hidden is what the borrower has to bring.
  const told = changes.map(shortMove);
  const use = () => { c.onUse(); requestAnimationFrame(() => box.current?.focus({ preventScroll: true })); };
  return <div class="cock-trial" data-testid={`${pre}-trial`} data-on={moved || undefined} data-ok={(moved && ok) || undefined} ref={box} tabIndex={-1}>
    <p class="cock-trial-say" aria-live="polite" data-testid={moved ? `${pre}-trial-says` : `${pre}-stance-says`}>{moved ? <>
      <b>{stance ? `Previewing ${stance}:` : 'Previewing your changes:'}</b> {told.join(' · ')}
      {lead && <> · <span class="num whitespace-nowrap">{RATIO_SHORT[lead.id] ?? lead.label} {was && was !== lead.value && <>{was} → </>}<span class={ink}><span class="sr-only">{said}: </span>{lead.value} <span aria-hidden="true">{sign}</span></span></span></>}
    </> : used ? <><span class="text-good" aria-hidden="true">✓</span> Changes used in your {c.paper}.</> : held ?? `Choose one or move a slider. Your ${c.paper} stays as it is until you use a change.`}</p>
    {moved && <div class="cock-buttons">
      <button type="button" data-testid={`${pre}-plan-use`} class={FILLED} onClick={use}>Use these changes</button>
      <button type="button" data-testid={`${pre}-plan-back`} class={BUTTON} onClick={c.onBack}>Reset</button>
    </div>}
  </div>;
}

export function CockpitDesk(c: CockpitAdapter) {
  const { pre, gated, ok, moved, checks } = c, met = checks.filter((x) => x.verdict === 'meets').length, loss = c.loss !== undefined, whole = !gated || ok, used = !moved && c.changes.length > 0;
  const stances = loss ? undefined : c.stances, told = stances && tellStance(stances), [tap, setTap] = useState<StanceId>();
  const held = !moved && tap && stances?.found[tap]?.asIs ? (stances.found[tap]!.works ? 'Your plan already meets this, so nothing changes.' : `${labelOf(tap)} is your plan as entered: nothing changes.`) : undefined;
  const root = useRef<HTMLElement>(null);
  // A stance sets several sliders at once: each one it moved lights up once, so the tap shows what it did.
  const lit = moved && c.stances?.now ? c.stances.now + (c.stances.found[c.stances.now]?.key ?? '') : '';
  useEffect(() => {
    if (!lit || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.current?.querySelectorAll(`[data-testid="${pre}-dock"] [data-moved] .fader-rail`).forEach((el) => el.animate([{ boxShadow: '0 0 0 0 var(--focus)' }, { boxShadow: '0 0 0 4px var(--focus)', offset: 0.35 }, { boxShadow: '0 0 0 0 transparent' }], { duration: 900, easing: 'ease-out' }));
  }, [lit]);
  return <section ref={root} id={c.id} data-testid={`${pre}-cockpit`} data-result={checks.some((x) => x.verdict === 'wait') ? 'provisional' : 'ready'} aria-labelledby={`${pre}-cockpit-h`} class="cockpit">
    <h3 id={`${pre}-cockpit-h`} tabIndex={-1} class={c.mend ? 'text-sub text-ink' : 'sr-only'}>{c.title}</h3>
    {c.mend && c.diagnosis && <p data-testid={`${pre}-diagnosis`} class="cock-diagnosis">{keepYears(c.diagnosis)}</p>}
    {gated && c.loss && <p data-testid={`${pre}-why-line`} class="cock-reason">{c.loss}</p>}
    {gated && !loss && !('diagnosis' in c) && <Needed pre={pre} checks={checks} />}
    {loss && c.alone}
    {c.versions && (!gated || c.versions.list.length > 0) && <Versions pre={pre} {...c.versions} />}
    {c.callout}
    {stances && <Stances pre={pre} {...stances} tap={moved ? undefined : tap} onPick={(id) => { setTap(id); stances.onPick(id); }} />}
    {c.board ?? <><Trial c={c} stance={moved && stances?.now ? labelOf(stances.now) : undefined} held={held} used={used} />
    {(stances || c.most) && <Locks pre={pre} keeps={stances ? keepsOn(stances.keeps, c.levers) : []} most={c.most} />}
    {c.levers.some((g) => g.levers.length > 0) && <div class="cock-desk"><Desk testid={`${pre}-dock`} pre={pre} head="Slide up for more, down for less." groups={c.levers.map((g) => ({ ...g, levers: g.levers.map((x) => ({ ...x, moved: x.m.move !== 'As entered' })) }))} /></div>}</>}
    <div class="cock-act" data-testid={`${pre}-act`} aria-live="polite">
      <p data-testid={`${pre}-plan-count`} class={`cock-count ${ok ? 'text-good' : 'text-bad'}`}><span aria-hidden="true">{ok ? '✓' : '✗'}</span> {c.count}</p>
      {ok && c.asks && c.asks.n > 0 && met > 0 && <p data-testid={`${pre}-plan-asks`} class="cock-quiet">{openSaid(met, c.asks.n)}<span class="cock-above"> above</span><button type="button" data-testid={`${pre}-plan-review`} class="cock-review" onClick={c.asks.onReview}>Review</button></p>}
      {gated && ok && moved && <p data-testid={`${pre}-plan-opens`} class="cock-quiet">Use these changes to open the {c.paper}.</p>}
    </div>
    <RatioGrid pre={pre} checks={checks} benchmarks={c.benchmarks} />
    {c.under}
    {(moved || used) && <div data-testid={moved ? `${pre}-plan-steps` : `${pre}-used`} role={moved ? undefined : 'status'} class="cock-moves">
      <p class="font-medium text-ink">{moved ? 'Changes' : `Now in your ${c.paper}`}</p>
      {told && <p class="cock-said" data-testid={`${pre}-stance-says`}>{told}</p>}
      <MovedList of={c.changes} />
      {c.after}
      {!!c.effects?.length && <details class="cock-effects" data-testid={`${pre}-effects`}><summary><span>Effect on statements</span></summary><MovedList of={c.effects} /></details>}
    </div>}
    <div class="cock-notes">
      {c.notes}
      {whole && c.reading}
      {partNote(checks) && <p data-testid={`${pre}-part-note`}>{partNote(checks)}</p>}
    </div>
    {whole && c.cushion && <Cushion pre={pre} {...c.cushion} works={ok} floor={c.cushion.floor ?? floorOf(checks)} />}
    {!loss && c.ways}
    {whole && c.more && <div class="cock-more">{c.more}</div>}
    {!loss && c.alone}
  </section>;
}

/** The versions pinned over the sliders (PR-28): a tap goes to one, its name is typed where it stands, and any two or more
 * are read side by side. */
function Versions({ pre, list, most, nameMost, here, planned, suggest, onPlanned, onOpen, make, onList, compare }: VersionsProps & { pre: string }) {
  const [open, setOpen] = useState(false);
  const pin = () => {
    const taken = new Set(list.map((v) => v.name)), free = (t: string) => (taken.has(t) ? undefined : t);
    const v = make((suggest && free(suggest)) ?? [1, 2, 3, 4, 5].map((k) => `Version ${k}`).find((t) => free(t)) ?? 'Version');
    onList((l) => [...l, v]);
  };
  return <div class="cock-versions" data-testid={`${pre}-versions`}>
    <div class="cock-pins" role="group" aria-label="Versions of the plan">
      <button type="button" data-testid={`${pre}-pin-planned`} class="cock-pin" aria-pressed={planned} onClick={onPlanned}>As planned</button>
      {list.map((v) => (v === here ? <span key={v.id} data-testid={`${pre}-pin-${v.id}`} class="cock-pin" data-here>
        <PinName pre={pre} v={v} most={nameMost} rename={(t) => onList((l) => l.map((x) => (x.id === v.id ? { ...x, name: t } : x)))} />
        <button type="button" class="cock-x" aria-label={`Delete ${v.name}`} onClick={() => onList((l) => l.filter((x) => x.id !== v.id))}>×</button>
      </span> : <button key={v.id} type="button" data-testid={`${pre}-pin-${v.id}`} class="cock-pin" aria-pressed={false} onClick={() => onOpen(v)}>{v.name}</button>))}
      {list.length < most && !here && <button type="button" data-testid={`${pre}-pin-add`} class="cock-pin" data-add onClick={pin}>+ Pin version</button>}
      {list.length > 0 && <button type="button" data-testid={`${pre}-compare`} class="cock-pin" data-add aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close comparison' : 'Compare'}</button>}
    </div>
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
const labelOf = (id: StanceId) => STANCES.find((d) => d.id === id)!.label;
/** What the stance on the sliders is and does, in the tool's words, over its changes. */
function tellStance({ now: at, found, words, first }: StancesProps): string | undefined {
  const now = STANCES.find((d) => d.id === at), seat = now && found[now.id];
  if (!now || !seat) return undefined;
  const w = { ...now, ...words?.[now.id] };
  return [!seat.meets ? 'The closest arrangement found still misses a benchmark.' : !seat.works ? `Meets every benchmark as planned, but misses one with ${w.test}.` : w.says, first].filter(Boolean).join(' ');
}
/** The three stances (PR-25, UX-99.2a): each card says its own figures, and one that sets the same as a card before it says so. A tap sets the sliders. */
function Stances({ pre, found, done, now: at, onPick, keeps, tap }: StancesProps & { pre: string; tap?: StanceId }) {
  // Every lever kept as entered: there is nothing to search, so the cards say what to do and never wait on a worker.
  const shut = keeps.length > 0 && keeps.every((k) => k.on);
  const cards = STANCES.map((d, i) => { const x = shut ? undefined : found[d.id], like = x && STANCES.slice(0, i).find((e) => { const y = found[e.id]; return !!y && y.key !== undefined && y.key === x.key && y.works === x.works; });
    const state = shut ? UNLOCK : !x ? (done ? 'No plan found' : 'Working it out…') : like ? undefined : !x.meets ? 'Out of reach' : !x.works ? 'Meets as planned only' : x.asIs ? 'Already met' : undefined;
    return { ...d, x, on: at ? d.id === at : d.id === tap && !!x?.asIs, state, facts: like ? [`Same as ${like.label}`] : x?.facts ?? [] }; });
  return <div class="cock-stances" data-testid={`${pre}-stances`}>
    <div class="cock-cards" role="group" aria-label="Ways to meet the benchmarks">
      {cards.map((c) => <button key={c.id} type="button" data-testid={`${pre}-stance-${c.id}`} class="cock-card" aria-pressed={c.on} disabled={!c.x} data-state={shut ? 'shut' : !c.x ? 'wait' : c.x.works ? 'works' : 'short'}
        onClick={() => { if (c.x) onPick(c.id); }}><b>{c.label}</b>{c.facts.map((f) => <Fragment key={f}> <span class="num">{f.replace(/(₹[\d.,]+) (L|Cr)\b/g, '$1\u00a0$2')}</span></Fragment>)}{c.state && <> <span class="cock-state">{c.state}</span></>}</button>)}
    </div>
  </div>;
}

/** What a stance leaves as entered: closed, with how many are held on its row, so the sliders stay in view (UX-99.2c). */
function Locks({ pre, keeps, most }: { pre: string; keeps: StancesProps['keeps']; most?: ComponentChildren }) {
  const n = keeps.filter((k) => k.on).length;
  if (!keeps.length && !most) return null;
  return <details class="cock-locks" data-testid={`${pre}-locks`}><summary><span>Lock levers</span><span class="cock-quiet">{n ? `${n} kept as entered` : 'None'}</span></summary>
    {keeps.length > 0 && <div class="cock-keep" role="group" aria-label="Keep as entered">
      {keeps.map((k) => <button key={k.id} type="button" data-testid={`${pre}-lock-${k.id}`} aria-pressed={k.on} class="cock-chip" onClick={k.toggle}>{k.on && <Tick />}{k.name}</button>)}
    </div>}
    {most && <div class="cock-most">{most}</div>}
  </details>;
}

/** The ways to repay, a row a way (UX-96.7, UX-97.2, UX-99.2g): the name with what is paid, then the interest over the loan with met or missed. */
export function RepayWays({ pre, title = 'Repayment methods', rows, picked, onPick, held = false, children }: { pre: string; title?: string; rows: RepayWay[]; picked: string; onPick: (value: string) => void; held?: boolean; children?: ComponentChildren }) {
  if (rows.length < 2) return null;
  return <section class="cock-repay" data-testid={`${pre}-repayment`} aria-labelledby={`${pre}-repay-h`}>
    <h4 id={`${pre}-repay-h`}>{title}</h4>
    <div role="group" aria-labelledby={`${pre}-repay-h`} class="cock-ways">{rows.map((r) => <button key={r.value} type="button" data-testid={`${pre}-way-${r.value}`} aria-pressed={r.value === picked} disabled={held && r.value !== picked} class="cock-way" onClick={() => onPick(r.value)}>
      <b>{r.name}</b> <span class="cock-pay num">{r.pay}</span> <span class="cock-int"><span class="num">{r.cost}</span> total interest</span> <span class={`cock-pass ${r.meets ? 'text-good' : 'text-bad'}`}>{!r.meets ? '✗ Misses' : r.least ? '✓ Lowest interest' : '✓ Meets'}</span>
    </button>)}</div>
    {children}
  </section>;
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
        {c.aside && <span class="cock-aside num">{c.aside}</span>}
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

/** The shortfall of each miss in its worst year, in rupees, while the case does not stand; only on a desk with no diagnosis
 * sentence, which says the same (UX-104.4). */
function Needed({ pre, checks }: { pre: string; checks: CheckRow[] }) {
  const rows = checks.filter((c) => c.verdict === 'misses' && c.short);
  if (!rows.length) return null;
  return <details class="cock-fold" data-testid={`${pre}-needed`} open><summary><span>Shortfall against each benchmark</span></summary>
    <ul class="cock-fold-in space-y-1 text-sm">{rows.map((c) => <li key={c.id} data-testid={`${pre}-short-${c.id}`}><span class="font-medium text-ink">{RATIO_SHORT[c.id] ?? c.label}</span> <span class="text-ink-muted">{keepYears(c.short ?? '')}</span></li>)}</ul></details>;
}

/** The benchmark nearest to failing, by its share of its own level: "1.50 average DSCR floor". */
export function floorOf(checks: CheckRow[]): string | undefined {
  const gap = (c: CheckRow) => { const at = num(c.level), n = Number(c.value); return at && Number.isFinite(n) ? Math.abs(n - at) / at : Infinity; };
  const c = checks.filter((k) => k.verdict === 'meets').sort((a, b) => gap(a) - gap(b))[0], name = c && (RATIO_SHORT[c.id] ?? c.label);
  return c && gap(c) < Infinity ? `${num(c.level).toFixed(2)} ${/^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name} ${c.at === 'most' ? 'ceiling' : 'floor'}` : undefined;
}

/** How far each figure can slip, one at a time, before a benchmark is missed (PR-24, PR-27; engine/officer.ts `fragilityOf`);
 * a thin one says so. */
export function Cushion({ pre, room, works, waiting, cells: own, floor, full }: { pre: string; room?: Fragility; works: boolean; waiting: boolean; cells?: CushionCell[]; floor?: string; full?: string }) {
  const tone = room ? roomTones(room) : {}, two = (n: number) => String(+n.toFixed(2));
  const cells: CushionCell[] = own ?? [
    { id: 'sales' as const, name: 'Sales drop', v: room?.salesPct, text: (n: number) => (n ? `−${two(n)}%` : '0%') },
    { id: 'costs' as const, name: 'Cost rise', v: room?.costsPct, text: (n: number) => `${room?.costsCapped ? 'over ' : ''}+${n ? two(n) : '0.0'}%` },
    { id: 'rate' as const, name: 'ROI rise', v: room?.ratePoints, text: (n: number) => `${room?.rateCapped ? 'over ' : ''}+${n ? two(n) : '0.0'}%` }].map((c) => ({ id: c.id, name: c.name, tone: tone[c.id], ...(c.v !== undefined ? { text: c.text(c.v), nil: !c.v } : {}) }));
  const nil = cells.length > 0 && cells.every((c) => c.nil), open = works && (own ? own.some((c) => c.text !== undefined) : !!room);
  if (!open && !waiting) return <p class="cock-cushion cock-none" data-testid={`${pre}-cushion`}>Sensitivity shows here once every benchmark is met and the cash does not run out.</p>;
  return <section class="cock-cushion" data-testid={`${pre}-cushion`} aria-labelledby={`${pre}-cushion-h`}>
    <h4 id={`${pre}-cushion-h`}>Sensitivity: largest change before a benchmark is missed</h4>
    <dl>{cells.map((c) => { const t = open ? c.tone : undefined; return <div key={c.id} data-testid={`${pre}-room-${c.id}`} data-tone={t}>
      <dt>{c.name}</dt><dd class="num">{open && c.text !== undefined ? c.text : '…'}{t && t !== 'fine' && !(full && c.nil) && <small>{t === 'thin' ? 'Very low' : 'Low'}</small>}</dd>
    </div>; })}</dl>
    {open && full ? <p class="cock-floor" data-testid={`${pre}-floor`}>{full}</p> : open && nil && floor && <p class="cock-floor" data-testid={`${pre}-floor`}>At the {floor}: any drop misses a benchmark.</p>}
  </section>;
}
