/**
 * The credit officer's side of the project report (REPORT37-W3): the questions a file raises while it is typed, each tied to
 * the box that answers it, and three ways to make it work, from the most cushion to the least. Pure, no DOM: the screens
 * print what is here and work out nothing (Wave 4 mounts both in the officer's notes and the cockpit).
 *
 * A query reads what is typed so far; one whose facts are not in yet is not raised (CLAUDE.md 14). Its norm is the one its
 * own module already reads: the operating check, the usual loan share or the scheme's, the working-capital gap, the RBI's
 * margins of listed companies, the security cover's level and the longest term. A query asks; it never blocks.
 *
 * A stance is a plan of `engine/solve.ts`, searched so that every benchmark is met as planned and again with the plan
 * pressed by the stance's own cushion, then the room it leaves (`engine/viable.ts`): how far sales can fall, costs rise and
 * the rate climb, each alone, with every benchmark still met.
 */
import DATA from './data/officer.json';
import type { Blocked, Needs } from './dscr';
import { emisOf, withHoliday } from './loan';
import { loanShare, type ShareFor } from './loan-share';
import { operatingOf } from './operating';
import { collateralNeeded, diagnose, LEVELS, termMonths, type Levels, type RatioId } from './ratios';
import { limitAboveGap, projectReport, type Category, type Report, type ReportInput } from './report';
import { BANDS, reportBands, type BandKind } from './report-bands';
import { lentFor } from './report-review';
import { pressScore, solve, type Move, type PlanId, type Press } from './solve';
import { AS_TYPED, withLevers, type Levers } from './plan';
import { apart, lakhCrore, money, roomTone, type RoomTone } from './util';
import { makeViable } from './viable';

export type QueryId = 'deficit' | 'loanShare' | 'limitAboveGap' | 'margin' | 'netMargin' | 'netLoss' | 'securityCover' | 'tenure' | 'moratoriumShort' | 'moratoriumLong';
export interface OfficerQuery {
  id: QueryId;
  /** The input it is about, by the report's own path (`loan.amount`, `cost.machinery`), as `reportLimits` names them. */
  field: string;
  /** `stop`: a lender would not go on until it is answered; `ask`: a reason in the file settles it. */
  tone: 'stop' | 'ask';
  /** What the figures say, set against the norm; the norm's own words; the one question. */
  eq: string; says: string; question: string;
  /** The figure typed or worked, the norm, and how far apart they are, each in `unit`. */
  is: number; norm?: number; by?: number; unit: 'rupees' | 'percent' | 'months' | 'times';
  /** The figure in the query's own box that answers it by itself, where one does. */
  mend?: number;
  source?: string;
}
export interface OfficerAsk {
  /** The kind of business, for the usual margins; none, and no margin is asked about. */
  kind?: BandKind;
  /** Who the usual loan share is read for, and a scheme's own most (%) where another scheme sets it. */
  of: ShareFor; category?: Category; marginPct?: number; scheme?: { label: string; mostPct: number };
  levels?: Levels;
}

const isReport = (r: Report | Needs | Blocked): r is Report => !('needs' in r) && !('blocked' in r);
const rs = (n: number) => lakhCrore(n, { about: false }).replace('-', '−');
const two = (v: number) => `${+v.toFixed(2)}%`;
const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The best full year's profit after tax over its sales (%), worked again from the profit before tax; and the first full
 * year that ends in a loss. */
function netOf(r: Report): { best?: { pct: number; fy: string }; loss?: { fy: string; amount: number } } {
  const full = r.years.filter((y) => y.months >= 12 && y.sales > 0 && money(y.pat, y.pbt - y.tax));
  const best = full.reduce<{ pct: number; fy: string } | undefined>((b, y) => { const pct = (y.pat / y.sales) * 100; return !b || pct > b.pct ? { pct, fy: y.fy } : b; }, undefined);
  const bad = full.find((y) => y.pat < -0.5);
  return { ...(best ? { best } : {}), ...(bad ? { loss: { fy: bad.fy, amount: -bad.pat } } : {}) };
}

/** What an officer would ask of the figures typed so far, the ones that stop a file first, then in the order of the screens. */
export function officerQueries(x: ReportInput, a: OfficerAsk): OfficerQuery[] {
  const out: OfficerQuery[] = [];

  // 1. The year loses money before the loan (PR-22).
  const op = operatingOf(x);
  if (op?.state === 'deficit') {
    const less = [`materials ${rs(op.variable)}`, `fixed costs ${rs(op.fixed)}`, ...(op.drawings > 0 ? [`drawings ${rs(op.drawings)}`] : [])].join(' − ');
    out.push({ id: 'deficit', field: 'fixedCosts', tone: 'stop', is: op.left, norm: 0, by: op.short, unit: 'rupees',
      eq: `Sales ${rs(op.sales)} − ${less} = −${rs(op.short)}`, says: `The EMI is paid from what sales leave after the ${op.drawings > 0 ? 'costs and drawings' : 'costs'}, so banks expect the sales to cover those first. In the first full year, sales are ${rs(op.short)} less than the ${op.drawings > 0 ? 'costs and drawings' : 'costs'}, so nothing is left for an EMI.`, question: 'Which costs can be reduced, or how can sales be increased?' });
  }

  // 2. The loan's share of the cost of project against the scheme's or the usual one (PR-10).
  const r = projectReport(x), report = isReport(r) ? r : undefined, base = lentFor(x, report);
  const own = a.scheme && a.marginPct === undefined ? { marginPct: 100 - a.scheme.mostPct } : { marginPct: a.marginPct };
  const v = base && loanShare({ cost: base.cost, loan: base.lent, of: a.of, category: a.category, ...own });
  if (v && v.over > 0) {
    const whose = a.marginPct !== undefined ? 'your bank’s margin' : a.scheme ? a.scheme.label : a.of === 'pmegp' ? 'PMEGP' : a.of === 'pmfme' ? 'PMFME' : 'a loan like this';
    const [is, norm] = apart(v.pct, v.to, 2, (n, d) => String(+n.toFixed(d))),
      // A smaller loan brings less interest into the cost as well, so the cut is a little more than the excess.
      cut = Math.floor(((x.loan.amount ?? 0) - v.over / (1 + base.perLoan.lent - (v.to / 100) * base.perLoan.cost)) / 1000) * 1000;
    out.push({ id: 'loanShare', field: 'loan.amount', tone: 'ask', is: v.pct, norm: v.to, by: v.over, unit: 'percent', ...(cut > 0 ? { mend: cut } : {}),
      eq: `Loan ${is}% of the cost of project > ${norm}% ${a.of === 'msme' && !a.scheme || a.of === 'farm' || a.of === 'trading' ? 'usual' : 'most'} for ${whose}`,
      says: `${a.marginPct !== undefined ? `With your bank’s margin, the loan can be up to ${norm}% of the project cost, so that you share the risk` : whose === 'a loan like this' ? `Banks usually lend up to ${norm}% of the project cost and expect the rest from your own funds, so that you share the risk` : `${whose} allows a loan of up to ${norm}% of the project cost, so that you share the risk`}. You asked for ${is}%, which is ${rs(v.over)} more.`, question: 'Can the promoters bring in this amount?' });
  }

  // 3. A working-capital limit far above the year's gap (SIM22d).
  const above = report && limitAboveGap(report, x);
  if (above) out.push({ id: 'limitAboveGap', field: 'wcLimit', tone: 'ask', is: above.limit, norm: Math.max(0, above.gap), by: above.unused, unit: 'rupees', mend: Math.ceil(Math.max(0, above.gap) / 1000) * 1000,
    eq: `Limit ${rs(above.limit)} > ${rs(Math.max(0, above.gap))}, the working-capital gap in ${above.fy}`,
    says: `A working-capital limit pays for stock and debtors, less what you owe suppliers (the working-capital gap), so banks do not lend more than that. ${rs(above.unused)} of your limit is above it${above.interest ? ` and costs ${rs(above.interest)} per year in interest` : ''}.`, question: `Can you ask for a lower limit? If not, what do you need the extra ${rs(above.unused)} for?` });

  // 4. Margins out of line with the trade: before interest, depreciation and tax as RANGE1 asks it, then after tax. No
  // published norm for the margin after tax is in our data, so it is set against the trade's margin before them: above
  // that, less is left to doubt than the costs.
  const band = reportBands(x, a.kind).find((b) => b.id === 'margin');
  if (band) out.push({ id: 'margin', field: 'variablePct', tone: 'ask', is: band.typed, norm: band.usual[1], by: band.typed - band.usual[1], unit: 'percent', eq: band.eq, says: band.says, question: 'Have you included every cost?', source: band.source.what });
  if (report) {
    const net = netOf(report), row = BANDS.bands.find((b) => b.id === 'margin' && a.kind !== undefined && b.kinds.includes(a.kind));
    if (net.loss && op?.state !== 'deficit') out.push({ id: 'netLoss', field: 'fixedCosts', tone: 'stop', is: -net.loss.amount, norm: 0, by: net.loss.amount, unit: 'rupees',
      eq: `Loss after tax in ${net.loss.fy}: ${rs(net.loss.amount)}`, says: `Banks look for a profit in every full year, because a loss reduces the promoters’ own funds in the business. After interest and depreciation, ${net.loss.fy} ends in a loss of ${rs(net.loss.amount)}.`, question: 'Which costs can be reduced, or how can sales be increased?' });
    if (row && !band && net.best && net.best.pct > row.usual[1]) out.push({ id: 'netMargin', field: 'variablePct', tone: 'ask', is: net.best.pct, norm: row.usual[1], by: net.best.pct - row.usual[1], unit: 'percent',
      eq: `Profit after tax in ${net.best.fy} ${two(net.best.pct)} of sales > ${two(row.usual[1])}`, says: `Banks compare your margin with the trade’s, because a high margin often means a cost is left out. Listed companies in this trade keep about ${two(row.usual[1])} of their sales before interest, depreciation and tax. You expect to keep ${two(net.best.pct)} even after all three.`, question: 'Have you included every cost?', source: BANDS.sources.find((s) => s.id === row.source)?.what });

    // 5. The security cover short of its level, with no guarantee standing in for the collateral.
    const cover = diagnose(report, x, 'fresh', a.levels).checks.find((c) => c.id === 'securityCover'), need = report.guarantee ? undefined : collateralNeeded(report, x, 'fresh', a.levels);
    if (cover && !cover.na && cover.meets !== true && need !== undefined && need > 0) {
      const seen = cover.worst !== undefined ? { v: cover.worst, fy: cover.fy } : cover.alone, [is, level] = seen ? apart(seen.v, cover.level) : ['', String(cover.level)];
      out.push({ id: 'securityCover', field: 'collateral', tone: 'ask', is: cover.worst ?? 0, norm: cover.level, by: Math.max(0, need - (x.collateral ?? 0)), unit: 'times', mend: need,
        eq: cover.worst !== undefined ? `Security cover ${is} < ${level}${cover.fy ? ` in ${cover.fy}` : ''}` : `Security cover on what the loan buys < ${level}`,
        says: `${cover.level > 1 ? 'Banks want security worth more than the loan, because assets sell for less when sold in a hurry.' : 'Banks want security for the loan, so that it can be recovered if the business cannot repay.'} ` + ((x.collateral ?? 0) > 0 ? `The security is worth ${is} times the loans it covers, and the benchmark asks for ${level} times. You have offered property worth ${rs(x.collateral as number)}; it needs to be worth ${rs(need)}.`
          : `${seen ? `The assets the loan buys are worth ${is} times the loan, and the benchmark asks for ${level} times.` : 'The assets the loan buys are not enough security.'} Property worth ${rs(need)} would cover the rest.`), question: 'Which property or deposit can you offer as security?' });
    }
  }

  // 6. The tenure and the moratorium against the project's own calendar.
  const l = x.loan, h = l.moratoriumMonths, start = x.monthsToStart, longest = LEVELS.term.longestMonths, past = DATA.moratorium.pastSalesMonths;
  if (isNum(h) && isNum(emisOf(l))) {
    const term = termMonths(x);
    if (term > longest) out.push({ id: 'tenure', field: 'loan.tenureMonths', tone: 'ask', is: term, norm: longest, by: term - longest, unit: 'months', mend: longest,
      eq: `Tenure ${months(term)} > ${months(longest)}`, says: `Banks usually give a small business a term loan of up to ${months(longest)}, so that it is repaid while the machinery still works. You asked for ${months(term)}.`, question: 'Will the machinery last as long as the loan?' });
  }
  if (isNum(h) && isNum(start)) {
    if (h < start) out.push({ id: 'moratoriumShort', field: 'loan.moratoriumMonths', tone: 'stop', is: h, norm: start, by: start - h, unit: 'months', mend: start,
      eq: `Moratorium ${months(h)} < ${months(start)} to the first sales`, says: `A moratorium should last until sales start, so that the business can pay the EMI from its own sales. ${h ? `Yours ends ${months(start - h)} before that` : `You have none, and sales start after ${months(start)}`}.`, question: 'Can the moratorium be longer? If not, who pays the EMIs until sales start?' });
    else if (h > start + past) out.push({ id: 'moratoriumLong', field: 'loan.moratoriumMonths', tone: 'ask', is: h, norm: start, by: h - start, unit: 'months', mend: start,
      eq: `Moratorium ${months(h)} > ${months(start)} to the first sales`, says: `Banks give a moratorium until the business starts earning, because it can repay after that. Yours continues for ${months(h - start)} after sales start.`, question: 'Can the moratorium be shorter? If not, why is it needed for this long?' });
  }
  return [...out.filter((q) => q.tone === 'stop'), ...out.filter((q) => q.tone === 'ask')];
}

export type StanceId = 'conservative' | 'balanced' | 'aggressive';
/** How far each can move against the business, alone, with every benchmark still met: per cent for the sales and the costs,
 * points for the rate. `capped`: still met at the farthest tried. Left out where the engine finds no single answer. */
export interface Fragility { salesPct?: number; costsPct?: number; costsCapped?: boolean; ratePoints?: number; rateCapped?: boolean }
export interface Stance {
  id: StanceId; label: string; says: string;
  /** The plan it came from; none when the figures as typed already do it. */
  plan?: PlanId;
  moves: Move[]; input: ReportInput; report: Report;
  /** Every benchmark met as planned and under each press in `holds`. When not, the benchmarks still missed as planned. */
  works: boolean; still: RatioId[]; holds: Press[];
  room?: Fragility;
  promoters: { now: number; plan: number; more: number };
}
export interface Stances { stances: Stance[]; /** The first full year loses money before the loan: its own fixes come first. */ waits?: true }
export interface StanceAsk { levels?: Levels; promotersMost?: number; locked?: Move['id'][]; only?: StanceId[] }

/** The room a set of inputs leaves, when every benchmark is met on it. The ratios are read first: with one missed there is
 * no room to give, and the long search for what would mend it (`makeViable`) is another part's work, never the strip's. */
export function fragilityOf(x: ReportInput, lv?: Levels): Fragility | undefined {
  const r = projectReport(x);
  if (!isReport(r) || diagnose(r, x, 'fresh', lv).misses.length) return undefined;
  const v = makeViable(x, lv);
  if ('needs' in v || 'blocked' in v || !v.meets) return undefined;
  return {
    ...(v.sales ? { salesPct: Math.max(0, -v.sales.tenths / 10) } : {}),
    ...(v.costs ? { costsPct: v.costs.tenths / 10, ...(v.costs.capped ? { costsCapped: true } : {}) } : {}),
    ...(v.rate ? { ratePoints: v.rate.tenths / 10, ...(v.rate.capped ? { rateCapped: true } : {}) } : {}),
  };
}

/** All the promoters put in: their share of the project's cost, and the cash they keep in the business over and above it. */
export const broughtIn = (r: Report): number => r.finance.promoter + r.finance.kept;

/** The three stances on these inputs, each checked again outside the search before it is called a plan that works. */
export function makeItWork(x: ReportInput, o: StanceAsk = {}): Stances | Needs | Blocked {
  const out: Stance[] = [];
  for (const d of DATA.stances) {
    const id = d.id as StanceId, holds = d.holds as Press[];
    if (o.only && !o.only.includes(id)) continue;
    const ask = { levels: o.levels, promotersMost: o.promotersMost, locked: o.locked, ...(holds.length ? { stress: holds } : {}) };
    // The cushioned stances take the first plan that works, in the data's order; the smallest change needs all three to choose.
    let found: ReturnType<typeof solve> = solve(x, { ...ask, only: id === 'aggressive' ? undefined : [d.plans[0] as PlanId] });
    if ('needs' in found || 'blocked' in found) return found;
    if (found.waits) return { stances: [], waits: true };
    if (id !== 'aggressive' && !found.plans.some((p) => p.works) && (found.plans.length || pressScore(x, holds, o.levels) > 0 || found.base.score > 0)) {
      const more = solve(x, { ...ask, only: d.plans.slice(1) as PlanId[] });
      if (!('needs' in more || 'blocked' in more)) found = { ...found, plans: [...more.plans, ...found.plans].sort((a, b) => Number(b.works) - Number(a.works) || a.score - b.score) };
    }
    const able = found.plans.filter((p) => p.works), p = id === 'aggressive' && able.length ? able.reduce((a, b) => (b.strain < a.strain - 1e-9 ? b : a)) : found.plans[0];
    const input = p?.input ?? x, r = projectReport(input);
    if (!isReport(r)) return r;
    const dg = diagnose(r, input, 'fresh', o.levels), now = broughtIn(found.base.report), plan = broughtIn(r);
    const works = !dg.misses.length && !r.cashShort && pressScore(input, holds, o.levels) <= 0, room = works ? fragilityOf(input, o.levels) : undefined;
    out.push({ id, label: d.label, says: d.says, ...(p ? { plan: p.id } : {}), moves: p?.moves ?? [], input, report: r, works, still: dg.misses, holds, ...(room ? { room } : {}), promoters: { now, plan, more: plan - now } });
  }
  return { stances: out };
}

/** A stance on the report's eight sliders (engine/plan.ts): `levers`, the moves a slider holds; `base`, the inputs with the
 * moves none holds written in (`beyond`: the cash kept, the prices, a shorter moratorium), the sliders standing on them. */
export interface OnLevers { base: ReportInput; beyond: Move[]; levers: Levers }
/** How far above its own share of the sales the one sales slider may go to hold what the stance holds, tenths of a per cent. */
const SALES_MORE = 25;
/** The stance as the sliders set it. A stance raises the use of the capacity by the same points each year and the slider by
 * the same share, so the slider takes the least share, from the stance's own up, at which every benchmark is still met as
 * planned and under each press the stance holds; when none does, the use stays as the stance has it, under the sliders. */
export function stanceLevers(x: ReportInput, st: Stance, lv?: Levels): OnLevers {
  const levers: Levers = { ...AS_TYPED }, beyond: Move[] = [], y = st.input;
  const base: ReportInput = { ...x, loan: { ...x.loan } };
  let share: { move: Move; k: number } | undefined;
  for (const m of st.moves) {
    if (m.id === 'loan') levers.promoters = m.from - m.to;
    else if (m.id === 'wc') levers.wc = m.from - m.to;
    else if (m.id === 'instalments') levers.instalments = m.to - m.from;
    else if (m.id === 'moratorium' && m.to > m.from) levers.moratorium = m.to - m.from;
    else if ((m.id === 'use' || m.id === 'sales') && m.from > 0) share = { move: m, k: Math.max(1, Math.ceil((m.to / m.from - 1) * 1000 - 1e-6)) };
    else beyond.push(m);
    if (m.id === 'cash') base.cashAtStart = y.cashAtStart;
    if (m.id === 'price') { base.products = y.products; base.price = y.price; }
    if (m.id === 'priceGrowth') base.priceGrowthPct = y.priceGrowthPct;
    if (m.id === 'moratorium' && m.to < m.from) base.loan = withHoliday(base, m.to).loan;
  }
  if (!share) return { base, beyond, levers };
  const holds = (k: number) => {
    const z = withLevers(base, { ...levers, sales: k }), r = projectReport(z);
    return isReport(r) && !diagnose(r, z, 'fresh', lv).misses.length && !r.cashShort && pressScore(z, st.holds, lv) <= 0;
  };
  // A stance that does not work holds nothing to match: its own share is as near as the slider goes.
  if (!st.works) return { base, beyond, levers: { ...levers, sales: share.k } };
  for (let k = share.k; k <= share.k + SALES_MORE; k++) if (holds(k)) return { base, beyond, levers: { ...levers, sales: k } };
  return { base: { ...base, utilisationPct: y.utilisationPct, sales: y.sales }, beyond: [...beyond, share.move], levers };
}

/** How each room of a report reads: `engine/util.ts` `roomTone`, at officer.json `rooms`. */
export function roomTones(f: Fragility): Partial<Record<'sales' | 'costs' | 'rate', RoomTone>> {
  const at = (v: number | undefined, id: 'sales' | 'costs' | 'rate') => (v === undefined ? {} : { [id]: roomTone(v, DATA.rooms[id]) });
  return { ...at(f.salesPct, 'sales'), ...at(f.costsPct, 'costs'), ...at(f.ratePoints, 'rate') };
}
