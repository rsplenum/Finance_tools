/** The eligibility's words (ELIG1): plain, for a borrower on a phone. Figures come only from the engine. */
import { affordOf, COMMUTATION, EXIT, FUTURE_HAIRCUT, FUTURE_RENT, OLD_PENSION, TAKE_HOME, TIERS, buildsOn, fyLabel, holdOf, lastFyEnd, loanRule, type CountedLine, type AskedPlan, type Question, type Grows, type ItrShare, type SalaryParts, type ProfitParts, type EligInput, type Eligibility, type Missing, type Way, type WayId, type WayRow } from '../../../engine/eligibility';
import { loanKind } from '../../../engine/loan-name';
import { lakhCrore, rs } from '../../../engine/util';
import { figureIn, inScale, scaleOf } from '../money';
import type { Cell, Column } from '../doc/doc';

export const W = {
  kind: 'Loan eligibility',
  title: 'Loan eligibility',
  lead: 'The largest loan your income supports, with each income counted the way a bank counts it, for up to four applicants, and for each way the loan can be repaid. As PDF, Excel or Word.',
};

/** UX-59.3: what is still to give, said for this loan: a vehicle's price is never "the property's value". */
export const missingWord = (m: Missing, loan?: string) => m === 'value' && loan === 'vehicle' ? 'The vehicle’s price' : m === 'value' && loan === 'consumer' ? 'The price' : MISSING[m];
/** A purchase is paid down (a home, a vehicle, goods); a loan on a property already owned, or on its rent, keeps a margin (UX-82.2). */
export const paysDown = (loan?: string) => loan !== 'mortgage' && loan !== 'property' && loan !== 'lrd';
/** The missing fact as the screen says it: the borrower's own share of a purchase is a down payment. The paper keeps `missingWord`. */
export const missingShown = (m: Missing, loan?: string) => m === 'margin' ? (paysDown(loan) ? 'Your down payment' : 'Your margin') : missingWord(m, loan);
export const MISSING: Record<Missing, string> = {
  loan: 'Which loan',
  purpose: 'What the home loan is for',
  forWhom: 'Whether the loan is for your own needs or a business',
  build: 'The month of possession or finish, whether the EMIs wait for it, and if they do the interest till then paid or added',
  leaseRent: 'The monthly rent under the lease',
  leaseTaxes: 'The annual municipal taxes on the let property',
  leaseLeft: 'The months left on the lease',
  price: 'The price',
  months: 'The months of EMIs',
  card: 'Whether the EMIs are on a credit card',
  fee: 'The processing fee (0 if none)',
  income: 'An income',
  age: 'Each applicant’s date of birth',
  exitAge: 'The age the loan must end by',
  years: 'The tenure you want',
  retire: 'The retirement age, for a salary',
  deductions: 'The monthly deductions from the salary (0 if none)',
  variable: 'The monthly variable pay',
  bonus: 'The last FY’s bonus, and whether it came in each of the last three FYs',
  depreciation: 'The last FY’s depreciation (0 if none)',
  itr: 'The income tax in your ITR (0 if none), and that ITR’s total income when there is tax',
  upkeep: 'The maintenance paid on a property let out (0 if none)',
  all3: 'Whether each income from the ITR came in each of the last three FYs',
  ticks: 'For each income: is it verifiable, and is it continuous',
  interestPaid: 'The annual interest paid on money borrowed (0 if none)',
  prior: 'Each earlier year you gave: its figures, and the income tax in that year’s ITR',
  basis: 'For each income with earlier years: the latest year, or two or three years’ average',
  taxes: 'The municipal taxes on a property let out (0 if none)',
  running: 'Whether any loan is running',
  loans: 'Each running loan’s EMI, last EMI and who pays it',
  part: 'The applicants’ monthly part of a shared EMI',
  terms: 'A running loan’s amount, balance today and the month it opened, for its interest in the books',
  ends: 'Each running loan that ends: its EMI and the EMIs left, together no more than the running EMIs',
  let: 'Whether you will let the home you are buying',
  home: 'Whether you own the home you live in',
  letValue: 'The market value of the home you will let',
  value: 'The property’s value or the price',
  plot: 'The plot’s price',
  margin: 'The margin you pay yourselves',
  rate: 'The rate of interest',
  commute: 'Whether part of the pension will be commuted, and what share',
  pensionBy: 'Whether you give the monthly pension or the basic pay + DA',
  bullets: 'Each lump sum: how much, and when',
};

/** A way's lump sums (ELIG7), a few words each: when, and the EMI after it; with the last EMI, said so. */
export const bulletShort = (w: Way) => (w.bullets ?? []).map((b) => (b.atEnd ? `${rs(b.amount)} with the last EMI`
  : `${rs(b.amount)} repaid in month ${b.month}${b.after !== undefined ? `, then ${rs(b.after)} per month` : ''}`)).join(' · ');
/** What a way's lump sums leave out, said, never hidden (ELIG7): one after the way's last EMI is not in it; one before the
 * first EMI, or at a retirement no salary here reaches, counts in none; and an EMI below its interest till a lump sum. */
export function bulletNotes(w: Way | undefined, e: Eligibility): string[] {
  const bs = e.bullets ?? [], inIt = w?.bullets ?? [], n = (k: number) => (bs.length > 1 ? `Lump sum ${k + 1}` : 'The lump sum');
  const out: string[] = bs.filter((b) => b.out).map((b) => (b.out === 'before'
    ? `${n(b.k)} is before the first EMI, so it is not counted`
    : `${n(b.k)} is at retirement, but no salary stops during this loan. Enter its month to count it`));
  if (w) for (const b of bs.filter((b) => !b.out && !inIt.some((x) => x.k === b.k))) out.push(`${n(b.k)} is after the last EMI of this option, so it is not counted`);
  if (w?.rises) out.push(`Until the lump sum is paid, the EMI is less than the monthly interest, so the balance increases from month ${w.rises}. Ask the bank whether it allows this`);
  return out;
}

/** What tiers add to the interest over the loan, in words: "₹x more interest" or "₹x less interest". */
export const interestWords = (n: number) => (Math.round(n) === 0 ? 'the same interest' : n > 0 ? `${rs(n)} more interest` : `${rs(-n)} less interest`);

const COMMUTE_YEARS = COMMUTATION.restoreYears;

export const PER = { month: 'per month', year: 'per year', value: 'market value' } as const;

/** The way picked, in a sentence's middle. */
export const pickedName = (e: Eligibility) => (e.main === 'emi' ? 'one EMI' : e.main === 'ends' ? 'an EMI that increases when a running loan ends' : e.main === 'tiered' ? `${e.ways.tiered!.tiers.length} tiers` : WAY_NAME[e.main!].replace(/^./, (c) => c.toLowerCase()));
export const WAY_NAME: Record<WayId, string> = {
  emi: 'One EMI',
  tiered: 'Tiers by exit age',
  ends: 'EMI rises when a loan ends',
  retire: 'Part repaid at retirement',
  principal: 'Equal principal',
  step: 'Step-up EMI',
  down: 'Step-down EMI',
  balloon: 'Balloon at the end',
  bullet: 'Interest only',
};

export const pct = (n: number, d = 1) => `${Number.isInteger(n) ? n : n.toFixed(d)}%`;

/** Months as years and months, a count, not an amount. */
export function span(n: number): string {
  const y = Math.floor(n / 12), m = n % 12;
  const ys = y ? `${y} year${y === 1 ? '' : 's'}` : '', ms = m ? `${m} month${m === 1 ? '' : 's'}` : '';
  return [ys, ms].filter(Boolean).join(' ') || '0 months';
}

/** The loan asked's plans by name (EL-21), on the page and the paper alike. */
/** A sum in lakh or crore to two places, as short as a line needs: ₹22.71 L. */
export const shortRs = (n: number) => inScale(Math.abs(n), scaleOf(Math.abs(n))).replace(/ lakh$/, ' L').replace(/ crore$/, ' Cr');
const longRs = (n: number) => inScale(Math.abs(n), scaleOf(Math.abs(n)));
/** What a way that starts above or below one EMI gives and costs against it, with the reason the loan moves. */
function against(r: WayRow, first: string): string {
  const v = r.vs, big = (n: number) => Math.abs(n) >= 1000;
  if (!v) return '';
  // More or less time, where it is what moves the interest: a longer loan costs more, whatever way it is repaid.
  const longer = v.months > 0 && v.interest > 0 ? ` because you repay for ${span(v.months)} longer` : v.months < 0 && v.interest < 0 ? ` because you repay ${span(-v.months)} sooner` : '';
  // Why it lends more, from the facts and never assumed: an EMI that starts higher lends more only because it falls later.
  const why = v.first >= 0 ? 'because the EMI falls over time, so it is within your repayment capacity even in later years, when less income is counted'
    : v.months > 0 ? 'because you have more time to repay it' : `because this way starts with a lower EMI in ${first}`;
  const interest = big(v.interest) ? `you pay ${longRs(v.interest)} ${v.interest < 0 ? 'less' : 'more'} interest in total${longer}` : '';
  const loan = big(v.loan) ? (v.loan < 0 ? `your eligible loan is ${longRs(v.loan)} smaller, because the highest EMI, in ${first}, must be within your repayment capacity` : `your eligible loan is ${longRs(v.loan)} larger, ${why}`) : '';
  const both = interest && loan ? `${interest}, ${(v.interest < 0) === (v.loan < 0) ? 'but' : 'and'} ${loan}` : interest || loan;
  return both ? ` Compared with the same EMI every month, ${both}.` : '';
}
/** Equal principal in a borrower's words (ELIG-BOOST point 6; never "₹39,101 → ₹13,808/mo"). */
export const principalSays = (r: WayRow, hold = 0) =>
  Math.round(r.way.first) === Math.round(r.way.last) ? `Your EMI is ${rs(r.way.first)} every month until the loan is repaid.` : `Your EMI is ${rs(r.way.first)} in ${hold ? 'the first month of repayment' : 'Month 1'} and falls every month to ${rs(r.way.last)} in the last month, because the interest falls as you repay.${against(r, hold ? 'that first month' : 'Month 1')}`;
/** An EMI that rises or falls by `p`% every year, against one EMI. */
export const stepSays = (r: WayRow, p: number) =>
  `Your EMI starts at ${rs(r.way.first)} per month and ${r.id === 'step' ? 'rises' : 'falls'} ${p}% every year.${against(r, 'Year 1')}${r.id === 'step' ? ` It assumes your income also rises ${p}% every year.` : ''}`;
/** The plan's lines under a way, whole, as the page shows them and as the deck reads them. */
export const planSaid = (p: PlanStep, n: number) => `${p.from === p.to ? `Month ${p.from}` : `Months ${p.from} to ${p.to}`}: ${p.kind === 'lump' ? `${p.pay}. ${p.note}` : `${n > 2 ? `${p.pay}, ` : ''}${p.brief}`}`;
export const PLAN_NAME: Record<AskedPlan['key'], string> = { ...WAY_NAME, leastInterest: 'Tiers, repaid early', firstLow: 'Tiers, lowest first EMI' };
/** A plan with no tiers to list (ELIG15b), in a line: one EMI, a falling or rising one, a sum with the last or at the end. */
export function planLine(x: AskedPlan): string {
  if (x.key === 'bullet') return `Interest of ${rs(x.first)} per month for ${span(x.months)}, and ${rs(x.lump ?? 0)} repaid at the end`;
  if (x.key === 'balloon') return `An EMI of ${rs(x.first)} for ${span(x.months)}, and ${rs(x.balloon ?? 0)} with the last`;
  if (x.last !== undefined) return `${rs(x.first)} first and ${rs(x.last)} last, over ${span(x.months)}`;
  return `One EMI of ${rs(x.first)} for ${span(x.months)}`;
}
/** ELIG15: a first EMI below the month's interest, said with how long the balance grows (the engine's months). */
export function growsWords(g: Grows): string {
  return `The first EMI is less than the monthly interest, so the balance increases for ${span(g.months)}${g.from === 1 ? '' : ` from month ${g.from}`} and then reduces`;
}
/** ELIG15: the short mark on a row of plans or ways. */
export const growsShort = (g: Grows) => `The balance increases for the first ${span(g.months)}`;

/** Who the shared lines speak to (COPY8): the page to the borrower, "your", whether one applicant or several; the
 * document, which a lender reads, of the applicant, "the applicant’s". With several, each is named by number on both. */
export type Voice = 'page' | 'paper';
const yours = (v: Voice) => (v === 'page' ? 'your' : 'the applicant’s');

/** Whose income a stretch counts: "the applicant’s income" with one applicant, else the applicants by number. */
export function whose(who: number[], applicants: number, v: Voice = 'paper'): string {
  if (applicants <= 1) return `${yours(v)} income`;
  if (!who.length) return 'no income';
  const n = who.map(String);
  const list = n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
  return `applicant${n.length === 1 ? '' : 's'} ${list}`;
}

export const loanName = (k?: Parameters<typeof loanRule>[0]) => (k ? loanRule(k).label.toLowerCase() : 'loan');

/** The take-home floor in words, from the data. */
export const keepRule = (many: number) => `${many > 1 ? 'The applicants together keep' : 'The applicant keeps'} ${TAKE_HOME.pct}% of the counted income for living expenses where that income is up to ${lakhCrore(TAKE_HOME.upToYear, { about: false })} per year, and ${rs(TAKE_HOME.aboveMonth)} per month where that income is higher. The rest is available for running EMIs and the new EMI.`;

/** Why the loan can run no longer: the loan's longest, the tenure asked, or the last applicant's exit. */
export function horizonWhy(e: Eligibility, loan: string): string {
  const h = e.horizon!;
  if (h.sets === 'asked') return 'the tenure asked for';
  if (h.sets === 'exit' && e.pension) return `the age the loan must end by, ${e.pension.exitAge}`;
  if (h.sets === 'exit') { const l = e.lines.filter((x) => x.counted > 0 && x.to !== undefined).sort((a, b) => b.to! - a.to!)[0]; return l?.kind === 'salary' ? `salary is counted only up to retirement at age ${l.exitAge}` : `the income is counted only up to age ${l?.exitAge ?? EXIT.self.age}`; }
  if (h.sets === 'lease') return 'the lease ends then';
  return `the longest tenure for a ${loan}`;
}

/** Which way the tiers' EMI moves, read from the engine's tiers: down as incomes stop, up as running loans end, or both. */
export function tierTurn(w: Way): string {
  const f = w.tiers.map((t) => t.first), down = f.every((x, k) => !k || x < f[k - 1]), up = f.every((x, k) => !k || x > f[k - 1]);
  return down ? 'the EMI reduces when an applicant’s income stops'
    : up ? 'the EMI increases when a running loan ends'
    : 'the EMI reduces when an income stops and increases when a running loan ends';
}

/** No room: the take-home and the running EMIs take all the income counted. */
export const noRoomLine = (e: Eligibility, v: Voice = 'paper') => {
  const counted = e.counted ?? 0, keep = e.keep ?? 0, whose = v === 'page' ? 'your' : 'the applicants’';
  const uses = `${rs(keep)} for ${whose} living expenses${e.running ? ` and ${rs(e.running)} of running EMIs` : ''}`;
  return `The income counted is ${rs(counted)} per month${keep + (e.running ?? 0) > counted ? `, which is less than ${uses}. So` : `. After ${uses},`} nothing is left for a new EMI. A loan becomes possible when ${e.running ? 'a running loan ends or ' : ''}the income increases.`;
};

/** No tenure: the income stops counting before the first instalment would fall. */
export const noTenureLine = (e: Eligibility) =>
  e.hold > 0
    ? `Every income stops before possession, which is ${span(e.hold)} away, so no income is left to pay the EMIs.`
    : 'Every applicant has already reached the age up to which banks count their income, so no tenure is left for a loan.';

/** No income to count (PROVE3): every income typed is nil or a loss; said as such, with what would change it. */
export const NO_INCOME_LINE = 'None of the income given can be counted: each is nil or a loss, so it supports no loan. A year of profit, another applicant with an income, or an income that bank entries, Form 26AS or an agreement prove would change this.';

/** A pension loan's take-home in words (D-POL-55): the borrower's own, or ours on the gross pension. Figures the engine's. */
export const pensionKeepWords = (p: NonNullable<Eligibility['pension']>) => p.own
  ? `The applicant keeps ${rs(p.keep)} per month, as given; the rest of the pension after tax is available for running EMIs and the new EMI.`
  : `The applicant keeps ${rs(p.keep)} per month: ${TAKE_HOME.pct}% of the pension before tax when it is up to ${lakhCrore(TAKE_HOME.upToYear, { about: false })} per year, or ${rs(TAKE_HOME.aboveMonth)} per month when it is higher; the rest after tax is available for running EMIs and the new EMI.`;

/** Nothing counts (the engine's `nothingCounts`: every line cash, unticked or future rent away from home): only the
 * causes this case has are said, so a case of cash income alone is never told to tick two boxes (COPY8). */
export function nothingLine(e: Eligibility, v: Voice = 'paper'): string {
  const has = (o: CountedLine['out']) => e.lines.some((l) => l.out === o);
  const why = [
    ...(has('unticked') ? ['an income counts only once both its boxes are ticked (a record proves it, and it will go on)'] : []),
    ...(has('cash') ? ['cash income never counts'] : []),
    ...(has('notHome') ? [v === 'page' ? 'future rent counts only when you live in a home you own' : 'future rent counts only when the applicants live in a home they own'] : []),
  ];
  const list = why.length > 1 ? `${why.slice(0, -1).join('; ')}; and ${why[why.length - 1]}` : why[0] ?? 'an income counts only when a record proves it and it will go on';
  return `A bank counts none of the income given: ${list}. Add an income that bank entries, Form 26AS or an agreement prove.`;
}
/** Every question answered, and still no figure (EDGE1): said where the loan would show, never a wait. */
export const ELIG_STUCK = 'Every question is answered, yet the loan could not be calculated. Your answers are kept: check the new loan’s tenure and rate (a common mistake is entering months as years), then try again.';

/** The two workings differ (EDGE1): nearly always an amount far out of scale, so the entries to look at are named. */
export const ELIG_DIFFER = 'We calculate every figure twice, and this time the two did not agree.';
export const ELIG_LOOK = 'Check for an amount far too small or too large, or a tenure typed in months instead of years.';
/** Why no loan shows, on the page and in the case notes; nothing while the answer stands or an answer is still to give. */
export function whyNone(i: EligInput, e: (Eligibility & { check: { ok: boolean } }) | undefined): string | undefined {
  if (!e || e.dscr || e.missing.length) return undefined;
  if (!e.check.ok) return `${ELIG_DIFFER} ${ELIG_LOOK}`;
  if (e.main || i.loan === 'nce') return undefined;
  const keeps = (e.counted ?? 0) - (e.keep ?? 0) - (e.running ?? 0);
  return e.noRoom ? (affordOf(i) < keeps ? `An EMI of ${rs(i.afford!)} per month, the most you can afford, is too small for a loan.` : noRoomLine(e, 'page'))
    : e.noTenure ? noTenureLine(e) : e.nothingCounts ? nothingLine(e, 'page') : e.noIncome ? NO_INCOME_LINE : ELIG_STUCK;
}

/** Where each tier starts: by exit age, or also where a running loan ends (EL-9). */
export const tierWhere = (w: Way) => (w.id === 'ends' ? 'an applicant’s income stops or a running loan ends' : 'each applicant’s income stops');

/** What a borrower pays and when, the answer's way, page and paper alike (EL-15, Rahul 03-12-2026: "Why are we telling the
 * user "up to four" … Use better language, that leaves no room for confusion"): till possession; each stretch's EMI, the
 * income that pays it and the most that income allows; each lump sum in its month, cutting a stretch where it falls inside
 * one; the last EMI where it differs. Every figure is read from the engine's way and schedule, none worked here (rule 12). */
export interface PlanStep {
  kind: 'hold' | 'emi' | 'lump';
  from: number; to: number;
  /** Why the payment is what it is, in a few words, under the way in use on the page. */
  brief?: string;
  /** The tier it is in (an EMI's), from 0. */
  tier?: number;
  /** The interest a month till possession, the EMI (its first), or the lump sum. */
  amount?: number;
  /** On the page, beside the months: "₹1,12,600 a month", "₹40,00,000 at once". */
  pay: string;
  /** Under it: what it is, and for an EMI how long, the income paying it and what that income allows. */
  note: string;
}

const INCOME_SHORT: Partial<Record<CountedLine['kind'], string>> = { salary: 'salary', director: 'director’s salary', business: 'business profit',
  profession: 'professional income', share: 'share of the firm’s profit', remuneration: 'remuneration from the firm', capital: 'interest on capital',
  commission: 'commission', exempt: 'exempt profit', pension: 'pension', oldPension: 'pension', farm: 'farm income', interest: 'interest and dividends',
  rent: 'rent', other: 'other income', lease: 'lease rent' };

/** The incomes counted in month m, named: "the applicant’s salary and this home’s rent"; past three, whose income it is. */
function paidFrom(e: Eligibility, m: number, who: number[], many: number, v: Voice): string {
  const ls = e.lines.filter((l) => l.counted > 0 && l.kind !== 'addback' && l.from <= m && (l.to === undefined || l.to >= m));
  const names = [...new Set(ls.map((l) => (l.kind === 'future' ? (v === 'paper' ? 'the future rent of the property' : 'this home’s rent') : l.kind === 'rent' && many <= 1 && v !== 'paper' ? 'the rent you receive'
    : `${many > 1 ? `applicant ${l.who}’s` : yours(v)} ${INCOME_SHORT[l.kind] ?? l.label.toLowerCase()}`)))];
  if (!names.length || names.length > 3) return many > 1 ? `the income of ${whose(who, many, v)}` : `${yours(v)} income`;
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Names in a row: A, B and C. */
export const andList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
/** The running loans whose EMI stops just before month `m`, or still runs in it, each by its name; none when only a total was typed. */
const liveLoans = (e: Eligibility) => (e.loans ?? []).filter((l) => l.name && l.counted && !l.soon && !l.closed && (l.monthsLeft === undefined || l.monthsLeft > 0));
const endedAt = (e: Eligibility, from: number, to: number) => liveLoans(e).filter((l) => l.monthsLeft !== undefined && l.monthsLeft >= from && l.monthsLeft < to).map((l) => l.name!);
/** A loan whose last EMI is not known is counted to the end of the new one: said, or the sentence reads as if it really runs that long. */
const undated = (l: { monthsLeft?: number }[]) => { const n = l.filter((x) => x.monthsLeft === undefined).length; return !n ? '' : `, counted for the whole tenure because ${n === l.length ? `${n > 1 ? 'their' : 'its'} last EMI date is` : `the last EMI date of ${n > 1 ? `${n} of them` : 'one of them'} is`} not entered`; };
const runningAt = (e: Eligibility, m: number) => liveLoans(e).filter((l) => l.monthsLeft === undefined || l.monthsLeft >= m);

export function repayPlan(w: Way, e: Eligibility, many: number, v: Voice = 'paper'): PlanStep[] {
  const rows = w.schedule.rows, paid = (k: number) => rows.find((r) => r.k === k)?.paid;
  const out: PlanStep[] = [];
  if (e.hold > 0) {
    const a = paid(1) ?? 0, b = paid(e.hold) ?? 0, added = w.schedule.added > 0;
    out.push(added ? { kind: 'hold', from: 1, to: e.hold, pay: 'No EMI', note: 'Until possession, the interest is added to the loan.', brief: 'no EMI until possession; the interest is added to the loan' }
      : { kind: 'hold', from: 1, to: e.hold, amount: a, pay: `${Math.abs(a - b) < 0.5 ? rs(a) : `${rs(a)} to ${rs(b)}`} per month`, note: 'Until possession, only the interest is paid.', brief: 'only the interest, until possession' });
  }
  // Lump sums: each bullet (ELIG7), the part repaid at retirement, a balloon or the sum repaid at the end.
  const end = w.tiers[w.tiers.length - 1]?.to ?? 0, endSum = w.balloon || w.lump;
  const lumps = [...(w.bullets ?? []).map((b) => ({ month: b.month, amount: b.amount, before: b.atEnd ? b.before : undefined,
      note: b.atEnd ? 'With the last EMI.' : `${e.bullets?.find((x) => x.k === b.k)?.at === 'retire' ? 'Paid at retirement, in' : 'Paid in'} addition to that month’s EMI.` })),
    ...(w.retire ? [{ month: w.retire.month, amount: w.retire.prepaid, before: undefined, note: `Paid at retirement from the retirement benefits${w.retire.lump > 0 ? ' and the commuted pension’s lump sum' : ''}.` }] : []),
    ...(endSum ? [{ month: end, amount: endSum, before: undefined, note: w.balloon ? 'With the last EMI.' : 'With the last month’s interest.' }] : []),
  ].sort((x, y) => x.month - y.month);
  w.tiers.forEach((t, k) => {
    const starts = [t.from, ...lumps.filter((l) => l.month >= t.from && l.month < t.to).map((l) => l.month + 1)];
    starts.forEach((from, j) => {
      const to = j + 1 < starts.length ? starts[j + 1] - 1 : t.to, first = paid(from);
      if (first === undefined) return;
      const atEnd = lumps.find((l) => l.month === to && (l.before !== undefined || (endSum && to === end)));
      const inner = rows.filter((r) => r.k >= from && r.k < to && r.instalment);
      const flat = inner.every((r) => Math.abs(r.paid - first) < 0.5);
      const last = atEnd ? atEnd.before : paid(to);
      const gone = j === 0 && k > 0 && t.running < w.tiers[k - 1].running ? endedAt(e, w.tiers[k - 1].from, t.from) : undefined;
      const ended = gone && `${gone.length ? andList(gone) : 'a running loan'} ${gone.length > 1 ? 'have' : 'has'} ended`, still = runningAt(e, from);
      const allows = Math.abs(first - t.room) < 1 ? `This is the highest EMI ${yours(v)} income allows` : `${yours(v).replace(/^./, (c) => c.toUpperCase())} income allows an EMI of up to ${rs(t.room)}`;
      const lastWords = flat && last !== undefined && Math.abs(last - first) >= 0.5 ? ` The last EMI is ${rs(last)}.` : '';
      const by = paidFrom(e, from, t.who, many, v);
      out.push({ kind: 'emi', from, to, tier: k, amount: first, brief: ended ? `after ${gone!.length ? andList(gone!) : 'the running loan'} ${gone!.length > 1 ? 'end' : 'ends'}` : t.running > 0 ? (still.length ? `while ${andList(still.map((l) => `${l.name} (${rs(l.counted!)}/mo)`))} ${still.length > 1 ? 'continue' : 'continues'}${undated(still)}` : `while the running EMI of ${rs(t.running)} continues`) : `from ${by}`,
        pay: flat || last === undefined ? `${rs(first)} per month` : `${rs(first)} per month, ${last < first ? 'falling' : 'rising'} to ${rs(last)}`,
        note: `${span(to - from + 1)}, from ${by}${ended ? `; ${ended}` : ''}. ${allows}.${lastWords}` });
      for (const l of lumps.filter((l) => l.month === to)) out.push({ kind: 'lump', from: l.month, to: l.month, amount: l.amount, pay: `${rs(l.amount)} at once`, note: l.note });
    });
  });
  return out;
}

/** The option of tiers at a running loan’s end (EL-9): what it adds over the way it is weighed against, the EMIs that
 * end and free room, and whether it is recommended: only when it adds `tiers.endsFromPct` or more. */
export function endsLine(e: Eligibility): string | undefined {
  const x = e.ends, en = e.ways.ends;
  if (!x || !en) return undefined;
  const freed = x.freed.length ? ` ${x.freed.map((f, k) => `${k ? 'the' : 'The'} running EMI of ${rs(f.emi)} stops from month ${f.month}`).join(' and ')}.` : '';
  return `If the EMI increases when a running loan ends, the maximum loan is ${rs(en.largest)}, which is ${rs(x.more)} (${pct(x.morePct)}) more than with ${x.against === 'tiered' ? 'tiers by exit age' : 'one EMI'}, with ${interestWords(x.moreInterest)}.${freed} ${x.recommended ? `The increase is ${TIERS.endsFromPct}% or more, so it is recommended: ask the bank for an EMI that increases when the running loan ends` : `The increase is under ${TIERS.endsFromPct}%, so it is not recommended`}.`;
}

/** The tiers behind the working's lines, a row a tier: a sentence of four tiers cannot be read (UX-115.4). */
export const tierRows = (e: Eligibility) => (['tiered', 'ends'] as const).flatMap((id) => { const w = e.ways[id]; return w ? [{ id, name: WAY_NAME[id], rows: w.tiers.map((x, k) => ({ tier: k + 1, from: x.from, to: x.to, room: x.room, value: x.value })) }] : []; });

/** Every working line of the paper: each figure the engine's, worded. */
export function working(i: EligInput, e: Eligibility, loan: string): string[] {
  const out: string[] = [e.pension ? pensionKeepWords(e.pension) : keepRule(i.applicants.length)];
  const one = e.ways.emi, tiers = e.ways.tiered, eq = e.ways.principal, step = e.ways.step, main = e.main ? e.ways[e.main] : undefined;
  const at = `${i.ratePct}% p.a.`, most = e.cap?.amount, limited = (w: Way) => most !== undefined && w.worth >= most - 1;
  const down = (w: Way) => (rs(w.worth) === rs(w.largest) && !w.lowered ? '' : `, rounded down to ${rs(w.largest)}${w.lowered ? ' so that the EMI, rounded up to the rupee, is within the limit' : ''}`);
  if (e.room !== undefined) out.push(`Repayment capacity for the new EMI in the first month of repayment: ${rs(e.counted)} income counted − ${rs(e.keep)} kept for living expenses ${e.running === undefined ? '− running EMIs (not added yet) ' : e.running ? `− ${rs(e.running)} running EMIs ` : ''}= ${rs(e.room)}.`);
  // ELIG21 (ChatGPT's batch 1, elig-12 and elig-19): a tenure asked longer than the loan may run is said with the one it runs.
  if (e.horizon) out.push(`${e.horizon.asked !== undefined && e.horizon.asked > e.horizon.months ? `The tenure asked for is ${span(e.horizon.asked)}, but the` : 'The'} maximum tenure is ${span(e.horizon.months)}: ${horizonWhy(e, loan)}.`);
  if (e.hold > 0) out.push(`Moratorium: no EMI is paid for the ${e.hold} months up to possession; the interest is ${i.build?.interest === 'added' ? 'added to the loan' : 'paid every month'}.`);
  else if (buildsOn(i) && i.build?.moratorium === false) { const m = holdOf(i); out.push(`No moratorium: the EMIs start in the month after the loan${m ? `, ${m} months before possession` : ''}.`); }
  if (one) out.push(`One EMI: the lowest repayment capacity in any month is ${rs(one.room)}. At ${at} over ${one.months - e.hold} EMIs, ${limited(one) ? `that repays more than the property allows, so the loan is ${rs(one.worth)}` : `that repays a loan of ${rs(one.worth)}`}${one.atPossession ? ` (${rs(one.atPossession)} at possession, less the interest added up to then)` : ''}${down(one)}. The EMI is ${rs(one.first)}.`);
  const tierWork = (t: Way, head: string) => `${head} Each tier’s EMI is the lowest repayment capacity in its months, shown in the table that follows. Together the ${t.tiers.length} tiers repay ${rs(t.worth)}${t.atPossession ? ` (${rs(t.atPossession)} at possession)` : ''}${down(t)}. The EMI of the last tier is then ${rs(t.tiers[t.tiers.length - 1].first)}.`;
  if (tiers) out.push(tierWork(tiers, 'Tiers by exit age: the EMI changes only when an applicant’s income stops.'));
  if (e.ways.ends) out.push(tierWork(e.ways.ends, 'EMI rises when a loan ends: each time a running loan ends, its EMI is added to the repayment capacity.'));
  const cap = one?.paidCap ?? tiers?.paidCap;
  if (cap !== undefined) out.push(`The interest paid up to possession must be within the repayment capacity of each month, which limits the loan to ${rs(cap)}.`);
  const rt = e.ways.retire;
  if (rt?.retire) {
    const r = rt.retire, t = rt.tiers;
    out.push(`Part repaid at retirement: the EMI is ${rs(t[0].first)}, the lowest repayment capacity before retirement, in months ${t[0].from} to ${t[0].to}. At retirement, the retirement benefits repay ${rs(r.prepaid)}, which is ${pct(r.sharePct)} of the balance${r.byBenefits ? ', limited to the benefits entered' : ''}. The pension repays the rest in months ${t[1].from} to ${t[1].to} at ${rs(t[1].first)} per month, within its lowest repayment capacity of ${rs(t[1].room)}. The loan is ${rs(rt.largest)}${rt.lowered ? ', reduced so that each EMI is within the limit' : ''}.`);
  }
  if (eq) out.push(`Equal principal over ${eq.instalments} months: every instalment repays the same principal plus the interest on the balance, so the first instalment is the highest and must be within the repayment capacity. The loan is ${rs(eq.largest)}, the first instalment ${rs(eq.first)} and the last ${rs(eq.last)}.`);
  if (step) out.push(`Step-up EMI of ${i.stepPct}% per year over ${step.instalments} months, assuming the income increases at the same rate: the loan is ${rs(step.largest)} and the EMI rises from ${rs(step.first)} to ${rs(step.last)}.`);
  if (e.more !== undefined) out.push(`Tiers by exit age increase the loan by ${rs(e.more)} (${pct(e.morePct!)}) compared with one EMI for the whole tenure, with ${interestWords(e.moreInterest!)}. ${e.main === 'retire' ? 'Part repayment at retirement gives a higher loan than both, so it is recommended' : e.chosen ? `The repayment option selected is ${pickedName(e)}` : e.main === 'tiered' ? `The increase is ${TIERS.mainFromPct}% or more, so tiers are recommended` : `The increase is under ${TIERS.mainFromPct}%, so one EMI is recommended`}.`);
  // Fewer tiers than the most (EL-13): each count's loan, so the borrower sees what each tier adds.
  if (e.counts && e.counts.length > 2) out.push(`Loan by the number of tiers: ${e.counts.map((c) => `${c.count === 1 ? 'one EMI' : `${c.count} tiers`} ${rs(c.largest)}`).join(', ')}. An extra tier increases the loan only when an applicant’s income stops during the loan.`);
  // The tiers at a running loan’s end: in the working only when picked (EL-13); the page says them as an option beside it.
  if (e.more === undefined && e.chosen && e.main) out.push(`The repayment option selected is ${pickedName(e)}.`);
  const en = e.main === 'ends' ? endsLine(e) : undefined;
  if (en) out.push(en);
  if (e.wanted) {
    const w = e.wanted, by = w.more > 0 ? `, which is ${rs(w.more)} more than the ${rs(w.income)} ${e.pension ? 'received' : 'counted'}` : `, within the ${rs(w.income)} ${e.pension ? 'received' : 'counted'}`;
    out.push(`The loan asked for, ${rs(w.amount)} over ${w.months - e.hold} months at ${at}, has an EMI of ${rs(w.emi)}${w.fits ? `. It is within ${rs(main!.largest)}, the most ${e.limit === 'property' ? 'the property allows' : 'the income supports'}`
      : `. ${w.running ? `With running EMIs of ${rs(w.running)} in the month with the lowest repayment capacity, the total is ${rs(w.need)}. ` : ''}The ${e.pension ? 'pension before tax' : 'income'} needed to service it is ${rs(w.incomeNeeded)} per month${by}${w.overCap && e.cap ? `. ${w.more > 0 ? 'The loan is also' : 'But the loan is'} above ${rs(e.cap.amount)}, the most the property allows` : ''}`}.`);
  }
  return out;
}

/** Why a line counts what it does, and the months it counts. */
/** The old scheme's pension in words (ELIG6): the share of the pay, the part commuted and its lump sum, the tax, and when
 * the commuted part comes back. Every figure the engine's (PensionParts). */
export function pensionWords(p: NonNullable<CountedLine['pension']>, back?: number): string {
  const head = p.by === 'pay' ? `Pension = ${OLD_PENSION.sharePct}% × ${rs(p.pay)} = ${rs(p.gross)} per month` : `${rs(p.gross)} per month before tax`;
  const cut = p.commutePct > 0
    ? `; ${p.commutePct}% of it, ${rs(p.commuted)}, commuted${p.factor !== undefined ? ` for a lump sum of ${rs(p.lump)} (${rs(p.commuted)} × 12 × ${p.factor}, the factor at age ${p.ageNext})` : `: its lump sum is left out, the age outside the table of factors, so the loan figure is conservative`}, leaving ${rs(p.paid)}`
    : '; none commuted';
  const tax = p.tax > 0 ? `. Tax on it: ${rs(Math.round(p.tax))} per year. After tax: ${rs(Math.round(p.net))} per month` : '. No tax on it after the standard deduction and the rebate';
  const restored = p.restored && back !== undefined ? `. From month ${back}, ${COMMUTE_YEARS} years on, the commuted part comes back: ${rs(Math.round(p.restored.net))} per month after tax` : '';
  return `${head}${cut}${tax}${restored}.`;
}

/** Rent let now in words (ELIG6b): less the municipal taxes, the maintenance and its income tax, its share of the tax on the
 * whole income (D-POL-63: no tax is typed on an income). Every figure the engine's (RentParts). */
export function rentWords(p: NonNullable<CountedLine['rent']>): string {
  const head = `${rs(p.year)} per year − ${rs(p.taxes)} municipal taxes${p.upkeep > 0 ? ` − ${rs(p.upkeep)} maintenance` : ''}`;
  if (!(p.tax > 0)) return `${head}; no income tax on it, as the whole income of ${rs(Math.round(p.total ?? 0))} is under the rebate's limit.`;
  return `${head} − its share of the income tax. Its share = ${rs(Math.round(p.totalTax ?? 0))} tax on the whole income × ${rs(Math.round(p.taxable))} rent (its value less 30%) ÷ ${rs(Math.round(p.total ?? 0))} whole income = ${rs(Math.round(p.tax))} per year.`;
}

/** ELIG15: a salary as the sheet takes it, less its deductions and, when they hold no income tax, its share of the
 * year's ITR tax. Every figure the engine's (SalaryParts); the sum is the engine's `net`, never added here. */
export function salaryWords(p: SalaryParts, why: string): string {
  if (p.net === undefined || p.deductions === undefined) return `${why}.`;
  const plus = [p.variable ? `plus ${rs(Math.round(p.variable))} variable pay` : '', p.bonus ? `plus ${rs(Math.round(p.bonus))}, the monthly part of the bonus` : ''].filter(Boolean);
  const tax = p.tax !== undefined ? `, less its share of the last ITR’s income tax, ${rs(Math.round(p.tax))} per year (none of it among the deductions)` : ' (income tax included)';
  return `${rs(Math.round(p.gross))} per month before deductions, ${p.deductions > 0 ? `less ${rs(Math.round(p.deductions))} deductions${p.tax === undefined ? tax : ''}` : 'with none'}${plus.length ? `, ${plus.join(', ')}` : ''}${p.tax !== undefined ? tax : ''}: ${rs(Math.round(Math.max(0, p.net)))} per month.`;
}

export function lineWhy(l: CountedLine, books?: number, v: Voice = 'paper'): string {
  const why = l.out === 'taxes' ? 'Give the municipal taxes for it to count.'
    : l.out === 'home' ? (v === 'page' ? 'Say whether you own the home you live in for it to count.' : 'It counts once it is said whether the applicants own the home they live in.')
    : l.out === 'notHome' ? (v === 'page' ? 'Does not count: you do not own the home you live in.' : 'Does not count: the applicants do not own the home they live in.') : l.out === 'build' ? 'Give the month of possession for it to count.'
    : l.out === 'deductions' ? 'Give the deductions from the salary for it to count.' : l.out === 'upkeep' ? 'Give the maintenance paid on the property for it to count (0 if none).' : l.out === 'itr' ? 'Counts once the income tax for the year is in, below (0 if none).' : l.out === 'all3' ? 'Say whether it came in each of the last three years for it to count.'
    : l.out === 'not3' ? 'Does not count: not in each of the last three years.'
    : l.out === 'ticks' ? 'Counts only with both boxes above ticked.' : l.out === 'unticked' ? 'Counts only with both boxes above ticked.'
    : l.out === 'interestPaid' ? 'Give the interest paid on money borrowed for it to count.'
    : l.out === 'profit' ? 'Counts nothing: the profit it is added back to counts nothing.' : l.out === 'retire' ? 'Give the retirement age for it to count.'
    : l.out === 'commute' ? 'Say whether part of it will be commuted for it to count.' : l.pension ? pensionWords(l.pension, l.restored?.from) : l.rent ? rentWords(l.rent) : l.itr ? itrWords(l.itr, l.why) : l.profit ? profitWords(l.profit, l.why, books) : l.salary ? salaryWords(l.salary, l.why) : `${l.why}.`;
  const when = l.counted > 0 ? (l.to !== undefined && l.to < l.from ? '' : l.to !== undefined ? ` Months ${l.from} to ${l.to}${l.exitAge ? `, to age ${l.exitAge}` : ''}.` : l.from > 1 ? ` From month ${l.from}, after possession.` : '') : '';
  // ELIG11: an income a year other than a profit says which years it counts on (a profit says it in its own words).
  const yrs = !l.profit && l.years ? ` ${yearsNote(l).slice(2)}.` : '';
  return why + yrs + when;
}

/** An income from the last ITR in words (ELIG6c, D-POL-40): its share of that ITR's tax, by its part of the gross total
 * income. Every figure the engine's (ItrShare). */
export function itrWords(s: ItrShare, why: string): string {
  if (!(s.share > 0)) return `${why}. No tax on it in the last ITR.`;
  return `${why}, less its share of the tax in the last ITR = ${rs(Math.round(s.tax))} tax × ${rs(Math.round(s.part))} ÷ ${rs(Math.round(s.total))} income in it = ${rs(Math.round(s.share))} per year.`;
}
/** A profit in words (EL-1, ELIG6c, EL-12): each year's profit, depreciation and tax as the engine worked them, and,
 * with the years before, the borrower's pick said out (ELIG11). Every figure the engine's (ProfitParts); `books` the FY the latest figures are for. */
export function profitWords(p: ProfitParts, why: string, books?: number): string {
  if (p.tax === undefined || p.cash === undefined) return `${why}.`;
  const now = books !== undefined ? `FY ${fyLabel(books)}` : 'The last year', was = books !== undefined ? `FY ${fyLabel(books - 1)}` : 'the year before';
  const one = (profit: number, dep: number | undefined, tax: number, cash: number, share: boolean) =>
    `${rs(profit)} profit${dep ? ` + ${rs(dep)} depreciation` : ''}${tax > 0 ? ` − ${rs(Math.round(tax))} tax, its share of ${share ? 'the last ITR’s' : 'that year’s ITR’s'}` : ', no tax in the ITR'} = ${rs(Math.round(cash))}`;
  const latest = one(p.profit, p.depreciation, p.tax, p.cash, true);
  if (!p.prior) return `${why}. ${now}: ${latest} per year.`;
  const before = one(p.prior.profit, p.prior.depreciation, p.prior.tax, p.prior.cash, false);
  const was2 = books !== undefined ? `FY ${fyLabel(books - 2)}` : 'the year before that';
  const before2 = p.prior2 ? `; ${was2}, ${one(p.prior2.profit, p.prior2.depreciation, p.prior2.tax, p.prior2.cash, false)}` : '';
  // ELIG11: the borrower's pick of the years, said with each year's figures.
  const pick = p.basis === 'avg3' ? `the three years’ average, ${rs(Math.round(p.year ?? p.cash))} per year` : p.basis === 'avg2' ? `the two years’ average, ${rs(Math.round(p.year ?? p.cash))} per year` : p.basis === 'latest' ? 'the latest year alone' : 'the latest year until you pick';
  return `${why}. ${now}, ${latest}; ${was}, ${before}${before2}. Counted: ${pick}.`;
}
/** An income a year with its earlier years (ELIG11): the pick counted, in a few words. */
export function yearsNote(l: CountedLine): string {
  const y = l.years;
  return !y ? '' : y.basis === 'avg3' ? '. The three years’ average' : y.basis === 'avg2' ? '. The two years’ average' : y.basis === 'latest' ? '. The latest year alone' : '. The latest year until one is picked';
}
/** Under the bar of a profit (EL-12): which years it counts, when the year before was given. */
export function profitNote(l: CountedLine): string {
  const p = l.profit;
  if (!p?.prior || p.cash === undefined) return yearsNote(l);
  return p.basis === 'avg3' ? '. The three years’ average' : p.basis === 'avg2' ? '. The two years’ average' : p.basis === 'latest' ? '. The latest year alone' : '. The latest year until one is picked';
}
/** Under the bar of an income from the last ITR (ELIG6c): its share of that ITR's tax a year. */
export function itrNote(l: CountedLine): string {
  const t = l.itr?.share ?? l.profit?.tax;
  return t !== undefined && t > 0 ? `. Less ${rs(Math.round(t))} income tax per year, its share of the last ITR’s` : '';
}

/** Under rent's bar (ELIG6b): the income tax taken off it a year, its share of the tax on the whole income. */
export function rentNote(l: CountedLine): string {
  const p = l.rent;
  if (!p || !(p.tax > 0)) return '';
  return `. Less ${rs(Math.round(p.tax))} income tax per year, its share of the income tax`;
}

/** Under future rent's bar (EL-28 point 2): what it counts of, and the 40% a lender leaves out, said plainly. */
export function futureNote(l: CountedLine): string {
  if (l.kind !== 'future' || !(l.counted > 0)) return '';
  return `. ${FUTURE_RENT.countedPct}% of ${rs(Math.round(l.monthly))} per month${l.period === 'month' ? ' expected' : `, ${FUTURE_RENT.yieldPct}% per year of its value`}: banks leave out ${FUTURE_HAIRCUT}% for taxes, repairs and months without a tenant`;
}

/** Under a commuted pension's bar (ELIG6): the share, when it comes back, and the lump sum, or that it is left out (D-UX-358). */
export function commuteNote(l: CountedLine): string {
  const p = l.pension;
  if (!p || p.commutePct <= 0) return '';
  const back = l.restored ? `, back from month ${l.restored.from}` : '';
  const lump = p.factor !== undefined ? `; ${rs(p.lump)} lump sum repaid at retirement` : '; its lump sum is not included, so the actual loan can be higher';
  return `. ${p.commutePct}% commuted${back}${lump}`;
}

/** The FY the profit figures are for (EL-9 point 3): the year typed, or the last FY ended (a stated assumption). */
export function booksYear(i: EligInput): number | undefined {
  return i.profitYear ?? lastFyEnd(i.today);
}

/** The ways to repay in words (ELIG8), for the page (Ways.tsx) and the paper alike. */
export const REPAY_COUNT = ['', 'One EMI', 'Two tiers', 'Three tiers', 'Four tiers'];
export const rowName = (r: WayRow) => (r.id === 'tiered' && r.key.startsWith('tiered-') ? `${REPAY_COUNT[r.way.tiers.length] ?? `${r.way.tiers.length} tiers`} by exit age` : WAY_NAME[r.id]);
/** The EMI in words: one figure, first to last, or the EMI then the pension's. */
export const emiWords = (w: Way) => (w.retire ? `${rs(w.first)}, then ${rs(w.tiers[1].first)}`
  : w.last === w.first || w.id === 'emi' || w.id === 'balloon' || w.id === 'bullet' ? rs(w.first)
  : w.tiers.length > 1 && (w.id === 'tiered' || w.id === 'ends') ? w.tiers.map((t) => rs(t.first)).join(', then ') : `${rs(w.first)} to ${rs(w.last)}`);

/**
 * The paper's two columns of costLine (REP1, say it once; INK1b): what more loan and what more interest each way gives
 * against one EMI, each a signed bare figure under its own head, the scale said once there ("₹ lakh"),
 * never "more", "loan" or "lakh" on every row. The officer's paper asks for whole rupees, as its other columns print. One EMI's own row reads nought: it is what the others are set against.
 */
export function costColumns(rows: WayRow[], rupees = false): { heads: [Column, Column]; cells: (r: WayRow) => [Cell, Cell] } {
  const most = Math.max(0, ...rows.flatMap((r) => (r.vs ? [Math.abs(r.vs.loan), Math.abs(r.vs.interest)] : []))), s = scaleOf(rupees ? 0 : most);
  const per = s.unit === 'rupee' ? 1 : s.unit === 'lakh' ? 1e5 : 1e7, places = s.unit === 'rupee' ? 0 : s.places;
  const sub = s.unit === 'rupee' ? '₹' : `₹ ${s.unit}`;
  const signed = (n: number): Cell => {
    const t = figureIn(Math.abs(n), s), zero = +t.replace(/,/g, '') === 0;
    return { text: `${zero ? '' : n > 0 ? '+' : '−'}${t}`, figure: { value: zero ? 0 : +(n / per).toFixed(places), kind: 'amount', decimals: places } };
  };
  return { heads: rupees ? [{ label: 'Change in loan' }, { label: 'Change in interest' }] : [{ label: 'Change in loan', sub }, { label: 'Change in interest', sub }],
    cells: (r) => (r.vs ? [signed(r.vs.loan), signed(r.vs.interest)] : r.id === 'emi' ? [signed(0), signed(0)] : [{ text: '' }, { text: '' }]) };
}

/** D's one line: the ways another way beats on both, named. */
export function mapLine(rows: WayRow[]): string {
  // Only the rows here: the paper leaves out the tiers at a loan's end unless picked (EL-13).
  const here = (r: WayRow) => r.beaten.filter((k) => rows.some((o) => o.key === k));
  const beaten = rows.filter((r) => here(r).length);
  if (!beaten.length) return 'No option gives both a larger loan and less interest than another.';
  // Two ways over different periods say each one's, or the comparison misleads.
  const over = new Set(beaten.flatMap((r) => [r, rows.find((o) => o.key === here(r)[0])!]).map((r) => r.way.months)).size > 1;
  const named = (r: WayRow) => `${rowName(r)}${over ? ` over ${span(r.way.months)}` : ''}`, by = (r: WayRow) => named(rows.find((o) => o.key === here(r)[0])!);
  const groups = new Map<string, string[]>();
  for (const r of beaten) groups.set(by(r), [...(groups.get(by(r)) ?? []), named(r)]);
  const and = (xs: string[]) => (xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  return [...groups].map(([b, xs]) => `${b} gives a larger loan for less interest than ${and(xs)}`).join('; ') + '.';
}


/** The loan wanted in tiers (UX-22.10): the schedule's presets in the eligibility's words. */
export const AIM_WORDS: Record<'firstLow' | 'leastInterest', { label: string; hint: string }> = {
  firstLow: { label: 'Lowest first EMI', hint: 'The later EMIs are the highest your income allows' },
  leastInterest: { label: 'Least interest', hint: 'The earlier EMIs are the highest your income allows, so the loan is repaid sooner' },
};
/** "₹x less interest than one EMI", from the engine's difference. */
export const vsEmiWords = (d: number, months: number) => (Math.abs(d) < 1 ? 'The same interest as one EMI' : `${rs(Math.abs(d))} ${d < 0 ? 'less' : 'more'} interest than one EMI over ${span(months)}`);

/** A running loan in one line: its EMI, what is left of it and what closing it takes. `t` reads an answer as it is shown;
 * `soon`, its EMI is left out of the case for ending within 12 months. The paper has its own words for the same facts. */
export function loanFacts(i: EligInput, k: number, t: (id: Question['id']) => string | undefined, soon?: boolean, paper?: boolean): string {
  const l = i.loans?.[k]; if (!l) return '';
  const say = (id: Question['id'], f: (s: string) => string) => { const s = t(id); return s ? [f(s)] : []; }, borrowed = (s: string) => (paper ? `sanctioned ${s}` : `${s} borrowed`);
  return [
    ...(l.emi ? [paper ? `EMI ${rs(l.emi)} per month` : `${rs(l.emi)}/mo`] : []),
    ...(l.sharePct !== undefined && l.sharePct < 100 ? [`${paper ? 'applicant’s share' : 'your share'} ${l.sharePct}%`] : []),
    ...(l.pays === 'part' ? say('loanPart', (s) => `${paper ? 'borne by the applicants' : 'you pay'} ${s}`) : []),
    ...(i.applicants.length > 1 && !i.simple ? say('loanWho', (s) => `paid by ${s}`) : []),
    ...say('loanEnds', (s) => `last EMI ${s}`),
    ...say('loanBalance', (s) => (paper ? `outstanding ${s}` : `${s} outstanding`)), ...say('loanAmount', borrowed), ...say('loanOpened', (s) => `opened ${s}`),
    ...(l.inBooks ? ['interest charged in the books'] : []),
    ...(soon ? [paper ? 'EMI excluded, 12 or fewer instalments remaining' : 'not counted, 12 or fewer EMIs left'] : []),
  ].join(', ');
}
