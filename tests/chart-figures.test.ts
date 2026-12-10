/**
 * A chart's figures in the Indian short form (UX-43.10, Rahul 10-12-2026): one unit a chart from its largest figure, said
 * once in its head, one place, or two where one would print two different amounts alike (site/src/money.ts `chartScale`).
 *
 * Worked by hand, apart from the helper:
 * - 99,999 ÷ 1,000 = 99.999, 100.0 thousand at one place, so the chart goes up to lakh: 99,999 ÷ 1,00,000 = 0.99999, "1.0".
 * - 99,949 ÷ 1,000 = 99.949, "99.9" thousand: the whole chart under a lakh stays in thousands.
 * - 99,99,999 ÷ 1,00,000 = 99.99999, "100.0" lakh: a chart stays in lakh to 999.9, so a small year still reads (crore would print 5,30,000 as "0.05").
 * - 9,99,99,999 ÷ 1,00,000 = 999.99999, 1,000.0 lakh at one place, so crore: ÷ 1,00,00,000 = 9.9999999, "10.00" (crore to two places, as the headline writes it).
 * - 2,46,00,000 and 80,00,000 are 246.0 and 80.0 lakh; 24,60,00,000 and 8,00,00,000 are 24.60 and 8.00 crore.
 * - 12,34,000 and 12,31,000 are 12.3 lakh both at one place, so two: 12.34 and 12.31.
 * - 24,61,10,000 and 24,61,40,000 are 24.61 crore both at two places, and stay so: two places at most.
 * - 1 and 2 rupees beside 3,00,000 are 0.00 lakh both: two places at most, as Rahul asked ("1 or 2 decimals").
 */
import { describe, expect, it } from 'vitest';
import { chartAmount, chartFigure, chartHead, chartPer, chartScale } from '../site/src/money';

const say = (values: number[]) => { const s = chartScale(values); return { head: chartHead(s), places: s.places, figures: values.map((n) => chartFigure(n, s)) }; };

describe('a chart’s figures in lakh or crore', () => {
  it('takes lakh from a lakh, crore from a crore, each after rounding', () => {
    expect(say([99999])).toEqual({ head: '₹ lakh', places: 1, figures: ['1.0'] });
    expect(say([99949])).toEqual({ head: '₹ thousand', places: 1, figures: ['99.9'] });
    expect(say([100000])).toEqual({ head: '₹ lakh', places: 1, figures: ['1.0'] });
    expect(say([9994999, 500000])).toEqual({ head: '₹ lakh', places: 1, figures: ['99.9', '5.0'] });
    expect(say([9999999])).toEqual({ head: '₹ lakh', places: 1, figures: ['100.0'] });
    expect(say([10000000, 530000])).toEqual({ head: '₹ lakh', places: 1, figures: ['100.0', '5.3'] });
    expect(say([24600000, 8000000])).toEqual({ head: '₹ lakh', places: 1, figures: ['246.0', '80.0'] });
    expect(say([99999999])).toEqual({ head: '₹ crore', places: 2, figures: ['10.00'] });
    expect(say([246000000, 80000000])).toEqual({ head: '₹ crore', places: 2, figures: ['24.60', '8.00'] });
    expect(say([12340000000])).toEqual({ head: '₹ crore', places: 2, figures: ['1,234.00'] });
    expect(say([246110000, 246140000])).toEqual({ head: '₹ crore', places: 2, figures: ['24.61', '24.61'] });
  });
  it('writes a loss with its minus, and nought without one', () => {
    expect(say([-250000, 500000])).toEqual({ head: '₹ lakh', places: 1, figures: ['-2.5', '5.0'] });
    expect(say([-40, 300000]).figures).toEqual(['0.0', '3.0']);
    expect(say([0])).toEqual({ head: '₹ thousand', places: 1, figures: ['0.0'] });
    expect(chartScale([])).toEqual({ unit: 'thousand', places: 1 });
    expect(chartFigure(undefined, { unit: 'lakh', places: 1 })).toBe('—');
  });
  it('never prints two different amounts alike', () => {
    expect(say([1234000, 1231000])).toEqual({ head: '₹ lakh', places: 2, figures: ['12.34', '12.31'] });
    expect(say([1234560, 1234440]).figures).toEqual(['12.35', '12.34']);
    // Equal amounts may print alike: one place is enough.
    expect(say([1234000, 1234000, 500000]).places).toBe(1);
    // A small amount beside nought: as many places as it takes, never "0.0" for both.
    expect(say([0, 4000, 300000]).figures).toEqual(['0.00', '0.04', '3.00']);
    expect(say([1, 2, 300000]).figures).toEqual(['0.00', '0.00', '3.00']);
    for (const values of [[1000, 2000, 300000], [1240000, 1250000, 99000000], [101000, 100000]]) {
      const s = chartScale(values);
      expect(new Set(values.map((n) => chartFigure(n, s))).size).toBe(values.length);
    }
  });
  it('says the unit once, and a figure alone in a line with it', () => {
    const s = chartScale([250000]);
    expect([chartHead(s), chartPer(s), chartAmount(-250000, s), chartAmount(250000, s)]).toEqual(['₹ lakh', 100000, '-₹2.5 lakh', '₹2.5 lakh']);
  });
});
