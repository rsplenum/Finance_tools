/**
 * Your case (FLOW2; Rahul, ledger UX-33, D-UX-426): every fact the answer rests on, a section a head in the rail's order,
 * each row saying whose it is: **Yours** (typed), **Assumed** (the engine's stated assumption, engine/data/defaults.json,
 * with its reason) or **Needed** (still to give). One source for the page's stop and the paper's part one, as
 * `scheduleChart` is for the schedule. Nothing is worked out here (rule 12): each value is the page's own words for what
 * was typed, or the assumption as the engine lists it; the audited years and the running loans are the figures typed.
 */
import DEFAULTS_FILE from '../../../engine/data/defaults.json';
import type { AssumedLine, Preview, State } from './model';
import { HEADS, factsUnder, slotsOf, type HeadId } from './heads';
import { cardsOf, factsOf, factText, rupees, NEW_BUSINESS, sizingYears, SIZING_KEYS, unanswered, type Case, type FactId } from './worked';
import { amountOf, pctText, setOf } from './model';
import { monthText } from '../worked/schedule';
import { termWords } from './rounds';
import { N } from './words';

export type Whose = 'yours' | 'assumed' | 'needed';
/** What a tap on a row opens: the question's own box, Expert's box for an assumption, or one assumption's control. */
export type CaseEdit = { kind: 'fact'; id: FactId } | { kind: 'slot'; id: string } | { kind: 'assumption'; id: string; where: string };
/** A row of several columns: the audited years (a column a year) or the loans running (a row a loan). */
export interface CaseGrid { head: string; cols: string[]; rows: { label: string; cells: string[] }[]; by: 'year' | 'loan' }
export interface CaseRow { key: string; label: string; value: string; whose: Whose; reason?: string; edit: CaseEdit; grid?: CaseGrid }
export interface CaseSection { id: HeadId; title: string; rows: CaseRow[] }
export interface CaseView { sections: CaseSection[]; count: Record<Whose | 'all', number> }

/** A slot's assumption by the name the engine lists it under for this borrower, for its reason. */
export const VARIANTS: Record<string, string[]> = {
  tax: ['tax', 'proprietorTax', 'companyTax'], drawings: ['drawings', 'drawingsFlat'], losses: ['losses', 'lossesBefore'],
  interest: ['interest', 'interestNone'], drawn: ['loanPurpose', 'oneDraw'], partners: ['taxedAsBooked'],
};
const BY_ID = new Map(DEFAULTS_FILE.assumptions.map((a) => [a.id, a]));
/** An assumption the engine lists that no Professional box holds: the head it is a fact of. */
const LEFT_HEAD: Record<string, HeadId> = {
  loanStart: 'loan', loanPurpose: 'loan', oneDraw: 'loan', scheduleHoliday: 'loan', scheduleEvery: 'loan',
  otherLoans: 'running', runningEmi: 'running', runningEnd: 'running', lastPay: 'running',
  pastSplit: 'business', aheadEstimate: 'business', profitYear: 'business', lrdShare: 'business', retireShare: 'business', pensionTax: 'business', pensionKeep: 'business',
  start: 'who', tax: 'who', proprietorTax: 'who', companyTax: 'who', taxedAsBooked: 'who', drawings: 'who', drawingsFlat: 'who',
};

const P = N.filled.plain as Record<string, [string, string] | undefined>;

/** A fact's value in the page's words: what was typed, said once. */
function factValue(c: Case, id: FactId, said: Map<FactId, string>): string {
  const s = c.s, Y = N.yourCase;
  if (id === 'books') return Y.books(s.past?.count ?? 0);
  if (id === 'ahead') {
    const set = setOf(s);
    if (set) return Y.set(rupees(set.profit), pctText(set.pct));
    const est = amountOf(s.ahead?.estimate ?? '');
    if (s.ahead?.by === 'estimate' && est !== undefined) return Y.estimate(rupees(est));
    const g = amountOf(s.rates.pbdit ?? '');
    return g === undefined ? '—' : Y.growth(pctText(g));
  }
  if (id === 'emis' && s.modes.otherLoans === 'terms') return N.facts.loans(cardsOf(s).length);
  if (id === 'sizing') return s.sizing?.on ? N.facts.sized : N.facts.notSized;
  if (said.get(id)) return said.get(id)!;
  // A new business has no audited year: the read-back leaves it unsaid; the choice's own words say it.
  if (id === 'fy' && factText(s, 'fy') === NEW_BUSINESS) return N.ask.fyNew;
  return '—';
}

/** The audited years as typed, a column a year, latest first (as the books' deck asks them). */
function booksGrid(s: State): CaseGrid | undefined {
  const fys = sizingYears(s), cells = s.past?.cells ?? {};
  if (!fys.length || !(s.past?.count)) return undefined;
  const cols = fys.slice(0, s.past.count).map((fy) => `FY ${fy}`);
  const rows = SIZING_KEYS.map((k) => ({
    label: N.size.lines[k],
    cells: cols.map((_, i) => { const n = amountOf((cells as Record<string, string[] | undefined>)[k]?.[i] ?? ''); return n === undefined ? '—' : `${n < 0 ? '−' : ''}${rupees(Math.abs(n))}`; }),
  }));
  return { head: N.yourCase.years, cols, rows, by: 'year' };
}

/** The loans running, as typed on their cards: a row a loan. */
function loansGrid(s: State): CaseGrid | undefined {
  const cards = cardsOf(s);
  if (!cards.length) return undefined;
  const L = N.yourCase.loan;
  return {
    head: N.yourCase.loans, by: 'loan',
    cols: [L.amount, L.rate, L.taken, L.tenure],
    rows: cards.map((k, i) => {
      const a = amountOf(k.amount), t = Number(k.tenure);
      return { label: N.yourCase.loanHead(i + 1), cells: [a === undefined ? '—' : rupees(a), k.rate.trim() ? `${k.rate.trim()}%` : '—', /^\d{4}-\d\d$/.test(k.taken) ? monthText(k.taken) : '—', t > 0 ? termWords(t) : '—'] };
    }),
  };
}

/** `kept`: the assumptions changed here (no box holds them), as the engine listed them before: once changed, the
 * engine lists them no more, and the row stays, yours, with the way to put it back. */
export function caseOf(c: Case, p: Preview, kept: AssumedLine[] = []): CaseView {
  const s = c.s, open = new Set(unanswered(c)), said = new Map(factsOf(c).map((f) => [f.id, f.text]));
  const listed = new Set<string>();
  const sections: CaseSection[] = HEADS.map(([head, title]) => {
    const rows: CaseRow[] = [];
    for (const id of factsUnder(s, head)) {
      const label = N.label[id];
      if (id === 'sizing' && !c.mine.includes(id)) {
        rows.push({ key: id, label, value: N.facts.notSized, whose: 'assumed', reason: N.size.ways.aheadLine, edit: { kind: 'fact', id } });
        continue;
      }
      const needed = open.has(id);
      const grid = id === 'books' ? booksGrid(s) : id === 'emis' ? loansGrid(s) : undefined;
      rows.push({ key: id, label, value: needed ? '—' : factValue(c, id, said), whose: needed ? 'needed' : 'yours', edit: { kind: 'fact', id }, ...(grid && !needed ? { grid } : {}) });
    }
    for (const x of slotsOf(s, head)) {
      const names = VARIANTS[x.id] ?? [x.assumption];
      const line = p.assumed.find((a) => names.includes(a.id)), a = BY_ID.get(x.assumption);
      names.forEach((n) => listed.add(n));
      const label = P[x.assumption]?.[0] ?? a?.what ?? x.id;
      // A box whose assumption the engine does not take for this case (the fact was given another way) is no row.
      if (!x.mine(s) && !line) continue;
      const month = x.id === 'drawings' ? amountOf(s.drawings ?? '') : undefined;
      if (x.mine(s)) rows.push({ key: `slot-${x.id}`, label, value: month !== undefined ? N.yourCase.aMonth(rupees(month)) : N.yourCase.mine, whose: 'yours', edit: { kind: 'slot', id: x.id } });
      else rows.push({ key: `slot-${x.id}`, label, value: line ? P[line.id]?.[1] ?? line.brief ?? line.shown : N.yourCase.none, whose: 'assumed',
        reason: line?.reason ?? a?.reason, edit: { kind: 'slot', id: x.id } });
    }
    return { id: head, title, rows };
  });
  // Assumptions no box holds: under the head they are a fact of, so every one the answer rests on is listed, once.
  const held = new Set(p.assumed.map((a) => a.id));
  for (const a of [...p.assumed, ...kept.filter((k) => !held.has(k.id))]) {
    if (listed.has(a.id)) continue;
    listed.add(a.id);
    const sec = sections.find((x) => x.id === (LEFT_HEAD[a.id] ?? 'lender'))!, mine = !held.has(a.id);
    sec.rows.push({ key: `assumed-${a.id}`, label: P[a.id]?.[0] ?? a.what, value: mine ? N.yourCase.mine : P[a.id]?.[1] ?? a.brief ?? a.shown,
      whose: mine ? 'yours' : 'assumed', reason: mine ? undefined : a.reason, edit: { kind: 'assumption', id: a.id, where: a.where } });
  }
  // A read-back said mid-sentence elsewhere ("no other loans") opens its own cell here, page and paper alike.
  for (const x of sections) for (const r of x.rows) r.value = r.value.charAt(0).toUpperCase() + r.value.slice(1);
  const all = sections.flatMap((x) => x.rows);
  const n = (w: Whose) => all.filter((r) => r.whose === w).length;
  return { sections: sections.filter((x) => x.rows.length), count: { all: all.length, yours: n('yours'), assumed: n('assumed'), needed: n('needed') } };
}
