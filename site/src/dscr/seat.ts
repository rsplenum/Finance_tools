/**
 * The DSCR cockpit's arrangement in the borrower's own answers (DESK-DSCR): a slider's figure written where that answer is
 * kept, so the page, the paper and the engine read one case. Nothing is worked out here (rule 12): the engine reads and
 * runs an arrangement (engine/dscr-seat.ts), and this turns it into the text the boxes hold. The audited books are never
 * rewritten: over them a set profit is kept apart (`set` in model.ts) and falls away once an answer under it changes.
 */
import { dscrDiagnosisOf, type DscrDriver } from '../../../engine/dscr-officer';
import { growthIn, runSeat, seatRead, withDscrSeat, type DscrSeat, type DscrSeatId } from '../../../engine/dscr-seat';
import type { DscrCase } from '../../../engine/dscr-plan';
import { amortization } from '../../../engine/dscr';
import { inr, lakhCrore } from '../../../engine/util';
import type { Moved } from '../desk/Cockpit';
import { rupees } from '../money';
import { auditedGap, changeLoan, dscrCaseOf, growthOf, setOver, yearsOf, type Repayment, type State } from './model';
import { termWords } from './rounds';
import { brief } from '../desk/inputs';

/** An arrangement kept by name with the case. */
export interface DscrVersion { id: string; name: string; seat: DscrSeat }
export const PLANNED: DscrSeat = {};
/** The sliders in the order a lender weighs them, then how it is repaid. */
export const IDS: DscrSeatId[] = ['amount', 'ratePct', 'tenure', 'moratorium', 'style', 'profit', 'growth', 'drawings'];
export const sameSeat = (a: DscrSeat, b: DscrSeat) => IDS.every((k) => (a[k] ?? null) === (b[k] ?? null));
/** The arrangement less every slider left where the case already is. */
export function trim(c: DscrCase, seat: DscrSeat): DscrSeat {
  const at = seatRead(c) as DscrSeat, out: DscrSeat = {};
  for (const k of IDS) {
    const v = seat[k], w = at[k];
    if (v === undefined || (typeof v === 'number' ? Math.abs(v - ((w as number | undefined) ?? 0)) < 1e-9 : v === w)) continue;
    (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

const whole = (n: number) => inr(Math.round(n), 0);
const plain = (n: number) => String(+n.toFixed(2));
/** The page's one answer for how it is repaid; equal principal keeps the quarter it was typed with. */
const repaymentFor = (style: NonNullable<DscrSeat['style']>, was?: Repayment): Repayment =>
  style === 'equal-principal' ? (was === 'quarterly' ? 'quarterly' : 'monthly') : style;
export const STYLE_WORDS: Record<NonNullable<DscrSeat['style']>, string> = { emi: 'EMI', 'equal-principal': 'Equal principal', stepped: 'Stepped EMI' };

/** The profit and its growth written where they were given: the first year's own box, the years typed one by one, or, over audited books, set apart. */
function withProfit(s: State, c: DscrCase, seat: DscrSeat): State {
  if (seat.profit === undefined && seat.growth === undefined) return s;
  const y = withDscrSeat(c, seat);
  if (!y) return s;
  const mode = s.modes.pbdit ?? 'grow', years = yearsOf(s).years, first = y.proj[0].pbdit as number;
  if (mode === 'years') return { ...s, cells: { ...s.cells, pbdit: (s.cells.pbdit ?? []).map((t, i) => (y.proj[i]?.pbdit === undefined || !t.trim() ? t : whole(y.proj[i].pbdit as number))) } };
  const pct = seat.growth ?? (mode === 'same' ? 0 : growthOf(s).pct ?? growthIn(c.proj) ?? 0);
  if (auditedGap(s, years[0]) > 0 || s.ahead?.by === 'estimate') return { ...s, set: { profit: whole(first), growth: String(+pct.toFixed(12)), over: setOver(s) } };
  return { ...s,
    ...(seat.profit !== undefined ? { cells: { ...s.cells, pbdit: [whole(seat.profit), ...(s.cells.pbdit ?? []).slice(1)] } } : {}),
    ...(seat.growth !== undefined ? { modes: { ...s.modes, pbdit: 'grow' as const }, rates: { ...s.rates, pbdit: plain(seat.growth) } } : {}) };
}

/** The arrangement written into the answers, and what it moved, was and now. */
export function applyDscrSeat(s: State, seat: DscrSeat): { s: State; changes: Moved[] } {
  const c = dscrCaseOf(s);
  if (!c || !withDscrSeat(c, seat)) return { s, changes: [] };
  const loan = changeLoan(s.loan, {
    ...(seat.amount !== undefined ? { amount: whole(seat.amount) } : {}),
    ...(seat.ratePct !== undefined ? { ratePct: plain(seat.ratePct) } : {}),
    ...(seat.moratorium !== undefined ? { moratoriumMonths: String(seat.moratorium) } : {}),
    ...(seat.tenure !== undefined ? { tenure: String(seat.tenure) } : {}),
    ...(seat.style !== undefined ? { repayment: repaymentFor(seat.style, s.loan.repayment) } : {}),
  });
  const next = withProfit({ ...s, loan, ...(seat.drawings !== undefined ? { drawings: whole(seat.drawings) } : {}) }, c, seat);
  return { s: next, changes: movesOf(c, seat) };
}

export const SEAT_WORDS: Record<DscrSeatId, { head: string; short: string }> = {
  amount: { head: 'Loan amount', short: 'Loan' },
  ratePct: { head: 'Interest rate', short: 'Rate' },
  tenure: { head: 'Total tenure, moratorium included', short: 'Tenure' },
  moratorium: { head: 'Moratorium', short: 'Moratorium' },
  style: { head: 'Repayment method', short: 'Method' },
  profit: { head: 'Year 1 profit before interest, depreciation and tax', short: 'Year 1 profit' },
  growth: { head: 'Annual growth', short: 'Growth' },
  drawings: { head: 'Monthly drawings', short: 'Drawings' },
};
const pct = (n: number) => `${+n.toFixed(2)}%`.replace('-', '−');
const months = (n: number) => (n ? termWords(n) : 'None');
/** One lever's figure in words. */
export function said(id: DscrSeatId, v: DscrSeat[DscrSeatId]): string {
  if (v === undefined) return '—';
  if (id === 'style') return STYLE_WORDS[v as NonNullable<DscrSeat['style']>];
  const n = v as number;
  return id === 'ratePct' || id === 'growth' ? pct(n) : id === 'tenure' || id === 'moratorium' ? months(n) : rupees(n);
}

/** "60 → 84m", "₹40 L → ₹60 L": a move as the plan cards write its figures; a figure never typed before, "to 5%". */
const briefMove = (id: DscrSeatId, was: number | undefined, now: number) => (was === undefined ? `to ${id === 'ratePct' || id === 'growth' ? pct(now) : id === 'tenure' || id === 'moratorium' ? `${now}m` : brief(now)}` : id === 'ratePct' || id === 'growth' ? `${pct(was)} → ${pct(now)}` : id === 'tenure' || id === 'moratorium' ? `${was} → ${now}m` : `${brief(was)} → ${brief(now)}`);

/** What the reader set, a row a slider. */
export function movesOf(c: DscrCase, seat: DscrSeat): Moved[] {
  const at = seatRead(c) as DscrSeat;
  return IDS.filter((k) => seat[k] !== undefined && seat[k] !== at[k]).map((k) => ({ key: k, label: SEAT_WORDS[k].head, was: said(k, at[k]), now: said(k, seat[k]), ...(k === 'style' ? {} : { brief: `${SEAT_WORDS[k].short} ${briefMove(k, at[k] as number | undefined, seat[k] as number)}` }) }));
}

/** What follows from it, on the statement: the instalment, the interest over the loan, the tax, the cash and the debt service. */
export function effectsOf(c: DscrCase, seat: DscrSeat): Moved[] {
  const a = runSeat(c), b = runSeat(c, seat);
  if (!a || !b) return [];
  const row = (key: string, label: string, x: number | undefined, y: number | undefined): Moved[] =>
    x === undefined || y === undefined || Math.round(x) === Math.round(y) ? [] : [{ key, label, was: rupees(x), now: rupees(y) }];
  const loanOf = (r: typeof a) => amortization(r.c.loan), p = loanOf(a), q = loanOf(b);
  return [
    ...(a.c.loan.style === b.c.loan.style && 'level' in p && 'level' in q ? row('level', c.loan.style === 'emi' ? 'EMI' : 'First instalment', p.level, q.level) : []),
    ...('totalInterest' in p && 'totalInterest' in q ? row('interest', 'Interest over the loan', p.totalInterest, q.totalInterest) : []),
    ...row('tax', 'Income tax over the years counted', a.plan.profitTotal?.tax, b.plan.profitTotal?.tax),
    ...row('available', 'Cash available for debt service, total', a.statement.total?.available, b.statement.total?.available),
    ...row('service', 'Debt service, total', a.statement.total?.service, b.statement.total?.service),
  ];
}

/** Money as a sentence says it, to two places, as its figures are set against each other: "₹10.44 L", "₹2.40 L", "₹1.25 Cr". */
const short = (n: number) => lakhCrore(n, { about: false }).replace(/(\d+)(?:\.(\d+))? (l|c)(?:akh|rore)$/, (_, a: string, b = '', u: string) => `${a}.${b.padEnd(2, '0')} ${u === 'l' ? 'L' : 'Cr'}`);
/** Why the DSCR falls short (UX-99.6), one sentence or two from the engine's own reading of the lowest year. */
export function diagnosisOf(c: DscrCase): string | undefined {
  const d = dscrDiagnosisOf(c);
  if (!d) return undefined;
  const pct = (n?: number) => `${Math.round(n ?? 0)}%`, taken = d.drawings > 0, over = d.cash < d.service;
  // The cash read is what the drawings leave (UX-100): with any taken, the sentence opens with them.
  const after = taken ? `After ${short(d.drawings)} of drawings, ` : '', cap = (t: string) => (taken ? after + t : t.charAt(0).toUpperCase() + t.slice(1));
  const all = d.existing > 0, load = all ? `instalments on all loans, ${short(d.service)},` : `loan instalments of ${short(d.service)}`;
  const year = d.cash <= 0 ? cap(`no cash is left in ${d.fy} for ${all ? `the ${short(d.service)} of instalments on all loans` : load}.`)
    : taken && over ? cap(`cash flow is ${short(d.cash)} in ${d.fy}, short of the ${short(d.service)} ${all ? 'instalments on all loans' : 'loan instalments'}.`)
    : cap(`${load} take ${pct(d.loadPct)} of the ${short(d.cash)} cash flow in ${d.fy}.`);
  const say: Record<DscrDriver, string> = {
    'no-cash': `After tax, the business has no cash left for any loan in ${d.fy}: the profit is too low.`,
    existing: cap(`existing loan repayments of ${short(d.existing)} in ${d.fy} leave only ${short(d.left)} for the new loan’s instalments of ${short(d.proposed)}.`),
    drawings: `${year} Without the drawings, the DSCR meets the benchmark.`,
    tenure: `${year} A tenure of ${termWords(d.tenure)} is too short for this loan.`,
    interest: `Of these instalments, ${short(d.interest)} is interest on the new loan.`,
    loan: `${year} The loan is too large for this cash flow, even with a tenure of ${termWords(d.longest)}.`,
  };
  // As the second reason, the tenure and the loans running say less, and the drawings nothing more: the first has given them.
  const also: Partial<Record<DscrDriver, string>> = { drawings: '', tenure: `The tenure of ${termWords(d.tenure)} is also too short: each year’s instalments are too high.`, existing: `Of the year’s loan instalments, ${short(d.existing)} is on existing loans.` };
  return d.drivers.map((k, i) => (i ? also[k] ?? say[k] : say[k])).filter(Boolean).join(' ');
}
