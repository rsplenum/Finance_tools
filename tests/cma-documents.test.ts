import { describe, expect, it } from 'vitest';
import { cma, type Cma } from '../engine/cma';
import { cmaDocuments } from '../engine/cma-documents';
import DATA from '../engine/data/cma-documents.json';
import { CHECKS_HEAD } from '../site/src/doc/proofs';
import { cmaDoc } from '../site/src/cma/document';
import { emptyState, exampleState, inputOf, preview, type CmaState } from '../site/src/cma/model';
import { xlsxOf } from '../site/src/doc/xlsx';
import type { Doc } from '../site/src/doc/doc';
import { formulaParts, proofs, workbook } from '../scripts/read-doc.mjs';

/** DESK-CMA: the documents to submit, by what the proposal is, and the workbook's two tie checks. Case K seeks ₹95 lakh. */
const stateK = (over: Partial<CmaState> = {}): CmaState => ({ ...exampleState(emptyState(2026)), doc: { name: 'K Steel Furniture Pvt Ltd', preparedBy: '', lender: '' }, ...over });
const K = inputOf(stateK());
const listed = (over: Partial<typeof K>) => { const x = { ...K, ...over }, d = cmaDocuments(cma(x) as Cma, x); return { ...d, ids: d.groups.flatMap((g) => g.rows.map((r) => r.id)), text: JSON.stringify(d) }; };

describe('the documents to submit follow the proposal', () => {
  it('a fresh limit asks no sanction letter; a renewal does; an enhancement asks the reason for the increase, in rupees', () => {
    const fresh = listed({ existingLimit: 0 }), renewal = listed({ existingLimit: 9500000 }), more = listed({ existingLimit: 7000000 });
    expect([fresh.proposal, renewal.proposal, more.proposal]).toEqual(['fresh', 'renewal', 'enhancement']);
    expect(fresh.ids).not.toContain('sanction');
    expect(renewal.ids).toContain('sanction');
    expect(renewal.ids).not.toContain('higher');
    expect(more.ids).toEqual(expect.arrayContaining(['sanction', 'higher']));
    // 95 less 70.
    expect(more.text).toContain('₹25,00,000');
    for (const x of [fresh, renewal, more]) {
      expect(x.ids).toEqual(expect.arrayContaining(['accounts', 'gst', 'stock', 'debtors']));
      expect(x.text).not.toMatch(/\{\w+\}|undefined|NaN/);
    }
  });
  it('asks a letter of subordination only where the promoters’ loans count as quasi-equity, and title papers only where property is offered', () => {
    expect(listed({}).ids).not.toContain('subordination');
    const q = listed({ quasiEquity: true });
    expect(q.ids).toContain('subordination');
    expect(q.text).toContain('₹15,00,000');
    expect(listed({ collateral: 0 }).ids).not.toContain('deeds');
    expect(listed({ collateral: 5000000 }).ids).toEqual(expect.arrayContaining(['deeds', 'valuation']));
  });
  it('gives every row a source the file names and dates', () => {
    const known = Object.keys(DATA.sources);
    for (const g of DATA.groups) for (const r of g.rows) expect(known, r.id).toContain(r.source);
  });
});

describe('the workbook ties each year', () => {
  const quasi = stateK({ quasi: true }), diverted = stateK();
  diverted.figures = { ...diverted.figures, proj: { ...diverted.figures.proj, bankWc: '1,25,00,000', netBlock: '1,40,00,000' } };
  it.each([['case K', stateK()], ['case K with quasi-equity', quasi], ['case K with fixed assets bought from the limit', diverted]] as [string, CmaState][])('%s', async (_, s) => {
    const p = preview(s);
    expect(p.view, JSON.stringify([p.needs, p.blocked])).toBeTruthy();
    const bytes = xlsxOf(cmaDoc(s, p, '2026-12-26') as Doc, new Date('2026-12-26T06:00:00Z'));
    expect(await formulaParts(bytes)).toEqual([]);
    const book = (await workbook(bytes)) as { sheet: string; data: unknown[][] }[], found = (await proofs(bytes)) as { sheet: string; cell: string; kind: string; value: number; worked: number }[];
    for (const [sheet, label, years] of [['Forms II and III', /^Total assets: against total liabilities/, 5], ['Forms IV to VI', /^Form III increase in net working capital/, 4]] as [string, RegExp, number][]) {
      const data = book.find((x) => x.sheet === sheet)!.data;
      expect(data.some((r) => r[0] === CHECKS_HEAD)).toBe(true);
      const at = data.findIndex((r) => typeof r[0] === 'string' && label.test(r[0]));
      expect(at, `${sheet}: ${label}`).toBeGreaterThan(0);
      const here = found.filter((f) => f.sheet === sheet && f.cell.replace(/\D/g, '') === String(at + 1));
      expect(here.length).toBe(years);
      expect(here.every((f) => f.kind === 'check' && f.value === 0 && f.worked === 0)).toBe(true);
    }
  });
});
