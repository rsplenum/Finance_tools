/**
 * The repayment schedule page's facts and words (REPAY1). The facts as typed (strings), read into the engine's plan; the
 * engine's schedule (engine/schedule.ts) turned into words and rupees. No figure is worked out here: every amount is the
 * engine's, only formatted (rule 12).
 */
import { parseAmount } from '../../../engine/parse';
import { compared, count, isSchedule, isLevel, repaymentSchedule, repaymentYears, TIERS_MOST, type Every, type Kind, type Need, type Plan, type Schedule } from '../../../engine/schedule';
import { checkSchedule } from '../../../engine/schedule-check';
import { inr, rs } from '../../../engine/util';
import { monthShort, type ScheduleMark, type ScheduleView } from '../worked/schedule';

export interface Pair { count: string; amount: string }
export interface Facts {
  amount: string; rate: string; tenure: string; holiday: string; holidayInterest: '' | 'paid' | 'added';
  every: '' | '1' | '3' | '6' | '12'; kind: '' | Kind; start: string;
  step: string; balloon: string; shares: string; tiers: Pair[]; runs: Pair[];
  interestMonthly: boolean; exact: boolean;
  prepay: { at: string; amount: string; then: 'sooner' | 'smaller' }[];
  rates: { at: string; rate: string }[];
}
export const blank = (): Facts => ({
  amount: '', rate: '', tenure: '', holiday: '', holidayInterest: '', every: '', kind: '', start: '',
  step: '', balloon: '', shares: '', tiers: [{ count: '', amount: '' }, { count: '', amount: '' }], runs: [{ count: '', amount: '' }, { count: '', amount: '' }],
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
  const kind = f.kind || undefined, n = (x: Pair[]) => x.filter((p) => p.count.trim() || p.amount.trim());
  return {
    amount: money(f.amount), ratePct: num(f.rate), tenureMonths: monthsOf(f.tenure), holidayMonths: f.holiday.trim() ? monthsOf(f.holiday) : undefined,
    ...(f.holidayInterest ? { holidayInterest: f.holidayInterest } : {}),
    every: f.every ? (Number(f.every) as Every) : undefined, kind, start: startOf(f.start), exact: f.exact,
    interestMonthly: f.interestMonthly,
    ...(kind === 'step' ? { stepPct: num(f.step) } : {}),
    ...(kind === 'balloon' ? { balloon: money(f.balloon) } : {}),
    ...(kind === 'staggered' ? { shares: f.shares.split(/[,;\s]+/).filter(Boolean).map((x) => num(x) as number) } : {}),
    ...(kind === 'tiered' ? { tiers: n(f.tiers).map((t, i, a) => ({ count: num(t.count) as number, ...(i < a.length - 1 ? { instalment: money(t.amount) } : {}) })) } : {}),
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
  tiered: { label: 'Tiered', hint: `Up to ${TIERS_MOST} tiers, each with its own instalment. The last tier’s is worked out.` },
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
  tierCount: ['Tiers whose instalments add up to all the instalments', 'fld-tier-0-count'], tierAmount: ['The instalment of each tier but the last', 'fld-tier-0-amount'],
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
  const hero = { label: kind === 'emi' ? 'The EMI' : st.length === 1 ? 'The instalment' : 'The first instalment', figure: shown(st[0]?.amount ?? s.first, exact), per: `a ${every}${st[0] ? ` for ${many(st[0].to - st[0].from + 1)}` : ''}` };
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
  return { s, plan, every, kind, instalments, hero, ...(vsEmi ? { vsEmi } : {}), ...(saves ? { saves } : {}), notes, view: viewOf(s, plan, instalments), blocked };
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
