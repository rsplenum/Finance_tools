/**
 * The DSCR made new (NEW1, docs/WORKED-PAGE.md §4): what the worked page shows, built from the state and the engine's
 * preview, with no markup, so it is tested as data. Every figure comes from the engine (`preview`, `maxLoanAmount` by way
 * of `p.largest`, `dscrOptions` by way of `optionsOf`); this file only says them in words and marks whose each fact is.
 *
 * Ink, pencil, print (§3): a fact is ink once the borrower typed or confirmed it (`mine`), pencil while it is the
 * example's (to be replaced or confirmed before the paper is complete) or a stated assumption (may stand). Rule 14 as
 * Rahul read it (D-UX-358): a figure shows from the first fact, marked with what it leaves out.
 */
import { inr, lakhCrore, rs } from '../../../engine/util';
import { parseAmount } from '../../../engine/parse';
import { pastBase, profitFromParts, runningNeeds, type PastYear } from '../../../engine/dscr';
import { balanceAt, levelInstalment, monthAfter, months, monthsFrom, runningLoanTerms, type HolidayInterest, type RunningTerms } from '../../../engine/loan';
import { parseMonth } from '../../../engine/parse';
import type { Bar as MendBar } from '../../../engine/mend';
import {
  amountOf, BORROWER_CHOICES, changeLoan, estimateFy, frontDoor, growthAt, growthOf, setOf, latestChoices, monthShort, numberOf, pastYearsOf, pctText, preview, runningOf, tenureText, tidyAmount, withBorrower,
  withFrontNeeds, withYears, yearsOf, yearsText,
  type Preview, type RunningTermsText, type State, type StatementView,
} from './model';
import { optionsOf, setupOf, STEP, termOf, termWords, writeTerms, type Least } from './rounds';
import type { LinkTerms } from '../../../engine/dscr-linked';
import { N, STORY, W } from './words';
import { figureOf, misread } from '../words';
import { AMOUNT_RANGE, RATE_RANGE, TENURE_RANGE } from '../worked/scenarios';
import { chartFigure, chartScale } from '../money';
import { rateWords } from '../rates';

/**
 * The facts, in the order Simple mode asks them: who borrows, the business, the loans it already repays, then the new loan.
 * Every one is asked (Rahul, 21-11-2026, raising the count from eight to ten: "we cannot take any short cuts"): the interest
 * on working capital, each running loan by its terms and when the new loan is drawn and repaid are no longer assumed.
 * Twelve since PAPER1d (Rahul's points 7 and 8, 22-11-2026): the year of the latest audited figures, and whether to size
 * the loan on the last three audited years.
 */
export type FactId = 'borrower' | 'fy' | 'profit' | 'growth' | 'interest' | 'depreciation' | 'emis' | 'amount' | 'rate' | 'years' | 'repayment' | 'sizing'
  | 'books' | 'ahead';
/**
 * Every case (Rahul's seventh review, 22-11-2026, REV7). A business with audited accounts gives the latest audited year's
 * six lines (`books`, the two earlier years too when the loan is sized on them) and the years ahead (`ahead`): the engine
 * works the base figures from the books, so they are never asked again. A new business, with no accounts yet, gives this
 * year's estimate from its plan, as before. The sizing question comes early (point 8: "ask it first"), straight after the
 * year, as it sets how many years the books ask.
 */
export const AUDITED_WALK: FactId[] = ['borrower', 'fy', 'sizing', 'books', 'ahead', 'emis', 'amount', 'rate', 'years', 'repayment'];
export const PLAN_WALK: FactId[] = ['borrower', 'fy', 'profit', 'growth', 'interest', 'depreciation', 'emis', 'amount', 'rate', 'years', 'repayment'];
/** The walk for a case: the audited one once a year of audited accounts is given, else the plan's (a new business, the example). */
export const walkOf = (s: Pick<State, 'latestFy' | 'newBusiness'>): FactId[] => (s.latestFy && !s.newBusiness ? AUDITED_WALK : PLAN_WALK);
export const FACTS: FactId[] = ['borrower', 'fy', 'sizing', 'books', 'ahead', 'profit', 'growth', 'interest', 'depreciation', 'emis', 'amount', 'rate', 'years', 'repayment'];
/** The fy question's answer for a new business: no audited accounts yet. */
export const NEW_BUSINESS = 'new';
/** The facts a books or years-ahead answer gives (REV7): the base figures come with the books, the growth with the years ahead. */
export const GIVES: Partial<Record<FactId, FactId[]>> = { books: ['books', 'profit', 'interest', 'depreciation'], ahead: ['ahead', 'growth'] };
/** The question that sets a fact in a case's walk: on the audited walk the base figures open the books, the growth the years ahead. */
export const askedBy = (s: State, id: FactId): FactId => (walkOf(s).includes(id) ? id : (Object.keys(GIVES) as FactId[]).find((k) => GIVES[k]!.includes(id) && walkOf(s).includes(k)) ?? id);
/** Facts that may be nil: None answers them, and an empty box is none. */
export const NONE_FACTS: FactId[] = ['interest', 'depreciation', 'emis'];
/** The stated assumption (engine/data/defaults.json id) each question answers, no longer listed as filled in once asked. */
const ANSWERS: Partial<Record<FactId, string>> = { interest: 'interestNone', emis: 'otherLoans', repayment: 'loanStart' };
const asked = (s: State, id: FactId): State => {
  const a = ANSWERS[id];
  return a && !s.asked?.includes(a) ? { ...s, asked: [...(s.asked ?? []), a] } : s;
};

/** The page's whole state: the answers, which facts are the borrower's own, and the profit's parts when given in parts.
 * Kept on the device under a version. */
export interface Case { s: State; mine: FactId[]; parts?: string[] }
/** The version a kept case is stored under (`worked:dscr`); its history is in Worked.tsx. */
export const KEPT_VERSION = 4;

/**
 * The page opens empty (EMPTY1, Rahul, 26-11-2026: "should start empty"): the front door's stated assumptions and nothing
 * the borrower has not given. Each fact is asked; what is still unanswered is listed as needed (rule 14).
 */
export const blankCase = (month: string): Case => ({ s: frontDoor(month), mine: [] });

/**
 * A kept draft from before EMPTY1, whose unanswered facts held the old example's figures: those figures go, so nothing
 * stands in for a fact the borrower has not given; every answer kept stays.
 */
export function withoutExample(c: Case, month: string): Case {
  const b = frontDoor(month), not = (id: FactId) => !c.mine.includes(id);
  let s = c.s;
  if (not('borrower')) s = { ...s, borrower: b.borrower, modes: { ...s.modes, taxPct: b.modes.taxPct } };
  if (not('profit')) s = { ...s, cells: { ...s.cells, pbdit: b.cells.pbdit }, modes: { ...s.modes, pbdit: b.modes.pbdit } };
  if (not('growth')) s = { ...s, rates: { ...s.rates, pbdit: b.rates.pbdit } };
  if (not('amount')) s = { ...s, loan: { ...s.loan, amount: b.loan.amount } };
  if (not('rate')) s = { ...s, loan: { ...s.loan, ratePct: b.loan.ratePct } };
  if (not('years')) s = { ...s, loan: { ...s.loan, instalments: b.loan.instalments } };
  return { ...c, s };
}

/**
 * The worked case the tests hold (§7 NEW1: fictional, round figures, passes); never shown on the page (EMPTY1). A partnership firm earning ₹6,00,000 before
 * interest, depreciation and tax in its latest audited year (the one closed last March), sales growing 5% a year, borrows ₹12,00,000 at 12% over 5 years (60 EMIs), drawn
 * in `month`; no other loans, no depreciation. Worked twice in tests/dscr-worked.test.ts.
 */
export function exampleState(month: string): State {
  const s = withBorrower(frontDoor(month), 'firm');
  return {
    ...s, cells: { ...s.cells, pbdit: ['6,00,000'] }, modes: { ...s.modes, pbdit: 'grow' }, rates: { ...s.rates, pbdit: '5' },
    loan: { ...s.loan, amount: '12,00,000', ratePct: '12', instalments: '60' },
  };
}
export const exampleCase = (month: string): Case => ({ s: exampleState(month), mine: [] });

/**
 * The worked example as a borrower would type it on the plan's walk (EXAMPLE1): Rahul's fictional firm, a new business,
 * every question answered as the site check types it (profit 6 L growing 5%, no working-capital interest, depreciation or
 * running loans, 12 L at 12% over 5 years, drawn this month, repaid by EMI), and the paper's own two facts filled, so the
 * report and the paper show whole. Loaded only on a tap, never into the borrower's own case (LoadExample.tsx).
 */
export const EXAMPLE_NAME = { borrower: 'Asha Traders', lender: 'Any bank' };
/** `put`: a DSCR guide's workbench changes some of its answers (site/src/dscr/carry.ts). */
export function exampleLoaded(month: string, put: Partial<Record<'profit' | 'growth' | 'amount' | 'rate' | 'years', string>> = {}): Case {
  let s = blankCase(month).s;
  const a = { profit: '6 L', growth: '5', amount: '12 L', rate: '12', years: '5', ...put };
  const typed: [FactId, string][] = [['borrower', 'firm'], ['fy', NEW_BUSINESS], ['profit', a.profit], ['growth', a.growth], ['interest', ''], ['depreciation', ''], ['amount', a.amount], ['rate', a.rate]];
  for (const [id, t] of typed) s = writeFact(s, id, t);
  s = writeLoans(s, []);
  s = writeYears(s, { years: a.years, holiday: '0' });
  s = writeRepayment(s, { disbursed: month, repayment: 'emi' });
  return { s: { ...s, doc: { ...s.doc, ...EXAMPLE_NAME } }, mine: [...PLAN_WALK] };
}


/** A fact as its field holds it. */
export function factText(s: State, id: FactId): string {
  switch (id) {
    case 'profit': return s.cells.pbdit?.[0] ?? '';
    case 'growth': return s.rates.pbdit ?? '';
    case 'amount': return s.loan.amount;
    case 'rate': return s.loan.ratePct;
    case 'years': return yearsText(s.loan);
    case 'borrower': return s.borrower ?? '';
    case 'fy': return s.newBusiness ? NEW_BUSINESS : s.latestFy ?? '';
    // Answered on their own screens: the text is only compared.
    case 'books': return s.books ? JSON.stringify(s.past ?? {}) : '';
    case 'ahead': return s.ahead ? JSON.stringify([s.ahead, s.rates.pbdit ?? '']) : '';
    // Answered on its own screen: the text is only compared.
    case 'sizing': return !s.sizing ? '' : s.sizing.on ? JSON.stringify(s.sizing) : 'no';
    case 'interest': return !s.modes.interestOther || s.modes.interestOther === 'none' ? '' : s.cells.interestOther?.[0] ?? '';
    case 'depreciation': return s.modes.depreciation === 'none' ? '' : s.cells.depreciation?.[0] ?? '';
    // The loans running and the repayment are given on cards, not in one box: their text is only compared.
    case 'emis': return s.modes.otherLoans === 'emi' ? s.running[0]?.emi ?? '' : s.modes.otherLoans === 'terms' ? JSON.stringify(s.runningTerms ?? []) : '';
    case 'repayment': return [s.loan.disbursed, s.loan.repayment ?? ''].join(' ');
  }
}
/** A fact as compared, to tell which a change touched: the years carry the holiday and its interest (point 12). */
const factKey = (s: State, id: FactId) => (id === 'years' ? [yearsText(s.loan), s.loan.moratoriumMonths, s.loan.holidayInterest ?? ''].join(' ') : factText(s, id));

/** The largest figure a field takes: past it the figure is said back as not taken (twenty 9s, §4). */
const MOST: Partial<Record<FactId, number>> = { profit: 1e11, amount: AMOUNT_RANGE[1], interest: 1e11, depreciation: 1e11 };
const RANGE: Partial<Record<FactId, [number, number]>> = { years: [TENURE_RANGE[0] / 12, TENURE_RANGE[1] / 12], rate: [...RATE_RANGE], growth: [-50, 100] };

/** What is wrong with a fact as typed, in words, or undefined when it is taken. Empty is taken for EMIs and depreciation (none). */
export function factProblem(id: FactId, t: string): string | undefined {
  if (id === 'borrower' || id === 'emis' || id === 'repayment' || id === 'sizing' || id === 'books' || id === 'ahead') return undefined;
  if (id === 'fy') return /^\d{4}-\d{2}$/.test(t.trim()) || t.trim() === NEW_BUSINESS ? undefined : N.sheet.empty;
  if (!t.trim()) return NONE_FACTS.includes(id) ? undefined : N.sheet.empty;
  const money = id === 'profit' || id === 'amount' || id === 'interest' || id === 'depreciation';
  const n = money ? amountOf(t) : numberOf(t);
  if (n === undefined || !Number.isFinite(n)) return money ? N.sheet.notMoney(N.sheet.what[id]) : N.sheet.notNumber[id] ?? misread.number('the figure', '12');
  if (money) {
    if (n < 0 && id !== 'profit') return N.sheet.negative;
    if (n === 0 && id === 'amount') return N.sheet.zeroLoan;
    if (Math.abs(n) > (MOST[id] ?? Infinity)) return N.sheet.tooLarge;
    return undefined;
  }
  const [lo, hi] = RANGE[id] ?? [-Infinity, Infinity];
  return n < lo || n > hi ? N.sheet.range(lo, hi) : undefined;
}

/**
 * The profit question in its parts (Rahul, 21-11-2026): net profit after tax, interest, depreciation and tax, added by the
 * engine. Net profit is needed (a loss with a minus); the rest may be left empty. `at` is the part that is wrong.
 */
export function profitParts(parts: string[]): { text?: string; total?: string; problem?: string; at?: number } {
  const ns: (number | undefined)[] = [];
  for (let i = 0; i < 4; i++) {
    const t = parts[i]?.trim() ?? '';
    if (!t) { if (i === 0) return { problem: N.ask.parts.needPat, at: 0 }; ns.push(undefined); continue; }
    const n = amountOf(t);
    if (n === undefined || !Number.isFinite(n)) return { problem: N.sheet.notMoney(N.sheet.parts[i]), at: i };
    if (n < 0 && i > 0) return { problem: N.sheet.negative, at: i };
    if (Math.abs(n) > MOST.profit!) return { problem: N.sheet.tooLarge, at: i };
    ns.push(n);
  }
  const n = profitFromParts({ pat: ns[0]!, interest: ns[1], depreciation: ns[2], tax: ns[3] }), d = Number.isInteger(n) ? 0 : 2;
  if (Math.abs(n) > MOST.profit!) return { problem: N.sheet.tooLarge, at: 0 };
  return { text: inr(n, d), total: rs(n, d) };
}

/** Writes a fact as the front door does (`Calculator.tsx` FrontDoor), so For professionals shows it too. */
export function writeFact(s: State, id: FactId, t: string): State {
  switch (id) {
    case 'profit': return { ...s, cells: { ...s.cells, pbdit: [tidyAmount(t), ...(s.cells.pbdit ?? []).slice(1)] }, modes: { ...s.modes, pbdit: 'grow' } };
    case 'growth': return { ...s, rates: { ...s.rates, pbdit: t } };
    case 'amount': return { ...s, loan: { ...s.loan, amount: tidyAmount(t) } };
    case 'rate': return { ...s, loan: { ...s.loan, ratePct: t.replace(/%\s*$/, '').trim() } };
    case 'years': return { ...s, loan: withYears(s.loan, t) };
    case 'borrower': return withBorrower(s, t);
    // A new business has no audited year: its figures are this year's, from its plan (REV7).
    case 'fy': { if (t.trim() === NEW_BUSINESS) { const { latestFy: _, ...rest } = s; return { ...rest, newBusiness: true }; } return { ...s, latestFy: t.trim(), newBusiness: false }; }
    case 'sizing': case 'books': case 'ahead': return s;
    // Working-capital interest grows with sales unless Expert mode holds it the same (engine/data/defaults.json, interest).
    case 'interest': return asked(t.trim()
      ? { ...s, cells: { ...s.cells, interestOther: [tidyAmount(t), ...(s.cells.interestOther ?? []).slice(1)] }, modes: { ...s.modes, interestOther: s.modes.interestOther === 'same' ? 'same' : 'sales' } }
      : { ...s, modes: { ...s.modes, interestOther: 'none' } }, id);
    // None from the box; the loans themselves are written from their cards (`writeLoans`), the repayment by `writeRepayment`.
    case 'emis': return t.trim() ? s : asked({ ...s, modes: { ...s.modes, otherLoans: 'none' } }, id);
    case 'repayment': return s;
    case 'depreciation': return t.trim()
      ? { ...s, cells: { ...s.cells, depreciation: [tidyAmount(t), ...(s.cells.depreciation ?? []).slice(1)] }, modes: { ...s.modes, depreciation: 'same' } }
      : { ...s, modes: { ...s.modes, depreciation: 'none' } };
  }
}

/** Facts whose value differs between two states: what a change made in For professionals or by an option touched. */
export const changedFacts = (a: State, b: State) => FACTS.filter((id) => factKey(a, id) !== factKey(b, id) || (id === 'ahead' && JSON.stringify(setOf(a)) !== JSON.stringify(setOf(b))));
export const withMine = (mine: FactId[], add: FactId[]) => FACTS.filter((id) => mine.includes(id) || add.includes(id));

/** An amount for skimming: whole lakh or crore when it is one (₹6 lakh, ₹12.5 lakh), else every rupee. */
export function money(n: number): string {
  const r = Math.round(n);
  if (Math.abs(r) >= 1e5 && r % 1000 === 0) { try { return lakhCrore(r, { about: false }); } catch { /* every rupee */ } }
  return `₹${inr(r)}`;
}

/** An amount among the facts read back: every rupee, so that a column of them holds one form (Rahul, 27-12-2026, UX-99.5a). */
export const rupees = (n: number) => `₹${inr(Math.round(n))}`;

export type Kind = 'ink' | 'open' | 'assumed';
export interface FactView {
  id: FactId; kind: Kind; text: string; label: string; spoken: string;
  /** The words around the figure in the sentence. */
  before?: string; after?: string;
}
/** The sentence's order, which is not the ladder's. */
const SENTENCE: FactId[] = ['borrower', 'profit', 'fy', 'growth', 'interest', 'depreciation', 'emis', 'amount', 'rate', 'years', 'repayment', 'sizing'];
const kindOf = (id: FactId, mine: FactId[]): Kind => (mine.includes(id) ? 'ink' : 'open');

/**
 * The facts as two sentences (§4 part 5), the business first and the loan second: "A firm making ₹6 lakh a year before
 * interest, depreciation and tax, growing 5% a year; no working-capital interest and no depreciation; no other loans. It
 * borrows ₹12 lakh at 12% over 5 years, by EMI from the end of June 2027." The profit is named as what it is (Rahul,
 * 21-11-2026: the old "earning ₹9.39 crore a year" read as the firm's income, with the interest inside it).
 */
export function factsOf(c: Case): FactView[] {
  const { s, mine } = c, own = s.source !== 'plan';
  const n = (t: string) => amountOf(t);
  const who = BORROWER_CHOICES.find((b) => b.id === s.borrower);
  const months = numberOf(tenureText(s.loan));
  const wc = n(factText(s, 'interest')), dep = n(factText(s, 'depreciation')), loans = s.modes.otherLoans === 'terms' ? (s.runningTerms ?? []).length : 0;
  const first = yearsOf(s).firstInstalment, how = N.facts.how[(s.loan.repayment ?? 'emi') as keyof typeof N.facts.how] ?? N.facts.how.emi;
  const hol = numberOf(s.loan.moratoriumMonths) ?? 0;
  const g = growthAt(s);
  const shown: Partial<Record<FactId, { text: string; before?: string; after?: string }>> = {
    borrower: { text: who ? N.who[who.id as keyof typeof N.who] : N.who.none },
    profit: own ? { text: N.facts.ownYears, before: ' with ' } : { text: n(factText(s, 'profit')) === undefined ? '—' : rupees(n(factText(s, 'profit'))!), before: ' making ', after: N.facts.before },
    fy: { text: s.latestFy ? `FY ${s.latestFy}` : '—', before: ' in ' },
    growth: { text: g === undefined ? '—%' : pctText(g), before: ', growing ', after: ' per year' },
    interest: wc ? { text: rupees(wc), before: '; ', after: N.facts.wc } : { text: N.facts.noWc, before: '; ' },
    depreciation: dep ? { text: rupees(dep), before: ' and ', after: N.facts.depreciation } : { text: N.facts.noDep, before: ' and ' },
    emis: s.modes.otherLoans === 'emi' ? { text: `${rupees(n(s.running[0]?.emi ?? '') ?? 0)} per month`, before: '; ', after: `${N.facts.onOther}.` }
      : { text: loans ? N.facts.loans(loans) : N.facts.noLoans, before: '; ', after: '.' },
    amount: { text: n(s.loan.amount) === undefined ? '—' : rupees(n(s.loan.amount)!), before: ' It borrows ' },
    rate: { text: `${s.loan.ratePct || '—'}%`, before: ' at ' },
    years: { text: months === undefined ? '—' : termWords(months), before: ' over ' },
    repayment: { text: first ? N.facts.from(how, hol, monthShort(first)) : how, before: ', ', after: '.' },
    sizing: { text: s.sizing?.on ? N.facts.sized : N.facts.notSized, before: ' ', after: '.' },
  };
  // The year only once given, and the sizing only when asked for: the example has neither, so its sentence reads as before.
  const ids = SENTENCE.filter((id) => !(own && (id === 'growth' || id === 'fy')) && !(id === 'fy' && !c.s.latestFy) && !(id === 'sizing' && !c.s.sizing?.on));
  return ids.map((id) => {
    const kind = own && id === 'profit' ? 'ink' : kindOf(id, mine), v = shown[id]!;
    return { id, kind, ...v, label: N.label[id], spoken: `${N.label[id]}: ${v.text}, ${N.kindSpoken[kind]}` };
  });
}

/** The questions not yet answered (rule 14): the page stays provisional until each is (EMPTY1). */
export const unanswered = (c: Case) => walkOf(c.s).filter((id) => id !== 'sizing' && !c.mine.includes(id) && !(c.s.source !== 'plan' && (id === 'profit' || id === 'growth' || id === 'fy')));

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The mark beside the reading (rule 14, D-UX-358): what is still needed. Undefined once every question is answered. */
export function markOf(c: Case): string | undefined {
  const left = unanswered(c);
  if (!left.length) return undefined;
  return N.mark.part(list(left.map((id) => N.name[id])));
}

export type ReadingState = 'carries' | 'short' | 'cannot' | 'wait';
/** The answer drawn (Rahul, 22-11-2026, point 2): who, the few words before the one figure, the figure, the words after;
 * and the engine's two amounts for the bar under it (the most it carries, the amount asked). */
/** `cash` (DSCR8 C3, D-12 points 6 and 25): the cash check named under the answer, its finding or that none is made. */
export interface Hero { who: string; lead: string; figure: string; tail?: string; most?: number; asked: number; signed?: boolean; cash?: { text: string; checked: boolean; short?: boolean } }
export interface Reading { state: ReadingState; text: string; banker?: string; hero?: Hero }

/** The page's preview: the engine's, with what the front door leaves unanswered listed as needed. */
export function previewOf(s: State): Preview {
  return withFrontNeeds(s, preview(s), yearsOf(s).years[0]);
}

/** The reading (§4 part 2): the cash first, the banker's term second; three states, never a bare ratio. */
export function readingOf(c: Case, p: Preview): Reading {
  const r = readingFrom(c, p), l = p.cashLine;
  if (!r.hero || !l) return r;
  return { ...r, hero: { ...r.hero, cash: { text: l.checked ? l.text : W.cashLine.pageOpen, checked: l.checked, ...(l.short ? { short: true } : {}) } } };
}
/** A sign between the most it supports and the amount asked only when the rounded figure, as printed, still stands on the
 * same side of the exact amount (EQN1 review): about ₹12 lakh against ₹11,99,800 asked is said in words, never with `<`. */
export function signedAgainst(most: number, asked: number): boolean {
  const back = parseAmount(lakhCrore(most).replace(/^about /, '').replace(/[₹,]/g, ''));
  return back !== undefined && back !== asked && most !== asked && (back > asked) === (most > asked);
}

function readingFrom(c: Case, p: Preview): Reading {
  const { s } = c;
  if (p.blocked) return { state: 'wait', text: p.blocked };
  if (p.needs.length || !p.statement || !p.verdict) return { state: 'wait', text: N.reading.wait(list(p.needs.map((x) => rateWords(x).replace(/\.$/, '').toLowerCase()))) };
  // One amount (the owner, 22-11-2026): the lowest of the years ahead and, when asked, the audited years and the security.
  const asked = amountOf(s.loan.amount) ?? 0, most = p.one?.amount ?? p.largest?.amount;
  const who = N.reading.yours;
  const t = s.target, banker = p.average && p.lowest
    ? N.reading.banker(p.average, p.lowest, p.verdict.rows?.some((r) => r.id === 'minimum' && !r.ok) ? p.lowestYear ?? '' : '', t.average.trim() && t.minimum.trim() ? [t.average, t.minimum] : undefined) : undefined;
  // The figure as said (about ₹13.69 lakh): its "about" goes with the words before it, the figure stands alone.
  const said = (n: number) => { const t = lakhCrore(n); return t.startsWith('about ') ? { lead: ' about', figure: t.slice(6) } : { lead: '', figure: t }; };
  const signed = (n: number) => signedAgainst(n, asked);
  if (p.verdict.meets && !(p.one && p.one.limits.length > 1 && p.one.amount < asked)) {
    if (most && most > asked) {
      const f = said(most);
      return { state: 'carries', text: N.reading.carriesMore(who, lakhCrore(most), money(asked), signed(most)), banker, hero: { who, lead: N.hero.upTo + f.lead, figure: f.figure, tail: N.hero.more(money(asked)), most, asked, signed: signed(most) } };
    }
    return { state: 'carries', text: N.reading.carries(who, money(asked)), banker, hero: { who, lead: N.hero.carries, figure: money(asked), tail: N.hero.asked, ...(most ? { most } : {}), asked } };
  }
  if (most && most > 0) {
    const f = said(most);
    return { state: 'short', text: N.reading.short(who, lakhCrore(most), money(asked), signed(most)), banker, hero: { who, lead: N.hero.only + f.lead, figure: f.figure, tail: N.hero.of(money(asked)), most, asked, signed: signed(most) } };
  }
  return { state: 'cannot', text: N.reading.cannot(who), banker };
}

/** One year of the picture: the cash the business has for the loan against what it must repay, on one scale. */
export interface Bar { fy: string; cash: number; service: number; cashText: string; serviceText: string; tight: boolean; part?: string; counted: boolean }
/** The bars' figures (UX-43.10): in lakh or crore by the largest of every year's, audited and ahead, one unit for all. */
export function barsScale(p: Preview) {
  const st = p.statement, line = (id: string) => st?.lines.find((l) => l.id === id)?.n ?? [];
  return chartScale([...line('available'), ...line('service'), ...Object.values(p.past?.proForma?.years ?? {}).flatMap((y) => [y.availableN, y.withN])]);
}
function shortOf(p: Preview) {
  const s = barsScale(p);
  return (n: number) => chartFigure(n, s);
}
export function barsOf(p: Preview): Bar[] {
  const st = p.statement;
  if (!st) return [];
  const cash = st.lines.find((l) => l.id === 'available'), service = st.lines.find((l) => l.id === 'service');
  if (!cash?.n || !service?.n) return [];
  const inLakh = shortOf(p);
  return st.years.map((fy, i) => ({
    fy, cash: cash.n![i] ?? 0, service: service.n![i] ?? 0, cashText: inLakh(cash.n![i] ?? 0), serviceText: inLakh(service.n![i] ?? 0),
    tight: fy === p.lowestYear, part: p.partYears?.[fy], counted: st.counted[i] !== false,
  }));
}

/** The audited years before the projected ones in the same bars (DSCR7, point 3): each year's cash as in the books against
 * its debt service with the new loan's fullest twelve months added, so its DSCR is the pro forma one, the actual beside it.
 * Every figure the engine's (engine/past-size.ts proFormaPast); only the short text is set here. */
export interface PastBar extends Bar { ratio: string; actual?: string; meets?: boolean }
export function pastBarsOf(p: Preview): PastBar[] {
  const pf = p.past?.proForma;
  if (!pf) return [];
  const inLakh = shortOf(p);
  return Object.entries(pf.years).map(([fy, y]) => ({
    fy, cash: y.availableN, service: y.withN, cashText: inLakh(y.availableN), serviceText: inLakh(y.withN), tight: false, counted: true,
    ratio: y.proForma, ...(y.actual ? { actual: y.actual } : {}), ...(y.meets !== undefined ? { meets: y.meets } : {}),
  }));
}

/** A whole option that works (D-UX-346), as was → becomes; applied in one tap. */
export interface OptionCard { id: string; title: string; terms: LinkTerms; rows: { label: string; was?: string; now: string }[]; more: string; extra: string; least?: Least;
  /** The plan's own DSCR by year and the level it is read against (MEND1b): a small copy of the check's chart. */
  bars?: MendBar[]; level?: number;
  /** Why the plan's loan sits just under the largest the answer names (POL4b): the engine's figure, taken down to a whole step. */
  note?: string }
export function optionsFor(s: State, p: Preview): OptionCard[] {
  const u = setupOf(s);
  if (!u) return [];
  const was: Record<string, string> = {
    'Tenure': termOf(u.c, u.typed.instalments), 'The loan': rs(u.typed.amount), 'Margin money': 'None',
    'Each instalment': p.loanLine?.instalment.replace(/^EMI /, '') ?? '', 'Total interest': p.loanLine?.totalInterest ?? '',
  };
  // The answer names the largest loan exactly (about ₹9.11 lakh); a plan writes it in whole steps (₹9,10,000), and says so.
  const most = p.one?.amount ?? p.largest?.amount;
  const under = (a: number) => (most !== undefined && a < most && most - a < STEP ? N.options.under(rs(a), lakhCrore(most), rs(STEP)) : undefined);
  return optionsOf(u, u.typed.amount).map((o) => ({
    id: o.id, title: o.title, terms: o.terms, more: o.more, extra: o.extra, ...(o.least ? { least: o.least } : {}), bars: o.bars, ...(o.level !== undefined ? { level: o.level } : {}),
    ...(under(o.terms.amount) ? { note: under(o.terms.amount) } : {}),
    rows: o.lines.filter(([label]) => label !== 'Total repayment').map(([label, now]) => ({ label, now, ...(was[label] && was[label] !== now ? { was: was[label] } : {}) })),
  }));
}
export const applyOption = (c: Case, o: { terms: LinkTerms }): Case => {
  const s = writeTerms(c.s, o.terms);
  return { s, mine: withMine(c.mine, changedFacts(c.s, s)) };
};

export type NextKind = 'own' | 'continue' | 'options' | 'change' | 'paper';
/** The one next step (§4 part 4): the borrower's own figures, the options when it falls short, else the paper. */
export function nextOf(c: Case, r: Reading, options: number): { kind: NextKind; label: string } {
  // Once the borrower has begun, the walk comes first: ways to make it work are only worth offering on their own facts.
  const left = unanswered(c);
  if (left.length && c.mine.length) return { kind: 'continue', label: N.next.continue(N.name[left[0]]) };
  if (r.state === 'short' || r.state === 'cannot') return options ? { kind: 'options', label: N.next.options } : { kind: 'change', label: N.next.change };
  if (r.state === 'wait') return { kind: 'change', label: N.next.change };
  if (left.length) return { kind: 'own', label: N.next.own };
  return { kind: 'paper', label: N.next.paper };
}

/** What the paper must say while a question is unanswered: listed as still needed, so every file is Provisional (rule 14). */
export const unansweredNeeds = (c: Case) => unanswered(c).map((id) => N.needs(N.name[id]));

// ---- The loans already running, each on a card (Rahul, 21-11-2026, points 9 and 14; 22-11-2026, point 13) ----

/**
 * A loan already running, asked at its minimum (point 13): the amount when taken, the rate, the month taken, the whole
 * tenure and the holiday inside it in months, and the holiday's interest when there was a holiday. The engine works out
 * the balance today and every instalment from these. How it is repaid is EMI every month, a stated assumption
 * (engine/data/defaults.json `runningEmi`), until another way is picked.
 */
export interface LoanCard {
  amount: string; rate: string; taken: string; tenure: string; holiday: string;
  holidayInterest?: HolidayInterest; repayment?: 'emi' | 'monthly' | 'quarterly';
}
export const NEW_CARD: LoanCard = { amount: '', rate: '', taken: '', tenure: '', holiday: '0' };

const ym = ({ year, month }: { year: number; month: number }) => `${year}-${String(month).padStart(2, '0')}`;
/** 'YYYY-MM' `k` months after `m` (before it when negative). */
export const plusMonths = (m: string, k: number) => ym(monthAfter(m, k));
const cardPer = (r?: LoanCard['repayment']) => (r === 'quarterly' ? 3 : 1);
/** The holiday on a card, in whole months (0 when none or not understood). */
export const cardHoliday = (c: LoanCard) => { const h = numberOf(c.holiday); return h !== undefined && Number.isInteger(h) && h > 0 ? h : 0; };
/** The months of a card's first and last instalment, as the engine lays them: the first `holiday + period − 1` months
 * after the month taken (engine/loan.ts, `months`), the last at the end of the tenure. */
export function cardMonths(c: LoanCard): { first: string; last: string } | undefined {
  const n = numberOf(c.tenure);
  if (!c.taken || n === undefined || !Number.isInteger(n) || n < 1) return undefined;
  return { first: plusMonths(c.taken, cardHoliday(c) + cardPer(c.repayment) - 1), last: plusMonths(c.taken, n - 1) };
}

/** A card as the engine's terms: by the amount when taken, from the month taken. */
export function termsOfCard(c: LoanCard): RunningTermsText {
  const h = cardHoliday(c);
  return {
    by: 'amount', figure: c.amount.trim() ? tidyAmount(c.amount) : '', ratePct: c.rate, start: c.taken, tenure: c.tenure.trim(), holiday: c.holiday.trim() || '0',
    repayment: c.repayment ?? 'emi', ...(c.repayment ? {} : { repaymentAssumed: true }), ...(h > 0 && c.holidayInterest ? { holidayInterest: c.holidayInterest } : {}),
  };
}

/** A loan running by its terms, as a card. One given by its balance (Expert mode, or a card kept before point 13)
 * is given by the amount when taken, which the engine works back from the balance. */
export function cardOf(t: RunningTermsText): LoanCard {
  const card: LoanCard = {
    amount: t.by === 'amount' ? t.figure : '', rate: t.ratePct, taken: parseMonth(t.start) ?? '', tenure: t.tenure, holiday: t.holiday || '0',
    ...(t.repayment && !t.repaymentAssumed ? { repayment: t.repayment } : {}), ...(t.holidayInterest ? { holidayInterest: t.holidayInterest } : {}),
  };
  if (t.by !== 'balance') return card;
  const r = runningOf(t);
  if (runningNeeds(r).length) return card;
  return { ...card, amount: tidyAmount(String(Math.round(runningLoanTerms(r as RunningTerms).amount))) };
}

/** The cards on the page: the loans running by their terms, none when they are not given so. */
export const cardsOf = (s: State): LoanCard[] => (s.modes.otherLoans === 'terms' ? (s.runningTerms ?? []).map(cardOf) : []);

/** The loans running written from their cards; none when there are none. Either way the question is answered. */
export function writeLoans(s: State, cards: LoanCard[]): State {
  return asked({ ...s, modes: { ...s.modes, otherLoans: cards.length ? 'terms' : 'none' }, runningTerms: cards.map(termsOfCard) }, 'emis');
}

export type CardField = keyof LoanCard | 'card';
/** What a card still needs, field by field, in plain words: the first one is shown under its field. */
export function cardProblems(c: LoanCard, now: string): { at: CardField; text: string }[] {
  const W = N.loans.need, out: { at: CardField; text: string }[] = [], a = amountOf(c.amount), r = numberOf(c.rate);
  const n = numberOf(c.tenure), h = c.holiday.trim() ? numberOf(c.holiday) : 0;
  if (!c.amount.trim()) out.push({ at: 'amount', text: W.amount });
  else if (a === undefined) out.push({ at: 'amount', text: N.sheet.notMoney('the original loan amount') });
  else if (a <= 0) out.push({ at: 'amount', text: W.amountZero });
  else if (a > AMOUNT_RANGE[1]) out.push({ at: 'amount', text: N.sheet.tooLarge });
  if (!c.rate.trim()) out.push({ at: 'rate', text: W.rate });
  else if (r === undefined || r < RATE_RANGE[0] || r > RATE_RANGE[1]) out.push({ at: 'rate', text: N.sheet.range(...RATE_RANGE) });
  if (!c.taken) out.push({ at: 'taken', text: W.taken });
  if (!c.tenure.trim()) out.push({ at: 'tenure', text: W.tenure });
  else if (n === undefined || !Number.isInteger(n) || n < 1 || n > 360) out.push({ at: 'tenure', text: W.tenureWhole });
  if (h === undefined || !Number.isInteger(h) || h < 0) out.push({ at: 'holiday', text: W.holiday });
  if (out.length) return out;
  if (monthsFrom(c.taken, now) < 0) return [{ at: 'taken', text: W.takenLater }];
  if ((h as number) >= (n as number)) return [{ at: 'holiday', text: W.holidayLong }];
  if ((h as number) > 0 && !c.holidayInterest) return [{ at: 'holidayInterest', text: W.holidayInterest }];
  if (monthsFrom(now, (cardMonths(c) as { last: string }).last) < 0) return [{ at: 'tenure', text: W.repaidBy }];
  if (c.repayment === 'quarterly' && ((n as number) - (h as number)) % 3) return [{ at: 'tenure', text: W.quarters }];
  // The engine's own checks last, for anything the plain ones above let through.
  return runningNeeds(runningOf(termsOfCard(c))).map((text) => ({ at: 'card' as const, text }));
}

/** A card read back by the engine, to set beside the statement: the instalment its terms give, how many are left, and
 * the balance at the start of this month. */
export interface CardRead {
  /** The EMI, or the principal of each instalment for equal principal. */
  instalment: number; style: 'emi' | 'equal-principal'; quarterly: boolean;
  total: number; left: number; holiday: number; balance: number; first: string; last: string;
}
export function cardRead(c: LoanCard, now: string): CardRead | undefined {
  if (cardProblems(c, now).length) return undefined;
  const t = runningLoanTerms(runningOf(termsOfCard(c)) as RunningTerms), rows = months(t), m = cardMonths(c) as { first: string; last: string };
  return {
    instalment: levelInstalment(t), style: t.style === 'emi' ? 'emi' : 'equal-principal', quarterly: t.frequency === 'quarterly',
    total: t.instalments, left: rows.filter((x) => x.instalment && monthsFrom(now, x.month) >= 0).length, holiday: cardHoliday(c),
    balance: balanceAt(t, monthsFrom(c.taken, now)), ...m,
  };
}

// ---- The new loan: the years with the holiday (point 12), and its start and repayment (point 11) ----

/** Over how many years, the holiday inside them, and the holiday's interest (Rahul, 22-11-2026, point 12). */
export interface YearsAnswer { years: string; holiday: string; holidayInterest?: HolidayInterest }
export const yearsAnswerOf = (s: State, mine: boolean): YearsAnswer => ({
  // Not yet given, the holiday box stands empty (EMPTY1, MODE4: the one form shows it on opening) and counts as none, the front door's stated assumption.
  years: mine ? yearsText(s.loan) : '', holiday: mine ? s.loan.moratoriumMonths || '0' : '', ...(mine && s.loan.holidayInterest ? { holidayInterest: s.loan.holidayInterest } : {}),
});
/** Written as the front door does: the holiday first, then the years as the whole tenure in whole instalments after it. */
export function writeYears(s: State, a: YearsAnswer): State {
  const h = numberOf(a.holiday) ?? 0;
  const { holidayInterest: _, ...was } = s.loan;
  const loan = { ...was, moratoriumMonths: a.holiday.trim() || '0', ...(h > 0 && a.holidayInterest ? { holidayInterest: a.holidayInterest } : {}) };
  return { ...s, loan: withYears(loan, a.years) };
}
export function yearsProblems(a: YearsAnswer): { at: keyof YearsAnswer; text: string }[] {
  const W = N.repay.need, y = factProblem('years', a.years), h = a.holiday.trim() ? numberOf(a.holiday) : 0, n = numberOf(a.years);
  if (y) return [{ at: 'years', text: y }];
  if (h === undefined || !Number.isInteger(h) || h < 0) return [{ at: 'holiday', text: W.holiday }];
  if (n !== undefined && h >= n * 12) return [{ at: 'holiday', text: W.tooLong(termWords(Math.round(n * 12))) }];
  if (h > 0 && !a.holidayInterest) return [{ at: 'holidayInterest', text: W.holidayInterest }];
  return [];
}

export type Repayment = NonNullable<State['loan']['repayment']>;
/** When the new loan is drawn and how it is repaid. */
export interface RepaymentAnswer { disbursed: string; repayment?: Repayment }
export const repaymentOf = (s: State): RepaymentAnswer => ({ disbursed: parseMonth(s.loan.disbursed) ?? '', ...(s.loan.repayment ? { repayment: s.loan.repayment } : {}) });
/** Written as the loan changes on the page: the whole tenure kept, the instalments worked from it (`changeLoan`). Quarterly
 * instalments after the holiday must be whole quarters: the tenure is then rounded to them, as the years question does. */
export function writeRepayment(s: State, a: RepaymentAnswer): State {
  let loan = changeLoan(s.loan, { disbursed: a.disbursed, ...(a.repayment ? { repayment: a.repayment } : {}) });
  if (!loan.instalments && yearsText(loan)) loan = withYears(loan, String(numberOf(tenureText(loan))! / 12));
  return asked({ ...s, loan }, 'repayment');
}
/** What the answer still needs, in plain words: the field and the words. */
export function repaymentProblems(a: RepaymentAnswer): { at: keyof RepaymentAnswer; text: string }[] {
  const W = N.repay.need;
  if (!a.disbursed) return [{ at: 'disbursed', text: W.disbursed }];
  if (!a.repayment) return [{ at: 'repayment', text: W.repayment }];
  return [];
}

// ---- Sizing on the last three audited years (point 8), and the books (REV7) ----

/** The lines asked for each audited year (REV7): the six a lender takes from the accounts, the finance cost in its two parts. */
export const SIZING_KEYS = ['pbt', 'tax', 'depreciation', 'interestTL', 'interestOther', 'principalTL'] as const;
export type SizingKey = typeof SIZING_KEYS[number];
/** The sizing answer: whether to size on the audited years, and with yes the security's value and the LTV. */
export interface SizingAnswer { on?: boolean; value: string; ltvPct: string }
const SIZE_YEARS = 3;
const blankYear = (): Record<SizingKey, string> => ({ pbt: '', tax: '', depreciation: '', interestTL: '', interestOther: '', principalTL: '' });
/** The audited years the books ask, latest first: the latest alone, or the last three when the loan is sized on them. */
export const sizingYears = (s: State): string[] => pastYearsOf(s.sizing?.on ? SIZE_YEARS : 1, yearsOf(s).years[0], s.latestFy).reverse();
export function sizingOf(s: State, mine: boolean): SizingAnswer {
  const t = s.sizing;
  return { ...(mine && t ? { on: t.on } : {}), value: t?.value ?? '', ltvPct: t?.ltvPct ?? '' };
}
export function writeSizing(s: State, a: SizingAnswer): State {
  if (!a.on) return { ...s, sizing: { on: false, value: a.value, ltvPct: a.ltvPct } };
  return { ...s, sizing: { on: true, value: a.value.trim() ? tidyAmount(a.value) : '', ltvPct: a.ltvPct.replace(/%\s*$/, '').trim() } };
}
export type SizingField = 'value' | 'ltvPct' | 'on';
export function sizingProblems(a: SizingAnswer): { at: SizingField; text: string }[] {
  const W = N.size.need, out: { at: SizingField; text: string }[] = [];
  if (a.on === undefined) return [{ at: 'on', text: W.on }];
  if (!a.on) return [];
  const v = amountOf(a.value), l = numberOf(a.ltvPct);
  if (!a.value.trim()) out.push({ at: 'value', text: W.value });
  else if (v === undefined || v <= 0) out.push({ at: 'value', text: N.sheet.notMoney('the value of the security') });
  if (!a.ltvPct.trim()) out.push({ at: 'ltvPct', text: W.ltv });
  else if (l === undefined || l <= 0 || l > 100) out.push({ at: 'ltvPct', text: N.sheet.range(1, 100) });
  return out;
}

/** The books (REV7): each audited year's six lines, the latest first; one year, or three when the loan is sized on them. */
export interface BooksAnswer { years: Record<SizingKey, string>[] }
export function booksOf(s: State): BooksAnswer {
  const n = s.sizing?.on ? SIZE_YEARS : 1, past = s.past, kept = past?.count ?? 0;
  // The past years' cells are kept latest first (`pastCell`). A finance cost kept whole from before shows as the term loans' less the rest.
  return { years: Array.from({ length: n }, (_, i) => {
    const y = blankYear();
    if (i < kept) for (const k of SIZING_KEYS) y[k] = past?.cells[k]?.[i] ?? '';
    return y;
  }) };
}
/** The latest year as the engine reads it: an empty box stays missing, one not understood stays wrong (never 0). */
const latestOf = (a: BooksAnswer, fy: string): PastYear => {
  const y: PastYear = { fy }, t = a.years[0];
  for (const k of SIZING_KEYS) if (t[k].trim()) y[k] = amountOf(t[k]) ?? NaN;
  return y;
};
/**
 * The books written to the state: the past years (latest first, as `pastCell` reads them) and, from the latest, the base
 * year's figures, worked by the engine (`pastBase`): its profit before interest, depreciation and tax, its depreciation and
 * its working-capital interest. They are the projection's start (`auditedGap`), never asked again.
 */
export function writeBooks(s: State, a: BooksAnswer): State {
  const cells: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(s.past?.cells ?? {})) if (k !== 'financeCost') cells[k] = (v ?? []).slice(0, a.years.length);
  for (const k of SIZING_KEYS) cells[k] = a.years.map((y) => (y[k].trim() ? tidyAmount(y[k]) : ''));
  const next: State = { ...s, past: { count: a.years.length, cells }, books: true };
  const base = pastBase(latestOf(a, s.latestFy ?? ''));
  if (!('pbdit' in base)) return next;
  const say = (n: number) => inr(n, Number.isInteger(n) ? 0 : 2);
  const at = (key: string, n: number) => [say(n), ...(s.cells[key] ?? []).slice(1)];
  return asked({
    ...next,
    cells: { ...s.cells, pbdit: at('pbdit', base.pbdit), depreciation: at('depreciation', base.depreciation), interestOther: at('interestOther', base.interestOther) },
    modes: { ...s.modes, pbdit: 'grow', depreciation: base.depreciation ? 'same' : 'none',
      interestOther: !base.interestOther ? 'none' : s.modes.interestOther === 'same' ? 'same' : 'sales' },
  }, 'interest');
}
export type BooksField = `${SizingKey}-${number}`;
export function booksProblems(a: BooksAnswer): { at: BooksField; text: string }[] {
  const W = N.size.need, out: { at: BooksField; text: string }[] = [];
  a.years.forEach((y, i) => {
    for (const k of SIZING_KEYS) {
      const t = y[k].trim(), v = amountOf(t);
      if (!t) out.push({ at: `${k}-${i}`, text: W.line });
      else if (v === undefined) out.push({ at: `${k}-${i}`, text: N.sheet.notMoney(figureOf(N.size.lines[k])) });
      else if (v < 0 && k !== 'pbt' && k !== 'tax') out.push({ at: `${k}-${i}`, text: N.sheet.negative });
      else if (Math.abs(v) > 1e11) out.push({ at: `${k}-${i}`, text: N.sheet.tooLarge });
    }
  });
  return out;
}
/** The base year as the engine works it from the latest audited year's lines, to show under them as they are typed. */
export function booksBase(a: BooksAnswer, fy: string): { pbdit: string; depreciation: string; interestOther: string } | undefined {
  const b = pastBase(latestOf(a, fy));
  return 'pbdit' in b ? { pbdit: signedMoney(b.pbdit), depreciation: money(b.depreciation), interestOther: money(b.interestOther) } : undefined;
}
const signedMoney = (n: number) => `${n < 0 ? '−' : ''}${money(Math.abs(n))}`;

/** The years ahead (REV7): this year's estimate of profit before interest, depreciation and tax, or the growth a year. */
export interface AheadAnswer { by?: 'estimate' | 'growth'; estimate: string; growth: string }
export const aheadOf = (s: State, mine: boolean): AheadAnswer => ({
  ...(mine && s.ahead ? { by: s.ahead.by } : {}), estimate: s.ahead?.estimate ?? '', growth: mine ? s.rates.pbdit ?? '' : '',
});
export function writeAhead(s: State, a: AheadAnswer): State {
  const ahead = { by: a.by ?? 'growth', estimate: a.estimate.trim() ? tidyAmount(a.estimate) : '' };
  return { ...s, ahead, ...(ahead.by === 'growth' ? { rates: { ...s.rates, pbdit: a.growth.trim() } } : {}), modes: { ...s.modes, pbdit: 'grow' } };
}
export type AheadField = keyof AheadAnswer;
/** A loss in the audited year leaves nothing for an estimate to grow from: the growth is asked instead. */
export const aheadLoss = (s: State) => { const b = amountOf(s.cells.pbdit?.[0]); return b !== undefined && b <= 0; };
export function aheadProblems(s: State, a: AheadAnswer): { at: AheadField; text: string }[] {
  const W = N.ahead.need;
  if (!a.by) return [{ at: 'by', text: W.by }];
  if (a.by === 'estimate') {
    if (aheadLoss(s)) return [{ at: 'by', text: N.ahead.loss }];
    const v = amountOf(a.estimate);
    if (!a.estimate.trim()) return [{ at: 'estimate', text: W.estimate }];
    if (v === undefined) return [{ at: 'estimate', text: N.sheet.notMoney('the estimate') }];
    if (Math.abs(v) > MOST.profit!) return [{ at: 'estimate', text: N.sheet.tooLarge }];
    return [];
  }
  const problem = factProblem('growth', a.growth);
  return problem ? [{ at: 'growth', text: problem }] : [];
}
/** The growth the estimate implies, as the engine works it, for the line under the box: undefined until it can. */
export function aheadRead(s: State, a: AheadAnswer): string | undefined {
  if (a.by !== 'estimate' || !a.estimate.trim()) return undefined;
  const g = growthOf({ ...s, ahead: { by: 'estimate', estimate: a.estimate } }).pct, fy = s.latestFy;
  return g === undefined || !fy ? undefined : N.ahead.implied(pctText(g), fy);
}
export { estimateFy };

/** Working-capital interest more than all the interest in the profit's parts cannot be (point 10). */
export function interestProblem(c: Case, t: string): string | undefined {
  const all = c.parts ? amountOf(c.parts[1] ?? '') : undefined, wc = amountOf(t);
  return all !== undefined && wc !== undefined && wc > all ? N.ask.interestMore(money(all)) : undefined;
}

// ---- The statement on a phone: a row a year (UX-14) ----

/** The statement turned for a narrow sheet: a row a year, the few columns a lender reads first, in one stated unit. */
export interface TallView {
  unit: string; tight: boolean; cols: { id: string; head: string; small?: string }[];
  rows: { fy: string; part: boolean; counted: boolean; cells: string[]; ratio: string }[];
  total?: { cells: string[]; ratio: string };
}
/**
 * Every cell is the engine's own number (`Line.n`, `Line.total.n`), set in crore, lakh or rupees by the size of the
 * largest; the ratios are the statement's own texts. Nothing is worked here. Absent while a line carries no numbers.
 */
export function tallOf(st: StatementView, parts: Record<string, string> = {}): TallView | undefined {
  const line = (id: string) => st.lines.find((l) => l.id === id);
  const dscr = line('dscr'), picked = (['pbdit', 'tax', 'available', 'service'] as const).map((id) => ({ id, l: line(id) })).filter((x) => x.l?.n);
  if (!dscr || !picked.some((x) => x.id === 'available') || !picked.some((x) => x.id === 'service')) return undefined;
  const big = Math.max(0, ...picked.flatMap((x) => (x.l!.n ?? []).map((v) => Math.abs(v ?? 0))));
  const [unit, by] = big >= 1e9 ? ['₹ crore', 1e7] : big >= 1e5 ? ['₹ lakh', 1e5] : ['rupees', 1];
  const sc = (v?: number) => (v === undefined ? '' : by === 1 ? inr(v) : (v / by).toFixed(2));
  const T = STORY.paper.tall;
  return {
    unit: T.unit(unit), tight: by === 1,
    cols: [...picked.map((x) => ({ id: x.id, ...T.cols[x.id] })), { id: 'dscr', ...T.cols.dscr }],
    rows: st.years.map((fy, i) => ({ fy, part: !!parts[fy], counted: st.counted[i] !== false, cells: picked.map((x) => sc(x.l!.n![i])), ratio: dscr.values[i] ?? '' })),
    ...(st.total ? { total: { cells: picked.map((x) => sc(x.l!.total?.n)), ratio: dscr.total?.text ?? '' } } : {}),
  };
}
