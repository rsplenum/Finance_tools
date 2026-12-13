/**
 * The laws every money figure must obey (LAW1, docs/LAWS-DRAFT.md): the Income-tax Acts', the RBI's and arithmetic's, each
 * a test any tool's figures can be put through. One part for every tool (Rahul, 29-11-2026: "The fixes should be shared
 * across all modules"): the DSCR, the project report (through the DSCR's plan), the CMA's years ahead and the cash-credit
 * projections are each read into the shapes below and tested by the same functions. A breach names its rule by the
 * draft's id (T1, L2 …), so a failing simulation points at the law, not at a tool. Pure, no DOM; never changes a figure.
 */
import type { YearDebt } from './loan';
import { emi } from './util';
import { taxOn, LOSSES, PARTNERS, type Borrower, type LossInput, type LossesBefore, type Partners, type SetOffYear } from './tax';

/** A rule broken: its id in docs/LAWS-DRAFT.md, the year, and what is wrong, in figures. */
export interface Breach { rule: string; fy?: string; text: string }

/** Within a rupee (the tools round some figures to the rupee, others to the paisa). */
const near = (a: number, b: number, tol = 1) => Math.abs(a - b) <= tol + 1e-9 * Math.max(Math.abs(a), Math.abs(b));
const yearNo = (fy: string) => Number(fy.slice(0, 4));
const f2 = (x: number) => x.toFixed(2);
/** More than another by over a paisa and a billionth of the larger (PROVE2): two routes to a figure of ₹1.5 lakh crore part
 * by a few paise in its last digits, as T2 found; `near`'s allowance, one way. */
const above = (a: number, b: number) => a > b + 0.01 + 1e-9 * Math.max(Math.abs(a), Math.abs(b));

/** A year's tax as the tools show it: the profit it is on after any loss set off, and the tax. */
export interface TaxYear { fy: string; taxable: number; tax: number }

/**
 * T1 and X3: tax is on the profit after interest and depreciation and the losses set off, never below nil, nil when
 * nothing is taxable; and, when who the borrower is is known, exactly the one tax function's figure (`taxOn`, within a
 * rupee for the tools that round to it). `flat`, a typed rate in per cent in place of a borrower, is taken on the profit.
 */
export function taxLaw(years: TaxYear[], by?: Borrower | { flat: number }): Breach[] {
  const out: Breach[] = [];
  for (const y of years) {
    if (y.taxable < -0.005) out.push({ rule: 'T1', fy: y.fy, text: `the profit taxed is ${f2(y.taxable)}, below nil` });
    if (y.tax < -0.005) out.push({ rule: 'T1', fy: y.fy, text: `the tax is ${f2(y.tax)}, below nil` });
    if (y.taxable <= 0 && Math.abs(y.tax) > 0.005) out.push({ rule: 'T1', fy: y.fy, text: `tax of ${f2(y.tax)} on nothing taxable` });
    if (!by) continue;
    const want = 'flat' in by ? Math.max(0, y.taxable) * by.flat / 100 : taxOn(Math.max(0, y.taxable), by);
    if (!near(y.tax, want)) out.push({ rule: 'X3', fy: y.fy, text: `tax ${f2(y.tax)}, but the tax function gives ${f2(want)} on ${f2(y.taxable)}` });
  }
  return out;
}

/** A year's interest added to a loan in place of being paid, and the added interest its instalments repay. */
export interface AddedYear { fy: string; added: number; released: number }

/**
 * T2 and T3: interest added to a loan is not paid, so it is deducted for tax only as the instalments repay it. Never more
 * deducted, to any year's end, than was added by then (T2); and, over a loan wholly inside the years (`whole`), all of
 * it deducted in the end, none lost and none twice (T3).
 */
export function addedInterestLaw(years: AddedYear[], whole: boolean): Breach[] {
  const out: Breach[] = [];
  let added = 0, released = 0;
  for (const y of years) {
    if (y.added < -0.005 || y.released < -0.005) out.push({ rule: 'T2', fy: y.fy, text: `added ${f2(y.added)}, repaid ${f2(y.released)}: below nil` });
    added += y.added; released += y.released;
    if (released > added + 0.01 + 1e-9 * added) out.push({ rule: 'T2', fy: y.fy, text: `added interest deducted to date ${f2(released)}, more than the ${f2(added)} added` });
  }
  if (whole && !near(added, released)) out.push({ rule: 'T3', text: `over the loan ${f2(added)} of interest added and ${f2(released)} deducted` });
  return out;
}

/** T17 and T2 together: the profit the tax sees is the book profit with the added interest back and the repaid part off,
 * and, where the tax's depreciation differs from the books' (a part first year, SIM1p), the books' back and the tax's off. */
export interface ProfitLawYear { fy: string; pbdit: number; assetIncome: number; depreciation: number; nonCash: number; interestTL: number; interestOther: number; pbt: number; interestAdded: number; released: number; partnersAdded?: number; duesAdded?: number; taxDepreciation?: number; taxProfit: number }
export function profitLaw(years: ProfitLawYear[]): Breach[] {
  const out: Breach[] = [];
  for (const y of years) {
    // Principal is never in the profit (T17): the profit is PBDIT less depreciation, non-cash charges and interest alone.
    const pbt = y.pbdit + y.assetIncome - y.depreciation - y.nonCash - y.interestTL - y.interestOther;
    if (!near(y.pbt, pbt, 0.01)) out.push({ rule: 'T17', fy: y.fy, text: `profit before tax ${f2(y.pbt)}, but its parts give ${f2(pbt)}` });
    const partners = y.partnersAdded ?? 0, dues = y.duesAdded ?? 0, apart = y.depreciation - (y.taxDepreciation ?? y.depreciation);
    if (!near(y.taxProfit, y.pbt + y.interestAdded - y.released + dues + partners + apart, 0.01)) out.push({ rule: 'T2', fy: y.fy, text: `the profit the tax sees is ${f2(y.taxProfit)}, not profit before tax ${f2(y.pbt)} + added ${f2(y.interestAdded)} − repaid ${f2(y.released)} + dues ${f2(dues)} + partners ${f2(partners)}${apart ? ` + books' less tax's depreciation ${f2(apart)}` : ''}` });
  }
  return out;
}

/** A year's unpaid dues added back for the tax (T6): negative when deducted. */
export interface DuesLawYear { fy: string; added: number }
/**
 * T6: taxes, duties and the employer's PF and gratuity dues unpaid at the return's date are deducted only in the year they
 * are paid (1961 Act s.43B; 2025 Act s.37(2)). Worked here a third way, as a running balance: the add-backs from the first
 * year shown, on the sum already unpaid when the years begin, must leave at each year's end exactly the sum unpaid then
 * (the year it is for reached, the year paid not), never below nil nor above the sum; with no sum given, or one not whole,
 * nothing moves at all.
 */
export function duesLaw(years: DuesLawYear[], dues?: { amount: number; owed?: string; paid?: string }): Breach[] {
  const out: Breach[] = [];
  const whole = !!dues && dues.amount > 0 && dues.amount < Infinity && !!dues.owed && !!dues.paid && (dues.paid === 'later' || dues.paid > dues.owed);
  const unpaid = (endOf: string) => (whole && endOf >= dues!.owed! && (dues!.paid === 'later' || endOf < dues!.paid!) ? dues!.amount : 0);
  if (!years.length) return out;
  const y0 = Number(years[0].fy.slice(0, 4)), before = `${y0 - 1}-${String(y0 % 100).padStart(2, '0')}`;
  let balance = unpaid(before);
  for (const y of years) {
    balance += y.added;
    if (balance < -0.005 || balance > (whole ? dues!.amount : 0) + 0.005) out.push({ rule: 'T6', fy: y.fy, text: `${f2(balance)} of dues counted unpaid at the year's end, outside nil to the sum` });
    if (!near(balance, unpaid(y.fy), 0.01)) out.push({ rule: 'T6', fy: y.fy, text: `the add-backs leave ${f2(balance)} unpaid at the year's end, not the ${f2(unpaid(y.fy))} the dues give` });
  }
  return out;
}

/** A firm's year: its profit after the partners' pay and interest (`profit`), those given, and what the tax added back. */
export interface PartnersLawYear { fy: string; profit: number; partners?: Partners; firm: boolean; added: number }
/**
 * T13: a firm's partners' interest and pay are deducted only within the Act's limits for the year (1961 Act s.40(b), 2025
 * Act s.35(e), engine/data/tax.json `partners`). The interest deducted is at most the capital at the limit's rate; the pay
 * deducted is at most the limit on the book profit (profit + pay + the interest beyond the limit), and is the whole limit
 * when more was paid; nothing is added back for any other borrower, nor more than was paid. Worked here a third way: the
 * capital from the rate, and the pay limit by walking its bands.
 */
export function partnersLaw(years: PartnersLawYear[]): Breach[] {
  const out: Breach[] = [];
  for (const y of years) {
    const pay = Math.max(0, y.partners?.pay ?? 0), interest = Math.max(0, y.partners?.interest ?? 0), rate = y.partners?.ratePct ?? 0;
    if (y.added < -0.005) out.push({ rule: 'T13', fy: y.fy, text: `${f2(y.added)} added back, below nil` });
    if (y.added > pay + interest + 0.01) out.push({ rule: 'T13', fy: y.fy, text: `${f2(y.added)} added back, more than the ${f2(pay + interest)} paid` });
    if (!y.firm || !(pay + interest > 0)) { if (Math.abs(y.added) > 0.005) out.push({ rule: 'T13', fy: y.fy, text: `${f2(y.added)} added back for a borrower who is not a firm, or with nothing paid` }); continue; }
    const rule = PARTNERS.acts.find((a) => y.fy >= a.from && y.fy <= (a.to ?? '9999'));
    if (!rule) { if (Math.abs(y.added) > 0.005) out.push({ rule: 'T13', fy: y.fy, text: `${f2(y.added)} added back in a year no Act's limits cover` }); continue; }
    const capital = rate > 0 ? (interest * 100) / rate : 0, allowedInterest = rate > rule.interestPct ? (capital * rule.interestPct) / 100 : interest;
    const above = interest - allowedInterest, bookProfit = y.profit + pay + above;
    let left = bookProfit, limit = 0;
    for (const [upTo, pct] of [[rule.pay.first, rule.pay.firstPct], [Infinity, rule.pay.restPct]] as const) {
      const part = Math.max(0, Math.min(left, upTo)); limit += (part * pct) / 100; left -= part;
    }
    limit = Math.max(rule.pay.floor, limit);
    const payDeducted = pay - (y.added - above);
    if (payDeducted > limit + 0.01) out.push({ rule: 'T13', fy: y.fy, text: `pay of ${f2(payDeducted)} deducted, above the limit of ${f2(limit)} on a book profit of ${f2(bookProfit)}` });
    if (pay > limit + 0.01 && !near(payDeducted, limit, 0.01)) out.push({ rule: 'T13', fy: y.fy, text: `pay of ${f2(pay)} paid and ${f2(payDeducted)} deducted, not the limit of ${f2(limit)}` });
    if (pay <= limit && !near(y.added, above, 0.01)) out.push({ rule: 'T13', fy: y.fy, text: `${f2(y.added)} added back with the pay within its limit; the interest beyond the limit is ${f2(above)}` });
  }
  return out;
}

/**
 * T14 and T15: a loss carried forward as the Acts allow. Set off only against profit, a business loss only against the
 * business's (profit less the other income); business loss first, then unabsorbed depreciation; the taxable profit is
 * what is left; what is brought, made, set off, lapsed and carried add up, and each year brings what the last carried; a
 * business loss lapses only after its eighth year; unabsorbed depreciation never lapses.
 */
export function setOffLaw(input: LossInput[], set: SetOffYear[], before: LossesBefore = {}): Breach[] {
  const out: Breach[] = [];
  if (input.length !== set.length) return [{ rule: 'T14', text: `${input.length} years in, ${set.length} years set off` }];
  if (before.notCounted) return out;
  const limit = LOSSES.businessYears;
  // Each business loss by the year it arose: those brought in and those the years make.
  const arose: { from: number; amount: number }[] = (before.business ?? []).filter((b) => b.amount > 0).map((b) => ({ from: yearNo(b.fy), amount: b.amount }));
  set.forEach((s, i) => {
    const y = input[i], fy = s.fy, profit = Math.max(0, y.pbt), business = Math.max(0, y.pbt - Math.max(0, y.other ?? 0));
    if (above(s.setOff, profit)) out.push({ rule: 'T14', fy, text: `set off ${f2(s.setOff)} against a profit of ${f2(profit)}` });
    if (above(s.setOffBusiness, business)) out.push({ rule: 'T14', fy, text: `a business loss of ${f2(s.setOffBusiness)} set off against business profit of ${f2(business)}` });
    if (s.setOffDepreciation > 0.01 && s.setOffBusiness + 0.01 < Math.min(s.broughtBusiness, business))
      out.push({ rule: 'T14', fy, text: 'unabsorbed depreciation set off before the business loss brought forward' });
    if (!near(s.taxable, profit - s.setOff, 0.01) || s.taxable < -0.005) out.push({ rule: 'T14', fy, text: `taxable ${f2(s.taxable)}, not profit ${f2(profit)} less set off ${f2(s.setOff)}` });
    if (!near(s.brought + s.loss - s.setOff - s.lapsed, s.carried, 0.01)) out.push({ rule: 'T14', fy, text: 'brought + loss − set off − lapsed is not what is carried' });
    if (i > 0 && !near(s.brought, set[i - 1].carried, 0.01)) out.push({ rule: 'T14', fy, text: `brings ${f2(s.brought)}, the year before carried ${f2(set[i - 1].carried)}` });
    if (i > 0 && !near(s.broughtDepreciation + s.lossDepreciation - s.setOffDepreciation, s.carriedDepreciation, 0.01))
      out.push({ rule: 'T15', fy, text: 'unabsorbed depreciation lost: brought + made − set off is not what is carried' });
    if (y.pbt < 0 && !near(s.loss, -y.pbt, 0.01)) out.push({ rule: 'T14', fy, text: `a loss of ${f2(-y.pbt)} carried as ${f2(s.loss)}` });
    if (s.lossBusiness > 0) arose.push({ from: yearNo(fy), amount: s.lossBusiness });
    const old = arose.filter((a) => a.from + limit <= yearNo(fy)).reduce((t, a) => t + a.amount, 0);
    if (above(s.lapsed, old)) out.push({ rule: 'T14', fy, text: `${f2(s.lapsed)} lapsed, but only ${f2(old)} of business loss is past its ${limit} years` });
  });
  return out;
}

/**
 * L1 and L2: a loan repays what was drawn and what was added, no more, no less; each year its balance moves by what was
 * added less what was repaid; interest added is never more than the interest charged. `whole`: the loan ends inside the
 * years given, so its last balance is nil.
 */
export function scheduleLaw(years: YearDebt[], amount: number, whole = true): Breach[] {
  const out: Breach[] = [];
  let open = amount, principal = 0, added = 0;
  for (const y of years) {
    const a = y.added ?? 0;
    if (y.principal < -0.005 || y.interest < -0.005 || a < -0.005) out.push({ rule: 'L2', fy: y.fy, text: 'a figure below nil' });
    if (a > y.interest + 0.01) out.push({ rule: 'L2', fy: y.fy, text: `${f2(a)} added, more than the ${f2(y.interest)} charged` });
    if (!near(y.closing, open + a - y.principal)) out.push({ rule: 'L2', fy: y.fy, text: `closing ${f2(y.closing)}, not ${f2(open)} + added ${f2(a)} − repaid ${f2(y.principal)}` });
    if ((y.released ?? 0) > y.principal + 0.01) out.push({ rule: 'T2', fy: y.fy, text: `${f2(y.released ?? 0)} of added interest repaid out of ${f2(y.principal)} of principal` });
    open = y.closing; principal += y.principal; added += a;
  }
  if (whole) {
    if (!near(principal, amount + added)) out.push({ rule: 'L1', text: `repays ${f2(principal)}, drawn ${f2(amount)} and added ${f2(added)}` });
    if (years.length && !near(years[years.length - 1].closing, 0)) out.push({ rule: 'L1', text: `ends owing ${f2(years[years.length - 1].closing)}` });
  }
  return out;
}

/** A year of a DSCR statement as every tool shows it. */
export interface DscrLawRow { fy: string; available: number; service: number; counted: boolean; dscr?: number }

/**
 * D2 and D3: a year with no debt service is not counted and has no ratio, never 0.00; a counted year's ratio is its cash
 * available over its debt service; the average, when it is the total method, is the counted years' totals divided.
 */
export function dscrLaw(rows: DscrLawRow[], average?: number, total = true): Breach[] {
  const out: Breach[] = [];
  let a = 0, s = 0;
  for (const r of rows) {
    if (r.service <= 0 && (r.counted || r.dscr !== undefined)) out.push({ rule: 'D2', fy: r.fy, text: 'a year with no debt service counted or given a ratio' });
    if (r.counted && r.service > 0) {
      a += r.available; s += r.service;
      if (r.dscr === undefined || !near(r.dscr, r.available / r.service, 1e-9)) out.push({ rule: 'D2', fy: r.fy, text: `ratio ${r.dscr}, not ${f2(r.available)} ÷ ${f2(r.service)}` });
    }
  }
  if (total && s > 0 && (average === undefined || !near(average, a / s, 1e-9))) out.push({ rule: 'D3', text: `average ${average}, not the counted years' ${f2(a)} ÷ ${f2(s)}` });
  if (total && s === 0 && average !== undefined) out.push({ rule: 'D3', text: 'an average with no year counted' });
  return out;
}

/**
 * D4: interest added in a year is added back to the cash available and is not that year's debt service. `service` and
 * `available` are the year's, with and without the added interest, as the tool worked them from its parts.
 */
export interface AddedCashYear { fy: string; added: number; interestInService: number; interestCharged: number }
export function addedCashLaw(years: AddedCashYear[]): Breach[] {
  const out: Breach[] = [];
  for (const y of years) if (!near(y.interestInService, y.interestCharged - y.added, 0.01))
    out.push({ rule: 'D4', fy: y.fy, text: `interest in the debt service ${f2(y.interestInService)}, not ${f2(y.interestCharged)} charged less ${f2(y.added)} added` });
  return out;
}

/**
 * D5, the DSCR's side: a year's cash available less its debt service is the profit after tax, the depreciation, the
 * non-cash charges and the interest added to a loan (not paid), less the owner's drawings, the term-loan principal and the
 * existing EMIs: every interest counted on both sides cancels. Read from the plan's own rows, whatever the method.
 */
export interface DscrCashYear { fy: string; available: number; service: number; pat: number; depreciation: number; nonCash: number; added: number; drawings: number; principal: number; emis: number }
export function dscrCashLaw(years: DscrCashYear[]): Breach[] {
  return years.filter((y) => !near(y.available - y.service, y.pat + y.depreciation + y.nonCash + y.added - y.drawings - y.principal - y.emis, 0.01))
    .map((y) => ({ rule: 'D5', fy: y.fy, text: `cash available less debt service ${f2(y.available - y.service)}, not ${f2(y.pat)} + ${f2(y.depreciation)} + ${f2(y.nonCash)} + ${f2(y.added)} − ${f2(y.drawings)} − ${f2(y.principal)} − ${f2(y.emis)}` }));
}

/**
 * D5, the report's side: the year's change in cash is the DSCR's cash available less its debt service, less the rise in
 * working capital (stock and debtors less creditors and the bank's limit), plus the funds brought in (capital, subsidy,
 * unsecured loans, the term loan drawn in cash: the interest added to it is in the cash available already, D4), less the
 * assets bought and the preliminary expenses paid, plus what the DSCR's
 * debt service counts and the report's cash flow leaves outside (the loans already running, a stated assumption).
 */
export interface ReportCashYear { fy: string; cashLeft: number; net: number; workingCapital: number; fundsIn: number; assetsBought: number; outside: number }
export function reportCashLaw(years: ReportCashYear[]): Breach[] {
  return years.filter((y) => !near(y.net, y.cashLeft - y.workingCapital + y.fundsIn - y.assetsBought + y.outside, 0.01))
    .map((y) => ({ rule: 'D5', fy: y.fy, text: `change in cash ${f2(y.net)}, not ${f2(y.cashLeft)} − ${f2(y.workingCapital)} + ${f2(y.fundsIn)} − ${f2(y.assetsBought)} + ${f2(y.outside)}` }));
}

/** P1: the balance sheet balances, every year, to the rupee. */
export function balanceLaw(years: { fy: string; assets: number; liabilities: number }[]): Breach[] {
  return years.filter((y) => !near(y.assets, y.liabilities)).map((y) => ({ rule: 'P1', fy: y.fy, text: `assets ${f2(y.assets)}, liabilities ${f2(y.liabilities)}` }));
}

/** P2: the means of finance meet the cost of the project, and the promoters bring nil or more. */
export function financeLaw(f: { total: number; promoter: number; parts: number[] }, projectCost: number): Breach[] {
  const out: Breach[] = [];
  if (!near(f.total, projectCost)) out.push({ rule: 'P2', text: `finance ${f2(f.total)} against a cost of ${f2(projectCost)}` });
  if (!near(f.parts.reduce((t, x) => t + x, 0), f.total)) out.push({ rule: 'P2', text: 'the means of finance do not add up to their total' });
  if (f.promoter < -0.005) out.push({ rule: 'P2', text: `the promoters bring ${f2(f.promoter)}, below nil` });
  return out;
}

/** D5 for a year of cash: what came in less what went out is the change in cash, to the rupee. */
export function cashLaw(years: { fy: string; opening: number; closing: number; sources: number; uses: number }[]): Breach[] {
  const out: Breach[] = [];
  years.forEach((y, i) => {
    if (!near(y.closing, y.opening + y.sources - y.uses)) out.push({ rule: 'D5', fy: y.fy, text: `cash closes at ${f2(y.closing)}, not ${f2(y.opening)} + ${f2(y.sources)} − ${f2(y.uses)}` });
    if (i > 0 && !near(y.opening, years[i - 1].closing)) out.push({ rule: 'D5', fy: y.fy, text: `opens at ${f2(y.opening)}, the year before closed at ${f2(years[i - 1].closing)}` });
  });
  return out;
}

/** T12 and the slabs' shape, on the tax function itself: nil up to the rebate's line, never more than the income above it, rising with income. */
export function taxFunctionLaw(b: Borrower, incomes: number[]): Breach[] {
  const out: Breach[] = [];
  const xs = [...incomes].sort((p, q) => p - q);
  xs.forEach((x, i) => {
    const t = taxOn(x, b);
    if (t < 0 || t > x) out.push({ rule: 'T1', text: `${b.id}: tax ${f2(t)} on ${f2(x)}` });
    if (i > 0 && t + 0.005 < taxOn(xs[i - 1], b)) out.push({ rule: 'T12', text: `${b.id}: tax falls from ${f2(taxOn(xs[i - 1], b))} to ${f2(t)} as income rises to ${f2(x)}` });
    // More income never leaves less after the tax before the cess: the reliefs at the rebate's and the surcharges' lines
    // (T11, T12) cap the rise in tax and surcharge at the rise in income; the cess is then charged on the whole, so the tax
    // with the cess can rise by up to (1 + cess) times the income above a line, as the Act sets it.
    if (i > 0 && (t - taxOn(xs[i - 1], b)) / (1 + b.cess / 100) > x - xs[i - 1] + 0.005) out.push({ rule: 'T12', text: `${b.id}: tax before cess rises by more than the ${f2(x - xs[i - 1])} more income from ${f2(xs[i - 1])} to ${f2(x)}` });
  });
  return out;
}

/** The loan factor's check (L1 again, by the closed form): an EMI loan's instalment repays it exactly. */
export const emiLaw = (amount: number, ratePct: number, months: number, instalment: number): Breach[] =>
  near(instalment, emi(amount, ratePct, months), 0.01) ? [] : [{ rule: 'L1', text: `instalment ${f2(instalment)}, the closed form gives ${f2(emi(amount, ratePct, months))}` }];
