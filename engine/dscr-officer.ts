/**
 * The credit officer on a DSCR (DESK-DSCR): what an appraising officer asks of the figures entered, three arrangements
 * of the loan that meet both benchmarks, and how far each may slip before one fails. Every trial is the whole statement
 * run again (`runSeat`, worked twice); levels and caps are in data/dscr-officer.json. Nothing here is a lender's norm.
 */
import DATA from './data/dscr-officer.json';
import { amortization, meanOf, planStatement, shortfall, testedAverage, type Amortization, type Definition, type Plan, type ProjectionYear, type Row, type Statement, type Target } from './dscr';
import { cashShort, type DscrCase } from './dscr-plan';
import { LONGEST, SHORTEST, runSeat, seatRead, withDscrSeat, type DscrPress, type DscrRun, type DscrSeat, type DscrSeatId } from './dscr-seat';
import { LENDER, allBorrowings, type Summary } from './lender';
import { runningLoanTerms, type LoanTerms, type RepaymentStyle } from './loan';
import { fallsShort } from './say';
import { MOST } from './schedule';
import { leastWhole, money, roomTone, rs, type RoomTone } from './util';

const Q = DATA.queries, CAPS = DATA.caps, CAPS_TENURE = Math.max(...DATA.stances.map((d) => d.tenureMost)), Q_SHARE = DATA.diagnosis.sharePct;
/** Two places, four where two would put it on its benchmark. */
const x2 = (n: number, level?: number) => (level !== undefined && Math.abs(+n.toFixed(2) - level) < 1e-9 && Math.abs(n - level) > 1e-9 ? n.toFixed(4) : n.toFixed(2)).replace('-', '−');
const at = (n: number) => n.toFixed(2);

// ---- The two averages ----

/** The years a full year's instalments fall in: the average over them, and the part years left out. */
export interface FullYears { parts: string[]; average?: number; available: number; service: number }
/** `alone`, the statement of the new loans alone where another term loan runs beside them: an older loan's whole year of
 * instalments does not make a full year of the new loan's three, so the part years are read off the new loans. */
export function fullYearsOf(s: Pick<Statement, 'without' | 'withoutFirst' | 'withoutBoth' | 'average' | 'total' | 'rows'>, alone?: { parts: string[]; def: Definition }): FullYears {
  const used = s.rows.filter((r) => r.counted), left = used.filter((r) => !alone?.parts.includes(r.fy)), away = used.filter((r) => alone?.parts.includes(r.fy));
  if (alone && away.length && left.length && s.total) {
    const add = (k: 'available' | 'service') => left.reduce((t, r) => t + r[k], 0), rest = (k: 'available' | 'service') => s.total![k] - away.reduce((t, r) => t + r[k], 0);
    const available = add('available'), service = add('service');
    return money(available, rest('available')) && money(service, rest('service')) ? { parts: away.map((r) => r.fy), average: meanOf(alone.def, left), available, service } : { parts: [], available: 0, service: 0 };
  }
  const parts = [s.withoutFirst?.fy, s.without?.fy].filter((v): v is string => !!v);
  const w = parts.length === 2 ? s.withoutBoth : s.withoutFirst ?? s.without;
  if (!parts.length) return { parts, average: s.average, available: s.total?.available ?? 0, service: s.total?.service ?? 0 };
  return { parts, ...(w ? { average: w.average, available: w.available, service: w.service } : { available: 0, service: 0 }) };
}

// ---- The proposed loan alone, and with every other debt ----

export interface DebtReading { minimum?: { dscr: number; fy: string }; average?: number; service?: number; rows: Row[] }
/** `alone`: the new loans, as if the business owed no other term loan; `terms`: with every term loan; `all`: the interest
 * on working capital counted as debt service too. `alone` only when another term loan runs, `all` only when that interest is entered. */
export interface DebtStack { alone?: DebtReading; terms: DebtReading; all?: DebtReading; /** The other loans' instalments and interest in the lowest year. */ other?: { fy: string; amount: number }; /** The years the new loans pay fewer than a year's instalments in, read off `alone`. */ part?: { parts: string[]; def: Definition } }
const reading = (s: Statement | Summary): DebtReading => ({ minimum: s.minimum, average: 'without' in s || 'average' in s ? testedAverage(s) : undefined, rows: s.rows, ...('total' in s && s.total ? { service: s.total.service } : {}) });
const owes = (y: ProjectionYear) => (y.existingEmis ?? 0) + (y.otherLoansInterest ?? 0) + (y.otherLoansPrincipal ?? 0) > 0;
export function debtStack(c: DscrCase, r: Pick<Plan, 'statement'>): DebtStack {
  const s = r.statement, out: DebtStack = { terms: reading(s) }, running = c.loan.alongside?.running ?? [];
  if (running.length || c.proj.some(owes)) {
    const proj = c.proj.map((y) => ({ ...y, existingEmis: 0, otherLoansInterest: 0, otherLoansPrincipal: 0 }));
    const loan: LoanTerms = { ...c.loan, alongside: { ...c.loan.alongside, running: [] } };
    const a = planStatement(proj, loan, c.def, c.start);
    if ('statement' in a) {
      out.alone = reading(a.statement);
      out.part = { parts: fullYearsOf(a.statement).parts, def: c.def };
      const fy = s.minimum?.fy, both = s.rows.find((v) => v.fy === fy), one = a.statement.rows.find((v) => v.fy === fy);
      if (fy && both && one && both.service - one.service > 0.5) out.other = { fy, amount: both.service - one.service };
    }
  }
  const all = allBorrowings(c.proj, c.loan, c.def, c.start);
  if (all && 'rows' in all) out.all = reading(all);
  return out;
}

/** What one lot of loans takes in a year and what is still owed at its end; `owed` only where every loan's terms are known. */
export interface DebtYear { interest: number; principal: number; /** Instalments of loans whose interest is not known, whole. */ whole: number; service: number; owed?: number }
export interface DebtByYear { fy: string; counted: boolean; proposed: DebtYear; existing: DebtYear; total: { service: number; owed?: number }; dscr?: number; /** The proposed loan's DSCR as if no other term loan ran. */ alone?: number }
/**
 * The proposed and the existing term loans side by side, a year a row, only when another term loan runs. Worked from the
 * statement's own split and again from each loan's own schedule; where the two part by a rupee, or where the debt service
 * holds more than term loans (rent on leases, working-capital interest), there is no table.
 */
export function debtByYear(c: DscrCase, r: Pick<Plan, 'statement' | 'split' | 'years'>, stack = debtStack(c, r)): { rows: DebtByYear[]; total?: { proposed: number; existing: number; service: number } } | undefined {
  if (!stack.alone) return undefined;
  const news = [{ ...c.loan, alongside: undefined }, ...(c.loan.alongside?.loans ?? [])].map(amortization), runs = (c.loan.alongside?.running ?? []).map((t) => amortization(runningLoanTerms(t)));
  if (![...news, ...runs].every((a) => 'years' in a)) return undefined;
  const last = (fy: string, a: Amortization) => a.years.filter((y) => y.fy <= fy).at(-1)?.closing ?? 0;
  const sum = (as: unknown[], f: (a: Amortization) => number) => (as as Amortization[]).reduce((t, a) => t + f(a), 0);
  const paid = (as: unknown[], fy: string) => sum(as, (a) => { const y = a.years.find((x) => x.fy === fy); return y ? y.interest - (y.added ?? 0) + y.principal : 0; });
  const out = r.statement.rows.map((row): DebtByYear | undefined => {
    const s = r.split.find((x) => x.fy === row.fy), p = c.proj.find((x) => x.fy === row.fy), whole = p?.existingEmis ?? 0;
    if (!s || !p) return undefined;
    const proposed: DebtYear = { interest: s.interestNew, principal: s.principalNew, whole: 0, service: s.interestNew + s.principalNew, owed: sum(news, (a) => last(row.fy, a)) };
    // A loan given only by its instalment has no balance to state.
    const known = !whole && !(p.otherLoansPrincipal || p.otherLoansInterest);
    const existing: DebtYear = { interest: s.interestRunning, principal: s.principalRunning, whole, service: s.interestRunning + s.principalRunning + whole, ...(known ? { owed: sum(runs, (a) => last(row.fy, a)) } : {}) };
    const again = paid(news, row.fy) - (p.interestFromCost ?? 0) + (p.addedFromCost ?? 0) + paid(runs, row.fy) + (p.otherLoansInterest ?? 0) + (p.otherLoansPrincipal ?? 0) + whole;
    if (!money(proposed.service + existing.service, row.service) || !money(again, row.service)) return undefined;
    const alone = stack.alone!.rows.find((x) => x.fy === row.fy)?.dscr;
    return { fy: row.fy, counted: row.counted, proposed, existing, total: { service: row.service, ...(existing.owed !== undefined ? { owed: proposed.owed! + existing.owed } : {}) }, ...(row.dscr !== undefined ? { dscr: row.dscr } : {}), ...(alone !== undefined ? { alone } : {}) };
  });
  if (!out.every(Boolean)) return undefined;
  const rows = out as DebtByYear[], t = r.statement.total;
  if (!t) return { rows };
  const counted = rows.filter((x) => x.counted), proposed = counted.reduce((a, x) => a + x.proposed.service, 0), existing = counted.reduce((a, x) => a + x.existing.service, 0);
  return money(proposed + existing, t.service) ? { rows, total: { proposed, existing, service: t.service } } : undefined;
}

// ---- What the officer asks ----

export type DscrQueryId = 'worst-year' | 'average' | 'part-year' | 'no-drawings' | 'depreciation' | 'existing-debt' | 'all-borrowings' | 'moratorium' | 'thin-rate' | 'thin-profit';
/** The fact each question is about, by the page's own ids. */
export type DscrField = 'pbdit' | 'amount' | 'instalments' | 'drawings' | 'depreciation' | 'running' | 'interestOther' | 'moratoriumMonths' | 'ratePct';
export interface DscrQuery {
  id: DscrQueryId; field: DscrField;
  /** `stop`: a benchmark is missed; `ask`: a reason in the file settles it. */
  tone: 'stop' | 'ask';
  eq: string; says: string; question: string;
  fy?: string; is: number; norm?: number; /** Rupees it is short by, or adds. */ by?: number; unit: 'rupees' | 'months' | 'times';
}
/** What has been worked so far: a statement typed by its own lines has no plan behind it, so only its ratios are asked about. */
export interface DscrComputed { statement: Statement; years?: Plan['years']; profit?: Plan['profit'] }

/** The interest a moratorium adds to the loan, and what it does to the instalment; paid instead, the interest alone. */
export interface HolidayBurden { months: number; added?: number; adds?: number; paid?: number; pct?: number }
export function holidayBurden(loan: LoanTerms): HolidayBurden | undefined {
  if (!(loan.moratoriumMonths > 0)) return undefined;
  const a = amortization(loan);
  if (!('months' in a)) return undefined;
  if (a.holiday && a.holiday.added > 0) {
    const plain = amortization({ ...loan, holidayInterest: 'paid' });
    if (!('months' in plain)) return undefined;
    // The instalment grows as the balance does: the two schedules' difference, and the same share of the plain one.
    const adds = a.level - plain.level, again = (plain.level * a.holiday.added) / loan.amount;
    return money(adds, again) || Math.abs(adds - again) < 0.05 ? { months: loan.moratoriumMonths, added: a.holiday.added, adds, pct: (a.holiday.added / loan.amount) * 100 } : undefined;
  }
  return { months: loan.moratoriumMonths, paid: a.months.slice(0, loan.moratoriumMonths).reduce((t, m) => t + m.interest, 0) };
}

const known = (y: ProjectionYear) => y.taxBy === 'proprietor' || y.taxBy === 'firm';

export function dscrOfficerQueries(x: Pick<DscrCase, 'target' | 'def'> & Partial<DscrCase>, r: DscrComputed): DscrQuery[] {
  const out: DscrQuery[] = [], s = r.statement, t = x.target, add = (q: DscrQuery) => void out.push(q);
  const c = x.proj && x.loan ? (x as DscrCase) : undefined, short = cashShort(s, t, x.def), stack = c && debtStack(c, r), full = fullYearsOf(s, stack?.part), tested = testedAverage(s);
  const low = s.minimum && s.rows.find((v) => v.fy === s.minimum?.fy);

  // 1. The lowest year and the average, each with its rupees short.
  if (t.minimum !== undefined && s.minimum && low && s.minimum.dscr < t.minimum) {
    const by = short.lowest?.amount;
    add({ id: 'worst-year', field: 'amount', tone: 'stop', eq: `DSCR ${x2(s.minimum.dscr, t.minimum)} < ${at(t.minimum)} in ${low.fy}`,
      says: fallsShort({ when: `In ${low.fy}`, has: low.available, due: low.service, times: t.minimum, pay: (d) => `repay ${d}`, show: rs, up: Math.ceil, level: at(t.minimum) }),
      question: 'Can you choose a longer tenure or a smaller loan, or earn more in that year?', fy: low.fy, is: s.minimum.dscr, norm: t.minimum, ...(by === undefined ? {} : { by }), unit: 'times' });
  }
  if (t.average !== undefined && s.average !== undefined && s.average < t.average) {
    const by = short.average, total = s.total;
    add({ id: 'average', field: 'instalments', tone: 'stop', eq: `Average DSCR ${x2(s.average, t.average)} < ${at(t.average)}`,
      says: by !== undefined && total ? fallsShort({ when: 'Over all the years of the loan', has: total.available, due: total.service, times: t.average, pay: (d) => `repay ${d}`, show: rs, up: Math.ceil, level: at(t.average) }) : 'Over all the years of the loan, the business has less cash than the average benchmark asks for.',
      question: 'Can you choose a longer tenure or a smaller loan to raise the average?', is: s.average, norm: t.average, ...(by === undefined ? {} : { by }), unit: 'times' });
  }

  // 2. An average that passes only on the part years in it.
  if (t.average !== undefined && s.average !== undefined && s.average >= t.average && full.parts.length && full.average !== undefined && full.average < t.average)
    add({ id: 'part-year', field: 'instalments', tone: tested !== undefined && tested < t.average ? 'stop' : 'ask', eq: `Average ${x2(s.average, t.average)} over all years, ${x2(full.average, t.average)} over full years`,
      says: `Banks may test the full years alone, because ${full.parts.join(' and ')} ${full.parts.length > 1 ? 'have' : 'has'} only a few instalments but a whole year’s cash, which raises the average. On the full years alone the average is ${x2(full.average, t.average)}, below ${at(t.average)}.`,
      question: 'Can you choose a longer tenure or a smaller loan, so that the full years also reach the benchmark?', is: full.average, norm: t.average, by: Math.max(0, t.average * full.service - full.available), unit: 'times' });

  if (!c) return out;

  // 3. No drawings taken from the cash, with an owner who lives on the business.
  if (c.proj.some(known) && c.proj.every((y) => !(y.drawings ?? 0))) {
    const firm = c.proj[0].taxBy === 'firm';
    add({ id: 'no-drawings', field: 'drawings', tone: 'ask', eq: `${firm ? 'Partners’' : 'Household'} drawings ₹0`,
      says: `The ${firm ? 'partners’' : 'family’s'} living expenses are paid from the same cash as the EMI, so banks typically deduct them before testing the DSCR. No ${firm ? 'partners’' : 'household'} drawings are deducted here.`,
      question: firm ? 'What do the partners take out each month?' : 'What does the household take out each month, or which other income pays for it?', is: 0, unit: 'rupees' });
  }

  // 4. A full year that passes only on its depreciation, with no profit left.
  if (t.minimum !== undefined && r.years) {
    const found = s.rows.flatMap((v) => {
      const y = r.years?.find((w) => w.fy === v.fy), p = c.proj.find((w) => w.fy === v.fy);
      if (!y || !p || !v.counted || v.dscr === undefined || full.parts.includes(v.fy) || v.dscr < (t.minimum as number)) return [];
      const pat = y.pat ?? 0, wear = y.depreciation ?? 0, bare = (v.available - wear) / v.service;
      return pat <= ((p.pbdit ?? 0) * Q.nearNilPct) / 100 && wear > 0 && bare < (t.minimum as number) ? [{ fy: v.fy, pat, wear, bare, dscr: v.dscr }] : [];
    });
    const worst = found.sort((a, b) => a.bare - b.bare)[0];
    if (worst) add({ id: 'depreciation', field: 'depreciation', tone: 'ask', eq: `DSCR ${x2(worst.dscr, t.minimum)} with depreciation, ${x2(worst.bare, t.minimum)} without`,
      says: `Banks count depreciation as cash for the EMIs, because it is not paid out. The business makes ${worst.pat < 0 ? `a loss of ${rs(-worst.pat)}` : worst.pat < 1 ? 'no profit' : `only ${rs(worst.pat)} of profit`} after tax in ${worst.fy}. So it repays the loan ${worst.pat < 1 ? 'only' : 'mainly'} from the ${rs(worst.wear)} of depreciation added back, and that cash is then not there to replace old machines.`,
      question: 'How will you pay for new machines when the old ones wear out?', fy: worst.fy, is: worst.bare, norm: t.minimum, by: worst.wear, unit: 'times' });
  }

  // 5. Other debts beside the new loan.
  const debts = stack!, meets = (d?: DebtReading) => !!d && (t.minimum === undefined || (d.minimum?.dscr ?? -1) >= t.minimum) && (t.average === undefined || (d.average ?? -1) >= t.average);
  if (debts.alone && meets(debts.alone) && !meets(debts.terms) && debts.terms.minimum && debts.alone.minimum) {
    const { alone, terms, other } = debts, byMin = t.minimum !== undefined && terms.minimum!.dscr < t.minimum;
    const [a, b, n, what] = byMin ? [alone.minimum!.dscr, terms.minimum!.dscr, t.minimum as number, 'Lowest DSCR'] : [alone.average as number, terms.average as number, t.average as number, 'Average DSCR'];
    add({ id: 'existing-debt', field: 'running', tone: 'stop', eq: `${what} ${x2(a, n)} on the new loan alone, ${x2(b, n)} with existing loans`,
      says: `The cash that repays the new loan also pays your existing loans, so banks test the DSCR on all of them together. The new loan alone meets the benchmark. ${other ? `The existing loans also need ${rs(Math.round(other.amount))} in ${other.fy}, so` : 'With the existing loans added,'} the ${byMin ? 'lowest' : 'average'} DSCR falls to ${x2(b, n)}, below ${at(n)}.`,
      question: 'Can you close an existing loan, or extend its tenure, before you take the new loan?', ...(other ? { fy: other.fy, by: other.amount } : {}), is: b, norm: n, unit: 'times' });
  }
  if (debts.all && meets(debts.terms) && !meets(debts.all) && debts.all.minimum && debts.terms.minimum) {
    const byMin = t.minimum !== undefined && debts.all.minimum.dscr < t.minimum;
    const [a, b, n, what] = byMin ? [debts.terms.minimum.dscr, debts.all.minimum.dscr, t.minimum as number, 'Lowest DSCR'] : [debts.terms.average as number, debts.all.average as number, t.average as number, 'Average DSCR'];
    add({ id: 'all-borrowings', field: 'interestOther', tone: 'ask', eq: `${what} ${x2(a, n)} on term loans, ${x2(b, n)} on all borrowings`,
      says: `The cash that repays the term loans also pays the working-capital interest, so some banks add that interest to the debt service. The ratio then falls below ${at(n)}.`,
      question: 'Does the bank test term loans alone, or every borrowing?', fy: debts.all.minimum.fy, is: b, norm: n, unit: 'times' });
  }

  // 6. A long moratorium, or one whose interest swells the loan. The heaviest of the new loans speaks.
  const held = [c.loan, ...(c.loan.alongside?.loans ?? [])].map(holidayBurden).filter((h): h is HolidayBurden => !!h && (h.months > Q.holidayMonths || (h.pct ?? 0) >= Q.addedPct)).sort((a, b) => (b.added ?? b.paid ?? 0) - (a.added ?? a.paid ?? 0))[0];
  if (held) add(held.added !== undefined
    ? { id: 'moratorium', field: 'moratoriumMonths', tone: 'ask', eq: `${held.months}-month moratorium: ${rs(Math.round(held.added))} of interest capitalised`,
      says: `Interest continues during a moratorium, so banks add it to the loan if you do not pay it every month. In ${held.months} months that adds ${rs(Math.round(held.added))}, which raises each instalment by ${rs(Math.round(held.adds as number))}.`,
      question: 'Can you pay the interest every month during the moratorium, or choose a shorter one?', is: held.months, norm: Q.holidayMonths, by: held.added, unit: 'months' }
    : { id: 'moratorium', field: 'moratoriumMonths', tone: 'ask', eq: `${held.months} months’ moratorium > ${Q.holidayMonths}`,
      says: `Banks usually allow a moratorium of up to ${Q.holidayMonths} months, so that repayment starts soon after the project begins to earn. Yours is ${held.months} months${Math.round(held.paid ?? 0) ? `, and you must still pay ${rs(Math.round(held.paid ?? 0))} of interest during it` : ''}.`,
      question: 'Why does the project need this long, and from what money will you pay the interest?', is: held.months, norm: Q.holidayMonths, by: held.paid, unit: 'months' });

  // 7. A case that passes with little in hand.
  if (t.minimum !== undefined && !shortfall(s, t)) {
    const thin = (press: DscrPress) => { const m = runSeat(c, {}, press)?.statement.minimum; return m && m.dscr < (t.minimum as number) ? m : undefined; };
    const rate = thin({ ratePoints: Q.ratePoints }), profit = thin({ profitPct: Q.profitPct });
    if (rate) add({ id: 'thin-rate', field: 'ratePct', tone: 'ask', eq: `Rate +${Q.ratePoints} point → DSCR ${x2(rate.dscr, t.minimum)} in ${rate.fy}`,
      says: `The interest rate can rise during the loan, so banks check whether you can still pay. If it rises by ${Q.ratePoints} percentage point, the DSCR in ${rate.fy} drops to ${x2(rate.dscr, t.minimum)}, below the ${at(t.minimum)} needed.`, question: 'Is the interest rate fixed? If not, how will you pay a higher instalment?', fy: rate.fy, is: rate.dscr, norm: t.minimum, unit: 'times' });
    if (profit) add({ id: 'thin-profit', field: 'pbdit', tone: 'ask', eq: `Profit −${Q.profitPct}% → DSCR ${x2(profit.dscr, t.minimum)} in ${profit.fy}`,
      says: `Profit can fall below the plan, so banks check whether you can still pay. If the profit before interest, depreciation and tax falls by ${Q.profitPct}%, the DSCR in ${profit.fy} drops to ${x2(profit.dscr, t.minimum)}, below the ${at(t.minimum)} needed.`, question: 'Which confirmed orders or contracts support this profit?', fy: profit.fy, is: profit.dscr, norm: t.minimum, unit: 'times' });
  }
  return out;
}

// ---- The benchmarks on one arrangement ----

export type DscrBarId = 'cash' | 'minimum' | 'average';
export interface DscrBar { id: DscrBarId; at: number; value?: number; fy?: string; meets: boolean }
/** Each benchmark set, read on a run; `cashPct` off the cash first. The same tests as `shortfall`. */
export function dscrBars(s: Statement, t: Target, cashPct = 0): DscrBar[] {
  const k = 1 - cashPct / 100, dry = s.rows.find((r) => r.counted && r.available <= 0), avg = testedAverage(s), out: DscrBar[] = [];
  if (dry) out.push({ id: 'cash', at: 0, value: dry.available, fy: dry.fy, meets: false });
  if (t.minimum !== undefined) out.push({ id: 'minimum', at: t.minimum, value: s.minimum && s.minimum.dscr * k, fy: s.minimum?.fy, meets: !!s.minimum && s.minimum.dscr * k >= t.minimum });
  if (t.average !== undefined) out.push({ id: 'average', at: t.average, value: avg === undefined ? undefined : avg * k, meets: avg !== undefined && avg * k >= t.average });
  return out;
}
const failsOf = (r: DscrRun | undefined, t: Target, cashPct = 0) => (r ? dscrBars(r.statement, t, cashPct).filter((b) => !b.meets) : undefined);

// ---- How far it may slip ----

/** `room`: the most it may move with the lowest year still at its benchmark; `beyond`: the end of the range tried, and still
 * meeting. `sooner`: another benchmark fails before that, at this much. */
export interface DscrRoom { room: number; beyond?: boolean; sooner?: { id: DscrBarId; room: number } }
/** `profit`: percent off the profit; `rate`: points on it; `outgo`: rupees a month more, drawn by the owner where drawings are
 * entered (`pct` of them) and a cost where none are. */
export interface DscrFragility { profit?: DscrRoom; rate?: DscrRoom; outgo?: DscrRoom & { of: 'drawings' | 'cost'; pct?: number; ofProfit: number } }

export function dscrFragilityOf(c: DscrCase, seat: DscrSeat = {}): DscrFragility | undefined {
  const t = c.target, base = runSeat(c, seat), now = failsOf(base, t);
  if (!base || !now || now.length || (t.minimum === undefined && t.average === undefined)) return undefined;
  const search = (most: number, per: number, by: (n: number) => DscrPress): DscrRoom => {
    const bars = (n: number) => failsOf(runSeat(c, seat, by(n / per)), t);
    const upTo = (id: (b: DscrBar) => boolean) => { const no = (n: number) => { const m = bars(n); return !m || m.some(id); }; return no(most) ? (leastWhole(0, most, no) - 1) / per : undefined; };
    const main = upTo(t.minimum === undefined ? () => true : (b) => b.id !== 'average');
    const avg = t.minimum !== undefined && t.average !== undefined ? upTo((b) => b.id === 'average') : undefined;
    return { room: main ?? most / per, ...(main === undefined ? { beyond: true } : {}), ...(avg !== undefined && avg < (main ?? Infinity) ? { sooner: { id: 'average' as const, room: avg } } : {}) };
  };
  const out: DscrFragility = { profit: search(1000, 10, (n) => ({ profitPct: n })) };
  const rate = Math.min(LENDER.breaks.rateUpTo, MOST.ratePct - base.c.loan.ratePct);
  if (rate > 0) out.rate = search(Math.floor(rate * 20), 20, (n) => ({ ratePoints: n }));
  const p0 = base.c.proj[0].pbdit ?? 0, drawn = -(base.plan.years.find((y) => y.drawings)?.drawings ?? 0) / 12, of = drawn > 0 ? 'drawings' as const : 'cost' as const;
  // Enough taken out to leave no cash at all, in a hundred thousand steps: fine enough to a rupee on a small business.
  const most = Math.max(...base.statement.rows.map((r) => r.available), 0) / 12 + 1, per = Math.min(1, 1e5 / most);
  const o = search(Math.ceil(most * per), per, (n) => (of === 'drawings' ? { drawings: n } : { cost: n }));
  const least = Math.min(o.room, o.sooner?.room ?? Infinity);
  out.outgo = { ...o, of, ...(drawn > 0 ? { pct: (o.room / drawn) * 100 } : {}), ofProfit: p0 > 0 ? (least * 1200) / p0 : 0 };
  return out;
}
export const dscrRoomTones = (f: DscrFragility): Partial<Record<keyof DscrFragility, RoomTone>> => ({
  ...(f.profit ? { profit: roomTone(Math.min(f.profit.room, f.profit.sooner?.room ?? Infinity), DATA.rooms.profit) } : {}),
  ...(f.rate ? { rate: roomTone(Math.min(f.rate.room, f.rate.sooner?.room ?? Infinity), DATA.rooms.rate) } : {}),
  ...(f.outgo ? { outgo: roomTone(f.outgo.ofProfit, DATA.rooms.outgo) } : {}),
});

/** The arrangement with the rate raised and the profit lowered, each by the steps the data names. */
export interface DscrStress { id: 'rate' | 'profit'; by: number; minimum?: { dscr: number; fy: string }; average?: number; meets: boolean }
export function dscrStress(c: DscrCase, seat: DscrSeat = {}): DscrStress[] {
  const line = (id: DscrStress['id'], by: number, press: DscrPress): DscrStress[] => {
    const r = runSeat(c, seat, press);
    return r ? [{ id, by, minimum: r.statement.minimum, average: testedAverage(r.statement), meets: !shortfall(r.statement, c.target) }] : [];
  };
  return [...LENDER.rate.points.flatMap((n) => line('rate', n, { ratePoints: n })), ...DATA.stress.profit.flatMap((n) => line('profit', n, { profitPct: n }))];
}

/** The same loan repaid each way: its interest over the whole tenure, and whether it meets. */
export interface DscrMethod { style: RepaymentStyle; first: number; interest: number; minimum?: { dscr: number; fy: string }; average?: number; meets: boolean }
export const STYLES: RepaymentStyle[] = ['emi', 'equal-principal', 'stepped'];
export function dscrMethods(c: DscrCase, seat: DscrSeat = {}): DscrMethod[] {
  return STYLES.flatMap((style) => {
    const r = runSeat(c, { ...seat, style }), a = r && amortization(r.c.loan);
    if (!r || !a || !('months' in a)) return [];
    return [{ style, first: a.months.find((m) => m.principal > 0)?.paid ?? 0, interest: a.totalInterest, minimum: r.statement.minimum, average: testedAverage(r.statement), meets: !shortfall(r.statement, c.target) }];
  });
}

// ---- Why the DSCR falls short ----

/** What pulls the lowest year under: loans already running, the owner's drawings, the profit itself, or the new loan's own
 * instalments; the last is a tenure too short when a longer one alone would meet the benchmarks, else a loan too large. */
export type DscrDriver = 'no-cash' | 'existing' | 'drawings' | 'tenure' | 'interest' | 'loan';
export interface DscrDiagnosis {
  /** The main driver first, then one that adds to it. */
  drivers: DscrDriver[]; fy: string; dscr?: number;
  /** The year's cash for debt service, and before the drawings came out of it. */
  cash: number; before: number;
  drawings: number; existing: number; proposed: number;
  /** The drawings alone put the year below its debt service: the cash covers it before them and not after. */
  drawn?: true;
  /** The year's whole debt service, and the cash the existing loans leave for the new one. */
  service: number; left: number; /** The new loan's interest in the year. */ interest: number;
  /** The year's debt service as a share of the cash, the drawings of the cash before them, percent. */
  loadPct?: number; drawingsPct?: number;
  /** Months: as arranged, the longest tried, and the shortest whole years that alone meet the benchmarks. */
  tenure: number; longest: number; enough?: number;
}
/** Read in the lowest year of a statement that misses a benchmark; nothing when it meets both, or when the year's own lines,
 * added up again from the profit, do not come to the statement's cash and debt service. */
export function dscrDiagnosisOf(c: DscrCase, a: DscrSeat = {}, r = runSeat(c, a)): DscrDiagnosis | undefined {
  const t = c.target, year = r?.statement.minimum?.fy, row = r?.statement.rows.find((x) => x.fy === year) ?? r?.statement.rows.find((x) => x.counted && x.available <= 0);
  if (!r || !row || !shortfall(r.statement, t)) return undefined;
  const y = r.plan.split.find((x) => x.fy === row.fy), p = r.c.proj.find((x) => x.fy === row.fy), now = seatRead(r.c);
  if (!y || !p) return undefined;
  const drawings = p.drawings ?? 0, existing = y.interestRunning + y.principalRunning + (p.existingEmis ?? 0), proposed = y.interestNew + y.principalNew, before = row.available + drawings;
  // The year's debt service again, the new loan's off its own schedule and the rest from the loans running.
  const own = [{ ...r.c.loan, alongside: undefined }, ...(r.c.loan.alongside?.loans ?? [])].map(amortization);
  const paid = own.reduce((n, m) => { const v = 'years' in m ? m.years.find((x) => x.fy === row.fy) : undefined; return n + (v ? v.interest - (v.added ?? 0) + v.principal : 0); }, 0) - (p.interestFromCost ?? 0) + (p.addedFromCost ?? 0);
  if (!money(paid, proposed)) return undefined;
  const longest = Math.min(LONGEST, Math.max(CAPS_TENURE, now.tenure)), meets = (s: DscrSeat, x = c) => { const g = runSeat(x, { ...a, ...s }); return !!g && !shortfall(g.statement, t); };
  let enough: number | undefined;
  for (let m = Math.floor(now.tenure / 12) * 12 + 12; m <= longest && enough === undefined; m += 12) if (meets({ tenure: m })) enough = m;
  const none = { ...c, proj: c.proj.map((v) => ({ ...v, existingEmis: 0, otherLoansInterest: 0, otherLoansPrincipal: 0 })), loan: { ...c.loan, alongside: { ...c.loan.alongside, running: [] } } } as DscrCase;
  const loadPct = row.available > 0 ? (row.service / row.available) * 100 : undefined, drawingsPct = drawings > 0 && before > 0 ? (drawings / before) * 100 : undefined;
  const all: [DscrDriver, boolean][] = [
    ['no-cash', before <= 0],
    // Each alone decides it when the benchmarks are met without it.
    ['existing', existing > 0 && meets({}, none)],
    ['drawings', drawings > 0 && meets({ drawings: 0 })],
    ['tenure', enough !== undefined],
    ['loan', before > 0],
  ];
  const main = all.find(([, is]) => is)?.[0] ?? 'loan';
  const drawn = drawings > 0 && before >= row.service && row.available < row.service;
  // One that adds to it: drawings that put the year below its instalments, a quarter of the cash or of the debt service, or interest above half the instalments.
  const adds: DscrDriver | undefined = main !== 'drawings' && before > 0 && (drawn || (drawingsPct ?? 0) >= Q_SHARE) ? 'drawings' : main !== 'existing' && existing >= (row.service * Q_SHARE) / 100 ? 'existing'
    : main === 'loan' && y.interestNew > proposed / 2 ? 'interest' : main === 'existing' || main === 'drawings' ? (enough !== undefined ? 'tenure' : undefined) : undefined;
  return { drivers: adds ? [main, adds] : [main], fy: row.fy, ...(row.dscr === undefined ? {} : { dscr: row.dscr }), cash: row.available, before, drawings, existing, proposed, ...(drawn ? { drawn } : {}), service: row.service, left: Math.max(0, row.available - existing), interest: y.interestNew,
    ...(loadPct === undefined ? {} : { loadPct }), ...(drawingsPct === undefined ? {} : { drawingsPct }), tenure: now.tenure, longest, ...(enough === undefined ? {} : { enough }) };
}

// ---- The three arrangements ----

export type DscrStanceId = 'conservative' | 'balanced' | 'aggressive';
export interface DscrMove { id: DscrSeatId; from: number | string; to: number | string }
export interface DscrStance {
  id: DscrStanceId; label: string; says: string; seat: DscrSeat; run: DscrRun; bars: DscrBar[]; works: boolean;
  /** It also meets them under every press it holds. */
  held: boolean; still: DscrBarId[]; moves: DscrMove[]; holds: DscrPress[]; room?: DscrFragility;
}
export interface DscrMakeAsk { /** The levers the borrower keeps as entered. */ locked?: DscrSeatId[] }

/** The round step a loan moves in: ₹1,000 up to ₹99 lakh. */
export const loanStep = (amount: number) => Math.max(CAPS.stepLeast, 10 ** Math.floor(Math.log10(Math.max(1, amount))) / CAPS.stepOfLoan);

function stanceOf(c: DscrCase, base: DscrRun, d: (typeof DATA.stances)[number], ask: DscrMakeAsk): DscrStance {
  const typed = seatRead(c), free = (id: DscrSeatId) => !ask.locked?.includes(id), t = c.target;
  const holds = d.holds as DscrPress[], presses: DscrPress[] = [...holds].reverse().concat({});
  const passes = (s: DscrSeat, press: DscrPress) => { const m = failsOf(runSeat(c, s, press), t, press.cashPct); return !!m && !m.length; };
  const holdsAll = (s: DscrSeat) => presses.every((p) => passes(s, p));

  // The shapes the loan may take, least change first: whole years longer, a shorter moratorium, another way to repay.
  const longest = Math.min(LONGEST, Math.max(d.tenureMost, typed.tenure)), tenures: (number | undefined)[] = [undefined];
  if (free('tenure')) for (let m = Math.floor(typed.tenure / 12) * 12 + 12; m <= longest; m += 12) tenures.push(m);
  const rests: (number | undefined)[] = [undefined, ...(free('moratorium') && typed.moratorium > d.moratoriumMost ? [d.moratoriumMost] : [])];
  const styles: (RepaymentStyle | undefined)[] = [undefined, ...(free('style') ? (d.styles as RepaymentStyle[]).filter((v) => v !== typed.style) : [])];
  const shapes = styles.flatMap((style) => rests.flatMap((moratorium) => tenures.map((tenure): DscrSeat => ({
    ...(style ? { style } : {}), ...(moratorium === undefined ? {} : { moratorium }), ...(tenure === undefined ? {} : { tenure }) }))))
    .filter((s) => !!withDscrSeat(c, s));

  const taken = (p: number) => Math.floor((typed.drawings * (1 - p / 100)) / 100) * 100;
  const cuts = free('drawings') && d.drawingsPct && typed.drawings > 0 ? [0, d.drawingsPct] : [0];
  const raised = (p: number) => Math.round(typed.profit * (1 + p / 100));
  const ups = free('profit') && d.profitPct && typed.profit > 0 ? [0, d.profitPct] : [0];
  /** Nothing of the owner's own first, then less drawn, then more profit on top of that: never more profit with the drawings untouched. */
  const asks = [...cuts.map((cut) => ({ cut, up: 0 })), ...ups.filter(Boolean).map((up) => ({ cut: cuts[cuts.length - 1], up }))];
  const own = (cut: number, up: number): DscrSeat => ({ ...(cut ? { drawings: taken(cut) } : {}), ...(up ? { profit: raised(up) } : {}) });
  /** The fewest whole points of a lever that still hold, given that the most does. */
  const fewest = (most: number, seat: (n: number) => DscrSeat) => (most ? leastWhole(0, most, (n) => holdsAll(seat(n))) : 0);

  /** The least of the owner's own that holds: the drawings are cut in full before a higher profit is assumed (Rahul, UX-99),
   * then as much of the cut given back as that profit leaves room for. */
  const leastOwn = (s: DscrSeat, cut: number, up: number) => { const u = fewest(up, (n) => ({ ...s, ...own(cut, n) })); return own(fewest(cut, (n) => ({ ...s, ...own(n, u) })), u); };

  const step = loanStep(typed.amount), low = Math.ceil((typed.amount * CAPS.loanLeastPct) / 100 / step), asked = Math.floor(typed.amount / step);
  /** The largest loan, in round steps, a shape holds between two; nothing when even the least fails. */
  const largest = (s: DscrSeat, from: number, to: number): number | undefined => {
    const holdsAt = (n: number) => holdsAll({ ...s, amount: n * step });
    return !holdsAt(from) ? undefined : holdsAt(to) ? to : leastWhole(from, to, (n) => !holdsAt(n)) - 1;
  };

  const asIs = (): DscrSeat | undefined => {
    for (const { cut, up } of asks) for (const shape of shapes) if (holdsAll({ ...shape, ...own(cut, up) })) {
      return { ...shape, ...leastOwn(shape, cut, up) };
    }
    return undefined;
  };
  const most = (from: number, to: number): DscrSeat | undefined => {
    // Less drawn and more profit come in only to carry the loan asked, never one above it, and only as much as that takes.
    let best: { shape: DscrSeat; cut: number; up: number; n: number } | undefined;
    for (const { cut, up } of asks) {
      if (best && best.n >= asked) break;
      const end = cut || up ? Math.min(to, asked) : to;
      for (const shape of shapes) {
        const start = best ? best.n + 1 : from, n = start <= end ? largest({ ...shape, ...own(cut, up) }, start, end) : undefined;
        if (n !== undefined) best = { shape, cut, up, n };
      }
    }
    if (!best) return undefined;
    const { shape, cut, up, n } = best, amount = n * step;
    return { ...shape, amount, ...leastOwn({ ...shape, amount }, cut, up) };
  };

  const canSize = free('amount') && low < asked, fits = asIs();
  let seat: DscrSeat | undefined;
  if (d.loan === 'most' && free('amount')) {
    const top = Math.floor((typed.amount * CAPS.loanMostPct) / 100 / step), up = most(low, top);
    // Never a larger loan resting on more profit or less drawn than entered: those only carry the loan asked.
    seat = up && ((up.amount as number) >= typed.amount || !fits) ? up : fits;
  } else seat = fits ?? (canSize ? most(low, asked) : undefined);

  const chosen = seat ?? { ...shapes[shapes.length - 1], ...own(cuts[cuts.length - 1], ups[ups.length - 1]), ...(canSize ? { amount: low * step } : {}) };
  const tried = runSeat(c, chosen), run = tried ?? base, end = tried ? chosen : {}, bars = dscrBars(run.statement, t), was = typed as Record<string, unknown>;
  const works = bars.every((b) => b.meets), held = works && holds.every((p) => passes(end, p)), room = works ? dscrFragilityOf(c, end) : undefined;
  return {
    id: d.id as DscrStanceId, label: d.label, says: d.says, seat: end, run, bars, works, held, still: bars.filter((b) => !b.meets).map((b) => b.id), holds,
    moves: (Object.entries(end) as [DscrSeatId, number | string][]).filter(([k, v]) => was[k] !== v).map(([id, to]) => ({ id, from: was[id] as number | string, to })),
    ...(room ? { room } : {}),
  };
}

export function dscrMakeItWork(c: DscrCase, ask: DscrMakeAsk = {}, only?: DscrStanceId): DscrStance[] {
  if (c.target.minimum === undefined && c.target.average === undefined) return [];
  const base = runSeat(c);
  return base ? DATA.stances.filter((d) => !only || d.id === only).map((d) => stanceOf(c, base, d, ask)) : [];
}
export { SHORTEST, LONGEST, runSeat, seatRead, withDscrSeat, type DscrPress, type DscrRun, type DscrSeat, type DscrSeatId };
