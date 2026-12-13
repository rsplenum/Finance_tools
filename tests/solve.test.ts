/**
 * Fix it for me (FIX1, D-UX-346, D-UX-351): whole plans that meet every level. The cases are fictional and model-worked
 * (tests/fixtures/solve-part-year.json: "Sample Metals"); every plan is re-read here by a fresh run of the report, the
 * binding figures by hand in closed form, never taken from the solver's own word.
 */
import { describe, expect, it } from 'vitest';
import FX from './fixtures/solve-part-year.json';
import { diagnose, LEVELS, termMonths } from '../engine/ratios';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { MOVE_IDS, SOLVE, solve, type Move, type Solution, type Solved } from '../engine/solve';
import { CASE_R } from './report.test';

const S = FX.input as ReportInput;
/** The same unit with fuller margins. Under D-UX-350 only its part first year's interest cover missed; since D-POL-47 that
 * year is shown and never judged, and H meets every level. */
const H: ReportInput = { ...S, variablePct: 60, fixedCosts: 2400000, utilisationPct: [55, 65, 75] };
/** H with a slow first full year (42% use) and the loan repaid over eleven years, 132 instalments: the case the plans
 * below were moved to when H began to meet (D-POL-47). Only interest cover misses, now in 2027-28, the first full year,
 * where the thin year's profit meets a full year's interest on a loan that falls slowly. */
const G: ReportInput = { ...H, utilisationPct: [55, 42, 75], loan: { ...H.loan, instalments: 132 } };
const solved = (x: ReportInput, o?: Parameters<typeof solve>[1]) => solve(x, o) as Solved;
const fresh = (x: ReportInput) => { const r = projectReport(x) as Report; return { r, d: diagnose(r, x, 'fresh') }; };
const works = (x: ReportInput) => { const { r, d } = fresh(x); return !d.misses.length && !r.cashShort; };
const by = (s: Solved, id: string) => s.plans.find((p) => p.id === id) as Solution;
const moves = (p: Solution) => p.moves.map((m) => [m.id, m.from, m.to]);

/** A plan's inputs written here from its moves, apart from the solver, with move `one` a unit of its box back toward the
 * typed figure: ₹1,000, a month, an instalment, 0.1 of a point of use in every year under the most, 0.1% of the
 * typed price (written up to the paisa), 0.1 of a point of growth. */
function written(x: ReportInput, ms: Move[], one?: Move): ReportInput {
  const y: ReportInput = { ...x, loan: { ...x.loan } }, most = LEVELS.capacity.mostUsePct, r1 = (v: number) => Math.round(v * 10) / 10;
  for (const m of ms) {
    const dir = Math.sign(m.to - m.from), b = m === one ? 1 : 0;
    if (m.id === 'loan') y.loan.amount = m.to - dir * 1000 * b;
    if (m.id === 'cash') y.cashAtStart = m.to - dir * 1000 * b;
    if (m.id === 'wc') y.wcLimit = m.to - dir * 1000 * b;
    if (m.id === 'moratorium') y.loan.moratoriumMonths = m.to - dir * b;
    if (m.id === 'instalments') y.loan.instalments = m.to - dir * b;
    if (m.id === 'use') y.utilisationPct = (x.utilisationPct as number[]).map((u) => (u >= most ? u : Math.min(most, r1(u + (m.to - m.from) - b / 10))));
    if (m.id === 'price') { const k = Math.round((m.to / m.from - 1) * 1000) - b; y.price = k ? Math.ceil((x.price as number) * (1 + k / 1000) * 100 - 1e-6) / 100 : x.price; }
    if (m.id === 'priceGrowth') y.priceGrowthPct = r1(m.to - b / 10);
    if (m.id === 'sales') { const k = Math.round((m.to / m.from - 1) * 1000) - b; y.sales = k ? Math.ceil((m.from * (1 + k / 1000)) / 1000 - 1e-9) * 1000 : m.from; }
  }
  return y;
}

/** Sample Metals' first two years by hand, apart from the engine (D-POL-47), for a holiday of six months or more. Sales at
 * full use are 1,20,000 × ₹250 = 3,00,00,000 a year, the price flat. The loan L at 11% is drawn in June 2026 (month 0);
 * sales start seven months on, in January 2027, so 2026-27 holds three months of sales (months 7 to 9) and 2027-28 is the
 * first full year (months 10 to 21). After a holiday of m months, instalment j of n (equal principal, L ÷ n) falls at the
 * end of month m + j − 1, so month k carries interest at 11/12% on L less min(n, max(0, k − m)) instalments.
 * - Interest before the first sale, months 0 to 6, no instalment yet: 7 × L × 11/1200 (4,81,250 at 75,00,000). It goes
 *   to the cost of the assets that wear out, shared by each one's cost (s.36(1)(iii) proviso): f = 1 + that ÷
 *   95,00,000 (building 30,00,000, machinery 60,00,000, furniture 5,00,000; the preliminary 2,00,000 is not one).
 * - Books depreciation: 2026-27, three months of the year's 12,50,000 (10% of 30 L, 15% of 60 L, 10% of 5 L), 3,12,500 f
 *   (3,28,330.59 at 75 L); 2027-28 on what is left: 30 L × 0.975 × 10% + 60 L × 0.9625 × 15% + 5 L × 0.975 × 10% =
 *   12,07,500 f (12,68,669.41 at 75 L). The preliminary 2,00,000 is written off over five years, 40,000 a year.
 * - Fixed costs F a year, a quarter in 2026-27, F × 1.05 in 2027-28; variable costs v% of sales. The limit W at 11.5%:
 *   a quarter of the year's interest in 2026-27 (57,500 at 20 L), the whole in 2027-28 (2,30,000), grown with the debtors
 *   it funds (CONV3, D-POL-72): × u2 ÷ u1 when 2027-28 uses more, never below the limit asked.
 * - Cash at the end of 2026-27: profit, plus depreciation and the write-off, less the instalments paid, plus the cash
 *   kept at the start, plus the limit not needed: stock (30 days of variable costs) and creditors (30 days of them) cancel,
 *   so the need is 45 days of debtors at the year's run of sales, 3,00,00,000 × u1%. Taken with no tax: the plans that
 *   read it make a loss in 2026-27 (`loss1` below).
 * - Current ratio = (stock + debtors + cash) ÷ (W + creditors); DSCR = (profit + depreciation + write-off + term-loan
 *   interest) ÷ (term-loan interest + instalments); interest cover = profit before interest ÷ (term-loan + limit interest). */
function metals(o: { loan: number; holiday?: number; n?: number; use: [number, number]; v: number; fixed: number; limit?: number; kept?: number }) {
  const { loan: L, holiday: m = 6, n = 72, use: [u1, u2], v, fixed: F, limit: W = 2000000, kept = 0 } = o;
  const i = 0.11 / 12, margin = 1 - v / 100, paid = (k: number) => Math.min(n, Math.max(0, k - m));
  const f = 1 + (7 * L * i) / 9500000, interest = (ks: number[]) => ks.reduce((t, k) => t + L * i * (1 - paid(k) / n), 0);
  const tl1 = interest([7, 8, 9]), principal1 = (L / n) * paid(10), wc1 = (W * 0.115) / 4, dep1 = 312500 * f;
  const pbit1 = ((30000000 * u1) / 100 / 4) * margin - F / 4 - dep1 - 40000, pbt1 = pbit1 - tl1 - wc1;
  const run = (30000000 * u1) / 100, debtors = (run * 45) / 365, stock = (run * (v / 100) * 30) / 365;
  const cash1 = pbt1 + dep1 + 40000 - principal1 + kept + Math.max(0, W - debtors);
  const tl2 = interest(Array.from({ length: 12 }, (_, k) => 10 + k)), pbit2 = 30000000 * (u2 / 100) * margin - F * 1.05 - 1207500 * f - 40000;
  return {
    loss1: pbt1 < 0, ic1: pbit1 / (tl1 + wc1), ic2: pbit2 / (tl2 + W * 0.115 * Math.max(1, u2 / u1)),
    cr1: (stock + debtors + cash1) / (W + stock), dscr1: (pbt1 + dep1 + 40000 + tl1) / (tl1 + principal1),
  };
}
const fix5 = (v: number) => v.toFixed(5);
const icCheck = (x: ReportInput) => fresh(x).d.checks.find((c) => c.id === 'interestCover');

describe('The part first year on Sample Metals with fuller margins (case H)', () => {
  const s = solved(H);
  it('meets every level: the part year is shown on its own three months and never judged (D-POL-47), so it needs no plan', () => {
    // Under D-UX-350 H missed interest cover alone, 1.1191, read in its part year with half a year's depreciation and the
    // seven months' interest written off with the preliminary expenses. Now that interest sits in the assets, the part year
    // reads 41,25,000 of sales × 40% = 16,50,000 less 6,00,000 fixed, 3,28,330.59 depreciation and 40,000 written off =
    // 6,81,669.41 over 2,00,520.83 + 57,500: 2.6419, shown. The level is judged from 2027-28: 1,95,00,000 × 40% =
    // 78,00,000 less 25,20,000, 12,68,669.41 and 40,000 = 39,71,330.59 over 7,16,145.83 + 2,30,000 × 65 ÷ 55 (the limit
    // grows with the debtors it funds, CONV3) = 9,87,964.01: 4.0197 (4.1974 with the limit flat).
    const h = metals({ loan: 7500000, use: [55, 65], v: 60, fixed: 2400000 });
    expect([h.ic1.toFixed(4), h.ic2.toFixed(4)]).toEqual(['2.6419', '4.0197']);
    expect(s.base.diagnosis.misses).toEqual([]);
    expect(s.base.report.cashShort).toBeUndefined();
    const ic = s.base.diagnosis.checks.find((c) => c.id === 'interestCover');
    expect([ic?.fy, ic?.meets, ic?.partFirst?.fy, ic?.partFirst?.months]).toEqual(['2027-28', true, '2026-27', 3]);
    expect(ic?.worst).toBeCloseTo(h.ic2, 9);
    expect(ic?.partFirst?.value).toBeCloseTo(h.ic1, 9);
    expect(s.plans).toEqual([]);
  });
});

describe('A slow first full year, repaid over eleven years (case G)', () => {
  const s = solved(G), g = (loan: number, up = 0) => metals({ loan, n: 132, use: [55 + up, 42 + up], v: 60, fixed: 2400000 });
  it('misses interest cover alone, in its first full year, as the hand working says; the part year is shown', () => {
    // 2027-28 by hand: 3,00,00,000 × 42% × 40% = 50,40,000 less 25,20,000 fixed, 12,68,669.41 depreciation and 40,000 =
    // 12,11,330.59, over 68,750 × (12 − 114/132) of the loan's interest and 2,30,000 of the limit's = 9,95,625: 1.2167.
    // The part year, shown: 6,81,669.41 over 68,750 × (3 − 6/132) + 57,500 = 2,60,625: 2.6155.
    expect([fix5(g(7500000).ic2), g(7500000).ic1.toFixed(4)]).toEqual(['1.21665', '2.6155']);
    expect(s.base.diagnosis.misses).toEqual(['interestCover']);
    expect(s.base.report.cashShort).toBeUndefined();
    const ic = s.base.diagnosis.checks.find((c) => c.id === 'interestCover');
    expect([ic?.fy, ic?.partFirst?.fy, ic?.partFirst?.months]).toEqual(['2027-28', '2026-27', 3]);
    expect(ic?.worst).toBeCloseTo(g(7500000).ic2, 9);
    expect(ic?.partFirst?.value).toBeCloseTo(g(7500000).ic1, 9);
  });

  it('Borrow less: ₹57,50,000, the least cut to the thousand, by hand', () => {
    const p = by(s, 'borrowLess');
    expect([p.works, moves(p)]).toEqual([true, [['loan', 7500000, 5750000]]]);
    expect([fix5(g(5750000).ic2), fix5(g(5751000).ic2)]).toEqual(['1.50016', '1.49997']);
    expect(icCheck(p.input)?.worst).toBeCloseTo(g(5750000).ic2, 9);
    expect(icCheck(p.input)?.partFirst?.value).toBeCloseTo(g(5750000).ic1, 9);
    // The promoters bring the cut less seven months of its interest, no longer in the project's cost.
    expect(p.promoters.more).toBeCloseTo(1750000 * (1 - (7 * 0.11) / 12), 6);
    expect(Math.round(p.promoters.more)).toBe(1637708);
  });

  it('Earn more: 57.4% use in the first year, by hand; the promoters bring 45 days of the added sales', () => {
    const p = by(s, 'earnMore');
    expect([p.works, moves(p)]).toEqual([true, [['use', 55, 57.4]]]);
    expect(p.input.utilisationPct).toEqual([57.4, 44.4, 77.4]);
    expect([fix5(g(7500000, 2.4).ic2), fix5(g(7500000, 2.3).ic2)]).toEqual(['1.50592', '1.49387']);
    expect(icCheck(p.input)?.worst).toBeCloseTo(g(7500000, 2.4).ic2, 9);
    // The debtors already pass the limit at 55% (20,34,246.58 against 20,00,000), so all of the added 45 days is margin.
    expect(p.promoters.more).toBeCloseTo((30000000 * 0.024 * 45) / 365, 6);
  });

  it('Balanced: a little of both, less of each than either alone', () => {
    const p = by(s, 'balanced');
    expect([p.works, moves(p)]).toEqual([true, [['loan', 7500000, 7387000], ['use', 55, 57.2]]]);
    expect([fix5(g(7387000, 2.2).ic2), fix5(g(7388000, 2.2).ic2), fix5(g(7387000, 2.1).ic2)]).toEqual(['1.50012', '1.49996', '1.48793']);
    expect(icCheck(p.input)?.worst).toBeCloseTo(g(7387000, 2.2).ic2, 9);
    expect(p.promoters.more).toBeCloseTo(113000 * (1 - (7 * 0.11) / 12) + (30000000 * 0.022 * 45) / 365, 6);
  });

  it('keeps within the most the promoters can bring: Borrow less no longer works, and comes last', () => {
    const now = s.base.report.finance.promoter + s.base.report.finance.kept, m = solved(G, { promotersMost: now + 500000 });
    expect(m.plans.map((p) => [p.id, p.works])).toEqual([['earnMore', true], ['balanced', true], ['borrowLess', false]]);
    for (const p of m.plans) expect(p.promoters.plan).toBeLessThanOrEqual(now + 500000 + 0.005);
    expect(by(m, 'borrowLess').still).toEqual(['interestCover']);
  });

  it('a case that works needs no plan', () => {
    // At 50,00,000 the first full year covers its interest 1.6636 times by hand.
    expect(fix5(g(5000000).ic2)).toBe('1.66355');
    const x = { ...G, loan: { ...G.loan, amount: 5000000 } };
    expect(works(x)).toBe(true);
    expect(solved(x).plans).toEqual([]);
  });
});

describe('Sample Metals as typed: four of eight levels miss and the cash runs out', () => {
  const s = solved(S), m = (o: Partial<Parameters<typeof metals>[0]>) => metals({ loan: 7500000, use: [50, 65], v: 68, fixed: 3600000, ...o });
  it('reads the case as it stands', () => {
    // TOL/TNW and debt-equity meet now that the interest before the first sale sits in the assets (D-POL-47).
    expect(s.base.diagnosis.misses).toEqual(['currentRatio', 'dscrAverage', 'dscrLowest', 'interestCover']);
    // Debt-equity on the tangible net worth (RATIOS): the loan less four instalments of 1,04,166.67, 70,83,333.33, against
    // the net worth less what is left of the preliminary expenses: 2,00,000 less a fifth, 1,60,000. The seven months'
    // interest of 68,750 is no longer among them but in the assets.
    const y1 = s.base.report.years[0];
    expect([y1.termLoan.toFixed(2), y1.preliminaryLeft.toFixed(2)]).toEqual(['7083333.33', '160000.00']);
    expect(y1.debtEquity).toBeCloseTo(7083333.333333333 / (y1.netWorth - 160000), 9);
    expect(s.base.diagnosis.checks.length).toBe(8);
    expect(s.base.report.cashShort?.first).toBe('2026-27');
    expect(s.base.report.finance.termLoan / s.base.report.projectCost).toBeCloseTo(0.73, 1);
    // Three months at 50% use: 37,50,000 of sales × 32% = 12,00,000 against 9,00,000 fixed, 3,28,330.59 depreciation and
    // 40,000 written off: −68,330.59 over 2,00,520.83 + 57,500, −0.2648, shown. Judged in 2027-28: 1,95,00,000 × 32% =
    // 62,40,000 less 37,80,000, 12,68,669.41 and 40,000 = 11,51,330.59 over 7,16,145.83 + 2,30,000 × 65 ÷ 50 = 2,99,000
    // (the limit grown with the debtors, CONV3): 1.1342 (1.2169 with the limit flat).
    const ic = s.base.diagnosis.checks.find((c) => c.id === 'interestCover');
    expect([m({}).ic1.toFixed(4), m({}).ic2.toFixed(4)]).toEqual(['-0.2648', '1.1342']);
    expect(s.base.report.years[0].interestCover).toBeCloseTo((1200000 - 900000 - 328330.5921052632 - 40000) / (200520.83333333334 + 57500), 9);
    expect([ic?.fy, ic?.partFirst?.fy, ic?.partFirst?.months]).toEqual(['2027-28', '2026-27', 3]);
    expect(ic?.worst).toBeCloseTo(m({}).ic2, 9);
    expect(ic?.partFirst?.value).toBeCloseTo(m({}).ic1, 9);
    // The current ratio and the DSCR miss in 2026-27 by hand too: 0.86799 and 2,42,500 ÷ 6,17,187.50 = 0.39291.
    expect([m({}).loss1, fix5(m({}).cr1), fix5(m({}).dscr1)]).toEqual([true, '0.86799', '0.39291']);
  });

  it('all three plans work: the part year earns less than its own costs, shown and no longer judged; each plan by hand', () => {
    // Under D-UX-350 Borrow less could not work: interest cover was judged in the three months, whose profit before
    // interest is below nil whatever the loan (12,00,000 − 9,00,000 − 3,12,500 − 40,000, depreciation only growing with
    // the loan). Judged from 2027-28 (D-POL-47), all three plans now work; the part year's figure is still shown.
    expect(1200000 - 900000 - 312500 - 40000).toBeLessThan(0);
    expect(s.plans.map((p) => [p.id, p.works])).toEqual([['borrowLess', true], ['earnMore', true], ['balanced', true]]);
    for (const p of s.plans) expect(icCheck(p.input)?.partFirst?.value).toBeLessThan(1.5);

    // D-POL-49: the part year's current ratio is shown and sets nothing, so no plan keeps cash at the start for it any
    // more (under D-POL-47 Borrow less kept 1,90,000 and Balanced 1,74,000 for 2026-27's 1.10). Each plan's 2026-27
    // current ratio, below 1.10 by hand, is still shown beside the check, which meets from 2027-28.
    const crCheck = (x: ReportInput) => fresh(x).d.checks.find((c) => c.id === 'currentRatio');

    // Borrow less: 46,87,000 and a holiday of 9. The DSCR of 2026-27 binds the loan: one instalment in March and three
    // months' interest, cash available 37,50,000 × 32% − 9,00,000 − 57,500 = 2,42,500 (a loss, so no tax) carries at 1.25
    // a loan of 2,42,500 ÷ 1.25 ÷ (3 × 11/1200 + 1/72) = 46,87,248, so 46,87,000 to the thousand; a holiday of 8 brings a
    // second instalment in and misses: 0.93814. Interest cover in 2027-28 meets, 1.52895. Under the limit held flat it was
    // 54,03,000 with a holiday of 10, interest cover binding; the limit's growth in 2027-28 costs that holiday.
    const bl = by(s, 'borrowLess'), b = { loan: 4687000, holiday: 9 };
    expect(moves(bl)).toEqual([['loan', 7500000, 4687000], ['moratorium', 6, 9]]);
    expect(Math.floor(242500 / 1.25 / ((3 * 11) / 1200 + 1 / 72))).toBe(4687248);
    expect([fix5(m(b).dscr1), fix5(m({ ...b, loan: 4688000 }).dscr1), fix5(m({ ...b, holiday: 8 }).dscr1)]).toEqual(['1.25007', '1.24980', '0.93814']);
    expect([fix5(m(b).ic2), fix5(m(b).cr1)]).toEqual(['1.52895', '1.01709']);
    expect(m(b).loss1).toBe(true);
    expect(icCheck(bl.input)?.worst).toBeCloseTo(m(b).ic2, 9);
    expect(icCheck(bl.input)?.partFirst?.value).toBeCloseTo(m(b).ic1, 9);
    expect([crCheck(bl.input)?.meets, crCheck(bl.input)?.fy, crCheck(bl.input)?.partFirst?.fy]).toEqual([true, '2027-28', '2026-27']);
    expect(crCheck(bl.input)?.partFirst?.value).toBeCloseTo(m(b).cr1, 9);

    // Earn more: a holiday of 10 and 54.5% use. Interest cover in 2027-28 binds the use (54.4% misses: 1.49112); a holiday
    // of 9 misses the DSCR of 2026-27: 1.12913. It took 53.6% with the limit flat.
    const em = by(s, 'earnMore'), e = { holiday: 10, use: [54.5, 69.5] as [number, number] };
    expect(moves(em)).toEqual([['moratorium', 6, 10], ['use', 50, 54.5]]);
    expect([fix5(m(e).ic2), fix5(m({ ...e, use: [54.4, 69.4] }).ic2), fix5(m({ ...e, holiday: 9 }).dscr1)]).toEqual(['1.50039', '1.49112', '1.12913']);
    expect(m(e).loss1).toBe(true);
    expect(crCheck(em.input)?.partFirst?.value).toBeCloseTo(m(e).cr1, 9);
    expect(m(e).cr1).toBeLessThan(1.1);

    // Balanced as found: 73,35,000, a holiday of 9, 78 instalments and 55.3% use. The DSCR of 2026-27 binds the loan: cash
    // available 41,47,500 × 32% − 9,00,000 − 57,500 = 3,69,700 (a loss, so no tax) carries at 1.25 a loan of 3,69,700 ÷
    // 1.25 ÷ (3 × 11/1200 + 1/78) = 73,35,224, so 73,35,000. 55.2% use misses it too; a holiday of 8 brings a second
    // instalment into 2026-27 and misses it: 0.95056. Its term, 87 months, goes to eight whole years (D-POL-24): 87
    // instalments, 7,335,000 × 11/1200 × (88 − 79) ÷ 2 = 3,02,568.75 more interest, the plan as found beside it.
    const ba = by(s, 'balanced'), c = { loan: 7335000, holiday: 9, n: 78, use: [55.3, 70.3] as [number, number] };
    expect(moves(ba)).toEqual([['loan', 7500000, 7335000], ['moratorium', 6, 9], ['instalments', 72, 87], ['use', 50, 55.3]]);
    expect(ba.least && moves({ ...ba, moves: ba.least.moves })).toEqual([['loan', 7500000, 7335000], ['moratorium', 6, 9], ['instalments', 72, 78], ['use', 50, 55.3]]);
    expect(ba.least?.interestLess).toBeCloseTo((7335000 * 11) / 1200 * (88 - 79) / 2, 4);
    expect(Math.floor(369700 / 1.25 / ((3 * 11) / 1200 + 1 / 78))).toBe(7335224);
    expect([fix5(m(c).dscr1), fix5(m({ ...c, loan: 7336000 }).dscr1), fix5(m({ ...c, use: [55.2, 70.2] }).dscr1), fix5(m({ ...c, holiday: 8 }).dscr1)]).toEqual(['1.25004', '1.24987', '1.24192', '0.95056']);
    expect(m(c).loss1).toBe(true);
    expect(crCheck(ba.least?.input as ReportInput)?.partFirst?.value).toBeCloseTo(m(c).cr1, 9);
    expect(m(c).cr1).toBeLessThan(1.1);
    expect(m(c).cr1).toBeLessThan(1.1);
  });
});

describe('Every plan, on every case', () => {
  // H meets every level since D-POL-47, so its cases moved to G. At the most use G's variable costs go from H's 75% to 80%:
  // at 75% it meets every level (interest cover 2.5575 in 2027-28) and needed no plan; at 80% it misses both DSCRs and
  // interest cover, and use cannot move, so its plans move the price.
  const cases: [string, ReportInput, Parameters<typeof solve>[1]?][] = [
    ['S', S], ['G', G], ['G, odd rupees', { ...G, loan: { ...G.loan, amount: 7512345 }, wcLimit: 1234567 }],
    ['G at the most use', { ...G, utilisationPct: [85, 85, 85], variablePct: 80 }],
    ['hopeless', { ...S, variablePct: 97 }],
  ];
  const all = cases.map(([name, x, o]) => ({ name, x, s: solved(x, o) }));

  it('a plan that works meets every level and never runs out of cash, read afresh; its inputs are its moves written in', () => {
    for (const { x, s } of all) for (const p of s.plans) {
      expect(p.input).toEqual(written(x, p.moves));
      const { r, d } = fresh(p.input);
      expect(p.works).toBe(!d.misses.length && !r.cashShort);
      expect([p.still, p.runsOut]).toEqual([d.misses, r.cashShort?.first]);
      expect(p.works).toBe(p.score === 0);
    }
    expect(all.flatMap(({ s }) => s.plans.filter((p) => p.works)).length).toBeGreaterThanOrEqual(10);
  });

  it('is the least: one unit back on any move misses again; a plan taken to whole years, the plan as found beside it', () => {
    for (const { x, s } of all) for (const p of s.plans.filter((q) => q.works)) {
      const found = p.least?.moves ?? p.moves;
      for (const m of found) expect([p.id, m.id, works(written(x, found, m))]).toEqual([p.id, m.id, false]);
    }
  });

  it('keeps the limits: use, the term, the loan, the price, the holiday', () => {
    for (const { x, s } of all) for (const p of s.plans) {
      const y = p.input, tl = x.loan.amount as number;
      for (const u of y.utilisationPct as number[]) expect(u).toBeLessThanOrEqual(LEVELS.capacity.mostUsePct);
      expect(termMonths(y)).toBeLessThanOrEqual(LEVELS.term.longestMonths);
      expect(y.loan.amount as number).toBeGreaterThanOrEqual(tl * (1 - SOLVE.loanCutMostPct / 100));
      expect(y.loan.amount as number).toBeLessThanOrEqual(tl);
      expect(y.price as number).toBeLessThanOrEqual((x.price as number) * (1 + SOLVE.priceMostPct / 100) + 0.005);
      expect(y.priceGrowthPct ?? 0).toBeLessThanOrEqual(SOLVE.priceGrowthMostPct);
      expect(y.loan.moratoriumMonths as number).toBeLessThanOrEqual(SOLVE.moratoriumMostMonths);
      expect(y.loan.instalments as number).toBeGreaterThanOrEqual(1);
      expect(y.wcLimit as number).toBeGreaterThanOrEqual(0);
      // Never a move: costs, the rate, the collateral, the plant.
      expect([y.variablePct, y.fixedCosts, y.loan.ratePct, y.capacity, y.cost]).toEqual([x.variablePct, x.fixedCosts, x.loan.ratePct, x.capacity, x.cost]);
      for (const m of p.moves) expect(MOVE_IDS).toContain(m.id);
      expect(p.moves.every((m) => m.to !== m.from)).toBe(true);
    }
  });

  it('a hopeless case has only plans that do not work, the nearest first', () => {
    const { s } = all.find((c) => c.name === 'hopeless') as (typeof all)[number];
    expect(s.plans.length).toBeGreaterThan(0);
    expect(s.plans.every((p) => !p.works && p.still.length > 0)).toBe(true);
    expect(s.plans.map((p) => p.score)).toEqual([...s.plans.map((p) => p.score)].sort((a, b) => a - b));
  });

  it('is the same on a second run, within its runs', () => {
    for (const { x, s } of all) {
      const again = solved(x);
      expect(again.plans.map((p) => [p.id, p.moves, p.works, p.still, p.score, p.runs])).toEqual(s.plans.map((p) => [p.id, p.moves, p.works, p.still, p.score, p.runs]));
      for (const p of s.plans) expect(p.runs).toBeLessThanOrEqual(SOLVE.runsMost);
      expect(new Set(s.plans.map((p) => p.moves.map((m) => m.id).join())).size).toBe(s.plans.length);
    }
  }, 30000); // every case solved again: ~3.6 s alone, past the 5 s default when CI runs every file at once (as capacity)

  it('asks for what the report asks for', () => {
    expect(solve({ ...S, loan: { ...S.loan, amount: undefined } } as ReportInput)).toHaveProperty('needs');
  });
});

// TWIN2 (D-POL-24): a plan that moves the repayment ends on whole years, the holiday inside, and the plan as found sits
// beside it. Case R at 75 L (tests/report.test.ts, 25 L at 10%, 60 instalments of equal principal, no holiday): Borrow
// less finds a loan of 21,29,000 over 66 instalments, 5 years 6 months; 67 to 71 are not whole years, 72 is 6 and still
// works. The interest over the loan, 21,29,000 × 10% ÷ 12 × (n + 1) ÷ 2, is 21,29,000 × 10% ÷ 12 × 6 ÷ 2 = 53,225 more.
describe('a plan that moves the repayment ends on whole years (D-POL-24)', () => {
  const x: ReportInput = { ...CASE_R, sales: 7500000 }, p = by(solved(x), 'borrowLess');
  it('Borrow less: 72 instalments, 6 years; 66 beside it, ₹53,225 less interest', () => {
    expect(moves(p)).toEqual([['loan', 2500000, 2129000], ['instalments', 60, 72]]);
    expect(p.least && moves({ ...p, moves: p.least.moves })).toEqual([['loan', 2500000, 2129000], ['instalments', 60, 66]]);
    expect([termMonths(p.input) % 12, works(p.input), works(p.least?.input as ReportInput)]).toEqual([0, true, true]);
    expect(p.least?.interestLess).toBeCloseTo((2129000 * 10 / 1200) * (73 - 67) / 2, 4);
    expect(p.least?.interestLess).toBeCloseTo(53225, 4);
  });
  it('a plan that shortens the repayment goes down to whole years, the longest that works beside it, at more interest', () => {
    // At 72 L with a holiday of 6 months, Balanced finds 14,38,000, a holiday of 1 and 54 instalments: 55 months; 48, four
    // years, is 47 instalments and still works. 14,38,000 × 10% ÷ 12 × 7 ÷ 2 = 41,941.67 less interest at 47, so the
    // plan as found beside it pays that much more.
    const q = by(solved({ ...CASE_R, sales: 7200000, loan: { ...CASE_R.loan, moratoriumMonths: 6 } }), 'balanced');
    expect(moves(q)).toEqual([['loan', 2500000, 1438000], ['moratorium', 6, 1], ['instalments', 60, 47]]);
    expect(q.least && moves({ ...q, moves: q.least.moves })).toEqual([['loan', 2500000, 1438000], ['moratorium', 6, 1], ['instalments', 60, 54]]);
    expect([termMonths(q.input), works(q.input)]).toEqual([48, true]);
    expect(q.least?.interestLess).toBeCloseTo(-(1438000 * 10 / 1200) * 7 / 2, 4);
  });
  it('a plan on whole years already, or with no repayment moved, has none beside it', () => {
    // Balanced moves the loan and a holiday of 2, its 60 instalments kept: no instalment count moved, none beside it.
    // Earn more raises typed sales (MEND1) by 2% to 76,50,000 with a holiday of 2 and 70 instalments, 72 months, six
    // whole years; 65 instalments, the least that works, sits beside it.
    for (const q of solved(x).plans) if (q.id === 'balanced') expect(q.least).toBeUndefined();
    const em = by(solved(x), 'earnMore');
    expect(moves(em)).toEqual([['moratorium', 0, 2], ['instalments', 60, 70], ['sales', 7500000, 7650000]]);
    expect([termMonths(em.input) % 12, works(em.input), em.least && moves({ ...em, moves: em.least.moves })[1]]).toEqual([0, true, ['instalments', 60, 65]]);
  });
});
