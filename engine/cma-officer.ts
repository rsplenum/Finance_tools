/**
 * The credit officer on a CMA (DESK-CMA, Rahul's brief of 26-12-2026): the questions the figures raise
 * (`cmaOfficerQueries`), three arrangements a bank could accept (`cmaMakeItWork`) and the margin of safety of any of them
 * (`cmaFragilityOf`). No figure is worked on a page.
 *
 * The limit sought is the bank borrowing at the projected year's end. Both assessments are always worked: the turnover
 * method (20% of the projected sales) governs while its limit is within ₹5 crore, the second method (75% of the current assets less the
 * other current liabilities) above it (engine/cma.ts). Form VI ties to Form III with no balancing figure: what the
 * long-term funds leave after the long-term uses is the change in the net working capital, worked by both routes for every
 * year (`tieOut`).
 *
 * Every trial is a whole CMA run again on a seat of levers (engine/cma-seat.ts), itself worked twice. The searches halve
 * whole steps (`leastWhole`), so they end on figures of any size. Pure, no DOM.
 */
import DATA from './data/cma-officer.json';
import { rupee } from './cast';
import { fyLabels, overLimit, secondLimit, TURNOVER, type Cma, type CmaInput, type CmaYear, type Figures, type Second, type YearId } from './cma';
import { cmaDiagnose, monthsRoom } from './cma-plan';
import { grossPctOf, isCma, lastOf, seatRead, seatRun, type CmaPress, type CmaRun, type CmaSeat, type SeatId } from './cma-seat';
import { levelFor, type Case, type Levels, type RatioId } from './ratios';
import { fallsShort } from './say';
import { lakhCrore, leastWhole, roomTone, type RoomTone } from './util';

const EPS = 1e-9, DAYS = 365, H = DATA.history, CAPS = DATA.caps;
const rs = (n: number) => lakhCrore(Math.round(n), { about: false }).replace('-', '−');
const p1 = (n: number) => `${+n.toFixed(1)}%`.replace('-', '−'), d0 = (n: number) => `${Math.round(n)} days`;
/** A ratio beside its level: two places, four where two would read as the level itself. */
const x2 = (n: number, level: number) => (Math.abs(+n.toFixed(2) - level) < EPS && Math.abs(n - level) > EPS ? n.toFixed(4) : n.toFixed(2)).replace('-', '−');
const planYears = (r: Cma) => r.years.filter((y) => y.kind !== 'audited');
const lastAudited = (r: Cma) => r.years.filter((y) => y.kind === 'audited').at(-1);

// ---- The benchmarks ----

export type CmaLevels = Levels & { iscr?: number };
export type BarId = 'mpbf' | 'cash' | 'fund' | 'iscr' | RatioId;
/** The levels the CMA is read against: the current ratio's and the ISCR's are the officer's own, the rest the lender's. */
export function cmaLevels(c: Case, lv: CmaLevels = {}): CmaLevels {
  return { ...lv, currentRatio: lv.currentRatio ?? DATA.levels.currentRatio.level, iscr: lv.iscr ?? DATA.levels.iscr.level };
}
/** A new or enhanced limit, or a renewal: as the borrower says, else a renewal when the limit sought is within the one held. */
export const caseOf = (x: Pick<CmaInput, 'existingLimit' | 'figures'>, said?: Case): Case => {
  const held = x.existingLimit ?? 0, sought = (x.figures.proj as Figures | undefined)?.bankWc ?? 0;
  return said ?? (held > 0 && sought <= held + 1 ? 'renewal' : 'fresh');
};

/** The case an arrangement is read as: the borrower's own, never eased. An increase cut back to the limit held keeps the
 * levels of the increase it was made on, and a renewal raised past it takes an increase's (Rahul, 27-12-2026, UX-98.4). */
export const caseAt = (x: Pick<CmaInput, 'existingLimit' | 'figures'>, at: Pick<CmaInput, 'existingLimit' | 'figures'>, said?: Case): Case => (caseOf(x, said) === 'fresh' ? 'fresh' : caseOf(at, said));

export interface CmaBar { id: BarId; label: string; unit: 'times' | 'rupees'; at: 'least' | 'most'; level: number; value?: number; fy?: string; /** Undefined when it is not read (no term loan, no interest, no collateral said). */ meets?: boolean; /** How far it falls short, in rupees, where it is a sum of money. */ short?: number; na?: string }

export interface Assessed {
  fy: string; sought: number;
  /** The method that governs, its limit, and the limit sought above it. */
  by: 'turnover' | 'second'; limit: number; over: number;
  turnover: number; second: number;
  currentAssets: number; otherCl: number; nwc: number; gap: number;
  /** The margin each method asks for from long-term funds, and what the net working capital lacks of it. */
  turnoverMargin: number; turnoverShort: number; secondMargin: number; secondShort: number;
}
/** Form V for the projected year, both methods. */
export function assessed(r: Cma, short = 0): Assessed {
  const y = lastOf(r), t = r.turnover.at(-1) as Cma['turnover'][number], sought = y.f.bankWc - short;
  const s = secondLimit(y.currentAssets, y.currentLiabilities - y.f.bankWc, y.nwc), by = r.aboveLine ? 'second' : 'turnover', limit = by === 'second' ? s.limit : t.limit;
  return { fy: y.fy, sought, by, limit, over: overLimit(sought, limit), turnover: t.limit, second: s.limit, currentAssets: y.currentAssets, otherCl: s.otherCl, nwc: y.nwc, gap: s.gap,
    turnoverMargin: t.margin, turnoverShort: Math.max(0, t.margin - y.nwc), secondMargin: s.margin, secondShort: Math.max(0, s.margin - y.nwc) };
}

export interface Tie { id: YearId; fy: string; kind: CmaYear['kind']; sources: number; uses: number; longTerm: number; /** The change in Form III's net working capital. */ nwcUp: number; ties: boolean; /** Assets less liabilities: nil. */ apart: number }
/** Form VI against Form III, every year with one before it: long-term sources less uses is the change in net working capital. */
export function tieOut(r: Cma): Tie[] {
  return r.flow.map((f) => {
    const i = r.years.findIndex((y) => y.fy === f.fy), y = r.years[i], nwcUp = y.nwc - r.years[i - 1].nwc, longTerm = f.sources - f.uses;
    const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.01, 1e-9 * Math.max(Math.abs(y.assets), Math.abs(f.sources)));
    return { id: y.id, fy: f.fy, kind: y.kind, sources: f.sources, uses: f.uses, longTerm, nwcUp, ties: near(longTerm, nwcUp) && near(y.assets, y.liabilities), apart: y.assets - y.liabilities };
  });
}
/** Form V by the second method for each year ahead, beside the turnover method's: 75% of the current assets less the current
 * liabilities other than bank borrowing, the margin the larger of 25% and the net working capital. */
export const secondYears = (r: Cma): (Second & { fy: string })[] =>
  planYears(r).map((y) => ({ fy: y.fy, ...secondLimit(y.currentAssets, y.currentLiabilities - y.f.bankWc, y.nwc) }));
/** The same from a CMA in whole rupees, as printed: the margin to the rupee, every other line from it. */
export const secondPrinted = (r: Cma): (Second & { fy: string })[] => secondYears(r).map((s) => {
  const margin = rupee(s.margin), onMargin = s.gap - margin;
  return { ...s, margin, onMargin, limit: Math.max(0, Math.min(onMargin, s.onNwc)), short: Math.max(0, margin - s.nwc) };
});
/** Below nil by more than a rupee: the seats round to the rupee, so a tie to the rupee is a tie. */
const under = (v: number) => v < -1;

/** Every benchmark on one run, in the order a credit officer reads them. */
export function cmaBars(run: CmaRun, c: Case, lv?: CmaLevels): CmaBar[] {
  const { r, input, short } = run, a = assessed(r, short), levels = cmaLevels(c, lv), ys = planYears(r);
  const cashLeast = ys.reduce((m, y) => (y.f.cash < m.f.cash ? y : m)), ties = tieOut(r).filter((t) => t.kind !== 'audited');
  const worst = ties.length ? ties.reduce((m, t) => (t.longTerm < m.longTerm ? t : m)) : undefined;
  const out: CmaBar[] = [
    { id: 'mpbf', label: 'Limit within the assessed MPBF', unit: 'rupees', at: 'most', level: a.limit, value: a.sought, fy: a.fy, meets: a.over <= 1, ...(a.over > 1 ? { short: a.over } : {}) },
    { id: 'cash', label: 'Closing cash', unit: 'rupees', at: 'least', level: 0, value: short > 0 ? -short : cashLeast.f.cash, fy: short > 0 ? a.fy : cashLeast.fy, meets: short <= 1, ...(short > 1 ? { short } : {}) },
  ];
  if (worst) out.push({ id: 'fund', label: 'Long-term sources less long-term uses', unit: 'rupees', at: 'least', level: 0, value: worst.longTerm, fy: worst.fy, meets: !under(worst.longTerm), ...(under(worst.longTerm) ? { short: -worst.longTerm } : {}) });
  for (const k of cmaDiagnose(r, input, c, levels).checks) out.push({ id: k.id, label: k.label, unit: 'times', at: k.at, level: k.level, ...(k.worst !== undefined ? { value: k.worst } : {}), ...(k.fy ? { fy: k.fy } : {}), ...(k.meets !== undefined ? { meets: k.meets } : {}), ...(k.short ? { short: k.short.amount } : {}), ...(k.na ? { na: k.na } : {}) });
  const is = ys.filter((y) => y.iscr !== undefined), w = is.length ? is.reduce((m, y) => ((y.iscr as number) < (m.iscr as number) ? y : m)) : undefined, level = levels.iscr as number;
  const iscr: CmaBar = { id: 'iscr', label: DATA.levels.iscr.label, unit: 'times', at: 'least', level, ...(w ? { value: w.iscr, fy: w.fy, meets: (w.iscr as number) >= level - EPS } : { na: 'no interest to pay' }) };
  if (iscr.meets === false && w) iscr.short = level * w.interest - (w.iscr as number) * w.interest;
  out.splice(out.findIndex((b) => b.id === 'interestCover'), 0, iscr);
  return out;
}
/** What an arrangement must clear: every benchmark read, but the security cover, which only collateral moves. */
export const cmaMisses = (bars: CmaBar[]): CmaBar[] => bars.filter((b) => b.meets === false && b.id !== 'securityCover');

// ---- The questions ----

export type CmaQueryId = 'mpbf' | 'nwc' | 'fund' | 'growth' | 'margin' | 'stockDays' | 'debtorDays' | 'creditorDays' | 'quasi' | 'tolTnw' | 'iscr' | 'dscr' | 'cash' | 'drawings';
export interface CmaQuery {
  id: CmaQueryId;
  /** The box it is about: a cell of the forms (`proj.bankWc`), or `quasi`. */
  field: string;
  /** `stop`: the case does not go on until it is answered; `ask`: a reason in the file settles it. */
  tone: 'stop' | 'ask';
  eq: string; says: string; question: string;
  fy: string; is: number; norm?: number; by?: number; unit: 'rupees' | 'percent' | 'days' | 'times';
}

/** The audited years' own growth a year, compounded from the oldest to the latest, percent; nothing without two years. */
export function pastGrowth(r: Cma): number | undefined {
  const a = r.years.filter((y) => y.kind === 'audited' && y.f.sales > 0);
  return a.length < 2 ? undefined : (Math.pow((a.at(-1) as CmaYear).f.sales / a[0].f.sales, 1 / (a.length - 1)) - 1) * 100;
}
const bestOf = (r: Cma, of: (y: CmaYear) => number | undefined) => {
  const v = r.years.filter((y) => y.kind === 'audited').map((y) => ({ v: of(y), fy: y.fy })).filter((y): y is { v: number; fy: string } => y.v !== undefined);
  return v.length ? v.reduce((a, b) => (b.v > a.v ? b : a)) : undefined;
};
const ebitdaPct = (y: CmaYear) => (y.f.sales > 0 ? (y.pbdit / y.f.sales) * 100 : undefined);

/** Closing cash typed below nil: the CMA is not worked on it, so it is asked from the figures alone. */
function cashBelow(x: CmaInput, fy: (id: YearId) => string): CmaQuery[] {
  for (const id of ['est', 'proj'] as const) {
    const v = x.figures[id]?.cash;
    if (v !== undefined && v < 0) return [{ id: 'cash', field: `${id}.cash`, tone: 'stop', eq: `Closing cash −${rs(-v)} in ${fy(id)}`, says: `A business cannot pay out cash it does not have, so banks expect the closing cash to be zero or more in every year. On your figures, the business pays out ${rs(-v)} more than it has in ${fy(id)}. The balance sheet can be completed only when you show where that ${rs(-v)} comes from.`, question: 'Which funds pay for this: more capital, a term loan or a larger limit?', fy: fy(id), is: v, norm: 0, by: -v, unit: 'rupees' }];
  }
  return [];
}

/** What more or fewer holding days do to the working capital, in the words of who pays whom. */
function daysSay(id: 'stockDays' | 'debtorDays' | 'creditorDays', now: number, was: number, more: boolean, worth: string, fy: string): string {
  const [n, w] = [d0(now), d0(was)];
  return id === 'debtorDays' ? `Banks compare your debtor days with the audited years, because the limit pays for what customers owe you. Customers pay in ${n} instead of ${w}, so ${worth} ${more ? 'more' : 'less'} is stuck with them in ${fy}.`
    : id === 'stockDays' ? `Banks compare your stock days with the audited years, because the limit pays for the stock you hold. You hold stock for ${n} instead of ${w}, so ${worth} ${more ? 'more' : 'less'} is tied up in stock in ${fy}.`
    : `Banks compare your creditor days with the audited years, because credit from suppliers reduces the limit you need. You pay suppliers in ${n} instead of ${w}, so you need ${worth} ${more ? 'more' : 'less'} of your own or the bank’s money in ${fy}.`;
}

export interface QueryAsk { case?: Case; levels?: CmaLevels; /** The rest of the closing cash an arrangement lacks at its limit. */ short?: number }
/** The questions a credit officer would raise on these figures, the ones that stop the case first. */
export function cmaOfficerQueries(x: CmaInput, r: Cma | undefined, ask: QueryAsk = {}): CmaQuery[] {
  if (!r) return cashBelow(x, (id) => fyLabels(x.startYear)[id as YearId]);
  const c = caseOf(x, ask.case), a = assessed(r, ask.short), levels = cmaLevels(c, ask.levels), out: CmaQuery[] = [], old = lastAudited(r), y = lastOf(r), ys = planYears(r);
  const add = (q: CmaQuery) => out.push(q);
  // 1. The limit sought above the assessed one.
  if (a.over > 1) {
    const [own, other, theirs] = a.by === 'turnover' ? ['turnover method', 'second method', a.second] as const : ['second method', 'turnover method', a.turnover] as const;
    // A limit of nil is said with its reason, never as a figure to come down to (UX-116).
    const none = a.limit > 0 ? undefined : a.by === 'turnover'
      ? !(r.turnover.at(-1) as Cma['turnover'][number]).need ? `You show no sales for ${a.fy}, so the turnover method allows no bank limit.`
        : `The turnover method puts the working capital you need for ${a.fy} at ${rs((r.turnover.at(-1) as Cma['turnover'][number]).need)}. It allows no bank limit, because your own long-term funds already pay for ${rs(a.nwc)} of current assets.`
      : `Credit from suppliers, other current liabilities and your margin already cover all the current assets in ${a.fy}, so the second method allows no bank limit.`;
    add({ id: 'mpbf', field: 'proj.bankWc', tone: 'stop', eq: `Limit sought ${rs(a.sought)} > ${rs(a.limit)} assessed`, says: `${none ?? `${a.by === 'turnover' ? `Banks work out the limit from your sales (the ${own}), because the stock and debtors a business needs grow with its sales` : `Banks work out the limit from your current assets (the ${own}), so that it pays only for stock and debtors`}. That allows ${rs(a.limit)} for ${a.fy}. You asked for ${rs(a.sought)}, which is ${rs(a.over)} more.`}${a.by === 'turnover' ? (theirs > 0 ? '' : ` The ${other} gives no limit either.`) : ` The ${other} is only for limits up to ₹5 crore, and yours works out higher by it, so it is not used.`}`,
      question: none ? `What do you need the ${rs(a.sought)} limit for?` : `Can you lower the limit to ${rs(a.limit)}? If not, what do you need the extra ${rs(a.over)} for?`, fy: a.fy, is: a.sought, norm: a.limit, by: a.over, unit: 'rupees' });
  }
  // 2. The margin from long-term funds.
  const crLevel = levels.currentRatio as number, low = ys.filter((v) => v.currentRatio !== undefined && (v.currentRatio as number) < crLevel - EPS);
  if (low.length || a.turnoverShort > 1) {
    const v = low.length ? low.reduce((m, q) => ((q.currentRatio as number) < (m.currentRatio as number) ? q : m)) : y, s = secondLimit(v.currentAssets, v.currentLiabilities - v.f.bankWc, v.nwc), gap = Math.max(0, s.margin - v.nwc);
    const five = (v.f.sales * TURNOVER.marginPct) / 100, lacks = Math.max(0, five - v.nwc);
    // Each method has its own margin. The larger shortfall is asked for, so that both are met; past ₹5 crore only the second method applies.
    const byFive = lacks > gap && !(r.aboveLine && gap > 1), need = byFive ? lacks : gap;
    if (need > 1) add({ id: 'nwc', field: `${v.id}.capital`, tone: v.nwc <= 0 || (r.aboveLine ? gap : lacks) > 1 ? 'stop' : 'ask', eq: v.currentRatio !== undefined && low.length ? `Current ratio ${x2(v.currentRatio, crLevel)} < ${crLevel}` : `Net working capital ${rs(v.nwc)} < ${rs(five)}`,
      says: `Banks want your capital and long-term loans to pay for a part of the current assets, so that the business does not run only on short-term borrowing. The benchmark is ${byFive ? `5% of the sales, which is ${rs(five)}` : `25% of the current assets, which is ${rs(s.margin)} of ${rs(v.currentAssets)}`} in ${v.fy}. ${v.nwc < 0 ? `The business has no long-term funds in its current assets: the current liabilities are ${rs(-v.nwc)} more, so it is ${rs(need)} short.` : `Long-term funds pay for ${rs(v.nwc)} of the current assets now, so the business is ${rs(need)} short.`}`,
      question: `Can you bring in ${rs(need)} as capital or a subordinated loan, and borrow that much less from the bank?`, fy: v.fy, is: v.nwc, norm: byFive ? five : s.margin, by: need, unit: 'rupees' });
  }
  // 3. Long-term uses paid from the working-capital limit.
  for (const t of tieOut(r).filter((v) => under(v.longTerm) && (v.kind !== 'audited' || v.id === old?.id))) {
    const f = r.flow.find((v) => v.fy === t.fy) as Cma['flow'][number], spent = ([['new fixed assets', f.capex, 'netBlock'], ['drawings', f.drawings, 'drawings'], ['repaying the term loans', f.termDown, 'termLoans'], ['other non-current assets', f.nonCurrentUp, 'nonCurrent'], ['capital withdrawn', f.capitalOut, 'capital'], ['repaying the promoters’ loans', f.promoterDown, 'promoterLoans']] as const).reduce((m, v) => (v[1] > m[1] ? v : m));
    add({ id: 'fund', field: `${t.id}.${spent[2]}`, tone: t.kind === 'audited' ? 'ask' : 'stop', eq: `Long-term uses ${rs(t.uses)} > long-term sources ${rs(t.sources)}`,
      says: `Banks expect long-term funds to pay for fixed assets, loan repayments and drawings, because the cash credit is for stock and debtors. In ${t.fy} these need ${rs(t.uses)}, but the profit, capital and term loans bring in ${rs(t.sources)}. The other ${rs(-t.longTerm)} comes out of working capital, such as the cash credit. The largest part is ${spent[0]}, ${rs(spent[1])}.`,
      question: t.kind === 'audited' ? `Why did you use working capital for this in ${t.fy}, and have you put the money back?` : `Can a term loan or more capital pay this ${rs(-t.longTerm)} instead?`, fy: t.fy, is: t.uses, norm: t.sources, by: -t.longTerm, unit: 'rupees' });
  }
  // 4. The years ahead against the audited years.
  const past = pastGrowth(r);
  if (past !== undefined) {
    let worst: CmaQuery | undefined;
    for (const v of ys) {
      const i = r.years.indexOf(v), was = r.years[i - 1], g = was?.f.sales > 0 ? (v.f.sales / was.f.sales - 1) * 100 : undefined, added = v.f.netBlock - was.f.netBlock;
      const cap = Math.max(past * (added > 0 ? H.capexTimes : H.growthTimes), past + H.growthPoints);
      if (g === undefined || g <= cap + EPS || (worst && g - past <= (worst.by as number))) continue;
      worst = { id: 'growth', field: `${v.id}.sales`, tone: 'ask', eq: `Sales growth ${p1(g)} against ${p1(past)} per year in the audited years`, says: `Banks compare projected sales with the audited years, because the limit is worked out from the sales. Sales rise ${p1(g)} to ${rs(v.f.sales)} in ${v.fy}, with ${added > 0 ? `net fixed assets up by ${rs(added)}` : 'no addition to net fixed assets'}.`,
        question: 'Which orders, contracts or new capacity support this growth?', fy: v.fy, is: g, norm: past, by: g - past, unit: 'percent' };
    }
    if (worst) add(worst);
  }
  for (const [name, of, field] of [['Gross margin', (v: CmaYear) => grossPctOf(v.f), 'materials'], ['Operating margin (before interest, depreciation and tax)', ebitdaPct, 'sga']] as const) {
    const best = bestOf(r, of), top = bestOf({ ...r, years: ys.map((v) => ({ ...v, kind: 'audited' as const })) }, of);
    if (!best || !top || top.v - best.v <= H.marginPoints + EPS || out.some((q) => q.id === 'margin')) continue;
    const v = ys.find((q) => q.fy === top.fy) as CmaYear;
    add({ id: 'margin', field: `${v.id}.${field}`, tone: 'ask', eq: `${name} ${p1(top.v)} against ${p1(best.v)} in the best audited year`, says: `Banks compare the projected margin with the audited years, because the profit depends on it. The margin in ${v.fy} is ${+(top.v - best.v).toFixed(1)} points above ${best.fy}, the best audited year, which adds ${rs(((top.v - best.v) * v.f.sales) / 100)} to the projected profit.`,
      question: 'What lowers the costs or raises the prices by this much?', fy: v.fy, is: top.v, norm: best.v, by: top.v - best.v, unit: 'percent' });
  }
  // 5. The holding days against the last audited year.
  if (old) for (const [id, name, head, base] of [['stockDays', 'Stock', 'stock', (v: CmaYear) => v.costOfSales], ['debtorDays', 'Debtors', 'debtors', (v: CmaYear) => v.f.sales], ['creditorDays', 'Creditors', 'creditors', (v: CmaYear) => v.f.materials]] as const) {
    const was = old[id];
    if (was === undefined) continue;
    const far = ys.filter((v) => v[id] !== undefined).map((v) => ({ v, d: (v[id] as number) - was })).filter((q) => Math.abs(q.d) >= H.daysLeast && Math.abs(q.d) > (was * H.daysPct) / 100);
    if (!far.length) continue;
    const { v, d } = far.reduce((m, q) => (Math.abs(q.d) > Math.abs(m.d) ? q : m)), worth = (Math.abs(d) * base(v)) / DAYS, more = id === 'creditorDays' ? d < 0 : d > 0;
    add({ id, field: `${v.id}.${head}`, tone: 'ask', eq: `${name} ${d0(v[id] as number)} against ${d0(was)} in ${old.fy}`, says: daysSay(id, v[id] as number, was, more, rs(worth), v.fy),
      question: more ? `Why will ${id === 'stockDays' ? 'you hold stock for longer' : id === 'debtorDays' ? 'customers pay later' : 'you pay suppliers sooner'} than in ${old.fy}?` : `Why will ${id === 'stockDays' ? 'the stock sell faster' : id === 'debtorDays' ? 'customers pay sooner' : 'suppliers wait longer for their money'} than in ${old.fy}?`, fy: v.fy, is: v[id] as number, norm: was, by: Math.abs(d), unit: 'days' });
  }
  // 6. Subordinated loans, solvency, coverage, cash and drawings.
  if (x.quasiEquity) for (const v of ys) {
    const was = r.years[r.years.indexOf(v) - 1], fall = was.f.promoterLoans - v.f.promoterLoans;
    if (fall > 1) { add({ id: 'quasi', field: `${v.id}.promoterLoans`, tone: 'stop', eq: `Promoters’ loans ${rs(v.f.promoterLoans)} < ${rs(was.f.promoterLoans)} in ${was.fy}`, says: `Banks count the promoters’ loans as the owners’ own capital only if the loans stay in the business until the bank is repaid, because money the promoters can take back is still a debt. These loans fall by ${rs(fall)} in ${v.fy}.`, question: 'Will the promoters leave these loans in, by a letter of subordination?', fy: v.fy, is: v.f.promoterLoans, norm: was.f.promoterLoans, by: fall, unit: 'rupees' }); break; }
  }
  const sunk = ys.find((v) => v.books.tangibleWorth <= 0), tol = levelFor('tolTnw', c, levels), high = ys.filter((v) => v.tolTnw !== undefined && (v.tolTnw as number) > tol + EPS);
  if (sunk || high.length) {
    const v = sunk ?? high.reduce((m, q) => ((q.tolTnw as number) > (m.tolTnw as number) ? q : m)), loans = v.f.promoterLoans, worth = v.books.tangibleWorth, lacks = v.outside / tol - worth;
    add({ id: 'tolTnw', field: x.quasiEquity || loans <= 0 ? `${v.id}.capital` : 'quasi', tone: 'stop', eq: sunk ? `Tangible net worth ${worth < 0 ? '−' : ''}${rs(Math.abs(worth))}` : `TOL/TNW ${x2(v.tolTnw as number, tol)} > ${tol}`, says: `Banks compare what the business owes with the owners’ own money in it, because a business that runs mainly on borrowed money has little to fall back on in a bad year. In ${v.fy} it owes ${rs(v.outside)} to others, so the benchmark needs a tangible net worth of ${rs(v.outside / tol)} or more. The business has ${rs(worth)}, so it is ${rs(lacks)} short.`,
      question: !x.quasiEquity && loans > 0 ? `Can the promoters’ loans of ${rs(loans)} be subordinated to the bank, so that the bank counts them as net worth?` : 'Can you bring in more capital, or borrow less?', fy: v.fy, is: sunk ? worth : (v.tolTnw as number), norm: tol, unit: 'times' });
  }
  const least = levels.iscr as number, thin = ys.filter((v) => v.iscr !== undefined && (v.iscr as number) < least - EPS);
  if (thin.length) {
    const v = thin.reduce((m, q) => ((q.iscr as number) < (m.iscr as number) ? q : m)), by = (least - (v.iscr as number)) * v.interest;
    add({ id: 'iscr', field: `${v.id}.wcInterest`, tone: 'stop', eq: `ISCR ${x2(v.iscr as number, least)} < ${least.toFixed(2)}`, says: fallsShort({ when: `In ${v.fy}`, has: (v.iscr as number) * v.interest, due: v.interest, times: least, pay: (d) => `pay ${d} of interest`, of: 'the interest', show: rs }), question: 'Which costs, drawings or loans can you reduce?', fy: v.fy, is: v.iscr as number, norm: least, by, unit: 'times' });
  }
  const cover = levelFor('dscrLowest', c, levels), weak = ys.filter((v) => v.dscr !== undefined && (v.dscr as number) < cover - EPS);
  if (weak.length) {
    const v = weak.reduce((m, q) => ((q.dscr as number) < (m.dscr as number) ? q : m)), by = cover * (v.service as number) - v.available;
    add({ id: 'dscr', field: `${v.id}.termLoans`, tone: 'stop', eq: `DSCR ${x2(v.dscr as number, cover)} < ${cover}`, says: fallsShort({ when: `In ${v.fy}`, has: v.available, due: v.service as number, times: cover, pay: (d) => `pay ${d} due on the term loans`, show: rs }), question: 'Can you repay the term loans over a longer tenure, or draw less from the business?', fy: v.fy, is: v.dscr as number, norm: cover, by, unit: 'times' });
  }
  if ((ask.short ?? 0) > 1) add({ id: 'cash', field: 'proj.cash', tone: 'stop', eq: `Closing cash −${rs(ask.short as number)} in ${y.fy}`, says: `A business cannot pay out cash it does not have, so banks expect the closing cash to be zero or more in every year. ${a.sought >= 1 ? `Even with the bank limit of ${rs(a.sought)} that you ask for` : 'With no bank limit'}, the business is ${rs(ask.short as number)} short of cash in ${y.fy}.`, question: 'Which funds pay for this: more capital, a term loan or a larger limit?', fy: y.fy, is: -(ask.short as number), norm: 0, by: ask.short, unit: 'rupees' });
  for (const v of ys) if (v.f.drawings > Math.max(0, v.netProfit) + 1) {
    const by = v.f.drawings - v.netProfit;
    add({ id: 'drawings', field: `${v.id}.drawings`, tone: 'ask', eq: `Drawings ${rs(v.f.drawings)} > profit after tax ${v.netProfit < 0 ? '−' : ''}${rs(Math.abs(v.netProfit))}`, says: `Banks expect drawings to stay within the profit, because anything above it is taken from the capital. ${v.netProfit <= -1 ? `In ${v.fy} the business makes a loss of ${rs(-v.netProfit)} and the drawings are ${rs(v.f.drawings)}` : `Drawings in ${v.fy} are ${rs(by)} more than the year’s profit`}, so the net worth falls.`, question: v.netProfit <= -1 ? 'Can the drawings be stopped or reduced until the business makes a profit?' : 'Can the drawings be kept within the profit?', fy: v.fy, is: v.f.drawings, norm: v.netProfit, by, unit: 'rupees' });
    break;
  }
  return [...out.filter((q) => q.tone === 'stop'), ...out.filter((q) => q.tone === 'ask')];
}

// ---- The margin of safety ----

export interface Room { /** The most it may move with every benchmark still met. */ room: number; /** The benchmark that fails at the next step; none when it never fails in the range tried. */ breaks?: BarId }
export interface CmaFragility { sales?: Room; debtors?: Room; margin?: Room; rate?: Room }
export interface OfficerAsk { case?: Case; levels?: CmaLevels }
const PRESSES = [
  { id: 'sales', most: 1000, by: (n: number): CmaPress => ({ salesPct: n / 10 }), per: 10 },
  { id: 'debtors', most: 365, by: (n: number): CmaPress => ({ debtorDays: n }), per: 1 },
  { id: 'margin', most: 1000, by: (n: number): CmaPress => ({ marginPoints: n / 10 }), per: 10 },
  { id: 'rate', most: 400, by: (n: number): CmaPress => ({ ratePoints: n / 20 }), per: 20 },
] as const;

/** How far sales may fall, debtors slip, the gross margin fall and the rate rise, each alone, at the same limit, before a
 * benchmark fails. Nothing when the arrangement does not meet them all as it stands. */
export function cmaFragilityOf(x: CmaInput, seat: CmaSeat = {}, ask: OfficerAsk = {}): CmaFragility | undefined {
  const missed = (press: CmaPress) => { const run = seatRun(x, seat, press); return run ? cmaMisses(cmaBars(run, caseAt(x, run.input, ask.case), ask.levels)) : undefined; };
  const now = missed({});
  if (!now || now.length) return undefined;
  const out: CmaFragility = {}, P = x.figures.proj as Figures, pays = P.wcInterest + P.tlInterest > 0 || P.bankWc + P.termLoans > 0;
  for (const p of PRESSES) {
    if (p.id === 'rate' && !pays) continue;
    const fails = (n: number) => { const m = missed(p.by(n)); return !m || m.length > 0; };
    if (!fails(p.most)) { out[p.id] = { room: p.most / p.per }; continue; }
    const at = leastWhole(0, p.most, fails), first = missed(p.by(at))?.[0];
    out[p.id] = { room: (at - 1) / p.per, ...(first ? { breaks: first.id } : {}) };
  }
  return out;
}
export function cmaRoomTones(f: CmaFragility): Partial<Record<keyof CmaFragility, RoomTone>> {
  return Object.fromEntries((Object.entries(f) as [keyof CmaFragility, Room][]).map(([k, v]) => [k, roomTone(v.room, DATA.rooms[k])]));
}

// ---- The three arrangements ----

export type CmaStanceId = 'conservative' | 'balanced' | 'aggressive';
export interface CmaMove { id: SeatId | 'quasi'; from: number; to: number }
export interface CmaStance {
  id: CmaStanceId; label: string; says: string; seat: CmaSeat; run: CmaRun; bars: CmaBar[]; works: boolean; /** It also clears them under every press it holds. */ held: boolean; still: BarId[];
  moves: CmaMove[]; holds: CmaPress[]; room?: CmaFragility; /** Money the promoters bring in, over both years. */ own: number;
  /** The limit held today, when the arrangement comes to less: the benchmark that fails at that limit, and whether only under a press it holds. */
  below?: { existing: number; limit: number; fails?: CmaBar; pressed: boolean };
}
export interface MakeAsk extends OfficerAsk { /** The levers the borrower keeps as entered. */ locked?: (SeatId | 'quasi')[]; /** The most the promoters can bring in. */ capitalMost?: number }

/** The round step the limit and the capital move in: ₹10,000 on sales of ₹5 crore. */
export const stepOf = (sales: number) => Math.max(CAPS.stepLeast, 10 ** Math.floor(Math.log10(Math.max(1, sales / CAPS.stepOfSales))));

/** The most the promoters are asked to bring: the borrower's own figure, else a share of the last audited net worth. */
export function capitalMostOf(x: CmaInput, r: Cma, most?: number): number {
  const old = lastAudited(r) ?? r.years[0];
  return most ?? Math.max(0, (old.netWorth * CAPS.ownPctWorth) / 100);
}

/** One stance: its own caps first, then the least capital that clears every benchmark as it stands and under each press it
 * holds, then the limit: the one sought where it fits, else the largest that does; the largest of all for the Aggressive, with
 * more capital where that carries the limit nearer the one sought, never more to go past it. Promoters' loans already in the
 * books are subordinated before any new money or any cut (it costs no cash), and on a renewal or an enhancement the limit
 * held today is kept wherever any of its ways can carry it (Rahul, 27-12-2026, D-POL-95). */
function stanceOf(x: CmaInput, base: CmaRun, d: (typeof DATA.stances)[number], ask: MakeAsk): CmaStance {
  const c = caseOf(x, ask.case), typed = seatRead(x), P = x.figures.proj as Figures, locked = new Set<string>(ask.locked ?? []), step = stepOf(P.sales);
  const holds = d.holds as CmaPress[], presses: CmaPress[] = [{}, ...holds], T = P.bankWc, r0 = base.r, old = lastAudited(r0);
  const seat: CmaSeat = {}, free = (id: string) => !locked.has(id);
  const missed = (s: CmaSeat, press: CmaPress) => { const run = seatRun(x, s, press); return run ? cmaMisses(cmaBars(run, caseAt(x, run.input, ask.case), ask.levels)) : undefined; };
  const holdsAll = (s: CmaSeat) => presses.every((p) => { const m = missed(s, p); return !!m && !m.length; });

  // The plans first brought within what the audited years support.
  const past = pastGrowth(r0), E = x.figures.est as Figures;
  if (past !== undefined && typed.growth !== undefined && free('growth')) {
    const cap = Math.max(0, past * d.growthTimes);
    if (typed.growth / 10 > Math.max(cap, past + (d.growthTimes - 1) * H.growthPoints) + 0.1 && E.sales > 0) seat.growth = Math.floor(Math.max(cap, past + (d.growthTimes - 1) * H.growthPoints) * 10);
  }
  const best = bestOf(r0, (y) => grossPctOf(y.f));
  if (best && typed.margin !== undefined && free('margin') && typed.margin / 10 > best.v + d.marginPoints + 0.1) seat.margin = Math.floor((best.v + d.marginPoints) * 10);
  const days = [['stockDays', CAPS.stockLeast, -1], ['debtorDays', CAPS.debtorLeast, -1], ['creditorDays', CAPS.creditorMost, 1]] as const;
  for (const [id] of days) {
    const was = old?.[id], now = typed[id];
    if (was === undefined || now === undefined || !free(id)) continue;
    if (Math.abs(now - was) >= H.daysLeast && Math.abs(now - was) > (was * H.daysPct) / 100) seat[id] = Math.round(was);
  }
  const profit = Math.max(0, lastOf(r0).netProfit);
  if (free('drawings') && P.drawings > profit && d.limit !== 'most') seat.drawings = Math.floor(profit);
  if (P.promoterLoans > 0 && !x.quasiEquity && free('quasi') && presses.some((p) => missed({ ...seat }, p)?.length !== 0)) seat.quasi = true;

  const most = free('capital') ? Math.floor(capitalMostOf(x, r0, ask.capitalMost) / step) : 0;
  // The least limit at which no press leaves the cash short: raised by the shortfall, or cut by the cash left over, until it settles.
  const needOf = (s: CmaSeat): number | undefined => {
    let top = 0;
    for (const p of presses) {
      let L = T;
      for (let n = 0; n < 12; n++) {
        const run = seatRun(x, { ...s, limit: L }, p);
        if (!run) return undefined;
        const cash = lastOf(run.r).f.cash, to = run.short > 0 ? L + run.short : Math.max(0, L - cash);
        if (Math.abs(to - L) <= 1) { L = to; break; }
        L = to;
      }
      top = Math.max(top, L);
    }
    return Math.ceil(top / step + 1e-9) * step;
  };
  // The projected year's own long-term gap, met by capital brought in that year.
  const nextOf = (s: CmaSeat, limit: number): number => {
    let next = 0;
    for (let n = 0; n < 6; n++) {
      const gap = Math.max(0, ...presses.map((p) => { const run = seatRun(x, { ...s, capitalNext: next, limit }, p); return run ? -(tieOut(run.r).at(-1) as Tie).longTerm : 0; }));
      if (gap <= 1) break;
      next = Math.ceil((next + gap) / step - 1e-9) * step;
    }
    return next;
  };
  const at = (s: CmaSeat, k: number): CmaSeat | undefined => {
    const first = { ...s, capital: k * step }, L0 = free('limit') ? needOf(first) : T;
    if (L0 === undefined) return undefined;
    const next = free('capitalNext') && free('capital') ? nextOf(first, L0) : 0, own = { ...first, capitalNext: next }, L = !free('limit') ? T : next ? needOf(own) : L0;
    return L === undefined || k * step + next > most * step + 0.5 ? undefined : { ...own, limit: L };
  };
  const solveOn = (s: CmaSeat): CmaSeat | undefined => {
    const ok = (k: number) => { const q = at(s, k); return !!q && holdsAll(q); };
    let k = 0;
    if (!ok(0)) {
      // The money asked for in the projected year comes off the most the promoters can bring.
      let hi = most;
      const q0 = at(s, 0);
      if (q0?.capitalNext) hi = Math.max(0, most - Math.ceil(q0.capitalNext / step));
      if (hi < 1 || !ok(hi)) return undefined;
      k = leastWhole(0, hi, ok);
    }
    const first = at(s, k) as CmaSeat;
    if (!free('limit')) return first;
    let top = stretch(first);
    if (d.limit !== 'most' || !free('capital') || (top.limit as number) >= T - 0.5) return top;
    // More capital lifts the limit the current ratio allows and lowers the one the margin leaves (the need less the net
    // working capital), so the largest limit is where the two meet: the last capital at which a step more still lifts it.
    const reach = (n: number): CmaSeat | undefined => { const q = at(s, n); return q && holdsAll(q) ? stretch(q, T) : undefined; };
    let lo = k, hi = most;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2), a = reach(mid), b = a && reach(mid + 1);
      if (a && (a.limit as number) > (top.limit as number) + 0.5) top = a;
      if (b && (b.limit as number) > (a.limit as number) + 0.5) lo = mid + 1; else hi = mid;
    }
    const end = reach(lo);
    return end && (end.limit as number) > (top.limit as number) + 0.5 ? end : top;
  };
  /** The limit of a seat that clears them all, taken as far as the stance takes it: never past `cap` when one is given. */
  function stretch(q: CmaSeat, cap?: number): CmaSeat {
    const low = q.limit as number;
    // A higher limit costs more interest, so less profit stays in the business: the projected year's own capital is sized to it.
    const sized = (n: number): CmaSeat | undefined => {
      const limit = low + n * step, s = { ...q, limit };
      if (cap === undefined || !free('capitalNext')) return s;
      const next = Math.max(q.capitalNext ?? 0, nextOf({ ...s, capitalNext: 0 }, limit));
      return (q.capital ?? 0) + next > most * step + 0.5 ? undefined : { ...s, capitalNext: next };
    };
    const fits = (n: number) => { const s = sized(n); return !!s && holdsAll(s); };
    if (d.limit !== 'most' && T >= low && holdsAll({ ...q, limit: T })) return { ...q, limit: T };
    const roof = cap !== undefined ? cap : d.limit === 'most' ? Math.max(T, P.sales * (TURNOVER.needPct / 100), lastOf(base.r).currentAssets) : T;
    const span = Math.max(0, cap !== undefined ? Math.floor((roof - low) / step) : Math.ceil((roof - low) / step));
    if (!span) return q;
    const n = fits(span) ? span : leastWhole(0, span, (v) => !fits(v)) - 1;
    return sized(n) ?? q;
  }

  const eased = (s: CmaSeat): CmaSeat => {
    const o = { ...s };
    for (const [id, end, way] of days) {
      const now = s[id] ?? typed[id];
      if (now === undefined || !free(id) || !d.daysPct) continue;
      const to = way < 0 ? Math.max(end, Math.ceil(now * (1 - d.daysPct / 100))) : Math.min(end, Math.floor(now * (1 + d.daysPct / 100)));
      if (way < 0 ? to < now - 0.5 : to > now + 0.5) o[id] = to;
    }
    return o;
  };
  const leaner = (s: CmaSeat): CmaSeat => (free('drawings') && P.drawings > 0 && d.drawingsPct ? { ...s, drawings: Math.min(s.drawings ?? P.drawings, Math.ceil((P.drawings * (1 - d.drawingsPct / 100)) / step) * step) } : s);
  const room = free('months') ? monthsRoom(x) : 0;
  const longer = (s: CmaSeat): CmaSeat[] => (room > 0 ? [Math.min(room, 24), room].filter((m, i, a) => a.indexOf(m) === i).map((months) => ({ ...s, months })) : []);
  const ways: CmaSeat[] = d.id === 'balanced' ? [eased(leaner(seat)), leaner(seat), seat] : [seat, leaner(seat), eased(leaner(seat))];
  const own = (q: CmaSeat) => (q.capital ?? 0) + (q.capitalNext ?? 0);
  let done: CmaSeat | undefined;
  if (d.id === 'balanced') {
    // Holding days and drawings before new capital: the way that asks least of the promoters, the plainest on a tie.
    for (const w of [...ways].reverse()) { const q = solveOn(w); if (q && (!done || own(q) < own(done) - 0.5)) done = q; if (done && !own(done)) break; }
  } else for (const w of ways) if (!done) done = solveOn(w);
  // The limit held today, kept: at that limit, the least capital that clears the rest (each only better with more of it), then
  // the assessed limit read on it, which more capital lowers.
  const floor = free('limit') && T >= (x.existingLimit ?? 0) - 0.5 ? x.existingLimit ?? 0 : 0;
  const under = (q?: CmaSeat) => !!q && floor > 0 && (q.limit ?? T) < floor - 0.5;
  const heldAt = (s: CmaSeat, k: number, L: number): CmaSeat | undefined => {
    const first = { ...s, capital: k * step, limit: L }, next = free('capitalNext') && free('capital') ? nextOf(first, L) : 0;
    return k * step + next > most * step + 0.5 ? undefined : { ...first, capitalNext: next };
  };
  const keepHeld = (s: CmaSeat, tests: CmaPress[], L: number): CmaSeat | undefined => {
    const rest = (k: number) => { const q = heldAt(s, k, L); return !!q && tests.every((p) => { const m = missed(q, p); return !!m && !m.some((b) => b.id !== 'mpbf'); }); };
    const hi = most - Math.ceil((heldAt(s, 0, L)?.capitalNext ?? 0) / step), k = rest(0) ? 0 : hi > 0 && rest(hi) ? leastWhole(0, hi, rest) : undefined;
    const q = k === undefined ? undefined : heldAt(s, k, L);
    return q && tests.every((p) => missed(q, p)?.length === 0) ? q : undefined;
  };
  const last = longer(ways[d.id === 'balanced' ? 0 : ways.length - 1]);
  for (const w of last) if (!done) done = solveOn(w);
  if (floor > 0 && (!done || under(done))) {
    const leastOf = (list: CmaSeat[], tests: CmaPress[], L: number) => list.map((w) => keepHeld(w, tests, L)).reduce<CmaSeat | undefined>((m, q) => (q && (!m || own(q) < own(m) - 0.5) ? q : m), undefined);
    // The Balanced keeps the limit held today even where its cushion cannot be kept with it: the page says so.
    const least = (tests: CmaPress[], L = floor) => leastOf([...ways].reverse(), tests, L) ?? leastOf(last, tests, L);
    // Where none of its ways carries that limit, it comes down only as far as the figures make it.
    const nearest = () => {
      const low = done?.limit ?? T, span = Math.floor((floor - low) / step);
      if (!done || span < 1) return done;
      const n = least(presses, low + span * step) ? span : leastWhole(0, span, (v) => v > 0 && !least(presses, low + v * step)) - 1;
      return n > 0 ? least(presses, low + n * step) ?? done : done;
    };
    done = least(presses) ?? (d.id === 'balanced' ? least([{}]) : undefined) ?? (d.limit === 'most' ? done : nearest());
  }
  // Nothing within the caps clears them all: the most capital, all of it early or the estimate's need first and the rest in the
  // projected year, on each way tried; the one with the fewest benchmarks missed, then the least money short. The limit held
  // today is never cut for an arrangement that still fails: it stays, or comes down to the most the assessment carries.
  const uncut = (q: CmaSeat): CmaSeat => {
    if (!under(q)) return q;
    const over = (L: number) => (missed({ ...q, limit: L }, {}) ?? [{ id: 'mpbf' }]).some((b) => b.id === 'mpbf'), low = q.limit as number, span = Math.floor((floor - low) / step);
    if (!over(floor)) return { ...q, limit: floor };
    return span < 1 || over(low) ? q : { ...q, limit: low + (leastWhole(0, span + 1, (v) => v > span || over(low + v * step)) - 1) * step };
  };
  const lean = (w: CmaSeat): CmaSeat[] => {
    const clear = (k: number) => { const run = seatRun(x, { ...w, capital: k * step }), e = run && run.r.years[run.r.years.length - 2]; return !!e && (e.currentRatio === undefined || e.currentRatio >= (cmaLevels(c, ask.levels).currentRatio as number) - EPS); };
    const k = most < 1 || clear(0) ? 0 : clear(most) ? leastWhole(0, most, clear) : most;
    return [{ ...w, capital: most * step }, { ...w, capital: k * step, capitalNext: (most - k) * step }].map((q) => ({ ...q, limit: free('limit') ? needOf(q) ?? T : T }));
  };
  const nearestOf = (list: CmaSeat[]) => list.map((q) => { const m = missed(q, {}); return { q, n: m?.length ?? 99, short: m?.reduce((t, v) => t + (v.short ?? 0), 0) ?? Infinity }; }).reduce((m, v) => (v.n < m.n || (v.n === m.n && v.short < m.short) ? v : m));
  const ends = done ? [] : [...ways, ...last].flatMap(lean), close = done ? undefined : nearestOf(ends);
  const end: CmaSeat = done ?? (close!.n ? nearestOf(ends.map(uncut)).q : close!.q);
  /** Why the limit held today cannot stand: what fails when this arrangement is worked at it, as it stands or under a press. */
  const belowOf = (q: CmaSeat): CmaStance['below'] => {
    const at0 = { ...q, limit: floor }, now = missed(at0, {}) ?? [], fails = now[0] ?? presses.map((p) => missed(at0, p) ?? []).find((v) => v.length)?.[0];
    return { existing: floor, limit: q.limit ?? T, ...(fails ? { fails } : {}), pressed: !now.length };
  };
  const tidy = Object.fromEntries(Object.entries(end).filter(([k, v]) => v !== undefined && !((k === 'capital' || k === 'capitalNext') && !v) && !(k === 'limit' && v === T))) as CmaSeat;
  const run = seatRun(x, tidy) ?? base, bars = cmaBars(run, caseAt(x, run.input, ask.case), ask.levels), still = cmaMisses(bars).map((b) => b.id), works = !still.length, held = works && !!done && holdsAll(end), left = works ? cmaFragilityOf(x, tidy, ask) : undefined;
  const moves = (Object.entries(tidy) as [SeatId | 'quasi', number | boolean][]).map(([id, to]) => ({ id, from: id === 'quasi' ? Number(!!x.quasiEquity) : typed[id] ?? 0, to: Number(to) }));
  return { id: d.id as CmaStanceId, label: d.label, says: d.says, seat: tidy, run, bars, works, held, still, moves, holds, ...(left ? { room: left } : {}), ...(under(end) ? { below: belowOf(end) } : {}), own: (tidy.capital ?? 0) + (tidy.capitalNext ?? 0) };
}

/** The three arrangements, each a whole CMA worked again; none when the CMA itself cannot be worked yet. */
export function cmaMakeItWork(x: CmaInput, ask: MakeAsk = {}, only?: CmaStanceId): CmaStance[] {
  const base = seatRun(x);
  return base ? DATA.stances.filter((d) => !only || d.id === only).map((d) => stanceOf(x, base, d, ask)) : [];
}
export { isCma, seatRead, seatRun, type CmaPress, type CmaRun, type CmaSeat, type SeatId };
