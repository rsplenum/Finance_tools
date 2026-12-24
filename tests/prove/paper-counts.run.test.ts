/**
 * A relabel counted (skill lender-documents, "Two checkers read a paper by its labels"): every paper the tools make, and
 * the project report's own cases, written out as text from its three files with what a relabel can silently lose: the
 * PDF's pages and each page's fill, the workbook's formulas (and any that is no proof), the caster's ties and misses.
 * Skipped unless COUNTS_OUT names a folder, so `npm test` passes by. Run it on main and on the branch, then compare:
 *
 *   COUNTS_OUT=/tmp/before npx vitest run tests/prove/paper-counts.run.test.ts
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { docText, once, type Doc } from '../../site/src/doc/doc';
import { pdfOf } from '../../site/src/doc/pdf';
import { docxOf } from '../../site/src/doc/docx';
import { xlsxOf } from '../../site/src/doc/xlsx';
import { BOTTOM, TOP_BARE } from '../../site/src/doc/layout';
import { casting } from '../../engine/prove/footing';
import { docxLines, docxPart, pdfLines, proofs, workbook } from '../../scripts/read-doc.mjs';
import { papers } from '../papers';
import { REPORT_CASES } from '../report-cases';
import { brokenHeads } from '../word-heads';

const OUT = process.env.COUNTS_OUT ?? '';
const TODAY = '2026-12-14', DAY = new Date(`${TODAY}T10:00:00`);
type Line = { text: string; y: number; size: number };
const fill = (p: Line[]) => { const b = p.filter((l) => l.y >= BOTTOM && l.y <= TOP_BARE + 5); return (TOP_BARE - Math.min(TOP_BARE, ...b.map((l) => l.y))) / (TOP_BARE - BOTTOM); };
const slug = (s: string) => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

describe.skipIf(!OUT)('every paper, counted', () => {
  it('writes each paper’s text from its three files, and its counts', async () => {
    mkdirSync(OUT, { recursive: true });
    const all: [string, Doc][] = [...papers(), ...Object.entries(REPORT_CASES).map(([n, f]) => [n, f()] as [string, Doc])];
    const counts: Record<string, unknown> = {};
    for (const [name, doc] of all) {
      const dir = join(OUT, slug(name)); mkdirSync(dir, { recursive: true });
      const text = docText(doc), pdf = pdfOf(doc, DAY), docx = docxOf(doc, DAY), xlsx = xlsxOf(doc, DAY);
      const pages = (await pdfLines(pdf)) as Line[][], word = (await docxLines(docx)).lines as string[];
      const foot = ((await docxPart(docx, 'word/footer1.xml')) as string | undefined) ?? '', head = ((await docxPart(docx, 'word/header1.xml')) as string | undefined) ?? '';
      const sheets = (await workbook(xlsx)) as { sheet: string; data: unknown[][] }[], fs = (await proofs(xlsx)) as { sheet: string; kind?: string; why?: string; cell: string; formula: string }[];
      const cast = casting(text), castOnce = casting(docText(once(doc)));
      writeFileSync(join(dir, 'doc.txt'), text);
      writeFileSync(join(dir, 'pdf.txt'), pages.map((p, i) => `=== page ${i + 1} (${Math.round(fill(p) * 100)}% full) ===\n${p.map((l) => l.text).join('\n')}`).join('\n'));
      writeFileSync(join(dir, 'word.txt'), `${word.join('\n')}\n=== header ===\n${head}\n=== footer ===\n${foot}\n`);
      writeFileSync(join(dir, 'xlsx.txt'), sheets.map((s) => `=== ${s.sheet} ===\n${s.data.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c))).join(' | ')).join('\n')}`).join('\n'));
      writeFileSync(join(dir, 'formulas.txt'), fs.map((f) => `${f.sheet}!${f.cell} ${f.kind ?? 'NO PROOF'} =${f.formula}${f.why ? `  <-- ${f.why}` : ''}`).join('\n'));
      // UX-83.1: the free preview of the same paper, as "See the free preview" opens it.
      const free = pdfOf({ ...doc, preview: true, watermark: 'PREVIEW', mark: doc.mark ? `Preview · ${doc.mark}` : 'Preview' }, DAY), freePages = (await pdfLines(free)) as Line[][];
      writeFileSync(join(dir, 'preview.txt'), freePages.map((p, i) => `=== page ${i + 1} ===\n${p.map((l) => l.text).join('\n')}`).join('\n'));
      writeFileSync(join(dir, 'preview.pdf'), free);
      writeFileSync(join(dir, 'paper.pdf'), pdf); writeFileSync(join(dir, 'paper.docx'), docx); writeFileSync(join(dir, 'paper.xlsx'), xlsx);
      const by = (k: string) => fs.filter((f) => f.kind === k).length;
      counts[name] = {
        pages: pages.length, preview: freePages.length, fills: pages.map((p) => Math.round(fill(p) * 100)), footer: doc.footer,
        formulas: fs.length, checks: by('check'), totals: by('total'), ratios: by('ratio'), strays: fs.filter((f) => f.why).length,
        sheets: sheets.length, ties: cast.ties, misses: cast.misses.length, tiesOnPaper: castOnce.ties,
        figures: (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).length,
      };
    }
    writeFileSync(join(OUT, 'counts.json'), JSON.stringify(counts, null, 1));
    expect(Object.keys(counts).length).toBeGreaterThan(40);
  }, 600_000);
});

// PAPER-HEADS: the Word copies in a folder this harness wrote (one of main's, say), read for heads broken inside a word.
//   HEADS_IN=/tmp/before npx vitest run tests/prove/paper-counts.run.test.ts
describe.skipIf(!process.env.HEADS_IN)('the Word copies of a folder, read for broken heads', () => {
  it('names every head whose widest word does not fit its cell', async () => {
    const dir = process.env.HEADS_IN as string, hits: string[] = [];
    for (const name of readdirSync(dir).sort()) {
      const file = join(dir, name, 'paper.docx');
      if (existsSync(file)) hits.push(...(await brokenHeads(new Uint8Array(readFileSync(file)))).map((x) => `${name}: ${x}`));
    }
    writeFileSync(join(dir, 'word-heads.txt'), hits.join('\n') + '\n');
    expect(hits.length).toBeGreaterThanOrEqual(0);
  });
});
