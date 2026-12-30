/**
 * The steps of an eligibility (DESK-ELIG): which screen each of the engine's questions is asked on. The engine's
 * `questions(input)` is the one map of what applies; here is only the order and the name of each screen, so a step an
 * answer rules out is gone from the walk, the count and the officer's notes at once.
 */
import { RBI_LTV, type EligInput, type IncomeLine, type Question, type Step } from '../../../engine/eligibility';
import { key } from './ask';

export interface Stop {
  id: string; kind: 'boxes' | 'person' | 'grid' | 'answer';
  /** Its name in the rail, and the head that opens it. */
  title: string; ask: string; why?: string;
  qs: Question[];
  who?: number; line?: number; income?: IncomeLine;
  /** The engine's steps it shows. */
  steps: Step['id'][];
}
export const LAST = 'answer';
/** The id a box carries, from its question: what a named gap, the officer's Review and a link into the page all find. */
export const boxId = (k: string) => `cell-${k.replace(/[^a-z0-9]+/gi, '-')}`;

const PERSON: Question['id'][] = ['dob', 'name', 'does'];

/** The canvas's screens of this case, in its order. Every question the engine asks sits in exactly one screen; `shows`
 * keeps Simple's (Expert's added boxes wait in Expert). Three questions are the walk's own, each written
 * where the engine reads it: the retirement age, and the loan in mind's EMI afforded (the amount and the years are the
 * engine's, moved up from the rate's screen). Each applicant's EMIs paid now sit on their income screen, under the
 * income tax, as on the canvas. */
export function canvasStops(steps: Step[], input: EligInput, many: number, shows?: (q: Question) => boolean): Stop[] {
  const out: Stop[] = [], see = (qs: Question[]) => (shows ? qs.filter(shows) : qs);
  const aim = input.loan !== 'nce' && input.loan !== 'lrd';
  // The amount and the tenure are the engine's last questions; the canvas asks them second, so they are asked here, written
  // where the engine reads them, and left off the rate's screen.
  const moved = aim ? steps.find((s) => s.id === 'newLoan')?.questions.filter((q) => q.id === 'wanted' || q.id === 'years') ?? [] : [];
  const mind: Question[] = [{ id: 'wanted', step: 'newLoan', answered: (input.wanted ?? 0) > 0, optional: true }, { id: 'years', step: 'newLoan', answered: (input.years ?? 0) > 0, optional: true }];
  const grids = new Set(input.loan === 'pension' ? [] : steps.filter((s) => s.id === 'applicant').map((s) => s.who!));
  const emis = (w: number) => see(steps.find((s) => s.id === 'running')?.questions.filter((q) => q.who === w) ?? []);
  for (const st of steps) {
    if (st.id === 'applicant') {
      const w = st.who!, a = input.applicants[w - 1], one = many <= 1, name = a?.name?.trim();
      const whose = one ? 'Your' : `${name || `Applicant ${w}`}’s`;
      if (input.loan === 'pension') { out.push({ id: `p${w}`, kind: 'person', who: w, title: name || (one ? 'You' : `Applicant ${w}`), ask: w > 1 ? 'The co-applicant' : 'The applicant', qs: see(st.questions), steps: ['applicant'] }); continue; }
      const retire: Question = { id: 'retireAge', step: 'applicant', who: w, answered: Boolean(a && ((a.retireAge ?? 0) > 0 || a.noRetire)), optional: true };
      out.push({ id: `p${w}`, kind: 'person', who: w, title: name || (one ? 'You' : `Applicant ${w}`), ask: w > 1 ? 'The co-applicant' : 'The applicant',
        qs: [...see(st.questions.filter((q) => PERSON.includes(q.id))), retire], steps: ['applicant'] });
      out.push({ id: `g${w}`, kind: 'grid', who: w, title: 'Income', ask: `${whose} income, year by year`, why: 'Figures before tax. Set each one to monthly or yearly.',
        qs: [...see(st.questions.filter((q) => !PERSON.includes(q.id))), ...emis(w)], steps: ['applicant', 'running'] });
      continue;
    }
    const id = st.id === 'letting' ? 'property' : st.id, last = out[out.length - 1];
    const qs = see(st.questions.filter((q) => !moved.includes(q) && !(st.id === 'running' && q.who !== undefined && grids.has(q.who))));
    if (last?.id === id) { last.qs.push(...qs); last.steps.push(st.id); continue; }
    const [title, ask, why] = TITLES[id]?.(input) ?? [st.id, st.id];
    if (qs.length || id === 'loan') out.push({ id, kind: 'boxes', title, ask, why, qs, steps: [st.id] });
    if (aim && (id === 'purpose' || (id === 'loan' && input.loan !== 'home' && input.loan !== undefined))) {
      const afford: Question = { id: 'afford', step: 'newLoan', answered: (input.afford ?? 0) > 0, optional: true };
      out.push({ id: 'mind', kind: 'boxes', title: 'Loan wanted', ask: 'The loan you have in mind', why: 'All three can stay blank: the answer then shows the maximum loan and tenure.', qs: [...mind, afford], steps: ['newLoan'] });
    }
  }
  out.push({ id: LAST, kind: 'answer', title: 'Answer', ask: 'Loan eligibility', qs: [], steps: [] });
  return out;
}
const TITLES: Record<string, (i: EligInput) => [string, string, string?]> = {
  loan: () => ['Loan', 'The loan and its use'],
  purpose: () => ['The home', 'The kind of home'],
  who: () => ['Who applies', 'Applicants', 'Applying with someone lets their income count too.'],
  running: () => ['Existing EMIs', 'Existing EMIs', 'Each existing loan, with the month it ends.'],
  price: (i) => (i.loan === 'vehicle' ? ['The vehicle', 'The vehicle'] : ['The purchase', 'The purchase']),
  lease: () => ['The lease', 'The lease'],
  property: (i) => (i.loan === 'vehicle' ? ['The vehicle', 'The vehicle'] : i.loan === 'consumer' ? ['The purchase', 'The purchase'] : ['The property', 'The property']),
  newLoan: () => ['Interest and tenure', 'Interest and tenure'],
  ways: () => ['Repayment', 'Repayment options', 'Leave any of these blank: the report still shows each repayment option.'],
};

/** The boxes a step still needs. */
/** An applicant's incomes that have a row of their own on the income table: a figure added back, a rent expected and a lease are boxes elsewhere. */
export const rowsOf = (incomes: readonly IncomeLine[]) => incomes.map((l, k) => ({ l, k })).filter(({ l }) => l.kind !== 'addback' && l.kind !== 'future' && l.kind !== 'lease');
export const openIn = (s: Stop) => s.qs.filter((q) => !q.optional && !q.answered);
export const leftAt = (s: Stop) => openIn(s).length;
/** The step a question is asked on; an applicant's own question by the applicant. */
export const stopOf = (stops: Stop[], id: Question['id'], who?: number) =>
  stops.find((s) => s.qs.some((q) => q.id === id && (who === undefined || (q.who ?? 1) === who)));
/** The question of a step the officer means, and the box it is typed in. */
export const askOf = (s: Stop | undefined, id: Question['id'], who?: number) => s?.qs.find((q) => q.id === id && (who === undefined || (q.who ?? 1) === who));
export const boxOf = (q: Question) => boxId(key(q));

/** Why a step matters to the lender, in a borrower's words: shown while the hints are on. */
export function whyOf(s: Stop, i: EligInput): string | undefined {
  if (s.kind === 'person') return s.who === 1
    ? 'The last EMI must fall before your income stops: at retirement for a salary, later for a business or a profession. A nearer age means a shorter tenure and a larger EMI.'
    : 'A co-applicant’s income is added to yours, so the limit on EMIs rises. Their existing EMIs are counted too.';
  if (s.kind === 'grid') return 'FOIR (fixed obligations to income ratio) is the highest share of your monthly income that a bank allows for all your EMIs together, including the new one.';
  if (s.id === 'mind') return 'A longer tenure means a smaller EMI but more total interest.';
  if (s.id === 'property' && (i.loan === 'home' || i.loan === undefined)) return `LTV (loan to value) is the highest share of the home’s value that a bank can lend. ${RBI_LTV.why}. You pay the rest of the price, the stamp duty and the registration from your own money.`;
  if (s.id === 'property' || s.id === 'price') return 'The bank lends a part of the value. You pay the rest, called the margin.';
  if (s.id === 'newLoan' && (i.loan === 'home' || i.loan === undefined)) return 'A home loan’s rate usually floats with the RBI’s repo rate, so the EMI or the tenure moves when the repo rate does.';
  if (s.id === 'running') return 'Banks deduct the EMIs you already pay before they decide the EMI you can pay on the new loan. If you close a loan before applying, its EMI is no longer deducted.';
  return undefined;
}
