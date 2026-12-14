/**
 * The DSCR's example library (UX-8.5), each running case worked a second time by hand (rule 15), apart from the engine:
 * the EMI by its closed form; each loan's balance stepped month by month, its interest and principal summed into April to
 * March years; profit before interest, depreciation and tax = the audited year's profit before tax + depreciation + all
 * its interest, grown by the case's rate from the first year ahead, the other (working-capital) interest growing with it,
 * depreciation held; tax at the borrower's own rate on profit after all interest and depreciation; cash available = profit
 * after tax + depreciation + term-loan interest; debt service = term-loan interest + principal, the new loan's and the
 * running ones'. Only the years the new loan repays principal count (D-POL-30); the average is all cash over all service.
 * A running loan's first EMI falls in the month it was taken (the engine's terms; its FY 2025-26 figures are the books').
 *
 * Worked figures, the new loan drawn and first paid in November 2026:
 * - machine, Kiran Precision Works (proprietor, new regime slabs + 4% cess): base 20,05,962 growing 8%; machine loan of
 *   2024 ₹10 lakh at 10%/48 (EMI 25,362.58; FY 2025-26 interest 67,962, principal 2,36,389, closes March 2028); new
 *   ₹24 lakh at 9.5%/72 (EMI 43,859.26). Average 4.44, lowest 2.54 in 2027-28, the last year of the running loan.
 * - office, Nirmala Clinics Private Limited (company, 22% × 1.10 × 1.04 = 25.168%): base 48,00,000 growing 6%; new
 *   ₹1.2 crore at 9%/120 (EMI 1,52,010.93). Average 3.30, lowest 2.44 in 2027-28, the first full year.
 * - firm, Sharma Brothers (30% + 4% cess = 31.2%): base 22,30,533 growing 5%, cash credit interest 2,20,000 growing with
 *   it; van loan of October 2024 ₹8 lakh at 9%/60 (EMI 16,606.68; FY 2025-26 interest 60,533, principal 1,38,747);
 *   new ₹30 lakh at 10.5%/84 (EMI 50,582.02). Average 2.96, lowest 2.07 in 2027-28.
 * - llp, Tarang Consulting LLP (taxed as a firm, 31.2%): base 25,20,000 growing 10%; new ₹20 lakh at 11% over 60 months,
 *   the first 6 a holiday with interest paid (₹18,333.33 a month), then 54 EMIs of 47,122.97 from May 2027. 2026-27 has
 *   no instalment, so it is not counted. Average 5.14, lowest 4.10 in 2027-28.
 * - press, Meher Print House (a firm, 31.2%), made to fall short (WS2): base 13,50,000 growing 5%; no loans running; new
 *   ₹40 lakh at 11%/60 (EMI 86,969.69, 10,43,636 a full year). 2027-28 by hand: before interest, depreciation and tax
 *   13,50,000 × 1.05² = 14,88,375; interest 3,78,974; profit 14,88,375 − 1,50,000 − 3,78,974 = 9,59,401; tax 2,99,333;
 *   cash 6,60,068 + 1,50,000 + 3,78,974 = 11,89,042; 11,89,042 ÷ 10,43,636 = 1.14. Average 1.40, lowest 1.14 in 2027-28;
 *   1.14, 1.17, 1.19 and 1.22 in its four full years, each under the common 1.25.
 * The first four clear the common 1.50 average and 1.25 lowest; Meher misses both. The lowest year is where the most is repaid.
 */
import { describe, expect, it } from 'vitest';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { previewOf, unanswered, walkOf, AUDITED_WALK } from '../site/src/dscr/worked';
import { allNeeds, statementDoc } from '../site/src/dscr/document';
import { ruledOut } from '../site/src/dscr/choices';
import { byHand, COMPANY, FIRM, personTax, schedule, type Hand } from './hand-dscr';

const MONTH = '2026-11', TODAY = '2026-12-04';

const HAND: Record<string, Hand> = {
  machine: { pbt: 1650000, depreciation: 240000, interestTL: 67962, other: 48000, g: 0.08, tax: personTax,
    running: [schedule(1000000, 10, 2024, 4, 48)], loan: schedule(2400000, 9.5, 2026, 11, 72) },
  office: { pbt: 4200000, depreciation: 600000, interestTL: 0, other: 0, g: 0.06, tax: COMPANY,
    running: [], loan: schedule(12000000, 9, 2026, 11, 120) },
  firm: { pbt: 1800000, depreciation: 150000, interestTL: 60533, other: 220000, g: 0.05, tax: FIRM,
    running: [schedule(800000, 9, 2024, 10, 60)], loan: schedule(3000000, 10.5, 2026, 11, 84) },
  llp: { pbt: 2400000, depreciation: 120000, interestTL: 0, other: 0, g: 0.10, tax: FIRM,
    running: [], loan: schedule(2000000, 11, 2026, 11, 60, 6) },
  press: { pbt: 1200000, depreciation: 150000, interestTL: 0, other: 0, g: 0.05, tax: FIRM,
    running: [], loan: schedule(4000000, 11, 2026, 11, 60) },
};
const HEADLINE: Record<string, [string, string, string]> = {
  machine: ['4.44', '2.54', '2027-28'], office: ['3.30', '2.44', '2027-28'], firm: ['2.96', '2.07', '2027-28'], llp: ['5.14', '4.10', '2027-28'],
  press: ['1.40', '1.14', '2027-28'],
};

describe('the hand route itself', () => {
  it('the EMIs by their closed form, and each loan repaid to nothing', () => {
    expect(HAND.machine.running[0].emi).toBeCloseTo(25362.58, 2);
    expect(HAND.machine.loan.emi).toBeCloseTo(43859.26, 2);
    expect(HAND.office.loan.emi).toBeCloseTo(152010.93, 2);
    expect(HAND.firm.running[0].emi).toBeCloseTo(16606.68, 2);
    expect(HAND.firm.loan.emi).toBeCloseTo(50582.02, 2);
    expect(HAND.llp.loan.emi).toBeCloseTo(47122.97, 2);
    expect(HAND.press.loan.emi).toBeCloseTo(86969.69, 2);
    for (const h of Object.values(HAND)) for (const l of [h.loan, ...h.running]) expect(Math.abs(l.bal)).toBeLessThan(0.01);
  });
  it('the books of FY 2025-26 hold the running loans as their own schedules do', () => {
    const m = HAND.machine.running[0].fy.get('2025-26')!, f = HAND.firm.running[0].fy.get('2025-26')!;
    expect([Math.round(m.i), Math.round(m.p)]).toEqual([67962, 236389]);
    expect([Math.round(f.i), Math.round(f.p)]).toEqual([60533, 138747]);
    expect(personTax(1650000)).toBeCloseTo(135200, 6); // the proprietor's own tax for 2025-26, as typed
    expect(FIRM(1800000)).toBeCloseTo(561600, 6);
    expect(COMPANY(4200000)).toBeCloseTo(1057056, 6);
    expect(FIRM(2400000)).toBeCloseTo(748800, 6);
    expect(FIRM(1200000)).toBeCloseTo(374400, 6);
  });
});

describe('the library', () => {
  it('opens with Asha Traders, then the running cases, the last one that falls short, each in a group', () => {
    expect(DSCR_EXAMPLES.map((e) => e.case.id)).toEqual(['asha', 'machine', 'office', 'firm', 'llp', 'press']);
    for (const e of DSCR_EXAMPLES) expect(e.case.group, e.case.id).toBeTruthy();
    expect(new Set(DSCR_EXAMPLES.map((e) => e.case.id)).size).toBe(DSCR_EXAMPLES.length);
  });
  it('says no "architect", no PAN or GSTIN', () => {
    const all = JSON.stringify(DSCR_EXAMPLES.map((e) => [e.case, e.make(MONTH)]));
    expect(all).not.toMatch(/architect/i);
    expect(all).not.toMatch(/\b[A-Z]{5}\d{4}[A-Z]\b/); // a PAN's shape
    expect(all).not.toMatch(/\b\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z\d]{2}\b/); // a GSTIN's shape
  });
});

for (const e of DSCR_EXAMPLES.filter((x) => x.case.id !== 'asha')) {
  const id = e.case.id ?? '', c = e.make(MONTH), p = previewOf(c.s);
  describe(`${e.case.name} (${id})`, () => {
    it('loads whole: every question on its walk answered, nothing the paper needs, nothing ruled out filled', () => {
      expect(walkOf(c.s)).toEqual(AUDITED_WALK);
      expect(unanswered(c)).toEqual([]);
      expect(allNeeds(c.s, p)).toEqual([]);
      expect(c.s.doc?.lender).toBe('Any bank');
      expect(c.s.doc?.borrower).toBeTruthy();
      const out = ruledOut(c.s);
      if (out.has('past')) expect(c.s.past).toBeUndefined();
      if (out.has('sizing')) expect(c.s.sizing).toBeUndefined();
      if (out.has('check:audited')) expect(Object.values(c.s.lender?.audited ?? {}).filter(Boolean)).toEqual([]);
      if (out.has('wc:books')) expect(c.s.lender?.books).toBeUndefined();
    });
    it('has a hint for every question on its walk', () => {
      for (const f of walkOf(c.s)) expect((e.case.hints as Record<string, string>)[f], f).toBeTruthy();
      expect(e.case.line).toBeTruthy();
    });
    it('the engine’s year by year and headline agree with the hand route', () => {
      const h = byHand(HAND[id]), st = p.statement!;
      const a = st.lines.find((l) => l.id === 'available')!, b = st.lines.find((l) => l.id === 'service')!;
      expect(st.years).toEqual(h.rows.map((r) => r.fy));
      expect(st.counted).toEqual(h.rows.map((r) => r.counted));
      h.rows.forEach((r, y) => {
        expect(Math.abs(a.n![y]! - r.cash), `${r.fy} cash`).toBeLessThan(2);
        expect(Math.abs(b.n![y]! - r.service), `${r.fy} service`).toBeLessThan(2);
      });
      expect([h.average, h.lowest, h.lowestYear]).toEqual(HEADLINE[id]);
      expect([p.average, p.lowest, p.lowestYear]).toEqual(HEADLINE[id]);
    });
    it('makes a paper with no undefined or NaN in it', () => {
      const doc = statementDoc(c.s, p, TODAY);
      expect(doc).toBeTruthy();
      expect(JSON.stringify(doc)).not.toMatch(/undefined|NaN/);
    });
  });
}
