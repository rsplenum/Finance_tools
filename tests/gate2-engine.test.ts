// Gate 2's four calculators (Rahul's brief, 28-12-2026): each figure beside one worked by hand or by a second method here.
import { describe, expect, it } from 'vitest';
import { coverSteps, yearCover } from '../engine/cover';
import { interestInAll, propertyLoanOn } from '../engine/lap';
import { wcLimit } from '../engine/wc-limit';
import { loanEmi } from '../engine/guide-schemes';
import { SECTORS } from '../engine/cash-cycle';

describe('one year’s ISCR and DSCR', () => {
  // By hand: EBIT 48 − 8 = 40; profit before tax 40 − 15 = 25; tax 31.2% = 7.80; cash 25 − 7.80 + 8 + 15 = 40.20 lakh;
  // debt service 15 + 22.20 = 37.20 lakh. ISCR 48 ÷ 15 = 3.2 and 40 ÷ 15 = 2.6667; DSCR 40.20 ÷ 37.20 = 1.0806.
  const base = { pbdit: 4800000, depreciation: 800000, interest: 1500000, principal: 2220000, taxPct: 31.2 };
  it('passes the interest test and misses the DSCR on a heavy principal', () => {
    const y = yearCover(base)!;
    expect(y.iscr).toBeCloseTo(3.2, 10);
    expect(y.iscrEbit).toBeCloseTo(40 / 15, 10);
    expect([y.pbt, Math.round(y.tax), Math.round(y.cash), y.service]).toEqual([2500000, 780000, 4020000, 3720000]);
    expect(y.dscr!.toFixed(4)).toBe('1.0806');
  });
  it('moves the DSCR alone when only the principal moves', () => {
    const at = (principal: number) => yearCover({ ...base, principal })!;
    // 40.20 ÷ (15 + 5, 11, 17, 22.20, 28) lakh.
    expect([500000, 1100000, 1700000, 2220000, 2800000].map((p) => at(p).dscr!.toFixed(2))).toEqual(['2.01', '1.55', '1.26', '1.08', '0.93']);
    expect(new Set([500000, 2800000].map((p) => at(p).iscr)).size).toBe(1);
  });
  it('takes no tax on a loss, and adds a firm’s surcharge above ₹1 crore', () => {
    expect(yearCover({ ...base, pbdit: 2000000 })!.tax).toBe(0);
    // Profit before tax 2,00,00,000: 30% = 60 lakh, 12% surcharge 67.2 lakh, 4% cess 69,88,800.
    expect(Math.round(yearCover({ ...base, pbdit: 22300000 })!.tax)).toBe(6988800);
  });
  it('leaves a ratio out where there is nothing to divide by, and refuses what cannot be', () => {
    const free = yearCover({ ...base, interest: 0, principal: 0 })!;
    expect([free.iscr, free.iscrEbit, free.dscr]).toEqual([undefined, undefined, undefined]);
    expect(yearCover({ ...base, interest: 0 })!.dscr).toBeGreaterThan(0);
    for (const bad of [{ depreciation: -1 }, { taxPct: 100 }, { pbdit: NaN }]) expect(yearCover({ ...base, ...bad })).toBeUndefined();
  });
});

describe('gross DSCR to net DSCR, a claim at a time', () => {
  // By hand, ₹ lakh: (42 + 3) ÷ 25 = 1.80; 42 ÷ 25 = 1.68; (42 − 6.24) ÷ 25 = 1.4304; (35.76 − 6) ÷ 25 = 1.1904; 29.76 ÷ (25 + 3) = 1.0629.
  const x = { pbdit: 4200000, other: 300000, service: 2500000, tax: 624000, drawings: 600000, running: 300000 };
  it('falls step by step to the net', () => {
    const s = coverSteps(x)!;
    expect(s.map((k) => k.id)).toEqual(['gross', 'other', 'tax', 'drawings', 'running']);
    expect(s.map((k) => k.dscr.toFixed(4))).toEqual(["1.8000", "1.6800", "1.4304", "1.1904", "1.0629"]);
    expect(s.map((k) => k.cash)).toEqual([4500000, 4200000, 3576000, 2976000, 2976000]);
    expect(s.map((k) => k.service)).toEqual([2500000, 2500000, 2500000, 2500000, 2800000]);
  });
  it('takes only the claims switched on', () => {
    expect(coverSteps(x, ['drawings', 'running'])!.at(-1)!.dscr).toBeCloseTo(39 / 28, 10);
    expect(coverSteps(x, [])!).toHaveLength(1);
  });
  it('can go below nil, and is left out with no debt service', () => {
    expect(coverSteps({ ...x, drawings: 5000000 })!.at(-1)!.dscr).toBeLessThan(0);
    expect(coverSteps({ ...x, service: 0 })).toBeUndefined();
  });
});

describe('the working capital limit from sales and days', () => {
  const D = SECTORS.find((s) => s.id === 'distributor')!;
  // By hand: sales 2,40,00,000, cost 80% = 1,92,00,000. Stock 60 days 31,56,164; debtors 45 days 29,58,904; creditors 30 days 15,78,082.
  // Current assets 61,15,068. Turnover: 25% = 60 lakh, 5% margin 12 lakh, limit 48 lakh. Gap 45,36,986. Second: margin 15,28,767, limit 30,08,219.
  it('gives both limits, each margin and each current ratio', () => {
    const w = wcLimit(D)!;
    expect([w.cycle.stock, w.cycle.debtors, w.cycle.creditors, w.currentAssets]).toEqual([3156164, 2958904, 1578082, 6115068]);
    expect([w.turnover.limit, w.turnover.margin, w.second.gap, w.second.margin, w.second.limit]).toEqual([4800000, 1200000, 4536986, 1528767, 3008219]);
    expect(w.ratio.turnover!.toFixed(2)).toBe((6115068 / (1578082 + 4800000)).toFixed(2));
    expect(w.ratio.second!).toBeCloseTo(4 / 3, 6);
    expect(w.overGap).toBe(4800000 - 4536986);
  });
  it('lends less when the business already has more of its own than the margin', () => {
    const w = wcLimit(D, 2000000)!;
    expect([w.turnover.limit, w.second.limit]).toEqual([4000000, 2536986]);
  });
  it('lends nothing by the second method where suppliers fund the trade', () => {
    const k = wcLimit(SECTORS.find((s) => s.id === 'kirana')!)!;
    expect(k.second.limit).toBe(0);
  });
  it('is withheld on figures that cannot be', () => expect(wcLimit({ ...D, sales: 0 })).toBeUndefined());
});

describe('a loan against property on a monthly income', () => {
  const x = { value: 12000000, loan: 7000000, ratePct: 10, years: 15, income: 177500, running: 20000, ltvPct: 60, foirPct: 60 };
  const f = (r: number, n: number) => { const i = r / 1200, g = (1 + i) ** n; return (i * g) / (g - 1); };
  it('EMI, interest, the property’s limit and the income’s', () => {
    const l = propertyLoanOn(x)!;
    expect(l.emi).toBe(Math.ceil(7000000 * f(10, 180)));
    // Again by the schedule engine, which works each month on its own.
    expect(Math.abs(l.interest - loanEmi(7000000, 10, 15, '2026-11')!.interest)).toBeLessThan(200);
    expect(l.cap).toBe(7200000);
    expect(l.room).toBe(86500);
    expect(l.carries).toBe(Math.floor(86500 / f(10, 180) / 1000) * 1000);
    expect([l.binds, l.largest, l.fits]).toEqual(['property', 7200000, true]);
    expect(l.foirPct).toBeCloseTo(((l.emi + 20000) / 177500) * 100, 8);
  });
  it('the income sets it over a short tenure, and nothing is lent with no room', () => {
    const l = propertyLoanOn({ ...x, years: 5 })!;
    expect([l.binds, l.fits]).toEqual(['income', false]);
    expect(propertyLoanOn({ ...x, running: 200000 })!.largest).toBe(0);
  });
  it('the income’s loan is always within the room, and ₹1,000 more is not', () => {
    for (const years of [3, 7, 10, 15]) for (const ratePct of [8.75, 10, 13.5]) {
      const l = propertyLoanOn({ ...x, years, ratePct })!, n = years * 12;
      expect(Math.ceil(l.carries * f(ratePct, n) - 1e-6)).toBeLessThanOrEqual(l.room);
      expect((l.carries + 2000) * f(ratePct, n)).toBeGreaterThan(l.room);
    }
  });
  it('interest is what is paid less what was lent', () => {
    const e = Math.ceil(5000000 * f(9, 120)), i = interestInAll(5000000, 9, 120)!;
    expect(i).toBeLessThanOrEqual(e * 120 - 5000000);
    expect(i).toBeGreaterThan(e * 119 - 5000000);
  });
  it('refuses a rate, a tenure or a share out of range', () => {
    for (const bad of [{ ratePct: 0 }, { years: 40 }, { ltvPct: 120 }, { foirPct: 0 }, { value: 0 }, { running: -1 }]) expect(propertyLoanOn({ ...x, ...bad })).toBeUndefined();
  });
});
