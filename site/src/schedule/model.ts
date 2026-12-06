/**
 * The repayment schedule page's facts and words (REPAY1). The facts as typed (strings), read into the engine's plan; the
 * engine's schedule (engine/schedule.ts) turned into words and rupees. No figure is worked out here: every amount is the
 * engine's, only formatted (rule 12).
 */
import { parseAmount } from '../../../engine/parse';
import { compared, count, isSchedule, isLevel, repaymentSchedule, repaymentYears, TIERS_MOST, type Every, type Kind, tierTyped, type Need, type Plan, type Schedule, type TierLine, type TierSet } from '../../../engine/schedule';
import { checkSchedule } from '../../../engine/schedule-check';
import { inr, rs } from '../../../engine/util';
import { monthShort, type ScheduleMark, type ScheduleView } from '../worked/schedule';
import type { TierDrawing } from '../doc/doc';

export interface Pair { count: string; amount: string }
/** A tier as typed: its instalments, its EMI (when set) and its surplus, the most it can give to the EMI (UX-19.2). */
export interface TierPair extends Pair { surplus?: string }
export interface Facts {
  amount: string; rate: string; tenure: string; holiday: string; holidayInterest: '' | 'paid' | 'added';
  every: '' | '1' | '3' | '6' | '12'; kind: '' | Kind; start: string;
  step: string; balloon: string; shares: string; tiers: TierPair[]; runs: Pair[];
  /** Which tiers' EMIs are typed (UX-19.2): every one but the last, the first only or the last only; asked, never assumed. */
  tierSet?: '' | TierSet;
  interestMonthly: boolean; exact: boolean;
  prepay: { at: string; amount: string; then: 'sooner' | 'smaller' }[];
  rates: { at: string; rate: string }[];
}
export const blank = (): Facts => ({
  amount: '', rate: '', tenure: '', holiday: '', holidayInterest: '', every: '', kind: '', start: '',
  step: '', balloon: '', shares: '', tiers: [{ count: '', amount: '', surplus: '' }, { count: '', amount: '', surplus: '' }], tierSet: '', runs: [{ count: '', amount: '' }, { count: '', amount: '' }],
  interestMonthly: false, exact: false, prepay: [], rates: [],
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

export function planOf(f: Facts): Plan {
  const kind = f.kind || undefined, n = <P extends TierPair>(x: P[]) => x.filter((p) => p.count.trim() || p.amount.trim() || (p.surplus ?? '').trim());
  // Not chosen: passed as none of the three, so the engine asks for it (rule 14), never taken as every tier.
  const tierSet = (f.tierSet || '') as TierSet;
  return {
    amount: money(f.amount), ratePct: num(f.rate), tenureMonths: monthsOf(f.tenure), holidayMonths: f.holiday.trim() ? monthsOf(f.holiday) : undefined,
    ...(f.holidayInterest ? { holidayInterest: f.holidayInterest } : {}),
    every: f.every ? (Number(f.every) as Every) : undefined, kind, start: startOf(f.start), exact: f.exact,
    interestMonthly: f.interestMonthly,
    ...(kind === 'step' ? { stepPct: num(f.step) } : {}),
    ...(kind === 'balloon' ? { balloon: money(f.balloon) } : {}),
    ...(kind === 'staggered' ? { shares: f.shares.split(/[,;\s]+/).filter(Boolean).map((x) => num(x) as number) } : {}),
    ...(kind === 'tiered' ? { tierSet, tiers: n(f.tiers).map((t, i, a) => ({ count: num(t.count) as number, ...(tierTyped(tierSet, i, a.length) ? { instalment: money(t.amount) } : {}),
      ...((t.surplus ?? '').trim() ? { surplus: money(t.surplus as string) } : {}) })) } : {}),
    ...(kind === 'negotiated' ? { runs: n(f.runs).map((t, i, a) => ({ count: num(t.count) as number, ...(i < a.length - 1 ? { principal: money(t.amount) } : {}) })) } : {}),
    prepay: f.prepay.filter((x) => x.at.trim() || x.amount.trim()).map((x) => ({ at: num(x.at) as number, amount: money(x.amount) as number, then: x.then })),
    rates: f.rates.filter((x) => x.at.trim() || x.rate.trim()).map((x) => ({ at: num(x.at) as number, ratePct: num(x.rate) as number })),
  };
}

export const EVERY_WORD: Record<Every, string> = { 1: 'month', 3: 'quarter', 6: 'half year', 12: 'year' };
export const EVERY_OPTIONS = [
  { value: '1', label: 'Every month' }, { value: '3', label: 'Every quarter' }, { value: '6', label: 'Every half year' }, { value: '12', label: 'Every year' },
];
export const KIND_WORDS: Record<Kind, { label: string; hint: string }> = {
  emi: { label: 'EMI', hint: 'The same instalment every time, interest and principal together.' },
  'equal-principal': { label: 'Equal principal', hint: 'The same principal every time, the interest on top: the instalment falls.' },
  step: { label: 'Stepped', hint: 'Progressive: the instalment rises each year by a step. A negative step makes it fall.' },
  tiered: { label: 'Tiered', hint: `Up to ${TIERS_MOST} tiers, each with its own EMI: set them all, or the first or the last, the rest following each tier’s surplus.` },
  staggered: { label: 'Staggered', hint: 'Each year repays its own share of the loan: 10%, 20%, 30%, 40%.' },
  balloon: { label: 'Balloon', hint: 'Smaller instalments, and a large payment with the last one.' },
  bullet: { label: 'Bullet', hint: 'Interest only, and the whole loan repaid in one payment at the end.' },
  negotiated: { label: 'Negotiated', hint: 'The principal of each instalment as agreed with the lender.' },
};

/** What each missing or wrong fact asks, in plain words, and the field it points to. */
export const NEED_WORDS: Record<Need, [string, string]> = {
  amount: ['The loan amount', 'fld-amount'], rate: ['The rate of interest, a year', 'fld-rate'], tenure: ['The whole tenure, the holiday inside it', 'fld-tenure'],
  holiday: ['The holiday before the first instalment (0 for none)', 'fld-holiday'], holidayInterest: ['Whether the holiday’s interest is paid or added to the loan', 'fld-holidayInterest'],
  every: ['How often an instalment falls', 'fld-every'], kind: ['How the loan is repaid', 'fld-kind'],
  fit: ['A tenure that, after the holiday, is a whole number of instalment periods', 'fld-tenure'],
  step: ['The yearly step, in %', 'fld-step'], tiers: [`Two to ${TIERS_MOST} tiers`, 'fld-tier-0-count'],
  tierCount: ['Tiers whose instalments add up to all the instalments', 'fld-tier-0-count'], tierAmount: ['The EMI of each tier you set', 'fld-tier-0-amount'],
  tierSet: ['Which tiers’ EMI you set', 'fld-tierSet'], tierSurplus: ['The surplus of each tier worked out, more than nil', 'fld-tier-0-surplus'],
  tierOver: ['A set EMI that leaves something for the other tiers: alone, it repays the whole loan', 'fld-tier-0-amount'],
  shares: ['A share for each year of repayment', 'fld-shares'], sharesSum: ['Shares that add up to 100%', 'fld-shares'],
  balloon: ['The balloon, less than the loan', 'fld-balloon'], runs: ['The agreed principal', 'fld-run-0-count'],
  runCount: ['Runs whose instalments add up to all the instalments', 'fld-run-0-count'], runPrincipal: ['The principal of each run but the last', 'fld-run-0-amount'],
  runsOver: ['Agreed principal no more than the loan', 'fld-run-0-amount'],
  draws: ['Each later draw’s month, inside the holiday, and its share, the shares under 100%', 'fld-holiday'],
  endLump: ['A lump at the end, less than the loan, on an instalment that stays level', 'fld-kind'],
  prepay: ['Each prepayment’s instalment and amount, before the last instalment', 'fld-prepay-0-at'], rates: ['Each new rate’s instalment and rate', 'fld-rate-0-at'],
};

/** A need's words with the count it asks to meet, when the plan has it: "Tiers whose instalments add up to all 78". */
export function needWords(n: Need, p: Plan): [string, string] {
  const [t, to] = NEED_WORDS[n];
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
  if (n === 'runCount') return [`Runs whose instalments add up to all ${c}`, to];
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
  /** Tiered: every tier's EMI, set or worked out, against its surplus, and what the surplus cannot repay (UX-19.2). */
  tiers?: Tiers;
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
export const TIER_SET_WORDS: Record<TierSet, string> = { every: 'Every tier but the last', first: 'The first tier only', last: 'The last tier only' };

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

export function answerOf(f: Facts): Answer | { needs: Need[]; plan: Plan } {
  const plan = planOf(f), s = repaymentSchedule(plan);
  if (!isSchedule(s)) return { needs: s.needs, plan };
  const blocked = checkSchedule(plan, s), exact = Boolean(plan.exact), kind = plan.kind as Kind, every = EVERY_WORD[plan.every as Every];
  const st = s.stretches, many = (n: number) => (n === 1 ? `1 ${every}` : `${n} ${every === 'half year' ? 'half years' : `${every}s`}`);
  const instalments = st.length <= 4
    ? st.map((x, i) => `${shown(x.amount, exact)}${i === 0 ? ` a ${every}` : ''}${x.to > x.from || i === 0 ? ` for ${many(x.to - x.from + 1)}` : ''}`).join(', then ')
    : `${shown(s.first, exact)} at first, ${s.last < s.first ? 'falling' : 'changing'} to ${shown(s.last, exact)} at the last; the largest ${shown(s.largest, exact)}`;
  const hero = { label: kind === 'emi' ? 'The EMI' : kind === 'tiered' ? 'The first tier’s EMI' : st.length === 1 ? 'The instalment' : 'The first instalment', figure: shown(st[0]?.amount ?? s.first, exact), per: `a ${every}${st[0] ? ` for ${many(st[0].to - st[0].from + 1)}` : ''}` };
  const notes: string[] = [];
  if (s.count < s.planned) notes.push(`The loan is repaid after ${s.count} instalments, ${s.planned - s.count} before the tenure’s end.`);
  if (s.grows.length) notes.push(`In ${s.grows.length === 1 ? monthLabel(s, s.grows[0]) : `${s.grows.length} instalments from ${monthLabel(s, s.grows[0])}`}, the instalment is less than the interest, so the balance grows.`);
  if (s.added) notes.push(`The holiday’s interest, ${shown(s.added, exact)}, is added to the loan: the instalments repay ${shown(s.base, exact)}.`);
  if (plan.interestMonthly && !isLevel(kind) && (plan.every as number) > 1) notes.push('Interest is paid every month; the principal falls with each instalment.');
  // Against an EMI and without the prepayments: the engine's differences (engine/schedule.ts `compared`), only said here.
  const c = compared(plan, s), e = c.emi, changes = plan.prepay?.length || plan.rates?.length ? ', with the same prepayments and rate changes' : '';
  const vsEmi = e && {
    interest: e.interest,
    text: Math.abs(e.more) < 0.5 ? `The same interest as an EMI on this loan${changes}.`
      : `${shown(Math.abs(e.more), exact)} ${e.more < 0 ? 'less' : 'more'} interest than an EMI on this loan${changes} (${shown(e.interest, exact)}).`,
  };
  const saves = c.prepaySaves !== undefined && c.prepaySaves >= 0.5
    ? `The prepayment${(plan.prepay?.length ?? 0) > 1 ? 's save' : ' saves'} ${shown(c.prepaySaves, exact)} of interest.` : undefined;
  const tiers = kind === 'tiered' ? tiersOf(s, plan, every) : undefined;
  return { s, plan, every, kind, instalments, hero, ...(tiers ? { tiers } : {}), ...(vsEmi ? { vsEmi } : {}), ...(saves ? { saves } : {}), notes, view: viewOf(s, plan, instalments), blocked };
}

/** The schedule as the loan's life picture takes it (site/src/dscr/Schedule.tsx, shared with the DSCR and the report). */
export function viewOf(s: Schedule, plan: Plan, level: string): ScheduleView {
  const exact = Boolean(plan.exact), ym = (k: number) => String(k);
  const m = (r: Schedule['rows'][number]) => ({
    ym: ym(r.k), month: r.month ? monthShort(r.month) : `Month ${r.k}`,
    opening: words(r.opening, exact), interest: words(r.interest, exact), principal: words(r.principal, exact), paid: words(r.paid, exact), closing: words(r.closing, exact),
    n: { opening: r.opening, interest: r.interest, principal: r.principal, paid: r.paid, closing: r.closing },
    ...(r.instalment ? { instalment: r.instalment } : {}), ...(r.k <= (plan.holidayMonths ?? 0) ? { holiday: true as const } : {}),
  });
  const paying = s.rows.filter((r) => r.instalment), loan = plan.amount as number;
  const mark = (kind: ScheduleMark['kind'], r?: Schedule['rows'][number]): ScheduleMark[] => (r ? [{ kind, ym: ym(r.k), month: r.month ? monthShort(r.month) : `Month ${r.k}` }] : []);
  const first = paying[0], cross = paying.find((r) => r.principal > r.interest), half = paying.find((r) => r.closing <= loan / 2);
  return {
    level: `${level}.`, loan: words(loan, exact), interest: words(s.interest, exact), n: { loan, interest: s.interest }, count: s.count,
    marks: [...mark('first', first), ...(cross && cross !== first ? mark('cross', cross) : []), ...mark('half', half), ...mark('last', paying[paying.length - 1])]
      .sort((a, b) => Number(a.ym) - Number(b.ym)),
    years: s.years.map((y) => ({
      fy: y.year, interest: words(y.interest, exact), principal: words(y.principal, exact), closing: words(y.closing, exact),
      n: { interest: y.interest, principal: y.principal, closing: y.closing },
      months: s.rows.filter((r) => r.year === y.year).map(m),
    })),
  };
}
