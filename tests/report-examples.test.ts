/**
 * The report's worked-example library (UX-8.5, site/src/report/examples.ts): three fictional new businesses beside Meera
 * Foods (tests/report-example.test.ts), each opened on 15-10-2026, so the loan is drawn in October 2026, sales start in
 * April 2027 (three months on is January, under six months of 2026-27), the holiday is 6 months, then 60 EMIs: five full
 * years, 2027-28 to 2031-32. Simple mode's assumptions as in Meera's: use 60%, 70%, then 80%; prices flat; fixed costs up
 * 5% a year; 30 days each of stock and creditors (on the variable costs) and debtors (on sales); the limit 75% of stock and
 * debtors less the creditors, at the loan's rate; the holiday's simple interest put in the cost of the assets that wear
 * out, by their cost (SIM1p, D-POL-47); depreciation on the written-down value, a full first year.
 *
 * Kavya Beauty Studio (a service, a proprietor; machines 8 L, fit-out 6 L; ₹9.5 L at 10.5%: ₹11 L before CONV2, whose
 * current ratio, with the next year's principal in current liabilities, read 0.97 in 2027-28). Its first year, by hand:
 *   Full running: (900 × 250 + 300 × 900) × 12 = 59,40,000; at 60%: 35,64,000. Variable 25%: 8,91,000. Fixed 1,80,000 ×
 *   12 = 21,60,000. Before interest, depreciation and tax: 5,13,000.
 *   Interest before sales: 9,50,000 × 10.5% × 6 ÷ 12 = 49,875; machines 49,875 × 8/14 = 28,500, fit-out 21,375.
 *   Depreciation: 15% of 8,28,500 = 1,24,275; 10% of 6,21,375 = 62,137.50; 1,86,412.50 in all.
 *   EMI, r = 0.105 ÷ 12 = 0.00875: 1.00875^60 = 1.686621, so 8,312.50 × 1.686621 ÷ 0.686621 = 20,419.21; twelve 2,45,030.46.
 *   Principal in the first twelve: (20,419.21 − 8,312.50) × (1.00875^12 − 1) ÷ 0.00875 = 12,106.71 × 12.59470 = 1,52,480.08;
 *   so interest 92,550.38.
 *   The limit: (22.5 × 35,64,000 − 7.5 × 8,91,000) ÷ 365 = 7,35,07,500 ÷ 365 = 2,01,390.41; its interest at 10.5%: 21,145.99.
 *   Profit before tax: 5,13,000 − 1,86,412.50 − 92,550.38 − 21,145.99 = 2,12,891.13: under ₹12 lakh, so the rebate leaves no
 *   tax (in every year: the most is 9,57,194 in the third). Cash for repayment: 2,12,891.13 + 1,86,412.50 + 92,550.38 =
 *   4,91,854.01, less the owner's drawings, 10,000 × 12 = 1,20,000 (DRAW, D-POL-54): 3,71,854.01; ÷ 2,45,030.46 = 1.52.
 *   Drawings are out of cash, never a cost, so the profit and the tax do not move.
 *   Cost of the project: 14,00,000 + 57,750 + the margin, debtors 35,64,000 × 30 ÷ 365 = 2,92,931.51 (stock and creditors
 *   cancel) less the limit, 91,541.10: 15,41,416.10.
 * Patil Grain Traders (buying and selling, a firm; godown 10 L, racks 4 L; ₹10 L at 10%). Its first year, by hand:
 *   Full running: (20 × 55,000 + 10 × 1,10,000) × 12 = 2,64,00,000; at 60%: 1,58,40,000. Variable 87%: 1,37,80,800.
 *   Fixed 1,10,000 × 12 = 13,20,000. Before interest, depreciation and tax: 7,39,200.
 *   Interest before sales: 10,00,000 × 10% × 6 ÷ 12 = 50,000, shared by cost; both heads at 10%, so depreciation is 10% of
 *   14,50,000 = 1,45,000.
 *   EMI and its interest are Meera's (same rate and term) scaled by 10/18: 38,244.68 → 21,247.04, twelve 2,54,964.54;
 *   1,66,853.55 → 92,696.42.
 *   The limit: (22.5 × 1,58,40,000 − 7.5 × 1,37,80,800) ÷ 365 = 25,30,44,000 ÷ 365 = 6,93,271.23; its interest 69,327.12.
 *   Profit before tax: 7,39,200 − 1,45,000 − 92,696.42 − 69,327.12 = 4,32,176.46; tax at 31.2%: 1,34,839.06.
 *   Cash for repayment: 2,97,337.40 + 1,45,000 + 92,696.42 = 5,35,033.82; ÷ 2,54,964.54 = 2.10.
 *   Cost of the project: 14,00,000 + 50,000 + (13,01,917.81 − 6,93,271.23 = 6,08,646.58) = 20,58,646.58.
 * Frameline Studios (my own skill, a company; fit-out 5 L, cameras and computers 15 L; ₹15 L at 10.5%). First year:
 *   Full running: (6 × 1,20,000 + 12 × 15,000) × 12 = 1,08,00,000; at 60%: 64,80,000. Variable 35%: 22,68,000. Fixed
 *   2,80,000 × 12 = 33,60,000. Before interest, depreciation and tax: 8,52,000.
 *   Interest before sales: 15,00,000 × 10.5% × 6 ÷ 12 = 78,750; fit-out 19,687.50, equipment 59,062.50.
 *   Depreciation: 10% of 5,19,687.50 + 15% of 15,59,062.50 = 51,968.75 + 2,33,859.38 = 2,85,828.13.
 *   EMI and its interest are the salon's scaled by 15/9.5: 32,240.85, twelve 3,86,890.21; interest 1,46,132.18.
 *   The limit: (22.5 × 64,80,000 − 7.5 × 22,68,000) ÷ 365 = 12,87,90,000 ÷ 365 = 3,52,849.32; its interest 37,049.18.
 *   Profit before tax: 8,52,000 − 2,85,828.13 − 1,46,132.18 − 37,049.18 = 3,82,990.51; tax at 25.168% (22%, 10% surcharge,
 *   4% cess): 96,391.05. Cash for repayment: 2,86,599.46 + 2,85,828.13 + 1,46,132.18 = 7,18,559.77; ÷ 3,86,890.21 = 1.86.
 *   Cost of the project: 20,00,000 + 78,750 + (5,32,602.74 − 3,52,849.32 = 1,79,753.42) = 22,58,503.42.
 * Tulsi Café (a service, a firm; kitchen 12 L, fit-out 8 L; ₹20 L at 11%, the whole cost), made to fall short (WS1). By hand:
 *   Full running: (2,400 × 220 + 4,500 × 90) × 12 = 1,11,96,000; at 60%: 67,17,600. Variable 40%: 26,87,040. Fixed 2,80,000
 *   × 12 = 33,60,000. Before interest, depreciation and tax: 6,70,560.
 *   Interest before sales: 20,00,000 × 11% × 6 ÷ 12 = 1,10,000; kitchen 66,000, fit-out 44,000.
 *   Depreciation: 15% of 12,66,000 + 10% of 8,44,000 = 1,89,900 + 84,400 = 2,74,300.
 *   EMI, r = 0.11 ÷ 12: 1.0091667^60 = 1.728917, so 18,333.33 × 1.728917 ÷ 0.728917 = 43,484.78; twelve 5,21,817.3.
 *   Principal in the first twelve: 25,151.45 × (1.0091667^12 − 1) ÷ r = 25,151.45 × 12.62393 = 3,17,510; interest 2,04,308.5.
 *   The limit: (22.5 × 67,17,600 − 7.5 × 26,87,040) ÷ 365 = 13,09,93,200 ÷ 365 = 3,58,885.48; its interest at 11%: 39,477.40.
 *   Profit before tax: 6,70,560 − 2,74,300 − 2,04,309 − 39,477 = 1,52,474; tax at 31.2%: 47,572.
 *   Cash for repayment: 1,04,902 + 2,74,300 + 2,04,309 = 5,83,511; ÷ 5,21,818 = 1.12, the lowest year.
 *   Cost of the project: 20,00,000 + 1,10,000 + (5,52,131.51 − 3,58,885.48 = 1,93,246.03) = 23,03,246.03.
 * The later years go the same way in `byHand` below, apart from the engine: each year's use, fixed costs up 5%, the
 * written-down value, the interest month by month, the limit moving with the use as the gap it funds does (CONV3: × 70/60,
 * then × 80/60, its interest at the loan's rate) and the tax by borrower. Average DSCR, all cash over all debt service:
 * salon 3.12 (3.61 before drawings, less 6,00,000 ÷ 12,25,152.32 = 0.49), wholesaler 2.90, studio 2.97 (2.71, 2.94 and
 * 2.99 with the limit held as asked, before CONV3); the lowest is each first year.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changedOf, inputOf, preview } from '../site/src/report/model';
import { allNeeds } from '../site/src/report/document';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { within } from '../engine/cast';
import { businessModels } from '../engine/businesses';

const rs = (n: number) => Math.round(n).toLocaleString('en-IN');
const cell = (p: ReturnType<typeof preview>, table: string, label: string, at = 0) => p.view!.tables.find((t) => t.id === table)!.rows.find((r) => r.label === label)!.values[at];
/** A printed figure against the hand-worked one: the paper prints it cast (row CAST, `engine/cast.ts`), its parts adding to
 * its total, so it stands within `within` rupees of the figure rounded alone; a ratio as printed. */
const castNear = (printed: string[], hand: (number | string)[]) => printed.map((c, j) => (typeof hand[j] === 'string' ? c === hand[j] : Math.abs(Number(c.replace(/,/g, '')) - (hand[j] as number)) <= within) || `${c} against ${hand[j]}`);
/** A row's figure as the engine holds it, unrounded, so two routes are compared to the paisa, not at a half rupee's edge. */
const num = (p: ReturnType<typeof preview>, table: string, label: string, at = 0) => p.view!.tables.find((t) => t.id === table)!.rows.find((r) => r.label === label)!.n![at] as number;
const example = (id: string) => REPORT_EXAMPLES.find((e) => e.case.id === id)!;

interface Case { heads: [number, number][]; full: number; variablePct: number; fixedMonth: number; loan: number; ratePct: number; tax: (pbt: number) => number; drawingsMonth?: number }
/** The proprietor's tax: nil while the income is at most ₹12 lakh, by the rebate of section 156 (₹60,000, the whole of the
 * slabs' tax to ₹12 lakh: 5% of 4 lakh and 10% of 4 lakh). The salon stays under it in every year, which this holds. */
const proprietorTax = (i: number) => { expect(i).toBeLessThanOrEqual(1200000); return 0; };
/** Five full years, by a route apart from the engine's: the hand working above, year after year. */
function byHand(c: Case) {
  const r = c.ratePct / 100 / 12, emi = (c.loan * r) / (1 - (1 + r) ** -60), idc = (c.loan * c.ratePct) / 100 / 2;
  const cost = c.heads.reduce((t, [a]) => t + a, 0), wdv = c.heads.map(([a, pct]) => [a + (idc * a) / cost, pct / 100]);
  const sales0 = c.full * 0.6, variable0 = (sales0 * c.variablePct) / 100;
  const limit = (22.5 * sales0 - 7.5 * variable0) / 365, margin = (sales0 * 30) / 365 - limit;
  let balance = c.loan;
  const years = [0.6, 0.7, 0.8, 0.8, 0.8].map((use, k) => {
    const sales = c.full * use, variable = (sales * c.variablePct) / 100, fixed = c.fixedMonth * 12 * 1.05 ** k;
    const depreciation = wdv.reduce((t, w) => { const d = w[0] * w[1]; w[0] -= d; return t + d; }, 0);
    let interest = 0;
    for (let m = 0; m < 12; m++) { const i = balance * r; interest += i; balance -= emi - i; }
    // CONV3 (D-POL-72): the limit moves with the gap it funds, a fixed share of the year's sales here, against the first year's.
    const pbt = sales - variable - fixed - depreciation - interest - (limit * (use / 0.6) * c.ratePct) / 100, tax = c.tax(pbt);
    // DRAW (D-POL-54): a proprietor's drawings, twelve months of sales a year, out of the cash for the loan.
    const cash = pbt - tax + depreciation + interest - (c.drawingsMonth ?? 0) * 12;
    return { sales, ebitda: sales - variable - fixed, depreciation, interest, pbt, tax, cash, dscr: cash / (emi * 12) };
  });
  const average = years.reduce((t, y) => t + y.cash, 0) / (emi * 60), lowest = Math.min(...years.map((y) => y.dscr));
  return { emi, limit, cost: cost + idc + margin, years, average, lowest };
}
const firm = (pbt: number) => Math.max(0, pbt) * 0.312, company = (pbt: number) => Math.max(0, pbt) * 0.22 * 1.1 * 1.04;
const CASES: [string, Case, string[], string[]][] = [
  ['salon', { heads: [[800000, 15], [600000, 10]], full: (900 * 250 + 300 * 900) * 12, variablePct: 25, fixedMonth: 180000, loan: 950000, ratePct: 10.5, tax: proprietorTax, drawingsMonth: 10000 },
    ['35,64,000', '5,13,000', '1,86,413', '2,45,030', '92,550', '2,01,390', '2,12,891', '0', '3,71,854', '1.52'], ['₹15,41,416', '3.12', '1.52']],
  ['wholesale', { heads: [[1000000, 10], [400000, 10]], full: (20 * 55000 + 10 * 110000) * 12, variablePct: 87, fixedMonth: 110000, loan: 1000000, ratePct: 10, tax: firm },
    ['1,58,40,000', '7,39,200', '1,45,000', '2,54,965', '92,696', '6,93,271', '4,32,176', '1,34,839', '5,35,034', '2.10'], ['₹20,58,647', '2.90', '2.10']],
  ['studio', { heads: [[500000, 10], [1500000, 15]], full: (6 * 120000 + 12 * 15000) * 12, variablePct: 35, fixedMonth: 280000, loan: 1500000, ratePct: 10.5, tax: company },
    ['64,80,000', '8,52,000', '2,85,828', '3,86,890', '1,46,132', '3,52,849', '3,82,991', '96,391', '7,18,560', '1.86'], ['₹22,58,503', '2.97', '1.86']],
  ['cafe', { heads: [[1200000, 15], [800000, 10]], full: (2400 * 220 + 4500 * 90) * 12, variablePct: 40, fixedMonth: 280000, loan: 2000000, ratePct: 11, tax: firm },
    ['67,17,600', '6,70,560', '2,74,300', '5,21,818', '2,04,309', '3,58,885', '1,52,474', '47,572', '5,83,511', '1.12'], ['₹23,03,246', '1.79', '1.12']],
];

describe('the report’s worked-example library', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('opens with Meera Foods, then one case in each other kind of business, every one fictional and named', () => {
    expect(REPORT_EXAMPLES.map((e) => [e.case.id, e.case.group])).toEqual([['meera', 'Making goods'], ['salon', 'Services'], ['wholesale', 'Buying and selling'], ['studio', 'Own skill'], ['cafe', 'One that falls short'], ['dairy-farm', 'Farms'], ['poultry-farm', 'Farms'], ['restaurant', 'Services'], ['small-hotel', 'Services']]);
    const today = new Date('2026-10-15T12:00:00');
    expect(REPORT_EXAMPLES.slice(1, 5).map((e) => { const s = e.make(today); return [s.mode, s.purpose, s.kind, s.borrower, s.doc.name === e.case.name]; }))
      .toEqual([['simple', 'new', 'service', 'proprietor', true], ['simple', 'new', 'trading', 'firm', true], ['simple', 'new', 'profession', 'company', true], ['simple', 'new', 'service', 'firm', true]]);
    for (const e of REPORT_EXAMPLES) expect(JSON.stringify([e, e.make(today)])).not.toMatch(/architect|\bPAN\b|GSTIN/);
  });

  for (const [id, c, first, key] of CASES) {
    it(`${id}, on 15-10-2026: its first year as worked by hand, and its five years, by a second route`, () => {
      vi.setSystemTime(new Date('2026-10-15T12:00:00'));
      const s = example(id).make(new Date()), p = preview(s), h = byHand(c), y = h.years[0];
      expect(inputOf(s).loan).toEqual({ amount: c.loan, ratePct: c.ratePct, disbursed: '2026-10', moratoriumMonths: 6, instalments: 60, frequency: 'monthly', style: 'emi' });
      expect([rs(y.sales), rs(y.ebitda), rs(y.depreciation), rs(h.emi * 12), rs(y.interest), rs(h.limit), rs(y.pbt), rs(y.tax), rs(y.cash), y.dscr.toFixed(2)]).toEqual(first);
      // The engine's tables say the same, year by year.
      // The engine's tables say the same: the first year as shown, and every year within the cast's rupees (row CAST).
      expect([cell(p, 'pl', 'Sales'), cell(p, 'pl', 'Profit before interest, depreciation and tax'), cell(p, 'dscr', 'Debt service (B)'), cell(p, 'pl', 'Less: interest on the term loan'),
        cell(p, 'wc', 'Limit applied for'), cell(p, 'pl', 'Profit before tax'), cell(p, 'pl', 'Less: tax'), cell(p, 'dscr', 'Cash available (A)'), cell(p, 'dscr', 'DSCR (A ÷ B)')].map((c, j, all) => castNear(all, [y.sales, y.ebitda, h.emi * 12, y.interest, h.limit, y.pbt, y.tax, y.cash, first[9]])[j]))
        .toEqual(Array(9).fill(true));
      expect(p.view!.tables.find((t) => t.id === 'pl')!.rows.find((r) => r.label === 'Sales')!.n).toHaveLength(5);
      h.years.forEach((y, k) => {
        const engine = [num(p, 'pl', 'Sales', k), num(p, 'pl', 'Profit before interest, depreciation and tax', k), num(p, 'dscr', 'Debt service (B)', k), num(p, 'pl', 'Less: interest on the term loan', k),
          num(p, 'pl', 'Profit before tax', k), num(p, 'pl', 'Less: tax', k), num(p, 'dscr', 'Cash available (A)', k), num(p, 'dscr', 'DSCR (A ÷ B)', k)];
        [y.sales, y.ebitda, h.emi * 12, y.interest, y.pbt, y.tax, y.cash, y.dscr].forEach((v, j) => expect([k, j, j === 7 ? engine[j] : Math.abs(engine[j] - v) <= within]).toEqual([k, j, j === 7 ? expect.closeTo(v, 2) : true]));
      });
      expect([`₹${rs(h.cost)}`, h.average.toFixed(2), h.lowest.toFixed(2)]).toEqual(key);
      expect(p.view!.key.slice(0, 3).map((k) => `${k.label}: ${k.value}`)).toEqual([`Cost of the project: ${key[0]}`, `Average DSCR: ${key[1]}`, `Lowest DSCR: ${key[2]}`]);
    });
  }

  it('each passes every check and needs nothing more, whichever month it is opened in', () => {
    for (const e of REPORT_EXAMPLES.slice(1, 4)) for (let m = 0; m < 24; m++) {
      vi.setSystemTime(new Date(2026, 10 + m, 15, 12));
      const s = e.make(new Date()), p = preview(s);
      expect([e.case.id, m, p.misses, p.short, p.runsOut, p.blocked, allNeeds(s, p), p.checks?.every((c) => c.verdict === 'meets')]).toEqual([e.case.id, m, undefined, undefined, undefined, undefined, [], true]);
    }
    }, 30000); // 72 whole previews (3 cases × 24 months): ~2 s alone, past the 5 s default when CI runs every file at once (as capacity)

  it('the café falls short whichever month it is opened in, its cash never out: the loan too large for its assets, and in most months its first year too thin', () => {
    // WS1 (UX-53.2): the case that shows the verdict, why, how far short, and the ways to make it work. Opened from February
    // to July the loan is drawn early enough that the first year pays only part of a year's instalments, so its lowest year
    // is the second and passes; the fixed-asset cover misses in every month.
    const seen: string[][] = [];
    for (let m = 0; m < 24; m++) {
      vi.setSystemTime(new Date(2026, 10 + m, 15, 12));
      const s = example('cafe').make(new Date()), p = preview(s), miss = p.checks!.filter((c) => c.verdict !== 'meets').map((c) => c.label);
      expect([m, p.short, p.runsOut, p.blocked, allNeeds(s, p), miss.includes('Fixed-asset cover')]).toEqual([m, undefined, undefined, undefined, [], true]);
      seen.push(miss);
    }
    expect(seen.filter((x) => x.includes('Lowest DSCR')).length).toBe(12);
  }, 30000);

  it('lists nothing as set apart from the simple way in: each kind’s own cost heads are the ones simple asks', () => {
    // A trader's simple heads are the building and furniture, a freelancer's furniture and other assets (simpleCostOf);
    // before UX-8.5 the list read the making business's heads, so the wholesaler and the studio showed their own costs.
    for (const e of REPORT_EXAMPLES.filter((x) => !businessModels().some((m) => m.id === x.case.id))) expect([e.case.id, changedOf(e.make(new Date()))]).toEqual([e.case.id, []]);
    // A public model (SEO3) is the scheme's own: what it sets beyond simple's questions is listed, never hidden.
    expect(changedOf(example('dairy-farm').make(new Date()))).toEqual(['The cost of the project: other fixed assets ₹11,30,000', 'Use of the capacity by year: 93.75, 100, 93.75, 87.5, 100, 100, 93.75, 100%', 'Fixed costs by year: ₹2,65,500, ₹3,33,000, ₹3,46,500, ₹3,60,000, ₹3,33,000, ₹3,33,000, ₹3,46,500, ₹3,33,000']);
    // The restaurant (row 14): the fit-out and tables as furniture, the billing system as other assets, the first year at 85% of the guests, and its staff, rent, power and licences a year.
    expect(changedOf(example('restaurant').make(new Date()))).toEqual(['The cost of the project: furniture and fixtures ₹27,30,000, other fixed assets ₹1,50,000', 'Use of the capacity by year: 85, 100, 100, 100, 100, 100, 100, 100%', 'Fixed costs by year: ' + Array(8).fill('₹44,04,000').join(', ')]);
  });
});
