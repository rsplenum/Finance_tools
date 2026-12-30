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
import { laidAt, paperPages } from '../site/src/doc/layout';
import { pdfOf } from '../site/src/doc/pdf';
import { drawnOf } from '../site/src/doc/art-svg';
import { countsOf, quick, reportOf, type Sheet } from '../site/src/doc/sheets';
import { wearing } from '../site/src/doc/worn';
import { reportDoc } from '../site/src/report/document';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { preview } from '../site/src/report/model';
import { SheetPage } from '../site/src/doc/Sheets';
import { textWidth } from '../site/src/doc/face';
import type { Art, Frag } from '../site/src/doc/frag';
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

describe('a picture drawn again for a phone', () => {
  // The column's points on a 360 and a 390 px screen: the picture's words and marks all end inside it, none past the page's edge.
  it.each(ALL)('%s', (_, doc) => {
    const r = reportOf(doc, true), past: string[] = [];
    const pics = (fs: Frag[]): Art[] => fs.flatMap((f) => (f.k === 'art' ? (f.whole && !f.leaf && f.block.kind !== 'cover' ? [f] : []) : f.k === 'row' ? f.cols.flatMap((c) => pics(c.frags)) : []));
    for (const s of r.sheets) for (const f of pics(s.frags)) for (const w of [265, 296]) {
      const again = pics(laidAt(f.block, w, r.compact));
      expect(again.length, f.block.kind).toBeGreaterThan(0);
      for (const g of again) for (const x of drawnOf(g).items) {
        // Hatching cut by its own frame, and a chart of many years, which keeps its room and scrolls.
        if (x.k === 'path' && x.clip !== undefined) continue;
        const end = x.k === 'text' ? (x.end ? x.x : x.x + textWidth(x.t, x.bold ? 'B' : 'R', x.size)) : Math.max(...[...x.d.matchAll(/[ML](-?[\d.]+) /g)].map((m) => +m[1]));
        // A centred figure may lean into the page's margin (15 px), never to its edge.
        if (end > (g.block.kind === 'glance' ? Math.max(w, g.w) : w) + 6) past.push(`page ${s.n} ${f.block.kind} at ${w}: ${x.k === 'text' ? x.t : 'a line'} ends at ${Math.round(end)}`);
      }
      for (const g of again) if (g.block.kind !== 'plan') {
        const words = drawnOf(g).items.flatMap((x) => { if (x.k !== 'text') return []; const wide = textWidth(x.t, x.bold ? 'B' : 'R', x.size), a = x.end ? x.x - wide : x.x; return [{ t: x.t, y: x.y, a, b: a + wide }]; });
        words.forEach((x, i) => words.slice(i + 1).forEach((n) => { if (Math.abs(n.y - x.y) < 5 && Math.min(n.b, x.b) - Math.max(n.a, x.a) > 0.5) past.push(`page ${s.n} ${f.block.kind} at ${w}: ${x.t} runs into ${n.t}`); }));
      }
    }
    expect(past).toEqual([]);
  });
});

describe('a cover picked lays out its own page alone (UX-118.2)', () => {
  // The whole paper laid out again for each pick held the tap for about a second on a phone.
  it.each(['next', 'none'] as const)('the paper found that way is the paper laid out whole, contents %s', (at) => {
    const state = REPORT_EXAMPLES.find((e) => e.case.id === 'meera')!.make(new Date(2026, 11, 30)), made = () => reportDoc(state, preview(state), '2026-12-30', true)!;
    const worn = (doc: Doc, style: 'line' | 'colour') => wearing(doc, { style, trade: 'food' }, at), one = made(), two = made();
    countsOf(one); countsOf(worn(one, 'line'));
    const picked = worn(one, 'colour');
    expect(quick(picked)).toBe(true);
    expect(quick(worn(two, 'colour'))).toBe(false);
    for (const open of [true, false]) {
      const got = reportOf(picked, open);
      expect(got.sheets[1]).toBe(reportOf(worn(one, 'line'), open).sheets[1]);
      expect(JSON.stringify(got)).toBe(JSON.stringify(reportOf(worn(two, 'colour'), open)));
    }
  });
});
