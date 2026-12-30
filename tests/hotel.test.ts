/**
 * SEO row 15: the hotel page's five sizes (10 to 60 rooms), owned and leased, worked a second way, apart from the engine:
 * the building, interiors, furnishing and kitchen by the room and the square foot, the term loan at the margin, the EMI in
 * closed form (as Excel's PMT), the interest until the first guest (four months leased; sixteen owned, the building's year
 * included), a month of the first year's sales as the margin for working capital, each year's room nights, sales, costs,
 * interest, depreciation and tax by the new-regime slabs, and the lowest DSCR; then the occupancy that pays the running
 * costs and the instalment, the season month by month and the cash its lean months need, PMEGP's two limits, the page's
 * address and its contract. Inputs are the starting figures typed from engine/data/businesses/hotel.json (`start`,
 * illustrative 2026, model-worked for Rahul to confirm).
 */
import { describe, expect, it } from 'vitest';
import { roomRows, hotelView, hotelChangeOf, queryOf, seasonOf, switchKind, type HotelView } from '../site/src/report/hotel-page';
import { HOTEL_START, breakEvenOf, fixedOf, hotelCase, hotelStart, leanBufferOf, monthsOf, nightOf, pmegpFitOf, roomNightsOf, staffOf, type HotelMonth, type Premises } from '../engine/hotel';
import { industryProblems } from '../engine/industries';
import { HOTEL } from '../engine/data/industries/hotel';
import { inr } from '../engine/util';

const TODAY = new Date(Date.UTC(2026, 10, 1)); // GUIDE_MONTH 2026-11: loan drawn December 2026
const rs = (n: number) => `₹${inr(Math.round(n))}`;
const ROOMS = [10, 15, 25, 40, 60];

// The starting figures, typed from hotel.json `start`.
const T = { occ: 65, adr: 3500, fb: 35, staffRoom: 12000, nights: 365, first: 0.85, rate: 10.5, margin: 25 };
const BUILD = { sqft: 375, building: 2400, interiors: 1000, furnishing: 125000, cooling: 50000, kitchenBase: 400000, kitchenRoom: 6000, generator: 500000, fire: 400000, office: 300000 };
const RUN = { roomPct: 18, foodPct: 45, powerNight: 300, staffMonth: 15000, commonPower: 3000, upkeep: 40000, licencesBase: 300000, licencesRoom: 4000, marketing: 500000, rent: 12000 };
const YEARS: Record<Premises, number> = { owned: 10, leased: 7 };
// Interest until the first guest: December 2026 to March 2027 leased (four months); owned, the building's twelve months too.
const BEFORE: Record<Premises, number> = { owned: 16, leased: 4 };

const pmt = (L: number, ratePct: number, n: number) => { const r = ratePct / 1200; return (L * r) / (1 - (1 + r) ** -n); };
/** Tax of an individual, new regime (s. 115BAC as amended by the Finance Act 2025): nil to ₹4 lakh, then 5% a ₹4 lakh step up
 * to 30% past ₹24 lakh; the rebate of s. 87A clears it to ₹12 lakh, with marginal relief just above; surcharge past ₹50 lakh
 * with its relief; cess 4%. */
function slabTax(income: number) {
  if (income <= 1200000) return 0;
  const steps = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]] as const;
  let tax = 0, low = 0;
  for (const [top, pct] of steps) { tax += (Math.max(0, Math.min(income, top) - low) * pct) / 100; low = top; }
  return Math.min(withSurcharge(income, tax), income - 1200000) * 1.04;
}
/** The tax before cess at an income: the slab tax, then 10% past ₹50 lakh, 15% past ₹1 crore and 25% past ₹2 crore (the new regime's highest), each relieved at its edge
 * so the tax past the edge never rises by more than the income does. */
function slabOnly(income: number) {
  const steps = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]] as const;
  let tax = 0, low = 0;
  for (const [top, pct] of steps) { tax += (Math.max(0, Math.min(income, top) - low) * pct) / 100; low = top; }
  return tax;
}
function withSurcharge(income: number, tax: number): number {
  const edges = [[20000000, 25], [10000000, 15], [5000000, 10]] as const;
  for (const [edge, pct] of edges) if (income > edge) return Math.min(tax * (1 + pct / 100), withSurcharge(edge, slabOnly(edge)) + (income - edge));
  return tax;
}

function byHand(n: number, kind: Premises) {
  const area = n * BUILD.sqft, years = YEARS[kind];
  // Building 10%; furniture 10% (the interiors, the beds and linen); machinery 15% (the air conditioners, the kitchen, the
  // generator, fire safety and pumps); other assets 15% (the front-office software and CCTV).
  const building = kind === 'owned' ? area * BUILD.building : 0;
  const furniture = area * BUILD.interiors + n * BUILD.furnishing;
  const machinery = n * BUILD.cooling + BUILD.kitchenBase + n * BUILD.kitchenRoom + BUILD.generator + BUILD.fire, other = BUILD.office;
  const capital = building + furniture + machinery + other, loan = capital * (1 - T.margin / 100), emi = pmt(loan, T.rate, years * 12);
  const idc = loan * (T.rate / 1200) * BEFORE[kind];
  // A room night: the tariff, the restaurant at 35% of it; out go 18% of the tariff, 45% of the food sales and ₹300 of power.
  const fb = (T.adr * T.fb) / 100, perNight = T.adr + fb, varNight = (T.adr * RUN.roomPct) / 100 + (fb * RUN.foodPct) / 100 + RUN.powerNight;
  const staff = n * T.staffRoom * 12, fixed = staff + n * RUN.commonPower * 12 + n * RUN.upkeep + RUN.licencesBase + n * RUN.licencesRoom + RUN.marketing + (kind === 'leased' ? n * RUN.rent * 12 : 0);
  const ys = Array.from({ length: years }, (_, k) => {
    const nights = (n * T.nights * T.occ) / 100 * (k === 0 ? T.first : 1), sales = nights * perNight, variable = nights * varNight;
    return { nights, sales, variable, pbdit: sales - variable - fixed };
  });
  const margin = (ys[0].sales * 30) / 365;
  let balance = loan;
  const interest = ys.map(() => { let i = 0; for (let m = 0; m < 12; m++) { const x = balance * (T.rate / 1200); i += x; balance -= emi - x; } return i; });
  // The interest until the first guest goes into the assets' cost, shared by their cost.
  const up = 1 + idc / capital;
  const dep = ys.map((_, k) => (building + furniture) * up * 0.9 ** k * 0.1 + (machinery + other) * up * 0.85 ** k * 0.15);
  const dscr = ys.map((y, k) => (y.pbdit - slabTax(y.pbdit - interest[k] - dep[k])) / (12 * emi));
  const cost = capital + idc + margin;
  return { area, building, furniture, machinery, other, capital, loan, emi, idc, margin, cost, own: cost - loan, fixed, perNight, varNight, ys, dscr, lowest: Math.min(...dscr) };
}
const amount = (s: string) => Number(s.replace(/[₹,]/g, ''));

describe('the five hotels, owned and leased, by hand', () => {
  const rows = roomRows(TODAY);
  it('the project cost of every size in both buildings, to the rupee', () => {
    expect(rows.map((r) => r.rooms)).toEqual(ROOMS);
    rows.forEach((r) => {
      expect(Math.abs(amount(r.ownedCost) - byHand(r.rooms, 'owned').cost)).toBeLessThanOrEqual(1);
      expect(Math.abs(amount(r.leasedCost) - byHand(r.rooms, 'leased').cost)).toBeLessThanOrEqual(1);
    });
  });

  it('the same lowest DSCR, tax and all, for every hotel in both buildings', () => {
    rows.forEach((r) => {
      expect([r.rooms, r.ownedLowest]).toEqual([r.rooms, byHand(r.rooms, 'owned').lowest.toFixed(2)]);
      expect([r.rooms, r.leasedLowest]).toEqual([r.rooms, byHand(r.rooms, 'leased').lowest.toFixed(2)]);
    });
  });

  it('25 rooms owned, worked through', () => {
    // 25 rooms × 375 sq ft = 9,375 sq ft. Building 9,375 × ₹2,400 = 2,25,00,000; interiors 9,375 × ₹1,000 = 93,75,000; beds
    // and linen 25 × ₹1,25,000 = 31,25,000; air conditioners 25 × ₹50,000 = 12,50,000; kitchen ₹4,00,000 + 25 × ₹6,000 =
    // 5,50,000; generator 5,00,000; fire safety 4,00,000; front office 3,00,000: 3,80,00,000. 75% lent, 2,85,00,000;
    // PMT(10.5%/12, 120, 2,85,00,000) = 3,84,565.
    const h = byHand(25, 'owned');
    expect([h.area, h.building, h.furniture, h.machinery, h.other, h.capital, h.loan]).toEqual([9375, 22500000, 12500000, 2700000, 300000, 38000000, 28500000]);
    expect(Math.round(h.emi)).toBe(384565);
    // Sixteen months of interest before the first guest: 2,85,00,000 × 10.5% ÷ 12 × 16 = 39,90,000. The first year sells
    // 85% of 25 × 365 × 65% = 5,041.5625 room nights at ₹4,725 (₹3,500 + ₹1,225 at the restaurant) = 2,38,21,382.81; a month
    // of it, × 30 ÷ 365 = 19,57,921.88. Cost 3,80,00,000 + 39,90,000 + 19,57,921.88 = 4,39,47,921.88.
    expect(h.idc).toBeCloseTo(3990000, 6);
    expect([h.ys[0].nights, h.perNight]).toEqual([5041.5625, 4725]);
    expect(h.cost).toBeCloseTo(43947921.88, 1);
    // Running costs: staff 25 × ₹12,000 × 12 = 36,00,000; lobby power 25 × ₹3,000 × 12 = 9,00,000; upkeep 25 × ₹40,000 =
    // 10,00,000; licences 3,00,000 + 25 × 4,000 = 4,00,000; marketing 5,00,000: 64,00,000 a year.
    expect(h.fixed).toBe(6400000);
    expect(fixedOf(HOTEL_START).total).toBe(6400000);
    const v = hotelView({ ...HOTEL_START }, TODAY) as HotelView;
    expect([v.ok, v.verdict, v.loan, v.emi]).toEqual([true, 'Meets all 8 bank benchmarks', rs(h.loan), rs(h.emi)]);
    expect(v.lowest?.dscr).toBe(h.lowest.toFixed(2));
  });

  it('25 rooms leased: the rent added, no building, seven years', () => {
    // Items 3,80,00,000 less the building's 2,25,00,000 = 1,55,00,000; 75% lent, 1,16,25,000; four months' interest
    // 1,16,25,000 × 10.5% ÷ 12 × 4 = 4,06,875; with the same month's sales, 1,78,64,796.88. Rent 25 × ₹12,000 × 12 = 36,00,000.
    const h = byHand(25, 'leased');
    expect([h.capital, h.loan]).toEqual([15500000, 11625000]);
    expect(h.idc).toBeCloseTo(406875, 6);
    expect(h.cost).toBeCloseTo(17864796.88, 1);
    expect(h.fixed).toBe(10000000);
    expect(fixedOf(hotelStart('leased')).rent).toBe(3600000);
    const v = hotelView(hotelStart('leased'), TODAY) as HotelView;
    expect([v.ok, v.loan, v.lowest?.dscr]).toEqual([true, rs(h.loan), h.lowest.toFixed(2)]);
  });

  it('a switch of building keeps the reader’s figures and takes that building’s years', () => {
    const s = switchKind({ ...HOTEL_START, rooms: 40, adr: 4200 }, 'leased');
    expect([s.kind, s.rooms, s.adr, s.years]).toEqual(['leased', 40, 4200, 7]);
  });
});

describe('the occupancy that pays the loan, month by month', () => {
  it('what a room night leaves, and the occupancy for the running costs and for the instalment too', () => {
    // A room night brings ₹4,725 and costs ₹630 + ₹551.25 + ₹300 = ₹1,481.25 to sell: it leaves ₹3,243.75. An average month
    // has 25 × 365 ÷ 12 = 760.42 room nights. Owned: running costs 64,00,000 ÷ 12 = 5,33,333.33 a month need
    // 5,33,333.33 ÷ (3,243.75 × 760.42) = 21.62% of them; with the instalment 3,84,565 too, 37.21%.
    const h = byHand(25, 'owned'), nights = (25 * 365) / 12, b = breakEvenOf(HOTEL_START)!;
    expect(nightOf(HOTEL_START).left).toBeCloseTo(3243.75, 9);
    expect(b.running).toBeCloseTo(((6400000 / 12) * 100) / (3243.75 * nights), 9);
    // The bank rounds the instalment up to the rupee: 3,84,564.74 is paid as 3,84,565.
    expect(b.withLoan).toBeCloseTo(((6400000 / 12 + Math.ceil(h.emi)) * 100) / (3243.75 * nights), 9);
    expect([b.running.toFixed(2), b.withLoan.toFixed(2)]).toEqual(['21.62', '37.21']);
  });

  it('the season: twelve months that add to the year, the leanest still above the line owned', () => {
    const ms = monthsOf(HOTEL_START);
    const season = [1.2, 1.15, 1.05, 0.95, 0.9, 0.8, 0.75, 0.75, 0.85, 1.05, 1.25, 1.3];
    // April first: the months' room nights add to the year's 5,931.25 (the season's twelve factors average 1).
    expect(ms.map((m) => m.month)).toEqual(['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar']);
    expect(ms.reduce((a, m) => a + m.nights, 0)).toBeCloseTo(5931.25, 6);
    expect(season.reduce((a, b) => a + b, 0)).toBeCloseTo(12, 9);
    // July, settled: 65% × 0.75 = 48.75% of 760.42 nights = 370.70, leaving 370.70 × 3,243.75 = 12,02,468.26, less the month’s
    // running costs and instalment (5,33,333.33 + 3,84,565) = 2,84,569.93 to spare.
    const h = byHand(25, 'owned'), jul = ms[3], julNights = ((25 * 365) / 12) * 0.4875;
    expect(jul.occupancyPct).toBeCloseTo(48.75, 9);
    expect(jul.cash).toBeCloseTo(julNights * 3243.75 - 6400000 / 12 - Math.ceil(h.emi), 6);
    expect(leanBufferOf(ms).need).toBe(0);
  });

  it('the cash for the lean months: the deepest run of months below the line, by hand', () => {
    // Leased, first year: rent lifts the month's costs, so July and August fall short and the run of the two is the need.
    const ms = monthsOf(hotelStart('leased'), 0.85), cash = ms.map((m) => m.cash);
    let worst = 0;
    for (let s = 0; s < 12; s++) for (let len = 1; len <= 12; len++) {
      let run = 0; for (let k = 0; k < len; k++) run += cash[(s + k) % 12];
      worst = Math.min(worst, run);
    }
    const lean = leanBufferOf(ms);
    expect(lean.need).toBeCloseTo(-worst, 6);
    expect([lean.from, lean.to, lean.short]).toEqual(['Jul', 'Aug', 2]);
    expect(lean.need).toBeCloseTo(-(cash[3] + cash[4]), 6);
    // A made-up year: three short months in a row, the middle one deepest; the run of all three is the need.
    const made = [5, 5, -3, -4, -2, 5, 5, 5, 5, 5, 5, 5].map((c, i) => ({ month: String(i), cash: c }) as HotelMonth);
    expect(leanBufferOf(made)).toEqual({ need: 9, from: '2', to: '4', short: 3 });
    // The chart reads the same months and the same need.
    const s = seasonOf(hotelStart('leased'), true);
    expect([s.need, s.short, s.peak.month, s.lean.month]).toEqual([lean.need, 2, 'Dec', 'Jul']);
  });

  it('pays one person for each ₹15,000 of the staff cost per month, the rest as a part-timer', () => {
    expect([10, 25, 60].map((n) => [staffOf({ rooms: n, staffRoom: 12000 }).full, staffOf({ rooms: n, staffRoom: 12000 }).partPct])).toEqual([[8, 0], [20, 0], [48, 0]]);
    expect([staffOf({ rooms: 15, staffRoom: 12500 }).full, staffOf({ rooms: 15, staffRoom: 12500 }).partPct]).toEqual([12, 50]);
    const r = roomNightsOf(HOTEL_START);
    expect([r.year, r.first, r.roomSales]).toEqual([5931.25, 5041.5625, 5931.25 * 3500]);
  });
});

describe('the page', () => {
  it('reads a link back into the figures, and leaves out a figure past its range', () => {
    expect(hotelChangeOf('?kind=leased&rooms=40&adr=4200&occupancyPct=99&fbPct=20')).toEqual({ kind: 'leased', rooms: 40, adr: 4200, fbPct: 20 });
    expect(hotelChangeOf('?rooms=33&kind=rented')).toEqual({});
    expect(queryOf({ ...HOTEL_START, rooms: 40, adr: 4200 })).toBe('rooms=40&adr=4200');
    expect(queryOf(hotelStart('leased'))).toBe('kind=leased');
  });

  it('passes the industry contract, and its table has five bare room counts under one head', () => {
    expect(industryProblems(HOTEL)).toEqual([]);
    expect(HOTEL.sizeHead).toBe('Rooms');
    expect(HOTEL.scalePresets.map((p) => p.label)).toEqual(ROOMS.map(String));
    expect(HOTEL.kinds!.map((k) => k.label)).toEqual(['Owned building', 'Leased / rented']);
  });

  it('PMEGP: even the 10-room hotel, leased, passes both limits for a service unit; every row is a bank’s term loan', () => {
    // Leased, 10 rooms: interiors 3,750 × ₹1,000 = 37,50,000; beds 12,50,000; air conditioners 5,00,000; kitchen 4,60,000;
    // generator, fire safety, front office 12,00,000: 71,60,000. Its staff ₹1,20,000 a month pays 8 people: 8,95,000 a job,
    // above ₹3 lakh in the plains and ₹4.5 lakh in the hills, and the cost above the ₹20 lakh ceiling.
    const h = byHand(10, 'leased'), p = pmegpFitOf({ ...hotelStart('leased'), rooms: 10 });
    expect([h.capital, p.cost, p.jobs, p.perJob]).toEqual([7160000, 7160000, 8, 895000]);
    expect([p.ceiling, p.plains, p.hills]).toEqual([2000000, 300000, 450000]);
    expect([p.withinCeiling, p.withinPlains, p.withinHills]).toEqual([false, false, false]);
    expect(roomRows(TODAY).every((r) => r.fit === 'A bank’s term loan')).toBe(true);
  });
});

describe('a hotel with no restaurant (SAY-ALL)', () => {
  it('is worked out: the slider goes to 0%, and a second product priced at nil stopped the whole report', () => {
    const v = { ...hotelStart('owned'), fbPct: 0 }, c = hotelCase(v), full = c.years[1];
    expect(c.walk.also).toBeUndefined();
    expect(full.lines.variable.map((x) => x.line)).not.toContain('Food, drinks and gas for the restaurant');
    // The room sales alone: rooms × 365 nights × the occupancy × the tariff.
    expect(full.sales).toBeCloseTo((v.rooms * 365 * v.occupancyPct * v.adr) / 100, 2);
    expect(hotelView(v, new Date(2026, 11, 30))).not.toHaveProperty('reason');
  });
});
