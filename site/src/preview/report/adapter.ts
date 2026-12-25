/**
 * The preview's one door to the project report's engine (PREVIEW): every name the desk calls (`AG.x`) answered by the
 * live tool's own functions (`site/src/report/model.ts`, `document.ts`, `read.ts`, `limits.ts`) and the engine's data.
 * The case is kept as production's `ReportState`, in the page's own canonical way (`canon`), and the desk's small flat
 * answers (`f`, the lists) are only a view over it: a change to the view is written back through the table below.
 * Nothing here adds, multiplies or compares money: every amount, ratio, instalment, check and price is the engine's.
 */
import { COST_HEADS, HEADS, projectReport, type HeadId, type Report } from '../../../../engine/report';
import { parseMonth } from '../../../../engine/parse';
import { LEVELS, diagnose } from '../../../../engine/ratios';
import { WHAT_IF, moved, whatIfTable } from '../../../../engine/what-if';
import { SOLD_BY, soldBy } from '../../../../engine/sold-by';
import { DUES_LATER } from '../../../../engine/tax';
import TAX from '../../../../engine/data/tax.json';
import { carry } from '../../../../engine/capacity';
import { SENSE } from '../../../../engine/sense';
import { SOLVE } from '../../../../engine/solve';
import { aboveMost, markAt, metOf, useAt, withstands, yearsIn } from '../../../../engine/tune-report';
import { verdictWords } from '../../verdict';
import type { Span } from '../../../../engine/report-compose';
import { levelsOf } from '../../board-model';
import { NEW_CARD, cardProblems, type LoanCard } from '../../dscr/worked';
import { TRADES, tradeOf, type Trade } from '../../doc/cover-art';
import { REPORT_EXAMPLES } from '../../report/examples';
import { carriedCase, carriedId } from '../../report/carry';
import { glanceKpis, glanceReturns, type GlanceKpi, type GlanceReturn } from '../../report/glance';
import { limitsByBox } from '../../report/limits';
import { reportLevels, tradeCases, treeOf, type LevelView } from '../../report/document';
import { READ_CHAPTERS, asksOf, blankOf, gapOf, getAt, setAt, storyFrom, type Ask, type AskField } from '../../report/read';
import {
  ACTIVITY_CHOICES, AREA_CHOICES, ASSUMED_IN, BORROWER_CHOICES, CGTMSE, EMPTY, HOLIDAY_INTEREST_CHOICES, KIND_CHOICES, NO_PRODUCT, PURPOSE_CHOICES,
  REPAYMENT_CHOICES, SCHEME_CHOICES, SECURITY_CHOICES, WC_CHOICES, activityOf, amountOf, answerPending, applyCloser, applyWay, assumptionsOf, pendingOf, workView,
  canon, carryView, costLabel, drawnActivity, duesYearsOf, fixedMonthText, holidayAssumed, inputOf, plainOf, pmegpConditions,
  pmfmeConditions, preview, ratioText, repaymentView, simpleCostOf, solvedOf, tarunAsked, tidyAmount, viableOf, wcByOf, withPurpose,
  type Kind, type Purpose, type ReportPreview, type ReportState, type Repayment, type Scheme, type Security, type WcBy,
} from '../../report/model';

export type F = Record<string, string>;
export interface Product { name: string; units: string; price: string; unit: string }
export type Draw = NonNullable<ReportState['loan']['draws']>[number];
/** The desk's answers: the case itself (`st`) and the flat view the questions and the sheet read and write. */
export interface Ans { st: ReportState; f: F; products: Product[]; cards: LoanCard[]; draws: Draw[]; noLoans: boolean }
export type Story = ReportState['story'];
export type Pair = [string, string];

const tri = (b?: boolean) => (b === undefined ? '' : b ? 'yes' : 'no');
const untri = (v: string) => (v === '' ? undefined : v === 'yes');
const some = <T extends object>(o: T): T | undefined => (Object.values(o).some((v) => (typeof v === 'string' ? v.trim() : v !== undefined)) ? o : undefined);
interface Lens { get: (s: ReportState) => string; put: (s: ReportState, v: string) => ReportState }
const loan = (k: 'amount' | 'ratePct' | 'disbursed' | 'moratoriumMonths'): Lens => ({ get: (s) => s.loan[k], put: (s, v) => ({ ...s, loan: { ...s.loan, [k]: v } }) });
const flat = (k: 'subsidy' | 'unsecured' | 'collateral' | 'feeRate' | 'wcLimit' | 'wcRate' | 'sales' | 'salesGrowth' | 'utilisation' | 'priceGrowth' | 'variablePct' | 'fixedGrowth' | 'promotersMost'): Lens =>
  ({ get: (s) => s[k], put: (s, v) => ({ ...s, [k]: v }) });
const maybe = (k: 'drawings' | 'companyRegime' | 'cashAtStart' | 'years' | 'sellFrom' | 'district' | 'odopProduct' | 'state' | 'fixedYears' | 'existingEmis' | 'plantSales' | 'plantCost' | 'borrower'): Lens =>
  ({ get: (s) => s[k] ?? '', put: (s, v) => ({ ...s, [k]: v === '' ? undefined : v }) });
const yes = (k: 'pmegpConfirmed' | 'pmfmeConfirmed' | 'tarunRepaid' | 'odop'): Lens => ({ get: (s) => tri(s[k]), put: (s, v) => ({ ...s, [k]: untri(v) }) });
const doc = (k: keyof ReportState['doc']): Lens => ({ get: (s) => s.doc[k], put: (s, v) => ({ ...s, doc: { ...s.doc, [k]: v } }) });

/** Each flat answer and where the case keeps it. */
const LENS: Record<string, Lens> = {
  purpose: { get: (s) => s.purpose ?? '', put: (s, v) => (v ? withPurpose(s, v as Purpose) : { ...s, purpose: undefined }) },
  kind: { get: (s) => s.kind ?? '', put: (s, v) => ({ ...s, kind: (v || undefined) as Kind | undefined }) },
  borrower: maybe('borrower'), drawings: maybe('drawings'), regime: maybe('companyRegime'),
  ppay: { get: (s) => s.partners?.pay ?? '', put: (s, v) => ({ ...s, partners: some({ ...s.partners, pay: v }) }) },
  pint: { get: (s) => s.partners?.interest ?? '', put: (s, v) => ({ ...s, partners: some({ ...s.partners, interest: v }) }) },
  prate: { get: (s) => s.partners?.rate ?? '', put: (s, v) => ({ ...s, partners: some({ ...s.partners, rate: v }) }) },
  lossb: { get: (s) => s.losses?.business ?? '', put: (s, v) => ({ ...s, losses: some({ ...s.losses, business: v }) }) },
  lossfy: { get: (s) => s.losses?.fy ?? '', put: (s, v) => ({ ...s, losses: some({ ...s.losses, fy: v }) }) },
  lossd: { get: (s) => s.losses?.depreciation ?? '', put: (s, v) => ({ ...s, losses: some({ ...s.losses, depreciation: v }) }) },
  lossother: { get: (s) => s.losses?.other ?? '', put: (s, v) => ({ ...s, losses: some({ ...s.losses, other: v }) }) },
  dues: { get: (s) => s.dues?.amount ?? '', put: (s, v) => ({ ...s, dues: some({ ...s.dues, amount: v }) }) },
  duesowed: { get: (s) => s.dues?.owed ?? '', put: (s, v) => ({ ...s, dues: some({ ...s.dues, owed: v }) }) },
  duespaid: { get: (s) => s.dues?.paid ?? '', put: (s, v) => ({ ...s, dues: some({ ...s.dues, paid: v }) }) },
  scheme: { get: (s) => s.scheme || 'none', put: (s, v) => ({ ...s, scheme: (v === 'none' ? '' : v) as Scheme }) },
  category: { get: (s) => s.category ?? '', put: (s, v) => ({ ...s, category: (v || undefined) as ReportState['category'] }) },
  area: { get: (s) => s.area ?? '', put: (s, v) => ({ ...s, area: (v || undefined) as ReportState['area'] }) },
  act: { get: (s) => s.activity ?? '', put: (s, v) => ({ ...s, activity: (v || undefined) as ReportState['activity'] }) },
  pmegpok: yes('pmegpConfirmed'), pmfmeok: yes('pmfmeConfirmed'), tarun: yes('tarunRepaid'), odop: yes('odop'),
  state: maybe('state'), district: maybe('district'), odopproduct: maybe('odopProduct'),
  amount: loan('amount'), rate: loan('ratePct'), drawn: loan('disbursed'), holiday: loan('moratoriumMonths'), years: maybe('years'),
  holint: { get: (s) => s.loan.holidayInterest ?? '', put: (s, v) => ({ ...s, loan: { ...s.loan, holidayInterest: v === 'added' ? 'added' : undefined } }) },
  way: { get: (s) => s.loan.repayment ?? '', put: (s, v) => ({ ...s, loan: { ...s.loan, repayment: v && v !== 'emi' ? v as Repayment : undefined } }) },
  subsidy: flat('subsidy'), unsecured: flat('unsecured'), most: flat('promotersMost'), cash: maybe('cashAtStart'),
  security: { get: (s) => s.security ?? '', put: (s, v) => ({ ...s, security: (v || undefined) as Security | undefined }) },
  collateral: flat('collateral'), feerate: flat('feeRate'),
  wcby: { get: (s) => wcByOf(s) ?? '', put: (s, v) => ({ ...s, wcBy: (v || undefined) as WcBy | undefined }) },
  wclimit: flat('wcLimit'), wcrate: flat('wcRate'),
  salesby: { get: (s) => (s.salesBy === 'typed' ? 'typed' : ''), put: (s, v) => (s.salesBy === 'expansion' ? s : { ...s, salesBy: v === 'typed' ? 'typed' : 'drivers' }) },
  sales: flat('sales'), salesgrowth: flat('salesGrowth'), sellfrom: maybe('sellFrom'), use: flat('utilisation'), pricegrowth: flat('priceGrowth'),
  costby: { get: (s) => (s.heads ? 'heads' : ''), put: (s, v) => ({ ...s, heads: v === 'heads' ? s.heads ?? { variable: {}, fixed: {} } : undefined }) },
  variable: flat('variablePct'), fixed: { get: (s) => fixedMonthText(s), put: (s, v) => ({ ...s, fixedMonth: v, fixed: '' }) },
  fixedgrowth: flat('fixedGrowth'), fixedyears: maybe('fixedYears'), existingemis: maybe('existingEmis'), plantsales: maybe('plantSales'), plantcost: maybe('plantCost'),
  standing: { get: (s) => s.standingStock?.amount ?? '', put: (s, v) => (s.standingStock ? { ...s, standingStock: { ...s.standingStock, amount: v } } : s) },
  name: doc('name'), activity: doc('activity'), address: doc('address'), lender: doc('lender'), by: doc('preparedBy'),
  level: { get: (s) => s.level ?? '', put: (s, v) => ({ ...s, level: (v || undefined) as ReportState['level'] }) },
};
const CONC: readonly string[] = CGTMSE.groups;
const headsOf = (k: 'variable' | 'fixed') => COST_HEADS[k] as { id: string; label: string }[];
/** The answers kept under a prefix: a cost head, a concession, the days, a running cost's head, a benchmark. */
function lens(k: string): Lens | undefined {
  if (LENS[k]) return LENS[k];
  const [pre, id] = [k.slice(0, k.indexOf('.')), k.slice(k.indexOf('.') + 1)];
  if (pre === 'cost') return { get: (s) => s.cost[id as HeadId] ?? '', put: (s, v) => ({ ...s, cost: { ...s.cost, [id]: v } }) };
  if (pre === 'conc') return { get: (s) => (s.concessions?.[+id] ? 'yes' : ''), put: (s, v) => { const c = [...(s.concessions ?? [])]; c[+id] = v === 'yes'; return { ...s, concessions: c.some(Boolean) ? Array.from(c, (x) => !!x) : undefined }; } };
  if (pre === 'days') return { get: (s) => s.days[id as 'stock'] ?? '', put: (s, v) => ({ ...s, days: { ...s.days, [id]: v } }) };
  if (pre === 'v') return { get: (s) => s.heads?.variable?.[id] ?? '', put: (s, v) => ({ ...s, heads: { ...s.heads, variable: { ...s.heads?.variable, [id]: v } } }) };
  if (pre === 'x') return { get: (s) => s.heads?.fixed?.[id] ?? '', put: (s, v) => ({ ...s, heads: { ...s.heads, fixed: { ...s.heads?.fixed, [id]: v } } }) };
  if (pre === 'm') return { get: (s) => (s.benchmarks as Record<string, string> | undefined)?.[id] ?? '', put: (s, v) => { const b = { ...(s.benchmarks as Record<string, string> | undefined), [id]: v }; if (!v.trim()) delete b[id]; return { ...s, benchmarks: Object.keys(b).length ? b as ReportState['benchmarks'] : undefined }; } };
  return undefined;
}
const KEYS = [...Object.keys(LENS), ...HEADS.map((h) => `cost.${h.id}`), ...CONC.map((_, i) => `conc.${i}`), 'days.stock', 'days.debtors', 'days.creditors',
  ...headsOf('variable').map((h) => `v.${h.id}`), ...headsOf('fixed').map((h) => `x.${h.id}`), ...LEVELS.ratios.map((r) => `m.${r.id}`)];

const blankRow = (p: { name: string; units: string; price: string }) => !p.name.trim() && !p.units.trim() && !p.price.trim();
const VIEWS = new WeakMap<ReportState, Ans>(), STATES = new WeakMap<Ans, ReportState>();
/** The case as the desk reads it; the same object for the same case. */
function view(st: ReportState): Ans {
  const hit = VIEWS.get(st);
  if (hit) return hit;
  const f: F = {};
  for (const k of KEYS) f[k] = lens(k)!.get(st);
  const rows = st.products.length === 1 && blankRow(st.products[0]) && !st.products[0].unit ? [] : st.products;
  const a: Ans = { st, f, products: rows.map((p) => ({ name: p.name, units: p.units, price: p.price, unit: soldBy(p.unit).id })), cards: st.running ?? [], draws: st.loan.draws ?? [], noLoans: !!st.running && !st.running.length };
  VIEWS.set(st, a); STATES.set(a, st);
  return a;
}
/** The case behind a view, with whatever the desk changed on the view written back to it. */
function stOf(a: Ans): ReportState {
  const hit = STATES.get(a);
  if (hit) return hit;
  const base = view(a.st);
  let s = a.st;
  for (const k of Object.keys(a.f)) if (a.f[k] !== base.f[k]) { const l = lens(k); if (l) s = l.put(s, a.f[k] ?? ''); }
  if (a.products !== base.products) s = { ...s, products: a.products.length ? a.products.map((p, i) => ({ name: p.name, units: p.units, price: p.price, ...(p.unit !== soldBy(undefined).id || a.st.products[i]?.unit ? { unit: p.unit } : {}) })) : [{ ...NO_PRODUCT }] };
  if (a.cards !== base.cards || a.noLoans !== base.noLoans) s = { ...s, running: a.cards.length ? a.cards : a.noLoans ? [] : undefined };
  if (a.draws !== base.draws) s = { ...s, loan: { ...s.loan, draws: a.draws.length ? a.draws : undefined } };
  STATES.set(a, s);
  return s;
}
const norm = (a: Ans): Ans => view(stOf(a));

const PREVIEWS = new WeakMap<ReportState, ReportPreview>();
const previewOf = (s: ReportState): ReportPreview => { let p = PREVIEWS.get(s); if (!p) { p = preview(s); PREVIEWS.set(s, p); } return p; };
const today = () => { const d = new Date(), z = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const month = () => today().slice(0, 7);
const plain = (t?: Span[]) => (t ?? []).map((x) => (x.t === 'br' ? ' ' : x.s)).join('');
const levels = (s: ReportState) => levelsOf(s.benchmarks);
/** A DSCR as the live report prints it against this case's own benchmark: two places, four where two would cross it. */
const dscrText = (s: ReportState, x: number | null | undefined, id: 'dscrLowest' | 'dscrAverage') =>
  (x === null || x === undefined ? '–' : ratioText(x, levels(s)[id] ?? LEVELS.ratios.find((r) => r.id === id)?.fresh ?? 0));
const pairs = <V extends string>(xs: readonly { value: V; label: string }[]): Pair[] => xs.map((x) => [x.value || 'none', x.label]);
const kindOf = (f: F) => ({ kind: (f.kind || undefined) as Kind | undefined });
const worked = (s: ReportState): Report | undefined => { const r = projectReport(inputOf(s)); return 'needs' in r || 'blocked' in r ? undefined : r; };

export interface RunCheck { pos: number; usual: string; id: string; label: string; level: string; worst: string; value: string; ok: boolean; wait: boolean; near: boolean; short: string; least: boolean }
export interface Run {
  /** The live tool's own reading of the case, for the live parts mounted beside the sheet. */
  p: ReportPreview;
  ready: boolean; needs: string[]; blocked: string | null; checks: RunCheck[]; head: string; meets: boolean; runsOut: string | null;
  kpis: GlanceKpi[]; returns: GlanceReturn[]; years: string[]; due: { paid: string; month: string } | null; way: string;
  bars: { fy: string; cash: number; dues: number; ratio: string; ok: boolean }[];
  schedule: { count: number; years: { fy: string; interest: number; principal: number; closing: number }[] } | null;
  notes: string[]; bring: { now: number; over: number }; wc: number; moratorium: string; worth: [string, string, string][];
  room: { by: string; pct?: string; way: 'fall' | 'rise' } | null; roomYear: string; roomShort: boolean; assumed: { id: string; what: string; shown: string; why: string }[];
}
export interface Sum { loan: number; years: number | undefined; due: number | null; interest: number | null; bring: number; lowest: number | null; average: number | null; low: string; avg: string; pass: number; n: number; ok: boolean }
export interface Way { id: string; title: string; lines: string[]; brings: string; a: Ans; asks: boolean }
export interface Repay { id: string; label: string; first: string; then: string; interest: string; a: number; b: number; ok: boolean; best: boolean; now: boolean; why: string }
export interface StressRow { id: string; label: string; lowest: number | null; average: number | null; low: string; avg: string; misses: string[]; pass: number; cash: string; ok: boolean; unworked: string; holds: string; share: number }
export interface ChapAsk { kind: 'text' | 'list'; path: string; label: string; hint: string; one: string; more: boolean; gap: boolean; fields: AskField[]; ask: Ask }
export interface ChapBlock { kind: string; text: string; title: string; note: string; head: string[]; rows: { cells: string[]; kind: string }[] }
export interface Chap { id: string; no: string; title: string; asks: ChapAsk[]; blocks: ChapBlock[] }

/** The whole report, with every check: the sheet's tables and the verdict. */
function run(a: Ans): Run {
  const st = stOf(a), p = previewOf(st), v = !p.blocked ? p.view : undefined, r = v ? worked(st) : undefined;
  const checks: RunCheck[] = (p.checks ?? []).map((c) => ({ pos: markAt(c.bar, c.at), usual: (c as { byDefault?: string }).byDefault ?? '', id: c.id, label: c.label, level: c.level, worst: c.worst,
    value: c.value ?? '–', ok: c.verdict === 'meets', wait: c.verdict === 'wait', near: !!c.near, short: (c as { short?: string }).short ?? '', least: c.at === 'least' }));
  const d = v?.tables.find((t) => t.id === 'dscr'), cash = d?.rows.find((w) => w.id === 'available'), dues = d?.rows.find((w) => w.id === 'service'), ratio = d?.rows.find((w) => w.kind === 'ratio' || w.fig === 'ratio');
  const least = levels(st).dscrLowest ?? LEVELS.ratios.find((x) => x.id === 'dscrLowest')?.fresh ?? 0;
  const bars = (d?.columns ?? []).map((fy, i) => { const c = cash?.n?.[i] ?? 0, u = dues?.n?.[i] ?? 0, n = ratio?.n?.[i]; return { fy, cash: c, dues: u, ratio: ratio?.values[i] ?? '', ok: n === undefined || n >= least - 1e-9 }; }).filter((b) => /^\d{4}-\d\d$/.test(b.fy));
  const first = p.schedule?.years.flatMap((y) => y.months).find((m) => m.n.principal > 0);
  const rd = p.readings, rt = v?.returns, has = (x?: string) => !!x && x !== '–';
  const worth = ([['Return on the project', rt?.projectIrr, 'IRR, a year'], ['Promoters’ return', rt?.promotersIrr, 'IRR, a year'], ['Net present value (NPV)', rt?.npv, rt ? `NPV at ${rt.ratePct}%` : ''],
    ['Interest cover on every loan', rd?.iscr?.lowest, 'ISCR, lowest year'], ['DSCR with working capital', rd?.all?.lowest, 'Lowest year']] as [string, string | undefined, string][]).filter((x) => has(x[1])) as [string, string, string][];
  const most = amountOf(st.promotersMost), promoter = r?.finance.promoter ?? 0;
  return {
    p, ready: !!v && !p.needs.length, needs: p.needs, blocked: p.blocked ?? null, checks, head: p.checks?.length ? verdictWords('benchmark', p.checks.length, p.checks.filter((c) => c.verdict === 'misses').length, p.checks.filter((c) => c.verdict === 'wait').length) : '',
    meets: !!checks.length && checks.every((c) => c.ok || c.wait) && !p.runsOut, runsOut: p.runsOut ?? null,
    kpis: glanceKpis(st, p), returns: v ? glanceReturns(p) ?? [] : [], years: v?.years ?? [],
    due: first ? { paid: '₹' + first.paid, month: first.month } : null, way: st.loan.repayment ?? 'emi', bars,
    schedule: p.schedule ? { count: p.schedule.count, years: p.schedule.years.map((y) => ({ fy: y.fy, interest: y.n.interest, principal: y.n.principal, closing: y.n.closing })) } : null,
    notes: [p.loses, p.short, p.beforeSale, checks.some((c) => c.id === 'securityCover' && !c.ok && !c.wait) ? p.collateralNote : undefined, p.ready, ...p.flags].filter((x): x is string => !!x),
    bring: { now: promoter, over: aboveMost(promoter, most) }, wc: inputOf(st).wcLimit ?? 0,
    moratorium: a.f.holiday || holidayAssumed(st) || '0', worth, room: rd?.breaks?.pbdit ?? null, roomYear: rd?.breaks?.fy ?? '', roomShort: !!rd?.breaks?.short,
    assumed: assumptionsOf(st, p.taxYears).map((o) => ({ id: o.id, what: (o as { what?: string }).what ?? '', shown: o.shown, why: (o as { reason?: string }).reason ?? '' })),
  };
}

/** The case meets every benchmark and its cash lasts: the whole run's own verdict. */
function meets(a: Ans): boolean { try { const r = run(a); return r.ready && r.meets; } catch { return false; } }

/** One version in a few figures, as typed or under one of the bad-year cases. */
function sum(a: Ans, worse = ''): Sum | null {
  const st = stOf(a), c = WHAT_IF.cases.find((k) => k.id === worse), x = c ? moved(inputOf(st), c) : inputOf(st), r = projectReport(x);
  if ('needs' in r || 'blocked' in r) return null;
  const d = diagnose(r, x, 'fresh', levels(st));
  return { loan: x.loan?.amount ?? 0, years: plainOf(a.f.years ?? ''), due: (r as { firstInstalment?: number }).firstInstalment ?? null, interest: (r as { loanInterest?: number }).loanInterest ?? null,
    bring: r.finance.promoter, lowest: r.lowest?.dscr ?? null, average: r.average ?? null, low: dscrText(st, r.lowest?.dscr, 'dscrLowest'), avg: dscrText(st, r.average, 'dscrAverage'), pass: metOf(d.checks.length, d.misses.length), n: d.checks.length, ok: !d.misses.length && !r.cashShort };
}

/** What is still to answer, by the answer's key: the page's own stops (limits.ts) and what each question needs. */
const BOX: Record<string, string> = { 'fld-tl-amount': 'amount', 'fld-tl-rate': 'rate', 'fld-tl-moratorium': 'holiday', 'fld-years': 'years', 'fld-subsidy': 'subsidy', 'fld-unsecured': 'unsecured', 'fld-collateral': 'collateral',
  'fld-cashAtStart': 'cash', 'fld-drawings': 'drawings', 'fld-wcLimit': 'wclimit', 'fld-wcRate': 'wcrate', 'fld-sales': 'sales', 'fld-utilisation': 'use', 'fld-salesGrowth': 'salesgrowth', 'fld-priceGrowth': 'pricegrowth',
  'fld-fixedGrowth': 'fixedgrowth', 'fld-sellFrom': 'sellfrom', 'fld-variablePct': 'variable', 'fld-fixedMonth': 'fixed', 'fld-fixedYears': 'fixedyears' };
/** The sheet's key for one of the live page's boxes. */
export const keyOfBox = (box: string): string | undefined => {
  const m = box.match(/^fld-cost-(.+)$/), pr = box.match(/^fld-product-(\d+)-(units|price)$/), dy = box.match(/^fld-days-(.+)$/);
  return BOX[box] ?? (m ? `cost.${m[1]}` : pr ? `p.${pr[2]}.${pr[1]}` : dy ? `days.${dy[1]}` : undefined);
};

function problems(a: Ans): Record<string, string> {
  const st = stOf(a), f = a.f, out: Record<string, string> = {}, PICK = 'Pick one', AMT = 'Type an amount', AMT2 = 'Type an amount, such as 5 L', NUM = 'Type a number';
  const put = (k: string, t: string) => { if (!out[k]) out[k] = t; };
  const rs = (k: string, must = false, v = f[k] ?? '') => { if (!v.trim()) { if (must) put(k, AMT); } else if (amountOf(v) === undefined) put(k, AMT2); };
  const no = (k: string, must = false, v = f[k] ?? '') => { if (!v.trim()) { if (must) put(k, NUM); } else if (plainOf(v) === undefined) put(k, NUM); };
  const grow = f.purpose === 'grow', typed = !grow && f.salesby === 'typed';
  for (const k of ['borrower', 'wcby']) if (!f[k]) put(k, PICK);
  if (f.borrower === 'proprietor') rs('drawings', true);
  if (f.scheme === 'pmegp') { for (const k of ['category', 'area']) if (!f[k]) put(k, PICK); if (needsAct(f) && !f.act) put('act', PICK); }
  if (f.scheme === 'pmfme') { if (!f.district?.trim()) put('district', 'Type the district'); if (!f.odopproduct?.trim()) put('odopproduct', 'Type its product'); }
  if (f.scheme !== 'mudra') { if (!f.security) put('security', PICK); if (f.security === 'property' || f.security === 'hybrid') rs('collateral', f.security === 'hybrid'); }
  const heads = costHeads(f, true);
  for (const [k] of heads) rs(k);
  if (f.kind && !heads.some(([k]) => (f[k] ?? '').trim())) put(costHeads(f, false)[0]?.[0] ?? 'cost.machinery', 'Type at least one cost');
  rs('amount', true); no('rate', true); no('years', true); no('holiday');
  if (f.drawn?.trim() && !parseMonth(f.drawn)) put('drawn', 'Type a month, such as Dec 2026');
  if (f.wcby === 'typed') rs('wclimit', true);
  if (grow || typed) { rs('sales', true); no('salesgrowth', true); }
  if (!typed) {
    if (!a.products.length) put('products', 'Add a product or service');
    a.products.forEach((p, i) => { if (!p.name.trim()) put(`p.name.${i}`, 'Type its name'); if (plainOf(p.units) === undefined) put(`p.units.${i}`, 'Type how many a month'); if (amountOf(p.price) === undefined) put(`p.price.${i}`, 'Type its price'); });
  }
  if (!f.sellfrom?.trim() || !parseMonth(f.sellfrom)) put('sellfrom', 'Type a month, such as Apr 2027');
  if (f.costby === 'heads') {
    const vs = runHeads.variable, xs = runHeads.fixed;
    for (const [k] of vs) no(k); for (const [k] of xs) rs(k);
    if (!vs.some(([k]) => (f[k] ?? '').trim())) put(vs[0][0], 'Type at least one');
    if (!xs.some(([k]) => (f[k] ?? '').trim())) put(xs[0][0], 'Type at least one');
  } else { no('variable', true); rs('fixed', true); }
  if (grow) {
    if (!a.cards.length && !a.noLoans) put('loans', 'Add a loan, or pick none');
    a.cards.forEach((c, i) => { for (const b of cardProblems(c, month())) put(`c.${b.at}.${i}`, b.text); });
  }
  for (const k of ['subsidy', 'unsecured', 'cash', 'ppay', 'pint', 'lossb', 'lossd', 'most', 'existingemis']) rs(k);
  a.draws.forEach((d, i) => { if (!parseMonth(d.month ?? '')) put(`d.month.${i}`, 'Type a month, such as Feb 2027'); if (plainOf(d.pct ?? '') === undefined) put(`d.pct.${i}`, 'Type its share of the loan'); });
  if (f.dues?.trim()) { rs('dues'); for (const k of ['duesowed', 'duespaid']) if (!f[k]) put(k, 'Pick the year'); }
  for (const k of ['feerate', 'wcrate', 'pricegrowth', 'fixedgrowth', 'prate', 'days.stock', 'days.debtors', 'days.creditors', ...LEVELS.ratios.map((r) => `m.${r.id}`)]) no(k);
  for (const [box, text] of limitsByBox(st)) {
    const k = keyOfBox(box);
    if (k) put(k, text);
  }
  return out;
}

const needsAct = (f: F) => !activityOf(kindOf(f));
function costHeads(f: F, pro: boolean): Pair[] {
  const k = kindOf(f), simple = simpleCostOf(k);
  return HEADS.filter((h) => !(f.kind === 'trading' && h.id === 'machinery')).filter((h) => pro || simple.includes(h.id) || !!(f[`cost.${h.id}`] ?? '').trim()).map((h) => [`cost.${h.id}`, costLabel(k, h)]);
}
const runHeads = { variable: headsOf('variable').map((h): Pair => [`v.${h.id}`, h.label]), fixed: headsOf('fixed').map((h): Pair => [`x.${h.id}`, h.label]) };

/** The plans that make it pass, each already applied to a copy of the case; only those the whole run confirms. */
function ways(a: Ans): Way[] {
  const st = stOf(a), out: Way[] = [], seen = new Set<string>();
  const add = (id: string, title: string, lines: string[], brings: string, s: ReportState, asks = false) => { if (seen.has(title) || out.length >= 6) return; const b = view(canon(s)); if (asks || meets(b)) { seen.add(title); out.push({ id, title, lines, brings, a: b, asks }); } };
  for (const locks of [[], ['money'], ['sales']] as const) for (const c of solvedOf(st, locks as never)?.plans ?? []) add(c.id, c.title, c.lines, c.brings ?? '', applyWay(st, { change: c.change }).s);
  for (const k of carryView(st)?.closers ?? []) if (k.change) add(k.id, k.text, [k.reach], '', applyCloser(st, k).s);
  // One figure moved alone, as the live page's Make it work offers it; a way that needs a figure first leaves its question.
  const w = workView(st);
  for (const c of [...(w?.keep ?? []), ...(w?.change ?? [])]) { const open = !!c.ask && !c.ask.value.trim(); add(c.key, c.head, [c.text, ...c.notes], '', applyWay(st, { change: c.change, ...(c.ask ? { ask: c.ask } : {}) }).s, open); }
  return out;
}

/** The report's chapters as written so far, with what each still asks of the owners. */
function words(a: Ans, story: Story): Chap[] {
  const st = { ...stOf(a), story }, p = preview(st), tree = treeOf(st, p);
  if (!tree) return [];
  const given = storyFrom(story), cases = tradeCases(st).map((c) => ({ id: c.id, label: (c as { label?: string }).label ?? c.id })), doing = activityOf(st) === 'service';
  return READ_CHAPTERS.flatMap((id) => { const ch = tree.chapters.find((c) => c.id === id); return ch ? [ch] : []; }).map((ch) => {
    const q = asksOf(ch.id as typeof READ_CHAPTERS[number], cases, doing), one = (x: Ask, more: boolean): ChapAsk => ({ kind: x.kind, path: x.path, label: x.label, hint: x.kind === 'text' ? x.hint ?? '' : '', one: x.kind === 'list' ? x.one : '',
      more, gap: !more && !!gapOf(x, story, given), fields: x.kind === 'list' ? x.fields : [], ask: x });
    return { id: ch.id, no: ch.no, title: plain(ch.title), asks: [...q.here.map((x) => one(x, false)), ...q.more.map((x) => one(x, true))],
      blocks: ch.blocks.map((b): ChapBlock => ({ kind: b.kind, text: 'spans' in b ? plain(b.spans) : '', title: plain(b.title), note: 'note' in b ? plain(b.note) : '', head: 'head' in b && Array.isArray(b.head) && b.kind !== 'para' ? (b.head as Span[][]).map(plain) : [],
        rows: b.kind === 'facts' ? b.rows.map((w) => ({ cells: w.map(plain), kind: '' })) : b.kind === 'list' ? b.items.map((w) => ({ cells: [plain(w.spans)], kind: '' })) : b.kind === 'para' ? [] : b.rows.map((w) => ({ cells: w.cells.map(plain), kind: w.kind ?? '' })) })) };
  });
}

const REGIMES = ((TAX as unknown as { companyRegular?: { rates?: { id: string; label: string }[] } }).companyRegular?.rates ?? []).map((r): Pair => [r.id, r.label]);
const doing = (a: Ans) => a.f.activity || drawnActivity(stOf(a)) || '';

/**
 * The live example of a new unit leaves these two facts unsaid, though its own story says both: a new business, and a
 * making one. Filled here so that its details read whole (UX-89.3); words only, no figure moves. One line in
 * `report/example.ts` would say it on the live page too, which is Rahul's to decide.
 */
export const EXAMPLE_FACTS: Record<string, Pick<ReportState, 'purpose' | 'kind'>> = { meera: { purpose: 'new', kind: 'making' } };

export const AG = {
  view, norm, st: stOf, canon: (s: ReportState) => view(canon(s)), blank: (): Ans => view({ ...EMPTY, mode: 'simple' }),
  /** A case kept on the device, read back: the page's own canonical way; undefined when it is not a case. */
  restore: (s: unknown): Ans | undefined => { try { const x = s as ReportState; return x && typeof x === 'object' && x.loan && x.cost && x.doc ? view(canon({ ...EMPTY, ...x })) : undefined; } catch { return undefined; } },
  /** The same case but for the words on its cover and the form of its report: what the figures turn on. */
  bare: (a: Ans): string => { const { doc: _d, cover: _c, level: _l, story: _s, words: _w, read: _r, scenarios: _n, ...rest } = stOf(a); return JSON.stringify(rest); },
  run, meets, sum, problems, ways, words, needsAct, costHeads, runHeads, doing, preview: (a: Ans) => previewOf(stOf(a)), previewOf,
  now: month, today, month: (t: string) => parseMonth(t), tidy: tidyAmount, money: (t: string) => amountOf(t ?? ''), number: (t: string) => plainOf(t ?? ''),
  choices: { borrower: pairs(BORROWER_CHOICES), purpose: pairs(PURPOSE_CHOICES), kind: pairs(KIND_CHOICES), scheme: pairs(SCHEME_CHOICES), area: pairs(AREA_CHOICES), act: pairs(ACTIVITY_CHOICES),
    security: pairs(SECURITY_CHOICES), wcby: pairs(WC_CHOICES), way: pairs(REPAYMENT_CHOICES), holint: pairs(HOLIDAY_INTEREST_CHOICES), regime: REGIMES },
  hints: { purpose: Object.fromEntries(PURPOSE_CHOICES.map((c) => [c.value, c.hint])), kind: Object.fromEntries(KIND_CHOICES.map((c) => [c.value, c.hint])) } as Record<string, Record<string, string>>,
  schemesFor: (f: F): Pair[] => pairs(SCHEME_CHOICES).filter(([id]) => (id === 'pmegp' ? f.purpose !== 'grow' : id === 'pmfme' ? !f.kind || f.kind === 'making' : true)),
  asksTarun: (a: Ans) => tarunAsked(stOf(a)),
  conditions: (f: F): string[] => (f.scheme === 'pmegp' ? pmegpConditions(kindOf(f)) : f.scheme === 'pmfme' ? pmfmeConditions() : []),
  concessions: CONC.map((t, i): Pair => [`conc.${i}`, t]),
  duesYears: (a: Ans) => duesYearsOf(stOf(a)), duesLater: DUES_LATER,
  defaults: { use: EMPTY.utilisation, pricegrowth: EMPTY.priceGrowth, days: EMPTY.days, fixedgrowth: ASSUMED_IN.fixedGrowth },
  /** How far a slider runs, each end from the dated data: the rate from the repo floor to the most a typed rate is taken for, the moratorium and the term from the plans own limits. */
  /** The figure a way just used still needs, in the live page's words; and its answer written in. */
  pending: (a: Ans): { label: string; hint: string } | null => { const st = stOf(a); return st.pending ? pendingOf(st)[st.pending] : null; },
  answer: (a: Ans, t: string): Ans => view(canon(answerPending(stOf(a), t).s)),
  ranges: { rate: [LEVELS.rate.floorPct, SENSE.rate.usual[1]] as [number, number], holiday: SOLVE.moratoriumMostMonths, years: yearsIn(LEVELS.term.longestMonths) },
  /** The benchmark this case is read against: its own where the reader set one, else the data file's. */
  bench: (a: Ans, id: 'dscrLowest' | 'dscrAverage'): number => levels(stOf(a))[id] ?? LEVELS.ratios.find((r) => r.id === id)?.fresh ?? 0,
  ratios: LEVELS.ratios.map((r) => ({ id: r.id as string, label: r.label, base: r.fresh, least: r.at === 'least' })),
  mostUse: LEVELS.capacity.mostUsePct,
  /** A capacity list scaled so its first year reads `v`, each year held at the most a plan takes. */
  useAt: (f: F, v: number): string => { return useAt((f.use || EMPTY.utilisation).split(/[,;]\s*/).map(Number), v, LEVELS.capacity.mostUsePct).join(', '); },
  units: SOLD_BY.map((u): Pair => [u.id, u.label]), unitWord: (u: string) => soldBy(u),
  cardNeeds: (c: LoanCard) => cardProblems(c, month()), newCard: (): LoanCard => ({ ...NEW_CARD }),
  examples: REPORT_EXAMPLES.map((e) => ({ id: e.case.id ?? '', name: e.case.name, line: e.case.line, group: e.case.group ?? '' })),
  /** A case by its id, as the live page opens it: the library's own, or one carried in from a guide (`guide-<id>`). */
  example: (id: string): Ans | undefined => { const g = carriedId(id); if (g) return view(canon(carriedCase(g, location.search, new Date()))); const e = REPORT_EXAMPLES.find((x) => x.case.id === id); return e ? view(canon({ ...e.make(new Date()), ...EXAMPLE_FACTS[id] })) : undefined; },
  exampleCase: (id: string) => REPORT_EXAMPLES.find((x) => x.case.id === id)?.case,
  largest: (a: Ans): number => { const st = stOf(a), most = amountOf(st.promotersMost), c = carry(inputOf(st), { levels: levels(st), ...(most !== undefined && most >= 0 ? { promotersMost: most } : {}) }); return 'needs' in c || 'blocked' in c ? 0 : c.carries; },
  levels: (a: Ans, story: Story): LevelView[] => { const st = { ...stOf(a), story }; return reportLevels(st, preview(st), today()) ?? []; },
  storySet: (st: Story, path: string, v: unknown): Story => setAt(st, path, v), storyGet: (st: Story, path: string) => getAt(st, path),
  storyBlank: (x: ChapAsk) => (x.ask.kind === 'list' ? blankOf(x.ask) : ''),
  repays: (a: Ans): Repay[] => (repaymentView(stOf(a))?.rows ?? []).map((r) => ({ id: r.value, label: r.label, first: r.first, then: r.then, interest: r.interest, a: r.firstN, b: r.lastN, ok: r.meets, best: r.proposed, now: r.now, why: r.lines.find((l) => l.meets === false)?.text ?? '' })),
  stress: (a: Ans): StressRow[] => {
    const st = stOf(a), t = whatIfTable(inputOf(st), levels(st)), v = viableOf(st), n = LEVELS.ratios.length;
    return (t?.rows ?? []).map((r) => { const line = v?.meets ? v.lines.find((l) => l.id === r.id) : undefined;
      return { id: r.id, label: r.label, lowest: r.lowest ?? null, average: r.average ?? null, low: dscrText(st, r.lowest, 'dscrLowest'), avg: dscrText(st, r.average, 'dscrAverage'), misses: r.misses as string[], pass: metOf(n, r.misses.length), cash: r.cashShort ?? '', ok: !r.misses.length && !r.cashShort, unworked: r.unworked ?? '',
        holds: line ? (line.at === undefined ? 'No headroom' : (line.move ?? '').replace(/^\+/, '')) : '', share: withstands(line?.at, r.by) }; });
  },
  /** How far sales can fall, costs rise and the rate climb, once every level meets (the live tool's own view). */
  room: (a: Ans) => { const v = viableOf(stOf(a)); return v?.meets ? v : undefined; },
  trades: TRADES.map((t) => ({ id: t.id as string, label: t.label })),
  tradeGuess: (a: Ans): Trade => tradeOf([doing(a), ...a.products.map((p) => p.name)]) ?? 'general',
};
