/**
 * The five loan-route calculators (engine/scheme-bench.ts), worked again apart from the engine: an EMI is found by paying
 * a loan down month by month, a fee by the slab's percentage by hand, a split by plain percentages. Model-worked fictional
 * cases. The rules are held to the words of the release, direction or guideline scheme-rules.json names.
 */
import { describe, expect, it } from 'vitest';
import RULES from '../engine/data/scheme-rules.json';
import REPORT from '../engine/data/report.json';
import { cgtmseCover, cgtmseLenders, coverPct, flatLoan, loanCost, loanRoutes, moratoriumCost, mudraBench, pmegpBench, pmfmeBench } from '../engine/scheme-bench';

const must = <T>(x: T | undefined): T => { if (x === undefined) throw new Error('did not work out'); return x; };
/** The least whole-rupee EMI that clears a loan in n months, by trying: no closed form. */
function emiByHand(loan: number, rate: number, n: number) {
  const left = (e: number) => { let b = loan; for (let k = 0; k < n; k++) b = b + (b * rate) / 1200 - e; return b; };
  let lo = Math.floor(loan / n), hi = loan * 2;
  while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (left(m) <= 0) hi = m; else lo = m; }
  return hi;
}

describe('the rules, as their sources print them', () => {
  it('holds the RBI ceiling, the CGFMU fee, the CGTMSE cover and PMEGP’s second loan', () => {
    expect([RULES.collateralFree.ceiling, RULES.collateralFree.raisedTo, RULES.collateralFree.from]).toEqual([2000000, 2500000, '2026-04-01']);
    expect([RULES.cgfmu.ratePct, RULES.cgfmu.earlierPct, RULES.cgfmu.until, RULES.cgfmu.corpus]).toEqual([0.75, 1, '2031-03-31', 5000 * 1e7]);
    expect(Object.fromEntries(Object.entries(RULES.cgtmseCover.groups).map(([k, g]) => [k, g.pct]))).toEqual({
      general: [75, 75, 75], micro: [85, 75, 75], northeast: [80, 80, 75], special: [85, 85, 85], women: [90, 90, 90] });
    expect(RULES.pmegp.second).toEqual({ ownPct: 10, subsidyPct: 15, hillSubsidyPct: 20, ceiling: { manufacturing: 10000000, service: 2500000 } });
  });
  it('holds each bank to its own CGTMSE ceiling (CGS-I para 4; NBFCs by SIDBI)', () => {
    expect(RULES.cgtmseLenders.rows.map((x) => x.cap)).toEqual([1e8, 5e7, 2e7, 5e6]);
    expect([5000000, 5000001, 20000001, 50000001, 100000001].map((l) => cgtmseLenders(l).length)).toEqual([4, 3, 2, 1, 0]);
    expect([RULES.smallEnterprise.investment, RULES.smallEnterprise.turnover]).toEqual([25e7, 100e7]);
  });
  it('leaves the project report’s own CGFMU fee as issued', () => expect(REPORT.guarantees.cgfmu.ratePct).toBe(1));
});

describe('Mudra', () => {
  it('₹3,00,000 at 11% over 5 years: ₹11,400 per month covers it 1.70 times, and 1.03 times once ₹4,500 goes home', () => {
    const m = must(mudraBench({ loan: 300000, tarunRepaid: false, ratePct: 11, years: 5, surplusMonth: 11400, drawingsMonth: 4500 }));
    expect(m.emi).toBe(emiByHand(300000, 11, 60)); expect(m.emi).toBe(6523);
    // 0.75% of 3,00,000 = 2,250 a year, 187.50 a month; 6,523 + 187.50 = 6,710.50; 11,400 ÷ 6,710.50 and 6,900 ÷ 6,710.50.
    expect([m.feeYear, m.dueMonth, m.leftMonth]).toEqual([2250, 6710.5, 189.5]);
    expect([m.coverBefore.toFixed(2), m.coverAfter.toFixed(2)]).toEqual(['1.70', '1.03']);
  });
  it('takes each level at its edge, and holds Tarun Plus until a Tarun loan is repaid', () => {
    const at = (loan: number, tarunRepaid = false) => mudraBench({ loan, tarunRepaid, ratePct: 11, years: 5, surplusMonth: 1, drawingsMonth: 0 });
    expect([50000, 50001, 500000, 500001, 1000000, 1000001, 2000000].map((n) => at(n)?.fit.level?.id)).toEqual(['shishu', 'kishor', 'kishor', 'tarun', 'tarun', 'tarunPlus', 'tarunPlus']);
    expect([at(1000000)?.blocked, at(1000001)?.blocked, at(1000001, true)?.blocked]).toEqual([false, true, false]);
    expect(at(2000001)).toBeUndefined();
  });
});

describe('CGTMSE', () => {
  it('₹40,00,000 for a woman owner: 90% covered, 0.50% per year, and 10.83% once the fee is counted', () => {
    const c = must(cgtmseCover(4000000, 'women', 10.25, 7));
    expect([c.pct, c.covered, c.uncovered, c.firstClaim]).toEqual([90, 3600000, 400000, 2700000]);
    // 0.55% less a tenth is 0.495%, printed 0.50%: 20,000 in the first year.
    expect([c.fee.ratePct, c.fee.fee]).toEqual([0.5, 20000]);
    expect(c.emi).toBe(emiByHand(4000000, 10.25, 84));
    expect(c.dueMonth).toBeCloseTo(66923 + 20000 / 12, 6);
    // Again: discount every EMI and every anniversary's fee at that rate, and the sum is the loan.
    const i = c.allInPct / 1200; let bal = 4000000, pv = 20000;
    for (let k = 1; k <= 84; k++) {
      const pay = Math.min(66923, bal * (1 + 10.25 / 1200)); bal = bal * (1 + 10.25 / 1200) - pay;
      pv += (pay + (k % 12 === 0 && k < 84 ? bal * 0.005 : 0)) / (1 + i) ** k;
    }
    expect(Math.abs(pv - 4000000)).toBeLessThan(0.5); expect(c.allInPct.toFixed(2)).toBe('10.83');
  });
  it('reads the cover at each size’s edge, and none above ₹10 crore', () => {
    expect([500000, 500001, 5000000, 5000001].map((n) => coverPct(n, 'micro')?.pct)).toEqual([85, 75, 75, 75]);
    expect([5000000, 5000001].map((n) => coverPct(n, 'northeast'))).toEqual([{ pct: 80, concessions: 1 }, { pct: 75, concessions: 0 }]);
    expect(coverPct(100000001, 'general')).toBeUndefined();
    expect(cgtmseCover(100000000, 'general', 10.25, 7)?.fee.fee).toBe(1200000);
  });
});

describe('PMEGP', () => {
  it('splits ₹20,00,000 for a general applicant in a town and for a woman in a village', () => {
    const g = must(pmegpBench(2000000, 'general', 'urban', 'manufacturing', 10.5, 6)), w = must(pmegpBench(2000000, 'special', 'rural', 'manufacturing', 10.5, 6));
    // Own 10% and 5%; subsidy 15% and 35%; the bank lends the rest, and repays itself the subsidy after three years.
    expect([g.split.own, g.split.loan, g.split.margin, g.split.repaid]).toEqual([200000, 1800000, 300000, 1500000]);
    expect([w.split.own, w.split.loan, w.split.margin, w.split.repaid]).toEqual([100000, 1900000, 700000, 1200000]);
    expect([g.emi, w.emi, w.emiWithout]).toEqual([emiByHand(1500000, 10.5, 72), emiByHand(1200000, 10.5, 72), emiByHand(1900000, 10.5, 72)]);
  });
  it('stops the subsidy at the ceiling: a ₹60,00,000 plant earns it on ₹50,00,000', () => {
    const s = must(pmegpBench(6000000, 'special', 'rural', 'manufacturing', 10.5, 7)).split;
    expect([s.capped, s.margin, s.own, s.repaid]).toEqual([true, 1750000, 300000, 3950000]);
  });
});

describe('the routes for a project', () => {
  const first = (outlay: number, own: number, collateral: boolean, sector: 'manufacturing' | 'service' | 'trading' = 'manufacturing') => loanRoutes(outlay, own, sector, collateral, 10.25, 7)?.first;
  it('goes by the loan needed, not the project cost, and never asks collateral up to ₹20,00,000', () => {
    expect([first(1200000, 200000, true), first(2200000, 200000, true), first(2200001, 200000, true), first(2200001, 200000, false)]).toEqual(['mudra', 'bankfree', 'secured', 'cgtmse']);
    expect([first(110000000, 10000000, false), first(110000001, 10000000, false)]).toEqual(['cgtmse', 'secured']);
  });
  it('works the loan, the share and the EMI', () => {
    const r = must(loanRoutes(800000, 200000, 'service', false, 10.25, 7));
    expect([r.loan, r.ownPct, r.emi, r.cma]).toEqual([600000, 25, emiByHand(600000, 10.25, 84), false]);
    expect(loanRoutes(800000, 800000, 'service', false, 10.25, 7)).toBeUndefined();
  });
  it('opens PMEGP only inside its ceiling and with the least share in', () => {
    const pm = (outlay: number, own: number, s: 'manufacturing' | 'trading') => loanRoutes(outlay, own, s, false, 10.25, 7)?.routes.find((r) => r.id === 'pmegp')?.fit;
    expect([pm(5000000, 250000, 'manufacturing'), pm(5000001, 500000, 'manufacturing'), pm(5000000, 249999, 'manufacturing'), pm(2000000, 200000, 'trading'), pm(2000001, 200000, 'trading')]).toEqual(['if', 'no', 'no', 'if', 'no']);
  });
});

describe('a moratorium', () => {
  /** Month by month, apart from the engine: whole rupees of interest, as a bank's statement. */
  function byHand(holiday: number, treat: 'paid' | 'added') {
    let b = 2500000, interest = 0; const months: number[] = [];
    for (let k = 0; k < holiday; k++) { const i = Math.round((b * 10.5) / 1200); interest += i; if (treat === 'added') { b += i; months.push(0); } else months.push(i); }
    const e = emiByHand(b, 10.5, 84 - holiday);
    for (let k = holiday; k < 84; k++) { const i = Math.round((b * 10.5) / 1200), pay = Math.min(e, b + i); interest += i; b = b + i - pay; months.push(pay); }
    return { e, interest, first: months.slice(0, 12).reduce((t, x) => t + x, 0), second: months.slice(12, 24).reduce((t, x) => t + x, 0) };
  }
  it.each([[0, 'paid', 42152, 1040722], [6, 'paid', 44359, 1091148], [6, 'added', 46739, 1145580], [12, 'paid', 46948, 1142703], [12, 'added', 52122, 1252701]] as const)('%i months, interest %s', (holiday, treat, e, interest) => {
    const m = must(moratoriumCost({ amount: 2500000, ratePct: 10.5, months: 84, holiday, treat })), h = byHand(holiday, treat);
    expect([m.emi, m.interest]).toEqual([e, interest]);
    expect(m.emi).toBe(h.e);
    // The engine's paise and this statement's whole rupees part by a few rupees over 84 months.
    for (const [a, b] of [[m.interest, h.interest], [m.firstYear, h.first], [m.secondYear, h.second]]) expect(Math.abs(a - b)).toBeLessThan(84);
    expect(m.extraInterest).toBe(interest - 1040722);
  });
});

describe('AIO2: the business loan’s yearly cost', () => {
  /** The yearly rate at which the instalments are worth what the borrower received, by halving the gap; the last instalment takes what is left. */
  function aprByHand(loan: number, rate: number, n: number, received: number) {
    const e = emiByHand(loan, rate, n), pays: number[] = [];
    let b = loan;
    for (let k = 0; k < n; k++) { b *= 1 + rate / 1200; const p = k === n - 1 ? b : e; pays.push(p); b -= p; }
    let lo = 0, hi = 0.2;
    for (let k = 0; k < 80; k++) { const i = (lo + hi) / 2; let w = 0; for (let j = n - 1; j >= 0; j--) w = (w + pays[j]) / (1 + i); if (w > received) lo = i; else hi = i; }
    return lo * 1200;
  }
  it('gives RBI’s own illustration: ₹20,000 at 15% over 24 months with ₹400 of charges is an EMI of ₹970 and 17.07%', () => {
    const ex = RULES.termLoan.keyFacts.example, m = must(loanCost(ex.loan, ex.ratePct, ex.months, (ex.fees / ex.loan) * 100));
    expect([ex.loan, ex.ratePct, ex.months, ex.fees, ex.emi, ex.aprPct]).toEqual([20000, 15, 24, 400, 970, 17.07]);
    expect(m.emi).toBe(970); expect(m.received).toBe(19600);
    expect(Math.abs(m.aprPct - 17.07)).toBeLessThan(0.02);
  });
  it('works the page’s case and its neighbours', () => {
    for (const [rate, n, fee, e] of [[16, 36, 2, 35158], [12, 36, 2, 33215], [16, 12, 2, 90731], [16, 60, 2, 24319], [16, 36, 3, 35158]] as const) {
      const m = must(loanCost(1000000, rate, n, fee));
      expect(m.emi).toBe(e); expect(m.emi).toBe(emiByHand(1000000, rate, n));
      expect(Math.abs(m.aprPct - aprByHand(1000000, rate, n, 1000000 * (1 - fee / 100)))).toBeLessThan(0.005);
    }
    const m = must(loanCost(1000000, 16, 36, 2));
    // After twelve instalments, paying down in paise: the balance the bank asks for.
    let b = 1000000; for (let k = 0; k < 12; k++) b = b * (1 + 16 / 1200) - 35158;
    expect(Math.abs(must(m.afterYear).balance - b)).toBeLessThan(12); expect(m.years[0].closing).toBe(m.afterYear!.balance);
  });
  it('has an APR equal to the rate when there is no fee, and refuses a fee that is not one', () => {
    expect(Math.abs(must(loanCost(1000000, 16, 36, 0)).aprPct - 16)).toBeLessThan(0.005);
    expect(loanCost(1000000, 16, 36, -1)).toBeUndefined(); expect(loanCost(1000000, 16, 36, 100)).toBeUndefined();
  });
  it('turns a flat 10% over 3 years into its reducing-balance rate', () => {
    const f = must(flatLoan(1000000, 10, 36));
    expect(f.interest).toBe(300000); expect(Math.round(f.emi)).toBe(36111);
    // Pay ₹36,111.11 a month at that rate: the loan ends at nil.
    expect(Math.abs(emiByHand(1000000, f.ratePct, 36) - 36111.11)).toBeLessThan(1);
    expect(flatLoan(0, 10, 36)).toBeUndefined();
  });
});

describe('AIO2: PMFME’s split of an eligible cost', () => {
  it('splits ₹20 lakh and ₹40 lakh for one unit, and ₹10 crore for a group', () => {
    const a = must(pmfmeBench(2000000, 'unit', 10.5, 5)), b = must(pmfmeBench(4000000, 'unit', 10.5, 5)), g = must(pmfmeBench(100000000, 'group', 10.5, 7));
    expect([a.own, a.grant, a.loan, a.repaid, a.capped]).toEqual([200000, 700000, 1800000, 1100000, false]);
    expect([b.own, b.grant, b.loan, b.repaid, b.capped]).toEqual([400000, 1000000, 3600000, 2600000, true]);
    expect([g.own, g.grant, g.loan, g.repaid, g.capped]).toEqual([10000000, 30000000, 90000000, 60000000, true]);
    expect([a.emi, a.emiWithout, b.emi, g.emi]).toEqual([emiByHand(1100000, 10.5, 60), emiByHand(1800000, 10.5, 60), emiByHand(2600000, 10.5, 60), emiByHand(60000000, 10.5, 84)]);
    expect(pmfmeBench(0, 'unit', 10.5, 5)).toBeUndefined();
  });
  it('keeps every AIO2 rule with its source and the day it was read', () => {
    for (const k of ['gstRate', 'pmfmeGroup', 'pmfmeInterest', 'farmCollateral', 'poultryBreed', 'prioritySector', 'hotelGst', 'restaurantGst', 'blockedCredit', 'fssai', 'starClass'] as const) {
      expect(RULES[k].sure, k).toBe('verified'); expect(RULES[k].read, k).toBe('2026-12-29'); expect(RULES[k].source, k).toMatch(/https:\/\/[^ ]*(gov\.in|nic\.in|rbi\.org\.in|s3waas\.gov\.in)/);
    }
  });
});
