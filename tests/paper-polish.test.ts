/**
 * Rahul's five on the issued papers (22-12-2026, ledger UX-77), each read back from the built files or from the part
 * of the layout that draws it:
 * 1. no figure prints as a raw float (494.2708333333333 a month, 31.349206% of sales): PDF, Word and the Excel copy's words;
 * 2. a timeline of more than ten months names its months by ticks that never touch, at every length to 24 and every start;
 * 3. a ratio's scale keeps its nought, its benchmark and its top apart, and a year that is not counted sets no scale;
 * 4. the DSCR statement's issued headings, no row that says a loan is sized when it is not, no note twice, and the
 *    interest service cover printing the statement's own rupees;
 * 5. four cases over ten years stand side by side on one page.
 * And the four labels of the audit after the merge (UX-78), as "6": the CMA summary's head, unit, tag and box, the ratios'
 * heading said once, and LLP in capitals on the DSCR statement.
 */
import { describe, expect, it } from 'vitest';
import type { Doc } from '../site/src/doc/doc';
import { docText } from '../site/src/doc/doc';
import { textWidth } from '../site/src/doc/face';
import { AXIS_GAP, TICK_GAP, TYPE, levelAxis, timelineTicks } from '../site/src/doc/layout';
import { pdfOf } from '../site/src/doc/pdf';
import { docxOf } from '../site/src/doc/docx';
import { xlsxOf } from '../site/src/doc/xlsx';
import { castIscr, type DscrFigures } from '../engine/cast-dscr';
import { hotelCase } from '../engine/hotel';
import { businessState } from '../site/src/report/business';
import { reportDoc } from '../site/src/report/document';
import { preview } from '../site/src/report/model';
import { statementDoc } from '../site/src/dscr/document';
import { caseOf } from '../site/src/dscr/case-view';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { previewOf } from '../site/src/dscr/worked';
import { cmaDoc } from '../site/src/cma/document';
import { emptyState, exampleState, preview as cmaPreview } from '../site/src/cma/model';
import { docxLines, pdfLines, workbook } from '../scripts/read-doc.mjs';

const TODAY = '2026-12-22', DAY = new Date(`${TODAY}T10:00:00`);

/** The hotel over ten years, Professional: a moratorium of sixteen months and capacity typed as a fraction of a month. */
const hotel = (): Doc => {
  const s = businessState(hotelCase({ kind: 'owned' }), DAY);
  const t = { ...s, level: 'professional' as const, years: '10', doc: { ...s.doc, name: 'Example Hotel', address: 'Pune', lender: 'Example Bank' } };
  return reportDoc(t, preview(t), TODAY)!;
};
/** The DSCR page's consulting LLP: one audited year, a first year that is not counted, a last part year. */
const llp = () => {
  const c = DSCR_EXAMPLES.find((x) => x.case.id === 'llp')!.make('2026-12'), p = previewOf(c.s);
  return { c, p, doc: statementDoc({ ...c.s, doc: { ...c.s.doc, borrower: 'Tarang Consulting LLP', lender: 'Any bank' } }, p, TODAY, caseOf(c, p))! };
};

type Line = { text: string; y: number };
const files = new Map<string, Promise<{ pages: Line[][]; pdf: string[]; word: string[]; cells: string[] }>>();
const read = (name: string, doc: () => Doc) => {
  if (!files.has(name)) files.set(name, (async () => {
    const d = doc(), pages: Line[][] = await pdfLines(pdfOf(d, DAY)), cells: string[] = [];
    const walk = (v: unknown): void => { if (typeof v === 'string') cells.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    walk(await workbook(xlsxOf(d, DAY)));
    return { pages, pdf: pages.flat().map((l) => l.text), word: (await docxLines(docxOf(d, DAY))).lines, cells };
  })());
  return files.get(name)!;
};
const PAPERS: [string, () => Doc][] = [['the hotel over ten years', hotel], ['the consulting LLP’s DSCR statement', () => llp().doc]];

describe('1. no raw float on a paper (UX-77.1)', () => {
  // A figure with four or more decimals is one no formatter met. The Excel copy's numbers are the engine's exact
  // figures by design (D-DOC-40), shown through a number format: its words are read, never its numbers.
  const RAW = /\d+\.\d{4,}/;
  it.each(PAPERS)('%s: PDF, Word and the Excel copy’s words', async (name, doc) => {
    const f = await read(name, doc);
    expect({ pdf: f.pdf.filter((l) => RAW.test(l)), word: f.word.filter((l) => RAW.test(l)), excel: f.cells.filter((l) => RAW.test(l)) }).toEqual({ pdf: [], word: [], excel: [] });
  }, 120_000);

  it('the hotel’s particulars say its capacity and its variable costs as the chapters do', async () => {
    const f = await read(PAPERS[0][0], hotel);
    for (const lines of [f.pdf, f.word]) {
      expect(lines.some((l) => /Room nights.*\b494 a month at ₹3,500/.test(l))).toBe(true);
      expect(lines.some((l) => /31\.35% of sales/.test(l))).toBe(true);
    }
  }, 120_000);
});

describe('2. a long timeline’s ticks never touch (UX-77.2)', () => {
  const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /** The months as the report hands them: each name, the year under the first and under each January. */
  const months = (start: number, n: number): [string, string][] => Array.from({ length: n }, (_, i) => {
    const m = (start + i) % 12, year = 2026 + Math.floor((start + i) / 12);
    return [NAMES[m], i === 0 || m === 0 ? String(year) : ''];
  });
  it('from 11 to 24 months, from every month of the year, on the page’s track and a narrower one', () => {
    for (const [x0, right] of [[226, 571], [226, 480]]) for (let n = 11; n <= 24; n++) for (let start = 0; start < 12; start++) {
      const ticks = timelineTicks(months(start, n), x0, right), at = `${n} months from ${NAMES[start]}`;
      expect(ticks.length, at).toBeGreaterThanOrEqual(3);
      expect([ticks[0].i, ticks[ticks.length - 1].i], at).toEqual([0, n - 1]);
      expect(ticks[0].x, at).toBeGreaterThanOrEqual(x0);
      expect(ticks[ticks.length - 1].x + ticks[ticks.length - 1].w, at).toBeLessThanOrEqual(right + 0.001);
      ticks.slice(1).forEach((t, k) => expect(t.x - (ticks[k].x + ticks[k].w), `${at}: ${ticks[k].text} then ${t.text}`).toBeGreaterThanOrEqual(TICK_GAP - 0.001));
      // Every tick says its year, so no year stands apart to run into the next.
      for (const t of ticks) expect(t.text, at).toMatch(/^[A-Z][a-z]{2} ’\d{2}$/);
    }
  });

  it('the hotel’s sixteen months: six ticks, the first and the last month among them', async () => {
    const f = await read(PAPERS[0][0], hotel);
    expect(f.pdf).toContain('Dec ’26 Mar ’27 Jun ’27 Sep ’27 Dec ’27 Apr ’28');
    expect(f.pdf.some((l) => /DecJan|JanFeb|20262027/.test(l.replace(/\s/g, '')) && !/’/.test(l))).toBe(false);
  }, 120_000);
});

describe('3. a ratio’s scale keeps its figures apart (UX-77.3)', () => {
  const w = (t: string) => textWidth(t, 'R', TYPE.label), zero = w('0') / 2;
  it('the nought, the benchmark and the top never touch, whatever the highest ratio', () => {
    for (const track of [51, 64, 80, 113.4, 160]) for (const level of [1, 1.25, 1.5, 1.75, 2]) for (const high of [0.6, 1.3, 2.4, 4.33, 8.26, 26.83, 240]) {
      const axis = levelAxis([1.1, high], level, track, zero), x = axis.at(level), half = w(level.toFixed(2)) / 2, at = `track ${track}, benchmark ${level}, highest ${high}`;
      // The benchmark's figure always clears the top's. The nought's is drawn only where it clears the benchmark's
      // (`nought`); from the cover chart's 40 mm track up, it always does.
      expect(x + half + AXIS_GAP, at).toBeLessThanOrEqual(track - w(axis.topText) + 0.001);
      expect(axis.nought, at).toBe(x - half >= zero + AXIS_GAP - 0.001);
      if (track >= 113) expect(axis.nought, at).toBe(true);
      // A ratio past the top stands at the track's end and the top says so.
      expect(axis.at(high), at).toBeLessThanOrEqual(track);
      expect(axis.topText.endsWith('+'), at).toBe(high > axis.top);
    }
  });

  it('the LLP’s first year, not counted at 26.83, is drawn as not counted, its ratio off the glance', async () => {
    const f = await read(PAPERS[1][0], () => llp().doc), glance = f.pages[1].map((l) => l.text);
    expect(glance.find((l) => l.startsWith('Cash available 19.7'))).toBe('Cash available 19.7 22.0 24.0 26.1 28.5 31.1');
    expect(glance).toContain('not counted');
    expect(glance.join('\n')).not.toContain('26.83');
  }, 120_000);
});

describe('4. the DSCR statement as issued (UX-77.4)', () => {
  it('(a) carries the issued headings and none of the page’s, and leaves the five schedules to the Excel copy', async () => {
    const f = await read(PAPERS[1][0], () => llp().doc);
    for (const lines of [f.pdf, f.word]) {
      expect(lines.some((l) => /^CONTENTS\b/.test(l))).toBe(true); // on the cover
      for (const h of ['Borrower and loan particulars', 'Basis of DSCR computation']) expect(lines.some((l) => l.replace(/^\d{2}\s+/, '') === h), h).toBe(true);
      for (const h of ['The questions this statement answers', 'Your case', 'How DSCR is worked out']) expect(lines.some((l) => l.replace(/^\d{2}\s+/, '') === h), h).toBe(false);
      expect(lines.join('\n')).not.toContain('The five schedules of a full appraisal');
    }
    expect(f.cells).toContain('Schedules of a full appraisal');
  }, 120_000);

  it('(b) says nothing of sizing on three audited years with one entered, and no note twice', async () => {
    const { c, p, doc } = llp(), f = await read(PAPERS[1][0], () => doc);
    expect(c.s.sizing?.on).toBeFalsy();
    const row = caseOf(c, p).sections.flatMap((x) => x.rows).find((r) => r.key === 'sizing');
    expect(row?.value).not.toBe('Sized on the last three audited years too');
    for (const lines of [f.pdf, f.word]) expect(lines.join('\n')).not.toMatch(/Sized on the last three audited years/);
    const notes = docText(doc).split('\n').filter((l) => /^No year has /.test(l.trim()));
    expect(new Set(notes).size).toBe(notes.length);
    expect(f.pdf.filter((l) => /No year has a term-loan instalment/.test(l)).length).toBeLessThanOrEqual(1);
  }, 120_000);

  /** A line's figures: the projected years' line, the longest of that name (a past year's line of the same name is one figure). */
  const figures = (lines: string[], label: string) => lines.filter((l) => l.startsWith(`${label} `)).map((l) => l.slice(label.length).trim().split(/\s+/)).sort((p, q) => q.length - p.length)[0] ?? [];
  const num = (t: string) => Number(t.replace(/,/g, ''));
  it('(c) the interest service cover prints the statement’s own rupees, and its ratio is still theirs', async () => {
    const f = await read(PAPERS[1][0], () => llp().doc);
    const cash = figures(f.pdf, 'Cash available (A)'), interest = figures(f.pdf, 'Interest on proposed term');
    const a = figures(f.pdf, 'Cash before interest (A)'), b = figures(f.pdf, 'Interest charged (B)'), ratio = figures(f.pdf, 'ISCR (A ÷ B)');
    expect(a.length).toBe(6);
    // The statement's line carries its total last; the cover has none. Hand-read from the statement: 2,07,830 and 31,13,610.
    expect(a).toEqual(cash.slice(0, 6));
    expect(b).toEqual(interest.slice(0, 6));
    expect([b[1], a[5]]).toEqual(['2,07,830', '31,13,610']);
    // A second route for the ratio: the printed rupees divide to the printed cover, to its two decimals and the rupee
    // each side was cast by (a cover of 206 on interest of ₹15,088 moves 0.014 a rupee).
    a.forEach((x, i) => expect(Math.abs(num(x) / num(b[i]) - num(ratio[i])), `year ${i + 1}`).toBeLessThan(0.006 + (1.5 * num(ratio[i])) / num(b[i])));
  }, 120_000);

  it('(c) a year the statement’s lines do not make keeps the engine’s figure', () => {
    const none = { statement: { rows: [] }, years: [], profit: [] } as unknown as DscrFigures;
    expect(castIscr([{ fy: '2027-28', cash: 100.4, interest: 20.6 }], none, { ...none })).toEqual([{ cash: 100.4, interest: 20.6 }]);
  });
});

describe('5. four cases over ten years stay on one page (UX-77.5)', () => {
  it('every year of the hotel’s sensitivity chart stands on the page of its head', async () => {
    const f = await read(PAPERS[0][0], hotel);
    const at = f.pages.findIndex((p) => p.some((l) => /^Year DSCR 0 .*DSCR 0 .*DSCR 0 .*DSCR 0 /.test(l.text)));
    expect(at).toBeGreaterThan(0);
    const head = f.pages[at].find((l) => /^Year DSCR 0 /.test(l.text))!;
    const years = f.pages[at].filter((l) => l.y < head.y && /^20\d\d-\d\d( \d+\.\d\d){1,4}$/.test(l.text)).map((l) => l.text.slice(0, 7));
    expect(years).toEqual(['2028-29', '2029-30', '2030-31', '2031-32', '2032-33', '2033-34', '2034-35', '2035-36', '2036-37', '2037-38', '2038-39']);
    // And none of the chart's years opens the next page.
    expect(f.pages[at + 1].slice(0, 6).some((l) => /^20\d\d-\d\d( \d+\.\d\d){1,4}$/.test(l.text))).toBe(false);
  }, 120_000);
});

describe('6. the labels of the audit after the merge (UX-78)', () => {
  // Case K (tests/cma.test.ts works it by hand): the limit by the turnover method ₹1,04,00,000, ₹95,00,000 planned, ₹70,00,000 today.
  const caseK = () => { const s = { ...exampleState(emptyState(2026)), doc: { name: 'K Steel Furniture Pvt Ltd', preparedBy: '' } }; return cmaDoc(s, cmaPreview(s), TODAY) as Doc; };
  const K = 'the CMA data, case K';

  it('(1) the CMA summary heads its figures “Amount”, tags the limit “Assessed limit” and lists “Key observations”, on the three copies', async () => {
    const f = await read(K, caseK);
    for (const [copy, lines] of [['pdf', f.pdf], ['word', f.word], ['excel', f.cells]] as const) {
      const all = lines.join('\n');
      expect(all, copy).toContain('Assessed limit');
      expect(all, copy).toContain('Key observations');
      for (const old of ['Largest loan', 'The answer', 'To look at']) expect(all, `${copy}: ${old}`).not.toContain(old);
    }
    expect(f.word).toContain('Limit | Amount | ');
    expect(f.cells).toContain('Amount');
  }, 120_000);

  it('(1) the Word copy prints rupees in full under “Rupees”, as Form I under it does; the PDF’s short figure says its own unit', async () => {
    const f = await read(K, caseK), at = f.word.indexOf('Assessed limit against projected bank borrowings and existing limit');
    expect(f.word.slice(at + 1, at + 6)).toEqual(['Rupees', 'Limit | Amount | ', 'Limit by the turnover method, 2027-28 | 1,04,00,000 | Assessed limit',
      'Projected bank borrowings, 2027-28 | 95,00,000 | ', 'Existing working-capital limit | 70,00,000 | ']);
    // No short figure in the Word copy’s tables: every amount stands under a head that says rupees. The glance’s rupee benchmarks and
    // its turnover line (DESK-CMA) say their own unit beside each figure.
    expect(f.word.filter((l) => /\d (lakh|crore)\b/.test(l) && !/^The working-capital limit is within ₹5 crore|^Limit within the assessed MPBF ₹/.test(l))).toEqual([]);
    expect(f.pdf).toContain('Limit by the turnover method, 2027-28 1.04 crore Assessed limit');
    // The Excel copy holds the same three as numbers, under the same head.
    const summary = ((await workbook(xlsxOf(caseK(), DAY))) as { sheet: string; data: unknown[][] }[]).find((x) => x.sheet === 'Form I')!.data;
    const head = summary.findIndex((r) => r[0] === 'Limit' && r[1] === 'Amount');
    expect(summary[head - 1][2]).toBe('Rupees');
    expect(summary.slice(head + 1, head + 4).map((r) => r[1])).toEqual([10400000, 9500000, 7000000]);
  }, 120_000);

  it('(2) the ratios stand straight under “Selected financial ratios”, with no “Ratios” heading between', async () => {
    const f = await read(K, caseK);
    for (const lines of [f.pdf, f.word]) {
      expect(lines.filter((l) => l === 'Selected financial ratios')).toHaveLength(1);
      expect(lines).not.toContain('Ratios');
      expect(lines[lines.indexOf('Selected financial ratios') + 1]).toMatch(/^(Ratio \||2023-24 )/);
    }
    const sheet = ((await workbook(xlsxOf(caseK(), DAY))) as { sheet: string; data: unknown[][] }[]).find((x) => x.sheet === 'Ratios')!.data;
    expect(sheet.map((r) => r[0]).filter((x) => x === 'Selected financial ratios' || x === 'Ratios' || x === 'Ratio')).toEqual(['Selected financial ratios', 'Ratio']);
  }, 120_000);

  it('(3) the DSCR statement’s basis says “a partnership firm or LLP”, the capitals kept, on the three copies', async () => {
    const f = await read(PAPERS[1][0], () => llp().doc);
    for (const [copy, lines] of [['pdf', f.pdf], ['word', f.word], ['excel', f.cells]] as const) {
      const all = lines.join(' ').replace(/\s+/g, ' ');
      expect(all, copy).toContain('as applicable to a partnership firm or LLP');
      expect(all, copy).not.toMatch(/\bllp\b/);
    }
  }, 120_000);
});
