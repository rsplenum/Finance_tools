/**
 * The library of repayment schedules (UX-128): every way a loan is repaid that this page can work out, named as a bank
 * names it, with what it does and whom it suits. An entry only sets the answers that make it; the engine does the rest.
 */
import type { Plan } from '../../../engine/schedule';
import { cashRow } from './cash';
import { blank, KIND_WORDS, whole, type Facts } from './model';

export interface Entry { id: string; label: string; line: string; suits: string; sets: Partial<Facts>; draw: Partial<Plan> }
export interface Group { id: string; name: string; entries: Entry[] }

/** The stock loan every small picture is drawn on: bars only, no figure is shown from it. */
export const SHAPE_PLAN: Plan = { amount: 1000000, ratePct: 12, tenureMonths: 48, holidayMonths: 0, every: 3, kind: 'emi', exact: true };
const cash = (take: NonNullable<Plan['cash']>['take'], streams: NonNullable<Plan['cash']>['streams'], more: Partial<Plan> = {}): Partial<Plan> => ({ kind: 'cash', cash: { take, streams }, ...more });
/** A cash flow that steps up, holds and steps down, enough to repay the stock loan. */
const STEPS = [{ what: 'income' as const, amount: 22000, from: 1, to: 15 }, { what: 'income' as const, amount: 42000, from: 16, to: 33 }, { what: 'income' as const, amount: 30000, from: 34 }];

export const GROUPS: Group[] = [
  { id: 'level', name: 'Equal or falling instalments', entries: [
    { id: 'emi', label: 'EMI', line: 'The same instalment every time. Interest is the larger part at first, principal later.', suits: 'Salaried borrowers and businesses with steady income', sets: { kind: 'emi' }, draw: {} },
    { id: 'equal-principal', label: 'Equal principal', line: 'The same principal every time. Interest falls with the balance, so each instalment is less than the one before.', suits: 'Machinery and project loans', sets: { kind: 'equal-principal' }, draw: { kind: 'equal-principal' } },
    { id: 'step-down', label: 'Step-down instalment', line: 'The instalment falls by the same percentage every year.', suits: 'Income that will fall, for example before retirement', sets: { kind: 'step', step: '-5' }, draw: { kind: 'step', stepPct: -15 } },
    { id: 'flat', label: 'Flat-rate loan', line: 'Interest is charged on the full loan to the end, although you repay it every month. We show the true yearly rate.', suits: 'Checking a vehicle or a consumer loan quoted at a flat rate', sets: { kind: 'emi' }, draw: { ratePct: 22 } },
  ] },
  { id: 'steps', name: 'Rising instalments, or a different one in each period', entries: [
    { id: 'step-up', label: 'Step-up instalment', line: 'The instalment rises by the same percentage every year.', suits: 'Young earners and growing businesses', sets: { kind: 'step', step: '5' }, draw: { kind: 'step', stepPct: 15 } },
    { id: 'tiered', label: 'A set instalment for each period', line: KIND_WORDS.tiered.hint, suits: 'Income that changes on known dates', sets: { kind: 'tiered', tierSet: 'every' }, draw: { kind: 'tiered', tiers: [{ count: 8, instalment: 50000 }, { count: 8 }] } },
    { id: 'staggered', label: 'A share of the loan each year', line: 'For example 10%, 20%, 30% and 40% of the principal in four years, with interest on the balance.', suits: 'New units whose sales build up over some years', sets: { kind: 'staggered' }, draw: { kind: 'staggered', shares: [10, 20, 30, 40] } },
    { id: 'negotiated', label: 'Principal agreed for each period', line: KIND_WORDS.negotiated.hint, suits: 'A schedule written in a sanction letter', sets: { kind: 'negotiated' }, draw: { kind: 'negotiated', runs: [{ count: 6, principal: 30000 }, { count: 10 }] } },
  ] },
  { id: 'cash', name: 'Made to fit your cash', entries: [
    { id: 'cash-even', label: 'The same instalment, less in lean months', line: 'One instalment for the whole loan, lower only where your cash is lower.', suits: 'Income with a few known changes', sets: { kind: 'cash', take: 'even' }, draw: cash('even', STEPS) },
    { id: 'cash-share', label: 'Instalments that follow your cash (sculpted)', line: 'Every instalment is the same share of that period’s cash, so the DSCR stays equal throughout.', suits: 'Projects, solar plants and infrastructure', sets: { kind: 'cash', take: 'share' }, draw: cash('share', STEPS) },
    { id: 'cash-sweep', label: 'Cash sweep', line: 'All the cash available repays the loan, so it ends as early as it can.', suits: 'Borrowers who want the least interest', sets: { kind: 'cash', take: 'soonest' }, draw: cash('soonest', STEPS) },
    { id: 'cash-season', label: 'Seasonal instalments', line: 'You pay in the months your crop or season brings money in.', suits: 'Farming, tourism, schools and festival trade', sets: { kind: 'cash', take: 'share', cash: [cashRow('season')] },
      draw: cash('share', [{ what: 'season', amount: 175000, from: 1, months: [4, 5, 10, 11] }, { what: 'income', amount: 9000, from: 1 }], { start: '2026-01' }) },
    { id: 'cash-rent', label: 'Repaid from rent', line: 'The rent you receive repays the loan, and its yearly rise shortens it.', suits: 'Loans against leased property', sets: { kind: 'cash', take: 'soonest', cash: [cashRow('rent')] }, draw: cash('soonest', [{ what: 'rent', amount: 24000, from: 1, risePct: 12 }]) },
    { id: 'cash-freed', label: 'Higher when another EMI ends', line: 'You pay less now, and more once a running loan is repaid.', suits: 'Borrowers with a loan about to end', sets: { kind: 'cash', take: 'soonest', cash: [cashRow('income'), cashRow('freed')] }, draw: cash('soonest', [{ what: 'income', amount: 19000, from: 1 }, { what: 'freed', amount: 18000, from: 19 }]) },
  ] },
  { id: 'end', name: 'A large payment at the end', entries: [
    { id: 'balloon', label: 'Balloon payment', line: 'Smaller instalments, then one large payment with the last of them.', suits: 'A sale or a maturity expected at the end', sets: { kind: 'balloon' }, draw: { kind: 'balloon', balloon: 450000 } },
    { id: 'bullet', label: 'Bullet repayment', line: 'You pay only interest until the end, then the whole loan at once.', suits: 'Bridge loans and loans against deposits', sets: { kind: 'bullet' }, draw: { kind: 'bullet' } },
    { id: 'one', label: 'One payment for everything', line: 'Nothing is paid during the loan. Principal and interest are paid together after 12 months.', suits: 'Crop loans and gold loans', sets: { kind: 'bullet', every: '12', tenure: '12' }, draw: { kind: 'bullet', every: 12, tenureMonths: 12 } },
  ] },
  { id: 'wait', name: 'A moratorium before the instalments', entries: [
    { id: 'wait-paid', label: 'Moratorium, interest paid', line: 'You pay only the interest at first. The loan does not grow.', suits: 'A house or a factory being built', sets: { kind: 'emi', holidayInterest: 'paid' }, draw: { holidayMonths: 12, holidayInterest: 'paid' } },
    { id: 'wait-added', label: 'Moratorium, interest added', line: 'You pay nothing at first. The interest is added to the loan, so the instalments are higher later.', suits: 'Education loans and new units without sales yet', sets: { kind: 'emi', holidayInterest: 'added' }, draw: { holidayMonths: 12, holidayInterest: 'added' } },
    { id: 'wait-lump', label: 'Moratorium, interest in one sum', line: 'The interest of the moratorium is paid together when it ends. The loan does not grow.', suits: 'A subsidy or a payment due on a known date', sets: { kind: 'emi', holidayInterest: 'lump' }, draw: { holidayMonths: 12, holidayInterest: 'lump' } },
  ] },
  { id: 'often', name: 'Instalments every three, six or twelve months', entries: [
    { id: 'quarterly', label: 'Quarterly instalments', line: 'One equal instalment every three months.', suits: 'Term loans to companies', sets: { kind: 'emi', every: '3' }, draw: { every: 3 } },
    { id: 'half-yearly', label: 'Half-yearly instalments', line: 'One equal instalment every six months, for example after each harvest.', suits: 'Farm loans with two crops per year', sets: { kind: 'emi', every: '6' }, draw: { every: 6 } },
    { id: 'yearly', label: 'Yearly instalments', line: 'One equal instalment per year.', suits: 'Farm loans with one crop per year', sets: { kind: 'emi', every: '12' }, draw: { every: 12 } },
  ] },
  { id: 'change', name: 'Changes during the loan', entries: [
    { id: 'rates', label: 'EMI with a rate change', line: 'The rate changes at an instalment you name, and the EMI is worked out again from there.', suits: 'Floating rates, and a fixed rate that later floats', sets: { kind: 'emi', rates: [{ at: '', rate: '' }] }, draw: { rates: [{ at: 8, ratePct: 24 }] } },
    { id: 'lumps', label: 'EMI with lump sums', line: 'You prepay a part when you have the money. The loan then ends sooner, or the EMI falls.', suits: 'A yearly bonus or a surplus season', sets: { kind: 'emi', prepay: [{ at: '', amount: '', then: 'smaller' }] }, draw: { prepay: [{ at: 7, amount: 300000, then: 'smaller' }] } },
  ] },
];
export const ENTRIES = GROUPS.flatMap((g) => g.entries);

/** The entry an answer came from, else the plain one of its method; none for a plan designed from the cash. */
export const entryOf = (f: Facts) => ENTRIES.find((e) => e.id === f.type) ?? ENTRIES.find((e) => e.id === f.kind);
/** The method's name as chosen. */
export const typeLabel = (f: Facts) => (f.type && ENTRIES.find((e) => e.id === f.type)?.label) || (f.kind === 'cash' && f.take === 'own' ? 'I decide the principal' : f.kind ? KIND_WORDS[f.kind].label : '');

/** Another way chosen: what the last one filled in goes back to empty if it was not changed, and the new one's comes in.
 * Nothing the reader typed is lost. */
export function choose(x: Facts, sets: Partial<Facts>, type?: string): Facts {
  const f = whole(x), was = ENTRIES.find((e) => e.id === f.type)?.sets ?? {}, none = blank(), g = { ...f } as Record<string, unknown>;
  for (const k of Object.keys(was)) if (k !== 'kind' && JSON.stringify(g[k]) === JSON.stringify((was as Record<string, unknown>)[k])) g[k] = (none as unknown as Record<string, unknown>)[k];
  for (const [k, v] of Object.entries(sets)) {
    const mine = JSON.stringify(g[k]) !== JSON.stringify((none as unknown as Record<string, unknown>)[k]);
    // Rows and figures already typed stay; a choice (how often, how the principal is taken) is the entry's.
    if (mine && ['cash', 'rates', 'prepay', 'tenure', 'step'].includes(k)) continue;
    g[k] = v;
  }
  // Only its own door asks for the loan itself: every other way starts from a loan amount.
  return { ...(g as unknown as Facts), type, find: sets.find ?? '' };
}
