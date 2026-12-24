/**
 * The issued papers' headings and breaks (Rahul, 22-12-2026, PR #683 §4 and §5): read back from the PDF with pdf.js and
 * from the Word copy with mammoth, as a lender's reader sees them.
 * (a) no heading stands alone at a page's foot; (b) a project with no working-capital limit prints no MPBF working and
 * says "None"; (c) the capacity note names the year full use is first reached; (d) no heading from the ban list (§3D).
 */
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { Doc, Block } from '../site/src/doc/doc';
import { docText } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { docxOf } from '../site/src/doc/docx';
import { NEVER_ON_PAPER } from '../site/src/doc/headings';
import { samples } from '../site/src/home/samples';
import { reportSample } from '../site/src/guide/samples';
import { reportDoc } from '../site/src/report/document';
import { preview as reportPreview } from '../site/src/report/model';
import { reportExample } from '../site/src/report/example';
import { LEVEL_DEFS } from '../engine/report-compose';
import { docxLines } from '../scripts/read-doc.mjs';
import { statementK } from './fixtures/statement-k';

const TODAY = '2026-12-14', made = new Date(`${TODAY}T10:00:00`);
const report = (s = reportExample(made)) => reportDoc(s, reportPreview(s), TODAY) as Doc;

/** The papers a lender is handed: the home's samples (DSCR, CMA, project report), the paid sample, each report level. */
const issued = (): [string, Doc][] => [
  ...Object.values(samples(TODAY)).flatMap((s): [string, Doc][] => (s.doc ? [[`sample ${s.id}`, s.doc]] : [])),
  ['kiran', reportSample(made).doc as Doc],
  ...LEVEL_DEFS.map((l): [string, Doc] => [`report ${l.id}`, report({ ...reportExample(made), level: l.id })]),
];

/** Each PDF page's lines of upright text, top to bottom, with their height on the page (the watermark, drawn at an angle, left out). */
async function pages(bytes: Uint8Array): Promise<{ y: number; text: string }[][]> {
  const task = getDocument({ data: bytes.slice(), verbosity: 0, disableFontFace: true }), doc = await task.promise, out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const rows = new Map<number, [number, string][]>();
    for (const it of (await (await doc.getPage(n)).getTextContent()).items) {
      if (!('str' in it) || !it.str.trim() || Math.abs(it.transform[1]) > 0.01) continue;
      const y = Math.round(it.transform[5]);
      rows.set(y, [...(rows.get(y) ?? []), [it.transform[4], it.str]]);
    }
    out.push([...rows.entries()].sort((a, b) => b[0] - a[0]).map(([y, xs]) => ({ y, text: xs.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(' ').replace(/\s+/g, ' ').trim() })));
  }
  await task.destroy();
  return out;
}

/** Every heading a document prints (sub-headings, titles, the parts' names). */
const headingsOf = (d: Doc) => {
  const out = new Set<string>();
  const walk = (bs: Block[]) => bs.forEach((b) => {
    if ((b.kind === 'heading' || b.kind === 'title') && b.text.length > 3) out.add(b.text.replace(/^\d+\.?\s+/, ''));
    if ('plain' in b && Array.isArray(b.plain)) walk(b.plain as Block[]);
  });
  d.parts.forEach((p) => walk(p.blocks));
  return out;
};

describe('(a) no heading alone at a page’s foot', () => {
  const cases: [string, () => Doc | Uint8Array][] = [...issued().map(([n, d]): [string, () => Doc] => [n, () => d]), ['statement K', () => statementK()]];
  it.each(cases)('%s', async (_, make) => {
    const made0 = make(), bytes = made0 instanceof Uint8Array ? made0 : pdfOf(made0, made);
    const heads = made0 instanceof Uint8Array ? new Set(['Statement of profit and loss for the year ended 31 March']) : headingsOf(made0);
    const alone = (await pages(bytes)).flatMap((lines, i) => {
      // The body's last line, above the footer (the lowest line on the page).
      const body = lines.slice(0, -1), last = body[body.length - 1]?.text.replace(/^\d+\.?\s+/, '');
      return last && (heads.has(last) || [...heads].some((h) => h.startsWith(last) && last.length > 12)) ? [`page ${i + 1}: ${last}`] : [];
    });
    expect(alone).toEqual([]);
  });
});

describe('(b) no working-capital limit: no MPBF working, and the glance says None', () => {
  const s = { ...reportExample(made), wcBy: 'none' as const, wcLimit: '' }, d = report(s), text = docText(d);
  it('prints no MPBF and no working-capital annexure', () => {
    expect(text).not.toMatch(/MPBF|maximum permissible|Annexure F · Working-capital/i);
  });
  it('says None for the limit on the glance', () => {
    expect(text).toMatch(/^Working-capital limit: None$/m);
    expect(text).toMatch(/^Working-capital limit sought: None$/m);
  });
});

describe('(c) the capacity note names the year full use is first reached', () => {
  const at = (utilisation: string) => docText(report({ ...reportExample(made), utilisation })).split('\n').find((l) => l.startsWith('Capacity utilisation is projected at ')) ?? '';
  it('full from the second year: "from the second"', () => expect(at('60, 100, 100, 100, 100')).toMatch(/from the second year \(Chapter/));
  it('full from the third year: "from the third"', () => expect(at('60, 80, 100, 100, 100')).toMatch(/from the third year \(Chapter/));
});

describe('(d) no banned heading on the PDF or the Word copy', () => {
  const banned = (lines: string[]) => lines.map((l) => l.replace(/^\d{2}\s+/, '').trim())
    .filter((l) => NEVER_ON_PAPER.some((h) => (h === 'meet the benchmark' ? l.toLowerCase().includes(h) : l.toLowerCase() === h.toLowerCase())));
  it.each(issued())('%s', async (_, d) => {
    const pdf = (await pages(pdfOf(d, made))).flat().map((l) => l.text), word = (await docxLines(docxOf(d, made))).lines;
    expect({ pdf: banned(pdf), word: banned(word) }).toEqual({ pdf: [], word: [] });
  }, 30000); // a whole report built and read back as PDF and as Word: ~3.5 s alone, past the 5 s default when CI runs every file at once (it timed out on main too, run 51137636703)
});
