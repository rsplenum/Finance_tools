/**
 * The eligibility paper as issued, on a salaried borrower (bonus, rent, a co-applicant, three existing loans) and a
 * proprietor (depreciation and the interest already deducted added back): each printed line of the proof and of the
 * sensitivity table against rupees worked by hand and against the engine, and every PDF page on its A4 sheet, with no
 * line outside the margins, no table's row past them, and no heading left alone at a page's foot (ELIG-PAPER6).
 */
import { describe, expect, it } from 'vitest';
import { checkedEligibility } from '../engine/eligibility-check';
import type { EligInput } from '../engine/eligibility';
import { coverPlan } from '../site/src/doc/cover-art';
import type { Doc } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { reportOf } from '../site/src/doc/sheets';
import { wearing } from '../site/src/doc/worn';
import { eligibilityDoc } from '../site/src/eligibility/document';
import { ceilingLine } from '../site/src/eligibility/Cockpit';
import { pdfLines, pdfPages } from '../scripts/read-doc.mjs';
import { ELIG_CASES, HOME_BONUS, HOME_BOOKS } from './elig-cases';
import { paperReads } from './elig-reads';

const DAY = new Date('2026-12-14T10:00:00'), inr = (n: number) => Math.round(n).toLocaleString('en-IN');
const made = (i: EligInput) => { const e = checkedEligibility(i); return { doc: eligibilityDoc(i, e, '2026-12-14')!, reads: paperReads(i, e)! }; };
/** Every table's rows as printed: the first cell and the last figure. */
const rowsOf = (d: Doc) => d.parts.filter((p) => !p.sheetOnly).flatMap((p) => p.blocks.flatMap((b) => (b.kind === 'table' ? b.table.rows.map((r) => r.cells.map((c) => c.text.replace(/₹/g, ''))) : [])));

const CASES: [string, EligInput, Record<string, string>, [string, string][]][] = [
  // Salary 15,00,000 + 6,00,000 a year, bonus and rent at their share after tax. Surplus 1,11,742 at 838.41 a lakh = 1,33,27,000; 80% of 90 lakh; 90 + 6 − 20 lakh.
  ['a salaried borrower', HOME_BONUS, { 'Total monthly income counted': '1,86,742', 'Surplus available for the new EMI': '1,11,742', 'Loan supported by income': '1,33,27,000', 'Loan supported by property (lowest of the above)': '72,00,000', 'Loan needed for the purchase': '76,00,000', 'Maximum eligible loan (lowest of the above)': '72,00,000' },
    [['Value −10%', '64,80,000'], ['Value −20%', '57,60,000']]],
  // (14,00,000 + 2,40,000 − 1,50,000) ÷ 12 + 15,000 = 1,39,167; less 50,000, 25,000 and 12,000 = 52,167, at 884.58 a lakh = 58,97,000; 80% of 80 lakh; 80 + 5 − 25 lakh.
  ['a proprietor', HOME_BOOKS, { 'Total monthly income counted': '1,39,167', 'Surplus available for the new EMI': '52,167', 'Loan supported by income': '58,97,000', 'Loan supported by property (lowest of the above)': '64,00,000', 'Loan needed for the purchase': '60,00,000', 'Maximum eligible loan (lowest of the above)': '58,97,000' },
    [['Rate +1%, to 10%', '54,86,000'], ['Rate +2%, to 11%', '51,19,000'], ['Income −10%', '43,24,000'], ['Income −20%', '33,68,000'], ['Value −10%', '57,60,000'], ['Value −20%', '51,20,000']]],
];

describe.each(CASES)('the eligibility paper on its pages, %s', (_name, input, byHand, stressed) => {
  const { doc, reads } = made(input), rows = rowsOf(doc);
  it('prints the proof to the rupee: by hand, and as the engine has it', () => {
    for (const [label, sum] of Object.entries(byHand)) expect(rows.find((r) => r[0] === label)?.at(-1), label).toBe(sum);
    const p = reads.proof!, last = (label: string) => rows.find((r) => r[0] === label)?.at(-1);
    expect([last('Total monthly income counted'), last('Surplus available for the new EMI'), last('Loan supported by income'), last('Maximum eligible loan (lowest of the above)')]).toEqual([p.income, p.surplus, p.byIncome, p.loan].map(inr));
    // The lines above each total add to it.
    expect(p.incomes.reduce((a, x) => a + x.amount, 0)).toBe(p.income);
    expect(p.most - p.loans.reduce((a, x) => a + x.amount, 0)).toBe(p.surplus);
    expect(Math.min(...p.steps.map((s) => s.amount))).toBe(p.loan);
  });
  it('prints every stress to the rupee: the EMI, the eligible loan and what it is reduced by', () => {
    const at = (k: string) => rows.find((r) => r[0].startsWith(k))!;
    for (const [label, loan] of stressed) expect(at(label), label).toContain(loan);
    for (const s of reads.stress!.rows) {
      const row = s.id === 'base' ? undefined : at(`${{ rate: 'Rate +', income: 'Income −', value: 'Value −' }[s.id]}${s.by}%`);
      if (!row) continue;
      expect(row).toContain(inr(s.emi)); expect(row).toContain(inr(s.eligible));
      if (s.cut) expect(row.at(-1)).toContain(inr(s.cut));
    }
  });
  it('keeps every line of the PDF inside its margins, and no heading at a page’s foot', async () => {
    const pages = await pdfLines(pdfOf(doc, DAY)), heads = new Set(doc.parts.flatMap((p) => p.blocks.flatMap((b) => (b.kind === 'heading' || b.kind === 'title' ? [b.text] : []))));
    expect(pages.length).toBeGreaterThanOrEqual(5); expect(pages.length).toBeLessThanOrEqual(8);
    pages.slice(1).forEach((lines, k) => {
      const off = lines.filter((l) => l.left < 50 || l.right > 546 || l.y < 20 || l.y > 822).map((l) => `page ${k + 1}: ${l.text}`);
      expect(off).toEqual([]);
      const body = lines.filter((l) => !/^Prepared using|^Page |^\d+$/.test(l.text) && l.y > 48);
      expect(heads.has(body.at(-1)!.text.replace(/^0(\d) /, '$1. ')), body.at(-1)!.text).toBe(false);
    });
  });
});

it.each(Object.entries(ELIG_CASES))('no page ends on a heading, nor on the name of a group whose rows are overleaf: %s', async (_name, input) => {
  const { doc } = { doc: eligibilityDoc(input, checkedEligibility(input), '2026-12-14')! }, names = new Set(doc.parts.flatMap((p) => p.blocks.flatMap((b) => (b.kind === 'heading' ? [b.text] : b.kind === 'table' ? b.table.rows.filter((r) => r.kind === 'head' && r.cells.length === 1).map((r) => r.cells[0].text) : []))));
  const ends = (await pdfLines(pdfOf(doc, DAY))).slice(1).map((lines) => lines.filter((l) => !/^Prepared using|^Page /.test(l.text)).at(-1)!.text);
  expect(ends.filter((x) => names.has(x))).toEqual([]);
});

describe('a cover put on the paper', () => {
  const { doc } = made(HOME_BONUS);
  for (const style of ['colour', 'line', 'minimal'] as const) it(`${style}: the paper under it is the same paper, page for page`, async () => {
    const worn = wearing(doc, { style, trade: 'home' } as never, 'none'), plain = await pdfPages(pdfOf(doc, DAY)), pages = await pdfPages(pdfOf(worn, DAY));
    expect(pages.slice(1)).toEqual(plain.slice(1));
    expect(reportOf(worn, true).sheets.length).toBe(plain.length);
    expect(wearing(doc, { style, trade: 'home' } as never, 'none')).toBe(worn);
  });
  it('keeps the unpaid pages locked in a drawn cover', () => {
    const free = { ...doc, preview: true } as Doc, worn = wearing(free, { style: 'colour', trade: 'home' } as never, 'none'), a = reportOf(free), b = reportOf(worn);
    expect(a.sheets.some((s) => s.locked)).toBe(true);
    expect(b.sheets.map((s) => !!s.locked)).toEqual(a.sheets.map((s) => !!s.locked));
    for (const s of b.sheets) if (s.locked) expect(s.frags).toEqual([]);
  });
  it('says each of its lines once and keeps them on the sheet, whatever the name’s length', () => {
    for (const art of ['home', 'car', 'money'] as const) for (const style of ['colour', 'line', 'minimal'] as const) for (const title of ['A B', 'Thiruvananthapuram Venkataraghavan Subramaniam', 'Home loan eligibility']) {
      const p = coverPlan(art as never, style, { kicker: 'Loan eligibility statement', title, lines: ['Bank: A bank'], facts: [['Prepared on', '14-12-2026']], loan: 'Home loan of ₹72,00,000' } as never), said = p.words.map((w) => w.t);
      expect(new Set(said).size, said.join(' | ')).toBe(said.length);
      expect(said.join(' ')).toContain(title.split(' ')[0]);
      for (const w of p.words) { expect(w.x).toBeGreaterThanOrEqual(0); expect(w.y).toBeGreaterThanOrEqual(0); expect(w.y + w.size).toBeLessThanOrEqual(842); }
    }
  });
});

describe('a loan at its ceiling', () => {
  const nil = { beyond: false, room: 0 } as never, some = { beyond: false, room: 3 } as never;
  it('says why there is no room left, never "+0.0%"', () => {
    expect(ceilingLine(HOME_BOOKS, { rate: nil, income: nil } as never)).toMatch(/^This is the highest loan your income supports, so any rise in the interest rate or drop in your income reduces it\./);
    expect(ceilingLine(HOME_BONUS, { rate: some, income: some, value: nil } as never)).toMatch(/^This is the most a bank can lend on this property \(the LTV limit\)/);
    expect(ceilingLine(HOME_BONUS, { rate: some, income: some, value: some } as never)).toBeUndefined();
  });
});
