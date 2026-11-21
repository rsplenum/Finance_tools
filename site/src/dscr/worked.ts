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
import { profitFromParts, runningNeeds } from '../../../engine/dscr';
import { balanceAt, levelInstalment, monthAfter, months, monthsFrom, runningLoanTerms, type HolidayInterest, type RunningTerms } from '../../../engine/loan';
import { parseMonth } from '../../../engine/parse';
import {
  amountOf, BORROWER_CHOICES, changeLoan, frontDoor, monthShort, numberOf, preview, runningOf, tenureText, tidyAmount, withBorrower, withFrontNeeds, withYears, yearsOf, yearsText,
  type Preview, type RunningTermsText, type State,
} from './model';
import { optionsOf, setupOf, termWords, writeTerms } from './rounds';
import type { LinkTerms } from '../../../engine/dscr-linked';
import { N } from './words';

/**
 * The facts, in the order Simple mode asks them: who borrows, the business, the loans it already repays, then the new loan.
 * Every one is asked (Rahul, 21-11-2026, raising the count from eight to ten: "we cannot take any short cuts"): the interest
 * on working capital, each running loan by its terms and when the new loan is drawn and repaid are no longer assumed.
 */
export type FactId = 'borrower' | 'profit' | 'growth' | 'interest' | 'depreciation' | 'emis' | 'amount' | 'rate' | 'years' | 'repayment';
export const WALK: FactId[] = ['borrower', 'profit', 'growth', 'interest', 'depreciation', 'emis', 'amount', 'rate', 'years', 'repayment'];
export const FACTS: FactId[] = WALK;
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

/**
 * The example (§7 NEW1: fictional, round figures, passes). A partnership firm earning ₹6,00,000 a year before
 * interest, depreciation and tax, sales growing 5% a year, borrows ₹12,00,000 at 12% over 5 years (60 EMIs), drawn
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

const perYear = (s: State) => (s.loan.repayment === 'quarterly' ? 4 : 12);

/** A fact as its field holds it. */
export function factText(s: State, id: FactId): string {
  switch (id) {
    case 'profit': return s.cells.pbdit?.[0] ?? '';
    case 'growth': return s.rates.pbdit ?? '';
    case 'amount': return s.loan.amount;
    case 'rate': return s.loan.ratePct;
    case 'years': return yearsText(s.loan);
    case 'borrower': return s.borrower ?? '';
    case 'interest': return !s.modes.interestOther || s.modes.interestOther === 'none' ? '' : s.cells.interestOther?.[0] ?? '';
    case 'depreciation': return s.modes.depreciation === 'none' ? '' : s.cells.depreciation?.[0] ?? '';
    // The loans running and the repayment are given on cards, not in one box: their text is only compared.
    case 'emis': return s.modes.otherLoans === 'emi' ? s.running[0]?.emi ?? '' : s.modes.otherLoans === 'terms' ? JSON.stringify(s.runningTerms ?? []) : '';
    case 'repayment': return [s.loan.disbursed, s.loan.moratoriumMonths, s.loan.repayment ?? '', s.loan.holidayInterest ?? ''].join(' ');
  }
}

/** The largest figure a field takes: past it the figure is said back as not taken (twenty 9s, §4). */
const MOST: Partial<Record<FactId, number>> = { profit: 1e11, amount: 1e11, interest: 1e11, depreciation: 1e11 };
const RANGE: Partial<Record<FactId, [number, number]>> = { years: [0.25, 30], rate: [0.01, 40], growth: [-50, 100] };

/** What is wrong with a fact as typed, in words, or undefined when it is taken. Empty is taken for EMIs and depreciation (none). */
export function factProblem(id: FactId, t: string): string | undefined {
  if (id === 'borrower' || id === 'emis' || id === 'repayment') return undefined;
  if (!t.trim()) return NONE_FACTS.includes(id) ? undefined : N.sheet.empty;
  const money = id === 'profit' || id === 'amount' || id === 'interest' || id === 'depreciation';
  const n = money ? amountOf(t) : numberOf(t);
  if (n === undefined || !Number.isFinite(n)) return money ? N.sheet.notMoney : N.sheet.notNumber;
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
    if (n === undefined || !Number.isFinite(n)) return { problem: N.sheet.notMoney, at: i };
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
    // Working-capital interest grows with sales unless Professional mode holds it the same (engine/data/defaults.json, interest).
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
export const changedFacts = (a: State, b: State) => FACTS.filter((id) => factText(a, id) !== factText(b, id));
export const withMine = (mine: FactId[], add: FactId[]) => FACTS.filter((id) => mine.includes(id) || add.includes(id));

/** An amount for skimming: whole lakh or crore when it is one (₹6 lakh, ₹12.5 lakh), else every rupee. */
export function money(n: number): string {
  const r = Math.round(n);
  if (Math.abs(r) >= 1e5 && r % 1000 === 0) { try { return lakhCrore(r, { about: false }); } catch { /* every rupee */ } }
  return `₹${inr(r)}`;
}

export type Kind = 'ink' | 'example' | 'assumed';
export interface FactView {
  id: FactId; kind: Kind; text: string; label: string; spoken: string;
  /** The words around the figure in the sentence. */
  before?: string; after?: string;
}
/** The sentence's order, which is not the ladder's. */
const SENTENCE: FactId[] = ['borrower', 'profit', 'growth', 'interest', 'depreciation', 'emis', 'amount', 'rate', 'years', 'repayment'];
const kindOf = (id: FactId, mine: FactId[]): Kind => (mine.includes(id) ? 'ink' : 'example');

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
  const shown: Record<FactId, { text: string; before?: string; after?: string }> = {
    borrower: { text: who ? N.who[who.id as keyof typeof N.who] : N.who.none },
    profit: own ? { text: N.facts.ownYears, before: ' with ' } : { text: n(factText(s, 'profit')) === undefined ? '—' : money(n(factText(s, 'profit'))!), before: ' making ', after: N.facts.before },
    growth: { text: `${factText(s, 'growth') || '—'}%`, before: ', growing ', after: ' a year' },
    interest: wc ? { text: money(wc), before: '; ', after: N.facts.wc } : { text: N.facts.noWc, before: '; ' },
    depreciation: dep ? { text: money(dep), before: ' and ', after: N.facts.depreciation } : { text: N.facts.noDep, before: ' and ' },
    emis: s.modes.otherLoans === 'emi' ? { text: `${money(n(s.running[0]?.emi ?? '') ?? 0)} a month`, before: '; ', after: `${N.facts.onOther}.` }
      : { text: loans ? N.facts.loans(loans) : N.facts.noLoans, before: '; ', after: '.' },
    amount: { text: n(s.loan.amount) === undefined ? '—' : money(n(s.loan.amount)!), before: ' It borrows ' },
    rate: { text: `${s.loan.ratePct || '—'}%`, before: ' at ' },
    years: { text: months === undefined ? '—' : termWords(months), before: ' over ' },
    repayment: { text: first ? N.facts.from(how, hol, monthShort(first)) : how, before: ', ', after: '.' },
  };
  const ids = own ? SENTENCE.filter((id) => id !== 'growth') : SENTENCE;
  return ids.map((id) => {
    const kind = own && id === 'profit' ? 'ink' : kindOf(id, mine), v = shown[id];
    return { id, kind, ...v, label: N.label[id], spoken: `${N.label[id]}: ${v.text}, ${N.kindSpoken[kind]}` };
  });
}

/** What the reading still rests on (rule 14): the facts that are the example's. */
export const exampleFacts = (c: Case) => WALK.filter((id) => !c.mine.includes(id) && !(c.s.source !== 'plan' && (id === 'profit' || id === 'growth')));

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The mark beside the reading: whose the figures are (§3, rule 14). Undefined once nothing is the example's. */
export function markOf(c: Case): string | undefined {
  const left = exampleFacts(c);
  if (!left.length) return undefined;
  const yours = FACTS.filter((id) => c.mine.includes(id));
  if (!yours.length) return N.mark.example;
  return N.mark.part(list(yours.map((id) => N.name[id])), list(left.map((id) => N.name[id])));
}

export type ReadingState = 'carries' | 'short' | 'cannot' | 'wait';
export interface Reading { state: ReadingState; text: string; banker?: string }

/** The page's preview: the engine's, with what the front door leaves unanswered listed as needed. */
export function previewOf(s: State): Preview {
  return withFrontNeeds(s, preview(s), yearsOf(s).years[0]);
}

/** The reading (§4 part 2): the cash first, the banker's term second; three states, never a bare ratio. */
export function readingOf(c: Case, p: Preview): Reading {
  const { s } = c;
  if (p.blocked) return { state: 'wait', text: p.blocked };
  if (p.needs.length || !p.statement || !p.verdict) return { state: 'wait', text: N.reading.wait(list(p.needs.map((x) => x.replace(/\.$/, '').toLowerCase()))) };
  const asked = amountOf(s.loan.amount) ?? 0, most = p.largest?.amount;
  const noun = BORROWER_CHOICES.find((b) => b.id === s.borrower) ? N.noun[s.borrower as keyof typeof N.noun] : N.noun.none;
  const who = c.mine.length || s.source !== 'plan' ? N.reading.yours : N.reading.example(noun);
  const t = s.target, banker = p.average && p.lowest
    ? N.reading.banker(p.average, p.lowest, p.lowestYear ?? '', t.average.trim() && t.minimum.trim() ? [t.average, t.minimum] : undefined) : undefined;
  if (p.verdict.meets) {
    return { state: 'carries', text: most && most > asked ? N.reading.carriesMore(who, lakhCrore(most), money(asked)) : N.reading.carries(who, money(asked)), banker };
  }
  if (most && most > 0) return { state: 'short', text: N.reading.short(who, lakhCrore(most), money(asked)), banker };
  return { state: 'cannot', text: N.reading.cannot(who), banker };
}

/** One year of the picture: the cash the business has for the loan against what it must repay, on one scale. */
export interface Bar { fy: string; cash: number; service: number; cashText: string; serviceText: string; tight: boolean; part?: string; counted: boolean }
const inLakh = (n: number) => (n / 1e5).toFixed(2);
export function barsOf(p: Preview): Bar[] {
  const st = p.statement;
  if (!st) return [];
  const cash = st.lines.find((l) => l.id === 'available'), service = st.lines.find((l) => l.id === 'service');
  if (!cash?.n || !service?.n) return [];
  return st.years.map((fy, i) => ({
    fy, cash: cash.n![i] ?? 0, service: service.n![i] ?? 0, cashText: inLakh(cash.n![i] ?? 0), serviceText: inLakh(service.n![i] ?? 0),
    tight: fy === p.lowestYear, part: p.partYears?.[fy], counted: st.counted[i] !== false,
  }));
}

/** A whole option that works (D-UX-346), as was → becomes; applied in one tap. */
export interface OptionCard { id: string; title: string; terms: LinkTerms; rows: { label: string; was?: string; now: string }[]; more: string }
export function optionsFor(s: State, p: Preview): OptionCard[] {
  const u = setupOf(s);
  if (!u) return [];
  const per = 12 / perYear(s), was: Record<string, string> = {
    'Repay over': termWords(u.typed.instalments * per), 'The loan': rs(u.typed.amount), 'Your own money': 'None',
    'Each instalment': p.loanLine?.instalment.replace(/^EMI /, '') ?? '', 'Interest over the loan': p.loanLine?.totalInterest ?? '',
  };
  return optionsOf(u, u.typed.amount).map((o) => ({
    id: o.id, title: o.title, terms: o.terms, more: o.more,
    rows: o.lines.filter(([label]) => label !== 'Total you pay out').map(([label, now]) => ({ label, now, ...(was[label] && was[label] !== now ? { was: was[label] } : {}) })),
  }));
}
export const applyOption = (c: Case, o: OptionCard): Case => {
  const s = writeTerms(c.s, o.terms);
  return { s, mine: withMine(c.mine, changedFacts(c.s, s)) };
};

export type NextKind = 'own' | 'continue' | 'options' | 'change' | 'paper';
/** The one next step (§4 part 4): the borrower's own figures, the options when it falls short, else the paper. */
export function nextOf(c: Case, r: Reading, options: number): { kind: NextKind; label: string } {
  // Once the borrower has begun, the walk comes first: ways to make it work are only worth offering on their own facts.
  const left = exampleFacts(c);
  if (left.length && c.mine.length) return { kind: 'continue', label: N.next.continue(N.name[left[0]]) };
  if (r.state === 'short' || r.state === 'cannot') return options ? { kind: 'options', label: N.next.options } : { kind: 'change', label: N.next.change };
  if (r.state === 'wait') return { kind: 'change', label: N.next.change };
  if (left.length) return { kind: 'own', label: N.next.own };
  return { kind: 'paper', label: N.next.paper };
}

/** What the paper must say while a fact is the example's: listed as still needed, so every file is marked (§3). */
export const exampleNeeds = (c: Case) => exampleFacts(c).map((id) => N.needs(N.name[id]));

// ---- The loans already running, each on a card (Rahul, 21-11-2026, points 9 and 14) ----

/**
 * A loan already running as the borrower reads it off the loan statement: the balance today, the rate, how it is repaid,
 * the month it was taken and the months of the first and last instalment, and the holiday's interest when there was a
 * holiday. From these the engine lays out its interest and principal year by year, so the interest on term loans is
 * known apart from the working capital's (point 10), and each loan ends when its own last instalment falls.
 */
export interface LoanCard {
  balance: string; rate: string; repayment?: 'emi' | 'monthly' | 'quarterly'; taken: string; first: string; last: string;
  holidayInterest?: HolidayInterest;
  /** The month the balance was read; kept while the balance is unchanged, so a case kept for a month stays true. */
  asOf?: string;
}
export const NEW_CARD: LoanCard = { balance: '', rate: '', taken: '', first: '', last: '' };

const ym = ({ year, month }: { year: number; month: number }) => `${year}-${String(month).padStart(2, '0')}`;
/** 'YYYY-MM' `k` months after `m` (before it when negative). */
export const plusMonths = (m: string, k: number) => ym(monthAfter(m, k));
const cardPer = (r?: LoanCard['repayment']) => (r === 'quarterly' ? 3 : 1);
/** The holiday on a card: the months from taken to the first instalment, beyond one instalment period. */
export const cardHoliday = (c: LoanCard) => (c.taken && c.first ? Math.max(0, monthsFrom(c.taken, c.first) - cardPer(c.repayment)) : 0);

/**
 * A card as the engine's terms. The engine's first instalment falls `holiday + period − 1` months after the month drawn
 * (engine/loan.ts, `months`), so the month drawn is set back from the first instalment by that much: the instalments then
 * fall in the very months on the statement, the first to the last. A balance is read at the start of this month; a loan
 * whose schedule starts after this month (taken this month) is given by its amount, which is still its balance.
 */
export function termsOfCard(c: LoanCard, now: string): RunningTermsText {
  const base: RunningTermsText = {
    figure: c.balance.trim() ? tidyAmount(c.balance) : '', ratePct: c.rate, start: '', tenure: '', holiday: '',
    ...(c.repayment ? { repayment: c.repayment } : {}), taken: c.taken, first: c.first, last: c.last,
  };
  if (!c.taken || !c.first || !c.last) return { ...base, by: 'balance', asOf: c.asOf ?? now };
  const p = cardPer(c.repayment), holiday = cardHoliday(c), start = plusMonths(c.first, -(holiday + p - 1));
  const later = monthsFrom(now, start) > 0;
  return {
    ...base, ...(later ? { by: 'amount' } : { by: 'balance', asOf: c.asOf ?? now }),
    start, tenure: String(monthsFrom(start, c.last) + 1), holiday: String(holiday),
    ...(holiday > 0 && c.holidayInterest ? { holidayInterest: c.holidayInterest } : {}),
  };
}

/** A loan running by its terms, as a card: the months as typed when they still give these terms, else read from them. */
export function cardOf(t: RunningTermsText, now: string): LoanCard {
  const kept: LoanCard = {
    balance: t.figure, rate: t.ratePct, ...(t.repayment ? { repayment: t.repayment } : {}), taken: t.taken ?? '', first: t.first ?? '', last: t.last ?? '',
    ...(t.holidayInterest ? { holidayInterest: t.holidayInterest } : {}), ...(t.by === 'balance' && t.asOf ? { asOf: t.asOf } : {}),
  };
  const back = termsOfCard(kept, now);
  if (kept.taken && back.start === parseMonth(t.start) && back.tenure === t.tenure && back.holiday === t.holiday && back.by === t.by) return kept;
  // Typed in Professional mode, by the month drawn, the tenure and the holiday: the months read from them.
  const start = parseMonth(t.start), n = numberOf(t.tenure), h = numberOf(t.holiday) ?? 0, p = cardPer(t.repayment);
  if (!start || n === undefined) return kept;
  const card: LoanCard = { ...kept, taken: plusMonths(start, -1), first: plusMonths(start, h + p - 1), last: plusMonths(start, n - 1) };
  if (t.by !== 'amount' || monthsFrom(now, start) > 0) return card;
  // Given by the amount when taken, long ago: the balance now is the engine's, from its own schedule.
  const r = runningOf(t);
  if (runningNeeds(r).length) return card;
  const left = balanceAt(runningLoanTerms(r as RunningTerms), monthsFrom(start, now));
  return { ...card, balance: tidyAmount(String(Math.round(left))), asOf: now };
}

/** The cards on the page: the loans running by their terms, none when they are not given so. */
export const cardsOf = (s: State, now: string): LoanCard[] => (s.modes.otherLoans === 'terms' ? (s.runningTerms ?? []).map((t) => cardOf(t, now)) : []);

/** The loans running written from their cards; none when there are none. Either way the question is answered. */
export function writeLoans(s: State, cards: LoanCard[], now: string): State {
  return asked({ ...s, modes: { ...s.modes, otherLoans: cards.length ? 'terms' : 'none' }, runningTerms: cards.map((c) => termsOfCard(c, now)) }, 'emis');
}

export type CardField = keyof LoanCard | 'card';
/** What a card still needs, field by field, in plain words: the first one is shown under its field. */
export function cardProblems(c: LoanCard, now: string): { at: CardField; text: string }[] {
  const W = N.loans.need, out: { at: CardField; text: string }[] = [], b = amountOf(c.balance), r = numberOf(c.rate);
  if (!c.balance.trim()) out.push({ at: 'balance', text: W.balance });
  else if (b === undefined) out.push({ at: 'balance', text: N.sheet.notMoney });
  else if (b <= 0) out.push({ at: 'balance', text: W.repaid });
  else if (b > 1e11) out.push({ at: 'balance', text: N.sheet.tooLarge });
  if (!c.rate.trim()) out.push({ at: 'rate', text: W.rate });
  else if (r === undefined || r < 0.01 || r > 40) out.push({ at: 'rate', text: N.sheet.range(0.01, 40) });
  if (!c.repayment) out.push({ at: 'repayment', text: W.repayment });
  if (!c.taken) out.push({ at: 'taken', text: W.taken });
  if (!c.first) out.push({ at: 'first', text: W.first });
  if (!c.last) out.push({ at: 'last', text: W.last });
  if (out.length) return out;
  if (monthsFrom(c.taken, now) < 0) return [{ at: 'taken', text: W.takenLater }];
  if (monthsFrom(c.taken, c.first) < 0) return [{ at: 'first', text: W.firstBefore }];
  if (monthsFrom(c.first, c.last) < 0) return [{ at: 'last', text: W.lastBefore }];
  if (monthsFrom(now, c.last) < 0) return [{ at: 'last', text: W.repaidBy }];
  if (c.repayment === 'quarterly' && monthsFrom(c.first, c.last) % 3) return [{ at: 'last', text: W.quarters }];
  if (cardHoliday(c) > 0 && !c.holidayInterest) return [{ at: 'holidayInterest', text: W.holidayInterest }];
  // The engine's own checks last, for anything the plain ones above let through.
  return runningNeeds(runningOf(termsOfCard(c, now))).map((text) => ({ at: 'card' as const, text }));
}

/** A card read back by the engine, to set beside the statement: the instalment its terms give, and how many are left. */
export interface CardRead {
  /** The EMI, or the principal of each instalment for equal principal. */
  instalment: number; style: 'emi' | 'equal-principal'; quarterly: boolean;
  total: number; left: number; holiday: number;
}
export function cardRead(c: LoanCard, now: string): CardRead | undefined {
  if (cardProblems(c, now).length) return undefined;
  const t = runningLoanTerms(runningOf(termsOfCard(c, now)) as RunningTerms), rows = months(t);
  return {
    instalment: levelInstalment(t), style: t.style === 'emi' ? 'emi' : 'equal-principal', quarterly: t.frequency === 'quarterly',
    total: t.instalments, left: rows.filter((m) => m.instalment && monthsFrom(now, m.month) >= 0).length, holiday: cardHoliday(c),
  };
}

// ---- The new loan's start and repayment (point 11) ----

export type Repayment = NonNullable<State['loan']['repayment']>;
/** When the new loan is drawn and how it is repaid: the month drawn, the holiday in months, the repayment and the holiday's interest. */
export interface RepaymentAnswer { disbursed: string; holiday: string; repayment?: Repayment; holidayInterest?: HolidayInterest }
export const repaymentOf = (s: State): RepaymentAnswer => ({
  disbursed: parseMonth(s.loan.disbursed) ?? '', holiday: s.loan.moratoriumMonths, ...(s.loan.repayment ? { repayment: s.loan.repayment } : {}),
  ...(s.loan.holidayInterest ? { holidayInterest: s.loan.holidayInterest } : {}),
});
/** Written as the loan changes on the page: the whole tenure kept, the instalments moved by the holiday (`changeLoan`). */
export function writeRepayment(s: State, a: RepaymentAnswer): State {
  const h = numberOf(a.holiday) ?? 0;
  const { holidayInterest: _, ...was } = s.loan;
  return asked({ ...s, loan: changeLoan(was, { disbursed: a.disbursed, moratoriumMonths: a.holiday.trim(), ...(a.repayment ? { repayment: a.repayment } : {}), ...(h > 0 && a.holidayInterest ? { holidayInterest: a.holidayInterest } : {}) }) }, 'repayment');
}
/** What the answer still needs, in plain words: the field and the words. */
export function repaymentProblems(s: State, a: RepaymentAnswer): { at: keyof RepaymentAnswer; text: string }[] {
  const W = N.repay.need, h = numberOf(a.holiday), tenure = numberOf(tenureText(s.loan));
  if (!a.disbursed) return [{ at: 'disbursed', text: W.disbursed }];
  if (!a.repayment) return [{ at: 'repayment', text: W.repayment }];
  if (h === undefined || !Number.isInteger(h) || h < 0) return [{ at: 'holiday', text: W.holiday }];
  if (tenure !== undefined && h >= tenure) return [{ at: 'holiday', text: W.tooLong(termWords(tenure)) }];
  if (h > 0 && !a.holidayInterest) return [{ at: 'holidayInterest', text: W.holidayInterest }];
  if (!writeRepayment(s, a).loan.instalments) return [{ at: 'holiday', text: W.quarters }];
  return [];
}

/** Working-capital interest more than all the interest in the profit's parts cannot be (point 10). */
export function interestProblem(c: Case, t: string): string | undefined {
  const all = c.parts ? amountOf(c.parts[1] ?? '') : undefined, wc = amountOf(t);
  return all !== undefined && wc !== undefined && wc > all ? N.ask.interestMore(money(all)) : undefined;
}
