/**
 * COVER1 (D-UX-437): three covers drawn from the business, never a figure on them. The matcher reads the borrower's own
 * words for what they make; the drawings are pure shapes in points, the same every time, inside their frame; the line
 * cover is ink and paper alone (it must print in black and white); and the report carries a drawing only once the
 * borrower has tapped one.
 */
import { describe, expect, it } from 'vitest';
import { COVER_STYLES, FRAMES, TRADES, coverArt, inksOf, shapesOf, tradeOf, type Cmd, type Item } from '../site/src/doc/cover-art';
import { preview } from '../site/src/report/model';
import { reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { pdfOf } from '../site/src/doc/pdf';
import { pdfPages } from '../scripts/read-doc.mjs';

describe('the trade, from the borrower’s words', () => {
  it.each([
    ['Roasted snacks', 'food'], ['Wholesale of rice and pulses', 'food'], ['Atta chakki', 'food'], ['Bakery', 'food'],
    ['Manufacture of corrugated boxes', 'packaging'], ['Corrugated boxes for food companies', 'packaging'], ['Printed cartons', 'packaging'],
    ['Readymade garments', 'textiles'], ['Commercial laundry', 'textiles'], ['Power loom weaving', 'textiles'],
    ['Steel fabrication', 'metal'], ['CNC machining of auto parts', 'metal'], ['Sheet metal works', 'metal'],
  ])('“%s” is %s', (words, trade) => expect(tradeOf([words])).toBe(trade));

  it('names no trade where none fits, so the borrower picks one', () => {
    for (const w of ['Beauty salon', 'Photography studio', '', '   ']) expect(tradeOf([w])).toBeUndefined();
  });

  it('reads what the business does first, then what it sells', () => {
    expect(tradeOf(['', 'Masala peanuts'])).toBe('food');
    expect(tradeOf(['Steel fabrication', 'Grain silos'])).toBe('metal');
  });
});

const points = (d: Cmd[]) => d.flatMap((c) => (c[0] === 'Z' ? [] : c[0] === 'C' ? [[c[1], c[2]], [c[3], c[4]], [c[5], c[6]]] : [[c[1], c[2]]]));

describe('the drawings', () => {
  for (const t of TRADES) for (const c of COVER_STYLES) {
    const items = coverArt(t.id, c.id), box = FRAMES[c.id].box;
    it(`${t.id}, ${c.id}: inside its frame, finite, and the same every time`, () => {
      // One clip, the frame itself: nothing spills onto the words.
      expect(items).toHaveLength(1);
      const clip = items[0] as Extract<Item, { clip: Cmd[] }>;
      for (const [x, y] of points(clip.clip)) {
        expect(x).toBeGreaterThanOrEqual(box.x - 0.01); expect(x).toBeLessThanOrEqual(box.x + box.w + 0.01);
        expect(y).toBeGreaterThanOrEqual(box.y - 0.01); expect(y).toBeLessThanOrEqual(box.y + box.h + 0.01);
      }
      const shapes = shapesOf(items);
      expect(shapes.length).toBeGreaterThan(c.id === 'minimal' ? 2 : 20);
      for (const s of shapes) {
        expect(points(s.d).flat().every(Number.isFinite)).toBe(true);
        expect(s.fill || s.stroke).toBeTruthy();
        // A hairline below 0.75 pt fades out in print.
        if (s.stroke) expect(s.w).toBeGreaterThanOrEqual(0.75);
      }
      expect(coverArt(t.id, c.id)).toEqual(items);
    });
  }

  it('the line cover is ink and paper alone, so it prints in black and white', () => {
    for (const t of TRADES) expect([...inksOf(coverArt(t.id, 'line'))].sort()).toEqual(['ink', 'paper']);
  });

  it('the plain cover keeps to the paper’s navy, one marigold touch and white', () => {
    for (const t of TRADES) {
      const inks = inksOf(coverArt(t.id, 'minimal'));
      expect([...inks].every((i) => ['navy', 'marigold', 'paper'].includes(i))).toBe(true);
      expect(inks.has('marigold')).toBe(true);
    }
  });

  it('each trade looks its own: no two trades draw the same cover', () => {
    for (const c of COVER_STYLES) expect(new Set(TRADES.map((t) => JSON.stringify(coverArt(t.id, c.id)))).size).toBe(TRADES.length);
  });

  it('draws the plain mark well clear of the words under it', () => {
    for (const c of COVER_STYLES) expect(FRAMES[c.id].top).toBeGreaterThan(FRAMES[c.id].box.y + FRAMES[c.id].box.h + 30);
  });
});

describe('on the report', () => {
  const today = '2026-12-10';
  it('carries no drawing until the borrower taps one', () => {
    const s = reportExample(), d = reportDoc(s, preview(s), today)!;
    const cover = d.parts[0].blocks.find((b) => b.kind === 'cover');
    expect(cover && 'art' in cover && cover.art).toBeFalsy();
  });

  it('prints the chosen drawing on the cover, its words and facts intact and no figure added', async () => {
    const plain = reportExample(), withArt = { ...plain, cover: { style: 'colour' as const, trade: 'food' as const } };
    const a = reportDoc(plain, preview(plain), today)!, b = reportDoc(withArt, preview(withArt), today)!;
    const cover = b.parts[0].blocks.find((x) => x.kind === 'cover');
    expect(cover && 'art' in cover ? cover.art : undefined).toEqual({ style: 'colour', trade: 'food' });
    // The drawing is paths only: the text of every page reads exactly as without it.
    const made = new Date('2026-12-10T10:00:00Z');
    const [pa, pb] = [await pdfPages(pdfOf(a, made)), await pdfPages(pdfOf(b, made))];
    expect(pb).toEqual(pa);
    expect(pb[0]).toContain('Meera Foods');
    for (const style of ['line', 'minimal'] as const) {
      const s = { ...plain, cover: { style, trade: 'food' as const } };
      expect(await pdfPages(pdfOf(reportDoc(s, preview(s), today)!, made))).toEqual(pa);
    }
  });
});
