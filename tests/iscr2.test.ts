/**
 * ISCR2 (Rahul, 14-12-2026: "Add the ISCR to fscr page also"; D-POL-75): the interest service cover beside the DSCR in the
 * project report and the CMA, from the one `iscr` in engine/lender.ts (the report) and the CMA's own year (no schedule).
 * Each figure is worked again here from the statements' own lines, by another route than the engine's add-backs:
 *  - the report: cash before interest = PBDIT − the guarantee fee − tax − drawings (the engine adds the interest, the
 *    depreciation and the preliminary expenses back to the profit after tax); interest = term-loan + working-capital;
 *    the average total over total; the lowest from the first full year of sales (FIND2, D-POL-58).
 *  - the CMA (CASE_K, model-worked, in lakh): cash before interest = PBDIT + other income − tax − drawings; interest =
 *    working-capital + term-loan, typed. Year 1 by hand: (40 + 2 − 7 − 12) ÷ (5 + 3) = 23 ÷ 8 = 2.875.
 */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { docText, type Doc } from '../site/src/doc/doc';
import { voiceOf } from '../site/src/doc/voice';
import { pageDoc, reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { inputOf, preview } from '../site/src/report/model';
import { cmaDoc } from '../site/src/cma/document';
import { emptyState, exampleState, preview as cmaPreview } from '../site/src/cma/model';
import { projectReport, type Report } from '../engine/report';
import { lenderReadings } from '../engine/what-if';
import type { Iscr } from '../engine/lender';
import { cma, type Cma } from '../engine/cma';
import { usualWorld, inputsOf } from '../engine/prove/world';
import { CASE_R } from './report.test';
import { CASE_K } from './cma.test';

const L = 100000, TODAY = '2026-10-15';
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-6 * Math.max(1, Math.abs(b)));

/** The report's ISCR, year by year, worked again from its own lines (another route than the engine's add-backs). */
function again(r: Report, x: Iscr) {
  const by = new Map(r.years.map((y) => [y.fy, y]));
  const rows = x.years.map(({ fy }) => {
    const y = by.get(fy)!;
    const cash = y.pbdit - y.guaranteeFee - y.tax - y.flow.drawings, interest = y.tlInterest + y.wcInterest;
    return { fy, cash, interest, iscr: cash / interest };
  });
  const cash = rows.reduce((s, y) => s + y.cash, 0), interest = rows.reduce((s, y) => s + y.interest, 0);
  const judged = rows.filter((y) => y.fy !== r.partFirst?.fy), low = judged.reduce((a, b) => (b.iscr < a.iscr ? b : a));
  return { rows, average: cash / interest, low };
}

describe('the project report: the ISCR beside the DSCR, worked twice (CASE_R)', () => {
  const r = projectReport(CASE_R) as Report, x = lenderReadings(r, 'fresh').iscr as Iscr;

  test('each year, the average and the lowest agree with the second route', () => {
    expect(r.partFirst).toBeUndefined();
    const a = again(r, x);
    expect(x.years.map((y) => y.fy)).toEqual(['2026-27', '2027-28', '2028-29', '2029-30', '2030-31']);
    a.rows.forEach((y, i) => { close(x.years[i].cash, y.cash); close(x.years[i].interest, y.interest); close(x.years[i].iscr, y.iscr); });
    close(x.average, a.average);
    expect(x.minimum.fy).toBe(a.low.fy);
    close(x.minimum.iscr, a.low.iscr);
  });

  test('the first year by hand: (24,00,000 − 5,23,510) ÷ (2,27,083.33 + 55,000) = 6.65', () => {
    // PBDIT ₹24,00,000 and tax ₹5,23,510 from the report's year; interest the term loan's ₹2,27,083.33 and the limit's ₹55,000.
    close(x.years[0].cash, 2400000 - 523510);
    close(x.years[0].interest, 227083.3333333333 + 55000);
    expect(x.years[0].iscr.toFixed(2)).toBe('6.65');
  });
});

describe('a part first year of sales: shown and in the average, setting no lowest (FIND2, D-POL-58)', () => {
  const w = usualWorld(1);
  Object.assign(w.facts, { monthsToStart: 7, holiday: 0 });
  const r = projectReport(inputsOf(w).report) as Report, x = lenderReadings(r, 'fresh').iscr as Iscr;

  test('the part year is in the years and the average, never the lowest', () => {
    expect(r.partFirst?.fy).toBe('2026-27');
    expect(x.years[0].fy).toBe('2026-27');
    const a = again(r, x);
    close(x.average, a.average);
    expect(x.minimum.fy).not.toBe('2026-27');
    expect(x.minimum.fy).toBe(a.low.fy);
    close(x.minimum.iscr, a.low.iscr);
  });
});

describe('the CMA: the ISCR each year beside the DSCR, worked from the books (CASE_K)', () => {
  const c = cma(CASE_K) as Cma;
  test('each year by hand, in lakh: (PBDIT + other income − tax − drawings) ÷ (working-capital + term-loan interest)', () => {
    // CASE_K's typed years: PBDIT 40, 48, 54, 62, 74; other income 2, 2, 3, 3, 3; tax 7, 8.8, 10.1, 11.8, 14;
    // drawings 12, 15, 18, 22, 26; working-capital interest 5, 6, 7, 8, 9; term-loan interest 3, 3, 2.5, 2, 3.
    const hand = [23 / 8, 26.2 / 9, 28.9 / 9.5, 31.2 / 10, 37 / 12];
    expect(c.years.map((y) => y.pbdit / L)).toEqual([40, 48, 54, 62, 74]);
    c.years.forEach((y, i) => close(y.iscr as number, hand[i]));
    expect(c.years.map((y) => (y.iscr as number).toFixed(2))).toEqual(['2.88', '2.91', '3.04', '3.12', '3.08']);
  });
  test('no interest at all: no ISCR, never a 0 or a divide by zero', () => {
    const none = Object.fromEntries(Object.entries(CASE_K.figures).map(([k, f]) => [k, { ...f, wcInterest: 0, tlInterest: 0 }]));
    const z = cma({ ...CASE_K, figures: none as typeof CASE_K.figures });
    if ('years' in z) z.years.forEach((y) => expect(y.iscr).toBeUndefined());
  });
});

describe('on the page, At a glance and the papers: the engine\'s figures, in words, nowhere worked again (the worked example)', () => {
  // The report's worked example (tests/report-paper.test.ts `byHand`), its first year 2027-28 by hand: cash available
  // 10,52,744.03 (PAT + depreciation + term-loan interest), working-capital interest 48,821.92 (the limit at 75% of the
  // requirement, 4,88,219.18, D-POL-86), term-loan interest 1,66,853.55; cash before interest 10,52,744.03 + 48,821.92 =
  // 11,01,565.95; interest 1,66,853.55 + 48,821.92 = 2,15,675.47; ISCR 11,01,565.95 ÷ 2,15,675.47 = 5.11.
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });
  const made = () => { const s = reportExample(), p = preview(s); return { s, p, r: projectReport(inputOf(s)) as Report }; };

  test('the page\'s reading: the first year by hand, the average and the lowest by the second route', () => {
    const { p, r } = made(), ic = p.readings!.iscr!;
    expect(ic.years[0]).toMatchObject({ fy: '2027-28', iscr: '5.11' });
    close(ic.n.years[0].cash, 1052744.03 + 48821.92); close(ic.n.years[0].interest, 166853.55 + 48821.92);
    const a = again(r, ic.n);
    close(ic.n.average, a.average);
    expect(ic.lowest).toBe(a.low.iscr.toFixed(2)); expect(ic.lowestYear).toBe(a.low.fy);
  });

  test('the page\'s paper prints it beside the DSCR in section 6; the download gives the figure at a glance and the years in the annex', () => {
    const { s, p } = made(), ic = p.readings!.iscr!;
    const page = docText(pageDoc(s, p, TODAY)!);
    expect(page).toContain(`${ic.label}, year by year`);
    expect(page).toContain(`Average ${ic.average}; lowest ${ic.lowest}, in ${ic.lowestYear}.`);
    const doc = reportDoc(s, p, TODAY)!, part = (name: string) => docText({ ...doc, parts: doc.parts.filter((x) => x.section?.startsWith(name)) });
    // Rahul, 22-12-2026: At a glance's figures, then the financial summary's ratios, the ISCR among them.
    const glance = part('Project at a glance') + part('Financial summary');
    // The paper's name for it (Voice 2), the minimum and its year, the average; no reassurance beside it.
    expect(voiceOf(ic.label)).toBe('Interest service coverage ratio (ISCR)');
    expect(glance).toContain(`Interest service coverage ratio (ISCR): ${ic.lowest} minimum, in ${ic.lowestYear}; average ${ic.average}`);
    expect(glance).not.toMatch(/no pass or fail|year by year/);
    // The years in the debt service annexure, under the interest service coverage.
    expect(part('Annexure D · Debt service coverage computation')).toContain('Interest service coverage');
    expect(part('Annexure D · Debt service coverage computation')).toMatch(/ISCR \(A ÷ B\) \| 5\.11 \|/);
  });

  test('the CMA: a row of its ratios, and once under them what it counts, as a figure alone', () => {
    const s = { ...exampleState(emptyState(2026)), doc: { name: 'K Steel Furniture Pvt Ltd', preparedBy: '' } }, d = cmaDoc(s, cmaPreview(s), '2026-10-11') as Doc, text = docText(d);
    expect(text).toMatch(/Interest service coverage ratio \(ISCR\): cash before interest ÷ interest \| 2\.88 \| 2\.91 \| 3\.04 \| 3\.12 \| 3\.08/);
    expect(text).not.toMatch(/no pass or fail/);
    expect(text).toContain('Interest coverage: profit before interest and tax ÷ interest');
  });
});
