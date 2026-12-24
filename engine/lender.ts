/**
 * DSCR as lenders test it (D1, D-UX-47): beside the borrower's DSCR, the sales price 5% lower and costs 10% higher
 * (each alone), promoters' loans repaid, the cash check after working capital's growth and replacement capex, and the
 * last audited year. Pure — no DOM. The percentages are data (engine/data/dscr.json `lender`), our own tests and not a
 * lender's norm. Each stressed DSCR runs through planStatement (which checks itself against dscr-check.ts), and
 * lender-check.ts works every change a second way; nothing is returned unless both agree. Nothing here changes the verdict.
 */
import DATA from './data/dscr.json';
import { amortization, lowestOf, pastBase, pastInterest, planStatement, shortfall, type Limit, type Target, type PastYear, type Definition, type Needs, type Blocked, type Plan, type ProjectionYear, type LoanInput, type Row, type Without } from './dscr';
import { planCheck, type CheckResult } from './dscr-check';
import { allBorrowingsCheck, auditedCheck, iscrCheck, cashCheckTotal, promotersCheck, rateCheck, stressCheck, wcBooksCheck } from './lender-check';
import { fyOf, type LoanTerms } from './loan';
import { least } from './util';

export const LENDER = DATA.lender;
export type StressId = (typeof DATA.lender.stress)[number]['id'];

/** What the lenders' tests need beyond the plan, a value for each year of figures where it is yearly. */
export interface LenderYear { fy: string; sales?: number; capex?: number; promoterLoans?: number }
export interface AuditedInput { sales?: number; pbdit?: number; depreciation?: number; interest?: number; tax?: number }

/** `without`: the average without the new loans' last part year (D-POL-25), from the same statement, which works it twice: a
 * line judged on its average is judged on the lower (O21's review of 3765fd9). */
export interface Summary { average?: number; minimum?: { dscr: number; fy: string }; rows: Row[]; without?: Without }
export interface StressLine extends Summary { id: StressId; label: string; pct: number; belowFloor: boolean }
export interface CashRow { fy: string; available: number; wcGrowth: number; capex: number; service: number; left: number; counted: boolean; cover?: number }
export interface CashCheck { rows: CashRow[]; lowest?: { cover: number; fy: string }; short: string[] }
export interface Audited {
  fy: string; sales: number; pbdit: number; depreciation: number; interest: number; tax: number; pbt: number; pat: number; accrual: number; margin: number;
  /** The first year of figures beside it, where its sales are given. */
  next?: { fy: string; salesGrowth: number; margin: number; pbditGrowth?: number };
  flags: string[];
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const money = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.01, 1e-9 * Math.max(Math.abs(a), Math.abs(b)));
const same = (a?: number, b?: number) => (a === undefined || b === undefined ? a === b : Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)));
const blocked = (where: string): Blocked => ({ blocked: `The two independent calculations do not agree on ${where}, so no figures are shown.` });
const summary = (p: Plan): Summary => ({ average: p.statement.average, minimum: p.statement.minimum, rows: p.statement.rows, ...(p.statement.without ? { without: p.statement.without } : {}) });
const prevFy = (fy: string) => fyOf(Number(fy.slice(0, 4)) - 1, 4);

/** The years the plan uses: from `start` when the figures start later than the loan. */
const used = <T extends { fy: string }>(xs: T[], start?: string) => (start ? xs.filter((x) => x.fy >= start) : xs);

/** Sales for every year of figures, or what is missing. A negative sales figure is asked again. */
function salesNeeds(extra: LenderYear[], proj: ProjectionYear[], start?: string): string[] {
  const by = new Map(extra.map((e) => [e.fy, e.sales]));
  return used(proj, start).flatMap((p) => {
    const v = by.get(p.fy);
    return !isNum(v) ? [`Sales for ${p.fy}`] : v < 0 ? [`Sales for ${p.fy}, as zero or more`] : [];
  });
}

/**
 * The two stress lines: the plan again with profit before interest, depreciation and tax cut by each case. Tax is
 * worked out again on the lower profit. Needs sales for every year of figures; never changes the verdict.
 */
export function stressTests(proj: ProjectionYear[], loan: LoanInput, def: Definition, extra: LenderYear[], start?: string): StressLine[] | Needs | Blocked {
  const needs = salesNeeds(extra, proj, start);
  if (needs.length) return { needs };
  const sales = new Map(extra.map((e) => [e.fy, e.sales as number]));
  const out: StressLine[] = [];
  for (const c of LENDER.stress) {
    const k = c.pct / 100;
    const cut = proj.map((p) => {
      const s = sales.get(p.fy), pbdit = p.pbdit as number;
      if (!isNum(s)) return p; // a year before the figures start, left out of the plan
      return { ...p, pbdit: c.id === 'price' ? pbdit - k * s : pbdit - k * (s - pbdit) };
    });
    const r = planStatement(cut, loan, def, start);
    if ('needs' in r || 'blocked' in r) return r;
    const check = stressCheck(used(proj, start), loan as LoanTerms, def, sales, c.id as StressId, c.pct);
    const s = summary(r);
    if (!same(s.average, check.average) || !same(s.minimum?.dscr, check.minimum?.dscr) || !same(s.without?.average, check.without?.average)) return blocked(`the ${c.label.toLowerCase()} line`);
    out.push({ id: c.id as StressId, label: c.label, pct: c.pct, ...s, belowFloor: !!s.minimum && s.minimum.dscr < LENDER.floor.value });
  }
  return out;
}

/** DSCR8 A3: a rate line, the new loans' rate `points` higher; `emi`, the new loan's instalment then, when it repays by EMI. */
export interface RateLine extends Summary { points: number; label: string; belowFloor: boolean; emi?: number }

/** The loan with its new loans' rates (`alongside.loans` too) raised by `points`; loans already running keep theirs. */
export function rateRaised(loan: LoanInput, points: number): LoanInput {
  const more = loan.alongside?.loans;
  return {
    ...loan, ratePct: (loan.ratePct as number) + points,
    ...(loan.alongside ? { alongside: { ...loan.alongside, ...(more ? { loans: more.map((l) => ({ ...l, ratePct: l.ratePct + points })) } : {}) } } : {}),
  };
}

/**
 * DSCR8 A3 (D-12 points 30, 41): the plan again at the new loans' rate +1 and +2 points (engine/data/dscr.json
 * `lender.rate`), the whole schedule, its instalment, the interest, the tax and the DSCR worked again. No input of its
 * own; never changes the verdict. Each line is worked a second way by `rateCheck`.
 */
export function rateStress(proj: ProjectionYear[], loan: LoanInput, def: Definition, start?: string): RateLine[] | Needs | Blocked {
  const out: RateLine[] = [];
  for (const n of LENDER.rate.points) {
    const up = rateRaised(loan, n), r = planStatement(proj, up, def, start);
    if ('needs' in r || 'blocked' in r) return r;
    const label = (n === 1 ? LENDER.rate.label : LENDER.rate.labelMany).replace('{n}', String(n));
    const check = rateCheck(used(proj, start), loan as LoanTerms, def, n), s = summary(r);
    if (!same(s.average, check.average) || !same(s.minimum?.dscr, check.minimum?.dscr) || !same(s.without?.average, check.without?.average)) return blocked(`the ${label.toLowerCase()} line`);
    let emi: number | undefined;
    if (loan.style === 'emi') {
      const a = amortization(up);
      if ('needs' in a || 'blocked' in a) return a;
      emi = a.level;
    }
    out.push({ points: n, label, ...s, belowFloor: !!s.minimum && s.minimum.dscr < LENDER.floor.value, ...(emi === undefined ? {} : { emi }) });
  }
  return out;
}

/**
 * DSCR8 A4 (D-12 points 3, 4, 14): how far the lowest year stands from `bench`, the user's benchmark for it (never a
 * constant here). `headroom`: cash available less bench × debt service in that year, in rupees (below nil, the cash
 * short). `pbdit`: the fall in that year's profit before interest, depreciation and tax that uses the headroom up, its tax
 * worked again (`rise` when the year is short: the rise it needs). `rate`: the rise in the new loans' rate, in points, at
 * which the lowest of all years meets bench; undefined when already below, `beyond` when it still meets at
 * `lender.breaks.rateUpTo`. `tax`: the one flat rate in every year at which the lowest year meets bench, and the year it
 * binds in; only when every year used has a typed rate; undefined when it falls short at nil or meets at 100%.
 * `depreciation` (DSCR8e, D-12 point 18; only when asked, as the DSCR's depreciation is the borrower's own figure, the
 * same each year, falling by its rate or typed year by year): less depreciation means more tax, so the fall in every
 * year's depreciation, as a share of each year's, at which the lowest of all years meets bench, the rupees it takes off
 * the year that binds, and that year; `varies` when the years' depreciation differs, so the rupees are that year's
 * alone, and a cut in an earlier year can bind through a smaller loss set off later (review of #335); or, when even
 * none at all still meets bench, the lowest DSCR then and its year. Only while the lowest year meets bench and some year
 * has depreciation. Each is found by halving a range on the engine's plan, then put back through dscr-check.ts's
 * planCheck, which must give bench (or the same lowest DSCR, for none at all).
 */
export interface BreakPoints {
  fy: string; dscr: number; bench: number; available: number; service: number; headroom: number;
  pbdit?: { by: number; pct?: number; way: 'fall' | 'rise' };
  rate?: { points: number } | { beyond: number };
  tax?: { pct: number; fy: string };
  depreciation?: { pct: number; by: number; fy: string; varies: boolean } | { nil: number; fy: string };
}

/** Where `f` changes sign between lo and hi (f is monotone there): the least x past which it has hi's sign. */
const halve = (f: (x: number) => number, lo: number, hi: number): number => {
  const up = f(hi) > 0;
  return least(lo, hi, (x) => f(x) > 0 === up) as number;
};
const near = (a: number | undefined, b: number) => a !== undefined && Math.abs(a - b) <= 1e-6;

/** `ask.skip`: a year that sets no reading (a new unit's part first year of sales, D-POL-58): the lowest year is read
 * among the others, as the report's own `lowest` is. */
export function breakPoints(proj: ProjectionYear[], loan: LoanInput, def: Definition, bench: number, start?: string, ask: { depreciation?: boolean; skip?: string } = {}): BreakPoints | Needs | Blocked | undefined {
  const base = planStatement(proj, loan, def, start);
  if ('needs' in base || 'blocked' in base) return base;
  const minOf = (s: { rows: { fy: string; counted: boolean; dscr?: number }[]; minimum?: { dscr: number; fy: string } }) => (ask.skip ? lowestOf(s.rows, ask.skip) : s.minimum);
  const low = minOf(base.statement);
  if (!low) return undefined;
  const row = base.statement.rows.find((r) => r.fy === low.fy) as Row, headroom = row.available - bench * row.service;
  const out: BreakPoints = { fy: low.fy, dscr: low.dscr, bench, available: row.available, service: row.service, headroom };
  const lowest = (p: Plan | Needs | Blocked) => ('statement' in p ? minOf(p.statement)?.dscr : undefined);
  const yearOf = (p: Plan | Needs | Blocked) => ('statement' in p ? p.statement.rows.find((r) => r.fy === low.fy)?.dscr : undefined);
  const years = used(proj, start), terms = loan as LoanTerms;

  // The profit in the lowest year alone: a fall when it meets, a rise when it is short. The cash moves by the change less
  // its tax, and no flat rate reaches half, so the answer lies between the headroom and twice it.
  const at = (x: number) => proj.map((p) => (p.fy === low.fy ? { ...p, pbdit: (p.pbdit as number) - x } : p));
  const h = Math.abs(headroom), sign = headroom >= 0 ? 1 : -1;
  if (h === 0) out.pbdit = { by: 0, way: 'fall' };
  else {
    const f = (x: number) => (yearOf(planStatement(at(sign * x), loan, def, start)) ?? NaN) - bench;
    if (f(h) * f(2 * h) <= 0) {
      const by = halve(f, h, 2 * h), back = planCheck(used(at(sign * by), start), terms, def).rows.find((r) => r.fy === low.fy)?.dscr;
      if (!near(back, bench)) return blocked('the fall in profit the lowest year can take');
      const was = proj.find((p) => p.fy === low.fy)?.pbdit as number;
      out.pbdit = { by, way: sign > 0 ? 'fall' : 'rise', ...(was > 0 ? { pct: (100 * by) / was } : {}) };
    }
  }

  // The rate rise at which the lowest of all years meets bench.
  const up = LENDER.breaks.rateUpTo;
  if (low.dscr >= bench) {
    const g = (d: number) => (lowest(planStatement(proj, rateRaised(loan, d), def, start)) ?? NaN) - bench;
    if (g(up) >= 0) {
      // Worked a second way (rule 15, review of #327): the closed-form plan at the rate raised by the whole range still
      // meets bench in its lowest year, or the reading is withheld.
      const back = minOf(planCheck(years, rateRaised(loan, up) as LoanTerms, def))?.dscr;
      if (back === undefined || (back < bench && !near(back, bench))) return blocked('the rate rise the plan can take');
      out.rate = { beyond: up };
    } else {
      const points = halve(g, 0, up), back = minOf(planCheck(years, rateRaised(loan, points) as LoanTerms, def))?.dscr;
      if (!near(back, bench)) return blocked('the rate rise the plan can take');
      out.rate = { points };
    }
  }

  // The flat tax rate in every year, only when each year used types its own rate.
  if (years.every((p) => typeof p.taxPct === 'number' && p.taxBy === undefined)) {
    // CONV4: while the stated rate stands, the rate moved is the firm's below Rs. 1 crore, its surcharge kept above, so the
    // break point never contradicts the verdict worked with the surcharge.
    const taxed = (t: number) => proj.map((p) => (years.includes(p) ? { ...p, taxPct: t } : p));
    const k = (t: number) => (lowest(planStatement(taxed(t), loan, def, start)) ?? NaN) - bench;
    if (k(0) >= 0 && k(100) < 0) {
      const pct = halve(k, 0, 100), c = planCheck(used(taxed(pct), start), terms, def);
      if (!near(minOf(c)?.dscr, bench)) return blocked('the tax rate the plan can take');
      out.tax = { pct, fy: (minOf(c) as { fy: string }).fy };
    }
  }

  // The depreciation, cut by the same share in every year used: u = 0 as entered, u = 1 none at all. The lowest year
  // only falls as u grows (less depreciation, more tax), so the answer is where it first reaches bench.
  const dep = (p: ProjectionYear) => p.depreciation as number;
  if (ask.depreciation && low.dscr >= bench && years.every((p) => typeof p.depreciation === 'number') && years.some((p) => dep(p) > 0)) {
    const cut = (u: number) => proj.map((p) => (years.includes(p) ? { ...p, depreciation: dep(p) * (1 - u) } : p));
    const m = (u: number) => (lowest(planStatement(cut(u), loan, def, start)) ?? NaN) - bench;
    if (m(1) >= 0) {
      const at = lowest(planStatement(cut(1), loan, def, start)) as number, c = planCheck(used(cut(1), start), terms, def);
      if (!near(minOf(c)?.dscr, at)) return blocked('the depreciation the plan can do without');
      out.depreciation = { nil: at, fy: (minOf(c) as { fy: string }).fy };
    } else {
      const u = halve(m, 0, 1), c = planCheck(used(cut(u), start), terms, def);
      if (!near(minOf(c)?.dscr, bench)) return blocked('the depreciation the plan can do without');
      const fy = (minOf(c) as { fy: string }).fy, was = years.find((p) => p.fy === fy);
      out.depreciation = { pct: 100 * u, by: u * (was ? dep(was) : 0), fy, varies: years.some((p) => dep(p) !== dep(years[0])) };
    }
  }
  return out;
}

/**
 * ANSWER2b (review of ANSWER2, 04-12-2026): the room in the whole answer, not the lowest year's alone. The answer carries
 * while the statement meets every benchmark set (`shortfall`: no counted year dry, the lowest year, the average and the
 * average without a last part year, D-POL-25), and the average can give way before the lowest year does. Only while it
 * carries. `pbdit`: the share by which every year's profit before interest, depreciation and tax (each year used with one
 * above nil) may fall together, its tax worked again, before the answer turns, and `limit`, the test that gives way first.
 * `rate`: the rise in the new loans' rate, in points, at which the answer turns, and the test that gives way; `beyond` when
 * it still carries at `lender.breaks.rateUpTo`. Each is found by halving a range on the engine's plan, then put back
 * through dscr-check.ts's planCheck: its test that gave way must stand at its benchmark (a dry year's cash at nil), and
 * `beyond` must meet every benchmark there too.
 */
export interface AnswerBreaks {
  pbdit?: { pct: number; limit: Limit };
  rate?: { points: number; limit: Limit } | { beyond: number };
}

/** The closed-form check read by the same test as the statement. */
const checkMisses = (c: CheckResult, t: Target) => shortfall({ rows: c.rows as unknown as Row[], minimum: c.minimum, average: c.average, without: c.without as Without | undefined, notes: [] }, t);
/** Whether the check's figure for the test that gave way stands at what it needs: a ratio to 1e-6, a dry year's cash to a paisa. */
function atBench(c: CheckResult, l: Limit, t: Target): boolean {
  if (l.kind === 'cash') { const v = c.rows.find((r) => r.fy === l.fy)?.available; return v !== undefined && Math.abs(v) <= 0.01; }
  if (l.kind === 'minimum') return near(c.minimum?.dscr, t.minimum as number);
  return near(l.part ? c.without?.average : c.average, t.average as number);
}

export function answerBreaks(proj: ProjectionYear[], loan: LoanInput, def: Definition, target: Target, start?: string): AnswerBreaks | Needs | Blocked | undefined {
  if (target.minimum === undefined && target.average === undefined) return undefined;
  const base = planStatement(proj, loan, def, start);
  if ('needs' in base || 'blocked' in base) return base;
  if (!base.statement.minimum || shortfall(base.statement, target)) return undefined;
  const years = used(proj, start), terms = loan as LoanTerms, out: AnswerBreaks = {};
  // A plan that stops (needs or blocked) counts as turned, so the search never passes a point it cannot read.
  const misses = (p: Plan | Needs | Blocked): Limit | undefined => ('statement' in p ? shortfall(p.statement, target) : { kind: 'cash', fy: '' });

  // Every year's profit cut by the same share u: 0 as entered, 1 none at all. Less profit only lowers each year's cash (the
  // tax falls by less than the profit), so the answer turns once and stays turned.
  const cut = (u: number) => proj.map((p) => (years.includes(p) && (p.pbdit as number) > 0 ? { ...p, pbdit: (p.pbdit as number) * (1 - u) } : p));
  const plan = (u: number) => planStatement(cut(u), loan, def, start);
  const u = least(0, 1, (x) => misses(plan(x)) !== undefined);
  if (u !== undefined) {
    // The search ends between two points 1e-12 apart: read the test that gave way just past them.
    const limit = (misses(plan(u)) ?? misses(plan(Math.min(1, u + 1e-9)))) as Limit;
    if (limit.kind === 'cash' && !limit.fy) return blocked('the fall in profit the answer can take');
    if (!atBench(planCheck(used(cut(u), start), terms, def), limit, target)) return blocked('the fall in profit the answer can take');
    out.pbdit = { pct: 100 * u, limit };
  }

  // The new loans' rate raised: more interest, a larger instalment, less tax; the answer turns once.
  const up = LENDER.breaks.rateUpTo, raised = (d: number) => planStatement(proj, rateRaised(loan, d), def, start);
  const points = least(0, up, (d) => misses(raised(d)) !== undefined);
  if (points === undefined) {
    // Worked a second way: the closed-form plan with the whole range added still meets every benchmark set.
    if (checkMisses(planCheck(years, rateRaised(loan, up) as LoanTerms, def), target)) return blocked('the rate rise the answer can take');
    out.rate = { beyond: up };
  } else {
    const limit = (misses(raised(points)) ?? misses(raised(Math.min(up, points + 1e-9)))) as Limit;
    if ((limit.kind === 'cash' && !limit.fy) || !atBench(planCheck(years, rateRaised(loan, points) as LoanTerms, def), limit, target)) return blocked('the rate rise the answer can take');
    out.rate = { points, limit };
  }
  return out;
}

/**
 * DSCR8 A6 (D-12 point 9): the DSCR over all borrowings, the working-capital interest added back to the cash and counted
 * in the debt service (`interest: 'all-borrowings'` in engine/data/dscr.json), shown beside the term-loan DSCR. Only when
 * some year used has working-capital interest and the definition counts the term loans' interest alone; worked a second way from the
 * plan's own rows by `allBorrowingsCheck`. Never changes the verdict.
 */
export function allBorrowings(proj: ProjectionYear[], loan: LoanInput, def: Definition, start?: string): Summary | Needs | Blocked | undefined {
  const years = used(proj, start);
  if (def.interest !== 'term-loans' || !years.some((p) => (p.interestOther ?? 0) > 0)) return undefined;
  const base = planStatement(proj, loan, def, start);
  if ('needs' in base || 'blocked' in base) return base;
  const r = planStatement(proj, loan, { ...def, interest: 'all-borrowings' }, start);
  if ('needs' in r || 'blocked' in r) return r;
  const check = allBorrowingsCheck(base, def), s = summary(r);
  return same(s.average, check.average) && same(s.minimum?.dscr, check.minimum?.dscr) ? s : blocked('the DSCR over all borrowings');
}

/** ISCR (Rahul, 14-12-2026; docs/SEO-PLAN.md tradeoff 4): a year's interest service cover, the cash before interest for
 * every rupee of interest charged. `cash`: profit after tax with depreciation, other non-cash charges and every interest
 * charged added back, less a proprietor's drawings; `interest`: every interest charged, the term loans' (new and running,
 * any added to a loan too) and working capital's, and an EMI typed as one sum counted whole, its interest not known (errs
 * low). */
export interface IscrYear { fy: string; cash: number; interest: number; iscr: number }
/** `whole`: some year counts an EMI typed as one sum whole as interest. */
export interface Iscr { years: IscrYear[]; average: number; minimum: { iscr: number; fy: string }; whole: boolean }

/**
 * ISCR (engine/data/dscr.json `lender.iscr`): the interest service cover in each year of the new loans' life with interest
 * charged (the holiday's years too), its lowest year and its average (total cash ÷ total interest, or the mean of the
 * years under the definition's `average`). From the plan's profit; worked a second way from dscr-check.ts's closed forms by
 * `iscrCheck`, and withheld when the two disagree. Lenders set their own level, so it has no verdict and never changes the
 * DSCR's. `skip` (ISCR2, the project report's part first year, FIND2, D-POL-58): a year shown and counted in the average
 * that sets no lowest, as the report's lowest DSCR; the lowest of all years when it is the only one.
 */
export function iscr(proj: ProjectionYear[], loan: LoanInput, def: Definition, start?: string, o: { skip?: string } = {}): Iscr | Needs | Blocked | undefined {
  const p = planStatement(proj, loan, def, start);
  if ('needs' in p || 'blocked' in p) return p;
  const split = new Map(p.split.map((s) => [s.fy, s])), fig = new Map(p.years.map((y) => [y.fy, y]));
  const years = p.profit.flatMap((x) => {
    const y = fig.get(x.fy), emis = y?.existingEmis ?? 0, mine = x.interestNew > 0 || (split.get(x.fy)?.principalNew ?? 0) > 0;
    const interest = x.interestTL + x.interestOther + emis;
    if (!mine || !(interest > 0)) return [];
    const cash = x.pat + x.depreciation + x.nonCash + x.interestTL + x.interestOther + (y?.drawings ?? 0);
    return [{ fy: x.fy, cash, interest, iscr: cash / interest, emis }];
  });
  if (!years.length) return undefined;
  const average = def.average === 'mean' ? years.reduce((t, y) => t + y.iscr, 0) / years.length : years.reduce((t, y) => t + y.cash, 0) / years.reduce((t, y) => t + y.interest, 0);
  const judged = years.filter((y) => y.fy !== o.skip), low = (judged.length ? judged : years).reduce((a, b) => (b.iscr < a.iscr ? b : a));
  const check = iscrCheck(used(proj, start), loan as LoanTerms, def, o.skip);
  const agree = check.years.length === years.length && years.every((y, i) => y.fy === check.years[i].fy && money(y.cash, check.years[i].cash) && money(y.interest, check.years[i].interest))
    && same(average, check.average) && same(low.iscr, check.minimum?.iscr) && low.fy === check.minimum?.fy;
  if (!agree) return blocked('the interest service cover');
  return { years: years.map(({ fy, cash, interest, iscr: r }) => ({ fy, cash, interest, iscr: r })), average, minimum: { iscr: low.iscr, fy: low.fy }, whole: years.some((y) => y.emis > 0) };
}

/**
 * FLOW1 (Rahul, 28-11-2026: the costs line fell from 1.65 to 0.04): why a stress falls so far. In the year `fy`, profit
 * before interest, depreciation and tax as a share of sales (`margin`, %), and the share of sales each stress takes from it
 * (`take`, %): a lower price takes its % of sales; higher costs take their % of the costs, sales less that profit. When a
 * stress takes as much as the margin, nothing is left to pay the loan from. Undefined without the year's sales or profit.
 */
export interface StressRoom { fy: string; margin: number; take: { id: StressId; label: string; pct: number }[] }
export function stressRoom(proj: ProjectionYear[], extra: LenderYear[], fy: string): StressRoom | undefined {
  const s = extra.find((e) => e.fy === fy)?.sales, p = proj.find((x) => x.fy === fy)?.pbdit;
  if (!isNum(s) || s <= 0 || !isNum(p)) return undefined;
  const m = p / s;
  return { fy, margin: m * 100, take: LENDER.stress.map((c) => ({ id: c.id as StressId, label: c.label, pct: c.id === 'price' ? c.pct : c.pct * (1 - m) })) };
}

/** Promoters' loans repaid as given: the repayment is debt service in full, beside the loan's, as existing EMIs are. */
export function promotersRepaid(proj: ProjectionYear[], loan: LoanInput, def: Definition, extra: LenderYear[], start?: string): Summary | Needs | Blocked | undefined {
  const by = new Map(extra.map((e) => [e.fy, e.promoterLoans]));
  const rows = used(proj, start);
  if (!rows.some((p) => isNum(by.get(p.fy)) && (by.get(p.fy) as number) > 0)) return undefined;
  const needs = rows.flatMap((p) => { const v = by.get(p.fy); return !isNum(v) ? [`Promoters' loans repaid in ${p.fy}`] : v < 0 ? [`Promoters' loans repaid in ${p.fy}, as zero or more`] : []; });
  if (needs.length) return { needs };
  const plus = proj.map((p) => (isNum(by.get(p.fy)) ? { ...p, existingEmis: (p.existingEmis ?? 0) + (by.get(p.fy) as number) } : p));
  const r = planStatement(plus, loan, def, start);
  if ('needs' in r || 'blocked' in r) return r;
  const check = promotersCheck(rows, loan as LoanTerms, def, by as Map<string, number>), s = summary(r);
  return same(s.average, check.average) && same(s.minimum?.dscr, check.minimum?.dscr) && same(s.without?.average, check.without?.average) ? s : blocked('the promoters\' loans line');
}

/**
 * The cash check: each year's cash available less the growth in working capital (`wcPct` of the rise in sales over the
 * year before; the first year's over the last audited year's sales) and replacement capex, against the debt service.
 */
export function cashCheck(p: Plan, extra: LenderYear[], wcPct: number | undefined, salesBefore: number | undefined): CashCheck | Needs | Blocked {
  const by = new Map(extra.map((e) => [e.fy, e]));
  const rows = p.statement.rows, needs: string[] = [];
  if (!isNum(wcPct) || wcPct < 0) needs.push('Working capital needed, as a % of sales');
  if (!isNum(salesBefore)) needs.push("The last audited year's sales, for the first year's growth in working capital");
  for (const r of rows) {
    const e = by.get(r.fy);
    if (!isNum(e?.sales)) needs.push(`Sales for ${r.fy}`);
    if (!isNum(e?.capex)) needs.push(`Replacement capex for ${r.fy} (0 if none)`);
    else if (e.capex < 0) needs.push(`Replacement capex for ${r.fy}, as zero or more`);
  }
  if (needs.length) return { needs };
  let before = salesBefore as number;
  const out: CashRow[] = rows.map((r) => {
    const e = by.get(r.fy) as Required<LenderYear>;
    const wcGrowth = (wcPct as number) / 100 * (e.sales - before);
    before = e.sales;
    const left = r.available - wcGrowth - e.capex - r.service;
    return { fy: r.fy, available: r.available, wcGrowth, capex: e.capex, service: r.service, left, counted: r.counted, ...(r.service > 0 ? { cover: (r.available - wcGrowth - e.capex) / r.service } : {}) };
  });
  const counted = out.filter((r) => r.counted && r.cover !== undefined);
  const low = counted.length ? counted.reduce((m, r) => ((r.cover as number) < (m.cover as number) ? r : m)) : undefined;
  const check = cashCheckTotal(p, extra, wcPct as number, salesBefore as number);
  const total = out.reduce((t, r) => t + r.left, 0);
  if (!money(total, check.left) || out.some((r, i) => !money(r.left, check.rows[i]))) return blocked('the cash check');
  return { rows: out, ...(low ? { lowest: { cover: low.cover as number, fy: low.fy } } : {}), short: out.filter((r) => r.left < 0).map((r) => r.fy) };
}

/** The last balance sheet's working capital (DSCR row C, point 7): stock and debtors, less creditors. */
export interface WcBooks { stock?: number; debtors?: number; creditors?: number }
export const WC_BOOKS_LABELS: Record<keyof WcBooks, string> = {
  stock: 'Stock at the end of the last audited year',
  debtors: 'Debtors at the end of that year (money customers owed you)',
  creditors: 'Creditors at the end of that year (money you owed suppliers)',
};
/**
 * Working capital as a % of sales, worked from what the borrower knows (DSCR row C, point 7): the last balance sheet's
 * stock and debtors less its creditors, over the same year's sales (the last audited year's). Worked a second way in
 * lender-check.ts (each part's share of sales, added). Creditors above stock and debtors leave nothing to grow with
 * sales; the % is then asked, never taken as 0.
 */
export function wcPctFrom(b: WcBooks, sales: number | undefined): { pct: number; wc: number } | Needs | Blocked {
  const needs = (Object.keys(WC_BOOKS_LABELS) as (keyof WcBooks)[]).flatMap((k) => {
    const v = b[k];
    return !isNum(v) ? [WC_BOOKS_LABELS[k]] : v < 0 ? [`${WC_BOOKS_LABELS[k]}, as zero or more`] : [];
  });
  if (!isNum(sales)) needs.push("The last audited year's sales, for working capital as a % of them");
  else if (sales <= 0) needs.push("The last audited year's sales, above zero");
  if (needs.length) return { needs };
  const x = b as Required<WcBooks>, wc = x.stock + x.debtors - x.creditors;
  if (wc < 0) return { needs: ['Creditors are more than stock and debtors: type the working capital needed as a % of sales (0 if none)'] };
  const pct = (wc / (sales as number)) * 100;
  return money(pct, wcBooksCheck(x, sales as number)) ? { pct, wc } : blocked('working capital as a % of sales');
}

/**
 * The last audited year's four lines from the books the walk already holds (MODE2c: never asked again): the profit before
 * interest, depreciation and tax, the depreciation, all the interest charged and the tax. Its profit is the books' profit
 * before tax with the depreciation and the whole finance cost added back, non-cash charges left out, so the check's profit
 * before tax (`auditedYear`) is the books' own. Worked a second way from the profit after tax, and withheld if they differ.
 */
export function auditedOfBooks(y: PastYear): Required<Omit<AuditedInput, 'sales'>> | Needs | Blocked {
  // The principal repaid reads into none of the four lines, so the books' base is asked without it.
  const base = pastBase({ ...y, principalTL: y.principalTL ?? 0 });
  if (!('pbdit' in base)) return base;
  const { financeCost } = pastInterest(y), p = y as Required<PastYear>;
  const pbdit = base.pbdit - (y.nonCash ?? 0);
  // The second route: profit after tax, its tax, the working capital's interest, the term loans' and the depreciation.
  const again = (p.pbt - p.tax) + p.tax + base.interestOther + (financeCost - base.interestOther) + base.depreciation;
  return money(pbdit, again) ? { pbdit, depreciation: base.depreciation, interest: financeCost, tax: p.tax } : blocked('the last audited year');
}

/** The last audited year from its five figures, and the first year of figures beside it. A projected margin above it is flagged. */
export function auditedYear(a: AuditedInput, first?: { fy: string; pbdit?: number; sales?: number }): Audited | Needs | Blocked {
  const names: Record<keyof AuditedInput, string> = { sales: 'sales', pbdit: 'profit before interest, depreciation and tax', depreciation: 'depreciation', interest: 'interest', tax: 'tax' };
  const needs = (Object.keys(names) as (keyof AuditedInput)[]).flatMap((k) => {
    const v = a[k];
    return !isNum(v) ? [`The last audited year's ${names[k]}`] : k !== 'pbdit' && v < 0 ? [`The last audited year's ${names[k]}, as zero or more`] : [];
  });
  if (!first) needs.push('The first year of figures');
  if (needs.length) return { needs };
  const x = a as Required<AuditedInput>, f = first as { fy: string; pbdit?: number; sales?: number };
  if (x.sales === 0) return { needs: ["The last audited year's sales, above zero"] };
  const pbt = x.pbdit - x.depreciation - x.interest, pat = pbt - x.tax, accrual = pat + x.depreciation, margin = x.pbdit / x.sales;
  const check = auditedCheck(x);
  if (!money(pat, check.pat) || !money(accrual, check.accrual)) return blocked('the last audited year');
  const flags: string[] = [];
  let next: Audited['next'];
  if (isNum(f.sales) && f.sales > 0 && isNum(f.pbdit)) {
    next = { fy: f.fy, salesGrowth: f.sales / x.sales - 1, margin: f.pbdit / f.sales, ...(x.pbdit > 0 ? { pbditGrowth: f.pbdit / x.pbdit - 1 } : {}) };
    if (next.margin > margin) flags.push(`The margin in ${f.fy} is above the last audited year's: a lender will ask why`);
  }
  return { fy: prevFy(f.fy), sales: x.sales, pbdit: x.pbdit, depreciation: x.depreciation, interest: x.interest, tax: x.tax, pbt, pat, accrual, margin, ...(next ? { next } : {}), flags };
}
