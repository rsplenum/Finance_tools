/**
 * The poultry farm's page (SEO-TODO row 13): the reader picks broilers or layers, the birds (1,000 to 20,000) and five
 * figures in the farm's own terms; each move runs the farm again (engine/poultry.ts `poultryCase`, at illustrative 2026
 * prices) and works the whole project report and the lender's checks (industry-view.ts), the same engine the report runs.
 * Nothing is worked out here: this only reads the engine's figures into words, rows and the flock's 24 months.
 */
import { FLOCK_KINDS, FLOCK_SIZES, POULTRY_FACTS, POULTRY_START, broilerBatch, firstSale, flockMonths, layerMonth, layerRearing, poultryCase, poultryStart, workersOf,
  type FlockKind, type FlockState, type PoultryInputs } from '../../../engine/poultry';
import { inr } from '../../../engine/util';
import { POULTRY_FARM } from '../../../engine/data/industries/poultry-farm';
import { caseView, rs, type CaseView } from './industry-view';

export type PoultryKey = keyof PoultryInputs;
export { FLOCK_KINDS, FLOCK_SIZES, POULTRY_START };
const kg = (n: number) => `${inr(Math.round(n))} kg`;

export interface Slider { key: Exclude<PoultryKey, 'kind' | 'birds'>; label: string; min: number; max: number; step: number; show: (n: number) => string; spoken: (n: number) => string }
/** How each of the farm's own sliders reads; their ranges come from the industry contract (engine/data/industries/poultry-farm.ts). */
const SHOWN: Record<string, Pick<Slider, 'show' | 'spoken'>> = {
  salePrice: { show: (n) => `₹${n} a kg`, spoken: (n) => `${n} rupees a kilo` },
  fcr: { show: (n) => `${n.toFixed(2)} kg`, spoken: (n) => `${n} kilos of feed for a kilo of bird` },
  eggPrice: { show: (n) => `₹${n.toFixed(2)}`, spoken: (n) => `${n} rupees an egg` },
  feedGrams: { show: (n) => `${n} grams`, spoken: (n) => `${n} grams a day` },
  mortalityPct: { show: (n) => `${n}%`, spoken: (n) => `${n} percent` },
  chickPrice: { show: (n) => `₹${n}`, spoken: (n) => `${n} rupees a chick` },
  feedPrice: { show: (n) => `₹${n} a kg`, spoken: (n) => `${n} rupees a kilo` },
};
const LOAN: Slider[] = [
  { key: 'marginPct', label: 'Your own money', min: 5, max: 50, step: 1, show: (n) => `${n}% of the cost`, spoken: (n) => `${n} percent of the cost` },
  { key: 'ratePct', label: 'Interest rate', min: 7, max: 16, step: 0.25, show: (n) => `${n.toFixed(2)}%`, spoken: (n) => `${n} percent a year` },
  { key: 'years', label: 'Years to repay', min: 3, max: 7, step: 1, show: (n) => `${n} years`, spoken: (n) => `${n} years` },
];
/** Each kind's five, in the order a farmer thinks of them (the sale, the feed, the losses, the chick, the feed's price), then the loan. */
export const POULTRY_SLIDERS: Record<FlockKind, Slider[]> = Object.fromEntries(POULTRY_FARM.kinds!.map((k) => [k.key,
  [...k.sectorDrivers.map((d) => ({ key: d.key as Slider['key'], label: d.label, min: d.min, max: d.max, step: d.step, ...SHOWN[d.key] })), ...LOAN]])) as Record<FlockKind, Slider[]>;
export const KIND_LABEL: Record<FlockKind, string> = Object.fromEntries(POULTRY_FARM.kinds!.map((k) => [k.key, k.label])) as Record<FlockKind, string>;

/** A switch of kind: that kind's own starting figures, the birds and the loan kept. */
export const switchKind = (v: PoultryInputs, kind: FlockKind): PoultryInputs => ({ ...poultryStart(kind), birds: v.birds, marginPct: v.marginPct, ratePct: v.ratePct, years: v.years });
const startOf = (v: PoultryInputs) => poultryStart(v.kind);

export interface PoultryView extends CaseView {
  /** The figure under each control that it moves. */
  under: Partial<Record<PoultryKey, string>>;
  /** The changes from the starting figures, for the page's address and the report's link. */
  query: string;
}

/** The figures that differ from the page's opening ones, by name: the kind, then each figure the kind reads. */
export function changesOf(v: PoultryInputs): Partial<PoultryInputs> {
  const s = startOf(v), keys: PoultryKey[] = ['birds', ...POULTRY_SLIDERS[v.kind].map((x) => x.key)];
  return { ...(v.kind !== POULTRY_START.kind ? { kind: v.kind } : {}), ...Object.fromEntries(keys.filter((k) => v[k] !== s[k]).map((k) => [k, v[k]])) };
}
export const queryOf = (v: PoultryInputs) => new URLSearchParams(Object.entries(changesOf(v)).map(([k, n]) => [k, String(n)])).toString();

/** The farm as the reader has set it, worked by the engine; a reason only when the engine cannot work it. */
export function poultryView(v: PoultryInputs, today: Date): PoultryView | { reason: string } {
  const c = caseView(poultryCase(changesOf(v)), today);
  if ('reason' in c) return c;
  const w = workersOf(v.kind, v.birds), hired = w ? `${w} ${w === 1 ? 'worker' : 'workers'} hired` : 'Run by the family, no worker hired';
  const under: Partial<Record<PoultryKey, string>> = v.kind === 'broiler'
    ? { birds: `${hired}; ${POULTRY_FACTS.broiler.batchesAYear} batches a year`, fcr: `Feed a batch: ${kg(broilerBatch(v).feedKg)}`, feedPrice: `A batch’s chicks, feed and vaccines: ${rs(broilerBatch(v).cost)}` }
    : { birds: `${hired}; the next flock raised in its own shed`, feedGrams: `Feed a month, the flock: ${kg(layerMonth(v).feedKg)}`, chickPrice: `Raising a flock to its first egg: ${rs(layerRearing(v).total)}` };
  return { ...c, under: { ...under, marginPct: `Loan ${rs(c.loanAmount)}` }, query: queryOf(v) };
}

/** One row of the table by flock size, on the starting figures of the kind. */
export interface FlockRow { birds: number; cost: string; loan: string; emi: string; lowest: string; fit: string }
export function flockRows(today: Date, kind: FlockKind = POULTRY_START.kind): FlockRow[] {
  return FLOCK_SIZES.map((birds) => {
    const out = poultryView({ ...poultryStart(kind), birds }, today);
    if ('reason' in out) throw new Error(`The ${kind} farm of ${birds} birds did not work: ${out.reason}`);
    return { birds, cost: out.cost, loan: out.loan, emi: out.emi, lowest: out.lowest?.dscr ?? 'Not counted', fit: out.fit };
  });
}

/** A link's changes back into the farm's figures: a known kind, birds among the sizes, each figure of that kind in its range. */
export function poultryChangeOf(search: string): Partial<PoultryInputs> {
  const q = new URLSearchParams(search), out: Partial<PoultryInputs> = {}, num = (k: string) => { const raw = q.get(k); return raw === null ? NaN : Number(raw); };
  const kind = q.get('kind') as FlockKind | null;
  if (kind && FLOCK_KINDS.includes(kind)) out.kind = kind;
  const b = num('birds');
  if (FLOCK_SIZES.includes(b)) out.birds = b;
  POULTRY_SLIDERS[out.kind ?? POULTRY_START.kind].forEach((s) => { const n = num(s.key); if (Number.isFinite(n) && n >= s.min && n <= s.max) out[s.key] = n; });
  return out;
}

/** The farm's first 24 months for the picture: each shed's runs of months in one state, and the money in less out month by month. */
export interface Run { state: FlockState; from: number; to: number; batch?: number }
export interface FlockTimeline { kind: FlockKind; rows: { name: string; runs: Run[] }[]; net: number[]; high: number; outBefore: number; firstSale: number;
  /** Broilers: a batch's cost and its sale; layers: the eggs and the feed of a laying month. */
  money: { out: number; in: number } }
export const TIMELINE_MONTHS = 24;
function runsOf(states: FlockState[], batchOf?: (m: number) => number): Run[] {
  const runs: Run[] = [];
  states.forEach((s, i) => {
    const m = i + 1, b = batchOf?.(m), last = runs[runs.length - 1];
    if (last && last.state === s && last.batch === b) last.to = m; else runs.push({ state: s, from: m, to: m, ...(b !== undefined ? { batch: b } : {}) });
  });
  return runs;
}
export function flockTimeline(v: PoultryInputs): FlockTimeline {
  const ms = flockMonths(v, TIMELINE_MONTHS), net = ms.map((x) => x.cashIn - x.cashOut), from = firstSale(v.kind);
  const outBefore = -net.slice(0, from - 1).reduce((a, b) => a + b, 0);
  const rows = v.kind === 'broiler'
    ? [{ name: 'Broiler shed', runs: runsOf(ms.map((x) => x.house), (m) => Math.ceil(m / POULTRY_FACTS.broiler.batchMonths)) }]
    : [{ name: 'Grower shed', runs: runsOf(ms.map((x) => x.grower)) }, { name: 'Laying house', runs: runsOf(ms.map((x) => x.house)) }];
  const b = broilerBatch(v), l = layerMonth(v);
  return { kind: v.kind, rows, net, high: Math.max(...net.map(Math.abs)), outBefore, firstSale: from,
    money: v.kind === 'broiler' ? { out: b.cost, in: b.sales } : { out: l.feed, in: l.sales } };
}
export { POULTRY_FACTS };
