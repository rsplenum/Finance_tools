/**
 * The CMA page's logic, apart from the page (as report/model.ts): typed text to the engine's input, and its result to
 * Forms I to VI and the ratios as tables in words, with the engine's exact figures beside them for the Excel copy.
 * Pure, no DOM. Figures: engine/cma.ts only.
 */
import { partnersIn, type PartnersText } from '../partners-in';
import { duesIn, type DuesText } from '../dues-in';
import { taxByWho } from '../../../engine/tax';
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import { ratioRows, type RatioRow } from '../../../engine/ratio-set';
import { levelsOf as levelsTyped } from '../board-model';
import type { Case } from '../../../engine/ratios';
import { caseAt, cmaLevels, secondPrinted, secondYears, tieOut, type CmaLevels } from '../../../engine/cma-officer';
import type { CmaVersion } from './seat';
import { ASSUMED_SET, ASSUMPTIONS, HEADS, TURNOVER, YEARS, cma, fyLabels, subtotalsOf, yearName, type Cma, type CmaInput, type CmaYear, type FlowYear, type HeadId, type Subtotals, type Turnover, type YearId, type YearKind } from '../../../engine/cma';
import { castCma } from '../../../engine/cast-cma';
import { parseAmount } from '../../../engine/parse';
import { inr, lakhCrore } from '../../../engine/util';
import { inScale, scaleOf, whole } from '../money';
import { EXAMPLE, RENEWAL } from './example';
import type { BenchmarkText } from '../board-model';
import { lossesOfText, type LossesText } from '../losses-in';
import { W } from './words';
import DSCR_DATA from '../../../engine/data/dscr.json';
/** ISCR2 (D-POL-75): the interest service cover's name and its reading, dated in the DSCR's data. */
const LENDER_ISCR = DSCR_DATA.lender.iscr;

export interface CmaFacts { name: string; preparedBy: string; lender?: string }
export type Grid = Record<YearId, Record<HeadId, string>>;
/** `loanCase`: a fresh or enhanced limit, or a renewal, which sets a lender's levels (D-UX-51), unset until the borrower
 * says; `collateral`, its market value (More options); `promotersMost`, the most they can bring in all, for the plan. */
export interface CmaState {
  startYear: number; figures: Grid; existingLimit: string; quasi: boolean; doc: CmaFacts;
  /** Intangible assets in each year's books, as typed (PROJ1b, More options): off the net worth for the tangible net worth. */
  intangibles: Record<YearId, string>;
  loanCase: '' | 'fresh' | 'renewal'; collateral: string; promotersMost: string;
  /** The benchmarks the user changed (BEN1), as typed; kept when the case changes, until reset. */
  benchmarks?: BenchmarkText;
  /** The arrangements pinned on the cockpit (site/src/cma/seat.ts), kept with the case. */
  versions?: CmaVersion[];
  /** Who runs the business (LAW1, X3, More options): an id in engine/data/tax.json, or '' for the books' share of tax. */
  taxBy?: string;
  /** DSCR8f (D-POL-30): a company's regular rate's id (engine/data/tax.json `companyRegular`); absent, the concessional
   * regime of section 200, the stated assumption (defaults.json `companyTax`). */
  companyRegime?: string;
  /** T13 (LAW1b), More options, for a firm: its partners’ pay and interest a year, and the rate the deed pays (`site/src/Partners.tsx`). */
  partners?: PartnersText;
  /** T6 (LAW1c), More options: the dues unpaid at the return's date, the year they are for and the year paid (`site/src/Dues.tsx`). */
  dues?: DuesText;
  /** TAX1's leftover, More options: the losses the latest return carries into the estimate's year, as typed (`site/src/Losses.tsx`). */
  losses?: LossesText;
}

/** The year now running starts in April: in January to March it is the one that began last April. */
export const startYearOf = (d: Date) => d.getFullYear() - (d.getMonth() < 3 ? 1 : 0);
const blankYear = () => Object.fromEntries(HEADS.map((h) => [h.id, ''])) as Record<HeadId, string>;
export const emptyState = (startYear: number): CmaState => ({
  startYear, figures: Object.fromEntries(YEARS.map((y) => [y.id, blankYear()])) as Grid, existingLimit: '', quasi: false, doc: { name: '', preparedBy: '', lender: '' },
  loanCase: '', collateral: '', promotersMost: '', intangibles: Object.fromEntries(YEARS.map((y) => [y.id, ''])) as Record<YearId, string>,
});
const typedIn = (s: CmaState, c: typeof EXAMPLE, loanCase: CmaState['loanCase']): CmaState => ({
  ...s, existingLimit: inr(c.existingLimit), loanCase,
  figures: Object.fromEntries(YEARS.map((y, k) => [y.id, Object.fromEntries(HEADS.map((h) => [h.id, inr(Math.round(c.rows[h.id][k] * 100000))]))])) as Grid,
});
/** Case K (tests/cma.test.ts), typed in for the years from `startYear`, to try the page. */
export const exampleState = (s: CmaState): CmaState => typedIn(s, EXAMPLE, 'fresh');
/** Case R (tests/cma-officer.test.ts): a renewal that meets every benchmark, named, so its CMA opens whole. */
export const renewalState = (s: CmaState): CmaState => ({ ...typedIn(s, RENEWAL, 'renewal'), doc: { ...s.doc, name: 'Example Furniture' } });
export { ASSUMED_SET, ASSUMPTIONS, HEADS, YEARS };

export const amountOf = (t: string) => (t.trim() ? parseAmount(t) : undefined);
export const tidyAmount = (t: string) => { const n = amountOf(t); return n === undefined ? t : inr(n, Number.isInteger(n) ? 0 : 2); };
/** The years as the page heads its columns: the year, and audited, estimate or projection. */
export const columnsOf = (startYear: number) => { const fy = fyLabels(startYear); return YEARS.map((y) => ({ id: y.id, fy: fy[y.id], kind: y.kind as YearKind })); };

export function inputOf(s: CmaState): CmaInput {
  const figures: CmaInput['figures'] = {};
  for (const y of YEARS) {
    const row = s.figures[y.id], typed = HEADS.filter((h) => row[h.id].trim());
    // A figure typed but not understood is NaN, so the engine asks it again; a blank stays blank.
    if (typed.length) figures[y.id] = Object.fromEntries(typed.map((h) => [h.id, amountOf(row[h.id]) ?? NaN]));
  }
  const collateral = s.collateral.trim() ? amountOf(s.collateral) ?? NaN : undefined;
  // Intangibles only where typed; one typed but not understood is NaN, so the engine asks it again.
  const intangibles = Object.fromEntries(YEARS.filter((y) => s.intangibles[y.id]?.trim()).map((y) => [y.id, amountOf(s.intangibles[y.id]) ?? NaN]));
  return { startYear: s.startYear, figures, existingLimit: amountOf(s.existingLimit), quasiEquity: s.quasi, ...(collateral !== undefined ? { collateral } : {}),
    ...(Object.keys(intangibles).length ? { intangibles } : {}), ...(s.taxBy ? { taxBy: taxByWho(s.taxBy, s.companyRegime) } : {}),
    ...(s.taxBy === 'firm' && partnersIn(s.partners) ? { partners: partnersIn(s.partners) } : {}),
    ...(duesIn(s.dues) ? { dues: duesIn(s.dues) } : {}),
    ...(lossesOfText(s.losses) ? { lossesBefore: lossesOfText(s.losses) } : {}) };
}

/** A year's subtotals as it is typed (UX9, review finding 3), the engine's: a figure not understood keeps its subtotal waiting. */
export const subtotals = (s: CmaState, id: YearId): Subtotals => subtotalsOf(inputOf(s).figures[id] ?? {}, s.quasi);

// ---- Forms I to VI and the ratios, for the page and the document alike ----

export type RowKind = 'head' | 'total' | 'ratio';
/** A row: its words for each column, the engine's exact figures (`fig`: rupees, or a ratio or percentage), and its name. */
export interface ViewRow { label: string; values: string[]; n?: (number | undefined)[]; kind?: RowKind; fig?: 'ratio'; id?: 'available' | 'service' }
export interface ViewTable { id: string; title: string; first: string; columns: string[]; rows: ViewRow[] }

const ratio = (x?: number) => (x === undefined || !Number.isFinite(x) ? '—' : x.toFixed(2));
const pct = (x?: number) => (x === undefined || !Number.isFinite(x) ? '—' : `${x.toFixed(2)}%`);
const days = (x?: number) => (x === undefined || !Number.isFinite(x) ? '—' : x.toFixed(0));
const head = (label: string): ViewRow => ({ label, values: [], kind: 'head' });
/** `shown`: the same items as printed (CAST2, `engine/cast-cma.ts`), whose words the amounts take; `n` stays the engine's. */
function rowsOf<T>(items: T[], shown: T[] = items) {
  const line = (label: string, f: (y: T) => number, kind?: RowKind): ViewRow =>
    ({ label, values: shown.map((y) => whole(f(y))), n: items.map(f), ...(kind ? { kind } : {}) });
  const ratios = (label: string, f: (y: T) => number | undefined, show = ratio): ViewRow =>
    ({ label, values: items.map((y) => show(f(y))), n: items.map(f), fig: 'ratio' });
  return { line, ratios };
}
const label = (id: HeadId) => (HEADS.find((h) => h.id === id) as { label: string }).label;

/**
 * How a year's working-capital gap is met (O2b, show-dont-tell): the borrower's own part, the net working capital, and
 * the bank's, its borrowing for working capital; for the turnover years, the margin the borrower should bring (5% of the turnover, engine/data/cma.json). The
 * engine's figures as they stand in Form IV and Form V: nothing is worked out here but the gap, their sum, as Form IV.
 */
export interface FundingYear { year: string; kind: YearKind; gap: number; nwc: number; bank: number; margin?: number; texts: { gap: string; nwc: string; bank: string; margin?: string }; short: boolean }
/** Form I as amounts on one scale: the limit worked out, the borrowing planned and the limit today. */
export interface LimitBar { key: string; label: string; n: number; text: string; main?: boolean }
/** The DSCR year by year (TWIN3): the years with a year before them, each year's `key` (its id) and kind beside its name. */
export interface DscrView extends ViewTable { keys: { key: YearId; fy: string; kind: YearKind }[] }
export interface CmaView {
  /** The CMA itself, exact and as printed: what the paper's At a glance and its documents read. */
  run: { exact: Cma; printed: Cma };
  dscr?: DscrView; tables: ViewTable[]; key: { label: string; value: string; note?: string }[]; flags: string[]; years: string[]; funding: FundingYear[]; marginPct: number; limits: LimitBar[];
  /** The engine’s gap of the borrowing planned above the limit (`Cma.over`), as text; none when within it. */
  over?: string;
  /** The turnover method's limit for the projected year, as rupee text, when it is above the method's ₹5 crore ceiling; else absent (D-POL-95). */
  aboveLimit?: string;
  /** Every ratio, year by year (RATIOS), from the one ratio set the project report shares; read against the benchmarks once
   *  the case is told. */
  ratios: RatioRow[] }

/** `printed`: `r` as the paper prints it (`castCma`), its parts adding to its totals; absent, each figure rounded alone. */
export function viewOf(r: Cma, quasi: boolean, s?: Pick<CmaState, 'loanCase' | 'benchmarks'>, printed: Cma = r, bench?: CmaBench): CmaView {
  const ys = r.years, py = printed.years, years = ys.map((y) => yearName(y.fy, y.kind)), { line, ratios } = rowsOf<CmaYear>(ys, py), f = (id: HeadId) => (y: CmaYear) => y.f[id];
  const formI: ViewTable = {
    id: 'form1', title: 'Form I. The working-capital limit', first: 'Limit', columns: ['Rupees'],
    rows: [
      { label: 'Existing working-capital limit, all banks', values: [inr(printed.existingLimit)], n: [r.existingLimit] },
      { label: `Proposed: bank borrowing in the ${ys.at(-1)?.fy} balance sheet`, values: [inr(printed.proposed)], n: [r.proposed] },
      { label: `Assessed by the second method of lending for ${ys.at(-1)?.fy}`, values: [inr(secondPrinted(printed).at(-1)?.limit ?? 0)], n: [secondYears(r).at(-1)?.limit ?? 0] },
      { label: `Assessed by the turnover method for ${ys.at(-1)?.fy}`, values: [inr(printed.limit)], n: [r.limit], kind: 'total' },
      // P1-24: above the turnover method's line the lender sets the maximum permissible bank finance (MPBF) by the gap method.
      ...(r.aboveLine ? [{ label: `The turnover method’s limit is over ${lakhCrore(TURNOVER.maxLimit)}: lenders set the maximum permissible bank finance (MPBF) by the working-capital gap method`, values: [''] }] : []),
    ],
  };
  const formII: ViewTable = {
    id: 'form2', title: 'Form II. Operating statement', first: 'Rupees', columns: years,
    rows: [
      line(label('sales'), f('sales')), ratios('Growth in sales', (y) => y.growthPct, pct),
      line(label('materials'), f('materials')), line(label('otherDirect'), f('otherDirect')),
      line(label('depreciation'), f('depreciation')), line('Cost of sales', (y) => y.costOfSales, 'total'),
      line('Gross profit', (y) => y.grossProfit, 'total'),
      line(label('employees'), f('employees')), line(label('sga'), f('sga')),
      line('Operating profit before interest', (y) => y.pbit, 'total'),
      line(label('wcInterest'), f('wcInterest')), line(label('tlInterest'), f('tlInterest')),
      line('Operating profit before tax', (y) => y.opPbt, 'total'),
      line(label('otherIncome'), f('otherIncome')), line('Profit before tax', (y) => y.pbt, 'total'),
      line(label('tax'), f('tax')), line('Net profit', (y) => y.netProfit, 'total'),
      line(label('drawings'), f('drawings')), line('Retained profit', (y) => y.retained, 'total'),
    ],
  };
  const formIII: ViewTable = {
    id: 'form3', title: 'Form III. Analysis of the balance sheet', first: 'Rupees', columns: years,
    rows: [
      head('Current liabilities'),
      line(label('bankWc'), f('bankWc')), line(label('creditors'), f('creditors')),
      line('Term-loan instalments due within 12 months', f('tlDue12')), line(label('otherCl'), f('otherCl')),
      line('Total current liabilities', (y) => y.currentLiabilities, 'total'),
      head('Term liabilities'),
      line('Term loans, less the instalments due within 12 months', (y) => y.f.termLoans - y.f.tlDue12),
      ...(quasi ? [] : [line(label('promoterLoans'), f('promoterLoans'))]),
      line('Total term liabilities', (y) => y.termLiabilities, 'total'),
      line('Total outside liabilities', (y) => y.outside, 'total'),
      head('Net worth'),
      line(label('capital'), f('capital')), line(label('reserves'), f('reserves')),
      ...(quasi ? [line(`${label('promoterLoans')}, staying in the business`, f('promoterLoans'))] : []),
      line('Net worth', (y) => y.netWorth, 'total'),
      line('Total liabilities', (y) => y.liabilities, 'total'),
      head('Assets'),
      line(label('stock'), f('stock')), line(label('debtors'), f('debtors')),
      line(label('cash'), f('cash')), line(label('otherCa'), f('otherCa')),
      line('Total current assets', (y) => y.currentAssets, 'total'),
      line(label('netBlock'), f('netBlock')), line(label('nonCurrent'), f('nonCurrent')),
      line('Total assets', (y) => y.assets, 'total'),
    ],
  };
  const formIV: ViewTable = {
    id: 'form4', title: 'Form IV. Current assets and current liabilities', first: 'Rupees', columns: years,
    rows: [
      line('Stock', f('stock')), ratios('Days, of the cost of sales', (y) => y.stockDays, days),
      line('Debtors', f('debtors')), ratios('Days, of net sales', (y) => y.debtorDays, days),
      line('Cash and bank balances', f('cash')), line('Other current assets', f('otherCa')),
      line('Total current assets', (y) => y.currentAssets, 'total'),
      line('Creditors for goods', f('creditors')), ratios('Days, of the materials consumed', (y) => y.creditorDays, days),
      line('Other current liabilities, with term-loan instalments due within 12 months', (y) => y.f.otherCl + y.f.tlDue12),
      line('Current liabilities other than bank borrowing', (y) => y.currentLiabilities - y.f.bankWc, 'total'),
      line('Working-capital gap', (y) => y.currentAssets - y.currentLiabilities + y.f.bankWc, 'total'),
      line('Net working capital', (y) => y.nwc, 'total'), line('Bank borrowing for working capital', f('bankWc')),
    ],
  };
  const t = rowsOf<Turnover>(r.turnover, printed.turnover);
  const T = TURNOVER;
  const formV: ViewTable = {
    id: 'form5', title: 'Form V. The limit by the turnover method', first: 'Rupees', columns: r.turnover.map((x) => yearName(x.fy, ys.find((y) => y.fy === x.fy)?.kind as YearKind)),
    rows: [
      t.line('Turnover: net sales', (x) => x.turnover), t.line(`Working capital requirement: ${T.needPct}% of turnover`, (x) => x.need),
      t.line(`The borrower’s margin: at least ${T.marginPct}%`, (x) => x.margin), t.line('Net working capital', (x) => x.nwc),
      t.line(`Requirement less the ${T.marginPct}% margin`, (x) => x.onMargin), t.line('Requirement less net working capital', (x) => x.onNwc),
      t.line('The limit: the lower of the two', (x) => x.limit, 'total'),
      ...(r.turnover.some((x) => x.short > 0) ? [t.line('Shortfall in margin', (x) => x.short)] : []),
    ],
  };
  // The second method beside it, every year ahead: 75% of the current assets less the other current liabilities, line by line.
  const second = secondYears(r), g = rowsOf<(typeof second)[number]>(second, secondPrinted(printed));
  const secondV: ViewTable = {
    id: 'form5second', title: 'Form V. The limit by the second method of lending', first: 'Rupees', columns: second.map((x) => yearName(x.fy, ys.find((y) => y.fy === x.fy)?.kind as YearKind)),
    rows: [
      g.line('Total current assets', (x) => x.currentAssets), g.line('Current liabilities other than bank borrowing', (x) => x.otherCl), g.line('Working-capital gap', (x) => x.gap, 'total'),
      g.line('Margin: 25% of total current assets', (x) => x.margin), g.line('Net working capital', (x) => x.nwc),
      g.line('Gap less the 25% margin', (x) => x.onMargin), g.line('Gap less net working capital', (x) => x.onNwc), g.line('The limit: the lower of the two', (x) => x.limit, 'total'),
      ...(second.some((x) => x.short > 0) ? [g.line('Shortfall in margin', (x) => x.short)] : []),
    ],
  };
  const tied = new Map(tieOut(r).map((x) => [x.fy, x.nwcUp])), tiedAs = new Map(tieOut(printed).map((x) => [x.fy, x.nwcUp]));
  const nwcUp: ViewRow = { label: 'Increase in net working capital, as in Form III', kind: 'total', values: r.flow.map((x) => whole(tiedAs.get(x.fy) as number)), n: r.flow.map((x) => tied.get(x.fy) as number) };
  // A line shows when a year has it, exact or as printed: a rupee the cast moved into it is part of the total printed (CAST2).
  const w = rowsOf<FlowYear>(r.flow, printed.flow), any = (k: keyof FlowYear) => [...r.flow, ...printed.flow].some((x) => (x[k] as number) > 0.005);
  const opt = (k: keyof FlowYear, what: string) => (any(k) ? [w.line(what, (x) => x[k] as number)] : []);
  const formVI: ViewTable = {
    id: 'form6', title: 'Form VI. Funds flow', first: 'Rupees', columns: r.flow.map((x) => x.fy),
    rows: [
      head('Long-term sources'), w.line('Net profit', (x) => x.netProfit), w.line('Depreciation', (x) => x.depreciation),
      ...opt('capitalIn', 'Capital brought in'), ...opt('termUp', 'Term loans raised'), ...opt('promoterUp', 'Promoters’ loans raised'),
      ...opt('assetsSold', 'Fixed assets sold'), ...opt('nonCurrentDown', 'Non-current assets reduced'),
      w.line('Total long-term sources', (x) => x.sources, 'total'),
      head('Long-term uses'), ...opt('termDown', 'Term loans repaid'), ...opt('capex', 'Fixed assets bought'), ...opt('nonCurrentUp', 'Non-current assets added'),
      w.line('Drawings or dividend', (x) => x.drawings), ...opt('capitalOut', 'Capital taken out'), ...opt('promoterDown', 'Promoters’ loans repaid'),
      w.line('Total long-term uses', (x) => x.uses, 'total'),
      w.line('Long-term surplus (+) or deficit (−)', (x) => x.longTerm, 'total'), nwcUp,
      w.line('Increase in current assets', (x) => x.caUp), w.line('Increase in current liabilities other than bank borrowing', (x) => x.clUp),
      w.line('Increase in the working-capital gap', (x) => x.gapUp, 'total'),
      w.line('Net surplus (+) or deficit (−)', (x) => x.net, 'total'), w.line('Increase in bank borrowing', (x) => x.bankUp),
    ],
  };
  const ratiosT: ViewTable = {
    id: 'ratios', title: 'Ratios', first: 'Ratio', columns: years,
    rows: [
      ratios('Current ratio', (y) => y.currentRatio), line('Net working capital (₹)', (y) => y.nwc),
      ratios('Outside liabilities to net worth', (y) => y.tolTnw), ratios('Term liabilities to net worth', (y) => y.debtEquity),
      // CONV2 (D-POL-74): the cover is on profit before interest and tax, after depreciation, as the engine works it.
      ratios('Interest cover: profit before interest and tax ÷ interest', (y) => y.interestCover),
      // ISCR2 (D-POL-75): the interest service cover beside it, the engine's, shown with no benchmark.
      ...(ys.some((y) => y.iscr !== undefined) ? [ratios(`${LENDER_ISCR.label}: cash before interest ÷ interest`, (y) => y.iscr)] : []),
      ratios('Net profit to net sales', (y) => y.netMarginPct, pct), ratios('Growth in sales', (y) => y.growthPct, pct),
    ],
  };
  // The DSCR year by year (TWIN3), the engine's figures as its sum adds up: cash available (A) is the net profit with the
  // depreciation and the term-loan interest added back, less the drawings or dividend (DRAW3, D-POL-56: a line only
  // when a year has them); debt service (B) the same interest and the principal, the year
  // before's term-loan instalments due within 12 months. The first year given has no year before, so it is left out.
  const owed = ys.filter((y) => y.dscr !== undefined), d = rowsOf<CmaYear>(owed, py.filter((_, i) => ys[i].dscr !== undefined));
  const dscr: DscrView | undefined = owed.length ? {
    id: 'dscr', title: W.dscr.title, first: 'Rupees', columns: owed.map((y) => yearName(y.fy, y.kind)),
    keys: owed.map((y) => ({ key: y.id, fy: y.fy, kind: y.kind })),
    rows: [
      d.line(W.dscr.profit, (y) => y.netProfit), d.line(W.dscr.depreciation, (y) => y.f.depreciation), d.line(W.dscr.interestBack, (y) => y.f.tlInterest),
      // DRAW3 (D-POL-56): as on the project report, the drawings come out after the add-backs; a "Less" line holds the rupees.
      ...(owed.some((y) => y.f.drawings !== 0) ? [d.line(W.dscr.drawings, (y) => y.f.drawings)] : []),
      { ...d.line(W.dscr.available, (y) => y.available, 'total'), id: 'available' },
      d.line(W.dscr.principal, (y) => y.principal as number), d.line(W.dscr.interest, (y) => y.f.tlInterest),
      { ...d.line(W.dscr.service, (y) => y.service as number, 'total'), id: 'service' },
      { ...d.ratios(W.dscr.ratio, (y) => y.dscr), kind: 'ratio' },
    ],
  } : undefined;
  const last = ys.at(-1) as CmaYear;
  // The headline, the limit by the turnover method, sets the unit and places the cards and bars beside it follow (POL3).
  const sc = scaleOf(r.limit), at = (n: number) => inScale(n, sc);
  return {
    run: { exact: r, printed }, dscr, tables: [formI, formII, formIII, formIV, formV, secondV, formVI, ratiosT], years,
    key: [
      { label: `Limit by the turnover method, ${last.fy}`, value: at(r.limit), note: `${TURNOVER.needPct}% of the turnover less the larger of the ${TURNOVER.marginPct}% margin and the net working capital` },
      { label: 'Existing working-capital limit', value: at(r.existingLimit) },
      { label: `Current ratio, ${last.fy}`, value: ratio(last.currentRatio) },
    ],
    flags: r.flags.map((x) => x.text),
    funding: ys.map((y, i) => {
      const gap = y.currentAssets - y.currentLiabilities + y.f.bankWc, t = r.turnover.find((x) => x.fy === y.fy);
      const p = py[i], pt = printed.turnover.find((x) => x.fy === y.fy);
      return { year: yearName(y.fy, y.kind), kind: y.kind, gap, nwc: y.nwc, bank: y.f.bankWc, ...(t ? { margin: t.margin } : {}), short: !!t && t.short > 0,
        texts: { gap: inr(p.currentAssets - p.currentLiabilities + p.f.bankWc), nwc: inr(p.nwc), bank: inr(p.f.bankWc), ...(pt ? { margin: inr(pt.margin) } : {}) } };
    }),
    marginPct: TURNOVER.marginPct,
    ratios: ratioRows(ys.map((y) => y.books), 'cma', bench?.c ?? (s?.loanCase || null), bench?.levels ?? levelsTyped(s?.benchmarks))
      .map(({ byDefault, ...k }) => { if (!bench) return { ...k, ...(byDefault !== undefined ? { byDefault } : {}) }; const t = bench.typed[k.id as 'currentRatio']; return { ...k, ...(t === undefined ? {} : k.id === 'currentRatio' ? { byDefault: cmaLevels(bench.c).currentRatio as number } : byDefault !== undefined ? { byDefault } : {}) }; }),
    ...(r.aboveLine ? { aboveLimit: `₹${inr(r.limit)}` } : {}),
    // A difference in its own unit, never ₹0.16 crore under a crore headline.
    ...(r.over ? { over: inScale(r.over, scaleOf(r.over)) } : {}),
    limits: [
      { key: 'limit', label: `The limit by the turnover method, ${last.fy}`, n: r.limit, text: at(r.limit), main: true },
      { key: 'proposed', label: `Proposed bank borrowing, ${last.fy}`, n: r.proposed, text: at(r.proposed) },
      { key: 'today', label: 'Existing working-capital limit', n: r.existingLimit, text: at(r.existingLimit) },
    ],
  };
}

/** The benchmarks this case is read against: a renewal's or a fresh limit's, as said, else by the limit held and the one
 * sought (engine/cma-officer.ts `caseOf`); the user's own where one was typed. `at`, an arrangement of it being tried. */
export interface CmaBench { c: Case; typed: CmaLevels; levels: CmaLevels }
export function cmaBench(s: CmaState, at?: CmaInput): CmaBench {
  const x = inputOf(s), c = caseAt(x, at ?? x, s.loanCase || undefined), typed = levelsTyped(s.benchmarks) as CmaLevels;
  return { c, typed, levels: cmaLevels(c, typed) };
}

export interface CmaPreview { needs: string[]; blocked?: string; view?: CmaView }

export function preview(s: CmaState): CmaPreview {
  const r = cma(inputOf(s));
  if ('blocked' in r) return { needs: [], blocked: r.blocked };
  if ('needs' in r) return { needs: r.needs };
  return { needs: [], view: viewOf(r, s.quasi, s, castCma(r, s.quasi), cmaBench(s)) };
}

export const statusText = (p: CmaPreview, more = 0) =>
  p.blocked ? 'No figures' : p.needs.length + more ? questionsLeft(p.needs.length + more) : ALL_ANSWERED;
