/**
 * The words-only pictures drawn on the project report's paper (PAPER2b, after SPEC4's chapters 3 to 5 and Annex B): the
 * steps as a flow, the buyers by how firm they are, the months to the first sale, the price bands, and the photographs'
 * frames. The months and prices are read back only to place a bar (site/src/report/places.ts); every word of the table
 * stays on the drawing, the Word and Excel copies keep the table, and a picture that cannot be read or fit is its table.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { docText, drawingText, type Block, type Doc, type Drawing } from '../site/src/doc/doc';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { readAll, reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { preview, type ReportState } from '../site/src/report/model';
import { monthOf, monthsOf, priceOf } from '../site/src/report/places';
import { UNREAD_LINE, paperFromTree } from '../site/src/report/paper';
import type { Composed } from '../engine/report-compose';
import { docxLines, pdfPages } from '../scripts/read-doc.mjs';

const TODAY = '2026-10-15', MADE = new Date('2026-10-15T10:00:00Z');
type DrawingBlock = Extract<Block, { kind: 'drawing' }>;
const drawings = (doc: Doc) => doc.parts.flatMap((p) => p.blocks).filter((b): b is DrawingBlock => b.kind === 'drawing');
const of = <K extends Drawing['kind']>(doc: Doc, k: K) => drawings(doc).find((b) => b.drawing.kind === k) as DrawingBlock & { drawing: Extract<Drawing, { kind: K }> };
const words = (t: string) => t.replace(/[·|]/g, ' ').split(/\s+/).filter(Boolean);

describe('where a mark sits: months and prices read back from the words (places.ts)', () => {
  it('months: with a year, without one, as numbers, and "may" only as a month', () => {
    expect(monthsOf('October 2026')).toEqual([monthOf(2026, 9)]);
    expect(monthsOf('Nov 2026 to Jan 2027')).toEqual([monthOf(2026, 10), monthOf(2027, 0)]);
    // A month with no year takes the next one's (a year less when later in the year), else follows the month before.
    expect(monthsOf('Nov to Jan 2027')).toEqual([monthOf(2026, 10), monthOf(2027, 0)]);
    expect(monthsOf('Jan to Feb', monthOf(2026, 10))).toEqual([monthOf(2027, 0), monthOf(2027, 1)]);
    expect(monthsOf('Dec', monthOf(2026, 10))).toEqual([monthOf(2026, 11)]);
    expect(monthsOf('03-2027')).toEqual([monthOf(2027, 2)]);
    expect(monthsOf('Sept. 2027')).toEqual([monthOf(2027, 8)]);
    expect(monthsOf('it may slip', monthOf(2026, 10))).toEqual([]);
    expect(monthsOf('May', monthOf(2026, 10))).toEqual([monthOf(2027, 4)]);
    expect(monthsOf('may 2027')).toEqual([monthOf(2027, 4)]);
    // Nothing to place: no month, or a month with no year and nothing before it.
    expect(monthsOf('Month 3 of the plan')).toEqual([]);
    expect(monthsOf('Jan to Mar')).toEqual([]);
  });

  it('prices: a band, an open band either way, a mark, lakh, and a pack size that is not a price', () => {
    expect(priceOf('₹160 to ₹200 a kg, sold loose')).toEqual({ lo: 160, hi: 200, unit: 'kg' });
    expect(priceOf('Above ₹400 a kg')).toEqual({ lo: 400, hi: 400, open: true, unit: 'kg' });
    expect(priceOf('Below ₹150 per kg')).toEqual({ lo: 0, hi: 150, unit: 'kg' });
    expect(priceOf('₹220 a kg')).toEqual({ lo: 220, hi: 220, unit: 'kg' });
    expect(priceOf('₹240 to ₹320 a kg in 200 g packs')).toEqual({ lo: 240, hi: 320, unit: 'kg' });
    expect(priceOf('₹160–200/kg')).toEqual({ lo: 160, hi: 200, unit: 'kg' });
    expect(priceOf('Rs. 1.2 to 1.5 lakh a machine')).toEqual({ lo: 120000, hi: 150000, unit: 'machine' });
    expect(priceOf('1,200 to 1,500')).toEqual({ lo: 1200, hi: 1500, unit: '' });
    expect(priceOf('Cheapest; no pack')).toBeUndefined();
    expect(priceOf('₹10, ₹20 or ₹30 a pack')).toBeUndefined();
  });
});

describe('the drawings on the example’s paper (PAPER2b)', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });
  const made = () => { const s = reportExample(); return reportDoc(s, preview(s), TODAY)!; };

  it('draws the steps, the buyers, the months, the prices and the photographs, each with its table kept as `plain`', () => {
    const doc = made();
    expect(drawings(doc).map((b) => b.drawing.kind)).toEqual(['firmness', 'bands', 'flow', 'timeline', 'frames']);
    for (const b of drawings(doc)) expect(b.plain.some((x) => x.kind === 'table' || x.kind === 'list')).toBe(true);

    const flow = of(doc, 'flow').drawing;
    expect(flow.steps.map((s) => s.name)).toEqual(['Raw grain in', 'Cleaning and grading', 'Roasting', 'Seasoning', 'Cooling', 'Packing']);
    expect(flow.steps.filter((s) => s.mark)).toEqual([{ name: 'Roasting', does: 'Batch by batch, by heat and time', flag: 'Slowest step: determines daily output', mark: true }]);

    const firm = of(doc, 'firmness').drawing;
    expect(firm.axis).toEqual(['Firmer', 'Less firm']);
    expect(firm.levels.map((l) => [l.name, l.cards.length])).toEqual([['Written order', 1], ['Letter of intent', 1], ['Sample trial', 1], ['Enquiry', 1]]);
    expect(firm.levels[0]).toEqual({ name: 'Written order', means: 'Dated order with quantity', cards: [{ who: 'A wholesaler in Nashik city', said: 'Trial order of 300 kg per month for three months from the first sale', date: '02-11-2026' }] });

    // Loan first drawn October 2026, first sales April 2027: seven months across, the draw and the sale as days.
    const time = of(doc, 'timeline').drawing;
    expect(time.months.map(([m, y]) => `${m}${y ? ` ${y}` : ''}`)).toEqual(['Oct 2026', 'Nov', 'Dec', 'Jan 2027', 'Feb', 'Mar', 'Apr']);
    expect(time.rows.map((r) => [r.when, r.at, Boolean(r.event)])).toEqual([
      ['October 2026', [0, 0], true], ['Nov 2026 to Jan 2027', [1, 3], false], ['Feb 2027', [4, 4], false], ['Mar 2027', [5, 5], false], ['April 2027', [6, 6], true],
    ]);
    expect(time.rows[4].mark).toBe(true);

    const ladder = of(doc, 'bands').drawing;
    expect(ladder.rows.map((r) => [r.lo, r.hi, Boolean(r.open)])).toEqual([[160, 200, false], [240, 320, false], [400, 400, true]]);
    expect(ladder.marks).toEqual([{ label: 'Proposed price: Roasted chana', text: '₹220 per kg', value: 220 }, { label: 'Proposed price: Roasted peanuts', text: '₹220 per kg', value: 220 }]);

    expect(of(doc, 'frames').drawing.items).toEqual(['The plot at Example village', 'The roaster, from the maker’s brochure', 'Samples made by hand'].map((caption) => ({ caption, note: 'To be furnished by the borrower' })));
  });

  it('every word of each table is on its drawing (nothing cut), and no figure is printed that the table does not print', () => {
    for (const b of drawings(made())) {
      const plain = docText({ parts: [{ blocks: b.plain }] } as unknown as Doc), drawn = drawingText(b.drawing).join(' ');
      expect(words(drawn).filter((w) => !words(plain).includes(w)).filter((w) => /\d/.test(w)), b.drawing.kind)
        .toEqual([]);
      // The timeline's header names its months short ("Oct"); its rows carry the "when" whole.
      expect(words(plain).filter((w) => !words(drawn).includes(w)), b.drawing.kind).toEqual(b.drawing.kind === 'timeline' ? ['Timing', 'Milestone'] : b.drawing.kind === 'firmness' ? ['Commitment', 'Buyer', 'Particulars'] : b.drawing.kind === 'bands' ? ['Existing', 'supplier', 'Price', 'Remarks'] : b.drawing.kind === 'flow' ? ['Step', 'Operation'] : []);
    }
  });

  it('the PDF draws them: every word of each table read back from its page; Word keeps the tables', async () => {
    const doc = made(), pages = await pdfPages(pdfOf(doc, MADE));
    // A drawing's title may wrap on its page: found with the page's line ends read as spaces.
    const pageOf = (t: string) => pages.find((p) => p.replace(/\s+/g, ' ').includes(t)) ?? '';
    const onPage = (b: DrawingBlock) => { const p = words(pageOf(b.drawing.title)); return words(drawingText(b.drawing).join(' ')).filter((w) => !p.includes(w)); };
    for (const b of drawings(doc)) expect(onPage(b), b.drawing.kind).toEqual([]);
    expect(pageOf('Firmer')).toMatch(/Firmer Less firm/);
    expect(pageOf('Roasting').replace(/\n/g, ' ')).toContain('Slowest step: determines'); // the flag wraps in its box at 10 pt (INK1)
    const { lines } = await docxLines(docxOf(doc, MADE));
    // The buyers' table, its words wrapping in their column, fits the width whole (PAPER3: a table as wide as its columns).
    expect(lines).toContain('Written order · Dated order with quantity | A wholesaler in Nashik city | Trial order of 300 kg per month for three months from the first sale | 02-11-2026');
    expect(lines).toContain('October 2026 | First disbursement of term loan');
    expect(lines).toContain('Roasting | Batch by batch, by heat and time · Slowest step: determines daily output');
    expect(lines).toContain('• The plot at Example village · To be furnished by the borrower');
  }, 60_000); // builds and reads back a PDF and a Word copy: 4.5 s alone, over the default 5 s in a full run
});

describe('a picture that cannot be read, or would not fit, prints as its table', () => {
  const tree = (name: string, head: string[], rows: [string[], string?][]): Composed => ({
    cover: [], summary: [], missing: [],
    chapters: [{ id: 'x', no: '5', title: [{ t: 'text', s: 'Chapter' }], blocks: [{ kind: 'picture', name, rule: 'r', piece: 'p@1', title: [{ t: 'text', s: 'The picture' }],
      head: head.map((s) => [{ t: 'text', s }]), rows: rows.map(([cells, kind]) => ({ ...(kind ? { kind } : {}), cells: cells.map((s) => [{ t: 'text', s }]) })) }] }],
  } as unknown as Composed);
  const blocks = (c: Composed) => paperFromTree(c, { header: 'h', title: 't', footer: 'f', creator: 'c', needs: [] }).parts.flatMap((p) => p.blocks);

  it('a timeline whose first or last day does not read, or that runs past two years', () => {
    const rows = (first: string, last: string): [string[], string?][] => [[[first, 'Loan first drawn']], [['Month 2', 'Shed built']], [[last, 'First sales'], 'mark']];
    expect(blocks(tree('timeline', ['When', 'What happens'], rows('October 2026', 'April 2027'))).some((b) => b.kind === 'drawing')).toBe(true);
    for (const [a, z] of [['Soon', 'April 2027'], ['October 2026', 'Later'], ['October 2026', 'April 2029']]) {
      const out = blocks(tree('timeline', ['When', 'What happens'], rows(a, z)));
      expect(out.some((b) => b.kind === 'drawing'), `${a} to ${z}`).toBe(false);
      expect(out.some((b) => b.kind === 'table')).toBe(true);
    }
    // A step between that does not read keeps its words and draws no bar.
    const d = blocks(tree('timeline', ['When', 'What happens'], rows('October 2026', 'April 2027'))).find((b) => b.kind === 'drawing') as DrawingBlock;
    expect(d.drawing.kind === 'timeline' && d.drawing.rows[1]).toEqual({ label: 'Shed built', when: 'Month 2' });
  });

  it('a price ladder with a band that does not read, with two units, or a mark that is a range', () => {
    const ladder = (band: string, mark: string) => blocks(tree('price-ladder', ['Who', 'Price', 'How'], [[['Loose', '₹160 to ₹200 a kg', 'Cheap']], [['Packed', band, 'Shelves']], [['Our price', mark, ''], 'mark']]));
    expect(ladder('₹240 to ₹320 a kg', '₹220 a kg').some((b) => b.kind === 'drawing')).toBe(true);
    for (const [band, mark] of [['Dearer', '₹220 a kg'], ['₹40 a pack', '₹220 a kg'], ['₹240 to ₹320 a kg', '₹210 to ₹230 a kg']]) {
      expect(ladder(band, mark).some((b) => b.kind === 'drawing'), `${band}; ${mark}`).toBe(false);
    }
  });

  it('a drawing too tall for a page is laid out as its table, every row read back', async () => {
    const levels = [{ name: 'Written order', means: '', cards: Array.from({ length: 40 }, (_, i) => ({ who: `Buyer ${i + 1}`, said: 'A written order', date: '01-11-2026' })) }];
    const table = { columns: [{ label: 'How firm' }, { label: 'Buyer' }], rows: levels[0].cards.map((c) => ({ cells: [{ text: 'Written order' }, { text: c.who }] })) };
    const doc = { title: 'Buyers', header: 'A paper', footer: 'Made here', creator: 'test', parts: [{ blocks: [{ kind: 'drawing', drawing: { kind: 'firmness', title: 'Buyers', levels }, plain: [{ kind: 'heading', text: 'Buyers' }, { kind: 'table', table }] }] }] } as unknown as Doc;
    const all = (await pdfPages(pdfOf(doc, MADE))).join('\n');
    expect(all).toContain('How firm Buyer');
    expect(all).toContain('Written order Buyer 40');
  });
});

describe('a borrower’s own paper: drawn only where the owners confirmed, and numbered on every page (WRITE1, REC1)', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });
  // The example's facts under another name: the owners' own report, its chapters theirs to confirm.
  const X = reportExample(), OWN: ReportState = { ...X, doc: { ...X.doc, name: 'Asha Snacks', address: 'Plot 4, Sinnar' } };
  const made = (s: ReportState) => reportDoc(s, preview(s), TODAY)!;

  it('a chapter prints its words and drawing as drafted, nothing to confirm (UX-43.13)', () => {
    const confirmed = made(OWN);
    expect(docText(confirmed)).not.toContain(UNREAD_LINE);
    // The trade's own steps, buyers' story and price bands reach only the specimens (WRITE1.md): the owners' paper draws
    // the months to the first sale.
    expect(drawings(confirmed).map((b) => b.drawing.kind)).toEqual(['timeline']);
  });

  // PAPER3: a cover without a drawing opens page 1 under the header and footer, as the pre-design prints it; a drawn cover keeps its page bare.
  it('the cover carries the report number and version; every page after it, the drawn ones too, the line all issued papers carry', async () => {
    for (const doc of [made(readAll(OWN, preview(OWN))), made(reportExample())]) {
      const pages = await pdfPages(pdfOf(doc, MADE));
      expect(pages.length).toBeGreaterThan(10);
      pages.forEach((p, i) => expect(p, `page ${i + 1}`).toMatch(i ? /Prepared using Arthaganit · \d\d-\d\d-\d{4}/ : /REPORT REFERENCE[^]*No\. \S+, version \d+/));
    }
  });
});
