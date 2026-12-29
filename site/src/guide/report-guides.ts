/**
 * The project report's scheme and loan guides and the term loan EMI guide (SEO2b+, rows 1 to 7 of "The cut" in
 * docs/SEO-PLAN.md): one question people search, answered by one fictional case run through the project report's engine
 * (or the repayment schedule's) at build time. No figure is typed here: each is read from the engine's result, printed
 * as the report prints it (engine/cast.ts), and worked again by hand in tests/seo2b-plus.test.ts. The cases are made up
 * (no real firm, no bank, no PAN or GSTIN); their loans are drawn from GUIDE_MONTH so the pages hold still between builds.
 */
import { theOf } from './walk';
import { inputOf, rateText, type ReportState } from '../report/model';
import { CASES, EMI_CASE, BIZ_CASE, WC_CASE } from './report-cases';
import { withOver, reportHref, type CaseId, type BenchId, type Over } from '../report/carry';
import { projectReport, PMEGP, PMFME, MUDRA, type Report } from '../../../engine/report';
import { snack } from './break-case';
import { castReport, castWithTotal } from '../../../engine/cast';
import { loanEmi, pmegpList, LIST_WORDS, cgtmseFee, CGTMSE_RULES, type Category, type Area, type Activity } from '../../../engine/guide-schemes';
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
  | { kind: 'elig-salary'; net: number; co: number; running: number; ratePct: number; years: number; value: number }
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
  { label: 'Rate', value: `${rateText(s)}% p.a.` },
  { label: 'Repayment', value: `${exact.loanTerms.instalments} monthly instalments, after a ${exact.loanTerms.moratoriumMonths}-month moratorium` },
];
const PLURAL: Record<string, string> = { piece: 'pieces', order: 'orders', box: 'boxes', kg: 'kg' };
/** What the case sells, and its costs, as the borrower typed them, printed in full. */
const productFacts = (s: ReportState): Fact[] => [
  ...s.products.flatMap((p) => [
    { label: `${p.name} per month, at full output`, value: `${p.units} ${PLURAL[p.unit ?? ''] ?? p.unit}` },
    { label: `Price per ${p.unit}`, value: `₹${p.price}` },
  ]),
  { label: 'Variable costs', value: `${s.variablePct}% of sales` },
  { label: 'Monthly fixed costs', value: rs(parseAmount(s.fixedMonth ?? '') ?? 0) },
];
const reportSource = (who: string) => `${theOf(who)}’s loan is disbursed in ${monthName(GUIDE_MONTH)}. ${WORKED}`;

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
    who: { name: 'a leaf-plate unit', line: 'A new proprietorship pressing areca leaves into plates; special category (a woman), rural area, manufacturing.' },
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
    bench: schemeBench('pmegp', { head: 'Applicant category and area', on: 'special-rural', caption: 'A leaf-plate unit under each of PMEGP’s four rates',
      text: `The same unit and loan under each of PMEGP’s four rates. The margin money changes with the rate, and so do the loan after subsidy and the lowest DSCR. Tap a row to try it above.`,
      cols: ['Applicant category and area', 'Rate', 'Minimum own contribution', 'Margin money', 'Lowest DSCR'],
      rows: ([['special', 'rural', 'Special category, rural'], ['special', 'urban', 'Special category, urban'], ['general', 'rural', 'General, rural'], ['general', 'urban', 'General, urban']] as const).map(([c, a, label]) => ({
        key: `${c}-${a}`, set: { category: c, area: a },
        cells: (e, p) => [label, pct(e.scheme!.ratePct), pct(e.scheme!.ownMinPct), rs(p.finance.subsidy), ratio(e.lowest?.dscr)],
      })) }),
    source: reportSource('a leaf-plate unit'),
    own: carried('pmegp', 'Replace the example with your own unit: the project report calculates the margin money, the loan and the DSCR, ready for the bank.'),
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
    lead: `PMEGP funds a new manufacturing or service unit unless its activity is on the scheme’s negative list. Trading may be allowed only in some regions or for certain shops. Of ${l.rows.length} common businesses checked against the guidelines, ${l.count.yes} are allowed as they stand and ${l.count.no} are on the negative list. Another ${l.count.condition} are allowed with a condition, and ${l.count.ask} need the PMEGP office to confirm, as the guidelines do not settle them. Check the activity first, because a bank cannot sanction a unit the scheme excludes.`,
    notes: ['New PMEGP applications are on hold until the scheme is renewed with revised guidelines (the PMEGP portal, October 2026); this list follows the 2023 guidelines, which may change.'],
    who: { name: 'The scheme’s limits', line: `Read from the PMEGP guidelines, paragraph by paragraph, on ${dmy(l.date)}.` },
    facts: [
      { label: 'Businesses checked', value: String(l.rows.length) },
      { label: 'Fixed capital per worker, plains', value: rs(l.perWorker.plains) },
      { label: 'Fixed capital per worker, hills', value: rs(l.perWorker.hills) },
      { label: 'Maximum project cost, manufacturing', value: rs(PMEGP.ceiling.manufacturing) },
      { label: 'Maximum project cost, business or service', value: rs(PMEGP.ceiling.service) },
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
    who: { name: 'a tailoring shop', line: 'A new proprietorship for stitching and alterations, with machines and fittings.' },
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
    bench: schemeBench('mudra', { head: 'A shop at each level', on: 'tarun', caption: 'A tailoring shop’s sales with a smaller or larger loan, at each Mudra level',
      text: `The same tailoring shop with smaller or larger machines and loans, one at each Mudra level. Sales and costs stay the same. The figures on this page are for Tarun; Tarun Plus is open only after a Tarun loan is repaid. Tap a row to try it above.`,
      cols: ['Level', 'Term loan', 'Limit', 'Total loans', 'Margin money'],
      rows: ([['shishu', '60,000', '40,000', '10,000', 'no'], ['kishor', '3,00,000', '3,00,000', '1,00,000', 'no'], ['tarun', s.cost.machinery, s.loan.amount, '', 'no'], ['tarunPlus', '16,00,000', '14,00,000', '3,00,000', 'yes']] as const).map(([key, machinery, loan, limit, tarun]) => ({
        key, set: { machinery, loan, limit, tarun },
        cells: (e, p) => [e.mudra!.level.label, rs(e.loanTerms.amount as number), rs(p.wcLimit), rs(e.mudra!.total), `${rs(p.finance.promoter)} (${pct(p.finance.promoterPct)})`],
      })) }),
    source: `${reportSource('a tailoring shop')} Mudra’s levels: MUDRA’s offerings page, read ${dmy(MUDRA.date)}.`,
    own: carried('mudra', 'Replace the example with your own shop: the project report finds the Mudra level from your loan and limit and prepares the full report.'),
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
    who: { name: 'a corrugated box unit', line: 'A partnership firm’s new plant, on a plain term loan with no scheme.' },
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
    bench: schemeBench('msme', { head: 'A smaller or larger loan', on: '30,00,000', caption: 'A corrugated box unit with each term loan',
      text: `The same plant with the bank lending more or less of its cost. The partners bring in what the bank does not lend. A larger loan raises the instalment, and its interest before sales adds a little to the cost. Tap a row to try it above.`,
      cols: ['Term loan', 'Margin money', 'Monthly instalment', 'Lowest DSCR'],
      rows: ['20,00,000', '25,00,000', '30,00,000', '35,00,000', '40,00,000'].map((loan) => ({
        key: loan, set: { loan },
        cells: (e, p) => [rs(p.finance.termLoan), `${rs(p.finance.promoter)} (${pct(p.finance.promoterPct)})`, rs(p.firstInstalment), ratio(e.lowest?.dscr)],
      })) }),
    calc: { kind: 'emi', amount: f.termLoan, ratePct: Number(s.loan.ratePct), years: (exact.loanTerms.instalments as number) / 12, start: exact.loanTerms.disbursed as string },
    source: `${reportSource('a corrugated box unit')} Tax is at a partnership firm’s rates under the Income-tax Act.`,
    own: carried('msme', 'Replace the example with your own business: a few figures give the cost, the loan, the DSCR and the full report for the bank.'),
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
    who: { name: 'a mango-pulp unit', line: `A proprietor’s new unit making pulp for juice makers. It applies for a term loan of ${rs(parseAmount(s.loan.amount)!)} on the full ${rs(civil.machinery + civil.building)} of machinery and building. PMFME counts a building only up to ${PMFME.civilMaxPct}% of the eligible cost, which makes that cost ${rs(cost.total)}. The PMFME-eligible loan is ${100 - PMFME.ownPct}% of it, ${rs(Math.round(onEligible))}.` },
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
      { head: 'The grant', steps: [
        { say: `PMFME’s grant counts two costs only: machinery and technical civil work, which is the building that houses the machinery. Land, furniture and working capital are left out. This unit spends ${rs(civil.machinery)} on machinery and ${rs(civil.building)} on its building.` },
        { say: `The building counts only up to ${PMFME.civilMaxPct}% of the eligible project cost, so machinery makes up at least ${100 - PMFME.civilMaxPct}%. For every ₹${100 - PMFME.civilMaxPct} of machinery, PMFME counts up to ₹${PMFME.civilMaxPct} of building.`,
          eq: { name: 'Eligible building cost, at most', op: '×', terms: [`machinery ${rs(cost.parts[0])}`, `${PMFME.civilMaxPct} ÷ ${100 - PMFME.civilMaxPct}`], result: rs(cost.parts[1]) } },
        { say: `The remaining ${rs(civil.building - cost.parts[1])} of building cost earns no grant. The machinery and the eligible part of the building make the eligible project cost.`,
          eq: { name: 'Eligible project cost', op: '+', terms: [`machinery ${rs(cost.parts[0])}`, `eligible building cost ${rs(cost.parts[1])}`], result: rs(cost.total) } },
        { say: `The grant is ${pct(sc.ratePct)} of this cost: each ₹1 lakh of eligible cost brings ${rs(sc.ratePct * 1000)} of grant.`,
          eq: { name: 'Grant before the cap', op: '×', terms: [pct(sc.ratePct), rs(cost.total)], result: rs(Math.round(worked)) } },
        { say: `One unit can get ${rs(sc.ceiling)} at most, so the grant is the lower of this cap and the figure just worked out.`,
          eq: { name: 'Grant', op: 'lower', terms: [{ label: 'Grant before the cap', value: rs(Math.round(worked)) }, { label: 'Cap', value: rs(sc.ceiling) }], result: rs(sc.subsidy) } },
        { say: `The bank holds this grant for ${PMFME.lockInYears} years and charges no interest on an equal amount of the loan. It then sets the grant off against the loan. So the report calculates the EMI on the loan less the grant.` },
      ] },
      { head: 'Cost and finance', table: { caption: 'The unit’s cost and means of finance', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, 'PMFME grant')] } },
      { head: 'Sales, profit and DSCR by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year') },
      { head: 'The conditions', list: PMFME.conditions.map((c) => c.text) },
    ],
    calc: { kind: 'pmfme', machinery: civil.machinery, building: civil.building },
    carry: 'pmfme',
    bench: schemeBench('pmfme', { head: 'Where the cap starts', on: '24,00,000', caption: 'A mango-pulp unit with each amount of machinery',
      text: `The same ${rs(civil.building)} building with more or less machinery. The eligible building cost rises with the machinery, and the grant is capped at ${rs(sc.ceiling)}. Tap a row to try it above.`,
      cols: ['Machinery', 'Eligible building cost', 'Grant before the cap', 'Grant', 'Loan after subsidy'],
      rows: ([['8,00,000', '16,00,000'], ['12,00,000', '20,00,000'], ['18,00,000', '26,00,000'], [s.cost.machinery, s.loan.amount], ['30,00,000', '38,00,000']] as const).map(([machinery, loan]) => ({
        key: inr(parseAmount(machinery)!), set: { machinery, loan },
        cells: (e, p) => [rs(e.scheme!.civil!.machinery), rs(Math.round(e.scheme!.civil!.allowed)), rs(Math.round(e.scheme!.worked!)), rs(p.finance.subsidy), rs(p.finance.termLoan)],
      })) }),
    source: reportSource('a mango-pulp unit'),
    own: carried('pmfme', 'Replace the example with your own food unit: the project report calculates the PMFME grant from your machinery and building, then the loan and the DSCR.'),
  };
}

function odopGuide(): Guide {
  const s = CASES.odop, { exact, printed } = caseReport(s), sc = exact.scheme!, civil = sc.civil!, f = printed.finance;
  return {
    slug: 'odop', hub: 'report',
    question: 'ODOP project report, worked on one unit',
    title: 'ODOP project report: a district’s product under PMFME',
    description: 'A One District One Product project report for a small raisin unit: the PMFME grant for its district’s product, the loan after subsidy and the DSCR year by year.',
    lead: `One District One Product (ODOP) names one farm or food product for each district, and PMFME backs units making it first. The scheme pays ${PMFME.subsidyPct}% of the eligible machinery and building cost as a grant, up to ${rs(PMFME.ceiling)}, which reduces the loan the unit must repay. The project report must still show that the unit’s own sales cover the EMIs, because the grant is adjusted against the loan only after ${PMFME.lockInYears} years.`,
    notes: [
      'PMFME, the scheme that funds ODOP units, is open to 31-03-2027, or until its next scheme is approved if that comes first (the Ministry of Food Processing Industries’ O.M. of 30-09-2026).',
      'Each district’s ODOP product is from the ministry’s list of 713 districts, which the project report picks by state and district or by product. This case names no real district.',
    ],
    who: { name: 'a raisin unit', line: 'A proprietor’s new unit drying grapes into raisins, the ODOP product of its district.' },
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
    bench: schemeBench('odop', { head: 'A bigger building', on: '2,00,000', caption: 'A raisin unit with each size of building',
      text: `The same ${rs(civil.machinery)} of machinery and loan with a smaller or larger drying shed. PMFME allows the building only up to ${PMFME.civilMaxPct}% of the eligible project cost; beyond that, a costlier building adds nothing to the grant. Tap a row to try it above.`,
      cols: ['Building', 'Eligible building cost', 'Eligible project cost', 'Grant', 'Lowest DSCR'],
      rows: ['1,00,000', '2,00,000', '4,00,000', '6,00,000', '8,00,000'].map((building) => ({
        key: building, set: { building },
        cells: (e, p) => [rs(e.scheme!.civil!.building), rs(Math.round(e.scheme!.civil!.allowed)), rs(Math.round(e.scheme!.base)), rs(p.finance.subsidy), ratio(e.lowest?.dscr)],
      })) }),
    source: `${reportSource('a raisin unit')} ODOP under PMFME: the guidelines, para 2.5, and the FAQ of 09-09-2025, read ${dmy(PMFME.odop.read)}.`,
    own: carried('odop', 'Replace the example with your own district’s product: enter the district and its product, and the project report calculates the grant, the loan and the DSCR.'),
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
    lead: `A ${rs(c.amount)} term loan at ${c.ratePct}% over ${c.years} years costs ${rs(e.emi)} per month. Over the loan the business pays ${rs(e.interest)} in interest.`,
    notes: [],
    who: { name: 'a machine shop', line: 'It is buying a CNC lathe on a term loan, with the first EMI due at the end of the month of disbursement.' },
    facts: [
      { label: 'Loan', value: rs(c.amount) },
      { label: 'Rate', value: `${c.ratePct}% p.a., monthly rest` },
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
    source: `The machine shop’s loan is disbursed in ${monthName(c.start)}. ${WORKED_EMI}`,
    own: { text: 'Replace the example with your own loan: a moratorium, a step-up, a rate change or a prepayment, month by month, with a schedule for the bank.', href: '/repayment-schedule/', cta: 'Open the repayment schedule' },
  };
}

/** The first year of twelve months' sales: break-even is read on a whole year, never the part year the sales begin in. */
const fullYear = (r: Report) => { const k = r.years.findIndex((y) => y.months === 12); if (k < 0) throw new Error('A guide’s case has no full year'); return k; };

function breakEvenGuide(): Guide {
  const s = snack(), { x, t } = s, sales = x.price * x.sold * 12;
  return {
    slug: 'break-even', at: '/break-even/', hub: 'report',
    question: 'Break-even point: accounting, cash and loan EMI',
    title: 'Break-even point calculator: accounting, cash and loan EMI break-even',
    description: `Find break-even units, sales and % of capacity, with and without depreciation and loan EMIs. A snack unit breaks even at ${`${t.accounting.capacityPct.toFixed(2)}%`} and pays its EMIs at ${`${t.loan.capacityPct.toFixed(2)}%`}.`,
    lead: `A snack unit reaches accounting break-even at ${pct(t.accounting.capacityPct)} of capacity and needs ${pct(t.loan.capacityPct)} to pay its loan EMIs too.`,
    notes: [],
    who: { name: 'a snack unit', line: 'A proprietor’s new unit frying and packing namkeen on a five-year term loan, with no scheme.' },
    facts: [
      { label: 'Selling price', value: `${rs(x.price)} per kg` },
      { label: 'Variable cost', value: `${rs(x.variable)} per kg` },
      { label: 'Full capacity', value: `${inr(x.capacity)} kg per month` },
      { label: 'Sold', value: `${inr(x.sold)} kg per month` },
      { label: 'Fixed cash costs', value: `${rs(x.fixedMonth)} per month` },
      { label: 'Project cost', value: rs(s.cost) },
      { label: 'Term loan', value: rs(s.loan) },
      { label: 'EMI', value: rs(s.emi) },
    ],
    answer: [
      { label: 'Cash break-even', value: pct(t.cash.capacityPct) },
      { label: 'Accounting break-even', value: pct(t.accounting.capacityPct) },
      { label: 'Break-even with loan EMIs', value: pct(t.loan.capacityPct) },
    ],
    blocks: [],
    calc: { kind: 'breakeven', sales, variablePct: (x.variable * 100) / x.price, fixed: t.accounting.load, price: x.price, unit: 'kg', many: 'kg', nonCash: x.depreciation },
    source: 'Break-even sales are fixed costs ÷ contribution margin ratio. The prices and costs are 2026 example figures.',
    own: { text: 'The project report calculates the break-even each year alongside the profit, the cash flow and the DSCR.', href: '/project-report/', cta: 'Build your project report' },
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
    lead: `${rs(c.amount)} borrowed by a shop at ${c.ratePct}% over ${c.years} years costs ${rs(e.emi)} per month, and ${rs(e.interest)} in interest by the last instalment: ${pct(share)} on top of the loan.`,
    notes: [],
    who: { name: 'a cloth shop', line: 'It is borrowing to stock up before the wedding season, repaid in equal monthly instalments.' },
    facts: [
      { label: 'Loan', value: rs(c.amount) },
      { label: 'Rate', value: `${c.ratePct}% p.a., on the reducing balance` },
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
      })) }, text: [`Read a lender’s quote against the row of its tenure. A rate 2 percentage points lower saves ${rs(e.emi - lower.emi)} per month here; a longer tenure lowers the EMI further but adds interest, as the comparison above shows.`] },
      { head: 'Interest over the loan', table: { caption: `Interest paid on ${rs(c.amount)} by rate and tenure`, head: ['Tenure (years)', ...c.rates.map((r) => `${r}%`)], rows: grid.map(({ t, row }) => ({
        cells: [String(t), ...row.map((x) => rs(x.interest))], ...(t === c.years ? { kind: 'mark' as const } : {}),
      })) } },
      { head: 'Each year of the loan', table: { caption: 'Instalments, interest, principal and the balance each financial year', head: ['Year', 'Instalments', 'Interest', 'Principal', 'Closing balance'], rows: e.years.map((x) => ({
        cells: [x.year, String(x.instalments), rs(x.interest), rs(x.principal), rs(x.closing)],
      })) }, see: { text: 'A term loan’s EMI and interest with a moratorium', href: '/repayment-schedule/term-loan-emi/' } },
    ],
    calc: { kind: 'emi', amount: c.amount, ratePct: c.ratePct, years: c.years, start: c.start },
    source: `The cloth shop’s loan is disbursed in ${monthName(c.start)}; the rates are a range to compare quotes against, not any lender’s. ${WORKED_EMI}`,
    own: { text: 'Replace the example with your own loan: a moratorium, a step-up, a rate change or a part payment, month by month, with a schedule for the lender.', href: '/repayment-schedule/', cta: 'Open the repayment schedule' },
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
    question: 'CGTMSE loan: guarantee cover, annual fee and real cost',
    title: 'CGTMSE scheme: guarantee cover, fee and ₹10 crore limit',
    description: 'CGTMSE cover from 75% to 90% and the annual fee by loan slab, with a calculator for the fee, the EMI and the annual cost of a loan up to ₹10 crore.',
    scheme: `CGTMSE guarantees a bank’s loans to a micro or small enterprise, up to ${rs(last.upTo)} at a commercial bank, so the bank can lend without collateral or with less. The enterprise pays a fee of ${rate(G.slabs[0].ratePct)} to ${rate(last.ratePct)} per year by loan size. The fee is ${G.concessionPct}% less for a woman or Agniveer; for an SC, ST or transgender owner or a person with a disability; and for a ZED-certified business or one in an aspirational district. In the North-East, Jammu and Kashmir or Ladakh it is ${G.concessionPct}% less on loans up to ₹50 lakh.`,
    lead: `A woman’s printing unit borrows ${rs(cover.total)} without collateral. CGTMSE charges ${rate(g.ratePct)} per year: ${rs(firstFull.total)} in its first full year and ${rs(fees.total)} over the loan.`,
    notes: [],
    who: { name: 'a packaging unit', line: 'A woman proprietor’s new unit printing pouches for snack makers, with no property to offer the bank.' },
    facts: [
      { label: 'Plant and machinery', value: rs(exact.cost.find((c) => c.id === 'machinery')!.amount) },
      { label: 'Building', value: rs(exact.cost.find((c) => c.id === 'building')!.amount) },
      ...productFacts(s),
      ...termsFacts(s, exact),
      { label: 'Working-capital limit', value: rs(cover.parts[1]) },
    ],
    answer: [
      { label: 'Annual fee', value: rate(g.ratePct) },
      { label: 'Total loans covered', value: rs(cover.total) },
      { label: `Fee in ${fy}`, value: rs(firstFull.total) },
      { label: 'Fee over the loan', value: rs(fees.total) },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'The packaging unit’s fee', equations: [
        { name: 'Cover', op: '+', terms: [`term loan ${rs(cover.parts[0])}`, `working-capital limit ${rs(cover.parts[1])}`], result: rs(cover.total) },
        { name: 'Annual fee', op: '×', terms: [`slab ${rate(fee.standard)}`, `${100 - G.concessionPct * count}% for ${count === 1 ? 'one group' : `${count} groups`}`], result: rate(fee.ratePct) },
      ] },
      { head: 'Fee concessions', list: G.groups.map((x) => `${x}: ${G.concessionPct}% off`), text: [`A unit that qualifies for all three pays ${100 - G.concessionPct * G.groups.length}% of the slab rate. The packaging unit gets one concession, as its promoter is a woman.`, `CGTMSE also adjusts what it charges each bank by that bank’s own claims record: ${G.bankLessPct}% less, or up to ${G.bankMorePct}% more. The figures on this page leave that adjustment out.`] },
      { head: 'The fee each year', table: { caption: 'The guarantee fee each financial year', head: ['Year', 'Term loan', 'Limit', 'Fee'], rows: [
        ...g.years.map((x, i) => { const lim = Math.round(x.total - x.termLoan); return { cells: [x.fy, rs(fees.parts[i] - lim), rs(lim), rs(fees.parts[i])], ...(x.fy === fy ? { kind: 'mark' as const } : {}) }; }),
        { cells: ['Over the loan', '', '', rs(fees.total)], kind: 'total' as const },
      ] }, text: ['In the first twelve months, the fee is on the whole amount guaranteed. After that, each year’s fee is on two amounts: the term loan outstanding on the previous 31 December, and the full working-capital limit. The project report counts it as a cost each year.'] },
      { head: 'Sales, profit and DSCR by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year, the fee among the costs') },
    ],
    calc: { kind: 'cgtmse', cover: g.cover, concessions: [...ticks], limit: exact.wcLimit, ratePct: Number(exact.loanTerms.ratePct), years: Number(exact.loanTerms.instalments) / 12, holidayMonths: Number(exact.loanTerms.moratoriumMonths), disbursed: String(exact.loanTerms.disbursed) },
    bench: { head: 'The fee’s slabs', on: String(fee.slab.upTo), text: `The slab is set by the total loans covered; the rate after each ${G.concessionPct}% off is rounded to two decimals. Tap a slab to try a loan at its top.`, table: { caption: 'CGTMSE’s annual fee by the cover', head: ['Cover up to', 'Annual fee', 'The packaging unit'], rows: G.slabs.map((sl) => ({
      cells: [rs(sl.upTo), rate(sl.ratePct), sl === fee.slab ? rs(cover.total) : ''], snap: { key: String(sl.upTo), set: { cover: sl.upTo } },
    })) } },
    source: `${reportSource('a packaging unit')} CGTMSE’s fee: its Fee Structure page and the scheme (CGS-I) as updated on ${dmy('2026-04-01')}, read ${dmy(G.read)}.`,
    own: { text: 'Replace the example with your own unit: select CGTMSE in the project report and it calculates the fee each year, its slab and its effect on the DSCR.', href: '/project-report/', cta: 'Open the project report' },
  };
}

let memo: Guide[] | undefined;
/** Every guide, in the cut's order: SEO2b's, then SEO2c's (more-guides.ts). */
export const reportGuides = (): Guide[] => (memo ??= [breakEvenGuide(), bizEmiGuide(), wcCycleGuide(), ccLimitGuide(), bsProjectedGuide(), cgtmseGuide(), emiGuide(), pmegpGuide(), pmegpListGuide(), mudraGuide(), msmeGuide(), pmfmeGuide(), odopGuide(), ...moreGuides(), ...businessGuides()]);
export const guidesUnder = (hub: Guide['hub']) => reportGuides().filter((g) => g.hub === hub);
