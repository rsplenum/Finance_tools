/**
 * The Word copy's flow and its charts (Rahul, 24-12-2026, ledger UX-80): the sensitivity chart readable at ten years, the
 * closing chapter in one piece, no table opening with a few stray rows, and the cover's reference on one line. Word and
 * LibreOffice lay the pages out themselves, so these hold the rules the file asks of them; the pages are looked at in a
 * render (skill lender-documents).
 */
import { describe, expect, it } from 'vitest';
import { plainOf, type Block, type Chart, type Doc } from '../site/src/doc/doc';
import { chartSize, chartXml, officeAlt, officeTitle } from '../site/src/doc/chart';
import { docxOf } from '../site/src/doc/docx';
import { spread } from '../site/src/doc/layout';
import { pdfOf } from '../site/src/doc/pdf';
import { pdfPages, zipPart } from '../scripts/read-doc.mjs';
import { papers } from './papers';
import { REPORT_CASES } from './report-cases';

const DAY = new Date('2026-12-14T10:00:00');
const chartsOf = (d: Doc): Chart[] => d.parts.flatMap((p) => p.blocks.flatMap(plainOf)).flatMap((b: Block) => (b.kind === 'chart' ? [b.chart] : []));
const said = (xml: string) => [...xml.matchAll(/<(?:a|c):(?:t|v)>([^<]*)</g)].map((m) => m[1].replace(/&amp;/g, '&'));
const built = new Map<string, Promise<string>>();
const word = (id: string) => built.get(id) ?? built.set(id, zipPart(docxOf(REPORT_CASES[id](), DAY), 'word/document.xml') as Promise<string>).get(id)!;
/** A table's rows, each as its XML; nested tables (the side-by-side pair) are read as their own. */
const tables = (xml: string) => xml.split('<w:tbl>').slice(1).map((t) => t.split('</w:tbl>')[0].split('<w:tr>').slice(1));
const keeps = (row: string) => !/<w:p>(?!<w:pPr>(?:<w:pStyle [^>]*>)?<w:keepNext\/>)/.test(row.replace(/<w:p\/>/g, '')) && row.includes('<w:keepNext/>');

describe('the sensitivity chart in Word and Excel (UX-80.2)', () => {
  const level = (id: string) => chartsOf(REPORT_CASES[id]()).filter((c) => c.kind === 'level');
  it.each(['report kiran', 'report hotel'])('%s: one bar a row, the benchmark said once in the title, no second series and no legend', (id) => {
    const charts = level(id), stress = charts.find((c) => c.rows.length > 12)!;
    expect(charts.length).toBeGreaterThanOrEqual(2);
    for (const c of charts) {
      const xml = chartXml(c);
      expect(xml.split('<c:ser>').length - 1, c.title).toBe(1);
      expect(xml).not.toContain('<c:legend>');
      expect(officeTitle(c)).toMatch(/\(Times; benchmark 1\.25\)$/);
      // The benchmark's figure is in the title alone: no label repeats it on every row.
      expect(said(xml).filter((t) => t === '1.25'), c.title).toEqual([]);
      expect(said(xml).join('|')).not.toMatch(/Benchmark/);
    }
    // Compact labels a row: "Base 2028-29", never "Base case, 2028-29".
    const labels = said(chartXml(stress)).filter((t) => /^(?:Base|Adverse|Severe) /.test(t));
    expect(labels).toHaveLength(stress.rows.length);
    expect(labels.every((t) => /^(?:Base|Adverse|Severe) \d{4}-\d\d$/.test(t)), labels.join('|')).toBe(true);
    // Its height grows with its rows, so a row keeps the room its label and figure need.
    expect(chartSize(stress, 480).h / stress.rows.length).toBeGreaterThanOrEqual(14);
    expect(officeAlt(stress)).toContain(`${labels[0]}: ${stress.rows[0].texts[0]}`);
  });
  it('the hotel’s ten years: 31 rows in a chart no taller than the page allows, the average’s own benchmark said on its row', () => {
    const charts = level('report hotel'), years = charts.find((c) => c.rows.length === 11)!, stress = charts.find((c) => c.rows.length > 12)!;
    expect(stress.rows).toHaveLength(31);
    expect(chartSize(stress, 480).h).toBeLessThanOrEqual(482);
    expect(said(chartXml(years)).filter((t) => /benchmark/.test(t))).toEqual(['DSCR above the benchmark in every year (Times; benchmark 1.25)', 'Average, benchmark 1.50']);
  });
  it('a row short of the benchmark is drawn amber, every one of them', () => {
    const cafe = chartsOf(REPORT_CASES['report cafe, short of its benchmarks']()).filter((c) => c.kind === 'level');
    const shorts = cafe.flatMap((c) => c.rows.filter((r) => r.tight).map(() => 1)).length, drawn = cafe.map(chartXml).join('').split('<c:dPt>').length - 1;
    expect(shorts).toBeGreaterThan(1);
    expect(drawn).toBe(shorts);
  });
});

describe('a chart says only what Word draws (UX-80.6)', () => {
  it('the repayment chart’s title names its two bars, and no closing balance', () => {
    const all = [...papers().map(([, d]) => d), ...Object.values(REPORT_CASES).slice(0, 4).map((f) => f())].flatMap(chartsOf);
    const titles = all.map(officeTitle);
    expect(all.some((c) => /closing balance beside each year/.test(c.unit))).toBe(true);
    expect(titles.filter((t) => /closing balance|beside each year/i.test(t))).toEqual([]);
    expect(titles.some((t) => /^Principal repaid and interest, year-wise \(₹ lakh, principal \/ interest\)$/.test(t)), titles.join(' | ')).toBe(true);
  }, 60_000);
});

describe('the Word copy keeps what belongs together (UX-80.3, UX-80.4)', () => {
  it.each(['report kiran', 'report restaurant', 'report hotel'])('%s: the closing chapter is one block, from its heading to the line before the last', async (id) => {
    const xml = await word(id), from = xml.lastIndexOf('>Statutory approvals and declaration</w:t>'), last = xml.indexOf('<w:tbl>', xml.lastIndexOf('<w:tbl>', xml.indexOf('>Place and date<', from)));
    expect(from).toBeGreaterThan(0);
    expect(last).toBeGreaterThan(from);
    // From the chapter's heading to its last block (the place and the date, to be filled in by hand), every paragraph
    // keeps with the next: the heading by its style's rule and its own mark, the rest by their own mark.
    const paras = xml.slice(xml.lastIndexOf('<w:p>', from), last).split(/(?=<w:p>)/).filter((p) => p.startsWith('<w:p>'));
    expect(paras.length).toBeGreaterThanOrEqual(4);
    expect(paras.map((p) => p.replace(/<[^>]+>/g, '')).join('|')).toMatch(/Declaration/);
    expect(paras.filter((p) => !p.includes('<w:keepNext/>')).map((p) => p.replace(/<[^>]+>/g, '').slice(0, 60))).toEqual([]);
  }, 60_000);
  it.each(['report kiran', 'report restaurant', 'report hotel'])('%s: a table opens with its head and five rows, a short one stays whole, and none ends on a stray row', async (id) => {
    const all = tables(await word(id)).filter((rows) => rows.length >= 2 && rows[0].includes('<w:tblHeader/>') && !rows.some((r) => r.includes('<w:tbl>')));
    expect(all.length).toBeGreaterThan(12);
    const open = all.filter((rows) => !rows.slice(0, Math.min(5, rows.length - 1)).every(keeps));
    expect(open.map((rows) => rows[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 60))).toEqual([]);
    const shortOnes = all.filter((rows) => rows.length <= 8);
    expect(shortOnes.length).toBeGreaterThan(3);
    expect(all.every((rows) => !keeps(rows.at(-1)!))).toBe(true);
  }, 60_000);
  it('the worked example: the table over a part’s closing lines goes over the page with them, so they never stand alone', async () => {
    const doc = papers().find(([id]) => id === 'report advanced')![1], xml = await zipPart(docxOf(doc, DAY), 'word/document.xml') as string;
    const rowsOf = (title: string, head: string) => {
      const at = xml.indexOf(`>${head}</w:t>`, xml.indexOf(`>${title}</w:t>`));
      expect(at, title).toBeGreaterThan(0);
      return xml.slice(at, xml.indexOf('</w:tbl>', at)).split('<w:tr>');
    };
    // The documents enclosed stand over "Basis of preparation" and the declaration; the machines over the photographs.
    for (const rows of [rowsOf('Documents enclosed', 'Document'), rowsOf('Machines and photographs', 'Machine')]) {
      expect(rows.length).toBeGreaterThan(3);
      expect(rows.slice(1).every(keeps)).toBe(true);
    }
    // A table in the middle of a chapter is not tied to what follows it.
    expect(keeps(rowsOf('Pending items', 'Pending item').at(-1)!)).toBe(false);
  }, 60_000);
});

describe('the cover’s particulars (UX-80.5)', () => {
  it('a column takes what the others can spare, the last first, and no more than they can', () => {
    expect(spread([10, 40, 10], [30, 30, 30])).toEqual([30, 40, 20]);
    expect(spread([10, 100, 10], [30, 30, 30])).toEqual([10, 70, 10]);
    expect(spread([10, 20, 10], [30, 30, 30])).toEqual([30, 30, 30]);
  });
  it.each(['report kiran', 'report restaurant', 'report hotel'])('%s: the reference and its version stand on one line, in the PDF and in Word', async (id) => {
    const doc = REPORT_CASES[id](), first = ((await pdfPages(pdfOf(doc, DAY))) as string[])[0];
    expect(first).toMatch(/No\. FS-2026-[A-Z0-9]{6}, version 1 14 December 2026/);
    const xml = await word(id), at = xml.indexOf('No. FS-2026-'), grid = [...xml.slice(xml.lastIndexOf('<w:tblGrid>', at), at).matchAll(/<w:gridCol w:w="(\d+)"/g)].map((m) => +m[1]);
    expect(grid).toHaveLength(3);
    expect(grid[1]).toBeGreaterThanOrEqual(grid[2]);
  }, 60_000);
});
