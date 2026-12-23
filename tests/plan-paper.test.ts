/**
 * The plan of the rooms on paper (PLAN1, Rahul 14-12-2026: "put it on Your estimate and in the PDF"): the estimate's
 * papers carry, on a page of their own, each floor drawn to one scale with the way in and a scale bar, and any rule the
 * rooms could not keep. The PDF, the Word copy and the Excel copy are read back by readers written by others.
 */
import { describe, it, expect } from 'vitest';
import { layoutOf } from '../engine/layout';
import { docText } from '../site/src/doc/doc';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { printable } from '../site/src/doc/face';
import { xlsxOf } from '../site/src/doc/xlsx';
import { pointsPerMetre, segments } from '../site/src/doc/plan-sheet';
import { WIDTH } from '../site/src/doc/layout';
import { ESTIMATE_EXAMPLES } from '../site/src/estimate/examples';
import { EMPTY_PLAN, planPreview, type PlanState } from '../site/src/estimate/plan-model';
import { planDoc } from '../site/src/estimate/plan-document';
import { planSheetOf } from '../site/src/estimate/plan-paper';
import { docxLines, formulaParts, pdfPages, workbook } from '../scripts/read-doc.mjs';

const TODAY = '2026-12-14', MADE = new Date('2026-12-14T10:00:00Z');
const made = (id: string | PlanState) => {
  const s: PlanState = typeof id === 'string' ? ESTIMATE_EXAMPLES.find((e) => e.case.id === id)!.make() : id, p = planPreview(s), plan = p.view!.drawn!.plan;
  const sheet = planSheetOf(layoutOf(plan.home), plan, p.view!.partWhat);
  return { s, p, sheet, doc: planDoc(s, p, TODAY, sheet)! };
};

describe('a curve on paper', () => {
  it('an arc of a quarter circle becomes one cubic curve ending where the arc ends; H and V are lines', () => {
    const segs = segments('M0 0A1 1 0 0 1 1 1H3V4Z');
    expect(segs.map((x) => x.k)).toEqual(['M', 'C', 'L', 'L', 'Z']);
    const c = segs[1] as { x: number; y: number; x1: number; y1: number };
    expect([c.x, c.y]).toEqual([1, 1]);
    // The usual handle of a quarter circle, 4/3 · tan(π/8) ≈ 0.5523 of the radius, from the start along the tangent.
    expect(c.x1).toBeCloseTo(0.5523, 3);
    expect(c.y1).toBeCloseTo(0, 6);
    expect(segs.slice(2, 4)).toEqual([{ k: 'L', x: 3, y: 1 }, { k: 'L', x: 3, y: 4 }]);
  });
  it('a half circle is two curves', () => {
    expect(segments('M0 0A1 1 0 0 1 2 0').filter((x) => x.k === 'C')).toHaveLength(2);
  });
});

describe('the Pune flat: one floor', () => {
  const { s, p, sheet, doc } = made('pune-flat');
  const text = docText(doc), lines = text.split('\n');
  it('drawn at 1:100, a metre 10 mm or 28.35 points, as wide as the page allows', () => {
    expect(sheet.scale).toBe(100);
    expect(pointsPerMetre(100)).toBeCloseTo(28.3465, 4); // 10 mm × 72 / 25.4
    for (const f of sheet.floors) { expect(f.px).toBeCloseTo(pointsPerMetre(100), 9); expect(f.w * f.px).toBeLessThanOrEqual(WIDTH); }
    expect(sheet.floors.map((f) => f.name)).toEqual(['']);
  });
  it('the last annex, on a page of its own: its title, its scale, the way in and the scale bar', () => {
    const last = doc.parts[doc.parts.length - 1];
    expect(last.name).toBe('Plan');
    expect(last.flow).toBeUndefined();
    expect(lines).toContain('Annex 2. Plan of the rooms');
    expect(lines).toContain('Drawn to a scale of 1:100 on A4, the entrance at the foot. The scale bar under each plan holds at any print size.');
    for (const x of ['Entrance', 'Lobby', 'Living and dining', 'Kitchen', '10 ft']) expect(lines).toContain(x);
  });
  it('holds no figure the page did not show, and only letters the PDF prints', () => {
    const plan = docText({ ...doc, parts: [doc.parts[doc.parts.length - 1]] });
    const sources = [JSON.stringify(p), JSON.stringify(s), 'A4 1:100 0 5 10 ft'].join('\n'), figures = plan.match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
    expect(figures.length).toBeGreaterThan(10);
    expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
    expect(lines.filter((l) => !printable(l))).toEqual([]);
  });
  it('without a plan the papers are as before', () => {
    expect(planDoc(s, p, TODAY)!.parts.map((x) => x.name)).toEqual(['Estimate', 'Detailed estimate']); // no paper prints the assumptions (D-DOC-36); the plan takes their annex's number
  });
  it('the PDF, the Excel copy and the Word copy read back with the plan', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE)), last = pages[pages.length - 1];
    for (const x of ['Annex 2. Plan of the rooms', 'Entrance', 'Living and dining', '10 ft']) expect(last).toContain(x);
    expect(pages.slice(0, -1).some((x) => x.includes('Entrance'))).toBe(false);
    const bytes = xlsxOf(doc, MADE), book = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]);
    expect(book.map((x) => x.sheet)).toEqual(['Estimate', 'Detailed estimate', 'Plan']);
    expect(book[2].data.flat()).toContain('Annex 2. Plan of the rooms');
    const { lines: word, messages } = await docxLines(docxOf(doc, MADE));
    expect(messages).toEqual([]);
    expect(word).toContain('Annex 2. Plan of the rooms');
  });
});

describe('the Chennai house on four floors', () => {
  const { sheet, doc } = made('house-g3');
  const lines = docText(doc).split('\n');
  it('every floor at the one scale, named, ground first; the way in on the ground floor only', () => {
    expect(new Set(sheet.floors.map((f) => f.px)).size).toBe(1);
    expect(sheet.floors.map((f) => f.name)).toEqual(['Ground floor', 'First floor', 'Second floor', 'Third floor']);
    const entrance = sheet.floors.map((f) => f.marks.some((m) => m.t === 'text' && m.text === 'Entrance'));
    expect(entrance).toEqual([true, false, false, false]);
    expect(lines).toContain('Annex 3. Plan of the rooms');
    expect(lines).toContain('Drawn to a scale of 1:100 on A4, floor by floor, the entrance at the foot. The scale bar under each plan holds at any print size.');
  });
  it('a rule the rooms could not keep is said under the plan, never only tinted', () => {
    if (!sheet.rules.length) return;
    expect(lines.some((l) => /planning rules? (?:is|are) not met with these rooms/.test(l))).toBe(true);
    for (const r of sheet.rules) expect(lines).toContain(r);
  });
  it('each floor on its own page in the PDF; the Word copy opens clean', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE));
    for (const n of ['Ground floor', 'First floor', 'Second floor', 'Third floor']) expect(pages.filter((x) => x.split('\n').includes(n)).length).toBeGreaterThanOrEqual(1);
    expect((await docxLines(docxOf(doc, MADE))).messages).toEqual([]);
  });
});

describe('a part of the home, and floors added', () => {
  it('a renovated kitchen: the kitchen shaded, the rest of the home faint, and the paper says so', () => {
    const { sheet, doc } = made({ ...EMPTY_PLAN, kind: 'renovate', home: 'flat', part: 'kitchen', city: 'pune', area: '1,000', bhk: '2', level: 2 });
    expect(sheet.part).toBe('The kitchen');
    expect(docText(doc).split('\n')).toContain('Drawn to a scale of 1:100 on A4, the entrance at the foot. The scale bar under each plan holds at any print size. The kitchen shaded, the rest of the home faint.');
  });
  it('a whole flat renovated says nothing of a part', () => {
    expect(made({ ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'pune', area: '1,000', bhk: '2', level: 2 }).sheet.part).toBeUndefined();
  });
  it('a floor added on a house is reached by its stair: no way in from the road is drawn or said', () => {
    const { sheet, doc } = made({ ...EMPTY_PLAN, kind: 'extend', floors: 1, city: 'pune', area: '1,000', bhk: '2', level: 1 });
    expect(sheet.floors.some((f) => f.marks.some((m) => m.t === 'text' && m.text === 'Entrance'))).toBe(false);
    expect(docText(doc)).not.toContain('the entrance at the foot');
    expect(docText(doc).split('\n')).toContain('Drawn to a scale of 1:100 on A4. The scale bar under each plan holds at any print size.');
  });
});
