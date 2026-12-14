/**
 * The DSCR’s hand route (rule 15), apart from the engine: shared by tests/dscr-examples.test.ts (the example library) and
 * tests/guide.test.ts (the guide pages’ cases). See tests/dscr-examples.test.ts for the method in words.
 */
import { expect } from 'vitest';

const fyOf = (y: number, m: number) => { const f = m >= 4 ? y : y - 1; return `${f}-${String((f + 1) % 100).padStart(2, '0')}`; };
/** A loan stepped month by month from its first payment (year, month 1-12): `holiday` months of interest only, then EMIs. */
export function schedule(amount: number, ratePct: number, y0: number, m0: number, months: number, holiday = 0) {
  const r = ratePct / 1200, n = months - holiday, emi = (amount * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  const fy = new Map<string, { i: number; p: number }>();
  let bal = amount;
  for (let k = 0; k < months; k++) {
    const t = m0 - 1 + k, at = fyOf(y0 + Math.floor(t / 12), (t % 12) + 1);
    const i = bal * r, p = k < holiday ? 0 : emi - i;
    bal -= p;
    const e = fy.get(at) ?? { i: 0, p: 0 };
    fy.set(at, { i: e.i + i, p: e.p + p });
  }
  return { emi, fy, bal };
}
/** The new regime's slabs for a person (FY 2025-26 on), cess 4%; only incomes between ₹12 lakh and ₹50 lakh, so neither the rebate nor the surcharge applies. */
export function personTax(x: number) {
  expect(x).toBeGreaterThan(1200000); expect(x).toBeLessThan(5000000);
  const slabs: [number, number][] = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]];
  let t = 0, from = 0;
  for (const [to, rate] of slabs) { t += Math.max(0, Math.min(x, to) - from) * rate; from = to; }
  return t * 1.04;
}
export const FIRM = (x: number) => { expect(x).toBeLessThan(1e7); return x * 0.312; };
export const COMPANY = (x: number) => x * 0.22 * 1.10 * 1.04;

export interface Hand {
  pbt: number; depreciation: number; interestTL: number; other: number; g: number; tax: (x: number) => number;
  running: ReturnType<typeof schedule>[]; loan: ReturnType<typeof schedule>;
}
export function byHand(h: Hand) {
  const base = h.pbt + h.depreciation + h.interestTL + h.other;
  const years = [...h.loan.fy.keys()];
  const rows = years.map((fy, y) => {
    const grow = (1 + h.g) ** (y + 1), nl = h.loan.fy.get(fy)!;
    const ri = h.running.reduce((t, l) => t + (l.fy.get(fy)?.i ?? 0), 0), rp = h.running.reduce((t, l) => t + (l.fy.get(fy)?.p ?? 0), 0);
    const pbdit = base * grow, profit = pbdit - h.depreciation - nl.i - ri - h.other * grow;
    const cash = profit - h.tax(profit) + h.depreciation + nl.i + ri, service = nl.i + nl.p + ri + rp;
    return { fy, cash, service, counted: nl.p > 0 };
  });
  const used = rows.filter((r) => r.counted), low = used.reduce((a, b) => (b.cash / b.service < a.cash / a.service ? b : a));
  return {
    rows, average: (used.reduce((t, r) => t + r.cash, 0) / used.reduce((t, r) => t + r.service, 0)).toFixed(2),
    lowest: (low.cash / low.service).toFixed(2), lowestYear: low.fy,
  };
}

