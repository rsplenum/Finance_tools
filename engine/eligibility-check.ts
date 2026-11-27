/**
 * The eligibility worked again by other routes (money-maths-checks: every figure twice). The room is worked again from
 * the inputs by the year (each income a year, the take-home floor tested on the year's income), not from the engine's
 * counted lines; every way's schedule is run again month by month on the balance (not REPAY1's rows) and must close,
 * keep each instalment inside that month's room, and add up, as a sum of each payment's value today, to the loan; the
 * one-EMI loan and the tiers' loan must also be within ₹2,000 of what their room carries, so the rounding never hides a
 * loan larger than shown; the income a wanted loan needs is found by halving a range. Any disagreement withholds the
 * ways and the wanted loan: the page shows no figure the two routes do not both give.
 */
import { ROUND_TO, TAKE_HOME, TIERS, EXIT, FUTURE_RENT, COUNTED, incomeRule, type EligInput, type Eligibility, type WayId, eligibility } from './eligibility';

export interface EligCheck { ok: boolean; notes: string[] }

const ok = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

/** The room in month t, worked from the inputs by the year: income a year, the floor on it, the running EMIs then. */
export function roomByYear(i: EligInput, t: number, grow = 1): { income: number; keep: number; running: number; room: number } {
  const hold = i.build?.months ?? 0;
  let year = 0;
  i.applicants.forEach((a) => {
    for (const l of a.incomes) {
      if (!ok(l.amount) || l.amount <= 0) continue;
      const r = incomeRule(l.kind);
      const exitAge = r.exit === 'retire' ? a.retireAge : EXIT.self.age;
      const last = ok(a.age) && ok(exitAge) ? (exitAge - a.age) * 12 : Infinity;
      const first = r.counts === 'future' ? hold + 1 : 1;
      if (t < first || t > last) continue;
      const a12 = r.period === 'month' ? l.amount * 12 : l.amount;
      if (r.counts === 'full') year += (a12 * COUNTED.verifiablePct) / 100;
      // Rent counts only once its municipal taxes are given (0 if none): a missing tax is never taken as nil (rule 14).
      else if (r.counts === 'rent' && ok(l.taxes)) year += Math.max(0, a12 - l.taxes);
      else if (r.counts === 'future' && i.home === 'own-live') year += (((l.amount * FUTURE_RENT.yieldPct) / 100) * FUTURE_RENT.countedPct) / 100;
    }
  });
  year *= grow;
  const keep = year <= TAKE_HOME.upToYear ? (year * TAKE_HOME.pct) / 100 / 12 : TAKE_HOME.aboveMonth;
  const running = (i.running ?? 0) - (i.ends ?? []).filter((e) => ok(e.emi) && ok(e.monthsLeft) && e.monthsLeft < t).reduce((s, e) => s + (e.emi as number), 0);
  return { income: year / 12, keep, running, room: year / 12 - keep - running };
}

export function checkEligibility(i: EligInput, e: Eligibility = eligibility(i)): EligCheck {
  const notes: string[] = [];
  const near = (a: number, b: number, what: string, tol = 1) => { if (Math.abs(a - b) > tol) notes.push(`${what}: ${a} against ${b}`); };
  const M = e.hold;
  if (e.counted !== undefined) {
    const at = roomByYear(i, M + 1);
    near(e.counted, at.income, 'income counted', 0.01);
    near(e.keep!, at.keep, 'kept', 0.01);
    near(e.room!, at.room, 'room', 0.01);
  }
  if (i.ratePct !== undefined) {
    const r = i.ratePct / 1200, step = i.stepPct;
    for (const [id, w] of Object.entries(e.ways) as [WayId, NonNullable<Eligibility['ways'][WayId]>][]) {
      const grow = (k: number) => (id === 'step' && k > M ? Math.pow(1 + (step as number) / 100, Math.floor((k - M - 1) / 12)) : 1);
      // The balance month by month: interest on the opening balance, paid or added in the holiday, then the instalment.
      // A small EMI rounded up to the rupee may close the loan a month early: never later than its tenure.
      let bal = w.largest, pv = 0;
      const rows = w.schedule.rows;
      if (rows.length > w.months || rows.length < w.months - 1) notes.push(`${id}: ${rows.length} months in the schedule, ${w.months} planned`);
      for (let k = 1; k <= Math.min(rows.length, w.months); k++) {
        const row = rows[k - 1];
        if (row.k !== k) { notes.push(`${id}: month ${k} missing from the schedule`); break; }
        // Each month's interest to the nearest rupee, as a lender works it (schedule.json's rounding), on the balance × the
        // rate ÷ 1200 in that order, so that an exact half rupee (₹10,59,000 at 10.2%: ₹9,001.50) rounds up, not down.
        const interest = Math.round((bal * (i.ratePct as number)) / 1200);
        const paid = row.paid;
        bal = bal + interest - paid;
        pv += paid / Math.pow(1 + r, k);
        const room = roomByYear(i, k, grow(k)).room;
        if (paid > room + 1e-6) { notes.push(`${id}: month ${k} pays ${paid}, over its room ${room.toFixed(2)}`); break; }
      }
      if (Math.abs(bal) > 1) notes.push(`${id}: the loan does not close, ${bal.toFixed(2)} left`);
      near(pv, w.largest, `${id}: the payments' value today`, w.months);
      if (w.lowered !== w.largest < Math.floor(w.worth / ROUND_TO) * ROUND_TO) notes.push(`${id}: lowered or not`);
      // Not short: what the room carries over the same months, at the way's own instalments' rooms.
      if (id === 'emi' || id === 'tiered') {
        // Interest paid in the holiday keeps the balance whole till possession; added, it grows: discount from the start.
        const paidHold = M > 0 && i.build?.interest === 'paid', v = (k: number) => Math.pow(1 + r, -(paidHold ? k - M : k));
        const rooms = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, j) => roomByYear(i, from + j).room);
        let carries = 0;
        const all = Math.min(...rooms(M + 1, w.months));
        if (id === 'emi') near(w.room ?? NaN, all, 'emi: the least room', 0.01);
        for (const t of id === 'emi' ? [{ from: M + 1, to: w.months, value: undefined }] : w.tiers) {
          const low = id === 'emi' ? all : Math.min(...rooms(t.from, t.to));
          let part = 0;
          for (let k = t.from; k <= t.to; k++) part += low * v(k);
          if (id === 'tiered') near(t.value ?? NaN, part, `tiered: the value of the tier from month ${t.from}`, 0.5);
          carries += part;
        }
        if (M > 0 && !paidHold) near(w.atPossession ?? NaN, carries * Math.pow(1 + r, M), `${id}: worth at possession`, 1);
        if (paidHold && r > 0) carries = Math.min(carries, Math.min(...rooms(1, M)) / r);
        near(w.worth, carries, `${id}: what the room carries`, 0.5);
        if (carries - w.largest >= 2 * ROUND_TO) notes.push(`${id}: ${w.largest} shown, the room carries ${carries.toFixed(2)}`);
        if (w.largest > carries + 1) notes.push(`${id}: ${w.largest} shown, over the ${carries.toFixed(2)} the room carries`);
      }
    }
  }
  if (e.split) {
    const at = roomByYear(i, M + 1), sp = e.split, row = e.ways[e.main!]?.schedule.rows[M];
    near(sp.keep + sp.running + sp.emi + sp.left, at.income, 'the bar adds to the income counted', 0.01);
    near(sp.keep, at.keep, "the bar's kept part", 0.01);
    near(sp.running, at.running, "the bar's running EMIs", 0.01);
    near(sp.emi, row?.paid ?? NaN, "the bar's instalment", 0);
  }
  const t = e.ways.tiered, one = e.ways.emi;
  if (t && one) {
    near(e.more ?? 0, t.largest - one.largest, 'what the tiers add', 0);
    const lead = (t.largest - one.largest) / one.largest * 100 >= TIERS.mainFromPct;
    if ((e.main === 'tiered') !== lead) notes.push('the way the answer leads with');
  }
  if (e.wanted) {
    const w = e.wanted, need = w.emi + w.running;
    near(w.need, need, 'the EMIs with the loan wanted', 0);
    let lo = 0, hi = Math.max(1, need) * 10;
    for (let k = 0; k < 200; k++) {
      const mid = (lo + hi) / 2, keep = mid * 12 <= TAKE_HOME.upToYear ? (mid * TAKE_HOME.pct) / 100 : TAKE_HOME.aboveMonth;
      if (mid - keep >= need) hi = mid; else lo = mid;
    }
    near(w.incomeNeeded, Math.ceil(hi - 1e-6), 'income needed', 0);
    const main = e.main ? e.ways[e.main] : undefined;
    if (w.fits !== Boolean(main && w.amount <= main.largest)) notes.push("the wanted loan's verdict");
  }
  return { ok: notes.length === 0, notes };
}

/** The eligibility with its check: the ways and the wanted loan withheld when the two routes disagree. */
export function checkedEligibility(i: EligInput): Eligibility & { check: EligCheck } {
  const e = eligibility(i), check = checkEligibility(i, e);
  if (!check.ok) return { ...e, ways: {}, main: undefined, more: undefined, morePct: undefined, wanted: undefined, check };
  return { ...e, check };
}
