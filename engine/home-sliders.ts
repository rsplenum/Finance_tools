/**
 * The home loan sliders (SLIDE1, Rahul 18-12-2026): an in-hand salary, a tenure, a rate, a FOIR, other EMIs, the
 * property's value and the down payment, with the date of birth typed, give the loan, its EMI, the down payment it
 * leaves and the total interest. The loan is the least of three:
 *   what the salary allows (`sliderAnswer`, worked two ways there),
 *   what RBI lets a bank lend on the property's value (`rbiCeiling`, `eligibility.json` `rbiLtv`),
 *   the property's value less the down payment.
 * The tenure runs to the home loan's longest (30 years) whatever the age: the date of birth gives the age at the last EMI
 * and says when it passes 60, the usual retirement age for a salaried borrower (`defaults.json` `answerRetire`; Rahul,
 * 18-12-2026: "it's 60 usually", then "make this not mandatory, different banks have different guidelines", D-POL-79).
 * Total interest is worked two ways: the EMI (unrounded) times the months less the loan, and
 * the interest of each month of the balance run month by month; withheld when they differ by a rupee or more.
 * Pure, no DOM; every figure the page shows is one of these.
 */
import { RBI_LTV, ROUND_TO, TAKE_HOME, loanRule, rbiCeiling, type EligInput } from './eligibility';
import { ANSWER_RETIRE, salaryFacts } from './answer-home';
import { annuityFactor } from './loan';
import { salaryAt, sliderAnswer } from './answer-sliders';
import { ageYM, emi, leastWhole } from './util';

export const EXIT_AGE: number = ANSWER_RETIRE.value as number;
export const HOME_MAX_YEARS: number = loanRule('home').maxYears ?? 30;

/** Months from this month to the month of the birthday at the exit age, as whole years, within the home loan's longest;
 * undefined for a date of birth that is not a past date, or with less than a year left to the exit age. */
export function maxYearsFor(dob: string, today: string): number | undefined {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob), t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
  if (!d || !t || dob >= today) return undefined;
  const months = (Number(d[1]) + EXIT_AGE - Number(t[1])) * 12 + (Number(d[2]) - Number(t[2]));
  if (months < 12) return undefined;
  return Math.min(HOME_MAX_YEARS, Math.floor(months / 12));
}

/** The age in whole years at the last EMI of a loan of `years` drawn this month, its first EMI next month: the age in
 * months today plus the tenure's months, in whole years. Route two: the age on the date the tenure's months after today,
 * its day kept within that month. Undefined when the two differ or the date of birth is not a past date. */
export function ageAtEnd(dob: string, today: string, years: number): number | undefined {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob), t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
  if (!d || !t || dob >= today || !(years > 0)) return undefined;
  const n = Math.round(years * 12);
  const now = ageYM(dob, today), one = Math.floor((now.y * 12 + now.m + n) / 12);
  const m = Number(t[2]) - 1 + n, y = Number(t[1]) + Math.floor(m / 12), mo = (m % 12) + 1;
  const day = Math.min(Number(t[3]), new Date(Date.UTC(y, mo, 0)).getUTCDate());
  const two = ageOn(dob, `${y}-${String(mo).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  return one === two ? one : undefined;
}

/** The age in whole years on `today`. */
export function ageOn(dob: string, today: string): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || !/^\d{4}-\d{2}-\d{2}$/.test(today) || dob >= today) return undefined;
  return ageYM(dob, today).y;
}

export interface HomeSliderIn { monthly: number; years: number; ratePct: number; foirPct: number; otherEmi: number; value: number; down: number }
export type Sets = 'salary' | 'rbi' | 'down' | 'none';
export interface HomeSliderOut {
  /** The loan, to the thousand below, its EMI to the rupee above, over `months`; 0 when nothing is to be borrowed. */
  loan: number; emi: number; months: number;
  /** Which of the three set the loan: the salary, RBI's ceiling, or the down payment as typed ('none': no loan). */
  sets: Sets;
  /** Each of the three limits. */
  bySalary: number; byRbi: number; rbiPct: number; byDown: number;
  /** The down payment the loan leaves: the value less the loan; at least the one typed. */
  downNeeded: number;
  /** How much more cash than the down payment typed the loan leaves to find: `downNeeded` less `down`, never below nil. */
  short: number;
  /** The interest over the tenure, to the rupee. */
  interest: number;
}

/** Route two of the interest: the balance run month by month at the exact EMI, each month's interest added. */
function interestByMonths(loan: number, ratePct: number, n: number, pay: number): number {
  const r = ratePct / 1200;
  let b = loan, sum = 0;
  for (let k = 0; k < n; k++) { const i = b * r; sum += i; b = b + i - pay; }
  return Math.abs(b) < 1e-6 * Math.max(1, loan) ? sum : NaN;
}

/** The sliders' answer; undefined for a case out of range or when two routes disagree. */
export function homeSliderAnswer(x: HomeSliderIn): HomeSliderOut | undefined {
  const { monthly, years, ratePct, foirPct, otherEmi, value, down } = x;
  if (![value, down].every(Number.isFinite) || !(value > 0) || down < 0) return undefined;
  const s = sliderAnswer({ monthly, retireAge: EXIT_AGE, years, ratePct, foirPct, otherEmi });
  if (!s) return undefined;
  const rbi = rbiCeiling(value), byDown = Math.max(0, Math.floor((value - down) / ROUND_TO + 1e-9) * ROUND_TO);
  const loan = Math.min(s.loan, rbi.amount, byDown);
  const sets: Sets = loan <= 0 ? 'none' : loan === s.loan ? 'salary' : loan === rbi.amount ? 'rbi' : 'down';
  const months = s.months;
  if (loan <= 0) return { loan: 0, emi: 0, months, sets, bySalary: s.loan, byRbi: rbi.amount, rbiPct: rbi.pct, byDown, downNeeded: value, short: Math.max(0, value - down), interest: 0 };
  const exact = loan / annuityFactor(ratePct / 1200, months);
  const one = exact * months - loan, two = interestByMonths(loan, ratePct, months, exact);
  if (!Number.isFinite(two) || Math.abs(one - two) >= 1) return undefined;
  return { loan, emi: emi(loan, ratePct, months), months, sets, bySalary: s.loan, byRbi: rbi.amount, rbiPct: rbi.pct, byDown, downNeeded: value - loan, short: Math.max(0, value - loan - down), interest: Math.round(one) };
}

/** Why the sliders show no loan (HLP2, Rahul's video): no property value ('home'), the cash covering the value less a
 * thousand ('cash'), or other EMIs taking the whole FOIR share of the salary ('emis'). Cash is asked first: with the
 * home paid for, no loan is needed whatever the salary. Undefined while a loan shows, or the answer is withheld. */
export type NoLoan = 'home' | 'cash' | 'emis';
export function whyNoLoan(x: HomeSliderIn, a = homeSliderAnswer(x)): NoLoan | undefined {
  if (!(x.value > 0)) return 'home';
  if (!a || a.loan > 0) return undefined;
  if (a.byDown <= 0) return 'cash';
  if (a.bySalary <= 0) return 'emis';
  return undefined;
}

/** The wall each slider moves: A to E the salary's, G the cash's; F (the value) moves RBI's and the cash's together. */
export type Wall = Exclude<Sets, 'none'>;
const WALL: Partial<Record<keyof HomeSliderIn, Wall>> = { monthly: 'salary', years: 'salary', ratePct: 'salary', foirPct: 'salary', otherEmi: 'salary', down: 'down' };
const wallOf = (a: HomeSliderOut, w: Wall) => (w === 'salary' ? a.bySalary : w === 'rbi' ? a.byRbi : a.byDown);
/** The wall holding the loan: the one that set it, or with no loan the one at nil. */
export function bindingWall(x: HomeSliderIn, a: HomeSliderOut): Wall | undefined {
  if (a.sets !== 'none') return a.sets;
  const why = whyNoLoan(x, a);
  return why === 'cash' ? 'down' : why === 'emis' ? 'salary' : undefined;
}

/** What one slider's move did since the drag began (HLP2): the change in the loan, the EMI and the interest, each the
 * difference of two of `homeSliderAnswer`'s figures; `held`, when the loan stayed put because another wall holds it,
 * names that wall, and `own` says which way the slider's own wall moved (1 up, -1 down, 0 not at all). Undefined when
 * either answer is withheld. */
export interface MoveEffect { loan: number; emi: number; interest: number; held?: Wall; own: -1 | 0 | 1; rbiPct: number }
export function moveEffect(from: HomeSliderIn, to: HomeSliderIn, k: keyof HomeSliderIn): MoveEffect | undefined {
  const a = homeSliderAnswer(from), b = homeSliderAnswer(to);
  if (!a || !b) return undefined;
  const loan = b.loan - a.loan, emi = b.emi - a.emi, interest = b.interest - a.interest;
  const mine = WALL[k], bind = bindingWall(to, b);
  const ownMove = mine ? Math.sign(wallOf(b, mine) - wallOf(a, mine)) : Math.sign(Math.min(b.byRbi, b.byDown) - Math.min(a.byRbi, a.byDown));
  const free = mine ? bind === mine : bind === 'rbi' || bind === 'down';
  const held = loan === 0 && bind && !free ? bind : undefined;
  return { loan, emi, interest, held, own: ownMove as -1 | 0 | 1, rbiPct: b.rbiPct };
}

/** The down payment when the property value moves to `value`: kept as it is while it stays below the value; once the
 * value drops to it or under, the same share of the new value, to the thousand below, so a lowered value never leaves
 * the whole price as cash and no loan (Rahul's video, 18-12-2026). */
export function downAfterValue(down: number, from: number, value: number): number {
  if (down < value || !(from > 0)) return Math.min(down, value);
  const share = Math.min(down, from) / from;
  return share >= 1 ? value : Math.floor((value * share) / ROUND_TO + 1e-9) * ROUND_TO;
}

/** The least home, to the thousand, whose RBI ceiling lends the whole loan: for a preset that names a loan or a salary
 * and no home. Route one: each band's share solved for the value; route two: halving on `rbiCeiling`. */
export function leastHome(loan: number): number | undefined {
  if (!(loan > 0)) return undefined;
  const two = leastWhole(0, Math.ceil((loan * 2) / ROUND_TO), (k) => rbiCeiling(k * ROUND_TO).amount >= loan) * ROUND_TO;
  const one = Math.min(...RBI_LTV.bands.map(({ pct: p }) => p).map((p) => Math.ceil((loan * 100) / p / ROUND_TO - 1e-9) * ROUND_TO).filter((v) => rbiCeiling(v).amount >= loan));
  return one === two ? two : undefined;
}

/** What a page's address leaves to the stated assumptions: the rate, the FOIR, the tenure and no other EMI. */
export type Base = Omit<HomeSliderIn, 'monthly' | 'value' | 'down'>;

/**
 * Where the sliders start for a page's one fact (the Swiss army knife: one set of sliders, preset from each address):
 *   a salary: the loan it allows, on the least home RBI lends it all on, the rest as down payment;
 *   a loan: the least salary that carries it (`salaryAt`), on the least home that lends it all;
 *   a home's value: RBI's ceiling as the loan, the rest as down payment, the least salary that carries it.
 * Each start is run back through `homeSliderAnswer`, which must give back the page's fact; undefined when it does not.
 */
export function presetFrom(fact: { salary: number } | { loan: number } | { home: number }, b: Base): HomeSliderIn | undefined {
  const months = Math.round(b.years * 12);
  let x: HomeSliderIn | undefined;
  if ('salary' in fact) {
    const loan = sliderAnswer({ ...b, monthly: fact.salary, retireAge: EXIT_AGE })?.loan, value = loan ? leastHome(loan) : undefined;
    if (loan && value) x = { ...b, monthly: fact.salary, value, down: value - loan };
  } else {
    const value = 'loan' in fact ? leastHome(fact.loan) : fact.home, loan = 'loan' in fact ? fact.loan : value ? rbiCeiling(value).amount : 0;
    const monthly = value && loan ? salaryAt(loan, b.foirPct, b.ratePct, months, b.otherEmi) : undefined;
    if (value && monthly) x = { ...b, monthly, value, down: value - loan };
  }
  if (!x) return undefined;
  const a = homeSliderAnswer(x), want = 'salary' in fact ? a?.bySalary : 'loan' in fact ? fact.loan : a?.byRbi;
  return a && a.loan === want && a.downNeeded === x.down ? x : undefined;
}

/** The sliders in a link's query, so the eligibility check opens with them: the seven figures, and the date of birth when
 * typed ('YYYY-MM-DD'). */
const LINK: [keyof HomeSliderIn, string][] = [['monthly', 'salary'], ['years', 'years'], ['ratePct', 'rate'], ['foirPct', 'foir'], ['otherEmi', 'emis'], ['value', 'home'], ['down', 'down']];
export function linkOf(x: HomeSliderIn, dob?: string): string {
  const q = new URLSearchParams();
  for (const [k, n] of LINK) q.set(n, String(x[k]));
  if (dob) q.set('dob', dob);
  return q.toString();
}
/** The sliders read back from a link's query; undefined when a figure is missing, not a number, or out of the sliders'
 * range, or the date is not 'YYYY-MM-DD'. */
export function fromLink(search: string): { x: HomeSliderIn; dob?: string } | undefined {
  const q = new URLSearchParams(search), x = {} as HomeSliderIn;
  for (const [k, n] of LINK) {
    const t = q.get(n), v = Number(t);
    if (t === null || t.trim() === '' || !Number.isFinite(v) || v < 0) return undefined;
    x[k] = v;
  }
  const dob = q.get('dob') ?? undefined;
  if (dob !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return undefined;
  return homeSliderAnswer(x) ? { x, dob } : undefined;
}

/** A page address's one fact: a salary, a loan or a home's value (`?salary=`, `?loan=`, `?home=`). */
export type Fact = { salary: number } | { loan: number } | { home: number };
const FACTS = ['salary', 'loan', 'home'] as const;

/**
 * The home loan calculator's address read back (Rahul, 18-12-2026: one calculator for every search, the PDF's method):
 * the seven figures of a shared link (`fromLink`) first; else one fact, `?salary=`, `?loan=` or `?home=`, preset on the
 * stated base (`presetFrom`), so a quick answer's row and a searcher's link open the sliders at that case. Undefined for
 * anything else, and the page keeps its first example.
 */
export function startFrom(search: string, b: Base): { x: HomeSliderIn; dob?: string; fact?: Fact } | undefined {
  const full = fromLink(search);
  if (full) return full;
  const q = new URLSearchParams(search);
  for (const k of FACTS) {
    const t = q.get(k), v = Number(t);
    if (t === null || t.trim() === '' || !Number.isFinite(v) || !(v > 0)) continue;
    const fact = { [k]: v } as Fact, x = presetFrom(fact, b);
    return x ? { x, fact } : undefined;
  }
  return undefined;
}

/** A quick answer's address on the calculator's page: its one fact. */
export const factLink = (fact: Fact): string => {
  const [k, v] = Object.entries(fact)[0];
  return `?${k}=${v}`;
};

/** One row of a quick answer table: the sliders' start for the fact and their answer there; undefined when the start
 * does not give back its own fact (`presetFrom`) or the answer's two routes disagree. */
export function quickRow(fact: Fact, b: Base): { x: HomeSliderIn; a: HomeSliderOut } | undefined {
  const x = presetFrom(fact, b), a = x ? homeSliderAnswer(x) : undefined;
  return x && a ? { x, a } : undefined;
}

/**
 * The sliders' figures as the eligibility walk's answers (SLIDE2, Rahul 18-12-2026: "the segue to loan eligibility should
 * have the relevant data already filled in"), laid over what the walk holds (the page's facts, or what the reader typed
 * there; a case for another loan starts from a salaried home loan's facts): the in-hand salary, the date of birth, the
 * EMIs paid now, the rate, the tenure, the take-home the FOIR leaves, the home's value and the loan wanted. Two are left
 * blank when they say no more than the walk's own rule: the tenure at 30 years or at the years to 60 (the walk takes the
 * longest its own retirement age allows; a tenure past 60 goes in, and the walk says what its retirement age allows), and the take-home when the FOIR is the take-home rule's (40% kept up to ₹15 lakh a year). Undefined when the
 * sliders give no figure.
 */
export function walkFrom(x: HomeSliderIn, dob: string | undefined, today: string, held?: Omit<EligInput, 'today'>): Omit<EligInput, 'today'> | undefined {
  const a = homeSliderAnswer(x);
  if (!a) return undefined;
  const I = structuredClone(held && held.loan === 'home' && held.applicants.length ? held : salaryFacts(x.monthly));
  const p = I.applicants[0];
  const pay = p.incomes.find((l) => l.kind === 'salary');
  if (pay) pay.amount = x.monthly;
  else p.incomes.unshift({ kind: 'salary', verifiable: true, continuous: true, amount: x.monthly });
  if (dob) { p.dob = dob; delete p.age; }
  // The EMIs paid now: the first applicant's loans kept while their EMIs add up to the slider's, else one loan of it.
  const mine = (I.loans ?? []).filter((l) => (l.who ?? 1) === 1), rest = (I.loans ?? []).filter((l) => (l.who ?? 1) !== 1);
  const sum = mine.reduce((t, l) => t + (l.emi ?? 0), 0);
  delete I.anyRunning; delete I.running;
  if (x.otherEmi > 0) { delete p.noLoans; I.loans = sum === x.otherEmi ? [...mine, ...rest] : [{ who: 1, emi: x.otherEmi }, ...rest]; }
  else { p.noLoans = true; if (rest.length) I.loans = rest; else delete I.loans; }
  I.ratePct = x.ratePct;
  const cap = dob ? maxYearsFor(dob, today) : undefined;
  if (x.years < HOME_MAX_YEARS && x.years !== cap) I.years = x.years; else delete I.years;
  const rule = x.monthly * 12 <= TAKE_HOME.upToYear && x.foirPct === 100 - TAKE_HOME.pct;
  if (rule) delete I.takeHome; else I.takeHome = Math.round((x.monthly * (100 - x.foirPct)) / 100);
  I.asset = { ...I.asset, value: x.value };
  if (a.loan > 0) I.wanted = a.loan; else delete I.wanted;
  // The cash in hand (G) is the walk's own money for the purchase. None on the slider is left for the walk to ask.
  if (x.down > 0) I.own = x.down; else delete I.own;
  return I;
}
