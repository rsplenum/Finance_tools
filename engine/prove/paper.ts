/**
 * A paper (SIM22, D-TECH-133, docs/rows/SIM.md section 12): one tool's whole answer for one business, as data the
 * examiner's questions read (`engine/prove/questions.ts`) and as text a reader reads. Every figure in it is one the
 * engine returned, for the business as typed or put back at a move the engine itself suggested; the paper works no
 * figure of its own. The project report first; the DSCR, the CMA, the projections and the eligibility follow as rows.
 *
 * It reads the engine through names that stood before SIM1p too (`projectReport`, `diagnose`, `makeViable`, `scaled`),
 * and every field SIM1p added is optional here, so the same builder makes a kept paper of the engine as it stood then.
 * Pure — no DOM.
 */
import { projectReport, type AboveGap, type Report, type ReportInput, type ReportYear } from '../report';
import * as ENGINE from '../report';
import { diagnose, type RatioCheck } from '../ratios';
import { makeViable, scaled, type Outcome, type Viability } from '../viable';
import { worthOf } from '../worth';
import { PROPRIETOR_TAX } from '../tax';
import REPORT from '../data/report.json';
import { inr, round2 } from '../util';

export type PaperTool = 'report';
/** Who made a figure: the borrower typing it, a slider on the page, a stated assumption, or the engine. */
export type Maker = 'typed' | 'slider' | 'assumption' | 'engine';
/** A fact as the borrower gave it: `forms`, the ways the paper may print it; `kept`, the engine's own reading of it from
 * its answer (the holiday counted in its schedule), when it has one; `said`, the paper names its maker. */
export interface PaperFact { id: string; label: string; typed: string; forms: string[]; maker: Maker; kept?: string; said?: boolean }
export type CostId = 'fixed' | 'variable' | 'depreciation' | 'preliminary' | 'tlInterest' | 'wcInterest';
export const COSTS: CostId[] = ['fixed', 'variable', 'depreciation', 'preliminary', 'tlInterest', 'wcInterest'];
export interface PaperYear {
  fy: string; months: number; sales: number; costs: Record<CostId, number>;
  /** The tax's depreciation, when the engine works it apart from the books' (SIM1p). */
  taxDepreciation?: number;
  /** The new term loan's interest among the year's costs, and its schedule's interest month by month in the year, from
   * the first month it runs: interest follows the balance, not the calendar, so its months are read on the schedule. */
  tlNew?: number; tlByMonth?: number[];
  /** The cash available for debt service, and the working capital at the year's end: the gap (stock and debtors less
   * creditors) and the bank's limit drawn against it (SIM22b). */
  available?: number; wc?: { gap: number; limit: number };
  /** The year's figure for each test read year by year (the DSCR, interest cover, the balance sheet's ratios). */
  tests: Record<string, number | undefined>;
}
/** How a test reads a kind of year: `judged`, counted like any other; `shown`, worked and shown, setting nothing;
 * `both`, met with and without it. `first`: a first year of fewer than 12 months of sales; `last`: the loan's last
 * year of fewer than a year's instalments. */
export type Treatment = 'judged' | 'shown' | 'both';
export interface PaperTest {
  id: string; label: string; at: 'least' | 'most'; level: number; value?: number; fy?: string; meets?: boolean;
  first?: Treatment; last?: Treatment;
}
/** A suggestion: `now`, the figure it starts from; `shown`, the figure the paper shows for the same thing; `asks`, the
 * figure it asks for; `named`, the tests and years the engine says set it (SIM1p); `binds`, the test nearest its level
 * when the suggestion is put back into the tool, with its year; `years`, that test year by year, now and put back. */
export interface PaperMove {
  id: string; label: string; unit?: string; now: number; shown?: number; asks: number;
  /** What the promoters bring beyond today, as the page says it beside a smaller loan. */
  more?: number;
  named?: { test: string; fy?: string }[];
  binds?: { test: string; label: string; fy?: string; level: number; at: 'least' | 'most'; value: number };
  years?: { fy: string; months: number; now?: number; then?: number }[];
}
/** Money falling due before the first sale, from the engine's own schedule month by month: `funded`, carried in the
 * cost of the project (the interest before the first sale). */
export interface PaperDue { month: string; fy: string; what: 'instalment' | 'interest'; amount: number; funded: boolean }
export interface Paper {
  tool: PaperTool; name: string; start?: string; drawn?: string;
  /** `download`: the text is the borrower's own paper; `ours`: `paperText` of a business with no form behind it. */
  from: 'download' | 'ours';
  facts: PaperFact[]; years: PaperYear[]; tests: PaperTest[]; moves: PaperMove[]; dues: PaperDue[];
  /** The project's own flows, as the paper prints them (NPV1, D-POL-17): the margin for working capital in its cost, each
   * year's flow, the value at the end and the net fixed assets in it (SIM22b). */
  worth?: { margin: number; flows: { fy: string; amount: number }[]; end: number; netBlock: number };
  /** The engine's sentence on a limit far above the gap it funds, when it says one (D-POL-50): the paper must
   * print it for the examiner's question 10 to be quiet. */
  aboveGap?: string;
  /** A proprietor's paper (DRAW, D-POL-52), with the drawings a month the engine was given, if any: question 14 asks of
   * one whose drawings were neither typed nor said. */
  proprietor?: { drawingsMonth?: number };
  /** How the years grow, % a year: the price a unit and the fixed costs, when sales are worked from the capacity. */
  growth?: { price: number; fixed: number };
  /** The paper as a reader sees it: the borrower's download with the page's suggestions, or, for a generated business
   * with no form behind it, `paperText` of this paper and the sentences the site would add. */
  text: string;
}

/** Each test's year-by-year field on a report year. */
const FIELD: Record<string, keyof ReportYear> = { interestCover: 'interestCover', dscrLowest: 'dscr', dscrAverage: 'dscr', currentRatio: 'currentRatio', debtEquity: 'debtEquity', tolTnw: 'tolTnw', facr: 'facr' };
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const answered = (r: unknown): boolean => !!r && typeof r === 'object' && !('needs' in r) && !('blocked' in r);

function yearsOf(rep: Report): PaperYear[] {
  return rep.years.map((y) => {
    const t = y as ReportYear & { taxDepreciation?: number; tlInterestNew?: number }, sched = rep.debt.months.filter((m) => m.fy === y.fy).map((m) => m.interest);
    return {
      fy: y.fy, months: y.months, sales: y.sales,
      costs: { fixed: y.fixed, variable: y.variable, depreciation: y.depreciation, preliminary: y.preliminary, tlInterest: y.tlInterest, wcInterest: y.wcInterest },
      ...(typeof t.taxDepreciation === 'number' ? { taxDepreciation: t.taxDepreciation } : {}),
      ...(typeof t.tlInterestNew === 'number' && sched.length ? { tlNew: t.tlInterestNew, tlByMonth: sched } : {}),
      tests: Object.fromEntries(Object.entries(FIELD).filter(([id]) => id !== 'dscrAverage').map(([id, f]) => [id, num(y[f])])),
      ...(num(y.available) !== undefined && num(y.wcLoan) !== undefined ? { available: y.available, wc: { gap: y.stock + y.debtors - y.creditors, limit: y.wcLoan } } : {}),
    };
  });
}

/** The loan's last year, when it holds fewer instalments than a full year's. */
function lastPartYear(rep: Report): string | undefined {
  const by = new Map<string, number>();
  for (const m of rep.debt.months) if (m.instalment) by.set(m.fy, (by.get(m.fy) ?? 0) + 1);
  const fys = [...by.keys()], last = fys[fys.length - 1], most = Math.max(0, ...by.values());
  return last && fys.length > 1 && (by.get(last) ?? 0) < most ? last : undefined;
}

function testsOf(rep: Report, checks: RatioCheck[]): PaperTest[] {
  const partFirst = rep.years[0] && rep.years[0].months < 12, partLast = !!lastPartYear(rep);
  return checks.map((c) => {
    const k = c as RatioCheck & { partFirst?: { fy: string; months: number; value?: number } }, field = FIELD[c.id];
    const value = c.id === 'dscrAverage' ? Math.min(num(rep.average) ?? Infinity, num(c.without?.average) ?? Infinity) : num(c.worst);
    // Every test read year by year names how it reads a part first year: the average DSCR counts it (D-POL-30); the lowest
    // year's DSCR, interest cover and the balance sheet's ratios show it and are judged from the first full year (D-POL-58,
    // D-POL-47, D-POL-49). A test not yet judged at all (a cover waiting for its collateral, a part year not counted) names none.
    const yearly = !!field || c.id === 'securityCover', debt = field === 'dscr';
    const first: Treatment | undefined = !yearly || !partFirst ? undefined : k.partFirst ? 'shown' : c.id === 'dscrAverage' || (!debt && value !== undefined) ? 'judged' : undefined;
    return {
      id: c.id, label: c.label, at: c.at, level: c.level, ...(value !== undefined && Number.isFinite(value) ? { value } : {}), ...(c.fy ? { fy: c.fy } : {}),
      ...(c.meets !== undefined ? { meets: c.meets } : {}),
      ...(first ? { first } : {}),
      ...(debt && partLast ? { last: (c.without ? 'both' : 'judged') as Treatment } : {}),
    };
  });
}

function duesOf(rep: Report): PaperDue[] {
  if (!rep.start) return [];
  const out: PaperDue[] = [];
  for (const m of rep.debt.months) {
    if (m.month >= rep.start) break;
    if (m.instalment) out.push({ month: m.month, fy: m.fy, what: 'instalment', amount: m.paid, funded: false });
    else if (m.interest > 0 && !(m.added && m.added > 0)) out.push({ month: m.month, fy: m.fy, what: 'interest', amount: m.interest, funded: (rep.interestBeforeStart ?? 0) > 0 || (rep.idc?.total ?? 0) > 0 });
  }
  return out;
}

/** The test a suggestion's put-back stands nearest its level, among those it says it mends. */
function bindsAt(back: Report, x: ReportInput, o: Outcome): PaperMove['binds'] {
  const d = diagnose(back, x);
  let best: PaperMove['binds'], gap = Infinity;
  for (const c of d.checks) {
    if (!o.fixes.includes(c.id)) continue;
    const v = c.id === 'dscrAverage' ? Math.min(num(back.average) ?? Infinity, num(c.without?.average) ?? Infinity) : num(c.worst);
    if (v === undefined || !Number.isFinite(v) || c.level === 0) continue;
    const g = Math.abs(v / c.level - 1);
    if (g < gap) { gap = g; best = { test: c.id, label: c.label, ...(c.id === 'dscrAverage' ? {} : c.fy ? { fy: c.fy } : {}), level: c.level, at: c.at, value: v }; }
  }
  return best;
}

function moveOf(id: string, label: string, o: Outcome, now: number, asks: number, shown: number | undefined, back: ReportInput, rep: Report, unit?: string): PaperMove {
  const named = (o as Outcome & { setBy?: { id: string; fy?: string }[] }).setBy;
  const m: PaperMove = { id, label, ...(unit ? { unit } : {}), now, asks, ...(shown !== undefined ? { shown } : {}), ...(named ? { named: named.map((s) => ({ test: s.id, ...(s.fy ? { fy: s.fy } : {}) })) } : {}) };
  const r = projectReport(back);
  if (!answered(r)) return m;
  const b = bindsAt(r as Report, back, o);
  if (!b) return m;
  const field = FIELD[b.test], then = (r as Report).years;
  return { ...m, binds: b, ...(field && b.test !== 'dscrAverage' ? { years: rep.years.map((y, i) => ({ fy: y.fy, months: y.months, now: num(y[field]), then: num(then[i]?.[field]) })) } : {}) };
}

/** Each suggestion the engine makes, with what set it, put back into the tool. */
function movesOf(x: ReportInput, rep: Report, v: Viability): PaperMove[] {
  const out: PaperMove[] = [], s = v.sales;
  if (s && s.tenths > 0) {
    const back = scaled(x, 1 + s.tenths / 1000);
    if (s.price) out.push(moveOf('price', 'the price a unit', s, s.price.now, s.price.needed, x.products?.[0]?.price, back, rep, '₹'));
    else out.push(moveOf('sales', `the sales in ${s.fy}`, s, s.now, s.needed, rep.years.find((y) => y.fy === s.fy)?.sales, back, rep, '₹'));
  }
  // The page says what a smaller loan asks of the promoters (`site/src/report/model.ts`, 'A smaller term loan'): so does the paper.
  if (v.loan) out.push({ ...moveOf('loan', 'the term loan', v.loan, v.loan.now, v.loan.largest, x.loan.amount, { ...x, loan: { ...x.loan, amount: v.loan.largest } }, rep, '₹'), ...(v.loan.more > 0.5 ? { more: v.loan.more } : {}) });
  if (v.moratorium) out.push(moveOf('moratorium', 'the holiday, in months', v.moratorium, v.moratorium.now, v.moratorium.needed, x.loan.moratoriumMonths, { ...x, loan: { ...x.loan, moratoriumMonths: v.moratorium.needed } }, rep));
  if (v.instalments) out.push(moveOf('instalments', 'the instalments', v.instalments, v.instalments.now, v.instalments.needed, x.loan.instalments, { ...x, loan: { ...x.loan, instalments: v.instalments.needed } }, rep));
  return out;
}

/** The engine's own reading of the loan's typed terms, from its schedule month by month. */
function keptOf(rep: Report): Record<string, string> {
  const months = rep.debt.months, first = months.findIndex((m) => !!m.instalment);
  return {
    ...(months[0] ? { drawn: months[0].month } : {}),
    ...(first >= 0 ? { holiday: String(first) } : {}),
    instalments: String(months.filter((m) => !!m.instalment).length),
    ...(rep.start ? { start: rep.start } : {}),
  };
}

export interface PaperOptions { name: string; facts?: PaperFact[]; text?: string; lines?: string[]; deep?: boolean }
/** The project report's paper for one business, or the reason the tool gave for not answering. */
export function reportPaper(x: ReportInput, o: PaperOptions): Paper | { refused: string } {
  const r = projectReport(x);
  if (!answered(r)) return { refused: JSON.stringify((r as { needs?: unknown; blocked?: unknown }).needs ?? (r as { blocked?: unknown }).blocked).slice(0, 200) };
  return paperOf(x, r as Report, o);
}
export function paperOf(x: ReportInput, rep: Report, o: PaperOptions, v0?: Viability): Paper {
  const d = diagnose(rep, x), kept = keptOf(rep);
  const v = v0 ?? (o.deep ? makeViable(x) : undefined);
  const facts = [...(o.facts ?? factsOf(x)), ...assumedOf(x)].map((f) => (kept[f.id] !== undefined ? { ...f, kept: kept[f.id] } : f));
  // Read by name, so the builder still makes a paper of an engine from before D-POL-50.
  const above = (ENGINE as { limitAboveGap?: (r: Report, x: ReportInput) => AboveGap | undefined }).limitAboveGap?.(rep, x);
  const w = x.salesBy === 'expansion' ? undefined : worthOf(rep, x), pf = w && 'project' in w ? w.project.flows : undefined, last = rep.years[rep.years.length - 1];
  const p: Paper = {
    tool: 'report', name: o.name, from: o.text === undefined ? 'ours' : 'download', ...(rep.start ? { start: rep.start } : {}), ...(rep.debt.months[0] ? { drawn: rep.debt.months[0].month } : {}),
    facts, years: yearsOf(rep), tests: testsOf(rep, d.checks), moves: v && answered(v) ? movesOf(x, rep, v as Viability) : [], dues: duesOf(rep), text: '',
    ...(pf && pf.length > 2 && last ? { worth: { margin: rep.marginMoney, flows: pf.slice(1, -1).map((f) => ({ fy: f.fy as string, amount: f.amount })), end: pf[pf.length - 1].amount, netBlock: last.netBlock } } : {}),
    ...(above ? { aboveGap: above.text } : {}),
    ...(x.taxBy === 'proprietor' ? { proprietor: typeof x.drawingsMonth === 'number' ? { drawingsMonth: x.drawingsMonth } : {} } : {}),
    ...((x.salesBy ?? 'drivers') === 'drivers' && num(x.priceGrowthPct) !== undefined && num(x.fixedGrowthPct) !== undefined ? { growth: { price: x.priceGrowthPct as number, fixed: x.fixedGrowthPct as number } } : {}),
  };
  p.text = o.text ?? [paperText(p), ...(o.lines ?? [])].join('\n');
  return p;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** '2028-01' → 'January 2028'. */
export const monthWords = (ym: string) => { const [y, m] = ym.split('-').map(Number); return MONTHS[m - 1] ? `${MONTHS[m - 1]} ${y}` : ym; };
export const rupees = (v: number) => inr(v);

/** The ways a paper prints the number of instalments: bare, or with how the loan is repayable between the two words. */
export const instalmentForms = (n: number | string | undefined): string[] =>
  ['', 'equated monthly ', 'monthly ', 'stepped monthly ', 'quarterly '].map((how) => `${n} ${how}instalments`);

/** A generated business's typed facts, from the inputs the engine was given (no form behind them). */
export function factsOf(x: ReportInput): PaperFact[] {
  const l = x.loan, out: PaperFact[] = [
    { id: 'amount', label: 'The term loan', typed: rupees(l.amount ?? 0), forms: [rupees(l.amount ?? 0)], maker: 'typed' },
    { id: 'rate', label: 'Its rate, % a year', typed: String(l.ratePct), forms: [`${l.ratePct}%`], maker: 'typed' },
    { id: 'holiday', label: 'The holiday, in months', typed: String(l.moratoriumMonths ?? 0), forms: [`${l.moratoriumMonths ?? 0} months`], maker: 'typed' },
    { id: 'instalments', label: 'The instalments', typed: String(l.instalments), forms: instalmentForms(l.instalments), maker: 'typed' },
  ];
  if (l.disbursed) out.push({ id: 'drawn', label: 'First drawn', typed: l.disbursed, forms: [monthWords(l.disbursed)], maker: 'typed' });
  return out;
}

const DRAWINGS = REPORT.assumptions.find((a) => a.id === 'drawings') as { what: string; brief: string; shown: string };
const FLAT = REPORT.assumptions.find((a) => a.id === 'drawingsFlat') as { what: string; brief: string; shown: string; expansion: { shown: string } };
/** A proprietor's drawings as the paper prints them in its basis (DRAW, D-POL-52): what was typed, said as typed. */
export const drawingsWords = (d: number) => (d > 0 ? `₹${rupees(d)} a month, as entered` : 'None, as entered');
/** The choices the engine makes for this business with nothing typed, each with the words a paper must print to say so
 * (question 8): drawings nil, and a proprietor's profit taxed as the only income (D-POL-08, SIM22b (c)). From the engine's
 * own rules, never from the page's list of what it shows. */
export function assumedOf(x: ReportInput): PaperFact[] {
  // A proprietor is asked (DRAW, D-POL-52): the figure typed is a typed fact, and kept flat, a stated assumption; a firm's
  // or a company's owners take nothing out, by assumption. Not typed, there is no fact: question 14 asks.
  const d = x.taxBy === 'proprietor' ? x.drawingsMonth : undefined, out: PaperFact[] = [];
  if (x.taxBy !== 'proprietor') out.push({ id: 'drawings', label: DRAWINGS.what, typed: DRAWINGS.brief, forms: [DRAWINGS.shown], maker: 'assumption' });
  else if (typeof d === 'number' && Number.isFinite(d)) {
    out.push({ id: 'drawings', label: 'The owner’s drawings', typed: d > 0 ? rupees(d) : '0', forms: [drawingsWords(d)], maker: 'typed' });
    if (d > 0) out.push({ id: 'drawingsFlat', label: FLAT.what, typed: FLAT.brief, forms: [x.salesBy === 'expansion' ? FLAT.expansion.shown : FLAT.shown], maker: 'assumption' });
  }
  if (x.taxBy === 'proprietor') out.push({ id: 'otherIncome', label: PROPRIETOR_TAX.what, typed: PROPRIETOR_TAX.brief, forms: [PROPRIETOR_TAX.shown], maker: 'assumption' });
  return out;
}

/** The paper in plain text, for a business with no form behind it: its typed facts, the years, the tests, the
 * suggestions and the money due before the first sale. Every figure is the paper's own. */
export function paperText(p: Paper): string {
  const out: string[] = [`Project report: ${p.name}`, ''];
  const line = (f: PaperFact) => `${f.label}: ${f.forms[0] ?? f.typed}`;
  out.push('Typed', ...p.facts.filter((f) => f.maker !== 'assumption').map(line), '');
  if (p.facts.some((f) => f.maker === 'assumption')) out.push('Assumed', ...p.facts.filter((f) => f.maker === 'assumption').map(line), '');
  if (p.drawn) out.push(`First drawn in ${monthWords(p.drawn)}`);
  if (p.start) out.push(`First sale in ${monthWords(p.start)}`);
  out.push('', ['Year', 'Months of sales', 'Sales', ...COSTS, 'DSCR', 'Interest cover'].join(' | '));
  for (const y of p.years) out.push([y.fy, y.months, rupees(y.sales), ...COSTS.map((c) => rupees(y.costs[c])), y.tests.dscrLowest?.toFixed(2) ?? '', y.tests.interestCover?.toFixed(2) ?? ''].join(' | '));
  out.push('', 'Each test against its benchmark');
  for (const t of p.tests) out.push(`${t.label}${t.fy ? ` (in ${t.fy})` : ''}: ${t.value === undefined ? 'not read' : t.value.toFixed(2)}; benchmark ${t.level.toFixed(2)} or ${t.at === 'least' ? 'more' : 'less'}${t.meets === false ? '; falls short' : ''}`);
  if (p.aboveGap) out.push('', 'Working capital', p.aboveGap);
  out.push(...movesText(p));
  return out.join('\n');
}
/** The suggestions as the page offers them, each with what it says set it: the lines a borrower's download lacks. */
export function movesText(p: Pick<Paper, 'moves' | 'tests'>): string[] {
  if (!p.moves.length) return [];
  return ['', 'What the tool suggests', ...p.moves.map((m) => `${m.label}: ${m.unit ?? ''}${rupeesOr(m.asks)} instead of ${m.unit ?? ''}${rupeesOr(m.now)}${m.more ? `, the promoters bringing ₹${rupeesOr(Math.ceil(m.more - 1e-6))} more` : ''}${m.named?.length ? `, set by ${m.named.map((n) => `${p.tests.find((t) => t.id === n.test)?.label ?? n.test}${n.fy ? ` in ${n.fy}` : ''}`).join(', ')}` : ''}`)];
}
const rupeesOr = (v: number) => (Math.abs(v) >= 1000 ? rupees(v) : String(round2(v)));
