/**
 * The eligibility's questions, one at a time (ELIG3, the prototype of EL-7 ported): for each question the engine's map
 * asks (`questions` in engine/eligibility.ts), its words, the kind of answer, and where the answer lives in the engine's
 * input. Nothing here works out a figure (rule 12): it reads what was typed into the input, and words it back.
 */
import { parseAmount, parseDate, parseMonth } from '../../../engine/parse';
import { rs } from '../../../engine/util';
import { loanName } from '../../../engine/loan-name';
import DATA from '../../../engine/data/eligibility.json';
import {
  NO_RETIRE,
  BULLETS, COMMUTATION, RUNNING, FUTURE_RENT, FUTURE_HAIRCUT, LOANS, PENSION_KEEP, RENT_NIL, TAKE_HOME, RATES, assumedPensionTaxPct, pensionKeep, incomeRule as ruleOf, LRD_SHARE, RETIRE_SHARE, MORE, PROFILES, PURPOSES, TIERS, fyLabel, incomeRule, incomesFor, lastFyEnd, otherKinds, PROFIT, priorGiven, prior2Given, profitParts, purposeRule, wayRows, yearsAsked, yearsOf,
  type Applicant, type BasisFigures, type EligInput, type IncomeKind, type IncomeLine, type Question, type Step,
} from '../../../engine/eligibility';
import type { RunningLoan } from '../../../engine/eligibility-facts';
import { checkedEligibility } from '../../../engine/eligibility-check';
import { PER, REPAY_COUNT, WAY_NAME, paysDown } from './words';
import { picked, streamsWords, type StreamsValue } from './Streams';

export type Kind = 'money' | 'num' | 'choice' | 'date' | 'month' | 'text' | 'streams' | 'emis';
export interface Option { v: unknown; label: string; hint?: string; /** The engine's figure for this pick, alone. */ fig?: string }
export interface Def {
  /** The question, as the card asks it. */
  label: string;
  /** Its line in the answers: a few words. */
  short: string;
  type: Kind;
  options?: Option[];
  get: () => unknown;
  set: (v: unknown) => void;
  /** The period a money answer is in ("a month"), or a number's unit ("%", "years"). */
  per?: string; unit?: string;
  hint?: string;
  /** Left blank, what stands instead, as the skip button and the answers say it. */
  skip?: string;
  /** Said right under the box while it is blank: the stated assumption taken in its place (EL-28 point 4). */
  blank?: string;
  /** Said right under the box, typed or blank: what the lender does with the figure (EL-28 point 2, the rent's 40% cut). */
  said?: string;
  /** The answer in the answers, when its own words read better than the figure and the unit. */
  fold?: (v: unknown) => string;
  /** A gate: it opens or closes the questions after it, and is outside the question count (ELIG2's ceiling). */
  gate?: boolean;
  /** The most a number may be, in its unit: above it the box says so on the spot, with what was likely meant (EL-28 point 1:
   * 300 typed as the tenure, meant as months, reached the answer and stopped it). */
  most?: number;
}

export const STEP: Record<Step['id'], string> = {
  loan: 'The loan', purpose: 'What it is for', lease: 'The lease', price: 'The purchase', who: 'Who repays', applicant: 'Applicant',
  running: 'Running loans', letting: 'Letting', property: 'The property', newLoan: 'The new loan', ways: 'Repayment methods',
};
export const stepName = (s: { id: Step['id']; who?: number }, many: number) =>
  s.id === 'applicant' ? (many > 1 ? `Applicant ${s.who}` : 'You') : STEP[s.id];

/** A question's place: its id, the applicant, the income line (or its kind while the line is not made yet) and the loan. */
export const key = (q: Question) => [q.id, q.who ?? 0, q.line ?? q.kind ?? '', q.loan ?? '', ...(q.bullet !== undefined ? [q.bullet] : [])].join('|');

/** ELIG20 (D-UX-440, D-UX-435; Rahul, 15-12-2026: "simple and professional are one view with professional having more
 * questions"): the boxes that hold a lender's rule or our own assumption, which a borrower need not know. Simple leaves
 * them to the assumption, said in "What we assumed"; Professional asks them on their own step, marked Assumed until typed
 * over. The engine asks the same either way and reads a blank as the assumption, so no figure moves with the way. A pension
 * loan's household expenses are the borrower's own fact and stay in Simple. */
const PRO_ASKS = new Set<Question['id']>(['takeHome', 'leaseShare', 'retirePct', 'pensionTaxPct', 'profitYear', 'taxIn']);
export const proAsk = (q: Question, I: EligInput) => !!q.optional && PRO_ASKS.has(q.id) && !(q.id === 'takeHome' && I.loan === 'pension');

const app = (I: EligInput, w: number): Applicant => {
  while (I.applicants.length < w) I.applicants.push({ incomes: [] });
  return I.applicants[w - 1];
};
export const applicantsOf = (I: EligInput) => (I.joint ? Math.max(2, I.applicants.length) : 1);

function lineOf(I: EligInput, q: Question): IncomeLine {
  const a = app(I, q.who ?? 1);
  if (q.line !== undefined && a.incomes[q.line]) return a.incomes[q.line];
  let l = a.incomes.find((x) => x.kind === q.kind);
  if (!l) { l = { kind: q.kind as IncomeKind }; a.incomes.push(l); }
  return l;
}
function bulletOf(I: EligInput, q: Question): NonNullable<EligInput['bullets']>[number] {
  I.bullets ??= [];
  while (I.bullets.length <= (q.bullet ?? 0)) I.bullets.push({});
  return I.bullets[q.bullet ?? 0];
}
/** A rate as the page says it: two places at most, 10.65. */
export const pctWords = (x: number) => String(Math.round(x * 100) / 100);
/** The tax rate assumed on a pension when none is given (Rahul, 03-12-2026: "say right then and there that we are assuming
 * x rate"): the engine's rate, and the one once a commuted part is restored. */
export function assumedTaxWords(l: IncomeLine): string | undefined {
  const t = assumedPensionTaxPct(l);
  if (!t) return undefined;
  return `${pctWords(t.pct)}%${t.restored !== undefined && Math.abs(t.restored - t.pct) >= 0.005 ? `, ${pctWords(t.restored)}% once the commuted part is restored` : ''}`;
}
function loanAt(I: EligInput, q: Question): RunningLoan {
  I.loans ??= [];
  while (I.loans.length <= (q.loan ?? 0)) I.loans.push({});
  return I.loans[q.loan ?? 0];
}

/** ELIG23 point 7: the loan types offered on a running loan's row; said on the paper, never read by the maths. */
export const LOAN_TYPES = ['Home', 'Vehicle', 'Personal', 'Gold', 'Education', 'Business', 'Credit card', 'Other'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 1976-11-01 as 1 Nov 1976; 2029-04 as Apr 2029. */
export const dateWords = (s: string) => { const [y, m, d] = s.split('-'); return `${d ? `${Number(d)} ` : ''}${MON[Number(m) - 1]} ${y}`; };

/** One definition a question. Its `set` writes into `I`, which the page hands in as a fresh copy. */
/** The boxes that hold a figure of an income's own period, and those of the ITR: typed the other way (`per`, `itrPer`), their unit is the one typed. */
const OF_LINE = new Set<Question['id']>(['gross', 'amount', 'profit', 'depreciation', 'priorAmount', 'priorProfit', 'priorDepreciation', 'prior2Amount', 'prior2Profit', 'prior2Depreciation']);
const OF_ITR = new Set<Question['id']>(['itrTax', 'itrTotal', 'itrTaxPrior', 'itrTotalPrior', 'itrTaxPrior2', 'itrTotalPrior2']), OF_OTHER = new Set<Question['id']>(['itrOther', 'itrOtherPrior', 'itrOtherPrior2']);
function typedPer(q: Question, I: EligInput): 'month' | 'year' | undefined {
  const a = q.who ? I.applicants[q.who - 1] : undefined;
  if (OF_ITR.has(q.id)) return a?.itrPer;
  if (OF_OTHER.has(q.id)) return a?.otherPer ?? a?.itrPer;
  if (!OF_LINE.has(q.id)) return undefined;
  return (q.line !== undefined ? a?.incomes[q.line] : a?.incomes.find((l) => l.kind === q.kind))?.per;
}
export function D(q: Question, I: EligInput, today: string): Def {
  const d = plainD(q, I, today), per = d.type === 'money' ? typedPer(q, I) : undefined;
  return per ? { ...d, per: PER[per] } : d;
}
function plainD(q: Question, I: EligInput, today: string): Def {
  const a = q.who ? app(I, q.who) : undefined;
  const yn = [{ v: true, label: 'Yes' }, { v: false, label: 'No' }];
  const money = (label: string, short: string, get: () => unknown, set: (v: unknown) => void, per?: string, hint?: string): Def => ({ label, short, type: 'money', get, set, per, hint });
  const num = (label: string, short: string, get: () => unknown, set: (v: unknown) => void, unit: string, hint?: string): Def => ({ label, short, type: 'num', get, set, unit, hint });
  const choice = (label: string, short: string, options: Option[], get: () => unknown, set: (v: unknown) => void, hint?: string, gate?: boolean): Def => ({ label, short, type: 'choice', options, get, set, hint, gate });
  const line = (f: keyof IncomeLine) => ({ get: () => lineOf(I, q)[f], set: (v: unknown) => { (lineOf(I, q) as unknown as Record<string, unknown>)[f] = v; } });
  const prior = (f: 'profit' | 'depreciation' | 'amount') => ({ get: () => lineOf(I, q).prior?.[f], set: (v: unknown) => { const l = lineOf(I, q); l.prior = { ...l.prior, [f]: v as number }; } });
  const prior2 = (f: 'profit' | 'depreciation' | 'amount') => ({ get: () => lineOf(I, q).prior2?.[f], set: (v: unknown) => { const l = lineOf(I, q); l.prior2 = { ...l.prior2, [f]: v as number }; } });
  const loan = (f: keyof RunningLoan) => ({ get: () => loanAt(I, q)[f], set: (v: unknown) => { (loanAt(I, q) as Record<string, unknown>)[f] = v; } });
  // ELIG-BOOST: every running loan by its own name, or its type and number; never "Loan 1".
  const n = loanName(I.loans, q.loan ?? 0);
  // EL-9 point 3: each year asked by its FY. The books and the ITR are the profit year’s (a stated assumption, the last
  // FY ended); a bonus is the last FY ended’s.
  const last = lastFyEnd(today), books = I.profitYear ?? last, fy = (y: number | undefined) => (y === undefined ? 'the last year' : `FY ${fyLabel(y)}`);
  const three = (y: number | undefined) => (y === undefined ? 'the last three years' : `FY ${fyLabel(y - 2)}, ${fyLabel(y - 1)} and ${fyLabel(y)}`);
  const before = books === undefined ? 'The year before' : fy(books - 1), before2 = books === undefined ? 'Two years before' : fy(books - 2);
  let x: { get: () => unknown; set: (v: unknown) => void };
  switch (q.id) {
    // The longest term said once, in the hint, each loan's years under it (REP1: "Up to" stood under eight loans of nine).
    case 'loan': return choice('Type of loan', 'Loan', LOANS.map((l, i) => ({ v: l.id, label: l.label, hint: l.maxYears ? (i ? `${l.maxYears}` : `${l.maxYears} years`) : l.say })), () => I.loan, (v) => { I.loan = v as EligInput['loan']; }, 'Each shows its maximum tenure in years.', true);
    case 'forWhom': return choice('Loan for', 'For', [{ v: 'own', label: 'My own needs' }, { v: 'business', label: 'A business', hint: 'Decided by its cash earnings and its instalments (DSCR)' }],
      () => I.forWhom, (v) => { I.forWhom = v as EligInput['forWhom']; }, undefined, true);
    case 'purpose': return choice('Purpose of the home loan', 'For', PURPOSES.map((p) => ({ v: p.id, label: p.label })), () => I.purpose, (v) => { I.purpose = v as EligInput['purpose']; }, undefined, true);
    case 'ready': return { label: I.purpose && purposeRule(I.purpose).build === 'finish' ? 'Building finished by' : 'Possession date', short: I.purpose && purposeRule(I.purpose).build === 'finish' ? 'Finished' : 'Possession',
      type: 'month', get: () => I.build?.ready, set: (v) => { I.build = { ...I.build, ready: v as string }; }, hint: 'The month, as the agreement or the estimate says' };
    // Asked, never assumed (Rahul, 08-12-2026): only a wait for possession calls for the interest till then.
    case 'moratorium': { const fin = I.purpose && purposeRule(I.purpose).build === 'finish';
      return choice('Start of the EMIs', 'EMIs start', [{ v: true, label: fin ? 'After the building is finished' : 'After possession', hint: 'A moratorium till then' }, { v: false, label: 'Right away', hint: 'No moratorium' }],
        () => I.build?.moratorium, (v) => { I.build = { ...I.build, moratorium: v as boolean }; }); }
    case 'interest': return choice('The interest till then is', 'Interest till then', [{ v: 'paid', label: 'Paid each month' }, { v: 'added', label: 'Added to the loan' }],
      () => I.build?.interest, (v) => { I.build = { ...I.build, interest: v as 'paid' | 'added' }; });
    case 'leaseRent': return money('The rent the lease pays', 'Lease rent', () => I.lease?.rent, (v) => { I.lease = { ...I.lease, rent: v as number }; }, 'per month');
    case 'leaseTaxes': return money('The municipal taxes on the property', 'Municipal taxes', () => I.lease?.taxes, (v) => { I.lease = { ...I.lease, taxes: v as number }; }, 'per year', '0 if none');
    case 'leaseLeft': return num('Months left on the lease', 'Months left on the lease', () => I.lease?.monthsLeft, (v) => { I.lease = { ...I.lease, monthsLeft: v as number }; }, 'months');
    case 'leaseShare': return { ...num('The share of the net rent the EMI may take', 'The EMI’s share of the rent', () => I.lease?.sharePct, (v) => { I.lease = { ...I.lease, sharePct: v as number }; }, '%', 'As the bank sets it'), skip: `${LRD_SHARE.value}%, the usual share` };
    case 'price': return money('The purchase price', 'Purchase price', () => I.noCost?.price, (v) => { I.noCost = { ...I.noCost, price: v as number }; });
    case 'months': return num('Number of EMIs', 'EMIs', () => I.noCost?.months, (v) => { I.noCost = { ...I.noCost, months: v as number }; }, 'months');
    case 'card': return choice('On a credit card', 'On a credit card', yn, () => I.noCost?.card, (v) => { I.noCost = { ...I.noCost, card: v as boolean }; }, 'A card charges GST on each month’s interest');
    case 'fee': return money('The processing fee', 'Processing fee', () => I.noCost?.fee, (v) => { I.noCost = { ...I.noCost, fee: v as number }; }, undefined, '0 if none; GST in it');
    case 'rate': {
      const d = num(I.loan === 'nce' ? 'The rate the bank charges' : 'The rate of interest', 'Rate of interest', () => I.ratePct, (v) => { I.ratePct = v as number; }, '% p.a.');
      if (!q.optional) return d;
      // ELIG23 point 11: blank, the dated rate from `eligibility.json` stands, said under the box; typed over, the borrower's own.
      const r = I.loan === 'home' ? RATES.home : RATES.other;
      return { ...d, skip: `${r.pct}%`, blank: 'repo' in r ? `Left blank: ${r.pct}%, RBI’s repo rate of ${r.repo.toFixed(2)}% plus ${r.gap}%. Type your own to change it.` : `Left blank: ${r.pct}%, the average rate on banks’ new loans. Type your own to change it.` };
    }
    case 'joint': return choice('Applicants', 'Who repays', [1, 2, 3, 4].map((k) => ({ v: k, label: ['Just me', 'Two of us', 'Three of us', 'Four of us'][k - 1] })),
      () => (I.joint === undefined ? undefined : applicantsOf(I)),
      (v) => { const k = v as number; I.joint = k > 1; while (I.applicants.length < k) I.applicants.push({ incomes: [] }); I.applicants = I.applicants.slice(0, k); },
      'Each applicant’s income counts to their own exit age', true);
    case 'dob': return { label: 'Date of birth', short: 'Date of birth', type: 'date', get: () => a!.dob, set: (v) => { a!.dob = v as string; }, hint: 'Sets the age and the month the income stops counting' };
    case 'profile': return choice('Earns from', 'Earns from', PROFILES.map((p) => ({ v: p.id, label: p.label })), () => a!.profile,
      (v) => { a!.profile = v as Applicant['profile']; const ok = incomesFor(a!.profile!, I.loan, I.purpose); a!.incomes = a!.incomes.filter((l) => ok.includes(l.kind)); }, undefined, true);
    case 'retireAge': return { ...num('Retirement age', 'Retires at', () => a!.retireAge, (v) => { a!.retireAge = v as number; }, 'years', 'Salary is counted up to this age'), ...(a!.noRetire ? { blank: `Leave it empty if there is none. Income is then counted ${NO_RETIRE.shown}.`, skip: 'None' } : {}) };
    case 'gross': x = line('amount'); return money('Salary before deductions', 'Salary before deductions', x.get, x.set, 'per month');
    case 'deductions': x = line('deductions'); return money('Deductions: tax, provident fund, professional tax', 'Deductions', x.get, x.set, 'per month', '0 if none');
    case 'hasVariable': x = line('hasVariable'); return choice('Variable pay in the salary', 'Variable pay in it', yn, x.get, x.set, undefined, true);
    case 'variable': x = line('variable'); return money('Variable pay, on average', 'Variable pay', x.get, x.set, 'per month', 'Half of it is counted');
    case 'hasBonus': x = line('hasBonus'); return choice('Annual bonus', 'Annual bonus', yn, x.get, x.set, undefined, true);
    case 'bonusAll3': return choice(`Bonus paid in each of ${three(last)}`, last === undefined ? 'Bonus each of three years' : `Bonus in each of FY ${fyLabel(last - 2)} to ${fyLabel(last)}`, yn, () => lineOf(I, q).bonus?.all3,
      (v) => { const l = lineOf(I, q); l.bonus = { ...l.bonus, all3: v as boolean }; }, 'Only then does a bank count it', true);
    case 'bonus': return money(`The bonus for ${fy(last)}`, `Bonus, ${fy(last)}`, () => lineOf(I, q).bonus?.amount, (v) => { const l = lineOf(I, q); l.bonus = { ...l.bonus, amount: v as number }; }, 'per year', 'As credited, after its tax. Half of it is counted');
    // Beside a partner's or a director's own income (SUBS2b): a business of their own, never the firm's or the company's.
    case 'profit': x = line('amount'); if (q.optional) return { ...money('Your own business, if any: net profit before tax', 'Own business: net profit', x.get, x.set, 'per year', 'Never the firm’s or the company’s profit'), skip: 'None of my own' };
      return money(q.kind === 'profession' ? `Profit from the profession before tax, ${fy(books)}` : `Net profit before tax, ${fy(books)}`, `Net profit before tax, ${fy(books)}`, x.get, x.set, 'per year', 'From the profit and loss account');
    case 'depreciation': x = line('depreciation'); return money(`Depreciation, ${fy(books)}`, `Depreciation, ${fy(books)}`, x.get, x.set, 'per year', '0 if none');
    // ELIG6c (D-POL-40): each income from the last ITR, in each of the last three years; the ITR's tax and its total.
    case 'all3': x = line('all3'); return choice(`${incomeRule(q.kind!).label} in each of ${three(books)}`, books === undefined ? 'In each of the last three years' : `In each of FY ${fyLabel(books - 2)} to ${fyLabel(books)}`, [{ v: true, label: 'Yes' }, { v: false, label: 'No', hint: 'Then it does not count' }], x.get, x.set, 'A bank counts an income from the ITR only when it came in each of the last three years');
    // D-POL-63 (Rahul, 08-12-2026): each year's tax is asked once for the applicant, after the incomes, never on an income.
    case 'itrTax': return money(`Income tax in your ITR for ${fy(books)}`, `Income tax, ${fy(books)}`, () => a!.itr?.tax, (v) => { a!.itr = { ...a!.itr, tax: v as number }; }, 'per year', '0 if none');
    case 'itrTotal': return money(`Total income in your ITR for ${fy(books)}`, `Total income, ${fy(books)}`, () => a!.itr?.total, (v) => { a!.itr = { ...a!.itr, total: v as number }; }, 'per year', 'All of it, capital gains too');
    // ELIG23 point 6: under the tax, the other deductions from the salary (NPS, provident fund), a year; Simple reads blank as nil.
    case 'itrOther': return { ...money(`Other deductions in ${fy(books)}: NPS, provident fund, professional tax`, `Other deductions, ${fy(books)}`, () => a!.itr?.other, (v) => { a!.itr = { ...a!.itr, other: v as number }; }, 'per year', '0 if none'), ...(q.optional ? { skip: 'None', blank: 'Left blank: none.' } : {}) };
    case 'itrOtherPrior': return { ...money(`Other deductions in ${before}`, `Other deductions, ${before}`, () => a!.itrPrior?.other, (v) => { a!.itrPrior = { ...a!.itrPrior, other: v as number }; }, 'per year'), skip: 'None' };
    case 'itrOtherPrior2': return { ...money(`Other deductions in ${before2}`, `Other deductions, ${before2}`, () => a!.itrPrior2?.other, (v) => { a!.itrPrior2 = { ...a!.itrPrior2, other: v as number }; }, 'per year'), skip: 'None' };
    case 'itrTaxPrior': return money(`Income tax in your ITR for ${before}`, `Income tax, ${before}`, () => a!.itrPrior?.tax, (v) => { a!.itrPrior = { ...a!.itrPrior, tax: v as number }; }, 'per year', '0 if none');
    case 'itrTotalPrior': return money(`Total income in your ITR for ${before}`, `Total income, ${before}`, () => a!.itrPrior?.total, (v) => { a!.itrPrior = { ...a!.itrPrior, total: v as number }; }, 'per year');
    case 'itrTaxPrior2': return money(`Income tax in your ITR for ${before2}`, `Income tax, ${before2}`, () => a!.itrPrior2?.tax, (v) => { a!.itrPrior2 = { ...a!.itrPrior2, tax: v as number }; }, 'per year', '0 if none');
    case 'itrTotalPrior2': return money(`Total income in your ITR for ${before2}`, `Total income, ${before2}`, () => a!.itrPrior2?.total, (v) => { a!.itrPrior2 = { ...a!.itrPrior2, total: v as number }; }, 'per year');
    // An earlier year is given by typing its profit: no yes or no before it (EL-23).
    case 'priorProfit': x = prior('profit'); return { ...money(`${before}: net profit before tax`, `Net profit before tax, ${before}`, x.get, x.set, 'per year', 'For an average of the years; leave it blank to use the latest year alone'), skip: `${fy(books)} only` };
    case 'priorDepreciation': x = prior('depreciation'); return money(`${before}: depreciation`, `Depreciation, ${before}`, x.get, x.set, 'per year', '0 if none');
    // ELIG11 (UX-22.7, Rahul 06-12-2026): three years for every income a year, and the borrower's pick of them.
    case 'prior2Profit': x = prior2('profit'); return { ...money(`${before2}: net profit before tax`, `Net profit before tax, ${before2}`, x.get, x.set, 'per year', 'For a three-year average'), skip: 'Two years only' };
    case 'prior2Depreciation': x = prior2('depreciation'); return money(`${before2}: depreciation`, `Depreciation, ${before2}`, x.get, x.set, 'per year', '0 if none');
    case 'priorAmount': x = prior('amount'); return { ...money(`${incomeRule(q.kind!).label}, ${before}`, `${incomeRule(q.kind!).label}, ${before}`, x.get, x.set, 'per year', 'For an average of the years; leave it blank to use the latest year alone'), skip: `${fy(books)} only` };
    case 'prior2Amount': x = prior2('amount'); return { ...money(`${incomeRule(q.kind!).label}, ${before2}`, `${incomeRule(q.kind!).label}, ${before2}`, x.get, x.set, 'per year', 'For a three-year average'), skip: 'Two years only' };
    case 'basis': {
      // Each pick with its figure a year, as the engine works it (rule 12): a profit's after its tax, any other before it.
      const l = lineOf(I, q), profit = PROFIT.kinds.includes(l.kind), tail = profit ? ' per year, after tax' : ' per year';
      // A profit's figure waits for its year's tax, asked after the incomes (D-POL-63): until then the pick shows without one,
      // never the profit before tax under "after tax".
      const o: Partial<BasisFigures> = profit ? (profitParts(l, () => {}, a).options ?? {}) : yearsOf(l).options;
      const fig = (n?: number) => (n === undefined ? {} : { hint: `${rs(n)}${tail}`, fig: rs(n) });
            const opts: Option[] = [{ v: 'latest', label: `${fy(books)} alone`, ...fig(o.latest) }];
      if (o.avg2 !== undefined || (profit && priorGiven(l))) opts.push({ v: 'avg2', label: 'Two years’ average', ...fig(o.avg2) });
      if (o.avg3 !== undefined || (profit && prior2Given(l))) opts.push({ v: 'avg3', label: 'Three years’ average', ...fig(o.avg3) });
      x = line('basis');
      return { ...choice(`${incomeRule(q.kind!).label}: the figure counted`, `${incomeRule(q.kind!).label}: counted`, opts, x.get, x.set, profit ? 'A bank often takes the latest year when the profit fell' : undefined), per: tail.trim(),
        fold: (v) => opts.find((p) => p.v === v)?.label ?? '' };
    }
    case 'hasMore': {
      const more = MORE[a!.profile!] ?? [], has = (k: IncomeKind) => a!.incomes.some((l) => l.kind === k);
      return choice('Salary or commission as well', 'Salary or commission too', [{ v: 'none', label: 'Neither' }, { v: 'salary', label: 'A salary' }, { v: 'commission', label: 'Commission' }, { v: 'both', label: 'Both' }],
        () => (a!.hasMore === undefined ? undefined : !a!.hasMore ? 'none' : has('salary') && has('commission') ? 'both' : has('salary') ? 'salary' : has('commission') ? 'commission' : 'none'),
        (v) => {
          const want: IncomeKind[] = v === 'both' ? ['salary', 'commission'] : v === 'none' ? [] : [v as IncomeKind];
          a!.hasMore = want.length > 0;
          a!.incomes = a!.incomes.filter((l) => !more.includes(l.kind) || want.includes(l.kind));
          want.forEach((k) => { if (!has(k)) a!.incomes.push({ kind: k }); });
        }, undefined, true);
    }
    case 'hasOther': {
      const kinds = otherKinds(a!.profile!), others = () => a!.incomes.filter((l) => kinds.includes(l.kind));
      return {
        label: others().length ? 'Another income that can be proved' : 'Other income that can be proved', short: 'Other income', type: 'choice', gate: true,
        options: [{ v: 'none', label: others().length ? 'No more' : 'No' }, ...kinds.map((k) => ({ v: k, label: incomeRule(k).label }))],
        get: () => (a!.hasOther === undefined ? undefined : a!.hasOther ? 'more' : 'none'),
        fold: () => (a!.hasOther ? others().map((l) => incomeRule(l.kind).label).join(', ') || 'Yes' : 'None'),
        set: (v) => { if (v === 'none') { if (!others().length) a!.hasOther = false; return; } a!.hasOther = true; a!.incomes.push({ kind: v as IncomeKind }); },
        hint: 'Rent, a pension, interest and others; cash income never counts',
      };
    }
    case 'amount': {
      const r = incomeRule(q.kind!); x = line('amount');
      // A guaranteed pension (Rahul, 03-12-2026): the pension a month, or the basic pay + DA, as said just before.
      if (q.kind === 'oldPension') {
        const by = lineOf(I, q).pensionBy;
        if (by === 'pension') return money('The monthly pension after retirement', 'Monthly pension', x.get, x.set, 'per month', 'As the pension order or the rules give it; counted after its tax from the month after retirement');
        if (by === 'pay') return money('Monthly basic pay + DA today', 'Basic pay + DA', x.get, x.set, 'per month', 'As the salary slip shows: the pension is taken as half of it, from the month after retirement');
      }
      // Cash never counts: its figure is asked only to be said (ELIG10), so it can be left out.
      // ELIG11: an income a year is the latest year's, said by its FY, the earlier years asked after it.
      const lab = yearsAsked(q.kind!) && !q.optional ? `${r.label}, ${fy(books)}` : r.label;
      const m = money(lab, lab, x.get, x.set, PER[r.period], r.hint);
      return q.optional ? { ...m, skip: 'Not entered' } : m;
    }
    // ELIG10 (UX-20.16 to 18): the name and what the applicant does, both for the paper and both optional; then the streams.
    case 'name': return { label: 'The applicant’s name', short: 'Name', type: 'text', get: () => a!.name, set: (v) => { a!.name = v as string | undefined; }, hint: 'For the statement only; never sent anywhere', skip: 'Not in the statement' };
    case 'does': return { label: 'Occupation', short: 'Does', type: 'text', get: () => a!.does, set: (v) => { a!.does = v as string | undefined; }, hint: 'In a few words: runs a hardware shop, a doctor in practice', skip: 'Not in the statement' };
    case 'streams': return {
      label: 'The applicant’s incomes', short: 'Incomes', type: 'streams', hint: 'Pick every one: a salary, a business, commission, rent and the rest',
      get: () => (a!.incomes.some(picked) ? { incomes: a!.incomes, retireAge: a!.retireAge } : undefined),
      set: (v) => { const x = v as StreamsValue | undefined; if (!x) return; a!.incomes = x.incomes; a!.retireAge = x.retireAge; },
      fold: (v) => streamsWords(v as StreamsValue),
    };
    case 'interestPaid': x = line('paid'); return money('Interest paid on money borrowed', 'Interest paid', x.get, x.set, 'per year', '0 if none');
    case 'pensionBy': x = line('pensionBy'); return choice('Pension after retirement, stated as', 'Pension given as',
      [{ v: 'pension', label: 'The monthly pension' }, { v: 'pay', label: 'The basic pay + DA', hint: 'The pension is taken as half of it' }], x.get, x.set, 'A guaranteed pension, such as the old pension scheme', true);
    case 'pensionTaxPct': {
      x = line('pensionTaxPct');
      const said = assumedTaxWords(lineOf(I, q));
      return { ...num('The tax rate on the pension', 'Tax on the pension', x.get, x.set, '%', said ? `Not known? We assume ${said}: the new regime’s slabs on the pension alone` : 'The new regime’s slabs on the pension alone, when not known'), skip: said ? `We assume ${said}` : 'The slab rate' };
    }
    // Bullets (ELIG7; Rahul, 03-12-2026): for every applicant, one or more lump sums on top of the EMIs.
    case 'anyBullets': return { ...choice('Lump sums on top of the EMIs', 'Bullet repayments', yn, () => I.anyBullets,
      (v) => { I.anyBullets = v as boolean; if (v && !I.bullets?.length) I.bullets = [{}]; if (!v) I.bullets = []; }, 'At retirement, in a month or with the last EMI, with any repayment option; each lowers what the EMIs repay', true), skip: 'No lump sums' };
    case 'bulletAmount': { const k = (q.bullet ?? 0) + 1; return money(`Lump sum ${k}: amount`, `Lump sum ${k}`, () => bulletOf(I, q).amount, (v) => { bulletOf(I, q).amount = v as number; }, undefined, 'A sum you will have then: savings, retirement benefits, a sale'); }
    case 'bulletAt': {
      const k = (q.bullet ?? 0) + 1, b = () => bulletOf(I, q);
      const salaried = I.applicants.some((a) => a.incomes.some((l) => ruleOf(l.kind).exit === 'retire'));
      const opts: Option[] = [...(salaried ? [{ v: 'retire', label: 'At retirement', hint: 'The month the first salary stops' }] : []), { v: 'end', label: 'With the last EMI' }, { v: 'month', label: 'In a month I choose' }];
      return { ...choice(`Lump sum ${k}: when paid`, `Lump sum ${k}: when`, opts, () => { const at = b().at; return at === 'retire' || at === 'end' || at === undefined ? at : 'month'; },
        (v) => { const x = b(); if (v === 'month') { if (x.at === 'retire' || x.at === 'end' || x.at === undefined) x.at = 'month'; } else x.at = v as 'retire' | 'end'; }), gate: true };
    }
    case 'bulletMonth': { const k = (q.bullet ?? 0) + 1, b = () => bulletOf(I, q);
      return { label: `Lump sum ${k}: the month`, short: `Lump sum ${k}: month`, type: 'month', get: () => (b().at === 'month' ? undefined : b().at), set: (v) => { b().at = v as string; }, hint: 'After possession: one before the first EMI does not count' }; }
    // EL-28 point 4: blank is nil, said under the box (defaults.json rentNil).
    case 'taxes': x = line('taxes'); return { ...money('Municipal taxes on that property', 'Its municipal taxes', x.get, x.set, 'per year'), skip: '₹0', blank: RENT_NIL.blank };
    // EL-21 (Rahul, 08-12-2026): every income bears its expenses; its tax is its share of the year's (D-POL-63).
    case 'upkeep': x = line('upkeep'); return { ...money('Maintenance paid on that property', 'Its maintenance', x.get, x.set, 'per year'), skip: '₹0', blank: RENT_NIL.blank };
    case 'taxIn': x = line('taxIn'); return { ...choice('Income tax in the deductions', 'Income tax in the deductions', yn, x.get, x.set, 'A salary slip shows it as TDS', true), skip: 'Included' };
    case 'anyRunning': return choice('Loans running now', 'Loans running', yn, () => I.anyRunning,
      (v) => { I.anyRunning = v as boolean; if (v && !I.loans?.length) I.loans = [{}]; if (!v) I.loans = []; }, 'Home, vehicle, personal, gold: each EMI you pay', true);
    // ELIG23 point 7: each applicant's EMIs in one box, typed with + between them; each becomes a row of its own (`Emis.tsx`).
    case 'emis': return { label: 'The EMIs you pay now', short: 'EMIs paid now', type: 'emis', hint: 'Each EMI with a + between: 12,000 + 8,000. 0 if none',
      get: () => (a?.noLoans ? 0 : (I.loans ?? []).filter((l) => (l.who ?? 1) === q.who).map((l) => l.emi)), set: () => undefined,
      fold: (v) => (Array.isArray(v) ? v.map((x) => (typeof x === 'number' ? rs(x) : '…')).join(' + ') : 'None') };
    case 'loanType': x = loan('type'); return { ...choice(`${n}: its type`, `${n}: type`, LOAN_TYPES.map((t) => ({ v: t, label: t })), x.get, x.set), skip: 'Not entered' };
    case 'loanShare': x = loan('sharePct'); return { ...num(`${n}: your share of its EMI`, `${n}: share`, x.get, x.set, '%', 'Shared with someone not applying'), skip: '100%', most: 100 };
    case 'loanEmi': x = loan('emi'); return money(`${n}: its EMI`, `${n}: EMI`, x.get, x.set, 'per month');
    // Rahul, 03-12-2026: the end may be skipped; said below the box that tiers at its end are then not available.
    case 'loanEnds': x = loan('ends'); return { label: `${n}: the month of its last EMI`, short: `${n}: last EMI`, type: 'month', get: x.get, set: x.set,
      ...(q.optional ? { hint: 'Once this loan ends, you can pay a higher EMI on the new one. If you do not know the month, leave this blank', skip: 'Not known: counted for the whole tenure of the new loan' } : { hint: 'Once this loan ends, you can pay a higher EMI on the new one' }) };
    case 'loanWho': x = loan('who'); return choice(`${n}: paid by`, `${n}: paid by`, I.applicants.map((_, k) => ({ v: k + 1, label: `Applicant ${k + 1}` })), x.get, x.set);
    case 'loanPays': x = loan('pays'); return choice(`${n}: share of its EMI the applicants pay`, `${n}: share paid`, [{ v: 'all', label: 'All of it' }, { v: 'part', label: 'A part', hint: 'Shared with someone not applying' }], x.get, x.set, undefined, true);
    case 'loanPart': x = loan('part'); return money(`${n}: the part the applicants pay`, `${n}: part paid`, x.get, x.set, 'per month');
    case 'plInterest': return { ...money('Loan interest already in your profit and loss account', 'Loan interest in the profit', () => a!.plInterest, (v) => { a!.plInterest = v as number; }, 'per year',
      'On the running loans entered here, never on a cash credit or overdraft'),
      said: 'Your profit is what remains after this interest was paid. The bank then deducts your full EMIs, which include the same interest. So the interest is added back to your profit once, to avoid deducting it twice.', skip: 'None entered' };
    case 'loanInBooks': x = loan('inBooks'); return choice(`${n}: interest in the books of the business or profession`, `${n}: interest in accounts`, yn, x.get, x.set, 'Its interest is then added back to the profit', true);
    case 'loanAmount': x = loan('amount'); return money(`${n}: the amount borrowed`, `${n}: borrowed`, x.get, x.set);
    case 'loanBalance': x = loan('balance'); return { ...money(`${n}: outstanding balance`, `${n}: outstanding balance`, x.get, x.set, undefined, 'What you still owe after this month’s EMI. Your loan statement or the bank’s app shows it'), skip: 'Not entered' };
    case 'loanOpened': x = loan('opened'); return { label: `${n}: the month it was opened`, short: `${n}: opened in`, type: 'month', get: x.get, set: x.set, skip: 'Not entered' };
    case 'profitYear': {
      const f = lastFyEnd(today)!;
      return { label: 'The year of the profit figures', short: 'Year of the profit', type: 'choice', options: [f, f - 1].map((y) => ({ v: y, label: fyLabel(y) })),
        get: () => I.profitYear, set: (v) => { I.profitYear = v as number; }, skip: `${fyLabel(f)}, the last year ended` };
    }
    case 'letting': return choice('Renting out the proposed property', 'Renting it out', yn, () => I.letting, (v) => { I.letting = v as boolean; }, 'A bank counts part of its future rent', true);
    case 'home': return choice('Ownership of a home', 'Own home', [{ v: 'own-live', label: 'We own the home we live in' }, { v: 'own-away', label: 'We own one, but live elsewhere' }, { v: 'none', label: 'We own none' }],
      () => I.home, (v) => { I.home = v as EligInput['home']; });
    // EL-28 point 2: the rent expected, or the value's 4%; the bank counts 60% of either.
    case 'letRent': return { ...money('The monthly rent you expect, once it is let', 'Rent expected', () => I.letRent, (v) => { I.letRent = v as number; }, 'per month'),
      said: `Banks usually count only ${FUTURE_RENT.countedPct}% of the expected rent. The other ${FUTURE_HAIRCUT}% is left out for taxes, repairs and months without a tenant. Your minimum take-home pay is then deducted from your total income.`,
      skip: `${FUTURE_RENT.yieldPct}% of its value`, blank: `Left blank: ${FUTURE_RENT.yieldPct}% per year of its market value, asked next.` };
    case 'letValue': return money('The market value of the home you will let', 'Its market value', () => I.letValue, (v) => { I.letValue = v as number; });
    case 'value': {
      const label = I.loan === 'home' && I.purpose ? purposeRule(I.purpose).costLabel : I.loan === 'vehicle' ? 'The vehicle’s purchase price' : I.loan === 'consumer' ? 'The purchase price' : 'The property’s market value';
      return money(label, I.loan === 'home' && I.purpose ? (purposeRule(I.purpose).cost === 'plot-build' || I.purpose === 'build' || I.purpose === 'improve' ? 'Cost' : I.purpose === 'takeover' ? 'Value' : 'Purchase price') : I.loan === 'vehicle' || I.loan === 'consumer' ? 'Purchase price' : 'Market value',
        () => I.asset?.value, (v) => { I.asset = { ...I.asset, value: v as number }; });
    }
    case 'plot': return money('The plot’s price', 'Plot’s price', () => I.asset?.plot, (v) => { I.asset = { ...I.asset, plot: v as number }; });
    case 'margin': return num(paysDown(I.loan) ? 'Your down payment' : 'Your margin', paysDown(I.loan) ? 'Down payment' : 'Margin', () => I.asset?.marginPct, (v) => { I.asset = { ...I.asset, marginPct: v as number }; }, '%', 'The share of the cost you pay; the bank lends the rest');
    case 'charges': return { ...money('Stamp duty, registration and other charges', 'Stamp duty and charges', () => I.charges, (v) => { I.charges = v as number; }, undefined, 'Paid on top of the price; a loan above ₹10 lakh does not cover them'), skip: 'left out', blank: 'Left blank: not counted in the cost, and the report says so.' };
    case 'own': return { ...money('Your own money for this purchase', 'Own money', () => I.own, (v) => { I.own = v as number; }, undefined, 'Savings and what you have already paid the seller'), skip: 'not known', blank: 'Left blank: the money you must bring is worked out for you.' };
    // Rahul, 06-12-2026: "must suggest maximum if nothing entered": the longest the engine allows, named, and taken when skipped.
    case 'years': {
      const m = checkedEligibility({ ...I, years: undefined, repay: undefined }).longest;
      const most = m ? `${Math.floor(m / 12)} years${m % 12 ? ` ${m % 12} month${m % 12 === 1 ? '' : 's'}` : ''}` : undefined;
      const by = I.loan === 'pension' ? ', to the age the loan must end by' : '';
      return { ...num('The tenure you want', 'Tenure', () => I.years, (v) => { I.years = v as number; }, 'years',
        most ? `Maximum: ${most}${by}. Leave this blank to use the maximum` : I.loan === 'pension' ? 'Never past the age the loan must end by' : undefined),
        skip: most ? `The maximum, ${most}` : 'The maximum allowed', most: LOANS.find((l) => l.id === I.loan)?.maxYears ?? 40 };
    }
    // The pension loan (D-POL-55): the guaranteed pension only, the age the loan must end by, and the take-home.
    case 'pension': return money('Your pension before tax', 'Pension', () => lineOf(I, q).amount,
      (v) => { const l = lineOf(I, q); l.amount = v as number; l.pensionBy = 'pension'; }, 'per month', 'The guaranteed pension credited; no other income counts');
    case 'exitAge': return num('The age the loan must end by', 'Loan ends by age', () => a!.exitAge, (v) => { a!.exitAge = v as number; }, 'years', 'As the bank sets it');
    case 'takeHome': {
      // EL-28 point 3: every loan an income repays may give the lender's own figure; blank, the rule.
      if (I.loan !== 'pension') return { ...money('What the bank leaves you each month, after every EMI', 'Minimum take-home pay', () => I.takeHome, (v) => { I.takeHome = v as number; }, 'per month',
        'If your bank has specified its own take-home or FOIR (the share of monthly income that goes to EMIs), type the take-home here; the answer shows the resulting FOIR'),
        skip: 'The usual rule', blank: `Left blank: ${TAKE_HOME.pct}% of the income counted when it is up to ${rs(TAKE_HOME.upToYear)} per year; ${rs(TAKE_HOME.aboveMonth)} per month when it is higher.` };
      const k = pensionKeep({ ...I, takeHome: undefined });
      return { ...money('Household expenses each month', 'Household expenses', () => I.takeHome, (v) => { I.takeHome = v as number; }, 'per month', `The EMIs take what is left. Not sure? We keep ${PENSION_KEEP.shown}`),
        skip: k.keep > 0 ? `We assume ${rs(k.keep)} per month` : `We assume ${PENSION_KEEP.shown}` };
    }
    // ELIG22: the EMI the applicants can afford a month (the canvas's "In mind"); blank, no limit but the bank's.
    case 'afford': return { ...money('Monthly EMI you can afford', 'EMI you can afford', () => I.afford, (v) => { I.afford = v as number; }), skip: 'No limit of your own' };
    case 'wanted': return { ...money('The loan you have in mind', 'Loan in mind', () => I.wanted, (v) => { I.wanted = v as number; }), skip: 'None in mind' };
    case 'stepPct': return { ...num('Step-up: the EMI’s annual rise', 'Annual step-up', () => I.stepPct, (v) => { I.stepPct = v as number; }, '%', 'Income is assumed to rise at the same rate'), skip: 'This option is not shown' };
    case 'downPct': return { ...num('Step-down: the EMI’s annual fall', 'Annual step-down', () => I.downPct, (v) => { I.downPct = v as number; }, '%'), skip: 'This option is not shown' };
    case 'balloonPct': return { ...num('Balloon: the share paid with the last EMI', 'Balloon', () => I.balloonPct, (v) => { I.balloonPct = v as number; }, '%'), skip: 'This option is not shown' };
    case 'retirePct': return { ...num('At retirement: the share of the balance repaid from the retirement benefits', 'Repaid at retirement', () => I.retirePct, (v) => { I.retirePct = v as number; }, '%', 'As the bank sets it'), skip: `${RETIRE_SHARE.value}%, the usual share` };
    case 'benefits': return { ...money('The retirement benefits expected: gratuity, provident fund, leave pay', 'Retirement benefits', () => I.benefits, (v) => { I.benefits = v as number; }, undefined, 'The amount repaid at retirement is capped at this'), skip: 'Not known yet' };
    // The old scheme's pension (ELIG6, D-POL-37): a share commuted for a lump sum at retirement.
    case 'commute': x = line('commute'); return choice('Part of the pension commuted for a lump sum', 'Commuted', yn, x.get, x.set, 'The pension is lower till it is restored; the lump sum goes to the loan at retirement', true);
    case 'commutePct': x = line('commutePct'); return num('The share commuted', 'Share commuted', x.get, x.set, '%', `${COMMUTATION.largestPct}% at most`);
    // One EMI or tiers, and how many (EL-13): each option with the engine's loan, what it adds and its interest.
    case 'repay': return { ...choice('Way of repaying', 'Repaid as', repayOptions(I), () => I.repay, (v) => { I.repay = v as EligInput['repay']; },
      'Each tier starts as an applicant’s income stops. The answer and the statement follow the one you pick'), skip: `Tiers when they add ${TIERS.mainFromPct}% or more` };
    case 'lump': return { ...money('Interest only: the sum you will have at the end', 'Sum at the end', () => I.lump, (v) => { I.lump = v as number; }), skip: 'This option is not shown' };
  }
}

export { REPAY_COUNT };
/** The choices of repayment, each with the engine's figures (rule 12): the loan, what it adds over one EMI, the interest. */
export function repayOptions(I: EligInput): Option[] {
  const e = checkedEligibility({ ...I, repay: undefined });
  const out: Option[] = (e.counts ?? []).map((c) => ({ v: c.count, label: REPAY_COUNT[c.count] ?? `${c.count} tiers`,
    hint: `${rs(c.largest)}${c.more !== undefined ? `, ${rs(c.more)} more` : ''} · interest ${rs(c.interest)}` }));
  const en = e.ways.ends;
  if (en && e.ends) out.push({ v: 'ends', label: `EMI that increases when a running loan ends${e.ends.recommended ? ', recommended' : ''}`,
    hint: `${rs(en.largest)}, ${rs(e.ends.more)} more than ${e.ends.against === 'tiered' ? `${e.ways.tiered!.tiers.length} tiers` : 'one EMI'} · interest ${rs(en.interest)}` });
  // Every other way the answer lists (ELIG8): a way picked there reads back here, and can be picked here.
  for (const r of wayRows(e)) if (typeof r.pick === 'string' && r.pick !== 'ends' && r.pick !== 'tiered')
    out.push({ v: r.pick, label: WAY_NAME[r.id], hint: `${rs(r.way.largest)} · interest ${rs(r.way.interest)}` });
  return out;
}

/** An answer as the answers show it; `per` false leaves out the period a group says once. */
export function shown(d: Def, v: unknown, per = true): string {
  if (v === undefined || v === null || v === '') return '';
  if (d.fold) return d.fold(v);
  if (d.type === 'choice') return d.options?.find((o) => o.v === v)?.label ?? String(v);
  if (d.type === 'money') return `${rs(v as number)}${per && d.per ? ` ${d.per}` : ''}`;
  if (d.type === 'date' || d.type === 'month') return dateWords(v as string);
  if (d.type === 'text' || !d.unit) return String(v);
  return `${v}${d.unit === '%' || d.unit === '% p.a.' ? d.unit : ` ${d.unit}`}`;
}

/** An answer as its box shows it again: the figure without ₹, a date as typed, a choice by its value. */
export function boxText(d: Def, v: unknown): string {
  if (v === undefined || v === null) return '';
  if (d.type === 'choice') return d.options?.some((o) => o.v === v) ? String(v) : '';
  if (d.type === 'money') return rs(v as number).replace('₹', '');
  if (d.type === 'date') return (v as string).split('-').reverse().join('-');
  if (d.type === 'month') { const [y, m] = (v as string).split('-'); return `${m}-${y}`; }
  return String(v);
}

/** What a typed answer is, or what is wrong with it. */
/** `now`: a slip no more typing mends (a figure over the most), said while typing, never only on leaving the box. */
export function readAnswer(d: Def, t: string, today: string): { v?: unknown; problem?: string; now?: boolean } {
  const s = t.trim();
  if (d.type === 'choice') { const o = d.options?.find((x) => String(x.v) === s); return o ? { v: o.v } : { problem: 'Pick one' }; }
  if (d.type === 'text' || d.type === 'streams') return s ? { v: s.slice(0, 80) } : { problem: 'Type a few words' };
  if (d.type === 'money') {
    const v = parseAmount(s);
    return v === undefined || !Number.isFinite(v) || v < 0 ? { problem: 'Type the figure in rupees, such as 50,000' } : { v: Math.round(v) };
  }
  if (d.type === 'date') {
    const v = parseDate(s);
    return !v ? { problem: 'Type the date as 15-08-1985' } : v >= today ? { problem: 'Type a date before today' } : { v };
  }
  if (d.type === 'month') { const v = parseMonth(s); return v ? { v } : { problem: 'Type the month as 04-2029' }; }
  const v = Number(s.replace(/[,%\s]|years?|months?/gi, ''));
  if (!s || !Number.isFinite(v) || v < 0) return { problem: d.unit === 'years' || d.unit === 'months' ? 'Type a whole number' : 'Type a number, such as 8.5' };
  if ((d.unit === '%' || d.unit === '% p.a.') && v >= 100) return { problem: 'Type a figure under 100%' };
  if (d.most !== undefined && v > d.most) {
    // A tenure in years typed as months: say so, with the years it comes to.
    // Whole years only here, so a part year names the whole years either side (99 months: 8.25 years, type 8 or 9).
    const y = v / 12, months = d.unit !== 'years' || y > d.most ? '' : Number.isInteger(y) ? `. If you meant ${v} months, type ${y}` : `. If you meant ${v} months, that is ${+y.toFixed(2)} years: type ${Math.floor(y) || 1} or ${Math.ceil(y)}`;
    return { problem: `At most ${d.most} ${d.unit ?? ''}`.trim() + months, now: true };
  }
  // A count is never rounded without a word (EDGE2, UX-49.3): 2.5 years is said, with the whole numbers either side.
  if ((d.unit === 'years' || d.unit === 'months') && !Number.isInteger(v)) return { problem: `Whole ${d.unit}: type ${Math.floor(v)} or ${Math.ceil(v)}`, now: true };
  if (d.unit === 'years' || d.unit === 'months') return { v };
  return { v };
}

/** An income stream the applicant picked (ELIG10), which its card can remove; never the engine's own lines. */
export function removable(I: EligInput, q: Question): boolean {
  const a = q.who ? I.applicants[q.who - 1] : undefined, l = a && q.line !== undefined ? a.incomes[q.line] : undefined;
  return !!(l && picked(l));
}

/** Removes an income added by mistake (Rahul, 01-12-2026: "I accidently added pension income as second income then I had
 * no option to delete it"): its answers and skips go with it, and the later lines' skips move up one. With no stream left,
 * the streams question is asked again. Returns the skips to keep. */
export function removeLine(I: EligInput, skipped: string[], who: number, line: number): string[] {
  const a = I.applicants[who - 1], kind = a?.incomes[line]?.kind;
  if (!a || !kind) return skipped;
  a.incomes.splice(line, 1);
  return skipped.flatMap((k) => {
    const [id, w, l, n] = k.split('|');
    if (Number(w) !== who) return [k];
    if (l === '' || !/^\d+$/.test(l)) return [k];
    const at = Number(l);
    return at === line ? [] : at > line ? [[id, w, at - 1, n].join('|')] : [k];
  });
}

/** Removes a lump sum (ELIG7): with none left, "Lump sums on top of the EMIs" is asked again. Returns the skips to keep. */
export function removeBullet(I: EligInput, skipped: string[], k: number): string[] {
  if (!I.bullets?.[k]) return skipped;
  I.bullets.splice(k, 1);
  if (I.bullets.length) return skipped;
  I.anyBullets = undefined;
  return skipped.filter((s) => s.split('|')[0] !== 'anyBullets');
}

/** Removes a running loan added by mistake, the same class as an income (Rahul, 01-12-2026): its answers and skips go,
 * the later loans' skips move up one, and with none left "Loans running now" is asked again. Returns the skips to keep. */
export function removeLoan(I: EligInput, skipped: string[], k: number): string[] {
  if (!I.loans?.[k]) return skipped;
  I.loans.splice(k, 1);
  const none = !I.loans.length;
  if (none) I.anyRunning = undefined;
  return skipped.flatMap((s) => {
    const [id, w, l, n] = s.split('|');
    if (none && id === 'anyRunning') return [];
    if (!/^\d+$/.test(n ?? '')) return [s];
    const at = Number(n);
    return at === k ? [] : at > k ? [[id, w, l, at - 1].join('|')] : [s];
  });
}

/** The questions in order, with the first still open. */
export function flowOf(steps: Step[], skipped: string[], editing?: string) {
  const all = steps.flatMap((s) => s.questions);
  const edit = editing ? all.find((q) => key(q) === editing) : undefined;
  const open = all.find((q) => !q.answered && !skipped.includes(key(q)));
  return { all, cur: edit ?? open, editing: edit };
}
