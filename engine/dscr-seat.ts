/**
 * One arrangement of a DSCR case (DESK-DSCR): the levers of the desk's cockpit, each at a value, written into the case
 * and run through the whole statement (`planStatement`, worked twice). A press tries it harder: a dearer rate, a lower
 * profit, less cash, more taken out. Nothing here decides anything; engine/dscr-officer.ts does.
 */
import { loanNeeds, planStatement, type Plan, type ProjectionYear, type Statement } from './dscr';
import type { DscrCase } from './dscr-plan';
import { rateRaised } from './lender';
import { PERIOD_MONTHS, fyAfter, instalmentsIn, termMonths, type LoanTerms, type RepaymentStyle } from './loan';
import { LEVELS } from './ratios';

/** Each lever at its value; one left out stays as entered. */
export interface DscrSeat {
  amount?: number; ratePct?: number;
  /** Months in all, the moratorium in them. */
  tenure?: number; moratorium?: number; style?: RepaymentStyle;
  /** The first year's profit before interest, depreciation and tax, and its growth a year, percent. */
  profit?: number; growth?: number;
  /** Taken out by the owner a month. */
  drawings?: number;
}
export type DscrSeatId = keyof DscrSeat;
/** A test on the arrangement: points on the rate, percent off the profit or the cash, rupees a month more taken out or spent. */
export interface DscrPress { ratePoints?: number; profitPct?: number; cashPct?: number; drawings?: number; cost?: number }

/** The growth a year the entered profits rise by, when every year's rises by the same; percent, to the hundredth. */
export function growthIn(proj: ProjectionYear[]): number | undefined {
  const p = proj.map((y) => y.pbdit as number);
  if (p.length < 2 || !p.every((v) => Number.isFinite(v)) || !(p[0] > 0)) return undefined;
  const g = Math.round((p[1] / p[0] - 1) * 10000) / 100;
  return p.every((v, i) => Math.abs(v - p[0] * (1 + g / 100) ** i) <= 1e-6 * Math.abs(v) + 1) ? g : undefined;
}

export type SeatRead = Required<Omit<DscrSeat, 'growth'>> & { growth?: number };
/** The case's own levers, as entered. */
export function seatRead(c: DscrCase): SeatRead {
  const g = growthIn(c.proj);
  return {
    amount: c.loan.amount, ratePct: c.loan.ratePct, tenure: termMonths(c.loan), moratorium: c.loan.moratoriumMonths, style: c.loan.style,
    profit: c.proj[0]?.pbdit ?? 0, drawings: (c.proj[0]?.drawings ?? 0) / 12, ...(g === undefined ? {} : { growth: g }),
  };
}

/** The most months the tenure may run, and the fewest of instalments after the moratorium (ratios.json `term`). */
export const LONGEST = LEVELS.term.longestMonths;
export const SHORTEST = LEVELS.term.shortestMonths;

/** The case with a seat, and a press on it if any, written in; nothing when it cannot stand (a part instalment, less than
 * a year of them, a tenure past the longest, or years the entered figures do not reach). */
export function withDscrSeat(c: DscrCase, s: DscrSeat, press: DscrPress = {}): DscrCase | undefined {
  const L = c.loan, style = s.style ?? L.style, typedMonths = termMonths(L);
  // An EMI and a stepped repayment are worked by the month alone.
  const frequency = style === 'equal-principal' ? L.frequency : 'monthly';
  const moratoriumMonths = s.moratorium ?? L.moratoriumMonths, months = s.tenure ?? typedMonths;
  const instalments = instalmentsIn(months, moratoriumMonths, frequency), moved = s.tenure !== undefined || s.moratorium !== undefined;
  if (!Number.isInteger(instalments) || instalments < 1) return undefined;
  if (moved && (months - moratoriumMonths < SHORTEST || months > Math.max(LONGEST, typedMonths))) return undefined;
  let loan: LoanTerms = { ...L, amount: s.amount ?? L.amount, ratePct: s.ratePct ?? L.ratePct, moratoriumMonths, instalments, frequency, style };
  if (loanNeeds(loan).length) return undefined;
  if (press.ratePoints) loan = rateRaised(loan, press.ratePoints) as LoanTerms;
  const last = fyAfter(loan.disbursed, months - 1), end = c.proj[c.proj.length - 1]?.fy;
  if (!end || last > end) return undefined;
  const p0 = c.proj[0].pbdit as number, first = s.profit ?? p0, f = s.profit !== undefined && p0 > 0 ? s.profit / p0 : 1;
  const cut = (v: number) => v - (Math.abs(v) * (press.profitPct ?? 0)) / 100 - 12 * (press.cost ?? 0);
  const proj = c.proj.map((y, i) => {
    const grown = s.growth === undefined ? undefined : (1 + s.growth / 100) ** i;
    const pbdit = cut(grown !== undefined ? first * grown : i === 0 ? first : (y.pbdit as number) * f);
    // Working-capital interest that rises with the profit keeps rising with it (skill loan-cash-model, 6).
    const interest = grown !== undefined && c.interestGrows ? { interestOther: (c.proj[0].interestOther as number) * grown } : {};
    const drawn = s.drawings === undefined && !press.drawings ? {} : { drawings: (s.drawings === undefined ? y.drawings ?? 0 : s.drawings * 12) + 12 * (press.drawings ?? 0) };
    return { ...y, pbdit, ...interest, ...drawn };
  }).filter((y, i) => i < c.shown || y.fy <= last);
  return { ...c, proj, loan };
}

export interface DscrRun { c: DscrCase; plan: Plan; statement: Statement }
/** A seat run through the whole statement; nothing when it cannot be worked, or its two computations differ. */
export function runSeat(c: DscrCase, s: DscrSeat = {}, press: DscrPress = {}): DscrRun | undefined {
  const y = withDscrSeat(c, s, press);
  if (!y) return undefined;
  const r = planStatement(y.proj, y.loan, y.def, y.start);
  return 'statement' in r && seatCheck(c, s, press, y) ? { c: y, plan: r, statement: r.statement } : undefined;
}

/** The second computation of a seat: each lever read back off the case it was written into, the presses undone; the
 * growth year on year, never from the first year's power. */
export function seatCheck(c: DscrCase, s: DscrSeat, press: DscrPress, y: DscrCase): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) <= 0.01 + 1e-9 * Math.max(Math.abs(a), Math.abs(b));
  const was = seatRead(c), L = y.loan;
  if (L.amount !== (s.amount ?? was.amount) || L.moratoriumMonths + L.instalments * PERIOD_MONTHS[L.frequency] !== (s.tenure ?? was.tenure)) return false;
  if (L.moratoriumMonths !== (s.moratorium ?? was.moratorium) || L.style !== (s.style ?? was.style) || !near(L.ratePct - (press.ratePoints ?? 0), s.ratePct ?? was.ratePct)) return false;
  const k = (press.profitPct ?? 0) / 100, p0 = c.proj[0].pbdit as number;
  const back = (v: number) => { const x = v + 12 * (press.cost ?? 0); return x >= 0 ? x / (1 - k) : x / (1 + k); };
  return y.proj.every((r, i) => {
    const typed = c.proj[i].pbdit as number, before = i ? back(y.proj[i - 1].pbdit as number) : 0;
    const want = i === 0 ? s.profit ?? typed
      : s.growth !== undefined ? before + (before * s.growth) / 100
        : s.profit !== undefined && p0 > 0 ? typed + (typed * (s.profit - p0)) / p0 : typed;
    const took = (r.drawings ?? 0) - 12 * (press.drawings ?? 0);
    return (k >= 1 || near(back(r.pbdit as number), want)) && near(took, s.drawings === undefined ? c.proj[i].drawings ?? 0 : s.drawings * 12);
  });
}
