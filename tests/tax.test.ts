/**
 * Tax by borrower, worked by hand below (each line also checked in exact fractions apart from the engine), and the
 * engine's two computations (tax.ts, and taxCheck in dscr-check.ts) against those figures. The rates are from secondary
 * sources (engine/data/tax.json): model-worked, not yet checked against the Act.
 */
import { describe, it, expect } from 'vitest';
import DSCR from '../engine/data/dscr.json';
import { taxCheck } from '../engine/dscr-check';
import { BORROWERS, actFor, actsLine, borrowerOf, partnersAddBack, partnersNeeds, partnersPayAllowed, partnersYear, taxOn, taxSteps, taxSummary, TAXED_AS_BOOKED, withTaxedAsBooked, type Borrower } from '../engine/tax';

const of = (id: string) => borrowerOf(id) as Borrower;
/** Both computations, rounded to the paisa. */
const both = (income: number, id: string) => [taxOn(income, of(id)), taxCheck(income, of(id))].map((t) => Math.round(t * 100) / 100);

describe('a proprietor: the new regime\'s slab rates, the rebate and the cess', () => {
  it('nothing up to ₹12,00,000: the rebate takes the whole tax', () => {
    // 8,00,000: 4,00,000 at 5% = 20,000, all rebated. 12,00,000: 20,000 + 4,00,000 at 10% = 60,000, the most rebated.
    for (const income of [0, 300000, 800000, 1200000]) expect(both(income, 'proprietor')).toEqual([0, 0]);
    expect(both(-500000, 'proprietor')).toEqual([0, 0]);
  });
  it('just above ₹12,00,000, never more than the income above it (marginal relief), plus 4% cess', () => {
    // 12,50,000: slab tax 60,000 + 50,000 at 15% = 67,500, but at most 50,000 (the income above 12,00,000); cess 2,000.
    expect(both(1250000, 'proprietor')).toEqual([52000, 52000]);
    // 13,00,000: 60,000 + 15,000 = 75,000, less than 1,00,000, so no relief; cess 3,000.
    expect(both(1300000, 'proprietor')).toEqual([78000, 78000]);
  });
  it('a rupee either side of each limit', () => {
    // 11,99,999: rebated to nil. 12,00,001: slab tax 60,000.15, but at most the 1 rupee above the limit; cess 0.04.
    expect(both(1199999, 'proprietor')).toEqual([0, 0]);
    expect(both(1200001, 'proprietor')).toEqual([1.04, 1.04]);
    // 50,00,001: 10,80,000.30 + 10% = 11,88,000.33, but at most 10,80,000 + 1 = 10,80,001; cess 43,200.04.
    expect(both(5000001, 'proprietor')).toEqual([1123201.04, 1123201.04]);
    // A firm at 1,00,00,001: 30,00,000.30 + 12%, but at most 30,00,000 + 1 = 30,00,001; cess 1,20,000.04.
    expect(both(10000001, 'firm')).toEqual([3120001.04, 3120001.04]);
  });
  it('the slabs up to 30%', () => {
    // 15,00,000: 60,000 + 3,00,000 at 15% = 1,05,000; cess 4,200.
    expect(both(1500000, 'proprietor')).toEqual([109200, 109200]);
    // 24,00,000: 20,000 + 40,000 + 60,000 + 80,000 + 1,00,000 = 3,00,000; cess 12,000.
    expect(both(2400000, 'proprietor')).toEqual([312000, 312000]);
    // 30,00,000: 3,00,000 + 6,00,000 at 30% = 4,80,000; cess 19,200.
    expect(both(3000000, 'proprietor')).toEqual([499200, 499200]);
  });
  it('the surcharge above ₹50,00,000 and ₹1 crore, with marginal relief at each', () => {
    // 50,00,000 exactly: 3,00,000 + 26,00,000 at 30% = 10,80,000, no surcharge; cess 43,200.
    expect(both(5000000, 'proprietor')).toEqual([1123200, 1123200]);
    // 51,00,000: 11,10,000 + 10% = 12,21,000, but at most 10,80,000 + 1,00,000 = 11,80,000; cess 47,200.
    expect(both(5100000, 'proprietor')).toEqual([1227200, 1227200]);
    // 60,00,000: 13,80,000 + 10% = 15,18,000 (the relief limit, 20,80,000, does not bite); cess 60,720.
    expect(both(6000000, 'proprietor')).toEqual([1578720, 1578720]);
    // 1,01,00,000: 26,10,000 + 15% = 30,01,500, but at most 25,80,000 + 10% + 1,00,000 = 29,38,000; cess 1,17,520.
    expect(both(10100000, 'proprietor')).toEqual([3055520, 3055520]);
  });
});

describe('a firm or LLP and a company: the rates as before', () => {
  it('a firm pays 31.2%, and 34.944% above ₹1 crore, with marginal relief just above it', () => {
    // 50,00,000 at 30% = 15,00,000; cess 60,000. 2,00,00,000: 60,00,000 + 12% = 67,20,000; cess 2,68,800.
    expect(both(5000000, 'firm')).toEqual([1560000, 1560000]);
    expect(both(20000000, 'firm')).toEqual([6988800, 6988800]);
    // 1,02,00,000: 30,60,000 + 12% = 34,27,200, but at most 30,00,000 + 2,00,000 = 32,00,000; cess 1,28,000.
    expect(both(10200000, 'firm')).toEqual([3328000, 3328000]);
  });
  it('a company on the concessional rate pays 25.168% on any profit', () => {
    // 10,00,000 at 22% = 2,20,000; 10% surcharge 22,000; 4% cess 9,680.
    expect(both(1000000, 'company')).toEqual([251680, 251680]);
    expect(taxOn(123456789, of('company')) / 123456789).toBeCloseTo(0.25168, 12);
  });
  it('read back in plain words from the rates', () => {
    expect(BORROWERS.map((b) => [b.id, taxSummary(b)])).toEqual([
      ['proprietor', 'slab rates of 5% to 30% with 4% cess, nothing up to ₹12,00,000 of profit'],
      ['firm', '31.2%; 34.944% above ₹1,00,00,000'],
      ['company', '25.168%'],
    ]);
  });
});

describe('the data', () => {
  it('each borrower is dated and sourced, only the firm checked against Part III (D-DATA-21); each says which EMIs count', () => {
    for (const b of BORROWERS) {
      const checked = b.id === 'firm';
      expect([b.date, b.source.length > 0, b.law.length > 0, b.sure, b.kind]).toEqual([expect.stringMatching(/^2026-/), true, true, checked ? 'verified' : 'cross-checked', checked ? 'primary' : 'secondary']);
      expect(Object.keys(DSCR.existingEmis.byBorrower)).toContain(b.id);
    }
    expect(Object.keys(DSCR.existingEmis.byBorrower)).toEqual(BORROWERS.map((b) => b.id));
  });
  it('the tax never falls as the profit grows, and both computations agree across the range', () => {
    for (const b of BORROWERS) {
      let before = 0;
      for (let income = -100000; income <= 30000000; income += 12345) {
        const t = taxOn(income, b);
        expect(t).toBeGreaterThanOrEqual(before - 1e-6);
        expect(Math.abs(t - taxCheck(income, b))).toBeLessThan(1e-6);
        before = t;
      }
    }
  });
});

describe('the tax step by step (the Excel copy lays it out so)', () => {
  // Around every slab, rebate and surcharge threshold, and a loss: the steps end at taxOn's figure, and each step holds.
  const points = (b: Borrower) => [-50000, 0, 1, ...[...b.slabs.map(([f]) => f), ...(b.rebate ? [b.rebate.incomeUpTo] : []), ...b.surcharge.map(([f]) => f)]
    .flatMap((t) => [t - 1000, t, t + 1, t + 1000, t + 250000]), 3e8].filter((x, i, a) => a.indexOf(x) === i);
  for (const b of BORROWERS) it(`${b.label}: the steps give taxOn's tax at ${points(b).length} incomes`, () => {
    for (const x of points(b)) {
      const s = taxSteps(x, b), want = taxOn(x, b);
      expect(Math.abs(s.tax - want)).toBeLessThanOrEqual(1e-6 * Math.max(1, want));
      expect(s.bands.length).toBe(b.slabs.length);
      expect(Math.abs(s.slabs - s.bands.reduce((a, t) => a + t, 0))).toBeLessThan(1e-9);
      expect(s.cess).toBeCloseTo((s.surcharged * b.cess) / 100, 9);
    }
  });
  it('a proprietor at ₹60,00,000: the slabs to ₹24 lakh, then 30%, with 10% surcharge and its cap', () => {
    // Worked by hand from the slabs of engine/data/tax.json: 4 lakh at nil, then 20,000 + 40,000 + 60,000 + 80,000 +
    // 1,00,000 for the five slabs of 4 lakh, and 30% of the 36 lakh above 24 lakh (10,80,000): 13,80,000.
    const s = taxSteps(6000000, borrowerOf('proprietor') as Borrower);
    expect(s.slabs).toBeCloseTo(1380000, 6);
    // At ₹50 lakh the slab tax is 3,00,000 + 30% of 26 lakh = 10,80,000; no surcharge below it, so the cap is that.
    expect(s.caps[0]).toBeCloseTo(1080000, 6);
    // 10% surcharge: 15,18,000; the relief's cap 10,80,000 + 10,00,000 = 20,80,000 is higher, so 15,18,000; cess 4%.
    expect(s.surcharged).toBeCloseTo(1518000, 6);
    expect(s.tax).toBeCloseTo(1578720, 6);
  });
});

// T13 (LAW1): a firm's partners' pay and interest the tax allows (engine/data/tax.json `partners`, from the 2025 Bill's
// section 35(e), S1 of docs/LAWS-DRAFT.md). Worked by hand, by the section's words:
//  book profit ₹10,00,000: 90% of the first ₹6,00,000 = ₹5,40,000 (above the ₹3,00,000 floor) + 60% of ₹4,00,000 =
//    ₹2,40,000, so ₹7,80,000;
//  book profit ₹4,00,000: 90% = ₹3,60,000, nothing above ₹6,00,000, so ₹3,60,000;
//  book profit ₹2,00,000: 90% = ₹1,80,000, under the floor, so ₹3,00,000; a loss: the floor, ₹3,00,000.
// LAW1b, case F1 (2026-27, a firm): the profit after the partners' pay of ₹9,00,000 and interest of ₹1,50,000 at 15% is
//    ₹2,00,000. Interest allowed at 12%: 1,50,000 × 12 ÷ 15 = ₹1,20,000, so ₹30,000 above. Book profit 2,00,000 + 9,00,000
//    + 30,000 = ₹11,30,000; pay allowed 5,40,000 + 60% × 5,30,000 = 5,40,000 + 3,18,000 = ₹8,58,000; ₹42,000 above.
//    Added back ₹72,000; the profit taxed ₹2,72,000; at 30% with 4% cess, ₹84,864.
//  F2: profit ₹50,000 after pay ₹5,00,000 at a rate of 12%: book profit ₹5,50,000, allowed 90% = ₹4,95,000, ₹5,000 back.
//  F3: a loss of ₹4,00,000 after pay ₹4,00,000: book profit nil, allowed the floor ₹3,00,000, ₹1,00,000 back; still a loss.
//  The same limits in 2025-26 under the 1961 Act's section 40(b); none in the data before 2024-25.
describe('the partners’ limits (T13, LAW1)', () => {
  it('allows the pay the section sets, by hand', () => {
    expect(partnersPayAllowed(1000000)).toBe(780000);
    expect(partnersPayAllowed(400000)).toBe(360000);
    expect(partnersPayAllowed(200000)).toBe(300000);
    expect(partnersPayAllowed(-500000)).toBe(300000);
  });
  it('adds back only what is paid above the limits', () => {
    const f1 = partnersYear('2026-27', 200000, { pay: 900000, interest: 150000, ratePct: 15 })!;
    expect(f1.interestAbove).toBeCloseTo(30000, 6);
    expect(f1.bookProfit).toBeCloseTo(1130000, 6);
    expect(f1.payAllowed).toBeCloseTo(858000, 6);
    expect(f1.addBack).toBeCloseTo(72000, 6);
    expect(f1.section).toBe('section 35(e)');
    expect(taxOn(200000 + f1.addBack, borrowerOf('firm')!)).toBeCloseTo(84864, 6);
    expect(partnersAddBack('2026-27', 50000, { pay: 500000, interest: 60000, ratePct: 12 }, 'firm')).toBeCloseTo(5000, 6);
    expect(partnersAddBack('2026-27', -400000, { pay: 400000 }, 'firm')).toBeCloseTo(100000, 6);
    expect(partnersYear('2025-26', 200000, { pay: 900000, interest: 150000, ratePct: 15 })).toMatchObject({ act: 'Income-tax Act, 1961', section: 'section 40(b)' });
    expect(partnersAddBack('2026-27', 200000, { pay: 900000 }, 'company')).toBe(0);
    expect(partnersAddBack('2026-27', 200000, undefined, 'firm')).toBe(0);
    expect(partnersNeeds(['2023-24', '2024-25'], { pay: 900000 }, 'firm')).toHaveLength(1);
  });
  it('names the Act by the year: 1961 to 2025-26, 2025 from 2026-27', () => {
    expect(actFor('2025-26').act).toBe('Income-tax Act, 1961');
    expect(actFor('2026-27').act).toBe('Income-tax Act, 2025');
    expect(actsLine(['2026-27', '2027-28'])).toBe('Taxed under the Income-tax Act, 2025');
    expect(actsLine(['2025-26', '2026-27', '2027-28'])).toBe('Taxed under the Income-tax Act, 1961 for 2025-26 and the Income-tax Act, 2025 from 2026-27');
  });
  it('says the profit the tax sees right after a tool’s rule on tax, once', () => {
    const r = withTaxedAsBooked([{ id: 'a' }, { id: 'tax' }, { id: 'b' }]).map((x) => x.id);
    expect(r).toEqual(['a', 'tax', 'taxedAsBooked', 'b']);
    expect(withTaxedAsBooked([{ id: 'a' }]).map((x) => x.id)).toEqual(['a', 'taxedAsBooked']);
    expect(TAXED_AS_BOOKED.why).toMatch(/section 37\(2\)/);
  });
});
