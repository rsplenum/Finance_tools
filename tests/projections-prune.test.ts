import { describe, expect, it } from 'vitest';
import { docText, type Doc } from '../site/src/doc/doc';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { HEADS, type HeadId } from '../engine/cma';
import { projDoc } from '../site/src/projections/document';
import { asksTermLoans, choicesOf, emptyState, inputOf, preview, rulesFor, type ProjState } from '../site/src/projections/model';
import { docxLines, pdfPages, workbook } from '../scripts/read-doc.mjs';
import { P_LAST, Q_BEFORE, Q_LAST } from './proj-cases';

/*
 * Rahul (28-11-2026, PR #295): "Every initial choice the user makes should dictate what down the line choices he should
 * be served with. Initial choices should eliminate irrelevant choices for the selected scenario." Each early choice on
 * the projections page and what it rules out (the list is in docs/rows/PROJ1.md, PROJ1b): this walks every one of them,
 * the books' kind, who runs the business, a term loan owed or none, bank borrowing or none (24 cases), and asserts that
 * what a choice rules out is absent from the page's How, its More options, the inputs the engine reads, and the PDF, Word
 * and Excel copies. No figure is asserted here: the cases' figures are tests/projections*.test.ts's, worked by hand.
 */
const text = (b: Record<HeadId, number>) => Object.fromEntries(HEADS.map((h) => [h.id, String(b[h.id])])) as Record<HeadId, string>;
const base = emptyState(2026);
const MADE = new Date(2026, 10, 28);
type Kind = 'yes' | 'no'; type Who = 'proprietor' | 'firm' | 'company'; type Owed = 'some' | 'none';

/** Case P (audited) or Q (two unaudited years), with last year's term loans, and every year's bank borrowing, taken to
 * nil where asked. What is taken out goes to the promoters' loans, so each year still balances. A rate the books cannot
 * give is typed, as the page asks; the term loans' rate and instalment are typed in every case to see them ignored. */
function caseOf(audited: Kind, borrower: Who, tl: Owed, bank: Owed): ProjState {
  const books = audited === 'yes' ? { before: base.books.before, last: { ...P_LAST } } : { before: { ...Q_BEFORE }, last: { ...Q_LAST } };
  const years = audited === 'yes' ? [books.last] : [books.last, books.before as Record<HeadId, number>];
  if (tl === 'none') { books.last.promoterLoans += books.last.termLoans; books.last.termLoans = 0; books.last.tlDue12 = 0; }
  if (bank === 'none') for (const y of years) { y.promoterLoans += y.bankWc; y.bankWc = 0; }
  return {
    ...base, audited, borrower, growth: '10', ...(audited === 'yes' ? { estSales: '2.16 Cr' } : {}),
    books: { before: audited === 'yes' ? base.books.before : text(books.before as Record<HeadId, number>), last: text(books.last) },
    tlRate: '11', tlEmi: '60000', wcRate: bank === 'none' ? '10' : '',
    doc: { name: 'Sample Metals', lender: '', preparedBy: '' },
  };
}

/** What each choice rules out, as words that must not be said anywhere for it. */
const OUT = {
  audited: { yes: ['two years', 'two unaudited years'], no: ['one year’s books', 'one year\'s books', 'Audited books give one year', 'read on the year\'s end', 'at its end, so it overstates'] },
  borrower: {
    proprietor: ['firm or LLP', 'a company', '115BAA', 'flat rate'],
    firm: ['proprietor', 'slab rates', 'a company', '115BAA'],
    company: ['proprietor', 'slab rates', 'firm or LLP'],
  },
  termLoans: { none: ['Term loans repaid', 'Repaid as your books say', 'Each year repays what last year\'s books show due', 'Term loans’ rate', 'Monthly instalment on all the term loans', 'loans’ rates and instalment'], some: [] as string[] },
  bank: { none: ['else last year\'s bank borrowing', 'Interest at last year\'s rate'], some: ['no borrowing in the books to read one from'] },
} as const;

/** A label the working's tables also use, for a past year's figures, so absent only from the facts and the words. */
const WORKING: string[] = ['Term loans repaid'];

const CASES = (['yes', 'no'] as Kind[]).flatMap((a) => (['proprietor', 'firm', 'company'] as Who[]).flatMap((w) =>
  (['some', 'none'] as Owed[]).flatMap((t) => (['some', 'none'] as Owed[]).map((b) => [a, w, t, b] as const))));

describe('each early choice rules out what does not apply to it (Rahul, 28-11-2026)', () => {
  it('walks all 24 cases', () => expect(CASES.length).toBe(24));

  it.each(CASES)('books audited %s, run by a %s, term loans %s, bank borrowing %s: the page says nothing ruled out', (a, w, t, b) => {
    const s = caseOf(a, w, t, b), p = preview(s);
    expect(choicesOf(s)).toEqual({ audited: a, borrower: w, termLoans: t, bank: b, other: 'some' });
    expect(p.needs).toEqual([]);
    const how = rulesFor(s).map((r) => `${r.what}: ${r.brief}. ${r.shown}`).join('\n');
    // Expert's heads (MODE2) show the term loans' boxes only when asksTermLoans, checked below.
    const said = how;
    for (const out of [...OUT.audited[a], ...OUT.borrower[w], ...OUT.termLoans[t], ...OUT.bank[b]]) expect(said, out).not.toContain(out);
    // The term loans' boxes are neither shown nor read once the books show none owed.
    expect(asksTermLoans(s)).toBe(t === 'some');
    const x = inputOf(s);
    expect([x.tlRatePct, x.tlEmi]).toEqual(t === 'some' ? [11, 60000] : [undefined, undefined]);
    expect(rulesFor(s).some((r) => r.id === 'loans')).toBe(t === 'some');
    // Both cases' books hold other income, so the rule that keeps it apart from a loss is said.
    expect(rulesFor(s).some((r) => r.id === 'otherIncome')).toBe(true);
  });

  // The papers, for the cases at each end of every choice: the same words left out of the PDF, the Word copy and the workbook.
  const ENDS = [['yes', 'proprietor', 'none', 'none'], ['no', 'firm', 'some', 'some'], ['yes', 'company', 'some', 'none'], ['no', 'company', 'none', 'some']] as const;
  it.each(ENDS)('the papers too: audited %s, a %s, term loans %s, bank borrowing %s', async (a, w, t, b) => {
    const s = caseOf(a, w, t, b), d = projDoc(s, preview(s), '2026-11-28') as Doc;
    const pdf = (await pdfPages(pdfOf(d, MADE))).join('\n'), word = (await docxLines(docxOf(d, MADE))).lines.join('\n');
    const cells = JSON.stringify(await workbook(xlsxOf(d, MADE)));
    // The working is never cut (lender-documents): a funds flow's "Term loans repaid" row stays for a typed year that
    // repaid them, so that label is looked for outside the tables, in the facts, and everything else everywhere.
    const outside = JSON.stringify(d.parts.flatMap((x) => x.blocks.filter((k) => k.kind !== 'table')));
    for (const out of [...OUT.audited[a], ...OUT.borrower[w], ...OUT.termLoans[t], ...OUT.bank[b]])
      if (WORKING.includes(out)) expect(outside, out).not.toContain(out);
      else expect([pdf.includes(out), word.includes(out), cells.includes(out)], out).toEqual([false, false, false]);
    // The tax rule the choice sets is a stated assumption, kept on the page (D-DOC-36); the tax it works out is on the paper,
    // so the absence above is not an empty paper.
    // ("firm or LLP" is the answer read back, so only the two rules' own words are looked for.)
    const rule = w === 'proprietor' ? 'slab rates' : w === 'company' ? '115BAA' : '';
    if (rule) expect([pdf.includes(rule), word.includes(rule), cells.includes(rule)], rule).toEqual([false, false, false]);
    expect(docText(d)).toMatch(/^Tax \| [\d,]+/m);
  });

  it('two unaudited years, the loans cleared by last year\'s end: no rate asked for loans no longer owed', () => {
    const s = { ...caseOf('no', 'firm', 'none', 'some'), tlRate: '' };
    // Last year's interest nil, the loans cleared: the books give no rate, and before this rule it was asked for.
    const t = { ...s, books: { ...s.books, last: { ...s.books.last, tlInterest: '0' } } };
    expect(asksTermLoans(t)).toBe(false);
    expect(preview(t).needs).toEqual([]);
  });

  // The review of 05:58 (comment 7234996423): all other income is taken as not the business's, so a business loss is never
  // set off against it, and that errs high on tax: a stated assumption with its reason. Books with none drop it.
  it.each(['yes', 'no'] as Kind[])('other income: said as an assumption with its reason on the page, left out when the books show none, and never on a paper (audited %s; D-DOC-36)', async (a) => {
    const s = caseOf(a, 'firm', 'some', 'some');
    const said = rulesFor(s).find((r) => r.id === 'otherIncome');
    expect(said?.brief).toBe('Not counted as business income');
    expect(said?.reason).toContain('the tax shown may be a little high');
    // None in any year typed: the same profit, the other income moved into sales, so the years still join.
    const moved = (y: Record<HeadId, string>) => ({ ...y, sales: String(Number(y.sales) + Number(y.otherIncome)), otherIncome: '0' });
    const none = { ...s, books: { before: a === 'no' ? moved(s.books.before) : s.books.before, last: moved(s.books.last) } };
    expect(choicesOf(none).other).toBe('none');
    expect(preview(none).needs).toEqual([]);
    expect(rulesFor(none).some((r) => r.id === 'otherIncome')).toBe(false);
    const papers = async (x: ProjState) => {
      const d = projDoc(x, preview(x), '2026-11-28') as Doc, out = 'Other income, against a loss';
      const pdf = (await pdfPages(pdfOf(d, MADE))).join('\n'), word = (await docxLines(docxOf(d, MADE))).lines.join('\n');
      const cells = JSON.stringify(await workbook(xlsxOf(d, MADE)));
      return [pdf.includes(out), word.includes(out), cells.includes(out)];
    };
    expect(await papers(s)).toEqual([false, false, false]);
    expect(await papers(none)).toEqual([false, false, false]);
    // A year typed with it, the other year without, still keeps it apart.
    if (a === 'no') expect(choicesOf({ ...none, books: { ...none.books, before: s.books.before } }).other).toBe('some');
  });

  it('a blank box settles nothing: the general rule shows until the books are typed', () => {
    const s = { ...base, audited: 'yes', borrower: 'firm' } as ProjState;
    expect(choicesOf(s)).toEqual({ audited: 'yes', borrower: 'firm', termLoans: '', bank: '', other: '' });
    expect(rulesFor(s).some((r) => r.id === 'loans')).toBe(true);
    expect(asksTermLoans(s)).toBe(false);
  });
});
