/**
 * The project report's scheme and loan guides and the term loan EMI guide (SEO2b+, rows 1 to 7 of "The cut" in
 * docs/SEO-PLAN.md): one question people search, answered by one fictional case run through the project report's engine
 * (or the repayment schedule's) at build time. No figure is typed here: each is read from the engine's result, printed
 * as the report prints it (engine/cast.ts), and worked again by hand in tests/seo2b-plus.test.ts. The cases are made up
 * (no real firm, no bank, no PAN or GSTIN); their loans are drawn from GUIDE_MONTH so the pages hold still between builds.
 */
import { inputOf, rateText, type ReportState } from '../report/model';
import { CASES, EMI_CASE, BIZ_CASE, WC_CASE } from './report-cases';
import { withOver, reportHref, type CaseId, type BenchId, type Over } from '../report/carry';
import { projectReport, PMEGP, PMFME, MUDRA, type Report } from '../../../engine/report';
import { castReport, castWithTotal } from '../../../engine/cast';
import { loanEmi, pmegpList, LIST_WORDS, breakEven, cgtmseFee, CGTMSE_RULES, type Category, type Area, type Activity } from '../../../engine/guide-schemes';
import { pmfmeBench } from '../../../engine/scheme-bench';
import { inr } from '../../../engine/util';
import { parseAmount } from '../../../engine/parse';
import { GUIDE_MONTH } from './cases';
import { moreGuides } from './more-guides';
import { businessGuides } from './business-guides';
import { ccLimitGuide } from './cc-limit';
import { wcCycleGuide } from './wc-cycle';
import { bsProjectedGuide } from './bs-projected';
import { marginSum } from './Eq';
import { WORKED, WORKED_EMI } from './source-words';

export interface Fact { label: string; value: string }
/** A row of a table. `href`: its first cell links to a page of its own (the dairy on the PMEGP list). `tag`: what a filter
 * bar matches it on. `snap`: a row of a workbench's table; a tap sets the workbench to `set`, and the row whose `key` the
 * workbench names is marked (RuleWorkbench.astro). */
export interface Row { cells: string[]; kind?: 'total' | 'muted' | 'mark'; href?: string; tag?: string; snap?: { key: string; set: Record<string, number | string> } }
export interface Table { caption: string; head: string[]; rows: Row[] }
/**
 * Archetype 2's contract (D-BIZ-80): the rule's own table under the workbench, each row a case the workbench snaps to.
 * RuleWorkbench.astro takes it; ruleBenchProblems says what a bench lacks.
 */
export interface RuleBench { head: string; text: string; table: Table; /** The snap key of the row the page opens on. */ on: string }

/** What is wrong with a bench: no rows, a row with no snap or the wrong count of cells, two rows on one key, or `on` on no row. */
export function ruleBenchProblems(b: RuleBench): string[] {
  const out: string[] = [];
  if (!b.head.trim() || !b.text.trim()) out.push('the table needs its heading and the line under it');
  if (!b.table.rows.length) out.push('the table has no rows');
  const keys = new Set<string>();
  b.table.rows.forEach((r, i) => {
    if (r.cells.length !== b.table.head.length) out.push(`row ${i + 1} has ${r.cells.length} cells for ${b.table.head.length} columns`);
    if (!r.snap) out.push(`row ${i + 1} sets nothing in the workbench`);
    else if (keys.has(r.snap.key)) out.push(`two rows on the key ${r.snap.key}`);
    else keys.add(r.snap.key);
  });
  if (!keys.has(b.on)) out.push(`the page opens on ${b.on}, which no row has`);
  return out;
}
/** An equation in equation form (UX-41): the name, its terms joined by `op`, the result. */
export type EqOp = '+' | '×' | '−' | '÷';
/** One part of an equation: its few words, its figure, and the sign before it when it differs from the equation's. */
export interface Term { label: string; value: string; op?: EqOp }
/** An equation drawn by Eq.tsx: a sum or difference as a ledger, `lower` as the lower of its terms, a product or quotient as one
 * strip. A term may be one string, 'stock ₹31,56,164', split into words and figure there. `as`: a strip's few words under its result. */
export interface Equation { name: string; terms: (string | Term)[]; op: EqOp | 'lower'; result: string; as?: string; /** A strip whose figures are rounded: "≈" stands before its result. */ about?: true }
/** `filter`: chips by `tag` and a search box over the table, live in the browser (the PMEGP list). */
export interface Block { head: string; steps?: import('./walk').Step[]; text?: string[]; list?: string[]; table?: Table; equations?: Equation[]; filter?: { chips: { tag: string; label: string; count: number }[]; also?: string }; /** The page that owns the rest, linked under the block. */ see?: { text: string; href: string } }
export type Calc =
  | { kind: 'pmegp'; cost: number; category: Category; area: Area; activity: Activity }
  | { kind: 'pmfme'; machinery: number; building: number }
  | { kind: 'mudra'; termLoan: number; limit: number }
  | { kind: 'emi'; amount: number; ratePct: number; years: number; start: string }
  | { kind: 'breakeven'; sales: number; variablePct: number; fixed: number; price: number; unit: string; many: string; /** Depreciation and the write-off, inside `fixed`: the workbench splits them out for the cash break-even. */ nonCash?: number }
  | { kind: 'wc'; sales: number; stock: number; debtors: number; creditors: number; own: number }
  | { kind: 'cycle'; sales: number; costPct: number; stockDays: number; debtorDays: number; creditorDays: number; growthPct: number; limit: number; oldDebtors: number }
  | { kind: 'cclimit'; sales: number; nwc: number; currentAssets: number; otherCl: number }
  | { kind: 'projbs'; growthPct: number }
  | { kind: 'cgtmse'; cover: number; concessions: boolean[]; /** The case's loan, for the fee over its years: the working-capital limit inside the cover, the rate, the years of EMIs, the months before the first and the month drawn. */ limit: number; ratePct: number; years: number; holidayMonths: number; disbursed: string }
  | { kind: 'prepay'; amount: number; ratePct: number; years: number; start: string; at: number; lump: number }
  | { kind: 'ways'; amount: number; ratePct: number; years: number; start: string; flatPct: number }
  | { kind: 'elig-salary'; gross: number; deductions: number; age: number; retireAge: number; running: number; ratePct: number; value: number; marginPct: number; today: string }
  | { kind: 'elig-lap'; profit: number; depreciation: number; tax: number; age: number; running: number; ratePct: number; years: number; value: number; marginPct: number; today: string }
  | { kind: 'sqft'; city: string; area: number; floors: number; level: 1 | 2 | 3 | 4 | 5 };
export interface Guide {
  /** The path under the hub, without slashes at the ends: 'pmegp', 'pmegp/list', 'term-loan-emi'. */
  slug: string;
  hub: 'report' | 'schedule' | 'cma' | 'eligibility' | 'estimate' | 'projections';
  /** A path of its own outside the hub's, for a question big enough to stand alone (break-even at /break-even/). */
  at?: string;
  /** The question as people search it: the page's h1 and its breadcrumb. */
  question: string; title: string; description: string; lead: string;
  /** The scheme in one line, before the case: who may apply and how much, for a search of the scheme's name. */
  scheme?: string;
  /** What is not settled about the scheme, said plainly before the figures (the ODOP1 note, 14-12-2026). */
  notes: string[];
  who: { name: string; line: string }; facts: Fact[]; answer: Fact[];
  blocks: Block[];
  calc: Calc;
  /** A Compact Rule Workbench page (RuleWorkbench.astro): the calculator at the top, opened on the case, and under it a
   * table whose rows set it. Its figures replace the answer's tiles; no calculator at the foot. */
  bench?: RuleBench;
  /** A scheme page whose workbench runs the project report on its case (SchemeBench.tsx, WB2), and whose button opens the
   * report on it with the reader's figures (site/src/report/carry.ts). */
  carry?: BenchId;
  /** The source and date of the rules the page uses (`data-source`). */
  source: string;
  /** The primary source on its own site, linked under the source line (review UX-65: we cite what we read). */
  cite?: { text: string; href: string };
  own: { text: string; href: string; cta: string };
}

export const HUB = {
  report: { name: 'Project report', path: '/project-report/' },
  schedule: { name: 'Loan repayment schedule', path: '/repayment-schedule/' },
  cma: { name: 'CMA data', path: '/cma/' },
  eligibility: { name: 'Loan eligibility', path: '/eligibility/' },
  estimate: { name: 'Construction estimate', path: '/estimate/' },
  projections: { name: 'Projections', path: '/projections/' },
} as const;
export const pathOf = (g: Guide) => g.at ?? `${HUB[g.hub].path}${g.slug}/`;

const rs = (n: number) => `₹${inr(n)}`;
const paisa = (n: number) => `₹${inr(n, 2)}`;
const ratio = (n?: number) => (n === undefined ? 'Not counted' : n.toFixed(2));
const pct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
const dmy = (iso: string) => iso.split('-').reverse().join('-');
export { CASES, EMI_CASE, BIZ_CASE, WC_CASE };
const monthName = (ym: string) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };

/** A scheme page's bench table (WB2): each row the page's case with a few answers changed, worked by the engine at build
 * time, the same answers its tap sets in the workbench. */
function schemeBench(id: BenchId, b: { head: string; text: string; caption: string; cols: string[]; on: string; rows: { key: string; set: Over; cells: (exact: Report, printed: Report) => string[] }[] }): RuleBench {
  return { head: b.head, text: b.text, on: b.on, table: { caption: b.caption, head: b.cols, rows: b.rows.map((w) => {
    const { exact, printed } = caseReport(withOver(CASES[id], w.set));
    return { cells: w.cells(exact, printed), snap: { key: w.key, set: w.set as Record<string, string> } };
  }) } };
}
const CARRY_CTA = 'Prepare the full report with these figures';
const carried = (id: CaseId, text: string) => ({ text, href: reportHref(id, ''), cta: CARRY_CTA });

/** The case's report, exact (for the ratios and the checks) and as printed (for every rupee figure). */
export function caseReport(s: ReportState): { exact: Report; printed: Report } {
  const r = projectReport(inputOf(s));
  if (!('years' in r)) throw new Error(`A guide's case did not make a report: ${JSON.stringify(r)}`);
  return { exact: r, printed: castReport(r) };
}

const yearsTable = (exact: Report, printed: Report, caption: string): Table => ({
  caption,
  head: ['Year', 'Sales', 'Profit after tax', 'Cash available', 'Debt service', 'DSCR'],
  rows: printed.years.map((y, k) => ({
    cells: [y.fy, rs(y.sales), rs(y.pat), rs(y.available), rs(y.service), ratio(exact.years[k].dscr)],
    ...(exact.lowest && y.fy === exact.lowest.fy ? { kind: 'mark' as const } : {}),
  })),
});
const costTable = (printed: Report, caption: string): Table => ({
  caption,
  head: ['Head', 'Amount'],
  rows: [...printed.cost.map((c) => ({ cells: [c.label, rs(c.amount)] })), { cells: ['Project cost', rs(printed.projectCost)], kind: 'total' as const }],
});
const financeRows = (printed: Report, grant: string): Row[] => {
  const f = printed.finance;
  return [
    { cells: [grant.startsWith('PMEGP') ? 'Own contribution' : 'Margin money', rs(f.promoter)] },
    ...(f.subsidy ? [{ cells: [grant, rs(f.subsidy)] }] : []),
    { cells: [f.subsidy ? 'Term loan after subsidy' : 'Term loan', rs(f.termLoan)] },
    ...(f.wcLoan ? [{ cells: ['Working-capital loan', rs(f.wcLoan)] }] : []),   // a composite scheme's alone (PR-01)
    ...(f.unsecured ? [{ cells: ['Unsecured loans', rs(f.unsecured)] }] : []),
    { cells: ['Total', rs(f.total)], kind: 'total' as const },
  ];
};
const lowestFact = (r: Report): Fact => ({ label: `Lowest DSCR${r.lowest ? `, ${r.lowest.fy}` : ''}`, value: ratio(r.lowest?.dscr) });
const termsFacts = (s: ReportState, exact: Report): Fact[] => [
  { label: 'Term loan applied for', value: rs(exact.loanTerms.amount as number + (exact.scheme?.subsidy ?? 0)) },
  { label: 'Rate', value: `${rateText(s)}% a year` },
  { label: 'Repayment', value: `${exact.loanTerms.instalments} monthly instalments, after a ${exact.loanTerms.moratoriumMonths}-month moratorium` },
];
const PLURAL: Record<string, string> = { piece: 'pieces', order: 'orders', box: 'boxes', kg: 'kg' };
/** What the case sells, and its costs, as the borrower typed them, printed in full. */
const productFacts = (s: ReportState): Fact[] => [
  ...s.products.flatMap((p) => [
    { label: `${p.name} a month, at full output`, value: `${p.units} ${PLURAL[p.unit ?? ''] ?? p.unit}` },
    { label: `Price per ${p.unit}`, value: `₹${p.price}` },
  ]),
  { label: 'Variable costs', value: `${s.variablePct}% of sales` },
  { label: 'Fixed costs a month', value: rs(parseAmount(s.fixedMonth ?? '') ?? 0) },
];
const reportSource = (who: string) => `${who}${who.endsWith('s') ? '’' : '’s'} loan is disbursed in ${monthName(GUIDE_MONTH)}. ${WORKED}`;

function pmegpGuide(): Guide {
  const s = CASES.pmegp, { exact, printed } = caseReport(s), sc = exact.scheme!;
  const parts = [exact.cost.find((c) => c.id === 'building')!.amount, exact.cost.find((c) => c.id === 'machinery')!.amount, exact.cost.find((c) => c.id === 'wc')!.amount];
  const cast = castWithTotal(parts), f = printed.finance;
  const rates = PMEGP.subsidyPct;
  return {
    slug: 'pmegp', hub: 'report',
    question: 'PMEGP project report: subsidy, own contribution and bank loan',
    title: 'PMEGP scheme: subsidy, own contribution and loan calculator',
    description: 'Work out the PMEGP subsidy, own contribution, bank loan and EMI for a manufacturing or service unit, by category and area, with the rules for a second loan.',
    scheme: `The Prime Minister’s Employment Generation Programme pays a new unit a margin money subsidy of ${pct(rates.general.urban)} to ${pct(rates.special.rural)} of its project cost, on a project cost of up to ${rs(PMEGP.ceiling.manufacturing)} in manufacturing or ${rs(PMEGP.ceiling.service)} in a service. The owner contributes at least ${pct(PMEGP.ownPct.special)} in a special category or ${pct(PMEGP.ownPct.general)} otherwise, and a bank finances the rest.`,
    lead: `A woman’s plate unit in a village applies for a loan of ${rs(sc.sanctioned)}. PMEGP pays ${rs(sc.subsidy)} of it as margin money subsidy, so the unit repays ${rs(f.termLoan)}.`,
    notes: ['Checked in late December 2026: the KVIC portal showed new PMEGP applications paused until the scheme is extended and revised guidelines are issued. Look at pmegp.msme.gov.in, the PMEGP 2.0 portal launched in June 2026, and kviconline.gov.in before you count on the subsidy. The figures here follow the 2021-22 to 2025-26 guidelines and may change.'],
    who: { name: 'Meena Leaf Plates', line: 'A new proprietorship pressing areca leaves into plates; special category (a woman), rural area, manufacturing.' },
    facts: [
      { label: 'Plant and machinery', value: rs(s.cost.machinery ? exact.cost.find((c) => c.id === 'machinery')!.amount : 0) },
      { label: 'Building', value: rs(exact.cost.find((c) => c.id === 'building')!.amount) },
      ...productFacts(s),
      ...termsFacts(s, exact),
    ],
    answer: [
      { label: 'Margin money', value: rs(sc.subsidy) },
      { label: 'Eligible project cost', value: rs(cast.total) },
      { label: 'Loan after subsidy', value: rs(f.termLoan) },
      { label: 'Own contribution', value: `${rs(f.promoter)} (${pct(f.promoterPct)})` },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'The margin money', equations: [
        { name: 'Eligible project cost', op: '+', terms: [`building ${rs(cast.parts[0])}`, `machinery ${rs(cast.parts[1])}`, `working capital in full ${rs(cast.parts[2])}`], result: rs(cast.total) },
        marginSum(sc),
        { name: 'Loan after subsidy', op: '−', terms: [`loan sanctioned ${rs(sc.sanctioned)}`, `margin money ${rs(sc.subsidy)}`], result: rs(f.termLoan) },
      ], text: [
        'The eligible project cost leaves out land and includes the working capital. The bank holds the margin money as a deposit for three years; the deposit earns no interest, and no interest is charged on that part of the loan. Once the unit is verified, the deposit is adjusted against the loan. The report charges interest and repayment only on the balance.',
      ] },
      { head: 'PMEGP’s rates', table: { caption: 'Margin money as a share of the project cost', head: ['Applicant', 'Urban area', 'Rural area'], rows: [
        { cells: ['General category', pct(rates.general.urban), pct(rates.general.rural)] },
        { cells: ['Special category (women, SC, ST, OBC, minorities and others)', pct(rates.special.urban), pct(rates.special.rural)], kind: 'mark' },
      ] }, text: [`The rate applies to a project cost of up to ${rs(PMEGP.ceiling.manufacturing)} for manufacturing and ${rs(PMEGP.ceiling.service)} for a service; the own contribution is ${pct(PMEGP.ownPct.general)} of the cost, or ${pct(PMEGP.ownPct.special)} in a special category.`] },
      { head: 'Cost and finance', table: { caption: 'The project’s cost and means of finance', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, 'PMEGP margin money')] } },
      { head: 'Sales, profit and DSCR by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year'), text: [
        exact.lowest?.fy === exact.years[0].fy
          ? `Capacity use is lowest in the first year, ${exact.lowest.fy}, so the DSCR is lowest then. The bank checks this year as well as the average.`
          : `The DSCR is lowest in ${exact.lowest?.fy ?? 'not set'}; the bank checks it alongside the average.`,
      ] },
      { head: 'The conditions the bank checks', list: PMEGP.conditions.filter((c) => !('when' in c)).map((c) => c.text) },
    ],
    calc: { kind: 'pmegp', cost: sc.cost, category: 'special', area: 'rural', activity: 'manufacturing' },
    carry: 'pmegp',
    bench: schemeBench('pmegp', { head: 'Applicant category and area', on: 'special-rural', caption: 'Meena Leaf Plates under each of PMEGP’s four rates',
      text: `The same unit and loan under each of PMEGP’s four rates. The margin money changes with the rate, and so do the loan after subsidy and the lowest DSCR. Tap a row to try it above.`,
      cols: ['Applicant category and area', 'Rate', 'Minimum own contribution', 'Margin money', 'Lowest DSCR'],
      rows: ([['special', 'rural', 'Special category, rural'], ['special', 'urban', 'Special category, urban'], ['general', 'rural', 'General, rural'], ['general', 'urban', 'General, urban']] as const).map(([c, a, label]) => ({
        key: `${c}-${a}`, set: { category: c, area: a },
        cells: (e, p) => [label, pct(e.scheme!.ratePct), pct(e.scheme!.ownMinPct), rs(p.finance.subsidy), ratio(e.lowest?.dscr)],
      })) }),
    source: reportSource('Meena Leaf Plates'),
    own: carried('pmegp', 'Your own unit in place of Meena Leaf Plates: the project report calculates the margin money, the loan and the DSCR, ready for the bank.'),
  };
}

/** The list's chips: a few words each, the counts beside them; the table says the whole word on each row. */
const CHIP = { yes: 'Allowed', condition: 'With a condition', ask: 'Ask the office', no: 'Not allowed' } as const;
/** A business on the PMEGP list that has a worked page of its own. */
const OWN_PAGE: Record<string, string> = { 'dairy-farm': '/project-report/dairy-farm/', 'poultry-layer': '/project-report/poultry-farm/', 'poultry-broiler': '/project-report/poultry-farm/', restaurant: '/project-report/restaurant/', 'small-hotel': '/project-report/hotel/' };

function pmegpListGuide(): Guide {
  const l = pmegpList(), w = LIST_WORDS;
  const ceil = (n?: number) => (n === undefined ? 'Ask' : rs(n));
  return {
    slug: 'pmegp/list', hub: 'report',
    question: 'PMEGP project list: which businesses fit',
    title: 'PMEGP project list: businesses allowed, with conditions or not',
    description: `${l.rows.length} common businesses, each checked against PMEGP’s guidelines: allowed, allowed with a condition, to be confirmed with the office, or on the negative list.`,
    lead: `${l.count.yes} of the ${l.rows.length} businesses below are allowed under PMEGP as they stand, ${l.count.condition} are allowed with a condition, ${l.count.ask} need the office’s confirmation and ${l.count.no} are on the negative list.`,
    notes: ['New PMEGP applications are on hold until the scheme is renewed with revised guidelines (the PMEGP portal, October 2026); this list follows the 2023 guidelines, which may change.'],
    who: { name: 'The scheme’s limits', line: `Read from the PMEGP guidelines, paragraph by paragraph, on ${dmy(l.date)}.` },
    facts: [
      { label: 'Businesses checked', value: String(l.rows.length) },
      { label: 'Fixed capital per worker, plains', value: rs(l.perWorker.plains) },
      { label: 'Fixed capital per worker, hills', value: rs(l.perWorker.hills) },
      { label: 'Maximum project cost, manufacturing', value: rs(PMEGP.ceiling.manufacturing) },
      { label: 'Maximum project cost, service or trading', value: rs(PMEGP.ceiling.service) },
    ],
    // The counts show once, on the chips above the list.
    answer: [],
    blocks: [
      { head: 'The list', filter: { chips: (Object.keys(w.fits) as (keyof typeof w.fits)[]).map((f) => ({ tag: f, label: CHIP[f], count: l.count[f] })), also: `Fixed capital ${rs(l.perWorker.plains)} per worker, plains` },
        table: { caption: 'PMEGP eligibility of each business', head: ['Business', 'Sector', 'PMEGP', 'Maximum project cost', 'Paragraph'], rows: l.rows.map((r) => ({
        cells: [r.name, w.kinds[r.kind], w.fits[r.fit], ceil(r.ceiling), r.para], tag: r.fit, ...(OWN_PAGE[r.id] ? { href: OWN_PAGE[r.id] } : {}), ...(r.fit === 'no' ? { kind: 'muted' as const } : {}),
      })) } },
      { head: 'The reasons', list: l.rows.filter((r) => r.fit !== 'yes').map((r) => `${r.name}: ${r.why}`) },
      { head: 'A limit on every unit', text: [l.perWorker.text, 'A sector marked not set is one the guidelines do not classify: the bank or the KVIC office decides whether it is manufacturing or service, and so which ceiling applies.'] },
    ],
    calc: { kind: 'pmegp', cost: 1000000, category: 'general', area: 'urban', activity: 'service' },
    source: `The list follows the PMEGP guidelines as revised on ${dmy('2023-12-07')}: para 4.1 (trading and transport), para 9 (fixed capital per worker) and para 30 (the negative list), read ${dmy(l.date)}. Each business’s own figures will be added in a later update.`,
    own: { text: 'If your business is on the list, the project report calculates its PMEGP margin money, the loan and the DSCR from your own figures.', href: '/project-report/', cta: 'Open the project report' },
  };
}

function mudraGuide(): Guide {
  const s = CASES.mudra, { exact, printed } = caseReport(s), m = exact.mudra!, f = printed.finance;
  const term = exact.loanTerms.amount as number, limit = printed.wcLimit;
  return {
    slug: 'mudra', hub: 'report',
    question: 'Mudra loan project report: levels, EMI and guarantee fee',
    title: 'Pradhan Mantri Mudra Yojana: loan limits, EMI and fee',
    description: 'Shishu, Kishor, Tarun and Tarun Plus limits, with a calculator for the EMI, the 0.75% guarantee fee and the cash cover left after household drawings.',
    scheme: `Pradhan Mantri Mudra Yojana is a loan, not a subsidy: up to ${rs(MUDRA.mostInAll)} to a micro business, its term loan and limit together, with no collateral, at the lender’s own rate. Its levels go up to ${MUDRA.levels.map((v) => `${rs(v.upTo)} (${v.label})`).join(', ')}.`,
    lead: `A tailoring shop applies for a term loan of ${rs(term)} and a working-capital limit of ${rs(limit)}. Together they come to ${rs(m.total)}, which falls in Mudra’s ${m.level.label} level.`,
    notes: [],
    who: { name: 'Sana Tailoring', line: 'A proprietor’s new tailoring and alterations shop, with machines and fittings.' },
    facts: [
      { label: 'Machines', value: rs(exact.cost.find((c) => c.id === 'machinery')!.amount) },
      { label: 'Furniture and fittings', value: rs(exact.cost.find((c) => c.id === 'furniture')!.amount) },
      ...productFacts(s),
      ...termsFacts(s, exact),
    ],
    answer: [
      { label: 'Mudra level', value: m.level.label },
      { label: 'Term loan and limit', value: rs(m.total) },
      { label: 'Margin money', value: `${rs(f.promoter)} (${pct(f.promoterPct)})` },
      { label: 'First instalment', value: rs(printed.firstInstalment) },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'The four levels', table: { caption: 'Mudra’s levels by the loan, term loan and limit together', head: ['Level', 'Up to', 'This shop'], rows: MUDRA.levels.map((v) => ({
        cells: [v.label, rs(v.upTo), v.id === m.level.id ? rs(m.total) : ''], ...(v.id === m.level.id ? { kind: 'mark' as const } : {}),
      })) }, equations: [
        { name: 'Mudra loan', op: '+', terms: [`term loan ${rs(term)}`, `working-capital limit ${rs(limit)}`], result: rs(m.total) },
      ], text: [`Tarun Plus is open only to a borrower who has repaid a Tarun loan. A Mudra loan needs no collateral up to ${rs(m.collateralFreeUpTo)}: a government guarantee covers it, and its fee is a cost in the report.`] },
      { head: 'Cost and finance', table: { caption: 'The shop’s cost and means of finance', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, '')] } },
      { head: 'Sales, profit and DSCR by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year') },
      { head: 'Applying', text: [`Banks, small finance banks, NBFCs and microfinance lenders give Mudra loans; the application can start on ${m.apply.label}. The lender checks the same report: the project cost, the means of finance, and whether the shop’s cash covers its instalments.`] },
    ],
    calc: { kind: 'mudra', termLoan: term, limit },
    carry: 'mudra',
    bench: schemeBench('mudra', { head: 'A shop at each level', on: 'tarun', caption: 'Sana Tailoring’s sales with a smaller or larger loan, at each Mudra level',
      text: `Smaller or larger machines and loans, one shop at each level. Tarun is Sana’s own case; Tarun Plus is open only after a Tarun loan is repaid. Each keeps Sana’s sales and costs. Tap a row to try it above.`,
      cols: ['Level', 'Term loan', 'Limit', 'Total loans', 'Margin money'],
      rows: ([['shishu', '60,000', '40,000', '10,000', 'no'], ['kishor', '3,00,000', '3,00,000', '1,00,000', 'no'], ['tarun', s.cost.machinery, s.loan.amount, '', 'no'], ['tarunPlus', '16,00,000', '14,00,000', '3,00,000', 'yes']] as const).map(([key, machinery, loan, limit, tarun]) => ({
        key, set: { machinery, loan, limit, tarun },
        cells: (e, p) => [e.mudra!.level.label, rs(e.loanTerms.amount as number), rs(p.wcLimit), rs(e.mudra!.total), `${rs(p.finance.promoter)} (${pct(p.finance.promoterPct)})`],
      })) }),
    source: `${reportSource('Sana Tailoring')} Mudra’s levels: MUDRA’s offerings page, read ${dmy(MUDRA.date)}.`,
    own: carried('mudra', 'Your own shop in place of Sana Tailoring: the project report finds the Mudra level from your loan and limit and prepares the full report.'),
  };
}

function msmeGuide(): Guide {
  const s = CASES.msme, { exact, printed } = caseReport(s), f = printed.finance;
  const ownCast = castWithTotal([f.promoter]);
  return {
    slug: 'msme-loan', hub: 'report',
    question: 'Project report for a bank loan: MSME loan routes compared',
    title: 'Project report for bank loan: MSME routes, EMI and documents',
    description: 'Compare Mudra, collateral-free, CGTMSE, PMEGP and secured MSME loans by project size, with the EMI, the own margin and the documents a bank asks for.',
    lead: `A partnership firm needs ${rs(printed.projectCost)} for a box plant. The bank lends ${rs(f.termLoan)}; the partners bring in the rest as margin money, ${pct(f.promoterPct)} of the cost.`,
    notes: [],
    who: { name: 'Shree Box Works', line: 'A partnership firm’s new plant making corrugated boxes, on a plain term loan with no scheme.' },
    facts: [
      { label: 'Plant and machinery', value: rs(exact.cost.find((c) => c.id === 'machinery')!.amount) },
      { label: 'Building', value: rs(exact.cost.find((c) => c.id === 'building')!.amount) },
      { label: 'Furniture and fittings', value: rs(exact.cost.find((c) => c.id === 'furniture')!.amount) },
      ...productFacts(s),
      ...termsFacts(s, exact),
    ],
    answer: [
      { label: 'Project cost', value: rs(printed.projectCost) },
      { label: 'Term loan', value: rs(f.termLoan) },
      { label: 'Partners’ margin money', value: rs(ownCast.total) },
      { label: 'Monthly instalment', value: rs(printed.firstInstalment) },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'Cost and finance', table: { caption: 'The plant’s cost and means of finance', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, '')] }, equations: [
        { name: 'Margin money', op: '÷', terms: [rs(f.promoter), rs(f.total)], result: pct(f.promoterPct) },
      ], text: ['Cost of project includes interest until sales start and the margin for stock and debtors.'] },
      { head: 'Sales, profit and DSCR by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year'), text: ['A lender looks first at the year with the lowest DSCR, because an average can hide it.'] },
      { head: 'The sections a bank expects', list: [
        'The promoters and the business, in a few lines.',
        'The cost of the project by head, and the means of finance.',
        'Sales and costs year by year, from capacity and price.',
        'Profit and loss, balance sheet and cash flow for each year of the loan.',
        'The DSCR, the break-even and the repayment schedule.',
      ] },
    ],
    carry: 'msme',
    bench: schemeBench('msme', { head: 'A smaller or larger loan', on: '30,00,000', caption: 'Shree Box Works with each term loan',
      text: `The same plant with the bank lending more or less of its cost. The partners bring in what the bank does not lend. A larger loan raises the instalment, and its interest before sales adds a little to the cost. Tap a row to try it above.`,
      cols: ['Term loan', 'Margin money', 'Monthly instalment', 'Lowest DSCR'],
      rows: ['20,00,000', '25,00,000', '30,00,000', '35,00,000', '40,00,000'].map((loan) => ({
        key: loan, set: { loan },
        cells: (e, p) => [rs(p.finance.termLoan), `${rs(p.finance.promoter)} (${pct(p.finance.promoterPct)})`, rs(p.firstInstalment), ratio(e.lowest?.dscr)],
      })) }),
    calc: { kind: 'emi', amount: f.termLoan, ratePct: Number(s.loan.ratePct), years: (exact.loanTerms.instalments as number) / 12, start: exact.loanTerms.disbursed as string },
    source: `${reportSource('Shree Box Works')} Tax is at a partnership firm’s rates under the Income-tax Act.`,
    own: carried('msme', 'Your own business in place of Shree Box Works: a few figures give the cost, the loan, the DSCR and the full report for the bank.'),
  };
}

function pmfmeGuide(): Guide {
  const s = CASES.pmfme, { exact, printed } = caseReport(s), sc = exact.scheme!, civil = sc.civil!, f = printed.finance;
  const worked = (sc.ratePct / 100) * sc.base;
  // The page prints whole rupees, in its summary and in the grant's working alike: the two parts of the eligible cost are
  // cast to the rupee so the sum adds up as printed, and the grant before the cap is shown to the rupee beside its cap.
  const cost = castWithTotal([civil.machinery, civil.allowed]);
  // The calculator above the case lends on the eligible cost; the case applies for a loan on the whole of it (UX-106).
  const onEligible = pmfmeBench(sc.base, 'unit', Number(s.loan.ratePct), (exact.loanTerms.instalments as number) / 12)?.loan;
  if (!onEligible) throw new Error('the PMFME case has no loan on its eligible cost');
  return {
    slug: 'pmfme', hub: 'report',
    question: 'PMFME project report, worked on one unit',
    title: 'PMFME subsidy calculator: 35% grant, loan and EMI',
    description: 'PMFME subsidy calculator for a food unit or a group: the 35% grant and its ₹10 lakh cap, your 10% contribution, the bank loan and the EMI, with the eligibility rules.',
    lead: `A mango pulp unit spends ${rs(civil.machinery)} on machines and ${rs(civil.building)} on its building. Of this, ${rs(cost.total)} is PMFME’s eligible project cost, and the grant is capped at ${rs(sc.ceiling)}.`,
    notes: [
      PMFME.notice,
    ],
    who: { name: 'Asha Fruit Products', line: `A proprietor’s new unit pulping mangoes for juice makers. It applies for a term loan of ${rs(parseAmount(s.loan.amount)!)} on the full ${rs(civil.machinery + civil.building)} of machinery and building. PMFME counts a building only up to ${PMFME.civilMaxPct}% of the eligible cost, which makes that cost ${rs(cost.total)}. The PMFME-eligible loan is ${100 - PMFME.ownPct}% of it, ${rs(Math.round(onEligible))}.` },
    facts: [
      { label: 'Plant and machinery', value: rs(civil.machinery) },
      { label: 'Building', value: rs(civil.building) },
      ...productFacts(s),
      ...termsFacts(s, exact),
    ],
    answer: [
      { label: 'PMFME grant', value: rs(sc.subsidy) },
      { label: 'Eligible project cost', value: rs(cost.total) },
      { label: 'Eligible building cost', value: rs(cost.parts[1]) },
      { label: 'Loan after subsidy', value: rs(f.termLoan) },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'The grant', equations: [
        { name: 'Eligible building cost, at most', op: '×', terms: [`machinery ${rs(cost.parts[0])}`, `${PMFME.civilMaxPct} ÷ ${100 - PMFME.civilMaxPct}`], result: rs(cost.parts[1]) },
        { name: 'Eligible project cost', op: '+', terms: [`machinery ${rs(cost.parts[0])}`, `eligible building cost ${rs(cost.parts[1])}`], result: rs(cost.total) },
        { name: 'Grant before the cap', op: '×', terms: [pct(sc.ratePct), rs(cost.total)], result: rs(Math.round(worked)) },
        { name: 'Grant', op: 'lower', terms: [{ label: 'Grant before the cap', value: rs(Math.round(worked)) }, { label: 'Cap', value: rs(sc.ceiling) }], result: rs(sc.subsidy) },
      ], text: [
        `PMFME’s grant is on the machinery and the building that houses it, with the building limited to ${PMFME.civilMaxPct}% of the eligible project cost; land, furniture and working capital are excluded. The grant stays with the bank for ${PMFME.lockInYears} years and is then adjusted against the loan, so the report repays the loan net of the grant.`,
      ] },
      { head: 'Cost and finance', table: { caption: 'The unit’s cost and means of finance', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, 'PMFME grant')] } },
      { head: 'Sales, profit and DSCR by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year') },
      { head: 'The conditions', list: PMFME.conditions.map((c) => c.text) },
    ],
    calc: { kind: 'pmfme', machinery: civil.machinery, building: civil.building },
    carry: 'pmfme',
    bench: schemeBench('pmfme', { head: 'Where the cap starts', on: '24,00,000', caption: 'Asha Fruit Products with each amount of machinery',
      text: `The same ${rs(civil.building)} building with more or less machinery. The eligible building cost rises with the machinery, and the grant is capped at ${rs(sc.ceiling)}. Tap a row to try it above.`,
      cols: ['Machinery', 'Eligible building cost', 'Grant before the cap', 'Grant', 'Loan after subsidy'],
      rows: ([['8,00,000', '16,00,000'], ['12,00,000', '20,00,000'], ['18,00,000', '26,00,000'], [s.cost.machinery, s.loan.amount], ['30,00,000', '38,00,000']] as const).map(([machinery, loan]) => ({
        key: inr(parseAmount(machinery)!), set: { machinery, loan },
        cells: (e, p) => [rs(e.scheme!.civil!.machinery), rs(Math.round(e.scheme!.civil!.allowed)), rs(Math.round(e.scheme!.worked!)), rs(p.finance.subsidy), rs(p.finance.termLoan)],
      })) }),
    source: reportSource('Asha Fruit Products'),
    own: carried('pmfme', 'Your own food unit in place of Asha Fruit Products: the project report calculates the PMFME grant from your machinery and building, then the loan and the DSCR.'),
  };
}

function odopGuide(): Guide {
  const s = CASES.odop, { exact, printed } = caseReport(s), sc = exact.scheme!, civil = sc.civil!, f = printed.finance;
  return {
    slug: 'odop', hub: 'report',
    question: 'ODOP project report, worked on one unit',
    title: 'ODOP project report: a district’s product under PMFME',
    description: 'A One District One Product project report for a small raisin unit: the PMFME grant for its district’s product, the loan after subsidy and the DSCR year by year.',
    lead: `A new raisin unit makes its district’s ODOP product. PMFME’s grant of ${rs(sc.subsidy)} is ${pct(sc.ratePct)} of its ${rs(sc.base)} of machinery and building, so it repays ${rs(f.termLoan)}.`,
    notes: [
      'PMFME, the scheme that funds ODOP units, is open to 31-03-2027, or until its next scheme is approved if that comes first (the Ministry of Food Processing Industries’ O.M. of 30-09-2026).',
      'Each district’s ODOP product is from the ministry’s list of 713 districts, which the project report picks by state and district or by product. This case names no real district.',
    ],
    who: { name: 'Gita Raisins', line: 'A proprietor’s new unit drying grapes into raisins, the ODOP product of the district she entered.' },
    facts: [
      { label: 'Plant and machinery', value: rs(civil.machinery) },
      { label: 'Building', value: rs(civil.building) },
      ...productFacts(s),
      ...termsFacts(s, exact),
    ],
    answer: [
      { label: 'PMFME grant', value: rs(sc.subsidy) },
      { label: 'Eligible project cost', value: rs(sc.base) },
      { label: 'Loan after subsidy', value: rs(f.termLoan) },
      { label: 'Margin money', value: `${rs(f.promoter)} (${pct(f.promoterPct)})` },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'One District One Product', text: [PMFME.odop.what, PMFME.odop.newUnits] },
      { head: 'The grant', equations: [
        { name: 'Eligible project cost', op: '+', terms: [`machinery ${rs(civil.machinery)}`, `building ${rs(civil.allowed)}`], result: rs(sc.base) },
        { name: 'Grant', op: '×', terms: [pct(sc.ratePct), rs(sc.base)], result: rs(sc.subsidy) },
      ], text: [`The building here is within the ${PMFME.civilMaxPct}% PMFME allows, so all of it is eligible, and the grant is below the ${rs(sc.ceiling)} cap.`] },
      { head: 'Cost and finance', table: { caption: 'The raisin unit’s cost and means of finance', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, 'PMFME grant')] } },
      { head: 'Sales, profit and DSCR by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year') },
    ],
    calc: { kind: 'pmfme', machinery: civil.machinery, building: civil.building },
    carry: 'odop',
    bench: schemeBench('odop', { head: 'A bigger building', on: '2,00,000', caption: 'Gita Raisins with each size of building',
      text: `The same ${rs(civil.machinery)} of machinery and loan with a smaller or larger drying shed. PMFME allows the building only up to ${PMFME.civilMaxPct}% of the eligible project cost; beyond that, a costlier building adds nothing to the grant. Tap a row to try it above.`,
      cols: ['Building', 'Eligible building cost', 'Eligible project cost', 'Grant', 'Lowest DSCR'],
      rows: ['1,00,000', '2,00,000', '4,00,000', '6,00,000', '8,00,000'].map((building) => ({
        key: building, set: { building },
        cells: (e, p) => [rs(e.scheme!.civil!.building), rs(Math.round(e.scheme!.civil!.allowed)), rs(Math.round(e.scheme!.base)), rs(p.finance.subsidy), ratio(e.lowest?.dscr)],
      })) }),
    source: `${reportSource('Gita Raisins')} ODOP under PMFME: the guidelines, para 2.5, and the FAQ of 09-09-2025, read ${dmy(PMFME.odop.read)}.`,
    own: carried('odop', 'Your own district’s product in place of Gita Raisins: enter the district and its product, and the project report calculates the grant, the loan and the DSCR.'),
  };
}

function emiGuide(): Guide {
  const c = EMI_CASE, e = loanEmi(c.amount, c.ratePct, c.years, c.start);
  if (!e) throw new Error('The EMI guide’s case did not schedule');
  const tenures = [5, 7, 10].map((y) => ({ y, e: loanEmi(c.amount, c.ratePct, y, c.start)! }));
  const first = e.years[0], last = e.years[e.years.length - 1];
  return {
    slug: 'term-loan-emi', hub: 'schedule',
    question: 'Loan repayment schedule for a term loan with a moratorium',
    title: 'Term loan repayment schedule: EMI, moratorium and interest',
    description: 'See how a 0 to 24 month moratorium changes a term loan’s EMI, total interest and DSCR, with the yearly split of principal and interest.',
    lead: `A ${rs(c.amount)} term loan at ${c.ratePct}% over ${c.years} years costs ${rs(e.emi)} a month. Over the loan the business pays ${rs(e.interest)} in interest.`,
    notes: [],
    who: { name: 'Kaveri Engineering', line: 'A machine shop buying a CNC lathe on a term loan, with the first EMI due at the end of the month of disbursement.' },
    facts: [
      { label: 'Loan', value: rs(c.amount) },
      { label: 'Rate', value: `${c.ratePct}% a year, monthly rest` },
      { label: 'Tenure', value: `${c.years} years, ${e.months} instalments` },
      { label: 'Disbursed', value: monthName(c.start) },
      { label: 'Last instalment', value: rs(e.years.length ? last.paid - (last.instalments - 1) * e.emi : 0) },
    ],
    answer: [
      { label: 'EMI', value: rs(e.emi) },
      { label: 'Interest over the loan', value: rs(e.interest) },
      { label: 'Total paid', value: rs(e.paid) },
      { label: `Interest in ${first.year}`, value: rs(first.interest) },
      { label: `Balance after ${first.year}`, value: rs(first.closing) },
    ],
    blocks: [
      { head: 'The EMI', equations: [
        { name: 'EMI', op: '÷', terms: [`P × r × (1 + r)ⁿ`, `((1 + r)ⁿ − 1)`], result: rs(e.emi) },
      ], text: [`Here P is the loan, ${rs(c.amount)}; r is the monthly rate, ${c.ratePct}% ÷ 12; and n is the number of instalments, ${e.months}. The EMI here is rounded up to the next rupee, so the last instalment is a little smaller.`] },
      { head: 'Year by year', table: { caption: 'Interest, principal and balance each financial year', head: ['Year', 'Instalments', 'Interest', 'Principal', 'Closing balance'], rows: e.years.map((y) => ({
        cells: [y.year, String(y.instalments), rs(y.interest), rs(y.principal), rs(y.closing)],
      })) }, text: ['Early instalments are mostly interest; by the last years they are mostly principal. A first year of a few months pays less of both.'] },
      { head: 'EMI and interest by tenure', table: { caption: 'The same loan over other tenures', head: ['Tenure (years)', 'EMI', 'Interest over the loan'], rows: tenures.map((t) => ({
        cells: [String(t.y), rs(t.e.emi), rs(t.e.interest)], ...(t.y === c.years ? { kind: 'mark' as const } : {}),
      })) } },
    ],
    calc: { kind: 'emi', amount: c.amount, ratePct: c.ratePct, years: c.years, start: c.start },
    source: `Kaveri Engineering’s loan is disbursed in ${monthName(c.start)}. ${WORKED_EMI}`,
    own: { text: 'Your own loan in place of Kaveri Engineering’s: a moratorium, a step-up, a rate change or a prepayment, month by month, with a schedule for the bank.', href: '/repayment-schedule/', cta: 'Open the repayment schedule' },
  };
}

/** The first year of twelve months' sales: break-even is read on a whole year, never the part year the sales begin in. */
const fullYear = (r: Report) => { const k = r.years.findIndex((y) => y.months === 12); if (k < 0) throw new Error('A guide’s case has no full year'); return k; };

function breakEvenGuide(): Guide {
  const s = CASES.breakEven, { exact, printed } = caseReport(s), k = fullYear(exact), y = exact.years[k], p = printed.years[k];
  const product = s.products[0], price = Number(product.price), unit = product.unit ?? 'unit', many = PLURAL[unit] ?? unit;
  const be = breakEven({ sales: y.sales, contribution: y.contribution, fixed: y.fixedAll, cashFixed: y.fixedAll - y.depreciation - y.preliminary, price });
  if (!be || be.units === undefined || Math.abs(be.bepSales - (y.bepSales as number)) > 1e-6) throw new Error('The break-even guide’s two workings disagree');
  // The page prints whole rupees, so its break-even is worked on the parts cast to the rupee: each equation then adds up as printed, and the calculator, fed the same whole rupees, gives the same answer.
  const whole = (x: Report['years'][number]) => {
    const parts = castWithTotal([x.fixed, x.depreciation, x.preliminary, x.tlInterest + x.wcInterest + x.guaranteeFee]), paper = castWithTotal([x.depreciation, x.preliminary]);
    return { parts, paper, be: breakEven({ sales: Math.round(x.sales), contribution: Math.round(x.contribution), fixed: parts.total, cashFixed: parts.total - paper.total, price }) };
  };
  const { parts, paper, be: shown } = whole(y);
  if (!shown || shown.units === undefined || Math.abs(shown.bepSales - be.bepSales) > 2) throw new Error('The break-even guide’s whole rupees drift from the engine’s');
  const sold = y.sales / price / 12, beMonth = shown.units / 12, full = parseAmount(product.units) ?? 0;
  const amount = (n: number) => `${inr(Math.round(n))} ${many}`;
  // The workbench's table: the same year at five variable-cost shares, two points either side of the case's.
  const sales = Math.round(y.sales), cashFixed = parts.total - paper.total, vp = Number(s.variablePct);
  const shares = [vp - 4, vp - 2, vp, vp + 2, vp + 4].map((v) => ({ v, b: breakEven({ sales, contribution: (sales * (100 - v)) / 100, fixed: parts.total, cashFixed, price }) }));
  return {
    slug: 'break-even', at: '/break-even/', hub: 'report',
    question: 'Break-even point, worked on one snack unit',
    title: 'Break-even point calculator: sales, units and the margin of safety',
    description: 'The break-even point for a namkeen unit: the contribution, the fixed costs with interest and depreciation, the sales and kilos to break even, and the cash break-even.',
    lead: `A namkeen unit breaks even at ${rs(shown.bepSales)} of sales in its first full year, ${pct(shown.bepPct)} of the ${rs(p.sales)} it expects to sell. That is ${amount(beMonth)} a month against the ${amount(sold)} it sells.`,
    notes: [],
    who: { name: 'Patil Namkeen', line: 'A proprietor’s new unit frying and packing namkeen, on a term loan with no scheme.' },
    facts: [
      { label: 'Plant and machinery', value: rs(exact.cost.find((c) => c.id === 'machinery')!.amount) },
      { label: 'Building', value: rs(exact.cost.find((c) => c.id === 'building')!.amount) },
      ...productFacts(s),
      ...termsFacts(s, exact),
    ],
    answer: [
      { label: `Break-even sales, ${y.fy}`, value: rs(shown.bepSales) },
      { label: 'Share of the year’s sales', value: pct(shown.bepPct) },
      { label: 'Monthly sales needed', value: amount(beMonth) },
      { label: 'Margin of safety', value: `${rs(shown.safety)} (${pct(shown.safetyPct)})` },
      { label: 'Cash break-even', value: pct(shown.cashBepPct) },
    ],
    blocks: [
      { head: 'Calculation', equations: [
        { name: 'Contribution', op: '−', terms: [`sales ${rs(p.sales)}`, `variable costs ${rs(p.variable)}`], result: rs(p.contribution) },
        { name: 'Contribution margin ratio', op: '÷', terms: [rs(p.contribution), rs(p.sales)], result: pct(shown.pvPct) },
        { name: 'Fixed costs', op: '+', terms: [`rent, wages and other overheads ${rs(parts.parts[0])}`, `depreciation ${rs(parts.parts[1])}`, ...(parts.parts[2] ? [`preliminary write-off ${rs(parts.parts[2])}`] : []), `interest ${rs(parts.parts[3])}`], result: rs(parts.total) },
        { name: 'Break-even sales', op: '÷', terms: [`fixed costs ${rs(parts.total)}`, `contribution margin ratio ${pct(shown.pvPct)}`], result: rs(shown.bepSales) },
        { name: `${product.name} to sell`, op: '÷', terms: [rs(shown.bepSales), `₹${product.price} a ${unit}`], result: `${amount(shown.units)} a year` },
        { name: 'Margin of safety', op: '−', terms: [`sales ${rs(p.sales)}`, `break-even ${rs(shown.bepSales)}`], result: rs(shown.safety) },
      ], text: [
        `Every rupee of namkeen sold leaves ${pct(shown.pvPct)} after the oil, gram flour and packing it uses. That share pays the fixed costs, which stay the same whatever is sold, interest and depreciation among them; sales above the break-even are profit. The unit can make ${amount(full)} a month at full output, so it breaks even at ${pct((beMonth / full) * 100)} of its capacity.`,
      ] },
      { head: 'The cash break-even', equations: [
        { name: 'Fixed costs paid in cash', op: '−', terms: [`fixed costs ${rs(parts.total)}`, `${paper.parts[1] ? 'depreciation and write-off' : 'depreciation'} ${rs(paper.total)}`], result: rs(parts.total - paper.total) },
        { name: 'Cash break-even sales', op: '÷', terms: [rs(parts.total - paper.total), `contribution margin ratio ${pct(shown.pvPct)}`], result: rs(shown.cashBepSales) },
      ], text: [`${paper.parts[1] ? 'Depreciation and the preliminary write-off are non-cash costs. Leave them out' : 'Depreciation is a non-cash cost. Leave it out'} and the unit covers every cost it pays out at ${pct(shown.cashBepPct)} of its sales: below that it has to borrow to pay its bills.`] },
      { head: 'Year by year', table: { caption: 'Break-even sales and their share of sales each year', head: ['Year', 'Sales', 'Fixed costs', 'Break-even sales', 'Break-even', 'Cash break-even'], rows: exact.years.map((x, i) => {
        const w = whole(x), b = w.be;
        return { cells: [x.fy, rs(x.sales), rs(w.parts.total), b ? rs(b.bepSales) : 'Not set', b ? pct(b.bepPct) : 'Not set', b ? pct(b.cashBepPct) : 'Not set'], ...(i === k ? { kind: 'mark' as const } : {}) };
      }) }, text: ['The share falls as sales climb to full output while the fixed costs hardly change, and falls a little more each year as the loan’s interest shrinks with its balance.'] },
    ],
    calc: { kind: 'breakeven', sales, variablePct: vp, fixed: parts.total, price, unit, many, nonCash: paper.total },
    bench: { head: 'Break-even as the variable cost changes', on: String(vp), text: `The same year, ${y.fy}, with the oil, flour and packing taking a little more or less of each rupee of sales. Tap a row to try it above.`, table: {
      caption: 'Break-even at five shares of variable cost', head: ['Variable cost (% of sales)', 'Contribution margin', 'Break-even sales', 'Share of sales', 'Margin of safety'],
      rows: shares.map(({ v, b }) => ({
        cells: [String(v), pct(100 - v), b ? rs(b.bepSales) : 'Not set', b ? pct(b.bepPct) : 'Not set', b ? pct(b.safetyPct) : 'Not set'],
        snap: { key: String(v), set: { sales, variablePct: v, cash: cashFixed, nonCash: paper.total, price } },
      })),
    } },
    source: `${reportSource('Patil Namkeen')} Break-even sales are fixed costs ÷ contribution margin ratio, as in the project report.`,
    own: { text: 'Your own unit in place of Patil Namkeen: the project report calculates the break-even each year alongside the profit, the cash flow and the DSCR.', href: '/project-report/', cta: 'Open the project report' },
  };
}

function bizEmiGuide(): Guide {
  const c = BIZ_CASE, e = loanEmi(c.amount, c.ratePct, c.years, c.start);
  if (!e) throw new Error('The business loan EMI guide’s case did not schedule');
  const grid = c.tenures.map((t) => ({ t, row: c.rates.map((r) => loanEmi(c.amount, r, t, c.start)!) }));
  const share = (e.interest / c.amount) * 100, first = e.years[0];
  const lower = loanEmi(c.amount, c.ratePct - 2, c.years, c.start)!;
  return {
    slug: 'business-loan-emi', hub: 'schedule',
    question: 'Business loan EMI, worked on one ₹10 lakh loan',
    title: 'Business loan EMI calculator: EMI, APR and total interest',
    description: 'Business loan EMI calculator: enter the amount, rate, tenure and processing fee to see the EMI, total interest, the APR and a yearly repayment schedule.',
    lead: `${rs(c.amount)} borrowed by a shop at ${c.ratePct}% over ${c.years} years costs ${rs(e.emi)} a month, and ${rs(e.interest)} in interest by the last instalment: ${pct(share)} on top of the loan.`,
    notes: [],
    who: { name: 'Noor Fabrics', line: 'A cloth shop borrowing to stock up before the wedding season, repaid in equal monthly instalments.' },
    facts: [
      { label: 'Loan', value: rs(c.amount) },
      { label: 'Rate', value: `${c.ratePct}% a year, on the reducing balance` },
      { label: 'Tenure', value: `${c.years} years, ${e.months} instalments` },
      { label: 'Disbursed', value: monthName(c.start) },
      { label: `Instalments in ${first.year}`, value: String(first.instalments) },
    ],
    answer: [
      { label: 'EMI', value: rs(e.emi) },
      { label: 'Interest over the loan', value: rs(e.interest) },
      { label: 'Total paid', value: rs(e.paid) },
      { label: 'Interest on each rupee borrowed', value: paisa(e.interest / c.amount) },
      { label: `EMI at ${c.ratePct - 2}% instead`, value: rs(lower.emi) },
    ],
    blocks: [
      { head: 'What the loan costs', equations: [
        { name: 'Interest', op: '−', terms: [`total paid ${rs(e.paid)}`, `borrowed ${rs(c.amount)}`], result: rs(e.interest) },
        { name: 'Interest on each rupee', op: '÷', terms: [rs(e.interest), rs(c.amount)], result: paisa(e.interest / c.amount) },
      ], text: [`Interest is charged each month on the outstanding balance, so ${c.ratePct}% over ${c.years} years adds ${pct(share)}, not ${c.ratePct * c.years}%. The EMI here is rounded up to the next rupee, and the last instalment takes only what is left.`] },
      { head: 'The EMI at other rates and tenures', table: { caption: `EMI on ${rs(c.amount)} by rate and tenure`, head: ['Tenure (years)', ...c.rates.map((r) => `${r}%`)], rows: grid.map(({ t, row }) => ({
        cells: [String(t), ...row.map((x) => rs(x.emi))], ...(t === c.years ? { kind: 'mark' as const } : {}),
      })) }, text: [`Read a lender’s quote against the row of its tenure. Two points less on the rate saves ${rs(e.emi - lower.emi)} a month here; a longer tenure lowers the EMI further but adds interest, as the comparison above shows.`] },
      { head: 'Interest over the loan', table: { caption: `Interest paid on ${rs(c.amount)} by rate and tenure`, head: ['Tenure (years)', ...c.rates.map((r) => `${r}%`)], rows: grid.map(({ t, row }) => ({
        cells: [String(t), ...row.map((x) => rs(x.interest))], ...(t === c.years ? { kind: 'mark' as const } : {}),
      })) } },
      { head: 'Each year of the loan', table: { caption: 'Instalments, interest, principal and the balance each financial year', head: ['Year', 'Instalments', 'Interest', 'Principal', 'Closing balance'], rows: e.years.map((x) => ({
        cells: [x.year, String(x.instalments), rs(x.interest), rs(x.principal), rs(x.closing)],
      })) }, see: { text: 'A term loan’s EMI and interest with a moratorium', href: '/repayment-schedule/term-loan-emi/' } },
    ],
    calc: { kind: 'emi', amount: c.amount, ratePct: c.ratePct, years: c.years, start: c.start },
    source: `Noor Fabrics’ loan is disbursed in ${monthName(c.start)}; the rates are a range to compare quotes against, not any lender’s. ${WORKED_EMI}`,
    own: { text: 'Your own loan in place of Noor Fabrics’: a moratorium, a step-up, a rate change or a part payment, month by month, with a schedule for the lender.', href: '/repayment-schedule/', cta: 'Open the repayment schedule' },
  };
}

function cgtmseGuide(): Guide {
  const s = CASES.cgtmse, { exact, printed } = caseReport(s), g = exact.guarantee!, G = CGTMSE_RULES;
  const ticks = s.concessions ?? [], count = ticks.filter(Boolean).length, fee = cgtmseFee(g.cover, count);
  if (!fee || Math.abs(fee.ratePct - g.ratePct) > 1e-9) throw new Error('The CGTMSE guide’s two rates disagree');
  const last = G.slabs[G.slabs.length - 1], term = exact.loanTerms.amount as number;
  const cover = castWithTotal([term, exact.wcLimit]), fees = castWithTotal(g.years.map((y) => y.total));
  const k = fullYear(exact), fy = exact.years[k].fy, firstFull = g.years.find((y) => y.fy === fy)!;
  const rate = (n: number) => `${n.toFixed(2)}%`;
  return {
    slug: 'cgtmse', hub: 'report',
    question: 'CGTMSE loan: guarantee cover, yearly fee and real cost',
    title: 'CGTMSE scheme: guarantee cover, fee and ₹10 crore limit',
    description: 'CGTMSE cover from 75% to 90% and the yearly fee by loan slab, with a calculator for the fee, the EMI and the yearly cost of a loan up to ₹10 crore.',
    scheme: `CGTMSE guarantees a bank’s loans to a micro or small enterprise, up to ${rs(last.upTo)} at a commercial bank, so the bank can lend without collateral or with less. The enterprise pays a fee of ${rate(G.slabs[0].ratePct)} to ${rate(last.ratePct)} a year by loan size. The fee is ${G.concessionPct}% less for a woman or Agniveer; for an SC, ST or transgender owner or a person with a disability; and for a ZED-certified business or one in an aspirational district. In the North-East, Jammu and Kashmir or Ladakh it is ${G.concessionPct}% less on loans up to ₹50 lakh.`,
    lead: `A woman’s printing unit borrows ${rs(cover.total)} without collateral. CGTMSE charges ${rate(g.ratePct)} a year: ${rs(firstFull.total)} in its first full year and ${rs(fees.total)} over the loan.`,
    notes: [],
    who: { name: 'Kiran Packaging', line: 'A woman proprietor’s new unit printing pouches for snack makers, with no property to offer the bank.' },
    facts: [
      { label: 'Plant and machinery', value: rs(exact.cost.find((c) => c.id === 'machinery')!.amount) },
      { label: 'Building', value: rs(exact.cost.find((c) => c.id === 'building')!.amount) },
      ...productFacts(s),
      ...termsFacts(s, exact),
      { label: 'Working-capital limit', value: rs(cover.parts[1]) },
    ],
    answer: [
      { label: 'Fee a year', value: rate(g.ratePct) },
      { label: 'Total loans covered', value: rs(cover.total) },
      { label: `Fee in ${fy}`, value: rs(firstFull.total) },
      { label: 'Fee over the loan', value: rs(fees.total) },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'Kiran Packaging’s fee', equations: [
        { name: 'Cover', op: '+', terms: [`term loan ${rs(cover.parts[0])}`, `working-capital limit ${rs(cover.parts[1])}`], result: rs(cover.total) },
        { name: 'Fee a year', op: '×', terms: [`slab ${rate(fee.standard)}`, `${100 - G.concessionPct * count}% for ${count === 1 ? 'one group' : `${count} groups`}`], result: rate(fee.ratePct) },
      ] },
      { head: 'Fee concessions', list: G.groups.map((x) => `${x}: ${G.concessionPct}% off`), text: [`A unit that qualifies for all three pays ${100 - G.concessionPct * G.groups.length}% of the slab rate. Kiran Packaging gets one, as its promoter is a woman.`, `CGTMSE also adjusts what it charges each bank by that bank’s own claims record: ${G.bankLessPct}% less, or up to ${G.bankMorePct}% more. The figures on this page leave that adjustment out.`] },
      { head: 'The fee each year', table: { caption: 'The guarantee fee each financial year', head: ['Year', 'Term loan', 'Limit', 'Fee'], rows: [
        ...g.years.map((x, i) => { const lim = Math.round(x.total - x.termLoan); return { cells: [x.fy, rs(fees.parts[i] - lim), rs(lim), rs(fees.parts[i])], ...(x.fy === fy ? { kind: 'mark' as const } : {}) }; }),
        { cells: ['Over the loan', '', '', rs(fees.total)], kind: 'total' as const },
      ] }, text: ['In the first twelve months, the fee is on the whole amount guaranteed. After that, each year’s fee is on two amounts: the term loan outstanding on the previous 31 December, and the full working-capital limit. The project report counts it as a cost each year.'] },
      { head: 'Sales, profit and DSCR by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year, the fee among the costs') },
    ],
    calc: { kind: 'cgtmse', cover: g.cover, concessions: [...ticks], limit: exact.wcLimit, ratePct: Number(exact.loanTerms.ratePct), years: Number(exact.loanTerms.instalments) / 12, holidayMonths: Number(exact.loanTerms.moratoriumMonths), disbursed: String(exact.loanTerms.disbursed) },
    bench: { head: 'The fee’s slabs', on: String(fee.slab.upTo), text: `The slab is set by the total loans covered; the rate after each ${G.concessionPct}% off is rounded to two decimals. Tap a slab to try a loan at its top.`, table: { caption: 'CGTMSE’s fee a year by the cover', head: ['Cover up to', 'Fee a year', 'Kiran Packaging'], rows: G.slabs.map((sl) => ({
      cells: [rs(sl.upTo), rate(sl.ratePct), sl === fee.slab ? rs(cover.total) : ''], snap: { key: String(sl.upTo), set: { cover: sl.upTo } },
    })) } },
    source: `${reportSource('Kiran Packaging')} CGTMSE’s fee: its Fee Structure page and the scheme (CGS-I) as updated on ${dmy('2026-04-01')}, read ${dmy(G.read)}.`,
    own: { text: 'Your own unit in place of Kiran Packaging: select CGTMSE in the project report and it calculates the fee each year, its slab and its effect on the DSCR.', href: '/project-report/', cta: 'Open the project report' },
  };
}

let memo: Guide[] | undefined;
/** Every guide, in the cut's order: SEO2b's, then SEO2c's (more-guides.ts). */
export const reportGuides = (): Guide[] => (memo ??= [breakEvenGuide(), bizEmiGuide(), wcCycleGuide(), ccLimitGuide(), bsProjectedGuide(), cgtmseGuide(), emiGuide(), pmegpGuide(), pmegpListGuide(), mudraGuide(), msmeGuide(), pmfmeGuide(), odopGuide(), ...moreGuides(), ...businessGuides()]);
export const guidesUnder = (hub: Guide['hub']) => reportGuides().filter((g) => g.hub === hub);
