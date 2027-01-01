/**
 * A schedule designed from the cash, worked a second way (rule 15): never month by month as engine/cash.ts does, but by
 * present values. Whatever each instalment pays, the payments discounted at the loan's own rate must be worth exactly the
 * balance they repay, interest the cash could not pay included, because it joined the loan at the same rate. Pure, no DOM.
 */
import { calendarOf, type Stream } from './cash';
import { count, isSchedule, rateAt, repaymentSchedule, type Plan, type Schedule } from './schedule';

/** Month `k`'s regular cash, read from the sources again: counted in years passed, not powers of a loop. */
export function cashAgain(streams: Stream[], k: number, start?: string): number {
  let sum = 0;
  for (const s of streams) {
    const on = s.what !== 'once' && k >= s.from && k <= (s.to ?? Infinity) && (s.what !== 'season' || (!!start && (s.months ?? []).includes(calendarOf(start, k))));
    if (!on) continue;
    let a = s.amount;
    for (let y = s.from + 12; y <= k; y += 12) a += (a * (s.risePct ?? 0)) / 100;
    sum += a;
  }
  return sum;
}

/** 1 received at instalment `j` is worth this at the first instalment period's start. */
function discounts(p: Plan, n: number): number[] {
  const v = [1];
  for (let j = 1; j <= n; j++) v.push(v[j - 1] / (1 + (rateAt(p, j) * (p.every as number)) / 1200));
  return v;
}

/** What the whole cash is worth at the start of repayment: the largest balance it repays by the last instalment. An
 * overpaid balance never arises: the caller asks this only of a loan the cash does not repay, or of its largest. */
export function worthOfCash(p: Plan): number {
  const n = count(p), v = discounts(p, n), every = p.every as number, H = p.holidayMonths as number, c = p.cash!, cover = c.cover ?? 1;
  let worth = 0;
  for (let j = 1; j <= n; j++) {
    let cash = 0;
    for (let k = H + (j - 1) * every + 1; k <= H + j * every; k++) cash += cashAgain(c.streams, k, p.start);
    worth += (cash / cover) * v[j];
  }
  for (const s of c.streams) if (s.what === 'once') { const j = Math.max(1, Math.ceil((s.from - H) / every)); if (j <= n) worth += s.amount * v[j]; }
  return worth;
}

/** What disagrees between a designed schedule and its second computation; empty when they agree. */
export function checkCash(p: Plan, s: Schedule): string[] {
  const out: string[] = [], c = p.cash!, every = p.every as number, n = count(p), H = p.holidayMonths as number;
  const e = p.exact ? s : repaymentSchedule({ ...p, exact: true });
  if (!isSchedule(e)) return ['the exact schedule cannot be worked'];
  const v = discounts(p, n), amount = p.amount as number, tol = Math.max(1e-4, amount * 1e-8);
  const worth = e.rows.reduce((a, r) => a + (r.instalment ? (r.paid + (r.prepaid ?? 0)) * v[r.instalment] : 0), 0);
  if (Math.abs(worth - e.base) > tol) out.push(`the payments are worth ${worth} at the start of repayment, not the ${e.base} owed`);
  // Never more than the cash, by the sources read again; the last instalment aside when the cash cannot repay the loan.
  const open = c.take === 'own' && !c.streams.some((x) => x.what !== 'once');
  if (!open) for (const r of s.rows) {
    if (!r.instalment || (r.instalment === n && (s.cash?.left ?? 0) > 0)) continue;
    let cash = 0;
    for (let k = r.k - every + 1; k <= r.k; k++) cash += cashAgain(c.streams, k, p.start);
    // A one-time sum may pay interest the month's own cash does not cover, and nothing else of the instalment;
    // a loan repaid by one instalment is paid from both.
    const sums = c.streams.reduce((a, s) => a + (s.what === 'once' && Math.max(1, Math.ceil((s.from - H) / every)) === r.instalment ? s.amount : 0), 0);
    if (sums > 0 && (n === 1 || !(r.principal > 0.01))) cash += sums * (c.cover ?? 1);
    if (r.paid > cash / (c.cover ?? 1) + 0.01 + (p.exact ? 2 * e.base * 1e-9 : 0)) { out.push(`instalment ${r.instalment} pays ${r.paid}, above its cash ${cash}`); break; }
  }
  // Interest first: a month that pays principal has paid its interest, and one that does not says what it added.
  for (const r of e.rows) if (r.instalment && Math.abs(r.paid - r.principal + (r.added ?? 0) - r.interest * every) > tol) { out.push(`instalment ${r.instalment} does not split into interest and principal`); break; }
  // What the cash leaves: the balance owed less the cash's worth, carried to the last instalment.
  if (c.take !== 'own') {
    const gap = (e.base - worthOfCash(p)) / v[n];
    if ((e.cash?.left ?? 0) > 0 && Math.abs(gap - (e.cash?.left ?? 0)) > tol / v[n]) out.push(`the cash leaves ${e.cash?.left}, by present values ${gap}`);
    if ((e.cash?.left ?? 0) === 0 && gap > tol / v[n]) out.push(`the cash repays the loan by the schedule, not by present values (${gap} left)`);
  }
  // The holiday's interest, by its closed form.
  const r = (p.ratePct as number) / 1200;
  if (!(p.draws ?? []).length && p.holidayInterest === 'added' && Math.abs(e.base - amount * Math.pow(1 + r, H)) > tol) out.push('the balance after the moratorium differs from its closed form');
  // Rounded to the rupee, the schedule stays within what rounding can move.
  const grow = Math.pow(1 + (p.ratePct as number) / 1200, s.rows.length);
  if (!p.exact && Math.abs(s.interest - e.interest) > (s.rows.length + n * n * r * every + 2) * grow) out.push(`the rounded interest ${s.interest} is too far from the exact ${e.interest}`);
  return out;
}
