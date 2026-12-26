/**
 * REPORT37-W4 (PR-23, PR-29, PR-30, PR-31): the officer's notepad, the owners' own words and the drawn covers, read on the
 * finished document and in the finished files. The cockpit's own checks are in arrange.test.ts and officer.test.ts.
 */
import { readFileSync, readdirSync } from 'node:fs';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { composeReport, type ComposeInput, type Composed, type Span } from '../engine/report-compose';
import { OWN_MOST, editOf, filled, holds, keysOf, ownBlocks, ownPrinted, readThen, templateFrom, wordsIn, type OwnChapter, type TextEdit } from '../engine/report-own';
import { docxLines, pdfLines, workbook } from '../scripts/read-doc.mjs';
import { once, type Block, type Doc } from '../site/src/doc/doc';
import { docxOf } from '../site/src/doc/docx';
import { lay } from '../site/src/doc/layout';
import { pdfOf } from '../site/src/doc/pdf';
import { xlsxOf } from '../site/src/doc/xlsx';
import { answerRows } from '../site/src/report/answers';
import { oursOf, reportDoc, treeInput } from '../site/src/report/document';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { officerQueries } from '../engine/officer';
import { firstRun, projectReport, type Report } from '../engine/report';
import { AS_TYPED } from '../engine/plan';
import { lentFor } from '../engine/report-review';
import type { Arranged } from '../site/src/report/arrange';
import { LOCK_LEVERS, keptOn, moves } from '../site/src/report/Mend';
import { EMPTY, applyPlan, boardOf, inputOf, loanShareView, planOf, preview, standsOf, wcByOf, type PlanView, type ReportState } from '../site/src/report/model';
import { glancePart, reportPages } from '../site/src/desk/pages';
import { assumedLines } from '../site/src/report/assumed';
import { officerAsks, officerNotes } from '../site/src/report/officer-notes';
import { STANCES } from '../site/src/desk/stances';
import { padDoc } from '../site/src/report/pages';
import { leftOf } from '../site/src/report/Report';
import { buildCaseNotes, type ReviewProps } from '../site/src/report/Review';
import { stepOfBox, stepsOf } from '../site/src/report/steps';
import { CANVAS, canvasOf, readingOf, typedFigures } from '../site/src/report/writeup';
import { PAGE as LOSS } from './loss-case';

const DAY = new Date('2026-12-26T10:00:00'), TODAY = '2026-12-26';
const CASES = REPORT_EXAMPLES.map((e) => ({ id: e.case.id, s: e.make(DAY) }));
const made = new Map<ReportState, Doc>();
const docOf = (s: ReportState): Doc => { if (!made.has(s)) made.set(s, reportDoc(s, preview(s), TODAY, true) as Doc); return made.get(s) as Doc; };
const byId = (id: string) => CASES.find((c) => c.id === id)!.s;
const notesOf = (s: ReportState) => {
  const p = preview(s), left = leftOf(s, p);
  const props: ReviewProps = { s, p, pro: false, steps: stepsOf(s), at: 0, left, total: 0, done: (id) => !left[id], rows: answerRows(s) as ReviewProps['rows'], assumed: [], limits: new Map(), assumedBoxes: new Set(), end: false, toRow: () => {}, onGo: () => {} };
  return buildCaseNotes(props, officerAsks(s), []);
};

describe('the notepad’s pages (PR-23)', () => {
  it('the glance is the PDF’s page 2: eight key figures, the cost beside the means, the particulars, eight ratios, the charts', () => {
    for (const { id, s } of CASES) {
      const doc = docOf(s), g = glancePart(doc)!, kinds = g.blocks.map((b) => b.kind);
      expect(kinds, id).toEqual(['figures', 'side', ...(kinds.includes('text') ? ['text'] : []), 'heading', 'facts', 'tests', 'glance']);
      const of = <K extends Block['kind']>(k: K) => g.blocks.find((b) => b.kind === k) as Extract<Block, { kind: K }>;
      expect(of('figures').items, id).toHaveLength(8);
      expect(of('tests').items, id).toHaveLength(8);
      // The same blocks as the document's own, not a second working: every figure of the pane is on the paper.
      const page = JSON.stringify(doc.parts);
      for (const f of of('figures').items) expect(page, `${id} ${f.label}`).toContain(JSON.stringify(f.value));
    }
  });
  it('the assumptions are the basis chapter, a line each, and each changes the box that asks it', () => {
    for (const { id, s } of CASES) {
      const lines = assumedLines(docOf(s)), rows = answerRows(s);
      expect(lines.length, id).toBeGreaterThan(8);
      for (const l of lines) { expect(l.what && l.value, `${id} ${l.what}`).toBeTruthy(); if (l.box) expect(stepOfBox(l.box, s), l.box).not.toBe('check'); }
      expect(new Set(lines.map((l) => l.what)).size, id).toBe(lines.length);
      expect(Object.keys(rows).length).toBeGreaterThan(0);
    }
  });
  it('the report has a bookmark for every page of the contents, in the paper’s order', () => {
    for (const { id, s } of CASES) {
      const doc = docOf(s), pages = reportPages(doc, true);
      expect(pages.slice(0, 3).map((p) => p.mark), id).toEqual(['Cover', 'Contents', 'Glance']);
      const nos = pages.map((p) => p.mark).filter((m) => /^\d+$/.test(m)).map(Number), annex = pages.map((p) => p.mark).filter((m) => /^[A-Z]$/.test(m));
      expect(nos, id).toEqual(nos.map((_, i) => i + 1)); expect(nos.length, id).toBeGreaterThanOrEqual(9);
      expect(annex, id).toEqual(annex.map((_, i) => String.fromCharCode(65 + i)));
      expect(new Set(pages.map((p) => p.mark)).size, id).toBe(pages.length);
      expect(pages.every((p) => p.open && p.part.blocks.length > 0), id).toBe(true);
      // The cover and the contents are one part of the paper and two pages of the pad.
      expect(pages.length, id).toBe(once(doc).parts.length + 1);
    }
  });
  it('behind payment a locked page holds nothing to copy, and names what is in it without a figure', () => {
    for (const { id, s } of CASES) {
      const pages = reportPages(docOf(s), false), locked = pages.filter((p) => !p.open);
      expect(pages.filter((p) => p.open).map((p) => p.mark), id).toEqual(['Cover', 'Contents', 'Glance']);
      // Every chapter with a table or a heading says what it holds; one of plain words alone has its page number.
      const whole = new Map(reportPages(docOf(s), true).map((p) => [p.id, p.part.blocks]));
      for (const p of locked) if (whole.get(p.id)!.some((b) => b.kind === 'table' || b.kind === 'pairs')) expect(p.holds.length, `${id} ${p.name}`).toBeGreaterThan(0);
      for (const p of locked) { expect(p.part.blocks, `${id} ${p.name}`).toEqual([]); expect(p.holds.join(' '), `${id} ${p.name}`).not.toMatch(/₹|\d{2,}/); }
    }
  });
  it('says the pages the download has', async () => {
    const s = byId('meera'), pad = padDoc(s, preview(s), TODAY)!;
    expect((await pdfLines(pdfOf(pad.doc, DAY))).length).toBe(pad.pages.total);
    // Each page of the pad is found in the count by its own heading, so its contents and a locked page say where it stands.
    const at = new Map(pad.pages.sections);
    for (const p of reportPages(pad.doc, false).filter((x) => x.kind === 'part')) expect(at.get(p.title), p.title).toBeGreaterThan(1);
  });
});

describe('the three stances (PR-25)', () => {
  it('say the test they hold in the data’s own figures', () => {
    expect(STANCES.map((d) => d.test)).toEqual(['sales 10% lower, costs 10% higher or the rate 2 points higher', 'sales 5% lower, costs 5% higher or the rate 1 point higher', '']);
    for (const d of STANCES) if (d.test) expect(d.says).toBe(`Meets every benchmark, and still does with ${d.test}.`);
  });
});
describe('the loan’s share of the cost (PR-10, PR-23)', () => {
  it('is read from the report’s own cost, the interest before sales in it, by the officer and by the loan step alike', () => {
    // By hand: 8,00,000 + 12,00,000 + 1,38,033 margin + 73,333 interest = 22,11,366; 75% of it is 16,58,524.5; the loan of 20,00,000 is 90.44%, 3,41,475.5 above.
    const s = byId('cafe'), q = officerQueries(inputOf(s), { of: 'msme' }).find((x) => x.id === 'loanShare')!;
    expect(q.is).toBeCloseTo((2000000 / 2211366) * 100, 3); expect(Math.abs((q.by as number) - 341475.5)).toBeLessThan(1);
    expect(q.eq).toContain('Loan 90.44% of the cost of project > 75%');
    expect(loanShareView(s)).toMatchObject({ line: '90.44% of the cost of project' }); expect(loanShareView(s)!.over).toContain('₹3,41,475');
    expect(officerAsks(s)[0].brief).toBe('Loan ₹3.4 L above 75% of project cost');
    // The smaller loan answers it, though it lowers the interest and so the cost; a thousand and a half more does not.
    const x = inputOf(s), at = (amount: number) => officerQueries({ ...x, loan: { ...x.loan, amount } }, { of: 'msme' }).find((k) => k.id === 'loanShare');
    expect(at(q.mend as number)).toBeUndefined(); expect(at((q.mend as number) + 1500)).toBeDefined();
  });
  it('is one less the other sources in every sample, and falls back to the figures typed while the report cannot be worked', () => {
    for (const { id, s } of CASES) { const r = projectReport(inputOf(s)) as Report, b = lentFor(inputOf(s), r);
      expect(b, id).toMatchObject({ worked: true, cost: r.projectCost }); expect(b!.lent, id).toBeCloseTo(r.projectCost - r.finance.promoter - r.finance.subsidy - r.finance.unsecured - r.finance.earnings, 2); }
    const s = { ...byId('cafe'), fixedMonth: '' }; expect(loanShareView({ ...s, products: [] } as ReportState)!.line).toContain('of the cost of project so far');
  });
});
describe('the officer beside the answers (PR-23)', () => {
  it('Rahul’s ₹150 lakh case: the loss first, in one line a phone holds', () => {
    // By hand: sales 150 L; materials 60% = 90 L; fixed 5 L × 12 = 60 L; drawings 2 L × 12 = 24 L. 174 − 150 = 24 L.
    const asks = officerAsks(LOSS);
    expect(asks[0]).toMatchObject({ id: 'deficit', step: 'costs', tone: 'stop', brief: 'Costs exceed sales by ₹24 L a year' });
    for (const { s } of [...CASES, { s: LOSS }]) for (const q of officerAsks(s)) { expect(q.brief.length, q.brief).toBeLessThanOrEqual(40); expect(stepOfBox(q.box, s)).toBe(q.step); }
  });
  it('each question is asked once: on the line it doubts, or at its part’s foot', () => {
    for (const { s } of [...CASES, { s: LOSS }]) {
      const asks = officerAsks(s), parts = notesOf(s), said = parts.flatMap((p) => [...p.lines.flatMap((l) => l.asks), ...p.loose]);
      expect(said.map((q) => q.id).sort()).toEqual(asks.map((q) => q.id).sort());
      expect(Object.values(officerNotes(s, asks)).flat().length).toBe(asks.length);
    }
  });
  it('a line shows an answer; a box left empty waits under "Show empty fields", never as a dash', () => {
    for (const { id, s } of [...CASES, { id: 'loss', s: LOSS }]) for (const part of notesOf(s)) {
      for (const l of part.lines) expect(l.text, `${id} ${l.key}`).toMatch(/[^\s–—-]/);
      const keys = part.lines.map((l) => l.key), blanks = part.blanks.map((b) => b.key);
      expect(blanks.filter((k) => keys.includes(k)), id).toEqual([]); expect(new Set(blanks).size, id).toBe(blanks.length);
    }
  });
});

const fig = (s: string): Span => ({ t: 'fig', s }), txt = (s: string): Span => ({ t: 'typed', s }), fixed = (s: string): Span => ({ t: 'text', s });
const wordsOf = (c: Composed) => { const out: { key: string; b: Extract<Composed['chapters'][number]['blocks'][number], { kind: 'para' }> }[] = [];
  for (const ch of c.chapters) if ((CANVAS as readonly string[]).includes(ch.id)) { const ks = keysOf(ch); for (const b of ch.blocks) { const key = ks.get(b); if (b.kind === 'para' && key && b.spans.length && !/fact\.privacy|is-and-is-not|declaration/.test(key)) out.push({ key, b }); } }
  return out; };

describe('the owners’ own words (PR-29)', () => {
  const spans = [fixed('The loan of '), fig('₹18,00,000'), fixed(' is repaid in '), fig('4'), fixed(' years by '), txt('Meera'), fixed('.')];
  it('a figure left in a rewritten sentence stays live; a figure the owners typed is theirs', () => {
    const e = editOf('Meera repays ₹18,00,000 over 4 years, from 14 shops and 4.5 tonnes.', spans);
    expect(e.now).toBe('⟦2⟧ repays ⟦0⟧ over ⟦1⟧ years, from 14 shops and 4.5 tonnes.');
    const later = [fixed('The loan of '), fig('₹20,00,000'), fixed(' is repaid in '), fig('5'), fixed(' years by '), txt('Meera'), fixed('.')];
    expect(holds(e, later)).toBe(true);
    expect(wordsIn(filled(e.now, later))).toBe('Meera repays ₹20,00,000 over 5 years, from 14 shops and 4.5 tonnes.');
  });
  it('gives way when the answers turn our sentence into another, and is offered back as it read', () => {
    const e = editOf('We repay ₹18,00,000 with ease.', spans), other = [fixed('The loan of '), fig('₹18,00,000'), fixed(' is not covered in '), fig('2027-28'), fixed('.')];
    expect(holds(e, other)).toBe(false); expect(readThen(e)).toBe('We repay ₹18,00,000 with ease.');
    const r = readingOf({ kind: 'para', rule: 'x', piece: 'x@1', spans: other } as Parameters<typeof readingOf>[0], e);
    expect(r).toEqual({ text: 'The loan of ₹18,00,000 is not covered in 2027-28.', mine: false, out: false, lapsed: 'We repay ₹18,00,000 with ease.' });
  });
  it('reads its own marks as plain letters, and names the figures nothing keeps up to date', () => {
    expect(templateFrom('⟦0⟧ and ₹18,00,000', spans)).toBe('0 and ⟦0⟧');
    expect(typedFigures(editOf('We sell ₹40 lakh and 12% more to 4 shops; the loan is ₹18,00,000.', spans))).toEqual(['₹40 lakh', '12%']);
  });
  it('every paragraph the canvas lets them rewrite reaches the PDF, the Word and the Excel', async () => {
    for (const id of ['meera', 'cafe', 'dairy-farm']) {
      const s = byId(id), list = wordsOf(oursOf(s, preview(s)) as Composed), edits: Record<string, TextEdit> = {};
      expect(list.length, id).toBeGreaterThanOrEqual(8);
      list.forEach(({ key, b }, n) => { edits[key] = editOf(`${wordsIn(b.spans)} Zebra${n}q.`, b.spans); });
      const doc = docOf({ ...s, edits });
      const flat = (x: string[]) => x.join(' ');
      const files = [flat((await pdfLines(pdfOf(doc, DAY))).flat().map((l) => l.text)), flat((await docxLines(docxOf(doc, DAY))).lines), JSON.stringify(await workbook(xlsxOf(doc, DAY)))];
      list.forEach(({ key }, n) => expect(files.map((f) => f.includes(`Zebra${n}q`)), `${id} ${key}`).toEqual([true, true, true]));
    }
  }, 60_000);
  it('changes no figure: the report’s tables and ratios are the same with and without the rewrites', () => {
    const s = byId('meera'), list = wordsOf(oursOf(s, preview(s)) as Composed), { key, b } = list[0];
    const tables = (d: Doc) => JSON.stringify(d.parts.flatMap((p) => p.blocks).filter((x) => x.kind === 'table' || x.kind === 'tests' || x.kind === 'figures'));
    expect(tables(docOf({ ...s, edits: { [key]: editOf('Our own words.', b.spans) } }))).toBe(tables(docOf(s)));
  });
  it('an identity number never prints, in a rewrite or in a chapter of their own', () => {
    const s = byId('meera'), { key, b } = wordsOf(oursOf(s, preview(s)) as Composed)[0], pan = ['ABCDE', '1234', 'F'].join('');
    const d = JSON.stringify(docOf({ ...s, edits: { [key]: editOf(`Our PAN is ${pan}.`, b.spans) }, own: [{ id: 'o1', title: 'Our papers', text: `PAN ${pan}` }] }));
    expect(d).not.toContain(pan); expect(d).toContain(JSON.stringify(wordsIn(b.spans).slice(0, 20)).slice(1, -1));
  });
});

describe('chapters of their own (PR-30)', () => {
  const own: OwnChapter[] = [{ id: 'o1', title: 'Our export orders', text: 'Two buyers\nThe first order is from a shop in Kolhapur.\n\n- Dates agreed\n- Price fixed' }, { id: 'o2', title: 'Our machines', text: 'The roaster is new.' }];
  it('reads headings, paragraphs and lists as they were typed', () => {
    const b = ownBlocks(own[0].text);
    expect(b.map((x) => x.kind)).toEqual(['para', 'list']);
    expect(b[0]).toMatchObject({ title: [{ s: 'Two buyers' }] });
    expect(ownBlocks('What we sell\n- Chana\n- Peanuts')[0]).toMatchObject({ kind: 'list', title: [{ s: 'What we sell' }] });
    expect(ownBlocks('We sell to shops.\nThey pay in a month.').every((x) => !('title' in x))).toBe(true);
  });
  it('an unnamed or empty one does not print, and no more than six do', () => {
    expect(ownPrinted([{ id: 'a', title: ' ', text: 'x' }, { id: 'b', title: 'x', text: ' ' }])).toEqual([]);
    expect(ownPrinted(Array.from({ length: 9 }, (_, i) => ({ id: `${i}`, title: 't', text: 'x' }))).length).toBe(OWN_MOST);
  });
  it('are numbered in turn before the closing chapter, listed in the contents, and in all three files', async () => {
    const s = { ...byId('salon'), own }, base = reportPages(docOf(byId('salon')), true), pages = reportPages(docOf(s), true), at = (l: typeof pages, n: string) => l.findIndex((p) => p.name === n);
    const last = base.filter((p) => /^\d+$/.test(p.mark)).at(-1)!, i = at(pages, 'Our export orders');
    expect(i).toBeGreaterThan(2); expect(at(pages, 'Our machines')).toBe(i + 1); expect(at(pages, last.name)).toBe(i + 2);
    expect([pages[i].mark, pages[i + 1].mark, pages[i + 2].mark]).toEqual([last.mark, `${Number(last.mark) + 1}`, `${Number(last.mark) + 2}`]);
    const doc = docOf(s), files = [(await pdfLines(pdfOf(doc, DAY))).flat().map((l) => l.text).join('\n'), (await docxLines(docxOf(doc, DAY))).lines.join('\n'), JSON.stringify(await workbook(xlsxOf(doc, DAY)))];
    for (const f of files) for (const say of ['Our export orders', 'The first order is from a shop in Kolhapur.', 'Price fixed', 'The roaster is new.']) expect(f).toContain(say);
    // The contents name them, with the rest.
    expect((await pdfLines(pdfOf(doc, DAY))).slice(0, 2).flat().map((l) => l.text).join('\n')).toContain('Our export orders');
  });
  it('is read by the engine as the page gives it, one by one', () => {
    const s = { ...byId('meera'), own }, x: ComposeInput = treeInput(s, preview(s), TODAY), c = composeReport(x) as Composed;
    expect(x.own).toEqual(own); expect(c.chapters.filter((ch) => ch.blocks.some((b) => b.rule === 'own')).length).toBe(2);
  });
  it('the canvas shows each chapter that prints, and leaves out what the owners sign', () => {
    const s = byId('cafe'), c = oursOf(s, preview(s)) as Composed, canvas = canvasOf(c.chapters, () => true, s.story, [], false);
    expect(canvas.map((x) => x.id)).toEqual(CANVAS.filter((id) => canvas.some((x) => x.id === id)));
    expect(JSON.stringify(canvas.flatMap((x) => x.items.map((i) => i.key)))).not.toMatch(/declaration|privacy/);
  });
});

describe('the drawn cover (PR-31)', () => {
  it('stands on a page of its own with no key figure, the contents after it; the typeset cover stays until one is picked', async () => {
    const s = byId('cafe'), plain = await pdfLines(pdfOf(docOf(s), DAY)), name = s.doc.name;
    expect(plain[0].map((l) => l.text).join('\n')).toContain('TERM LOAN');
    for (const style of ['colour', 'line', 'minimal'] as const) {
      const doc = docOf({ ...s, cover: { style, trade: 'hotel' } }), pdf = await pdfLines(pdfOf(doc, DAY)), first = pdf[0].map((l) => l.text).join('\n');
      expect(first.replace(/\s+/g, ' '), style).toContain(name); expect(first, style).not.toMatch(/₹|DSCR/);
      expect(pdf[1].map((l) => l.text).join('\n'), style).toContain('Contents');
      expect(pdf.length, style).toBe(plain.length + 1); expect(lay(once(doc)).L.pages.length, style).toBe(pdf.length);
      const word = await docxLines(docxOf(doc, DAY)); expect(word.lines.join(' '), style).toContain(name);
    }
  }, 60_000);
});

describe('Rahul’s review of PR #699 (UX-97)', () => {
  const at = (id: string, o: Partial<ReportState> = {}) => ({ ...byId(id), ...o }) as ReportState, board = (s: ReportState) => (planOf(s)?.cards ?? []).map((c) => c.id);
  it('1b: the rupees above the usual share are said under the means of finance, whose limit it is with them', () => {
    // The cafe: 90.44% of its cost, ₹3,41,475 above 75% (worked in PR-10 above), short as the bar says it.
    const q = officerAsks(at('cafe')).find((k) => k.id === 'loanShare'); expect(q?.glance).toBe('Term loan is ₹3.4 L above the typical 75% limit'); expect(q?.brief).toContain('₹3.4 L above 75%');
    expect(officerAsks(at('meera')).some((k) => k.glance)).toBe(false);
  });
  it('1a: every query the bar can name has its card in the case notes', () => {
    for (const s of [...CASES.map((c) => c.s), LOSS as ReportState]) { const cards = notesOf(s).flatMap((p) => [...p.loose, ...p.lines.flatMap((l) => l.asks)]).map((k) => k.id); for (const k of officerAsks(s)) expect(cards).toContain(k.id); }
  });
  it('3a: sales has a slider however sales were entered, and at full capacity it raises the prices', () => {
    for (const c of CASES) expect(board(c.s), c.id).toContain('sales');
    const typed = LOSS as ReportState; expect(typed.salesBy).toBe('typed'); expect(board(typed)).toContain('sales');
    // The cafe at 85% in its first year, by hand: (2,400 × ₹220 + 4,500 × ₹90) × 12 = ₹1,11,96,000 at full capacity, 85% of it
    // ₹95,16,600; a tenth higher ₹1,04,68,260, the plates at ₹242 and the snacks at ₹99.
    const s = at('cafe', { utilisation: '85, 90, 90' }), b = boardOf(planOf(s) as PlanView, { ...AS_TYPED, sales: 100 });
    expect([b?.moves.sales.move, b?.moves.sales.max]).toEqual(['+10.0%', 250]); expect(b?.moves.sales.to).toContain('₹1,04,68,260');
    const { changes, s: next } = applyPlan(s, { ...AS_TYPED, sales: 100 });
    expect(changes.map((c) => [c.key, c.was, c.now])).toEqual([['product.0.price', '220', '242'], ['product.1.price', '90', '99']]);
    expect(firstRun(inputOf(next))).toBeCloseTo(10468260, 0);
    // A small rise on a low price is still written: 1% on ₹90 is 90 paise.
    expect(applyPlan(s, { ...AS_TYPED, sales: 10 }).changes.map((c) => c.now)).toEqual(['222.20', '90.90']);
  });
  it('3: a slider with nothing to do is not drawn: no limit, no working capital; security met, no added security', () => {
    expect(board(at('dairy-farm'))).not.toContain('wc'); expect(board(at('meera'))).toContain('wc');
    // Property given and the cover met: no slider for more of it.
    const s = at('meera', { collateral: '5 L' }); expect(preview(s).checks?.find((c) => c.id === 'securityCover')?.verdict).toBe('meets'); expect(board(s)).not.toContain('collateral');
  });
  it('3b: every lock names sliders the desk has, and locking puts its own figures back as entered', () => {
    expect(LOCK_LEVERS.sales).toEqual(['sales']); for (const c of CASES) for (const l of ['money', 'sales'] as const) expect(LOCK_LEVERS[l].some((k) => board(c.s).includes(k)), `${c.id} ${l}`).toBe(true);
    const a = { over: [{ key: 'product.0.price', now: '242' }, { key: 'cashAtStart', now: '1 L' }], lv: { ...AS_TYPED, sales: 100, promoters: 5000 } } as Arranged;
    expect([moves(a, 'sales'), moves(a, 'terms')]).toEqual([true, false]);
    expect(keptOn(a, 'sales')).toEqual({ over: [{ key: 'cashAtStart', now: '1 L' }], lv: { ...AS_TYPED, promoters: 5000 } });
  });
});

describe('Rahul’s review of 26-12-2026 (UX-96)', () => {
  it('7: viable is one test, every benchmark met, cash never out, no operating deficit; his ₹150 lakh case is not, and its reason and fixes are there to show', () => {
    const p = preview(LOSS);
    expect([standsOf(p), p.operating?.state]).toEqual([false, 'deficit']);
    // Of the library, only the café misses its benchmarks as entered, so only it opens on the fixes.
    expect(CASES.filter((c) => !standsOf(preview(c.s))).map((c) => c.id)).toEqual(['cafe']);
    for (const { id, s } of CASES) { const v = preview(s); if (standsOf(v)) expect([v.misses || 0, !!v.runsOut, !!v.blocked], id).toEqual([0, false, false]); }
  });
  it('3: the screen’s two charts stand in all three copies, once each, the page’s own figures under them', async () => {
    const s = byId('dairy-farm'), doc = docOf(s), pdf = (await pdfLines(pdfOf(doc, DAY))).map((l) => l.map((x) => x.text).join('\n'));
    // In Word the two are native drawings, each named for a screen reader; its text reader skips drawings, so the file's own names are read.
    const zip = await JSZip.loadAsync(docxOf(doc, DAY)), word = [...(await zip.file('word/document.xml')!.async('string')).matchAll(/descr="([^"]*)"/g)].map((m) => m[1]), book = await JSZip.loadAsync(xlsxOf(doc, DAY));
    const drawn = (await Promise.all(Object.keys(book.files).filter((f) => f.startsWith('xl/drawings/') && f.endsWith('.xml')).map((f) => book.file(f)!.async('string')))).join('');
    for (const title of ['DSCR, year-wise', 'Profit and loss, year-wise']) {
      expect(pdf.filter((t) => t.includes(title)), title).toHaveLength(1);
      expect(word.filter((d) => d.startsWith(title)), title).toHaveLength(1); expect(drawn.split(`<a:t>${title}</a:t>`), title).toHaveLength(2);
    }
    // Page 2 is still the whole glance and nothing of the next.
    expect(pdf[1]).toContain('Project at a glance'); expect(pdf[1]).toContain('Means of finance'); expect(pdf[2]).not.toMatch(/Project at a glance \(continued\)|Key financial ratios/);
  }, 60_000);
  it('12: the limit is worked out unless the owner says otherwise; a limit typed stays theirs, and the blank state gains no key', () => {
    expect([wcByOf({ ...LOSS, wcBy: undefined, wcLimit: '' }), wcByOf({ ...LOSS, wcBy: undefined, wcLimit: '5,00,000' }), wcByOf({ ...LOSS, wcBy: 'none' })]).toEqual(['worked', 'typed', 'none']);
    expect(Object.keys(EMPTY)).not.toContain('wcBy');
    expect(preview({ ...LOSS, wcBy: undefined, wcLimit: '' }).needs.filter((n) => /limit/i.test(n))).toEqual([]);
  });
  it('11: no page, tool or paper says the lender must agree any more', () => {
    const old = ['if the', 'lender', 'agrees'].join(' '), dirs = ['site/src', 'engine', 'worker/src'];
    const read = (d: string): string[] => readdirSync(d).flatMap((e) => (!e.includes('.') ? read(`${d}/${e}`) : /\.(tsx?|astro|json|md|css)$/.test(e) ? [`${d}/${e}`] : []));
    expect(dirs.flatMap(read).filter((f) => readFileSync(f, 'utf8').toLowerCase().includes(old))).toEqual([]);
  });
});
