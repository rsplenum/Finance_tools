/**
 * The planning estimate's page (E1, E3), apart from the page (as dscr/model.ts): the six answers to the engine's input
 * (engine/architect.ts), and its answer to words, with the engine's exact figures beside them for the Excel copy. Pure,
 * no DOM. Every figure comes from the engine: the estimate, the five levels (the strip and Compare), the change from the
 * package, what the last change did and the drawer's rates are each worked out twice there; this file only words, groups
 * and orders them. The rooms' own sizes, and a new house's plot (E5), are typed in the page's unit and passed on in metres;
 * a room's size word (R1) is passed on as it is, Medium left out. Rooms added or taken out (R2) move the rooms' own sizes,
 * words, levels and items with them. The state, the questions and the changes are plan-state.ts's, re-exported here;
 * this file, with the library and the working, loads after the questions (plan-work.ts, UXR7).
 */
import {
  BATHS, CITIES, EXTRAS, FLOORS, FLOORS_ADDED, PARTS, R, abstractOf, billOf, WORK_KINDS, architect, assumedSoFar, changeOf, choicesFor, levelName, levelRuns, extentRuns, overPackage, planRooms,
  type ArchitectEstimate, type ArchitectInput, type Bhk, type Change, type Choice, type ExtraKind, type House, type Level, type LevelRuns, type ExtentRuns, type Line, type Part, type Room, type RoomKind, type SizeWord, type Stage, type WorkKind,
} from '../../../engine/architect';
import { overdueNote, todayIso } from '../../../engine/review';
import { CLASSES, FT_PER_M, LIBRARY_DATE, LIBRARY_REVIEW_BY, NOTES, PER, SOURCE, SPEND_SAVE, SQFT_PER_SQM, namesBrand, type ItemKind, type Note, type Unit } from '../../../engine/library';
import { inr, lakhCrore, rupeesWords } from '../../../engine/util';
import { fitted } from './choices';
import { followed, misfits, steelBand, type Misfit } from '../../../engine/estimate-links';
import { basementsOf, steelFor } from '../../../engine/architect-rules';
import { drawnOf, misfitDrawn, type DrawnView, type MisfitDrawn } from './drawing';
import { shedDrawnOf, type ShedDrawn } from './shed-drawing';
import { figureIn, scaleOf, unitHead } from '../money';
import { castWithTotal } from '../../../engine/cast';

export * from './plan-state';
import { BHK_CHOICES, HOLDS_CHOICES, withTake, LEVEL_NAMES, dmy, groupKey, inputOf, planNeeds, plotRange, plotSideOf, qtyText, same, sideOf, sideRange, sideUnit, type Made, type PlanState } from './plan-state';


// ---- Words ----

const UNIT_SHORT: Record<Unit, string> = { sqft: 'sq ft', sqm: 'sq m', rft: 'rft', m: 'm', nos: 'nos', set: 'set', lot: 'lot', kg: 'kg', cum: 'cum', bag: 'bag', litre: 'litres', tr: 'TR' };
const UNIT_RATE = PER;
export const unitText = (u: Unit) => UNIT_SHORT[u];
/** Whole rupees, grouped the Indian way. */
const rupees = (n: number) => inr(n);
/** A rate to the paisa where it has paise. */
const rateText = (n: number) => inr(n, Number.isInteger(n) ? 0 : 2);
/** A line's quantity as estimates show it: areas and lengths to two places, counts whole. */
const lineQty = (n: number, u: Unit) => (['nos', 'set', 'lot', 'bag', 'kg', 'litre', 'tr'].includes(u) && Number.isInteger(n) ? inr(n) : inr(n, 2));
export const rateWords = (n: number, u: Unit) => `₹${rateText(n)} ${UNIT_RATE[u]}`;
/** One rule for writing figures on screen (UX8, review finding 4): full rupees in tables, "₹" in the column head; a
 * summary chip (the strip, Compare) in lakh to two places, its unit in its group's head, so five fit across a phone. */
export const lakhs = (n: number) => inr(n / 1e5, 2);
/** The headline (UX8, review finding 5): as precise as the estimate, lakh to one place, crore to two; under a lakh to the
 * rupee. The bill and the documents keep the rupee, and the page says so. */
export const roundRupees = (n: number) => lakhCrore(n, { places: 1, about: false });
/** The kinds of item, on screen and in the documents alike: "Appliances" already names a section, so the kind takes
 * its own word (UX4, review finding 5; the documents since UX5, D-UX-87). */
const KIND_WORD: Record<ItemKind, string> = { fixed: 'Fixed works', movable: 'Movable items', appliance: 'Equipment' };
/** The engine writes the carpet area in a flag as a bare number ("yours is 1000"); on screen it is grouped as every figure is (UX4, finding 10). */
const groupedFlag = (t: string) => t.replace(/\byours is (\d{4,})\b/g, (_, n: string) => `yours is ${inr(Number(n))}`);
export const TITLE: Record<WorkKind, string> = { build: 'Estimate of cost of construction', extend: 'Estimate of cost of an extension', renovate: 'Estimate of cost of renovation', interiors: 'Estimate of cost of interiors and furnishing', commercial: 'Estimate of cost of construction of a commercial building', factory: 'Estimate of cost of a factory shed' };
/** A part on its own (D-UX-276): its document's title, and what its cost a sq ft is of. */
const PART_TITLE: Record<Part, string> = { kitchen: 'Estimate of cost of kitchen renovation', bathrooms: 'Estimate of cost of bathroom renovation', paint: 'Estimate of cost of painting' };
const PER_NAME: Record<ArchitectEstimate['per'], string> = { 'built-up': 'Built-up area', carpet: 'Carpet area', kitchen: 'The kitchen’s floor', bathrooms: 'The bathrooms’ floors', shed: 'The shed’s floor', block: 'Built-up area above the ground' };
/** What a part's drawing shows in colour (NEW4). */
const PART_WHAT: Record<Part, string> = { kitchen: 'The kitchen', bathrooms: 'The bathrooms', paint: 'Every room' };
/** A part's rooms, or null for every room. */
const partRooms = (e: ArchitectEstimate) => (e.part ? PARTS.find((x) => x.id === e.part)?.rooms ?? null : null);

/** A source, numbered in order of first use; `cls` is its class (1 to 4, R or O) in sources.json. */
export interface SourceView { id: string; no: number; what: string; url: string; cls: string }
export interface LineView {
  key: string; no: string; room: string; name: string; entry: string; item: string; spec: string;
  /** "Kajaria, Somany or equivalent", or the brand chosen. */
  brands: string; brand?: string; level: string; chosen: boolean;
  /** The level whose item the line takes, for the drawer's first choices (L1). */
  at: Level;
  qty: string; unit: string; rate: string; amount: string; n: { qty: number; rate: number; amount: number };
  kind: string; how: string; rateHow: string[]; sources: SourceView[]; note?: string; /** The day its rate was read on its page (E2). */ checked?: string;
  /** What the item is, why it costs what it does and what to check (T1), when its family has notes. */
  why?: WhyView;
}
/**
 * A line's or a section's Why? (T1, D-UX-34): notes in plain words, each under its label, shown only when tapped; their
 * sources in order of first use, our own rule said apart, and whether a note is still as reported.
 */
export interface WhyView { items: { label: string; text: string }[]; sources: { id: string; what: string; url: string }[]; own: boolean; reported: boolean }
export interface SectionView {
  id: string; no: number; name: string; on: boolean; slider: boolean; level: Level | null; levelName: string;
  amount: string; n: number; over?: { text: string; n: number };
  /** The section's amount in the package at the estimate's level: the list's order, steady while a slider moves (V1). */
  pkg: number;
  /** The section's main items at this level, in one line, and where they go. */
  spec: string; where: string;
  /** Lines with an item of the user's own, and lines at a room's own level; "Mixed (…)" when either is not nil. */
  mixed: number; mixedText: string; lines: LineView[];
  /** Where to spend, where to save (T1), when the section has a rule, on or off. */
  why?: WhyView;
  /** A line's item names a brand, so the brand notice goes with its items (D-BIZ-05); an open drawer's brands: `drawerBrands`. */
  brands: boolean;
}
/** A tier of how much work (ledger UX-26.2): its total with the user's other choices kept. */
/** A tier of how much work on the verdict; `just` for a part asked for alone (UX-27), never one of the four. */
/** A tier of how much work: `on` the sections it takes in and `adds` those the tier before it lacks, for its picture. */
export interface ExtentView { id: string; name: string; means: string; total: string; full: string; n: number; current: boolean; /** The kind’s own tier, before any switch: Professional’s “Put it back”. */ usual: boolean; just: boolean; on: string[]; adds: string[] }
/** A level: `floor` the floor its run lays in the main room, by the item's name, for its picture. */
export interface StripView { level: Level; name: string; total: string; full: string; n: number; current: boolean; floor: string | null }
export interface BarView { id: string; name: string; amount: string; n: number; width: number }
/** An assumption (NEW4): its value in brief and its reason in one sentence, read at a glance; the whole of both and the
 * sources on tap. `own`: what is said where it has no source of its own, or beside the sources where it is partly ours. */
export interface AssumedView { what: string; brief: string; shown: string; reason: string; why: string; sources: SourceView[]; own?: string }
/** A room in the list (A8): its size and area now, its sides as typed and as planned, its own level. */
export interface RoomView {
  id: string; name: string; size: string; area: string; typed: boolean; level: Level | null;
  /** The room's size word, its buttons' choice (none checked while the size is typed); null for the passage and the balcony. */
  word: SizeWord | null;
  /** The Code's minimum when the room is below it: flagged, never changed. */
  below?: string;
  /** R2: whether it can be taken out (a bedroom but a 1 RK's room, a bathroom but the last, the balcony, an added room); for a bedroom, whether a bathroom is attached to it. */
  out: boolean; bedroom: boolean; attached: boolean;
  /** The sides as typed (empty when not), and the planned ones for the fields' placeholders, in the page's unit. */
  l: string; b: string; planned: { l: string; b: string };
  /** Why a typed size is not used yet, or nothing. */
  bad?: string;
}
/** A part of the carpet area in the bar of shares (R1): its share in words, and its width on the bar out of 100. */
export interface ShareView { id: string; name: string; kind: RoomKind | 'walls'; share: string; width: number }
/** The size words for the buttons, in order. */
/** One amount in Compare: in lakh for the table, in full for its label; `mine` marks the level the estimate is at. */
export interface CompareCell { text: string; full: string; n: number; mine: boolean }
/** Compare (A8): each section on and the total, at the five levels as a package; "Yours" where the estimate differs. */
export interface CompareView { rows: { id: string; name: string; cells: CompareCell[]; yours?: string }[]; totals: CompareCell[]; yours?: string }
/** What changed (A8): the last change and what it did to the total, and the items it brought in. */
export interface ChangeView { text: string; n: number; items: string; /** The linked assumptions that moved with it (UX-39.3): "the lift and the steel". */ followed?: string }
/** A new house's stage for a construction loan (E5): its amount, its share of the total and the share paid by its end. */
export interface StageView { id: string; name: string; what: string; amount: string; n: number; share: string; upTo: string; /** Its share of the total and the share by its end, 0 to 1, for its bar. */ part: number; by: number }
/** A new house's plot for its fields (E5): the sides as typed and the planned ones, in the page's unit; why a typed size is not used yet. */
export interface PlotView { l: string; b: string; planned: { l: string; b: string }; own: boolean; bad?: string }
/** A new house's linked fields in Professional (UX-39.2): the rule's steel and the band that fits its floors, the rule's lift. */
export interface HouseRuleView { steel: string; band: string; lift: boolean; liftWhy: string }
export interface PlanView {
  /** Typed figures the rest of the case no longer fits (UX-39.3), each with the values that fit and its one-tap fix. */
  /** The figures outside the usual rules, each with its drawing as typed beside the usual (MODE1c). */
  misfits: (Misfit & { drawn?: MisfitDrawn })[];
  house?: HouseRuleView;
  /** A factory shed's width as the engine laid it out, in metres (EST9), held in Professional's box until typed over. */
  shed?: { w: string };
  /** A commercial building's basements and whether it has lifts, as the engine took them (EST10), held in Professional's boxes until typed over. */
  /** The rule's basements (the cars' need, never the typed count) and whether lifts are in: Professional's boxes. */
  block?: { basements: string; lift: boolean };
  summary: string; title: string; kind: string; home: string; city: string; area: string; bhk: string; level: string;
  /** "Carpet area", or "Built-up area" for a new house: the area typed and the one the cost a sq ft is of. */
  areaName: string;
  /** What the cost a sq ft is of: the area, or a part's own floor (D-UX-276). */
  perName: string;
  total: string; perSqft: string; words: string; n: { total: number; perSqft: number };
  /** The total as the headline shows it, rounded (UX8): `roundRupees`. */
  headline: string;
  /** The By section list's ruled total (POL3): the cast sections' sum, the total in whole rupees. */
  sectionsTotal: string;
  /** The unit the level and extent cards are in, as the headline set it (POL3): "₹ lakh", "₹ crore" or "₹". */
  unit: string;
  strip: StripView[]; /** How much work, a tier each; none for one part of a renovation. */ extent: ExtentView[]; bar: BarView[]; sections: SectionView[];
  rooms: RoomView[]; roomsNote?: string; compare: CompareView; change?: ChangeView;
  /** The bar of shares: each room's, the passage's and the inside walls' share of the carpet area (R1). */
  shares: ShareView[];
  /** The rooms that can be added (R2): a bedroom up to 5, a bathroom up to the limit, the balcony when taken out; the added rooms not yet in, in order (R2b). */
  add: { bedroom: boolean; bath: boolean; balcony: boolean; extras: { kind: ExtraKind; name: string }[] };
  /** A new house's stages, adding up to the total, the loan they are for (an extension's too, E5b), and a new house's plot. */
  stages?: StageView[]; loan?: 'construction' | 'extension'; plot?: PlotView;
  /** Fixed works, movable items and appliances, when there is more than fixed works. */
  split?: { label: string; amount: string; n: number }[];
  /** What to check (V1): the flags that can change the decision, shown with the answer, and the rest, one tap away; each largest first. */
  assumed: AssumedView[]; flags: string[]; notes: string[]; unpriced: string[];
  /** One line by the total: a planning estimate, its rates as reported on their date for the city, and how many lines were checked against their pages (E2). */
  ratesLine: string; ratesDate: string;
  /** One line under the total (L1): the chosen level's range, from the cheapest priced choice at it in every item to the dearest; empty with no items. */
  range: { text: string; low: number; high: number; lines: number; of: number };
  /** The range as a bar on screen (UX8, review finding 5): its ends rounded as the headline, the total's place on it in
   * per cent when it lies between them, and the words under it; absent when no item offers a choice. */
  rangeBar?: { low: string; high: string; at?: number; text: string };
  /** Every source the lines and the assumptions use, numbered in order of first use, and what each class means; on the page only. */
  sources: SourceView[]; classes: { id: string; means: string }[];
  /** The bill of quantities for quotes (E4a): each item once with its rooms and summed quantity; no rate or amount of ours. */
  bill: BillView[];
  /** Annex 1 by item (REP4): each item once at its rate, its quantity in every room added up, from the engine's `abstractOf`; where it goes is the bill's. */
  abstract: AbstractView[];
  /** What the estimate assumes, drawn (NEW4): the rooms as a plan, the height as a cut, a new house on its plot. */
  drawn?: DrawnView;
  /** A factory shed drawn (EST9b): from above on its plot and a cut across a span. */
  shedDrawn?: ShedDrawn;
  /** A part on its own: what is drawn in colour, as "Your kitchen". */
  partWhat?: string;
}
/** The bill's sections (E4a); `where` said once in the head when every line of the section goes to the same rooms (REP4), and blank on a line for the whole home. */
export interface BillView { no: number; name: string; where: string; lines: { no: string; item: string; where: string; qty: string; unit: string; u: Unit; n: { qty: number } }[] }
export interface AbstractView { no: number; name: string; amount: string; n: number; lines: { no: string; item: string; qty: string; unit: string; u: Unit; rate: string; amount: string; n: { qty: number; rate: number; amount: number } }[] }
/** `working`: every answer is in and the working is still loading (plan-work.ts). */
/** Before the six answers: what is assumed so far, each row the whole estimate’s own words (MODE4b). */
export interface EarlyView { what: string; brief: string; reason: string }
export interface PlanPreview { needs: string[]; blocked?: string; view?: PlanView; working?: true; early?: EarlyView[] }

/** The estimate so far: what is still needed, or the estimate in words. */
export function planPreview(state: PlanState): PlanPreview {
  // FLOW1: the page, the model and the papers read the case as its early choices leave it.
  const s = fitted(state), needs = planNeeds(s);
  if (needs.length) return { needs, early: assumedSoFar(inputOf(s)).map((a) => ({ what: a.what, brief: a.brief, reason: a.reason })) };
  const input = inputOf(s), e = architect(input);
  if (!('total' in e)) return stopped(e);
  const runs = levelRuns(input);
  if (isStop(runs)) return stopped(runs);
  const ext = extentRuns(input);
  if (isStop(ext)) return stopped(ext);
  const over = overPackage(input);
  if (isStop(over)) return stopped(over);
  // What the last change did, while the estimate is still the one it made; a change from no estimate says nothing.
  const c = s.change && same(s.change.after, input) ? changeOf(s.change.before, s.change.after) : undefined;
  if (c && 'blocked' in c) return stopped(c);
  const view = viewOf(s, e, runs, ext, over, c && 'by' in c ? { what: (s.change as Made).what, ...c } : undefined);
  if (view.change && s.change) {
    const was = architect(s.change.before);
    if ('total' in was) { const moved = followOf(was, e, input); if (moved) view.change.followed = moved; }
  }
  return { needs: [], view };
}
type Stop = { needs: string[] } | { blocked: string };
const isStop = (x: object): x is Stop => Array.isArray((x as { needs?: unknown }).needs) || typeof (x as { blocked?: unknown }).blocked === 'string';
const stopped = (x: Stop): PlanPreview => ('blocked' in x ? { needs: [], blocked: x.blocked } : { needs: x.needs });

/** The linked assumptions a change moved, by the rules (UX-39.3), in the page's words; a figure the reader typed is theirs, not followed. */
const FOLLOWS: Record<string, { said: string; own: (i: ArchitectInput) => boolean }> = {
  Lift: { said: 'the lift', own: (i) => i.lift !== undefined },
  Structure: { said: 'the steel', own: (i) => i.steel !== undefined },
  'The plot': { said: 'the plot', own: (i) => !!i.plot },
};
function followOf(was: ArchitectEstimate, e: ArchitectEstimate, input: ArchitectInput): string | undefined {
  const said = followed(was.assumptions, e.assumptions).flatMap((m) => (FOLLOWS[m.what] && !FOLLOWS[m.what].own(input) ? [FOLLOWS[m.what].said] : []));
  const text = said.length ? `${said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}` : said[0]} follow${said.length > 1 ? '' : 's'}` : undefined;
  return text && text[0].toUpperCase() + text.slice(1);
}

function viewOf(s: PlanState, e: ArchitectEstimate, runs: LevelRuns, ext: ExtentRuns, over: Record<string, number>, change?: Change & { what: string }): PlanView {
  const levels = runs.totals;
  const numbered = new Map<string, SourceView>();
  const sourceOf = (id: string): SourceView => {
    let v = numbered.get(id);
    if (!v) {
      const x = SOURCE[id];
      v = { id, no: numbered.size + 1, what: x?.what ?? id, url: x?.url ?? '', cls: x?.class ?? '' };
      numbered.set(id, v);
    }
    return v;
  };
  const pkg = levelName(e.level);
  let no = 0;
  const sections: SectionView[] = e.sections.map((t) => {
    const ls = e.lines.filter((l) => l.section === t.id);
    const sectionNo = t.on && ls.length ? ++no : 0;
    const lines = ls.map((l, i) => lineView(s, l, `${sectionNo}.${i + 1}`, sourceOf));
    const d = over[t.id] ?? 0;
    // Rooms at a level of their own, other than the section's, with a line in it that follows that level.
    const ownLevel = (room: string | null) => e.rooms.find((r) => r.id === room)?.level ?? null;
    const chosen = ls.filter((l) => l.chosen).length;
    const roomLevel = new Set(ls.filter((l) => !l.chosen && l.level !== null && ownLevel(l.room) !== null && ownLevel(l.room) !== t.level).map((l) => l.room)).size;
    const mixedText = [chosen ? `${chosen} chosen` : '', roomLevel ? `${roomLevel} room${roomLevel > 1 ? 's' : ''} at ${roomLevel > 1 ? 'their' : 'its'} own level` : ''].filter(Boolean).join(', ');
    return {
      id: t.id, no: sectionNo, name: t.name, on: t.on, slider: t.slider, level: t.level, levelName: t.level ? levelName(t.level) : '',
      amount: rupees(t.amount), n: t.amount, pkg: runs.sections[t.id]?.[e.level - 1] ?? t.amount,
      ...(Math.round(d) !== 0 ? { over: { text: `₹${rupees(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than ${pkg}`, n: d } } : {}),
      spec: specOf(ls), where: whereOf(ls, e), mixed: chosen + roomLevel, mixedText: mixedText ? `Mixed (${mixedText})` : '', lines,
      ...(SECTION_WHY.has(t.id) ? { why: SECTION_WHY.get(t.id) } : {}),
      brands: ls.some((l) => namesBrand(l.entryName, l.brands)),
    };
  });
  // The sections on, cast (engine/cast.ts) so their printed amounts add to the ruled total under them (POL3), as the papers do.
  const on = sections.filter((x) => x.on), cast = castWithTotal(on.map((x) => x.n));
  on.forEach((x, k) => { x.amount = rupees(cast.parts[k]); });
  const shown = sections.filter((x) => x.on && x.n > 0), most = Math.max(1, ...shown.map((x) => x.n));
  const bar = shown.map((x) => ({ id: x.id, name: x.name, amount: x.amount, n: x.n, width: Math.max(1, (x.n / most) * 100) }));
  const split = e.split.movable || e.split.appliance
    ? (['fixed', 'movable', 'appliance'] as ItemKind[]).filter((k) => e.split[k]).map((k) => ({ label: KIND_WORD[k], amount: rupees(e.split[k]), n: e.split[k] }))
    : undefined;
  const assumed = e.assumptions.map((a): AssumedView => ({ what: a.what, brief: a.brief, shown: a.shown, reason: a.reason, why: a.why, sources: a.src.filter((x) => x !== 'own').map(sourceOf),
    ...(a.src.length === 0 ? { own: 'Each item’s rate has its own source, listed with the item.' } : a.src.includes('own') ? { own: 'Our own rule, where no source gives one.' } : {}) }));
  const listed = CITIES.some((c) => c.id === e.city), city = listed ? e.cityName : 'Another place';
  // The area as typed: the carpet area, or a new house's built-up area.
  const sqm = e.house ? e.house.builtSqm : e.carpetSqm, sqft = e.house ? e.house.builtSqm * SQFT_PER_SQM : e.carpetSqft;
  const area = s.unit === 'sqm' ? `${qtyText(sqm)} sq m (${qtyText(sqft)} sq ft)` : `${qtyText(sqft)} sq ft (${qtyText(sqm)} sq m)`;
  const kind = e.part ? (PARTS.find((x) => x.id === e.part)?.name ?? WORK_KINDS[e.kind].label) : WORK_KINDS[e.kind].label, bhk = e.shed ? '' : e.block ? HOLDS_CHOICES.find((h) => h.value === e.block?.holds)?.label ?? '' : BHK_CHOICES.find((b) => b.value === e.bhk)?.label ?? e.bhk ?? '';
  const home = e.shed ? `${qtyText(e.shed.workers)} workers` : e.block ? `${e.block.floors} ${e.block.floors === 1 ? 'floor' : 'floors'}` : e.house ? (e.house.added ? `${FLOORS_ADDED[e.house.floors - 1].label} added` : FLOORS[e.house.floors - 1].label) : e.property === 'house' ? 'House' : 'Flat';
  const roomsNote = e.flags.find((f) => f.text.startsWith('With your sizes'))?.text, scale = scaleOf(e.total, 1);
  const h = e.house, band = h && !h.added ? steelBand(h.floors) : undefined;
  // Each note drawn as typed beside the same house with its usual figure taken: the engine's two estimates (MODE1c).
  const mis = misfits(inputOf(s), e).map((m) => {
    const u = architect(inputOf(withTake(s, m.take))), drawn = 'blocked' in u || 'needs' in u ? undefined : misfitDrawn(m.field, e, u, s.unit !== 'sqm');
    return drawn ? { ...m, drawn } : m;
  });
  return {
    misfits: mis, ...(e.shed ? { shed: { w: qtyText(e.shed.ruleW) } } : {}), ...(e.block ? { block: { basements: String(basementsOf({ ...inputOf(s), basements: undefined }) ?? 0), lift: e.block.lifts > 0 } } : {}),
    ...(h && band ? { house: { steel: qtyText(steelFor(h.floors)), band: `${qtyText(band.low)} to ${qtyText(band.high)}`, lift: h.floors >= R.house.lift.from, liftWhy: `A lift from ${R.house.lift.from} floors; the bye-laws ask for one from ${R.house.lift.atM} m.` } } : {}),
    rooms: roomsOf(s, e), ...(roomsNote ? { roomsNote } : {}), shares: sharesOf(e),
    add: addOf(s, e), compare: compareOf(e, runs, sections), ...(change ? { change: changeText(change) } : {}),
    ...(e.stages ? { stages: stageViews(e.stages), loan: e.house?.added ? 'extension' as const : 'construction' as const } : {}), ...(e.house && !e.house.added ? { plot: plotView(s, e.house) } : {}),
    // Each answer kept on one line (no-break spaces inside it), so a phone wraps only between answers.
    summary: [kind, ...(e.shed ? [] : [home]), city, s.unit === 'sqm' ? `${qtyText(sqm)} sq m` : `${qtyText(sqft)} sq ft`, e.shed ? home : bhk, pkg].map((x) => x.replace(/ /g, '\u00a0')).join(' · '),
    title: e.part ? PART_TITLE[e.part] : TITLE[e.kind], kind, home, city, area, bhk, level: pkg, areaName: e.shed ? 'Floor area' : e.house || e.block ? 'Built-up area' : 'Carpet area', perName: PER_NAME[e.per],
    sectionsTotal: rupees(cast.total), total: rupees(e.total), perSqft: rupees(e.perSqft), words: rupeesWords(e.total), n: { total: e.total, perSqft: e.perSqft }, headline: roundRupees(e.total),
    // The cards under the headline follow it (POL3): its unit and places, so "₹77.8 lakh" never stands over 77.77.
    unit: unitHead(scale),
    extent: ext.tiers.map((t, i) => {
      // What the tier adds to the one before it among the four; a part alone adds all it takes in.
      const before = !t.just && i > 0 ? ext.tiers[i - 1].on : [];
      return { id: t.id, name: t.name, means: t.means, total: figureIn(t.total, scale), full: rupees(t.total), n: t.total, current: t.id === ext.at, usual: t.id === ext.usual, just: t.just, on: t.on, adds: t.on.filter((x) => !before.includes(x)) };
    }),
    strip: levels.map((n, i) => ({ level: (i + 1) as Level, name: LEVEL_NAMES[i], total: figureIn(n, scale), full: rupees(n), n, current: i + 1 === e.level, floor: runs.floor[i] ?? null })),
    bar, sections, ...(split ? { split } : {}), assumed, flags: e.flags.filter((f) => f.decides && !(f.field && mis.some((m) => m.field === f.field))).map((f) => groupedFlag(f.text)), notes: e.flags.filter((f) => !f.decides).map((f) => groupedFlag(f.text)),
    unpriced: e.unpriced.map((u) => `${u.roomName}, ${u.name.toLowerCase()}: ${u.entryName}`),
    ratesLine: `A planning estimate: rates as reported on ${dmy(e.ratesDate)} for ${listed ? city : 'another place, at the six cities’ average'}; ${e.lines.filter((l) => l.checked).length} of the ${e.lines.length} rates checked against their source${overdueNote(LIBRARY_REVIEW_BY, todayIso()) ? `. ${overdueNote(LIBRARY_REVIEW_BY, todayIso()).replace(/\.$/, '')}` : ''}`,
    range: rangeOf(e, runs), ...rangeBarOf(e, runs), bill: billView(s, e), abstract: abstractView(s, e, sections),
    ...(e.shed ? { shedDrawn: shedDrawnOf(e.shed, s.unit !== 'sqm', { site: e.sections.some((x) => x.id === 'outside' && x.on), office: e.sections.some((x) => x.id === 'amenities' && x.on) }) } : {}),
    ...(e.shed || e.block ? {} : { drawn: drawnOf(e, s.unit !== 'sqm', partRooms(e), e.house ? !!s.sewer && s.kind === 'build' : false) }), ...(partRooms(e) ? { partWhat: PART_WHAT[e.part as Part] } : {}),
    ratesDate: dmy(LIBRARY_DATE), sources: [...numbered.values()],
    classes: Object.entries(CLASSES).filter(([id]) => [...numbered.values()].some((x) => x.cls === id)).map(([id, means]) => ({ id, means })),
  };
}

/**
 * The chosen level's range in one line (L1): the package at that level, from the cheapest priced choice at it in every item to
 * the dearest, and how many items offer more than one; "as a package" when the estimate is not the package. Empty when no
 * section is on.
 */
function rangeOf(e: ArchitectEstimate, runs: LevelRuns): PlanView['range'] {
  const r = runs.range, name = levelName(e.level), items = (n: number) => `${n} item${n === 1 ? '' : 's'}`;
  const at = `At ${name}${Math.abs(e.total - runs.totals[e.level - 1]) >= 0.005 ? ' as a package' : ''}`;
  const text = !r.of ? '' : r.lines
    ? `${at}, the choices run from ₹${rupees(r.low)} to ₹${rupees(r.high)}: the cheapest in each item to the dearest. ${r.lines} of the ${items(r.of)} offer a choice.`
    : `${at}, each of the ${items(r.of)} has one choice.`;
  return { text, low: r.low, high: r.high, lines: r.lines, of: r.of };
}

/** The range drawn (UX8): from the cheapest choice to the dearest, rounded as the headline, the total marked on it. */
function rangeBarOf(e: ArchitectEstimate, runs: LevelRuns): { rangeBar?: PlanView['rangeBar'] } {
  const r = runs.range;
  if (!r.of || !r.lines || !(r.high > r.low)) return {};
  const at = e.total >= r.low && e.total <= r.high ? ((e.total - r.low) / (r.high - r.low)) * 100 : undefined;
  const pkg = Math.abs(e.total - runs.totals[e.level - 1]) >= 0.005 ? ' as a package' : '';
  return { rangeBar: { low: roundRupees(r.low), high: roundRupees(r.high), ...(at === undefined ? {} : { at }),
    text: `At ${levelName(e.level)}${pkg}: the cheapest choice in each item to the dearest; ${r.lines} of the ${r.of} items offer one.` } };
}

/** The rooms that can be added (R2); a part's own kind of room only (D-UX-276). */
function addOf(s: PlanState, e: ArchitectEstimate): PlanView['add'] {
  if (e.kind === 'factory' || e.kind === 'commercial') return { bedroom: false, bath: false, balcony: false, extras: [] }; // A shed or a building has no rooms to add (EST9, EST10).
  const only = partRooms(e), may = (k: RoomKind) => !only || only.includes(k);
  return {
    bedroom: may('bedroom') && e.bhk !== '5', bath: may('bath') && e.rooms.filter((r) => r.kind === 'bath').length < BATHS.max,
    balcony: may('balcony') && R.programmes[e.bhk].balcony > 0 && s.balcony === false,
    extras: R.extras.filter((x) => may(x.kind) && !s.extras?.includes(x.kind)).map((x) => ({ kind: x.kind, name: x.name })),
  };
}

/** The rooms as planned or sized, in the page's unit, each with its own level; a part's own only (D-UX-276). */
function roomsOf(s: PlanState, e: ArchitectEstimate): RoomView[] {
  if (e.kind === 'factory' || e.kind === 'commercial') return []; // A shed or a building has no rooms to size (EST9, EST10).
  const ft = s.unit !== 'sqm', side = (m: number) => qtyText(ft ? m * FT_PER_M : m), unit = sideUnit(s.unit);
  const planned = new Map(planRooms(e.bhk, e.carpetSqm, s.roomWords, { baths: s.baths, balcony: s.balcony, extras: s.extras }, e.house).map((r) => [r.id, r]));
  const baths = e.rooms.filter((r) => r.kind === 'bath').length;
  const [lo, hi] = sideRange(s.unit), only = partRooms(e);
  return e.rooms.filter((r) => !only || only.includes(r.kind)).map((r) => {
    const typed = s.rooms[r.id] ?? { l: '', b: '' }, p = planned.get(r.id) ?? r;
    const l = sideOf(typed.l, s.unit), b = sideOf(typed.b, s.unit), any = !!(typed.l.trim() || typed.b.trim());
    const bad = !any ? undefined : l === null || b === null ? `Out of range. Type each side from ${lo} to ${hi} ${unit}.` : l === undefined || b === undefined ? 'One side is missing. Type both sides.' : undefined;
    return {
      id: r.id, name: r.name, size: `${side(r.l)} × ${side(r.b)} ${unit}`, area: ft ? `${inr(Math.round(r.sqm * SQFT_PER_SQM))} sq ft` : `${qtyText(r.sqm)} sq m`,
      typed: r.typed, level: r.level, word: r.word, l: typed.l, b: typed.b, planned: { l: side(p.l), b: side(p.b) }, ...(bad ? { bad } : {}),
      out: r.kind === 'bedroom' ? e.bhk !== '1RK' : r.kind === 'bath' ? baths > 1 : r.kind === 'balcony' || (EXTRAS as string[]).includes(r.kind), bedroom: r.kind === 'bedroom',
      attached: r.kind === 'bedroom' && e.rooms.some((x) => x.of === r.id),
      ...(e.below[r.id] ? { below: `Below the Code's ${e.below[r.id]} sq m (${inr(Math.round(e.below[r.id] * SQFT_PER_SQM))} sq ft) for this room.` } : {}),
    };
  });
}

/** The bar of shares: each part's share of the carpet area in whole per cent, and its width, the bar kept to 100 when sizes typed overrun it. */
function sharesOf(e: ArchitectEstimate): ShareView[] {
  // The kitchen or the bathrooms on their own: the whole home's shares are not theirs to show (FLOW1).
  if (partRooms(e)) return [];
  const sum = e.shares.reduce((t, x) => t + x.share, 0), full = Math.max(1, sum);
  return e.shares.map((x) => ({ id: x.id, name: x.name, kind: x.kind, share: `${Math.round(x.share * 100)}%`, width: (x.share / full) * 100 }));
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
/** The stages in words: each one's share of the total, and the share paid by its end. */
function stageViews(st: Stage[]): StageView[] {
  let upTo = 0;
  return st.map((x) => { upTo += x.share; return { id: x.id, name: x.name, what: x.what, amount: rupees(x.amount), n: x.amount, share: pct(x.share), upTo: pct(upTo), part: x.share, by: upTo }; });
}
/** The plot's fields: as typed, the planned sides for the placeholders, and why a typed size is not used yet. */
function plotView(s: PlanState, h: House): PlotView {
  const ft = s.unit !== 'sqm', side = (m: number) => qtyText(ft ? m * FT_PER_M : m), m = R.house.plot, unit = sideUnit(s.unit);
  const [lo, hi] = plotRange(s.unit), l = plotSideOf(s.plot.l, s.unit), b = plotSideOf(s.plot.b, s.unit), any = !!(s.plot.l.trim() || s.plot.b.trim());
  const bad = !any ? undefined : l === null || b === null ? `Out of range. Type each side from ${lo} to ${hi} ${unit}.` : l === undefined || b === undefined ? 'One side is missing. Type both sides.' : undefined;
  return { l: s.plot.l, b: s.plot.b, planned: { l: side(h.l + m.front + m.rear), b: side(h.b + 2 * m.side) }, own: h.plot.own, ...(bad ? { bad } : {}) };
}

/** Compare: each section that is on, and the total, at the five levels; the estimate's own level marked, and its own amount where it differs. */
function compareOf(e: ArchitectEstimate, runs: LevelRuns, sections: SectionView[]): CompareView {
  const cells = (ns: number[], at: number): CompareCell[] => ns.map((n, i) => ({ text: lakhs(n), full: rupees(n), n, mine: i + 1 === at }));
  const differs = (now: number, ns: number[], at: number) => Math.abs(now - ns[at - 1]) >= 0.005;
  const rows = sections.filter((x) => x.on && (runs.sections[x.id] ?? []).some((n) => n > 0)).map((x) => {
    const ns = runs.sections[x.id], at = x.level ?? e.level;
    return { id: x.id, name: x.name, cells: cells(ns, at), ...(differs(x.n, ns, at) ? { yours: `Yours: ₹${x.amount}` } : {}) };
  });
  return { rows, totals: cells(runs.totals, e.level), ...(differs(e.total, runs.totals, e.level) ? { yours: `Yours: ₹${rupees(e.total)}` } : {}) };
}

/** "Bathrooms to Luxury: ₹6,71,648 more", and the items it brought in, up to three; any it brought in without a rate yet. */
function changeText(c: Change & { what: string }): ChangeView {
  const names = [...new Set(c.swaps.flatMap((x) => (x.to ? [x.to] : [])))];
  const by = Math.round(c.by) === 0 ? 'no change in the total' : `₹${rupees(Math.abs(c.by))} ${c.by > 0 ? 'more' : 'less'}`;
  const others = c.others === undefined ? '' : `the other rooms ${+(Math.abs(c.others) * 100).toFixed(1)}% ${c.others < 0 ? 'smaller' : 'larger'}, `;
  const still = !c.unpriced?.length ? '' : c.unpriced.length === 1 ? `; the ${c.unpriced[0].toLowerCase()} is still to be priced` : `; ${c.unpriced.length} lines are still to be priced`;
  return { text: `${c.what}: ${others}${by}${still}`, n: c.by, items: names.length ? `${names.slice(0, 3).join(' · ')}${names.length > 3 ? ` · and ${names.length - 3} more` : ''}` : '' };
}

/** Words that carry meaning in a name, lower case, without punctuation or the small words of grammar. */
const GRAMMAR = new Set(['a', 'an', 'the', 'of', 'on', 'and', 'with', 'in', 'to', 'for', 'or']);
const wordsOf = (t: string) => t.toLowerCase().split(/[^\p{L}\p{N}×–-]+/u).filter((w) => w && !GRAMMAR.has(w));
/** Whether a specification says every word of its item's name (INK1b): the bill then prints the specification alone. */
export function restates(spec: string, item: string): boolean {
  const said = new Set(wordsOf(spec));
  return spec.toLowerCase().startsWith(item.split(',')[0].toLowerCase()) || wordsOf(item).every((w) => said.has(w));
}

/** The bill's lines in words (E4a): the item and its specification, its brands or the one chosen, then where it goes. */
function billView(s: PlanState, e: ArchitectEstimate): BillView[] {
  return billOf(e, s.brands).map((x, i) => {
    // The lines for the whole home first, then each set of rooms together, so the paper names them once for the lines under them (REP4).
    const placed = x.lines.map((l) => ({ l, where: placeOf(l.rooms, e) })), order = [...new Set(placed.map((p) => p.where))];
    placed.sort((a, b) => (a.where ? 1 + order.indexOf(a.where) : 0) - (b.where ? 1 + order.indexOf(b.where) : 0));
    const lines = placed.map(({ l, where }, j) => ({
      // The specification alone where it says the item's whole name again ("Deep cleaning. Deep cleaning of the whole home …",
      // "Matt porcelain slabs, 800 × 1600 mm. Large matt porcelain slabs 800 × 1600 mm …": INK1b, say it once); the brands as
      // examples, which the paper's top line says any make of the same quality may replace (REP4: "or equivalent" once).
      no: `${i + 1}.${j + 1}`, item: [restates(l.spec, l.item) ? '' : l.item, l.spec, l.brand ? `Brand: ${l.brand}` : l.brands.length ? `Such as ${l.brands.join(', ').replace(/, ([^,]*)$/, ' or $1')}` : ''].filter(Boolean).join('. '),
      where, qty: lineQty(l.qty, l.unit), unit: unitText(l.unit), u: l.unit, n: { qty: l.qty },
    }));
    // Every line to the same rooms: said once, in the head (REP4); the whole home is the paper's blank.
    // Not where the section's name says it already ("Kitchen: Kitchen", "Bathrooms: The bathrooms").
    const all = lines.length > 1 && lines.every((l) => l.where === lines[0].where) ? lines[0].where : '';
    const one = all && !x.name.toLowerCase().includes(all.toLowerCase().replace(/^the /, '')) ? all : '';
    const hoist = !!all;
    return { no: i + 1, name: x.name, where: one, lines: hoist ? lines.map((l) => ({ ...l, where: '' })) : lines };
  });
}

const PLURAL: Partial<Record<RoomKind, string>> = { bedroom: 'the bedrooms', bath: 'the bathrooms', balcony: 'the balconies', passage: 'the passages' };
/**
 * Where an item goes, said short (REP4, "say it once"): blank for the whole home (the paper says so once); "Every room";
 * every room of a kind as "the bathrooms"; most rooms as "Every room but …"; else the rooms by name, without "(attached)",
 * which the plan shows.
 */
export function placeOf(names: string[], e: ArchitectEstimate): string {
  const rooms = e.rooms.filter((r) => names.includes(r.name)), whole = names.some((n) => !e.rooms.some((r) => r.name === n));
  if (!rooms.length) return '';
  const said = (rs: Room[]) => [...new Set(e.rooms.map((r) => r.kind))].flatMap((k) => {
    const all = e.rooms.filter((r) => r.kind === k), got = rs.filter((r) => r.kind === k);
    return got.length > 1 && got.length === all.length && PLURAL[k] ? [PLURAL[k]!] : got.map((r) => r.name.replace(/ \(attached\)$/, '').toLowerCase());
  }).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const rest = e.rooms.filter((r) => !rooms.includes(r));
  const text = (!rest.length ? 'every room' : rest.length < rooms.length ? `every room but ${said(rest)}` : said(rooms)) + (whole ? `, and the whole ${e.property}` : '');
  return text[0].toUpperCase() + text.slice(1);
}

/** Annex 1 by item (REP4): the engine's abstract, numbered as the sections are on page 1. A line's own level is bound to
 * its item by a no-break space, so a narrow item column never wraps "(Luxury)" onto a row of its own (INK1b). */
function abstractView(s: PlanState, e: ArchitectEstimate, sections: SectionView[]): AbstractView[] {
  return abstractOf(e, s.brands).map((x) => {
    const no = sections.find((t) => t.id === x.id)?.no ?? 0;
    return {
      no, name: x.name, amount: rupees(x.amount), n: x.amount,
      lines: x.lines.map((l, j) => ({
        no: `${no}.${j + 1}`, item: `${l.item}${l.brand ? `, ${l.brand}` : ''}${l.level !== null && l.level !== e.level ? `\u00a0(${levelName(l.level)})` : ''}`,
        qty: lineQty(l.qty, l.unit), unit: unitText(l.unit), u: l.unit, rate: rateText(l.rate), amount: rupees(l.amount), n: { qty: l.qty, rate: l.rate, amount: l.amount },
      })),
    };
  });
}

function lineView(s: PlanState, l: Line, no: string, sourceOf: (id: string) => SourceView): LineView {
  const chosen = s.brands[l.key] && l.brands.includes(s.brands[l.key]) ? s.brands[l.key] : undefined;
  const brands = chosen ? `Brand: ${chosen}` : l.brands.length ? `${l.brands.join(', ')} or equivalent` : '';
  return {
    key: l.key, no, room: l.roomName, name: l.name, entry: l.entry, item: l.entryName, spec: l.spec, brands, ...(chosen ? { brand: chosen } : {}),
    level: l.level ? levelName(l.level) : '', chosen: l.chosen, at: l.at,
    qty: lineQty(l.qty, l.unit), unit: unitText(l.unit), rate: rateText(l.rate), amount: rupees(l.amount), n: { qty: l.qty, rate: l.rate, amount: l.amount },
    kind: KIND_WORD[l.kind], how: l.how, rateHow: l.rateHow, sources: l.sources.filter((x) => x !== 'own').map(sourceOf), ...(l.note ? { note: l.note } : {}), ...(l.checked ? { checked: l.checked } : {}),
    ...(FAMILY_WHY.has(l.family) ? { why: FAMILY_WHY.get(l.family) } : {}),
  };
}

/** Whether a line's rate was read on its pages (E2), with the day. */

/** The notes behind a Why?, each under its label (T1); their sources apart from our own rule, in order of first use. */
function whyOf(items: { label: string; note: Note }[]): WhyView {
  const ids = [...new Set(items.flatMap((x) => x.note.src))];
  return {
    items: items.map((x) => ({ label: x.label, text: x.note.text })),
    sources: ids.filter((id) => id !== 'own').map((id) => ({ id, what: SOURCE[id]?.what ?? id, url: SOURCE[id]?.url ?? '' })),
    own: ids.includes('own'), reported: items.some((x) => x.note.status === 'reported'),
  };
}
const NOTE_LABELS = [['what', 'What it is'], ['cost', 'Why it costs what it does'], ['check', 'What to check']] as const;
const FAMILY_WHY = new Map([...NOTES].map(([id, n]) => [id, whyOf(NOTE_LABELS.map(([k, label]) => ({ label, note: n[k] })))]));
const SECTION_WHY = new Map([...new Set(SPEND_SAVE.map((r) => r.section))].map((id) => [id, whyOf(SPEND_SAVE.filter((r) => r.section === id)
  .map((r) => ({ label: `${r.way === 'spend' ? 'Spend' : 'Save'} ${r.on ? `on ${r.on}` : 'here'}`, note: r })))]));

/** The section's main items, the largest first, in one line. */
function specOf(ls: Line[]): string {
  const names: string[] = [];
  for (const l of [...ls].sort((a, b) => b.amount - a.amount)) if (!names.includes(l.entryName)) names.push(l.entryName);
  return names.slice(0, 3).join(' · ');
}
/** Where the section's lines go: the rooms by name, up to three. */
function whereOf(ls: Line[], e: ArchitectEstimate): string {
  const rooms = [...new Set(ls.filter((l) => l.room !== null).map((l) => l.roomName))];
  const whole = `the whole ${e.property}`;
  if (!rooms.length) return ls.length ? `For ${whole}` : '';
  const named = rooms.length <= 3 ? rooms.join(', ').replace(/, ([^,]*)$/, ' and $1') : `${rooms.length} rooms`;
  return `In ${named}${ls.some((l) => l.room === null) ? `, and for ${whole}` : ''}`;
}


// ---- The item drawer ----

export interface RungView {
  id: string; name: string; spec: string; brands: string[]; rate: string; usable: boolean; current: boolean;
  /** "every level" for an item a family has at every level; "the level’s item" for the item its level names among others; else empty. */
  mark: string;
}
/** The choices at a level (L1), or the family's items at no level (`level` null). */
export interface ChoiceGroup { level: Level | null; title: string; open: boolean; choices: RungView[] }
export interface DrawerView {
  key: string; fixed: boolean;
  /**
   * The choices at the line's level first, "At Luxury: 6 choices", then each other level's, cheapest level first, and the
   * family's items at no level last; each item once. A group holding the line's item is open.
   */
  groups: ChoiceGroup[];
  how: { quantity: string; rate: string[]; amount: string };
}

/**
 * Whether an open drawer shows a brand (D-BIZ-05): the line's brands at its top, or a choice's chips or name in a group on
 * show (the first always; another while open, as it opened or as tapped). Only then does its section show the brand notice.
 */
export const drawerBrands = (l: LineView | undefined, d: DrawerView, open: Record<string, boolean>) =>
  !!l && (!!l.brands || d.groups.some((g) => (open[groupKey(d.key, g)] ?? g.open)
    && g.choices.some((x) => (x.usable && x.brands.length > 0) || namesBrand(x.name, x.brands))));

/** The drawer for one line of the estimate: the choices at its level and at the others (L1), and how it was worked out. */
export function drawerView(s: PlanState, v: PlanView, key: string): DrawerView | undefined {
  const line = v.sections.flatMap((x) => x.lines).find((l) => l.key === key);
  const c = line && choicesFor(inputOf(s), key);
  if (!line || !c) return undefined;
  const named = (lv: Level) => (c.fixed ? c.ladder[0] : c.ladder[lv - 1])?.id;
  const shown = new Set<string>(), groups: ChoiceGroup[] = [], units = new Set<Unit>(), rates: [RungView, number][] = [];
  const group = (level: Level | null, xs: Choice[]) => {
    const fresh = xs.filter((x) => !shown.has(x.id));
    if (!fresh.length) return;
    for (const x of fresh) shown.add(x.id);
    // Say it once (REP1): "choices" in the first group's head, each other's count alone.
    const n = groups.length ? `${fresh.length}` : `${fresh.length} choice${fresh.length === 1 ? '' : 's'}`;
    const title = level === null ? `Also in the library: ${n}` : `At ${LEVEL_NAMES[level - 1]}${level === s.level && level !== line.at ? ' (the package)' : ''}: ${n}`;
    groups.push({
      level, title, open: !groups.length || fresh.some((x) => x.id === line.entry),
      choices: fresh.map((x) => { if (x.rate !== null) units.add(x.unit); const r: RungView = {
        id: x.id, name: x.name, spec: x.spec, brands: x.brands, rate: x.rate === null ? 'No rate yet' : rateWords(x.rate, x.unit),
        usable: x.rate !== null, current: x.id === line.entry,
        mark: level === null || x.id !== named(level) ? '' : c.fixed ? 'every level' : fresh.length > 1 ? 'the level’s item' : '',
      }; if (x.rate !== null) rates.push([r, x.rate]); return r; }),
    });
  };
  for (const lv of [line.at, ...([1, 2, 3, 4, 5] as Level[]).filter((x) => x !== line.at)]) group(lv, c.levels[lv - 1]);
  group(null, c.others);
  // One unit for every choice: said once, in the first group's head ("₹85 a sq ft" stood on every choice).
  if (units.size === 1 && rates.length > 3) {
    const [u] = [...units];
    for (const [r, n] of rates) r.rate = `₹${rateText(n)}`;
    groups[0] = { ...groups[0], title: `${groups[0].title}, ₹ ${UNIT_RATE[u]}` };
  }
  return {
    key, fixed: c.fixed, groups,
    how: {
      quantity: line.how,
      rate: [...line.rateHow, `= ₹${line.rate} ${UNIT_RATE[unitOf(line.unit)]}`],
      amount: `${line.qty} ${line.unit} × ₹${line.rate} = ₹${line.amount}`,
    },
  };
}
const unitOf = (short: string) => (Object.keys(UNIT_SHORT) as Unit[]).find((u) => UNIT_SHORT[u] === short) ?? 'nos';

