/**
 * The repayment schedule page's facts and words (REPAY1). The facts as typed (strings), read into the engine's plan; the
 * engine's schedule (engine/schedule.ts) turned into words and rupees. No figure is worked out here: every amount is the
 * engine's, only formatted (rule 12).
 */
import { parseAmount } from '../../../engine/parse';
import { asPaid, compared, count, isSchedule, isLevel, repaymentSchedule, repaymentYears, tierAim, tierLargest, type Every, type Kind, type TierAim, tierTyped, type Need, type Plan, type Schedule, type TierLine, type TierSet } from '../../../engine/schedule';
import { checkLargest, checkSchedule } from '../../../engine/schedule-check';
import { holds } from '../../../engine/cash-most';
import { findsMost, mostSaid, mostTake, type MostSaid } from './most';
import { scheduleMisfits, type ScheduleMisfit } from '../../../engine/schedule-links';
import { castWithTotal, sum } from '../../../engine/cast';
import { inr, rs } from '../../../engine/util';
import { monthShort, type ScheduleMark, type ScheduleView } from '../worked/schedule';
import type { TierDrawing } from '../doc/doc';
import DEFAULTS from '../../../engine/data/defaults.json';
import { LABELS } from '../labels';
import { cashRow, cashSaid, streamsOf, type CashRow, type CashSaid } from './cash';
import type { Stream, Take } from '../../../engine/cash';
import { flatRate } from '../../../engine/cash-ways';

/** What the page assumes until it is typed (MODE2, rule 14: stated in defaults.json, shown in Expert): no holiday, a month
 * between instalments, figures as a lender rounds, the interest with each instalment. */
const assumed = (id: string) => DEFAULTS.assumptions.find((a) => a.id === id) as { what: string; value: number; shown: string; reason: string };
export const ASSUMED = { holiday: assumed('scheduleHoliday'), every: assumed('scheduleEvery'), rounding: assumed('scheduleRounding'), interestWith: assumed('scheduleInterestWith') };

export interface Pair { count: string; amount: string }
/** A tier as typed: its instalments, its EMI (when set) and its surplus, the most it can give to the EMI (UX-19.2). */
export interface TierPair extends Pair { surplus?: string }
export interface Facts {
  amount: string; rate: string; tenure: string; holiday: string; holidayInterest: '' | 'paid' | 'added' | 'lump';
  every: '' | '1' | '3' | '6' | '12'; kind: '' | Kind; start: string;
  step: string; balloon: string; shares: string; tiers: TierPair[]; runs: Pair[];
  /** Which tiers' EMIs are typed (UX-19.2): every one but the last, the first only or the last only; asked, never assumed. */
  tierSet?: '' | TierSet;
  /** The preset the tiers were last set for (UX-20.13), kept so a new loan amount works them again for it (UX-21.4). */
  aim?: '' | Preset;
  interestMonthly: boolean; exact: boolean;
  prepay: { at: string; amount: string; then: 'sooner' | 'smaller' }[];
  rates: { at: string; rate: string }[];
  /** The cash for the loan (UX-124), a row a source; how the principal is taken from it; the cushion kept over each instalment, in %. */
  cash: CashRow[]; take: '' | Take; cover: string;
  /** What is to be found from the cash: its instalments for a loan typed, or the largest loan it repays. */
  find?: '' | 'most';
  /** The entry of the library the method came from (library.ts), for its name alone. */
  type?: string;
}
export const blank = (): Facts => ({
  amount: '', rate: '', tenure: '', holiday: '', holidayInterest: '', every: '', kind: '', start: '',
  step: '', balloon: '', shares: '', tiers: [{ count: '', amount: '', surplus: '' }, { count: '', amount: '', surplus: '' }], tierSet: '', runs: [{ count: '', amount: '' }, { count: '', amount: '' }],
  interestMonthly: false, exact: false, prepay: [], rates: [], cash: [cashRow()], take: '', cover: '',
});

/** A worked example to try, marked as one: ₹25 L at 10.5% over 7 years with a 6-month holiday, interest paid, monthly EMI. */
export const example = (): Facts => ({ ...blank(), amount: '25 L', rate: '10.5', tenure: '84', holiday: '6', holidayInterest: 'paid', every: '1', kind: 'emi' });

const num = (s: string) => { const t = s.replace(/[,%\s]/g, ''); return t === '' || !/^-?\d*\.?\d+$/.test(t) ? undefined : Number(t); };
/** Months typed as months ("84") or years ("7 years", "7 y"). */
export function monthsOf(s: string): number | undefined {
  const m = s.trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(y|yr|yrs|year|years|m|mo|month|months)?$/);
  if (!m) return undefined;
  const n = Number(m[1]) * (m[2]?.startsWith('y') ? 12 : 1);
  return Number.isInteger(n) ? n : undefined;
}
const money = (s: string) => (s.trim() ? parseAmount(s) : undefined);
const startOf = (s: string) => (/^\d{4}-\d{2}$/.test(s.trim()) ? s.trim() : undefined);

/** The facts of an older visit, before the cash was asked, with its boxes empty. */
export const whole = (f: Facts): Facts => (f.cash ? f : { ...f, cash: [cashRow()], take: '', cover: '' });

/** A flat-rate loan (library `flat`): the yearly rate on the reducing balance that gives the same instalment. */
export function flatOf(f: Facts) {
  const pct = num(f.rate), months = monthsOf(f.tenure), every = Number(f.every || ASSUMED.every.value);
  return f.type === 'flat' && f.kind === 'emi' && pct !== undefined && months ? flatRate(money(f.amount) || 100000, pct, months, every) : undefined;
}

export function planOf(x: Facts): Plan {
  const f = whole(x), kind = f.kind || undefined, n = <P extends TierPair>(x: P[]) => x.filter((p) => p.count.trim() || p.amount.trim() || (p.surplus ?? '').trim());
  // Not chosen: passed as none of the three, so the engine asks for it (rule 14), never taken as every tier.
  const tierSet = (f.tierSet || '') as TierSet;
  // A flat rate is taken as the reducing-balance rate with the same instalment; it has no moratorium.
  const flat = flatOf(f);
  const holidayMonths = flat ? 0 : f.holiday.trim() ? monthsOf(f.holiday) : ASSUMED.holiday.value;
  return {
    amount: money(f.amount), ratePct: flat?.ratePct ?? num(f.rate), tenureMonths: monthsOf(f.tenure), holidayMonths,
    ...(f.holidayInterest ? { holidayInterest: f.holidayInterest } : {}),
    every: (f.every ? Number(f.every) : ASSUMED.every.value) as Every, kind, start: startOf(f.start), exact: f.exact,
    interestMonthly: f.interestMonthly,
    ...(kind === 'step' ? { stepPct: num(f.step) } : {}),
    ...(kind === 'balloon' ? { balloon: money(f.balloon) } : {}),
    ...(kind === 'staggered' ? { shares: f.shares.split(/[,;\s]+/).filter(Boolean).map((x) => num(x) as number) } : {}),
    ...(kind === 'tiered' ? { tierSet, tiers: n(f.tiers).map((t, i, a) => ({ count: num(t.count) as number, ...((tierSet === 'own' ? t.amount.trim() : tierTyped(tierSet, i, a.length)) ? { instalment: money(t.amount) } : {}),
      ...((t.surplus ?? '').trim() ? { surplus: money(t.surplus as string) } : {}) })) } : {}),
    ...(kind === 'negotiated' ? { runs: n(f.runs).map((t, i, a) => ({ count: num(t.count) as number, ...(i < a.length - 1 ? { principal: money(t.amount) } : {}) })) } : {}),
    ...(kind === 'cash' ? { cash: { streams: streamsOf(f.cash, holidayMonths ?? 0, monthsOf(f.tenure)).filter((x): x is Stream => !!x), take: (f.take || undefined) as Take, ...(f.cover.trim() ? { cover: 1 + (num(f.cover) ?? NaN) / 100 } : {}) },
      ...(f.take === 'own' ? { runs: n(f.runs).map((t) => ({ count: num(t.count) as number, principal: money(t.amount) })) } : {}) } : {}),
    prepay: f.prepay.filter((x) => x.at.trim() || x.amount.trim()).map((x) => ({ at: num(x.at) as number, amount: money(x.amount) as number, then: x.then })),
    rates: f.rates.filter((x) => x.at.trim() || x.rate.trim()).map((x) => ({ at: num(x.at) as number, ratePct: num(x.rate) as number })),
  };
}

export const EVERY_WORD: Record<Every, string> = { 1: 'month', 3: 'quarter', 6: 'half year', 12: 'year' };
export const EVERY_OPTIONS = [
  { value: '1', label: 'Every month' }, { value: '3', label: 'Every quarter' }, { value: '6', label: 'Every half year' }, { value: '12', label: 'Every year' },
];
export const KIND_WORDS: Record<Kind, { label: string; hint: string }> = {
  // One short line each (SCHED3, EL-17 point 8): the shape beside it says the rest. No count of tiers (EL-15 point 2).
  emi: { label: 'EMI', hint: 'The same instalment every time.' },
  'equal-principal': { label: 'Equal principal', hint: 'The same principal, so the instalment falls.' },
  step: { label: 'Stepped', hint: 'The instalment rises each year by a step.' },
  tiered: { label: 'Tiered', hint: 'Its own EMI for each stretch of the loan.' },
  staggered: { label: 'Staggered', hint: 'Each year repays its own share of the loan.' },
  balloon: { label: 'Balloon', hint: 'Smaller instalments, a large last payment.' },
  bullet: { label: 'Bullet', hint: 'Interest only; the loan repaid at the end.' },
  negotiated: { label: 'Negotiated', hint: 'The principal agreed for each period; the last one repays the rest.' },
  cash: { label: 'From the cash you have', hint: 'You say what you can pay and when. We design the instalments to fit it.' },
};

/** What each missing or wrong fact asks, in plain words, and the field it points to. */
export const NEED_WORDS: Record<Need, [string, string]> = {
  amount: [LABELS.loanAmount, 'fld-amount'], rate: [LABELS.interestRate, 'fld-rate'], tenure: [LABELS.tenure, 'fld-tenure'],
  holiday: ['The moratorium before the first instalment (0 for none)', 'fld-holiday'], holidayInterest: ['How the moratorium interest is paid', 'fld-holidayInterest'],
  every: ['How often an instalment falls', 'fld-every'], kind: [LABELS.repayment, 'fld-kind'],
  fit: ['A tenure that, after the moratorium, is a whole number of instalment periods', 'fld-tenure'],
  step: ['The yearly step, in %', 'fld-step'], tiers: ['Two tiers or more', 'fld-tier-0-count'],
  tierCount: ['Tiers whose instalments add up to all the instalments', 'fld-tier-0-count'], tierAmount: ['The EMI of each tier you set', 'fld-tier-0-amount'],
  tierSet: ['Which tiers’ EMI you set', 'fld-tierSet'], tierSurplus: ['The surplus of each calculated tier, above zero', 'fld-tier-0-surplus'],
  tierFree: ['One tier left empty, to be calculated', 'fld-tier-0-amount'],
  tierOver: ['A set EMI that leaves something for the other tiers: alone, it repays the whole loan', 'fld-tier-0-amount'],
  shares: ['A share for each year of repayment', 'fld-shares'], sharesSum: ['Shares that add up to 100%', 'fld-shares'],
  balloon: ['The balloon, less than the loan', 'fld-balloon'], runs: ['The agreed principal', 'fld-run-0-count'],
  runCount: ['Periods whose instalments add up to all the instalments', 'fld-run-0-count'], runPrincipal: ['The principal of each period but the last', 'fld-run-0-amount'],
  runsOver: ['Agreed principal no more than the loan', 'fld-run-0-amount'],
  draws: ['Each later disbursement: its month, within the moratorium, and its share of the loan; the shares total less than 100%', 'fld-holiday'],
  endLump: ['A lump at the end, less than the loan, on an instalment that stays level', 'fld-kind'],
  prepay: ['Each lump sum’s instalment and amount, before the last instalment', 'fld-prepay-0-at'], rates: ['Each new rate’s instalment and rate', 'fld-rate-0-at'],
  cash: ['The cash you have for this loan', 'fld-cash-0-amount'], cashRow: ['The amount and the months of each source of cash', 'fld-cash-0-amount'],
  cashStart: ['The month the loan is disbursed, because seasonal income depends on the calendar', 'fld-cash-start'], take: ['How you repay the principal', 'fld-take'],
  cover: ['A cushion from 0% to 400%', 'fld-cover'], own: ['The principal for each period, covering every instalment', 'fld-run-0-count'],
};

/** A need's words with the count it asks to meet, when the plan has it: "Tiers whose instalments add up to all 78". */
export function needWords(n: Need, p: Plan): [string, string] {
  const [t, to] = n === 'amount' && p.kind === 'tiered' ? ['The loan amount, or each tier’s surplus for the maximum loan', 'fld-amount'] : NEED_WORDS[n];
  // A tier's need points at its own box: the set EMI's (the last tier's when only the last is set), the first surplus wanting.
  const tiers = p.tiers ?? [], set = p.tierSet;
  if ((n === 'tierAmount' || n === 'tierOver') && set === 'last' && tiers.length) return [t, `fld-tier-${tiers.length - 1}-amount`];
  if (n === 'tierSurplus') {
    const k = tiers.findIndex((x, i) => (x.surplus !== undefined ? !(x.surplus > 0) : set !== 'every' && !tierTyped(set, i, tiers.length)));
    return [t, `fld-tier-${Math.max(0, k)}-surplus`];
  }
  const c = count(p), known = Number.isInteger(c) && c >= 1;
  if (!known) return [t, to];
  const y = repaymentYears(p);
  if (n === 'tierCount') return [`Tiers whose instalments add up to all ${c}`, to];
  if (n === 'runCount') return [`Periods whose instalments add up to all ${c}`, to];
  if (n === 'shares') return [`A share for each of the ${y} year${y === 1 ? '' : 's'} of repayment`, to];
  return [t, to];
}

const rupees = (n: number) => rs(n, Math.abs(n - Math.round(n)) < 0.005 ? 0 : 2);
/** The figures shown: to the rupee as a lender rounds, to the paisa when the figures are asked exact. */
export const shown = (n: number, exact: boolean) => (exact ? rupees(n) : rs(n));
const words = (n: number, exact: boolean) => (exact ? inr(n, Math.abs(n - Math.round(n)) < 0.005 ? 0 : 2) : inr(n));

export interface Answer {
  s: Schedule; plan: Plan; every: string; kind: Kind;
  /** The instalments in a line: "₹33,214 a month for 83 months, then ₹33,190". */
  instalments: string;
  /** The answer in one figure (RC-8): the EMI, the one instalment, or the first of several, and how often. */
  hero: { label: string; figure: string; per: string };
  /** The kind set against an EMI on the same loan: its interest, and the difference in words. */
  vsEmi?: { interest: number; text: string };
  /** The interest the prepayments save, in words. */
  saves?: string;
  notes: string[];
  view: ScheduleView;
  /** The second computation's disagreements: figures withheld when any (rule 15). */
  blocked: string[];
  /** Designed from the cash: whether it repays the loan, why not, the ways out and the stretches (cash.ts). */
  cash?: CashSaid;
  /** From the cash with the loan left out: the largest loan, the ways of paying compared, each source’s part, what raises it (most.ts). */
  cashMost?: MostSaid;
  /** Tiered: every tier's EMI, set or worked out, against its surplus, and what the surplus cannot repay (UX-19.2). */
  tiers?: Tiers;
  /** Tiered with the loan amount left empty: the largest loan the tiers repay (UX-20.13), the engine's. */
  largest?: number;
  /** Tiered, every surplus typed: the most the surplus repays, every tier at its whole surplus, whatever is set (UX-21.5). */
  most?: number;
}

/** A tier as said: its EMI and its surplus as shown, the engine's figures beside them in `n`. */
export interface TierRow {
  tier: number; label: string; from: number; to: number; count: number; months: string;
  emi: string; set: boolean; surplus?: string; over?: string; n: { emi: number; surplus?: number; over?: number };
}
export interface Tiers {
  rows: TierRow[];
  /** The verdict in a line: within every surplus, or which tier is above its surplus and by how much. */
  say?: string;
  /** A worked tier above its surplus: the surplus cannot repay this loan. */
  short: boolean;
  /** At the whole surplus: the balance still owed after the last instalment, and the largest loan it repays. */
  shortfall?: string;
  /** How the worked tiers are rounded, and the last instalment. */
  rounding: string;
}

/** The tiers in words (UX-19.2, UX-19.7): every figure the engine's (`s.tiers`, `s.shortfall`), only formatted. */
export function tiersOf(s: Schedule, plan: Plan, everyWord: string): Tiers | undefined {
  const lines = s.tiers as TierLine[] | undefined;
  if (!lines?.length) return undefined;
  const exact = Boolean(plan.exact), set = plan.tierSet ?? 'every', per = (n: number) => (n === 1 ? `1 ${everyWord}` : `${n} ${everyWord === 'half year' ? 'half years' : `${everyWord}s`}`);
  const rows: TierRow[] = lines.map((t) => ({
    tier: t.tier, label: `Tier ${t.tier}`, from: t.from, to: t.to, count: t.count, months: per(t.count),
    emi: shown(t.instalment, exact), set: t.set, ...(t.surplus !== undefined ? { surplus: shown(t.surplus, exact) } : {}), ...(t.over !== undefined ? { over: shown(t.over, exact) } : {}),
    n: { emi: t.instalment, ...(t.surplus !== undefined ? { surplus: t.surplus } : {}), ...(t.over !== undefined ? { over: t.over } : {}) },
  }));
  const over = rows.filter((r) => r.over), worked = rows.filter((r) => !r.set), short = over.some((r) => !r.set);
  // "Tier 2 is ₹3,268 above its surplus", or "Above the surplus: tier 2 by ₹3,268, tier 3 by ₹4,184".
  const by = (r: TierRow) => `${r.set ? ' (set)' : ''} by ${r.over}`;
  const overWords = over.length === 1 ? `${over[0].label}${over[0].set ? ', as set,' : ''} is ${over[0].over} above its surplus`
    : `Above the surplus: ${over.map((r) => `tier ${r.tier}${by(r)}`).join(', ')}`;
  const anySurplus = rows.some((r) => r.surplus);
  // The share each worked tier takes of its surplus: the same for all of them, said once as a whole percent.
  const share = set !== 'every' && worked[0]?.n.surplus ? Math.round((worked[0].n.emi / worked[0].n.surplus) * 100) : undefined;
  const say = !anySurplus ? undefined
    : over.length ? `${overWords}.${short ? ' The surplus cannot repay this loan.' : ''}`
    : `Every tier within its surplus${share !== undefined ? `: each tier worked out takes ${share}% of its own` : ''}.`;
  const f = s.shortfall;
  const shortfall = f ? `Paid at the whole surplus${rows.some((r) => r.set) ? ', the set EMI as set' : ''}, ${shown(f.left, exact)} is still owed after the last instalment${f.largest !== undefined ? `; that surplus repays a loan of ${shown(f.largest, exact)} at most` : ''}.` : undefined;
  const first = worked[0], after = worked.slice(1), last = `the last instalment, ${shown(s.last, exact)}, takes what is left`;
  const rounding = exact ? `Worked to the paisa, unrounded; ${last}.`
    : set === 'every' ? `The last tier’s EMI is rounded up to the next rupee; ${last}.`
    : `${first.label}’s EMI is rounded up to the next rupee${after.length ? `; ${after.map((r) => `tier ${r.tier}’s`).join(' and ')} is that EMI times ${after.length > 1 ? 'each one’s' : 'its'} surplus over ${first.label.toLowerCase()}’s, rounded up again` : ''}; ${last}.`;
  return { rows, ...(say ? { say } : {}), short, ...(shortfall ? { shortfall } : {}), rounding };
}

/** Which tiers' EMI the borrower sets, as the choice offers it and the paper says it. */
export const TIER_SET_WORDS: Record<TierSet, string> = { every: 'Every tier but the last', first: 'The first tier only', last: 'The last tier only', own: 'Any tiers you choose' };

/** The tier presets (UX-20.13), as offered: the largest loan clears the loan amount, so the tiers' surplus sizes it. */
export type Preset = 'largest' | TierAim;
export const PRESET_WORDS: Record<Preset, { label: string; hint: string }> = {
  largest: { label: 'Maximum loan', hint: 'Every tier pays its whole surplus' },
  firstLow: { label: 'Lowest first EMI', hint: 'The later tiers pay their whole surplus' },
  leastInterest: { label: 'Least interest', hint: 'The earlier tiers pay their whole surplus' },
};
/** Every tier typed with its instalments and a surplus: what a preset or a slider needs. */
export const surplusesIn = (f: Facts) => f.tiers.every((t) => monthsOf(t.count) !== undefined && (t.surplus ?? '').trim() && (money(t.surplus as string) ?? 0) > 0);
/** The facts a preset leaves: every tier held as the engine works it for the aim (`tierAim`), or, for the largest loan, the
 * loan amount and every EMI left empty. Undefined when the plan cannot be worked for it yet. */
export function presetFacts(f: Facts, aim: Preset): Partial<Facts> | undefined {
  const clear = f.tiers.map((t) => ({ ...t, amount: '' }));
  if (aim === 'largest') return { amount: '', aim, tierSet: 'own', tiers: clear };
  const q = tierAim(planOf({ ...f, tierSet: 'own', tiers: clear }), aim);
  if ('needs' in q) return undefined;
  return { aim, tierSet: 'own', tiers: f.tiers.map((t, i) => ({ ...t, amount: q.tiers?.[i]?.instalment !== undefined ? inr(q.tiers[i].instalment as number) : '' })) };
}
/** The most the tiers' surplus repays (UX-21.5): every tier at its whole surplus, whatever EMIs are set; the engine's
 * `tierLargest`, worked a second way (`checkLargest`). Undefined until every tier's surplus and the loan's terms are in. */
export function mostOf(f: Facts): { amount: number; blocked: string[] } | undefined {
  if (f.kind !== 'tiered' || !surplusesIn(f)) return undefined;
  const r = tierLargest(planOf({ ...f, amount: '', tierSet: 'own', tiers: f.tiers.map((t) => ({ ...t, amount: '' })) }));
  if (!('amount' in r) || !(r.amount > 0)) return undefined;
  return { amount: r.amount, blocked: checkLargest(r.plan, r.amount, r.pay) };
}
/** A figure written back into a box: to the rupee, or to the paisa when the figures are asked exact. */
const typed = (n: number, exact: boolean) => (exact ? inr(n, Math.abs(n - Math.round(n)) < 0.005 ? 0 : 2) : inr(n));
/**
 * A tier's slider moved (Rahul, UX-21.4: "changing the sliders should adjust the loan amount automatically"): tier `k` at
 * `emi`, every other tier at its EMI as worked now (`now`), and the loan amount becomes the largest those EMIs repay (the
 * engine's `tierLargest`). One tier is left to be worked out, the last, or the first when the last is moved; for that
 * loan it comes to its EMI or a rupee under. Without the tiers' EMIs worked yet, the tier is held and the loan stands.
 */
export function slideTier(f: Facts, k: number, emi: number, now: (number | undefined)[]): Partial<Facts> {
  const n = f.tiers.length, j = k === n - 1 ? 0 : n - 1, pay = f.tiers.map((_, i) => (i === k ? emi : now[i]));
  if (pay.some((x) => !(x !== undefined && x > 0))) return { aim: '', ...holdTier(f, k, emi) };
  const w = (i: number) => typed(pay[i] as number, f.exact);
  // The tier left to be worked out pays at most its EMI now: given as its surplus here, for the search only.
  const r = tierLargest(planOf({ ...f, amount: '', tierSet: 'own', tiers: f.tiers.map((t, i) => ({ ...t, amount: i === j ? '' : w(i), surplus: i === j ? w(i) : t.surplus })) }));
  if (!('amount' in r) || !(r.amount > 0)) return { aim: '', ...holdTier(f, k, emi) };
  return { amount: typed(r.amount, f.exact), aim: '', tierSet: 'own', tiers: f.tiers.map((t, i) => ({ ...t, amount: i === j ? '' : w(i) })) };
}
/**
 * The loan amount typed (Rahul, UX-21.4: "entering the loan amount should adjust the EMI in tiers automatically"): on tiers
 * held by a preset or a slider, the tiers are worked again for it: the preset chosen kept, else each tier's EMI shared by
 * its surplus; left empty, the tiers go back to the largest loan (UX-21.1). EMIs set by hand (every, first, last) stand.
 */
export function amountTyped(f: Facts, t: string): Partial<Facts> {
  if (f.kind !== 'tiered' || f.tierSet !== 'own' || !surplusesIn(f) || t.trim() === f.amount.trim()) return { amount: t };
  const clear = f.tiers.map((x) => ({ ...x, amount: '' }));
  if (!t.trim()) return { amount: '', aim: 'largest', tiers: clear };
  if (f.aim === 'firstLow' || f.aim === 'leastInterest') { const p = presetFacts({ ...f, amount: t }, f.aim); if (p) return { amount: t, ...p }; }
  return { amount: t, aim: '', tiers: clear };
}
/** Tier `k` held at `emi` (a slider, UX-20.13): the tiers set so far stay set; one at least is left to be worked out
 * (the last, or the first when the last is the one moved). */
export function holdTier(f: Facts, k: number, emi: number): Partial<Facts> {
  const set = (f.tierSet || 'every') as TierSet, n = f.tiers.length;
  const held = f.tiers.map((t, i) => (i === k ? true : set === 'own' ? Boolean(t.amount.trim()) : tierTyped(set, i, n)));
  if (held.every(Boolean)) held[k === n - 1 ? 0 : n - 1] = false;
  return { tierSet: 'own', tiers: f.tiers.map((t, i) => ({ ...t, amount: i === k ? inr(emi) : held[i] ? t.amount : '' })) };
}

/** The tiers drawn to scale (UX-19.7), for the page and every copy of the paper alike: the engine's figures, as said. */
export function tierDrawingOf(t: Tiers): TierDrawing {
  return {
    title: 'Each tier’s EMI', keys: { set: 'EMI set', worked: 'Worked out', surplus: 'Surplus, the most the tier can give' },
    rows: t.rows.map((r) => ({ label: r.label, count: r.count, countText: r.months, emi: r.n.emi, emiText: r.emi, set: r.set,
      ...(r.n.surplus !== undefined ? { surplus: r.n.surplus, surplusText: r.surplus } : {}) })),
  };
}

export const monthLabel = (s: Schedule, k: number) => {
  const r = s.rows[k - 1];
  return r?.month ? monthShort(r.month) : `Month ${k}`;
};

/** The month of the highest instalment, where it is neither the first nor the last: a schedule that rises or jumps says so. */
export const peakOf = (s: Schedule, plan: Plan): number | undefined => {
  if (!(s.largest > s.first + 1) || !(s.largest > s.last + 1)) return undefined;
  const H = plan.holidayMonths ?? 0;
  return s.rows.find((r) => r.k > H && r.instalment && Math.abs(r.paid - s.largest) < 0.01)?.k;
};

/** A type chosen for its rate change or its lump sum asks for it: without one it would be a plain EMI. */
const wantedByType = (f: Facts): Need | undefined => (f.type === 'rates' && f.rates.length && !f.rates.some((x) => x.at.trim() || x.rate.trim()) ? 'rates'
  : f.type === 'lumps' && f.prepay.length && !f.prepay.some((x) => x.at.trim() || x.amount.trim()) ? 'prepay' : undefined);

export function answerOf(f: Facts): Answer | { needs: Need[]; plan: Plan; cashMost?: MostSaid } {
  const want = wantedByType(f), a = worked(f);
  return !want || ('needs' in a && a.needs.includes(want)) ? a : { needs: [...('needs' in a ? a.needs : []), want], plan: a.plan };
}
function worked(f: Facts): Answer | { needs: Need[]; plan: Plan; cashMost?: MostSaid } {
  let plan = planOf(f), largest: number | undefined, more: string[] = [], cashMost: MostSaid | undefined;
  // The largest loan the cash repays: everything but the amount is asked first, then the amount is the engine's.
  if (findsMost(f)) {
    const take = mostTake(f), probe: Plan = { ...plan, amount: 1e5, runs: undefined, cash: { ...plan.cash!, take } }, tried = repaymentSchedule(probe);
    if (!isSchedule(tried)) return { needs: tried.needs, plan: probe };
    cashMost = mostSaid(probe, take);
    if (!cashMost || !(cashMost.amount > 0)) return { needs: cashMost ? [] : ['cashRow'], plan: probe, ...(cashMost ? { cashMost } : {}) };
    plan = { ...probe, amount: cashMost.amount }; largest = cashMost.amount;
    if (!holds(plan)) more = ['your cash does not repay the largest loan we worked out'];
  }
  // Tiered with the loan amount left empty (UX-20.13): the largest loan the tiers repay, each at its surplus or set EMI.
  if (plan.kind === 'tiered' && plan.amount === undefined) {
    const own = repaymentSchedule(plan), others = isSchedule(own) ? [] : own.needs.filter((x) => x !== 'amount' && x !== 'tierSet' && x !== 'tierSurplus' && x !== 'tierAmount' && x !== 'tierFree');
    const r = others.length ? undefined : tierLargest(plan);
    // UX-25.6 (Rahul's video, 07-12-2026): tiers of 120 and 240 instalments on 360 months with a 36-month holiday (324
    // instalments) were told "the loan amount, or each tier's surplus" and showed nothing. Say what is wrong instead; a
    // surplus wanting keeps the loan's words, which name both ways out.
    if (r && 'needs' in r && r.needs.some((x) => x !== 'tierSurplus')) return { needs: r.needs, plan };
    if (r && 'amount' in r && r.amount > 0) { largest = r.amount; more = checkLargest(r.plan, r.amount, r.pay); plan = { ...r.plan, exact: plan.exact }; }
  }
  const made = repaymentSchedule(plan);
  if (!isSchedule(made)) return { needs: made.needs, plan };
  // Checked as worked, then shown as it is paid: what the cash leaves unpaid is a balance, never a last instalment.
  const m = mostOf(f), s = asPaid(plan, made);
  const blocked = [...more, ...(m?.blocked ?? []), ...checkSchedule(plan, made)], exact = Boolean(plan.exact), kind = plan.kind as Kind, every = EVERY_WORD[plan.every as Every];
  const st = s.stretches, many = (n: number) => (n === 1 ? `1 ${every}` : `${n} ${every === 'half year' ? 'half years' : `${every}s`}`);
  const instalments = st.length <= 4
    ? st.map((x, i) => `${shown(x.amount, exact)}${i === 0 ? ` per ${every}` : ''}${x.to > x.from || i === 0 ? ` for ${many(x.to - x.from + 1)}` : ''}`).join(', then ')
    : `${shown(s.first, exact)} at first${peakOf(s, plan) ? `, ${shown(s.largest, exact)} at the highest (${monthLabel(s, peakOf(s, plan)!)})` : ''} and ${shown(s.last, exact)} at the last`;
  const hero = largest !== undefined ? { label: 'Maximum loan', figure: shown(largest, exact), per: kind === 'cash' ? 'that the cash available repays within the tenure' : 'that the tiers repay at the EMIs below' } : { label: kind === 'emi' ? 'The EMI' : kind === 'tiered' ? 'The first tier’s EMI' : st.length === 1 ? 'The instalment' : 'The first instalment', figure: shown(st[0]?.amount ?? s.first, exact), per: `per ${every}${st[0] ? ` for ${many(st[0].to - st[0].from + 1)}` : ''}` };
  const notes: string[] = [];
  if (s.count < s.planned) notes.push(`The loan is repaid after ${s.count} instalments, ${s.planned - s.count} before the tenure’s end.`);
  if (s.grows.length && plan.kind !== 'cash') notes.push(`In ${s.grows.length === 1 ? monthLabel(s, s.grows[0]) : `${s.grows.length} instalments from ${monthLabel(s, s.grows[0])}`}, the instalment is less than the interest, so the balance grows.`);
  if (s.added) notes.push(`The moratorium interest, ${shown(s.added, exact)}, is added to the loan: the instalments repay ${shown(s.base, exact)}.`);
  if (plan.interestMonthly && !isLevel(kind) && (plan.every as number) > 1) notes.push('Interest is paid every month; the principal falls with each instalment.');
  // Against an EMI and without the prepayments: the engine's differences (engine/schedule.ts `compared`), only said here.
  const c = compared(plan, made), e = s.cash?.left ? undefined : c.emi, changes = plan.prepay?.length || plan.rates?.length ? ', with the same lump sums and rate changes' : '';
  const vsEmi = e && {
    interest: e.interest,
    text: Math.abs(e.more) < 0.5 ? `The same interest as an EMI on this loan${changes}.`
      : `${shown(Math.abs(e.more), exact)} ${e.more < 0 ? 'less' : 'more'} interest than an EMI on this loan${changes} (${shown(e.interest, exact)}).`,
  };
  const saves = c.prepaySaves !== undefined && c.prepaySaves >= 0.5
    ? `The lump sum${(plan.prepay?.length ?? 0) > 1 ? 's save' : ' saves'} ${shown(c.prepaySaves, exact)} of interest.` : undefined;
  const tiers = kind === 'tiered' ? tiersOf(s, plan, every) : undefined;
  return { s, plan, every, kind, instalments, hero, ...(largest !== undefined ? { largest } : {}), ...(m ? { most: m.amount } : {}), ...(tiers ? { tiers } : {}), ...(kind === 'cash' ? { cash: cashSaid(plan, s) } : {}), ...(cashMost ? { cashMost } : {}), ...(vsEmi ? { vsEmi } : {}), ...(saves ? { saves } : {}), notes, view: viewOf(s, plan, instalments), blocked };
}

/** The schedule as the loan's life picture takes it (site/src/dscr/Schedule.tsx, shared with the DSCR and the report). */
export function viewOf(s: Schedule, plan: Plan, level: string): ScheduleView {
  const exact = Boolean(plan.exact), ym = (k: number) => String(k);
  const m = (r: Schedule['rows'][number]) => ({
    ym: ym(r.k), month: r.month ? monthShort(r.month) : `Month ${r.k}`,
    opening: words(r.opening, exact), interest: words(r.interest, exact), principal: words(r.principal + (r.prepaid ?? 0), exact), paid: words(r.paid + (r.prepaid ?? 0), exact), closing: words(r.closing, exact),
    n: { opening: r.opening, interest: r.interest, principal: r.principal + (r.prepaid ?? 0), paid: r.paid + (r.prepaid ?? 0), closing: r.closing },
    ...(r.instalment ? { instalment: r.instalment } : {}), ...(r.k <= (plan.holidayMonths ?? 0) ? { holiday: true as const } : {}),
  });
  const paying = s.rows.filter((r) => r.instalment), loan = plan.amount as number;
  const mark = (kind: ScheduleMark['kind'], r?: Schedule['rows'][number]): ScheduleMark[] => (r ? [{ kind, ym: ym(r.k), month: r.month ? monthShort(r.month) : `Month ${r.k}` }] : []);
  const first = paying[0], cross = paying.find((r) => r.principal > r.interest), half = paying.find((r) => r.closing <= loan / 2);
  // The ruled total (POL3): to the rupee the years cast (engine/cast.ts) and add to it; to the paisa when asked exact.
  // A lump sum repays the loan too, so it is in the year's principal and in what the year paid: each balance follows.
  const ps = s.years.map((y) => y.principal + (y.prepaid ?? 0)), is = s.years.map((y) => y.interest), pd = s.years.map((y) => y.paid + (y.prepaid ?? 0));
  const rp = castWithTotal(ps), ip = castWithTotal(s.years.map((y) => y.interest));
  const col = (c: { parts: number[]; total: number }, xs: number[], k?: number) => (exact ? words(k === undefined ? sum(xs) : xs[k], true) : inr(k === undefined ? c.total : c.parts[k]));
  const pp = castWithTotal(pd), left = s.cash?.left ?? 0;
  const why = left > 0 ? `The principal repaid is ${shown(left, exact)} less than the loan, because that much is still unpaid.`
    : s.added > 0 ? `The principal repaid is ${shown(s.added, exact)} more than the ${shown(loan, exact)} borrowed, because the moratorium’s interest was added to the loan.` : undefined;
  return {
    ...(why ? { why } : {}),
    level: `${level}.`, loan: words(loan, exact), interest: words(s.interest, exact), paid: words(s.paid + s.prepaid, exact), n: { loan, interest: s.interest }, count: s.count,
    total: { principal: col(rp, ps), interest: col(ip, is), paid: col(pp, pd) },
    marks: [...mark('first', first), ...(cross && cross !== first ? mark('cross', cross) : []), ...mark('half', half), ...mark('last', paying[paying.length - 1])]
      .sort((a, b) => Number(a.ym) - Number(b.ym)),
    years: s.years.map((y, k) => ({
      fy: y.year, interest: col(ip, is, k), principal: col(rp, ps, k), paid: col(pp, pd, k), closing: words(y.closing, exact),
      n: { interest: y.interest, principal: ps[k], closing: y.closing },
      months: s.rows.filter((r) => r.year === y.year).map(m),
    })),
  };
}

/** The linked fields (FLOW3, D-UX-435; `engine/schedule-links.ts`): figures typed that a later answer left behind. */
export const misfitsOf = (f: Facts): ScheduleMisfit[] => scheduleMisfits(planOf(f), { tiers: blanksOf(f.tiers), runs: blanksOf(f.runs) });
/** Rows not typed yet: while one is empty, the instalments left over are its own and nothing is wrong. */
const blanksOf = (xs: TierPair[]) => xs.filter((x) => !(x.count.trim() || x.amount.trim() || (x.surplus ?? '').trim())).length;
/** The need each misfit stands for: said once, as a misfit with its fix, never also as a chip. */
export const MISFIT_NEED: Record<ScheduleMisfit['field'], Need> = { tenure: 'fit', shares: 'shares', tiers: 'tierCount', runs: 'runCount', balloon: 'balloon', prepay: 'prepay', rates: 'rates' };
/** A misfit's fix put into the facts as typed; a misfit with no fitting figure to offer comes back as it was. */
export function takeMisfit(f: Facts, m: ScheduleMisfit, t: ScheduleMisfit['take'] = m.take): Facts {
  if (!t) return f;
  if ('tenure' in t) return { ...f, tenure: String(t.tenure) };
  if ('shares' in t) return { ...f, shares: t.shares.join(', ') };
  const list = m.field === 'tiers' ? 'tiers' : m.field === 'runs' ? 'runs' : undefined;
  if (!list) return f;
  const xs = f[list] as TierPair[], last = xs.map((x) => !!(x.count.trim() || x.amount.trim() || (x.surplus ?? "").trim())).lastIndexOf(true);
  if (last < 0) return f;
  return { ...f, [list]: xs.map((x, k) => (k === last ? { ...x, count: String(t.lastCount) } : x)), ...(list === 'tiers' ? { aim: '' } : {}) } as Facts;
}
