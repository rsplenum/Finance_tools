/** The guides' calculators, the home loan sliders, the schedule, the estimate and the industry workbenches, drawn as the
 * server draws them on their own page's case, each row of the page's table, each choice, and those cases bent one field
 * at a time (SAY-ALL). The figures are the pages' own made-up cases; nothing is typed here but the choices to turn. */
import { h, type VNode } from 'preact';
import { render } from 'preact-render-to-string';
import { sweep } from '../../scripts/copy-deck.mjs';
import { ANSWER_RATE } from '../../engine/answer-home';
import { TAKE_HOME } from '../../engine/eligibility';
import { FOIR_SHOWN } from '../../engine/answer-sliders';
import { HOME_MAX_YEARS, presetFrom, type HomeSliderIn } from '../../engine/home-sliders';
import { hotelStart } from '../../engine/hotel';
import { poultryStart } from '../../engine/poultry';
import { HomeSliders } from '../../site/src/answer/HomeSliders';
import { ESTIMATE_EXAMPLES } from '../../site/src/estimate/examples';
import { load } from '../../site/src/estimate/plan-work';
import type { PlanState } from '../../site/src/estimate/plan-state';
import { EstimateWorked } from '../../site/src/estimate/Worked';
import BizLoanBench from '../../site/src/guide/BizLoanBench';
import BsBench from '../../site/src/guide/BsBench';
import { REPORT_MONTH } from '../../site/src/guide/cases';
import CcLimitBench from '../../site/src/guide/CcLimitBench';
import CycleBench from '../../site/src/guide/CycleBench';
import DscrBench from '../../site/src/guide/DscrBench';
import EarlyBench from '../../site/src/guide/EarlyBench';
import GuaranteeBench from '../../site/src/guide/GuaranteeBench';
import { dscrGuides } from '../../site/src/guide/dscr-guides';
import IscrBench from '../../site/src/guide/IscrBench';
import LapBench from '../../site/src/guide/LapBench';
import LoanCalc from '../../site/src/guide/LoanCalc';
import * as L from '../../site/src/guide/loan-pages';
import MudraBench from '../../site/src/guide/MudraBench';
import NetBench from '../../site/src/guide/NetBench';
import PmfmeBench from '../../site/src/guide/PmfmeBench';
import { pathOf, reportGuides } from '../../site/src/guide/report-guides';
import RouteBench from '../../site/src/guide/RouteBench';
import { ISCR_CASE, LAP_CASE, NET_CASE } from '../../site/src/guide/rule-cases';
import { ASSUMED_TAX, ISCR_NORM, LEVEL, rulePage } from '../../site/src/guide/rule-pages';
import { CASES } from '../../site/src/guide/report-cases';
import SalaryBench from '../../site/src/guide/SalaryBench';
import * as S from '../../site/src/guide/scheme-pages';
import SchemeBench from '../../site/src/guide/SchemeBench';
import SchemeCalc from '../../site/src/guide/SchemeCalc';
import SqftCalc from '../../site/src/guide/SqftCalc';
import SubsidyBench from '../../site/src/guide/SubsidyBench';
import TermLoanBench from '../../site/src/guide/TermLoanBench';
import ThreeBreakEvenBench from '../../site/src/guide/ThreeBreakEvenBench';
import YearsBench from '../../site/src/guide/YearsBench';
import DairyCase from '../../site/src/report/DairyCase';
import { DAIRY_SLIDERS, DAIRY_START, HERD_SIZES } from '../../site/src/report/dairy-page';
import { showHerd } from '../../site/src/report/dairy-store';
import FlockCycle from '../../site/src/report/FlockCycle';
import GuestLine from '../../site/src/report/GuestLine';
import HerdYear from '../../site/src/report/HerdYear';
import HotelCase from '../../site/src/report/HotelCase';
import { HOTEL_SLIDERS, HOTEL_START, PREMISES, ROOM_SIZES } from '../../site/src/report/hotel-page';
import { showHotel } from '../../site/src/report/hotel-store';
import PoultryCase from '../../site/src/report/PoultryCase';
import { FLOCK_KINDS, FLOCK_SIZES, POULTRY_SLIDERS } from '../../site/src/report/poultry-page';
import { showFlock } from '../../site/src/report/poultry-store';
import { overOf } from '../../site/src/report/carry';
import RestaurantCase from '../../site/src/report/RestaurantCase';
import { RESTAURANT_SLIDERS, RESTAURANT_START, SEAT_SIZES } from '../../site/src/report/restaurant-page';
import { showPlace } from '../../site/src/report/restaurant-store';
import SeasonChart from '../../site/src/report/SeasonChart';
import { example } from '../../site/src/schedule/model';
import { cashRow } from '../../site/src/schedule/cash';
import { RepaySchedule } from '../../site/src/schedule/RepaySchedule';
import { sentencesIn } from './rendered';

type Case = Record<string, unknown>;
/** A calculator: its ordinary cases, and how a case is drawn. `skip` and `by` go to the sweep. */
interface Page { cases: Record<string, Case>; draw: (c: Case) => VNode<never>[]; skip?: RegExp; by?: number[]; /** Only these cases are bent; and how, in place of the sweep: a slider goes to its own ends. */ only?: string[]; ends?: (c: Case) => Record<string, number[]> }
const el = (C: unknown, p: object) => h(C as never, p as never) as VNode<never>;

/** A slider stops at its ends, so a case past them is one no reader can reach. */
const reached = (html: string) => [...html.matchAll(/<input\b[^>]*type="range"[^>]*>/g)].every(([t]) => { const n = (k: string) => Number(new RegExp(`\\s${k}="([^"]*)"`).exec(t)?.[1]); return !(n('value') < n('min') || n('value') > n('max')); });
/** The papers stacked on a page are issued papers, whose words the paper's own tests hold (and which carry today's date); a
 * drawn plan read aloud is a list of its rooms' sizes, not a sentence. */
const NOT_WORDS = /^\[[\w-]*(-stack|-plan-(narrow|wide))/;
/** A name and its nil side by side, or a sum set out term by term, is a figure read off a table, not a sentence. */
const NIL_SHOWN = /₹0(?![\d.,]*\d)/, SAYS = /\b(is|are|has|have|needs?|leaves?|pays?|takes?|supports?|draw|must)\b/;
const shownNil = (l: string) => NIL_SHOWN.test(l) && (/ equals /.test(l) || (!SAYS.test(l) && !/[.?!]$/.test(l)));
const read = (p: Page, c: Case) => { const html = p.draw(c).map((v) => render(v)); return html.every(reached) ? [...new Set(html.flatMap(sentencesIn))].filter((l) => !NOT_WORDS.test(l) && !shownNil(l)) : []; };

type Snap = { key: string; set: Record<string, number | string> };
const guides = Object.fromEntries(reportGuides().map((g) => [pathOf(g), g]));
const snapsOf = (path: string) => (rulePage(path)?.bench?.table.rows ?? []).flatMap((x) => (x.snap ? [x.snap as Snap] : []));
/** What the page passes its workbench: who the case is, its table's rows and the way on (SchemePage.astro). */
function on(path: string) {
  const g = guides[path], r = rulePage(path), table = (r?.bench ?? g.bench)?.table;
  const rows = (table?.rows ?? []).flatMap((x) => (x.snap ? [x.snap as Snap] : []));
  return { calc: g.calc as never, props: { who: g.who.name, rows, cta: r?.next.cta ?? g.own.cta, go: r?.next ?? { cta: g.own.cta, href: g.own.href } }, rows };
}
/** The page's own case, each row of its table and each choice turned. */
function turned(start: Case, rows: Snap[], turn: Record<string, unknown[]> = {}): Record<string, Case> {
  const out: Record<string, Case> = { 'the page’s case': start };
  for (const r of rows) out[`row ${r.key}`] = { ...start, ...r.set };
  for (const [k, all] of Object.entries(turn)) for (const v of all) if (start[k] !== v) out[`${k} ${v}`] = { ...start, [k]: v };
  return out;
}
/** A workbench whose starting figures are its `start`. */
function bench(path: string, C: unknown, p: { start: object }, turn?: Record<string, unknown[]>, more: object = {}): Page {
  const { props, rows } = on(path);
  return { cases: turned(p.start as Case, rows, turn), draw: (start) => [el(C, { ...props, ...p, ...more, start })] };
}
/** A workbench that reads its case from the page's `calc`. */
function calcOf(path: string, C: unknown, turn?: Record<string, unknown[]>): Page {
  const { calc, props, rows } = on(path);
  return { cases: turned(calc as Case, rows, turn), draw: (c) => [el(C, { ...props, calc: c })], skip: /unit|many|start$/ };
}
/** A workbench that keeps its starting figures and takes others as `open`. */
function opened(path: string, draw: (open: Case, p: object, calc: never) => VNode<never>, start: Case, turn?: Record<string, unknown[]>): Page {
  const { calc, props, rows } = on(path);
  return { cases: Object.fromEntries(Object.entries(turned(start, rows, turn)).map(([k, c]) => [k, Object.fromEntries(Object.entries(c).map(([n, v]) => [n, String(v)]))])), draw: (c) => [draw(c, props, calc)] };
}
const base = { years: HOME_MAX_YEARS, ratePct: ANSWER_RATE.value as number, foirPct: 100 - TAKE_HOME.pct, otherEmi: 0 };
const homes = { 'a salary of ₹50,000': { salary: 50000 }, 'a loan of ₹50 lakh': { loan: 5000000 }, 'a home of ₹1 crore': { home: 10000000 } };
const home = Object.fromEntries(Object.entries(homes).map(([k, f]) => [k, presetFrom(f, base) as unknown as Case]));
const railEnds = (all: { key: string; min: number; max: number }[]) => Object.fromEntries(all.map((x) => [x.key, [x.min, x.max]]));
const loan = example() as unknown as Case;
const month = REPORT_MONTH;
const years = L.yearsProps();

/** A schedule built from monthly cash, and the largest loan that cash repays (ledger UX-128). */
const two = { ...loan, kind: 'cash', amount: '6.5 Cr', rate: '7.85', tenure: '360', holiday: '60', holidayInterest: 'paid', cash: [{ ...cashRow('income'), amount: '5 L', for: '120' }, { ...cashRow('income'), amount: '4.13 L', for: '180' }] };
const later = { ...loan, kind: 'cash', amount: '', find: 'most', rate: '9', tenure: '120', holiday: '', holidayInterest: '', cash: [{ ...cashRow('income'), amount: '30000' }, { ...cashRow('freed'), amount: '40000', left: '18' }, { ...cashRow('rent'), amount: '60000', from: '37' }] };
const season = { ...loan, kind: 'cash', amount: '', find: 'most', rate: '9', tenure: '60', holiday: '', holidayInterest: '', start: '2027-05', cash: [{ ...cashRow('season'), amount: '2 L', months: [4, 10, 11] }] };
const CASH: Record<string, Case> = {
  'cash, two phases': { ...two, take: 'even' }, 'cash, repaid in time': { ...two, take: 'even', rate: '7' }, 'cash, the same share': { ...two, take: 'share' }, 'cash, all of it': { ...two, take: 'soonest' }, 'cash, more first': { ...two, rate: '7', take: 'first' }, 'cash, more later': { ...two, rate: '7', take: 'later' }, 'cash, interest added': { ...two, take: 'even', holidayInterest: 'added' },
  'cash, own principal': { ...two, take: 'own', runs: [{ count: '300', amount: '1 L' }] }, 'cash, own principal in two steps': { ...two, rate: '7', take: 'own', runs: [{ count: '120', amount: '1 L' }, { count: '180', amount: '2.5 L' }] },
  'cash in the moratorium too': { ...two, rate: '7', amount: '4 Cr', take: 'even', cash: [{ ...cashRow('income'), amount: '5 L', from: '1' }] }, 'cash in the moratorium, too little': { ...two, rate: '7', take: 'soonest', cash: [{ ...cashRow('income'), amount: '2 L', from: '1', for: '60' }, { ...cashRow('income'), amount: '6 L' }] }, 'maximum loan, cash in the moratorium': { ...two, amount: '', find: 'most', cash: [{ ...cashRow('income'), amount: '2 L', from: '1', for: '60' }, { ...cashRow('income'), amount: '6 L' }] },
  'cash under the interest': { ...two, take: 'even', cash: [{ ...cashRow('income'), amount: '3 L' }] }, 'cash, a gap': { ...two, amount: '20 L', take: 'even', tenure: '60', holiday: '', holidayInterest: '', cash: [{ ...cashRow('income'), amount: '50000', for: '24' }, { ...cashRow('rent'), amount: '60000', from: '37' }] },
  'maximum loan, two phases': { ...two, amount: '', find: 'most' }, 'maximum loan, interest added': { ...two, amount: '', find: 'most', holidayInterest: 'added' }, 'maximum loan, sources opening later': later, 'maximum loan, a cushion': { ...later, cover: '25' }, 'maximum loan, seasonal': season, 'maximum loan, one sum': { ...later, tenure: '60', holiday: '59', holidayInterest: 'paid', cash: [{ ...cashRow('once'), amount: '20 L', from: '60' }] },
} as Record<string, Case>;

export const PAGES: Record<string, () => Page> = {
  'home-loan': () => ({ cases: { ...home, 'other EMIs': { ...home['a salary of ₹50,000'], otherEmi: 10000 }, 'little cash': { ...home['a home of ₹1 crore'], down: 500000 }, 'a short tenure': { ...home['a loan of ₹50 lakh'], years: 10 } },
    draw: (start) => [el(HomeSliders, { presets: [{ id: 'a', label: 'a', start: start as unknown as HomeSliderIn }], address: base, id: 'calc' })],
    ends: (c) => ({ monthly: [10000, 25000, 500000], years: [1, 15], ratePct: [6, 14], foirPct: [FOIR_SHOWN.range.min, FOIR_SHOWN.range.max], otherEmi: [500, 25000, 100000], value: [Math.max(500000, c.down as number), 50000000], down: [0, (c.value as number) / 2, c.value as number] }) }),
  schedule: () => ({ cases: { 'the example': loan, 'no holiday': { ...loan, holiday: '', holidayInterest: '' }, 'interest added': { ...loan, holidayInterest: 'added' }, quarterly: { ...loan, every: '3' }, yearly: { ...loan, every: '12' }, 'equal principal': { ...loan, kind: 'equal-principal' },
    bullet: { ...loan, kind: 'bullet' }, balloon: { ...loan, kind: 'balloon', balloon: '5 L' }, stepped: { ...loan, kind: 'step', step: '5' }, staggered: { ...loan, kind: 'staggered', shares: '10, 10, 15, 15, 20, 20, 10' }, 'a smaller EMI': { ...loan, prepay: [{ at: '24', amount: '3 L', then: 'smaller' }] }, 'a prepayment': { ...loan, prepay: [{ at: '24', amount: '3 L', then: 'sooner' }] }, 'a new rate': { ...loan, rates: [{ at: '24', rate: '11.5' }] }, ...CASH }, only: ['the example', 'equal principal', 'bullet', 'quarterly', 'cash, two phases', 'maximum loan, sources opening later'], by: [0, 0.5, 3], draw: (c) => [el(RepaySchedule, { open: c })] }),
  estimate: () => ({ cases: Object.fromEntries(ESTIMATE_EXAMPLES.map((x) => [x.case.id, x.make() as unknown as Case])), draw: (c) => ['notes', 'glance', 'assumed'].map((tab) => el(EstimateWorked, { open: c as unknown as PlanState, tab })), skip: /doc\./, by: [0.5, 3] }),
  dairy: () => ({ cases: Object.fromEntries(HERD_SIZES.map((herd) => [`${herd} buffaloes`, { ...DAIRY_START, herd }])), draw: (v) => { showHerd(v as never); return [el(DairyCase, { month, open: v }), el(HerdYear, {})]; }, ends: () => railEnds(DAIRY_SLIDERS) }),
  poultry: () => ({ cases: Object.fromEntries(FLOCK_KINDS.flatMap((k) => FLOCK_SIZES.map((birds) => [`${k}, ${birds}`, { ...poultryStart(k), birds }]))), draw: (v) => { showFlock(v as never); return [el(PoultryCase, { month, open: v }), el(FlockCycle, {})]; }, ends: (c) => railEnds(POULTRY_SLIDERS[c.kind as 'layer']) }),
  restaurant: () => ({ cases: Object.fromEntries(SEAT_SIZES.map((seats) => [`${seats} seats`, { ...RESTAURANT_START, seats }])), draw: (v) => { showPlace(v as never); return [el(RestaurantCase, { month, open: v }), el(GuestLine, {})]; }, ends: () => railEnds(RESTAURANT_SLIDERS) }),
  hotel: () => ({ cases: { ...Object.fromEntries(ROOM_SIZES.map((rooms) => [`${rooms} rooms`, { ...HOTEL_START, rooms }])), ...Object.fromEntries(PREMISES.map((k) => [`${k}`, hotelStart(k) as unknown as Case])) }, draw: (v) => { showHotel(v as never); return [el(HotelCase, { month, open: v }), el(SeasonChart, {})]; }, ends: () => railEnds(HOTEL_SLIDERS) }),
  'dscr-guides': () => ({ cases: Object.fromEntries(dscrGuides().filter((g) => !rulePage(`/dscr/${g.slug}/`)).map((g) => [g.slug, { id: g.slug }])), draw: (c) => { const g = dscrGuides().find((x) => x.slug === c.id)!; const { id, ...open } = c; return [el(DscrBench, { id, who: g.who.name, cta: g.bench.cta, profitLabel: g.bench.profitLabel, open })]; } }),
  'average-or-lowest': () => ({ cases: Object.fromEntries(years.rows.map((r) => [r.key, r.set as Case])), draw: (c) => [el(YearsBench, { ...years, rows: [{ key: 'a', name: 'a', set: c }], first: 'a', who: 'a loan with a moratorium', go: { href: '', cta: '' } })] }),
  iscr: () => ({ cases: turned(ISCR_CASE as unknown as Case, snapsOf('/dscr/iscr/')), draw: (start) => [el(IscrBench, { start, who: 'a manufacturing unit', rows: [], norm: ISCR_NORM, level: LEVEL, tax: ASSUMED_TAX, go: { href: '', cta: '' } })] }),
  'net-dscr': () => ({ cases: turned(NET_CASE as unknown as Case, snapsOf('/dscr/gross-and-net/')), draw: (start) => [el(NetBench, { start, who: 'a partnership firm', rows: [], level: LEVEL, go: { href: '', cta: '' } })] }),
  mudra: () => bench('/project-report/mudra/', MudraBench, S.mudraProps(), { tarun: ['no', 'yes'] }),
  cgtmse: () => bench('/project-report/cgtmse/', GuaranteeBench, S.cgtmseProps(), { group: ['general', 'micro', 'women', 'special', 'northeast'] }),
  pmegp: () => bench('/project-report/pmegp/', SubsidyBench, S.pmegpProps(), { activity: ['manufacturing', 'service'], category: ['general', 'special'], area: ['urban', 'rural'] }),
  'msme-loan': () => bench('/project-report/msme-loan/', RouteBench, S.msmeProps(), { sector: ['manufacturing', 'service', 'trading'], collateral: ['no', 'yes'] }),
  pmfme: () => bench('/project-report/pmfme/', PmfmeBench, S.pmfmeProps(), { unit: ['unit', 'group'] }),
  'term-loan-emi': () => bench('/repayment-schedule/term-loan-emi/', TermLoanBench, S.termProps(), { treat: ['paid', 'added'] }),
  'business-loan-emi': () => bench('/repayment-schedule/business-loan-emi/', BizLoanBench, S.bizProps(), { type: ['floating', 'fixed'] }),
  prepayment: () => bench('/repayment-schedule/prepayment/', EarlyBench, L.earlyProps(), { use: ['tenure', 'emi'] }),
  'by-salary': () => bench('/eligibility/by-salary/', SalaryBench, L.salaryProps(), { foir: ['rule', '40', '50', '55', '60', '65'] }),
  'loan-against-property': () => bench('/eligibility/loan-against-property/', LapBench, { start: LAP_CASE }),
  'break-even': () => bench('/break-even/', ThreeBreakEvenBench, L.breakProps(), { by: ['cost', 'margin'] }),
  'working-capital': () => calcOf('/cma/working-capital/', CycleBench),
  'cc-limit': () => calcOf('/cma/cc-limit/', CcLimitBench),
  'projected-balance-sheet': () => opened('/projections/balance-sheet-for-bank-loan/', (open, p, calc) => el(BsBench, { ...p, calc, open }), { growth: '15', stockDays: '', debtorDays: '', capitalIn: '' }, { stockDays: ['30', '60'], debtorDays: ['20', '60'], capitalIn: ['200000'] }),
  odop: () => opened('/project-report/odop/', (open, p) => el(SchemeBench, { ...p, id: 'odop', open }), overOf(CASES.odop, ['machinery', 'building', 'loan', 'rate', 'tenure']) as Case),
  'pmegp-list': () => calcOf('/project-report/pmegp/list/', SchemeCalc, { category: ['general', 'special'], area: ['urban', 'rural'], activity: ['manufacturing', 'service'] }),
  'what-the-cma-holds': () => calcOf('/cma/what-it-holds/', SchemeCalc),
  'emi-or-equal-principal': () => calcOf('/repayment-schedule/emi-or-equal-principal/', LoanCalc),
  'cost-per-sq-ft': () => calcOf('/estimate/cost-per-sq-ft/', SqftCalc, { level: [1, 2, 3, 4, 5], floors: [1, 2, 3, 4] }),
};
/** Pages drawn from a list of the site's own, their addresses read there, so that none is typed. */
export const kinds = () => Object.entries(guides).map(([p, g]) => [p, g.calc.kind, g.carry, !!rulePage(p)] as const);

export async function ready() { await load(); }
export const pageCases = (id: string): Record<string, string[]> => { const p = PAGES[id](); return Object.fromEntries(Object.entries(p.cases).map(([k, c]) => [k, read(p, c)])); };
export function pageBent(id: string): Record<string, string[]> {
  const p = PAGES[id](), out: Record<string, string[]> = {};
  const bends = (c: Case): Iterable<[string, Case]> => (p.ends ? Object.entries(p.ends(c)).flatMap(([k, all]) => all.filter((v) => v !== c[k]).map((v) => [`${k} ${v}`, { ...c, [k]: v }] as [string, Case])) : sweep(c, { skip: p.skip, by: p.by }));
  for (const [name, c] of Object.entries(p.cases)) if (!p.only || p.only.includes(name)) for (const [how, b] of bends(c)) { const l = read(p, b); if (l.length) out[`${name}: ${how}`] = l; }
  return out;
}
