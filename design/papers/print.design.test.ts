/**
 * PAPER3: prints the seven papers as the site makes them today (pdf.ts, docx.ts), from the same samples the pre-design
 * drew, with a JPEG of each PDF page, to `PAPER_PRINT` (a folder), for a before and after. Skipped in the ordinary run:
 * `PAPER_PRINT=<folder> npx vitest run design/papers/print.design.test.ts`.
 */
import { test } from 'vitest';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from '@napi-rs/canvas';
import type { Doc } from '../../site/src/doc/doc';
import { pdfOf } from '../../site/src/doc/pdf';
import { docxOf } from '../../site/src/doc/docx';
import { samples } from '../../site/src/home/samples';
import { papers } from '../../tests/papers';

const TODAY = '2026-12-14', OUT = process.env.PAPER_PRINT ?? '';

test.skipIf(!OUT)('print the papers as made today', async () => {
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (/\.(jpg|pdf|docx)$/.test(f)) rmSync(`${OUT}/${f}`);
  const docs: [string, Doc][] = Object.values(samples(TODAY)).map((s) => [s.id, s.doc]);
  const p = papers().find(([n]) => n === 'projections P');
  if (p) docs.push(['projections', { ...p[1], mark: 'Sample' }]);
  const made = new Date(`${TODAY}T10:00:00`);
  for (const [id, d] of docs) {
    const bytes = pdfOf(d, made);
    writeFileSync(`${OUT}/${id}.pdf`, bytes);
    writeFileSync(`${OUT}/${id}.docx`, docxOf(d, made));
    const doc = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0, standardFontDataUrl: 'node_modules/pdfjs-dist/standard_fonts/' }).promise;
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n), v = page.getViewport({ scale: 1.4 });
      const c = createCanvas(v.width, v.height), ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, v.width, v.height);
      await page.render({ canvasContext: ctx as never, viewport: v, canvas: c as never }).promise;
      writeFileSync(`${OUT}/${id}-${n}.jpg`, c.toBuffer('image/jpeg', 85));
    }
    console.log(`${id}: ${doc.numPages} pages`);
  }
}, 300000);
