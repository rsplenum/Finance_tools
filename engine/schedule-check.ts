/**
 * The repayment schedule worked a second way (rule 15, money-maths-checks): closed forms for each kind, worked from the
 * plan alone and never from the schedule's rows, then the schedule's own sums held to them; and the identities every
 * schedule keeps (all paid and prepaid = the loan + all interest; the balance ends at nothing). Rounded figures are held
 * to the exact ones within what rounding can move. Pure, no DOM.
 */
import { count, isSchedule, rateAt, repaymentSchedule, type Plan, type Run, type Schedule, type Tier } from './schedule';

/** a(m): the present value of 1 a period for m periods at q (closed form). */
const ann = (q: number, m: number) => (q === 0 ? m : (1 - Math.pow(1 + q, -m)) / q);

/** Closed forms for a plan with no prepayment and no rate change, exact: the base, the level kinds' first instalment, and
 * the interest over the whole loan. */
export function closedForm(p: Plan): { base: number; first?: number; interest: number } {
  const r = (p.ratePct as number) / 1200, H = p.holidayMonths as number, every = p.every as number, n = count(p), q = r * every;
  const amount = p.amount as number, added = p.holidayInterest === 'added';
  // Each draw a_j from month k_j bears interest for H − k_j + 1 holiday months: compounded when added, simple when paid or
  // owed to the holiday's end (`lump`). Drawn whole, that is amount × (1 + r)^H and amount × r × H.
  const later = (p.draws ?? []).map((d) => ({ k: d.k, a: (amount * d.pct) / 100 }));
  const all = [{ k: 1, a: amount - later.reduce((s, d) => s + d.a, 0) }, ...later];
  const base = added ? all.reduce((s, d) => s + d.a * Math.pow(1 + r, H - d.k + 1), 0) : amount;
  const holiday = added ? base - amount : r * all.reduce((s, d) => s + d.a * (H - d.k + 1), 0);
  const v = 1 / (1 + q);
  // A bullet at the loan's end (ELIG7): paid with the last instalment, its present value off what the instalments repay.
  const E = p.endLump ?? 0;
  // Σ of the balance at the start of each period, for the principal kinds: a run of m equal principals d from B.
  const runSum = (B: number, m: number, d: number) => m * B - (d * m * (m - 1)) / 2;
  switch (p.kind) {
    case 'emi': { const owe = base - E * Math.pow(v, n), L = q === 0 ? owe / n : (owe * q) / (1 - Math.pow(v, n)); return { base, first: L, interest: holiday + n * L + E - base }; }
    case 'balloon': { const B = p.balloon as number, L = (base - B * Math.pow(v, n)) / ann(q, n); return { base, first: L, interest: holiday + n * L + B - base }; }
    case 'step': {
      const m = 12 / every, Y = Math.floor(n / m), rem = n - Y * m, g = 1 + (p.stepPct as number) / 100, x = g * Math.pow(v, m);
      const geo = x === 1 ? Y : (1 - Math.pow(x, Y)) / (1 - x);
      const pv = ann(q, m) * geo + Math.pow(g, Y) * Math.pow(v, Y * m) * ann(q, rem);
      const L = (base - E * Math.pow(v, n)) / pv;
      const paid = L * (m * (g === 1 ? Y : (Math.pow(g, Y) - 1) / (g - 1)) + rem * Math.pow(g, Y));
      return { base, first: L, interest: holiday + paid + E - base };
    }
    case 'tiered': {
      const t = p.tiers as Tier[];
      let pv = 0, c = 0, paid = 0;
      t.slice(0, -1).forEach((x) => { pv += (x.instalment as number) * Math.pow(v, c) * ann(q, x.count); paid += (x.instalment as number) * x.count; c += x.count; });
      const lastN = t[t.length - 1].count, L = (base - pv - E * Math.pow(v, n)) / (Math.pow(v, c) * ann(q, lastN));
      return { base, first: (t[0].instalment as number), interest: holiday + paid + L * lastN + E - base };
    }
    case 'equal-principal': return { base, interest: holiday + (q * base * (n + 1)) / 2 };
    case 'bullet': return { base, interest: holiday + q * base * n };
    case 'staggered': {
      const m = 12 / every, s = p.shares as number[];
      let B = base, sum = 0;
      s.forEach((share, y) => { const k = Math.min(m, n - y * m), d = (base * share) / 100 / k; sum += runSum(B, k, d); B -= d * k; });
      return { base, interest: holiday + q * sum };
    }
    case 'negotiated': {
      const runs = p.runs as Run[];
      let B = base, sum = 0;
      runs.forEach((x, t) => { const d = t === runs.length - 1 ? B / x.count : (x.principal as number); sum += runSum(B, x.count, d); B -= d * x.count; });
      return { base, interest: holiday + q * sum };
    }
  }
  return { base, interest: NaN };
}

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

/** What disagrees between the schedule and its second computation; empty when they agree. */
export function checkSchedule(p: Plan, s: Schedule): string[] {
  const out: string[] = [];
  const amount = p.amount as number, exactTol = Math.max(1e-6, amount * 1e-9);
  const tol = p.exact ? exactTol : 0.5;
  const sum = (f: (r: Schedule['rows'][number]) => number) => s.rows.reduce((a, r) => a + f(r), 0);
  // The identities: everything paid and prepaid is the loan and its interest; principal repaid is the loan and the added
  // interest; the balance ends at nothing; each row's closing follows from its opening.
  if (!near(s.paid + s.prepaid, amount + s.interest, tol * (s.rows.length + 1))) out.push('paid and prepaid differ from the loan and its interest');
  if (!near(sum((r) => r.principal) + s.prepaid, amount + s.added, tol * (s.rows.length + 1))) out.push('principal repaid differs from the loan and the interest added');
  if (!near(s.rows[s.rows.length - 1].closing, 0, tol)) out.push('the loan does not end at nothing');
  for (const r of s.rows) if (!near(r.opening + (r.added ?? 0) - r.principal - (r.prepaid ?? 0), r.closing, tol)) { out.push(`month ${r.k} does not add up`); break; }
  for (let i = 1; i < s.rows.length; i++) if (!near(s.rows[i].opening, s.rows[i - 1].closing + (s.rows[i].drawn ?? 0), tol)) { out.push(`month ${s.rows[i].k} opens on another balance`); break; }
  const years = s.years.reduce((a, y) => a + y.interest, 0);
  if (!near(years, s.interest, tol * (s.rows.length + 1))) out.push('the years do not add to the whole');
  // Closed forms, when nothing moves the loan midway and it runs to its end.
  const plain = !(p.prepay ?? []).length && !(p.rates ?? []).length && s.count === s.planned;
  if (plain) {
    const c = closedForm(p);
    const exact = p.exact ? s : repaymentSchedule({ ...p, exact: true });
    if (!isSchedule(exact)) return [...out, 'the exact schedule cannot be worked'];
    if (!near(exact.base, c.base, exactTol * 10)) out.push('the balance after the holiday differs from its closed form');
    if (!near(exact.interest, c.interest, exactTol * 100 + 1e-4)) out.push(`the interest ${exact.interest} differs from its closed form ${c.interest}`);
    if (c.first !== undefined && p.kind !== 'tiered' && !p.interestMonthly) {
      const firstInst = exact.rows.find((r) => r.instalment);
      if (firstInst && !near(firstInst.paid, c.first, exactTol * 10 + 1e-6)) out.push('the first instalment differs from its closed form');
    }
    if (!p.exact) {
      // Rounding moves each month's interest by half a rupee at most, and an instalment rounded up repays a rupee early.
      const n = s.planned, q = (rateAt(p, 1) * (p.every as number)) / 1200;
      const room = (s.rows.length * 0.5 + n * n * q + 1) * Math.pow(1 + (p.ratePct as number) / 1200, s.rows.length);
      if (!near(s.interest, exact.interest, room)) out.push(`the rounded interest ${s.interest} is too far from the exact ${exact.interest}`);
    }
  }
  return out;
}
