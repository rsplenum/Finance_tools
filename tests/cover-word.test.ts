/**
 * The drawn cover in the Word copy (UX-63 follow-up): the PDF's full page from the same plan (`coverPlan`), as one group
 * behind the text anchored at the page's corner, every line of words where the plan sets it, Word's lines no wider than
 * the PDF's, and the clips the PDF uses worked out in geometry (cover-word.ts). Read back from the file's own XML.
 */
import { describe, expect, it } from 'vitest';
import { COVER_STYLES, TRADES, coverPlan, inksOf, type Cmd, type CoverStyle, type CoverWords, type Item, type Trade } from '../site/src/doc/cover-art';
import { flatten, inkHex, narrowed, pieces } from '../site/src/doc/cover-word';
import { PAGE } from '../site/src/doc/cover-pen';
import { textWidth } from '../site/src/doc/face';
import { ARIAL_B, ARIAL_R } from '../site/src/doc/arial-widths';
import { docxOf } from '../site/src/doc/docx';
import type { Doc } from '../site/src/doc/doc';
import { docxLines, zipPart } from '../scripts/read-doc.mjs';

const MADE = new Date('2026-10-15T10:00:00Z');
const WORDS: CoverWords = {
  kicker: 'Project report', title: 'Meera Foods', sub: 'Roasted snacks', lines: ['Projections for 2027-28 to 2031-32'],
  facts: [['Partners', 'Meera Patil, Suresh Jadhav'], ['Date', '15 October 2026'], ['Report', 'No. FS-2026-SNK-0001, version 1']],
};
const docOf = (trade: Trade, style: CoverStyle, c: CoverWords = WORDS, firm?: Doc['firm']): Doc => ({
  title: c.title, header: 'Project report', footer: 'Meera Foods', creator: 'test', ...(firm ? { firm } : {}),
  parts: [{ name: 'Cover', blocks: [{ kind: 'cover', ...c, art: { trade, style } }] }, { name: 'Next', blocks: [{ kind: 'text', text: 'The paper runs on.' }] }],
});
const documentXml = async (d: Doc) => (await zipPart(docxOf(d, MADE), 'word/document.xml')) as string;
const texts = (x: string) => [...x.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1].replace(/&amp;/g, '&'));

describe('the Word cover is the PDF’s plan', () => {
  it('a group behind the text, A4 from the page’s corner, every word of the plan in the plan’s order, then the paper on a new page', async () => {
    for (const style of COVER_STYLES.map((s) => s.id)) for (const trade of ['food', 'textiles', 'transport', 'general'] as Trade[]) {
      const x = await documentXml(docOf(trade, style)), plan = coverPlan(trade, style, WORDS);
      expect(x).toMatch(/<wp:anchor [^>]*behindDoc="1"/);
      expect(x).toContain('<wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV>');
      expect(x).toContain(`<wp:extent cx="${Math.round(PAGE.w * 12700)}" cy="${Math.round(PAGE.h * 12700)}"/>`);
      const cover = x.slice(0, x.indexOf('</wp:anchor>'));
      expect(texts(cover), `${trade} ${style}`).toEqual(plan.words.map((w) => w.t));
      // No card of facts and no second title: the old drawn cover's table is gone.
      expect(x).not.toContain('<w:tbl>');
      expect(x.slice(x.indexOf('</wp:anchor>'))).toMatch(/^<\/wp:anchor><\/w:drawing><\/w:r><\/w:p><w:p><w:r><w:br w:type="page"\/><\/w:r><\/w:p>/);
      // Every shape inside the page, in the group's hundredths of a point.
      for (const m of cover.matchAll(/<wps:spPr><a:xfrm><a:off x="(-?\d+)" y="(-?\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"\/>/g)) {
        const [x0, y0, w, h] = m.slice(1).map(Number);
        expect(x0).toBeGreaterThanOrEqual(-1); expect(y0).toBeGreaterThanOrEqual(-1);
        expect(x0 + w).toBeLessThanOrEqual(Math.round(PAGE.w * 100) + 1); expect(y0 + h).toBeLessThanOrEqual(Math.round(PAGE.h * 100) + 1);
      }
    }
  });

  it('the same inks as the PDF; the line cover is ink and paper alone; the firm’s colour in navy’s place', async () => {
    const used = (x: string) => new Set([...x.slice(0, x.indexOf('</wp:anchor>')).matchAll(/<a:srgbClr val="([0-9A-F]{6})"\/>/g)].map((m) => m[1]));
    for (const style of COVER_STYLES.map((s) => s.id)) {
      const plan = coverPlan('metal', style, WORDS), want = new Set([...inksOf(plan.items)].map(inkHex('203C50')));
      const got = used(await documentXml(docOf('metal', style)));
      for (const h of got) expect(want.has(h), `${style} ${h}`).toBe(true);
    }
    expect(used(await documentXml(docOf('food', 'line')))).toEqual(new Set(['1A1A1A', 'FFFFFF']));
    const firm = { name: 'Kale and Associates', address: '12 Station Road, Pune', colour: '#7a1f5c' };
    const navy = await documentXml(docOf('general', 'minimal')), plum = await documentXml(docOf('general', 'minimal', WORDS, firm));
    expect(navy).toContain('203C50');
    expect(plum).toContain('7A1F5C');
    expect(plum.slice(0, plum.indexOf('</wp:anchor>'))).not.toContain('"203C50"');
  });

  it('a name of any length stays on the cover, the words still words a reader of Word finds', async () => {
    const long = { ...WORDS, title: 'Shree Ganesh Textiles and Garments Private Limited' };
    const { lines, messages } = await docxLines(docxOf(docOf('textiles', 'colour', long), MADE));
    expect(messages.filter((m: { type: string }) => m.type === 'error')).toEqual([]);
    expect(lines.join(' ')).toContain('The paper runs on.');
    const x = await documentXml(docOf('textiles', 'colour', long));
    expect(texts(x).join(' ')).toContain('Shree Ganesh');
  });

  it('a cover without a drawing still opens page 1 and the paper runs on under it (PAPER3)', async () => {
    const d: Doc = { ...docOf('food', 'colour'), parts: [{ name: 'Cover', blocks: [{ kind: 'cover', ...WORDS }] }, { name: 'Next', blocks: [{ kind: 'text', text: 'The paper runs on.' }] }] };
    const x = await documentXml(d);
    expect(x).not.toContain('<wp:anchor');
    expect(x).not.toContain('<w:br w:type="page"/>');
    expect(texts(x)).toContain('Meera Foods');
  });
});

describe('Word’s lines are no wider than the PDF’s', () => {
  // Arial's widths are Helvetica's (pdf.js metrics.js): a few known by heart from the Core 14 metrics.
  it('the widths table: space 278, "a" 556, "W" 944, "i" 222 regular and 278 bold', () => {
    const at = (ch: string) => ch.charCodeAt(0) - 32;
    expect([ARIAL_R[at(' ')], ARIAL_R[at('a')], ARIAL_R[at('W')], ARIAL_R[at('i')], ARIAL_B[at('i')]]).toEqual([278, 556, 944, 222, 278]);
    expect(ARIAL_R.length).toBe(95);
    expect(ARIAL_B.length).toBe(95);
  });
  it('narrowed to the PDF’s width, never widened', () => {
    for (const [t, font] of [['Meera Foods', 'B'], ['Shree Ganesh Textiles and', 'B'], ['Projections for 2027-28 to 2031-32', 'R'], ['iiii', 'R']] as const) {
      const k = narrowed(t, font), arial = [...t].reduce((a, ch) => a + (font === 'B' ? ARIAL_B : ARIAL_R)[ch.charCodeAt(0) - 32], 0);
      expect(k).toBeLessThanOrEqual(100);
      expect((arial * k) / 100).toBeLessThanOrEqual(textWidth(t, font, 1000) + 1e-9);
      if (k < 100) expect((arial * (k + 1)) / 100).toBeGreaterThan(textWidth(t, font, 1000));
    }
  });
});

describe('the clips worked out in geometry', () => {
  const sq = (x: number, y: number, s: number) => [['M', x, y], ['L', x + s, y], ['L', x + s, y + s], ['L', x, y + s], ['Z']] as Cmd[];
  const ink = inkHex('203C50');
  it('a fill across a rectangle’s edge is cut to the rectangle; one inside keeps its path; one outside is left out', () => {
    const items: Item[] = [{ clip: sq(0, 0, 100), items: [{ d: sq(50, 50, 100), fill: 'ink' }, { d: sq(10, 10, 20), fill: 'paper' }, { d: sq(200, 200, 10), fill: 'ink' }] }];
    const out = pieces(items, ink);
    expect(out).toHaveLength(2);
    const pts = flatten(out[0].d)[0].pts;
    expect(Math.max(...pts.map((p) => p[0]))).toBeCloseTo(100);
    expect(Math.min(...pts.map((p) => p[0]))).toBeCloseTo(50);
    // The square 50 to 150 cut to 0 to 100: 50 by 50, by the shoelace.
    const area = Math.abs(pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    expect(area).toBeCloseTo(2500);
    expect(out[1].d).toEqual(sq(10, 10, 20));
  });
  it('a face’s hatching stays inside the face, a circle here', () => {
    const k = 0.5523, r = 40, cx = 100, cy = 100;
    const circle = [['M', cx + r, cy], ['C', cx + r, cy + k * r, cx + k * r, cy + r, cx, cy + r], ['C', cx - k * r, cy + r, cx - r, cy + k * r, cx - r, cy],
      ['C', cx - r, cy - k * r, cx - k * r, cy - r, cx, cy - r], ['C', cx + k * r, cy - r, cx + r, cy - k * r, cx + r, cy], ['Z']] as Cmd[];
    const lines: Cmd[] = [];
    for (let t = -60; t <= 60; t += 5) lines.push(['M', cx - 60, cy + t], ['L', cx + 60, cy + t]);
    const out = pieces([{ clip: circle, items: [{ d: lines, stroke: 'ink', w: 0.75 }] }], ink);
    const segs = flatten(out[0].d);
    expect(segs.length).toBe(15); // the lines less than 40 from the centre, at 5 apart: -35 to 35; the two that only touch it draw nothing
    for (const s of segs) for (const [x, y] of s.pts) expect(Math.hypot(x - cx, y - cy)).toBeLessThanOrEqual(r + 0.5);
    expect(out[0].fill).toBeUndefined();
  });
  it('every trade’s three covers convert with no clip left and no point off the page', { timeout: 60_000 }, () => {
    for (const t of TRADES.map((x) => x.id)) for (const s of COVER_STYLES.map((x) => x.id)) {
      const plan = coverPlan(t, s, WORDS);
      const out = pieces([{ clip: [['M', 0, 0], ['L', PAGE.w, 0], ['L', PAGE.w, PAGE.h], ['L', 0, PAGE.h], ['Z']], items: plan.items }], ink);
      expect(out.length, `${t} ${s}`).toBeGreaterThan(0);
      for (const p of out) for (const sub of flatten(p.d)) for (const [x, y] of sub.pts) {
        expect(x).toBeGreaterThanOrEqual(-0.01); expect(y).toBeGreaterThanOrEqual(-0.01);
        expect(x).toBeLessThanOrEqual(PAGE.w + 0.01); expect(y).toBeLessThanOrEqual(PAGE.h + 0.01);
      }
    }
  });
});
