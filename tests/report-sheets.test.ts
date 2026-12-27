/**
 * The report on screen is the paper (UX-100): one renderer (site/src/doc/Sheets.tsx) draws the PDF's own laid-out pages as
 * HTML and SVG. Each paper a borrower can download is written as a PDF and read back with pdf.js, page by page, and drawn
 * as the page draws it; both must hold the same words on the same page. The PDF is the other half of the check: it is
 * written by pdf.ts and read by a reader others wrote.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { h } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { describe, expect, it } from 'vitest';
import type { Doc } from '../site/src/doc/doc';
import { paperPages } from '../site/src/doc/layout';
import { pdfOf } from '../site/src/doc/pdf';
import { drawnOf } from '../site/src/doc/art-svg';
import { reportOf, type Sheet } from '../site/src/doc/sheets';
import { SheetPage } from '../site/src/doc/Sheets';
import { pdfPages } from '../scripts/read-doc.mjs';
import { papers } from './papers';
import { reportCases } from './report-cases';

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
/** The words of drawn HTML: what only a screen reader hears is left out, as no paper prints it. */
const seen = (html: string) => html.replace(/<span class="sr-only">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ENT[e]);
/** Letters and figures alone, sorted: the two write a page's blocks in another order, never other words. */
const bag = (t: string) => [...t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')].sort().join('');
const apart = (a: string, b: string) => { const n = new Map<string, number>(); for (const c of a) n.set(c, (n.get(c) ?? 0) + 1); for (const c of b) n.set(c, (n.get(c) ?? 0) - 1); return [...n].filter(([, k]) => k).map(([c, k]) => `${c}${k > 0 ? '+' : ''}${k}`).join(' '); };

/** A plan's names have a pale edge, which the PDF writes as the same words once more under them; the SVG strokes the one text. */
const edged = (s: Sheet) => s.frags.flatMap((f) => (f.k === 'art' ? drawnOf(f).items.flatMap((x) => (x.k === 'text' && x.halo ? [x.t] : [])) : [])).join(' ');
const MADE = new Date('2026-12-27T10:00:00Z');
const ALL: [string, Doc][] = [...papers(), ...reportCases()];

describe('every page on screen is the PDF’s page', () => {
  it.each(ALL)('%s', async (_, doc) => {
    const pdf = await pdfPages(pdfOf(doc, MADE)), r = reportOf(doc, true);
    expect(r.sheets.length).toBe(pdf.length);
    const off = r.sheets.flatMap((s, i) => { const d = apart(bag(`${seen(renderToString(h(SheetPage, { r, n: s.n, wide: true })))} ${edged(s)}`), bag([pdf[i]].flat().join(' '))); return d ? [`page ${s.n}: ${d}`] : []; });
    expect(off).toEqual([]);
  }, 60_000);
});

describe('what is behind payment stays there', () => {
  it.each(ALL)('%s', (_, whole) => {
    const doc: Doc = { ...whole, preview: true }, r = reportOf(doc), n = paperPages(doc);
    expect([r.total, r.free]).toEqual([n.total, n.free]);
    for (const s of r.sheets) if (s.locked) {
      expect(s.frags).toEqual([]); expect(s.n).toBeGreaterThan(r.free);
      const card = seen(renderToString(h(SheetPage, { r, n: s.n }))).replace(/\s+/g, ' ');
      expect(card).toContain(String(s.n)); expect(card).not.toMatch(/₹|\d,\d{2,3}\b|\d\.\d\d\b/);
    }
  });
});

describe('one renderer', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((e) => (/\.(tsx?|astro)$/.test(e) ? [join(dir, e)] : /\./.test(e) ? [] : files(join(dir, e))));
  const src = files('site/src').map((f) => [f, readFileSync(f, 'utf8')] as const);
  it('draws every report, and no tool draws its own', () => {
    expect(existsSync('site/src/Paper.tsx')).toBe(false);
    expect(src.filter(([, t]) => /class=(["`{]).{0,20}\bsh-in\b/.test(t)).map(([f]) => f)).toEqual(['site/src/doc/Sheets.tsx']);
  });
  it('shows it with no PDF viewer: the papers and the desk open no PDF, frame or canvas', () => {
    const page = src.filter(([f]) => /src\/(doc|desk)\//.test(f));
    expect(page.length).toBeGreaterThan(20);
    expect(page.filter(([, t]) => /(from |import\()['"]pdfjs|<embed\b|<object\b|<iframe\b/i.test(t)).map(([f]) => f)).toEqual([]);
    expect(page.filter(([f, t]) => /src\/doc\//.test(f) && /<canvas\b|createElement\('canvas'\)/.test(t)).map(([f]) => f)).toEqual([]);
  });
});
