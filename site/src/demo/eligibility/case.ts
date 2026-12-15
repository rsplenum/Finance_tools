/**
 * The eligibility demo's adapter: a home loan to buy a ready home, one applicant. The questions shown are the engine's
 * own list (`questions`), in this page's words; the answer is the engine's (`checkedEligibility`), and the ways to make the
 * loan asked fit are the engine's (`eligMendOf`). Nothing here works out an amount: FIGURES names where each one comes from.
 */
import { questions, WAY_RULES, type EligInput, type Question, type WayId } from '../../../../engine/eligibility';
import { checkedEligibility } from '../../../../engine/eligibility-check';
import { eligMendOf, eligPlansLeft, type EligLockId, type EligMend, type EligPlan } from '../../../../engine/mend-elig';
import DEFAULTS from '../../../../engine/data/defaults.json';
import { amountOf, numberOf, plainWhy } from '../kit/format';
import type { Field, StatedLine, StepView } from '../kit/types';

export type Answers = Record<string, string>;
const YES_NO = [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }];
const yn = (s?: string) => (s === 'yes' ? true : s === 'no' ? false : undefined);

/** Today as the engine reads it. */
export const todayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** The engine's input from what was typed. The page's scope (a home loan for a ready home, one applicant) is the page. */
export function inputOf(a: Answers, today = todayOf()): EligInput {
  const A = (k: string) => (a[k] === undefined ? undefined : amountOf(a[k])), N = (k: string) => (a[k] === undefined ? undefined : numberOf(a[k]));
  const kind = a.kind as 'salary' | 'business' | undefined;
  const ticks = { verifiable: yn(a.verifiable), continuous: yn(a.continuous) };
  const line = kind === 'salary'
    ? { kind, ...ticks, amount: A('gross'), deductions: A('deductions'), hasVariable: yn(a.hasVariable), variable: A('variable'), hasBonus: yn(a.hasBonus), bonus: { all3: yn(a.bonusAll3), amount: A('bonus') } }
    : kind === 'business' ? { kind, ...ticks, amount: A('profit'), depreciation: A('depreciation') } : undefined;
  const emi = A('emi'), running = a.emi === undefined ? undefined : emi !== undefined && emi > 0;
  const inBooks = yn(a.loanInBooks);
  return {
    today, loan: 'home', purpose: 'ready', joint: false,
    applicants: [{
      ...(a.dob ? { dob: a.dob } : {}), ...(N('retireAge') !== undefined ? { retireAge: N('retireAge') } : {}),
      incomes: line ? [line as never] : [],
      ...(a.itrTax !== undefined ? { itr: { tax: A('itrTax'), total: A('itrTotal') } } : {}),
    }],
    ...(running !== undefined ? { anyRunning: running } : {}),
    ...(running ? { loans: [{ emi, pays: a.loanPays as 'all' | 'part' | undefined, part: A('loanPart'), inBooks, amount: A('loanAmount'), balance: A('loanBalance'), opened: a.loanOpened || undefined } as never] } : {}),
    ...(a.letting !== undefined ? { letting: yn(a.letting) } : {}),
    ...(a.home ? { home: a.home as 'own-live' | 'own-away' | 'none' } : {}),
    ...(A('letRent') !== undefined ? { letRent: A('letRent') } : {}), ...(A('letValue') !== undefined ? { letValue: A('letValue') } : {}),
    asset: { value: A('value'), marginPct: N('margin') },
    ...(N('rate') !== undefined ? { ratePct: N('rate') } : {}),
    ...(N('years') ? { years: N('years') } : {}),
    ...(A('wanted') ? { wanted: A('wanted') } : {}),
    ...(a.repay ? { repay: a.repay as WayId } : {}),
  } as EligInput;
}

/** Each field this page can ask, by its id, in the page's own words. */
const FIELDS: Record<string, Omit<Field, 'value' | 'id'>> = {
  dob: { label: 'When were you born?', kind: 'date' },
  kind: { label: 'How do you earn?', kind: 'choice', choices: [{ id: 'salary', label: 'A salary' }, { id: 'business', label: 'A business of my own' }] },
  verifiable: { label: 'Can you prove it with salary slips or returns?', kind: 'choice', choices: YES_NO, hint: 'Salary slips and Form 16, or tax returns and accounts' },
  continuous: { label: 'Has it come in each of the last three years, and does it go on?', kind: 'choice', choices: YES_NO },
  retireAge: { label: 'At what age does your employer retire you?', kind: 'age', unit: 'years' },
  gross: { label: 'What is your gross salary a month?', kind: 'amount' },
  deductions: { label: 'What comes off it on the slip each month?', kind: 'amount', hint: 'Tax, provident fund, professional tax', none: 'Nothing' },
  hasVariable: { label: 'Is part of your pay variable?', kind: 'choice', choices: YES_NO },
  variable: { label: 'How much variable pay a month, on average?', kind: 'amount' },
  hasBonus: { label: 'Do you get a yearly bonus?', kind: 'choice', choices: YES_NO },
  bonusAll3: { label: 'Did it come in each of the last three years?', kind: 'choice', choices: YES_NO },
  bonus: { label: "What was last year's bonus?", kind: 'amount' },
  profit: { label: 'What profit before tax did the business make last year?', kind: 'amount', hint: 'From your latest tax return' },
  depreciation: { label: "How much depreciation was in that year's accounts?", kind: 'amount', none: 'None' },
  itrTax: { label: 'How much tax did that return show?', kind: 'amount', none: 'None' },
  itrTotal: { label: 'What gross total income did that return show?', kind: 'amount' },
  emi: { label: 'How much do you pay in EMIs now, a month?', kind: 'amount', none: 'None', hint: 'Every loan you repay: home, car, personal' },
  loanPays: { label: 'Do you pay all of it yourself?', kind: 'choice', choices: [{ id: 'all', label: 'All of it' }, { id: 'part', label: 'Part of it' }] },
  loanPart: { label: 'How much of it do you pay a month?', kind: 'amount' },
  loanInBooks: { label: "Is that loan in the business's accounts?", kind: 'choice', choices: YES_NO },
  loanAmount: { label: 'How much was borrowed on it?', kind: 'amount' },
  loanBalance: { label: 'How much is still owed on it?', kind: 'amount' },
  loanOpened: { label: 'When was it taken?', kind: 'month' },
  value: { label: 'What does the home cost?', kind: 'amount' },
  margin: { label: 'What share of the price must you pay yourself?', kind: 'pct', unit: '%', hint: "The lender's margin" },
  letting: { label: 'Will you let the new home out?', kind: 'choice', choices: YES_NO },
  home: { label: 'Do you own a home now?', kind: 'choice', choices: [{ id: 'own-live', label: 'Yes, and I live in it' }, { id: 'own-away', label: 'Yes, but I live elsewhere' }, { id: 'none', label: 'No' }] },
  letRent: { label: 'What rent do you expect a month?', kind: 'amount', optional: 'Not known' },
  letValue: { label: 'What is the new home worth on the market?', kind: 'amount' },
  rate: { label: 'What interest rate does the lender offer?', kind: 'pct', unit: '% a year' },
  years: { label: 'Over how many years would you repay?', kind: 'years', unit: 'years', optional: 'The longest allowed' },
  wanted: { label: 'How much do you want to borrow?', kind: 'amount', optional: 'Not sure yet' },
};

/** This page's five steps, and which engine questions each holds. */
const STEPS: { id: string; title: string; ids: string[] }[] = [
  { id: 'you', title: 'You', ids: ['dob', 'kind', 'verifiable', 'continuous', 'retireAge'] },
  { id: 'income', title: 'Your income', ids: ['gross', 'deductions', 'hasVariable', 'variable', 'hasBonus', 'bonusAll3', 'bonus', 'profit', 'depreciation', 'itrTax', 'itrTotal'] },
  { id: 'loans', title: 'Loans you repay now', ids: ['emi', 'loanPays', 'loanPart', 'loanInBooks', 'loanAmount', 'loanBalance', 'loanOpened'] },
  { id: 'home', title: 'The home', ids: ['value', 'margin', 'letting', 'home', 'letRent', 'letValue'] },
  { id: 'loan', title: 'The loan', ids: ['rate', 'years', 'wanted'] },
];
export const STEP_COUNT = STEPS.length;

/** The page's field ids the engine's list holds now: the streams question opens into its four, the running loan's first
 * two into one. Optional engine questions this page does not ask are left to the engine's stated assumption. */
function asked(qs: Question[], a: Answers): Set<string> {
  const out = new Set<string>();
  for (const q of qs) {
    if (q.id === 'streams') { out.add('kind'); if (a.kind) { out.add('verifiable'); out.add('continuous'); } if (a.kind === 'salary') out.add('retireAge'); }
    else if (q.id === 'anyRunning' || q.id === 'loanEmi') out.add('emi');
    else if (q.id in FIELDS) out.add(q.id);
  }
  // A salary's yes or no on variable pay and a bonus leaves the engine's list once answered no: it stays to be read back.
  if (a.kind === 'salary' && out.has('gross')) for (const k of ['hasVariable', 'hasBonus']) if (a[k]) out.add(k);
  return out;
}

const ASSUMED = (DEFAULTS as unknown as { assumptions: { id: string; shown: string; why?: string; reason?: string; what?: string }[] }).assumptions;
const statedLine = (id: string): StatedLine | undefined => { const x = ASSUMED.find((s) => s.id === id); return x && { id, shown: x.shown, why: plainWhy(x.why ?? x.reason ?? ''), ...(x.what ? { what: x.what } : {}) }; };
/** Where each engine stand-in shows: under the step whose fact it stands for. */
const STATED_AT: Record<string, string> = { runningEnd: 'loans', profitYear: 'income', rentNil: 'home', lastPay: 'income', pensionTax: 'income' };

/** The steps as the engine's list stands with these answers. A step shows once every step before it is answered. */
export function stepsOf(a: Answers, today?: string): StepView[] {
  const I = inputOf(a, today), qs = questions(I).flatMap((s) => s.questions), ids = asked(qs, a);
  const e = checkedEligibility(I);
  const assumedIds: string[] = 'assumed' in e ? (e.assumed as string[]) : [];
  return STEPS.map((s) => {
    const fields: Field[] = s.ids.filter((id) => ids.has(id)).map((id) => ({ id, ...FIELDS[id], value: a[id] ?? '', isNone: FIELDS[id].none !== undefined && a[id] === '0' }));
    const done = fields.every((f) => f.optional !== undefined || f.value !== '');
    const stated = assumedIds.filter((x) => (STATED_AT[x] ?? 'loan') === s.id).map(statedLine).filter((x): x is StatedLine => Boolean(x));
    return { id: s.id, title: s.title, fields, stated, done: done && fields.length > 0 };
  });
}

/** One bar of the picture: a month of income and where it goes, on one rupee scale. */
export interface MonthStrip { key: 'largest' | 'wanted'; title: string; income: number; parts: { key: 'keep' | 'running' | 'emi' | 'left'; label: string; amount: number }[]; short?: number; fits: boolean }
export interface EligResult {
  provisional: boolean; missing: string[];
  largest?: number; months?: number; firstEmi?: number; interest?: number; limit?: 'income' | 'property'; main?: WayId; mainLabel?: string;
  strips: MonthStrip[]; wanted?: { amount: number; fits: boolean; emi: number; months: number };
  mend?: EligMend; schedule: { year: string; interest: number; principal: number; paid: number; closing: number }[];
  stated: StatedLine[];
  /** The other ways of repaying the engine worked, closed on the screen. */
  others: { id: WayId; label: string; largest: number; first: number; months: number }[];
}

export function resultOf(a: Answers, today?: string): EligResult {
  const I = inputOf(a, today), e = checkedEligibility(I) as ReturnType<typeof checkedEligibility> & Record<string, unknown>;
  const out: EligResult = { provisional: Boolean(e.provisional), missing: (e.missing as string[]) ?? [], strips: [], schedule: [], others: [], stated: ((e.assumed as string[]) ?? []).map(statedLine).filter((x): x is StatedLine => Boolean(x)) };
  const main = e.main as WayId | undefined, ways = e.ways as Record<string, { largest: number; months: number; first: number; interest: number; schedule?: { years?: { year: string; interest: number; principal: number; paid: number; closing: number }[] } }> | undefined;
  const w = main && ways?.[main];
  if (out.provisional || !w) return out;
  out.largest = w.largest; out.months = w.months; out.firstEmi = w.first; out.interest = w.interest; out.limit = e.limit as 'income' | 'property'; out.main = main;
  out.mainLabel = WAY_RULES.find((r) => r.id === main)?.label;
  out.schedule = w.schedule?.years ?? [];
  out.others = Object.entries(ways ?? {}).filter(([k, v]) => k !== main && v && typeof v.largest === 'number')
    .map(([k, v]) => ({ id: k as WayId, label: WAY_RULES.find((r) => r.id === k)?.label ?? k, largest: v.largest, first: v.first, months: v.months }));
  const sp = e.split as { keep: number; running: number; emi: number; left: number; income: number } | undefined;
  if (sp) out.strips.push({ key: 'largest', title: 'A month at the largest loan', income: sp.income, fits: true, parts: [
    { key: 'keep', label: 'Left for you', amount: sp.keep }, { key: 'running', label: 'EMIs now', amount: sp.running },
    { key: 'emi', label: 'New EMI', amount: sp.emi }, { key: 'left', label: 'Spare', amount: sp.left }] });
  const wd = e.wanted as { amount: number; fits: boolean; emi: number; months: number; income: number; running: number } | undefined;
  if (wd && sp) {
    out.wanted = { amount: wd.amount, fits: wd.fits, emi: wd.emi, months: wd.months };
    const mend = eligMendOf(I, e as never);
    out.mend = mend;
    const short = mend?.bars?.length ? Math.max(...mend.bars.map((b) => b.short)) : undefined;
    out.strips.push({ key: 'wanted', title: 'A month at the loan you asked', income: wd.income, fits: wd.fits, short: short && short > 0 ? short : undefined, parts: [
      { key: 'keep', label: 'Left for you', amount: sp.keep }, { key: 'running', label: 'EMIs now', amount: wd.running }, { key: 'emi', label: 'New EMI', amount: wd.emi }] });
  }
  return out;
}

/** The plans the engine offers, less those a lock rules out. */
export const plansLeft = (m: EligMend | undefined, locks: EligLockId[]): EligPlan[] => (m ? eligPlansLeft(m.plans, locks) : []);
/** A plan taken: the answers it changes. */
export function applyPlan(a: Answers, p: EligPlan): Answers {
  if (p.id === 'smaller') return { ...a, wanted: String(p.amount) };
  if (p.id === 'longer') return { ...a, years: String(p.years ?? Math.ceil(p.months / 12)) };
  return { ...a, repay: p.way ?? '' };
}
export const wayLabel = (id?: WayId) => WAY_RULES.find((r) => r.id === id)?.label ?? '';
export { type EligPlan, type EligLockId };

/** What a missing fact is called on the screen. */
export const MISSING_WORDS: Record<string, string> = {
  income: 'your income', age: 'your date of birth', retire: 'your retirement age', running: 'the EMIs you pay now', rate: 'the interest rate',
  value: "the home's cost", margin: 'the share you pay yourself', ticks: 'whether your income is proved and steady', let: 'whether you will let the home', taxes: 'the tax on your return',
};

/** The figure map: every figure the eligibility demo shows, and the engine function and field it comes from. */
export const FIGURES: Record<string, string> = {
  'Largest loan': 'checkedEligibility(input).ways[main].largest',
  'Its EMI, period, interest': 'ways[main].first, .months, .interest',
  'What sets the limit': 'checkedEligibility(input).limit',
  'Strip "largest loan": income, left for you, EMIs now, new EMI, spare': 'checkedEligibility(input).split.income, .keep, .running, .emi, .left',
  'Strip "loan you asked": income, EMIs now, new EMI': 'checkedEligibility(input).wanted.income, .running, .emi; split.keep',
  'Strip "loan you asked": short ₹ a month': 'eligMendOf(input, e).bars[].short (the largest)',
  'Fits or short': 'checkedEligibility(input).wanted.fits',
  'Plans': 'eligMendOf(input, e).plans[] (amount, own, months, first, interest, way, years), filtered by eligPlansLeft(plans, locks)',
  'Repayment schedule': 'ways[main].schedule.years[] (interest, principal, paid, closing)',
  'Stated assumptions': 'checkedEligibility(input).assumed → engine/data/defaults.json assumptions[id].shown, .why',
  'Which questions show': 'questions(input)',
};
