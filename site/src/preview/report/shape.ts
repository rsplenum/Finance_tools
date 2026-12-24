/**
 * The project report on the new desk: what is asked, in what order, and how each answer reads on the sheet. No figure is
 * worked here: every choice, default and limit is read from the live tool's model through `adapter.ts`.
 */
import { inr as rupees } from '../../../../engine/util';
import { AG, type Ans, type F, type Pair } from './adapter';

export type U = 'rs' | 'pc' | 'yr' | 'mo' | 'x' | 'text' | 'month' | 'pick' | 'day' | 'pcs' | 'unit';
type Said = string | ((f: F) => string);
export interface FieldDef {
  /** Its name where it is asked, and the shorter one on the sheet. */
  t: Said; s?: string; u: U; post?: string; hint?: Said;
  opts?: (f: F, a: Ans) => Pair[];
  when?: (f: F, pro: boolean) => boolean;
  /** May stay empty. */
  free?: 1;
  /** Shown only in Expert, or once it holds an answer. */
  pro?: 1;
  /** What stands when it is left empty, and how that is said. */
  or?: string | (() => string); orT?: string;
}
export interface Shown { kept: unknown[]; tab: string; base: Ans | null; a: Ans }
export interface Part { id: string; name: string; asks: string[][]; pro?: string[][]; when?: (f: F, st: Shown) => boolean; calc?: string[] }
export interface ListDef { key: 'draws' | 'products' | 'cards'; gap: RegExp; one: string; add: string; none?: string; form: [string, string, U][] }

const C = AG.choices;
export const YES = (): Pair[] => [['no', 'No'], ['yes', 'Yes']];
export const grow = (f: F) => f.purpose === 'grow', typed = (f: F) => !grow(f) && f.salesby === 'typed', heads = (f: F) => f.costby === 'heads';
const firm = (f: F) => f.borrower === 'firm', held = (f: F) => f.security === 'property' || f.security === 'hybrid';
const guarded = (f: F) => f.security === 'cgtmse' || f.security === 'hybrid';

export const PARTS: Part[] = [
  { id: 'business', name: 'The project', asks: [['purpose'], ['kind'], ['borrower', 'drawings']], pro: [['regime', 'ppay', 'pint', 'prate'], ['lossb', 'lossfy', 'lossd', 'lossother'], ['dues', 'duesowed', 'duespaid']] },
  { id: 'scheme', name: 'Government scheme', asks: [['scheme'], ['category', 'area', 'act', 'pmegpok', 'state', 'district', 'odopproduct', 'odop', 'pmfmeok', 'tarun']] },
  { id: 'cost', name: 'Cost of project', asks: [['cost.land', 'cost.building', 'cost.machinery', 'cost.furniture', 'cost.otherAssets', 'cost.contingency', 'cost.preliminary']] },
  { id: 'loan', name: 'Loan amount and rate', asks: [['amount', 'rate', 'years']], pro: [['holiday', 'holint', 'drawn', 'way'], ['#draws'], ['subsidy', 'unsecured', 'cash', 'most']] },
  { id: 'running', name: 'Loans already running', asks: [['#cards'], ['existingemis']], when: grow },
  { id: 'backs', name: 'Security and working capital', asks: [['security', 'collateral'], ['wcby', 'wclimit', 'standing']], pro: [['conc.0', 'conc.1', 'conc.2'], ['feerate', 'wcrate', 'days.stock', 'days.debtors', 'days.creditors']] },
  { id: 'sales', name: 'Products and sales', asks: [['salesby'], ['sales', 'salesgrowth'], ['#products'], ['sellfrom']], pro: [['use', 'pricegrowth'], ['plantsales', 'plantcost']] },
  { id: 'costs', name: 'Running costs', asks: [['costby'], ['variable', 'fixed'], ['v.materials', 'v.power', 'v.otherVariable'], ['x.wages', 'x.rent', 'x.repairs', 'x.insurance', 'x.admin']], pro: [['fixedgrowth', 'fixedyears']] },
  { id: 'bank', name: 'Benchmarks', asks: [], pro: [['m.dscrAverage', 'm.dscrLowest', 'm.interestCover', 'm.currentRatio'], ['m.tolTnw', 'm.debtEquity', 'm.facr', 'm.securityCover']] },
  // Worked out by the engine. They join the sheet once the last answer is in.
  { id: 'c.cost', name: 'Cost and means of finance', asks: [], calc: ['cost', 'finance'] }, { id: 'c.pl', name: 'Profit and loss', asks: [], calc: ['pl'] }, { id: 'c.bs', name: 'Balance sheet', asks: [], calc: ['bs'] },
  { id: 'c.cf', name: 'Cash flow', asks: [], calc: ['cf'] }, { id: 'c.dscr', name: 'DSCR', asks: [], calc: ['dscr'] }, { id: 'c.repay', name: 'Repayment schedule', asks: [], calc: [] },
  { id: 'c.wc', name: 'Working capital', asks: [], calc: ['wc'] }, { id: 'c.bep', name: 'Break-even', asks: [], calc: ['bep'] }, { id: 'c.checks', name: 'Ratios and benchmarks', asks: [], calc: [] },
  { id: 'c.worth', name: 'Returns', asks: [], calc: [] }, { id: 'c.stress', name: 'Sensitivity analysis', asks: [], calc: [] },
  { id: 'c.keep', name: 'Versions compared', asks: [], calc: [], when: (_f, st) => st.kept.length > 0 || (st.tab === 'keep' && !!st.base && st.base !== st.a) }, { id: 'c.assumed', name: 'Assumptions', asks: [], calc: [] },
];

const cost = (id: string): FieldDef => ({ t: (f) => (AG.costHeads(f, true).find((x) => x[0] === `cost.${id}`) ?? ['', ''])[1], u: 'rs', when: (f, pro) => AG.costHeads(f, pro).some((x) => x[0] === `cost.${id}`), free: 1 });
const RATIO_T: Record<string, string> = { tolTnw: 'All debts to net worth', debtEquity: 'Term debt to net worth', dscrLowest: 'DSCR, lowest year' };
export const WAY: Record<string, string> = { emi: 'EMI', monthly: 'Equal principal', quarterly: 'Equal principal, quarterly', stepped: 'Rising EMI' };
export const MONTH = AG.now();

export const FIELD: Record<string, FieldDef> = {
  purpose: { t: 'Purpose of the report', s: 'Purpose', u: 'pick', opts: () => C.purpose }, kind: { t: 'Type of business', u: 'pick', opts: () => C.kind },
  borrower: { t: 'Borrower', u: 'pick', opts: () => C.borrower }, drawings: { t: 'Drawings a month', u: 'rs', hint: 'Type 0 for none.', when: (f) => f.borrower === 'proprietor' },
  regime: { t: 'Company tax rate', u: 'pick', opts: () => [['', 'Concessional'], ...C.regime], when: (f) => f.borrower === 'company', free: 1 },
  ppay: { t: 'Partners’ pay a year', u: 'rs', when: firm, free: 1 }, pint: { t: 'Partners’ interest a year', u: 'rs', when: firm, free: 1 }, prate: { t: 'Rate of that interest', u: 'pc', when: firm, free: 1 },
  lossb: { t: 'Business loss carried in', u: 'rs', when: grow, free: 1 }, lossfy: { t: 'Year of that loss', u: 'text', when: (f) => grow(f) && !!f.lossb, free: 1 }, lossd: { t: 'Depreciation carried in', u: 'rs', when: grow, free: 1 },
  lossother: { t: 'Rent or interest in a year’s profit', u: 'rs', when: (f) => grow(f) && !!f.lossb, free: 1 },
  dues: { t: 'GST, PF, bonus or bank interest unpaid', s: 'Dues unpaid', u: 'rs', hint: 'Tax allows it only in the year it is paid.', free: 1 },
  duesowed: { t: 'For the year', u: 'pick', opts: (_f, a) => AG.duesYears(a).map((y): Pair => [y, y]), when: (f) => !!f.dues },
  duespaid: { t: 'Paid in', u: 'pick', opts: (f, a) => [...AG.duesYears(a).filter((y) => !f.duesowed || y > f.duesowed).map((y): Pair => [y, y]), [AG.duesLater, 'After these years']], when: (f) => !!f.dues },
  ...Object.fromEntries(AG.concessions.map(([k, t], i): [string, FieldDef] => [k, { t, s: ['Woman, SC, ST or other listed promoter', 'North-East, J&K or a listed district', 'ZED-certified'][i] ?? t, u: 'pick', or: 'no', opts: YES, when: (f) => f.scheme !== 'mudra' && guarded(f), free: 1 }])),
  scheme: { t: 'Government scheme', s: 'Scheme', u: 'pick', opts: (f) => AG.schemesFor(f) },
  category: { t: 'The borrower’s category', s: 'Category', u: 'pick', opts: () => [['general', 'General'], ['special', 'Special']], hint: 'Special: SC, ST, OBC, minority, woman, ex-serviceman, a person with a disability.', when: (f) => f.scheme === 'pmegp' },
  area: { t: 'Where the unit is', s: 'Area', u: 'pick', opts: () => C.area, when: (f) => f.scheme === 'pmegp' },
  act: { t: 'What it does', s: 'Activity', u: 'pick', opts: () => C.act, when: (f) => f.scheme === 'pmegp' && AG.needsAct(f) },
  pmegpok: { t: 'Each of these holds for my project', s: 'PMEGP’s conditions hold', u: 'pick', opts: YES, hint: (f) => AG.conditions(f).join(' '), when: (f) => f.scheme === 'pmegp', free: 1 },
  state: { t: 'State', u: 'text', when: (f) => f.scheme === 'pmfme', free: 1 }, district: { t: 'District', u: 'text', when: (f) => f.scheme === 'pmfme' },
  odopproduct: { t: 'The district’s product', s: 'District’s product', u: 'text', hint: 'Its One District One Product.', when: (f) => f.scheme === 'pmfme' },
  odop: { t: 'Made by the unit', u: 'pick', opts: YES, when: (f) => f.scheme === 'pmfme', free: 1 },
  pmfmeok: { t: 'Each of these holds for my project', s: 'PMFME’s conditions hold', u: 'pick', opts: YES, hint: (f) => AG.conditions(f).join(' '), when: (f) => f.scheme === 'pmfme', free: 1 },
  tarun: { t: 'The borrower has taken and repaid a Tarun loan', s: 'Tarun loan repaid', u: 'pick', opts: YES, when: (f) => f.scheme === 'mudra', free: 1 },
  'cost.land': cost('land'), 'cost.building': cost('building'), 'cost.machinery': cost('machinery'), 'cost.furniture': cost('furniture'), 'cost.otherAssets': cost('otherAssets'), 'cost.contingency': cost('contingency'), 'cost.preliminary': cost('preliminary'),
  amount: { t: 'Term loan', u: 'rs', hint: 'Type 24 L, 1.2 Cr or 24,00,000.' }, rate: { t: 'Interest rate', u: 'pc', post: 'a year' }, years: { t: 'Repayment period after moratorium', s: 'Repayment', u: 'yr' },
  holiday: { t: 'Moratorium before the first instalment', s: 'Moratorium', u: 'mo', orT: 'Until sales start', free: 1 }, holint: { t: 'Interest during the moratorium', u: 'pick', or: 'paid', opts: () => C.holint, when: (f) => f.holiday !== '0', free: 1 },
  drawn: { t: 'Month the loan is first drawn', s: 'First drawn', u: 'month', or: () => MONTH, free: 1 }, way: { t: 'How it is repaid', u: 'pick', or: 'emi', opts: () => C.way.map(([id, t]): Pair => [id, WAY[id] ?? t]) },
  subsidy: { t: 'Capital subsidy', u: 'rs', when: (f) => f.scheme !== 'pmegp' && f.scheme !== 'pmfme', free: 1 }, unsecured: { t: 'Unsecured loans', u: 'rs', hint: 'From family or friends.', free: 1 },
  most: { t: 'The most the promoters can bring in all, if known', s: 'Most the promoters can bring', u: 'rs', free: 1 }, cash: { t: 'Your own money kept in the business', s: 'Your own money kept', u: 'rs', free: 1 },
  existingemis: { t: 'Instalments a year on loans running', u: 'rs', when: (f) => !!f.existingemis, free: 1 },
  security: { t: 'Collateral security', s: 'Security', u: 'pick', opts: () => C.security, when: (f) => f.scheme !== 'mudra' }, collateral: { t: 'Collateral market value', u: 'rs', when: (f) => f.scheme !== 'mudra' && held(f) },
  feerate: { t: 'Guarantee fee', u: 'pc', post: 'a year', when: (f) => f.scheme === 'mudra' || guarded(f), free: 1 },
  wcby: { t: 'The working-capital limit (cash credit)', s: 'Working capital', u: 'pick', opts: () => C.wcby }, wclimit: { t: 'Working-capital limit', u: 'rs', when: (f) => f.wcby === 'typed' },
  standing: { t: 'Stock kept every year', u: 'rs', when: (f) => !!f.standing, free: 1 },
  wcrate: { t: 'Working-capital rate', u: 'pc', post: 'a year', orT: 'The term loan’s rate', when: (f) => f.wcby !== 'none', free: 1 },
  'days.stock': { t: 'Days of stock', u: 'day', or: () => AG.defaults.days.stock }, 'days.debtors': { t: 'Days buyers take to pay', u: 'day', or: () => AG.defaults.days.debtors }, 'days.creditors': { t: 'Days you take to pay', u: 'day', or: () => AG.defaults.days.creditors },
  salesby: { t: 'Sales come from', u: 'pick', pro: 1, opts: () => [['', 'Each product: how many a month and its price'], ['typed', 'Sales I type, with their growth']], when: (f) => !grow(f), free: 1 },
  sales: { t: (f) => (grow(f) ? 'Today’s sales a year' : 'Sales in a full first year'), u: 'rs', when: (f) => grow(f) || typed(f) }, salesgrowth: { t: 'Sales growth', u: 'pc', post: 'a year', when: (f) => grow(f) || typed(f) },
  sellfrom: { t: 'Selling starts in', u: 'month' }, use: { t: 'Use of capacity by year', s: 'Use of capacity', u: 'pcs', or: () => AG.defaults.use, hint: 'The last figure applies to later years.', when: (f) => !typed(f), free: 1 },
  pricegrowth: { t: 'Price growth', u: 'pc', post: 'a year', or: () => AG.defaults.pricegrowth, when: (f) => !typed(f), free: 1 },
  plantsales: { t: 'Sales in a year at full capacity', u: 'rs', when: (f) => !!f.plantsales, free: 1 }, plantcost: { t: 'Cost of the larger plant', u: 'rs', when: (f) => !!f.plantcost, free: 1 },
  costby: { t: 'Costs given', u: 'pick', pro: 1, opts: () => [['', 'Two totals: variable and fixed'], ['heads', 'Head by head']], free: 1 },
  variable: { t: 'Variable costs', u: 'pc', post: 'of sales', when: (f) => !heads(f) }, fixed: { t: 'Fixed costs a month', u: 'rs', hint: 'Salaries, rent and the like.', when: (f) => !heads(f) },
  fixedgrowth: { t: 'Fixed costs growth', u: 'pc', post: 'a year', or: () => AG.defaults.fixedgrowth, free: 1 }, fixedyears: { t: 'Fixed costs by year', u: 'text', hint: 'A figure for each year, with a comma between.', when: (f) => !heads(f), free: 1 },
  ...Object.fromEntries(AG.runHeads.variable.map(([k, t]): [string, FieldDef] => [k, { t, u: 'pc', post: 'of sales', when: heads, free: 1 }])),
  ...Object.fromEntries(AG.runHeads.fixed.map(([k, t]): [string, FieldDef] => [k, { t: `${t}, a month`, s: t, u: 'rs', when: heads, free: 1 }])),
  ...Object.fromEntries(AG.ratios.map((r): [string, FieldDef] => [`m.${r.id}`, { t: `${RATIO_T[r.id] ?? r.label}${r.least ? ', at least' : ', at most'}`, u: 'x', or: r.base.toFixed(2), free: 1 }])),
};

export const HINT: Record<string, string> = { cost: 'From your quotations. Leave a line empty if there is none.', sales: 'Each product or service, at full capacity.', running: 'Each loan from its sanction letter.', bank: 'Each lender sets its own. Yours may differ.' };
export const RATIO: Record<string, string> = { currentRatio: 'Current ratio', tolTnw: 'All debts to net worth', debtEquity: 'Term debt to net worth', dscrAverage: 'DSCR, average', dscrLowest: 'DSCR, lowest year', interestCover: 'Interest cover', facr: 'Fixed asset cover', securityCover: 'Security cover' };
export const LIST: Record<string, ListDef> = {
  '#draws': { key: 'draws', gap: /^d\./, one: 'draw', add: 'Add this draw', none: 'Drawn all at once', form: [['month', 'Drawn in', 'month'], ['pct', 'Share of the loan', 'pc']] },
  '#products': { key: 'products', gap: /^(products|p\.)/, one: 'product', add: 'Add this product', form: [['name', 'What it is', 'text'], ['unit', 'Sold by', 'unit'], ['units', 'Number a month', 'x'], ['price', 'Price, without GST', 'rs']] },
  '#cards': { key: 'cards', gap: /^(loans|c\.)/, one: 'loan', add: 'Add this loan', none: 'No loans running', form: [['amount', 'Loan amount when taken', 'rs'], ['rate', 'Interest rate', 'pc'], ['taken', 'Taken in', 'month'], ['tenure', 'Tenure', 'mo'], ['holiday', 'Moratorium', 'mo']] },
};
/** The levers under "Change it". The ones marked `more` wait behind one button. */
export const LEVERS: { g: string; k: string; t?: string; more?: 1 }[] = [
  { g: 'The loan', k: 'amount', t: 'Term loan' }, { g: 'The loan', k: 'years', t: 'Repayment period' }, { g: 'The loan', k: 'way' },
  { g: 'The loan', k: 'rate', t: 'Interest rate', more: 1 }, { g: 'The loan', k: 'holiday', t: 'Moratorium', more: 1 }, { g: 'The loan', k: 'wclimit', t: 'Working-capital limit', more: 1 }, { g: 'The loan', k: 'collateral', t: 'Collateral market value', more: 1 },
  { g: 'The business', k: 'use', t: 'Use of capacity, first year' }, { g: 'The business', k: 'sales', t: 'Sales a year' }, { g: 'The business', k: 'fixed', t: 'Fixed costs a month' },
  { g: 'The business', k: 'variable', t: 'Variable costs', more: 1 }, { g: 'Your money', k: 'cash', t: 'Your own money kept', more: 1 }, { g: 'Your money', k: 'unsecured', t: 'Unsecured loans', more: 1 },
];
/** What each ratio sets against what, in a line. */
export const PLAIN: Record<string, string> = { currentRatio: 'Stock, dues and cash against what is payable within a year', tolTnw: 'Everything owed against your own money', debtEquity: 'Long-term loans against your own money', dscrAverage: 'Cash earned against instalments and interest, over the loan', dscrLowest: 'The same, in the weakest year', interestCover: 'Profit against interest', facr: 'Machines and building against the loan left', securityCover: 'Security against the loans' };
export const SAFE: Record<string, string> = { sales: 'Safe up to a fall of ', costs: 'Safe up to a rise of ', rate: 'Safe up to ' };
export const TABS: Pair[] = [['change', 'Change it'], ['checks', 'Ratios'], ['stress', 'Sensitivity'], ['keep', 'Compare']];
export const TABS2: Pair[] = [['cover', 'Cover'], ['words', 'Words'], ['kind', 'Report type']];
export const TITLE = 'Project report';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthOut = (x?: string) => (x && /^\d{4}-\d{2}$/.test(x) ? `${MON[+x.slice(5) - 1]} ${x.slice(0, 4)}` : x ?? '');
export const UNIT: Record<U, { pre?: string; post?: string }> = { rs: { pre: '₹' }, pc: { post: '%' }, yr: { post: 'years' }, mo: { post: 'months' }, x: {}, text: {}, month: {}, pick: {}, day: { post: 'days' }, pcs: { post: '%' }, unit: {} };
export const tidyIn = (u: U, x: string) => { const t = x.trim(); if (u === 'rs') return AG.tidy(t); if (u === 'month') return AG.month(t) || t; if (u === 'pc' || u === 'yr' || u === 'mo' || u === 'x' || u === 'day') return t.replace(/[%a-zA-Z\s]+$/, ''); return t; };
export const out = (u: U, x: string) => {
  if (!x) return ''; if (u === 'rs') return AG.money(x) === undefined ? x : `₹${AG.tidy(x)}`; if (u === 'pc') return `${x}%`; if (u === 'yr') return `${x}${x === '1' ? ' year' : ' years'}`; if (u === 'day') return `${x} days`;
  if (u === 'pcs') return `${x.split(/[,\s]+/).filter(Boolean).join('%, ')}%`; if (u === 'mo') return x === '0' ? 'None' : `${x}${x === '1' ? ' month' : ' months'}`; if (u === 'month') return monthOut(x); return x;
};
export const base = (k: string) => { const o = FIELD[k]?.or; return typeof o === 'function' ? o() : o ?? ''; };
/** A rupee figure as the engine's own formatter writes it; and the same in lakh for a table of years. */
export const inr = (x: number) => `${x < -0.5 ? '−₹' : '₹'}${rupees(Math.abs(Math.round(x)))}`;
export const whole = (x: number) => rupees(Math.round(x));
export const lk = (x: number | null | undefined) => (x === null || x === undefined ? '' : Math.abs(x) < 500 ? '–' : x < 0 ? `(${rupees(-x / 1e5, 2)})` : rupees(x / 1e5, 2));
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const some = (o: object) => Object.values(o).some((x) => x);
/** The keypad a box opens (tests/keypad.test.ts): a rupee amount, a month or words take the full keyboard, a rate or a count its pad. */
export const padOf = (u: U): 'text' | 'decimal' | 'numeric' => (u === 'rs' || u === 'month' || u === 'text' || u === 'pcs' || u === 'unit' ? 'text' : u === 'pc' || u === 'x' ? 'decimal' : 'numeric');
