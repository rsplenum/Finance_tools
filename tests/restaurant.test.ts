/**
 * SEO row 14: the restaurant page's five places (20 to 150 seats) worked a second way, apart from the engine: the fit-out,
 * kitchen and furniture by the seat and the square foot, the term loan at the margin, the EMI in closed form (as Excel's
 * PMT), the interest before the first sale, a month of the first year's sales as the margin for working capital, each
 * year's guests, sales, food and running costs, interest, depreciation and tax by the new-regime slabs, and the lowest
 * DSCR; then the guests a day that pay the running costs and the loan, where ₹100 of the bills go, the page's address and
 * the page's contract. Inputs are the starting figures typed from engine/data/businesses/restaurant.json (`start`,
 * illustrative 2026, model-worked for Rahul to confirm).
 */
import { describe, expect, it } from 'vitest';
import { seatRows, restaurantView, restaurantChangeOf, queryOf, guestLine, RESTAURANT_START, type RestaurantView } from '../site/src/report/restaurant-page';
import { breakEvenOf, splitOf, staffOf, fixedOf } from '../engine/restaurant';
import { industryProblems } from '../engine/industries';
import { RESTAURANT } from '../engine/data/industries/restaurant';
import { schemeFit } from '../engine/businesses';
import { inr } from '../engine/util';

const TODAY = new Date(Date.UTC(2026, 10, 1)); // GUIDE_MONTH 2026-11: loan drawn December 2026, sales from April 2027
const rs = (n: number) => `₹${inr(Math.round(n))}`;
const SEATS = [20, 40, 60, 100, 150];

// The starting figures, typed from restaurant.json `start`.
const T = { turns: 1.5, bill: 350, food: 35, gas: 3, other: 4, rent: 80, days: 360, first: 0.85, rate: 11, margin: 25, years: 5 };
const PLACE = { sqft: 25, fitout: 1500, seat: 8000, kitchenBase: 300000, kitchenSeat: 10000, cooling: 250, billing: 150000, generator: 250000 };
const RUN = { perWorker: 5, staffMonth: 16000, power: 30, licences: 120000 };

const pmt = (L: number, ratePct: number, n: number) => { const r = ratePct / 1200; return (L * r) / (1 - (1 + r) ** -n); };
/** Tax of an individual, new regime (s. 115BAC as amended by the Finance Act 2025): nil to ₹4 lakh, then 5% a ₹4 lakh step up
 * to 30% past ₹24 lakh; the rebate of s. 87A clears it to ₹12 lakh, with marginal relief just above; cess 4%. */
function slabTax(income: number) {
  if (income <= 1200000) return 0;
  const steps = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]] as const;
  let tax = 0, low = 0;
  for (const [top, pct] of steps) { tax += (Math.max(0, Math.min(income, top) - low) * pct) / 100; low = top; }
  // Surcharge 10% past ₹50 lakh (the new regime's), relieved at the edge so the tax never rises by more than the income.
  if (income > 5000000) { const base = tax; tax = Math.min(base * 1.1, base + (income - 5000000) * 0.7); }
  return Math.min(tax, income - 1200000) * 1.04;
}

function byHand(n: number, t = T) {
  const area = n * PLACE.sqft;
  // Furniture: the fit-out and the tables; machinery: the kitchen, the cooling and the generator; other: the billing system.
  const furniture = area * PLACE.fitout + n * PLACE.seat, machinery = PLACE.kitchenBase + n * PLACE.kitchenSeat + area * PLACE.cooling + PLACE.generator, other = PLACE.billing;
  const capital = furniture + machinery + other, loan = capital * (1 - t.margin / 100), emi = pmt(loan, t.rate, t.years * 12);
  // Interest before the first sale: December to March, four months, paid by the owner and put into the assets' cost.
  const idc = loan * (t.rate / 1200) * 4;
  const staff = (n / RUN.perWorker) * RUN.staffMonth * 12, rent = area * t.rent * 12, power = area * RUN.power * 12;
  const fixed = staff + rent + power + RUN.licences, varPct = t.food + t.gas + t.other;
  const years = Array.from({ length: t.years }, (_, k) => {
    const guests = n * t.turns * t.days * (k === 0 ? t.first : 1), sales = guests * t.bill, variable = (sales * varPct) / 100;
    return { guests, sales, variable, fixed, pbdit: sales - variable - fixed };
  });
  // The margin for working capital: a month of the first year's sales (a restaurant is paid at the table; its stock and
  // its suppliers' credit are the report's own reading of that month).
  const margin = (years[0].sales * 30) / 365;
  let balance = loan;
  const interest = years.map(() => { let i = 0; for (let m = 0; m < 12; m++) { const x = balance * (t.rate / 1200); i += x; balance -= emi - x; } return i; });
  // Depreciation on written-down value, the interest before sales shared over the assets by cost: furniture 10%, the rest 15%.
  const up = 1 + idc / capital;
  const dep = years.map((_, k) => furniture * up * 0.9 ** k * 0.1 + (machinery + other) * up * 0.85 ** k * 0.15);
  const dscr = years.map((y, k) => (y.pbdit - slabTax(y.pbdit - interest[k] - dep[k])) / (12 * emi));
  const cost = capital + idc + margin;
  return { area, furniture, machinery, other, capital, loan, emi, idc, margin, cost, own: cost - loan, fixed, years, dscr, lowest: Math.min(...dscr) };
}
const amount = (s: string) => Number(s.replace(/[₹,]/g, ''));

describe('the five restaurants, by hand', () => {
  const rows = seatRows(TODAY);
  it('the fit-out, kitchen and furniture by the seat, 75% lent, a PMT instalment over 60 months, and the project cost', () => {
    expect(rows.map((r) => r.seats)).toEqual(SEATS);
    rows.forEach((r) => {
      const h = byHand(r.seats);
      expect([r.seats, r.loan, r.emi]).toEqual([r.seats, rs(h.loan), rs(h.emi)]);
      expect(Math.abs(amount(r.cost) - h.cost)).toBeLessThanOrEqual(1);
      expect(Math.abs(amount(r.own) - h.own)).toBeLessThanOrEqual(1);
    });
  });
  it('the same lowest DSCR, tax and all, for every place', () => {
    rows.forEach((r) => expect([r.seats, r.lowest]).toEqual([r.seats, byHand(r.seats).lowest.toFixed(2)]));
  });

  it('60 seats, worked through', () => {
    // 60 seats × 25 sq ft = 1,500 sq ft. Fit-out 1,500 × ₹1,500 = 22,50,000; tables and chairs 60 × ₹8,000 = 4,80,000;
    // kitchen ₹3,00,000 + 60 × ₹10,000 = 9,00,000; cooling 1,500 × ₹250 = 3,75,000; billing 1,50,000; generator 2,50,000:
    // 44,05,000. 75% of it is the term loan, 33,03,750; PMT(11%/12, 60, 33,03,750) = 71,832.
    const h = byHand(60);
    expect([h.area, h.capital, h.loan, Math.round(h.emi)]).toEqual([1500, 4405000, 3303750, 71832]);
    // Interest before sales 33,03,750 × 11% × 4/12 = 1,21,137.50. The first year serves 85% of 90 guests a day for 360 days,
    // 27,540 guests at ₹350 = 96,39,000; a month of it, 96,39,000 × 30 ÷ 365 = 7,92,246.58. Cost 44,05,000 + 1,21,137.50 +
    // 7,92,246.58 = 53,18,384.08.
    expect([h.idc, h.years[0].guests, h.years[0].sales]).toEqual([121137.5, 27540, 9639000]);
    expect(h.cost).toBeCloseTo(5318384.08, 1);
    // Running costs: 12 staff × ₹16,000 × 12 = 23,04,000; rent 1,500 × ₹80 × 12 = 14,40,000; power 1,500 × ₹30 × 12 = 5,40,000;
    // licences 1,20,000: 44,04,000 a year, the same each year.
    expect(h.fixed).toBe(4404000);
    expect(fixedOf(RESTAURANT_START).total).toBe(4404000);
    // A settled year: 32,400 guests, 1,13,40,000 of bills; 42% of it goes with the bills (food 35, gas 3, small costs 4).
    expect([h.years[1].guests, h.years[1].sales, h.years[1].variable]).toEqual([32400, 11340000, 4762800]);
  });

  it('every place meets the year it repays least: no larger restaurant covers its loan worse than the 40-seat one', () => {
    const low = SEATS.map((n) => byHand(n).lowest);
    expect(low.slice(2).every((d) => d >= low[1])).toBe(true);
    // The 20-seat place carries the same kitchen base, generator, billing system and licences as the 60-seat one.
    expect(low[0]).toBeLessThan(low[2]);
  });

  it('60 seats open meeting all eight checks at a 25% margin', () => {
    const v = restaurantView({ ...RESTAURANT_START }, TODAY) as RestaurantView;
    expect([v.ok, v.verdict]).toEqual([true, 'Meets all 8 bank benchmarks']);
  });
});

describe('the guests a day that pay the loan', () => {
  it('60 seats: what each bill leaves, the guests for the running costs and for the instalments too', () => {
    // Each ₹350 bill leaves ₹350 × 58% = ₹203. Running costs 44,04,000 ÷ (203 × 360) = 60.26 guests a day; with the year's
    // instalments 12 × 71,832 = 8,61,984 too, (44,04,000 + 8,61,984) ÷ 73,080 = 72.06.
    // The bank rounds the instalment up to the rupee: 71,831.60 is paid as 71,832.
    const h = byHand(60), left = 350 * 0.58, inst = 12 * Math.ceil(h.emi);
    const b = breakEvenOf(RESTAURANT_START)!;
    expect(b.left).toBeCloseTo(left, 9);
    expect(b.running).toBeCloseTo(4404000 / (left * 360), 9);
    expect(b.withLoan).toBeCloseTo((4404000 + inst) / (left * 360), 9);
    expect([b.running.toFixed(1), b.withLoan.toFixed(1)]).toEqual(['60.3', '72.1']);
    // The first year's 76.5 guests a day are above both; a settled year's 90 too.
    const g = guestLine(RESTAURANT_START);
    expect([g.first, g.settled]).toEqual([76.5, 90]);
  });

  it('where ₹100 of a settled year’s bills go: the parts add to 100', () => {
    const s = splitOf(RESTAURANT_START), h = byHand(60), sales = 11340000;
    expect(s.sales).toBe(sales);
    expect(s.staff).toBeCloseTo((2304000 * 100) / sales, 9);
    expect(s.rent).toBeCloseTo((1440000 * 100) / sales, 9);
    expect(s.power).toBeCloseTo(((540000 + 120000) * 100) / sales, 9);
    expect(s.loan).toBeCloseTo((12 * Math.ceil(h.emi) * 100) / sales, 9);
    expect(s.left).toBeCloseTo(100 - 35 - 7 - ((4404000 + 12 * Math.ceil(h.emi)) * 100) / sales, 9);
  });

  it('pays one person for each five seats, and a part-timer for the rest of a month', () => {
    expect([22, 60, 63].map((n) => [staffOf(n).full, staffOf(n).partPct])).toEqual([[4, 40], [12, 0], [12, 60]]);
  });
});

describe('the page', () => {
  it('reads a link back into the figures, and leaves out a figure past its range', () => {
    expect(restaurantChangeOf('?seats=100&bill=500&foodPct=99&turns=2')).toEqual({ seats: 100, bill: 500, turns: 2 });
    expect(restaurantChangeOf('?seats=55')).toEqual({});
    expect(queryOf({ ...RESTAURANT_START, seats: 100, bill: 500 })).toBe('seats=100&bill=500');
  });

  it('passes the industry contract, and its table has five bare seat counts under one head', () => {
    expect(industryProblems(RESTAURANT)).toEqual([]);
    expect(RESTAURANT.sizeHead).toBe('Seats');
    expect(RESTAURANT.scalePresets.map((p) => p.label)).toEqual(SEATS.map(String));
  });

  it('PMEGP reads a restaurant against the service ceiling of ₹20 lakh, and a bank’s term loan, not an agri one', () => {
    // By hand: every place in the table costs more than ₹20 lakh, so PMEGP fits none of them at these figures.
    expect(SEATS.every((n) => byHand(n).cost > 2000000)).toBe(true);
    const fit = (service: boolean) => schemeFit({ projectCost: 2500000, loan: 2200000, fixedCapital: 2200000, jobs: 10, service });
    expect([fit(true).pmegp, fit(false).pmegp]).toEqual([false, true]);
    expect(fit(true).text).toBe('A bank’s term loan');
    expect(seatRows(TODAY).find((r) => r.seats === 40)!.fit).toBe('A bank’s term loan');
  });
});
