/**
 * The ratios a lender reads, year by year (RATIOS): one part the project report and the CMA both use, each ratio's
 * formula written once over `Books`, a year's figures as either tool keeps them. Pure, no DOM. Each tool fills `Books` from
 * its own statements (engine/report.ts, engine/cma.ts), so where the owner set a part apart for one tool (interest cover's
 * profit, D-UX-53 and D-UX-56) the tool says so in `coverProfit`; the shape of the ratio stays here. A ratio is its top
 * divided by its bottom, and only while the bottom is above nil: else no figure, a dash and the reason
 * (engine/data/ratio-set.json `none`). Benchmarks only from ratios.json; the words of each ratio from ratio-set.json.
 */
import LEVELS from './data/ratios.json';
import SET from './data/ratio-set.json';

export type Case = keyof typeof LEVELS.cases;
export type RatioId = (typeof LEVELS.ratios)[number]['id'];
/** Benchmarks the user changed (BEN1, D-UX-101): a ratio's id to its figure, over ratios.json's fresh or renewal value. */
export type Levels = Partial<Record<RatioId, number>>;
const BENCH = LEVELS.ratios;

/** A ratio's benchmark: the user's when it is a figure above nil, else the default for the case. */
/**
 * Near (REV43d, Rahul 11-12-2026, D-POL-66): a figure on the wrong side of its benchmark by less than `near.pct` of it
 * (engine/data/ratios.json): 1.19 to 1.24 against at least 1.25, 5.01 to 5.25 against at most 5. Still a miss, counted
 * as one; the chip says "Near" in place of "Falls short". A figure that meets is never near, nor a dash that fails.
 */
export const NEAR_PCT: number = LEVELS.near.pct;
export function isNear(v: number, level: number, at: 'least' | 'most'): boolean {
  const band = (level * NEAR_PCT) / 100;
  return at === 'least' ? v < level - EPS && v >= level - band - EPS : v > level + EPS && v <= level + band + EPS;
}

export function levelFor(id: RatioId, c: Case, lv?: Levels): number {
  const v = lv?.[id];
  return v !== undefined && Number.isFinite(v) && v > 0 ? v : (BENCH.find((d) => d.id === id) as (typeof BENCH)[number])[c];
}

export type SetId =
  | 'currentRatio' | 'debtEquity' | 'tolTnw' | 'interestCover' | 'facr' | 'dscr' | 'securityCover'
  | 'grossMarginPct' | 'ebitdaMarginPct' | 'netMarginPct' | 'roce' | 'roe' | 'assetTurnover' | 'stockDays' | 'debtorDays' | 'creditorDays'
  | 'bepPct' | 'cashBepPct';
export type Unit = 'times' | 'pct' | 'days';
export type Group = 'solvency' | 'profit' | 'breakEven';

/** A year's figures as a lender reads them, each tool's own. Flows are the year's; balances at its end. */
export interface Books {
  fy: string;
  /** Months of sales in the year (12 unless a first year starts late). */
  months?: number;
  sales: number;
  /** Sales less the cost of sales: on the report, the variable costs; on the CMA, its cost of sales with depreciation. */
  grossProfit: number;
  /** Profit before interest, depreciation and tax. */
  ebitda: number;
  /** Interest cover's profit, each tool's own (report: before interest and tax, D-UX-53; CMA: before interest,
   *  depreciation and tax, D-UX-56). */
  coverProfit: number;
  /** All interest, finance costs with it. */
  interest: number;
  /** Profit before tax. */
  pbt: number;
  /** Profit after tax. */
  pat: number;
  currentAssets: number; currentLiabilities: number;
  /** Total outside liabilities; the term debt the debt-equity ratio reads; net worth. */
  outside: number; termDebt: number; netWorth: number;
  /** Tangible net worth: net worth less what the business could not sell, the preliminary expenses not yet written off
   *  and any intangible asset the tool keeps. TOL/TNW and debt-equity read on it, as a lender does; returns on net worth. */
  tangibleWorth: number;
  /** Net fixed assets and the term loans they cover. */
  netBlock: number; termLoans: number;
  assets: number;
  /** The long-term money in the business: net worth with the long-term debt. */
  capitalEmployed: number;
  /** Stock, debtors and creditors, each with the year's figure it is measured against (a whole year's). */
  stock: number; stockBase: number; debtors: number; debtorBase: number; creditors: number; creditorBase: number;
  /** Cash available for the loan and its debt service, when the year is read for the DSCR. */
  available?: number; service?: number;
  /** Security, the collateral's realisable value with it, and what it secures: only when the cover is read. */
  security?: number; secured?: number;
  /** Break-even's sides: the contribution (sales less variable costs) and the fixed costs, all and those paid in cash. */
  contribution?: number; fixedAll?: number; fixedCash?: number;
  /** False for a year not read against the benchmarks (the CMA's audited years). */
  read?: boolean;
}

interface Def { id: SetId; parts: (b: Books) => [number, number] | undefined; scale: number }
const DAYS = SET.daysInYear;
const has = (...v: (number | undefined)[]) => v.every((x) => x !== undefined);
/** Each ratio's formula, once: the top and the bottom from the year's books, and what the quotient is multiplied by. */
const DEFS: Def[] = [
  { id: 'currentRatio', parts: (b) => [b.currentAssets, b.currentLiabilities], scale: 1 },
  { id: 'debtEquity', parts: (b) => [b.termDebt, b.tangibleWorth], scale: 1 },
  { id: 'tolTnw', parts: (b) => [b.outside, b.tangibleWorth], scale: 1 },
  { id: 'interestCover', parts: (b) => [b.coverProfit, b.interest], scale: 1 },
  { id: 'facr', parts: (b) => [b.netBlock, b.termLoans], scale: 1 },
  { id: 'dscr', parts: (b) => (has(b.available, b.service) ? [b.available as number, b.service as number] : undefined), scale: 1 },
  { id: 'securityCover', parts: (b) => (has(b.security, b.secured) ? [b.security as number, b.secured as number] : undefined), scale: 1 },
  { id: 'grossMarginPct', parts: (b) => [b.grossProfit, b.sales], scale: 100 },
  { id: 'ebitdaMarginPct', parts: (b) => [b.ebitda, b.sales], scale: 100 },
  { id: 'netMarginPct', parts: (b) => [b.pat, b.sales], scale: 100 },
  { id: 'roce', parts: (b) => [b.pbt + b.interest, b.capitalEmployed], scale: 100 },
  { id: 'roe', parts: (b) => [b.pat, b.netWorth], scale: 100 },
  { id: 'assetTurnover', parts: (b) => [b.sales, b.assets], scale: 1 },
  { id: 'stockDays', parts: (b) => [b.stock, b.stockBase], scale: DAYS },
  { id: 'debtorDays', parts: (b) => [b.debtors, b.debtorBase], scale: DAYS },
  { id: 'creditorDays', parts: (b) => [b.creditors, b.creditorBase], scale: DAYS },
  { id: 'bepPct', parts: (b) => (has(b.contribution, b.fixedAll) ? [b.fixedAll as number, b.contribution as number] : undefined), scale: 100 },
  { id: 'cashBepPct', parts: (b) => (has(b.contribution, b.fixedCash) ? [b.fixedCash as number, b.contribution as number] : undefined), scale: 100 },
];
export const SET_IDS = DEFS.map((d) => d.id);

/** One ratio in one year: its two sides and, while the bottom is above nil, its figure; else the reason there is none. */
export interface Worked { top: number; bottom: number; value?: number; none?: string }
type Word = (typeof SET.ratios)[number] & { how?: string; cmaHow?: string; benchmark?: string; noneFails?: boolean };
const WORDS = new Map(SET.ratios.map((w) => [w.id as SetId, w as Word]));
const word = (id: SetId) => WORDS.get(id) as Word;

/** A year's ratios, each worked from its formula; a ratio whose parts the tool does not keep that year is left out. */
export function workYear(b: Books): Partial<Record<SetId, Worked>> {
  const out: Partial<Record<SetId, Worked>> = {};
  for (const d of DEFS) {
    const p = d.parts(b);
    if (!p) continue;
    const [top, bottom] = p;
    out[d.id] = bottom > 0 ? { top, bottom, value: (top / bottom) * d.scale } : { top, bottom, none: word(d.id).none };
  }
  return out;
}

export type Tool = 'report' | 'cma';
export type Verdict = 'meets' | 'near' | 'short' | 'rising' | 'falling' | 'steady' | 'varies' | 'one';
/** `below`: the year misses its benchmark; `near` with it when it misses by less than `NEAR_PCT` of it. */
export interface RatioCell { fy: string; value?: number; none?: string; below?: boolean; near?: boolean; months?: number; read: boolean }
export interface RatioRow {
  id: SetId; group: Group; unit: Unit; label: string; what: string; how: string;
  /** The benchmark, when the ratio has one: its level, which side meets, and the default it replaced when the user changed it. */
  level?: number; at?: 'least' | 'most'; byDefault?: number;
  years: RatioCell[];
  /** Against a benchmark, Meets or Falls short over the years read; with none, the direction over the whole run from the
   *  first full year (`one` with a single figure; `varies` when a year between leaves the band the ends set). */
  verdict: Verdict;
  /** The years read that fall short, or show a dash that fails (net worth at or below nil). */
  shortIn: string[];
}
export const GROUPS = SET.groups as { id: Group; label: string; what: string }[];
const EPS = 1e-9;

/** The words of a ratio: its name, what it says, and its formula as the tool works it. */
export function ratioWords(id: SetId, tool: Tool): { label: string; what: string; how: string } {
  const w = word(id), b = w.benchmark ? BENCH.find((d) => d.id === w.benchmark) : undefined;
  const label = id === 'dscr' ? 'DSCR' : b ? b.label : (LABELS[id] as string);
  const how = (tool === 'cma' ? w.cmaHow ?? b?.cmaHow : undefined) ?? w.how ?? (tool === 'cma' ? b?.cmaHow : b?.how) ?? '';
  return { label, what: w.what, how };
}
const LABELS: Partial<Record<SetId, string>> = {
  grossMarginPct: 'Gross margin', ebitdaMarginPct: 'Operating margin (EBITDA)', netMarginPct: 'Net profit margin', roce: 'Return on capital employed (ROCE)',
  roe: 'Return on equity (ROE)', assetTurnover: 'Asset turnover', stockDays: 'Stock days', debtorDays: 'Debtor days', creditorDays: 'Creditor days',
  bepPct: 'Break-even, share of sales', cashBepPct: 'Cash break-even, share of sales',
};

/**
 * The ratios year by year for a tool's page and papers: each ratio the tool keeps in any year, in the data's order, with
 * its benchmark and its verdict. A benchmark ratio meets only when every year read meets it, and a dash that fails
 * (net worth at or below nil) falls short, as `diagnose` reads it (engine/ratios.ts); a ratio without one reads its
 * direction only. With no case (`null`: the CMA before it is told fresh or renewal) no benchmark is read, never assumed
 * (CLAUDE.md 14): every ratio then reads its direction.
 */
export function ratioRows(books: Books[], tool: Tool, c: Case | null = 'fresh', lv?: Levels): RatioRow[] {
  const worked = books.map(workYear), rows: RatioRow[] = [];
  for (const w of SET.ratios as Word[]) {
    const id = w.id as SetId;
    if (!worked.some((y) => y[id])) continue;
    if (tool === 'cma' && (id === 'bepPct' || id === 'cashBepPct')) continue;
    const bench = w.benchmark ? BENCH.find((d) => d.id === w.benchmark) : undefined;
    const level = bench && c ? levelFor(bench.id as RatioId, c, lv) : undefined, at = bench?.at as 'least' | 'most' | undefined;
    const years: RatioCell[] = books.map((b, k) => {
      const x = worked[k][id], read = b.read !== false && !!x;
      const below = level !== undefined && read && (x?.value !== undefined ? (at === 'least' ? x.value < level - EPS : x.value > level + EPS) : !!w.noneFails);
      const near = below && x?.value !== undefined && isNear(x.value, level as number, at as 'least' | 'most');
      return { fy: b.fy, ...(x?.value !== undefined ? { value: x.value } : { none: x?.none ?? 'not read this year' }), ...(level !== undefined ? { below } : {}), ...(near ? { near } : {}), ...(b.months !== undefined ? { months: b.months } : {}), read };
    });
    const shortIn = years.filter((y) => y.below).map((y) => y.fy);
    const run = level !== undefined ? undefined : direction(years);
    // Near only when every year that misses misses by less than NEAR_PCT; one year further off reads Falls short.
    const verdict: Verdict = level !== undefined ? (!shortIn.length ? 'meets' : years.every((y) => !y.below || y.near) ? 'near' : 'short') : (run as Run).verdict;
    rows.push({
      id, group: w.group as Group, unit: w.unit as Unit, ...ratioWords(id, tool),
      ...(level !== undefined && bench && c ? { level, at, ...(Math.abs(level - bench[c]) > EPS ? { byDefault: bench[c] } : {}) } : {}),
      years, verdict, shortIn,
    });
  }
  return rows;
}

type Run = { verdict: Verdict };
/**
 * The direction over the whole run, from the first full year with a figure (a part first year is left out when a full year
 * follows), the band `steadyPct` of the first year's figure (RATIOS fix 3: ROCE 30.0, 39.8, 29.0 read "Steady" on its ends
 * alone). Steady when every year stays within the band of the first; Rising when the last is above the band and no year
 * falls below the first or rises above the last by more than the band; Falling the same way down; else Up and down: each
 * year's figure stands beside it.
 */
function direction(years: RatioCell[]): Run {
  const all = years.filter((y) => y.value !== undefined), full = all.filter((y) => (y.months ?? 12) >= 12);
  const ys = (full.length >= 2 ? full : all).map((y) => y.value as number);
  if (ys.length < 2) return { verdict: 'one' };
  const a = ys[0], z = ys[ys.length - 1], band = (SET.steadyPct / 100) * Math.abs(a) + EPS;
  const lo = Math.min(...ys), hi = Math.max(...ys);
  if (ys.every((v) => Math.abs(v - a) <= band)) return { verdict: 'steady' };
  if (z > a + band && lo >= a - band && hi <= z + band) return { verdict: 'rising' };
  if (z < a - band && hi <= a + band && lo >= z - band) return { verdict: 'falling' };
  return { verdict: 'varies' };
}

/** A verdict in words, the page's and the papers' alike. */
export const verdictWord = (v: Verdict): string => (SET.verdicts as Record<Verdict, string>)[v];

/**
 * A year's figure as printed: times to two places, or more where two would put it on the other side of its benchmark from
 * where the engine reads it (1.0996 against at least 1.10, 3.004 against at most 3, money-maths-checks): the same test as
 * `ratioRows`, so a figure never reads as meeting beside "Falls short". A per cent to one place; days whole. Formatting
 * only, never a sum. `bare` leaves the unit off, for a page that names it once in the ratio's heading.
 */
export function ratioFigure(row: Pick<RatioRow, 'unit' | 'level' | 'at'>, v: number, bare = false): string {
  if (row.unit === 'days') return `${Math.round(v)}${bare ? '' : SET.units.days}`;
  if (row.unit === 'pct') return `${v.toFixed(1)}${bare ? '' : SET.units.pct}`;
  const lv = row.level;
  if (lv === undefined) return v.toFixed(2);
  const off = (x: number) => (row.at === 'most' ? x > lv + EPS : x < lv - EPS), near = (x: number) => isNear(x, lv, row.at ?? 'least');
  for (let places = 2; places < 8; places++) { const p = Number(v.toFixed(places)); if (off(p) === off(v) && near(p) === near(v)) return v.toFixed(places); }
  return v.toFixed(8);
}
