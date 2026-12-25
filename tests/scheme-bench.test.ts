/**
 * WB2: the five scheme pages' workbenches (SchemeBench.tsx) and the shared query reader (site/src/report/carry.ts) that
 * opens the project report on a guide's case with the reader's figures. Each bench's contract, its table's figures worked
 * again by hand from the scheme's own rule (PMEGP's rate on the cost it counts, PMFME's 30% civil work and ₹10 lakh cap,
 * Mudra's levels, the EMI's closed form), and the address read back into the very state the workbench worked.
 */
import { describe, expect, it } from 'vitest';
import { CASES, caseReport, reportGuides, ruleBenchProblems, type Guide } from '../site/src/guide/report-guides';
import { overOf, withOver, queryOf, readOver, reportHref, carriedId, carriedCase, sameAnswer, type CaseId } from '../site/src/report/carry';
import { parseAmount } from '../engine/parse';
import { marginSum, spoken } from '../site/src/guide/Eq';

const guide = (slug: string) => reportGuides().find((g) => g.slug === slug) as Guide;
const SLUGS: [string, CaseId][] = [['pmegp', 'pmegp'], ['mudra', 'mudra'], ['pmfme', 'pmfme'], ['odop', 'odop'], ['msme-loan', 'msme']];
const rupees = (cell: string) => Number(cell.replace(/[₹,]/g, '').split(' ')[0]);

describe('the five scheme workbenches', () => {
  it('each meets the bench contract, opens on its own case and carries its case to the report', () => {
    for (const [slug, id] of SLUGS) {
      const g = guide(slug);
      expect(g.carry).toBe(id);
      expect(ruleBenchProblems(g.bench!)).toEqual([]);
      expect(g.own.href).toBe(`/project-report/?example=guide-${id}`);
      // The row the page opens on is the case itself: every answer it sets reads as the case's own.
      const on = g.bench!.table.rows.find((r) => r.snap!.key === g.bench!.on)!.snap!.set;
      const own = overOf(CASES[id], Object.keys(on) as never);
      for (const [k, v] of Object.entries(on)) expect(sameAnswer(k as never, String(v), own[k as keyof typeof own]), `${slug} ${k}`).toBe(true);
    }
  });

  it('PMEGP: the margin money is the rate on the same ₹13,42,027.40 for each of the four rates', () => {
    // By hand: the cost PMEGP counts does not move with who applies, so the margin money is the rate × that cost.
    const base = caseReport(CASES.pmegp).exact.scheme!.base, rows = guide('pmegp').bench!.table.rows;
    expect(base.toFixed(2)).toBe('1342027.40');
    const hand = [35, 25, 25, 15].map((p) => Math.round((p / 100) * base));
    expect(hand).toEqual([469710, 335507, 335507, 201304]);
    expect(rows.map((r) => rupees(r.cells[3]))).toEqual(hand);
    expect(rows.map((r) => r.cells[2])).toEqual(['5%', '5%', '10%', '10%']);
  });

  // UX-83.7 (Rahul, 24-12-2026): the working prints whole rupees and says it is rounded, never paise beside a page of whole rupees.
  it('PMEGP: the working prints 35% × ₹13,42,027 ≈ ₹4,69,710, marked as rounded, with no paise on the page', () => {
    const sc = caseReport(CASES.pmegp).exact.scheme!;
    // By hand, a second way: the two exact figures, each rounded on its own (the product of the rounded cost reads ₹4,69,709).
    expect([Math.round(1342027.4), Math.round(0.35 * 1342027.4), Math.round(0.35 * 1342027)]).toEqual([1342027, 469710, 469709]);
    const sum = marginSum(sc);
    expect(sum).toEqual({ name: 'Margin money', op: '×', terms: ['35%', '₹13,42,027'], result: '₹4,69,710', about: true, as: '(rounded from exact figures)' });
    expect(spoken(sum)).toBe('Margin money is 35% times ₹13,42,027, which is about ₹4,69,710 (rounded from exact figures)');
    // A cost in whole rupees whose margin money is whole too stays an equation.
    expect(marginSum({ ratePct: 25, base: 1000000, subsidy: 250000 })).toEqual({ name: 'Margin money', op: '×', terms: ['25%', '₹10,00,000'], result: '₹2,50,000' });
    const eqs = guide('pmegp').blocks.flatMap((b) => b.equations ?? []);
    expect(eqs.find((e) => e.name === 'Margin money')).toEqual(sum);
    const figures = eqs.flatMap((e) => [...e.terms.map((t) => (typeof t === 'string' ? t : t.value)), e.result]);
    expect(figures.filter((f) => /\d\.\d{2}\b/.test(f)), 'a figure with paise').toEqual([]);
  });

  it('PMFME: the building counted is 30 ÷ 70 of the machinery, the grant 35% of the cost counted, at most ₹10 lakh', () => {
    // By hand, with Asha's ₹14 lakh building, more than the most counted on every row.
    const m = [8e5, 12e5, 18e5, 24e5, 30e5], counted = m.map((x) => (x * 30) / 70), worked = m.map((x, k) => 0.35 * (x + counted[k]));
    expect(worked.map(Math.round)).toEqual([400000, 600000, 900000, 1200000, 1500000]);
    const rows = guide('pmfme').bench!.table.rows;
    expect(rows.map((r) => rupees(r.cells[1]))).toEqual(counted.map(Math.round));
    expect(rows.map((r) => rupees(r.cells[2]))).toEqual(worked.map(Math.round));
    expect(rows.map((r) => rupees(r.cells[3]))).toEqual(worked.map((w) => Math.min(Math.round(w), 1000000)));
    // The loan repaid is the loan less the grant, set off after the lock-in.
    expect(rows.map((r) => rupees(r.cells[4]))).toEqual([16e5 - 4e5, 20e5 - 6e5, 26e5 - 9e5, 32e5 - 10e5, 38e5 - 10e5]);
  });

  it('ODOP: past ₹3,42,857 of building, more building adds nothing to the grant', () => {
    const most = (8e5 * 30) / 70, rows = guide('odop').bench!.table.rows;
    const hand = [1e5, 2e5, 4e5, 6e5, 8e5].map((b) => Math.round(0.35 * (8e5 + Math.min(b, most))));
    expect(hand).toEqual([315000, 350000, 400000, 400000, 400000]);
    expect(rows.map((r) => rupees(r.cells[3]))).toEqual(hand);
  });

  it('Mudra: each row falls in its level, the loans in all being the term loan and the limit', () => {
    const rows = guide('mudra').bench!.table.rows;
    expect(rows.map((r) => r.cells[0])).toEqual(['Shishu', 'Kishor', 'Tarun', 'Tarun Plus']);
    for (const r of rows) expect(rupees(r.cells[3])).toBe(rupees(r.cells[1]) + rupees(r.cells[2]));
    // Sana's own: ₹5,50,000 and the limit the report works, ₹83,885: 75% of a requirement of ₹1,11,847 (the guide's own figure).
    expect(rows[2].cells.slice(1, 4)).toEqual(['₹5,50,000', '₹83,885', '₹6,33,885']);
  });

  it('MSME loan: each row’s instalment is the closed-form EMI over seven years at 10.25%', () => {
    const r = 10.25 / 1200, n = 84, emi = (P: number) => (P * r * (1 + r) ** n) / ((1 + r) ** n - 1);
    const rows = guide('msme-loan').bench!.table.rows;
    expect(rows.map((w) => rupees(w.cells[2]))).toEqual([20e5, 25e5, 30e5, 35e5, 40e5].map((P) => Math.round(emi(P))));
    expect(Math.round(emi(30e5))).toBe(50192);
    // The partners bring the row's own cost less the loan: the cost grows a little with the loan, by its interest before sales.
    rows.forEach((w) => { const { printed } = caseReport(withOver(CASES.msme, w.snap!.set as never)); expect(rupees(w.cells[1])).toBe(printed.projectCost - rupees(w.cells[0])); });
  });
});

describe('the shared query reader', () => {
  it('carries only what changed, as plain digits, and reads it back into the state the workbench worked', () => {
    const keys = ['machinery', 'building', 'loan', 'category', 'area', 'rate', 'years'] as const;
    const base = overOf(CASES.pmegp, [...keys]), now = { ...base, machinery: '12,50,000', area: 'urban', rate: '11' };
    const q = queryOf(base, now);
    expect(q).toBe('machinery=1250000&rate=11&area=urban');
    const back = withOver(CASES.pmegp, readOver(`?${q}`));
    expect(back.cost.machinery).toBe('12,50,000');
    expect(back.area).toBe('urban');
    expect(back.loan.ratePct).toBe('11');
    expect(back.cost.building).toBe(CASES.pmegp.cost.building);
    expect(caseReport(back).exact.projectCost).toBe(caseReport(withOver(CASES.pmegp, now)).exact.projectCost);
    // The case as typed ('9 L') and as carried ('9,00,000') read alike, so the clean case leaves the address clean.
    expect(queryOf(base, { ...base, machinery: '9,00,000' })).toBe('');
  });

  it('drops what does not read as its kind', () => {
    expect(readOver('?machinery=abc&area=moon&years=2.5&rate=-1&loan=500000')).toEqual({ loan: '5,00,000' });
  });

  it('a blank limit is the worked limit, a typed one the limit asked for', () => {
    const typed = withOver(CASES.mudra, readOver('?limit=300000'));
    expect([typed.wcBy, typed.wcLimit]).toEqual(['typed', '3,00,000']);
    expect(withOver(typed, { limit: '' }).wcBy).toBe('worked');
  });

  it('opens the report on the guide’s case, the reader’s figures in place, sales starting this month', () => {
    const href = reportHref('pmfme', 'machinery=3000000&loan=3800000');
    expect(href).toBe('/project-report/?example=guide-pmfme&machinery=3000000&loan=3800000');
    const search = href.slice(href.indexOf('?')), id = carriedId(new URLSearchParams(search).get('example'));
    expect(id).toBe('pmfme');
    const s = carriedCase(id!, search, new Date(Date.UTC(2027, 2, 15)));
    expect(parseAmount(s.cost.machinery)).toBe(3e6);
    expect(s.cost.building).toBe(CASES.pmfme.cost.building);
    expect(s.sellFrom).not.toBe(CASES.pmfme.sellFrom);
    // The grant the report works on these figures is the bench's row for ₹30 lakh of machinery.
    expect(caseReport(s).printed.finance.subsidy).toBe(1000000);
    expect(carriedId('guide-nothing')).toBeUndefined();
    expect(carriedId('patil')).toBeUndefined();
  });
});
