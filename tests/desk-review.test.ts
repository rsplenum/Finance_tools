/**
 * Rahul's phone review of the desk (27-12-2026, ledger UX-99), on what a machine can hold: the statements across years in
 * ₹ lakh with the exact rupees kept for Excel, the short years and the bands of a phone, the chart that never turns on
 * its side, the average that reads the same wherever it is printed, and the reason a DSCR falls short.
 */
import { describe, expect, it } from 'vitest';
import { bandOf, slimYears } from '../site/src/doc/narrow';
import { reportPages } from '../site/src/desk/pages';
import type { Doc, Table } from '../site/src/doc/doc';
import { glanceMarks, type Glance, type Mark } from '../site/src/doc/glance';
import { inLakhs, yearsInLakh, ROUNDING_NOTE } from '../site/src/doc/lakh';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { statementDoc } from '../site/src/dscr/document';
import { glanceFigures, testedOf } from '../site/src/dscr/glance';
import { dscrCaseOf, preview, type State } from '../site/src/dscr/model';
import { applyDscrSeat, diagnosisOf, movesOf } from '../site/src/dscr/seat';
import { briefMove } from '../site/src/report/arrange';
import { papers } from './papers';
import { reportCases } from './report-cases';

// The projections' own forms and the estimates are no desk's report: their tables keep their rupees.
const ALL: [string, Doc][] = [...papers(), ...reportCases()].filter(([id]) => !/projections|estimate|eligibility/.test(id));
const press = (DSCR_EXAMPLES.find((e) => e.case.id === 'press')!.make('2026-12') as { s: State }).s;
const eleven = applyDscrSeat(press, { tenure: 120, amount: 6000000 }).s;
const FY = /^20\d\d-\d\d\b/, tables = (d: Doc) => d.parts.flatMap((p) => p.blocks.flatMap((b) => (b.kind === 'table' ? [b] : [])));

describe('the estimate’s report on the desk (DESK-EST)', () => {
  const all = papers().filter(([id]) => /^estimate /.test(id) && !/bill of quantities|typed/.test(id));
  it('names each page on the Report’s bar in a word, with no page left unnamed or named twice', () => {
    expect(all.length).toBeGreaterThan(0);
    for (const [id, doc] of all) {
      const chips = reportPages(doc, true).marks.map((m) => m.chip ?? m.title);
      expect(chips, id).toEqual(expect.arrayContaining(['Estimate', 'Items']));
      expect(new Set(chips).size, id).toBe(chips.length);
      for (const c of chips) expect(c.length, `${id}: ${c}`).toBeLessThan(14);
    }
  });
});

describe('statements across years in ₹ lakh', () => {
  const T: Table = { unit: 'Amounts in rupees; DSCR in times', columns: [{ label: 'Particulars' }, { label: '2026-27' }, { label: '2027-28' }], rows: [
    { cells: [{ text: 'Cash available' }, { text: '40,48,359' }, { text: '59,500' }] }, { cells: [{ text: 'Tax' }, { text: '−1,25,000' }, { text: '0' }] }, { cells: [{ text: 'DSCR' }, { text: '1.14' }, { text: '1.46' }] }] };
  it('writes 40,48,359 as 40.48, 59,500 as 0.60 and leaves a ratio alone', () => {
    const t = inLakhs(T), at = (r: number, c: number) => t.rows[r].cells[c].text;
    expect([at(0, 1), at(0, 2), at(2, 1), at(2, 2)]).toEqual(['40.48', '0.60', '1.14', '1.46']);
    expect(at(1, 1).replace('−', '-')).toBe('-1.25'); expect(t.unit).toBe('Amounts in ₹ lakh; DSCR in times');
  });
  it('writes only the line that names rupees among ratios', () => {
    const t = inLakhs({ columns: [{ label: 'Ratio' }, { label: '2026-27' }, { label: '2027-28' }], rows: [{ cells: [{ text: 'Net working capital (₹)' }, { text: '12,50,000' }, { text: '13,00,000' }] }, { cells: [{ text: 'Creditor days' }, { text: '45' }, { text: '41' }] }] });
    expect(t.rows.map((r) => r.cells.map((c) => c.text))).toEqual([['Net working capital (₹ lakh)', '12.50', '13.00'], ['Creditor days', '45', '41']]);
  });
  it('keeps both copies of a table, the rupees for Excel, and says the unit once', () => {
    const d = yearsInLakh({ title: 'T', parts: [{ title: 'A', blocks: [{ kind: 'table', table: T }, { kind: 'table', table: T }] }] } as unknown as Doc), b = d.parts[0].blocks;
    expect(tables(d).filter((x) => x.again).map((x) => x.table.rows[0].cells[1].text)).toEqual(['40,48,359', '40,48,359']);
    expect(tables(d).filter((x) => x.paper).map((x) => x.table.rows[0].cells[1].text)).toEqual(['40.48', '40.48']);
    expect(b.filter((x) => x.kind === 'text' && x.text === ROUNDING_NOTE)).toHaveLength(1);
  });
  it.each(ALL)('%s: every printed lakh is its Excel rupees ÷ 1,00,000, and no year table on the page is in rupees', (_n, d) => {
    for (const p of d.parts) p.blocks.forEach((b, i) => {
      if (b.kind !== 'table') return;
      const next = p.blocks[i + 1];
      if (!b.again) { if (b.table.columns.filter((c) => FY.test(c.label)).length >= 2 && !('sheetOnly' in p && p.sheetOnly)) expect(b.table.columns[0].label === 'Rupees' || /rupees/.test(b.table.unit ?? '')).toBe(false); return; }
      if (next?.kind !== 'table' || !next.paper || !/lakh/.test(`${next.table.columns[0].label}${next.table.unit ?? ''}`)) return;
      b.table.rows.forEach((r, j) => r.cells.forEach((c, k) => {
        const n = (s: string) => Number(s.replace(/,/g, '').replace('−', '-')), out = next.table.rows[j].cells[k].text;
        if (k && /^[−-]?[\d,]+$/.test(c.text) && /^[−-]?[\d,]+\.\d\d$/.test(out)) expect(Math.abs(n(out) - n(c.text) / 1e5)).toBeLessThanOrEqual(0.00501);
      }));
    });
  });
});

describe('years on a phone', () => {
  const y = (n: number): Table => ({ columns: [{ label: '₹ lakh' }, ...Array.from({ length: n }, (_, i) => ({ label: `20${26 + i}-${27 + i} (projection)` }))], rows: [{ cells: [{ text: 'Cash' }, ...Array.from({ length: n }, () => ({ text: '40.48' }))] }] });
  it('are written 26-27, with what the year is under it', () => { const t = slimYears(y(3)); expect(t.columns.map((c) => [c.label, c.sub])).toEqual([['₹ lakh', undefined], ['26-27', 'projection'], ['27-28', 'projection'], ['28-29', 'projection']]); });
  it('stand at most five to a band up to 480 px, and fewer where the figures are long', () => {
    const short = slimYears({ ...y(11), columns: y(11).columns.map((c) => ({ label: c.label.replace(' (projection)', '') })) });
    expect(bandOf(short, 358)).toBeLessThanOrEqual(5); expect(bandOf(short, 358)).toBeGreaterThanOrEqual(4); expect(bandOf(short, 900)).toBe(8);
    const long = { ...short, rows: [{ cells: [{ text: 'Cash' }, ...Array.from({ length: 11 }, () => ({ text: '40,48,35,900' }))] }] };
    expect(bandOf(long, 358)).toBeLessThan(bandOf(short, 358));
  });
});

describe('the year chart stays upright', () => {
  const g = (n: number): Glance => ({ unit: '₹ lakh', dscr: { title: 'DSCR', level: 1.25, names: { cash: 'Cash', due: 'Debt service', ratio: 'DSCR on top', level: 'Needed', tight: 'below' },
    rows: Array.from({ length: n }, (_, i) => ({ label: `20${26 + i}-${27 + i}`, cash: 150 + i, due: 100, cashText: '1', dueText: '1', ratio: `1.${50 + i}` })) } });
  it.each([6, 7, 8, 10, 11, 13, 16])('%i years: one bar a year side by side, its ratio above it, its year short below', (n) => {
    const w = Math.max(358, n * 62), { marks } = glanceMarks(g(n), w), text = marks.filter((m): m is Extract<Mark, { k: 'text' }> => m.k === 'text');
    const ratios = Array.from({ length: n }, (_, i) => text.find((t) => t.s === `1.${50 + i}`)!), labels = Array.from({ length: n }, (_, i) => text.find((t) => t.s.endsWith(`${26 + i}-${27 + i}`))!);
    expect(ratios.every(Boolean)).toBe(true); expect(labels.every(Boolean)).toBe(true);
    ratios.forEach((r, i) => { expect(r.y).toBeLessThan(labels[i].y); if (i) { expect(r.x).toBeGreaterThan(ratios[i - 1].x); expect(labels[i].y).toBe(labels[0].y); } });
    if (n > 6) expect(labels.map((l) => l.s)).toEqual(Array.from({ length: n }, (_, i) => `${26 + i}-${27 + i}`));
  });
});

describe('the average reads the same wherever it is printed', () => {
  const said = (s: State) => { const p = preview(s), g = { average: { text: '', n: 1.5, figure: '' }, lowest: { text: '', n: 1.25, figure: '' } }; return { p, tile: glanceFigures(p, g).find((f) => /average/i.test(f.label))! }; };
  it('eleven years at ₹60 lakh: 1.51 without the last part year, 1.57 over all years beside it', () => {
    const { p, tile } = said(eleven); expect(testedOf(p)).toMatchObject({ fy: '2036-37', text: '1.51' });
    expect(tile.value).toBe('1.51'); expect(tile.note).toContain('1.57'); expect(p.average).toBe('1.57');
    const c = dscrCaseOf(eleven)!, y = c && p.verdict!.rows!.find((x) => x.id === 'average')!; expect(y && y.without!.value).toBeCloseTo(1.5069, 3);
  });
  it('a harder case never prints an average above the plain one, in the stress table and at a glance', () => {
    for (const s of [press, eleven, applyDscrSeat(press, { tenure: 84 }).s]) {
      const p = preview(s), plain = testedOf(p)?.value ?? parseFloat(p.average!) + 0.005, blocks = statementDoc(s, p, '2026-12-27')!.parts.flatMap((x) => x.blocks.flatMap((b) => (b.kind === 'side' ? b.plain : [b])));
      const tables = blocks.flatMap((b) => (b.kind === 'table' ? [b.table] : [])).filter((t) => t.rows.some((r) => /^Rate \d points? higher|^EBITDA \d+% lower/.test(r.cells[0].text)));
      expect(tables.length).toBeGreaterThan(0);
      for (const t of tables) { const at = t.columns.findIndex((c) => /^Average/.test(c.label)); for (const r of t.rows.filter((r) => /^Rate|^EBITDA/.test(r.cells[0].text))) { expect(r.cells[at].figure!.value).toBeLessThan(plain); expect(parseFloat(r.cells[at].text)).toBeCloseTo(r.cells[at].figure!.value, 1); } }
    }
  });
  it('and with no benchmark typed, where no verdict says it', () => { const { p, tile } = said({ ...eleven, target: { average: '', minimum: '' } } as unknown as State); expect(tile.value).toBe('1.51'); expect(testedOf(p)?.text).toBe('1.51'); });
});

describe('why it falls short, in words', () => {
  it('the press over five years: the instalments’ share of the cash, and the tenure', () => {
    expect(diagnosisOf(dscrCaseOf(press)!)).toBe('Loan instalments of ₹10.44 L take 88% of the ₹11.91 L cash flow in 2027-28. A tenure of 5 years is too short for this loan.');
  });
  /* Cash of 11,90,925 less 20,000 × 12 = 2,40,000 is 9,50,925, against 10,43,636 of instalments (12 × ₹86,970, and the rounding
   * of an exact EMI): 0.91 times. */
  it('₹20,000 per month drawn: what is left after them, never the cash before (UX-100)', () => {
    const drawn = { ...press, drawings: '20,000' } as State;
    expect(diagnosisOf(dscrCaseOf(drawn)!)).toBe('After ₹2.40 L of drawings, cash flow is ₹9.51 L in 2027-28, short of the ₹10.44 L loan instalments. A tenure of 5 years is too short for this loan.');
    // Rahul's own figure, ₹8.91 L, is ₹25,000 a month: 11,90,925 − 3,00,000.
    expect(diagnosisOf(dscrCaseOf({ ...drawn, drawings: '25,000' } as State)!)).toContain('After ₹3.00 L of drawings, cash flow is ₹8.91 L in 2027-28, short of the ₹10.44 L loan instalments.');
    // Drawings the cash can bear are still taken first, and said.
    expect(diagnosisOf(dscrCaseOf({ ...drawn, drawings: '5,000' } as State)!)).toBe('After ₹60,000 of drawings, loan instalments of ₹10.44 L take 92% of the ₹11.31 L cash flow in 2027-28. A tenure of 5 years is too short for this loan.');
  });
  it('nothing once both benchmarks are met', () => { const s = applyDscrSeat(press, { tenure: 84 }).s; expect(diagnosisOf(dscrCaseOf(s)!)).toBeUndefined(); });
});

describe('a move on the trial line', () => {
  it('says what moved with its unit, on the DSCR and the project report', () => {
    expect(movesOf(dscrCaseOf(press)!, { tenure: 84, amount: 6000000 }).map((m) => m.brief)).toEqual(['Loan ₹40 L → ₹60 L', 'Tenure 60 → 84m']);
    expect(briefMove({ key: 'tenure', label: 'Tenure', was: '60', now: '84' } as Parameters<typeof briefMove>[0])).toBe('Tenure 60 → 84m');
    expect(briefMove({ key: 'loan.moratoriumMonths', label: 'Moratorium', was: '', now: '6' } as Parameters<typeof briefMove>[0])).toBe('Moratorium none → 6m');
  });
});

describe('the report’s chips', () => {
  it.each(ALL)('%s: no chip is longer than a phone holds', (_n, d) => { for (const x of reportPages(d, true).marks) expect((x.chip ?? x.mark ?? '').length, x.chip ?? x.mark).toBeLessThanOrEqual(15); });
  it('says Particulars, and the page keeps its whole heading', () => {
    const d = statementDoc(press, preview(press), '2026-12-27')!, x = reportPages({ ...d, parts: [...d.parts, { name: 'Borrower and loan particulars', blocks: [] }] }, true).marks.find((p) => p.chip === 'Particulars');
    expect(x?.title).toBe('Borrower and loan particulars');
  });
});
