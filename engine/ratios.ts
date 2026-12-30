/**
 * The default benchmark ratios (D-UX-51, D-UX-99), or those the user changed (BEN1), read against a project report: each ratio in its worst year (the lowest for a
 * ratio that must be at least its level, the highest for one that must be at most), whether it meets, and the collateral
 * the security cover needs (D-UX-52). Pure, no DOM. Every figure is the report's own (engine/report.ts); the collateral
 * needed is worked here in closed form and checked by running the report again with it.
 */
import DATA from './data/ratios.json';
import { testedAverage } from './dscr';
import { emisOf, monthsFrom, withHoliday } from './loan';
import { isNear, NEAR_PCT, levelFor, type Case, type Levels, type RatioId } from './ratio-set';
import { projectReport, type Report, type ReportInput, type ReportYear } from './report';

export const RATIOS = DATA.ratios;
export const LEVELS = DATA;
export { levelFor, isNear, NEAR_PCT };
export type { Case, Levels, RatioId };
/** A check's head: the ratio, its benchmark and, when the user changed it, the default it replaced. */
export function checkHead(id: RatioId, c: Case, lv?: Levels): Pick<RatioCheck, 'id' | 'label' | 'at' | 'level' | 'byDefault'> {
  const d = RATIOS.find((k) => k.id === id) as (typeof RATIOS)[number], level = levelFor(id, c, lv);
  return { id, label: d.label, at: d.at as 'least' | 'most', level, ...(Math.abs(level - d[c]) > EPS ? { byDefault: d[c] } : {}) };
}

export interface RatioCheck {
  id: RatioId; label: string; at: 'least' | 'most'; level: number;
  /** The default benchmark, when the user changed this one (BEN1). */
  byDefault?: number;
  /** The worst year's figure and the year (none for the average DSCR, which is over the loan). */
  worst?: number; fy?: string;
  /** The average DSCR without the last year counted, when it is a part year (D-POL-25, engine/data/dscr.json
   * `lastPartYear`), said beside the average: the check meets only when both do. `meets` this one's own reading,
   * `averageMeets` the average's with that year, so each is read to the places that keep it true. */
  without?: { fy: string; average: number; meets: boolean; averageMeets: boolean };
  /** A new unit's part first year of sales, worked on its own months, shown and never judged: interest cover (SIM1p,
   * D-POL-47) and every balance-sheet ratio and cover (D-POL-49); the check reads from the first full year. `sunk`: its
   * tangible net worth at or below nil, so TOL/TNW and debt-equity have no figure in it. */
  partFirst?: { fy: string; months: number; value?: number; sunk?: boolean };
  /** Undefined while it cannot be read: the security cover before the collateral is typed and short of its level on the
   * project's own assets, or no year to read. */
  meets?: boolean;
  /** The security cover read on the project's own assets, no collateral typed: shown only when that alone meets (UX5b). */
  own?: boolean;
  /** The security cover before any collateral is typed: what the loan’s own assets are worth against the loans, in the lowest year. */
  alone?: { v: number; fy: string };
  /** Why it fails without a figure: tangible net worth at or below nil. */
  why?: string;
  /** Why it is not read at all, on the CMA (MV4): no term loan to repay, or no interest to pay. */
  na?: string;
  /** When it misses: how much more of the ratio's own figure the worst year needs to meet the level, in rupees, the rest
   * as it is (D-UX-53, MV2b): cash available for the loan (the DSCRs, the average's over the loan), profit before interest
   * and tax (interest cover), current assets (current ratio), tangible net worth (TOL/TNW, debt-equity), net fixed assets
   * (fixed-asset cover) or security (security cover). Undefined when its two computations disagree. */
  short?: { amount: number; of: Shortfall };
}
/**
 * A check that misses by less than `near.pct` of its benchmark (D-POL-66, engine/data/ratios.json): its chip reads "Near".
 * Read on the figure its verdict is on: the worst year, or for the average DSCR with a last part year the lower of its
 * two readings (D-POL-25). Never near when it meets, cannot be read, or fails without a figure (net worth at or below nil).
 */
export function nearCheck(k: RatioCheck): boolean {
  if (k.meets !== false || k.why || k.worst === undefined) return false;
  const v = k.without ? Math.min(k.worst, k.without.average) : k.worst;
  return isNear(v, k.level, k.at);
}
/** `pbdit`: the CMA's interest cover is on profit before interest, depreciation and tax (MV4). */
export type Shortfall = 'cash' | 'profit' | 'currentAssets' | 'netWorth' | 'fixedAssets' | 'security';
export interface Diagnosis {
  checks: RatioCheck[];
  /** The ratios that miss their level. */
  misses: RatioId[];
  /** The term loan's whole term in months, the moratorium in it, and the longest an MSME loan runs. */
  term: { months: number; longest: number };
}

const EPS = 1e-9;

/** The whole term in months: the moratorium and the instalments, monthly or quarterly. */
export const termMonths = (x: ReportInput) => (x.loan.moratoriumMonths as number) + (emisOf(x.loan) as number) * (x.loan.frequency === 'quarterly' ? 3 : 1);
/**
 * The instalment counts from `from` to `last` whose whole term, the holiday inside it, is a whole number of years, fewest
 * first (D-POL-24): banks write a tenure in whole years. `each` is the months between instalments. A longer whole term
 * need not meet where a shorter odd one did (the last part year's weight changes), so a caller tries each in turn.
 */
export function wholeYearCounts(holiday: number, each: number, from: number, last: number): number[] {
  const out: number[] = [];
  for (let y = Math.ceil((holiday + from * each) / 12); y * 12 <= holiday + last * each; y++) {
    const k = (y * 12 - holiday) / each;
    if (Number.isInteger(k) && k >= from) out.push(k);
  }
  return out;
}

/** The tangible net worth a lender reads TOL/TNW and debt-equity on: the net worth less what no buyer would pay for. */
const tangible = (y: ReportYear) => y.netWorth - y.preliminaryLeft;

/** The worst year of a ratio over the years where it is defined. */
function worstOf(ys: ReportYear[], f: (y: ReportYear) => number | undefined, at: 'least' | 'most') {
  let w: { v: number; fy: string } | undefined;
  for (const y of ys) {
    const v = f(y);
    if (v === undefined || !Number.isFinite(v)) continue;
    if (!w || (at === 'least' ? v < w.v : v > w.v)) w = { v, fy: y.fy };
  }
  return w;
}

/** The years a ratio of the balance sheet or a cover is judged on (D-POL-47, D-POL-49): from a new unit's first full year
 * of sales; its part first year is shown and sets nothing. The average DSCR reads every year (D-POL-30); the lowest year's
 * is the report's `lowest`, read from the first full year too (D-POL-58, FIND2). */
export const judgedYears = (r: Report) => (r.partFirst ? r.years.filter((y) => y.fy !== r.partFirst?.fy) : r.years);

/** The collateral's realisable sale value that brings every judged year's security cover to `level`, in closed form. */
const rsvNeeded = (r: Report, level: number) => Math.max(0, ...judgedYears(r).filter((y) => y.secured > EPS).map((y) => level * y.secured - y.security));

/** Worked twice: `a` from the ratio's own parts, `b` by another route; withheld when they differ by more than a paisa. */
const twice = (a: number, b: number | undefined, of: Shortfall) => (b === undefined || Math.abs(a - b) <= 0.01 ? { short: { amount: a, of } } : {});

/** The rupees a missed ratio needs in its worst year `y` (or over the loan, for the average DSCR). */
function shortfall(id: RatioId, level: number, r: Report, y: ReportYear | undefined) {
  if (id === 'dscrAverage') {
    const t = r.plan.statement.total, used = r.years.filter((k) => k.counted);
    if (!t) return {};
    const all = level * t.service - t.available, allCheck = used.reduce((s, k) => s + level * k.service - k.available, 0);
    // D-POL-25: without a last part year too. Cash added to the other years lifts both averages alike, so the cash needed
    // is the larger of the two shortfalls; the second route adds the years up again without that year.
    const w = r.without;
    if (!w) return twice(all, allCheck, 'cash');
    const rest = used.filter((k) => k.fy !== w.fy).reduce((s, k) => s + level * k.service - k.available, 0);
    return twice(Math.max(all, level * w.service - w.available), Math.max(allCheck, rest), 'cash');
  }
  if (!y) return {};
  // All interest with the guarantee fee, as the ratio reads it (report.ts `books`); the current liabilities with the term
  // loan due within 12 months, and the term debt beyond them with the unsecured loans (CONV2, D-POL-74).
  const tol = y.unsecured + y.termLoan + y.wcLoan + y.creditors, interest = y.tlInterest + y.wcInterest + y.guaranteeFee;
  const owed = y.wcLoan + y.creditors + y.due12, termDebt = y.termLoan - y.due12 + y.unsecured;
  switch (id) {
    case 'dscrLowest': return twice(level * y.service - y.available, y.dscr === undefined ? undefined : (level - y.dscr) * y.service, 'cash');
    case 'interestCover': return twice(level * interest - (y.pbt + interest), y.interestCover === undefined ? undefined : (level - y.interestCover) * interest, 'profit');
    case 'currentRatio': return twice(level * owed - (y.currentAssets + y.cash), y.currentRatio === undefined ? undefined : (level - y.currentRatio) * owed, 'currentAssets');
    // On the tangible net worth (RATIOS fix 1): the net worth less the preliminary expenses not yet written off. Money
    // brought in raises it rupee for rupee. The second route reads the outside liabilities off the balance sheet's total
    // and the tangible net worth as the assets a buyer would pay for, less all that is owed to others.
    case 'tolTnw': {
      const outside = y.liabilities - y.netWorth;
      return twice(tol / level - tangible(y), outside / level - (y.assets - y.preliminaryLeft - outside), 'netWorth');
    }
    case 'debtEquity': return twice(termDebt / level - tangible(y), y.debtEquity === undefined ? undefined : tangible(y) * (y.debtEquity / level - 1), 'netWorth');
    case 'facr': return twice(level * y.termLoan - y.netBlock, y.facr === undefined ? undefined : (level - y.facr) * y.termLoan, 'fixedAssets');
    case 'securityCover': return twice(level * y.secured - (y.security + (r.collateral?.rsv ?? 0)), y.securityCover === undefined ? undefined : (level - y.securityCover) * y.secured, 'security');
  }
  return {};
}

export function diagnose(r: Report, x: ReportInput, c: Case = 'fresh', lv?: Levels): Diagnosis {
  const ys = r.years, checks: RatioCheck[] = [];
  const year = (fy?: string) => ys.find((y) => y.fy === fy);
  // Every ratio below the DSCRs is judged from the first full year of sales (D-POL-47, D-POL-49): a new unit's part first
  // year is shown on its own months beside it and sets nothing. Cash running short is still judged in every year (`cashShort`).
  const judged = judgedYears(r), first = year(r.partFirst?.fy);
  const partOf = (id: RatioId) => {
    if (!r.partFirst || !first) return {};
    // The security cover on the project's own assets, no collateral typed, is read as the check reads it (below).
    const v = id === 'securityCover' && !r.collateral ? (first.secured > 0 ? first.security / first.secured : undefined) : first[id as 'currentRatio' | 'tolTnw' | 'debtEquity' | 'interestCover' | 'facr' | 'securityCover'];
    const sunk = (id === 'tolTnw' || id === 'debtEquity') && tangible(first) <= 0;
    return { partFirst: { ...r.partFirst, ...(v !== undefined && Number.isFinite(v) && !sunk ? { value: v } : {}), ...(sunk ? { sunk: true } : {}) } };
  };
  const push = (k: RatioCheck) => checks.push(k.meets === false ? { ...k, ...shortfall(k.id, k.level, r, year(k.fy)) } : k);
  for (const d of RATIOS) {
    const base = checkHead(d.id as RatioId, c, lv), { at, level } = base;
    if (d.id === 'dscrAverage') {
      // D-POL-25: met only when the average meets the level with and without a last part year (testedAverage).
      const avg = r.average, w = r.without, meets = (x: number) => x >= level - EPS;
      push(avg === undefined ? base : {
        ...base, worst: avg, meets: meets(testedAverage(r) as number),
        ...(w ? { without: { fy: w.fy, average: w.average, meets: meets(w.average), averageMeets: meets(avg) } } : {}),
      });
      continue;
    }
    if (d.id === 'dscrLowest') {
      // D-POL-58: judged from the first full year of sales (the report's `lowest`); a part first year that counts is shown beside.
      const pf = first?.counted && first.dscr !== undefined && r.lowest && r.lowest.fy !== first.fy && r.partFirst ? { partFirst: { ...r.partFirst, value: first.dscr } } : {};
      push(r.lowest ? { ...base, ...pf, worst: r.lowest.dscr, fy: r.lowest.fy, meets: r.lowest.dscr >= level - EPS } : base);
      continue;
    }
    if (d.id === 'tolTnw' || d.id === 'debtEquity') {
      // Tangible net worth at or below nil: the ratio has no meaning, and it fails.
      const sunk = judged.find((y) => tangible(y) <= 0);
      if (sunk) { push({ ...base, ...partOf(d.id), fy: sunk.fy, meets: false, why: `tangible net worth is at or below nil in ${sunk.fy}` }); continue; }
    }
    if (d.id === 'securityCover' && r.mudra) {
      // A Mudra loan takes no collateral, CGFMU's guarantee standing in (SCH1): the cover on the project's own assets is
      // shown, never counted, so it neither meets nor misses.
      const w = worstOf(judged, (y) => (y.secured > 0 ? y.security / y.secured : undefined), at);
      push({ ...base, na: `${w ? `${w.v.toFixed(2)} in ${w.fy} on the project's own assets; ` : ''}not counted on a Mudra loan, which needs no collateral: CGFMU's guarantee stands in` });
      continue;
    }
    if (d.id === 'securityCover' && !r.collateral) {
      // No collateral typed: the project's own assets may meet the level alone (then typing collateral only adds to it);
      // short of it, the cover waits for the collateral's value. collateralNeeded() is its second computation (0 when it meets).
      const w = worstOf(judged, (y) => (y.secured > 0 ? y.security / y.secured : undefined), at);
      push(w && w.v >= level - EPS ? { ...base, ...partOf(d.id), worst: w.v, fy: w.fy, meets: true, own: true } : { ...base, ...(w ? { alone: { v: w.v, fy: w.fy } } : {}) });
      continue;
    }
    const w = worstOf(judged, (y) => y[d.id as 'currentRatio' | 'tolTnw' | 'debtEquity' | 'interestCover' | 'facr' | 'securityCover'], at);
    const pf = partOf(d.id);
    push(w ? { ...base, ...pf, worst: w.v, fy: w.fy, meets: at === 'least' ? w.v >= level - EPS : w.v <= level + EPS } : { ...base, ...pf });
  }
  return {
    checks, misses: checks.filter((k) => k.meets === false).map((k) => k.id),
    term: { months: termMonths(x), longest: DATA.term.longestMonths },
  };
}

/** The collateral's market value, to the rupee, whose realisable sale value brings the security cover to its level in
 * every year (0 if none is needed): worked in closed form, then checked by the report itself with that collateral, and a
 * rupee less missing. Undefined when the two disagree by more than a rupee's rounding, so no figure is shown, and on a
 * Mudra loan, which takes no collateral. */
export function collateralNeeded(r: Report, x: ReportInput, c: Case = 'fresh', lv?: Levels): number | undefined {
  if (r.mudra) return undefined;
  const level = levelFor('securityCover', c, lv), rsvPct = DATA.collateral.rsvPct;
  // The paper securities already offered count first (W3, PR-15); property makes up the rest.
  const need = rsvNeeded(r, level) - (r.papers?.counted ?? 0);
  if (need <= EPS) return 0;
  const mv = Math.ceil((need * 100) / rsvPct - 1e-6);
  const cover = (m: number) => {
    const t = projectReport({ ...x, collateral: m });
    if ('needs' in t || 'blocked' in t) return NaN;
    return Math.min(...judgedYears(t).filter((y) => y.securityCover !== undefined).map((y) => y.securityCover as number));
  };
  // The report with that collateral must meet, and with a rupee less miss; a rupee's rounding either way is allowed.
  for (const m of [mv, mv + 1]) if (cover(m) >= level - EPS && !(cover(m - 1) >= level - EPS)) return m;
  return undefined;
}

/** FIND2 (D-POL-58): a new unit's part first year of sales whose DSCR counts and is below the lowest year's benchmark. It
 * sets no suggestion; the cure that fits is offered instead: `holiday`, the repayment holiday (months) that puts the first
 * instalment into the first full year, `next`. Worked from the report's schedule (the months from its first instalment to
 * the April that opens `next`, in whole instalment periods), then the report run again with it: its first instalment must
 * fall in `next`, moved by just those months, the term within the longest, no benchmark missed that was met and no cash
 * short that was not. None when any of that fails; the page then names the start alone. */
export interface PartCure { fy: string; months: number; dscr: number; level: number; next: string; holiday?: { from: number; to: number } }
export function partCure(r: Report, x: ReportInput, c: Case = 'fresh', lv?: Levels): PartCure | undefined {
  const p = r.partFirst, y = p && r.years.find((k) => k.fy === p.fy), next = r.years[1]?.fy;
  if (!p || !y || !y.counted || y.dscr === undefined || !next) return undefined;
  const level = levelFor('dscrLowest', c, lv);
  if (y.dscr >= level - EPS) return undefined;
  const out: PartCure = { fy: p.fy, months: p.months, dscr: y.dscr, level, next };
  const first = r.debt.months.find((m) => m.instalment === 1);
  if (!first || first.fy !== p.fy) return out;
  const each = x.loan.frequency === 'quarterly' ? 3 : 1, m0 = x.loan.moratoriumMonths ?? 0;
  const april = `${Number(p.fy.slice(0, 4)) + 1}-04`, shift = Math.ceil(monthsFrom(first.month, april) / each) * each, to = m0 + shift;
  const t = withHoliday(x, to);
  if (termMonths(t) > DATA.term.longestMonths) return out;
  const run = projectReport(t);
  if ('needs' in run || 'blocked' in run) return out;
  const moved = run.debt.months.find((m) => m.instalment === 1);
  if (!moved || moved.fy !== next || monthsFrom(first.month, moved.month) !== shift) return out;
  const was = diagnose(r, x, c, lv).misses, now = diagnose(run, t, c, lv).misses;
  if (now.some((id) => !was.includes(id)) || (run.cashShort && !r.cashShort)) return out;
  return { ...out, holiday: { from: m0, to } };
}
