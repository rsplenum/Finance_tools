/**
 * UX-83.1 (Rahul, 24-12-2026: "See the free preview" opened the whole 7-page DSCR statement, all 78 monthly rows). A free
 * preview's PDF holds only the pages of the paper's free parts (`freeParts`: the cover with its contents, and the first
 * part that says something), exactly as the paid paper prints them, then one page that says where the rest is. Read here
 * from the built file, on every paper the tools make: no row of a statement, a ratio table or a repayment schedule that
 * stands behind payment is in the file at all, not hidden under a mark.
 */
import { describe, expect, it } from 'vitest';
import { freeParts, once, partTitle, PREVIEW_END, type Doc } from '../site/src/doc/doc';
import { lay, numbered } from '../site/src/doc/layout';
import { pdfOf } from '../site/src/doc/pdf';
import { pdfLines } from '../scripts/read-doc.mjs';
// @ts-expect-error a script without types
import { brokenWords, paperVoiceHits } from '../scripts/slop.mjs';
import { papers } from './papers';
import { reportCases } from './report-cases';

const DAY = new Date('2026-12-14T10:00:00');
type Line = { text: string; y: number; size: number };
/** The preview as the gate's button makes it (Downloads.tsx). */
const asPreview = (d: Doc): Doc => ({ ...d, preview: true, watermark: 'PREVIEW', mark: d.mark ? `Preview · ${d.mark}` : 'Preview' });
const text = async (bytes: Uint8Array) => ((await pdfLines(bytes)) as Line[][]).map((p) => p.map((l) => l.text));
/** A page's lines without the preview's own mark, so a preview's page reads as the paid paper's. */
const unmarked = (lines: string[]) => lines.map((l) => l.replace(/Preview · /, '').replace(/ ?\bPreview$/, '').trim()).filter(Boolean);
/** A row of figures: three amounts or more on a line, as a statement, a ratio table or a schedule prints one. */
const ROW = /\d[\d,.]*\s+-?\(?\d[\d,.]*\)?\s+-?\(?\d[\d,.]*/;

const ALL: [string, Doc][] = [...papers(), ...reportCases()];
const built = Promise.all(ALL.map(async ([id, doc]) => {
  const whole = once(doc), free = freeParts(whole), behind = whole.parts.slice(free);
  // The free parts alone, as a paper of their own: every line the preview may hold.
  const alone = await text(pdfOf({ ...doc, parts: doc.parts.slice(0, free) }, DAY));
  return { id, doc: whole, behind, alone, paid: await text(pdfOf(doc, DAY)), preview: await text(pdfOf(asPreview(doc), DAY)) };
}));

describe('a free preview PDF holds the preview pages alone', () => {
  it('builds every paper both ways', async () => {
    const all = await built;
    expect(all.length).toBeGreaterThan(40);
    for (const id of ['sample dscr', 'sample cma', 'sample report']) expect(all.map((x) => x.id)).toContain(id);
  }, 600_000);

  it('is shorter than the paid paper wherever a part stands behind payment, and ends on the closing page', async () => {
    const off: string[] = [];
    for (const { id, behind, paid, preview } of await built) {
      if (!behind.length) { if (preview.length !== paid.length) off.push(`${id}: nothing behind payment, yet ${preview.length} pages against ${paid.length}`); continue; }
      const last = preview[preview.length - 1] ?? [];
      if (preview.length > paid.length) off.push(`${id}: the preview has ${preview.length} pages, the paid paper ${paid.length}`);
      if (!last.includes(PREVIEW_END.title)) off.push(`${id}: no closing page`);
      // The count it gives is the paid paper's: whole pages, or the last one in part where the next part runs on under it.
      const shown = preview.length - 1, all = last.join(' ');
      const whole = all.includes(PREVIEW_END.shown(shown, paid.length)) && all.includes(PREVIEW_END.rest(shown + 1, paid.length));
      const part = all.includes(PREVIEW_END.shown(shown, paid.length, true)) && all.includes(PREVIEW_END.rest(shown, paid.length));
      if (!whole && !part) off.push(`${id}: the closing page does not count ${shown} of ${paid.length} pages: ${all.slice(0, 160)}`);
      if (!all.includes(PREVIEW_END.opens)) off.push(`${id}: the closing page does not say what a payment opens`);
    }
    expect(off).toEqual([]);
  }, 600_000);

  it('prints each preview page as the paid paper prints it, mark aside', async () => {
    const off: string[] = [];
    for (const { id, behind, paid, preview } of await built) {
      if (!behind.length) continue;
      // Where the part behind payment runs on under the preview's last page, that page stops there: every line it
      // keeps is the paid page's, in the paid page's order. Every page before it is the paid page whole.
      for (let i = 0; i < preview.length - 1; i++) {
        const a = unmarked(preview[i]), b = unmarked(paid[i] ?? []);
        const same = i < preview.length - 2 ? JSON.stringify(a) === JSON.stringify(b) : JSON.stringify(a) === JSON.stringify(b.filter((l) => a.includes(l))) && a.every((l) => b.includes(l));
        if (!same) off.push(`${id}: page ${i + 1} differs: ${a.find((l) => !b.includes(l)) ?? b.find((l) => !a.includes(l))}`);
      }
    }
    expect(off).toEqual([]);
  }, 600_000);

  it('holds no row of a table that stands behind payment', async () => {
    const off: string[] = [];
    for (const { id, doc, behind, alone, paid, preview } of await built) {
      if (!behind.length) continue;
      // Free: the paid pages before the one the first part behind payment starts on, and the free parts' own lines where
      // that part starts under them on a page they share.
      const starts = lay(doc).L.tops.get(behind[0])?.page ?? 0;
      const free = new Set([...paid.slice(0, starts).flat(), ...alone.flat()]), got = new Set(preview.flat());
      const rows = paid.flat().filter((l) => ROW.test(l) && !free.has(l));
      // The fixture is the one meant: the pages behind payment do hold rows of figures.
      if (!rows.length && /dscr|cma|report|projections/.test(id)) off.push(`${id}: no row of figures behind payment to look for`);
      off.push(...rows.filter((l) => got.has(l)).map((l) => `${id}: ${l}`));
    }
    expect(off).toEqual([]);
  }, 600_000);

  it('names on its closing page every part behind payment, with the page it starts on', async () => {
    const off: string[] = [];
    for (const { id, doc, behind, preview } of await built) {
      if (!behind.length) continue;
      const last = (preview[preview.length - 1] ?? []).join('\n'), sectioned = doc.parts.some((p) => p.section);
      for (const p of behind.filter((x) => !sectioned || x.section)) {
        const said = partTitle(p), words = sectioned && !/^Annexure /.test(said) ? numbered(said)[1] : said;
        if (!last.replace(/\s+/g, ' ').includes(words.split(' ').slice(0, 3).join(' '))) off.push(`${id}: "${words}" is not on the closing page`);
      }
    }
    expect(off).toEqual([]);
  }, 600_000);

  it('writes its closing page in the paper’s voice', async () => {
    const lines = [PREVIEW_END.title, PREVIEW_END.shown(1, 6), PREVIEW_END.shown(3, 11), PREVIEW_END.shown(1, 6, true), PREVIEW_END.shown(2, 7, true), PREVIEW_END.shown(4, 12, true), PREVIEW_END.rest(2, 6), PREVIEW_END.rest(6, 6), PREVIEW_END.opens];
    expect(lines.flatMap((l) => [...paperVoiceHits(l), brokenWords(l)].filter(Boolean))).toEqual([]);
    expect(lines.filter((l) => /\b(?:you|your|we|our)\b/i.test(l))).toEqual([]);
  });

  it('the DSCR statement, the CMA data and the project report: the statements, the ratios and the schedule are not in the file', async () => {
    const all = await built, of = (id: string) => { const x = all.find((y) => y.id === id); expect(x, id).toBeDefined(); return x!; };
    const dscr = of('sample dscr'), cma = of('sample cma'), report = of('sample report');
    // Each paid paper does hold what the preview must not.
    expect(dscr.paid.flat().some((l) => /^DSCR \(A ÷ B\)/.test(l))).toBe(true);
    expect(dscr.paid.flat().some((l) => /^Cash available \(A\)/.test(l))).toBe(true);
    expect(cma.paid.flat().some((l) => /^Forms II and III/.test(l))).toBe(true);
    expect(report.paid.flat().some((l) => /Projected (?:statement of profit and loss|balance sheet)/.test(l))).toBe(true);
    const body = (x: typeof dscr) => x.preview.slice(0, -1).flat().join('\n');
    expect(body(dscr)).not.toMatch(/DSCR \(A ÷ B\)|Cash available \(A\)|Debt service \(B\)|Opening balance|Closing balance/);
    // The cover's contents name the forms; none of their rows is in the file (DESK-CMA).
    expect(cma.paid.flat().some((l) => /^Total long-term sources/.test(l))).toBe(true);
    expect(body(cma)).not.toMatch(/Total long-term sources|Total liabilities|Profit before tax|Quick ratio/);
    expect(body(report)).not.toMatch(/Projected balance sheet\n|Opening balance|Closing balance/);
    expect([dscr.preview.length, cma.preview.length, report.preview.length].every((n) => n >= 2)).toBe(true);
    expect(dscr.preview.length).toBeLessThan(dscr.paid.length);
    expect(cma.preview.length).toBeLessThan(cma.paid.length);
    expect(report.preview.length).toBeLessThan(report.paid.length);
  }, 600_000);

  it('a paid paper is untouched: no closing page, every page there', async () => {
    for (const { id, paid } of await built) expect(paid.flat().includes(PREVIEW_END.title), id).toBe(false);
    // The layout a preview is cut from is the paid paper's own where no part ran on: the same count of pages.
    const dscr = (await built).find((x) => x.id === 'sample dscr')!;
    expect(lay(dscr.doc).L.pages.length).toBe(dscr.paid.length);
  }, 600_000);
});
