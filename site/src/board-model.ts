/**
 * The board's words for a lender's levels (D-UX-51) and "Make it viable" (D-UX-52), shared by the project report
 * (report/model.ts) and the CMA (cma/viable.ts): each ratio as a bar against its level, each lever's card and slider.
 * Words only: every figure comes from the engine (engine/ratios.ts, engine/cma-plan.ts).
 */
import { isNear, LEVELS, nearCheck, type Case, type Levels, type PartCure, type RatioCheck, type RatioId, type Shortfall } from '../../engine/ratios';
import { inr } from '../../engine/util';
import { fault, figureOf } from './words';

const rupees = (x: number) => inr(x);

/** A ratio against its level (D-UX-51), in words: the level, its worst year, and whether it meets. */
export interface CheckRow {
  id: string; label: string; level: string; worst: string; verdict: 'meets' | 'misses' | 'wait';
  /** A miss by less than the near share of its benchmark (D-POL-66): still `misses`, its chip "Near". */
  near?: boolean;
  /** The ratio alone, as `worst` begins: the figure its verdict is on (`decides`; for the average DSCR with a last part
   * year the lower of its two readings, D-POL-25), for a score in a few words (the report's sliders). None while it cannot be read. */
  value?: string;
  /** The last part year `value` leaves out, when it is the average DSCR without that year (D-POL-25), to say in its label. */
  part?: string;
  /** Beside `value` when it leaves a part year out: which one, and the average over every year (UX-99.8). */
  aside?: string;
  /** The bar (MV2b): the ratio's length on a track from 0 to twice its level, so the level sits at the middle; 0 to 100. */
  bar: number; at: 'least' | 'most';
  /** When it misses: the rupees its worst year needs, in words (engine/ratios.ts). */
  short?: string;
  /** The default benchmark, when the user changed this one (BEN1), and whether theirs is looser. */
  byDefault?: string; looser?: boolean;
  /** A new unit's part first year on the row, shown and not judged; `partNote` says why once (POL4b). */
  partFirst?: string;
  /** FIND2 (D-POL-58): the part first year's DSCR under its benchmark and the cure that fits, said once in `partNote`. */
  cure?: string;
}

/** Each ratio by its name as lenders say it, never its definition (Rahul, 16-12-2026, UX-63.1 and 63.2: "use ratio names only like
 * current ratio … Use TOL/TNW instead of the full form"): the score under every desk (the report, the CMA, the DSCR, the
 * projections; REV43e), the sensitivity's and the benchmarks table. */
export const RATIO_SHORT: Record<string, string> = {
  dscrAverage: 'Average DSCR', dscrLowest: 'Lowest DSCR', interestCover: 'Interest cover', tolTnw: 'TOL/TNW',
  debtEquity: 'Debt-equity', facr: 'Fixed-asset cover', currentRatio: 'Current ratio', securityCover: 'Security cover',
  average: 'Average DSCR', lowest: 'Lowest DSCR', iscr: 'ISCR', mpbf: 'Limit within MPBF', cash: 'Closing cash', fund: 'Net long-term funds',
};

export const levelText = (c: RatioCheck) => `${c.level.toFixed(2)} or ${c.at === 'least' ? 'more' : 'less'}`;
/** A ratio to two places, or four (or six) when fewer would read as meeting a level it misses (1.0996 against 1.10). */
export const ratioAt = (x: number, c: RatioCheck) => {
  // Two places, or as many more as it takes (1.24998 reads 1.2500 at four, against 1.25: OR2b's shorter repayment).
  // And the places that keep it near or not (D-POL-66): 1.18749 is not near 1.25, so it never prints 1.19.
  const reads = (p: number) => { const v = Number(x.toFixed(p)); return (c.at === 'least' ? v >= c.level : v <= c.level) === !!c.meets && isNear(v, c.level, c.at) === isNear(x, c.level, c.at); };
  return x.toFixed([2, 4, 6].find(reads) ?? 6);
};
/** A label inside a sentence: lower case, but DSCR stays DSCR. */
export const inSentence = (label: string) => (/^[A-Z][A-Z]/.test(label) ? label : label[0].toLowerCase() + label.slice(1));
export const listed = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** What a ratio's shortfall is more of, in plain words (engine/ratios.ts's `short.of`). */
export const SHORT_OF: Record<Shortfall, string> = {
  cash: 'cash to pay the loan', profit: 'profit before interest and tax', currentAssets: 'current assets (stock, debtors and cash)',
  netWorth: 'net worth (capital and retained profit)', fixedAssets: 'net fixed assets', security: 'security',
};
// D-POL-25: the cash an average short without its last part year needs comes in the years before it, which lift both.
const shortText = (k: RatioCheck, over: string) => k.short && k.short.amount > 0
  ? `Short by ₹${upRupees(k.short.amount)} of ${SHORT_OF[k.short.of]}${k.fy ? ` in ${k.fy}` : k.without && !k.without.meets ? `, in total over the years before ${k.without.fy}` : `, in total ${over}`}.` : undefined;
/** The figure that decides a check: its worst, or for the average DSCR with a last part year the lower of the average with
 * and without it (D-POL-25), the reading `meets` is on. */
export const decides = (k: RatioCheck) => (k.without && k.worst !== undefined ? Math.min(k.worst, k.without.average) : k.worst);
/** Where the bar ends: 0 at nil or below, the level at the middle, full past twice the level (or net worth at or below nil). */
export const barOf = (k: RatioCheck) => { const v = decides(k); return k.why ? 100 : v === undefined ? 0 : Math.max(0, Math.min(100, (v / (2 * k.level)) * 100)); };
/** The average DSCR's two readings (D-POL-25), each to the places that keep its own verdict true, the lower first so
 * the row begins with the figure its verdict is on: "1.41 without 2032-33, the last part year; 1.48 over the loan", the
 * words of the DSCR page (site/src/dscr/words.ts `tiles.without`). */
const averageText = (k: RatioCheck, w: NonNullable<RatioCheck['without']>, over: string) => {
  const all = `${ratioAt(k.worst as number, { ...k, meets: w.averageMeets })} ${over}`, part = `${ratioAt(w.average, { ...k, meets: w.meets })} without ${w.fy}, the last part year`;
  return w.average < (k.worst as number) ? `${part}; ${all}` : `${all}; ${part}`;
};
export const labelOf = (id: RatioId) => inSentence(LEVELS.ratios.find((r) => r.id === id)?.label ?? id);

/** The tested average's own years, then every year's: "without 2036-37 · 1.56 all years". */
export const asideOf = (fy: string, all: string) => `without ${fy} · ${all} all years`;
/** A ratio's row; `over`, the years an average is read over, in words. */
/** A new unit's part first year of sales, beside a cover or a balance-sheet ratio read from the first full year (SIM1p,
 * D-POL-47, D-POL-49): the year and its figure on the row; why it is not judged, once for the table (`partNote`, POL4b). */
const partFirstText = (k: RatioCheck) => {
  const p = k.partFirst;
  return p ? `; ${p.fy}${p.sunk ? ': net worth at or below nil' : p.value !== undefined ? `: ${p.value.toFixed(2)}` : ''}` : '';
};
/** Why a part first year stands on a row unjudged, said once under the table of ratios, never on each row (POL4b, UX-32 §4). */
export const partNote = (rows: { partFirst?: string; cure?: string }[]) => {
  const fy = rows.find((r) => r.partFirst)?.partFirst, cure = rows.find((r) => r.cure)?.cure;
  return fy ? `${fy}, is shown, not tested against the benchmarks: a year counts in full from 12 months of sales.${cure ? ` ${cure}` : ''}` : undefined;
};
/** The part first year's DSCR under its benchmark, and what lifts it (FIND2, D-POL-58): the holiday the engine found, worked
 * and run again, else the start alone. Words only; every figure is the engine's (`partCure`, engine/ratios.ts). */
export const cureText = (k: PartCure) => `Its DSCR, ${k.dscr.toFixed(2)}, is under ${k.level.toFixed(2)}${k.holiday
  ? `: a moratorium of ${k.holiday.to} months, not ${k.holiday.from}, puts the first instalment in ${k.next}; or sales start sooner.`
  : `: sales starting sooner give it more months of sales to pay its instalments.`}`;
export const rowOf = (k: RatioCheck, over = 'over the loan'): CheckRow => ({
  id: k.id, label: k.label, level: levelText(k),
  worst: k.na ? k.na : k.why ? `Net worth at or below nil in ${k.fy}${partFirstText(k)}` : k.worst === undefined ? (k.id === 'securityCover' ? 'Type the collateral’s value' : '—') : k.without ? averageText(k, k.without, over) : `${ratioAt(k.worst, k)}${k.fy ? ` in ${k.fy}` : ` ${over}`}${k.own ? ' on the project’s own assets' : ''}${partFirstText(k)}`,
  verdict: k.meets === undefined ? 'wait' : k.meets ? 'meets' : 'misses', bar: barOf(k), at: k.at,
  ...(nearCheck(k) ? { near: true } : {}),
  ...(k.na || k.why || k.worst === undefined ? {} : { value: ratioAt(decides(k) as number, k) }),
  ...(k.without && k.worst !== undefined && k.without.average < k.worst ? { part: k.without.fy, aside: asideOf(k.without.fy, ratioAt(k.worst, k)) } : {}),
  ...(shortText(k, over) ? { short: shortText(k, over) } : {}),
  ...(k.byDefault !== undefined ? { byDefault: k.byDefault.toFixed(2), looser: looser(k) } : {}),
  // The part year's months said once, in the note under the table (partNote), never on each row (UX-32 §4).
  ...(k.partFirst ? { partFirst: `${k.partFirst.fy}, ${k.partFirst.months} month${k.partFirst.months > 1 ? 's' : ''} of sales` } : {}),
});

// ---- Changing the benchmarks (BEN1, D-UX-101): the user's figure over the default, kept until reset ----

/** The benchmarks as typed, by ratio; a ratio left blank takes its default. `average` and `lowest` are the DSCR tool's own two. */
export type BenchmarkText = Partial<Record<RatioId | 'iscr' | 'average' | 'lowest', string>>;
/** A benchmark typed: a figure above nil, "5:1" read as 5; undefined when blank or not understood. */
const benchmarkOf = (t = '') => {
  const v = t.trim() ? Number(t.trim().replace(/\s*:\s*1$/, '')) : NaN;
  return Number.isFinite(v) && v > 0 ? v : undefined;
};
/** The engine's `levels`: only the figures understood, so a wrong one leaves its default in place and is marked. */
export const levelsOf = (t: BenchmarkText = {}): Levels =>
  Object.fromEntries(Object.entries(t).flatMap(([id, v]) => { const n = benchmarkOf(v); return n === undefined ? [] : [[id, n]]; }));
/** The benchmarks with one ratio's text set; a blank one removed, none left undefined, so a reset page reads as untouched. */
export function withBenchmark(t: BenchmarkText | undefined, id: string, text: string): BenchmarkText | undefined {
  const u = { ...t, [id]: text.trim() };
  if (!text.trim()) delete u[id as keyof BenchmarkText];
  return Object.keys(u).length ? u : undefined;
}
/** "default benchmark ratios" until one is changed (D-UX-99). */
export const ratiosWord = (lv: Levels) => (Object.keys(lv).length ? 'benchmark ratios' : 'default benchmark ratios');
const looser = (k: RatioCheck) => k.byDefault !== undefined && (k.at === 'least' ? k.level < k.byDefault : k.level > k.byDefault);
export interface BenchmarkField { id: keyof BenchmarkText; label: string; hint: string; value: string; byDefault: string; error?: string }
/** A field per ratio, its default for the case in the box until changed (OR4); `c` unset, the fresh loan's. */
export const benchmarkFields = (c: Case | undefined, t: BenchmarkText = {}): BenchmarkField[] => LEVELS.ratios.map((d) => fieldOf(d.id as RatioId, d.label, d.at as 'least' | 'most', d[c ?? 'fresh'], t));
/** One benchmark's box; a tool with a level of its own (the CMA's interest service cover) adds it through this. */
export const fieldOf = (id: keyof BenchmarkText, label: string, at: 'least' | 'most', level: number, t: BenchmarkText = {}): BenchmarkField => {
  const value = t[id] ?? '';
  return { id, label, value, byDefault: level.toFixed(2), hint: at === 'least' ? 'At least this.' : 'At most this.',
    ...(value.trim() && benchmarkOf(value) === undefined ? { error: fault(`Type the ${figureOf(label)} as a number above 0, for example 1.25, or Reset for the default.`) } : {}) };
};
/** The line under the heading once a benchmark is changed: which, and a looser one's warning. */
export function benchmarksNote(checks: RatioCheck[]): string | undefined {
  const own = checks.filter((k) => k.byDefault !== undefined), loose = own.filter(looser);
  if (!own.length) return undefined;
  return `Your benchmarks for ${listed(own.map((k) => inSentence(k.label)))}, in place of the defaults.${loose.length
    ? ` Looser than the default for ${listed(loose.map((k) => inSentence(k.label)))}: a bank may not accept a pass at this level.` : ''}`;
}

/** A figure the business must reach, shown rounded up so it never reads below what meets: rupees, or a percentage to 0.1. */
export const upRupees = (x: number) => rupees(Math.ceil(x - 1e-6));
export const upPct = (x: number) => (Math.ceil(x * 10 - 1e-6) / 10).toFixed(1);

/** A lever's card on the board: how far it moves, now against needed, the ratios it brings to their level and leaves. */
export interface ViableLine {
  id: string; by: 'borrower' | 'lender'; head: string; text: string; note?: string;
  /** How far it moves, in one figure ("+17.3%", "₹15,64,221 less", "+6 months"); none when no answer. */
  move?: string;
  /** The room in one number (% for sales and costs, points for the rate), for the What-if gauge. */
  at?: number;
  /** The figures it moves, each now and how far it holds, for What if's table (Rahul's review, 16-11-2026: the three
   * sentences under "The figures behind it" read as a load). */
  span?: { id: string; what: string; now: string; to: string }[];
  /** Now and needed, for two bars side by side; the longer is the full width. */
  bars?: { now: number; to: number; nowText: string; toText: string };
  fixes: string[]; still: string[];
  /** Sales beyond full capacity are out of reach; beyond the most a plan takes, a warning. */
  reach?: { out: boolean; text: string };
}
export interface ViableView { meets: boolean; title: string; lines: ViableLine[]; foot: string }
/** Each lever at the slider: how far it moves, the figure it gives, and the slider's end. */
export interface BoardMove { move: string; to: string; max: number; min?: number;
  /** The figure the slider sets, short, over an upright slider (UX-43c): "₹6.93" over "lakh", "6" over "months". */
  fig?: { n: string; unit: string } }
/** Money over an upright slider (UX-43c), as Rahul’s dock drew it: in lakh, one decimal, whole from a crore; in crore from ten crore on, where "₹6000 lakh" is hard to read. */
export const lakhFig = (n?: number) => ((n ?? 0) >= 1e8 ? { n: `₹${(n! / 1e7).toFixed(1)}`, unit: 'crore' } : { n: `₹${((n ?? 0) / 1e5).toFixed((n ?? 0) >= 1e7 ? 0 : 1)}`, unit: 'lakh' });
