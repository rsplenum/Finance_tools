/**
 * The answer's story (ANSWER2a, site/src/dscr/answer.ts): the four questions and their answers as data, before any page
 * sets them down. The figure in "why" is worked a second time here (rule 15): the lowest year's cash less the benchmark
 * times what the loan takes that year, from the statement's own lines (themselves worked by hand in
 * tests/dscr-worked.test.ts), against the engine's break point (`breakPoints`, engine/lender.ts).
 */
import { describe, expect, it } from 'vitest';
import { exampleCase, optionsFor, previewOf, readingOf, writeFact, type Case } from '../site/src/dscr/worked';
import { storyOf, testsOf } from '../site/src/dscr/answer';
import { STORY } from '../site/src/dscr/words';
import { door } from '../site/src/dscr/home-case';
import { rs } from '../engine/util';

const tell = (c: Case) => { const p = previewOf(c.s), r = readingOf(c, p); return { p, r, s: storyOf(p, r, optionsFor(c.s, p), c.s.target.minimum) }; };
const example = exampleCase('2026-11');
/** The lowest year's cash against the benchmark, from the statement's lines: cash − benchmark × dues. */
function gap(c: Case, fy: string): number {
  const st = previewOf(c.s).statement!, i = st.years.indexOf(fy), n = (id: string) => st.lines.find((l) => l.id === id)!.n![i] ?? 0;
  return Math.round(n('available') - Number(c.s.target.minimum) * n('service'));
}

describe('the example carries: ₹12 lakh at 12% over 5 years on ₹6 lakh a year', () => {
  const { p, s } = tell(example);
  it('says yes, the most it carries beside what was asked', () => {
    expect(s.can).toEqual({ q: 'Can your business support this loan?', word: 'Yes.', a: 'Your business can support up to about ₹13.69 lakh > ₹12 lakh you asked for.' });
  });
  it('why: the lowest year’s cash above the benchmark, the engine’s figure and this file’s the same', () => {
    expect(gap(example, '2027-28')).toBe(71873); // 4,72,273 − 1.25 × 3,20,320
    expect(s.why!.a).toBe(`Even in the lowest year, 2027-28, the cash is about ₹71,873 above the lender’s benchmark.`);
    expect(s.why!.q).toBe('Why?');
    expect(s.why!.key).toEqual({ fy: '2027-28', cash: '4,72,273', due: '3,20,320', gap: { text: '₹71,873', short: false } });
  });
  it('the loan’s own two figures: the EMI by the textbook formula, the interest as all the EMIs less the loan', () => {
    // P r / (1 − (1 + r)^−n): ₹12,00,000 at 12% a year, 60 months. Worked here, apart from the engine.
    const P = 1200000, r = 0.12 / 12, n = 60, emi = (P * r) / (1 - (1 + r) ** -n);
    expect(emi.toFixed(2)).toBe('26693.34');
    expect(s.why!.loan).toEqual([
      { id: 'instalment', label: 'EMI', value: '₹26,693 a month' },
      { id: 'total-interest', label: 'Interest over the loan', value: rs(Math.round(emi * n - P)) }]);
    expect(s.why!.loan![1].value).toBe('₹4,01,600');
  });
  it('the years are the statement’s, each with the engine’s ratio; a part year says its own count', () => {
    expect(s.why!.years.map((y) => y.label)).toEqual(p.statement!.years);
    expect(s.why!.years.map((y) => y.ratio)).toEqual(p.marks!.map((m) => m.dscr));
    expect(s.why!.years.every((y) => !y.below)).toBe(true);
    expect(s.why!.notes).toContain('2026-27: part year, 5 of 12 instalments.');
    expect(s.why!.notes).toContain('2031-32: part year, 7 of 12 instalments.');
  });
  it('the tests are the engine’s rows: its text, its benchmark, its pass', () => {
    expect(s.why!.tests).toEqual([
      { id: 'minimum', label: 'The lowest year, 2027-28', bench: '1.25', yours: '1.47', ok: true },
      { id: 'average', label: 'The average over the loan', bench: '1.50', yours: '1.83', ok: true },
      { id: 'average-without', label: 'The average without 2031-32, a part year', bench: '1.50', yours: '1.70', ok: true },
    ]);
    for (const t of testsOf(p).filter((x) => !x.id.endsWith('-without'))) expect(t.ok).toBe(p.verdict!.rows!.find((x) => x.id === t.id)!.ok);
  });
  it('room is said of the whole answer: every test it is held to, the one that gives way named (ANSWER2b)', () => {
    // Worked here apart from the engine (rule 15), from the statement's own lines. The tax is flat (31.2% of profit before
    // tax), so cutting every year's PBDIT by a share u takes (1 − tax) × u × PBDIT from each year's cash. The average
    // without the last part year (2026-27 to 2030-31) gives way first: u = (ΣA − 1.50 ΣB) ÷ ((1 − tax) Σ PBDIT).
    const st = p.statement!, n = (id: string) => st.lines.find((l) => l.id === id)!.n!.map((v) => v ?? 0), sum = (a: number[]) => a.reduce((x, v) => x + v, 0);
    const t = n('tax')[0] / n('pbt')[0], A = n('available'), B = n('service'), P = n('pbdit'), w = (a: number[]) => a.slice(0, 5);
    expect(t.toFixed(3)).toBe('0.312');
    const u = (sum(w(A)) - 1.5 * sum(w(B))) / ((1 - t) * sum(w(P)));
    expect((100 * u).toFixed(1)).toBe('12.4'); // (24,04,016 − 1.50 × 14,14,747) ÷ (0.688 × 33,15,379)
    // At that cut the other tests still pass: the lowest year, 2027-28, and the average over the whole loan.
    expect((A[1] - (1 - t) * u * P[1]) / B[1]).toBeGreaterThan(1.25);
    expect((sum(A) - (1 - t) * u * sum(P)) / sum(B)).toBeGreaterThan(1.5);
    // The rate: the schedule worked again by hand at 12% + d (60 EMIs from November 2026: 5, 12, 12, 12, 12 and 7 a year);
    // cash = (1 − tax) PBDIT + tax × interest; the rise d halved until the average without 2031-32 is 1.50.
    const counts = [5, 12, 12, 12, 12, 7], held = (d: number) => {
      const r = (12 + d) / 1200, emi = (1200000 * r) / (1 - (1 + r) ** -60); let bal = 1200000;
      const y = counts.map((k) => { let int = 0, pr = 0; for (let i = 0; i < k; i++) { const ii = bal * r; int += ii; pr += emi - ii; bal -= emi - ii; } return { int, pr }; });
      const cash = y.map((x, i) => (1 - t) * P[i] + t * x.int), svc = y.map((x) => x.int + x.pr);
      return Math.min(...[1, 2, 3, 4].map((i) => cash[i] / svc[i])) >= 1.25 && sum(cash) / sum(svc) >= 1.5 && sum(w(cash)) / sum(w(svc)) >= 1.5;
    };
    expect(held(0)).toBe(true);
    let lo = 0, hi = 20; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (held(m)) lo = m; else hi = m; }
    expect(lo.toFixed(2)).toBe('7.26');
    expect(p.reach!.answer!.n).toEqual({ pbditPct: expect.closeTo(100 * u, 6), rate: expect.closeTo(lo, 6) });
    expect(s.room).toEqual({ q: 'How much room is there?', a: 'The answer holds until profit falls 12.4% in every year, or interest rises 7.26 points; then the average without 2031-32 misses its benchmark.',
      // Demo B's tile says the same figures, set large.
      tile: [{ big: '12.4%', line: 'Profit can fall by this much in every year before the average without 2031-32 misses its benchmark.' },
        { big: '7.26', line: 'Percentage points the interest rate can rise by before the average without 2031-32 misses its benchmark.' }] });
    expect(s.fix).toBeUndefined();
    expect(s.paper.a).toBe(STORY.paper.carries);
  });
});

describe('it falls short: ₹4,50,000 a year, no growth; ₹12 lakh at 12% over 5 years', () => {
  const short: Case = { s: door('60'), mine: [] }, { p, s } = tell(short);
  it('says not as asked, why not in rupees, and the plans by their count', () => {
    expect(s.can.word).toBe('Not as asked.');
    expect(s.can.a).toBe('Your business can support about ₹9.11 lakh < ₹12 lakh you asked for.');
    expect(gap(short, '2030-31')).toBe(-79164); // 3,21,236 − 1.25 × 3,20,320
    expect(s.why!.a).toBe('In the lowest year, 2030-31, the cash is about ₹79,164 short of the lender’s benchmark.');
    expect(s.why!.q).toBe('Why not?');
    expect(s.fix).toMatchObject({ kind: 'plans', q: 'What would make it work?', a: 'Any of these three.' });
    // Each plan is a row of the plan's own lines (the engine's texts), never a figure worked here (POL3).
    const options = optionsFor(short.s, p);
    expect(s.fix!.plans.map((x) => x.id)).toEqual(options.map((o) => o.id));
    for (const x of s.fix!.plans) expect(x.each.text).toBe(options.find((o) => o.id === x.id)!.rows.find((r) => r.label === 'Each instalment')!.now);
    expect(s.room).toEqual({ q: 'What else could you change?', a: 'Any figure here; the answer follows.' });
  });
  it('the plan that brings your own money says why its loan is ₹9,10,000 beside the answer’s about ₹9.11 lakh (POL4b)', () => {
    // The answer names the engine's largest loan; the plan writes it in whole ₹10,000 steps, under it by less than one step.
    const most = p.one?.amount ?? p.largest?.amount ?? 0, own = s.fix!.plans.find((x) => x.id === 'own')!;
    expect(most).toBeGreaterThan(910000); expect(most).toBeLessThan(920000);
    expect(own.loan.text).toBe('₹9,10,000');
    expect(own.note).toBe('₹9,10,000: the largest loan your figures support is about ₹9.11 lakh, taken down to a whole ₹10,000.');
    // A plan whose loan is not the largest says nothing of it.
    expect(s.fix!.plans.filter((x) => x.id !== 'own').every((x) => !x.note || x.loan.text === '₹9,10,000')).toBe(true);
  });
  it('a year is marked below only where the engine says so; a part year never', () => {
    expect(s.why!.years.filter((y) => y.below).map((y) => y.label)).toEqual(p.marks!.filter((m) => m.counted && !m.meets).map((m) => m.fy));
    expect(s.why!.years.filter((y) => y.part).every((y) => !y.below)).toBe(true);
    expect(s.why!.tests.every((t) => !t.ok)).toBe(true);
  });
});

describe('the edges', () => {
  it('a loss: no, and the profit it would take is said of the lowest year alone', () => {
    const { s, p } = tell({ s: writeFact(example.s, 'profit', '-1 L'), mine: ['profit'] });
    expect(s.can).toMatchObject({ word: 'No.', a: 'As it stands, it cannot support this loan.' });
    // Why says the shortfall, never the first sentence again: the cash less 1.25 times the dues, worked here from the statement's lines.
    const loss: Case = { s: writeFact(example.s, 'profit', '-1 L'), mine: ['profit'] };
    expect(gap(loss, '2026-27')).toBe(-266833);
    expect(s.why!.a).toBe('In the lowest year, 2026-27, the cash is about ₹2.67 lakh short of the lender’s benchmark.');
    if (s.fix?.kind === 'profit') expect(s.fix.a).toContain(`${p.reach!.breaks!.pbdit!.by} more`);
    else expect(s.fix?.kind === 'plans' || s.fix?.kind === 'none').toBe(true);
  });
  it('a figure missing: not yet, what is needed, and nothing that rests on it (rule 14)', () => {
    const { s, r } = tell({ s: writeFact(example.s, 'rate', ''), mine: [] });
    expect(r.state).toBe('wait');
    expect(s.can.word).toBe('Not yet.');
    expect(s.can.a).toBe(r.text);
    expect(s.why).toBeUndefined();
    expect(s.fix).toBeUndefined();
    expect(s.room).toBeUndefined();
    expect(s.paper.a).toBe(STORY.paper.wait);
  });
});

describe('no benchmark set (Professional mode): the ratios are told, the verdict is not', () => {
  const open: Case = { ...example, s: { ...example.s, target: { average: '', minimum: '' } } };
  const { p, s } = tell(open);
  it('holds the verdict back and tells the years as they stand', () => {
    expect(p.verdict).toBeUndefined();
    expect(s).toMatchObject({ state: 'wait', open: true, can: { word: 'Not yet.', a: 'There is no benchmark to test it against yet.' } });
    expect(s.why!.q).toBe('How do the years stand?');
    // Second computation, from the statement's own lines: the average is all the cash over all the dues, the lowest year its own.
    const st = p.statement!, n = (id: string) => st.lines.find((l) => l.id === id)!.n!;
    const cash = n('available'), due = n('service'), sum = (a: (number | undefined)[]) => a.reduce<number>((x, y) => x + (y ?? 0), 0);
    const each = st.years.map((_, i) => (cash[i] ?? 0) / (due[i] ?? 1));
    expect(s.why!.a).toBe(`On average the business has ₹${(sum(cash) / sum(due)).toFixed(2)} for every ₹1 due on the loans; ₹${Math.min(...each).toFixed(2)} in the lowest year, ${st.years[each.indexOf(Math.min(...each))]}.`);
    expect(s.why!.level).toBeUndefined();
    expect(s.why!.tests).toEqual([{ id: 'minimum', label: 'The lowest year, 2027-28', yours: p.lowest }, { id: 'average', label: 'The average over the loan', yours: p.average }]);
    expect(s.why!.years.map((y) => y.ratio)).toEqual(each.map((x) => x.toFixed(2)));
    expect(s.why!.years.some((y) => y.below)).toBe(false);
    expect(s.paper.a).toBe('This statement. It gives the ratios; no benchmark is set to test them against.');
  });
});
