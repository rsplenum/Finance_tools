/**
 * Independent second computation of the project report's figures (CLAUDE.md), written apart from report.ts on purpose:
 * depreciation and the net block in closed form ((1 − rate)^years), the books' and the tax's apart, the interest before the
 * first sale shared among the assets afresh, stock, debtors and creditors from sales by another
 * order, the term loan's balance from dscr-check.ts's closed form, the net worth from the profits summed afresh, cash as
 * the figure that balances the balance sheet (report.ts takes it from the cash flow), and break-even sales from the
 * contribution ratio; the guarantee fee bill by bill (guarantee.ts works it a month at a time). report.ts shows no figure
 * unless both agree.
 */
import DATA from './data/report.json';
import type { LoanTerms } from './loan';
import { monthsCheck, scheduleCheck } from './dscr-check';

export interface ReportCheckIn {
  /** `beforeStart`: the interest before the first sale put to the assets' cost, shared here among the heads but land. */
  cost: Record<string, number>; beforeStart?: number; promoter: number; subsidy: number; unsecured: number; limit: number;
  /** CONV3: the limit's rate a year (%); each year's limit and its interest are worked here afresh. */
  wcRatePct?: number;
  /** CONV1: the cost the subsidy was worked on, when a scheme says (PMEGP's project cost); else it is shared here over the
   * heads that wear out. Each head's share comes off its cost for the tax alone (s.39(1)(d), s.39(3)). */
  subsidyOver?: number;
  /** ODOP1: the heads a scheme's grant was worked on (PMFME's: plant and machinery and the building); the others keep their
   * whole cost for the tax. The share is each listed head's cost over the cost the grant was worked on. */
  subsidyHeads?: string[];
  /** A full year's sales at each year's rate (typed), or the drivers to work it out afresh; the months of sales a year. */
  run: number[]; months: number[];
  /** The month of the first sales ('YYYY-MM'): the books depreciate a first year for its months; the tax takes half under 180 days. */
  start: string;
  /** `fullAt`: the year (from 0) after which the price grows, the new line's last typed use in an expansion, else 0. */
  drivers?: { capacity?: number; price?: number; products?: { unitsMonth: number; price: number }[]; utilisationPct: number[]; priceGrowthPct: number; fullAt?: number };
  /** An expansion's sales today (a full first year) and their growth: sold every month of each year, beside the new line. */
  today?: { sales: number; growthPct: number };
  variablePct: number; fixed: number[]; days: { stock: number; debtors: number; creditors: number };
  /** UX-72: a stock bought before the first sale and held at that level every year (a layer farm's flock). */
  held?: number;
  pat: number[]; tlInterest: number[];
  /** The guarantee fee a year, a finance cost (none without a guarantee). */
  fee?: number[]; loan: LoanTerms; fys: string[];
  /** DRAW: a proprietor's drawings a month; counted here by the months of sales (a new unit) or all twelve (an expansion). */
  drawingsMonth?: number;
}
export interface ReportCheckYear { sales: number; depreciation: number; taxDepreciation: number; netBlock: number; stock: number; debtors: number; creditors: number; netWorth: number; termLoan: number; wcLoan: number; wcInterest: number; cash: number; bepSales?: number }

export function reportCheck(x: ReportCheckIn): ReportCheckYear[] {
  const debt = new Map(scheduleCheck(x.loan).map((d) => [d.fy, d.closing]));
  const n = DATA.preliminaryYears, prelim = x.cost.preliminary ?? 0;
  // The days of sales in the first year, counted month by month to March (report.ts takes two dates apart).
  const [sy, sm] = x.start.split('-').map(Number), F = DATA.firstYearDepreciation;
  let days = 0, run = 0;
  for (let m = sm, y = sy; ; m = m === 12 ? 1 : m + 1, y += m === 1 ? 1 : 0) { days += new Date(Date.UTC(y, m, 0)).getUTCDate(); run += 1; if (m === 3) break; }
  const share = days < F.belowDays ? F.sharePct / 100 : 1, books = run / 12;
  // Each head's cost with its part of the interest before the first sale, by its cost among the heads but land.
  const heads = DATA.heads.filter((h) => h.id !== 'preliminary'), base = heads.reduce((t, h) => t + (h.id === 'land' ? 0 : x.cost[h.id] ?? 0), 0);
  const costOf = (id: string) => (x.cost[id] ?? 0) + (id !== 'land' && base > 0 ? ((x.beforeStart ?? 0) / base) * (x.cost[id] ?? 0) : 0);
  // The tax's cost: the head's cost less its share of the subsidy, the share as its cost to the whole the subsidy was on.
  const over = x.subsidyOver ?? base;
  const takes = (id: string) => id !== 'land' && (!x.subsidyHeads || x.subsidyHeads.indexOf(id) >= 0);
  const taxCostOf = (id: string) => { const c = costOf(id), share = !takes(id) || !(over > 0) ? 0 : (x.cost[id] ?? 0) / over * x.subsidy; return c - (share > c ? c : share); };
  // A full year's sales at each year's rate: by the drivers, each product's units a year at the year's use times its price
  // that year, summed, else as typed; an expansion adds today's sales, compounded afresh, for the whole year.
  const d = x.drivers, priced = (k: number, units: number, price: number) => units * (d as NonNullable<typeof d>).utilisationPct[k] / 100 * price * (1 + (d as NonNullable<typeof d>).priceGrowthPct / 100) ** Math.max(0, k - (d?.fullAt ?? 0));
  const lineOf = (k: number) => (!d ? x.run[k] : d.products ? d.products.reduce((t, p) => t + priced(k, p.unitsMonth * 12, p.price), 0) : priced(k, d.capacity as number, d.price as number));
  const todayOf = (k: number) => (x.today ? x.today.sales * (1 + x.today.growthPct / 100) ** k : 0);
  // CONV3: the gap is a fixed share of a full year's sales (the days of stock and creditors on its variable part, the days
  // of debtors on the whole), so the limit moving with the gap moves with the full year's sales: the limit asked times
  // this year's full sales over the first year's, never below the limit asked; as asked when that share is not above nil.
  const v = x.variablePct / 100, gapShare = (x.days.stock * v + x.days.debtors - x.days.creditors * v) / 365, run0 = todayOf(0) + lineOf(0);
  let profits = 0;
  return x.fys.map((fy, k) => {
    profits += x.pat[k];
    let depreciation = 0, taxDepreciation = 0, netBlock = 0;
    for (const h of heads) {
      const c = costOf(h.id), ct = taxCostOf(h.id), r = h.depreciationPct / 100;
      // The first year at its share of the rate; each later year on what the first left, in closed form.
      const year = (f: number, on: number) => (k ? on * (1 - r * f) * r * Math.pow(1 - r, k - 1) : on * r * f);
      depreciation += year(books, c); taxDepreciation += year(share, ct);
      netBlock += c * (1 - r * books) * Math.pow(1 - r, k);
    }
    const line = lineOf(k), today = todayOf(k), run = today + line;
    // A stock held at one level (UX-72) is in every year's gap, so the gap is that share of the full year's sales plus it.
    const held = x.held ?? 0, gapOf = (r: number) => gapShare * r + held;
    const wcLoan = x.limit > 0 && gapOf(run0) > 0 ? x.limit * Math.max(1, gapOf(run) / gapOf(run0)) : x.limit;
    const wcInterest = (wcLoan * (x.limit > 0 ? x.wcRatePct ?? 0 : 0)) / 100 * x.months[k] / 12;
    const sales = today + (line * x.months[k]) / 12, runVariable = run * (x.variablePct / 100);
    const stock = (x.days.stock / 365) * runVariable + (x.held ?? 0), debtors = (x.days.debtors / 365) * run, creditors = (x.days.creditors / 365) * runVariable;
    // DRAW: the drawings to date, the month's figure times every month drawn so far, taken off the capital account.
    const drawnToDate = (x.drawingsMonth ?? 0) * x.fys.slice(0, k + 1).reduce((t, _, j) => t + (x.today ? 12 : x.months[j]), 0);
    const netWorth = x.promoter + x.subsidy + profits - drawnToDate, termLoan = debt.get(fy) ?? 0, left = prelim * Math.max(0, 1 - (k + 1) / n);
    const cash = netWorth + x.unsecured + termLoan + wcLoan + creditors - netBlock - left - stock - debtors;
    const fixedAll = x.fixed[k] + depreciation + (k < n ? prelim / n : 0) + x.tlInterest[k] + wcInterest + (x.fee?.[k] ?? 0), ratio = 1 - x.variablePct / 100;
    return { sales, depreciation, taxDepreciation, netBlock, stock, debtors, creditors, netWorth, termLoan, wcLoan, wcInterest, cash, ...(ratio > 0 && sales > 0 ? { bepSales: fixedAll / ratio } : {}) };
  });
}

/** PMEGP's margin money by another route: the rate on the lower of the project cost and the ceiling. */
export const pmegpCheck = (projectCost: number, ratePct: number, ceiling: number) => Math.min(projectCost * ratePct, ceiling * ratePct) / 100;

/** PMFME's grant by another route (ODOP1): the eligible cost the lower of machinery plus the whole building and the cost at
 * which the machinery is the rest of the civil work's cap (machinery ÷ (1 − cap)); the rate on it, at most the ceiling. */
export const pmfmeCheck = (machinery: number, building: number, ratePct: number, civilMaxPct: number, ceiling: number) =>
  Math.min(ceiling, (Math.min(machinery + building, machinery / (1 - civilMaxPct / 100)) * ratePct) / 100);

export interface FeeCheckIn {
  id: 'cgfmu' | 'cgtmse'; ratePct: number; loan: LoanTerms; guaranteed: number; netted: number; held: number; heldMonths: number; limit: number; start: string; fys: string[];
}
/** The guarantee fee by another route: each bill as the scheme raises it, on the closed-form balances (dscr-check.ts),
 * shared among the years by its months (pro rata, the owner's choice of 21-10-2026). Months are counted from the first
 * draw, 0 being its month. CGFMU: the base year's bill on the amount sanctioned to 31 March, then a year's on what is
 * outstanding each 1 April. CGTMSE: a first bill of a year on the amount guaranteed; then a bill for each year (the part
 * from the first anniversary, the full years, the last to the final instalment) on what was outstanding the 31 December
 * before it (PMEGP's margin money in it while held), or the amount guaranteed if none was drawn by then; beside
 * collateral (CGS-I, Annexure IV), the part of that outstanding above the collateral's value, up to the amount
 * guaranteed. The limit: its whole amount guaranteed for the months of each year from the first sales. */
export function guaranteeFeeCheck(x: FeeCheckIn): { fy: string; termLoan: number; workingCapital: number }[] {
  const rows = monthsCheck(x.loan), live = rows.length, r = x.ratePct / 100, [y0, m0] = x.loan.disbursed.split('-').map(Number);
  const yearOf = (k: number) => { const y = y0 + Math.floor((m0 - 1 + k) / 12), m = ((m0 - 1 + k) % 12) + 1, s = m >= 4 ? y : y - 1; return `${s}-${String((s + 1) % 100).padStart(2, '0')}`; };
  const since = (y: number, m: number) => (y - y0) * 12 + (m - m0);
  const tl = new Map<string, number>(), bill = (fy: string, a: number) => tl.set(fy, (tl.get(fy) ?? 0) + a);
  if (x.id === 'cgfmu') {
    const toMarch = m0 >= 4 ? 16 - m0 : 4 - m0;
    bill(yearOf(0), (r * x.guaranteed * toMarch) / 12);
    for (let k = toMarch; k < live; k += 12) bill(yearOf(k), r * rows[k].opening);
  } else {
    for (let k = 0; k < Math.min(12, live); k++) bill(yearOf(k), (r * x.guaranteed) / 12);
    for (let k = 12; k < live;) {
      const fy = yearOf(k), y = Number(fy.slice(0, 4)), dec = since(y - 1, 12), end = Math.min(live, since(y + 1, 4));
      const base = dec < 0 ? x.guaranteed : Math.max(0, Math.min(x.guaranteed + x.netted, rows[dec].closing + (dec < x.heldMonths ? x.held : 0)) - x.netted);
      bill(fy, (r * base * (end - k)) / 12);
      k = end;
    }
  }
  const [sy, sm] = x.start.split('-').map(Number);
  return x.fys.map((fy) => {
    const from = (sy - Number(fy.slice(0, 4))) * 12 + (sm - 4);
    return { fy, termLoan: tl.get(fy) ?? 0, workingCapital: (r * x.limit * Math.min(12, Math.max(0, 12 - from))) / 12 };
  });
}

/** The promoters' margin for working capital by another route (PR-01, D-POL-86): the requirement as one share of a full
 * year's sales, the days of stock less creditors on the variable part, plus a stock held; less what the bank lends of it,
 * the limit or, off a composite loan, at most its share. */
export function marginCheck(run: number, variablePct: number, days: { stock: number; debtors: number; creditors: number }, held: number, limit: number, composite: boolean): number {
  const need = ((days.stock - days.creditors) * variablePct / 100 + days.debtors) / 365 * run + held;
  if (!(need > 0)) return 0;
  return need - Math.min(limit, composite ? need : need * (1 - DATA.workingCapital.marginPct / 100));
}

/** The working-capital limit worked out (D-UX-112, D-POL-86), rearranged apart from report.ts's: the bank's share of the
 * debtors on sales, plus that share of the stock less the creditors on the variable costs, over the year's days. */
export function workedLimitCheck(run: number, variablePct: number, days: { stock: number; debtors: number; creditors: number }): number {
  const share = 1 - DATA.workingCapital.marginPct / 100, onVariable = (run * variablePct) / 100;
  const need = share * (days.debtors * run + (days.stock - days.creditors) * onVariable) / 365;
  return Math.min(need > 0 ? need : 0, (DATA.workingCapital.turnoverBankPct * run) / 100);
}
