/**
 * The home loan answer pages (SEO15, D-BIZ-69; `docs/SEO-PLAN.md` "The answer page"): the facts a page's address carries
 * (salaried, a salary a month, a home loan), the stated assumptions it takes (`engine/data/defaults.json`, the `answer…`
 * entries), and the answer the eligibility engine gives for them, at a few ages. Every figure is the engine's own
 * (`checkedEligibility`, `rbiCeiling`, `taxOn`), worked again here by another route from the data files, and withheld
 * (undefined) when the two disagree. The page only prints what comes back. Pure, no DOM.
 */
import DEFAULTS from './data/defaults.json';
import DATA from './data/eligibility.json';
import { checkedEligibility } from './eligibility-check';
import { RBI_LTV, ROUND_TO, loanRule, rbiCeiling, type EligInput } from './eligibility';
import { STANDARD_DEDUCTION, borrowerOf, taxOn, taxSteps } from './tax';
import { emi, leastWhole, principalFromEmi } from './util';

interface Assumed { id: string; what: string; value: unknown; shown: string; brief: string; why: string; reason: string; source?: string; date?: string }
const assumed = (id: string) => DEFAULTS.assumptions.find((a) => a.id === id) as Assumed;
/** The stated assumptions an answer page takes, each shown on it with its reason. */
export const ANSWER_RATE = assumed('answerRate'), ANSWER_RETIRE = assumed('answerRetire'), ANSWER_SALARY = assumed('answerSalary'), ANSWER_HOME = assumed('answerHome');
const RATE = ANSWER_RATE.value as number, RETIRE = ANSWER_RETIRE.value as number;

/** The facts a salary page gives the eligibility tool: its own and the stated assumptions; age, the slip's deductions,
 * variable pay, a bonus, other EMIs and the property's value are left for the reader. */
export function salaryFacts(monthly: number): Omit<EligInput, 'today'> {
  return {
    loan: 'home', purpose: ANSWER_HOME.value as EligInput['purpose'], joint: false, letting: false, ratePct: RATE,
    applicants: [{ profile: 'salaried', retireAge: RETIRE, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: monthly }] }],
  };
}

export interface AgeRow {
  age: number; months: number; largest: number; emi: number;
  /** RBI's share of the home's value lent at this loan's size, the home that loan buys at it, and the rest paid down. */
  ltvPct: number; price: number; down: number;
}
export interface SalaryAnswer {
  monthly: number; ratePct: number; retireAge: number;
  /** The year's salary, what tax is charged on after the standard deduction, and the tax on it (nil under the rebate). */
  yearly: number; taxable: number; tax: number;
  /** A month: the income counted, what the take-home rule leaves you, and the room for EMIs. */
  counted: number; keep: number; room: number;
  rows: AgeRow[];
}

/** Route two: the largest loan a room repays over n months (the shared closed form), rounded down as the engine rounds. */
const pv = (room: number, n: number) => Math.floor(principalFromEmi(room, RATE, n) / ROUND_TO + 1e-9) * ROUND_TO;
/** Route two: what one keeps, from the data file's rule, read here apart from `keepOf`. */
const kept = (m: number) => (m * 12 <= DATA.takeHome.upToYear ? (m * DATA.takeHome.pct) / 100 : DATA.takeHome.aboveMonth);
/** RBI's band for a loan of this size (its share of the value lent). */
const bandOf = (loan: number) => RBI_LTV.bands.find((b) => b.upTo === undefined || loan <= b.upTo)!.pct;

/**
 * The answer for a salary of `monthly` a month, with no other EMI and the slip's deductions not taken off, at each age:
 * the largest loan, its EMI and term, and the home it buys within RBI's limits. Undefined when a route disagrees.
 */
export function homeOnSalary(monthly: number, ages: number[], today: string): SalaryAnswer | undefined {
  if (!(monthly > 0) || !ages.length || ages.some((a) => !(a > 0 && a < RETIRE))) return undefined;
  const facts = salaryFacts(monthly), line = facts.applicants[0].incomes[0];
  const run = (age: number, asset?: EligInput['asset']) => checkedEligibility({
    ...facts, today, anyRunning: false, ...(asset ? { asset } : {}),
    applicants: [{ ...facts.applicants[0], age, incomes: [{ ...line, deductions: 0, hasVariable: false, hasBonus: false, taxIn: true }] }],
  } as EligInput);
  const rows: AgeRow[] = [];
  let counted = 0, keep = 0, room = 0;
  for (const age of ages) {
    const e = run(age), w = e.ways.emi;
    if (!e.check.ok || !w || e.counted === undefined || e.keep === undefined || e.room === undefined) return undefined;
    // Only the property's value is left out: the loan is the income's alone.
    if ((e.missing ?? []).some((m) => m !== 'value' && m !== 'margin')) return undefined;
    // Route two, from the data files: the take-home rule, the term to retirement within the loan's longest, the annuity.
    const n = Math.min((RETIRE - age) * 12, (loanRule('home').maxYears ?? 0) * 12), room2 = monthly - kept(monthly), big = pv(room2, n);
    if (Math.abs(e.counted - monthly) > 0.5 || Math.abs(e.keep - kept(monthly)) > 0.5 || Math.abs(e.room - room2) > 0.5) return undefined;
    if (w.months !== n || w.largest !== big) return undefined;
    if (Math.abs(w.first - emi(w.largest, RATE, n)) > 1) return undefined;
    // The home: the least value whose RBI ceiling lends the whole loan; checked by RBI's ceiling on it and by the engine
    // run again with that value and the lender's margin at RBI's, which must leave the loan as it was.
    const ltvPct = bandOf(w.largest), price = Math.ceil((w.largest * 100) / ltvPct - 1e-6);
    if (rbiCeiling(price).amount < w.largest || rbiCeiling(price - ROUND_TO).amount >= w.largest) return undefined;
    const withHome = run(age, { value: price, marginPct: 100 - ltvPct });
    if (!withHome.check.ok || withHome.provisional || withHome.ways.emi?.largest !== w.largest) return undefined;
    rows.push({ age, months: n, largest: w.largest, emi: w.first, ltvPct, price, down: price - w.largest });
    counted = e.counted; keep = e.keep; room = e.room;
  }
  const yearly = monthly * 12, taxable = Math.max(0, yearly - STANDARD_DEDUCTION.amount), b = borrowerOf('proprietor')!;
  const tax = taxOn(taxable, b);
  if (Math.abs(tax - taxSteps(taxable, b).tax) > 0.5) return undefined;
  return { monthly, ratePct: RATE, retireAge: RETIRE, yearly, taxable, tax, counted, keep, room, rows };
}

export interface NeedRow {
  age: number; months: number;
  /** The loan's EMI over the term to retirement (the shared closed form), and the least whole-rupee salary a month that
   * repays it with no other EMI: the room the take-home rule leaves is at least the EMI. */
  emi: number; monthly: number;
}
export interface LoanAnswer {
  loan: number; ratePct: number; retireAge: number;
  /** RBI's share of the value lent at this loan's size, the least home that lends it all, and the rest paid down. */
  ltvPct: number; price: number; down: number;
  rows: NeedRow[];
}

/** The engine's largest home loan for a salary of `monthly` at `age`, with no other EMI and nothing off the slip. */
function largestOn(monthly: number, age: number, today: string): number | undefined {
  const facts = salaryFacts(monthly), line = facts.applicants[0].incomes[0];
  const e = checkedEligibility({
    ...facts, today, anyRunning: false,
    applicants: [{ ...facts.applicants[0], age, incomes: [{ ...line, deductions: 0, hasVariable: false, hasBonus: false, taxIn: true }] }],
  } as EligInput);
  return e.check.ok ? e.ways.emi?.largest : undefined;
}

/**
 * The answer page for a loan amount (SEO15, the amount pages): at each age, the salary a month that a home loan of `loan`
 * needs, with no other EMI and nothing off the slip, its EMI and term, and the home it buys within RBI's limits.
 * Route one: the least whole rupee of salary for which the engine's largest loan reaches `loan`, found by halving.
 * Route two: the closed form, the EMI over the term to retirement and the take-home rule solved for the salary.
 * Undefined when they disagree.
 */
export function salaryForLoan(loan: number, ages: number[], today: string): LoanAnswer | undefined {
  if (!(loan > 0) || !ages.length || ages.some((a) => !(a > 0 && a < RETIRE))) return undefined;
  const room = (m: number) => m - kept(m), rows: NeedRow[] = [];
  for (const age of ages) {
    const n = Math.min((RETIRE - age) * 12, (loanRule('home').maxYears ?? 0) * 12), E = emi(loan, RATE, n);
    // Route two: the least salary whose room covers the EMI, on either side of the take-home rule's step.
    const below = Math.ceil(E / (1 - DATA.takeHome.pct / 100) - 1e-9), above = Math.ceil(E + DATA.takeHome.aboveMonth - 1e-9);
    const two = [below, above].filter((m) => room(m) >= E - 1e-9).sort((a, b) => a - b)[0];
    if (two === undefined) return undefined;
    // Route one: halving on the engine itself, between nothing and twice route two's figure.
    const meets = (m: number) => (largestOn(m, age, today) ?? 0) >= loan;
    if (!meets(two * 2)) return undefined;
    const hi = leastWhole(0, two * 2, meets);
    // The engine rounds its loan down to a thousand, so its least salary may sit a few rupees under the exact EMI's.
    if (hi > two || two - hi > Math.ceil(ROUND_TO * RATE / 1200) + 1) return undefined;
    rows.push({ age, months: n, emi: E, monthly: hi });
  }
  const ltvPct = bandOf(loan), price = Math.ceil((loan * 100) / ltvPct - 1e-6);
  if (rbiCeiling(price).amount < loan || rbiCeiling(price - ROUND_TO).amount >= loan) return undefined;
  return { loan, ratePct: RATE, retireAge: RETIRE, ltvPct, price, down: price - loan, rows };
}
