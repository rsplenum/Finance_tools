/**
 * The cash a borrower has for the loan, as typed and as said (UX-124). Each row is one source of cash; a start left empty
 * follows the row before it, said back under the row, so nothing is assumed out of sight. Every amount is the engine's
 * (engine/cash.ts, engine/cash-ways.ts), only put into words here.
 */
import { TAKES, type CashWhat, type Stream, type Take } from '../../../engine/cash';
import { allCash, cashLimits, cashPhases, cashWays, moratoriumCash, ownPrincipal, type CashPhase, type CashWay } from '../../../engine/cash-ways';
import { parseAmount } from '../../../engine/parse';
import type { Plan, Schedule } from '../../../engine/schedule';
import { inr } from '../../../engine/util';
import { monthShort } from '../worked/schedule';
import { monthsOf, shown, type Facts } from './model';

/** One source of cash as typed. `for` in months (empty: to the end of the loan); `from` the loan month it starts in;
 * `left` the EMIs a running loan still has; `months` the calendar months of a seasonal income, 1 to 12. */
export interface CashRow { what: CashWhat; amount: string; for: string; from: string; rise: string; left: string; months: number[] }
export const cashRow = (what: CashWhat = 'income'): CashRow => ({ what, amount: '', for: '', from: '', rise: '', left: '', months: [] });

export const WHAT_WORDS: Record<CashWhat, { label: string; hint: string; amount: string }> = {
  income: { label: 'Monthly surplus', hint: 'What a business or a salary leaves each month.', amount: 'Available per month' },
  rent: { label: 'Rent or a lease', hint: 'Starts on a date, and can rise each year.', amount: 'Rent per month for this loan' },
  freed: { label: 'An EMI that will end', hint: 'When that loan is over, its EMI can go into this one.', amount: 'Its EMI per month' },
  season: { label: 'Seasonal income', hint: 'A harvest, a festival or a school term.', amount: 'Amount in each of those months' },
  once: { label: 'A one-time sum', hint: 'A sale, a maturity, a bonus or a subsidy.', amount: 'The amount' },
};
export const TAKE_WORDS: Record<Take, { label: string; hint: string }> = {
  even: { label: 'The same instalment', hint: 'One level instalment; less only in months when the cash is less.' },
  share: { label: 'The same share of the cash', hint: 'The instalment rises and falls with your cash, so you always keep the same share of it spare.' },
  equal: { label: 'The same principal', hint: 'Principal stays equal and the interest falls, so the instalment falls.' },
  first: { label: 'More principal at the beginning', hint: 'Higher instalments early, lower ones later; less interest in total.' },
  later: { label: 'More principal towards the end', hint: 'Lower instalments early, higher ones later; more interest in total.' },
  soonest: { label: 'All the cash, to finish early', hint: 'Every rupee available repays the loan, so the interest is the least.' },
  own: { label: 'I decide the principal', hint: 'You type it for each period. We check that it repays the loan and fits the cash.' },
};
export const TAKE_LIST = TAKES;
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const num = (s: string) => { const t = s.replace(/[,%\s]/g, ''); return t === '' || !/^-?\d*\.?\d+$/.test(t) ? NaN : Number(t); };
export const typedRow = (r: CashRow) => !!(r.amount.trim() || r.for.trim() || r.from.trim() || r.left.trim() || r.months.length);

/** The rows as the engine's sources, one for one with the rows typed; a start that cannot be known is NaN, so it is asked. */
export function streamsOf(rows: CashRow[], holiday: number, tenure?: number): (Stream | undefined)[] {
  let next: number = holiday + 1;
  return rows.map((r) => {
    if (!typedRow(r)) return undefined;
    const amount = r.amount.trim() ? parseAmount(r.amount) ?? NaN : NaN, rise = r.rise.trim() ? { risePct: num(r.rise) } : {};
    if (r.what === 'once') return { what: r.what, amount, from: monthsOf(r.from) ?? NaN };
    if (r.what === 'freed') return { what: r.what, amount, from: r.left.trim() ? (monthsOf(r.left) ?? NaN) + 1 : NaN };
    const from = r.from.trim() ? monthsOf(r.from) ?? NaN : r.what === 'season' ? holiday + 1 : next;
    const span = r.for.trim() ? monthsOf(r.for) ?? NaN : undefined, end = span === undefined ? undefined : from + span - 1;
    // A source that lasts as long as the loan is open at its end, so a longer tenure can still count on it.
    const to = end !== undefined && tenure !== undefined && end >= tenure ? undefined : end;
    if (r.what !== 'season') next = end === undefined ? NaN : end + 1;
    return { what: r.what, amount, from, ...(to !== undefined ? { to } : {}), ...rise, ...(r.what === 'season' ? { months: [...r.months].sort((a, b) => a - b) } : {}) };
  });
}

const money = (n: number) => `₹${inr(n)}`;
const monthName = (start: string | undefined, k: number) => {
  if (!start) return `month ${k}`;
  const [y, m] = start.split('-').map(Number), t = y * 12 + m - 1 + k - 1;
  return `month ${k} (${monthShort(`${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`)})`;
};
/** A source read back: how much, from when, until when. What is still wanting is said instead. */
export function rowSaid(r: CashRow, s: Stream | undefined, start?: string): string | undefined {
  if (!s || !(s.amount > 0)) return undefined;
  if (r.what === 'season' && !r.months.length) return 'Choose the months it comes in.';
  if (!Number.isInteger(s.from)) return r.what === 'freed' ? 'Type how many EMIs are left.' : r.what === 'once' ? 'Type the loan month it comes in.' : 'The cash in the row before this one lasts to the end of the loan. Type the loan month this one starts in.';
  const from = monthName(start, s.from), rise = s.risePct ? `, ${s.risePct > 0 ? 'rising' : 'falling'} ${Math.abs(s.risePct)}% every 12 months` : '';
  if (r.what === 'once') return `${money(s.amount)} once, in ${from}`;
  if (r.what === 'season') return `${money(s.amount)} in each of ${new Intl.ListFormat('en-GB').format(r.months.slice().sort((a, b) => a - b).map((m) => MONTH_NAMES[m - 1]))}, from ${from}${rise}`;
  if (s.to !== undefined && s.to < s.from) return 'Type how many months it comes in, 1 or more.';
  return `${money(s.amount)} per month, from ${from} ${s.to === undefined ? 'to the end of the loan' : `to ${monthName(start, s.to)}`}${rise}`;
}

/** The first thing a source of cash still wants: what it is, in words, and its box. Said at the box, so the step is never left without it. */
export function rowGap(rows: CashRow[], streams: (Stream | undefined)[]): [string, string] | undefined {
  for (const [k, r] of rows.entries()) {
    const box = (x: string) => `fld-cash-${k}-${x}`, who = `${rows.length > 1 ? `${k + 1}. ` : ''}${WHAT_WORDS[r.what].label}`;
    if (!typedRow(r)) continue;
    if (!r.amount.trim()) return [`${who}: the amount`, box('amount')];
    if (r.what === 'season' && !r.months.length) return [`${who}: the months it comes in`, box('months')];
    if (r.what === 'freed' && !r.left.trim()) return [`${who}: how many EMIs are left`, box('left')];
    if (r.what === 'once' && !r.from.trim()) return [`${who}: the loan month it comes in`, box('from')];
    if (streams[k] && !Number.isInteger(streams[k]!.from) && !r.from.trim()) return [`${who}: the loan month it starts in`, box('from')];
  }
  return undefined;
}

/** What a cash schedule says beyond its figures: whether the loan is repaid, why not, and what the reader can change. */
export interface CashSaid {
  /** One's own principal that even all the cash could not complete: what using all of it does. */
  instead?: string;
  /** The loan is still unpaid at its end: this much. */
  left: number;
  /** The rule, its reason and the figures, for a loan the cash or the principal does not repay. */
  short?: string;
  /** One line that holds for a loan that is repaid. */
  fits?: string;
  /** Cautions, each whole. */
  notes: string[];
  ways: { way: CashWay; text: string; does: string }[];
  phases: { months: string; cash: string; paid: string; interest: string; principal: string; closing: string; holiday: boolean; n: CashPhase }[];
}

export function cashSaid(plan: Plan, s: Schedule): CashSaid | undefined {
  const c = s.cash;
  if (!c || !plan.cash) return undefined;
  const exact = Boolean(plan.exact), m = (n: number) => shown(n, exact), own = plan.cash.take === 'own' ? ownPrincipal(plan) : undefined;
  const lim = cashLimits(plan), notes: string[] = [], T = plan.tenureMonths as number, n = s.planned, streams = plan.cash.streams;
  let said: string | undefined, fits: string | undefined;
  const cut = own && own.total - (own.owed - c.left) > 1 && c.left > 0;
  const all = c.left > 0 ? allCash(plan) : undefined;
  if (c.left > 0 && own) {
    const runs = (plan.runs ?? []).map((r) => `${m(r.principal as number)} × ${r.count}`).join(' + ');
    said = `Only principal reduces a loan; interest is charged on the balance and paid on top. Your principal adds up to ${runs} = ${m(own.total)}, ${cut ? `and after paying the interest, your cash can pay only ${m(own.owed - c.left)} of it. The` : 'but the'} loan to be repaid is ${m(own.owed)}. So ${m(c.left)} is still unpaid after ${T} months. ${cut && all ? (all.left > 0 ? `Your cash is too little: even if you paid every rupee of it, ${m(all.left)} would stay unpaid.` : 'Your cash is enough to repay all of it, but not with the principal you typed.') : `To repay it all in ${n} equal parts, the principal has to be ${m(own.level)} each time.`}`;
  } else if (c.left > 0) {
    // After the moratorium alone, whose interest the cash listed does not pay; all of the cash is used when it is too little.
    const after = s.rows.filter((r) => r.k > (plan.holidayMonths as number)), sum = (f: (r: Schedule['rows'][number]) => number) => after.reduce((a, r) => a + f(r), 0);
    const principal = sum((r) => r.principal + (r.prepaid ?? 0)), used = sum((r) => r.paid + (r.prepaid ?? 0));
    said = `Interest is paid first, and only the cash left after it reduces the loan. ${(plan.cash.cover ?? 1) > 1 ? 'After you keep your cushion aside, your cash' : 'Your cash'} adds up to ${m(used)}. ${principal < 0.5 && c.unpaid.length ? `All of it goes to the interest on a loan of ${m(s.base)}, and it is still not enough. The unpaid interest is added to the loan.` : principal < 0.5 ? `The interest on a loan of ${m(s.base)} takes all of it, and nothing is left to repay the loan.` : used - principal < 0.5 ? `There is no interest at 0%, so all of it repays the loan of ${m(s.base)}.` : `Interest takes ${m(used - principal)} of it, which leaves ${m(principal)} to repay a loan of ${m(s.base)}.`} So ${m(c.left)} is still unpaid after ${T} months.`;
  }
  if (cut && lim) notes.push(`An instalment cannot be more than the cash available. The first instalment’s cash is ${m(lim.cash)} and its interest is ${m(lim.interest)}, which leaves at most ${m(lim.first)} for principal. Where your principal is more than the cash allows, we have taken only what it allows.`);
  if (c.unpaid.length) notes.push(`Your cash is less than the interest in ${c.unpaid.length === 1 ? monthName(plan.start, c.unpaid[0]) : `${c.unpaid.length} instalments, the first in ${monthName(plan.start, c.unpaid[0])}`}. The unpaid ${m(c.unpaidInterest)} is added to the loan, so the loan grows and interest is charged on it too. A longer moratorium, or more cash in those months, avoids it.`);
  if (c.left === 0) {
    const last = [...s.rows].reverse().find((r) => r.instalment), early = last && last.k < T;
    fits = `The loan is fully repaid in ${last?.k ?? T} months${early ? `, ${T - (last?.k ?? T)} months early` : ''}${streams.some((x) => x.what !== 'once') ? ', and no instalment is more than the cash available' : ''}.`;
    if (c.tightest && streams.some((x) => x.what !== 'once')) {
      const { cash, paid, k } = c.tightest, spare = cash - paid;
      notes.push(spare < 1 ? `In ${monthName(plan.start, k)}, the instalment takes all the cash you have for it, ${m(cash)}. Nothing is left for a bad month, and banks look for a cushion. A longer tenure or a smaller loan gives you one.`
        : `The least cash is left in ${monthName(plan.start, k)}: ${m(cash)} is available and ${m(paid)} is paid, which leaves ${m(spare)} for a bad month.`);
    }
  }
  const H = plan.holidayMonths as number, wait = moratoriumCash(plan);
  if (wait && s.rows[0] && s.rows[0].paid > 0.5) {
    const pay = `the interest of ${m(s.rows[0].paid)} per month`, until = `In the ${H}-month moratorium you pay only ${pay}`;
    notes.push(!wait.listed ? `${until}. It comes from other funds, because none of the cash you listed comes in before month ${H + 1}.`
      : wait.months === 0 ? `${until}, and the cash you listed for those months covers it.`
        : `${until}. In ${wait.months === H ? 'every month' : wait.months === 1 ? '1 month' : `${wait.months} months`} of the moratorium your listed cash is less than this, so ${m(wait.short)} in all has to come from other funds.`);
  }
  return { left: c.left, ...(said ? { short: said } : {}), ...(fits ? { fits } : {}), notes, ...(all && all.left > 0 ? { instead: `It still leaves ${m(all.left)} unpaid, ${m(c.left - all.left)} less than now. We then show how to repay the rest.` } : {}), ways: cashWays(plan).map((way) => ({ way, ...wayWords(plan, way) })),
    phases: cashPhases(plan).map((x) => ({ months: x.from === x.to ? `${x.from}` : `${x.from} to ${x.to}`, cash: x.cash > 0 ? m(x.cash) : '', paid: x.low === x.high || Math.abs(x.high - x.low) < 1 ? m(x.high) : `${m(x.low)} to ${m(x.high)}`,
      interest: m(x.interest), principal: m(x.principal), closing: m(x.closing), holiday: x.to <= H, n: x })) };
}

/** One way out: the button's words, and what it does to this loan. */
function wayWords(p: Plan, w: CashWay): { text: string; does: string } {
  const short = money, own = p.cash?.take === 'own', per = p.every === 1 ? 'per month' : 'each time';
  switch (w.id) {
    case 'more': return own ? { text: `Take ${money(w.perMonth * (p.every as number))} more principal ${per}`, does: 'Every period’s principal rises by the same amount.' } : { text: `Find ${money(w.perMonth)} more per month`, does: `From month ${w.from} to the end of the loan, on top of the cash you listed.` };
    case 'tenure': return { text: `Repay over ${w.months} months`, does: `${w.more} months longer, if the last cash you listed continues.` };
    case 'amount': return { text: `Borrow ${short(w.amount)}`, does: `${short(w.less)} less; put that much in from your own funds.` };
    case 'lump': return { text: `Pay ${short(w.amount)} at the end`, does: 'One large last payment. The bank will ask where it will come from.' };
    case 'rate': return { text: `Get the rate down to ${w.ratePct}% p.a.`, does: `From ${p.ratePct}% p.a., with everything else the same.` };
    case 'holidayPaid': return { text: 'Pay the moratorium interest monthly', does: `${short(w.added)} is then not added to the loan.` };
    case 'rest': return { text: `Take ${money(w.principal)} in the last period`, does: 'The last period then repays everything the earlier ones leave.' };
    case 'take': return { text: 'Use all the cash', does: 'Every rupee available then repays the loan, in place of the principal you typed.' };
    case 'cover': return { text: 'Keep no cushion', does: 'All the cash may then be paid. Nothing is left for a bad month.' };
  }
}

/** A way out put into the boxes, so the reader sees what changed and can change it back. */
export function takeWay(f: Facts, p: Plan, w: CashWay): Facts {
  const rows = f.cash.filter(typedRow), runs = f.runs.filter((r) => r.count.trim() || r.amount.trim()), last = runs.length - 1;
  switch (w.id) {
    case 'more': return p.cash?.take === 'own'
      ? { ...f, runs: runs.map((r, i) => ({ ...r, amount: inr((p.runs?.[i]?.principal as number) + w.perMonth * (p.every as number)) })) }
      : { ...f, cash: [...rows, { ...cashRow('income'), amount: inr(Math.ceil(w.perMonth * (p.cash?.cover ?? 1))), from: String(w.from) }] };
    case 'tenure': {
      const n = (w.months - (p.holidayMonths as number)) / (p.every as number), before = (p.runs ?? []).slice(0, -1).reduce((a, r) => a + r.count, 0);
      const streams = streamsOf(rows, p.holidayMonths as number, p.tenureMonths);
      return { ...f, tenure: String(w.months), cash: rows.map((r, i) => (streams[i] && streams[i]!.to === undefined ? { ...r, for: '' } : r)),
        ...(p.cash?.take === 'own' ? { runs: runs.map((r, i) => (i === last ? { ...r, count: String(n - before) } : r)) } : {}) };
    }
    case 'amount': return { ...f, amount: inr(w.amount) };
    case 'lump': return { ...f, cash: [...rows, { ...cashRow('once'), amount: inr(w.amount), from: String(p.tenureMonths) }] };
    case 'rate': return { ...f, rate: String(w.ratePct) };
    case 'holidayPaid': return { ...f, holidayInterest: 'paid' };
    case 'rest': return { ...f, runs: runs.map((r, i) => (i === last ? { ...r, amount: inr(w.principal) } : r)) };
    case 'cover': return { ...f, cover: '' };
    case 'take': return { ...f, take: 'soonest' };
  }
}
