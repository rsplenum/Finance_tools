/**
 * Four calculators of a loan's own arithmetic (AIO3; docs/AI-OVERVIEW-TEMPLATE.md): /repayment-schedule/prepayment/,
 * /dscr/average-or-lowest/, /eligibility/by-salary/ and /break-even/. Each gives its answer, its calculator's case and
 * rows, its tables, its questions and its way into the full tool. Read only when the site is built. Every amount is the
 * engine's on the cases of rule-cases.ts and more-guides.ts; tests/loan-pages.test.ts works each again another way.
 */
import { earlyRepayment } from '../../../engine/guide-more';
import { dscrOver, dueByYear } from '../../../engine/dscr-years';
import { salaryHome } from '../../../engine/salary-home';
import { linkOf } from '../../../engine/home-sliders';
import { rbiCeiling, RBI_LTV, TAKE_HOME } from '../../../engine/eligibility';
import { threeBreakEvens, type Three, type ThreeIn } from '../../../engine/break-even';
import { projectReport, type Report } from '../../../engine/report';
import { DAIRY_START, dairyCase, type BusinessModel } from '../../../engine/businesses';
import { HOTEL_START, hotelCase } from '../../../engine/hotel';
import { RESTAURANT_START, restaurantCase } from '../../../engine/restaurant';
import { SCHEME_RULES } from '../../../engine/scheme-bench';
import { emi, inr } from '../../../engine/util';
import DSCR from '../../../engine/data/dscr.json';
import { ratio } from '../worked/Mend';
import { businessState } from '../report/business';
import { monthStart } from '../report/example';
import { inputOf } from '../report/model';
import { scheduleHref } from '../schedule/carry';
import { MORE_CASES } from './more-guides';
import { DEP, snack } from './break-case';
import { BREAK_CASE, EARLY_AT, YEARS_CASES, YEARS_LOAN } from './rule-cases';
import { REPORT_MONTH } from './cases';
import type { RulePage } from './rule-pages';

const rs = (n: number) => `₹${inr(Math.round(n))}`;
const fig = (n: number) => inr(Math.round(n));
const lakh = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} crore` : `₹${+(n / 1e5).toFixed(2)} lakh`);
const pct = (n: number) => `${n.toFixed(2)}%`;
const must = <T>(x: T | undefined, what: string): T => { if (x === undefined) throw new Error(`loan page: ${what} did not work out`); return x; };
const target = (id: string) => must(DSCR.benchmarks.find((b) => b.target === id), `the ${id} DSCR level`).value;
const LOW = target('minimum'), AVG = target('average');
const RBC = { text: 'RBI (Commercial Banks – Responsible Business Conduct) Directions, 2025, RBI/2025-26/170 of 28-11-2025, updated as on 01-10-2026', href: 'https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13140' };
const PREPAY = { text: 'RBI (Pre-payment Charges on Loans) Directions, 2025, RBI/2025-26/64 of 02-07-2025', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12878' };

/* Prepayment -------------------------------------------------------------------------------------------------------- */
const E = MORE_CASES.prepay;
const early = (x: Partial<{ at: number; lump: number; yearly: number }> = {}) => must(earlyRepayment({ amount: E.amount, ratePct: E.ratePct, years: E.years, start: E.start, at: E.at, lump: E.lump, ...x }), 'the prepayment');
const earlySet = (at: number) => ({ amount: E.amount, rate: E.ratePct, years: E.years, at, lump: E.lump, yearly: 0, use: 'tenure' });
export const earlyProps = () => ({ start: earlySet(E.at) as Record<'amount' | 'rate' | 'years' | 'at' | 'lump' | 'yearly' | 'use', string | number>, month: E.start });

export function prepayment(): RulePage {
  const p = early(), rate = E.ratePct / 1200, extra = p.emi, alone = early({ lump: 0, yearly: extra }), both = early({ yearly: extra });
  const left = p.balance - E.lump, was = p.balance * rate, now = left * rate, at = EARLY_AT.map((k) => ({ k, p: early({ at: k }) }));
  const first = at[0].p, last = at[at.length - 1].p;
  return {
    path: '/repayment-schedule/prepayment/',
    h1: 'Loan prepayment calculator: reduce tenure or reduce EMI',
    answer: 'After a prepayment, keeping your EMI unchanged saves far more interest than lowering the EMI. The prepayment cuts your principal at once, so each month’s interest is smaller. If the EMI stays the same, more of every instalment goes toward the principal. The balance falls faster and the loan ends early.\n\nWith a lower EMI, the loan runs for its full tenure. You still save some interest, but you owe a larger balance for longer. Choose it only if you need the extra cash every month. Timing matters too: the earlier you prepay, the more months of interest you avoid on that money.',
    calc: 'Loan prepayment savings calculator',
    live: 'Change any figure. The interest saved, the months saved and the new EMI update as you type.',
    bench: {
      head: `${lakh(E.lump)} prepaid in year ${EARLY_AT.map((k) => k / 12).join(', ').replace(/, (\d+)$/, ' or $1')}`, on: String(E.at),
      text: 'Early in a loan most of each EMI is interest, so the same prepayment saves the most in the first years. Tap a row to load it above.',
      table: { caption: `The same ${lakh(E.lump)} prepaid at the end of four different years of one loan`, head: ['Paid at the end of year', 'Reduce tenure: months saved', 'Reduce tenure: interest saved (₹)', 'Reduce EMI: new EMI (₹)', 'Reduce EMI: interest saved (₹)'],
        rows: at.map(({ k, p: q }) => ({ cells: [String(k / 12), String(q.sooner.fewer), fig(q.sooner.saves), fig(q.smaller.emi), fig(q.smaller.saves)], snap: { key: String(k), set: earlySet(k) } })) },
    },
    tables: [
      { id: 'next-month', head: 'The month after a prepayment', caption: `Instalment ${E.at + 1} of the loan with no prepayment and with each choice`,
        text: `The prepayment comes off the balance, so the next month’s interest falls by ${rs(was - now)}. With the EMI unchanged, that ${rs(was - now)} repays principal instead, and next month’s interest falls again. With a lower EMI, you pay less each month, so less goes to principal and the balance still takes ${p.months - E.at} months to clear.`,
        cols: ['Instalment', 'No prepayment (₹)', 'Reduce tenure (₹)', 'Reduce EMI (₹)'], rows: [
          { cells: ['Balance', fig(p.balance), fig(left), fig(left)] },
          { cells: ['EMI', fig(p.emi), fig(p.sooner.emi), fig(p.smaller.emi)] },
          { cells: ['Interest', fig(was), fig(now), fig(now)] },
          { cells: ['Principal repaid', fig(p.emi - Math.round(was)), fig(p.sooner.emi - Math.round(now)), fig(p.smaller.emi - Math.round(now))], kind: 'total' },
        ] },
      { id: 'extra-emi', head: 'One extra EMI every year', caption: 'Months and interest saved by one extra EMI every year, a one-time prepayment, and both',
        text: `An extra ${rs(extra)} with every 12th instalment, about what an annual bonus might cover, saves ${rs(alone.sooner.saves)}. With the ${lakh(E.lump)} as well, it saves ${rs(both.sooner.saves)}. The tenure is reduced each time.`,
        cols: ['Prepayment', 'Months saved', 'Interest saved (₹)', 'Total interest (₹)'], rows: [
          { cells: [`${lakh(E.lump)} once, year ${E.at / 12}`, String(p.sooner.fewer), fig(p.sooner.saves), fig(p.sooner.interest)] },
          { cells: ['One extra EMI every year', String(alone.sooner.fewer), fig(alone.sooner.saves), fig(alone.sooner.interest)] },
          { cells: ['Both', String(both.sooner.fewer), fig(both.sooner.saves), fig(both.sooner.interest)], kind: 'total' },
        ] },
      { id: 'charges', head: 'Prepayment charges by type of loan', caption: 'When a bank may charge for prepaying, by type of loan', words: true,
        text: 'RBI’s rules turn on two facts: whether the rate is floating on the day you prepay, and whether the loan is for business. They cover loans sanctioned or renewed from 01-01-2026; floating-rate home and personal loans to individuals were already free of the charge.',
        cols: ['Loan', 'Charge', 'Condition'], rows: [
          { cells: ['Home, car or personal loan, floating rate', 'None, from any regulated lending institution', 'You borrow as an individual, alone or with a co-borrower. Part or full payment, from savings or another bank, at any time.'] },
          { cells: ['Business loan, floating rate', 'None from a commercial bank or an Upper Layer NBFC', `You are an individual or a micro or small enterprise. Small finance, regional rural and larger co-operative banks and Middle Layer NBFCs follow this up to a sanctioned amount of ${lakh(SCHEME_RULES.termLoan.prepayment.smallLenderCap)}.`] },
          { cells: ['Fixed-rate loan', 'As per the bank’s policy', 'The charge must be in the sanction letter, the loan agreement and the Key Facts Statement. On a term loan it is worked on the amount prepaid.'] },
          { cells: ['Fixed rate first, then floating', 'Depends on the rate on the day', 'Prepaid while the rate is floating, it is treated as a floating-rate loan.'] },
        ], links: [{ text: 'Business loan EMI and its charges', href: '/repayment-schedule/business-loan-emi/' }] },
    ],
    faqs: [
      { q: 'Is it better to reduce the tenure or the EMI after a prepayment?', a: `Reducing the tenure saves more interest: ${rs(p.sooner.saves)} against ${rs(p.smaller.saves)} in this example. Reducing the EMI helps when you need a lower payment each month: it falls by ${rs(p.emi - p.smaller.emi)}, from ${rs(p.emi)} to ${rs(p.smaller.emi)}.` },
      { q: 'Can a bank charge a penalty for prepaying a home loan?', a: 'Not on a floating-rate home loan to an individual. RBI bars the charge for every bank and NBFC it regulates, with or without a co-borrower. On a fixed-rate loan a charge can apply only if the sanction letter, the loan agreement and the Key Facts Statement state it.' },
      { q: 'How soon after taking a loan can I prepay?', a: 'At any time, where the charge is barred. RBI’s 2025 Directions allow no minimum lock-in period, and the money can come from any source, a balance transfer to another bank included.' },
      { q: 'When does a prepayment save the most?', a: `As early as possible. ${lakh(E.lump)} at the end of year ${EARLY_AT[0] / 12} saves ${rs(first.sooner.saves)} on this loan; the same sum at the end of year ${EARLY_AT[3] / 12} saves ${rs(last.sooner.saves)}.` },
      { q: 'What happens to a prepayment if my interest rate rises?', a: 'The two are separate. When a floating rate is reset upward, RBI requires the bank to offer you a higher EMI, a longer tenure or a mix of both, and to let you prepay in part or in full at any point of the loan.' },
    ],
    next: { head: 'Your loan month by month', text: `The repayment schedule opens with this loan and the ${lakh(E.lump)} prepayment filled in. It shows the interest, principal and balance of every instalment, and downloads as PDF or Excel.`, cta: 'Open the repayment schedule',
      href: scheduleHref({ amount: E.amount, rate: E.ratePct, tenure: E.years * 12, holiday: 0, treat: 'paid', prepay: { at: E.at, amount: E.lump, then: 'sooner' } }) },
    source: 'The prepayment rules are paragraphs 352 and 353 of RBI’s Responsible Business Conduct Directions for commercial banks, which took in RBI’s Pre-payment Charges Directions of 02-07-2025; the limits for other banks are paragraph 5 of those. EMIs are rounded up to the next rupee and interest is worked monthly on the reducing balance.',
    cites: [RBC, PREPAY],
    proof: [],
  };
}

/* The average and the lowest year ------------------------------------------------------------------------------------ */
const L = YEARS_LOAN;
type YearsCase = (typeof YEARS_CASES)[number];
const dues = (holiday: number, years = L.years, amount = L.amount) => must(dueByYear(amount, L.ratePct, years, holiday, L.start), 'the term loan’s years');
const yearsOf = (c: YearsCase) => { const due = dues(c.holiday).map(Math.round); return { ...c, due, d: must(dscrOver(c.cash.map((cash, i) => ({ cash, due: due[i] })), LOW), c.name) }; };
const yearsSet = (c: { cash: number[]; due: number[] }) => Object.fromEntries(c.cash.flatMap((v, i) => [[`c${i + 1}`, v], [`d${i + 1}`, c.due[i]]])) as Record<string, number>;
const YEARS_ON = 'moratorium';
export const yearsProps = () => ({ rows: YEARS_CASES.map(yearsOf).map((c) => ({ key: c.key, name: c.name, set: yearsSet(c) })), first: YEARS_ON, level: LOW, average: AVG });

export function averageOrLowest(): RulePage {
  const all = YEARS_CASES.map(yearsOf), c = must(all.find((x) => x.key === YEARS_ON), 'the moratorium case'), d = c.d, lowYear = d.at + 1;
  if (!(d.average >= AVG && d.lowest < LOW && d.mean > d.average)) throw new Error('/dscr/average-or-lowest/: the case no longer passes the average and misses the lowest year');
  /** The same business on other terms; the cash of the years past the fifth is held at the fifth year's. */
  const on = (holiday: number, years = L.years, amount = L.amount) => { const due = dues(holiday, years, amount).map(Math.round); return { due, d: must(dscrOver(due.map((x, i) => ({ cash: c.cash[Math.min(i, c.cash.length - 1)], due: x })), LOW), 'a mended loan') }; };
  const cut = 5400000, none = on(0), long = on(c.holiday, 7), less = on(c.holiday, L.years, cut);
  const fix = (name: string, x: { due: number[]; d: typeof d }) => ({ cells: [name, fig(x.due[1]), ratio(x.d.average, AVG), ratio(x.d.lowest, LOW), String(x.d.at + 1)] });
  const two = (n: number) => ratio(n, LOW);
  return {
    path: '/dscr/average-or-lowest/',
    h1: 'Average DSCR and lowest-year DSCR calculator',
    answer: 'Banks check two figures for the debt service coverage ratio (DSCR): the average and the lowest single year. The average divides the total cash available over the tenure by the total debt service, which is the interest and principal due. It shows whether the whole loan can be repaid. The lowest year is checked separately because cash earned later cannot pay an EMI due now.\n\nBanks commonly want an average near 1.50 and at least 1.25 in every year: ₹1.25 of cash for every ₹1 due. A healthy average can hide one tight year. When a moratorium ends, full EMIs begin while sales may still be growing, so that year’s DSCR can dip even if later years look strong. If it falls below 1.25, the bank may raise a query, sanction a smaller loan or ask for a longer tenure.',
    calc: 'Average and lowest DSCR calculator',
    live: 'Pick a loan pattern or change any figure. The average and the lowest year update as you type.',
    bench: {
      head: 'Four loan patterns compared', on: YEARS_ON,
      text: `Each is a ${lakh(L.amount)} term loan at ${L.ratePct}% over ${L.years} years. All four clear ${AVG.toFixed(2)} on average; three of them have a year below ${LOW.toFixed(2)}. Tap a row to load it above.`,
      table: { caption: 'Average, mean and lowest DSCR of four five-year loan patterns', head: ['Loan pattern', 'Average DSCR', 'Mean of yearly DSCRs', 'Lowest DSCR', 'Lowest year'],
        rows: all.map((x) => ({ cells: [x.name, ratio(x.d.average, AVG), ratio(x.d.mean, AVG), two(x.d.lowest), String(x.d.at + 1)], snap: { key: x.key, set: yearsSet(x) } })) },
    },
    tables: [
      { id: 'moratorium', head: 'The year a moratorium ends', caption: `Cash available, debt service and DSCR in each year of the loan with a ${c.holiday}-month moratorium`,
        text: `In year 1 only interest is due, ${rs(c.due[0])}, so the DSCR looks high at ${two(d.years[0]!)}. In year 2 the EMIs start and debt service jumps to ${rs(c.due[1])}, while cash has grown only from ${rs(c.cash[0])} to ${rs(c.cash[1])}. The average hides this; the lowest year shows it.`,
        cols: ['Year', 'Cash available (₹)', 'Debt service (₹)', 'DSCR'], rows: [
          ...c.cash.map((v, i) => ({ cells: [String(i + 1), fig(v), fig(c.due[i]), two(d.years[i]!)] })),
          { cells: ['Total', fig(d.cash), fig(d.due), ratio(d.average, AVG)], kind: 'total' as const },
        ] },
      { id: 'spreadsheet', head: '=AVERAGE() and the average DSCR', caption: 'The average DSCR on totals beside the mean of the yearly ratios',
        text: `A spreadsheet’s =AVERAGE() adds the five yearly ratios and divides by five. That counts year 1, with ${rs(c.due[0])} of debt service, as heavily as year 2 with ${rs(c.due[1])}. Here it shows ${ratio(d.mean, AVG)} instead of ${ratio(d.average, AVG)}. Work the average from the totals.`,
        words: true, cols: ['Method', 'Working', 'DSCR'], rows: [
          { cells: ['On totals', `${fig(d.cash)} ÷ ${fig(d.due)}`, ratio(d.average, AVG)], kind: 'total' },
          { cells: ['=AVERAGE()', `(${d.years.map((x) => two(x!)).join(' + ')}) ÷ ${d.years.length}`, ratio(d.mean, AVG)] },
        ] },
      { id: 'fixes', head: 'Raising the lowest year’s DSCR', caption: 'The same business on four sets of loan terms',
        text: `Year 2 needs ${rs(d.moreCash)} more cash, or debt service ${d.cutPct.toFixed(1)}% lower, to reach a DSCR of ${LOW.toFixed(2)}. Each row changes one term of the loan. Years after the fifth use the fifth year’s cash.`,
        cols: ['Loan terms', 'Year 2 debt service (₹)', 'Average DSCR', 'Lowest DSCR', 'Lowest year'], rows: [
          { ...fix(`${L.years} years, ${c.holiday}-month moratorium`, c), kind: 'muted' },
          fix('7 years, same moratorium', long), fix(`Loan cut to ${lakh(cut)}`, less), fix('No moratorium', none),
        ], note: `Cutting the loan by ${lakh(L.amount - cut)} means the owner puts in ${lakh(L.amount - cut)} more margin money. Dropping the moratorium works only if the business earns from the first month.` },
    ],
    faqs: [
      { q: 'How is the average DSCR calculated?', a: `Add the cash available in every repayment year and divide by the total debt service of those years. For example: ${rs(d.cash)} ÷ ${rs(d.due)} = ${ratio(d.average, AVG)}.` },
      { q: 'Is a loan approved on the average DSCR or the lowest year?', a: `Banks look at both. A good average with one weak year usually leads to a question on that year, not an outright refusal. Here the average is ${ratio(d.average, AVG)} and year ${lowYear} is ${two(d.lowest)}: a longer tenure or a smaller loan fixes it.` },
      { q: 'What is the minimum DSCR that banks accept?', a: `Many banks look for about ${AVG.toFixed(2)} on average and ${LOW.toFixed(2)} in the lowest year. These are credit-policy norms that vary by bank and sector. No RBI circular fixes a minimum DSCR for new business loans.` },
      { q: 'Does the moratorium year count in the average DSCR?', a: `It depends on the bank. With only ${rs(c.due[0])} of interest due, year 1 lifts the average. Some banks average only the years in which principal is repaid, so state which years are counted.` },
      { q: 'What can raise a low DSCR in one year?', a: `Lower debt service in that year, or more cash. On this loan, seven years in place of five takes the lowest year from ${two(d.lowest)} to ${two(long.d.lowest)}, and a loan of ${lakh(cut)} takes it to ${two(less.d.lowest)}.` },
    ],
    next: { head: 'DSCR from your own accounts', text: 'The DSCR calculator works out the cash available from your profit, depreciation, interest and tax, adds the loan’s instalments year by year, and gives a statement in PDF, Word and Excel.', cta: 'Open the DSCR calculator', href: '/dscr/' },
    source: `The ${AVG.toFixed(2)} average and ${LOW.toFixed(2)} lowest are banks’ credit-policy norms, not an RBI rule. RBI’s circular of 07-09-2020 set 1.0 in every year and 1.2 on average, only for loans being restructured after Covid-19; it also takes the average over the period of the loan. The cash in each example year is after income tax.`,
    cites: [{ text: 'RBI, Resolution Framework for COVID-19-related Stress – Financial Parameters, DOR.No.BP.BC/13/21.04.048/2020-21 of 07-09-2020', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11961' }],
  };
}

/* Home loan by salary ------------------------------------------------------------------------------------------------ */
const S = MORE_CASES.salary, BANDS = [50000, 85000, 125000, 200000];
const home = (x: Partial<typeof S> & { foirPct?: number } = {}) => must(salaryHome({ ...S, ...x }), 'the salary’s home loan');
const salarySet = (net: number) => ({ net, running: S.running, rate: S.ratePct, years: S.years, value: S.value, co: 0, foir: 'rule' });
/** The rule in the words of the reader: a share of income up to a sum a month. */
const KEEP = `${TAKE_HOME.pct}% of income, up to ${rs(TAKE_HOME.aboveMonth)} per month`;
export const salaryProps = () => ({ start: salarySet(S.net) as Record<'net' | 'running' | 'rate' | 'years' | 'value' | 'co' | 'foir', string | number>, keepRule: `The living costs rule keeps ${KEEP}, for the household. Your bank’s own FOIR may differ.` });

export function bySalary(): RulePage {
  const a = home(), alone = home({ running: 0 }), long = home({ years: 30 }), co = 40000, joint = home({ co }), cheap = home({ ratePct: S.ratePct - 0.5 });
  if (a.sets !== 'salary') throw new Error('/eligibility/by-salary/: the case is no longer limited by the salary');
  const values = [3000000, 3500000, 5000000, 7500000, 9500000, 15000000], ltv = (v: number) => { const r = rbiCeiling(v); return { cells: [fig(v), fig(r.amount), ((r.amount / v) * 100).toFixed(2), fig(v - r.amount)] }; };
  const [b1, b2, b3] = RBI_LTV.bands, gain = (x: ReturnType<typeof home>) => fig(x.bySalary - a.bySalary);
  const fifty = home({ net: 50000, running: 0 }), oneLakh = home({ net: 100000, running: 0 });
  return {
    path: '/eligibility/by-salary/',
    h1: 'Home loan eligibility calculator by salary',
    answer: 'Two limits decide a home loan, and the bank lends the lower one: what your salary can repay, and a share of the property’s value.\n\n- By salary, banks commonly keep all your EMIs within 40% to 60% of net pay (FOIR), so that enough is left for household expenses. An existing EMI uses up part of this limit and leaves less for the home loan.\n- By property value, RBI caps the loan at 90% of the property’s value for loans up to ₹30 lakh, 80% up to ₹75 lakh, and 75% above that. You pay the rest from your savings.\n\nA longer tenure lowers the EMI, so the same salary supports a larger loan. It does not change the property limit.',
    calc: 'Home loan calculator by salary and property value',
    live: 'Change any figure. Both limits, the EMI and the maximum loan update as you type.',
    bench: {
      head: 'Home loan by take-home salary', on: String(S.net),
      text: `The loan each salary supports at ${S.ratePct}%, before RBI’s limit on the property. An ${rs(S.running)} EMI reduces the loan by about the same amount at each salary, so it matters most at lower salaries. Tap a row to load it above.`,
      table: { caption: `Income-based home loan limit at four take-home salaries, at ${S.ratePct}%`, head: ['Monthly net salary (₹)', '20 years, no other EMI (₹)', `20 years, ${rs(S.running)} existing EMI (₹)`, `30 years, ${rs(S.running)} existing EMI (₹)`],
        rows: BANDS.map((net) => ({ cells: [fig(net), fig(home({ net, running: 0 }).bySalary), fig(home({ net }).bySalary), fig(home({ net, years: 30 }).bySalary)], snap: { key: String(net), set: salarySet(net) } })) },
    },
    tables: [
      { id: 'salary-limit', head: 'Income-based limit', caption: 'From take-home salary to the loan it supports',
        text: `A bank leaves part of the income for the household and allows the rest for EMIs. That share is called FOIR, the fixed obligations to income ratio. Each bank’s credit policy sets it; RBI does not. This page keeps ${KEEP}, for living costs. If you know your bank’s FOIR, enter it under More options in the calculator.`,
        cols: ['Step', 'Amount per month (₹)'], rows: [
          { cells: ['Net salary', fig(a.income)] },
          { cells: [`Less living costs, ${TAKE_HOME.pct}%`, fig(a.keep)] },
          { cells: ['Less existing EMIs', fig(S.running)] },
          { cells: ['Left for the new EMI', fig(a.room)], kind: 'total' },
        ], note: `An EMI of ${rs(a.room)} at ${S.ratePct}% repays ${rs(a.bySalary)} over ${S.years} years, rounded down to the thousand.` },
      { id: 'property-limit', head: 'RBI’s limit on the property', caption: 'The largest home loan a bank may give at six property values',
        text: `RBI caps a bank’s home loan at ${b1.pct}% of the property’s value for a loan up to ${lakh(b1.upTo!)}, ${b2.pct}% above ${lakh(b1.upTo!)} and up to ${lakh(b2.upTo!)}, and ${b3.pct}% above ${lakh(b2.upTo!)}. RBI’s percentage depends on the size of the loan. On a ${lakh(3500000)} home, ${b1.pct}% would be more than ${lakh(b1.upTo!)}, so ${b1.pct}% does not apply. At ${b2.pct}%, the loan would be only ${lakh((3500000 * b2.pct) / 100)}. A loan of ${lakh(b1.upTo!)} still qualifies for ${b1.pct}%, so this home gets ${lakh(b1.upTo!)}, the same as a ${lakh(3400000)} home.`,
        cols: ['Property value (₹)', 'Largest loan (₹)', 'Largest loan, % of value', 'Your contribution (margin money, ₹)'], rows: values.map(ltv),
        note: `Stamp duty, registration and documentation charges are not part of the value, so you pay them on top. A home costing up to ${lakh(RBI_LTV.chargesUpTo)} is the exception.` },
      { id: 'raise', head: 'Raising the income-based limit', caption: 'The change in the income-based limit from one change at a time',
        text: `Starting from a net salary of ${rs(S.net)} per month, an existing EMI of ${rs(S.running)} and a tenure of ${S.years} years, each row makes one change. The calculator counts a co-applicant’s whole salary; some banks count only part of it.`,
        cols: ['Change', 'Income-based limit (₹)', 'Gain (₹)'], rows: ([
          [`Rate ${S.ratePct - 0.5}%, not ${S.ratePct}%`, cheap], [`${rs(S.running)} EMI closed`, alone], ['30 years, not 20', long], [`Co-applicant earning ${rs(co)}`, joint],
        ] as const).map(([name, x]) => ({ cells: [name, fig(x.bySalary), gain(x)] })) },
      { id: 'foir', head: 'The same salary at different FOIRs', caption: `Loan supported by ${rs(S.net)} per month at five FOIRs`,
        text: `Banks’ FOIRs differ, and many allow a higher one as income rises. The existing EMI of ${rs(S.running)} is counted within the same limit.`,
        cols: ['FOIR (%)', 'Left for the new EMI (₹)', 'Income-based limit (₹)'], rows: [40, 50, 55, 60, 65].map((f) => { const x = home({ foirPct: f }); return { cells: [String(f), fig(x.room), fig(x.bySalary)] }; }) },
    ],
    faqs: [
      { q: 'How much home loan can I get on a ₹50,000 salary?', a: `About ${rs(fifty.bySalary)} at ${S.ratePct}% over ${S.years} years, if you have no other EMI. An existing EMI of ${rs(S.running)} brings it down to ${rs(home({ net: 50000 }).bySalary)}.` },
      { q: 'How much home loan can I get on a ₹1 lakh salary?', a: `About ${rs(oneLakh.bySalary)} at ${S.ratePct}% over ${S.years} years with no other EMI. For a loan of that size, RBI’s ${oneLakh.bySalary > b2.upTo! ? b3.pct : b2.pct}% limit needs a home worth at least ${rs(oneLakh.bySalary / ((oneLakh.bySalary > b2.upTo! ? b3.pct : b2.pct) / 100))}.` },
      { q: 'Does RBI fix the FOIR for home loans?', a: `No. Each bank sets its own FOIR and its own allowance for household expenses. RBI fixes the share of the property’s value a bank may lend: ${b1.pct}%, ${b2.pct}% or ${b3.pct}%, by the size of the loan.` },
      { q: 'Are stamp duty and registration included in a home loan?', a: `No. RBI leaves stamp duty, registration and documentation charges out of the property’s value, so you pay them yourself. Only a home costing up to ${lakh(RBI_LTV.chargesUpTo)} may have them added.` },
      { q: 'What must the bank give me before I sign?', a: 'A Key Facts Statement with the annual percentage rate, every fee and the repayment schedule. RBI gives you at least three working days to accept it. On a floating-rate home loan to an individual, no prepayment charge is allowed.' },
    ],
    next: { head: 'Your full eligibility', text: 'The eligibility calculator opens with these figures. It adds your age and retirement, bonus, rent, loans that end soon and more applicants, and gives a report in PDF.', cta: 'Open the eligibility calculator', href: `/eligibility/?${linkOf(a.link)}` },
    source: 'RBI’s limits by loan size are paragraph 111 of its Credit Facilities Directions for commercial banks, and the rule on stamp duty is paragraph 113. The Key Facts Statement is paragraph 348 of the Responsible Business Conduct Directions, and the bar on prepayment charges is paragraph 353. The income-based limit is an estimate at the FOIR shown; your bank’s credit policy decides.',
    cites: [{ text: 'RBI (Commercial Banks – Credit Facilities) Directions, 2025, RBI/DOR/2025-26/154 of 28-11-2025, updated as on 01-10-2026', href: 'https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13156' }, RBC],
    proof: [],
  };
}

/* Break-even --------------------------------------------------------------------------------------------------------- */
const B = BREAK_CASE;
export interface BreakRow { key: string; name: string; unit: string; units: string; href?: string; x: ThreeIn; t: Three }
const three = (x: ThreeIn) => must(threeBreakEvens(x), 'a break-even');
/** A business from its own project report's page: its second full year, cast to whole rupees as the calculator shows them. */
function reported(m: BusinessModel, price: number, capacity: number): ThreeIn {
  const r = projectReport(inputOf(businessState(m, monthStart(REPORT_MONTH)))) as Report, y = r.years.filter((q) => q.months === 12)[1], units = y.sales / price;
  return { price, variable: Math.round((y.sales - y.contribution) / units), sold: Math.round(units / 12), capacity: Math.round(capacity),
    fixedMonth: Math.round((y.fixedAll - y.depreciation - y.preliminary - y.tlInterest - y.wcInterest) / 12), depreciation: Math.round(y.depreciation), instalments: Math.round(y.service) };
}
let rows: BreakRow[] | undefined;
export function breakRows(): BreakRow[] {
  if (rows) return rows;
  const h = HOTEL_START, r = RESTAURANT_START, d = DAIRY_START;
  const row = (key: string, name: string, unit: string, units: string, href: string, x: ThreeIn): BreakRow => ({ key, name, unit, units, href, x, t: three(x) });
  const s = snack();
  return (rows = [
    { key: 'snack', name: 'Snack unit', unit: 'kg', units: 'kg', x: s.x, t: s.t },
    row('dairy', `Dairy farm, ${d.herd} buffaloes`, 'litre', 'litres', '/project-report/dairy-farm/', reported(dairyCase(), d.milkPrice, d.herd * d.litresDay * 30)),
    row('restaurant', `Restaurant, ${r.seats} seats`, 'guest', 'guests', '/project-report/restaurant/', reported(restaurantCase(), r.bill, r.seats * 2 * 30)),
    row('hotel', `Hotel, ${h.rooms} rooms`, 'room-night', 'room-nights', '/project-report/hotel/', reported(hotelCase(), h.adr * (1 + h.fbPct / 100), (h.rooms * 365) / 12)),
  ]);
}
const breakSet = (x: ThreeIn) => ({ price: x.price, by: 'cost', variable: x.variable, margin: Math.round(((x.price - x.variable) * 100) / x.price), sold: x.sold, capacity: x.capacity, fixed: x.fixedMonth, depreciation: x.depreciation, instalments: x.instalments });
export const breakProps = () => ({ start: breakSet(snack().x) as Record<'price' | 'by' | 'variable' | 'margin' | 'sold' | 'capacity' | 'fixed' | 'depreciation' | 'instalments', string | number>, units: Object.fromEntries(breakRows().map((r) => [r.key, r.units])) });

export function breakEven(): RulePage {
  const s = snack(), { x, t } = s, year = x.fixedMonth * 12, all = breakRows(), up = (n: number) => inr(Math.ceil(n - 1e-9));
  if (!(t.soldPct > t.accounting.capacityPct && t.soldPct < t.loan.capacityPct)) throw new Error('/break-even/: the case no longer clears the accounting break-even and misses the loan’s');
  /** What ₹100 of sales leaves after its variable cost. */
  const kept = Math.round((t.unit * 100) / x.price);
  if (kept * x.price !== t.unit * 100) throw new Error('/break-even/: ₹100 of sales no longer leaves whole rupees');
  const at = [45, 60, 70, 80, 100].map((p) => { const sold = (x.capacity * p) / 100, q = three({ ...x, sold }); return { p, sold, q, profit: q.contribution - year - x.depreciation }; });
  const seven = emi(s.loan, B.ratePct, 84) * 12, withInterest = three({ ...x, depreciation: x.depreciation + s.interest }).accounting;
  const mended = [
    ['As it stands', x], ['Price up ₹5 per kg', { ...x, price: x.price + 5 }], ['Variable cost down ₹4 per kg', { ...x, variable: x.variable - 4 }],
    ['Fixed costs down ₹10,000 per month', { ...x, fixedMonth: x.fixedMonth - 10000 }], ['Loan over 7 years, not 5', { ...x, instalments: seven }]] as [string, ThreeIn][];
  return {
    path: '/break-even/',
    h1: 'Break-even point calculator: accounting, cash and loan EMI',
    answer: 'A business breaks even when its sales exactly cover its costs, with no profit and no loss. Each unit sold first pays its own variable costs, such as raw material and packing. What is left of the price, the contribution per unit, goes towards fixed costs such as rent and salaries. Sales reach break-even once these contributions add up to the fixed costs.\n\nA loan usually raises this target. Accounting break-even here covers fixed cash costs and depreciation before loan interest, while each EMI takes real cash for both interest and principal. Because depreciation takes no cash, the sales needed to pay the EMIs are usually higher than accounting break-even, unless the year’s depreciation is larger than its EMIs.',
    calc: 'Break-even calculator with loan EMIs',
    live: 'Change any figure. The three break-evens and the margin of safety update as you type.',
    bench: {
      head: 'Break-even in four businesses', on: 'snack',
      text: 'Each business is at its usual sales, with the loan of its own project report. Tap a row to load it above.',
      table: { caption: 'Capacity sold and the three break-evens of four businesses', head: ['Business', 'Capacity sold (%)', 'Cash break-even (%)', 'Accounting break-even (%)', 'With loan EMIs (%)'],
        rows: all.map((r) => ({ cells: [r.name, r.t.soldPct.toFixed(2), r.t.cash.capacityPct.toFixed(2), r.t.accounting.capacityPct.toFixed(2), r.t.loan.capacityPct.toFixed(2)], snap: { key: r.key, set: breakSet(r.x) } })) },
    },
    tables: [
      { id: 'three', head: 'Cash, accounting and loan break-even', caption: 'What each break-even covers and the sales it needs, for the snack unit',
        text: `The snack unit costs ${lakh(s.cost)} to set up. It borrows ${lakh(s.loan)} of this for ${B.years} years at ${B.ratePct}% p.a., with an EMI of ${rs(s.emi)}. A kilo sells for ${rs(x.price)} and its variable cost is ${rs(x.variable)}, which leaves a contribution of ${rs(t.unit)}. So of every ₹100 of sales, ${rs(100 - kept)} pays the variable cost and ${rs(kept)} is left for the other costs and the EMIs. The table gives the sales at which the amount left covers each yearly cost.`,
        cols: ['Break-even', 'Yearly cost covered (₹)', 'Monthly units sold (kg)', 'Annual sales (₹)', 'Capacity needed (%)'], rows: [
          { cells: ['Cash', fig(t.cash.load), up(t.cash.unitsMonth), fig(t.cash.sales), t.cash.capacityPct.toFixed(2)] },
          { cells: ['Accounting', fig(t.accounting.load), up(t.accounting.unitsMonth), fig(t.accounting.sales), t.accounting.capacityPct.toFixed(2)] },
          { cells: ['With loan EMIs', fig(t.loan.load), up(t.loan.unitsMonth), fig(t.loan.sales), t.loan.capacityPct.toFixed(2)], kind: 'total' },
        ], note: `Cash break-even covers ${rs(year)} of fixed cash costs. Accounting break-even adds ${rs(x.depreciation)} of depreciation. Break-even with loan EMIs adds ${rs(x.instalments)} of EMIs to the fixed cash costs, without depreciation. A project report also counts loan interest as an expense, which puts this unit’s first-year break-even at ${pct(withInterest.capacityPct)}.`,
        links: all.filter((r) => r.href).map((r) => ({ text: `${r.name.split(',')[0]} project report`, href: r.href! })) },
      { id: 'capacity', head: 'Profit without enough cash for the EMI', caption: 'Profit before interest, and cash after the loan instalments, at five levels of capacity',
        text: `At ${at[1].p}% of capacity this unit shows a profit of ${rs(at[1].profit)} before interest, yet its cash falls ${rs(-at[1].q.left)} short of the year’s EMIs. The owner would have to bring that in, or the loan falls overdue.`,
        cols: ['Capacity (%)', 'Monthly units sold (kg)', 'Contribution (₹)', 'Profit before interest (₹)', 'Cash after EMIs (₹)', 'Margin of safety with EMIs (%)'], rows: at.map((r) => ({ cells: [String(r.p), fig(r.sold), fig(r.q.contribution), fig(r.profit), fig(r.q.left), r.q.loan.safetyPct.toFixed(2)], ...(r.p === 60 ? { kind: 'mark' as const } : {}) })),
        note: 'Before income tax and the owner’s drawings. The margin of safety is the share of today’s sales that can be lost before cash no longer covers the EMIs; below nil it is the shortfall.' },
      { id: 'lower', head: 'Lowering the break-even point', caption: 'The snack unit’s break-even with loan EMIs after one change at a time',
        text: 'A change in price or variable cost applies to every kilo sold, so even a few rupees change the break-even a lot.',
        cols: ['Change', 'Contribution (₹ per kg)', 'Accounting (%)', 'With loan EMIs (%)'], rows: mended.map(([name, m], i) => { const q = three(m); return { cells: [name, fig(q.unit), q.accounting.capacityPct.toFixed(2), q.loan.capacityPct.toFixed(2)], ...(i ? {} : { kind: 'muted' as const }) }; }) },
    ],
    faqs: [
      { q: 'What is the break-even formula?', a: `Break-even units = fixed costs ÷ (selling price − variable cost per unit). For the snack unit: ${rs(t.accounting.load)} ÷ (${rs(x.price)} − ${rs(x.variable)}) = ${up(t.accounting.units)} kg per year. Multiply by the price for sales in rupees.` },
      { q: 'What is the difference between cash and accounting break-even?', a: `Depreciation. It is an expense but no money leaves the bank for it, so cash break-even leaves it out. The snack unit covers its cash costs at ${pct(t.cash.capacityPct)} of capacity and its depreciation too at ${pct(t.accounting.capacityPct)}.` },
      { q: 'Why can a profitable business miss its EMI?', a: `Because the principal in each EMI takes cash but is not an expense in the profit and loss account. Depreciation is the reverse: an expense that takes no cash. The snack unit’s EMIs come to ${rs(x.instalments)} per year, more than its depreciation of ${rs(x.depreciation)}, so it must sell ${pct(t.loan.capacityPct)} of capacity, not ${pct(t.accounting.capacityPct)}, to pay on time.` },
      { q: 'What is a good margin of safety?', a: `No fixed figure applies to every business; the more your sales swing, the more you need. At ${at[3].p}% of capacity the snack unit could lose ${pct(at[3].q.loan.safetyPct)} of its sales and still pay its EMIs.` },
      { q: 'What break-even do banks look for in a project report?', a: 'Banks look for a break-even well below the capacity you project for the early years, so that the instalments are still paid if sales start slowly. The level they accept depends on the bank and the industry; no RBI rule sets it.' },
    ],
    next: { head: 'Break-even in a bank project report', text: 'The project report works out the break-even for every year of the loan from your own costs, beside the profit, the cash flow and the DSCR.', cta: 'Build your project report', href: '/project-report/' },
    source: `Contribution is the selling price less the variable cost. Depreciation is on the written-down value at the income-tax rates, ${DEP.building}% on the building and ${DEP.machinery}% on machinery, for a full first year. The dairy, restaurant and hotel rows use the second full year of the cases in their project reports. Restaurant capacity is two sittings a day and dairy capacity is every buffalo in milk all year.`,
    proof: [],
  };
}
