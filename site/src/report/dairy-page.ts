/**
 * SEO3 rebuilt in the shape of demo/flour-mill.html (Rahul, 17-12-2026): the dairy's page opens on its working case. The
 * reader moves seven sliders in the dairy's own terms; each move runs the dairy again (engine/businesses.ts `dairyWith`),
 * writes it into the project report's answers (`businessState`) and works the whole report and the lender's checks
 * (engine/report.ts, engine/ratios.ts `diagnose`), the same engine the report itself runs. Nothing is worked out here:
 * this only reads the engine's figures into words and rows. NABARD's 2016 figures are the sliders' starting values and
 * nothing more (D-BIZ-69).
 */
import { businessModel, dairyWith, type BusinessModel, type DairyChange } from '../../../engine/businesses';
import { projectReport } from '../../../engine/report';
import { castReport } from '../../../engine/cast';
import { diagnose, type RatioCheck } from '../../../engine/ratios';
import { inr } from '../../../engine/util';
import type { YearRow } from '../worked/YearChart';
import { businessState } from './business';
import { inputOf } from './model';

export type DairyKey = keyof Required<DairyChange>;
const rs = (n: number) => `₹${inr(Math.round(n))}`;
const two = (n: number) => n.toFixed(2);

/** The model as published: the sliders' starting values. */
const START_MODEL = businessModel('dairy-farm') as BusinessModel;
const H = START_MODEL.herd as NonNullable<BusinessModel['herd']>;
export const DAIRY_START: Record<DairyKey, number> = {
  milkPrice: START_MODEL.walk.product.price, litresDay: H.litres, animalCost: H.animalCost, feedLactation: H.feed.lactation,
  marginPct: START_MODEL.walk.marginPct, ratePct: START_MODEL.walk.ratePct, years: START_MODEL.walk.years,
};

export interface Slider { key: DairyKey; label: string; min: number; max: number; step: number; show: (n: number) => string; spoken: (n: number) => string }
/** The seven, in the order a dairy farmer thinks of them: the milk, the animals, the feed, then the loan. */
export const DAIRY_SLIDERS: Slider[] = [
  { key: 'milkPrice', label: 'Price of milk', min: 20, max: 80, step: 1, show: (n) => `₹${n} a litre`, spoken: (n) => `${n} rupees a litre` },
  { key: 'litresDay', label: 'Milk a day, a buffalo in milk', min: 5, max: 16, step: 0.5, show: (n) => `${n} litres`, spoken: (n) => `${n} litres` },
  { key: 'animalCost', label: 'Cost of a buffalo', min: 30000, max: 150000, step: 5000, show: (n) => rs(n), spoken: (n) => `${inr(n)} rupees` },
  { key: 'feedLactation', label: 'Feed a day, a buffalo in milk', min: 50, max: 300, step: 1, show: (n) => `₹${n}`, spoken: (n) => `${n} rupees a day` },
  { key: 'marginPct', label: 'Your own money', min: 10, max: 50, step: 1, show: (n) => `${n}% of the cost`, spoken: (n) => `${n} percent of the cost` },
  { key: 'ratePct', label: 'Interest rate', min: 7, max: 16, step: 0.25, show: (n) => `${n.toFixed(2)}%`, spoken: (n) => `${n} percent a year` },
  { key: 'years', label: 'Years to repay', min: 3, max: 7, step: 1, show: (n) => `${n} years`, spoken: (n) => `${n} years` },
];

export interface CheckRow { id: string; label: string; value: string; bench: string; fy?: string; meets?: boolean }
export interface DairyView {
  /** The figure under each slider that the slider moves: the loan under own money, a dry buffalo's feed under feed. */
  under: Partial<Record<DairyKey, string>>;
  cost: string; loan: string;
  lowest?: { dscr: string; fy: string; meets: boolean }; average?: { dscr: string; meets: boolean };
  /** The checks in a few words, and each check: the DSCRs first, then the rest in the report's order. */
  verdict: string; ok: boolean; checks: CheckRow[];
  years: YearRow[]; level?: number; levelText?: string; below: number;
  /** Cash below nil in some year: the first such year. */
  short?: string;
  /** The changes from the model as published, for the report's link. */
  query: string;
}

const ORDER = ['dscrLowest', 'dscrAverage'];
const benchOf = (k: RatioCheck) => `${k.at === 'least' ? 'at least' : 'at most'} ${two(k.level)}`;

/** The dairy as the reader has set it, worked by the engine; undefined only when the engine cannot work it. */
export function dairyView(v: Record<DairyKey, number>, today: Date): DairyView | { reason: string } {
  const change: DairyChange = {};
  (Object.keys(v) as DairyKey[]).forEach((k) => { if (v[k] !== DAIRY_START[k]) change[k] = v[k]; });
  const m = dairyWith(change), x = inputOf(businessState(m, today)), r = projectReport(x);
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
  const query = new URLSearchParams({ example: 'dairy-farm', ...Object.fromEntries(Object.entries(change).map(([k, n]) => [k, String(n)])) }).toString();
  const herd = m.herd as NonNullable<BusinessModel['herd']>;
  return {
    under: { feedLactation: `When dry: ₹${inr(herd.feed.dry, Number.isInteger(herd.feed.dry) ? 0 : 2)} a day`, marginPct: `Loan ${rs(p.finance.termLoan)}` },
    cost: rs(p.projectCost), loan: rs(p.finance.termLoan),
    ...(r.lowest && low ? { lowest: { dscr: two(r.lowest.dscr), fy: r.lowest.fy, meets: low.meets !== false } } : {}),
    ...(r.average !== undefined && avg ? { average: { dscr: two(r.average), meets: avg.meets !== false } } : {}),
    verdict: `${miss ? `Misses ${miss} of ${rows.length} lender checks` : `Meets all ${rows.length} lender checks`}${r.cashShort ? `${miss ? ', and' : ', but'} cash runs short in ${r.cashShort.first}` : ''}`,
    ok: !miss && !r.cashShort, checks: rows, years, ...(level !== undefined ? { level, levelText: two(level) } : {}),
    below: years.filter((y) => y.below).length, ...(r.cashShort ? { short: r.cashShort.first } : {}), query,
  };
}

/** A link's changes back into the dairy's figures: only the seven names, each a number inside its slider's range. */
export function dairyChangeOf(search: string): DairyChange {
  const q = new URLSearchParams(search), out: DairyChange = {};
  DAIRY_SLIDERS.forEach((s) => { const raw = q.get(s.key); const n = raw === null ? NaN : Number(raw); if (Number.isFinite(n) && n >= s.min && n <= s.max) out[s.key] = n; });
  return out;
}

/** The herd's year, as the model sets it: each batch's days in milk and dry, the model's five years. */
export function herdYears(fys: string[]) {
  return H.days.map((milk, k) => ({ fy: fys[k] ?? `Year ${k + 1}`, batches: milk.map((days, b) => ({ milk: days, dry: H.dryDays[k][b] })) }));
}
export const HERD = { animals: H.animals, perBatch: H.perBatch, lactation: H.lactation, dry: H.dry };
