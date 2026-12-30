/**
 * ELIG2's twin (rule 15, Rahul 28-11-2026): the eligibility worked a second time, from Rahul's norms alone, never from
 * the engine. It reads every norm from engine/data/eligibility.json, engine/data/defaults.json and the rounding from
 * engine/data/schedule.json, and imports nothing else of the engine's. The method of the Python model it replaced
 * (Rahul, 28-11-2026), in exact numbers: money in whole paise (BigInt), the room a month as an exact fraction, values
 * today in fixed point at 40 digits.
 *
 *   The room, month by month: the income counted, less what the applicants keep, less the running EMIs still running.
 *   The largest loan of each way, by summing each month's value today: one EMI at the least room of every tenure; tiers
 *   by trying every cut into one to four; equal principal checked instalment by instalment; step-up and step-down with
 *   the EMI of each repayment year; a balloon and interest only by running the loan month by month.
 *   Then the lender's own rules, in Rahul's words: the loan rounded down to the round-to (₹1,000); the EMI rounded up to
 *   the rupee (equal principal: the principal is the loan ÷ the instalments, rounded up); each month's interest rounded
 *   to the rupee; the last instalment pays the balance; and the loan lowered by the round-to until every instalment fits
 *   its month's room.
 *
 * The sweep: the 120 fixed cases the Python model ran, from the Mersenne Twister of Python's random module seeded
 * 20261128, made again here call by call, so the engine is held to the twin on every one in CI with no saved answers.
 *
 * Where the norms are silent the twin says what it chose: on a tie the longer tenure (the same loan for a smaller EMI);
 * tiers held to the asset's limit, or to the interest paid till possession, scaled down as much as the loan; a month with nothing to pay (interest added till
 * possession) asks nothing of the room; the no-cost EMI's statement to the paisa, as a card's statement shows it.
 */
import ELIG from '../engine/data/eligibility.json';
import DEFAULTS from '../engine/data/defaults.json';
import SCHEDULE from '../engine/data/schedule.json';
import TAX from '../engine/data/tax.json';

// ---- Exact numbers: fractions of BigInts, and fixed point at 40 digits for values today ----
export interface Q { n: bigint; d: bigint }
function gcd(a: bigint, b: bigint): bigint {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  while (b) { const t = a % b; a = b; b = t; }
  return a;
}
export function rat(n: bigint | number, d: bigint | number = 1n): Q {
  let N = BigInt(n), D = BigInt(d);
  if (D === 0n) throw new Error('twin: a division by nought');
  if (D < 0n) { N = -N; D = -D; }
  const g = gcd(N, D);
  return g > 1n ? { n: N / g, d: D / g } : { n: N, d: D };
}
const ZERO = rat(0), ONE = rat(1);
const add = (a: Q, b: Q): Q => (a.d === b.d ? rat(a.n + b.n, a.d) : rat(a.n * b.d + b.n * a.d, a.d * b.d));
const sub = (a: Q, b: Q): Q => add(a, { n: -b.n, d: b.d });
const mul = (a: Q, b: Q): Q => rat(a.n * b.n, a.d * b.d);
const div = (a: Q, b: Q): Q => rat(a.n * b.d, a.d * b.n);
const cmp = (a: Q, b: Q) => { const x = a.n * b.d, y = b.n * a.d; return x < y ? -1 : x > y ? 1 : 0; };
const minQ = (a: Q, b: Q) => (cmp(a, b) <= 0 ? a : b);
const maxQ = (a: Q, b: Q) => (cmp(a, b) >= 0 ? a : b);
const same = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
/** a ÷ b rounded down (b > 0). */
function floorDiv(a: bigint, b: bigint): bigint {
  const q = a / b;
  return a % b !== 0n && a < 0n ? q - 1n : q;
}
const ceilDiv = (a: bigint, b: bigint) => -floorDiv(-a, b);
export const floorQ = (a: Q) => floorDiv(a.n, a.d);
export const ceilQ = (a: Q) => ceilDiv(a.n, a.d);
/** To the nearest whole, a half up (schedule.json: 'nearest'). */
export const nearestQ = (a: Q) => floorDiv(2n * a.n + a.d, 2n * a.d);
export const qToNumber = (a: Q) => Number(a.n * 10n ** 12n / a.d) / 1e12;

/** A number typed (or read from the JSON) as the exact decimal it shows, at once. */
export function num(x: number): Q {
  const m = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(x));
  if (!m) throw new Error(`twin: not a number: ${x}`);
  const frac = m[3] ?? '', e = Number(m[4] ?? 0);
  let N = BigInt(m[2] + frac) * (m[1] ? -1n : 1n), D = 10n ** BigInt(frac.length);
  if (e > 0) N *= 10n ** BigInt(e);
  if (e < 0) D *= 10n ** BigInt(-e);
  return rat(N, D);
}
const pct = (x: number) => div(num(x), rat(100));

/** Fixed point: a value × 10⁴⁰. */
export const S = 10n ** 40n;
const fx = (a: Q) => floorDiv(a.n * S, a.d);
const fm = (a: bigint, b: bigint) => floorDiv(a * b, S);
const fd = (a: bigint, b: bigint) => floorDiv(a * S, b);
const fpow = (a: bigint, n: number) => { let r = S, b = a; for (let k = n; k > 0; k >>= 1) { if (k & 1) r = fm(r, b); b = fm(b, b); } return r; };
export const fixedToNumber = (f: bigint) => Number(f / 10n ** 26n) / 1e14;
/** Paise as rupees, for a message. */
export const rupees = (p: bigint) => Number(p) / 100;

// ---- Rahul's norms, read from the data files and never typed again ----
interface Norms {
  counted: { verifiablePct: number; cashPct: number };
  futureRent: { yieldPct: number; countedPct: number };
  salary: { variablePct: number; bonusPct: number; bonusYears: number };
  runningLoans: { soonMonths: number };
  profit: { kinds: string[]; presumptive: { kinds: string[] } };
  streams: { tickless: string[] };
  itr: { kinds: string[]; untaxed: string[] };
  takeHome: { upToYear: number; pct: number; aboveMonth: number };
  exit: { self: { age: number } };
  tiers: { most: number; mainFromPct: number; endsFromPct: number };
  oldPension: { sharePct: number };
  commutation: { largestPct: number; restoreYears: number; factors: Record<string, number> };
  pensionTax: { borrower: string };
  rentTax: { borrower: string; houseDeductionPct: number };
  incomes: { id: string; period: 'month' | 'year' | 'value'; counts: 'full' | 'rent' | 'future' | 'lease' | 'none' | 'afterRetire'; exit: 'retire' | 'self' | 'none' }[];
  loans: { id: string; maxYears?: number; pension?: boolean; cost?: 'purpose' | 'value' | 'price'; forWhom?: boolean; lease?: boolean; ways: string[] }[];
  purposes: { id: string; cost: 'value' | 'plot-build'; build?: string; ltv?: boolean }[];
  profiles: { id: string; main: string; own: string[] }[];
  common: string[];
  rbiLtv: { bands: { upTo?: number; pct: number }[] };
  noCost: { gstPct: number };
  ways: { id: string; asks: string | null }[];
  round: { to: number };
}
const N = ELIG as unknown as Norms;
const ASSUMED = (DEFAULTS as unknown as { assumptions: { id: string; value: unknown }[] }).assumptions;
const ROUNDING = (SCHEDULE as unknown as { rounding: { interest: string; instalment: string } }).rounding;
if (ROUNDING.interest !== 'nearest' || ROUNDING.instalment !== 'up') throw new Error('twin: the rounding in schedule.json changed: work the twin again');
const LRD_SHARE = ASSUMED.find((a) => a.id === 'lrdShare')?.value as number;
const RETIRE_SHARE = ASSUMED.find((a) => a.id === 'retireShare')?.value as number;
const PROFIT_YEAR = ASSUMED.find((a) => a.id === 'profitYear')?.value as number | null | undefined;
const loanOf = (id?: string) => N.loans.find((l) => l.id === id);
const purposeOf = (id?: string) => N.purposes.find((p) => p.id === id);
const incomeOf = (id: string) => N.incomes.find((x) => x.id === id);
const isProfit = (kind: string) => N.profit.kinds.includes(kind);
/** Section 44AD (ELIG10): a profit with no depreciation and no running loan's interest added back. */
const isDeemed = (kind: string) => N.profit.presumptive.kinds.includes(kind);
/** ELIG23 point 4 (Rahul, 18-12-2026): the ticks are optional and gate nothing, so every stream counts as ticked. */
const ticked = (_l: TwinIncome): boolean | undefined => true;
/** Interest earned less interest paid, a year; undefined while the interest paid is not given. */
const netOf = (l: TwinIncome): Q | undefined => (ok(l.amount) && ok(l.paid) && l.paid >= 0 ? maxQ(ZERO, sub(num(l.amount), num(l.paid))) : undefined);
const ROUND_TO = BigInt(N.round.to) * 100n; // paise
export const WAY_IDS = N.ways.map((w) => w.id);

// ---- The facts, as the eligibility page asks them (the shape of EligInput) ----
export interface TwinIncome {
  kind: string; amount?: number; taxes?: number; deductions?: number; hasVariable?: boolean; variable?: number;
  hasBonus?: boolean; bonus?: { all3?: boolean; amount?: number }; depreciation?: number; all3?: boolean;
  prior?: TwinYear; prior2?: TwinYear; basis?: 'latest' | 'avg2' | 'avg3';
  commute?: boolean; commutePct?: number;
  /** EL-21: a salary's deductions hold the income tax (blank: they do); a rent's maintenance a year. */
  taxIn?: boolean; upkeep?: number;
  /** A guaranteed pension (03-12-2026): given as the pension a month or as the basic pay + DA; its tax rate when typed. */
  pensionBy?: 'pension' | 'pay'; pensionTaxPct?: number;
  /** ELIG10 (UX-20.16 to 18): the two ticks, the age the stream lasts to, and the interest paid beside the interest earned. */
  verifiable?: boolean; continuous?: boolean; exitAge?: number; paid?: number;
  /** EL-28 point 2: the home's future rent as typed a month, in place of the value's yield. */
  rentMonth?: number;
}
export interface TwinApplicant { profile?: string; dob?: string; age?: number; retireAge?: number; exitAge?: number; incomes: TwinIncome[]; itr?: TwinItr; itrPrior?: TwinItr; itrPrior2?: TwinItr; plInterest?: number }
/** A year's ITR: its tax and gross total income (ELIG6c); D-POL-63: each year's is the applicant's, never an income's. */
export interface TwinItr { tax?: number; total?: number }
interface TwinItrs extends TwinItr { prior?: TwinItr; prior2?: TwinItr }
export interface TwinRunning { emi?: number; ends?: string; pays?: 'all' | 'part'; part?: number; sharePct?: number; who?: number; inBooks?: boolean; amount?: number; balance?: number; opened?: string; left?: number; closed?: boolean }
export interface TwinInput {
  loan: string; purpose?: string; forWhom?: string; today?: string; joint?: boolean; applicants: TwinApplicant[];
  /** The borrower's own take-home a month (D-POL-55; every loan but LRD since EL-28 point 3); blank, the rule's. */
  takeHome?: number;
  foirShift?: number;
  asset?: { value?: number; plot?: number; marginPct?: number };
  lease?: { rent?: number; taxes?: number; monthsLeft?: number; sharePct?: number };
  noCost?: { price?: number; months?: number; card?: boolean; fee?: number };
  anyRunning?: boolean; loans?: TwinRunning[]; profitYear?: number; running?: number; ends?: { emi?: number; monthsLeft?: number }[];
  letting?: boolean; letValue?: number; letRent?: number; home?: string; build?: { months?: number; ready?: string; moratorium?: boolean; interest?: 'paid' | 'added' };
  /** The borrower's pick (EL-13): one EMI, a count of tiers, or the tiers at a running loan's end. */
  repay?: number | 'ends';
  ratePct?: number; years?: number; wanted?: number; stepPct?: number; downPct?: number; balloonPct?: number; lump?: number;
  retirePct?: number; benefits?: number;
}

export interface TwinWay {
  id: string; largest: bigint; months: number; instalments: number; first: bigint; last: bigint; interest: bigint;
  /** Values today, fixed point (rupees × 10⁴⁰): what the room carries, held to the asset's limit, and not. */
  worth: bigint; roomWorth: bigint; capped: boolean; lowered: number;
  tiers?: { from: number; to: number; room: Q; instalment?: bigint }[]; balloon?: bigint; lump?: bigint;
}
export interface TwinLoan { k: number; who: number; counted?: Q; left?: number; ratePct?: bigint; interest?: bigint; added?: bigint }
export interface TwinRoom { from: number; to: number; income: Q; keep: Q; running: Q; room: Q }
export interface TwinNoCost {
  price: bigint; months: number; emi: bigint; loan?: bigint; discount?: bigint; interest?: bigint; card?: boolean; gst?: bigint; fee?: bigint; cost?: bigint;
  ratePct?: bigint; rows?: { k: number; opening: bigint; interest: bigint; principal: bigint; paid: bigint; gst: bigint }[];
}
export interface TwinResult {
  hold: number; horizon?: number; rooms: TwinRoom[]; ways: Record<string, TwinWay>; loans?: TwinLoan[];
  cap?: { amount: bigint; sets: 'margin' | 'rbi' }; main?: string; more?: bigint; morePct?: Q; ends?: { more: bigint; recommended: boolean }; limit?: 'property' | 'income';
  noCost?: TwinNoCost; why?: string;
  /** One EMI and each count of tiers that carries more than the count before it (EL-13); the pick led with. */
  counts?: { count: number; way: TwinWay }[]; chosen?: boolean;
}

const ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** 'YYYY-MM' or 'YYYY-MM-DD' as months from year 0. */
function monthOf(s?: string): number | undefined {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s ?? '');
  if (!m || +m[2] < 1 || +m[2] > 12) return undefined;
  return +m[1] * 12 + +m[2] - 1;
}

// ---- A running loan in the payer's books: last year's interest, its balance run back a month at a time ----
/** The monthly rate at which n EMIs of E repay P: halving on what n EMIs leave of P, in fixed point to the last digit. */
function rateOf(P: Q, E: Q, n: number): bigint | undefined {
  if (cmp(mul(E, rat(n)), P) <= 0) return undefined;
  const Pf = fx(P), Ef = fx(E);
  const left = (r: bigint) => { const g = fpow(S + r, n); return fm(Pf, g) - fm(Ef, fd(g - S, r)); };
  let lo = 0n, hi = S;
  while (hi - lo > 1n) { const mid = (lo + hi) / 2n; if (left(mid) > 0n) hi = mid; else lo = mid; }
  return lo;
}
/** Rahul's runningInterest norms: the first EMI the month after the loan opened, the balance today after this month's EMI;
 * last year's interest, the interest of the EMIs that fell from April to March, from the balance before each. */
function lastYearInterest(l: TwinRunning, today: string | undefined, fyEnd: number): { rate: bigint; interest: bigint } | undefined {
  const O = monthOf(l.opened), Nn = monthOf(l.ends), T = monthOf(today);
  if (O === undefined || Nn === undefined || T === undefined || !ok(l.emi) || !ok(l.amount) || !ok(l.balance)) return undefined;
  const n = Nn - O, paid = Math.min(n, T - O);
  if (n < 1 || paid < 0 || l.balance < 0 || l.balance > l.amount) return undefined;
  const E = num(l.emi), r = rateOf(num(l.amount), E, n);
  if (r === undefined) return undefined;
  const Ef = fx(E), after: bigint[] = [];
  after[paid] = fx(num(l.balance));
  for (let k = paid; k >= 1; k--) after[k - 1] = fd(after[k] + Ef, S + r);
  const from = (fyEnd - 1) * 12 + 3, to = fyEnd * 12 + 2; // April to March
  let interest = 0n;
  for (let k = 1; k <= paid; k++) if (O + k >= from && O + k <= to) interest += fm(after[k - 1], r);
  return { rate: r, interest };
}
const booksOf = (a: TwinApplicant) => a.profile === 'business' || a.profile === 'professional' || a.incomes.some((l) => isProfit(l.kind) && !isDeemed(l.kind));

// ---- The income counted, line by line ----
interface Line { who: number; kind: string; month: Q; from: number; to?: number; lump?: bigint }

// ---- The pension's tax (ELIG6): an individual's slabs, the rebate and its relief, any surcharge and its relief, the cess ----
interface TwinTaxRule { id: string; slabs: [number, number][]; rebate?: { incomeUpTo: number; max: number }; surcharge: [number, number][]; cess: number }
const TAXED = (TAX as unknown as { borrowers: TwinTaxRule[]; standardDeduction: { amount: number } });
const WHO_TAXED = TAXED.borrowers.find((b) => b.id === N.pensionTax.borrower) as TwinTaxRule;
if (!WHO_TAXED) throw new Error('twin: the pension\'s borrower is not in tax.json');
/** Each slab's rate on the part of x inside it, then the rebate: all of it up to its limit, above it never more than x less the limit. */
function slabbed(x: Q, b: TwinTaxRule): Q {
  let t = ZERO;
  b.slabs.forEach(([from, rate], k) => {
    const top = k + 1 < b.slabs.length ? num(b.slabs[k + 1][0]) : undefined;
    const part = sub(top && cmp(x, top) > 0 ? top : x, num(from));
    if (part.n > 0n) t = add(t, mul(part, pct(rate)));
  });
  if (!b.rebate) return t;
  const lim = num(b.rebate.incomeUpTo);
  return cmp(x, lim) <= 0 ? maxQ(ZERO, sub(t, num(b.rebate.max))) : minQ(t, sub(x, lim));
}
/** The tax a year on a year's income x. */
export function twinTax(x: Q, b: TwinTaxRule = WHO_TAXED): Q {
  if (x.n <= 0n) return ZERO;
  let t = slabbed(x, b);
  for (let j = b.surcharge.length - 1; j >= 0; j--) {
    const at = num(b.surcharge[j][0]);
    if (cmp(x, at) <= 0) continue;
    const below = j > 0 ? pct(b.surcharge[j - 1][1]) : ZERO;
    t = minQ(mul(t, add(ONE, pct(b.surcharge[j][1]))), add(mul(slabbed(at, b), add(ONE, below)), sub(x, at)));
    break;
  }
  return mul(t, add(ONE, pct(b.cess)));
}
/** A pension a month after its tax a month: the year's pension less the standard deduction, taxed, ÷ 12. */
/** Rent let now after its tax (ELIG6b): the tax paid when given, else the tax on the applicant's whole income today shared
 * to the rent by its part, the annual value (the rent less the municipal taxes) less 30%. The whole income: salary, a
 * director's salary and a pension less the standard deduction once; a profit before tax; rent so; the rest in full but
 * exempt and farm income, cash, future rent and the old scheme's pension. */
const RENT_TAXED = TAXED.borrowers.find((b) => b.id === N.rentTax.borrower) as TwinTaxRule;
const rentPart = (year: Q, taxes: number) => mul(maxQ(ZERO, sub(year, num(taxes))), pct(100 - N.rentTax.houseDeductionPct));
function wholeIncome(all: TwinIncome[]): Q {
  let pay = ZERO, rest = ZERO;
  for (const l of all) {
    const rule = incomeOf(l.kind);
    if (!rule || !ok(l.amount) || l.amount <= 0) continue;
    const year = rule.period === 'month' ? mul(num(l.amount), rat(12)) : num(l.amount);
    if (l.kind === 'salary') {
      pay = add(pay, year);
      if (l.hasVariable && ok(l.variable) && l.variable > 0) pay = add(pay, mul(num(l.variable), rat(12)));
      if (l.hasBonus && ok(l.bonus?.amount) && (l.bonus!.amount as number) > 0) pay = add(pay, num(l.bonus!.amount as number));
    } else if (l.kind === 'pension' || l.kind === 'director' || l.kind === 'variable' || l.kind === 'bonus') pay = add(pay, year);
    else if (l.kind === 'interest') rest = add(rest, netOf(l) ?? ZERO);
    else if (isProfit(l.kind)) rest = add(rest, num(l.amount));
    else if (rule.counts === 'rent') rest = add(rest, rentPart(year, (ok(l.taxes) && l.taxes >= 0 ? l.taxes : 0))); // EL-28 point 4: blank is nil
    else if (rule.counts === 'full' && l.kind !== 'exempt' && l.kind !== 'farm') rest = add(rest, year);
  }
  return add(maxQ(ZERO, sub(pay, num(TAXED.standardDeduction.amount))), rest);
}
function rentTaxYear(l: TwinIncome, all: TwinIncome[]): Q {
  const whole = wholeIncome(all);
  return whole.n > 0n ? div(mul(twinTax(whole, RENT_TAXED), rentPart(mul(num(l.amount as number), rat(12)), (ok(l.taxes) && l.taxes >= 0 ? l.taxes : 0))), whole) : ZERO;
}
const afterTax = (monthly: Q) => sub(monthly, div(twinTax(maxQ(ZERO, sub(mul(monthly, rat(12)), num(TAXED.standardDeduction.amount)))), rat(12)));

function exitMonths(a: TwinApplicant, age: number | undefined, today?: string): number | undefined {
  if (!ok(age)) return undefined;
  if (a.dob) { const b = monthOf(a.dob), t = monthOf(today); return b === undefined || t === undefined ? undefined : Math.max(0, b + age * 12 - t); }
  return ok(a.age) ? Math.max(0, (age - a.age) * 12) : undefined;
}

// ---- Incomes from the last ITR (ELIG6c, D-POL-40): each counted only when in each of the last three years, less its share of
// that ITR's tax, the tax × its part ÷ the larger of the gross total income and the parts counted ----
const inItr = (kind: string) => N.itr.kinds.includes(kind);
/** An income's part of the ITR's gross total income a year: a profit before tax, another income a year, exempt and farm nil. */
/** EL-21: a salary a year before its deductions: the gross and the variable pay counted, twelve times, and the bonus counted. */
function salaryYearQ(l: TwinIncome): Q {
  let year = mul(num(l.amount as number), rat(12));
  if (l.hasVariable && ok(l.variable) && l.variable >= 0) year = add(year, mul(mul(num(l.variable), pct(N.salary.variablePct)), rat(12)));
  if (l.hasBonus && l.bonus?.all3 && ok(l.bonus.amount) && l.bonus.amount >= 0) year = add(year, mul(num(l.bonus.amount), pct(N.salary.bonusPct)));
  return year;
}
/** EL-21: an income's own tax a year, as typed. */
function itrPartQ(l: TwinIncome): Q {
  if (l.kind === 'salary') return l.taxIn === false && ok(l.amount) && l.amount > 0 ? salaryYearQ(l) : ZERO;
  const rule = incomeOf(l.kind);
  if (!rule || !ok(l.amount) || l.amount <= 0 || !inItr(l.kind) || N.itr.untaxed.includes(l.kind)) return ZERO;
  if (l.kind === 'interest') return netOf(l) ?? ZERO;
  return isProfit(l.kind) || rule.period === 'year' ? num(l.amount) : mul(num(l.amount), rat(12));
}
/** The share of a year's tax borne by a part, exactly; undefined while the tax, or with a tax the total, is not typed. */
function shareQ(tax: number | undefined, total: number | undefined, part: Q, others: Q): Q | undefined {
  if (part.n <= 0n) return ZERO;
  if (!ok(tax) || tax < 0) return undefined;
  if (tax === 0) return ZERO;
  if (!ok(total) || total <= 0) return undefined;
  return div(mul(num(tax), part), maxQ(num(total), maxQ(others, part)));
}
const counted3 = (all: TwinIncome[]) => all.reduce((s, x) => (ticked(x) === true ? add(s, itrPartQ(x)) : s), ZERO);
/** An earlier year's parts (D-POL-63): each profit that counts, its own figure for that year when above nil. */
const countedPrior = (all: TwinIncome[], n: 1 | 2) => all.reduce((s, x) => {
  if (!isProfit(x.kind) || ticked(x) !== true || !ok(x.amount) || x.amount <= 0 || !ok(x.prior?.profit) || (n === 2 && !ok(x.prior2?.profit))) return s;
  const p = (n === 1 ? x.prior!.profit : x.prior2!.profit) as number;
  return p > 0 ? add(s, num(p)) : s;
}, ZERO);

/** ELIG11: an earlier year (a profit's own figures; any other income's amount). */
export interface TwinYear { profit?: number; depreciation?: number; amount?: number }
/** ELIG11 (UX-22.7): an income a year other than a profit counts the borrower's pick of its years, as exact fractions; the
 * latest while no earlier year is given or the pick, or a year it needs, is wanted. */
function pickedYears(l: TwinIncome): TwinIncome {
  const rule = incomeOf(l.kind);
  if (!rule || rule.period !== 'year' || l.kind === 'cash' || l.kind === 'addback' || isProfit(l.kind) || !ok(l.amount)) return l;
  const y1 = l.prior?.amount, y2 = l.prior2?.amount;
  if (!ok(y1) || y1 < 0) return l;
  if (l.basis === 'avg2') return { ...l, amount: qToNumber(div(add(num(l.amount), num(y1)), rat(2))) };
  if (l.basis === 'avg3' && ok(y2) && y2 >= 0) return { ...l, amount: qToNumber(div(add(add(num(l.amount), num(y1)), num(y2)), rat(3))) };
  return l;
}

/** One income line a month as a lender counts it, or undefined while a fact it needs is not typed. */
function counted(l0: TwinIncome, home: string | undefined, hold: number, retires?: number, retireAge?: number, all: TwinIncome[] = [l0], itr: TwinItrs = {}): { month: Q; from: number; to?: number; lump?: bigint; then?: { month: Q; from: number } } | undefined {
  const l = pickedYears(l0);
  const rule = incomeOf(l.kind);
  if (!rule || !ok(l.amount)) return undefined;
  const t = ticked(l);
  if (t === undefined) return undefined;
  if (!t) return { month: ZERO, from: 1 };
  if (l.kind === 'interest' && !netOf(l)) return undefined;
  const A = num(l.amount), full = pct(N.counted.verifiablePct);
  const m = ok(l.rentMonth) && l.rentMonth > 0 ? num(l.rentMonth) : rule.period === 'year' ? div(A, rat(12)) : rule.period === 'value' ? div(mul(A, pct(N.futureRent.yieldPct)), rat(12)) : A;
  if (l.kind === 'variable') return { month: mul(mul(m, pct(N.salary.variablePct)), full), from: 1 };
  if (l.kind === 'bonus') return { month: mul(mul(m, pct(N.salary.bonusPct)), full), from: 1 };
  if (l.kind === 'salary') {
    if (!ok(l.deductions) || l.deductions < 0) return undefined;
    let net = sub(A, num(l.deductions));
    if (l.hasVariable && ok(l.variable) && l.variable >= 0) net = add(net, mul(num(l.variable), pct(N.salary.variablePct)));
    // The bonus counts at its share (salary.bonusPct) of last year's ÷ 12, once it came in each of the last salary.bonusYears years (all3).
    if (l.hasBonus && l.bonus?.all3 && ok(l.bonus.amount) && l.bonus.amount >= 0) net = add(net, mul(div(num(l.bonus.amount), rat(12)), pct(N.salary.bonusPct)));
    // EL-21, D-POL-63: deductions that hold no income tax: less the salary's share of the year's ITR tax, a month.
    if (l.taxIn === false) {
      const tax = shareQ(itr.tax, itr.total, itrPartQ(l), counted3(all));
      if (!tax) return undefined;
      net = sub(net, div(tax, rat(12)));
    }
    return { month: mul(maxQ(ZERO, net), full), from: 1 };
  }
  if (isProfit(l.kind)) {
    const tax = shareQ(itr.tax, itr.total, maxQ(ZERO, A), counted3(all));
    if (!tax) return undefined;
    const dep = !isDeemed(l.kind) && ok(l.depreciation) && l.depreciation >= 0 ? num(l.depreciation) : ZERO;
    let year = sub(add(A, dep), tax);
    // ELIG11 (Rahul, 06-12-2026): the borrower picks the latest year, two years' average or three years'; each earlier year
    // (given once its profit is typed) is its profit + depreciation − its share of that year's ITR tax, the applicant's.
    const yearOf = (q: TwinYear = {}, n: 1 | 2): Q | undefined => {
      const y = (n === 1 ? itr.prior : itr.prior2) ?? {};
      const qTax = ok(q.profit) ? shareQ(y.tax, y.total, maxQ(ZERO, num(q.profit)), countedPrior(all, n)) : undefined;
      if (!qTax || !ok(q.profit)) return undefined;
      if (!isDeemed(l.kind) && !(ok(q.depreciation) && q.depreciation >= 0)) return undefined;
      return sub(add(num(q.profit), isDeemed(l.kind) ? ZERO : num(q.depreciation as number)), qTax);
    };
    const b1 = yearOf(l.prior, 1), b2 = ok(l.prior?.profit) ? yearOf(l.prior2, 2) : undefined;
    if (l.basis === 'avg2' && b1) year = div(add(year, b1), rat(2));
    else if (l.basis === 'avg3' && b1 && b2) year = div(add(add(year, b1), b2), rat(3));
    return { month: mul(div(maxQ(ZERO, year), rat(12)), full), from: 1 };
  }
  if (rule.counts === 'full' && inItr(l.kind)) {
    const tax = shareQ(itr.tax, itr.total, itrPartQ(l), counted3(all));
    const net = l.kind === 'interest' ? div(netOf(l) as Q, rat(12)) : m;
    return tax ? { month: mul(maxQ(ZERO, sub(net, div(tax, rat(12)))), full), from: 1 } : undefined;
  }
  if (rule.counts === 'full') return { month: mul(m, full), from: 1 };
  if (rule.counts === 'none') return { month: mul(m, pct(N.counted.cashPct)), from: 1 };
  // EL-21: less the maintenance a year too, asked like the municipal taxes.
  // EL-28 point 4: a blank tax or maintenance is nil, the rent counted in full.
  if (rule.counts === 'rent') return { month: maxQ(ZERO, sub(sub(sub(m, div(num((ok(l.taxes) && l.taxes >= 0 ? l.taxes : 0)), rat(12))), div(num(ok(l.upkeep) && l.upkeep >= 0 ? l.upkeep : 0), rat(12))), div(rentTaxYear(l, all), rat(12)))), from: 1 };
  // The old scheme's pension: its share of today's basic + DA, from the month after the salary's last.
  if (rule.counts === 'afterRetire') {
    // ELIG6: a share commuted for a lump sum (the commuted pension a month × 12 × the factor at the age next birthday, to
    // the nearest rupee), the rest paid after its tax till the commuted part is restored after its years; then all of it.
    if (retires === undefined || !ok(retireAge)) return undefined;
    const c = l.commute === false ? 0 : l.commute === true && ok(l.commutePct) && l.commutePct > 0 && l.commutePct <= N.commutation.largestPct ? l.commutePct : undefined;
    if (c === undefined) return undefined;
    // Given as the pension itself, or as the pay (its share); taxed at the rate typed, else the slabs on the pension alone.
    if (l.pensionBy !== 'pension' && l.pensionBy !== 'pay') return undefined;
    const tp = ok(l.pensionTaxPct) && l.pensionTaxPct >= 0 && l.pensionTaxPct < 100 ? l.pensionTaxPct : undefined;
    const net = (x: Q) => (tp !== undefined ? sub(x, mul(x, pct(tp))) : afterTax(x));
    const gross = l.pensionBy === 'pension' ? m : mul(m, pct(N.oldPension.sharePct)), cut = mul(gross, pct(c));
    const out: { month: Q; from: number; to?: number; lump?: bigint; then?: { month: Q; from: number } } = { month: mul(net(sub(gross, cut)), full), from: retires + 1 };
    if (c > 0) {
      const factor = N.commutation.factors[String(retireAge + 1)];
      if (factor !== undefined) out.lump = nearestQ(mul(mul(cut, rat(12)), num(factor))) * 100n;
      out.then = { month: mul(net(gross), full), from: retires + 1 + N.commutation.restoreYears * 12 };
    }
    return out;
  }
  // ELIG23 point 5: future rent counts whether or not the applicants own the home they live in.
  if (rule.counts === 'future') return { month: mul(m, pct(N.futureRent.countedPct)), from: hold + 1 };
  return undefined;
}

interface Facts { lines: Line[]; run: Q; ends: { emi: Q; left: number }[]; hold: number; buildOk: boolean; interest?: 'paid' | 'added'; loans?: TwinLoan[] }

function factsOf(c: TwinInput): Facts {
  if (c.loan === 'lrd') {
    const l = c.lease ?? {}, lines: Line[] = [];
    if (ok(l.rent) && l.rent > 0 && ok(l.taxes) && l.taxes >= 0) {
      lines.push({ who: 1, kind: 'lease', month: maxQ(ZERO, sub(num(l.rent), div(num(l.taxes), rat(12)))), from: 1, to: ok(l.monthsLeft) && l.monthsLeft > 0 ? Math.floor(l.monthsLeft) : undefined });
    }
    return { lines, run: ZERO, ends: [], hold: 0, buildOk: true };
  }
  // A home being built, or bought under construction: no instalment falls till possession when the applicants say the
  // EMIs wait for it (a moratorium, asked: Rahul, 08-12-2026); with none they start at once. Possession dates a future rent.
  const builds = c.loan === 'home' && (c.purpose ? Boolean(purposeOf(c.purpose)?.build) : Boolean(c.build));
  let hold = 0, possession = 0, buildOk = true;
  const waits = builds ? c.build?.moratorium : false;
  const interest = waits ? c.build?.interest : undefined;
  if (builds) {
    const b = c.build;
    const t = monthOf(c.today), r = monthOf(b?.ready);
    const months = b?.ready !== undefined ? (t === undefined || r === undefined ? undefined : Math.max(0, r - t)) : b?.months;
    if (!b || !ok(months) || waits === undefined || (waits && !b.interest)) buildOk = false;
    else { possession = months; hold = waits ? months : 0; }
  }
  // Each applicant's incomes; the home's future rent on the first applicant's card (ELIG23 point 5: whether or not they own a home).
  const apps = c.applicants.map((a) => ({ ...a, incomes: a.incomes.filter((l) => l.kind !== 'addback' && !(c.letting !== undefined && l.kind === 'future')) }));
  // EL-28 point 2: the rent expected a month when typed, else the value's yield.
  const rentM = ok(c.letRent) && c.letRent > 0 ? c.letRent : undefined;
  if (c.letting && (rentM !== undefined || (ok(c.letValue) && c.letValue > 0)) && apps[0]) apps[0].incomes.push({ kind: 'future', amount: rentM ?? c.letValue, ...(rentM !== undefined ? { rentMonth: rentM } : {}) });

  // The running EMIs: each loan's share the applicants pay; those whose last EMI is still to come come off the room.
  let run = ZERO;
  let ends: { emi: Q; left: number }[] = [];
  const back = new Map<number, bigint>(), dues = new Map<number, Q>();
  let loans: TwinLoan[] | undefined;
  if (c.anyRunning === undefined) {
    run = ok(c.running) ? num(c.running) : ZERO;
    ends = (c.ends ?? []).filter((e) => ok(e.emi) && e.emi > 0 && ok(e.monthsLeft) && e.monthsLeft >= 0).map((e) => ({ emi: num(e.emi as number), left: e.monthsLeft as number }));
  } else if (c.anyRunning) {
    const fyEnd = ok(c.profitYear) ? c.profitYear : ok(PROFIT_YEAR) ? PROFIT_YEAR : (() => {
      // defaults.json: the last financial year ended before today (April to March).
      const t = monthOf(c.today);
      return t === undefined ? undefined : Math.floor(t / 12) + (t % 12 >= 3 ? 0 : -1);
    })();
    loans = (c.loans ?? []).map((l, k): TwinLoan => {
      // ELIG23 point 7: a loan's payer blank is the first applicant.
      const who = l.who ?? 1, v: TwinLoan = { k, who };
      if (!ok(l.emi) || l.emi <= 0) return v;
      const share = ok(l.sharePct) ? (l.sharePct > 0 && l.sharePct <= 100 ? div(num(l.sharePct), num(100)) : undefined) : l.pays === 'part' ? (ok(l.part) && l.part > 0 && l.part <= l.emi ? div(num(l.part), num(l.emi)) : undefined) : ONE;
      v.counted = mul(num(l.emi), share ?? ONE);
      const t = monthOf(c.today), e = monthOf(l.ends);
      v.left = t === undefined || e === undefined ? (ok(l.left) && l.left >= 0 ? Math.floor(l.left) : undefined) : e - t;
      // ELIG-BOOST: an EMI with a year or less left is not counted.
      if (v.left !== undefined && v.left > 0 && v.left <= N.runningLoans.soonMonths) return v;
      if (v.left === undefined || v.left > 0) {
        // A loan closed before the new one: its EMI is gone, the interest its year already bore still comes back.
        dues.set(who, add(dues.get(who) ?? ZERO, v.counted));
        if (!l.closed) {
          run = add(run, v.counted);
          if (v.left !== undefined) ends.push({ emi: v.counted, left: v.left });
        }
      }
      const payer = c.applicants[who - 1];
      if (payer && ok(payer.plInterest) && payer.plInterest > 0 && payer.incomes.some((x) => isProfit(x.kind) && !isDeemed(x.kind))) return v;
      if (!payer || !booksOf(payer) || !l.inBooks || fyEnd === undefined || share === undefined) return v;
      const li = lastYearInterest(l, c.today, fyEnd);
      if (!li) return v;
      v.ratePct = li.rate * 1200n;
      v.interest = li.interest;
      v.added = floorDiv(li.interest * share.n, share.d);
      if (v.added > 0n) back.set(who, (back.get(who) ?? 0n) + v.added);
      return v;
    });
  }

  const lines: Line[] = [];
  if (c.loan === 'pension') {
    // D-POL-55: the first applicant's guaranteed pensions only (ELIG21: all of them; ELIG23 point 4: ticked or not), each
    // with a rate after it, the rest together after the slabs, to the exit age asked.
    const a = c.applicants[0], ls = (a?.incomes ?? []).filter((x) => x.kind === 'pension' && ok(x.amount) && x.amount > 0);
    if (a && ls.length) {
      let month = ZERO, rest = ZERO;
      for (const l of ls) {
        const m = num(l.amount as number), tp = ok(l.pensionTaxPct) && l.pensionTaxPct >= 0 && l.pensionTaxPct < 100 ? l.pensionTaxPct : undefined;
        if (tp !== undefined) month = add(month, mul(m, sub(ONE, pct(tp)))); else rest = add(rest, m);
      }
      if (rest.n > 0n) month = add(month, afterTax(rest));
      lines.push({ who: 1, kind: 'pension', month: maxQ(ZERO, month), from: 1, to: exitMonths(a, a.exitAge, c.today) });
    }
    return { lines, run, ends, hold, buildOk, interest, loans };
  }
  apps.forEach((a, w) => {
    let profits = false, profitAge = 0;
    for (const l of a.incomes) {
      if (!ok(l.amount) || l.amount <= 0 || l.kind === 'lease') continue;
      const x = counted(l, c.home, possession, exitMonths(a, a.retireAge, c.today), a.retireAge, a.incomes, { ...a.itr, prior: a.itrPrior, prior2: a.itrPrior2 }), rule = incomeOf(l.kind);
      if (!x || !rule || x.month.n <= 0n) continue;
      if (isProfit(l.kind) && !isDeemed(l.kind)) { profits = true; profitAge = Math.max(profitAge, ok(l.exitAge) && l.exitAge > 0 && l.exitAge < N.exit.self.age ? l.exitAge : N.exit.self.age); }
      // ELIG10: a salary's kinds to the retirement age; any other stream to the age it lasts to, at most the exit age, else it.
      const lasts = ok(l.exitAge) && l.exitAge > 0 && l.exitAge < N.exit.self.age ? l.exitAge : N.exit.self.age;
      const to = exitMonths(a, rule.exit === 'retire' ? a.retireAge : lasts, c.today);
      // A commuted pension: the commuted stretch to the month before it is restored, then the restored one.
      const restored = x.then && (to === undefined || x.then.from <= to) ? x.then : undefined;
      lines.push({ who: w + 1, kind: l.kind, month: x.month, from: x.from, to: restored ? restored.from - 1 : to, lump: x.lump });
      if (restored) lines.push({ who: w + 1, kind: 'restored', month: restored.month, from: restored.from, to });
    }
    // Last year's interest on the payer's running loans, added back to a profit that counts.
    // ELIG-BOOST: the interest typed from the profit and loss stands for all of it, at most a year of the EMIs taken off.
    const due = mul(rat(12), dues.get(w + 1) ?? ZERO), typed = ok(a.plInterest) && a.plInterest > 0 ? num(a.plInterest) : undefined;
    const b = typed ? (cmp(typed, due) < 0 ? typed : due) : back.get(w + 1) ? rat(back.get(w + 1) as bigint, S) : ZERO;
    if (b.n > 0n && profits) {
      const year = b, rule = incomeOf('addback');
      lines.push({ who: w + 1, kind: 'addback', month: mul(rule?.period === 'year' ? div(year, rat(12)) : year, pct(N.counted.verifiablePct)), from: 1, to: exitMonths(a, profitAge, c.today) });
    }
  });
  return { lines, run, ends, hold, buildOk, interest, loans };
}

/** What the applicants keep a month out of the income counted (lease rental discounting: the rent the EMI may not take). */
function keepFor(c: TwinInput): (g: Q) => Q {
  const f = keepUnmoved(c), s = c.foirShift;
  if (!ok(s) || s === 0) return f;
  // The FOIR moved by points: the income kept falls by that share of the income, never under nil nor over the income.
  return (g) => { const k = sub(f(g), mul(g, s < 0 ? sub(ZERO, pct(-s)) : pct(s))); return k.n < 0n ? ZERO : cmp(k, g) > 0 ? g : k; };
}
function keepUnmoved(c: TwinInput): (g: Q) => Q {
  if (c.loan === 'lrd') {
    const s = c.lease?.sharePct, share = ok(s) && s > 0 && s <= 100 ? num(s) : num(LRD_SHARE);
    return (g) => mul(g, div(sub(rat(100), share), rat(100)));
  }
  const edge = div(num(N.takeHome.upToYear), rat(12));
  if (c.loan === 'pension') {
    // D-POL-55: the borrower's own, else the rule on the gross pension (not the pension after tax); none once it stops.
    const l = c.applicants[0]?.incomes.find((x) => x.kind === 'pension'), gross = l && ok(l.amount) && l.amount > 0 ? num(l.amount) : ZERO;
    const k = ok(c.takeHome) && c.takeHome >= 0 ? num(c.takeHome) : cmp(gross, edge) <= 0 ? mul(gross, pct(N.takeHome.pct)) : num(N.takeHome.aboveMonth);
    return (g) => (g.n > 0n ? k : ZERO);
  }
  // EL-28 point 3: the lender's own take-home when typed, held while any income counts.
  if (ok(c.takeHome) && c.takeHome >= 0) { const k = num(c.takeHome); return (g) => (g.n > 0n ? k : ZERO); }
  return (g) => (cmp(g, edge) <= 0 ? mul(g, pct(N.takeHome.pct)) : num(N.takeHome.aboveMonth));
}

// ---- The asset's limit ----
function capOf(c: TwinInput): TwinResult['cap'] {
  const rule = loanOf(c.loan), a = c.asset ?? {};
  if (!rule?.cost || !ok(a.value) || a.value <= 0 || !ok(a.marginPct) || a.marginPct < 0 || a.marginPct >= 100) return undefined;
  let cost = num(a.value);
  const p = purposeOf(c.purpose);
  if (rule.cost === 'purpose') {
    if (!p) return undefined;
    if (p.cost === 'plot-build') { if (!ok(a.plot) || a.plot <= 0) return undefined; cost = add(cost, num(a.plot)); }
  }
  const to = rat(N.round.to), down = (x: Q) => floorQ(div(x, to)) * ROUND_TO;
  let amount = down(mul(cost, sub(ONE, pct(a.marginPct)))), sets: 'margin' | 'rbi' = 'margin';
  if (c.loan === 'home' && p && p.ltv !== false) {
    // RBI's bands: the largest loan within its own band's share of the cost; a band counts only past the one below.
    let best = ZERO, low = ZERO;
    for (const b of N.rbiLtv.bands) {
      let x = mul(cost, pct(b.pct));
      if (b.upTo !== undefined) x = minQ(x, num(b.upTo));
      if (cmp(x, low) > 0) best = maxQ(best, x);
      if (b.upTo !== undefined) low = num(b.upTo);
    }
    const rbi = down(best);
    if (rbi < amount) { amount = rbi; sets = 'rbi'; }
  }
  return { amount, sets };
}

// ---- The largest loan of each way, before the lender's rounding ----
interface Ctx {
  M: number; H: number; r: Q; rF: bigint; pre: bigint[]; hol: bigint; added: boolean; paidCap?: bigint;
  income: Q[]; run: Q[]; keep: (g: Q) => Q; room: Q[]; roomF: bigint[];
  /** The months after an income stops (EL-9): the only months a tier by exit age may start. */
  exits: Set<number>;
  /** The months a running EMI is first gone: with the exits, the only months a tier at a running loan's end may start. */
  freed: Set<number>;
  /** Part repaid at retirement: the month of retirement, the share repaid, the benefits (paise) when given, and the lump
   * sum (paise) of the pensions commuted then (ELIG6). */
  retire?: { R: number; p: Q; benefits?: bigint; lump: bigint };
}
interface Raw { x: bigint; free: bigint; T: number; tiers?: { from: number; to: number; room: Q }[]; R?: number; e1?: Q }

const grown = (ctx: Ctx, t: number, g: Q) => { const inc = mul(ctx.income[t], g); return sub(sub(inc, ctx.keep(inc)), ctx.run[t]); };

function rawWays(ctx: Ctx, allowed: string[], f: WayFacts): Record<string, Raw> & { byCount?: Raw[] } {
  const { M, H, pre, hol, room } = ctx, out: Record<string, Raw> & { byCount?: Raw[] } = {};
  const clip = (x: bigint) => { const y = ctx.paidCap !== undefined && ctx.paidCap < x ? ctx.paidCap : x; return y > 0n ? y : 0n; };
  // Keep the most; on a tie (the interest paid till possession holds them alike), the longer: the same loan, a smaller EMI.
  const better = (x: bigint, best: Raw) => x > 0n && x >= best.x;

  // One EMI: every tenure, the EMI the least room in it.
  let best: Raw = { x: 0n, free: 0n, T: 0 };
  let low: Q | undefined;
  for (let T = M + 1; T <= H; T++) {
    low = low ? minQ(low, room[T]) : room[T];
    if (low.n <= 0n) break;
    const free = fm(fm(fx(low), pre[T - M]), hol), x = clip(free);
    if (better(x, best)) best = { x, free, T };
  }
  if (best.x > 0n) out.emi = best;

  // Tiers: runs of months after possession while the room is above nil, every end, every cut into one to four. By exit
  // age (EL-9): a run starts only in a month after an income stops. At a running loan's end: at every change of room or
  // income, an option, worked only when it has more runs than the tiers by exit age.
  const byExit: { from: number; to: number; room: Q; income: Q }[] = [], byRoom: typeof byExit = [];
  for (let t = M + 1; t <= H; t++) {
    if (room[t].n <= 0n) break;
    const a = byExit[byExit.length - 1], b = byRoom[byRoom.length - 1];
    if (a && !ctx.exits.has(t)) a.to = t; else byExit.push({ from: t, to: t, room: room[t], income: ctx.income[t] });
    // At a running loan's end (EL-28 point 14): a run starts after an exit or in the month a running EMI is gone, nowhere else.
    if (b && !ctx.exits.has(t) && !ctx.freed.has(t)) b.to = t; else byRoom.push({ from: t, to: t, room: room[t], income: ctx.income[t] });
  }
  // `each[k]`, when asked: the best of every cut into exactly k tiers, 2 to four (EL-13).
  const tiersOf = (runs: typeof byExit, each?: Raw[]): Raw | undefined => {
    const R = runs.length, lowOf: Q[][] = [], val: bigint[][] = [];
    for (let a = 0; a < R; a++) {
      lowOf[a] = []; val[a] = [];
      let m = runs[a].room;
      for (let b = a; b < R; b++) {
        m = minQ(m, runs[b].room);
        lowOf[a][b] = m;
        val[a][b] = fm(fx(m), pre[runs[b].to - M] - pre[runs[a].from - 1 - M]);
      }
    }
    type Best = Raw & { cuts: number[]; end: number };
    let tb: Best = { x: 0n, free: 0n, T: 0, cuts: [], end: -1 };
    const byK: Best[] = [];
    const tryCut = (end: number, cut: number[]) => {
      const bounds = [0, ...cut, end + 1];
      let tot = 0n;
      for (let i = 0; i + 1 < bounds.length; i++) tot += val[bounds[i]][bounds[i + 1] - 1];
      const free = fm(tot, hol), x = clip(free);
      // On a tie (held alike till possession), the cut whose room carries the most.
      const win = (b?: Best) => !b || x > b.x || (x === b.x && x > 0n && free > b.free);
      if (win(tb)) tb = { x, free, T: runs[end].to, cuts: cut, end };
      if (win(byK[cut.length + 1])) byK[cut.length + 1] = { x, free, T: runs[end].to, cuts: cut, end };
    };
    const choose = (end: number, k: number, start: number, cut: number[]) => {
      if (cut.length === k) { tryCut(end, cut); return; }
      for (let p = start; p <= end; p++) choose(end, k, p + 1, [...cut, p]);
    };
    for (let end = 0; end < R; end++) for (let k = 0; k <= Math.min(N.tiers.most - 1, end); k++) choose(end, k, 1, []);
    const raw = (b: Best): Raw => {
      const bounds = [0, ...b.cuts, b.end + 1];
      return { x: b.x, free: b.free, T: b.T, tiers: bounds.slice(0, -1).map((a, i) => ({ from: runs[a].from, to: runs[bounds[i + 1] - 1].to, room: lowOf[a][bounds[i + 1] - 1] })) };
    };
    if (each) for (let k = 2; k <= N.tiers.most; k++) if (byK[k] && byK[k].x > 0n) each[k] = raw(byK[k]);
    if (!(tb.x > 0n && tb.cuts.length > 0)) return undefined;
    return raw(tb);
  };
  if (allowed.includes('tiered')) { const each: Raw[] = [], x = tiersOf(byExit, each); if (x) { out.tiered = x; out.byCount = each; } }
  if (allowed.includes('ends') && byRoom.length > byExit.length) { const x = tiersOf(byRoom); if (x) out.ends = x; }

  // Part repaid at retirement: EMI₁ the least room to retirement over its n₁ months; the balance then B, a share p of it
  // repaid from the benefits and the rest by EMI₂, the least room after, over n₂: B = EMI₂ × a(n₂) ÷ (1 − p), within the
  // benefits ÷ p when given, and the commuted pension's lump sum C repaid then too: B = (EMI₂ × a(n₂) + C) ÷ (1 − p), and
  // no way when C alone clears what EMI₂ would repay; the loan EMI₁ × a(n₁) + vⁿ¹ × B, by the hold.
  const rt = ctx.retire;
  if (allowed.includes('retire') && rt && rt.R > M && rt.R < H) {
    const n1 = rt.R - M;
    let e1 = room[M + 1];
    for (let t = M + 1; t <= rt.R; t++) e1 = minQ(e1, room[t]);
    if (e1.n > 0n) {
      best = { x: 0n, free: 0n, T: 0 };
      let lo: Q | undefined;
      const vn1 = pre[n1] - pre[n1 - 1], oneLess = fx(sub(ONE, rt.p));
      for (let T = rt.R + 1; T <= H; T++) {
        lo = lo ? minQ(lo, room[T]) : room[T];
        if (lo.n <= 0n) break;
        const C = rt.lump * (S / 100n);
        let B = fd(fm(fx(lo), pre[T - rt.R]) + C, oneLess);
        if (rt.benefits !== undefined) { const byB = fd(rt.benefits * (S / 100n), fx(rt.p)); if (byB < B) B = byB; }
        if (fm(B, oneLess) <= C) continue;
        const free = fm(fm(fx(e1), pre[n1]) + fm(vn1, B), hol), x = clip(free);
        if (better(x, best)) best = { x, free, T, R: rt.R, e1 };
      }
      if (best.x > 0n) out.retire = best;
    }
  }

  // Equal principal: instalment j is B/n + r × the balance before it, (n − j + 1) B/n; each instalment within its room.
  if (allowed.includes('principal')) {
    best = { x: 0n, free: 0n, T: 0 };
    for (let T = M + 1; T <= H; T++) {
      const n = T - M, nb = BigInt(n);
      let B: bigint | undefined;
      for (let j = 1; j <= n; j++) {
        if (room[M + j].n <= 0n) { B = 0n; break; }
        const lim = floorDiv(ctx.roomF[M + j] * nb * S, S + ctx.rF * BigInt(n - j + 1));
        if (B === undefined || lim < B) B = lim;
      }
      if (!B || B <= 0n) break;
      const free = fm(B, hol), x = clip(free);
      if (better(x, best)) best = { x, free, T };
    }
    if (best.x > 0n) out.principal = best;
  }

  // Step-up: the EMI of repayment year y is EMI₀ × (1+s)^y, the income taken to rise as much; step-down: EMI₀ × (1−d)^y on
  // the income as it is.
  for (const [id, by, up] of [['step', f.stepPct, true], ['down', f.downPct, false]] as const) {
    if (!allowed.includes(id) || by === undefined) continue;
    const g1 = up ? add(ONE, by) : sub(ONE, by), gs: Q[] = [ONE];
    best = { x: 0n, free: 0n, T: 0 };
    let e0: Q | undefined, tot = 0n;
    for (let T = M + 1; T <= H; T++) {
      const j = T - M, y = Math.floor((j - 1) / 12);
      while (gs.length <= y) gs.push(mul(gs[gs.length - 1], g1));
      const g = gs[y], ro = up ? grown(ctx, T, g) : room[T], e = div(ro, g);
      e0 = e0 ? minQ(e0, e) : e;
      if (e0.n <= 0n) break;
      tot += fm(fx(g), pre[j] - pre[j - 1]);
      const free = fm(fm(fx(e0), tot), hol), x = clip(free);
      if (better(x, best)) best = { x, free, T };
    }
    if (best.x > 0n) out[id] = best;
  }

  // A balloon: level EMIs at the least room, and a share b of the loan with the last; the loan whose run leaves nothing,
  // from two runs (what the run leaves is a straight line in the loan).
  if (allowed.includes('balloon') && f.balloonPct !== undefined) {
    const b = fx(f.balloonPct);
    best = { x: 0n, free: 0n, T: 0 };
    low = undefined;
    for (let T = M + 1; T <= H; T++) {
      low = low ? minQ(low, room[T]) : room[T];
      if (low.n <= 0n) break;
      const z0 = runLoan(ctx, 0n, T - M, fx(low), 0n), z1 = runLoan(ctx, S, T - M, fx(low), b);
      const free = fd(-z0, z1 - z0), x = clip(free);
      if (better(x, best)) best = { x, free, T };
    }
    if (best.x > 0n) out.balloon = best;
  }

  // Interest only to the end, the loan repaid then from the sum the applicants will have.
  if (allowed.includes('bullet') && f.lump !== undefined && H > M) {
    let lo = room[M + 1];
    for (let t = M + 1; t <= H; t++) lo = minQ(lo, room[t]);
    if (lo.n > 0n) {
      const growth = runLoan(ctx, S, 0, 0n, 0n), byLump = fd(fx(f.lump), growth);
      const free = ctx.rF > 0n ? minQ2(fd(fx(lo), fm(ctx.rF, growth)), byLump) : byLump;
      out.bullet = { x: clip(free), free, T: H };
    }
  }
  return out;
}
const minQ2 = (a: bigint, b: bigint) => (a < b ? a : b);

/** What is left of a loan of L (fixed point) after the months till possession (interest added, or paid) and n instalments
 * of emi (0: the interest alone), a share b of the loan paid with the last. */
function runLoan(ctx: Ctx, L: bigint, n: number, emi: bigint, b: bigint): bigint {
  let bal = L;
  for (let k = 0; k < ctx.M; k++) if (ctx.added) bal += fm(bal, ctx.rF);
  for (let j = 0; j < n; j++) { const i = fm(bal, ctx.rF); bal += i - (emi === 0n ? i : emi); }
  return bal - fm(b, L);
}

// ---- The lender's schedule, in whole paise ----
interface WayFacts { stepPct?: Q; downPct?: Q; balloonPct?: Q; lump?: Q }

function waySchedule(id: string, amount: bigint, raw: Raw, ctx: Ctx, f: WayFacts, scale?: { by: bigint; of: bigint }): Omit<TwinWay, 'worth' | 'roomWorth' | 'capped' | 'lowered'> | undefined {
  const { M, r, pre } = ctx, n = raw.T - M;
  // A month's interest, to the nearest rupee; whether what a month asks fits its room (paise against rupees).
  const interestOf = (b: bigint) => nearestQ(rat(b * r.n, r.d * 100n)) * 100n;
  const fits = (asks: bigint, room: Q) => asks * room.d <= room.n * 100n;
  const upToRupee = (f: bigint) => ceilDiv(f, 100n * S) * 100n; // fixed-point paise up to the rupee
  let bal = amount, interest = 0n;
  for (let k = 1; k <= M; k++) {
    const i = interestOf(bal);
    interest += i;
    if (ctx.added) bal += i;
    else if (!fits(i, ctx.room[k])) return undefined;
  }
  const base = bal;
  let due: (j: number) => bigint = () => 0n;
  let balloon = 0n;
  const gs: Q[] = [ONE];
  let tiers: TwinWay['tiers'];
  if (id === 'emi') { const lvl = upToRupee(fd(base * S, pre[n])); due = () => lvl; }
  if (id === 'step' || id === 'down') {
    const g1 = id === 'step' ? add(ONE, f.stepPct as Q) : sub(ONE, f.downPct as Q);
    let W = 0n;
    for (let j = 1; j <= n; j++) {
      const y = Math.floor((j - 1) / 12);
      while (gs.length <= y) gs.push(mul(gs[gs.length - 1], g1));
      W += fm(fx(gs[y]), pre[j] - pre[j - 1]);
    }
    // The first year's EMI rounded up; each later year's, that EMI grown by the step, rounded up.
    const lvl = upToRupee(fd(base * S, W));
    due = (j) => ceilQ(mul(rat(lvl, 100n), gs[Math.floor((j - 1) / 12)])) * 100n;
  }
  if (id === 'balloon') {
    balloon = nearestQ(mul(rat(amount, 100n), f.balloonPct as Q)) * 100n;
    if (balloon <= 0n || balloon >= base) return undefined;
    const lvl = upToRupee(fd(base * S - balloon * (pre[n] - pre[n - 1]), pre[n]));
    due = () => lvl;
  }
  if (id === 'tiered' || id === 'ends') {
    // Each tier but the last at its least room, to the rupee below (held to the asset's limit: scaled as the loan); the last
    // tier's EMI what repays the rest, rounded up.
    const t = raw.tiers as NonNullable<Raw['tiers']>, last = t[t.length - 1];
    tiers = t.map((x, i) => (i < t.length - 1 ? { ...x, instalment: (scale ? floorDiv(x.room.n * scale.by, x.room.d * scale.of) : floorQ(x.room)) * 100n } : { ...x }));
    if (tiers.slice(0, -1).some((x) => (x.instalment as bigint) <= 0n)) return undefined;
    let fixed = 0n;
    for (const x of tiers.slice(0, -1)) fixed += (x.instalment as bigint) * (pre[x.to - M] - pre[x.from - 1 - M]);
    const lvl = upToRupee(fd(base * S - fixed, pre[n] - pre[last.from - 1 - M]));
    const tt = tiers;
    due = (j) => { const x = tt.find((y) => M + j <= y.to) as NonNullable<TwinWay['tiers']>[number]; return x.instalment ?? lvl; };
  }
  let n1 = 0, pay = 0n;
  if (id === 'retire') {
    // EMI₁ to the rupee below (held to the limit: scaled as the loan); at retirement the share of the balance, to the
    // nearest rupee; then the level on what is left over n₂, rounded up.
    n1 = (raw.R as number) - M;
    const e1 = raw.e1 as Q;
    const fixedE = (scale ? floorDiv(e1.n * scale.by, e1.d * scale.of) : floorQ(e1)) * 100n;
    if (fixedE <= 0n) return undefined;
    let lvl2 = 0n;
    due = (j) => (j <= n1 ? fixedE : lvl2);
    // The balance after instalment n₁ (each month's interest to the rupee), then the share repaid.
    let b = base;
    for (let j = 1; j <= n1; j++) b = b + interestOf(b) - fixedE;
    if (b <= 0n) return undefined;
    const rt = ctx.retire as NonNullable<Ctx['retire']>;
    pay = nearestQ(mul(rat(b, 100n), rt.p)) * 100n + rt.lump;
    if (pay > b) pay = b;
    if (rt.benefits !== undefined && pay - rt.lump > rt.benefits) return undefined;
    lvl2 = upToRupee(fd((b - pay) * S, pre[n - n1]));
  }
  const principal = id === 'principal' ? ceilDiv(base, BigInt(n) * 100n) * 100n : 0n;
  const level = id !== 'principal' && id !== 'bullet';
  const lump = f.lump ? fx(f.lump) : 0n;
  let first: bigint | undefined, lastPaid = 0n, count = 0, lastPrincipal = 0n;
  for (let j = 1; j <= n && bal > 0n; j++) {
    const k = M + j, i = interestOf(bal);
    let p = level ? due(j) - i + (id === 'balloon' && j === n ? balloon : 0n) : id === 'principal' ? principal : j === n ? bal : 0n;
    if (j === n || p >= bal) p = bal;
    bal -= p;
    if (id === 'retire' && j === n1) bal -= pay;
    interest += i;
    const paid = p + i;
    const asks = id === 'bullet' ? i : id === 'balloon' && j === n ? paid - balloon : paid;
    const room = id === 'step' ? grown(ctx, k, gs[Math.floor((j - 1) / 12)]) : ctx.room[k];
    if (!fits(asks, room)) return undefined;
    if (id === 'bullet' && j === n && p * S > lump * 100n) return undefined;
    first ??= paid;
    lastPaid = paid;
    lastPrincipal = p;
    count++;
  }
  const w: Omit<TwinWay, 'worth' | 'roomWorth' | 'capped' | 'lowered'> = { id, largest: amount, months: raw.T, instalments: count, first: first ?? 0n, last: lastPaid, interest };
  if (tiers) w.tiers = tiers;
  if (id === 'balloon') w.balloon = balloon;
  if (id === 'bullet') w.lump = lastPrincipal;
  return w;
}

/** The way held to the asset's limit, rounded down to the round-to and lowered by it until every month fits. */
function fitWay(id: string, raw: Raw, ctx: Ctx, f: WayFacts, cap?: bigint): TwinWay | undefined {
  const capF = cap === undefined ? undefined : cap * (S / 100n);
  const capped = capF !== undefined && raw.x > capF, held = capped ? (capF as bigint) : raw.x;
  // Held to the limit, a tier scales as the loan to the limit; else held to the interest paid till possession, as the loan
  // to what the room carries.
  const tiered = id === 'tiered' || id === 'ends' || id === 'retire';
  const scale = capped && tiered ? { by: capF as bigint, of: raw.x } : tiered && raw.free !== undefined && raw.x < raw.free ? { by: raw.x, of: raw.free } : undefined;
  const top = floorDiv(held, S * BigInt(N.round.to)) * ROUND_TO;
  for (let amount = top, lowered = 0; amount > 0n && lowered < 5000; amount -= ROUND_TO, lowered++) {
    const w = waySchedule(id, amount, raw, ctx, f, scale);
    if (w) return { ...w, worth: held, roomWorth: raw.x, capped, lowered };
  }
  return undefined;
}

// ---- A no-cost EMI, as the card's statement shows it, to the paisa ----
function noCostOf(c: TwinInput): TwinNoCost | undefined {
  const n = c.noCost ?? {}, most = (loanOf('nce')?.maxYears ?? 0) * 12;
  if (!ok(n.price) || n.price <= 0 || !ok(n.months) || !Number.isInteger(n.months) || n.months < 1 || n.months > most) return undefined;
  const m = n.months, price = mul(num(n.price), rat(100)), toPaisa = nearestQ;
  const emi = toPaisa(div(price, rat(m)));
  const o: TwinNoCost = { price: toPaisa(price), months: m, emi };
  if (!ok(c.ratePct) || c.ratePct < 0) return o;
  const r = div(num(c.ratePct), rat(1200)), v = fx(div(ONE, add(ONE, r)));
  let a = 0n, pw = S;
  for (let k = 1; k <= m; k++) { pw = fm(pw, v); a += pw; }
  const loan = floorDiv(2n * emi * a + S, 2n * S);
  o.loan = loan;
  o.discount = toPaisa(sub(price, rat(loan)));
  const rows: NonNullable<TwinNoCost['rows']> = [];
  let bal = loan;
  for (let k = 1; k <= m; k++) {
    const interest = toPaisa(mul(rat(bal), r));
    let principal = emi - interest;
    if (k === m || principal > bal) principal = bal;
    rows.push({ k, opening: bal, interest, principal, paid: principal + interest, gst: 0n });
    bal -= principal;
  }
  o.rows = rows;
  o.interest = rows.reduce((s, x) => s + x.interest, 0n);
  if (n.card === undefined) return o;
  o.card = n.card;
  for (const x of rows) x.gst = n.card ? toPaisa(mul(rat(x.interest), pct(N.noCost.gstPct))) : 0n;
  o.gst = rows.reduce((s, x) => s + x.gst, 0n);
  if (!ok(n.fee) || n.fee < 0) return o;
  o.fee = toPaisa(mul(num(n.fee), rat(100)));
  o.cost = o.gst + o.fee;
  // The rate a year it really costs: the monthly rate at which what is paid, GST and all, is worth the price less the fee.
  if (o.cost <= 0n) o.ratePct = 0n;
  else {
    const want = (fx(price) - o.fee * S) / 100n;
    const pv = (x: bigint) => { const d = fd(S, S + x); let s = 0n, p = S; for (const row of rows) { p = fm(p, d); s += fm((row.paid + row.gst) * S / 100n, p); } return s - want; };
    let lo = 0n, hi = S;
    while (hi - lo > 1n) { const mid = (lo + hi) / 2n; if (pv(mid) > 0n) lo = mid; else hi = mid; }
    o.ratePct = lo * 1200n;
  }
  return o;
}

// ---- The eligibility, the twin's way ----
export function twin(c: TwinInput): TwinResult {
  const out: TwinResult = { hold: 0, rooms: [], ways: {} };
  if (c.loan === 'nce') { out.noCost = noCostOf(c); return out; }
  const rule = loanOf(c.loan);
  if (!rule) return { ...out, why: 'no loan' };
  if (rule.forWhom && c.forWhom === 'business') return { ...out, why: 'a business: by its DSCR' };
  out.cap = capOf(c);
  const fct = factsOf(c), keep = keepFor(c), M = fct.hold;
  out.hold = M;
  if (fct.loans) out.loans = fct.loans;
  const lines = fct.lines;
  if (!lines.length) return { ...out, why: 'no income counts' };
  if (lines.some((l) => l.to === undefined)) return { ...out, why: 'an end not known' };
  const asked = ok(c.years) && c.years > 0 ? c.years * 12 : Infinity;
  // A pension loan has no longest of its own: its tenure is asked (D-POL-55).
  if (rule.maxYears === undefined && asked === Infinity) return { ...out, why: 'no tenure asked' };
  const H = Math.min((rule.maxYears ?? Infinity) * 12, asked, Math.max(...lines.map((l) => l.to as number)));
  out.horizon = H;
  // The room, month by month.
  const income: Q[] = [ZERO], run: Q[] = [ZERO], room: Q[] = [ZERO];
  for (let t = 1; t <= Math.max(H, M + 1); t++) {
    const g = lines.filter((l) => l.from <= t && t <= (l.to as number)).reduce((s, l) => add(s, l.month), ZERO);
    const r = fct.ends.filter((e) => e.left < t).reduce((s, e) => sub(s, e.emi), fct.run);
    income[t] = g; run[t] = r; room[t] = sub(sub(g, keep(g)), r);
    const last = out.rooms[out.rooms.length - 1];
    if (t <= H) {
      if (last && same(last.room, room[t]) && same(last.income, g)) last.to = t;
      else out.rooms.push({ from: t, to: t, income: g, keep: keep(g), running: r, room: room[t] });
    }
  }
  if (H <= M) return { ...out, why: 'no month after possession' };
  if (!ok(c.ratePct) || c.ratePct < 0) return { ...out, why: 'no rate' };
  if (!fct.buildOk) return { ...out, why: 'possession not known' };

  const r = div(num(c.ratePct), rat(1200)), vF = fx(div(ONE, add(ONE, r))), pre: bigint[] = [0n];
  for (let j = 1, pw = S; j <= H - M; j++) { pw = fm(pw, vF); pre[j] = pre[j - 1] + pw; }
  const added = M > 0 && fct.interest === 'added';
  const ctx: Ctx = { M, H, r, rF: fx(r), pre, hol: added ? fpow(vF, M) : S, added, income, run, keep, room, roomF: room.map(fx),
    exits: new Set(lines.filter((l) => l.month.n > 0n).map((l) => (l.to as number) + 1)), freed: new Set(fct.ends.filter((e) => e.emi.n > 0n).map((e) => e.left + 1)) };
  if (M > 0 && fct.interest === 'paid' && r.n > 0n) {
    // The interest paid till possession fits each month's room then: the loan × r within the least of them.
    let lo = room[1];
    for (let t = 1; t <= M; t++) lo = minQ(lo, room[t]);
    ctx.paidCap = fx(div(maxQ(ZERO, lo), r));
  }
  // Part repaid at retirement: from the earliest old-scheme pension's retirement.
  const pens = lines.filter((l) => l.kind === 'oldPension');
  if (pens.length) {
    const share = ok(c.retirePct) && c.retirePct > 0 && c.retirePct < 100 ? c.retirePct : RETIRE_SHARE;
    const R = Math.min(...pens.map((l) => l.from - 1)), lump = pens.filter((l) => l.from - 1 === R).reduce((x, l) => x + (l.lump ?? 0n), 0n);
    ctx.retire = { R, p: pct(share), ...(ok(c.benefits) && c.benefits >= 0 ? { benefits: num(c.benefits).n * 100n / num(c.benefits).d } : {}), lump };
  }
  const f: WayFacts = {};
  const asks = (id: string) => N.ways.find((w) => w.id === id)?.asks;
  if (ok(c.stepPct) && c.stepPct > 0) f.stepPct = pct(c.stepPct);
  if (ok(c.downPct) && c.downPct > 0 && c.downPct < 100) f.downPct = pct(c.downPct);
  if (ok(c.balloonPct) && c.balloonPct > 0 && c.balloonPct < 100) f.balloonPct = pct(c.balloonPct);
  if (ok(c.lump) && c.lump > 0) f.lump = num(c.lump);
  const has = (id: string) => { const a = asks(id); return !a || (f as Record<string, unknown>)[a] !== undefined; };
  const allowed = rule.ways.filter(has);
  const raw = rawWays(ctx, allowed, f);
  for (const id of WAY_IDS) {
    if (!raw[id] || !allowed.includes(id)) continue;
    const w = fitWay(id, raw[id], ctx, f, out.cap?.amount);
    if (w) out.ways[id] = w;
  }
  // Tiers that come to no more than the one EMI are not a way of their own.
  const e = out.ways.emi, t = out.ways.tiered;
  if (t && e && t.largest <= e.largest) delete out.ways.tiered;
  // Each count of tiers on its own (EL-13): kept when it carries more than the count before it; unpicked, the fewest tiers
  // that carry the most are the tiers shown; picked, the count picked.
  const byCount: TwinWay[] = [];
  if (out.ways.tiered && raw.byCount) {
    const counts: { count: number; way: TwinWay }[] = e ? [{ count: 1, way: e }] : [];
    for (let k = 2; k <= N.tiers.most; k++) {
      const x = raw.byCount[k], w = x && fitWay('tiered', x, ctx, f, out.cap?.amount);
      if (!w || (counts.length && w.largest <= counts[counts.length - 1].way.largest)) continue;
      byCount[k] = w;
      counts.push({ count: k, way: w });
    }
    if (counts.some((x) => x.count > 1)) {
      out.counts = counts;
      const k = typeof c.repay === 'number' && byCount[c.repay] ? c.repay : counts[counts.length - 1].count;
      if (byCount[k]) out.ways.tiered = byCount[k];
    }
  }
  const tt = out.ways.tiered;
  if (e && tt) { out.more = tt.largest - e.largest; out.morePct = rat(out.more * 100n, e.largest); }
  out.main = tt && (!e || cmp(out.morePct as Q, num(N.tiers.mainFromPct)) >= 0) ? 'tiered' : e ? 'emi' : undefined;
  // Tiers at a running loan's end (EL-9): shown only when they add to the tiers by exit age, else to one EMI; recommended
  // at 10% or more of that.
  const en = out.ways.ends, weigh = tt ?? e;
  if (en && (!weigh || en.largest <= weigh.largest)) delete out.ways.ends;
  else if (en && weigh) { const more = en.largest - weigh.largest; out.ends = { more, recommended: cmp(rat(more * 100n, weigh.largest), num(N.tiers.endsFromPct)) >= 0 }; }
  // Part repaid at retirement leads when it carries more than the way that would lead; else it is no way of its own.
  const picked = c.repay === 'ends' ? 'ends' : c.repay === 1 ? 'emi' : typeof c.repay === 'number' && c.repay >= 2 ? 'tiered' : undefined;
  if (picked && out.ways[picked]) out.main = picked;
  const rw = out.ways.retire;
  if (rw && (!out.main || rw.largest > out.ways[out.main].largest)) out.main = 'retire';
  else if (rw) delete out.ways.retire;
  if (picked && out.main === picked) out.chosen = true;
  if (out.main && out.cap) out.limit = out.ways[out.main].capped ? 'property' : 'income';
  return out;
}

/** The raw values, as the Python model printed them (rupees to the paisa, and the tenure). */
export function twinRaw(c: TwinInput): Record<string, [number, number]> {
  const o = twin(c), out: Record<string, [number, number]> = {};
  for (const [id, w] of Object.entries(o.ways)) out[id] = [fixedToNumber(w.worth), w.months];
  return out;
}

// ---- The sweep: Python's random.Random(20261128), call by call ----
/** CPython's Mersenne Twister (MT19937, init_by_array of the seed's 32-bit words) and the calls the sweep makes of it. */
class Twister {
  private mt = new Uint32Array(624);
  private i = 624;
  constructor(seed: number) { this.byArray([seed >>> 0]); }
  private init(s: number) {
    const mt = this.mt;
    mt[0] = s >>> 0;
    for (let i = 1; i < 624; i++) mt[i] = Math.imul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i;
  }
  private byArray(key: number[]) {
    this.init(19650218);
    const mt = this.mt;
    let i = 1, j = 0;
    for (let k = Math.max(624, key.length); k; k--) {
      mt[i] = ((mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) >>> 0) + key[j] + j;
      i++; j++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
      if (j >= key.length) j = 0;
    }
    for (let k = 623; k; k--) {
      mt[i] = ((mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) >>> 0) - i;
      i++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
    }
    mt[0] = 0x80000000;
  }
  next(): number {
    const mt = this.mt, mag = (y: number) => (y & 1 ? 0x9908b0df : 0);
    if (this.i >= 624) {
      let kk = 0, y: number;
      for (; kk < 227; kk++) { y = (mt[kk] & 0x80000000) | (mt[kk + 1] & 0x7fffffff); mt[kk] = mt[kk + 397] ^ (y >>> 1) ^ mag(y); }
      for (; kk < 623; kk++) { y = (mt[kk] & 0x80000000) | (mt[kk + 1] & 0x7fffffff); mt[kk] = mt[kk - 227] ^ (y >>> 1) ^ mag(y); }
      y = (mt[623] & 0x80000000) | (mt[0] & 0x7fffffff);
      mt[623] = mt[396] ^ (y >>> 1) ^ mag(y);
      this.i = 0;
    }
    let y = mt[this.i++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }
  private below(n: number) { const k = 32 - Math.clz32(n); let r = this.next() >>> (32 - k); while (r >= n) r = this.next() >>> (32 - k); return r; }
  range(a: number, b: number) { return a + this.below(b - a); }
  choice<T>(xs: readonly T[]): T { return xs[this.below(xs.length)]; }
  random() { const a = this.next() >>> 5, b = this.next() >>> 6; return (a * 67108864 + b) / 9007199254740992; }
}

/** A float's exact value (Python's Decimal(float)). */
function floatQ(x: number): Q {
  const v = new DataView(new ArrayBuffer(8));
  v.setFloat64(0, x);
  const bits = v.getBigUint64(0), e = Number((bits >> 52n) & 0x7ffn);
  let m = bits & ((1n << 52n) - 1n);
  if (e) m |= 1n << 52n;
  const p = (e || 1) - 1075;
  return p >= 0 ? rat(m << BigInt(p)) : rat(m, 1n << BigInt(-p));
}
/** Python's round(float): to the nearest whole, a half to the even. */
function pyRound(x: number) { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : f % 2 === 0 ? f : f + 1; }
const two = (x: number) => String(x).padStart(2, '0');

/** The Python model's sweep(120, 20261128): the same 120 cases. */
export function sweepCases(count = 120, seed = 20261128): TwinInput[] {
  const R = new Twister(seed), TODAY = '2026-11-28', now = monthOf(TODAY) as number;
  const loans = N.loans.map((l) => l.id), purposes = N.purposes.map((p) => p.id);
  const profiles = N.profiles.map((p) => ({ id: p.id, extra: p.own.filter((k) => k !== p.main) }));
  const common = N.common.filter((k) => k !== 'future');
  const monthlyKind = (k: string) => incomeOf(k)?.period === 'month';
  const builds = (p: string) => Boolean(purposeOf(p)?.build);
  // The purposes that buy a home the applicants may let their own for (the generator's own list, as Python's LETS).
  const LETS = ['under-construction', 'ready', 'resale', 'plot-build', 'build'];
  const cases: TwinInput[] = [];
  for (let k = 0; k < count; k++) {
    const loan = loans[k % loans.length], rule = loanOf(loan) as Norms['loans'][number];
    const rate = R.choice([7.5, 8.5, 9.25, 10.5, 12, 14]);
    if (loan === 'nce') {
      const ratePct = R.choice([13, 15, 16, 18]);
      const price = R.range(10000, 300000), months = R.choice([3, 6, 9, 12, 18, 24]), card = k % 3 !== 0, fee = R.choice([0, 99, 199, 499]);
      cases.push({ loan: 'nce', applicants: [], ratePct, noCost: { price, months, card, fee } });
      continue;
    }
    if (loan === 'pension') {
      // D-POL-55: a pensioner aged 58 to 80 by the date of birth, the exit age 70 to 80, the tenure 1 to 20 years; the tax
      // typed or the slabs, the take-home typed or ours; a running loan that ends, sometimes.
      const y = 1946 + R.range(0, 23), amount = R.range(15000, 400000);
      const l: TwinIncome = { kind: 'pension', verifiable: true, continuous: true, amount, pensionBy: 'pension' };
      if (k % 3 === 0) l.pensionTaxPct = R.choice([0, 5, 10, 20, 30]);
      const c: TwinInput = { loan, today: TODAY, ratePct: rate, years: R.range(1, 21),
        applicants: [{ dob: `${y}-${two(R.range(1, 13))}-${two(R.range(1, 29))}`, exitAge: R.choice([70, 75, 75, 80]), incomes: [l] }] };
      if (k % 4 === 1) c.takeHome = R.range(10000, 120000);
      if (k % 5 === 2) c.foirShift = R.range(-15, 10);
      if (k % 2) { c.anyRunning = true; c.loans = [{ emi: R.range(2000, 60000), ends: `${2027 + R.range(0, 6)}-${two(R.range(1, 13))}`, pays: 'all' }]; } else c.anyRunning = false;
      cases.push(c);
      continue;
    }
    if (loan === 'lrd') {
      const rent = R.range(50000, 800000), taxes = R.range(0, 400000), monthsLeft = R.range(24, 200);
      const value = R.range(20000000, 300000000), marginPct = R.choice([25, 35, 40, 50]);
      const c: TwinInput = { loan: 'lrd', applicants: [], ratePct: rate, lease: { rent, taxes, monthsLeft }, asset: { value, marginPct } };
      if (k % 3) (c.lease as NonNullable<TwinInput['lease']>).sharePct = R.choice([70, 75, 80, 90]);
      if (k % 4 === 1) c.stepPct = 5;
      if (k % 5 === 2) c.years = R.range(3, 12);
      cases.push(c);
      continue;
    }
    const c: TwinInput = { loan, today: TODAY, ratePct: rate, applicants: [] };
    if (loan === 'mortgage' || loan === 'property') c.forWhom = 'own';
    if (loan === 'home') {
      const p = purposes[Math.floor(k / loans.length) % purposes.length];
      c.purpose = p;
      const value = k % 2 ? R.range(1500000, 40000000) : R.range(400000000, 900000000);
      c.asset = { value, marginPct: R.choice([10, 15, 20, 25]) };
      if (p === 'plot-build') c.asset.plot = R.range(500000, 10000000);
      if (builds(p)) {
        // One case in five has no moratorium: the EMIs start at once, the interest's answer kept and not read.
        c.build = { moratorium: k % 5 !== 0, interest: R.choice(['paid', 'added'] as const) };
        if (k % 2) { const y = 2027 + R.range(0, 3); c.build.ready = `${y}-${two(R.range(1, 13))}`; } else c.build.months = R.range(3, 40);
      }
      if (LETS.includes(p)) {
        c.letting = k % 3 !== 0;
        if (c.letting) { if (k % 5 === 2) c.letRent = R.range(8000, 150000); else c.letValue = R.range(2000000, 30000000); }
      }
    } else if (rule.cost) {
      const big = k % 2 === 0;
      const value = (loan !== 'consumer' ? R.range(200000, 50000000) : R.range(20000, 400000)) * (big ? 100 : 1);
      c.asset = { value, marginPct: R.choice([0, 10, 20, 30, 40]) };
    }
    c.home = R.choice(['own-live', 'own-away', 'none']);
    const n = 1 + (k % 4);
    c.joint = n > 1;
    for (let j = 0; j < n; j++) {
      const prof = profiles[(k + j) % 3];
      const a: TwinApplicant = { profile: prof.id, incomes: [] };
      if ((k + j) % 2) { const y = 1955 + R.range(0, 47), mo = R.range(1, 13), d = R.range(1, 29); a.dob = `${y}-${two(mo)}-${two(d)}`; } else a.age = R.range(21, 74);
      const sal = (): TwinIncome => {
        const amount = R.range(15000, 600000), hasVariable = R.random() < 0.4, hasBonus = R.random() < 0.4;
        const l: TwinIncome = { kind: 'salary', verifiable: true, continuous: true, amount, deductions: 0, hasVariable, hasBonus };
        l.deductions = R.range(0, Math.floor(amount / 3));
        if (hasVariable) l.variable = R.range(0, 60000);
        if (hasBonus) { l.bonus = { all3: R.random() < 0.6 }; if (l.bonus.all3) l.bonus.amount = R.range(10000, 800000); }
        return l;
      };
      const biz = (kind: string): TwinIncome => {
        const amount = R.range(-200000, 6000000), depreciation = R.range(0, 600000), hasPrior = R.random() < 0.5;
        const l: TwinIncome = { kind, amount, depreciation, all3: R.random() < 0.85 };
        if (hasPrior) { const profit = R.range(0, 6000000), d = R.range(0, 600000), t = R.range(0, 900000); l.prior = { profit, depreciation: d }; a.itrPrior = { tax: t, total: profit + R.range(0, 3000000) }; }
        return l;
      };
      if (prof.id === 'salaried') { a.retireAge = R.choice([58, 60, 62, 65]); a.incomes.push(sal()); } else a.incomes.push(biz(prof.id === 'business' ? 'business' : 'profession'));
      if (R.random() < 0.5) {
        const extra = R.choice(prof.extra);
        if (extra === 'salary') { a.retireAge = R.choice([58, 60, 62, 65]); a.incomes.push(sal()); } else a.incomes.push({ kind: extra, amount: R.range(10000, 3000000), all3: R.random() < 0.85 });
      }
      if (R.random() < 0.6) {
        const kind = R.choice(common);
        const l: TwinIncome = { kind, amount: monthlyKind(kind) ? R.range(5000, 200000) : R.range(20000, 2500000) };
        if (kind === 'rent') { if (R.random() < 0.8) l.taxes = R.range(0, 60000); if (R.random() < 0.5) l.upkeep = R.range(0, 40000); }
        else l.all3 = R.random() < 0.85;
        a.incomes.push(l);
      }
      // ELIG6: an old-scheme pension says whether a share is commuted, and what share.
      // 03-12-2026: given as the pension or the pay, half the time each; a tax rate typed on a third.
      for (const l of a.incomes) if (l.kind === 'oldPension') { l.commute = R.random() < 0.6; if (l.commute) l.commutePct = R.choice([10, 25, 33.33, 40]);
        l.pensionBy = R.random() < 0.5 ? 'pension' : 'pay'; if (R.random() < 0.33) l.pensionTaxPct = R.choice([0, 5, 10.5, 20, 30]); }
      // ELIG6c: the last ITR's tax, nil on a fifth of the cases; its gross total income up to twice the incomes in it.
      if (R.random() < 0.2) a.itr = { tax: 0 }; else { const tax = R.range(0, 1500000); a.itr = { tax, total: R.range(1, 12000000) }; }
      c.applicants.push(a);
    }
    // Running loans by their terms on half the cases; the old lump EMI on a quarter; none on the rest.
    const mode = k % 4;
    if (mode === 0 || mode === 1) {
      c.anyRunning = mode === 0;
      if (mode === 0) {
        c.loans = [];
        for (let q = 0; q < 1 + (k % 2); q++) {
          const amt = R.range(100000, 8000000), rr = R.choice([8, 9.5, 11, 13]) / 1200, nn = R.range(24, 240);
          // The Python model: ceil(Decimal(amt) × Decimal(rr) ÷ (1 − (1 + Decimal(rr))^−nn)), worked here exact.
          const x = floatQ(rr), up = (x.d + x.n) ** BigInt(nn), dn = x.d ** BigInt(nn);
          const emi = Number(ceilDiv(BigInt(amt) * x.n * up, x.d * (up - dn)));
          const paid = R.range(1, nn - 1), op = now - paid;
          const g = (1 + rr) ** paid;
          let bal = Math.max(0, amt * g - (emi * (g - 1)) / rr);
          if (q === 1) bal *= 0.97;
          const ln: TwinRunning = { emi, ends: `${Math.floor((op + nn) / 12)}-${two(((op + nn) % 12) + 1)}`, pays: (k + q) % 3 ? 'all' : 'part',
            who: 1 + (q % n), inBooks: (k + q) % 2 === 0, amount: amt, balance: pyRound(bal), opened: `${Math.floor(op / 12)}-${two((op % 12) + 1)}` };
          if (ln.pays === 'part') ln.part = Math.floor(emi / 2);
          // ELIG23 point 7: a share as a percent, read before pays and part.
          if ((k + q) % 4 === 1) ln.sharePct = [100, 50, 35, 72.5][(k + q) % 4 + q % 3];
          // ELIG-BOOST: the EMIs left typed in place of the month; a loan closed before the new one.
          if (k % 11 === 4) { ln.left = R.range(0, 40); delete ln.ends; }
          if ((k + q) % 6 === 5) ln.closed = true;
          c.loans.push(ln);
        }
        if (k % 3 === 0) c.profitYear = 2026;
        if (k % 5 === 1) c.applicants[0].plInterest = R.range(10000, 900000);
      }
    } else if (mode === 2) {
      c.running = R.range(0, 60000);
      c.ends = c.running && k % 3 === 0 ? [{ emi: Math.floor(c.running / 2), monthsLeft: R.range(1, 60) }] : [];
    } else c.running = 0;
    if (R.random() < 0.3) c.years = R.range(1, (rule.maxYears ?? 30) + 1);
    if (rule.ways.includes('step') && k % 3 === 0) c.stepPct = R.choice([3, 5, 8]);
    if (rule.ways.includes('down') && k % 3 === 1) c.downPct = R.choice([2, 5]);
    if (rule.ways.includes('balloon')) c.balloonPct = R.choice([10, 20, 30]);
    if (rule.ways.includes('bullet')) c.lump = R.range(500000, 30000000);
    if (k % 7 === 0) c.wanted = R.range(100000, 50000000);
    // EL-28 point 3: the lender's own take-home on a ninth of the cases.
    if (c.loan !== 'lrd' && k % 9 === 4) c.takeHome = R.range(15000, 150000);
    if (k % 7 === 3) c.foirShift = R.range(-15, 10);
    cases.push(c);
  }
  return cases;
}

/** ELIG14: the mixes the sweep never drew, a rent's tax beside other incomes taxed today. One home loan per case; each
 * applicant has pay (a salary, variable pay or a bonus typed on their own, or a business profit with interest added back),
 * a rent whose municipal taxes are blank on a third, and interest earned with interest paid (nil on a quarter); the last
 * ITR's tax and total. Its own seed, so the 120-case sweep draws as before. */
export function mixCases(count = 40, seed = 20261208): TwinInput[] {
  const R = new Twister(seed), out: TwinInput[] = [];
  for (let k = 0; k < count; k++) {
    const c: TwinInput = { loan: 'home', today: '2026-12-08', ratePct: R.choice([7.5, 8.5, 9.25, 10.5]), purpose: 'ready', letting: false,
      asset: { value: 900000000, marginPct: 20 }, home: 'none', running: 0, applicants: [] };
    const n = 1 + (k % 2);
    c.joint = n > 1;
    for (let j = 0; j < n; j++) {
      const T = { verifiable: true, continuous: true };
      const a: TwinApplicant = { age: R.range(25, 55), retireAge: 60, incomes: [] };
      const pay = (k + j) % 4;
      if (pay === 0) a.incomes.push({ kind: 'salary', ...T, amount: R.range(20000, 400000), deductions: 0, hasVariable: false, hasBonus: false });
      else if (pay === 1) a.incomes.push({ kind: 'variable', ...T, amount: R.range(20000, 300000) }, { kind: 'bonus', ...T, amount: R.range(0, 900000) });
      else if (pay === 2) { a.profile = 'business'; a.incomes.push({ kind: 'business', ...T, amount: R.range(300000, 6000000), depreciation: 0, all3: true }, { kind: 'addback', ...T, amount: R.range(10000, 500000) }); }
      else a.incomes.push({ kind: 'salary', ...T, amount: R.range(20000, 400000), deductions: R.range(0, 20000), hasVariable: true, variable: R.range(0, 60000), hasBonus: false, taxIn: false });
      const rent: TwinIncome = { kind: 'rent', ...T, amount: R.range(5000, 300000) };
      if (k % 3) { rent.taxes = R.range(0, 60000); rent.upkeep = R.range(0, 40000); }
      const earned = R.range(20000, 2500000);
      a.incomes.push(rent, { kind: 'interest', ...T, amount: earned, paid: k % 4 === 0 ? 0 : R.range(0, earned + 200000), all3: true });
      const tax = R.range(0, 1500000);
      a.itr = { tax, total: R.range(1, 12000000) };
      c.applicants.push(a);
    }
    out.push(c);
  }
  return out;
}
