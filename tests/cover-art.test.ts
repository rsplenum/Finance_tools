/**
 * COVER1 (D-UX-437) and REV43b: covers drawn from the business over the whole page, never a figure on them. The matcher
 * reads the borrower's own words for what they make; the drawings are pure shapes in points, the same every time for
 * one name and different between names, inside the page and clear of the box the words are set in; the line cover is
 * ink and paper alone (it must print in black and white); and the report carries a drawing only once the borrower has
 * tapped one.
 */
import { describe, expect, it } from 'vitest';
import { COMPOSITIONS, COVER_STYLES, TRADES, coverArt, coverPlan, inksOf, shapesOf, tradeOf, type Box, type Cmd, type Item } from '../site/src/doc/cover-art';
import { preview } from '../site/src/report/model';
import { reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { pdfOf } from '../site/src/doc/pdf';
import { lay } from '../site/src/doc/layout';
import type { Doc } from '../site/src/doc/doc';
import { pdfPages } from '../scripts/read-doc.mjs';

describe('the trade, from the borrower’s words', () => {
  it.each([
    ['Roasted snacks', 'food'], ['Wholesale of rice and pulses', 'food'], ['Atta chakki', 'food'], ['Bakery', 'bakery'], ['Cake shop', 'bakery'],
    ['Manufacture of corrugated boxes', 'packaging'], ['Corrugated boxes for food companies', 'packaging'], ['Printed cartons', 'packaging'],
    ['Readymade garments', 'textiles'], ['Commercial laundry', 'textiles'], ['Power loom weaving', 'textiles'],
    ['Steel fabrication', 'metal'], ['CNC machining of auto parts', 'metal'], ['Sheet metal works', 'metal'],
    ['Milk and paneer', 'dairy'], ['Ice cream parlour', 'dairy'], ['Poultry farm', 'farm'], ['Offset printing', 'printing'],
    ['Injection moulding of plastic parts', 'plastics'], ['Car repair garage', 'auto'], ['Two wheeler service centre', 'auto'],
    ['Solar inverters', 'electrical'], ['Ayurvedic medicines', 'chemicals'], ['Wooden furniture', 'wood'], ['Brick kiln', 'building'],
    ['Truck transport', 'transport'], ['Kirana store', 'retail'], ['Restaurant', 'hotel'], ['Dental clinic', 'services'],
  ])('“%s” is %s', (words, trade) => expect(tradeOf([words])).toBe(trade));

  // The review's misfires: a short stem inside a longer word named the wrong trade (COVER1 review).
  it.each([
    ['Roasted nuts', 'food'], ['Dry fruits and nuts', 'food'], ['Flour mill', 'food'], ['Nut bolt manufacturing', 'metal'],
    ['Wire drawing', 'metal'], ['Steel re-rolling mill', 'metal'], ['Dress materials', 'textiles'],
  ])('“%s” is %s', (words, trade) => expect(tradeOf([words])).toBe(trade));

  it('reads no trade into a word that only starts like one', () => {
    for (const [w, not] of [['Nutrition bars', 'food'], ['Wireless routers', 'metal'], ['Rolling papers', 'metal'], ['Diesel generator repair', 'metal'],
      ['Paper mill', 'food'], ['Saw mill', 'food'], ['Trading in Gurugram', 'food'], ['Pulse oximeters', 'food'], ['Hair dressing salon', 'textiles']])
      expect(tradeOf([w]), w).not.toBe(not);
  });

  it('names a shop or a service only when nothing made is named', () => {
    expect(tradeOf(['Wholesale of spices'])).toBe('food');
    expect(tradeOf(['Mobile repair shop'])).toBe('electrical');
    expect(tradeOf(['Trading in Gurugram'])).toBe('retail');
  });

  it('names no trade where none fits, so the borrower picks one', () => {
    for (const w of ['Nutrition bars', 'Rolling papers', 'Paper mill', 'Pulse oximeters', '', '   ']) expect(tradeOf([w]), w).toBeUndefined();
  });

  it('reads what the business does first, then what it sells', () => {
    expect(tradeOf(['', 'Masala peanuts'])).toBe('food');
    expect(tradeOf(['Steel fabrication', 'Grain silos'])).toBe('metal');
  });

  it('draws for any business: no trade named is never left without a cover', () => {
    expect(TRADES.find((t) => t.id === 'general')?.words).toBeUndefined();
    expect(shapesOf(coverArt('general', 'colour', 'Anand Associates')).length).toBeGreaterThan(20);
  });
});

const points = (d: Cmd[]) => d.flatMap((c) => (c[0] === 'Z' ? [] : c[0] === 'C' ? [[c[1], c[2]], [c[3], c[4]], [c[5], c[6]]] : [[c[1], c[2]]]));
const boundsOf = (d: Cmd[]): Box => {
  const ps = points(d), xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
};
const cut = (a: Box, b: Box): Box | undefined => {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), r = Math.min(a.x + a.w, b.x + b.w), t = Math.min(a.y + a.h, b.y + b.h);
  return r > x && t > y ? { x, y, w: r - x, h: t - y } : undefined;
};
/** Where each mark can show: its bounds (half its stroke out) within every clip around it; none when clipped away. */
const marks = (items: Item[], within: Box = { x: -1e6, y: -1e6, w: 2e6, h: 2e6 }): { box: Box; ink: string; at: number }[] =>
  items.flatMap((i, at) => {
    if ('clip' in i) { const c = cut(within, boundsOf(i.clip)); return c ? marks(i.items, c).map((m) => ({ ...m, at })) : []; }
    const b = boundsOf(i.d), half = i.stroke ? (i.w ?? 0) / 2 : 0, box = cut(within, { x: b.x - half, y: b.y - half, w: b.w + 2 * half, h: b.h + 2 * half });
    return box ? [{ box, ink: String(i.fill ?? i.stroke), at }] : [];
  });
const covers = (inner: Box, outer: Box) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;
const PAGE: Box = { x: 0, y: 0, w: 595.28, h: 841.89 };

describe('the drawings', () => {
  const NAMES = ['Meera Foods', 'Shree Laxmi Narayan Agro Food Products Private Limited', 'A', ''];
  for (const t of TRADES) for (const c of COVER_STYLES) it(`${t.id}, ${c.id}: inside the page, clear of the words, and the same every time`, () => {
    for (const name of NAMES) {
      const plan = coverPlan(t.id, c.id, name), { text } = plan, items = plan.items;
      expect(COMPOSITIONS).toContain(plan.composition);
      // The words' box: on the page, with room for the name and the facts.
      expect(covers(text, { x: 30, y: 30, w: PAGE.w - 60, h: PAGE.h - 60 }), name).toBe(true);
      expect(text.w).toBeGreaterThanOrEqual(280);
      expect(text.h).toBeGreaterThanOrEqual(320);
      const shapes = shapesOf(items);
      expect(shapes.length).toBeGreaterThan(c.id === 'minimal' ? 2 : 20);
      for (const s of shapes) {
        expect(points(s.d).flat().every(Number.isFinite)).toBe(true);
        expect(s.fill || s.stroke).toBeTruthy();
        // A hairline below 0.75 pt fades out in print.
        if (s.stroke) expect(s.w).toBeGreaterThanOrEqual(0.75);
      }
      // Every mark that shows is on the page; after the paper laid under the words (a card), none crosses them.
      const all = marks(items);
      for (const m of all) expect(covers(m.box, { x: -0.5, y: -0.5, w: PAGE.w + 1, h: PAGE.h + 1 }), `${name}: ${JSON.stringify(m.box)}`).toBe(true);
      const card = items.reduce((k, i, at) => (!('clip' in i) && i.fill === 'paper' && covers(text, boundsOf(i.d)) ? at : k), -1);
      for (const m of all.filter((x) => x.at > card)) expect(cut(m.box, text), `${name}: ${m.ink} ${JSON.stringify(m.box)}`).toBeUndefined();
      expect(coverPlan(t.id, c.id, name)).toEqual(plan);
    }
  });

  it('the line cover is ink and paper alone, so it prints in black and white', () => {
    for (const t of TRADES) for (const n of ['Meera Foods', 'Kaveri Textiles', 'Om Pharma', 'Sai Electricals'])
      expect([...inksOf(coverArt(t.id, 'line', n))].sort(), `${t.id} ${n}`).toEqual(['ink', 'paper']);
  });

  it('the plain cover keeps to the paper’s navy, one marigold touch and white', () => {
    for (const t of TRADES) for (const n of ['Meera Foods', 'Kaveri Textiles', 'Om Pharma', 'Sai Electricals']) {
      const inks = inksOf(coverArt(t.id, 'minimal', n));
      expect([...inks].every((i) => ['navy', 'marigold', 'paper'].includes(i)), `${t.id} ${n}`).toBe(true);
      expect(inks.has('marigold')).toBe(true);
    }
  });

  it('each trade looks its own: no two trades draw the same cover', () => {
    for (const c of COVER_STYLES) expect(new Set(TRADES.map((t) => JSON.stringify(coverArt(t.id, c.id, 'Meera Foods')))).size).toBe(TRADES.length);
  });

  it('two businesses of one trade get different covers, and the three offered to one take three compositions', () => {
    const names = ['Meera Foods', 'Annapurna Snacks', 'Shree Ganesh Masala', 'Patil Agro', 'Gupta Namkeen', 'Royal Spices'];
    for (const c of COVER_STYLES) expect(new Set(names.map((n) => JSON.stringify(coverArt('food', c.id, n)))).size).toBe(names.length);
    for (const n of names) expect(new Set(COVER_STYLES.map((c) => coverPlan('food', c.id, n).composition)).size).toBe(3);
    expect(new Set(names.flatMap((n) => COVER_STYLES.map((c) => coverPlan('food', c.id, n).composition))).size).toBe(COMPOSITIONS.length);
  });

  it('the name seeds the cover however it is typed', () => {
    expect(coverArt('metal', 'colour', ' Precision Gears ')).toEqual(coverArt('metal', 'colour', 'precision gears'));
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

describe('a long name under a drawing', () => {
  // The review's case: 102 letters of name, a lender, a preparer and the provisional box, under the colour drawing.
  const cover = (style: 'colour' | 'line' | 'minimal'): Doc => ({
    title: 'x', header: 'x', parts: [{ name: 'cover', blocks: [{
      kind: 'cover', kicker: 'Project report', art: { style, trade: 'food' },
      title: 'Shree Laxmi Narayan Agro Food Products and Roasted Snacks Manufacturing Private Limited, Unit Two, Nashik',
      sub: 'Roasted snacks and namkeen', lines: ['Projections for 2027-28 to 2031-32'],
      facts: [['To', 'The lender, its Nashik main branch office'], ['Prepared by', 'R. K. Associates, Chartered Accountants'], ['Date', '10 December 2026']],
      mark: { title: 'Provisional', text: 'Two facts are still needed.' },
    }] }],
  } as unknown as Doc);
  const baselines = (ops: string[]) => ops.flatMap((o) => { const m = /Tf(?: \S+ Tc)? \S+ (\S+) Td/.exec(o); return m ? [Number(m[1])] : []; });

  for (const style of ['colour', 'line', 'minimal'] as const) it(`${style}: its words stay clear of the facts`, () => {
    const ys = baselines(lay(cover(style)).L.pages[0]);
    // Texts in order: the words, then each fact's name and value, then the box's title and its line.
    const words = ys.slice(0, ys.length - 3 * 2 - 2), facts = ys.slice(ys.length - 3 * 2 - 2, -2);
    expect(Math.min(...words) - Math.max(...facts)).toBeGreaterThanOrEqual(30);
  });
});
