/**
 * The sample papers on home (HOME2, H-1 point 4; site/src/home/samples.ts), read back as a PDF reader reads them
 * (scripts/read-doc.mjs): each marked "Sample" on every page, complete (never "Provisional"), and its key figures the
 * same case worked by hand outside the engine.
 * The DSCR: the home's case repaid in 96 EMIs (8 whole years, H-1 point 12), by closed form (model-worked): ₹12,00,000
 * at 1% a month, EMI 19,503.4097, the first in October 2026, so 2026-27 holds EMIs 1 to 6, each later year 12, and
 * 2034-35 the last 6. Balance after k EMIs B(k) = L(1+r)^k − EMI((1+r)^k − 1)/r; a year's interest is its EMIs less
 * B(start) − B(end); profit before tax 4,50,000 less that interest, tax 31.2% of it, cash available with the interest
 * added back. 2033-34 (EMIs 79 to 90): 3,18,102.10 ÷ 2,34,040.92 = 1.359173, the lowest; the average, total cash over
 * total debt service, 1.600236.
 * The project report: case R with Make it viable's sales, 91,21,000 since CONV2 (the current ratio's), 2026-27 the lowest at
 * 1.551716 (1.250336 before CONV2, at 17.3% above 70 lakh; tests/home-story.test.ts).
 * CMA data: case W, the limit by the turnover method for 2027-28, 25% of 310 lakh less 15.5 lakh, ₹62 lakh (the same).
 * The estimate: the flat with Basic bedrooms, its total the second computation's (engine/architect-check.ts).
 * The repayment schedule: its page's example, ₹25,00,000 at 10.5% a year (0.00875 a month), 6 months' holiday with the
 * interest paid (₹21,875 a month), then 78 EMIs by closed form: 25,00,000 × r × (1+r)^78 / ((1+r)^78 − 1) = 44,358.1022,
 * which a lender rounds up to the rupee, 44,359; the last one takes what is left, and the interest over the loan is what
 * is paid less the loan.
 * And the page each row shows is found by its heading, past the contents (site/src/home/pictures.ts).
 */
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { architectCheck } from '../engine/architect-check';
import { pdfOf } from '../site/src/doc/pdf';
import { inputOf } from '../site/src/estimate/plan-model';
import { pageWith } from '../site/src/home/pictures';
import { samples, SAMPLE_ESTIMATE_CASE } from '../site/src/home/samples';
import { pdfPages } from '../scripts/read-doc.mjs';

const MADE = new Date('2026-11-26T10:00:00+05:30');
const S = samples('2026-11-26');
const read = async (id: keyof typeof S): Promise<string[]> => pdfPages(pdfOf(S[id].doc, MADE));

/** The DSCR sample by closed form, year by year. */
function dscrByHand() {
  const L = 12_00_000, r = 0.01, n = 96, g = (1 + r) ** n, emi = (L * r * g) / (g - 1);
  const B = (k: number) => L * (1 + r) ** k - (emi * ((1 + r) ** k - 1)) / r;
  let at = 0, cash = 0, due = 0, tested = 0, lowest = { fy: '', dscr: Infinity };
  for (let k = 0; k < 9; k++) {
    const count = k === 0 || k === 8 ? 6 : 12, interest = count * emi - (B(at) - B(at + count));
    const pbt = 4_50_000 - interest, available = pbt - 0.312 * pbt + interest, service = count * emi;
    const fy = `${2026 + k}-${String(27 + k).padStart(2, '0')}`;
    if (available / service < lowest.dscr) lowest = { fy, dscr: available / service };
    cash += available; due += service; at += count;
    if (k === 7) tested = cash / due; // without 2034-35, the last part year (D-POL-25)
  }
  return { emi, lowest, average: cash / due, tested };
}

describe('the sample papers', () => {
  it.each(Object.keys(S) as (keyof typeof S)[])('%s: "Sample" on every page, and complete', async (id) => {
    const pages = await read(id);
    // The eligibility's paper is one page (its answer and how it is worked out); the others run longer.
    expect(pages.length).toBeGreaterThan(id === 'eligibility' ? 0 : 1);
    for (const p of pages) expect(p.split('\n')[0]).toMatch(/(^| )Sample$/);
    expect(pages.join('\n')).not.toMatch(/Provisional/i);
    // Home shows these pages as pictures (the stage's fan, HERO2): rule 21 holds there too, never the word "architect".
    expect(pages.join('\n')).not.toMatch(/architect/i);
  });

  it('the DSCR: each benchmark tested, as worked by hand', async () => {
    const h = dscrByHand();
    expect([h.emi.toFixed(4), h.lowest.fy, h.lowest.dscr.toFixed(6), h.average.toFixed(6)]).toEqual(['19503.4097', '2033-34', '1.359173', '1.600236']);
    // The cover first, then DSCR at a glance on page 2 (DESK-DSCR, D-DOC-47).
    const [cover, first] = await read('dscr');
    expect(cover).toContain('12% per year, repayable in 96 equated monthly instalments');
    expect(cover).toContain('₹12,00,000');
    expect(first).toContain('DSCR at a glance');
    expect(first).toContain('Term loan sought 12,00,000');
    expect(first).toContain(`year of lowest DSCR, without 2034-35; ${h.average.toFixed(2)} over\n${h.lowest.fy} all years`);
    expect(first).toContain(`All years counted ${h.lowest.dscr.toFixed(2)} ${h.average.toFixed(2)}`);
    // Both meet: said once beside the title (REP1), each tile its benchmark under it (PAPER3).
    expect(first).toContain('Benchmarks Each against the benchmark\n');
    expect(first).toContain(`${h.lowest.dscr.toFixed(2)} ≥ 1.25 ${h.tested.toFixed(2)} ≥ 1.50`);
  });

  it('the project report: the lowest DSCR in its first year, as worked by hand', async () => {
    // REV46: At a glance is the case first (the cost at its head), then the findings (the DSCRs), running onto the next page.
    // PAPER3: the section's number hangs in the margin, read back before its words; the glance runs over three pages.
    const pages = await read('report'), at = pages.findIndex((p) => p.includes('1 Project at a glance\n')), glance = pages.slice(at, at + 3).join('\n');
    // The project costs 34,74,876.71 at the sales before CONV2 (17.3% above 70 lakh) plus 30 days of the 9,10,000 more sales in its working
    // capital, 74,794.52: 35,49,671.23.
    expect((34_74_876.71 + (9_10_000 * 30) / 365).toFixed(2)).toBe('3549671.23');
    expect(glance).toMatch(/\n₹35,49,671 ₹25,00,000 /);
    // The DSCRs once, among the Key ratios, four tiles to a row (PAPER3, as the pre-design; UX-47.5 had a line each): the average 2.25, the lowest year 1.55, 2026-27. The
    // average by hand: each year's cash available at the sales before CONV2, 9,09,098.80, 10,07,731.68, 11,25,142.65, 12,62,762.93 and
    // 14,22,261.09 (the limit growing 10% a year with sales, CONV3), each plus 9,10,000 × 35% × 1.1^k × 68.8% = 2,19,128 ×
    // 1.1^k: 11,28,226.80, 12,48,772.48, 13,90,287.53, 15,54,422.30 and 17,43,086.39, 70,64,795.50 over the service
    // 31,35,416.67: 2.2532 (1.8265 before CONV2).
    // Each row of the grid reads back as its names, then each figure with its benchmark, then the years (PR-33).
    expect(glance).toMatch(/\nCurrent ratio TOL\/TNW Debt-equity Average DSCR\n1\.10 ≥ 1\.10 2\.09 ≤ 5\.00 1\.05 ≤ 4\.00 2\.25 ≥ 1\.50\n2026-27 2026-27 2026-27 over the loan\n/);
    expect(glance).toMatch(/\nMinimum DSCR Interest coverage Fixed-asset cover Security cover\n1\.55 ≥ 1\.25 3\.38 ≥ 1\.50 1\.39 ≥ 1\.20 1\.61 ≥ 1\.20\n/);
    // Interest cover (D-POL-57, after depreciation): PBIT 6,70,266.67 + 2,27,083.33 + 55,000 = 9,52,350 over the interest
    // 2,82,083.33 = 3.3761 (2.25 before CONV2).
    expect(((6_70_266.67 + 2_27_083.33 + 55_000) / 2_82_083.33).toFixed(2)).toBe('3.38');
    expect((11_28_226.80 / 7_27_083.33).toFixed(2)).toBe('1.55');
  });

  it('CMA data: the limit by the turnover method, as worked by hand', async () => {
    const lakh = 0.25 * 310 - Math.max(0.05 * 310, 108.3 - 102.95);
    expect(lakh).toBeCloseTo(62, 9);
    // The names take the whole width the figures leave (PR-35), so the limit's name and its year stand on one line.
    // The cover and the glance stand before Form I since DESK-CMA.
    expect((await read('cma')).find((p) => /^Form I\b/m.test(p) && p.includes('Assessed by the turnover method for')) ?? '').toContain(`Assessed by the turnover method for 2027-28 ${Math.round(lakh * 1e5).toLocaleString('en-IN')}\n`);
  });

  it('the eligibility: case R1\'s largest loan in tiers, as worked by hand', async () => {
    // tests/eligibility.test.ts: room ₹1,25,000 a month for months 1 to 180 (both incomes, ₹1,75,000 less ₹50,000 kept),
    // then ₹60,000 (₹1,00,000 less 40%); their value today at 8.5% (Python, each month's room discounted and summed)
    // 1,26,93,711.65 + 13,58,332.61 = 1,40,52,044.26, down to the thousand: 1,40,52,000, the first tier's EMI ₹1,25,000.
    // The cover carries the loan and the EMI since DESK-ELIG; what tiers add stands with the working, on page 3.
    const [first, , working] = await read('eligibility');
    expect(first).toContain('₹1,40,52,000');
    expect(first).toContain('₹1,25,000');
    expect(working).toMatch(/remaining surplus.*13,59,000/s);
  });

  it('the repayment schedule: the moratorium\'s interest and the EMI, as worked by hand', async () => {
    const L = 25_00_000, r = 0.105 / 12, g = (1 + r) ** 78, emi = (L * r * g) / (g - 1);
    expect([(L * r).toFixed(2), emi.toFixed(4), Math.ceil(emi)]).toEqual(['21875.00', '44358.1022', 44359]);
    const all = (await read('schedule')).join('\n');
    // Page 1 (UX-19.3): each run of instalments a row, the 78th settling the rupees.
    expect(all).toMatch(/^1 to 77 77 44,359$/m);
    expect(all).toMatch(/^78 1 44,255$/m);
    // The holiday named once over its months (REP1, say it once), then the instalments from month 7.
    expect(all).toMatch(/^Moratorium: no instalment\n1 25,00,000 21,875 0 21,875 25,00,000$/m);
    expect(all).toMatch(/^Instalments\n7 1 25,00,000 21,875 22,484 44,359 24,77,516$/m);
    // The interest over the loan from what is paid: the holiday's 6 × 21,875, then 77 × 44,359 + 44,255 less the loan.
    const interest = 6 * 21_875 + 77 * 44_359 + 44_255 - L;
    expect(all).toContain(`Total 78 25,00,000 ${interest.toLocaleString('en-IN')}`);
  });

  it('the estimate: its total the second computation\'s', async () => {
    const total = architectCheck(inputOf(SAMPLE_ESTIMATE_CASE)).total;
    const line = (await read('estimate'))[0].split('\n').find((l) => l.startsWith('Total estimated cost '))!;
    expect(Math.abs(Number(line.replace(/[^\d]/g, '')) - total)).toBeLessThanOrEqual(0.5);
  });

  it.each(Object.values(S).filter((s) => s.inside))('$id: its row\'s page holds its heading as a heading, not the contents line', async (s) => {
    const task = getDocument({ data: pdfOf(s.doc, MADE).slice(), verbosity: 0 });
    const pdf = await task.promise;
    try {
      const n = await pageWith(pdf, s.inside!.heading), pages = await read(s.id);
      expect(pages[n - 1]).toContain(s.inside!.heading);
      expect(pages[n - 1].split('\n').slice(0, 3).join(' ')).not.toMatch(/^.*Contents/);
    } finally { await task.destroy(); }
  });
});
