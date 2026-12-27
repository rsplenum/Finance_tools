/**
 * NEW3: the CMA from one fact, then from the audited statement (docs/WORKED-PAGE.md §7). Pure, no DOM.
 *
 * `firstLimit`: the limit by the turnover method from the sales expected alone, before any statement: provisional, and it
 * says what it leaves out (the business's own net working capital, which can only lower it). Worked twice.
 *
 * `projectAhead`: the estimate and the projection years filled from the latest audited year's own shape, on the stated
 * rules in `engine/data/cma.json` `ahead`, each figure a pencil the borrower may change. Every figure is a whole rupee; cash
 * balances the balance sheet, and is worked again by the funds flow from the year before (a second route); nothing is
 * returned unless both agree.
 */
import DATA from './data/cma.json';
import { aboveCeiling, HEADS, TURNOVER, YEARS, fyLabels, refuses, type CmaInput, type Figures, type HeadId, type YearId } from './cma';
import { lossesNeedsOf, type Blocked, type Needs } from './dscr';
import { duesCheck, lossesCheck, partnersCheck } from './dscr-check';
import { anyLoss, borrowerOf, duesAddBack, duesNeeds, partnersAddBack, partnersNeeds, partnersTotal, setOffLosses, taxOn, withTaxedAsBooked, type Dues, type LossInput, type SetOffYear } from './tax';

export const AHEAD = DATA.ahead;
/**
 * FLOW1: the rules the years ahead were carried on, as they apply to this case. The rules on a loss (the year's loss set
 * off, and the other income it is never set off against) show only when the engine found one (`Ahead.losses`): a rule for
 * losses that never happen is not said.
 */
const ON_A_LOSS = new Set(['losses', 'otherIncome']);
export const aheadRules = (a?: { losses?: unknown; taxBy?: string; partners?: Partial<Record<string, number>>; duesGiven?: Dues }) => withTaxedAsBooked(AHEAD.rules.filter((r) => !ON_A_LOSS.has(r.id) || !!a?.losses)
  // Tax by who runs the business when it is given (X3, LAW1), the books' share otherwise.
  .map(({ shownBy, ...r }: { shownBy?: string } & (typeof AHEAD.rules)[number]) => (shownBy && a?.taxBy && borrowerOf(a.taxBy) ? { ...r, shown: shownBy.replace('{who}', borrowerOf(a.taxBy)!.label.toLowerCase()) } : r)), 'tax', partnersTotal(a?.partners), a?.taxBy, a?.duesGiven);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export interface FirstLimit {
  sales: number; need: number; margin: number; limit: number;
  /** Second route: the bank's share of sales straight, (25% − 5%) of it. */
  check: number;
  /** The limit is above the turnover method's ₹5 crore ceiling, so lenders assess by the working-capital gap instead (D-POL-95). */
  aboveLine: boolean;
}

/** The limit from the sales expected next year alone: 25% of it needed, 5% from the borrower, the bank the rest. */
export function firstLimit(sales: number): FirstLimit | Needs | Blocked {
  if (!(isNum(sales) && sales > 0)) return { needs: ['The sales you expect next year, as a figure above 0'] };
  const T = TURNOVER, need = (sales * T.needPct) / 100, margin = (sales * T.marginPct) / 100, limit = need - margin;
  const check = (sales * (T.needPct - T.marginPct)) / 100;
  if (Math.abs(limit - check) > 0.01) return { blocked: 'The two independent calculations do not agree on the first limit, so no figure is shown.' };
  return { sales, need, margin, limit, check, aboveLine: aboveCeiling(limit) };
}

const AUDITED: YearId[] = YEARS.filter((y) => y.kind === 'audited').map((y) => y.id as YearId);
const AHEAD_IDS: YearId[] = YEARS.filter((y) => y.kind !== 'audited').map((y) => y.id as YearId);
/** A year every head of which holds a figure the engine takes: one refused (below nil where it may not be) is never carried ahead. */
const whole = (f: Partial<Record<HeadId, number>> | undefined): f is Figures => !!f && HEADS.every((h) => isNum(f[h.id]) && !refuses(h, f[h.id]));
const share = (a: number, b: number) => (b > 0 ? a / b : 0);

export interface Ahead {
  /** The years filled, in whole rupees, by year: only the years ahead, never an audited one. */
  figures: Partial<Record<YearId, Figures>>;
  /** The latest audited year they follow, and the growth used each year, in per cent. */
  from: YearId; growthPct: number;
  /** Bank borrowing raised above the books' figure so cash stays at nil or more, by year (0 when not). */
  raised: Partial<Record<YearId, number>>;
  /** TAX1: the years ahead's losses, brought, set off and carried (`setOffLosses`), only when a year ahead makes one. */
  losses?: SetOffYear[];
  /** X3: who runs the business, when given, whose tax the years ahead carry (`taxOn`); absent, the books' share. */
  taxBy?: string;
  /** T13 (LAW1b): a firm's partners' pay and interest beyond the Act's limits, added back before each year's tax, by year;
   * only when a year adds some back. */
  partners?: Partial<Record<YearId, number>>;
  /** T6 (LAW1c): the unpaid dues added back (negative: deducted) before each year's tax, by year; only when a year moves. */
  dues?: Partial<Record<YearId, number>>;
  /** The dues as given, for the stated assumption's words (`taxedAsBooked`); only when a year moves. */
  duesGiven?: Dues;
}

const costOf = (f: Figures) => f.materials + f.otherDirect + f.depreciation;
export const pbtOf = (f: Figures) => f.sales + f.otherIncome - costOf(f) - f.employees - f.sga - f.wcInterest - f.tlInterest;
/** The latest whole audited year's tax as a share of its profit before tax; nil when it had none (the `ahead` rule `tax`). */
export function booksTaxShare(x: CmaInput): number {
  const from = AUDITED.filter((id) => whole(x.figures[id])).at(-1);
  if (!from) return 0;
  const L = x.figures[from] as Figures;
  return pbtOf(L) > 0 ? share(L.tax, pbtOf(L)) : 0;
}

/**
 * The sales k years on, `base` × (top / bottom)^(k / n), to the rupee with a half rounded up (Rahul, 29-11-2026, D-POL-35).
 * `approx` is the yearly loop's figure, a hair off in the last binary digit; the rupee below it is settled exactly in whole
 * numbers: the sales reach m + ½ when 2ⁿ · base^n · top^k ≥ (2m + 1)ⁿ · bottom^k, all in paise. A figure not in whole paise
 * keeps the loop's rounding.
 */
export function salesRound(approx: number, base: number, top: number, bottom: number, k: number, n: number): number {
  const paise = (v: number) => { const p = Math.round(v * 100); return Math.abs(v * 100 - p) < 1e-6 && p > 0 ? BigInt(p) : undefined; };
  const B = paise(base), T = paise(top), D = paise(bottom), m = Math.floor(approx);
  if (B === undefined || T === undefined || D === undefined || !(m >= 0) || !Number.isSafeInteger(m)) return Math.round(approx);
  const N = BigInt(n), K = BigInt(k);
  return 2n ** N * B ** N * T ** K >= (2n * BigInt(m) + 1n) ** N * 100n ** N * D ** K ? m + 1 : m;
}

/**
 * The years ahead from the latest audited year. `sales` is the sales expected next year (the projection's), when given;
 * without it the audited years' yearly growth (two or more years needed). The audited year must be whole and balance.
 */
export function projectAhead(x: CmaInput, sales?: number): Ahead | Needs | Blocked {
  const given = AUDITED.filter((id) => whole(x.figures[id]));
  const from = given.at(-1);
  if (!from) return { needs: ['The latest audited year’s profit and loss and balance sheet, in full'] };
  const L = x.figures[from] as Figures;
  const liab = (f: Figures) => f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl;
  const asset = (f: Figures) => f.netBlock + f.nonCurrent + f.stock + f.debtors + f.cash + f.otherCa;
  if (Math.abs(liab(L) - asset(L)) > 0.01) return { needs: ['The latest audited balance sheet to balance first'] };
  if (!(L.sales > 0)) return { needs: ['The latest audited year’s sales, above 0'] };

  // How many years from the latest audited year to the projection: the estimate's year, then the projection's.
  const steps = AHEAD_IDS.length + (AUDITED.length - 1 - AUDITED.indexOf(from));
  // The growth as a ratio over its years: the sales are L.sales × (top / bottom)^(k / over) after k years, rounded exactly.
  let g: number, top: number, bottom: number, over: number;
  if (isNum(sales) && sales > 0) { g = (sales / L.sales) ** (1 / steps) - 1; top = sales; bottom = L.sales; over = steps; }
  else {
    const first = given[0];
    if (given.length < 2) return { needs: ['The sales you expect next year (one audited year gives no growth to carry on)'] };
    const F = x.figures[first] as Figures, n = AUDITED.indexOf(from) - AUDITED.indexOf(first);
    if (!(F.sales > 0)) return { needs: ['The oldest audited year’s sales, above 0'] };
    g = (L.sales / F.sales) ** (1 / n) - 1; top = L.sales; bottom = F.sales; over = n;
  }

  // The latest audited year's shape (the `ahead` rules in cma.json).
  const s = {
    materials: share(L.materials, L.sales), otherDirect: share(L.otherDirect, L.sales), employees: share(L.employees, L.sales),
    sga: share(L.sga, L.sales), otherIncome: share(L.otherIncome, L.sales),
    dep: share(L.depreciation, L.netBlock + L.depreciation),
    stock: share(L.stock, costOf(L)), debtors: share(L.debtors, L.sales), creditors: share(L.creditors, L.materials),
    tlRate: share(L.tlInterest, L.termLoans), wcRate: share(L.wcInterest, L.bankWc),
    tax: booksTaxShare(x),
  };
  // X3 (LAW1): who runs the business sets the tax, by the one tax function every tool uses; the books' share only without it.
  const by = borrowerOf(x.taxBy);
  const np0 = pbtOf(L) - L.tax, drawShare = np0 > 0 ? L.drawings / np0 : undefined;
  const r = Math.round;

  const out: Partial<Record<YearId, Figures>> = {}, raised: Partial<Record<YearId, number>> = {}, partners: Partial<Record<YearId, number>> = {}, dues: Partial<Record<YearId, number>> = {};
  // TAX1 (D-POL-28): a loss in a year ahead is carried to the next and set off before it is taxed, as the tax law allows.
  // From the audited years only what the latest return carries forward, as typed with its year (`lossesBefore`): the
  // books' loss is not the return's (`ahead` rule `losses`).
  const fy = fyLabels(isNum(x.startYear) ? x.startYear : 2000), years: LossInput[] = [], before = x.lossesBefore ?? {};
  // T13 (LAW1b): a partners’ figure typed but not understood is asked again before the years are filled.
  const partnersAsked = [...partnersNeeds(AHEAD_IDS.map((id) => fy[id]), x.partners, by?.id), ...duesNeeds(x.dues)];
  if (partnersAsked.length) return { needs: partnersAsked };
  const lossesAsked = lossesNeedsOf(before, fy.est);
  if (lossesAsked.length) return { needs: lossesAsked };
  let set: SetOffYear[] = [];
  let b = L, sal = L.sales;
  // Audited years after `from` that are missing are not filled: the years ahead follow the latest one given.
  const fill = AUDITED.slice(AUDITED.indexOf(from) + 1).concat(AHEAD_IDS);
  for (const [k, id] of fill.entries()) {
    sal *= 1 + g;
    if (!AHEAD_IDS.includes(id)) continue;
    const f = {} as Figures;
    f.sales = salesRound(sal, L.sales, top, bottom, k + 1, over);
    f.materials = r(f.sales * s.materials); f.otherDirect = r(f.sales * s.otherDirect);
    f.employees = r(f.sales * s.employees); f.sga = r(f.sales * s.sga); f.otherIncome = r(f.sales * s.otherIncome);
    f.depreciation = r(b.netBlock * s.dep); f.netBlock = b.netBlock - f.depreciation;
    f.tlInterest = r(b.termLoans * s.tlRate);
    f.wcInterest = s.wcRate > 0 ? r(b.bankWc * s.wcRate) : b.wcInterest;
    const pbt = pbtOf(f);
    // The other income is not the business's: a business loss brought forward is never set off against it (the stated
    // assumption `otherIncome` in cma.json `ahead`; it errs low when part of it is business receipts).
    // T13 (LAW1b): a firm's partners' pay and interest beyond the Act's limits for the year are added back before the tax,
    // worked again by `partnersCheck`; nil for any other borrower, or when they are not given.
    // T6 (LAW1c): dues unpaid at the return's date back in the year they are for, off in the year paid, before the
    // partners' book profit; worked again by `duesCheck`.
    const owed = duesAddBack(fy[id], x.dues), seen = pbt + owed;
    if (Math.abs(owed - duesCheck(fy[id], x.dues)) > 0.01)
      return { blocked: 'The two independent calculations do not agree on the unpaid dues the tax adds back, so the years ahead are not filled.' };
    dues[id] = owed;
    const added = partnersAddBack(fy[id], seen, x.partners, by?.id);
    if (Math.abs(added - partnersCheck(fy[id], seen, x.partners, by?.id)) > 0.01)
      return { blocked: 'The two independent calculations do not agree on the partners’ pay and interest the tax adds back, so the years ahead are not filled.' };
    partners[id] = added;
    years.push({ fy: fy[id], pbt: seen + added, depreciation: f.depreciation, other: f.otherIncome });
    set = setOffLosses(years, before);
    const mine = set[set.length - 1], again = lossesCheck(years, before)[years.length - 1];
    if (Math.abs(mine.taxable - again.taxable) > 0.01 || Math.abs(mine.carried - again.carried) > 0.01)
      return { blocked: 'The two independent calculations do not agree on the loss carried forward, so the years ahead are not filled.' };
    f.tax = mine.taxable > 0 ? r(by ? taxOn(mine.taxable, by) : mine.taxable * s.tax) : 0;
    const np = pbt - f.tax;
    f.drawings = drawShare === undefined ? b.drawings : Math.max(0, r(np * drawShare));
    f.capital = b.capital; f.promoterLoans = b.promoterLoans; f.nonCurrent = b.nonCurrent; f.otherCa = b.otherCa; f.otherCl = b.otherCl;
    f.reserves = b.reserves + np - f.drawings;
    f.termLoans = Math.max(0, b.termLoans - b.tlDue12); f.tlDue12 = Math.min(L.tlDue12, f.termLoans);
    f.stock = r(costOf(f) * s.stock); f.debtors = r(f.sales * s.debtors); f.creditors = r(f.materials * s.creditors);
    f.bankWc = b.bankWc; f.cash = 0;
    let cash = liab(f) - asset(f);
    if (cash < 0) { raised[id] = -cash; f.bankWc += -cash; cash = 0; } else raised[id] = 0;
    f.cash = cash;

    // Second route: cash from the year before through the funds flow, never from the balance sheet.
    const flow = b.cash + np + f.depreciation - f.drawings
      - (f.stock - b.stock) - (f.debtors - b.debtors) + (f.creditors - b.creditors)
      - (b.termLoans - f.termLoans) + (f.bankWc - b.bankWc);
    if (Math.abs(flow - f.cash) > 0.01 || Math.abs(liab(f) - asset(f)) > 0.01)
      return { blocked: `The two independent calculations do not agree on the ${id === 'est' ? 'estimate' : 'projection'}’s cash, so the years ahead are not filled.` };
    out[id] = f; b = f;
  }
  return { figures: out, from, growthPct: g * 100, raised, ...(anyLoss(set) ? { losses: set } : {}), ...(by ? { taxBy: by.id } : {}),
    ...(Object.values(partners).some((v) => (v as number) > 0) ? { partners } : {}), ...(Object.values(dues).some((v) => v) && x.dues ? { dues, duesGiven: x.dues } : {}) };
}
