/**
 * Loan eligibility from income (ELIG1, D-BIZ-32): the largest loan the applicants' income carries, every kind of income,
 * repaid four ways. Pure: no DOM. Rahul's norms (27-11-2026) live in `data/eligibility.json` (rule 13): a proved income
 * counts in full and cash never; rent less municipal taxes; future rent at 60% of 4% a year of the market value, when an
 * applicant owns the home the applicants live in; the applicants together keep 40% of the income counted up to ₹15 lakh
 * a year, ₹50,000 a month above, and EMIs (running and new) may use the rest; income stops counting at the exit age (75
 * for a business or a profession, the employer's retirement age for a salary).
 *
 * The income is laid out month by month from the loan's start: each income runs to its applicant's exit, future rent from
 * possession, a running EMI to its end. Each month's room for the new instalment is the income counted then, less what
 * the applicants keep, less the running EMIs then. The largest loan by each way of repaying:
 * - `emi`: one EMI over the tenure that carries the most, the EMI the least room in it.
 * - `tiered`: up to four tiers, each tier's EMI the room it has (Rahul): L = Σ EMI_k × a(n_k, r) × v^(months before tier k).
 * - `principal`: equal principal, interest on the balance on top: the first instalment of each stretch is its largest.
 * - `step`: an EMI that rises by a step each year, with the income taken to rise as much (the applicants say how much).
 * A property under construction: no instalment till possession; the interest is paid each month (it must fit the room
 * then) or added to the loan. Every schedule is REPAY1's (`schedule.ts`, one engine for every tool), and every instalment
 * in it is held inside its month's room; every figure is worked again in `eligibility-check.ts`.
 *
 * A missing fact is never taken as 0 (rule 14): each figure shows from the facts it needs, and the result names what it
 * leaves out (D-UX-358). Running EMIs left blank: the figures stand "before running EMIs", provisional.
 */
import DATA from './data/eligibility.json';
import { isSchedule, repaymentSchedule, type Plan, type Schedule } from './schedule';

export type IncomeKind = 'salary' | 'director' | 'business' | 'profession' | 'share' | 'remuneration' | 'capital' | 'commission'
  | 'exempt' | 'pension' | 'farm' | 'interest' | 'rent' | 'future' | 'other' | 'cash';
export type LoanKind = 'home' | 'property' | 'vehicle' | 'personal';
export type Counts = 'full' | 'rent' | 'future' | 'none';
export type WayId = 'emi' | 'tiered' | 'principal' | 'step';
export const WAYS: WayId[] = ['emi', 'tiered', 'principal', 'step'];

export interface IncomeRule { id: IncomeKind; label: string; period: 'month' | 'year' | 'value'; counts: Counts; exit: 'retire' | 'self'; hint: string; why: string }
export interface LoanRule { id: LoanKind; label: string; maxYears: number; why: string }

export const INCOMES = DATA.incomes as IncomeRule[];
export const LOANS = DATA.loans as LoanRule[];
export const TAKE_HOME = DATA.takeHome;
export const FUTURE_RENT = DATA.futureRent;
export const EXIT = DATA.exit;
export const TIERS = DATA.tiers;
export const COUNTED = DATA.counted;
export const RENT = DATA.rent;
export const MORATORIUM = DATA.moratorium;
export const APPLICANTS_MOST = DATA.applicantsMost;
export const ROUND_TO = DATA.round.to;
export const ELIG_DATA = { date: DATA.date, reviewBy: DATA.reviewBy, source: DATA.source, status: DATA.status };

export const incomeRule = (k: IncomeKind) => INCOMES.find((i) => i.id === k)!;
export const loanRule = (k: LoanKind) => LOANS.find((l) => l.id === k)!;

export interface IncomeLine {
  kind: IncomeKind;
  /** In the kind's period; future rent: the property's market value. */
  amount?: number;
  /** Rent: the municipal taxes paid on the property, a year (0 when none). */
  taxes?: number;
}
export interface Applicant {
  /** Age today, whole years. */
  age?: number;
  /** The employer's retirement age, asked when the applicant has a salary. */
  retireAge?: number;
  incomes: IncomeLine[];
}
/** A running loan that ends: its EMI (part of all the running EMIs) and the EMIs left to pay. */
export interface RunningEnd { emi?: number; monthsLeft?: number }
/** For future rent: does an applicant own a home, and do the applicants live in it? */
export type Home = 'own-live' | 'own-away' | 'none';
export interface EligInput {
  loan?: LoanKind;
  applicants: Applicant[];
  /** All EMIs running now, a month, all applicants together; undefined until typed (0 when none). */
  running?: number;
  /** Of the running EMIs, those that end, each with the EMIs left (More options); the rest run through the loan. */
  ends?: RunningEnd[];
  ratePct?: number;
  /** The tenure wanted, whole years, the time to possession inside it; blank takes the longest allowed. */
  years?: number;
  wanted?: number;
  home?: Home;
  /** A property under construction: months to possession, and the interest till then paid or added to the loan. */
  build?: { months?: number; interest?: 'paid' | 'added' };
  /** The step-up way: the EMI's rise a year in %, the income taken to rise as much. */
  stepPct?: number;
}

export type Missing = 'income' | 'loan' | 'age' | 'retire' | 'rate' | 'running' | 'taxes' | 'home' | 'build' | 'ends';

/** One income as a lender counts it, a month, and the months it counts (from the loan's start, month 1). */
export interface CountedLine {
  who: number; kind: IncomeKind; label: string; amount: number; period: IncomeRule['period'];
  /** A month as given (future rent: the yearly 4% of the market value, a month). */
  monthly: number;
  /** Counted a month. */
  counted: number;
  /** Why this much counts. */
  why: string;
  /** The first and last month it counts; `to` once the applicant's age (and retirement age) is known. */
  from: number; to?: number; exitAge?: number;
  /** Why a line counts nothing (yet). */
  out?: 'taxes' | 'home' | 'notHome' | 'cash' | 'build';
}

/** A stretch of months with the same room: the income counted, what the applicants keep, the running EMIs, the room. */
export interface Stretch { from: number; to: number; income: number; keep: number; running: number; room: number; who: number[] }

/** A tier of a way: months `from` to `to` (of the loan), the instalment(s) in it, the stretch of income behind it. */
export interface Tier extends Stretch {
  months: number; first: number; last: number;
  /** Tiers: the tier's EMI (its room) over its months, worth this today at the rate (the loan is their sum, rounded down). */
  value?: number;
}

export interface Way {
  id: WayId;
  largest: number;
  /** Months from the loan's start to its last instalment, the time to possession inside. */
  months: number;
  instalments: number;
  tiers: Tier[];
  first: number; last: number;
  schedule: Schedule;
  /** All interest over the loan (added interest included). */
  interest: number;
  /** What the room carries, before rounding down: the loan is this, rounded down to the thousand (and lowered if need be). */
  worth: number;
  /** One EMI: the least room over its months, the EMI before rounding. */
  room?: number;
  /** Interest added till possession: what the instalments are worth at possession (the loan today is less by that interest). */
  atPossession?: number;
  /** Interest paid till possession: the most whose interest fits each month's room then, when it holds the loan down. */
  paidCap?: number;
  /** Lowered below the thousand under `worth` so that every instalment, rounded up to the rupee, fits its month's room. */
  lowered: boolean;
}

export interface Eligibility {
  lines: CountedLine[];
  /** The income counted, what is kept, the running EMIs and the room, in the first month an instalment falls. */
  counted?: number; keep?: number; running?: number; room?: number;
  /** Months to possession (0 when ready). */
  hold: number;
  /** The longest the loan may run, months: by the loan, by the tenure asked, and by the last exit. */
  horizon?: { months: number; byLoan: number; asked?: number; byExit?: number; sets: 'loan' | 'asked' | 'exit' };
  stretches: Stretch[];
  ways: Partial<Record<WayId, Way>>;
  /** The way the answer leads with: tiers when they add the share in the data (10%) or more, else one EMI. */
  main?: WayId;
  /** What tiers add to the one-EMI loan, when they add anything. */
  more?: number; morePct?: number;
  wanted?: { amount: number; fits: boolean; emi: number; months: number; need: number; incomeNeeded: number; more: number; income: number; running: number };
  missing: Missing[];
  provisional: boolean;
  noRoom?: boolean;
  noTenure?: boolean;
  /** Every income given is one a lender never counts (cash, or future rent while the applicants live away from their home). */
  nothingCounts?: boolean;
  /** The first month an instalment falls, as one bar: kept, running EMIs, the main way's instalment, and what is left. */
  split?: { keep: number; running: number; emi: number; left: number };
}

/** A month's figure from an amount in its period (future rent: 4% a year of the value). */
export const monthly = (amount: number, period: IncomeRule['period']) =>
  period === 'year' ? amount / 12 : period === 'value' ? (amount * FUTURE_RENT.yieldPct) / 100 / 12 : amount;

/** What the applicants keep a month out of the income counted: 40% up to ₹15 lakh a year, ₹50,000 a month above. */
export function keepOf(income: number): number {
  return income <= TAKE_HOME.upToYear / 12 ? (income * TAKE_HOME.pct) / 100 : TAKE_HOME.aboveMonth;
}

/** The least income counted a month that leaves `need` for EMIs after what is kept (keepOf inverted). */
export function incomeFor(need: number): number {
  if (need <= 0) return 0;
  const edge = TAKE_HOME.upToYear / 12, atEdge = edge - keepOf(edge);
  return need <= atEdge ? need / (1 - TAKE_HOME.pct / 100) : need + TAKE_HOME.aboveMonth;
}

/** The value today of n monthly ₹1 at r a month (a(n, r)), 0 for n ≤ 0. */
export const annuity = (n: number, r: number) => (n <= 0 ? 0 : r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r);

const ok = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

/** Each income line counted, with the months it counts. */
export function countLines(i: EligInput, missing: Missing[] = []): CountedLine[] {
  const hold = i.build ? i.build.months : 0;
  const out: CountedLine[] = [];
  i.applicants.forEach((a, w) => {
    for (const l of a.incomes) {
      if (!ok(l.amount) || l.amount <= 0) continue;
      const r = incomeRule(l.kind), m = monthly(l.amount, r.period);
      const line: CountedLine = { who: w + 1, kind: l.kind, label: r.label, amount: l.amount, period: r.period, monthly: m, counted: 0, why: r.why, from: 1 };
      if (r.counts === 'full') line.counted = (m * COUNTED.verifiablePct) / 100;
      else if (r.counts === 'none') { line.counted = (m * COUNTED.cashPct) / 100; line.out = 'cash'; }
      else if (r.counts === 'rent') {
        if (!ok(l.taxes) || l.taxes < 0) { line.out = 'taxes'; if (!missing.includes('taxes')) missing.push('taxes'); }
        else line.counted = Math.max(0, m - l.taxes / 12);
      } else {
        // Future rent: only when an applicant owns the home the applicants live in, and from possession.
        if (!i.home) { line.out = 'home'; if (!missing.includes('home')) missing.push('home'); }
        else if (i.home !== 'own-live') line.out = 'notHome';
        else if (!ok(hold)) { line.out = 'build'; }
        else { line.counted = (m * FUTURE_RENT.countedPct) / 100; line.from = hold + 1; }
      }
      // To the applicant's exit: 75 for a business or a profession, the retirement age entered for a salary.
      const exitAge = r.exit === 'retire' ? a.retireAge : EXIT.self.age;
      if (ok(a.age) && ok(exitAge)) { line.exitAge = exitAge; line.to = Math.max(0, (exitAge - a.age) * 12); }
      out.push(line);
    }
  });
  return out;
}

/** The plan: income lines, running EMIs by month, the stretches of equal room up to the horizon. */
interface Layout { lines: CountedLine[]; hold: number; H: number; running: number; roomAt: (t: number, grow?: number) => number; at: (t: number) => Stretch }

function layout(i: EligInput, lines: CountedLine[], H: number, hold: number): Layout {
  const running = i.running ?? 0;
  const ends = (i.ends ?? []).filter((e) => ok(e.emi) && e.emi > 0 && ok(e.monthsLeft) && e.monthsLeft >= 0);
  // A line whose applicant's age is not yet typed counts with no end: no way is worked until every end is known.
  const live = lines.filter((l) => l.counted > 0);
  const runAt = (t: number) => running - ends.filter((e) => (e.monthsLeft as number) < t).reduce((s, e) => s + (e.emi as number), 0);
  const at = (t: number): Stretch => {
    const on = live.filter((l) => l.from <= t && t <= (l.to ?? Infinity));
    const income = on.reduce((s, l) => s + l.counted, 0), keep = keepOf(income), run = runAt(t);
    return { from: t, to: t, income, keep, running: run, room: income - keep - run, who: [...new Set(on.map((l) => l.who))] };
  };
  // `grow`: the income × grow (the step-up way's income a year on); the running EMIs stay as they are.
  const roomAt = (t: number, grow = 1) => {
    const s = at(t), g = s.income * grow;
    return g - keepOf(g) - s.running;
  };
  return { lines, hold, H, running, roomAt, at };
}

/** Months of equal room, merged, from month 1 to H. */
function stretchesOf(L: Layout): Stretch[] {
  const out: Stretch[] = [];
  for (let t = 1; t <= L.H; t++) {
    const s = L.at(t), last = out[out.length - 1];
    if (last && Math.abs(last.room - s.room) < 1e-9 && Math.abs(last.income - s.income) < 1e-9 && last.who.join() === s.who.join()) last.to = t;
    else out.push(s);
  }
  return out;
}

/** The loan each way carries before rounding, with its tenure (months from the start) and, for tiers, the cuts. */
interface Raw { L: number; T: number; free: number; low?: number; cuts?: { from: number; to: number; emi: number }[] }

function rawWays(L: Layout, r: number, interest: 'paid' | 'added' | undefined, step?: number): Partial<Record<WayId, Raw>> {
  const M = L.hold, H = L.H, v = 1 / (1 + r);
  const hol = M > 0 && interest === 'added' ? Math.pow(v, M) : 1;
  // Interest paid till possession must fit each month's room then: L × r ≤ room.
  let paidCap = Infinity;
  if (M > 0 && interest === 'paid') for (let t = 1; t <= M; t++) paidCap = Math.min(paidCap, r > 0 ? Math.max(0, L.roomAt(t)) / r : Infinity);
  const cap = (x: number) => Math.max(0, Math.min(x, paidCap));
  const room = Array.from({ length: H + 1 }, (_, t) => (t === 0 ? 0 : L.roomAt(t)));
  const out: Partial<Record<WayId, Raw>> = {};

  // One EMI: the tenure whose least room × a(n) is the most; on a tie (a cap), the longer, for the smaller EMI.
  let best: Raw = { L: 0, T: 0, free: 0 };
  for (let T = M + 1, low = Infinity; T <= H; T++) {
    low = Math.min(low, room[T]);
    if (low <= 0) break;
    const free = low * annuity(T - M, r) * hol, x = cap(free);
    if (x > best.L - 1e-6) best = { L: x, T, free, low };
  }
  if (best.L > 0) out.emi = best;

  // Tiers: the stretches of positive room after possession, cut into at most four tiers, each at its least room (exact,
  // by trying every cut: a tier's value is its EMI × (a(end − M) − a(start − 1 − M))).
  const segs = stretchesOf(L).map((s) => ({ ...s, from: Math.max(s.from, M + 1) })).filter((s) => s.to > M);
  const pos: typeof segs = [];
  for (const s of segs) { if (s.room <= 0) break; pos.push(s); }
  if (pos.length) {
    const span = (i: number, j: number) => annuity(pos[j].to - M, r) - annuity(pos[i].from - 1 - M, r);
    const lowOf = (i: number, j: number) => Math.min(...pos.slice(i, j + 1).map((s) => s.room));
    const K = TIERS.most, S = pos.length;
    // best[k][j]: the most value from tiers 1..k covering stretches 0..j, with the cut that gives it.
    const val: number[][] = Array.from({ length: K + 1 }, () => Array(S).fill(-Infinity));
    const from: number[][] = Array.from({ length: K + 1 }, () => Array(S).fill(-1));
    for (let j = 0; j < S; j++) { val[1][j] = lowOf(0, j) * span(0, j); from[1][j] = 0; }
    for (let k = 2; k <= K; k++) for (let j = 0; j < S; j++) for (let i = 1; i <= j; i++) {
      const x = val[k - 1][i - 1] + lowOf(i, j) * span(i, j);
      if (x > val[k][j] + 1e-6) { val[k][j] = x; from[k][j] = i; }
    }
    let bk = 1, bj = 0;
    for (let k = 1; k <= K; k++) for (let j = 0; j < S; j++) if (val[k][j] > val[bk][bj] + 1e-6) { bk = k; bj = j; }
    const cuts: { from: number; to: number; emi: number }[] = [];
    for (let k = bk, j = bj; k >= 1; k--) { const i = from[k][j]; cuts.unshift({ from: pos[i].from, to: pos[j].to, emi: lowOf(i, j) }); j = i - 1; }
    out.tiered = { L: cap(val[bk][bj] * hol), T: pos[bj].to, free: val[bk][bj] * hol, cuts };
  }

  // Equal principal: instalment j (month M + j) is B/n × (1 + r(n − j + 1)), the largest at each stretch's start.
  best = { L: 0, T: 0, free: 0 };
  for (let T = M + 1; T <= H; T++) {
    const n = T - M;
    let B = Infinity;
    for (let t = M + 1; t <= T; t++) {
      if (room[t] <= 0) { B = 0; break; }
      if (t === M + 1 || room[t] !== room[t - 1]) B = Math.min(B, (room[t] * n) / (1 + r * (n - (t - M) + 1)));
    }
    if (B <= 0) break;
    const x = cap(B * hol);
    if (x > best.L - 1e-6) best = { L: x, T, free: B * hol };
  }
  if (best.L > 0) out.principal = best;

  // Step-up: the EMI of repayment year y is EMI₀ × (1 + s)^y; the income rises as much, so EMI₀ ≤ room(y) ÷ (1 + s)^y.
  if (step !== undefined) {
    const s = step / 100;
    best = { L: 0, T: 0, free: 0 };
    let e0 = Infinity, sum = 0;
    for (let T = M + 1; T <= H; T++) {
      const j = T - M, y = Math.floor((j - 1) / 12), g = Math.pow(1 + s, y);
      e0 = Math.min(e0, L.roomAt(T, g) / g);
      if (e0 <= 0) break;
      sum += g * Math.pow(v, j);
      const x = cap(e0 * sum * hol);
      if (x > best.L - 1e-6) best = { L: x, T, free: e0 * sum * hol };
    }
    if (best.L > 0) out.step = best;
  }
  return out;
}

/** The way's schedule (REPAY1's engine), the loan rounded down to the thousand and lowered until every instalment, and
 * any interest paid till possession, fits its month's room. */
function fitWay(id: WayId, raw: Raw, L: Layout, ratePct: number, interest: 'paid' | 'added' | undefined, step?: number): Way | undefined {
  const r = ratePct / 1200, hol = L.hold > 0 && interest === 'added' ? Math.pow(1 + r, -L.hold) : 1;
  const M = L.hold, T = raw.T;
  const plan = (amount: number): Plan => {
    const p: Plan = { amount, ratePct, tenureMonths: T, holidayMonths: M, every: 1, kind: 'emi', ...(M > 0 ? { holidayInterest: interest } : {}) };
    if (id === 'principal') p.kind = 'equal-principal';
    if (id === 'step') { p.kind = 'step'; p.stepPct = step; }
    if (id === 'tiered' && raw.cuts && raw.cuts.length > 1) {
      p.kind = 'tiered';
      p.tiers = raw.cuts.map((c, k) => (k < raw.cuts!.length - 1 ? { count: c.to - c.from + 1, instalment: Math.floor(c.emi) } : { count: c.to - c.from + 1 }));
    }
    return p;
  };
  const roomFor = (t: number) => {
    if (id !== 'step' || t <= M) return L.roomAt(t);
    const g = Math.pow(1 + (step as number) / 100, Math.floor((t - M - 1) / 12));
    return L.roomAt(t, g);
  };
  const fits = (s: Schedule) => s.rows.every((row) => row.paid <= roomFor(row.k) + 1e-9);
  const top = Math.floor(raw.L / ROUND_TO) * ROUND_TO;
  let amount = top, tries = 0;
  while (amount > 0) {
    const s = repaymentSchedule(plan(amount));
    if (isSchedule(s) && fits(s)) return wayOf(id, amount, s, L, raw, r, hol, amount < top);
    amount -= tries++ < 100 ? ROUND_TO : Math.max(ROUND_TO, Math.floor(amount / 100 / ROUND_TO) * ROUND_TO);
  }
  return undefined;
}

function wayOf(id: WayId, largest: number, s: Schedule, L: Layout, raw: Raw, r: number, hol: number, lowered: boolean): Way {
  const M = L.hold;
  const inst = s.rows.filter((r) => r.instalment);
  // The tiers: the cuts for the tiered way; else each stretch of income the instalments fall in.
  const bounds = id === 'tiered' && raw.cuts
    ? raw.cuts.map((c) => [c.from, c.to])
    : stretchesOf(L).filter((x) => x.to > L.hold && x.from <= raw.T).map((x) => [Math.max(x.from, L.hold + 1), Math.min(x.to, raw.T)]);
  const tiers: Tier[] = bounds.map(([from, to]) => {
    const rows = inst.filter((r) => r.k >= from && r.k <= to), at = L.at(from);
    // A tier's stretch: its least room (the income and the running EMIs of the month that sets it).
    let low = at;
    for (let t = from; t <= to; t++) { const x = L.at(t); if (x.room < low.room) low = x; }
    const tier: Tier = { ...low, from, to, months: to - from + 1, who: at.who, first: rows[0]?.paid ?? 0, last: rows[rows.length - 1]?.paid ?? 0 };
    if (id === 'tiered') tier.value = low.room * (annuity(to - M, r) - annuity(from - 1 - M, r)) * hol;
    return tier;
  });
  const w: Way = { id, largest, months: raw.T, instalments: inst.length, tiers, first: s.first, last: s.last, schedule: s, interest: s.interest, worth: raw.L, lowered };
  if (id === 'emi') w.room = raw.low;
  if (hol < 1) w.atPossession = raw.free / hol;
  if (raw.L < raw.free - 1e-6) w.paidCap = raw.L;
  return w;
}

export function eligibility(i: EligInput): Eligibility {
  const missing: Missing[] = [];
  const hold = i.build ? i.build.months : 0;
  const lines = countLines(i, missing);
  if (!lines.length) missing.push('income');
  if (!i.loan) missing.push('loan');
  if (i.applicants.some((a) => a.incomes.some((l) => ok(l.amount) && l.amount > 0) && !ok(a.age))) missing.push('age');
  if (i.applicants.some((a) => a.incomes.some((l) => ok(l.amount) && l.amount > 0 && incomeRule(l.kind).exit === 'retire') && !ok(a.retireAge))) missing.push('retire');
  if (i.ratePct === undefined) missing.push('rate');
  if (i.running === undefined) missing.push('running');
  if (i.build && (!ok(i.build.months) || !i.build.interest)) missing.push('build');
  const ends = i.ends ?? [];
  if (ends.some((e) => !ok(e.emi) || !ok(e.monthsLeft)) || ends.reduce((s, e) => s + (e.emi ?? 0), 0) > (i.running ?? 0) + 1e-9) missing.push('ends');
  const order: Missing[] = ['loan', 'income', 'age', 'retire', 'taxes', 'home', 'running', 'rate', 'build', 'ends'];
  missing.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const M = ok(hold) ? hold : 0;
  const out: Eligibility = { lines, hold: M, stretches: [], ways: {}, missing, provisional: missing.length > 0 };
  if (!lines.length) return out;
  if (lines.every((l) => l.out === 'cash' || l.out === 'notHome')) out.nothingCounts = true;

  // The longest the loan may run: by the loan, the tenure asked, and the last month any income counts.
  const byLoan = i.loan ? loanRule(i.loan).maxYears * 12 : undefined;
  const asked = ok(i.years) && i.years > 0 ? i.years * 12 : undefined;
  const ends_ = lines.filter((l) => l.counted > 0).map((l) => l.to);
  const byExit = ends_.length && ends_.every((x) => x !== undefined) ? Math.max(...(ends_ as number[])) : undefined;
  // Before the loan or the ages are known, the room of the first month still shows.
  const H = Math.min(...[byLoan, asked, byExit].filter(ok), 12 * 100);
  const L = layout(i, lines, Math.max(H, M + 1), M);
  const s0 = L.at(M + 1);
  Object.assign(out, { counted: s0.income, keep: s0.keep, running: i.running, room: s0.room });
  if (s0.income > 0 && s0.room <= 0) out.noRoom = true;
  if (byLoan !== undefined && byExit !== undefined) {
    const sets = asked !== undefined && asked <= Math.min(byLoan, byExit) ? 'asked' : byExit < byLoan ? 'exit' : 'loan';
    out.horizon = { months: H, byLoan, asked, byExit, sets };
    if (H <= M) out.noTenure = true;
  }
  if (!out.horizon || out.noTenure || i.ratePct === undefined || (i.build && missing.includes('build'))) return out;

  out.stretches = stretchesOf(L).filter((x) => x.to > M);
  const r = i.ratePct / 1200, interest = i.build?.interest;
  const step = ok(i.stepPct) && i.stepPct > 0 && i.stepPct <= 50 ? i.stepPct : undefined;
  const raw = rawWays(L, r, interest, step);
  for (const id of WAYS) {
    const x = raw[id];
    if (!x) continue;
    // One tier is the one EMI: tiers only when they cut the loan into two or more.
    if (id === 'tiered' && (!x.cuts || x.cuts.length < 2)) continue;
    const w = fitWay(id, x, L, i.ratePct, interest, step);
    if (w) out.ways[id] = w;
  }
  // Tiers that add nothing (the interest paid till possession caps every way alike) are not a way of their own.
  if (out.ways.tiered && out.ways.emi && out.ways.tiered.largest <= out.ways.emi.largest) delete out.ways.tiered;
  const e = out.ways.emi, t = out.ways.tiered;
  if (!e && !t) out.noRoom = true;
  if (e && t && t.largest > e.largest) {
    out.more = t.largest - e.largest;
    out.morePct = (out.more / e.largest) * 100;
  }
  out.main = t && (!e || (out.morePct ?? 0) >= TIERS.mainFromPct) ? 'tiered' : e ? 'emi' : undefined;
  if (out.main) {
    const first = out.ways[out.main]!.schedule.rows.find((row) => row.k === M + 1)?.paid ?? 0;
    out.split = { keep: s0.keep, running: s0.running, emi: first, left: s0.room - first };
  }

  // The loan wanted: against the main way's loan; its EMI over the one-EMI tenure (or the longest), and when it does not
  // fit, the income counted a month that would carry it in that tenure's tightest month.
  if (ok(i.wanted) && i.wanted > 0) {
    const T = e?.months ?? L.H;
    const p: Plan = { amount: i.wanted, ratePct: i.ratePct, tenureMonths: T, holidayMonths: M, every: 1, kind: 'emi', ...(M > 0 ? { holidayInterest: interest } : {}) };
    const s = repaymentSchedule(p);
    if (isSchedule(s)) {
      let low = L.at(M + 1);
      for (let k = M + 1; k <= T; k++) { const x = L.at(k); if (x.room < low.room) low = x; }
      const main = out.main ? out.ways[out.main]! : undefined;
      const incomeNeeded = Math.ceil(incomeFor(s.first + low.running) - 1e-9);
      out.wanted = { amount: i.wanted, fits: Boolean(main && i.wanted <= main.largest), emi: s.first, months: T, need: s.first + low.running, incomeNeeded,
        more: Math.max(0, Math.ceil(incomeNeeded - low.income - 1e-9)), income: low.income, running: low.running };
    }
  }
  return out;
}
