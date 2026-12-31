/**
 * REVIEW1 (D-UX-438): the project report's data review, worked from the answers typed so far.
 *
 * Two parts, both pure:
 * - `reportLimits(x)`: the hard limits of logic on each figure as typed (a cost below 0, variable costs at or past all of
 *   the sales, more than 365 days in a year, growth that falls by all of it or more), each with its field and its fix in
 *   plain words, so the page can say it under the box the moment the figure is typed (walk-and-space, repeat 1). A blank
 *   is never a limit: it is a need, said by `reportNeeds`.
 * - `reviewSums(x)`: the sums the review sets on its pages before the whole report can be worked (D-UX-358): the cost
 *   typed so far, the means of finance typed so far, each line's sales at full running, the running costs a year. Each is
 *   worked twice, by a different route, and withheld when the two disagree (money-maths-checks).
 */
import { HEADS, SHORTEST_EMIS, costsOf, workedLimit, workingCapitalAsk, type Report, type ReportInput, type WorkingCapitalAsk } from './report';
import { LEVELS } from './ratios';
import { MOST } from './schedule';
import { inPaise, money } from './util';

type HeadId = keyof ReportInput['cost'];
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A field of the report's input, as a path (`cost.machinery`, `loan.ratePct`, `products.1.price`, `days.stock`). */
export type LimitField = string;
export interface Limit { field: LimitField; text: string }

/** The hard limits broken by the figures typed, each on its own field; none for a blank or for a figure within them. */
export function reportLimits(x: ReportInput): Limit[] {
  const out: Limit[] = [];
  const below0 = (field: string, v: unknown, what: string) => {
    if (isNum(v) && v < 0) out.push({ field, text: `${what} cannot be below 0. Type the figure without a minus sign, or 0 if none.` });
  };
  for (const h of HEADS) below0(`cost.${h.id}`, x.cost[h.id as HeadId], h.label);
  const l = x.loan;
  if (isNum(l.amount) && l.amount <= 0) out.push({ field: 'loan.amount', text: 'The loan amount must be above 0. Type the amount you are applying for.' });
  if (isNum(l.ratePct) && l.ratePct < 0) out.push({ field: 'loan.ratePct', text: 'A rate cannot be below 0. Type the rate per year, like 10.5.' });
  else if (isNum(l.ratePct) && l.ratePct > MOST.ratePct) out.push({ field: 'loan.ratePct', text: `${MOST.ratePct}% per year at most. Type the rate per year, like 10.5; a monthly rate is about a twelfth of it.` });
  if (isNum(l.moratoriumMonths) && l.moratoriumMonths < 0) out.push({ field: 'loan.moratoriumMonths', text: 'A moratorium cannot be below 0 months. Type 0 if repayment starts at once.' });
  // PR-02: the total tenure in whole months, the moratorium inside it and a year of instalments after it. The usual slip
  // is the tenure typed in years ("9"): said with the months it most likely meant.
  const t = l.tenureMonths, h = isNum(l.moratoriumMonths) ? Math.max(0, l.moratoriumMonths) : 0;
  const meant = isNum(t) && t > 0 && t * 12 <= LEVELS.term.longestMonths && Number.isInteger(t * 12) ? ` If you meant ${t} year${t === 1 ? '' : 's'}, type ${t * 12}.` : '';
  if (isNum(t) && t > MOST.tenureMonths) out.push({ field: 'loan.tenureMonths', text: `${MOST.tenureMonths} months at most, the moratorium included.` });
  else if (isNum(t) && t < h + SHORTEST_EMIS) out.push({ field: 'loan.tenureMonths', text: `${h ? `A moratorium of ${h} month${h === 1 ? '' : 's'} needs` : 'The loan needs'} a total tenure of ${h + SHORTEST_EMIS} months or more, a year of instalments at least.${meant}` });
  else if (isNum(t) && !Number.isInteger(t)) out.push({ field: 'loan.tenureMonths', text: 'The total tenure is in whole months, like 84.' });
  below0('subsidy', x.subsidy, 'A subsidy');
  below0('unsecured', x.unsecured, 'Unsecured loans');
  below0('collateral', x.collateral, 'The collateral’s value');
  below0('cashAtStart', x.cashAtStart, 'The additional cash buffer kept in business');
  below0('drawingsMonth', x.drawingsMonth, 'Drawings per month');
  below0('wcLimit', x.wcLimit, 'The working-capital limit');
  if (isNum(x.wcRatePct) && x.wcRatePct < 0) out.push({ field: 'wcRatePct', text: 'A rate cannot be below 0. Type the rate per year, like 11.' });
  below0('sales', x.sales, 'Sales');
  (x.products ?? []).forEach((p, k) => {
    if (isNum(p.unitsMonth) && p.unitsMonth <= 0) out.push({ field: `products.${k}.unitsMonth`, text: 'Type the units sold in a month at full capacity, above 0.' });
    if (isNum(p.price) && p.price <= 0) out.push({ field: `products.${k}.price`, text: 'Type the selling price of one unit, above 0.' });
  });
  const u = x.utilisationPct ?? [];
  if (u.some((p) => isNum(p) && (p < 0 || p > 100))) out.push({ field: 'utilisationPct', text: 'Capacity utilisation is 0 to 100% in each year: a business cannot sell more than it can make or serve.' });
  for (const [field, v] of [['salesGrowthPct', x.salesGrowthPct], ['priceGrowthPct', x.priceGrowthPct], ['fixedGrowthPct', x.fixedGrowthPct]] as const)
    if (isNum(v) && v <= -100) out.push({ field, text: 'A fall of 100% or more leaves nothing. Type a growth above −100%, or 0 for none.' });
  if (isNum(x.monthsToStart) && (x.monthsToStart < 0 || !Number.isInteger(x.monthsToStart))) out.push({ field: 'monthsToStart', text: 'Sales start on or after the first disbursement: type whole months, 0 or more.' });
  const c = costsOf(x);
  // FIND3 (rule 16): 100% of sales or more is worked as typed, the verdict saying each sale loses (`Report.losesOnSale`).
  if (isNum(c.variablePct) && c.variablePct < 0) out.push({ field: 'variablePct', text: 'A share cannot be below 0%.' });
  below0('fixedCosts', c.fixedCosts, 'Fixed costs');
  for (const k of ['stock', 'debtors', 'creditors'] as const) {
    const d = x.days?.[k];
    if (isNum(d) && (d < 0 || d > 365)) out.push({ field: `days.${k}`, text: d < 0 ? 'Days cannot be below 0. Type 0 if none.' : 'A year has 365 days: type the days, 365 at most.' });
  }
  return out;
}

/** A line of a sum, its own amount and the total it is part of. */
export interface SumLine { id: string; label: string; amount: number }
export interface ReviewSums {
  /** The heads of the cost typed so far, in the report's order, and their total; leaves out what the engine adds once the
   * loan is worked (the interest before sales). The working capital joins them once its facts are in (PR-06). */
  cost?: { lines: SumLine[]; total: number };
  /** The means of finance typed so far, and the loan's share of the cost typed so far (%). */
  funds?: { lines: SumLine[]; total: number; loanSharePct?: number };
  /** Each line's sales a month and a year at full running, and the total a year. */
  sales?: { lines: { name: string; month: number; year: number }[]; year: number };
  /** Variable costs as a share of sales (%), what is left of each ₹100 of sales, and the fixed costs a year. */
  costs?: { variablePct?: number; leftPer100?: number; fixedYear?: number; fixedMonth?: number };
  /** The working-capital limit worked from the days (the engine's own working), when its facts are in. */
  wc?: { need: number; turnover: number; limit: number };
  /** PR-06: the requirement, the margin in the cost and the limit asked, once the sales, the costs and the days are in. */
  wcAsk?: WorkingCapitalAsk;
  /** PR-11: the promoter's contribution so far, the cost less every other source, and its share of the cost (%); below 0
   * when the other sources come to more than the cost. */
  own?: { amount: number; pct: number };
  /** PR-01: all the bank lends, the term loan and the working-capital limit. */
  exposure?: { termLoan: number; wcLimit: number; total: number };
}

/** The review's sums from what is typed so far; a sum whose two routes disagree is left out. */
export function reviewSums(x: ReportInput): ReviewSums {
  const out: ReviewSums = {};
  const heads = HEADS.filter((h) => isNum(x.cost[h.id as HeadId]) && (x.cost[h.id as HeadId] as number) >= 0)
    .map((h) => ({ id: h.id as string, label: h.label as string, amount: x.cost[h.id as HeadId] as number }));
  const ask = workingCapitalAsk(x);
  if (heads.length && ask && ask.inCost > 0) heads.push({ id: ask.composite ? 'wc' : 'margin', label: ask.composite ? 'Working capital' : 'Margin for working capital', amount: ask.inCost });
  if (heads.length) {
    const total = heads.reduce((t, h) => t + h.amount, 0);
    if (money(total, inPaise(heads.map((h) => h.amount)))) out.cost = { lines: heads, total };
  }
  const fl: SumLine[] = [];
  if (isNum(x.loan.amount) && x.loan.amount > 0) fl.push({ id: 'loan', label: 'Term loan', amount: x.loan.amount });
  if (ask?.composite && ask.limit > 0) fl.push({ id: 'wcLoan', label: 'Working-capital loan', amount: ask.limit });
  if (isNum(x.subsidy) && x.subsidy > 0) fl.push({ id: 'subsidy', label: 'Capital subsidy', amount: x.subsidy });
  if (isNum(x.unsecured) && x.unsecured > 0) fl.push({ id: 'unsecured', label: 'Unsecured loans', amount: x.unsecured });
  if (fl.length) {
    const total = fl.reduce((t, f) => t + f.amount, 0);
    const loan = fl.find((f) => f.id === 'loan')?.amount;
    const c = out.cost?.total;
    const share = loan !== undefined && c ? (loan / c) * 100 : undefined, again = loan !== undefined && c ? 100 - ((c - loan) * 100) / c : undefined;
    if (money(total, inPaise(fl.map((f) => f.amount))))
      out.funds = { lines: fl, total, ...(share !== undefined && again !== undefined && Math.abs(share - again) < 1e-9 ? { loanSharePct: share } : {}) };
  }
  if (x.salesBy !== 'typed' && x.products?.length) {
    const lines = x.products.filter((p) => isNum(p.unitsMonth) && p.unitsMonth > 0 && isNum(p.price) && p.price > 0)
      .map((p) => ({ name: p.name?.trim() || 'A line', month: (p.unitsMonth as number) * (p.price as number), year: (p.unitsMonth as number) * (p.price as number) * 12 }));
    if (lines.length) {
      const year = lines.reduce((t, s) => t + s.year, 0);
      const again = 12 * inPaise(lines.map((s) => s.month));
      if (money(year, again) && lines.every((s) => money(s.year, s.month * 12))) out.sales = { lines, year };
    }
  }
  const c = costsOf(x), costs: NonNullable<ReviewSums['costs']> = {};
  if (isNum(c.variablePct) && c.variablePct >= 0 && c.variablePct < 100) { costs.variablePct = c.variablePct; costs.leftPer100 = 100 - c.variablePct; }
  if (isNum(c.fixedCosts) && c.fixedCosts >= 0) {
    const month = c.fixedCosts / 12;
    if (money(month * 12, c.fixedCosts)) { costs.fixedYear = c.fixedCosts; costs.fixedMonth = month; }
  }
  if (Object.keys(costs).length) out.costs = costs;
  const wc = workedLimit(x);
  if (wc) out.wc = wc;
  if (ask) out.wcAsk = ask;
  if (out.cost && out.cost.total > 0 && out.funds) {
    const c = out.cost.total, amount = c - out.funds.total, again = inPaise([...out.cost.lines.map((l) => l.amount), ...out.funds.lines.map((l) => -l.amount)]);
    if (money(amount, again)) out.own = { amount, pct: (amount / c) * 100 };
  }
  if (ask && ask.limit > 0 && isNum(x.loan.amount) && x.loan.amount > 0) {
    const total = x.loan.amount + ask.limit;
    if (money(total, inPaise([x.loan.amount, ask.limit]))) out.exposure = { termLoan: x.loan.amount, wcLimit: ask.limit, total };
  }
  return out;
}

/** What the bank lends for the project and the cost it is a part of: the report's own once it is worked, with the interest
 * and the fee before the sales start (`perLoan`: how much of them each rupee of the term loan brings, in the cost and in what
 * is lent), else from the figures typed so far. The report's is worked again from the other sources of finance. */
export function lentFor(x: ReportInput, r?: Report): { lent: number; cost: number; worked: boolean; perLoan: { cost: number; lent: number } } | undefined {
  if (!r) {
    const sums = reviewSums(x), lent = sums.funds?.lines.filter((l) => l.id === 'loan' || l.id === 'wcLoan').reduce((t, l) => t + l.amount, 0) ?? 0;
    return sums.cost && { lent, cost: sums.cost.total, worked: false, perLoan: { cost: 0, lent: 0 } };
  }
  const f = r.finance, lent = f.termLoan + f.wcLoan + f.interestAdded, cost = r.projectCost;
  if (!money(lent, cost - f.promoter - f.subsidy - f.unsecured - f.earnings) || !money(cost, r.cost.reduce((t, l) => t + l.amount, 0))) return undefined;
  const before = r.cost.reduce((t, l) => t + (l.id === 'idc' || l.id === 'fee' ? l.amount : 0), 0), each = (n: number) => (f.termLoan > 0 ? n / f.termLoan : 0);
  return { lent, cost, worked: true, perLoan: { cost: each(before), lent: each(f.interestAdded) } };
}
