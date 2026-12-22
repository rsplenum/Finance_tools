/**
 * PAPER3, PDF-REDESIGN: prints the papers as the site makes them today (pdf.ts, docx.ts), from the home's samples, the
 * paid project report (the Kiran Packaging sample on /samples/) and the extreme cases (the longest tenure, the most
 * projected years, a provisional paper), with a JPEG of each PDF page, to `PAPER_PRINT` (a folder), for a before and
 * after. Skipped in the ordinary run: `PAPER_PRINT=<folder> npx vitest run design/papers/print.design.test.ts`;
 * `PAPER_ONLY=kiran,dscr-120m` prints only those.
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
import { reportSample } from '../../site/src/guide/samples';
import { carriedCase } from '../../site/src/report/carry';
import { reportDoc } from '../../site/src/report/document';
import { preview as reportPreview } from '../../site/src/report/model';
import { reportExample } from '../../site/src/report/example';
import { DSCR_EXAMPLES } from '../../site/src/dscr/examples';
import { statementDoc } from '../../site/src/dscr/document';
import { previewOf } from '../../site/src/dscr/worked';

const TODAY = '2026-12-14', OUT = process.env.PAPER_PRINT ?? '', ONLY = process.env.PAPER_ONLY ?? '';

/** The extreme cases the redesign is judged on, besides the samples. */
function extremes(): [string, Doc][] {
  const out: [string, Doc | undefined][] = [];
  const today = new Date(`${TODAY}T10:00:00`);
  out.push(['kiran', reportSample(today).doc]);
  for (const y of ['8', '10']) {
    const s = { ...carriedCase('cgtmse', `?years=${y}`, today) };
    s.doc = { ...s.doc, name: 'Kiran Packaging', activity: 'Printing and making flexible pouches for food brands', address: 'Plot 14, Example Industrial Estate, Nashik', lender: 'Example Bank', preparedBy: '' };
    out.push([`report-${y}y`, reportDoc(s, reportPreview(s), TODAY)]);
  }
  const m = DSCR_EXAMPLES.find((e) => e.case.id === 'machine');
  if (m) { const s = structuredClone(m.make('2026-11').s); s.loan.tenure = '120'; s.loan.instalments = ''; out.push(['dscr-120m', statementDoc(s, previewOf(s), TODAY)]); }
  const half = { ...reportExample(), products: [] };
  out.push(['report-provisional', reportDoc(half, reportPreview(half), TODAY)]);
  return out.filter((x): x is [string, Doc] => !!x[1]);
}

test.skipIf(!OUT)('print the papers as made today', async () => {
  mkdirSync(OUT, { recursive: true });
  const only = ONLY ? ONLY.split(',') : [];
  for (const f of readdirSync(OUT)) if (/\.(jpg|pdf|docx)$/.test(f) && (!only.length || only.some((o) => f.startsWith(`${o}.`) || f.startsWith(`${o}-`)))) rmSync(`${OUT}/${f}`);
  const docs: [string, Doc][] = Object.values(samples(TODAY)).map((s) => [s.id, s.doc]);
  const p = papers().find(([n]) => n === 'projections P');
  if (p) docs.push(['projections', { ...p[1], mark: 'Sample' }]);
  docs.push(...extremes());
  const made = new Date(`${TODAY}T10:00:00`);
  for (const [id, d] of docs.filter(([id]) => !only.length || only.includes(id))) {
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
    console.log(`${id}: ${doc.numPages} pages, mark ${d.mark ?? '-'}`);
  }
}, 600000);
