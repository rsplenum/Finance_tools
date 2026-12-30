/**
 * Tax by borrower (engine/data/tax.json, dated, with sources): who the borrower is sets the tax on a year's profit
 * before tax. A proprietor pays the new regime's slab rates, with the rebate and its marginal relief; a firm or LLP and a
 * company pay their rates; each with any surcharge (and its marginal relief) and the cess. Pure — no DOM. dscr-check.ts
 * works the tax out a second way, and the plan shows no figure unless both agree.
 */
import TAX from './data/tax.json';
import DEFAULTS from './data/defaults.json';
import { inr, rs } from './util';
import type { Sure } from './sure';

/** The income from which a rate applies, and the rate (%). */
export type Band = [number, number];
export interface Borrower {
  id: string;
  label: string;
  who: string;
  slabs: Band[];
  rebate?: { incomeUpTo: number; max: number };
  surcharge: Band[];
  cess: number;
  law: string;
  source: string;
  kind: string;
  date: string;
  sure: Sure;
  read?: string;
}

export const BORROWERS = TAX.borrowers as unknown as Borrower[];
export const TAX_STATUS = TAX.status;
/** The standard deduction from a salary or a pension under the new regime, a year (ELIG6: the old scheme's pension). */
export const STANDARD_DEDUCTION = TAX.standardDeduction;
/** A company's regular rates (DSCR8c, C2), outside the concessional regime: found by `borrowerOf`, so every engine taxes
 * by them, and never offered among who runs the business. */
export const COMPANY_REGULAR = TAX.companyRegular.rates as unknown as Borrower[];
export const COMPANY_REGULAR_WHAT = TAX.companyRegular.what;
export const borrowerOf = (id?: string) => BORROWERS.find((b) => b.id === id) ?? COMPANY_REGULAR.find((b) => b.id === id);

/**
 * CONV4 (docs/CONVENTIONS.md row 53): the DSCR's stated rate (defaults.json `tax`, 31.2%) is a firm's, 30% with the 4%
 * cess. Above Rs. 1,00,00,000 of profit a firm pays its 12% surcharge too, with marginal relief, so while the stated rate
 * stands it is taxed as a firm is: the firm's one slab set so that with its cess it gives the rate (30% at 31.2%), its
 * surcharge, relief and cess kept.
 */
export function assumedFirm(pct: number): Borrower {
  const f = borrowerOf('firm') as Borrower;
  return { ...f, slabs: [[0, pct / (1 + f.cess / 100)]] };
}

/** The slab rates by the ready reckoner: the tax up to the start of the income's slab, then that slab's rate on the rest. */
function slabTax(income: number, slabs: Band[]): number {
  let k = 0, upTo = 0;
  for (; k + 1 < slabs.length && income > slabs[k + 1][0]; k++) upTo += ((slabs[k + 1][0] - slabs[k][0]) * slabs[k][1]) / 100;
  return upTo + ((income - slabs[k][0]) * slabs[k][1]) / 100;
}

/** Income-tax after the rebate: less the rebate up to its limit of income, and above the limit never more than the income above it. */
function afterRebate(income: number, b: Borrower): number {
  const t = slabTax(income, b.slabs);
  if (!b.rebate) return t;
  return income <= b.rebate.incomeUpTo ? Math.max(0, t - b.rebate.max) : Math.min(t, income - b.rebate.incomeUpTo);
}

/**
 * The tax on a year's profit before tax, nil on a loss: income-tax after any rebate; the surcharge of the highest
 * threshold the income passes, but never more than the tax at that threshold plus the income above it (marginal relief);
 * then the cess on both.
 */
export function taxOn(income: number, b: Borrower): number {
  if (!(income > 0)) return 0;
  let tax = afterRebate(income, b), passed = -1;
  b.surcharge.forEach(([from], i) => { if (income > from) passed = i; });
  if (passed >= 0) {
    const [from, pct] = b.surcharge[passed], below = passed > 0 ? b.surcharge[passed - 1][1] : 0;
    tax = Math.min(tax * (1 + pct / 100), afterRebate(from, b) * (1 + below / 100) + (income - from));
  }
  return tax * (1 + b.cess / 100);
}

/**
 * The same tax laid out step by step, as the Excel copy's Workings redo it by formulas: the profit taxed (nil on a loss),
 * each slab's tax, their total, after any rebate, with the surcharge and its marginal relief, the cess, and the tax
 * (taxOn's figure); `caps`, at each surcharge threshold the tax there with the surcharge below it, which the relief adds
 * the income above the threshold to.
 */
export function taxSteps(income: number, b: Borrower) {
  const x = income > 0 ? income : 0;
  const bands = b.slabs.map(([from, rate], k) => (Math.max(0, Math.min(x, k + 1 < b.slabs.length ? b.slabs[k + 1][0] : Infinity) - from) * rate) / 100);
  const slabs = bands.reduce((a, t) => a + t, 0);
  const rebated = !b.rebate ? slabs : x <= b.rebate.incomeUpTo ? Math.max(0, slabs - b.rebate.max) : Math.min(slabs, x - b.rebate.incomeUpTo);
  const caps = b.surcharge.map(([from], j) => afterRebate(from, b) * (1 + (j ? b.surcharge[j - 1][1] : 0) / 100));
  let passed = -1;
  b.surcharge.forEach(([from], j) => { if (x > from) passed = j; });
  const surcharged = passed < 0 ? rebated : Math.min(rebated * (1 + b.surcharge[passed][1] / 100), caps[passed] + (x - b.surcharge[passed][0]));
  const cess = (surcharged * b.cess) / 100;
  return { income: x, bands, slabs, rebated, caps, surcharged, cess, tax: x > 0 ? surcharged + cess : 0 };
}

/** The tax in one line of plain words, from the rates: "25.168%", "31.2%; 34.944% above ₹1,00,00,000", or the slab rates. */
export function taxSummary(b: Borrower): string {
  const cess = 1 + b.cess / 100, pct = (x: number) => `${+x.toFixed(3)}%`;
  if (b.slabs.length > 1) {
    const rates = b.slabs.map(([, r]) => r).filter((r) => r > 0);
    return `slab rates of ${rates[0]}% to ${rates[rates.length - 1]}% with ${b.cess}% cess${b.rebate ? `, nothing up to ${rs(b.rebate.incomeUpTo)} of profit` : ''}`;
  }
  const at = (surcharge: number) => pct(b.slabs[0][1] * (1 + surcharge / 100) * cess);
  const always = b.surcharge.find(([from]) => from === 0)?.[1] ?? 0;
  return [at(always), ...b.surcharge.filter(([from]) => from > 0).map(([from, s]) => `${at(s)} above ${rs(from)}`)].join('; ');
}

// ---- Losses carried forward and set off (TAX1, D-POL-28) ----

/** The highest share of a profit the law takes from any borrower, surcharge and cess in: the law's highest rate
 * (engine/data/tax.json `highest`: under the old regime an individual above ₹5 crore pays 30% with a 37% surcharge and 4%
 * cess, 42.744%; the new regime's proprietor tops at 39%, a firm or a company lower), and never below the top of a
 * borrower these tools tax. A rate read off typed figures, whose borrower and regime are not known, is never taken above it. */
const topOf = (slab: number, surcharge: number, cess: number) => slab * (1 + surcharge / 100) * (1 + cess / 100) / 100;
export const HIGHEST = TAX.highest;
export const TOP_RATE = Math.max(topOf(HIGHEST.slab, HIGHEST.surcharge, HIGHEST.cess),
  ...BORROWERS.map((b) => topOf(b.slabs[b.slabs.length - 1][1], b.surcharge[b.surcharge.length - 1]?.[1] ?? 0, b.cess)));

/** Which Income-tax Act taxes a year (engine/data/tax.json `acts`): the 1961 Act to 2025-26, the 2025 Act from 2026-27,
 * the first tax year under it; the 1961 Act still governs the years before (Rahul, 29-11-2026). One answer for every tool. */
export const ACTS = TAX.acts;
export const actFor = (fy: string) => ACTS.list.find((a) => fy >= (a.from ?? '') && fy <= (a.to ?? '9999')) ?? ACTS.list[0];
/** The Acts a run of years is taxed under, in one line: "Taxed under the Income-tax Act, 1961 for 2025-26 and the
 * Income-tax Act, 2025 from 2026-27", or under one Act alone. Empty with no years. */
export function actsLine(fys: string[]): string {
  const sorted = [...fys].sort(), acts = ACTS.list.filter((a) => sorted.some((fy) => actFor(fy) === a));
  if (!acts.length) return '';
  if (acts.length === 1) return `Taxed under the ${acts[0].act}`;
  const span = (a: (typeof acts)[number]) => { const ys = sorted.filter((fy) => actFor(fy) === a); return a.to ? (ys.length > 1 ? `for ${ys[0]} to ${ys[ys.length - 1]}` : `for ${ys[0]}`) : `from ${ys[0]}`; };
  return `Taxed under ${acts.map((a) => `the ${a.act} ${span(a)}`).join(' and ')}`;
}

/**
 * T13 (LAW1b): a firm's or LLP's partners' interest and pay, as the tax allows them (engine/data/tax.json `partners`, by
 * the year's Act: the 1961 Act's section 40(b) to 2025-26, the 2025 Act's section 35(e) from 2026-27). `pay`: the working
 * partners' pay for the year, all together; `interest`: the interest on their capital; `ratePct`: the rate it is paid at,
 * simple a year. Each is already a cost in the profit given: only what the Act does not allow is added back for the tax.
 * Not given, each is taken as within its limit (the stated assumption `taxedAsBooked`).
 */
export interface Partners { pay?: number; interest?: number; ratePct?: number }
export const PARTNERS = TAX.partners;
/** The partners' limits for a year, by its Act; none for a year before the earliest the data covers. */
export const partnersRuleFor = (fy: string) => PARTNERS.acts.find((a) => fy >= a.from && fy <= (a.to ?? '9999'));
type PartnersRule = NonNullable<ReturnType<typeof partnersRuleFor>>;
const ruleOrLatest = (fy?: string): PartnersRule => (fy && partnersRuleFor(fy)) || PARTNERS.acts[PARTNERS.acts.length - 1];
/** The most a firm may deduct for its working partners' pay, all together, on its book profit (a loss gives the floor):
 * the higher of the floor and the first slab's share on the first part, with the rest's share above it. */
export function partnersPayAllowed(bookProfit: number, fy?: string): number {
  const p = ruleOrLatest(fy).pay, bp = Math.max(0, bookProfit);
  return Math.max(p.floor, (Math.min(bp, p.first) * p.firstPct) / 100) + (Math.max(0, bp - p.first) * p.restPct) / 100;
}
/** Whether any partners' figure is given. */
export const partnersGiven = (p?: Partners) => !!p && [p.pay, p.interest].some((x) => typeof x === 'number' && x > 0);
const num = (x?: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, x) : 0);
/** One year's partners, as the tax reads them: the interest above the Act's rate (none unless the rate given is above it),
 * the book profit (the profit given with the pay added back and that interest disallowed), the pay the Act allows on it,
 * the pay above, and the whole added back to the profit the tax sees. */
export interface PartnersYear { fy: string; act: string; section: string; interestAbove: number; bookProfit: number; payAllowed: number; payAbove: number; addBack: number }
export function partnersYear(fy: string, profit: number, p: Partners): PartnersYear | undefined {
  const rule = partnersRuleFor(fy);
  if (!rule) return undefined;
  // A figure not understood (NaN) adds nothing here: `partnersNeeds` asks it again, so the result stays provisional.
  const pay = num(p.pay), interest = num(p.interest), rate = num(p.ratePct);
  const interestAbove = rate > rule.interestPct ? interest * (1 - rule.interestPct / rate) : 0;
  const bookProfit = profit + pay + interestAbove, payAllowed = partnersPayAllowed(bookProfit, fy), payAbove = Math.max(0, pay - payAllowed);
  return { fy, act: rule.act, section: rule.section, interestAbove, bookProfit, payAllowed, payAbove, addBack: payAbove + interestAbove };
}
/** What the tax adds back to a year's profit (the profit the tax sees, after the partners' pay and interest) for a firm's
 * partners: nil for any other borrower, or when nothing is given. The one route every tool takes (DSCR, project report,
 * CMA, projections), before the losses are set off. A year the data does not cover adds nothing; `partnersNeeds` says it. */
export function partnersAddBack(fy: string, profit: number, p: Partners | undefined, by?: string): number {
  if (by !== 'firm' || !partnersGiven(p)) return 0;
  return partnersYear(fy, profit, p!)?.addBack ?? 0;
}
/** What a firm’s partners still need, as needs: a figure typed but not understood (NaN), asked again, never taken as
 * nil; and the years no Act’s limits in the data cover (before 2024-25). */
const PARTNERS_ASKED = { pay: 'The partners’ pay per year', interest: 'The interest to partners per year', ratePct: 'The rate of interest to partners' } as const;
export function partnersNeeds(fys: string[], p: Partners | undefined, by?: string): string[] {
  if (by !== 'firm' || !p) return [];
  const bad = (Object.keys(PARTNERS_ASKED) as (keyof typeof PARTNERS_ASKED)[]).filter((k) => p[k] !== undefined && !Number.isFinite(p[k]));
  return [...bad.map((k) => `${PARTNERS_ASKED[k]}, as a figure`),
    ...(partnersGiven(p) ? fys.filter((fy) => !partnersRuleFor(fy)).map((fy) => `The partners’ limits for ${fy}: this tool has the Acts’ limits from 2024-25`) : [])];
}
/**
 * T6 (LAW1c): taxes, duties, cess and fees, and the employer's provident fund, superannuation and gratuity dues, owed for a
 * year but not paid by its return's due date (Income-tax Act, 2025, section 37(2); the 1961 Act's section 43B). Already a
 * cost in the books in the year they are for, the tax deducts them only in the year they are paid: added back in the year
 * they are for (`owed`) and deducted in the year they are paid (`paid`, or 'later', after the years shown). One sum; a
 * year before the years shown may be `owed`, so a due from the books paid in the first year ahead is deducted there.
 */
export interface Dues { amount: number; owed?: string; paid?: string }
/** The answer for dues paid after the years a tool shows. */
export const DUES_LATER = 'later';
const duesWhole = (d?: Dues): d is Dues & { owed: string; paid: string } =>
  !!d && Number.isFinite(d.amount) && d.amount > 0 && !!d.owed && !!d.paid && (d.paid === DUES_LATER || d.paid > d.owed);
/** What the tax adds back to a year's profit for the dues (negative in the year they are paid): the one route every tool
 * takes, for every borrower and a flat rate alike, before the partners' book profit and the losses. Nil until whole. */
export function duesAddBack(fy: string, d?: Dues): number {
  if (!duesWhole(d)) return 0;
  return (fy === d.owed ? d.amount : 0) - (fy === d.paid ? d.amount : 0);
}
/** What the dues still need, as needs: the sum as a figure above nil, the year they are for, the year they are paid,
 * after it. Nothing typed, nothing needed (the stated assumption `taxedAsBooked` stands). */
export function duesNeeds(d?: Dues): string[] {
  if (!d) return [];
  const out: string[] = [];
  if (!(Number.isFinite(d.amount) && d.amount > 0)) out.push('The dues unpaid at the return’s date, as a figure above 0');
  if (!d.owed) out.push('The year the unpaid dues are for');
  if (!d.paid) out.push('The year the unpaid dues are paid');
  else if (d.owed && d.paid !== DUES_LATER && d.paid <= d.owed) out.push('The year the unpaid dues are paid, after the year they are for');
  return out;
}
/** Whether the dues are given whole, so the stated assumption says them. */
export const duesGiven = (d?: Dues) => duesWhole(d);

/**
 * T6, T13 (LAW1): the one stated assumption on the profit the tax sees (engine/data/defaults.json `taxedAsBooked`): dues
 * paid by the return's date and partners paid within the limits. Every tool that taxes a profit says it beside its tax
 * rule, in the same words (`withTaxedAsBooked`), until a tool asks those lines.
 */
export interface StatedAssumption { id: string; what: string; value: string; shown: string; why: string; brief: string; reason: string; decided: string }
type Variant = { shown: string; brief: string; reason: string };
type TaxedAsBooked = StatedAssumption & { partnersGiven: Variant; duesGiven: Variant & { later: string; in: string; decided: string }; bothGiven: Variant };
const TAXED = DEFAULTS.assumptions.find((a) => a.id === 'taxedAsBooked') as TaxedAsBooked;
export const TAXED_AS_BOOKED: StatedAssumption = (({ partnersGiven: _p, duesGiven: _d, bothGiven: _b, ...a }) => a)(TAXED);
/** The assumption as it stands (T13, LAW1b): once a firm's partners are given, `added` is the engine's add-back over all the
 * years (0 when within the limits), said in its place, so no tool says "within the limits" over a table that adds back. */
export function taxedAsBooked(added?: number, dues?: Dues): StatedAssumption {
  // T6 (LAW1c): once the dues are given whole, the sum, the year it is for and the year paid are said in their place.
  const d = duesGiven(dues) ? dues! : undefined;
  if (added === undefined && !d) return TAXED_AS_BOOKED;
  const g = d ? (added === undefined ? TAXED.duesGiven : TAXED.bothGiven) : TAXED.partnersGiven, w = TAXED.duesGiven;
  const shown = g.shown.replace('{added}', inr(added ?? 0, 0)).replace('{dues}', inr(d?.amount ?? 0, 0)).replace('{owed}', d?.owed ?? '')
    .replace('{paid}', d?.paid === DUES_LATER ? w.later : w.in.replace('{fy}', d?.paid ?? ''));
  return { ...TAXED_AS_BOOKED, shown, brief: g.brief, reason: g.reason };
}
/** The add-back over all the years, by year as an engine gives it; undefined while no partners are given. */
export const partnersTotal = (by?: Partial<Record<string, number>> | number[]) =>
  by === undefined ? undefined : Object.values(by).reduce((t: number, v) => t + (v ?? 0), 0);
/** D-POL-08 (SIM22b (c)): a proprietor's tax at the new regime's slabs on the business's profit as the only income
 * (engine/data/defaults.json `proprietorTax`), in the words of a tool with no rate to type: the report, the CMA and the
 * projections say it beside their rule on tax whenever a proprietor runs the business. The DSCR says its own, with a rate. */
type ProprietorTax = Omit<StatedAssumption, 'decided'> & { decided: string; noRate: { why: string; reason: string } };
const PROPRIETOR = DEFAULTS.assumptions.find((a) => a.id === 'proprietorTax') as unknown as ProprietorTax;
export const PROPRIETOR_TAX: StatedAssumption = { id: PROPRIETOR.id, what: PROPRIETOR.what, value: PROPRIETOR.value, shown: PROPRIETOR.shown, brief: PROPRIETOR.brief, why: PROPRIETOR.noRate.why, reason: PROPRIETOR.noRate.reason, decided: PROPRIETOR.decided };
/** DSCR8f (D-POL-30): a company taxed at the concessional rate of section 200 because no regime was picked
 * (engine/data/defaults.json `companyTax`): every tool that taxes a company says it, and drops it once a regular rate is
 * picked (`taxBy` then a `companyRegular` id, never 'company'). */
const COMPANY = DEFAULTS.assumptions.find((a) => a.id === 'companyTax') as unknown as StatedAssumption;
export const COMPANY_TAX: StatedAssumption = { id: COMPANY.id, what: COMPANY.what, value: COMPANY.value, shown: COMPANY.shown, brief: COMPANY.brief, why: COMPANY.why, reason: COMPANY.reason, decided: COMPANY.decided };
/** Whom the tax is worked out for: the borrower, and for a company the regular rate when one is picked (DSCR8c, DSCR8f);
 * the concessional regime when none is. One rule for every tool's page. */
export const taxByWho = (borrower?: string, regime?: string) => {
  const id = borrowerOf(borrower)?.id;
  return id === 'company' && regime && COMPANY_REGULAR.some((b) => b.id === regime) ? regime : id;
};
/** A tool's rules with the profit-the-tax-sees assumption placed right after its rule on tax (or at the end), and before
 * it, for a proprietor (`who`, a borrower's id), the profit taken as the only income, and for a company on no regular rate
 * the concessional regime. */
export function withTaxedAsBooked<R extends { id: string }>(rules: R[], taxId = 'tax', added?: number, who?: string, dues?: Dues): (R | StatedAssumption)[] {
  const at = rules.findIndex((r) => r.id === taxId), t = [...(who === 'proprietor' ? [PROPRIETOR_TAX] : who === 'company' ? [COMPANY_TAX] : []), taxedAsBooked(added, dues)];
  return at < 0 ? [...rules, ...t] : [...rules.slice(0, at + 1), ...t, ...rules.slice(at + 1)];
}
/** The rules on losses (engine/data/tax.json `losses`): how many years a business loss lasts, and each Act's sections. */
export const LOSSES = TAX.losses;
/** The loss lines' names, the same on every page and paper. */
export const LOSS_LINES = LOSSES.lines;
/** Which Act a tax year falls under: the Income-tax Act, 2025 from its first tax year, the 1961 Act before. */
export const actOf = (fy: string) => LOSSES.acts.find((a) => fy >= (a.from ?? '') && fy <= (a.to ?? '9999')) ?? LOSSES.acts[0];

/** A year's figures the set-off reads: profit before tax, the depreciation charged in it, and the part of the profit that
 * is not the business's (`other`: interest, rent and the like, the CMA's other income; none when not given). A business
 * loss brought forward is set off only against the business's profit, the profit before tax less that other income;
 * unabsorbed depreciation against any of it. */
export interface LossInput { fy: string; pbt: number; depreciation: number; other?: number }
/** Losses carried into the first year, entered by the user (More options): each business loss by the year it arose, and
 * the depreciation still unabsorbed. None is taken unless entered (engine/data/defaults.json `lossesBefore`). `notCounted`:
 * the user's choice to set no loss off at all, each year taxed on its own profit (errs low, as for a return filed late). */
export interface LossesBefore { business?: { fy: string; amount: number }[]; depreciation?: number; notCounted?: boolean }
/**
 * One year's losses. Brought forward into it, set off against its profit, its own loss, lapsed at its end and carried on to
 * the next year, each as a business loss (it lasts `businessYears` and is set off only against business income) and as
 * unabsorbed depreciation (no time limit). brought + this year's loss − set off − lapsed = carried.
 */
export interface SetOffYear {
  fy: string;
  broughtBusiness: number; broughtDepreciation: number; brought: number;
  setOffBusiness: number; setOffDepreciation: number; setOff: number;
  lossBusiness: number; lossDepreciation: number; loss: number;
  lapsed: number;
  carriedBusiness: number; carriedDepreciation: number; carried: number;
  /** The profit taxed: profit before tax, nil on a loss, less what is set off. */
  taxable: number;
}

const yearNo = (fy: string) => Number(fy.slice(0, 4));

/**
 * Losses carried forward and set off, year by year, as the Income-tax Acts allow (engine/data/tax.json `losses`): the
 * year's own depreciation is in its profit before tax already; a year's profit then takes the business loss brought
 * forward, oldest first, and only then the unabsorbed depreciation. A loss year's loss is unabsorbed depreciation up to
 * that year's depreciation and a business loss beyond it. A business loss lapses after the eighth year following the one
 * it arose in; unabsorbed depreciation never lapses. A ledger, loss by loss: dscr-check.ts works the same figures again
 * from running totals.
 */
export function setOffLosses(years: LossInput[], before: LossesBefore = {}): SetOffYear[] {
  // Not counted, by the user's choice: each year is taxed on its own profit and no loss is carried (errs low).
  if (before.notCounted) return years.map((y) => ({ fy: y.fy, broughtBusiness: 0, broughtDepreciation: 0, brought: 0, setOffBusiness: 0, setOffDepreciation: 0, setOff: 0,
    lossBusiness: 0, lossDepreciation: 0, loss: 0, lapsed: 0, carriedBusiness: 0, carriedDepreciation: 0, carried: 0, taxable: Math.max(0, y.pbt) }));
  const limit = LOSSES.businessYears;
  // A loss already past its years before the first year lapsed then: it is not brought in.
  const first = years.length ? yearNo(years[0].fy) : 0;
  let pool = (before.business ?? []).filter((b) => b.amount > 0).map((b) => ({ from: yearNo(b.fy), amount: b.amount }))
    .filter((b) => b.from + limit >= first).sort((a, b) => a.from - b.from);
  let dep = Math.max(0, before.depreciation ?? 0);
  return years.map((y) => {
    const n = yearNo(y.fy);
    // No loss brought in is past its years: one older than the law allows was not brought in, and each lapses at the end of
    // its last year, below.
    const broughtBusiness = pool.reduce((t, b) => t + b.amount, 0), broughtDepreciation = dep;
    // The business loss brought forward takes only the business's profit (s. 72(1), s. 112(1)): the profit before tax less
    // the other income in it; this year's own business loss was already set off against that income within the year.
    let left = Math.max(0, y.pbt), forBusiness = Math.max(0, y.pbt - Math.max(0, y.other ?? 0)), setOffBusiness = 0;
    for (const b of pool) {
      const take = Math.min(b.amount, forBusiness);
      b.amount -= take; forBusiness -= take; left -= take; setOffBusiness += take;
    }
    pool = pool.filter((b) => b.amount > 0);
    const setOffDepreciation = Math.min(dep, left);
    dep -= setOffDepreciation; left -= setOffDepreciation;
    const lossDepreciation = y.pbt < 0 ? Math.min(Math.max(0, y.depreciation), -y.pbt) : 0;
    const lossBusiness = y.pbt < 0 ? -y.pbt - lossDepreciation : 0;
    if (lossBusiness > 0) pool.push({ from: n, amount: lossBusiness });
    dep += lossDepreciation;
    // A business loss whose last year this is lapses at its end.
    const lapsed = pool.filter((b) => b.from + limit <= n).reduce((t, b) => t + b.amount, 0);
    pool = pool.filter((b) => b.from + limit > n);
    const carriedBusiness = pool.reduce((t, b) => t + b.amount, 0);
    return {
      fy: y.fy, broughtBusiness, broughtDepreciation, brought: broughtBusiness + broughtDepreciation,
      setOffBusiness, setOffDepreciation, setOff: setOffBusiness + setOffDepreciation,
      lossBusiness, lossDepreciation, loss: lossBusiness + lossDepreciation, lapsed,
      carriedBusiness, carriedDepreciation: dep, carried: carriedBusiness + dep, taxable: left,
    };
  });
}

/**
 * The law the set-off follows over these years, in words: each Act the years fall under, with its sections for a business
 * loss and for unabsorbed depreciation ("Income-tax Act, 2025: section 112(1) and (2), section 33(11)").
 */
export function lossesLaw(fys: string[]): string {
  const acts = LOSSES.acts.filter((a) => fys.some((fy) => actOf(fy) === a));
  return acts.map((a) => `${a.act}: ${a.business}, ${a.depreciation}${acts.length > 1 ? (a.to ? `, to ${a.to}` : `, from ${a.from}`) : ''}`).join('; ');
}
/** The method in one sentence, with its law, for the page and the paper: "Tax is on the profit left … (Income-tax Act, 2025: …)." */
export const lossesMethod = (fys: string[]) => `${LOSSES.method} (${lossesLaw(fys)}).`;

/** Whether any year brings, sets off, makes or carries a loss: when none does, the papers show no loss lines. */
export const anyLoss = (s: SetOffYear[]) => s.some((y) => y.brought > 0 || y.loss > 0 || y.carried > 0 || y.lapsed > 0);
