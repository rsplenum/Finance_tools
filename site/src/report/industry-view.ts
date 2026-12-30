/**
 * An industry page's answer (D-BIZ-80): a business model at the reader's figures, written into the project report's answers
 * (`businessState`) and worked by the whole report and the lender's checks (engine/report.ts, engine/ratios.ts `diagnose`),
 * the same engine the report itself runs. Shared by the dairy (dairy-page.ts) and the poultry farm (poultry-page.ts);
 * nothing is worked out here, it only reads the engine's figures into words and rows.
 */
import type { BusinessModel } from '../../../engine/businesses';
import { fixedCapitalOf, schemeFit } from '../../../engine/businesses';
import { projectReport } from '../../../engine/report';
import { castReport } from '../../../engine/cast';
import { diagnose, levelFor, type RatioCheck } from '../../../engine/ratios';
import { inr } from '../../../engine/util';
import type { SectorDriver } from '../../../engine/data/industries/types';
import { leverFixes, sound, type LeverSpec, type Outcome } from '../../../engine/levers';
import type { YearRow } from '../worked/YearChart';
import { businessState } from './business';
import { inputOf } from './model';

export const rs = (n: number) => { const r = Math.round(n); return `${r < 0 ? '−' : ''}₹${inr(Math.abs(r))}`; };
const two = (n: number) => n.toFixed(2);
/**
 * A ratio to two decimals that keeps its side of the benchmark (Rahul, 21-12-2026): a DSCR of 1.249 against 1.25 would
 * round to a failing "1.25" in red, so it prints 1.24; a debt-equity of 3.004 against "at most 3.00" prints 3.01. A figure
 * that meets its benchmark rounds as usual.
 */
export const sidedRatio = (n: number, level?: number, at: 'least' | 'most' = 'least'): string => sided(n, level, at).replace(/^-/, '−');
function sided(n: number, level?: number, at: 'least' | 'most' = 'least'): string {
  const t = n.toFixed(2);
  if (level === undefined || !Number.isFinite(level) || !Number.isFinite(n)) return t;
  const fails = at === 'least' ? n < level - 1e-9 : n > level + 1e-9, shown = Number(t);
  if (!fails || (at === 'least' ? shown < level : shown > level)) return t;
  return (at === 'least' ? Math.floor(n * 100 + 1e-9) / 100 : Math.ceil(n * 100 - 1e-9) / 100).toFixed(2);
}
/** One decimal always, so 27.0% and 31.2% read alike on every farm (UX-70.1). */
const pct = (n: number) => `${n.toFixed(1)}%`;

/** The loan's three sliders, the same on every farm page (UX-69.1): the margin is on the items the loan funds, never the
 * whole cost, so its label says so and the own money in all shows under it. */
export const LOAN_SLIDERS = [
  { key: 'marginPct', label: 'Margin on funded items', min: 5, max: 50, step: 1, show: (n: number) => `${n}%`, spoken: (n: number) => `${n} percent of the items the loan funds`, fix: 1 },
  { key: 'ratePct', label: 'Interest rate', min: 7, max: 16, step: 0.25, show: (n: number) => `${n.toFixed(2)}%`, spoken: (n: number) => `${n} percent per year` },
  // The years of EMIs, after the moratorium the building months set: the report it opens says the total tenure (PR-02).
  { key: 'years', label: 'Years of EMIs', min: 3, max: 10, step: 1, show: (n: number) => `${n} years`, spoken: (n: number) => `${n} years`, fix: 1 },
] as const;

/** The farm's work in words (UX-69.3): the full-time workers, and a helper paid for the rest of a worker's month. */
export function staffWords(w: { full: number; partPct: number }) {
  const full = w.full ? `${w.full} ${w.full === 1 ? 'worker' : 'workers'}` : '', part = w.partPct ? `a part-time helper (paid for ${w.partPct}% of a month)` : '';
  const out = [full, part].filter(Boolean).join(' and ');
  return out.charAt(0).toUpperCase() + out.slice(1);
}

export interface CheckRow { id: string; label: string; value: string; bench: string; fy?: string; meets?: boolean }

/** A slider the diagnosis may move (UX-71.3): its key, range and step, the way that helps (`fix`), its label and how a value
 * reads. The loan's margin and years carry `fix` in `LOAN_SLIDERS`; a page's sector drivers carry it from the contract
 * (engine/data/industries/types.ts `SectorDriver.fix`). The rate is the lender's, never offered. */
export interface FixSlider { key: string; label: string; min: number; max: number; step: number; show: (n: number) => string; fix?: 1 | -1;
  /** A figure of what the business earns (a price, a cost), named in a sentence (`noun`, "egg price"); the loan's are not. */
  earns?: boolean; noun?: string }
/** A sector driver's part in the fixes, from the contract: every driver earns, the marked ones may be moved. */
export const fixPartOf = (d: SectorDriver): Pick<FixSlider, 'fix' | 'earns' | 'noun'> => ({ earns: true, ...(d.fix ? { fix: d.fix.dir, ...(d.fix.noun ? { noun: d.fix.noun } : {}) } : {}) });
/** One fix in plain numbers: the slider, from and to as it reads them, and what the engine says there. */
export interface FixRow { key: string; label: string; from: string; to: string; value: number; effect: string; clears: boolean; spoken: string }
export interface Fixes { rows: FixRow[]; loss?: string }
export interface CaseView {
  cost: string; loan: string; emi: string;
  /** The term loan in rupees. */
  loanAmount: number;
  /** The cash credit limit, when a standing stock (a layer farm's first flock) is funded by one rather than by the term
   * loan (UX-72.1); and the owner's own money in all, from the report's means of finance. */
  cashCredit?: string; ownMoney: string;
  /** Under the margin slider (UX-69.1): the margin is on the funded items only, so the owner's whole share of the cost
   * (the margin, the interest before the first sale and the working capital) and the loan, from the report's means of finance. */
  own: string;
  lowest?: { dscr: string; fy: string; meets: boolean }; average?: { dscr: string; meets: boolean };
  /** The checks in a few words, and each check: the DSCRs first, then the rest in the report's order. */
  verdict: string; ok: boolean; checks: CheckRow[];
  years: YearRow[]; level?: number; levelText?: string; below: number;
  /** Cash below nil in some year: the first such year. */
  short?: string;
  /** Why it misses (UX-71.3): a short line for each check that misses, its figure against the level, and cash short. Empty
   * when the case is sound. */
  why: string[];
  fit: string;
}

const ORDER = ['dscrLowest', 'dscrAverage'];
const benchOf = (k: RatioCheck) => `${k.at === 'least' ? 'at least' : 'at most'} ${two(k.level)}`;
/** Net worth at or below nil leaves TOL/TNW and debt-equity with no figure to read (UX-71.4): said, never "None". */
const sunkOf = (k: RatioCheck) => (k.id === 'tolTnw' || k.id === 'debtEquity') && (!!k.why || (k.worst !== undefined && k.worst < 0));
/** Current assets below nil: the cash has run short, so the ratio is no ratio at all (UX-71.4). */
const deficitOf = (k: RatioCheck) => k.id === 'currentRatio' && k.worst !== undefined && k.worst < 0;
function valueOf(k: RatioCheck) {
  if (sunkOf(k)) return 'Negative net worth';
  if (deficitOf(k)) return 'Cash deficit';
  return k.worst === undefined || !Number.isFinite(k.worst) ? 'None' : sidedRatio(k.worst, k.level, k.at);
}
/** Each check that misses in one line, its figure against the level (UX-71.3); the two that net worth sinks said once. */
function whyOf(ks: RatioCheck[], short?: { first: string; need: number }): string[] {
  const out: string[] = [], missed = ks.filter((k) => k.meets === false), sunk = missed.filter(sunkOf);
  for (const k of missed) {
    if (sunkOf(k)) { if (k === sunk[0]) out.push(`Net worth turns negative${k.fy ? ` in ${k.fy}` : ''}, so ${sunk.map((x, i) => (i ? x.label.toLowerCase() : x.label)).join(' and ')} cannot be calculated`); continue; }
    if (deficitOf(k)) { out.push(`Current ratio: current assets turn negative${k.fy ? ` in ${k.fy}` : ''}, as the cash runs out`); continue; }
    if (k.worst === undefined || !Number.isFinite(k.worst)) continue;
    out.push(`${k.label} is ${sidedRatio(k.worst, k.level, k.at)}, ${k.at === 'least' ? 'below' : 'above'} the ${two(k.level)} banks ${k.at === 'least' ? 'ask for' : 'allow'}`);
  }
  if (short) out.push(`Cash falls short by up to ${rs(short.need)}, first in ${short.first}`);
  return out;
}

/** What the engine says of the model, for the search for fixes: the report and the lender's checks only. */
export function outcomeOf(m: BusinessModel, today: Date): Outcome | undefined {
  const x = inputOf(businessState(m, today)), r = projectReport(x);
  if ('needs' in r || 'blocked' in r) return undefined;
  const d = diagnose(r, x, 'fresh'), part = r.partFirst?.fy, lost = r.years.find((y) => y.fy !== part && y.available < -0.005);
  return { misses: d.checks.filter((k) => k.meets === false).length, of: d.checks.length, ...(r.lowest ? { lowest: r.lowest.dscr } : {}),
    ...(lost ? { loss: lost.fy } : {}), ...(r.cashShort ? { short: r.cashShort.first } : {}) };
}

/**
 * What fixes the case (UX-71.3, Rahul 21-12-2026): up to two sliders and the value each needs, from the engine run again
 * at each value (engine/levers.ts); while the business loses money before any instalment, only the sliders that change what
 * it earns, with a line saying so. `build` turns the page's figures into the model, as the page's own view does; `subject`
 * names the business on its page ("The farm"). Run only while a check misses: it asks the engine some thirty times.
 */
export function fixesOf<T extends object>(v: T, build: (v: T) => BusinessModel, sliders: readonly FixSlider[], today: Date, subject = 'The business'): Fixes {
  const run = (u: T) => outcomeOf(build(u), today), now = run(v);
  if (!now || sound(now)) return { rows: [] };
  const usable = sliders.filter((s) => s.fix && (!now.loss || s.earns));
  const specOf = (s: FixSlider): LeverSpec => ({ key: s.key, min: s.min, max: s.max, step: s.step, dir: s.fix! });
  // The owner's own choices first (the margin, the years), then the prices and costs the market sets; within each, those
  // that make the case sound before those that only help.
  const own = leverFixes(v, run, usable.filter((s) => !s.earns).map(specOf), 9), market = leverFixes(v, run, usable.filter((s) => s.earns).map(specOf), 9);
  const found = [...own.filter((x) => x.clears), ...market.filter((x) => x.clears), ...own.filter((x) => !x.clears), ...market.filter((x) => !x.clears)].slice(0, 2);
  const rows = found.map((f): FixRow => {
    const s = usable.find((x) => x.key === f.key)!;
    const effect = f.clears ? `Meets all ${f.at.of} bank benchmarks`
      : `${f.at.lowest !== undefined ? `Lowest DSCR ${sidedRatio(f.at.lowest, levelFor('dscrLowest', 'fresh'))}; ` : ''}misses ${f.at.misses} of ${f.at.of}${f.at.short ? ', cash still short' : ''}`;
    return { key: f.key, label: s.label, from: s.show(f.from), to: s.show(f.value), value: f.value, effect, clears: f.clears,
      spoken: `${s.label} from ${s.show(f.from)} to ${s.show(f.value)}: ${effect.toLowerCase()}.` };
  });
  const price = usable.find((s) => s.fix === 1 && s.noun)?.noun;
  const loss = now.loss ? `${subject} runs at a loss in ${now.loss} even before any loan instalment: raise the ${price ?? 'sale price'} or cut costs first` : undefined;
  return { rows, ...(loss ? { loss } : {}) };
}

/** The model run through the project report; a reason only when the engine cannot work it. */
export function caseView(m: BusinessModel, today: Date): CaseView | { reason: string } {
  const x = inputOf(businessState(m, today)), r = projectReport(x);
  if ('needs' in r) return { reason: r.needs.join('; ') };
  if ('blocked' in r) return { reason: r.blocked };
  const p = castReport(r), d = diagnose(r, x, 'fresh');
  const ordered = [...ORDER.map((id) => d.checks.find((k) => k.id === id)).filter(Boolean) as RatioCheck[], ...d.checks.filter((k) => !ORDER.includes(k.id))];
  const rows: CheckRow[] = ordered.map((k) => ({ id: k.id, label: k.label, value: valueOf(k), bench: benchOf(k), ...(k.fy ? { fy: k.fy } : {}), ...(k.meets !== undefined ? { meets: k.meets } : {}) }));
  const low = d.checks.find((k) => k.id === 'dscrLowest'), avg = d.checks.find((k) => k.id === 'dscrAverage');
  const miss = rows.filter((k) => k.meets === false).length;
  const level = low?.level;
  const years: YearRow[] = p.years.map((y, i) => {
    const dscr = r.years[i].dscr, below = level !== undefined && dscr !== undefined && dscr < level;
    return { key: y.fy, label: y.fy, cash: Math.max(0, y.available), due: y.service, cashText: rs(y.available), dueText: rs(y.service),
      ...(dscr !== undefined ? { ratio: sidedRatio(dscr, level) } : {}), ...(below ? { below: true } : {}),
      spoken: `${y.fy}: cash available ${rs(y.available)}, debt service ${rs(y.service)}${dscr !== undefined ? `, DSCR ${sidedRatio(dscr, level)}` : ''}${below ? ', below the benchmark' : ''}.` };
  });
  return {
    cost: rs(p.projectCost), loan: rs(p.finance.termLoan), emi: rs(r.firstInstalment), loanAmount: p.finance.termLoan,
    // UX-73.1: the project cost said as the sum it is, the term loan and own money; a cash credit limit sits apart, for working
    // capital, so no reader adds it into the cost. The sum is said only when the means of finance hold nothing else.
    own: `${[p.finance.interestAdded, p.finance.earnings, p.finance.subsidy, p.finance.unsecured, p.finance.wcLoan].every((n) => Math.abs(n) < 0.5)
      ? `Project cost ${rs(p.projectCost)} = Term loan ${rs(p.finance.termLoan)} + Margin money ${rs(p.finance.promoter)} (${pct(r.finance.promoterPct)})`
      : `Margin money ${rs(p.finance.promoter)} (${pct(r.finance.promoterPct)} of the project cost of ${rs(p.projectCost)}) · Term loan ${rs(p.finance.termLoan)}`}${r.wcLimit > 0.5 && !(p.finance.wcLoan > 0.5) ? `. Cash credit limit ${rs(r.wcLimit)} for working capital, outside the project cost` : ''}`,
    ownMoney: rs(p.finance.promoter), ...(r.wcLimit > 0.5 ? { cashCredit: rs(r.wcLimit) } : {}),
    ...(r.lowest && low ? { lowest: { dscr: sidedRatio(r.lowest.dscr, low.level), fy: r.lowest.fy, meets: low.meets !== false } } : {}),
    ...(r.average !== undefined && avg ? { average: { dscr: sidedRatio(r.average, avg.level), meets: avg.meets !== false } } : {}),
    verdict: `${miss ? `Misses ${miss} of ${rows.length} bank benchmarks` : `Meets all ${rows.length} bank benchmarks`}${r.cashShort ? `${miss ? ', and' : ', but'} cash runs short in ${r.cashShort.first}` : ''}`,
    ok: !miss && !r.cashShort, checks: rows, years, ...(level !== undefined ? { level, levelText: two(level) } : {}),
    below: years.filter((y) => y.below).length, ...(r.cashShort ? { short: r.cashShort.first } : {}),
    why: whyOf(ordered, r.cashShort),
    fit: schemeFit({ projectCost: r.projectCost - r.finance.wcLoan, workingCapital: r.wcLimit, loan: (x.loan.amount as number) + r.wcLimit, fixedCapital: fixedCapitalOf(m.capital.lines), jobs: m.jobs ?? 0, service: m.kind === 'service' }).text,
  };
}
