/**
 * The DSCR as one form in five heads (MODE4; Rahul, ledger UX-24, the project report the pattern): which head each
 * question sits under, and the boxes Professional adds to each, every one a real box filled with the engine's stated
 * assumption (engine/data/defaults.json) until typed over. Simple shows the walk's questions only, with one line a head for
 * the rest (`moreOf`). Nothing here works out a figure: a slot only says whether its box still holds the assumption and
 * how to put the assumption back. The answers are one shape whichever view is on; the view is kept apart (`useProWay`).
 */
import { frontDoor, lossRowsOf, LOAN_YEAR, withBorrower, yearsOf, booksRun, type State } from './model';
import { factText, unanswered, walkOf, type Case, type FactId } from './worked';
import type { More } from '../worked/Assumed';

export type HeadId = 'who' | 'business' | 'running' | 'loan' | 'lender';
/** Each head: its id, its heading, and its short name on the rail. */
export const HEADS: [HeadId, string, string][] = [
  ['who', 'Who borrows', 'Who'],
  ['business', 'The business', 'Business'],
  ['running', 'Loans running now', 'Loans'],
  ['loan', 'The new loan', 'New loan'],
  ['lender', 'The benchmark', 'Lender'], // "Benchmark" overruns a seventh of a 320 px phone; the rail says whose it is
];

/** The head each question of the walk sits under. */
export const HEAD_OF: Record<FactId, HeadId> = {
  borrower: 'who', fy: 'who', sizing: 'who',
  books: 'business', ahead: 'business', profit: 'business', growth: 'business', interest: 'business', depreciation: 'business',
  emis: 'running',
  amount: 'loan', rate: 'loan', years: 'loan', repayment: 'loan',
};
/** The questions under a head, in the walk's order for this case. */
export const factsUnder = (s: State, head: HeadId): FactId[] => walkOf(s).filter((id) => HEAD_OF[id] === head);

/**
 * A box only Professional shows. `kind` 'assumed': it holds the engine's stated assumption until typed over;
 * 'optional': empty means none, nothing assumed. `mine` compares the case with the assumption; `back` writes the
 * assumption back and nothing else (never a figure the walk asks).
 */
export interface Slot {
  id: string; head: HeadId; kind: 'assumed' | 'optional';
  /** The assumption's id in engine/data/defaults.json, for its reason; the InPlace control drawn for it. */
  assumption: string;
  applies: (s: State) => boolean;
  mine: (s: State) => boolean;
  back: (s: State) => State;
}

/** The assumptions as a blank case of this borrower holds them: what Put it back writes. */
const baseOf = (s: State): State => { const b = frontDoor(s.door?.month ?? '2026-01'); return s.borrower ? withBorrower(b, s.borrower) : b; };
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const filled = (xs: (string | undefined)[] | undefined) => (xs ?? []).some((x) => !!x?.trim());
const months = (s: State) => Number(s.loan.moratoriumMonths) || 0;
const firm = (s: State) => s.borrower === 'firm' && s.modes.taxPct === 'borrower';
/** Whether a row's way of being given is one the walk's own box writes (then the walk's box holds the figure). */
export const walkWay = { pbdit: ['grow'], depreciation: ['same', 'none'], interestOther: ['sales', 'none'] } as Record<string, string[]>;
const byWalk = (s: State, key: string) => walkWay[key].includes(s.modes[key] ?? walkWay[key][0]);
/** A row's first year, the figure the walk's own box holds: put back, it stands as the walk's answer, or none when empty. */
const first = (s: State, key: string) => !!s.cells[key]?.[0]?.trim();

/** The ways of giving a row under which the walk's own box still writes it: other ways hide that box in both views, and
 * Professional's row holds the figures (the reader's own way kept, never written over by a box of the other way). */
const FACT_WAY: Partial<Record<FactId, [string, string[]]>> = {
  profit: ['pbdit', ['grow']], growth: ['pbdit', ['grow']], ahead: ['pbdit', ['grow']],
  depreciation: ['depreciation', ['same', 'none']], interest: ['interestOther', ['sales', 'same', 'none']],
};
export const factShown = (s: State, id: FactId) => { const w = FACT_WAY[id]; return !w || w[1].includes(s.modes[w[0]] ?? w[1][0]); };
/** The walk's questions whose box the reader's own way of giving the row has put away: answered by that row. */
export const hiddenFacts = (s: State): FactId[] => walkOf(s).filter((id) => !factShown(s, id));
/** The questions a head shows for this case. */
export const boxesUnder = (s: State, head: HeadId): FactId[] => factsUnder(s, head).filter((id) => factShown(s, id));
/** The figures a walk's box already holds, left out of Professional's row so no figure has two boxes. */
export function skipOf(s: State): Set<string> {
  const out = new Set<string>(), is = (k: string, ws: string[]) => ws.includes(s.modes[k] ?? ws[0]);
  if (is('pbdit', ['grow'])) { out.add('pbdit:0'); out.add('pbdit:rate'); }
  if (is('depreciation', ['same', 'none'])) out.add('depreciation:0');
  if (is('interestOther', ['sales', 'same', 'none'])) out.add('interestOther:0');
  return out;
}

export const SLOTS: Slot[] = [
  { id: 'tax', head: 'who', kind: 'assumed', assumption: 'tax', applies: () => true,
    mine: (s) => { const b = baseOf(s); return s.modes.taxPct !== b.modes.taxPct || !!s.companyRegime || (s.modes.taxPct !== 'borrower' && !same(s.cells.taxPct, b.cells.taxPct)); },
    back: (s) => { const b = baseOf(s), { companyRegime: _, ...rest } = s; return { ...rest, modes: { ...s.modes, taxPct: b.modes.taxPct }, cells: { ...s.cells, taxPct: b.cells.taxPct ?? [] } }; } },
  // The profit the tax sees (LAW1b, LAW1c): a firm's partners (T13) and, for every borrower, the dues unpaid at the return's date (T6).
  { id: 'partners', head: 'who', kind: 'optional', assumption: 'taxedAsBooked', applies: () => true,
    mine: (s) => [...Object.values(s.partners ?? {}), ...Object.values(s.dues ?? {})].some((v) => typeof v === 'string' && !!v.trim()),
    back: (s) => { const { partners: _, dues: __, ...rest } = s; return rest; } },
  { id: 'drawings', head: 'who', kind: 'assumed', assumption: 'drawings', applies: (s) => s.borrower === 'proprietor',
    mine: (s) => !!s.drawings?.trim(), back: (s) => { const { drawings: _, ...rest } = s; return rest; } },
  { id: 'start', head: 'who', kind: 'assumed', assumption: 'start', applies: (s) => yearsOf(s).startChoices.length > 0 && !booksRun(s),
    mine: (s) => (s.planStart ?? LOAN_YEAR) !== LOAN_YEAR, back: (s) => ({ ...s, planStart: LOAN_YEAR }) },
  { id: 'margin', head: 'business', kind: 'assumed', assumption: 'margin', applies: () => true,
    mine: (s) => !byWalk(s, 'pbdit'), back: (s) => (byWalk(s, 'pbdit') ? s : { ...s, modes: { ...s.modes, pbdit: 'grow' } }) },
  { id: 'depreciation', head: 'business', kind: 'assumed', assumption: 'depreciation', applies: () => true,
    mine: (s) => !byWalk(s, 'depreciation'), back: (s) => (byWalk(s, 'depreciation') ? s : { ...s, modes: { ...s.modes, depreciation: first(s, 'depreciation') ? 'same' : 'none' } }) },
  { id: 'interest', head: 'business', kind: 'assumed', assumption: 'interest', applies: () => true,
    mine: (s) => !byWalk(s, 'interestOther'), back: (s) => (byWalk(s, 'interestOther') ? s : { ...s, modes: { ...s.modes, interestOther: first(s, 'interestOther') ? 'sales' : 'none' } }) },
  { id: 'asset', head: 'business', kind: 'assumed', assumption: 'asset', applies: () => true,
    mine: (s) => (s.modes.assetIncome ?? 'none') !== 'none', back: (s) => ({ ...s, modes: { ...s.modes, assetIncome: 'none' } }) },
  { id: 'nonCash', head: 'business', kind: 'assumed', assumption: 'nonCash', applies: () => true,
    mine: (s) => (s.modes.nonCash ?? 'none') !== 'none' || (s.modes.leaseRentals ?? 'none') !== 'none',
    back: (s) => ({ ...s, modes: { ...s.modes, nonCash: 'none', leaseRentals: 'none' } }) },
  { id: 'losses', head: 'business', kind: 'assumed', assumption: 'losses', applies: () => true,
    mine: (s) => lossRowsOf(s.losses).some((r) => !!r.business?.trim()) || !!s.losses?.depreciation?.trim(),
    back: (s) => { const { losses: _, ...rest } = s; return rest; } },
  { id: 'drawn', head: 'loan', kind: 'assumed', assumption: 'loanPurpose', applies: (s) => months(s) > 0,
    mine: (s) => !!s.loan.purpose || !!s.loan.draws?.length,
    back: (s) => { const { purpose: _, draws: __, ...loan } = s.loan; return { ...s, loan }; } },
  { id: 'target', head: 'lender', kind: 'assumed', assumption: 'target', applies: () => true,
    mine: (s) => !same(s.target, baseOf(s).target), back: (s) => ({ ...s, target: baseOf(s).target }) },
  { id: 'method', head: 'lender', kind: 'assumed', assumption: 'method', applies: () => true,
    mine: (s) => (s.method ?? baseOf(s).method) !== baseOf(s).method, back: (s) => ({ ...s, method: baseOf(s).method }) },
  { id: 'promoters', head: 'lender', kind: 'optional', assumption: 'promoters', applies: () => true,
    mine: (s) => filled(s.lender?.promoters), back: (s) => (s.lender ? { ...s, lender: { ...s.lender, promoters: [] } } : s) },
];

/** The slots this case has, under one head or all. */
export const slotsOf = (s: State, head?: HeadId) => SLOTS.filter((x) => (!head || x.head === head) && x.applies(s));

export interface Extra { id: string; head: HeadId; kind: 'assumed' | 'optional'; mine: boolean }
/** Every box Professional adds to this case, with whether it is the reader's own. */
export const extrasOf = (s: State): Extra[] => slotsOf(s).map((x) => ({ id: x.id, head: x.head, kind: x.kind, mine: x.mine(s) }));
/** The one line a head: how many filled for you, how many yours, how many optional. */
export const moreOf = (list: Extra[], head: HeadId): More => moreIn(list.filter((x) => x.head === head).map((x) => x.id), list);
/** The same line for the boxes a step holds (FLOW3). */
export function moreIn(ids: string[], list: Extra[]): More {
  const at = list.filter((x) => ids.includes(x.id));
  return { assumed: at.filter((x) => x.kind === 'assumed' && !x.mine).length, yours: at.filter((x) => x.mine).length, optional: at.filter((x) => x.kind === 'optional' && !x.mine).length };
}
/** Whether a box shows only in Professional. */
export const proOnly = (s: State, id: string) => slotsOf(s).some((x) => x.id === id);

/** What is left under each head: the walk's questions not yet answered. */
export function leftOf(c: Case): Record<HeadId, number> {
  const out: Record<HeadId, number> = { who: 0, business: 0, running: 0, loan: 0, lender: 0 };
  for (const id of unanswered(c)) out[HEAD_OF[id]]++;
  return out;
}

/**
 * The answers in one shape (UX-24.6): the view never rides with them. A draft kept with Professional on, from the old
 * page that marked every box the borrower's, keeps as theirs only the figures it holds, as the old way back to Simple did.
 */
export function canon(c: Case & { pro?: boolean }): Case {
  const { pro, ...rest } = c;
  if (!pro) return rest;
  return { ...rest, mine: rest.mine.filter((id) => factText(rest.s, id).trim() !== '') };
}
