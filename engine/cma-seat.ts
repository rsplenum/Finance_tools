/**
 * The CMA's levers, each written into the projection's figures (and the money brought in into the estimate's as well), for
 * the credit officer's three arrangements, their margin of safety and the sliders (DESK-CMA; engine/cma-officer.ts).
 *
 * The limit sought is a figure the borrower sets: the bank borrowing at the projected year's end. Whatever else moves, the
 * cash takes up the difference, as in a real balance sheet; when the cash would go below nil the bank borrowing is raised
 * by the rest, and that rest is `short`, the money the arrangement lacks at that limit. Every figure is written to the
 * rupee and never kinder: costs, stock, debtors, interest and tax rounded up, creditors down. Interest moves with the
 * average borrowing at the year's own rate and the tax with the profit (engine/cma-plan.ts), worked again until they agree;
 * the reserves carry the profit after tax less the drawings. `seatCheck` works each of these again from the figures alone,
 * and a seat that fails it is not used. Pure, no DOM.
 */
import { cma, type Cma, type CmaInput, type CmaYear, type Figures } from './cma';
import { pbtOf } from './cma-ahead';
import { CMA_AS_TYPED, fund, interestAt, monthsRoom, planRate, retax, samePaid, SETTLE_MOST, withCmaLevers, type Paid } from './cma-plan';
import type { Blocked, Needs } from './dscr';

/** What the levers are set to; one left out is as typed. The limit, the money brought in and the drawings in rupees; the
 * days whole; the growth of sales over the estimate and the gross margin in tenths of a per cent; months more to repay
 * every term loan. */
export interface CmaSeat {
  limit?: number; /** Brought in by the estimate's year end; `capitalNext`, in the projected year itself. */ capital?: number; capitalNext?: number; quasi?: boolean; stockDays?: number; debtorDays?: number; creditorDays?: number;
  growth?: number; margin?: number; drawings?: number; months?: number;
}
export type SeatId = Exclude<keyof CmaSeat, 'quasi'>;
/** A change for the worse on top of a seat: sales down by a share, debtors slower by days, the gross margin down by points
 * of sales, the rates up by points. */
export interface CmaPress { salesPct?: number; debtorDays?: number; marginPoints?: number; ratePoints?: number }

const DAYS = 365, EPS = 1e-6;
const up = (v: number) => Math.ceil(v - EPS), down = (v: number) => Math.floor(v + EPS);
export const isCma = (r: Cma | Needs | Blocked): r is Cma => !('needs' in r) && !('blocked' in r);
export const lastOf = (r: Cma): CmaYear => r.years.at(-1) as CmaYear;
const cos = (f: Figures) => f.materials + f.otherDirect + f.depreciation;
export const grossPctOf = (f: Figures) => (f.sales > 0 ? ((f.sales - cos(f)) / f.sales) * 100 : undefined);
const liab = (f: Figures) => f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl;
const assetsButCash = (f: Figures) => f.netBlock + f.nonCurrent + f.stock + f.debtors + f.otherCa;

/** The levers as the figures typed have them: each one a slider can show, left out where the figures give it no meaning
 * (no sales to grow from, no materials for the creditors' days, no term loan to repay over longer). */
export function seatRead(x: CmaInput): Partial<Record<SeatId, number>> {
  const E = x.figures.est as Figures | undefined, P = x.figures.proj as Figures | undefined;
  if (!E || !P) return {};
  const g = grossPctOf(P);
  return {
    limit: P.bankWc, capital: 0, capitalNext: 0, drawings: P.drawings,
    ...(cos(P) > 0 ? { stockDays: (P.stock * DAYS) / cos(P) } : {}),
    ...(P.sales > 0 ? { debtorDays: (P.debtors * DAYS) / P.sales } : {}),
    ...(P.materials > 0 ? { creditorDays: (P.creditors * DAYS) / P.materials } : {}),
    ...(E.sales > 0 && P.sales > 0 ? { growth: (P.sales / E.sales - 1) * 1000 } : {}),
    ...(g !== undefined && P.materials + P.otherDirect > 0 ? { margin: g * 10 } : {}),
    ...(monthsRoom(x) > 0 ? { months: 0 } : {}),
  };
}

/** The projection's own targets, the seat and the press put together. */
interface Aim { sales: number; grossPct?: number; stockDays?: number; debtorDays?: number; creditorDays?: number; drawings: number; limit: number; capital: number; next: number; rate: number }
function aimOf(x: CmaInput, s: CmaSeat, press: CmaPress): Aim {
  const E = x.figures.est as Figures, P = x.figures.proj as Figures;
  let sales = s.growth !== undefined ? up(E.sales * (1 + s.growth / 1000)) : P.sales;
  if (press.salesPct) sales = down(sales * (1 - press.salesPct / 100));
  let gross = s.margin !== undefined ? s.margin / 10 : undefined;
  if (press.marginPoints) {
    // The margin the figures have with the sales as they now stand, less the points: the depreciation does not move.
    const direct = P.sales > 0 ? ((P.materials + P.otherDirect) / P.sales) * sales : 0;
    gross = (gross ?? (sales > 0 ? ((sales - direct - P.depreciation) / sales) * 100 : 0)) - press.marginPoints;
  }
  const debtorDays = press.debtorDays ? (s.debtorDays ?? (P.sales > 0 ? (P.debtors * DAYS) / P.sales : 0)) + press.debtorDays : s.debtorDays;
  return { sales, grossPct: gross, stockDays: s.stockDays, debtorDays, creditorDays: s.creditorDays, drawings: s.drawings ?? P.drawings, limit: s.limit ?? P.bankWc, capital: s.capital ?? 0, next: s.capitalNext ?? 0, rate: press.ratePoints ?? 0 };
}

function write(x: CmaInput, a: Aim, paid: Paid): { e: Figures; p: Figures; short: number } {
  const E = x.figures.est as Figures, P = x.figures.proj as Figures, e = { ...E }, p = { ...P };
  const g = P.sales > 0 ? a.sales / P.sales : 1, direct = P.materials + P.otherDirect;
  p.sales = a.sales;
  if (a.grossPct !== undefined && direct > 0) {
    const k = Math.max(0, a.sales * (1 - a.grossPct / 100) - P.depreciation) / direct;
    p.materials = up(P.materials * k); p.otherDirect = up(P.otherDirect * k);
  } else if (g !== 1) { p.materials = up(P.materials * g); p.otherDirect = up(P.otherDirect * g); }
  const c = cos(P), c2 = cos(p);
  p.stock = a.stockDays !== undefined ? up((a.stockDays * c2) / DAYS) : c2 !== c && c > 0 ? up((P.stock * c2) / c) : P.stock;
  p.debtors = a.debtorDays !== undefined ? up((a.debtorDays * p.sales) / DAYS) : g !== 1 ? up(P.debtors * g) : P.debtors;
  p.creditors = a.creditorDays !== undefined ? down((a.creditorDays * p.materials) / DAYS) : p.materials !== P.materials && P.materials > 0 ? down((P.creditors * p.materials) / P.materials) : P.creditors;
  p.drawings = a.drawings;
  e.capital += a.capital; p.capital += a.capital + a.next;
  Object.assign(e, { wcInterest: paid.e.wc, tlInterest: paid.e.tl });
  Object.assign(p, { wcInterest: paid.p.wc, tlInterest: paid.p.tl });
  const [taxE, taxP] = retax(x, E, P, pbtOf(e), pbtOf(p));
  const moreE = pbtOf(e) - taxE - (pbtOf(E) - E.tax), moreP = pbtOf(p) - taxP - (pbtOf(P) - P.tax);
  Object.assign(e, { tax: taxE, reserves: E.reserves + moreE });
  Object.assign(p, { tax: taxP, reserves: P.reserves + moreE + moreP - (a.drawings - P.drawings) });
  fund(e, -a.capital - moreE);
  p.bankWc = a.limit;
  const cash = liab(p) - assetsButCash(p), short = cash < -0.005 ? -cash : 0;
  p.cash = cash > 0.005 ? cash : 0;
  if (short) p.bankWc += short;
  return { e, p, short };
}

export interface Seated { input: CmaInput; /** What the arrangement lacks at the limit it is set to: the cash would close below nil by this. */ short: number }

/** The CMA's inputs with a seat, and a press on it if any, written in; the same inputs when neither moves anything. */
export function withSeat(x: CmaInput, s: CmaSeat, press: CmaPress = {}): Seated {
  if (!x.figures.est || !x.figures.proj) return { input: x, short: 0 };
  const base = s.months ? withCmaLevers(x, { ...CMA_AS_TYPED, months: s.months }) : x;
  const quasi = s.quasi === undefined ? {} : { quasiEquity: s.quasi };
  // A longer repayment leaves the limit where the borrower set it: what is not repaid stays as cash.
  const limit = s.limit ?? (x.figures.proj as Figures).bankWc;
  const { months: _m, quasi: _q, ...rest } = s;
  if (!Object.values(rest).some((v) => v !== undefined) && !Object.values(press).some(Boolean) && !s.months) return { input: { ...x, ...quasi }, short: 0 };
  const a = aimOf(base, { ...rest, limit }, press), E = base.figures.est as Figures, P = base.figures.proj as Figures;
  let paid: Paid = { e: { wc: E.wcInterest, tl: E.tlInterest }, p: { wc: P.wcInterest, tl: P.tlInterest } };
  let made = write(base, a, paid);
  for (let n = 0; n < SETTLE_MOST; n++) {
    const want = interestAt(base, made.e, made.p);
    if (a.rate) {
      want.p.wc = up(want.p.wc + (a.rate / 100) * ((made.e.bankWc + made.p.bankWc) / 2));
      want.p.tl = up(want.p.tl + (a.rate / 100) * ((made.e.termLoans + made.p.termLoans) / 2));
    }
    if (samePaid(want, paid)) break;
    paid = want;
    made = write(base, a, paid);
  }
  return { input: { ...base, ...quasi, figures: { ...base.figures, est: made.e, proj: made.p } }, short: made.short };
}

/** The second computation of a seat, from the figures `y` returns and the typed ones alone: each target read back off the
 * figures within the rupee it was rounded by; the interest from the average borrowing; the reserves from the profit less
 * the drawings; and the cash from the funds that moved, never from the balance sheet's total. */
export function seatCheck(x: CmaInput, s: CmaSeat, press: CmaPress, y: Seated): boolean {
  const base = s.months ? withCmaLevers(x, { ...CMA_AS_TYPED, months: s.months }) : x;
  const E = base.figures.est as Figures | undefined, P = base.figures.proj as Figures | undefined;
  const e = y.input.figures.est as Figures | undefined, p = y.input.figures.proj as Figures | undefined;
  if (!E || !P || !e || !p) return false;
  const near = (a: number, b: number, by = 1.01) => Math.abs(a - b) <= by + 1e-9 * Math.max(Math.abs(a), Math.abs(b));
  const typedLimit = (x.figures.proj as Figures).bankWc;
  // The sales, then each head as a share of the sales, the cost of sales or the materials.
  const cut = 1 - (press.salesPct ?? 0) / 100;
  if (!near(p.sales, (s.growth === undefined ? P.sales : E.sales + (E.sales * s.growth) / 1000) * cut, 2)) return false;
  if (s.margin !== undefined && p.materials + p.otherDirect > 2 && !near((p.sales - cos(p)) * 100, (s.margin / 10 - (press.marginPoints ?? 0)) * p.sales, 300)) return false;
  if (s.stockDays !== undefined && !near(p.stock * DAYS, s.stockDays * cos(p), DAYS * 1.01)) return false;
  if (s.debtorDays !== undefined && !near(p.debtors * DAYS, (s.debtorDays + (press.debtorDays ?? 0)) * p.sales, DAYS * 1.01)) return false;
  if (s.creditorDays !== undefined && !near(p.creditors * DAYS, s.creditorDays * p.materials, DAYS * 1.01)) return false;
  if (!near(e.capital - E.capital, s.capital ?? 0, 0.01) || !near(p.capital - P.capital, (s.capital ?? 0) + (s.capitalNext ?? 0), 0.01)) return false;
  if (!near(p.bankWc, (s.limit ?? typedLimit) + y.short, 0.01) || (y.short > 0 && p.cash > 0)) return false;
  // Interest: the typed, and the year's rate on what the average borrowing moved by, with the points added on the average.
  const mid = (from: number | undefined, to: number) => (from === undefined ? to : from + (to - from) / 2), a3 = base.figures.a3;
  const paid = (rate: number | undefined, typed: number, was: number, now: number, more: number) => Math.max(0, typed - (rate ?? 0) * was + (rate ?? 0) * now) + (more / 100) * now;
  const more = press.ratePoints ?? 0;
  for (const [at, typed, got] of [
    [planRate(base, 'est', 'wc'), E.wcInterest, [mid(a3?.bankWc, E.bankWc), mid(a3?.bankWc, e.bankWc), e.wcInterest, 0]],
    [planRate(base, 'est', 'tl'), E.tlInterest, [mid(a3?.termLoans, E.termLoans), mid(a3?.termLoans, e.termLoans), e.tlInterest, 0]],
    [planRate(base, 'proj', 'wc'), P.wcInterest, [mid(E.bankWc, P.bankWc), mid(e.bankWc, p.bankWc), p.wcInterest, more]],
    [planRate(base, 'proj', 'tl'), P.tlInterest, [mid(E.termLoans, P.termLoans), mid(e.termLoans, p.termLoans), p.tlInterest, more]],
  ] as [number | undefined, number, number[]][]) if (!near(got[2], paid(at, typed, got[0], got[1], got[3]), 2.01)) return false;
  // Reserves: the profit after tax less the drawings, year on year, moved by as much as they moved.
  const kept = (f: Figures) => pbtOf(f) - f.tax - f.drawings;
  if (!near(e.reserves - E.reserves, kept(e) - kept(E), 0.02) || !near(p.reserves - P.reserves, kept(e) - kept(E) + kept(p) - kept(P), 0.02)) return false;
  // The projected year's closing cash by its funds: the opening cash, what came in, what went out.
  const flow = e.cash + (p.capital - e.capital) + (p.reserves - e.reserves) + (p.promoterLoans - e.promoterLoans) + (p.termLoans - e.termLoans) + (p.bankWc - e.bankWc)
    + (p.creditors - e.creditors) + (p.otherCl - e.otherCl) - (p.netBlock - e.netBlock) - (p.nonCurrent - e.nonCurrent) - (p.stock - e.stock) - (p.debtors - e.debtors) - (p.otherCa - e.otherCa);
  return near(flow, p.cash, 0.02);
}

/** A seat run through the whole CMA; nothing when it cannot be worked or its second computation differs. */
export interface CmaRun { input: CmaInput; r: Cma; short: number }
export function seatRun(x: CmaInput, s: CmaSeat = {}, press: CmaPress = {}): CmaRun | undefined {
  const y = withSeat(x, s, press), r = cma(y.input);
  if (!isCma(r) || !seatCheck(x, s, press, y)) return undefined;
  return { input: y.input, r, short: y.short };
}
