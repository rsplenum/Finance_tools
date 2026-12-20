/**
 * The DSCR guides' workbench readings (DSCR-WB, row 3 of Stage 0 in docs/SEO-TODO.md): what the bench on each of the eight
 * pages shows for a set of answers, read from the DSCR engine's own preview (`previewOf`) or from engine/guide.ts, and laid
 * out here as words alone (CLAUDE.md 12). The island (DscrBench.tsx) calls `benchView` on each change; the page
 * (pages/dscr/[guide].astro) calls the same at build time for the table under the bench, so the two never disagree.
 */
import { previewOf } from '../dscr/worked';
import type { Line, Preview, State, StatementView } from '../dscr/model';
import { guideCase, overOfGuide, type DscrGuideId, type DscrOver } from '../dscr/carry';
import { typedStatement, type TypedYear } from '../../../engine/guide';
import { inr } from '../../../engine/util';
import type { YearRow } from '../worked/YearChart';
import DSCR from '../../../engine/data/dscr.json';

export interface Fact { label: string; value: string }
/** A ratio as a fraction: the parts of A over the parts of B, their sums, the result. */
export interface Equation { name: string; top: Fact[]; topSum: string; bottom: Fact[]; bottomSum: string; result: string }
export interface BenchView {
  badge: string; tone: 'good' | 'bad';
  /** The benchmarks it was read against, or, when one is missed, the engine's reason. */
  why: string;
  /** The four figures of the readout, two by two. */
  cells: Fact[];
  /** The lowest year, worked as a fraction. */
  eq: Equation;
  years: YearRow[]; partLine?: string; belowLine?: string;
}
export type BenchResult = BenchView | { need: string };

const BENCH = Object.fromEntries(DSCR.benchmarks.map((b) => [b.target, b])) as Record<'average' | 'minimum', (typeof DSCR.benchmarks)[number]>;
/** The benchmarks the bench marks, as dscr.json dates them. */
export const LEVEL = BENCH.minimum.value, LEVEL_TEXT = BENCH.minimum.value.toFixed(2), AVERAGE_TEXT = BENCH.average.value.toFixed(2);
export const BENCH_LINE = `Benchmarks: ${AVERAGE_TEXT} average, ${LEVEL_TEXT} lowest year`;

type Whole = Preview & { statement: StatementView; average: string; lowest: string; lowestYear: string };
const whole = (p: Preview): p is Whole => !!(p.statement && p.average && p.lowest && p.lowestYear);
const line = (v: StatementView, id: Line['id']) => v.lines.find((l) => l.id === id);
const at = (l: Line | undefined, i: number) => l?.values[i] ?? '';
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Another reading of the same case: the interest counted, or the average worked as the mean of the years. */
export const withDef = (s: State, choice: { interest: string; leases: string; years: string; average: string }): State => ({ ...s, method: 'choose', choice } as State);
const COMMON = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };

/** The lowest year's working as a fraction, every part the engine's. */
export function equationOf(p: Preview, fy: string): Equation {
  const v = p.statement!, i = v.years.indexOf(fy), lines = v.lines;
  const ai = lines.findIndex((l) => l.id === 'available'), si = lines.findIndex((l) => l.id === 'service');
  const top = lines.slice(0, ai).filter((l) => !l.kind && /^(Profit after tax|Add:|Less: drawings)/.test(l.label) && l.values[i] && l.values[i] !== '—' && l.values[i] !== '0');
  const bottom = lines.slice(ai + 1, si).filter((l) => !l.kind && l.values[i] && l.values[i] !== '—' && l.values[i] !== '0');
  return {
    name: `DSCR, ${fy}`, top: top.map((l) => ({ label: cap(l.label.replace(/^Add: /, '')), value: l.values[i] })), topSum: at(lines[ai], i),
    bottom: bottom.map((l) => ({ label: l.label, value: l.values[i] })), bottomSum: at(lines[si], i), result: at(line(v, 'dscr'), i),
  };
}

/** The statement's years in the chart's rows: cash for the loan against what is due, each year that repays. */
function yearsOf(p: Whole): { years: YearRow[]; partLine?: string; belowLine?: string } {
  const v = p.statement, A = line(v, 'available'), B = line(v, 'service'), R = line(v, 'dscr');
  const years: YearRow[] = [];
  v.years.forEach((fy, i) => {
    const due = B?.n?.[i] ?? 0, cash = A?.n?.[i] ?? 0, r = R?.n?.[i];
    if (!(due > 0)) return;
    const part = !!p.partYears?.[fy], below = r !== undefined && r < LEVEL, ratio = R?.values[i] || undefined;
    years.push({ key: fy, label: fy, cash: Math.max(0, cash), due, cashText: `₹${at(A, i)}`, dueText: `₹${at(B, i)}`, ...(ratio ? { ratio } : {}), ...(below ? { below } : {}), ...(part ? { part } : {}),
      spoken: `${fy}: cash for the loan ₹${at(A, i)}, loan due ₹${at(B, i)}${ratio ? `, DSCR ${ratio}` : ''}${part ? `, ${p.partYears![fy]}` : ''}${below ? `, below ${LEVEL_TEXT}` : ''}.` });
  });
  const parts = years.filter((y) => y.part).map((y) => y.label), low = years.filter((y) => y.below && !y.part).length;
  return {
    years,
    ...(parts.length ? { partLine: `${parts.join(' and ')} ${parts.length > 1 ? 'pay' : 'pays'} only part of a year’s instalments, so ${parts.length > 1 ? 'their' : 'its'} DSCR comes out high.` } : {}),
    ...(low ? { belowLine: `${low === 1 ? 'One year falls' : `${low} years fall`} below ${LEVEL_TEXT}` } : {}),
  };
}

/** The loan's instalment as the engine words it ("EMI ₹43,859 a month"), split into its name and its figure. */
function instalment(p: Preview): Fact {
  const t = p.loanLine?.instalment ?? '', m = t.match(/^(.*?)\s*(₹.*)$/);
  return m ? { label: m[1] ? cap(m[1]) : 'Instalment', value: m[2] } : { label: 'Instalment', value: '—' };
}
const largest = (p: Preview): Fact => ({ label: 'Largest loan that meets both', value: p.largest?.most !== undefined ? `₹${inr(p.largest.most)}` : '—' });
const lowCell = (p: Whole, name = 'Lowest year'): Fact => ({ label: `${name}, ${p.lowestYear}`, value: p.lowest });
const other = (s: State) => { const p = previewOf(s); return whole(p) ? p : undefined; };
const dash = (t?: string) => t ?? '—';

/** The guide's four figures, each the engine's. */
function cellsOf(id: DscrGuideId, s: State, p: Whole): Fact[] {
  const avg = { label: 'Average DSCR', value: p.average }, ic = p.lender?.iscr;
  switch (id) {
    case 'formula': return [avg, lowCell(p), instalment(p), { label: 'Average ISCR', value: dash(ic?.average) }];
    case 'benchmark': return [avg, lowCell(p), largest(p), instalment(p)];
    case 'average-or-lowest': {
      const mean = other(withDef(s, { ...COMMON, average: 'mean' }));
      return [{ label: 'Total cash ÷ total debt service', value: p.average }, { label: 'Average of the yearly ratios', value: dash(mean?.average) }, lowCell(p), instalment(p)];
    }
    case 'gross-and-net': {
      const net = other(withDef(s, { ...COMMON, interest: 'none' }));
      return [{ label: 'Gross average', value: p.average }, { label: 'Net average', value: dash(net?.average) }, { label: `Net lowest, ${dash(net?.lowestYear)}`, value: dash(net?.lowest) }, instalment(p)];
    }
    case 'term-loan': {
      const rbi = other({ ...s, method: 'rbi-2020' } as State);
      return [{ label: 'Term loans only, average', value: p.average }, { label: 'All borrowings (RBI 2020), average', value: dash(rbi?.average) }, { label: `RBI 2020 lowest, ${dash(rbi?.lowestYear)}`, value: dash(rbi?.lowest) }, instalment(p)];
    }
    case 'iscr': return [{ label: 'Average ISCR', value: dash(ic?.average) }, { label: `Lowest ISCR, ${dash(ic?.lowestYear)}`, value: dash(ic?.lowest) }, avg, lowCell(p, 'Lowest DSCR')];
    case 'project-report': return [avg, lowCell(p), instalment(p), largest(p)];
  }
}

/** The engine's first need, as a sentence. */
const said = (p: Preview) => (p.blocked ?? (p.needs[0] ? `${cap(p.needs[0].replace(/\.$/, ''))}.` : 'These figures do not make a statement.'));

/** The bench on these answers: the case run whole through the engine. */
export function benchView(id: DscrGuideId, o: DscrOver): BenchResult {
  let s: State, p: Preview;
  try { s = guideCase(id, o).s; p = previewOf(s); } catch { return { need: 'These figures do not make a statement.' }; }
  if (!whole(p)) return { need: said(p) };
  const why = !p.verdict?.meets && p.verdict?.text.includes(': ') ? cap(p.verdict.text.slice(p.verdict.text.indexOf(': ') + 2).replace(/\.$/, '')) : BENCH_LINE;
  return { badge: p.verdict?.head ?? (p.verdict?.meets ? 'Meets both benchmarks' : 'Misses a benchmark'), why, tone: p.verdict?.meets ? 'good' : 'bad', cells: cellsOf(id, s, p), eq: equationOf(p, p.lowestYear), ...yearsOf(p) };
}

/** A row of the years table: the years to repay, what the case shows on them, and what the row sets on the bench. */
export interface SnapRow { key: string; set: Record<string, string>; cells: string[]; on?: boolean }
export interface YearsTable { head: string[]; rows: SnapRow[]; note: string }
/** What a row misses, in the engine's figures: the lowest year, or the average as it reads without a last part year. */
function missOf(p: Preview): string {
  const miss = (p.verdict?.rows ?? []).filter((r) => !r.ok).map((r) => (r.id === 'minimum' ? 'lowest year' : r.without && r.value >= r.target ? `average (${r.without.text} without ${r.without.fy})` : 'average'));
  return cap(miss.join(' and '));
}
/** Five ways to repay the case's loan, the case's own in the middle where it can be, each worked by the engine. Each word
 * is said once (DESIGN.md, "Say it once"): the unit and a lowest year shared by every row go in the head, and only a row
 * that misses a benchmark carries a mark. */
export function yearsTable(id: DscrGuideId, name: string): YearsTable {
  const o = overOfGuide(id), n = Number(o.years), from = Math.max(1, n - 2);
  const runs = Array.from({ length: 5 }, (_, k) => from + k).flatMap((y) => {
    const p = previewOf(guideCase(id, { ...o, years: String(y) }).s);
    return whole(p) ? [{ y, p }] : [];
  });
  const fys = new Set(runs.map((r) => r.p.lowestYear)), oneFy = fys.size === 1 ? [...fys][0] : undefined;
  const misses = runs.some((r) => !r.p.verdict?.meets);
  const rows = runs.map(({ y, p }) => ({ key: String(y), set: { years: String(y) }, on: y === n,
    cells: [`${y} ${y === 1 ? 'year' : 'years'}`, instalment(p).value.replace(/ a month$/, ''), p.average, oneFy ? p.lowest : `${p.lowest} in ${p.lowestYear}`, ...(misses ? [missOf(p)] : [])] }));
  const each = instalment(runs[0]?.p ?? ({} as Preview)).label;
  return {
    head: ['Years to repay', `${each} a month`, 'Average DSCR', oneFy ? `Lowest year, ${oneFy}` : 'Lowest year', ...(misses ? ['Benchmark missed'] : [])],
    rows, note: misses ? `Where nothing is missed, ${name} meets both benchmarks, ${AVERAGE_TEXT} on average and ${LEVEL_TEXT} in the lowest year.` : `${name} meets both benchmarks on every row.`,
  };
}

/** The case's DSCR and ISCR, average and lowest year, for the comparison table: the engine's, on the worked case. */
export function coverOf(id: DscrGuideId): { dscr: { average: string; lowest: string }; iscr: { average: string; lowest: string } } {
  const p = previewOf(guideCase(id, overOfGuide(id)).s);
  if (!whole(p) || !p.lender?.iscr) throw new Error(`guide case ${id} has no cover`);
  const ic = p.lender.iscr;
  return { dscr: { average: p.average, lowest: `${p.lowest} in ${p.lowestYear}` }, iscr: { average: ic.average, lowest: `${ic.lowest} in ${ic.lowestYear}` } };
}

// The Excel guide: years typed whole, so its bench changes one year's four figures and re-works all three.
export type TypedKey = 'pat' | 'depreciation' | 'interest' | 'principal';
export const TYPED_KEYS: TypedKey[] = ['pat', 'depreciation', 'interest', 'principal'];
export type TypedText = Record<TypedKey, string>[];
const two = (x?: number) => (x === undefined ? '—' : x.toFixed(2));
/** The typed years' bench: this year's fraction, the three years' average and lowest, and AVERAGE()'s mean beside them. */
export function typedView(years: TypedYear[], fy: string): BenchResult {
  const t = typedStatement(years);
  if (!t) return { need: 'These figures do not make a statement.' };
  const i = years.findIndex((y) => y.fy === fy), y = years[i], r = t.rows[i];
  if (!y || !r) return { need: 'Pick a year.' };
  const meets = t.average !== undefined && t.minimum !== undefined && t.average >= BENCH.average.value && t.minimum.dscr >= LEVEL;
  const missed = (t.average !== undefined && t.average < BENCH.average.value ? 1 : 0) + (t.minimum && t.minimum.dscr < LEVEL ? 1 : 0);
  const rows: YearRow[] = t.rows.filter((x) => x.service > 0).map((x) => {
    const below = x.dscr !== undefined && x.dscr < LEVEL;
    return { key: x.fy, label: x.fy, cash: Math.max(0, x.available), due: x.service, cashText: `₹${inr(x.available)}`, dueText: `₹${inr(x.service)}`, ...(x.dscr !== undefined ? { ratio: two(x.dscr) } : {}), ...(below ? { below } : {}),
      spoken: `${x.fy}: cash for the loan ₹${inr(x.available)}, loan due ₹${inr(x.service)}${x.dscr !== undefined ? `, DSCR ${two(x.dscr)}` : ''}${below ? `, below ${LEVEL_TEXT}` : ''}.` };
  });
  const low = rows.filter((x) => x.below).length;
  return {
    badge: missed ? `Misses ${missed} of 2 benchmarks` : 'Meets both benchmarks', tone: meets ? 'good' : 'bad',
    why: missed ? `Misses: ${[t.average !== undefined && t.average < BENCH.average.value ? `average ${two(t.average)}` : '', t.minimum && t.minimum.dscr < LEVEL ? `lowest ${two(t.minimum.dscr)}` : ''].filter(Boolean).join(', ')}` : BENCH_LINE,
    cells: [{ label: `DSCR, ${fy}`, value: two(r.dscr) }, { label: 'Average DSCR (row 9)', value: two(t.average) }, { label: `Lowest year${t.minimum ? `, ${t.minimum.fy}` : ''}`, value: two(t.minimum?.dscr) }, { label: 'Spreadsheet AVERAGE() of the ratios', value: two(t.mean) }],
    eq: { name: `DSCR, ${fy}`, top: [{ label: 'Profit after tax', value: inr(y.pat) }, { label: 'Depreciation', value: inr(y.depreciation) }, { label: 'Interest on the term loan', value: inr(y.interest) }], topSum: inr(r.available),
      bottom: [{ label: 'Interest on the term loan', value: inr(y.interest) }, { label: 'Principal repaid', value: inr(y.principal) }], bottomSum: inr(r.service), result: two(r.dscr) },
    years: rows, ...(low ? { belowLine: `${low === 1 ? 'One year falls' : `${low} years fall`} below ${LEVEL_TEXT}` } : {}),
  };
}
