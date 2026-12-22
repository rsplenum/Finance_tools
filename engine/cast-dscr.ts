/**
 * The DSCR's statement and repayment schedule as printed: whole rupees whose printed parts add to their printed totals
 * (row CAST2, docs/rows/SIM.md), by the two rules of the project report's cast (`engine/cast.ts`): a flow is the difference
 * of rounded running totals, and a total the sum of its printed parts.
 *
 * Each figure rounded alone missed by a rupee: the example paper's debt service in 2031-32 printed 1,33,467 over parts
 * adding to 1,33,466, its Total column three rupees off, and its schedule's balances a rupee from last year's less the
 * principal. So the schedule is cast first, on its own (it shows before the projections are in): its interest and
 * principal by rule 1, its balance last year's printed balance with the year's printed draws and interest added, less the
 * printed principal. The statement then reads the new loan's interest and principal off the schedule's printed lines where
 * they are the same figures, so the two agree to the rupee; every other line by rule 1, the same figure printed the same
 * wherever it shows (the depreciation in the profit and in the cash available); profit before tax, the profit for tax,
 * the profit after tax, cash available (A) and debt service (B) the sums of their printed lines; and the Total column the
 * sum of the printed years counted.
 *
 * For printing only: the ratios, the verdict and every check read the engine's exact figures. Checked as it is made: no
 * printed figure strays more than `within` from the engine's, else the paper prints each figure rounded alone, as before.
 * Pure — no DOM.
 */
import { castLosses, runCast, sum, within } from './cast';
import { componentsOf, DRAWINGS, PLAN_AVAILABLE, PLAN_SERVICE, type Component, type DebtSplit, type Definition, type ProfitTotals, type ProfitYear, type Statement, type Totals, type YearFigures } from './dscr';
import type { YearDebt } from './loan';
import type { SetOffYear } from './tax';

const near = (a: number, b: number) => Math.abs(a - b) <= within;
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 0.01);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The schedule's years as printed: interest, principal, interest added and released by rule 1; each balance last year's
 * printed balance, with the year's printed draws and interest added, less its printed principal. The years themselves
 * when that strays (never a wrong figure: at worst one that does not cast). */
export function castSchedule(years: YearDebt[]): YearDebt[] {
  try {
    if (!years.length) return years;
    const interest = runCast(years.map((y) => y.interest)), principal = runCast(years.map((y) => y.principal));
    const added = runCast(years.map((y) => y.added ?? 0)), released = runCast(years.map((y) => y.released ?? 0));
    // What the balance grew by beyond the interest added: the loan drawn, in one sum or in stages.
    const draws = runCast(years.map((y, k) => y.closing - (k ? years[k - 1].closing : 0) + y.principal - (y.added ?? 0)));
    let bal = 0;
    const out = years.map((y, k): YearDebt => {
      bal += draws[k] + added[k] - principal[k];
      return { ...y, interest: interest[k], principal: principal[k], closing: bal, ...(y.added !== undefined ? { added: added[k] } : {}), ...(y.released !== undefined ? { released: released[k] } : {}) };
    });
    const ok = out.every((o, k) => near(o.interest, years[k].interest) && near(o.principal, years[k].principal) && near(o.closing, years[k].closing)
      && near(o.added ?? 0, years[k].added ?? 0) && near(o.released ?? 0, years[k].released ?? 0));
    return ok ? out : years;
  } catch {
    return years;
  }
}

/** What the statement prints: the statement, its years' figures, and with a plan the profit, the debt service taken apart
 * and the losses, each with its Total column. */
export interface DscrFigures {
  statement: Statement; years: YearFigures[];
  profit?: ProfitYear[]; profitTotal?: ProfitTotals; split?: DebtSplit[]; splitTotal?: Omit<DebtSplit, 'fy'>; losses?: SetOffYear[];
}

type Num<T> = { [K in keyof T as T[K] extends number | undefined ? K : never]: T[K] };

/** The statement as printed (rules 1 and 2), or `x` itself when the cast does not hold. `schedule`: the new loan's years,
 * exact and as printed by `castSchedule`, so the statement's interest and principal on it read off the printed schedule. */
export function castStatement(x: DscrFigures, def: Definition, schedule?: { exact: YearDebt[]; printed: YearDebt[] }): DscrFigures {
  try {
    const c = make(x, def, schedule);
    return c && holds(x, c) ? c : x;
  } catch {
    return x;
  }
}

function make(x: DscrFigures, def: Definition, schedule?: { exact: YearDebt[]; printed: YearDebt[] }): DscrFigures | undefined {
  const ys = x.years, n = ys.length, fys = ys.map((y) => y.fy);
  if (!n || x.statement.rows.length !== n) return undefined;
  // Rule 1, the same figures printed the same wherever they show.
  const memo = new Map<string, number[]>();
  const leaf = (xs: number[]) => {
    const key = xs.map((v) => Math.round(v * 100)).join(',');
    const hit = memo.get(key) ?? runCast(xs);
    memo.set(key, hit);
    return hit;
  };
  // The new loan's lines off the printed schedule, when the statement's are its very figures in each year.
  const fromSched = (xs: number[], of: (d: YearDebt) => number): number[] | undefined => {
    if (!schedule) return undefined;
    const at = fys.map((fy) => schedule.exact.findIndex((d) => d.fy === fy));
    if (at.some((i) => i < 0) || !same(xs, at.map((i) => of(schedule.exact[i])))) return undefined;
    return at.map((i) => of(schedule.printed[i]));
  };
  const counted = x.statement.rows.map((r) => r.counted), over = (xs: number[]) => sum(xs.filter((_, k) => counted[k]));

  // The debt service taken apart: the new loan's from the schedule, the running loans' by rule 1.
  let split: DebtSplit[] | undefined, splitTotal: Omit<DebtSplit, 'fy'> | undefined;
  const sx = x.split;
  if (sx) {
    const col = (k: Exclude<keyof DebtSplit, 'fy'>) => sx.map((y) => y[k]);
    const interestNew = fromSched(col('interestNew'), (d) => d.interest - (d.added ?? 0)) ?? leaf(col('interestNew'));
    const principalNew = fromSched(col('principalNew'), (d) => d.principal) ?? leaf(col('principalNew'));
    const interestRunning = leaf(col('interestRunning')), principalRunning = leaf(col('principalRunning'));
    split = sx.map((y, k) => ({ fy: y.fy, interestNew: interestNew[k], interestRunning: interestRunning[k], principalNew: principalNew[k], principalRunning: principalRunning[k] }));
    if (x.splitTotal) splitTotal = { interestNew: over(interestNew), interestRunning: over(interestRunning), principalNew: over(principalNew), principalRunning: over(principalRunning) };
  }

  // The profit: each line by rule 1, the new loan's interest off the schedule; the totals the sums of their printed lines.
  let profit: ProfitYear[] | undefined, profitTotal: ProfitTotals | undefined, losses: SetOffYear[] | undefined;
  const px = x.profit;
  if (px) {
    if (px.length !== n) return undefined;
    const keys = [...new Set(px.flatMap((y) => Object.keys(y)))].filter((k) => k !== 'fy') as (keyof Num<ProfitYear>)[];
    const derived = new Set<string>(['interestTL', 'pbt', 'taxProfit', 'pat']);
    const p: Record<string, number[]> = {};
    for (const k of keys) if (!derived.has(k) && px.every((y) => isNum(y[k]) || y[k] === undefined)) p[k] = leaf(px.map((y) => y[k] ?? 0));
    const newX = px.map((y) => y.interestNew);
    p.interestNew = fromSched(newX, (d) => d.interest) ?? (split && sx && same(newX, sx.map((y) => y.interestNew)) ? split.map((y) => y.interestNew) : leaf(newX));
    profit = px.map((y, k) => {
      const v = (key: string) => p[key]?.[k] ?? 0, out = { ...y } as ProfitYear & Record<string, number>;
      for (const key of Object.keys(p)) if ((y as unknown as Record<string, unknown>)[key] !== undefined) out[key] = v(key);
      out.interestTL = v('interestNew') + v('interestRunning');
      out.pbt = v('pbdit') + v('assetIncome') - v('depreciation') - v('nonCash') - out.interestTL - v('interestOther');
      out.taxProfit = out.pbt + v('interestAdded') - v('released') + v('partnersAdded') + v('beforeUse') - v('beforeUseDepreciation')
        + (y.taxDepreciation !== undefined ? v('depreciation') - v('taxDepreciation') : 0);
      out.pat = out.pbt - v('tax');
      return out;
    });
    if (x.losses) losses = castLosses(x.losses, (fy) => profit?.find((y) => y.fy === fy)?.taxProfit);
    if (x.profitTotal) {
      const pt = { ...x.profitTotal } as ProfitTotals & Record<string, number>;
      for (const key of Object.keys(pt)) if (isNum(pt[key])) pt[key] = over(profit.map((y) => (y as unknown as Record<string, number>)[key] ?? 0));
      profitTotal = pt;
    }
  }

  // The years' figures: the profit after tax, the term loans' interest and principal as the profit and the split print
  // them; every other figure by rule 1.
  const comps = [...new Set(ys.flatMap((y) => Object.keys(y)))].filter((k) => k !== 'fy') as Component[];
  const f: Partial<Record<Component, number[]>> = {};
  for (const cmp of comps) {
    const xs = ys.map((y) => y[cmp] ?? 0);
    if (cmp === 'pat' && profit && same(xs, (px as ProfitYear[]).map((y) => y.pat))) f.pat = profit.map((y) => y.pat);
    else if (cmp === 'interestTL' && split && same(xs, (sx as DebtSplit[]).map((y) => y.interestNew + y.interestRunning))) f.interestTL = split.map((y) => y.interestNew + y.interestRunning);
    else if (cmp === 'principalTL' && split && same(xs, (sx as DebtSplit[]).map((y) => y.principalNew + y.principalRunning))) f.principalTL = split.map((y) => y.principalNew + y.principalRunning);
    else if (cmp === 'interestTL') f.interestTL = fromSched(xs, (d) => d.interest - (d.added ?? 0)) ?? leaf(xs);
    else if (cmp === 'principalTL') f.principalTL = fromSched(xs, (d) => d.principal) ?? leaf(xs);
    else f[cmp] = leaf(xs);
  }
  const years = ys.map((y, k) => {
    const out = { ...y } as YearFigures & Record<string, number>;
    for (const cmp of comps) if (y[cmp] !== undefined) out[cmp] = (f[cmp] as number[])[k];
    return out as YearFigures;
  });

  // Cash available (A) and debt service (B), each the sum of its printed lines; the Total column the years counted.
  const has = (cmp: Component) => comps.includes(cmp);
  const { available: baseA, service: baseB } = componentsOf(def);
  const inA = [...baseA, ...PLAN_AVAILABLE.filter(has), ...(has(DRAWINGS) ? [DRAWINGS] : [])], inB = [...baseB, ...PLAN_SERVICE.filter(has)];
  const add = (cs: Component[], k: number) => sum([...new Set(cs)].map((cmp) => f[cmp]?.[k] ?? 0));
  const rows = x.statement.rows.map((r, k) => ({ ...r, available: add(inA, k), service: add(inB, k) }));
  const st: Statement = { ...x.statement, rows };
  if (x.statement.total) {
    const figures: Totals['figures'] = {};
    for (const cmp of Object.keys(x.statement.total.figures) as Component[]) (figures as Record<string, number>)[cmp] = over(f[cmp] ?? []);
    st.total = { available: over(rows.map((r) => r.available)), service: over(rows.map((r) => r.service)), figures };
  }
  return {
    statement: st, years, ...(profit ? { profit } : {}), ...(profitTotal ? { profitTotal } : {}), ...(split ? { split } : {}), ...(splitTotal ? { splitTotal } : {}),
    ...(losses ? { losses } : {}),
  };
}

/**
 * The interest service cover's two amounts as printed (UX-77.4c): each year's cash before interest and interest charged
 * from the printed statement's own lines (`printed`, of `castStatement` on `exact`), by the sums `iscr` in lender.ts
 * makes, so the statement and the cover print one figure for one thing (rounded alone, the cover read 2,07,829 under a
 * statement of 2,07,830). A year is recast only where the exact lines make the cover's own exact figures to the paisa
 * and the printed ones stay `within`; any other year keeps the engine's, rounded alone. The ratio is never recast.
 */
export function castIscr(years: { fy: string; cash: number; interest: number }[], exact: DscrFigures, printed: DscrFigures): { cash: number; interest: number }[] {
  const of = (f: DscrFigures, fy: string) => {
    const p = f.profit?.find((y) => y.fy === fy), y = f.years.find((v) => v.fy === fy);
    if (!p || !y) return undefined;
    const interest = p.interestTL + p.interestOther + (y.existingEmis ?? 0);
    return { cash: p.pat + p.depreciation + p.nonCash + p.interestTL + p.interestOther + (y.drawings ?? 0), interest };
  };
  return years.map((r) => {
    const e = of(exact, r.fy), c = printed === exact ? undefined : of(printed, r.fy);
    const fits = e && c && same([e.cash, e.interest], [r.cash, r.interest]) && near(c.cash, r.cash) && near(c.interest, r.interest) && Number.isInteger(c.cash) && Number.isInteger(c.interest);
    return fits ? c : { cash: r.cash, interest: r.interest };
  });
}

/** No printed figure strays more than `within` from the engine's, and each is whole rupees. */
/** The losses' lines a paper prints (`lossLines`): the business and depreciation parts stay exact, never shown. */
const LOSS_PRINTED = ['brought', 'setOff', 'taxable', 'lapsed', 'carried', 'loss'];
function holds(x: DscrFigures, c: DscrFigures): boolean {
  const ok = (a: unknown, b: unknown) => !isNum(a) || (isNum(b) && Number.isInteger(b) && near(a, b));
  const all = <T extends object>(xs: T[] | undefined, cs: T[] | undefined, keys?: string[]) => !xs || (!!cs && xs.length === cs.length
    && xs.every((v, i) => Object.entries(v).every(([k, a]) => (keys ? !keys.includes(k) : k === 'fy' || k === 'counted' || k === 'dscr') || ok(a, (cs[i] as Record<string, unknown>)[k]))));
  const one = <T extends object>(v: T | undefined, w: T | undefined) => all(v ? [v] : undefined, w ? [w] : undefined);
  return all(x.years, c.years) && all(x.statement.rows, c.statement.rows) && all(x.profit, c.profit) && all(x.split, c.split) && all(x.losses, c.losses, LOSS_PRINTED)
    && one(x.profitTotal, c.profitTotal) && one(x.splitTotal, c.splitTotal)
    && (!x.statement.total || (!!c.statement.total && ok(x.statement.total.available, c.statement.total.available) && ok(x.statement.total.service, c.statement.total.service)
      && one(x.statement.total.figures, c.statement.total.figures)))
    && (c.losses ?? []).every((l) => l.carried >= 0 && l.taxable >= 0);
}

