/**
 * The project report's scheme and loan guides and the term loan EMI guide (SEO2b+, rows 1 to 7 of "The cut" in
 * docs/SEO-PLAN.md): one question people search, answered by one fictional case run through the project report's engine
 * (or the repayment schedule's) at build time. No figure is typed here: each is read from the engine's result, printed
 * as the report prints it (engine/cast.ts), and worked again by hand in tests/seo2b-plus.test.ts. The cases are made up
 * (no real firm, no bank, no PAN or GSTIN); their loans are drawn from GUIDE_MONTH so the pages hold still between builds.
 */
import { EMPTY, withPurpose, inputOf, type ReportState } from '../report/model';
import { exampleSellFrom } from '../report/example';
import { projectReport, PMEGP, PMFME, MUDRA, type Report } from '../../../engine/report';
import { castReport, castWithTotal } from '../../../engine/cast';
import { loanEmi, pmegpList, LIST_WORDS, type Category, type Area, type Activity } from '../../../engine/guide-schemes';
import { inr } from '../../../engine/util';
import { parseAmount } from '../../../engine/parse';
import { GUIDE_MONTH } from './cases';

export interface Fact { label: string; value: string }
export interface Row { cells: string[]; kind?: 'total' | 'muted' | 'mark' }
export interface Table { caption: string; head: string[]; rows: Row[] }
/** An equation in equation form (UX-41): the name, its terms joined by `op`, the result. */
export interface Equation { name: string; terms: string[]; op: '+' | '×' | '−' | '÷'; result: string }
export interface Block { head: string; text?: string[]; list?: string[]; table?: Table; equations?: Equation[] }
export type Calc =
  | { kind: 'pmegp'; cost: number; category: Category; area: Area; activity: Activity }
  | { kind: 'pmfme'; machinery: number; building: number }
  | { kind: 'mudra'; termLoan: number; limit: number }
  | { kind: 'emi'; amount: number; ratePct: number; years: number; start: string };
export interface Guide {
  /** The path under the hub, without slashes at the ends: 'pmegp', 'pmegp/list', 'term-loan-emi'. */
  slug: string;
  hub: 'report' | 'schedule';
  /** The question as people search it: the page's h1 and its breadcrumb. */
  question: string; title: string; description: string; lead: string;
  /** What is not settled about the scheme, said plainly before the figures (the ODOP1 note, 14-12-2026). */
  notes: string[];
  who: { name: string; line: string }; facts: Fact[]; answer: Fact[];
  blocks: Block[];
  calc: Calc;
  /** The source and date of the rules the page uses (`data-source`). */
  source: string;
  own: { text: string; href: string; cta: string };
}

export const HUB = {
  report: { name: 'Project report', path: '/project-report/' },
  schedule: { name: 'Loan repayment schedule', path: '/repayment-schedule/' },
} as const;
export const pathOf = (g: Guide) => `${HUB[g.hub].path}${g.slug}/`;

const rs = (n: number) => `₹${inr(n)}`;
const paisa = (n: number) => `₹${inr(n, 2)}`;
const ratio = (n?: number) => (n === undefined ? 'Not counted' : n.toFixed(2));
const pct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
const dmy = (iso: string) => iso.split('-').reverse().join('-');
const [GY, GM] = GUIDE_MONTH.split('-').map(Number);
const TODAY = new Date(Date.UTC(GY, GM - 1, 1));
const monthName = (ym: string) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };

const fresh = (kind: ReportState['kind'], x: Partial<ReportState>): ReportState =>
  withPurpose({ ...EMPTY, mode: 'simple', kind, sellFrom: exampleSellFrom(TODAY), wcBy: 'worked', security: 'neither', ...x }, 'new');
const loan = (amount: string, ratePct: string) => ({ ...EMPTY.loan, amount, ratePct });

/** The guides' cases, as a borrower types them on the project report's simple walk. */
export const CASES = {
  /** Meena Leaf Plates: a woman's new unit in a village, PMEGP's special category, rural, manufacturing. */
  pmegp: fresh('making', { borrower: 'proprietor', drawings: '12,000', scheme: 'pmegp', category: 'special', area: 'rural', activity: 'manufacturing', pmegpConfirmed: true,
    cost: { ...EMPTY.cost, machinery: '9 L', building: '3 L' }, products: [{ name: 'Areca leaf plates', units: '60,000', price: '4', unit: 'piece' }],
    variablePct: '55', fixedMonth: '35,000', loan: loan('11.4 L', '10.5'), years: '6' }),
  /** Sana Tailoring: a proprietor's tailoring shop on Mudra, its term loan and limit together in Tarun. */
  mudra: fresh('service', { borrower: 'proprietor', drawings: '15,000', scheme: 'mudra',
    cost: { ...EMPTY.cost, machinery: '5.5 L', furniture: '1 L' }, products: [{ name: 'Tailoring and alterations', units: '420', price: '450', unit: 'order' }],
    variablePct: '35', fixedMonth: '40,000', loan: loan('5.5 L', '11'), years: '5' }),
  /** Shree Box Works: a partnership firm's corrugated box plant on a plain term loan, no scheme. */
  msme: fresh('making', { borrower: 'firm', scheme: '',
    cost: { ...EMPTY.cost, machinery: '28 L', building: '10 L', furniture: '2 L' }, products: [{ name: 'Corrugated boxes', units: '40,000', price: '28', unit: 'box' }],
    variablePct: '66', fixedMonth: '1.3 L', loan: loan('30 L', '10.25'), years: '7' }),
  /** Asha Fruit Products: a mango pulp unit whose building is more than PMFME counts and whose grant meets the ceiling. */
  pmfme: fresh('making', { borrower: 'proprietor', drawings: '20,000', scheme: 'pmfme', pmfmeConfirmed: true,
    cost: { ...EMPTY.cost, machinery: '24 L', building: '14 L' }, products: [{ name: 'Mango pulp', units: '9,000', price: '120', unit: 'kg' }],
    variablePct: '68', fixedMonth: '1.1 L', loan: loan('32 L', '10.5'), years: '7' }),
  /** Gita Raisins: a small new unit making its district's ODOP product, under PMFME. */
  odop: fresh('making', { borrower: 'proprietor', drawings: '12,000', scheme: 'pmfme', pmfmeConfirmed: true, district: 'Example district', odopProduct: 'Grapes', odop: true,
    cost: { ...EMPTY.cost, machinery: '8 L', building: '2 L' }, products: [{ name: 'Raisins', units: '1,300', price: '220', unit: 'kg' }],
    variablePct: '60', fixedMonth: '45,000', loan: loan('8 L', '10.5'), years: '6' }),
} satisfies Record<string, ReportState>;
/** Kaveri Engineering's term loan for a CNC machine, the EMI guide's case. */
export const EMI_CASE = { amount: 2500000, ratePct: 10.5, years: 7, start: GUIDE_MONTH } as const;

/** The case's report, exact (for the ratios and the checks) and as printed (for every rupee figure). */
export function caseReport(s: ReportState): { exact: Report; printed: Report } {
  const r = projectReport(inputOf(s));
  if (!('years' in r)) throw new Error(`A guide's case did not make a report: ${JSON.stringify(r)}`);
  return { exact: r, printed: castReport(r) };
}

const yearsTable = (exact: Report, printed: Report, caption: string): Table => ({
  caption,
  head: ['Year', 'Sales', 'Profit after tax', 'Cash for the loan', 'Loan due', 'DSCR'],
  rows: printed.years.map((y, k) => ({
    cells: [y.fy, rs(y.sales), rs(y.pat), rs(y.available), rs(y.service), ratio(exact.years[k].dscr)],
    ...(exact.lowest && y.fy === exact.lowest.fy ? { kind: 'mark' as const } : {}),
  })),
});
const costTable = (printed: Report, caption: string): Table => ({
  caption,
  head: ['Head', 'Amount'],
  rows: [...printed.cost.map((c) => ({ cells: [c.label, rs(c.amount)] })), { cells: ['Cost of the project', rs(printed.projectCost)], kind: 'total' as const }],
});
const financeRows = (printed: Report, grant: string): Row[] => {
  const f = printed.finance;
  return [
    { cells: ['Owner’s money', rs(f.promoter)] },
    ...(f.subsidy ? [{ cells: [grant, rs(f.subsidy)] }] : []),
    { cells: [f.subsidy ? 'Term loan repaid' : 'Term loan', rs(f.termLoan)] },
    ...(f.unsecured ? [{ cells: ['Unsecured loans', rs(f.unsecured)] }] : []),
    { cells: ['Total', rs(f.total)], kind: 'total' as const },
  ];
};
const lowestFact = (r: Report): Fact => ({ label: `Lowest DSCR${r.lowest ? `, ${r.lowest.fy}` : ''}`, value: ratio(r.lowest?.dscr) });
const termsFacts = (s: ReportState, exact: Report): Fact[] => [
  { label: 'Term loan asked', value: rs(exact.loanTerms.amount as number + (exact.scheme?.subsidy ?? 0)) },
  { label: 'Rate', value: `${s.loan.ratePct}% a year` },
  { label: 'Repaid', value: `${exact.loanTerms.instalments} monthly instalments, after a ${exact.loanTerms.moratoriumMonths}-month holiday` },
];
const PLURAL: Record<string, string> = { piece: 'pieces', order: 'orders', box: 'boxes', kg: 'kg' };
/** What the case sells, and its costs, as the borrower typed them, printed in full. */
const productFacts = (s: ReportState): Fact[] => [
  ...s.products.flatMap((p) => [
    { label: `${p.name} a month, at full output`, value: `${p.units} ${PLURAL[p.unit ?? ''] ?? p.unit}` },
    { label: `Price, one ${p.unit}`, value: `₹${p.price}` },
  ]),
  { label: 'Materials and other costs that move with sales', value: `${s.variablePct}% of sales` },
  { label: 'Fixed costs a month', value: rs(parseAmount(s.fixedMonth ?? '') ?? 0) },
];
const reportSource = (who: string) => `${who} is an example case, its loan drawn in ${monthName(GUIDE_MONTH)}, worked by the project report’s engine; every figure is the engine’s and each is worked again by hand in the site’s tests.`;

function pmegpGuide(): Guide {
  const s = CASES.pmegp, { exact, printed } = caseReport(s), sc = exact.scheme!;
  const parts = [exact.cost.find((c) => c.id === 'building')!.amount, exact.cost.find((c) => c.id === 'machinery')!.amount, exact.cost.find((c) => c.id === 'margin')!.amount, exact.wcLimit];
  const cast = castWithTotal(parts), f = printed.finance;
  const rates = PMEGP.subsidyPct;
  return {
    slug: 'pmegp', hub: 'report',
    question: 'PMEGP project report, worked on one unit',
    title: 'PMEGP project report: margin money, loan and DSCR worked',
    description: 'A PMEGP project report worked on an areca leaf plate unit: the project cost PMEGP counts, the 35% margin money, the loan repaid and the DSCR year by year.',
    lead: `A woman’s plate unit in a village asks for ${rs(sc.sanctioned)}. PMEGP pays ${rs(sc.subsidy)} of it as margin money, so the unit repays ${rs(f.termLoan)}.`,
    notes: [`${PMEGP.notice.split('. ')[0]}.`],
    who: { name: 'Meena Leaf Plates', line: 'A new proprietorship pressing areca leaves into plates; special category (a woman), in a village, manufacturing.' },
    facts: [
      { label: 'Plant and machinery', value: rs(s.cost.machinery ? exact.cost.find((c) => c.id === 'machinery')!.amount : 0) },
      { label: 'Building', value: rs(exact.cost.find((c) => c.id === 'building')!.amount) },
      ...productFacts(s),
      ...termsFacts(s, exact),
    ],
    answer: [
      { label: 'Margin money', value: rs(sc.subsidy) },
      { label: 'Project cost PMEGP counts', value: rs(cast.total) },
      { label: 'Loan repaid', value: rs(f.termLoan) },
      { label: 'Owner brings', value: `${rs(f.promoter)} (${pct(f.promoterPct)})` },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'The margin money', equations: [
        { name: 'Project cost PMEGP counts', op: '+', terms: [`building ${rs(cast.parts[0])}`, `machinery ${rs(cast.parts[1])}`, `working-capital margin ${rs(cast.parts[2])}`, `bank’s working-capital limit ${rs(cast.parts[3])}`], result: rs(cast.total) },
        { name: 'Margin money', op: '×', terms: [pct(sc.ratePct), paisa(sc.base)], result: paisa(sc.subsidy) },
        { name: 'Loan repaid', op: '−', terms: [`loan sanctioned ${rs(sc.sanctioned)}`, `margin money ${rs(sc.subsidy)}`], result: rs(f.termLoan) },
      ], text: [
        'PMEGP counts the land out and the working capital in. The margin money sits with the bank as a deposit for three years, earning nothing and costing nothing, and is then set off against the loan once the unit is verified; the report repays and charges interest only on what is left.',
      ] },
      { head: 'PMEGP’s rates', table: { caption: 'Margin money as a share of the project cost', head: ['Who applies', 'Town', 'Village'], rows: [
        { cells: ['General category', pct(rates.general.urban), pct(rates.general.rural)] },
        { cells: ['Special category (women, SC, ST, OBC, minorities and others)', pct(rates.special.urban), pct(rates.special.rural)], kind: 'mark' },
      ] }, text: [`The share is worked on at most ${rs(PMEGP.ceiling.manufacturing)} of project cost for manufacturing and ${rs(PMEGP.ceiling.service)} for a service; the owner brings ${pct(PMEGP.ownPct.general)} of the cost, or ${pct(PMEGP.ownPct.special)} in a special category.`] },
      { head: 'Cost and finance', table: { caption: 'The project’s cost and how it is met', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, 'PMEGP margin money')] } },
      { head: 'Year by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year'), text: [
        exact.lowest?.fy === exact.years[0].fy
          ? `The first year, ${exact.lowest.fy}, sells the least of its capacity and so is the tightest; the bank reads it beside the average.`
          : `The tightest year is ${exact.lowest?.fy ?? 'not set'}; the bank reads it beside the average.`,
      ] },
      { head: 'The conditions the bank checks', list: PMEGP.conditions.filter((c) => !('when' in c)).map((c) => c.text) },
    ],
    calc: { kind: 'pmegp', cost: sc.cost, category: 'special', area: 'rural', activity: 'manufacturing' },
    source: `${reportSource('Meena Leaf Plates')} PMEGP’s rates: the guidelines as revised on ${dmy('2023-12-07')}, read ${dmy(PMEGP.date)}.`,
    own: { text: 'Your own unit in place of Meena Leaf Plates: the report works the margin money, the loan, the DSCR and the full report for the bank.', href: '/project-report/', cta: 'Open the project report' },
  };
}

function pmegpListGuide(): Guide {
  const l = pmegpList(), w = LIST_WORDS;
  const ceil = (n?: number) => (n === undefined ? 'Ask' : rs(n));
  return {
    slug: 'pmegp/list', hub: 'report',
    question: 'PMEGP project list: which businesses fit',
    title: 'PMEGP project list: businesses allowed, with conditions or not',
    description: `${l.rows.length} businesses people ask about, each read against PMEGP’s guidelines: allowed, allowed with a condition, ask the office, or on the negative list.`,
    lead: `${l.count.yes} of the ${l.rows.length} businesses below fit PMEGP as they stand, ${l.count.condition} fit with a condition, ${l.count.ask} need the office’s word and ${l.count.no} are on the negative list.`,
    notes: ['New PMEGP applications wait for the scheme to be renewed with revised guidelines (the PMEGP portal, October 2026); this list reads the guideline of 2023, which may change.'],
    who: { name: 'The list', line: `Read from the PMEGP guidelines, paragraph by paragraph, on ${dmy(l.date)}.` },
    facts: [
      { label: 'Businesses read', value: String(l.rows.length) },
      { label: 'Fixed capital a worker, plains', value: rs(l.perWorker.plains) },
      { label: 'Fixed capital a worker, hills', value: rs(l.perWorker.hills) },
      { label: 'Most project cost, manufacturing', value: rs(PMEGP.ceiling.manufacturing) },
      { label: 'Most project cost, service or trading', value: rs(PMEGP.ceiling.service) },
    ],
    answer: (Object.keys(w.fits) as (keyof typeof w.fits)[]).map((f) => ({ label: w.fits[f], value: String(l.count[f]) })),
    blocks: [
      { head: 'The list', table: { caption: 'PMEGP’s fit for each business', head: ['Business', 'Sector', 'PMEGP', 'Most cost', 'Paragraph'], rows: l.rows.map((r) => ({
        cells: [r.name, w.kinds[r.kind], w.fits[r.fit], ceil(r.ceiling), r.para], ...(r.fit === 'no' ? { kind: 'muted' as const } : {}),
      })) } },
      { head: 'The reasons', list: l.rows.filter((r) => r.fit !== 'yes').map((r) => `${r.name}: ${r.why}`) },
      { head: 'Every unit, whatever it makes', text: [l.perWorker.text, 'A sector marked not set is one the guidelines do not place: the bank or the KVIC office says whether it counts as manufacturing or service, and so which ceiling holds.'] },
    ],
    calc: { kind: 'pmegp', cost: 1000000, category: 'general', area: 'urban', activity: 'service' },
    source: `The list reads the PMEGP guidelines as revised on ${dmy('2023-12-07')}: para 4.1 (trading and transport), para 9 (fixed capital a worker) and para 30 (the negative list), read ${dmy(l.date)}. Each business’s own figures come in a later update.`,
    own: { text: 'Your business on the list? The project report works its PMEGP margin money, the loan and the DSCR from your own figures.', href: '/project-report/', cta: 'Open the project report' },
  };
}

function mudraGuide(): Guide {
  const s = CASES.mudra, { exact, printed } = caseReport(s), m = exact.mudra!, f = printed.finance;
  const term = exact.loanTerms.amount as number, limit = printed.wcLimit;
  return {
    slug: 'mudra', hub: 'report',
    question: 'Mudra loan project report, worked on one shop',
    title: 'Mudra loan project report: Shishu, Kishor, Tarun worked',
    description: 'A Mudra loan project report worked on a tailoring shop: which of the four levels its loan falls in, the cost and finance, and the DSCR year by year.',
    lead: `A tailoring shop asks for a term loan of ${rs(term)} and a limit of ${rs(limit)}. Together they come to ${rs(m.total)}, which is Mudra’s ${m.level.label} level.`,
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
      { label: 'Owner brings', value: `${rs(f.promoter)} (${pct(f.promoterPct)})` },
      { label: 'First instalment', value: rs(printed.firstInstalment) },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'The four levels', table: { caption: 'Mudra’s levels by the loan, term loan and limit together', head: ['Level', 'Up to', 'This shop'], rows: MUDRA.levels.map((v) => ({
        cells: [v.label, rs(v.upTo), v.id === m.level.id ? rs(m.total) : ''], ...(v.id === m.level.id ? { kind: 'mark' as const } : {}),
      })) }, equations: [
        { name: 'Mudra loan', op: '+', terms: [`term loan ${rs(term)}`, `working-capital limit ${rs(limit)}`], result: rs(m.total) },
      ], text: [`Tarun Plus opens only to a borrower who has repaid a Tarun loan. A Mudra loan needs no collateral up to ${rs(m.collateralFreeUpTo)}: a government guarantee covers it, and its fee is a cost in the report.`] },
      { head: 'Cost and finance', table: { caption: 'The shop’s cost and how it is met', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, '')] } },
      { head: 'Year by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year') },
      { head: 'Applying', text: [`Mudra loans are made by banks, small finance banks, NBFCs and microfinance lenders; the application can start on ${m.apply.label}. The bank reads the same report: the cost, how it is met, and whether the shop’s cash covers its instalments.`] },
    ],
    calc: { kind: 'mudra', termLoan: term, limit },
    source: `${reportSource('Sana Tailoring')} Mudra’s levels: MUDRA’s offerings page, read ${dmy(MUDRA.date)}.`,
    own: { text: 'Your own shop in place of Sana Tailoring: the report finds the Mudra level from your loan and limit and works the full report.', href: '/project-report/', cta: 'Open the project report' },
  };
}

function msmeGuide(): Guide {
  const s = CASES.msme, { exact, printed } = caseReport(s), f = printed.finance;
  const ownCast = castWithTotal([f.promoter]);
  return {
    slug: 'msme-loan', hub: 'report',
    question: 'Project report for an MSME loan, worked on one plant',
    title: 'Project report for an MSME loan: cost, finance and DSCR',
    description: 'A project report for an MSME term loan worked on a corrugated box plant: the cost of the project, the owners’ share, the instalment and the DSCR year by year.',
    lead: `A partnership firm needs ${rs(printed.projectCost)} for a box plant. The bank lends ${rs(f.termLoan)}; the partners bring the rest, ${pct(f.promoterPct)} of the cost.`,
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
      { label: 'Cost of the project', value: rs(printed.projectCost) },
      { label: 'Term loan', value: rs(f.termLoan) },
      { label: 'Partners bring', value: rs(ownCast.total) },
      { label: 'Monthly instalment', value: rs(printed.firstInstalment) },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'Cost and finance', table: { caption: 'The plant’s cost and how it is met', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, '')] }, equations: [
        { name: 'Partners’ share', op: '÷', terms: [rs(f.promoter), rs(f.total)], result: pct(f.promoterPct) },
      ], text: ['The cost holds the interest before sales begin and the margin the business keeps for its stock and debtors: a lender counts both, so the report does too.'] },
      { head: 'Year by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year'), text: ['The lowest year is the one a lender reads first: the average hides a thin year behind the good ones.'] },
      { head: 'The sections a bank reads', list: [
        'The promoters and the business, in a few lines.',
        'The cost of the project by head, and the means of finance.',
        'Sales and costs year by year, from capacity and price.',
        'Profit and loss, balance sheet and cash flow for each year of the loan.',
        'The DSCR, the break-even and the repayment schedule.',
      ] },
    ],
    calc: { kind: 'emi', amount: f.termLoan, ratePct: Number(s.loan.ratePct), years: (exact.loanTerms.instalments as number) / 12, start: exact.loanTerms.disbursed as string },
    source: `${reportSource('Shree Box Works')} The tax is a firm’s, at the rates of the Income-tax Act read for the report.`,
    own: { text: 'Your own business in place of Shree Box Works: a few figures give the cost, the loan, the DSCR and the full report for the bank.', href: '/project-report/', cta: 'Open the project report' },
  };
}

function pmfmeGuide(): Guide {
  const s = CASES.pmfme, { exact, printed } = caseReport(s), sc = exact.scheme!, civil = sc.civil!, f = printed.finance;
  const worked = (sc.ratePct / 100) * sc.base;
  return {
    slug: 'pmfme', hub: 'report',
    question: 'PMFME project report, worked on one unit',
    title: 'PMFME project report: the 35% grant and the ₹10 lakh cap',
    description: 'A PMFME project report worked on a mango pulp unit: the civil work PMFME counts, the 35% grant capped at ₹10 lakh, the loan repaid and the DSCR.',
    lead: `A mango pulp unit spends ${rs(civil.machinery)} on machines and ${rs(civil.building)} on its building. PMFME counts ${rs(sc.base)} of it, and its grant stops at the ${rs(sc.ceiling)} cap.`,
    notes: [
      PMFME.notice,
      'Until the scheme’s run into 2026-27 is confirmed, every figure on this page is provisional.',
    ],
    who: { name: 'Asha Fruit Products', line: 'A proprietor’s new unit pulping mangoes for juice makers; its building is more than PMFME counts.' },
    facts: [
      { label: 'Plant and machinery', value: rs(civil.machinery) },
      { label: 'Building', value: rs(civil.building) },
      ...productFacts(s),
      ...termsFacts(s, exact),
    ],
    answer: [
      { label: 'PMFME grant', value: rs(sc.subsidy) },
      { label: 'Cost PMFME counts', value: rs(sc.base) },
      { label: 'Building counted', value: rs(civil.allowed) },
      { label: 'Loan repaid', value: rs(f.termLoan) },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'The grant', equations: [
        { name: 'Building counted, at most', op: '×', terms: [`machinery ${rs(civil.machinery)}`, `${PMFME.civilMaxPct} ÷ ${100 - PMFME.civilMaxPct}`], result: paisa(civil.allowed) },
        { name: 'Cost PMFME counts', op: '+', terms: [`machinery ${rs(civil.machinery)}`, `building counted ${paisa(civil.allowed)}`], result: paisa(sc.base) },
        { name: 'Grant before the cap', op: '×', terms: [pct(sc.ratePct), paisa(sc.base)], result: paisa(worked) },
        { name: 'Grant', op: '−', terms: [`lower of ${paisa(worked)} and the cap ${rs(sc.ceiling)}`], result: rs(sc.subsidy) },
      ], text: [
        `PMFME pays on the machinery and the building for it, the building at most ${PMFME.civilMaxPct}% of what it counts; land, furniture and the working capital are left out. The grant waits in the bank’s account for the loan for ${PMFME.lockInYears} years and is then set off, so the report repays the loan less the grant.`,
      ] },
      { head: 'Cost and finance', table: { caption: 'The unit’s cost and how it is met', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, 'PMFME grant')] } },
      { head: 'Year by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year') },
      { head: 'The conditions', list: PMFME.conditions.map((c) => c.text) },
    ],
    calc: { kind: 'pmfme', machinery: civil.machinery, building: civil.building },
    source: `${reportSource('Asha Fruit Products')} PMFME’s rates: the ministry’s guidelines and its FAQ of 09-09-2025, read ${dmy(PMFME.date)}.`,
    own: { text: 'Your own food unit in place of Asha Fruit Products: the report works the PMFME grant from your machinery and building, the loan and the DSCR.', href: '/project-report/', cta: 'Open the project report' },
  };
}

function odopGuide(): Guide {
  const s = CASES.odop, { exact, printed } = caseReport(s), sc = exact.scheme!, civil = sc.civil!, f = printed.finance;
  return {
    slug: 'odop', hub: 'report',
    question: 'ODOP project report, worked on one unit',
    title: 'ODOP project report: a district’s product under PMFME',
    description: 'A One District One Product project report worked on a small raisin unit: the PMFME grant for its district’s product, the loan repaid and the DSCR year by year.',
    lead: `A new raisin unit makes its district’s ODOP product. PMFME’s grant of ${rs(sc.subsidy)} is ${pct(sc.ratePct)} of its ${rs(sc.base)} of machinery and building, so it repays ${rs(f.termLoan)}.`,
    notes: [
      'PMFME, the scheme that funds ODOP units, ran to 2025-26 by the ministry’s FAQ of 09-09-2025; no notice taking it into 2026-27 had been found by 14-12-2026, though its portal still counts this year’s proposals.',
      'Each district’s ODOP product is on the PMFME portal and is not yet in this site: the case names no real district, and its figures stay provisional.',
    ],
    who: { name: 'Gita Raisins', line: 'A proprietor’s new unit drying grapes into raisins, the ODOP product of the district she typed.' },
    facts: [
      { label: 'Plant and machinery', value: rs(civil.machinery) },
      { label: 'Building', value: rs(civil.building) },
      ...productFacts(s),
      ...termsFacts(s, exact),
    ],
    answer: [
      { label: 'PMFME grant', value: rs(sc.subsidy) },
      { label: 'Cost PMFME counts', value: rs(sc.base) },
      { label: 'Loan repaid', value: rs(f.termLoan) },
      { label: 'Owner brings', value: `${rs(f.promoter)} (${pct(f.promoterPct)})` },
      lowestFact(exact),
      { label: 'Average DSCR', value: ratio(exact.average) },
    ],
    blocks: [
      { head: 'One District One Product', text: [PMFME.odop.what, PMFME.odop.newUnits] },
      { head: 'The grant', equations: [
        { name: 'Cost PMFME counts', op: '+', terms: [`machinery ${rs(civil.machinery)}`, `building ${rs(civil.allowed)}`], result: rs(sc.base) },
        { name: 'Grant', op: '×', terms: [pct(sc.ratePct), rs(sc.base)], result: rs(sc.subsidy) },
      ], text: [`The building here is within the ${PMFME.civilMaxPct}% PMFME allows, so all of it counts, and the grant is under the ${rs(sc.ceiling)} cap.`] },
      { head: 'Cost and finance', table: { caption: 'The unit’s cost and how it is met', head: ['', 'Amount'], rows: [...costTable(printed, '').rows, ...financeRows(printed, 'PMFME grant')] } },
      { head: 'Year by year', table: yearsTable(exact, printed, 'Sales, profit and the DSCR each year') },
    ],
    calc: { kind: 'pmfme', machinery: civil.machinery, building: civil.building },
    source: `${reportSource('Gita Raisins')} ODOP under PMFME: the guidelines, para 2.5, and the FAQ of 09-09-2025, read ${dmy(PMFME.odop.read)}.`,
    own: { text: 'Your own district’s product in place of Gita Raisins: type the district and its product, and the report works the grant, the loan and the DSCR.', href: '/project-report/', cta: 'Open the project report' },
  };
}

function emiGuide(): Guide {
  const c = EMI_CASE, e = loanEmi(c.amount, c.ratePct, c.years, c.start);
  if (!e) throw new Error('The EMI guide’s case did not schedule');
  const tenures = [5, 7, 10].map((y) => ({ y, e: loanEmi(c.amount, c.ratePct, y, c.start)! }));
  const first = e.years[0], last = e.years[e.years.length - 1];
  return {
    slug: 'term-loan-emi', hub: 'schedule',
    question: 'Term loan EMI, worked on one machine loan',
    title: 'Term loan EMI calculator: a ₹25 lakh loan worked year by year',
    description: 'A term loan EMI worked on a ₹25 lakh machine loan at 10.5% over 7 years: the EMI, the interest each year, the balance left, and the EMI over 5, 7 or 10 years.',
    lead: `A ${rs(c.amount)} term loan at ${c.ratePct}% over ${c.years} years costs ${rs(e.emi)} a month. Over the loan the business pays ${rs(e.interest)} in interest.`,
    notes: [],
    who: { name: 'Kaveri Engineering', line: 'A machine shop buying a CNC lathe on a term loan, repaid monthly from the month after it is drawn.' },
    facts: [
      { label: 'Loan', value: rs(c.amount) },
      { label: 'Rate', value: `${c.ratePct}% a year, monthly rest` },
      { label: 'Tenure', value: `${c.years} years, ${e.months} instalments` },
      { label: 'Drawn', value: monthName(c.start) },
      { label: 'Last instalment', value: rs(e.years.length ? last.paid - (last.instalments - 1) * e.emi : 0) },
    ],
    answer: [
      { label: 'EMI', value: rs(e.emi) },
      { label: 'Interest over the loan', value: rs(e.interest) },
      { label: 'Paid in all', value: rs(e.paid) },
      { label: `Interest in ${first.year}`, value: rs(first.interest) },
      { label: `Balance after ${first.year}`, value: rs(first.closing) },
    ],
    blocks: [
      { head: 'The EMI', equations: [
        { name: 'EMI', op: '÷', terms: [`P × r × (1 + r)ⁿ`, `((1 + r)ⁿ − 1)`], result: rs(e.emi) },
      ], text: [`Here P is the loan, ${rs(c.amount)}; r is the month’s rate, ${c.ratePct}% ÷ 12; and n is the number of instalments, ${e.months}. Banks round the EMI up to the next rupee, so the last instalment is a little smaller.`] },
      { head: 'Year by year', table: { caption: 'Interest, principal and balance each financial year', head: ['Year', 'Instalments', 'Interest', 'Principal', 'Balance left'], rows: e.years.map((y) => ({
        cells: [y.year, String(y.instalments), rs(y.interest), rs(y.principal), rs(y.closing)],
      })) }, text: ['Early instalments are mostly interest; by the last years they are mostly principal. A first year of a few months pays less of both.'] },
      { head: 'Longer or shorter', table: { caption: 'The same loan over other tenures', head: ['Tenure', 'EMI', 'Interest over the loan'], rows: tenures.map((t) => ({
        cells: [`${t.y} years`, rs(t.e.emi), rs(t.e.interest)], ...(t.y === c.years ? { kind: 'mark' as const } : {}),
      })) } },
    ],
    calc: { kind: 'emi', amount: c.amount, ratePct: c.ratePct, years: c.years, start: c.start },
    source: `Kaveri Engineering is an example case, its loan drawn in ${monthName(c.start)}, worked by the repayment schedule’s engine month by month and checked against the EMI formula; each figure is worked again by hand in the site’s tests.`,
    own: { text: 'Your own loan in place of Kaveri Engineering’s: a holiday, a step-up, a rate change or a prepayment, month by month, with a schedule for the bank.', href: '/repayment-schedule/', cta: 'Open the repayment schedule' },
  };
}

let memo: Guide[] | undefined;
/** Every guide of this row, in the cut's order. */
export const reportGuides = (): Guide[] => (memo ??= [emiGuide(), pmegpGuide(), pmegpListGuide(), mudraGuide(), msmeGuide(), pmfmeGuide(), odopGuide()]);
export const guidesUnder = (hub: Guide['hub']) => reportGuides().filter((g) => g.hub === hub);
