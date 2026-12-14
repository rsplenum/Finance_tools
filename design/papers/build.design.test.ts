/**
 * PAPER2: prints the pre-design of every report (render.ts) from the same papers the site makes, to docs/paper-design/.
 * Run with `npm run paper-design`; skipped in the ordinary test run. Two passes: the first finds the page each section
 * starts on, the second writes the contents with those pages.
 */
import { test } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { Doc } from '../../site/src/doc/doc';
import { FACE_FILES } from '../../site/src/doc/face-bytes';
import { samples } from '../../site/src/home/samples';
import { papers } from '../../tests/papers';
import { html } from './render';

const OUT = 'docs/paper-design', TODAY = '2026-12-14';

/** The page each section starts on: its title's first showing, or its second where a contents lists it first. */
async function startPages(bytes: Uint8Array, sections: string[], listed: boolean): Promise<Record<string, number>> {
  const doc = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 }).promise, found: Record<string, number> = {}, seen: Record<string, number> = {};
  for (let n = 1; n <= doc.numPages; n++) {
    const text = (await (await doc.getPage(n)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' ').replace(/\s+/g, ' ');
    for (const s of sections) {
      const words = s.replace(/^(\d+|Annex)\.\s+/, '');
      seen[s] = (seen[s] ?? 0) + text.split(words).length - 1;
      if (!(s in found) && seen[s] > (listed ? 1 : 0)) found[s] = n;
    }
  }
  return found;
}

test.skipIf(!process.env.PAPER_DESIGN)('print the papers’ pre-design', async () => {
  mkdirSync(OUT, { recursive: true });
  const docs: [string, Doc][] = Object.values(samples(TODAY)).map((s) => [s.id, s.doc]);
  const p = papers().find(([n]) => n === 'projections P');
  if (p) docs.push(['projections', { ...p[1], mark: 'Sample' }]);
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  try {
    for (const [id, d] of docs) {
      const page = await browser.newPage();
      const print = async (pages: Record<string, number>) => {
        await page.setContent(html(d, FACE_FILES, pages), { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        return new Uint8Array(await page.pdf({ preferCSSPageSize: true, printBackground: true }));
      };
      const sections = d.parts.map((x) => x.section).filter((s): s is string => !!s);
      let bytes = await print({});
      if (sections.length) bytes = await print(await startPages(bytes, sections, d.parts.some((x) => x.blocks.some((b) => b.kind === 'contents'))));
      writeFileSync(`${OUT}/${id}.pdf`, bytes);
      // The page as HTML, its fonts left out, for a check of widths in a browser.
      if (process.env.PAPER_HTML) writeFileSync(`${process.env.PAPER_HTML}/${id}.html`, html(d, { R: '', B: '' }));
      await page.close();
    }
  } finally { await browser.close(); }
}, 300000);
