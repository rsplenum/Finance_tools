/**
 * The eligibility worked again by other routes (money-maths-checks: every figure twice). The counted income summed by the
 * year, then a month; the largest loan as a sum of each EMI's value today (not the annuity's closed form) and its balance
 * run month by month to the end; the income a wanted loan needs by halving a range (not band by band). Any gap over a
 * rupee withholds the figures: the page shows none that disagree.
 */
import { ROUND_TO, foirFor, type EligInput, type Eligibility, eligibility, incomeRule } from './eligibility';
import { emi } from './util';

export interface EligCheck { ok: boolean; notes: string[] }

export function checkEligibility(i: EligInput, e: Eligibility = eligibility(i)): EligCheck {
  const notes: string[] = [];
  const near = (a: number, b: number, what: string, tol = 1) => { if (Math.abs(a - b) > tol) notes.push(`${what}: ${a} against ${b}`); };

  if (e.counted !== undefined) {
    const yearly = i.incomes.filter((l) => l.amount && l.amount > 0)
      .reduce((s, l) => { const r = incomeRule(l.kind); return s + (r.period === 'year' ? l.amount! : l.amount! * 12) * r.share / 100; }, 0);
    near(e.counted, yearly / 12, 'income counted');
    near(e.cap!, e.counted * foirFor(yearly / 12) / 100, 'EMI cap');
  }
  if (e.split) {
    // The bar is the whole income counted: its parts add up to it, none below zero.
    const { running, emi: newEmi, rest } = e.split;
    if (Math.min(running, newEmi, rest) < 0) notes.push('a part of the income bar is below zero');
    near(running + newEmi + rest, e.counted!, 'the income bar');
  }
  if (e.largest !== undefined && e.months && i.ratePct !== undefined) {
    const r = i.ratePct / 1200, n = e.months, room = e.room!;
    // The value today of n EMIs of the room, one by one.
    let pv = 0;
    for (let k = 1; k <= n; k++) pv += room / Math.pow(1 + r, k);
    if (e.largest > pv + 0.5) notes.push(`largest loan: ${e.largest} against ${pv.toFixed(2)}`);
    // The largest: a thousand more would not fit (its EMI, rounded up to the rupee, over the room).
    if (pv - e.largest >= ROUND_TO && emi(e.largest + ROUND_TO, i.ratePct, n) <= room) notes.push(`largest loan: ${e.largest + ROUND_TO} also fits`);
    // Its balance, month by month, paying its EMI: closes at the end, and the EMI stays inside the room.
    let bal = e.largest; const pay = emi(e.largest, i.ratePct, n);
    for (let k = 0; k < n; k++) bal = bal * (1 + r) - pay;
    if (bal > 1) notes.push(`the largest loan does not close: ${bal.toFixed(2)} left`);
    if (pay > room) notes.push(`its EMI ${pay} is over the room ${room}`);
    near(pay, e.largestEmi!, 'EMI of the largest loan', 0);
    near(e.rest!, e.counted! - (e.running ?? 0) - pay, 'income left');
  }
  if (e.wanted) {
    // Halve a range for the least income whose cap carries the need.
    let lo = 0, hi = Math.max(1, e.wanted.need) * 10;
    for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (mid * foirFor(mid) / 100 >= e.wanted.need) hi = mid; else lo = mid; }
    near(e.wanted.incomeNeeded, hi, 'income needed');
    if (e.wanted.fits !== (e.wanted.need <= e.cap! + 1e-9)) notes.push('the wanted loan\'s verdict');
    if (e.wanted.fits && e.largest !== undefined && e.wanted.amount > e.largest + 1000) notes.push('a wanted loan fits that is over the largest loan');
  }
  return { ok: notes.length === 0, notes };
}

/** The eligibility with its check: figures withheld when the two routes disagree. */
export function checkedEligibility(i: EligInput): Eligibility & { check: EligCheck } {
  const e = eligibility(i), check = checkEligibility(i, e);
  if (!check.ok) return { ...e, largest: undefined, largestEmi: undefined, wanted: undefined, check };
  return { ...e, check };
}
