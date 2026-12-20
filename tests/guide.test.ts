/**
 * The DSCR guide pages (SEO2a): every figure a guide quotes, worked again apart from the engine (rule 15).
 * The four library cases (machine, office, firm, llp) and Asha Traders are held to the hand route in tests/dscr-examples.test.ts
 * at the same month; here the two guide-only cases (Pooja Bakers, Lakshmi Cold Storage), every variant a guide sets beside its
 * case (net, the mean, the holiday counted, the RBI reading, the ISCR), the largest loan and fewest months, Ravi’s typed years
 * and the calculator are worked by hand; then the pages’ own checks (each builds whole, says each thing once, no PAN).
 */
import { describe, expect, it } from 'vitest';
import { yearCover, typedStatement } from '../engine/guide';
import DSCR from '../engine/data/dscr.json';
import { dscrGuides, GUIDE_SLUGS } from '../site/src/guide/dscr-guides';
import { byHand, COMPANY, FIRM, schedule, type Hand } from './hand-dscr';

const g = Object.fromEntries(dscrGuides().map((x) => [x.slug, x]));
const val = (slug: string, label: RegExp) => g[slug].answer.find((a) => label.test(a.label))?.value;
const r2 = (x: number) => x.toFixed(2);

const POOJA: Hand = { pbt: 800000, depreciation: 150000, interestTL: 0, other: 100000, g: 0.06, tax: FIRM, running: [], loan: schedule(3500000, 10.5, 2026, 11, 72) };
const LAKSHMI: Hand = { pbt: 3000000, depreciation: 800000, interestTL: 0, other: 300000, g: 0.07, tax: COMPANY, running: [], loan: schedule(8000000, 10, 2026, 11, 96, 12) };
const OFFICE: Hand = { pbt: 4200000, depreciation: 600000, interestTL: 0, other: 0, g: 0.06, tax: COMPANY, running: [], loan: schedule(12000000, 9, 2026, 11, 120) };
const FIRM_H: Hand = { pbt: 1800000, depreciation: 150000, interestTL: 60533, other: 220000, g: 0.05, tax: FIRM, running: [schedule(800000, 9, 2024, 10, 60)], loan: schedule(3000000, 10.5, 2026, 11, 84) };
const LLP: Hand = { pbt: 2400000, depreciation: 120000, interestTL: 0, other: 0, g: 0.10, tax: FIRM, running: [], loan: schedule(2000000, 11, 2026, 11, 60, 6) };

const lowestOf = (rows: { fy: string; a: number; b: number }[]) => rows.reduce((x, y) => (y.a / y.b < x.a / x.b ? y : x));
const totals = (rows: { a: number; b: number }[]) => rows.reduce((t, r) => t + r.a, 0) / rows.reduce((t, r) => t + r.b, 0);
/** The working-capital interest in year y (0-based), grown with the profit as the engine’s stated assumption does. */
const wc = (h: Hand, y: number) => h.other * (1 + h.g) ** (y + 1);
const bench = (t: string) => DSCR.benchmarks.find((b) => b.target === t)!.value;
/** Both benchmarks met, on the unrounded ratios (a 1.4996 is not a 1.50); the average met with and without a last part year of
 * fewer than 12 instalments (D-POL-25). `lastShort`: the last year repays fewer than 12. */
const meets = (h: ReturnType<typeof byHand>, lastShort: boolean) => {
  const used = h.rows.filter((r) => r.counted).map((r) => ({ fy: r.fy, a: r.cash, b: r.service })), low = lowestOf(used);
  const avg = Math.min(totals(used), lastShort ? totals(used.slice(0, -1)) : Infinity);
  return avg >= bench('average') && low.a / low.b >= bench('minimum');
};
/** Whether a loan whose first instalment falls in November repays fewer than 12 in its last financial year. */
const shortLast = (months: number) => (months + 7) % 12 !== 0; // November to March is 5 of the first year

describe('the guide-only cases, by hand', () => {
  it('Pooja Bakers: 1.38 on average, 1.12 in 2027-28, missing both benchmarks', () => {
    const h = byHand(POOJA);
    expect([h.average, h.lowest, h.lowestYear]).toEqual(['1.38', '1.12', '2027-28']);
    expect([val('benchmark', /^Average/), val('benchmark', /^Lowest/)]).toEqual([h.average, h.lowest]);
    expect(meets(h, shortLast(72))).toBe(false);
  });
  it('Pooja Bakers: the largest loan meeting both is ₹29,68,603, and 88 months repays ₹35 lakh', () => {
    const at = (amount: number, months = 72) => meets(byHand({ ...POOJA, loan: schedule(amount, 10.5, 2026, 11, months) }), shortLast(months));
    expect(at(2968603)).toBe(true);
    expect(at(2968603 + 1000)).toBe(false);
    expect(at(3500000, 88)).toBe(true);
    expect(at(3500000, 87)).toBe(false);
    const text = g.benchmark.blocks.flatMap((b) => b.text).join(' ');
    expect(text).toContain('₹29,68,603');
    expect(text).toContain('7 years 4 months'); // 88 months
  });
  it('Lakshmi Cold Storage: the DSCR 3.09, lowest 2.43 in 2028-29', () => {
    const h = byHand(LAKSHMI);
    expect([h.average, h.lowest, h.lowestYear]).toEqual(['3.09', '2.43', '2028-29']);
    expect(val('iscr', /^Average DSCR/)).toBe(h.average);
    expect(g.iscr.equation.result).toBe(h.lowest);
  });
  it('Lakshmi Cold Storage: the ISCR 5.52 by totals, lowest 3.52 in 2027-28, 5.58 in the interest-only year', () => {
    const h = byHand(LAKSHMI), years = [...LAKSHMI.loan.fy.keys()];
    const rows = h.rows.map((r, y) => ({ fy: r.fy, a: r.cash + wc(LAKSHMI, y), b: LAKSHMI.loan.fy.get(years[y])!.i + wc(LAKSHMI, y) }));
    const low = lowestOf(rows);
    expect([r2(totals(rows)), r2(low.a / low.b), low.fy]).toEqual(['5.52', '3.52', '2027-28']);
    expect(r2(rows[0].a / rows[0].b)).toBe('5.58');
    expect([val('iscr', /^Average ISCR/), val('iscr', /^Lowest ISCR/)]).toEqual(['5.52', '3.52']);
  });
});

describe('the variants beside a case, by hand', () => {
  it('Nirmala Clinics net of interest: 4.50, lowest 3.91 in 2035-36', () => {
    const h = byHand(OFFICE), years = [...OFFICE.loan.fy.keys()];
    const rows = h.rows.filter((r) => r.counted).map((r) => { const l = OFFICE.loan.fy.get(r.fy)!; return { fy: r.fy, a: r.cash - l.i, b: l.p }; });
    const low = lowestOf(rows);
    expect(years.length).toBe(11);
    expect([r2(totals(rows)), r2(low.a / low.b), low.fy]).toEqual(['4.50', '3.91', '2035-36']);
    expect([val('gross-and-net', /^Net average/), val('gross-and-net', /^Net lowest/)]).toEqual(['4.50', '3.91']);
  });
  it('Tarang Consulting LLP: the mean of the ratios 5.49; the moratorium counted, 5.70', () => {
    const h = byHand(LLP), rows = h.rows.map((r) => ({ fy: r.fy, a: r.cash, b: r.service, counted: r.counted }));
    const used = rows.filter((r) => r.counted);
    expect(r2(used.reduce((t, r) => t + r.a / r.b, 0) / used.length)).toBe('5.49');
    expect(r2(totals(rows))).toBe('5.70');
    const text = g['average-or-lowest'].blocks.flatMap((b) => b.text).join(' ');
    expect(text).toContain('mean of the yearly ratios: 5.49');
    expect(text).toContain('5.70, with 4.10 in 2027-28');
  });
  it('Sharma Brothers on the RBI 2020 reading: 2.36, lowest 1.83 in 2027-28', () => {
    const h = byHand(FIRM_H);
    const rows = h.rows.map((r, y) => ({ fy: r.fy, a: r.cash + wc(FIRM_H, y), b: r.service + wc(FIRM_H, y), counted: r.counted })).filter((r) => r.counted);
    const low = lowestOf(rows);
    expect([r2(totals(rows)), r2(low.a / low.b), low.fy]).toEqual(['2.36', '1.83', '2027-28']);
    expect([val('term-loan', /RBI 2020\), average$/), val('term-loan', /^RBI 2020 lowest/)]).toEqual(['2.36', '1.83']);
  });
});

// engine/guide.ts's typedStatement, on three years typed whole (the old Excel guide's, kept here as the engine's own check).
const TYPED = [
  { fy: '2027-28', pat: 920000, depreciation: 120000, interest: 145000, principal: 260000 },
  { fy: '2028-29', pat: 1010000, depreciation: 110000, interest: 118000, principal: 287000 },
  { fy: '2029-30', pat: 1105000, depreciation: 100000, interest: 40000, principal: 190000 },
];
describe('three years typed whole', () => {
  // By hand: A = 9,20,000 + 1,20,000 + 1,45,000 = 11,85,000; 10,10,000 + 1,10,000 + 1,18,000 = 12,38,000; 11,05,000 + 1,00,000 + 40,000 = 12,45,000.
  // B = 4,05,000; 4,05,000; 2,30,000. Average 36,68,000 ÷ 10,40,000 = 3.527; the mean (2.926 + 3.057 + 5.413) ÷ 3 = 3.799.
  it('the engine’s three years and both averages agree with the arithmetic', () => {
    const t = typedStatement(TYPED)!;
    expect(t.rows.map((r) => [r.available, r.service])).toEqual([[1185000, 405000], [1238000, 405000], [1245000, 230000]]);
    expect([r2(t.average!), r2(t.mean!), r2(t.minimum!.dscr), t.minimum!.fy]).toEqual(['3.53', '3.80', '2.93', '2027-28']);
    expect(r2(3668000 / 1040000)).toBe('3.53');
    expect(r2((1185000 / 405000 + 1238000 / 405000 + 1245000 / 230000) / 3)).toBe('3.80');
  });
});

describe('the calculator', () => {
  it('starts each guide at the year it shows, and works it as the statement did', () => {
    for (const x of dscrGuides()) {
      const c = yearCover(x.calc.start);
      if (x.equation.name.endsWith(x.calc.fy)) expect(r2(c.dscr!), x.slug).toBe(x.equation.result);
      expect(c.available).toBe(x.calc.start.pat + x.calc.start.depreciation + x.calc.start.interest);
      expect(c.service).toBe(x.calc.start.interest + x.calc.start.principal);
    }
  });
  it('Kiran Precision Works, 2027-28: 21,12,006 ÷ 8,30,662 = 2.54', () => {
    const c = yearCover(g.formula.calc.start);
    expect([c.available, c.service, r2(c.dscr!)]).toEqual([2112006, 830662, '2.54']);
  });
  it('the net and the ISCR as their formulas say', () => {
    const y = { pat: 500000, depreciation: 100000, interest: 200000, principal: 300000, other: 50000 };
    const c = yearCover(y);
    expect(c.dscr).toBeCloseTo(800000 / 500000, 10);
    expect(c.net).toBeCloseTo(600000 / 300000, 10);
    expect(c.iscr).toBeCloseTo(850000 / 250000, 10);
    expect(yearCover({ ...y, principal: 0 }).dscr).toBeUndefined(); // no instalment: not counted, never 0
  });
});

describe('the pages', () => {
  const all = dscrGuides();
  it('builds the seven, in order, each with its figures', () => {
    expect(all.map((x) => x.slug)).toEqual(GUIDE_SLUGS);
    for (const x of all) {
      expect(x.answer.length, x.slug).toBeGreaterThan(1);
      expect(x.statement.rows.length, x.slug).toBeGreaterThan(3);
      expect(JSON.stringify(x), x.slug).not.toMatch(/undefined|NaN|Infinity/);
    }
  });
  it('fits a search result: titles of 70 characters or fewer with the name, descriptions under 165', () => {
    for (const x of all) {
      expect(`${x.title} · Arthaganit`.length, x.slug).toBeLessThanOrEqual(70);
      expect(x.description.length, x.slug).toBeLessThanOrEqual(165);
      expect(x.description.length, x.slug).toBeGreaterThan(90);
    }
    expect(new Set(all.map((x) => x.title)).size).toBe(all.length);
  });
  it('says each sentence once across the eight', () => {
    const seen = new Map<string, string>();
    for (const x of all) for (const s of [x.capsule, ...x.blocks.flatMap((b) => b.text)]) {
      if (seen.has(s)) throw new Error(`said twice: ${x.slug} and ${seen.get(s)}: ${s}`);
      seen.set(s, x.slug);
    }
  });
  it('says no "architect", no PAN or GSTIN', () => {
    const s = JSON.stringify(all);
    expect(s).not.toMatch(/architect/i);
    expect(s).not.toMatch(/\b[A-Z]{5}\d{4}[A-Z]\b/);
    expect(s).not.toMatch(/\b\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z\d]{2}\b/);
  });
});
