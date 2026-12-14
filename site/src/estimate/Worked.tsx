/**
 * The estimate as a walk of six steps (FLOW3, D-UX-433, the STEP1 demo): the work, where, the home, the finish, the rooms,
 * then your estimate, the verdict's own page (UX-30.1). Each step asks its question as its heading with one line of why;
 * Continue names the boxes still empty, Back keeps every answer; the case so far stands on the right from 1024 px and
 * reads every answer back, a tap to change it; no figure beside the questions, the answer at the end. Simple shows the six questions as the only boxes; Professional shows
 * every assumption the estimate makes too, each a real box holding the engine's assumption from the first answer
 * (engine/data/architect.json, through `assumedSoFar`) until typed over, then "Yours" with Put it back. The pill turns the
 * view in place and never an answer. The plan is drawn under The rooms in both views (UX-26.3: never behind a menu).
 * The verdict page holds the verdict and nothing else (UX-26.1): the cost and its rate, how much work and how good as columns
 * to switch, what can change the decision, and the two next steps; under it, the papers (UX-29.1). Every figure is the engine's
 * (engine/architect.ts, through plan-model.ts); never "architect" on a screen (rule 21).
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { isoDate } from '../download';
import { planDoc } from './plan-document';
import { useStepPop } from '../worked/Sheet';
import { MAIN, QUIET, Reading } from '../worked/parts';
import { chars } from '../worked/answer/Headline';
import { Sheet } from '../worked/Sheet';
import { afterDraw, AssumedList, BUTTON, LINK_BUTTON, STEP_HEAD, TOOL_TITLE, Choice, FILLED, focusBox, goTo, LINK, useHeld, useKept } from '../fields';
import { Resume } from '../worked/Resume';
import { land } from '../land';
import { BD, Drawn, PlanShown, ShedDrawnBlock, type Laid } from './Drawn';
import { planSheetOf } from './plan-paper';
import { E } from './worked-words';
import { Stack, Total, type ReviewChapter, type ReviewLine } from '../worked/Review';
import { InlineChoice, InlineText } from '../worked/InlineEdit';
import { Empties, GO } from '../worked/go';
import { ModuleShell } from '../worked/ModuleShell';
import type { SheetFindings, SheetKpi } from '../worked/LiveSheet';
import { SHARED } from '../words';
import { ExampleHint, ExampleLink, ExampleScope, caseIn, entryOf, libraryOf, useExample } from '../LoadExample';
import { ESTIMATE_EXAMPLES } from './examples';
import { Compare, ExtentColumns, ExtentParts, Flags, HomeBoxes, LevelColumns, Misfits, Notes, PlanDownload, Question, Rooms, SectionLedger, Sections, Stages, areaProblem, askedIn, assumedRows, toTyped, type AskId } from './PlanEstimate';
import { BHK_CHOICES, CITY_CHOICES, EMPTY_PLAN, HOLDS_CHOICES, HOME_CHOICES, LEVEL_CHOICES, PART_CHOICES, WORK_CHOICES, builds, levelChoices, floorsQuestion, plainOf, areaOf, withExtent, withLevel, withBasements, basementsOf, boxRules, type PlanState, type Home, type BlockOwnKey } from './plan-state';
import { previewOf, useWork } from './plan-work';
import { sharePlan } from './shared';
import type { BudgetView } from './budget-view';
import type { PlanView } from './plan-model';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { useProWay } from '../worked/ProFields';
import { FlowMark, type Flow } from '../worked/Flow';
import { headInView } from '../worked/Rail';
import { MoreLine, ProSlot, countMore, keepPlace, type More } from '../worked/Assumed';
import { questionsLeft } from '../verdict';
import { Stop, StopLine, type StopFix } from '../worked/Stop';
import { STOP } from '../worked/stop-words';
import type { WorkKind } from '../../../engine/architect';

/** The cases to load (UX-8.5): the Pune flat first, then flats and houses of each size and level (examples.ts). */
const LIB = libraryOf(ESTIMATE_EXAMPLES);
const NEXT = FILLED.replace('sm:min-h-0', '');

type HeadId = 'work' | 'where' | 'home' | 'finish' | 'rooms' | 'cost';
/** The columns' unit, said once over the first row (the headline may read in crore). */
/** The cards' unit, as the headline set it (POL3). */
const Unit = (p: { v: string }) => <span class="font-normal text-ink-muted">{p.v}</span>;
/** The steps in order (the STEP1 demo): the city a step of its own; the level before the rooms, so the plan stands drawn when
 * the reader reaches it; your estimate last, the verdict's own page with the papers under it (UX-30.1). */
const HEADS: HeadId[] = ['work', 'where', 'home', 'finish', 'rooms', 'cost'];
const LAST: HeadId = 'cost';
/** A factory shed (EST9) and a commercial building (EST10) have no rooms to lay out: their step is left out. */
const ownWalk = (s: PlanState) => s.kind === 'factory' || s.kind === 'commercial';
const headsOf = (s: PlanState): HeadId[] => (ownWalk(s) ? HEADS.filter((h) => h !== 'rooms') : HEADS);
/** The six questions under their steps: a new house or an extension asks its floors where others ask flat or house. */
const asksOf = (s: PlanState, h: HeadId): AskId[] =>
  h === 'work' ? ['work'] : h === 'where' ? ['city'] : h === 'home' ? (s.kind === 'factory' ? ['area', 'workers'] : s.kind === 'commercial' ? ['floors', 'area', 'holds', 'basements'] : [builds(s.kind) ? 'floors' : 'home', 'area', 'bhk']) : h === 'finish' ? ['level'] : [];
const given = (s: PlanState, id: AskId): boolean => {
  switch (id) {
    case 'work': return !!s.kind;
    case 'floors': if (s.kind === 'commercial') { const n = plainOf(s.storeys ?? ''); return typeof n === 'number' && n > 0; } return !!s.floors;
    case 'home': return !!s.home;
    case 'city': return !!s.city;
    case 'area': { const n = areaOf(s); return typeof n === 'number' && n > 0; }
    case 'bhk': return !!s.bhk;
    case 'workers': { const n = plainOf(s.workers ?? ''); return typeof n === 'number' && n > 0; }
    case 'holds': return !!s.holds;
    case 'basements': return typeof basementsOf(s.basements) === 'number';
    case 'level': return !!s.level;
  }
};
/** An answer as the reader chose or typed it, in the words of the box's own choices (RAIL1's read-back). */
const labelOf = (all: readonly { value: string; label: string }[], v?: string | number) => all.find((x) => x.value === String(v))?.label ?? String(v ?? '');
const saidOf = (s: PlanState, id: AskId): string => {
  switch (id) {
    case 'work': return s.part ? labelOf(PART_CHOICES, s.part) : labelOf(WORK_CHOICES, s.kind);
    case 'floors': return s.kind === 'commercial' ? `${(s.storeys ?? '').trim()} ${plainOf(s.storeys ?? '') === 1 ? 'floor' : 'floors'}` : labelOf(floorsQuestion(s.kind).options, s.floors);
    case 'home': return labelOf(HOME_CHOICES, s.home);
    case 'city': return labelOf(CITY_CHOICES, s.city);
    case 'area': return `${s.area.trim()} ${s.unit === 'sqm' ? 'sq m' : 'sq ft'}`;
    case 'bhk': return labelOf(BHK_CHOICES, s.bhk);
    case 'workers': return `${(s.workers ?? '').trim()} workers`;
    case 'holds': return labelOf(HOLDS_CHOICES, s.holds);
    case 'basements': { const n = basementsOf(s.basements); return n === 0 ? 'None' : `${n} ${n === 1 ? 'basement' : 'basements'}`; }
    case 'level': return labelOf(LEVEL_CHOICES, s.level);
  }
};
const headOf = (id: AskId): HeadId => (id === 'work' ? 'work' : id === 'city' ? 'where' : id === 'level' ? 'finish' : 'home');
/** A step that asks one question has it as its heading; its box's own legend is then said to a screen reader only. */
const ONE: HeadId[] = ['work', 'where', 'finish'];
/** The rooms read back on the rail in the plan's own words ("2 bedrooms, living and dining, kitchen, 2 bathrooms, balcony"). */
const roomsSaid = (v: PlanView): string => assumedRows(v).find((r) => r.what === 'Rooms')?.value ?? `${v.rooms.length} rooms`;
/** A box the engine's stop points to, in the words of "Change …" (EDGE1): the six questions' and Professional's own. */
const BOX_NAME: Record<string, string> = { 'fld-work': 'the work', 'fld-floors': 'the floors', 'fld-home': 'flat or house', 'fld-city': 'the city', 'fld-bhk': 'the bedrooms',
  'fld-level': 'the level', 'fld-workers': 'the workers', 'fld-holds': 'what it holds', 'fld-basements': 'the basements', 'fld-height': 'the height', 'fld-width': 'the width',
  'fld-lift': 'the lift', 'fld-steel': 'the steel', 'fld-plot-l': 'the plot', 'fld-cars': 'the car spaces', 'fld-bay': 'the columns', 'fld-stairs': 'the stairs',
  'fld-glass': 'the glass', 'fld-commons': 'the common areas', rooms: 'the rooms' };
const BOX: Record<AskId, string> = { work: 'fld-work', floors: 'fld-floors', home: 'fld-home', city: 'fld-city', area: 'fld-carpet', bhk: 'fld-bhk', level: 'fld-level', workers: 'fld-workers', holds: 'fld-holds', basements: 'fld-basements' };

const NOUN: Record<WorkKind, string> = { build: 'new house', extend: 'extension', renovate: 'renovation', interiors: 'interiors', factory: 'factory shed', commercial: 'commercial building' };
const PART_NOUN: Record<string, string> = { kitchen: 'kitchen renovation', bathrooms: 'bathrooms renovation', paint: 'repainting' };
const nounOf = (s: PlanState) => (s.kind === 'renovate' && s.part ? PART_NOUN[s.part] ?? 'renovation' : s.kind ? NOUN[s.kind] : '');
/** "A Premium renovation", but "Premium interiors": interiors take no article. */
const what = (s: PlanState, level: string) => `${s.kind === 'interiors' && !s.part ? '' : 'A '}${level} ${nounOf(s)}`;

/**
 * Every assumption the estimate makes, on the step it belongs to (UX-39.2, D-UX-435): Professional shows each there, marked
 * assumed until changed. A box of its own where the reader can type over it; the rest as rows, read and sourced. An assumption
 * named nowhere here (a new one in the engine) stands with the home's rows, so none is ever left out.
 */
const BOXED: Record<HeadId, string[]> = { work: [], where: [], home: ['Ceiling height', 'The plot', 'Water', 'Lift', 'Structure', 'Floor to floor', 'Basements', 'Lifts'], finish: ['Sections', 'Stages'], rooms: ['Rooms', 'Bathrooms'], cost: [] };
const ROWS: Partial<Record<HeadId, string[]>> = { where: ['City', 'Rates'], finish: ['Doors and windows', 'Electrical points'] };
/** A commercial building's boxes on the home step (EST10, EST10b): its own, so a shed's plot, which has no box, stays a row. */
const BLOCK_BOXED = ['Floor to floor', 'Parking', 'Basements', 'Frame', 'Lifts', 'Stairs', 'Façade', 'Common areas', 'Plot'];
const boxedOf = (s: PlanState, h: HeadId) => (h === 'home' && s.kind === 'commercial' ? BLOCK_BOXED : BOXED[h]);
const PLACED = new Set([...Object.values(BOXED).flat(), ...Object.values(ROWS).flat()]);
const placed = (s: PlanState, w: string) => PLACED.has(w) || (s.kind === 'commercial' && BLOCK_BOXED.includes(w));
const rowNames = (s: PlanState, h: HeadId, all: string[]) => (h === 'home' ? all.filter((w) => !placed(s, w)) : all.filter((w) => ROWS[h]?.includes(w)));

/** The building's assumptions each with one own value (EST10b), by the box that takes it. */
const BLOCK_OWNED: Record<string, BlockOwnKey> = { Parking: 'cars', Frame: 'bay', Stairs: 'stairs', Façade: 'glass', 'Common areas': 'commons' };

let budgetLoad: Promise<typeof import('./budget-view')> | undefined;

export function EstimateWorked() {
  const [own, setOwn] = useState<PlanState>(EMPTY_PLAN);
  const [head, setHead] = useState<HeadId>('work');
  // KIT1 (UX-20.7): from the plan drawn or the verdict, a head opens in the one sheet over it; the reader stays.
  const pop = useStepPop(E.heads as Record<string, string>);
  const [past, setPast] = useState<PlanState[]>([]);
  const [cleared, setCleared] = useState<{ s: PlanState }>();
  const [budget, setBudget] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // The worked example (EXAMPLE1): loaded on a tap, a case of its own the page reads and changes while it is loaded; the
  // owner's own answers and their kept draft wait untouched, and Clear puts the page back as it was, undo alike.
  // Loaded, every answer is in: it opens on the last head with the cost in view (UX-29.2, as the DSCR goes to its answer);
  // Clear puts back the head the reader was on.
  const ex = useExample<PlanState, { past: PlanState[]; cleared?: { s: PlanState }; head: HeadId }>(own, setOwn, {
    make: (id) => entryOf(ESTIMATE_EXAMPLES, id).make(),
    snap: () => ({ past, cleared, head }),
    restore: (x) => { setPast(x.past); setCleared(x.cleared); setHead(x.head); },
    enter: () => { setPast([]); setCleared(undefined); setHead(LAST); toVerdict(); },
    blank: (x) => JSON.stringify(x) === JSON.stringify(EMPTY_PLAN),
    home: () => { setPast([]); setCleared(undefined); setHead('work'); },
  });
  const s = ex.s, setS = ex.set;
  // Kept answers wait on the Carry on card (MODE2): the page opens blank until the reader picks them up.
  const held = useHeld(), keptPlan = held.value<PlanState>('plan');
  useKept('plan', own, setOwn, EMPTY_PLAN, undefined, held);
  const [pro, setPro] = useProWay('estimate');
  const work = useWork(), p = useMemo(() => previewOf(s, work), [s, work]), v = p.view;
  // The rooms as laid out on the rooms step, moves and all (PLAN1): drawn again under the cost and in the papers, and only
  // while they are of the rooms the estimate now holds.
  const [laidNow, setLaidNow] = useState<Laid | null>(null);
  const planKey = useMemo(() => (v?.drawn ? JSON.stringify(v.drawn.plan.home) : ''), [v?.drawn]);
  const laidFor = laidNow && laidNow.key === planKey ? laidNow : null;
  const sheet = useMemo(() => (head === LAST && laidFor && v?.drawn ? planSheetOf(laidFor.l, v.drawn.plan, v.partWhat) : undefined), [head === LAST, laidFor, v?.drawn]);
  // A worked example is never offered to the typed quotation as the owner's plan.
  if (!ex.on) sharePlan(s, { first: p.needs.map(askedIn).find(Boolean), left: p.needs.length });

  // Every change is one step Undo takes back, Professional's edits too (they come as updaters, one or more a tap).
  const latest = useRef(s); latest.current = s;
  const record = (f: (x: PlanState) => PlanState) => {
    const prev = latest.current, next = f(prev);
    if (next === prev || JSON.stringify({ ...next, change: null }) === JSON.stringify({ ...prev, change: null })) return;
    // A new answer after Start over: its Undo is the bar’s now, so the line’s own goes (UX-38.3, say it once).
    latest.current = next; setPast((x) => [...x.slice(-19), prev]); setCleared(undefined); setS(next);
  };
  const change = (next: PlanState) => record(() => next);
  const undo = () => { const last = past[past.length - 1]; if (!last) return; setPast(past.slice(0, -1)); setS(last); };
  const startOver = () => { setCleared({ s }); setPast([]); setS(EMPTY_PLAN); setHead('work'); };

  // The heads: one open at a time; the rail, Back and Next, and a missing answer's chip open a head.
  const goHead = (id: HeadId) => {
    setHead(id);
    afterDraw(() => headInView(root.current, id, id === LAST));
  };
  // The papers are the verdict page's, under the verdict (UX-29.1, UX-30.1): its Download goes down to them.
  const toVerdict = () => afterDraw(() => land(root.current?.querySelector('[data-step="cost"]')));
  // An assumption with a box of its own (MODE2b): Professional on, The home opened, the box in view and in focus.
  // A shed's and a building's own words for their steps (EST9, EST10); a home's for the rest.
  const heads = headsOf(s), W = s.kind === 'factory' ? E.shed : s.kind === 'commercial' ? E.block : undefined;
  const headName = (h: HeadId): string => W?.heads[h] || E.heads[h], shortName = (h: HeadId): string => W?.short[h] || E.short[h], askOf = (h: HeadId): { q: string; why: string } => W?.asks[h] || E.asks[h];
  const toHomeBox = (to: string) => (e: Event) => { e.preventDefault(); setPro(true); if (head === 'rooms' || head === LAST) { pop.open('home', to); return; } setHead('home'); afterDraw(() => goTo(to)(new Event('click'))); };
  const goAsk = (id: AskId) => { if (head === LAST) { pop.open(headOf(id), BOX[id]); return; } setHead(headOf(id)); afterDraw(() => goTo(BOX[id])(new Event('click'))); };
  // The view turned in place (UX-24.5): what is in sight stays where it is.
  const toWay = (on: boolean) => keepPlace(root.current, () => setPro(on));

  const missing = heads.flatMap((h) => asksOf(s, h)).filter((id) => !given(s, id));
  // The engine stopped once every question was answered (EDGE1, UX-49.1): its own reason is said where the cost goes, with
  // the box that settles it, and the steps that draw from the cost say why they wait. Never "Working it out" once loaded.
  const stopNeeds = !v && !p.working && !missing.length ? p.needs : [], stopped = !v && (!!p.blocked || stopNeeds.length > 0);
  const fixOf = (need: string): StopFix | undefined => {
    const box = askedIn(need); if (!box) return undefined;
    const ask = (Object.keys(BOX) as AskId[]).find((id) => BOX[id] === box);
    const name = box === 'fld-carpet' ? (s.kind === 'factory' ? 'the floor area' : builds(s.kind) || s.kind === 'commercial' ? 'the built-up area' : 'the carpet area') : BOX_NAME[box] ?? 'the answer';
    return { label: STOP.change(name), go: (e) => { e.preventDefault(); if (box === 'rooms') goHead('rooms'); else if (ask) goAsk(ask); else toHomeBox(box)(e); } };
  };
  const fixes = stopNeeds.map(fixOf).filter((x): x is StopFix => !!x);
  const flow: Flow = { tool: 'estimate', at: v ? 'answer' : 'form', way: pro ? 'pro' : 'simple', left: p.needs.length };
  const assumedNow = v ? v.assumed : p.early ?? [];
  // A step's assumptions with no box, for the data review only (UX-48.4: never a read-only list on the step).
  const rowsOf = (h: HeadId) => {
    const names = rowNames(s, h, assumedNow.map((a) => a.what));
    return v ? assumedRows(v).filter((r) => names.includes(r.what)) : (p.early ?? []).filter((a) => names.includes(a.what)).map((a, i) => ({ id: String(i), what: a.what, value: a.brief, reason: a.reason }));
  };
  const why = (w: string) => (v?.assumed.find((a) => a.what === w) ?? p.early?.find((a) => a.what === w))?.reason;
  const moreOf = (h: HeadId): More => {
    // What Professional adds on the step: its boxes alone (UX-48.4). The basements are asked in both ways, so they are not one.
    const names = boxedOf(s, h).filter((w) => w !== 'Basements' && (assumedNow.some((a) => a.what === w) || (w === 'Lift' && !!boxRules(s).house) || (w === 'Lifts' && !!boxRules(s).block)));
    const some = (o: object) => Object.keys(o).length > 0;
    const mine = (w: string) => (w === 'Ceiling height' ? !!s.height.trim() : w === 'The plot' ? !!v?.plot?.own : w === 'Water' ? s.sewer
      : w === 'Lift' ? s.lift !== undefined : w === 'Structure' ? !!s.steel?.trim()
      : w === 'Floor to floor' ? !!s.height.trim() : w === 'Lifts' ? s.lift !== undefined : w === 'Plot' ? !!boxRules(s).block?.plot.own
      : w in BLOCK_OWNED ? !!s.own?.[BLOCK_OWNED[w]]?.trim()
      : w === 'Sections' ? some(s.sections) || some(s.sliders) || some(s.items)
      : w === 'Rooms' || w === 'Bathrooms' ? some(s.rooms) || some(s.roomLevels) || some(s.roomWords) || !!s.baths || s.balcony === false || !!s.extras?.length
      : false);
    const yours = names.filter(mine).length;
    return { assumed: names.length - yours, yours, optional: 0 };
  };

  // Professional's box for how much work (UX-26.2): the kind's own tier (the engine's, before any switch) until another is taken.
  // The four tiers, each taking in the one before, then the parts people ask for alone (UX-27), on one scale.
  const tiers = v?.extent ?? [], four = tiers.filter((x) => !x.just), alone = tiers.filter((x) => x.just), usual = four.find((x) => x.usual) ?? four[2], tier = tiers.find((x) => x.current);
  const topOf = Math.max(1, ...tiers.map((x) => x.n)), partTaken = alone.find((x) => x.current);
  // What the reading names: the part taken alone, or the kind of work at its level.
  const said = (level: string) => (partTaken ? E.partAt(partTaken.name, level) : what(s, level));
  const extentBox = v && usual && <div class="mt-8"><ProSlot id="pl-extent" mine={tier?.id !== usual.id} reason={E.extentWhy} onBack={() => change(withExtent(s, usual.id))}>
    <Choice name="fld-extent" legend={E.extentAsk} options={four.map((x) => ({ value: x.id, label: x.name, hint: x.means }))} value={tier?.just ? undefined : tier?.id}
      onChange={(id) => change(withExtent(s, id))} />
    {/* In a box of its own, so it keeps its gap from the four (the slot sets its first child flush). */}
    {alone.length > 0 && <div><Choice name="fld-extent-just" legend={E.extentJust} columns options={alone.map((x) => ({ value: x.id, label: x.name, hint: x.means }))}
      value={tier?.just ? tier.id : undefined} onChange={(id) => change(withExtent(s, id))} /></div>}
  </ProSlot></div>;

  const boxes = (h: HeadId) => asksOf(s, h).map((id) => <div key={id}>
    <Question id={id} s={s} update={record} toLevel={(l) => change(withLevel(s, l))} quiet={ONE.includes(h)} />
    {ex.on && <ExampleHint id={id} class="mt-1" />}
  </div>);
  // A step (the STEP1 demo): its question as the heading, one line of why, what Professional adds, then the boxes.
  const section = (h: HeadId) => h === LAST ? verdictPage() : pop.place(h, <section key={h} data-step={h} hidden={h !== head && pop.at !== h} aria-labelledby={`step-${h}-h`} class="@container">
    <h2 id={`step-${h}-h`} tabIndex={-1} class={pop.at === h ? 'sr-only' : STEP_HEAD}>{askOf(h).q}</h2>
    {pop.at !== h && <p class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{askOf(h).why}</p>}
    <MoreLine pre={`est-${h}`} more={moreOf(h)} pro={pro} onTurn={() => toWay(!pro)} />
    {boxes(h)}
    {h === 'home' && pro && <HomeBoxes s={s} v={v} update={record} why={why} />}
    {h === 'home' && v?.shedDrawn && <div class="mt-8 max-w-[44rem]"><ShedDrawnBlock v={v.shedDrawn} testid="est-shed-drawn" /></div>}
    {h === 'home' && v?.blockDrawn && <div class="mt-8 max-w-[44rem]"><ShedDrawnBlock v={v.blockDrawn} words={BD} testid="est-block-drawn" /></div>}
    {h === 'finish' && pro && v && <>
      {extentBox}
      <Sections s={s} v={v} update={record} />
      <Compare v={v} />
      {v.stages && <Stages v={v} />}
      <Notes v={v} />
      <p data-testid="pl-rates" class="mt-6 text-sm text-ink-muted">{v.ratesLine}</p>
    </>}
    {h === 'rooms' && (v ? <>
      {v.drawn && <Drawn v={v.drawn} rows={assumedRows(v)} act={{
        height: <button type="button" data-testid="est-drawn-height-change" class={LINK_BUTTON} onClick={toHomeBox('fld-height')}>{E.changeIt}</button>,
        ...(v.plot ? { plot: <button type="button" data-testid="est-drawn-plot-change" class={LINK_BUTTON} onClick={toHomeBox('fld-plot-l')}>{E.changeIt}</button> } : {}) }} testid="est-drawn" part={v.partWhat} onLaid={setLaidNow} />}
      <div class="mt-10"><Rooms s={s} v={v} update={record} simple={!pro} /></div>
    </> : stopped ? <StopLine testid="est-early" reason={p.blocked ? undefined : stopNeeds[0]} fix={fixes[0]} /> : <div data-testid="est-early" class="mt-4">
      <p class="text-base text-ink-muted">{E.planLater}</p>
    </div>)}
  </section>);
  const leftIn = (h: HeadId) => asksOf(s, h).filter((id) => !given(s, id)).length;
  // REVIEW2: each step a chapter of the data review. Its answers as chosen, a tap changing one where it is asked; the area
  // the engine cannot take on its line as typed, with its fix (D-UX-438); a room whose typed size is not used, flagged
  // with why; the step's assumptions; the rooms' shares of the carpet area and the sections to the ruled total, the engine's.
  const inlineForAsk = (id: AskId): ((done: () => void) => preact.ComponentChildren) | undefined => {
    if (id === 'area') return (done) => <InlineText label={E.named.area} unit={s.unit === 'sqm' ? 'sq m' : 'sq ft'} inputMode="decimal" value={s.area} onCommit={(area) => record((x) => ({ ...x, area }))} done={done} />;
    if (id === 'city') return (done) => <InlineChoice label={E.named.city} value={s.city} options={CITY_CHOICES} onPick={(city) => record((x) => ({ ...x, city }))} done={done} />;
    if (id === 'work') return (done) => <InlineChoice label={E.named.work} value={s.kind} options={WORK_CHOICES} onPick={(kind) => record((x) => ({ ...x, kind: kind as WorkKind }))} done={done} />;
    if (id === 'floors' && s.kind === 'commercial') return (done) => <InlineText label={E.named.floors} unit="floors" inputMode="numeric" value={s.storeys ?? ''} onCommit={(storeys) => record((x) => ({ ...x, storeys }))} done={done} />;
    if (id === 'basements') return (done) => <InlineText label={E.named.basements} unit="basements" inputMode="numeric" value={s.basements ?? ''} onCommit={(basements) => record((x) => withBasements(x, basements))} done={done} />;
    if (id === 'holds') return (done) => <InlineChoice label={E.named.holds} value={s.holds} options={HOLDS_CHOICES} onPick={(holds) => record((x) => ({ ...x, holds: holds as PlanState['holds'] }))} done={done} />;
    if (id === 'floors') return (done) => <InlineChoice label={E.named.floors} value={s.floors !== undefined ? String(s.floors) : undefined} options={floorsQuestion(s.kind).options} onPick={(floors) => record((x) => ({ ...x, floors: Number(floors) }))} done={done} />;
    if (id === 'home') return (done) => <InlineChoice label={E.named.home} value={s.home} options={HOME_CHOICES} onPick={(home) => record((x) => ({ ...x, home: home as Home }))} done={done} />;
    if (id === 'bhk') return (done) => <InlineChoice label={E.named.bhk} value={s.bhk} options={BHK_CHOICES} onPick={(bhk) => record((x) => ({ ...x, bhk: bhk as PlanState['bhk'] }))} done={done} />;
    if (id === 'workers') return (done) => <InlineText label={E.named.workers} unit="workers" inputMode="numeric" value={s.workers ?? ''} onCommit={(workers) => record((x) => ({ ...x, workers }))} done={done} />;
    if (id === 'level') return (done) => <InlineChoice label={E.named.level} value={String(s.level ?? '')} options={levelChoices(s.kind)} onPick={(l) => record((x) => withLevel(x, Number(l) as 1 | 2 | 3 | 4 | 5))} done={done} />;
    return undefined;
  };
  const linesIn = (h: HeadId): ReviewLine[] => {
    if (h === 'rooms') return v ? [{ key: 'rooms', label: E.named.rooms, text: roomsSaid(v), go: () => goHead('rooms') },
      ...v.rooms.filter((r) => r.bad || r.below).map((r) => ({ key: `room-${r.id}`, label: r.name, text: r.size, go: () => goHead('rooms'),
        ...(r.bad ? { limit: r.bad } : { note: { text: r.below!, quiet: true } }) }))] : [];
    const out: ReviewLine[] = asksOf(s, h).filter((id) => given(s, id)).map((id) => ({ key: id, label: E.named[id], text: saidOf(s, id), go: () => goAsk(id), inline: inlineForAsk(id) }));
    const area = areaProblem(s.area, s.kind);
    if (area && asksOf(s, h).includes('area')) out.push({ key: 'area', label: E.named.area, text: s.area, limit: area, counted: true, go: () => goAsk('area'), inline: inlineForAsk('area') });
    return out;
  };
  const sumsIn = (h: HeadId) => {
    if (!v) return undefined;
    if (h === 'rooms' && v.shares.length) return <Stack title={E.form.shares} testid="est-review-shares" parts={v.shares.map((x) => ({ label: x.name, n: x.width, text: x.share }))} />;
    if (h === LAST) return <>{v.sections.filter((x) => x.on && x.n > 0).map((x) => <Total key={x.id} label={x.name} value={`₹${x.amount}`} quiet />)}
      <Total label={E.form.total} value={`₹${v.sectionsTotal}`} testid="est-review-total" /></>;
    return undefined;
  };
  const chapters: ReviewChapter[] = heads.map((h) => ({ id: h, name: shortName(h), left: leftIn(h), done: h === 'rooms' || h === LAST ? !!v : !leftIn(h),
    lines: linesIn(h), sums: sumsIn(h), stop: h === LAST, ...(h === LAST && v ? { key: `₹${v.total}` } : {}),
    assumed: rowsOf(h).map((r) => ({ id: `${h}-${r.id}`, what: r.what, shown: r.value })) }));
  const at = heads.indexOf(head), prev = heads[at - 1], ahead = heads[at + 1];
  // The verdict page (UX-30.1): the verdict first, the papers under it; no head before it shows either.

  // The verdict (UX-26.1): the cost and its rate; how much work and how good, each a column to take; what can change the
  // decision; the papers and Fit my budget. Before the six answers, what is still needed, each a chip to its box.
  const side = v ? <div data-testid="est-verdict">
    <Reading q={E.asked} state="carries" pencil={false} text={<>{E.reading(said(v.level), '')[0]}<b data-fig data-testid="reading-total" style={chars(v.headline)}>{v.headline}</b></>}
      banker={E.perSqft(v.perSqft, v.perName.toLowerCase())} />
    {/* The reader's figures outside the usual rules, said once at the end in both ways, never enforced (Rahul, 09-12-2026). */}
    {head === LAST && <Misfits v={v} update={record} testid="est-misfits" all />}
    {/* The plan under the cost (PLAN1): the rooms as they stand on the rooms step, a tap back to change them. */}
    {head === LAST && v.drawn && <div class="mt-6"><PlanShown v={v.drawn} laid={laidFor} testid="est-plan" change={() => goHead('rooms')} /></div>}
    {v.extent.length > 0 && <div data-testid="est-extent" class="mt-6"><h3 class="flex justify-between gap-3 text-sm font-semibold text-ink">{E.extent}<Unit v={v.unit} /></h3>
      <ExtentColumns tiers={four} top={topOf} pick={(id) => change(withExtent(s, id))} />
      {alone.length > 0 && <ExtentParts tiers={alone} top={topOf} title={E.extentJust} pick={(id) => change(withExtent(s, id))} />}</div>}
    <div data-testid="est-levels" class="mt-6"><h3 class="flex justify-between gap-3 text-sm font-semibold text-ink">{E.levels}{v.extent.length ? null : <Unit v={v.unit} />}</h3><LevelColumns strip={v.strip} pick={(l) => change(withLevel(s, l))} /></div>
    <SectionLedger v={v} />
    <Flags v={v} />
    <div class="mt-6 flex flex-wrap items-center gap-2">
      {/* UXR1 B9: no "Download the estimate" here; the files are in one place, at the end. */}
      <button type="button" data-testid="budget" class={QUIET} onClick={() => setBudget(true)}>{E.budget}</button>
    </div>
  </div> : stopped ? <Stop testid="est-verdict" q={E.asked} needs={stopNeeds} blocked={p.blocked} fixes={fixes} /> : <div data-testid="est-verdict">
    <Reading q={E.asked} state="wait" pencil={false} text={p.blocked ?? (p.working || !missing.length ? E.wait : questionsLeft(missing.length))} />
    {!p.blocked && missing.length > 0 && <div class="mt-3">
      <p class="text-sm text-ink-muted">{E.still}</p>
      <ul class="mt-1.5 flex flex-wrap gap-2">{missing.map((id) => <li key={id}>
        <button type="button" data-testid={`est-need-${id}`} class="min-h-11 rounded-full border border-edge bg-field px-3 text-sm text-ink hover:bg-ink/6" onClick={() => goAsk(id)}>{E.named[id]}</button>
      </li>)}</ul>
    </div>}
  </div>;

  // The verdict page (UX-30.1): its heading for the rail and a reader's tools, the verdict first on the screen, then the
  // papers cleanly below it once there is a cost (UX-29.1) inside the middle column while the At a glance sheet rides beside it.
  const verdictPage = () => <section key={LAST} data-step={LAST} hidden={head !== LAST} aria-labelledby={`step-${LAST}-h`} class="ans-page mt-6">
    <h2 id={`step-${LAST}-h`} tabIndex={-1} class="sr-only">{E.heads[LAST]}</h2>
    {side}
    {v && head === LAST && <section id="est-download" aria-labelledby="est-download-h" class="mt-8 border-t border-line pt-6">
      <h2 id="est-download-h" class="text-sub font-semibold text-ink">{E.downloadTitle}</h2>
      <PlanDownload s={s} p={p} update={record} bare plan={sheet} />
      <p class="mt-6"><a href="#typed-path" data-testid="pl-to-typed" class={LINK} onClick={toTyped}>{E.typed}</a></p>
    </section>}
  </section>;

  // Continue (FLOW3; walk-and-space, repeat 2): it names the step's empty boxes first, one tap to each; a second press carries on.
  const [push, setPush] = useState(0), [warned, setWarned] = useState<HeadId>();
  const emptyOf = (h: HeadId) => asksOf(s, h).filter((id) => !given(s, id)).map((id) => ({ label: E.named[id], to: BOX[id] }));
  // One step a page in both ways (D-UX-435): Professional differs in what it shows and assumes, never in the walk.
  const pageEmpty = () => emptyOf(head);
  const empties = warned === head ? pageEmpty() : [];
  useEffect(() => {
    if (!push || head === LAST) return;
    const bad = !!root.current?.querySelector(`[data-step="${head}"] [aria-invalid="true"]`);
    if ((pageEmpty().length || bad) && warned !== head) { setWarned(head); return; }
    setWarned(undefined);
    if (ahead) goHead(ahead);
  }, [push]);
  const toEmpty = (to: string) => { const el = document.querySelector<HTMLElement>(`#${CSS.escape(to)}:is(input, select, textarea), #${CSS.escape(to)} input`); if (el) { el.scrollIntoView({ block: 'center' }); focusBox(el); } };

  const estKpis: SheetKpi[] = [
    { id: 'work', label: 'Work', value: s.kind ? WORK_CHOICES.find((w) => w.value === s.kind)?.label : undefined },
    { id: 'city', label: 'City', value: s.city ? CITY_CHOICES.find((c) => c.value === s.city)?.label : undefined },
    { id: 'area', label: 'Area', value: s.area.trim() ? `${s.area.trim()} ${s.unit === 'sqm' ? 'sq m' : 'sq ft'}` : undefined },
    { id: 'level', label: 'Finish', value: s.level !== undefined ? LEVEL_CHOICES.find((l) => l.value === String(s.level))?.label : undefined },
  ];
  // WS2: the rail ends with the estimate's pages, the download's own.
  const estAtEnd = head === LAST && !!v;
  const estPaper = useMemo(() => (estAtEnd ? planDoc(s, p, isoDate(new Date()), sheet) : undefined), [estAtEnd, s, p, sheet]);
  const estFindings: SheetFindings | undefined = head === LAST && v ? {
    kpis: [
      { id: 'total', label: 'Estimated cost', value: v.total, tone: 'good' },
      { id: 'rate', label: 'Per sq unit', value: v.perSqft },
      { id: 'level', label: 'Finish', value: s.level !== undefined ? LEVEL_CHOICES.find((l) => l.value === String(s.level))?.label : undefined },
    ],
    // UXR1 A4: these are rupee cost heads, so the rail calls them what they are, never "Key ratios".
    ratiosTitle: 'Biggest costs',
    ratios: v.bar.slice(0, 6).map((b) => ({
      id: b.id,
      label: b.name,
      value: `₹${b.amount}`,
    })),
  } : undefined;

  return <ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}><div ref={root} data-testid="report" data-across data-mode={pro ? 'pro' : 'simple'} data-example={ex.on || undefined} class="pb-6">
    <FlowMark f={flow} />
    <ModuleShell
      wide={head === LAST}
      steps={heads.map((h, idx) => ({ id: h, name: shortName(h), full: headName(h), done: !!chapters[idx]?.done }))}
      at={at}
      onGo={(i) => goHead(heads[i])}
      barLabel="Steps of the estimate"
      barTid={(id) => `est-bar-${id}`}
      sheet={{
        chapters,
        title: v?.title,
        untitled: stopped && nounOf(s) ? STOP.untitled(nounOf(s)) : E.form.untitled,
        subtitle: s.area.trim() ? `${s.area.trim()} ${s.unit === 'sqm' ? 'sq m' : 'sq ft'}` : undefined,
        label: E.form.rail,
        tid: (id) => `est-head-${id}`,
        left: missing.length,
        leftTid: 'est-left',
        sheet: E.form.sheet,
        endWord: E.form.end,
        all: head === LAST,
        kpis: estKpis,
        findings: estFindings,
        paper: estPaper && { doc: estPaper, what: 'the estimate', head: "The estimate's pages", tid: 'est-sheet-pages' },
      }}
      head={<>
    <h1 id="est-title" tabIndex={-1} class={TOOL_TITLE}>{E.title}</h1>
    <ModeRow actions={<>
      {(ex.on || (!held.on && !past.length && !cleared && JSON.stringify(s) === JSON.stringify(EMPTY_PLAN))) && <ExampleLink lib={LIB} onLoad={ex.load} onClear={ex.clear} row />}
      {past.length > 0 && <button type="button" data-testid="undo" class={LINK_BUTTON} onClick={undo}>{E.undo}</button>}
      {!ex.on && JSON.stringify(s) !== JSON.stringify(EMPTY_PLAN) && <button type="button" data-testid="pl-clear" class={LINK_BUTTON} onClick={startOver}>{E.over}</button>}
      {cleared && <p role="status" class="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">{E.overDone}
        <button type="button" data-testid="pl-clear-undo" class={LINK_BUTTON} onClick={() => { setS(cleared.s); setCleared(undefined); }}>{E.undo}</button></p>}
    </>}><ModeSwitch ways={[['simple', E.simple], ['pro', E.pro]]} at={pro ? 'pro' : 'simple'} label={E.modes} extraCount={head === LAST ? 0 : countMore(moreOf(head))} onPick={(m) => toWay(m === 'pro')} /></ModeRow>
    {!ex.on && <Resume held={held} lines={keptPlan && [keptPlan.city, keptPlan.area.trim() ? `${keptPlan.area} ${keptPlan.unit === 'sqm' ? 'sq m' : 'sq ft'}` : undefined]} class="mt-4" />}
    </>}>
        <div id="six-questions" class="mt-6 lg:mt-8">{heads.filter((h) => h !== LAST).map(section)}</div>{pop.sheet}
        {verdictPage()}
        {/* Continue, then Back, under the boxes (the STEP1 demo); on the rooms, the way on to your estimate. */}
        <div class="no-print mt-10 max-w-[40rem]">
          <Empties list={empties} onGo={toEmpty} testid="est-empty" />
          <div class="flex flex-wrap items-center gap-2">
            {ahead === LAST ? <button type="button" data-testid="est-next" class={NEXT} onClick={() => goHead(LAST)}>{E.form.see}</button>
              : ahead && <button type="button" data-testid="est-next" class={NEXT} onClick={() => setPush((n) => n + 1)}>{warned === head ? GO.anyway : GO.next}</button>}
            {prev && <button type="button" data-testid="est-back" class={BUTTON} onClick={() => { setWarned(undefined); goHead(prev); }}>{E.form.back}</button>}
          </div>
        </div>
        {/* What changed (A8): the last change and what it did to the cost, at the foot of the form while it is in sight, so a
            change deep in a head shows its effect beside it on a phone; said aloud as it comes, and undone in one tap. */}
        {v && <div class={`sticky bottom-0 z-10 -mx-4 mt-6 flex items-center gap-2 border-t border-line bg-canvas px-4 py-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0 ${v.change ? '' : 'sr-only'}`}>
          <p data-testid="pl-what-changed" aria-live="polite" class="min-w-0 flex-1 line-clamp-2 text-sm text-ink">{v.change && <>
            <span class="font-medium">{v.change.text}</span>{v.change.items && <span class="text-ink-muted"> · {v.change.items}</span>}{v.change.followed && <span data-testid="pl-followed" class="text-ink-muted"> · {v.change.followed}</span>}
          </>}</p>
          {v.change && past.length > 0 && <button type="button" data-testid="pl-change-undo" class={`shrink-0 ${BUTTON}`} onClick={undo}>{E.undo}</button>}
        </div>}
    </ModuleShell>
    {budget && v && <Budget s={s} onClose={() => setBudget(false)} change={change} />}
  </div></ExampleScope>;
}

/** Fit my budget: the amount, then the engine's whole options, each taken in one tap and undone in one. */
function Budget({ s, onClose, change }: { s: PlanState; onClose: () => void; change: (s: PlanState) => void }) {
  const [t, setT] = useState(''), [said, setSaid] = useState<string>(), [b, setB] = useState<BudgetView>(), [taken, setTaken] = useState<{ before: PlanState; way: string }>();
  const see = async () => {
    const m = await (budgetLoad ??= import('./budget-view'));
    if (m.budgetOf(t) === undefined) { setSaid(E.budgetBad); return; }
    setSaid(undefined); setB(m.budgetView(s, t));
  };
  return <Sheet title={E.budgetSheet} onClose={onClose} testid="budget-sheet">
    <label for="fld-budget" class="block text-base font-medium text-ink">{E.budgetAsk}</label>
    <p class="text-sm text-ink-muted">{E.budgetHint}</p>
    <div class="mt-2 flex flex-wrap items-center gap-2">
      <div class="relative"><span aria-hidden="true" class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xl text-ink-muted">₹</span>
        <input id="fld-budget" data-testid="budget-in" type="text" inputMode="decimal" autoComplete="off" value={t} aria-invalid={!!said} aria-describedby="budget-said"
          onInput={(e) => { setT((e.currentTarget as HTMLInputElement).value); setSaid(undefined); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void see(); } }}
          class="min-h-12 w-48 rounded-control border border-edge bg-field pl-9 pr-3 text-xl font-semibold text-ink num outline-none focus:border-focus focus:ring-2 focus:ring-focus" /></div>
      <button type="button" data-testid="budget-see" class={MAIN} onClick={() => void see()}>{E.budgetSee}</button>
    </div>
    <p id="budget-said" aria-live="polite" class={`mt-1 min-h-6 text-base ${said ? 'font-medium text-bad' : 'text-ink-muted'}`}>{said ?? (b ? b.line : '')}</p>
    {b && b.ways.length > 0 && <ul data-testid="budget-ways" class="mt-3 space-y-3">{b.ways.map((w) => {
      const on = taken?.way === w.way;
      return <li key={w.way} data-testid={`budget-way-${w.way}`} class="rounded-card border border-line bg-field px-4 py-3">
        <p class="text-lg font-semibold text-ink">{w.title}</p>
        <p class="mt-0.5 text-sm text-ink-muted">{w.why}</p>
        <p class="mt-2 text-base text-ink num"><span class="text-ink-muted line-through">{w.was}</span> → <span class="font-semibold">{w.becomes}</span></p>
        <button type="button" data-testid={`budget-take-${w.way}`} class={`${QUIET} mt-1`} disabled={!!taken && !on}
          onClick={() => { if (on) { change(taken!.before); setTaken(undefined); } else { setTaken({ before: s, way: w.way }); change(w.apply(s)); } }}>{on ? E.taken : E.take}</button>
      </li>;
    })}</ul>}
  </Sheet>;
}

export type { PlanView };
