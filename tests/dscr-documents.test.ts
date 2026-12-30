import { describe, expect, it } from 'vitest';
import { dscrDocuments, type DscrPapersCase } from '../engine/dscr-documents';
import DATA from '../engine/data/dscr-documents.json';
import { statementDoc } from '../site/src/dscr/document';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { previewOf } from '../site/src/dscr/worked';
import { xlsxOf } from '../site/src/doc/xlsx';
import { formulaParts, proofs, workbook } from '../scripts/read-doc.mjs';

/** DESK-DSCR: the documents to submit, by what the case holds, and the workbook's ties: A ÷ B, Total A ÷ Total B, and the debts added up. */
const listed = (over: Partial<DscrPapersCase> = {}) => {
  const d = dscrDocuments({ first: '2027-28', last: '2031-32', ...over });
  return { ids: d.groups.flatMap((g) => g.rows.map((r) => r.id)), text: JSON.stringify(d), groups: d.groups };
};

describe('the documents to submit follow the case', () => {
  it('always asks the returns, the accounts, the bank statements and the basis of the projections, filled in with the years', () => {
    const x = listed();
    expect(x.ids).toEqual(expect.arrayContaining(['accounts', 'itr', 'current', 'bank', 'basis', 'worth', 'kyc', 'constitution']));
    expect(x.text).toContain('from 2027-28 to 2031-32');
  });
  it('asks an existing loan’s sanction letter and repayment track only where one runs, and the limit’s only with its interest', () => {
    expect(listed().ids).not.toEqual(expect.arrayContaining(['sanctions']));
    expect(listed().groups.map((g) => g.id)).not.toContain('debt');
    expect(listed({ existing: true }).ids).toEqual(expect.arrayContaining(['sanctions', 'track']));
    expect(listed({ existing: true }).ids).not.toContain('wc');
    expect(listed({ workingCapital: true }).ids).toContain('wc');
  });
  it('asks quotations for assets bought, the drawings’ statement in rupees where they are deducted, never for nil', () => {
    expect(listed().ids).not.toContain('quotations');
    expect(listed({ newAsset: true }).ids).toContain('quotations');
    expect(listed({ drawings: 0 }).ids).not.toContain('drawings');
    expect(listed({ borrower: 'proprietor', drawings: 480000 }).text).toContain('₹4,80,000 per year');
  });
  it('asks each kind of borrower its own constitution papers', () => {
    const own = (b?: string) => listed(b ? { borrower: b } : {}).ids.filter((x) => ['deed', 'company', 'constitution'].includes(x));
    expect([own(), own('proprietor'), own('firm'), own('company')]).toEqual([['constitution'], [], ['deed'], ['company']]);
    expect(listed({ borrower: 'firm' }).text).toContain('each partner');
    expect(listed({ borrower: 'company' }).text).toContain('each director');
  });
  it('leaves no word unfilled in any case, and gives every row a source the file names', () => {
    for (const b of [undefined, 'proprietor', 'firm', 'company']) for (const on of [false, true])
      expect(listed({ borrower: b, existing: on, workingCapital: on, newAsset: on, ownFigures: on, drawings: on ? 1 : 0 }).text).not.toMatch(/\{\w+\}|undefined|NaN/);
    for (const g of DATA.groups) for (const r of g.rows) expect(Object.keys(DATA.sources), r.id).toContain(r.from);
  });
});

type Proof = { sheet: string; cell: string; kind: string; formula: string; value: number; worked: number };
const NAMED = { borrower: 'Example Traders', lender: 'Any bank' };

describe('the workbook ties each DSCR to its two sides', () => {
  it.each(DSCR_EXAMPLES.map((e) => [e.case.id, e] as const))('%s: every year’s A ÷ B, and Total A ÷ Total B the average', async (_, e) => {
    const c = e.make('2026-12'), s = { ...c.s, doc: { ...c.s.doc, ...NAMED } }, p = previewOf(s);
    const bytes = xlsxOf(statementDoc(s, p, '2026-12-27')!, new Date('2026-12-27T06:00:00Z'));
    expect(await formulaParts(bytes)).toEqual([]);
    const book = (await workbook(bytes)) as { sheet: string; data: unknown[][] }[], found = (await proofs(bytes)) as Proof[];
    const data = book.find((x) => x.sheet === 'DSCR statement')!.data, on = found.filter((f) => f.sheet === 'DSCR statement');
    const checked = (col: number, label: RegExp, from: number) => { // the check's own row under the table: nil, and nil worked again
      const at = data.findIndex((r, i) => i > from && typeof r[0] === 'string' && label.test(r[0])), cell = `${String.fromCharCode(65 + col)}${at + 1}`, f = on.find((x) => x.cell === cell);
      return !!f && f.kind === 'check' && f.value === 0 && f.worked === 0;
    };
    // The projected statement is the last on the sheet: the audited years, when there are any, stand above it.
    const last = (label: string) => data.map((r) => r[0]).lastIndexOf(label), at = last('DSCR (A ÷ B)'), a = last('Cash available (A)'), b = last('Debt service (B)');
    const cols = data[at].map((v, i) => (i && typeof v === 'number' ? i : 0)).filter(Boolean);
    expect(cols.length).toBe(p.statement!.years.length + 1); // each year, and the total
    for (const i of cols) {
      expect(checked(i, /^DSCR: against A ÷ B$/, at), `column ${i}`).toBe(true);
      // Worked again from the two figures printed above it, never from the formula.
      expect(Number(data[at][i])).toBeCloseTo(Number(data[a][i]) / Number(data[b][i]), 9);
    }
    expect(data.find((r) => r[0] === 'Average DSCR, all years' || r[0] === 'Average DSCR')![1]).toBeCloseTo(Number(data[at][cols[cols.length - 1]]), 2);
    // The proposed and the existing loans' debt service add up to (B) in every year, each total checked by a formula.
    const debts = p.stack?.debts;
    expect(!!debts).toBe(e.case.id === 'machine' || e.case.id === 'firm');
    if (debts) {
      const due = data.findIndex((r) => r[0] === 'Total debt service'), owed = data.findIndex((r) => r[0] === 'Total outstanding');
      expect(due).toBeGreaterThan(b);
      debts.years.forEach((y, k) => {
        const i = k + 1, [x, o, t] = [due - 2, due - 1, due].map((r) => Number(data[r][i]));
        expect(x + o).toBeCloseTo(t, 6);
        expect(t).toBeCloseTo(Number(data[b][i]), 6);
        expect(x).toBeCloseTo(y.n.proposed, 6);
        expect(Number(data[owed - 2][i]) + Number(data[owed - 1][i])).toBeCloseTo(Number(data[owed][i]), 6);
        expect(checked(i, /^Total debt service: against its lines$/, due)).toBe(true);
        expect(checked(i, /^Total outstanding: against its lines$/, owed)).toBe(true);
      });
    }
  });
});
