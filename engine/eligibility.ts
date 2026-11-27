/**
 * Loan eligibility from income (ELIG1, D-BIZ-32): the largest loan a borrower's income carries, from every kind of income,
 * and what income a wanted loan would need. Pure: no DOM. The levels (FOIR, the share of each income counted, the longest
 * tenure by loan and by age) live in `data/eligibility.json`, unverified planning levels (rule 13). Every figure is worked
 * again by another route in `eligibility-check.ts`; the page shows none that disagree (rule 12, money-maths-checks).
 *
 * A missing fact is never taken as 0 (rule 14): each figure shows from the facts it needs, and the result names what it
 * leaves out (D-UX-358). Running EMIs left blank: the figures stand "before running EMIs", provisional.
 */
import DATA from './data/eligibility.json';
import { emi, principalFromEmi } from './util';

export type IncomeKind = 'salary' | 'variable' | 'business' | 'rent' | 'pension' | 'farm' | 'interest' | 'coborrower' | 'other';
export type LoanKind = 'home' | 'property' | 'vehicle' | 'personal';
export type AgeRule = 'salaried' | 'self' | 'pension';

export interface IncomeRule { id: IncomeKind; label: string; period: 'month' | 'year'; share: number; hint: string; why: string; age: AgeRule }
export interface LoanRule { id: LoanKind; label: string; maxYears: number; why: string }

export const INCOMES = DATA.incomes as IncomeRule[];
export const LOANS = DATA.loans as LoanRule[];
export const FOIR_BANDS = DATA.foir.bands as { upTo?: number; pct: number }[];
export const AGE_AT_END = DATA.ageAtEnd as unknown as Record<AgeRule, { age: number; why: string }>;
export const ROUND_TO = DATA.round.to;
export const ELIG_DATA = { date: DATA.date, reviewBy: DATA.reviewBy, source: DATA.source, status: DATA.status };

export const incomeRule = (k: IncomeKind) => INCOMES.find((i) => i.id === k)!;
export const loanRule = (k: LoanKind) => LOANS.find((l) => l.id === k)!;

export interface IncomeLine { kind: IncomeKind; amount?: number }
export interface EligInput {
  loan?: LoanKind;
  incomes: IncomeLine[];
  /** All EMIs running now, a month; undefined until typed (0 when none). */
  running?: number;
  /** The borrower's age today, whole years (the elder's, with a co-borrower). */
  age?: number;
  ratePct?: number;
  /** The tenure wanted, whole years; blank takes the longest allowed. */
  years?: number;
  /** The loan the borrower wants, if any. */
  wanted?: number;
}

export interface CountedLine { kind: IncomeKind; label: string; amount: number; period: 'month' | 'year'; monthly: number; share: number; counted: number }

export type Missing = 'income' | 'loan' | 'age' | 'rate' | 'running';

export interface Eligibility {
  lines: CountedLine[];
  /** The income a lender counts, a month. */
  counted?: number;
  foirPct?: number;
  /** All EMIs the counted income may carry, a month. */
  cap?: number;
  running?: number;
  /** What is left for the new loan's EMI, a month: cap less running EMIs (or the cap, before running EMIs). */
  room?: number;
  tenure?: { years: number; byLoan: number; byAge?: number; ageAtEnd?: number; ageWhy?: string; asked?: number; capped: boolean; sets: 'asked' | 'loan' | 'age' };
  months?: number;
  /** The largest loan, rounded down to ROUND_TO, and its EMI (rounded up to the rupee, as banks do). */
  largest?: number;
  largestEmi?: number;
  /** The share of counted income all EMIs take with the largest loan. */
  usedPct?: number;
  /** The income counted left after running EMIs and the new EMI (the largest loan's, or the whole room before a loan shows). */
  rest?: number;
  /** The income counted, as one bar: running EMIs (no more than the income), the new EMI, and the rest. */
  split?: { running: number; emi: number; rest: number };
  /** The wanted loan: its EMI, all EMIs with it (need), and the least income counted a month that carries them, rounded up
   * to the rupee, with how much more that is (or the room to spare). */
  wanted?: { amount: number; emi: number; fits: boolean; need: number; incomeNeeded: number; more: number; spare: number };
  /** Facts not yet given, in the order asked. */
  missing: Missing[];
  /** Every figure here is from the facts given; true when something is left out. */
  provisional: boolean;
  /** No room at all: the running EMIs already take the cap. */
  noRoom?: boolean;
  /** The age leaves no tenure: the borrower is already at the age the loan must end by. */
  noTenure?: boolean;
}

/** A month's figure from an amount in its period. */
export const monthly = (amount: number, period: 'month' | 'year') => (period === 'year' ? amount / 12 : amount);

export function foirFor(counted: number): number {
  for (const b of FOIR_BANDS) if (b.upTo === undefined || counted <= b.upTo) return b.pct;
  return FOIR_BANDS[FOIR_BANDS.length - 1].pct;
}

/**
 * The least income counted a month whose FOIR cap carries `need` a month of EMIs. The cap (income × FOIR) only rises with
 * income, so each band is tried in turn: the income that meets the need at the band's FOIR, or the band's start when that
 * falls below it (the FOIR steps up there).
 */
export function incomeFor(need: number): number {
  let from = 0;
  for (const b of FOIR_BANDS) {
    const at = Math.max(need / (b.pct / 100), from);
    if (b.upTo === undefined || at <= b.upTo) return at;
    from = b.upTo + 0.01;
  }
  return need / (FOIR_BANDS[FOIR_BANDS.length - 1].pct / 100);
}

/** Where most of the counted income comes from sets the age at the loan's end (salary to retirement, a pension longer). */
export function ageRuleOf(lines: CountedLine[]): AgeRule {
  const by: Record<AgeRule, number> = { salaried: 0, self: 0, pension: 0 };
  for (const l of lines) by[incomeRule(l.kind).age] += l.counted;
  return (Object.keys(by) as AgeRule[]).reduce((a, b) => (by[b] > by[a] ? b : a), 'salaried');
}

export function eligibility(i: EligInput): Eligibility {
  const missing: Missing[] = [];
  const lines: CountedLine[] = i.incomes.filter((l) => l.amount !== undefined && l.amount > 0).map((l) => {
    const r = incomeRule(l.kind), m = monthly(l.amount!, r.period);
    return { kind: l.kind, label: r.label, amount: l.amount!, period: r.period, monthly: m, share: r.share, counted: (m * r.share) / 100 };
  });
  if (!lines.length) missing.push('income');
  if (!i.loan) missing.push('loan');
  if (i.age === undefined) missing.push('age');
  if (i.ratePct === undefined) missing.push('rate');
  if (i.running === undefined) missing.push('running');
  const out: Eligibility = { lines, missing, provisional: missing.length > 0 };
  if (!lines.length) return out;

  const counted = lines.reduce((s, l) => s + l.counted, 0);
  const foirPct = foirFor(counted), cap = (counted * foirPct) / 100;
  const running = i.running ?? 0;
  Object.assign(out, { counted, foirPct, cap, running: i.running, room: Math.max(0, cap - running) });
  if (cap - running <= 0) out.noRoom = true;

  if (i.loan) {
    const byLoan = loanRule(i.loan).maxYears;
    const rule = ageRuleOf(lines), end = AGE_AT_END[rule];
    const byAge = i.age === undefined ? undefined : Math.max(0, end.age - i.age);
    const most = Math.min(byLoan, byAge ?? byLoan);
    const asked = i.years;
    const years = asked !== undefined ? Math.min(asked, most) : most;
    const sets = asked !== undefined && asked <= most ? 'asked' : byAge !== undefined && byAge < byLoan ? 'age' : 'loan';
    out.tenure = { years, byLoan, byAge, ageAtEnd: byAge === undefined ? undefined : end.age, ageWhy: byAge === undefined ? undefined : end.why,
      asked, capped: asked !== undefined && asked > most, sets };
    out.months = years * 12;
    if (years <= 0) out.noTenure = true;
  }

  // What is left of the income counted once running EMIs (never more than the income) and the room are taken.
  out.rest = Math.max(0, counted - Math.min(counted, running) - out.room!);
  if (out.months && i.ratePct !== undefined) {
    const n = out.months, r = i.ratePct;
    if (!out.noRoom) {
      let largest = Math.floor(principalFromEmi(out.room!, r, n) / ROUND_TO) * ROUND_TO;
      while (largest > 0 && emi(largest, r, n) > out.room!) largest -= ROUND_TO;
      if (largest > 0) {
        out.largest = largest;
        out.largestEmi = emi(largest, r, n);
        out.usedPct = ((out.largestEmi + running) / counted) * 100;
        out.rest = counted - running - out.largestEmi;
      } else { out.noRoom = true; out.rest = counted - Math.min(counted, running); }
    }
    if (i.wanted !== undefined && i.wanted > 0) {
      const e = emi(i.wanted, r, n), need = e + running, incomeNeeded = Math.ceil(incomeFor(need) - 1e-9);
      out.wanted = { amount: i.wanted, emi: e, fits: need <= cap, need, incomeNeeded, more: Math.max(0, Math.ceil(incomeNeeded - counted - 1e-9)), spare: Math.max(0, cap - need) };
    }
  }
  // No tenure: no new EMI can run, so the room joins the rest.
  if (out.noTenure) out.rest = counted - Math.min(counted, running);
  out.split = { running: Math.min(running, counted), emi: out.largestEmi ?? (out.noRoom || out.noTenure ? 0 : out.room!), rest: out.rest! };
  return out;
}
