/**
 * The eligibility worked again by other routes (money-maths-checks: every figure twice). The room is worked again from
 * the inputs by the year (each income a year, the take-home floor tested on the year's income), not from the engine's
 * counted lines; every way's schedule is run again month by month on the balance (not REPAY1's rows) and must close,
 * keep each instalment inside that month's room, and add up, as a sum of each payment's value today, to the loan; the
 * one-EMI loan and the tiers' loan must also be within ₹2,000 of what their room carries, so the rounding never hides a
 * loan larger than shown; the income a wanted loan needs is found by halving a range. Any disagreement withholds the
 * ways and the wanted loan: the page shows no figure the two routes do not both give.
 *
 * ELIG2: the asset's limit is worked again by scanning down by the thousand from its cost (RBI's band read at each
 * amount), and a way held to it must be one the room carries more than; lease rental discounting's room from the lease's
 * rent a year; a balloon's last payment and the interest-only months fit the room less what the sale or the sum at the end
 * repays; the no-cost EMI's interest from the closed form (the EMIs less the loan), its GST at the rate, and the rate a
 * year it costs by discounting what is paid.
 */
import { ROUND_TO, TAKE_HOME, TIERS, EXIT, FUTURE_RENT, COUNTED, RBI_LTV, LRD_SHARE, NO_COST, incomeRule, loanRule, purposeRule, type EligInput, type Eligibility, type WayId, eligibility } from './eligibility';

export interface EligCheck { ok: boolean; notes: string[] }

const ok = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

/** The room in month t, worked from the inputs by the year: income a year, the floor on it, the running EMIs then. */
export function roomByYear(i: EligInput, t: number, grow = 1): { income: number; keep: number; running: number; room: number } {
  // Lease rental discounting: the rent a year less the taxes, to the lease's end; the EMI takes its share, nothing else.
  if (i.loan === 'lrd') {
    const l = i.lease ?? {}, on = ok(l.rent) && ok(l.taxes) && l.taxes >= 0 && (!ok(l.monthsLeft) || t <= l.monthsLeft);
    const year = on ? Math.max(0, (l.rent as number) * 12 - (l.taxes as number)) * grow : 0;
    const share = ok(l.sharePct) && l.sharePct > 0 && l.sharePct <= 100 ? l.sharePct : LRD_SHARE.value;
    const keep = (year / 12) * (100 - share) / 100;
    return { income: year / 12, keep, running: 0, room: year / 12 - keep };
  }
  const builds = (!i.loan || i.loan === 'home') && (i.purpose ? Boolean(purposeRule(i.purpose).build) : true);
  const hold = builds ? i.build?.months ?? 0 : 0;
  let year = 0;
  i.applicants.forEach((a) => {
    for (const l of a.incomes) {
      if (!ok(l.amount) || l.amount <= 0 || l.kind === 'lease') continue;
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
      if (e.cap && w.largest > e.cap.amount) notes.push(`${id}: ${w.largest} over the asset's limit ${e.cap.amount}`);
      if (w.capped && !(w.carries !== undefined && w.carries > w.largest)) notes.push(`${id}: held to the limit, yet the income carries no more`);
      if (w.capped && (!e.cap || w.worth !== e.cap.amount)) notes.push(`${id}: held to a limit not the asset's`);
      if (!w.capped && w.worth !== w.roomWorth) notes.push(`${id}: worth and the room's worth differ though not held`);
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
        // A balloon's last payment: the balloon is met from the sale; interest only: the loan from the sum at the end.
        const last = k === Math.min(rows.length, w.months);
        const fromIncome = id === 'balloon' && last ? paid - (w.balloon ?? NaN) : id === 'bullet' && last ? paid - w.largest : paid;
        if (fromIncome > room + 1e-6) { notes.push(`${id}: month ${k} asks ${fromIncome}, over its room ${room.toFixed(2)}`); break; }
        if (id === 'bullet' && !last && Math.abs(paid - interest) > 0) { notes.push(`bullet: month ${k} repays principal`); break; }
      }
      if (id === 'balloon') near(w.balloon ?? NaN, Math.round((w.largest * (i.balloonPct as number)) / 100), 'the balloon', 0);
      if (id === 'bullet' && !(w.largest <= (i.lump as number))) notes.push('bullet: the loan over the sum at the end');
      if (Math.abs(bal) > 1) notes.push(`${id}: the loan does not close, ${bal.toFixed(2)} left`);
      near(pv, w.largest, `${id}: the payments' value today`, w.months);
      if (w.lowered !== w.largest < Math.floor(w.worth / ROUND_TO) * ROUND_TO) notes.push(`${id}: lowered or not`);
      // Not short: what the room carries over the same months, at the way's own instalments' rooms.
      if (id === 'emi' || id === 'tiered') {
        // Held to the asset's limit, the way's figures are the room's scaled to the limit.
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
          if (id === 'tiered') near(t.value ?? NaN, part * (w.capped ? w.worth / w.roomWorth : 1), `tiered: the value of the tier from month ${t.from}`, 0.5);
          carries += part;
        }
        if (M > 0 && !paidHold) near(w.atPossession ?? NaN, (w.capped ? w.worth : carries) * Math.pow(1 + r, M), `${id}: worth at possession`, 1);
        if (paidHold && r > 0) carries = Math.min(carries, Math.min(...rooms(1, M)) / r);
        near(w.roomWorth, carries, `${id}: what the room carries`, 0.5);
        if (w.capped) { if (carries < w.worth) notes.push(`${id}: held to a limit the room does not reach`); carries = w.worth; }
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
    const share = e.lease?.sharePct;
    for (let k = 0; k < 200; k++) {
      const mid = (lo + hi) / 2;
      const keep = i.loan === 'lrd' ? (mid * (100 - (share as number))) / 100 : mid * 12 <= TAKE_HOME.upToYear ? (mid * TAKE_HOME.pct) / 100 : TAKE_HOME.aboveMonth;
      if (mid - keep >= need) hi = mid; else lo = mid;
    }
    near(w.incomeNeeded, Math.ceil(hi - 1e-6), 'income needed', 0);
    const main = e.main ? e.ways[e.main] : undefined;
    if (w.fits !== Boolean(main && w.amount <= main.largest)) notes.push("the wanted loan's verdict");
    if (Boolean(w.overCap) !== Boolean(e.cap && w.amount > e.cap.amount)) notes.push('the wanted loan over the limit');
  }
  // The asset's limit: the cost less the margin, and for a bank's home loan the largest thousand RBI's band allows at
  // that amount, scanned down from the cost.
  const cost = assetCostAgain(i);
  if (cost !== undefined && ok(i.asset?.marginPct)) {
    const m = i.asset!.marginPct as number;
    const byMargin = Math.floor((cost * (100 - m)) / (100 * ROUND_TO) + 1e-9) * ROUND_TO;
    let amount = byMargin;
    if (i.loan === 'home' && i.purpose && purposeRule(i.purpose).ltv !== false) {
      const pctAt = (x: number) => (RBI_LTV.bands.find((b) => b.upTo === undefined || x <= b.upTo) as { pct: number }).pct;
      let x = Math.floor(cost / ROUND_TO) * ROUND_TO;
      if (cost / ROUND_TO < 2e6) while (x > 0 && x > (cost * pctAt(x)) / 100 + 1e-9) x -= ROUND_TO;
      else x = e.cap?.rbi?.amount ?? NaN;
      near(e.cap?.rbi?.amount ?? NaN, x, "RBI's ceiling", 0);
      amount = Math.min(amount, x);
    }
    near(e.cap?.byMargin ?? NaN, byMargin, 'the cost less the margin', 0);
    near(e.cap?.amount ?? NaN, amount, "the asset's limit", 0);
  } else if (e.cap) notes.push('a limit without its facts');
  if (e.main) {
    const m = e.ways[e.main]!;
    if ((e.limit === 'property') !== Boolean(m.capped) || (e.cap !== undefined) !== (e.limit !== undefined)) notes.push('what holds the loan');
  }
  if (e.noCost) checkNoCost(i, e.noCost, notes);
  return { ok: notes.length === 0, notes };
}

/** The asset's cost from the inputs: a plot and its building together, else the value typed. */
function assetCostAgain(i: EligInput): number | undefined {
  if (!i.loan || !loanRule(i.loan).cost) return undefined;
  const a = i.asset ?? {};
  if (!ok(a.value) || a.value <= 0) return undefined;
  if (i.loan === 'home') {
    if (!i.purpose) return undefined;
    if (i.purpose === 'plot-build') return ok(a.plot) && a.plot > 0 ? a.value + a.plot : undefined;
  }
  return a.value;
}

/** The no-cost EMI again: the EMI, the loan by summing each EMI's value today, the interest as the EMIs less the loan, the
 * GST at its rate on a card, the cost, and the rate a year by discounting what is paid at it. */
function checkNoCost(i: EligInput, c: NonNullable<Eligibility['noCost']>, notes: string[]) {
  const near = (a: number | undefined, b: number, what: string, tol: number) => { if (!ok(a) || Math.abs(a - b) > tol) notes.push(`no-cost EMI, ${what}: ${a} against ${b}`); };
  const n = c.months;
  near(c.emi, (i.noCost?.price as number) / n, 'the EMI', 0.005);
  if (c.loan === undefined) return;
  const r = (i.ratePct as number) / 1200;
  let a = 0;
  for (let k = 1; k <= n; k++) a += Math.pow(1 + r, -k);
  near(c.loan, c.emi * a, 'the loan', 0.005);
  near(c.discount, c.price - c.loan, "the seller's discount", 0.005);
  const rows = c.rows ?? [];
  const paid = rows.reduce((s, x) => s + x.paid, 0);
  near(paid, c.loan + (c.interest as number), 'what is paid', 0.01);
  near(c.interest, c.emi * n - c.loan, 'the interest', 0.01 * n);
  if (c.gst === undefined) return;
  near(c.gst, i.noCost?.card ? ((c.interest as number) * NO_COST.gstPct) / 100 : 0, 'the GST', 0.005 * n + 0.01);
  if (c.cost === undefined) return;
  const fee = i.noCost?.fee as number;
  near(c.cost, c.gst + fee, 'the cost', 0.005);
  const x = (c.ratePct as number) / 1200;
  const pv = rows.reduce((s, row) => s + (row.paid + row.gst) / Math.pow(1 + x, row.k), 0);
  near(pv, c.price - fee, 'what is paid, at its rate a year, today', 1);
}

/** The eligibility with its check: the ways and the wanted loan withheld when the two routes disagree. */
export function checkedEligibility(i: EligInput): Eligibility & { check: EligCheck } {
  const e = eligibility(i), check = checkEligibility(i, e);
  if (!check.ok) return { ...e, ways: {}, main: undefined, more: undefined, morePct: undefined, wanted: undefined, limit: undefined, carries: undefined, noCost: undefined, check };
  return { ...e, check };
}
