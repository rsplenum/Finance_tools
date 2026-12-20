/**
 * The dairy's page (SEO3, DAIRY2): the reader sets the herd (2 to 50 buffaloes) and seven figures in the dairy's own terms;
 * each move runs the dairy again (engine/businesses.ts `dairyCase`, on NABARD's cycle at illustrative 2026 prices), writes
 * it into the project report's answers (`businessState`) and works the whole report and the lender's checks
 * (engine/report.ts, engine/ratios.ts `diagnose`), the same engine the report itself runs. Nothing is worked out here:
 * this only reads the engine's figures into words, rows and the herd's 24 months.
 */
import { DAIRY_CYCLE, DAIRY_START, HERD_SIZES, dairyCase, dairySchemeFit, dryFeedOf, herdMonths, type DairyInputs, type HerdMode, type HerdState } from '../../../engine/businesses';
import { projectReport } from '../../../engine/report';
import { castReport } from '../../../engine/cast';
import { diagnose, type RatioCheck } from '../../../engine/ratios';
import { inr } from '../../../engine/util';
import { DAIRY_FARM } from '../../../engine/data/industries/dairy-farm';
import type { YearRow } from '../worked/YearChart';
import { businessState } from './business';
import { inputOf } from './model';

export type DairyKey = keyof DairyInputs;
export { DAIRY_START, HERD_SIZES };
const rs = (n: number) => `₹${inr(Math.round(n))}`;
const two = (n: number) => n.toFixed(2);

export interface Slider { key: Exclude<DairyKey, 'herd'>; label: string; min: number; max: number; step: number; show: (n: number) => string; spoken: (n: number) => string }
/** How each of the dairy's own sliders reads; their ranges come from the industry contract (engine/data/industries/dairy-farm.ts). */
const SHOWN: Record<string, Pick<Slider, 'show' | 'spoken'>> = {
  milkPrice: { show: (n) => `₹${n} a litre`, spoken: (n) => `${n} rupees a litre` },
  litresDay: { show: (n) => `${n} litres`, spoken: (n) => `${n} litres` },
  animalCost: { show: (n) => rs(n), spoken: (n) => `${inr(n)} rupees` },
  feedLactation: { show: (n) => `₹${n}`, spoken: (n) => `${n} rupees a day` },
};
/** The seven under the herd, in the order a dairy farmer thinks of them: the milk, the animals, the feed, then the loan. */
export const DAIRY_SLIDERS: Slider[] = [
  ...DAIRY_FARM.sectorDrivers.map((d) => ({ key: d.key as Slider['key'], label: d.label, min: d.min, max: d.max, step: d.step, ...SHOWN[d.key] })),
  { key: 'marginPct', label: 'Your own money', min: 5, max: 50, step: 1, show: (n) => `${n}% of the cost`, spoken: (n) => `${n} percent of the cost` },
  { key: 'ratePct', label: 'Interest rate', min: 7, max: 16, step: 0.25, show: (n) => `${n.toFixed(2)}%`, spoken: (n) => `${n} percent a year` },
  { key: 'years', label: 'Years to repay', min: 3, max: 7, step: 1, show: (n) => `${n} years`, spoken: (n) => `${n} years` },
];

/** The herd in batches, in words: "5 and 5, six months apart" or "bought together". */
export function batchWords(n: number) {
  const b = herdMonths(n, 1, 1).batches;
  return b.length > 1 ? `${b[0].animals} first, then ${b[1].animals} in month ${b[1].from}` : 'all bought together';
}

export interface CheckRow { id: string; label: string; value: string; bench: string; fy?: string; meets?: boolean }
export interface DairyView {
  /** The figure under each control that it moves: the batches under the herd, the loan under own money, a dry buffalo's feed under feed. */
  under: Partial<Record<DairyKey, string>>;
  cost: string; loan: string; emi: string;
  lowest?: { dscr: string; fy: string; meets: boolean }; average?: { dscr: string; meets: boolean };
  /** The checks in a few words, and each check: the DSCRs first, then the rest in the report's order. */
  verdict: string; ok: boolean; checks: CheckRow[];
  years: YearRow[]; level?: number; levelText?: string; below: number;
  /** Cash below nil in some year: the first such year. */
  short?: string;
  /** The changes from the starting figures, for the page's address and the report's link. */
  query: string;
  fit: string;
}

const ORDER = ['dscrLowest', 'dscrAverage'];
const benchOf = (k: RatioCheck) => `${k.at === 'least' ? 'at least' : 'at most'} ${two(k.level)}`;

/** The changes from the starting figures, by name. */
export const changesOf = (v: DairyInputs) => Object.fromEntries((Object.keys(v) as DairyKey[]).filter((k) => v[k] !== DAIRY_START[k]).map((k) => [k, v[k]])) as Partial<DairyInputs>;
export const queryOf = (v: DairyInputs) => new URLSearchParams(Object.entries(changesOf(v)).map(([k, n]) => [k, String(n)])).toString();

/** The dairy as the reader has set it, worked by the engine; a reason only when the engine cannot work it. */
export function dairyView(v: DairyInputs, today: Date): DairyView | { reason: string } {
  const m = dairyCase(changesOf(v)), x = inputOf(businessState(m, today)), r = projectReport(x);
  if ('needs' in r) return { reason: r.needs.join('; ') };
  if ('blocked' in r) return { reason: r.blocked };
  const p = castReport(r), d = diagnose(r, x, 'fresh');
  const ordered = [...ORDER.map((id) => d.checks.find((k) => k.id === id)).filter(Boolean) as RatioCheck[], ...d.checks.filter((k) => !ORDER.includes(k.id))];
  const rows: CheckRow[] = ordered.map((k) => ({ id: k.id, label: k.label, value: k.worst === undefined || !Number.isFinite(k.worst) ? 'None' : two(k.worst), bench: benchOf(k), ...(k.fy ? { fy: k.fy } : {}), ...(k.meets !== undefined ? { meets: k.meets } : {}) }));
  const low = d.checks.find((k) => k.id === 'dscrLowest'), avg = d.checks.find((k) => k.id === 'dscrAverage');
  const miss = rows.filter((k) => k.meets === false).length;
  const level = low?.level;
  const years: YearRow[] = p.years.map((y, i) => {
    const dscr = r.years[i].dscr, below = level !== undefined && dscr !== undefined && dscr < level;
    return { key: y.fy, label: y.fy, cash: Math.max(0, y.available), due: y.service, cashText: rs(y.available), dueText: rs(y.service),
      ...(dscr !== undefined ? { ratio: two(dscr) } : {}), ...(below ? { below: true } : {}),
      spoken: `${y.fy}: cash for the loan ${rs(y.available)}, loan due ${rs(y.service)}${dscr !== undefined ? `, DSCR ${two(dscr)}` : ''}${below ? ', below the benchmark' : ''}.` };
  });
  const herd = m.herd!;
  return {
    under: { herd: `Bought in ${herdMonths(v.herd, 1, 1).batches.length > 1 ? 'two batches: ' : 'one batch: '}${batchWords(v.herd)}`, feedLactation: `When dry: ₹${inr(herd.feed.dry, Number.isInteger(herd.feed.dry) ? 0 : 2)} a day`, marginPct: `Loan ${rs(p.finance.termLoan)}` },
    cost: rs(p.projectCost), loan: rs(p.finance.termLoan), emi: rs(r.firstInstalment),
    ...(r.lowest && low ? { lowest: { dscr: two(r.lowest.dscr), fy: r.lowest.fy, meets: low.meets !== false } } : {}),
    ...(r.average !== undefined && avg ? { average: { dscr: two(r.average), meets: avg.meets !== false } } : {}),
    verdict: `${miss ? `Misses ${miss} of ${rows.length} lender checks` : `Meets all ${rows.length} lender checks`}${r.cashShort ? `${miss ? ', and' : ', but'} cash runs short in ${r.cashShort.first}` : ''}`,
    ok: !miss && !r.cashShort, checks: rows, years, ...(level !== undefined ? { level, levelText: two(level) } : {}),
    below: years.filter((y) => y.below).length, ...(r.cashShort ? { short: r.cashShort.first } : {}), query: queryOf(v),
    fit: dairySchemeFit(r.projectCost, x.loan.amount as number).text,
  };
}

/** One row of the table by herd size, on the starting figures. */
export interface HerdRow { herd: number; cost: string; loan: string; emi: string; lowest: string; fit: string }
export function herdRows(today: Date): HerdRow[] {
  return HERD_SIZES.map((herd) => {
    const out = dairyView({ ...DAIRY_START, herd }, today);
    if ('reason' in out) throw new Error(`The dairy of ${herd} buffaloes did not work: ${out.reason}`);
    return { herd, cost: out.cost, loan: out.loan, emi: out.emi, lowest: out.lowest?.dscr ?? 'Not counted', fit: out.fit };
  });
}

/** A link's changes back into the dairy's figures: only the eight names, a herd among the sizes, each figure in its range. */
export function dairyChangeOf(search: string): Partial<DairyInputs> {
  const q = new URLSearchParams(search), out: Partial<DairyInputs> = {}, num = (k: string) => { const raw = q.get(k); return raw === null ? NaN : Number(raw); };
  const h = num('herd');
  if (HERD_SIZES.includes(h)) out.herd = h;
  DAIRY_SLIDERS.forEach((s) => { const n = num(s.key); if (Number.isFinite(n) && n >= s.min && n <= s.max) out[s.key] = n; });
  return out;
}

/** The herd's first 24 months for the picture: each batch's run of months in one state, and the milk a day month by month. */
export interface Run { state: HerdState; from: number; to: number }
export interface Timeline { batches: { animals: number; from: number; runs: Run[] }[]; litres: number[]; low: number; high: number; dryMonths: number[]; dryAfterBought: number; staggered: boolean }
export const TIMELINE_MONTHS = 24;
export function herdTimeline(n: number, litresDay: number, mode: HerdMode): Timeline {
  const h = herdMonths(n, litresDay, TIMELINE_MONTHS, mode);
  const batches = h.batches.map((b, k) => {
    const runs: Run[] = [];
    h.months.forEach((row) => { const s = row.states[k], last = runs[runs.length - 1]; if (last && last.state === s) last.to = row.m; else runs.push({ state: s, from: row.m, to: row.m }); });
    return { ...b, runs };
  });
  const litres = h.months.map((r) => r.litresDay), on = litres.filter((l) => l > 0);
  return { batches, litres, low: on.length ? Math.min(...on) : 0, high: Math.max(...litres), dryMonths: h.months.filter((r) => r.inMilk === 0).map((r) => r.m), dryAfterBought: h.dryAfterBought, staggered: h.batches.length > 1 && h.batches[1].from > 1 };
}

/** The dry buffalo's feed at the starting figures, for the page's words. */
export const START_DRY_FEED = dryFeedOf(DAIRY_START.feedLactation);
export { DAIRY_CYCLE };
