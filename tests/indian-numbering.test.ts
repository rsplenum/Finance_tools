import { describe, expect, it } from 'vitest';
import { lakhCrore, saidApart } from '../engine/util';
import { parseAmount } from '../engine/parse';

// NUM1 (D-UX-115): lakh and crore in headings, verdicts and home's intros. Every expected text worked by hand:
// a lakh is 1,00,000 and a crore 1,00,00,000; the figure over the unit, rounded half up at the places shown.
describe('lakh and crore (NUM1)', () => {
  it('says a round figure exactly and a rounded one with "about"', () => {
    expect(lakhCrore(12_00_000)).toBe('₹12 lakh'); // 12,00,000 / 1,00,000 = 12
    expect(lakhCrore(4_50_000)).toBe('₹4.5 lakh'); // 4.50, the zero dropped
    expect(lakhCrore(12_34_567)).toBe('about ₹12.35 lakh'); // 12.34567 → 12.35
    expect(lakhCrore(12_47_185)).toBe('about ₹12.47 lakh'); // home's estimate total, 12.47185 → 12.47
    expect(lakhCrore(2_00_00_000)).toBe('₹2 crore');
    expect(lakhCrore(3_10_00_000)).toBe('₹3.1 crore');
    expect(lakhCrore(1_23_45_678)).toBe('about ₹1.23 crore'); // 1.2345678 → 1.23
  });
  it('keeps the full rupee under a lakh and moves to crore when the lakh rounds to a hundred', () => {
    expect(lakhCrore(85_000)).toBe('₹85,000');
    expect(lakhCrore(99_999)).toBe('₹99,999');
    expect(lakhCrore(1_00_000)).toBe('₹1 lakh');
    expect(lakhCrore(99_99_999)).toBe('about ₹1 crore'); // 99.99999 lakh is 100.00, so 1.00 crore
    expect(lakhCrore(99_94_321)).toBe('about ₹99.94 lakh');
    expect(lakhCrore(-5_55_000)).toBe('-₹5.55 lakh');
  });
  it('takes the places asked for and leaves "about" out where the page states the rounding', () => {
    // The estimate's headline (UX8): lakh to one place, crore to two.
    expect(lakhCrore(21_38_356, { places: 1, about: false })).toBe('₹21.4 lakh');
    expect(lakhCrore(17_36_582, { places: 1, about: false })).toBe('₹17.4 lakh');
    expect(lakhCrore(1_23_45_678, { places: 1, about: false })).toBe('₹1.23 crore');
  });
  it('reads back within half a step, by the input parser, over many figures (the second route)', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let k = 0; k < 2000; k++) {
      const n = Math.round(10 ** (3 + rnd() * 7));
      const t = lakhCrore(n), back = parseAmount(t.replace(/^about /, '').replace(/ (lakh|crore)$/, ' $1'));
      const step = n >= 99_99_500 ? 1e5 : n >= 1e5 ? 1e3 : 1;
      expect(Math.abs((back ?? NaN) - n)).toBeLessThanOrEqual(step / 2);
      expect(t.startsWith('about ')).toBe(back !== n);
    }
  });
  it('rounds a typed half paisa away from zero (Rahul, 29-11-2026, D-POL-35)', () => {
    // Worked again in whole paise: 1.234565 k is 1,23,456.5 paise and −0.12345675 L is −12,34,567.5; each half goes up in size.
    expect((2n * 1234565n * 1000n * 100n + 10n ** 6n) / (2n * 10n ** 6n)).toBe(123457n);
    expect((2n * 12345675n * 100000n * 100n + 10n ** 8n) / (2n * 10n ** 8n)).toBe(1234568n);
    expect(parseAmount('1.234565 k')).toBe(1234.57); // 1234.56 before: 1.234565 × 1000 is 1234.5649… in binary
    expect(parseAmount('-0.12345675 L')).toBe(-12345.68); // −12345.67 before: Math.round takes a minus half up
  });
});

// UXR2b (ledger UX-51 C13): two amounts set against each other in a sentence read in lakh or crore, never as twins.
// Each worked by hand: the figure over the unit, places added from two until the two texts differ.
describe('two amounts said apart (UXR2b)', () => {
  it('keeps two places when they already differ', () => {
    expect(saidApart(15_00_000, 10_00_000)).toEqual(['₹15 lakh', '₹10 lakh']); // 15 and 10
    expect(saidApart(10_02_00_000, 10_00_00_000)).toEqual(['₹10.02 crore', '₹10 crore']); // 10.02 and 10
    expect(saidApart(10_00_000, 10_00_000)).toEqual(['₹10 lakh', '₹10 lakh']); // equal figures read alike
  });
  it('adds places until twins read apart', () => {
    expect(saidApart(10_00_400, 10_00_000)).toEqual(['₹10.004 lakh', '₹10 lakh']); // 10.00 twice; 10.004 at three
    expect(saidApart(10_00_001, 10_00_000)).toEqual(['₹10.00001 lakh', '₹10 lakh']); // five places
    expect(saidApart(12_34_567, 12_34_500)).toEqual(['about ₹12.346 lakh', '₹12.345 lakh']); // 12.35 twice; 12.34567 → 12.346
  });
  it('falls back to every rupee when no places part them', () => {
    expect(saidApart(1_00_00_001, 1_00_00_000)).toEqual(['₹1,00,00,001', '₹1,00,00,000']); // a crore keeps two places
  });
});
