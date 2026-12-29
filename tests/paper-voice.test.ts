/**
 * The two voices (Rahul, 23-12-2026, D-UX-455; skills no-slop and lender-documents): a paper issued to a bank is in the
 * third person and in a banker's and a CA's own terms, with no tutorial line and no reassurance. This test reads every
 * built paper (tests/papers.ts) for the folk phrases the website may keep (`PAPER_VOICE`, scripts/slop.mjs), and the
 * six short papers once more as a lender's reader meets them: the PDF by pdf.js, the Word copy by mammoth and JSZip,
 * the Excel copy by read-excel-file. Beside the voice it holds the slips a paper must never print: a possessive on a
 * possessive, a space before a comma or a full stop, a dropped article, "piece" for what a service sells, paise beside
 * whole rupees in one column.
 */
import { describe, expect, it } from 'vitest';
import { docText, plainOf, type Block, type Doc, type Table } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { measure } from '../site/src/doc/layout';
import { atTableFloor, textWidth } from '../site/src/doc/face';
import { docxOf } from '../site/src/doc/docx';
import { xlsxOf } from '../site/src/doc/xlsx';
import { voiceOf, preparedLine } from '../site/src/doc/voice';
// @ts-expect-error a plain ES module with no types
import { bareRoomNights, brokenWords, mixedPaise, paperVoiceHits, serviceUnitHit, spaceBeforePoint, stackedPossessive } from '../scripts/slop.mjs';
import { docxLines, docxPart, pdfPages, workbook, zipPart } from '../scripts/read-doc.mjs';
import { dscrExcel } from '../site/src/guide/dscr-excel';
import { reportExcel } from '../site/src/guide/report-excel';
import { papers } from './papers';
import { reportCases } from './report-cases';
import { brokenHeads } from './word-heads';

const MADE = new Date('2026-12-14T10:00:00');
/** Every paper the tools make, and the project report's own cases: the sample, a restaurant and a hotel (tests/report-cases.ts). */
const all = [...papers(), ...reportCases()], short = all;
/** One of each short paper, read back from its three files. */
const BUILT = ['sample dscr', 'sample cma', 'sample estimate', 'sample eligibility', 'sample schedule', 'projections P', 'sample report', 'report kiran', 'report restaurant', 'report hotel'];

const tablesOf = (d: Doc): Table[] => d.parts.flatMap((p) => p.blocks.flatMap(plainOf)).flatMap((b: Block) => (b.kind === 'table' ? [b.table] : []));
const linesOf = (d: Doc) => docText(d).split('\n').filter((l) => l.trim());

describe('every paper is in the issued voice', () => {
  it('reads the six short papers and their cases, and the project report at its three levels and in its own cases', () => {
    for (const id of BUILT) expect(short.map(([n]) => n), id).toContain(id);
    expect(short.length).toBeGreaterThan(30);
    expect(all.filter(([id]) => /^(?:sample report|report )/.test(id)).map(([id]) => id).sort()).toEqual(['report advanced', 'report basic', 'report hotel', 'report kiran', 'report professional', 'report restaurant', 'sample report']);
  });
  it('no line holds a folk phrase, a "you" or a reassurance', () => {
    const hits = short.flatMap(([id, d]) => linesOf(d).flatMap((l) => paperVoiceHits(l).map((h: string) => `${id}: ${h} in "${l.slice(0, 110)}"`)));
    expect([...new Set(hits)]).toEqual([]);
  });
  it('the footer is who prepared it and when, and no more', () => {
    for (const [id, d] of short) expect(d.footer, id).toMatch(/^Prepared using Arthaganit · \d\d-\d\d-\d{4}$/);
    expect(preparedLine('2026-12-14')).toBe('Prepared using Arthaganit · 14-12-2026');
  });
  it('no possessive stands on a possessive, no article is dropped, no space stands before a comma or a full stop', () => {
    const hits = short.flatMap(([id, d]) => linesOf(d).flatMap((l) => [stackedPossessive(l), brokenWords(l), spaceBeforePoint(l)].filter(Boolean).map((h) => `${id}: ${h} in "${l.slice(0, 110)}"`)));
    expect([...new Set(hits)]).toEqual([]);
  });
  it('a service is never sold by the piece', () => {
    const hits = short.flatMap(([id, d]) => { const t = docText(d), a = t.match(/^(?:Activity|Nature of (?:activity|business)|Line of activity)[: |]+.*$/m)?.[0] ?? ''; const h = serviceUnitHit(a, t); return h ? [`${id}: ${h}`] : []; });
    expect(hits).toEqual([]);
  });
  it('a hotel’s restaurant is counted per occupied room night on every line, never in bare room nights (UX-80.1)', () => {
    const hits = short.flatMap(([id, d]) => linesOf(d).flatMap((l) => (bareRoomNights(l) ? [`${id}: ${bareRoomNights(l)} in "${l.slice(0, 110)}"`] : [])));
    expect(hits).toEqual([]);
    const hotel = docText(short.find(([id]) => id === 'report hotel')![1]);
    expect(hotel).toMatch(/494 occupied room nights a month at ₹1,225/);
    expect(hotel).toMatch(/₹ per occupied room night/);
    expect(hotel).toMatch(/494 a month at ₹3,500/);
  });
  it('a column shows its amounts to the paisa or in whole rupees, never both', () => {
    const hits = short.flatMap(([id, d]) => tablesOf(d).flatMap((t) => t.columns.flatMap((c, i) => {
      const cells = t.rows.map((r) => r.cells[i]).filter((x) => x?.figure?.kind === 'amount').map((x) => x.text);
      return mixedPaise(cells) ? [`${id}: "${c.label}" holds ${cells.filter((x) => /\.\d{2}$/.test(x))[0]} beside ${cells.filter((x) => !x.includes('.'))[0]}`] : [];
    })));
    expect(short.flatMap(([, d]) => tablesOf(d)).length).toBeGreaterThan(100);
    expect([...new Set(hits)]).toEqual([]);
  });
});

describe.each(BUILT)('%s, as its three files read', (id) => {
  const doc = all.find(([n]) => n === id)?.[1] as Doc;
  const bad = (lines: string[]) => [...new Set(lines.flatMap((l) => [...paperVoiceHits(l), stackedPossessive(l), brokenWords(l), spaceBeforePoint(l), bareRoomNights(l)].filter(Boolean).map((h) => `${h} in "${l.slice(0, 110)}"`)))];
  it('the PDF', async () => {
    const lines = ((await pdfPages(pdfOf(doc, MADE))) as string[]).flatMap((p) => p.split('\n'));
    expect(lines.length).toBeGreaterThan(20);
    expect(lines.join('\n')).toContain('Prepared using Arthaganit');
    expect(bad(lines)).toEqual([]);
  });
  it('the Word copy, its body and its footer', async () => {
    const bytes = docxOf(doc, MADE), { lines } = await docxLines(bytes), foot = (await docxPart(bytes, 'word/footer1.xml')) as string;
    expect(lines.length).toBeGreaterThan(20);
    expect(foot).toContain('Prepared using Arthaganit');
    expect(bad([...lines, foot])).toEqual([]);
  }, 30000);
  it('the Excel copy', async () => {
    const sheets = (await workbook(xlsxOf(doc, MADE))) as { sheet: string; data: unknown[][] }[];
    const lines = sheets.flatMap((s) => [s.sheet, ...s.data.map((r) => r.filter((c) => typeof c === 'string').join(' | '))]).filter((l) => l.trim());
    expect(lines.length).toBeGreaterThan(20);
    expect(bad(lines)).toEqual([]);
  });
});

// The render of 23-12-2026 found "Repayment option" running into "Maximum eligible loan": a first column's head is
// never wrapped by the PDF's layout, so a relabel longer than its column prints over the next one, and no text test sees it.
describe('no head runs into the next column', () => {
  /** A head is drawn bold in a column measured in the regular weight: half the 3 mm gutter takes that, and no more. */
  const SLACK = 4.25;
  /** A width as the table's writer measures it: a table's type may stand under the body's 10 pt floor (`atTableFloor`). */
  const boldWidth = (x: string, size: number) => atTableFloor(() => textWidth(x, 'B', size));
  it('the first column’s head fits its column in every table of every paper, on as many lines as it takes', () => {
    const hits = short.flatMap(([id, d]) => tablesOf(d).filter((t) => !t.sets).flatMap((t) => {
      const m = measure(t), w = Math.max(...m.keyHead.map((l) => boldWidth(l, m.size)));
      return w > m.keyW + SLACK ? [`${id}: "${t.columns[0].label}" is ${w.toFixed(0)} pt in a column of ${m.keyW.toFixed(0)} pt`] : [];
    }));
    expect([...new Set(hits)]).toEqual([]);
  });
  // DESK-ELIG: three tiers and a loan above a crore ran the repayment options 6 pt past the right margin.
  it('no table runs past the margin, in any of its groups of years', () => {
    const wide = short.flatMap(([id, d]) => tablesOf(d).filter((t) => !t.sets).flatMap((t) => {
      const m = measure(t);
      return m.groups.map((g) => m.keyW + g.reduce((n, k) => n + m.colW[k], 0) - 493.23).filter((x) => x > 0.05).map((x) => `${id}: "${t.columns[0].label}" by ${x.toFixed(1)} pt`);
    }));
    expect([...new Set(wide)]).toEqual([]);
  });
  it('a figure column’s head, drawn bold, keeps clear of the head before it', () => {
    // A figure's head is set to the right of a column measured in the regular weight plus a 3 mm gutter: bold, a long
    // head eats the gutter, and "Benchmark" ran into "Least favourable projected year" with 3 pt between them.
    const CLEAR = 3.5;
    const tight = (t: Table, m = measure(t)) => {
      return t.columns.slice(1).flatMap((c, k) => {
        if (c.wrap) return [];
        const w = Math.max(...m.heads[k].map((l) => boldWidth(l, m.size)));
        return w > m.colW[k] - CLEAR ? [`"${c.label}" is ${w.toFixed(1)} pt bold in a column of ${m.colW[k].toFixed(1)} pt`] : [];
      });
    };
    const hits = short.flatMap(([id, d]) => tablesOf(d).flatMap((t) => tight(t).map((x) => `${id}: ${x}`)));
    expect([...new Set(hits)]).toEqual([]);
    const ratios = tablesOf(all.find(([n]) => n === 'projections P')?.[1] as Doc).find((t) => t.columns[2]?.label === 'Least favourable year');
    expect(ratios).toBeDefined();
    // The head that collided: the writer now gives it its room (PAPER-HEADS), and the check still names the column
    // as it was measured before, in the regular weight alone.
    const long = { ...ratios!, columns: ratios!.columns.map((c, j) => (j === 2 ? { ...c, label: 'Least favourable projected year' } : c)) }, m = measure(long);
    expect(tight(long, m)).toEqual([]);
    const before = atTableFloor(() => Math.max(...m.heads[1].map((l) => textWidth(l, 'R', m.size)))) + 3 * (72 / 25.4);
    expect(m.colW[1]).toBeGreaterThan(before);
    expect(tight(long, { ...m, colW: m.colW.map((w, k) => (k === 1 ? before : w)) })).toHaveLength(1);
  });
  it('the head that collided, "Repayment option" over the options compared, now takes two lines', () => {
    const doc = all.find(([n]) => n === 'sample eligibility')?.[1] as Doc;
    const t = tablesOf(doc).find((x) => x.columns[0].label === 'Option' && x.columns[1]?.label === 'Maximum eligible loan');
    expect(t).toBeDefined();
    const long = { ...t!, columns: [{ ...t!.columns[0], label: 'Repayment option' }, ...t!.columns.slice(1)] }, m = measure(long);
    expect(boldWidth('Repayment option', m.size)).toBeGreaterThan(m.keyW + SLACK);
    expect(m.keyHead).toEqual(['Repayment', 'option']);
    expect(boldWidth('Option', measure(t!).size)).toBeLessThanOrEqual(measure(t!).keyW);
    expect(measure(t!).keyHead).toEqual(['Option']);
  });
});

describe('the print-time map', () => {
  it('puts the screen’s words into the paper’s, and leaves a name alone', () => {
    expect(voiceOf('Loan asked')).toBe('Term loan sought');
    expect(voiceOf('Interest in all')).toBe('Total interest');
    expect(voiceOf('Owed at the start')).toBe('Opening balance');
    expect(voiceOf('Largest loan, ₹')).toBe('Maximum eligible loan, ₹');
    expect(voiceOf('Average 4.46; lowest 2.64, in 2027-28. It is shown as a figure, with no pass or fail.')).toBe('Average 4.46; minimum 2.64, in 2027-28.');
    expect(voiceOf('Example Traders')).toBe('Example Traders');
    expect(voiceOf('₹12,00,000')).toBe('₹12,00,000');
  });
});

// PAPER-YEARS: a narrow label cell of the CMA data's Word copy broke "2027-28" at its hyphen ("…turnover method, 2027-" /
// "28", LibreOffice's print). Word's own non-breaking hyphen now stands inside every financial year of the Word copy.
describe.each(BUILT)('%s: a financial year never breaks at its hyphen in the Word copy', (id) => {
  const doc = all.find(([n]) => n === id)![1];
  it('every year of the Word copy holds the non-breaking hyphen, and reads back as written', async () => {
    const bytes = docxOf(doc, MADE), body = (await zipPart(bytes, 'word/document.xml')) as string;
    const runs = [...body.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]);
    // No run's text holds a year with a plain hyphen, which Word may break after.
    expect(runs.filter((t) => /\b\d{4}-\d{2}\b/.test(t))).toEqual([]);
    const years = docText(doc).match(/\b\d{4}-\d{2}\b/g) ?? [];
    if (['sample dscr', 'sample cma', 'projections P'].includes(id)) expect(years.length).toBeGreaterThan(0);
    expect((body.match(/<w:noBreakHyphen\/>/g) ?? []).length).toBeGreaterThanOrEqual(years.length ? 1 : 0);
    // Read back by another's reader, the year is the year the paper wrote.
    const { lines } = await docxLines(bytes), read = lines.join('\n');
    for (const y of new Set(years)) expect(read).toContain(y);
  }, 30000);
  // PAPER-HEADS: "Instalment" / "s" and "(audited" / ")" in LibreOffice's print of the Word copies. A head's widest
  // word, bold, fits between its cell's margins with a point to spare (`tests/word-heads.ts`).
  it('no head of the Word copy breaks inside a word', async () => {
    expect(await brokenHeads(docxOf(doc, MADE))).toEqual([]);
  }, 30000);
});

describe('the CMA data’s Word copy (PAPER-YEARS)', () => {
  it('writes the limit’s year "2027-28" with the non-breaking hyphen between its halves', async () => {
    const doc = all.find(([n]) => n === 'sample cma')![1], body = (await zipPart(docxOf(doc, MADE), 'word/document.xml')) as string;
    expect(docText(doc)).toMatch(/^Limit by the turnover method, \d{4}-\d{2}: /m);
    expect(body).toMatch(/>Limit by the turnover method, \d{4}<\/w:t><w:noBreakHyphen\/><w:t xml:space="preserve">\d{2}</);
  });
});

// The workbooks offered on /dscr/excel/ and /project-report/excel/ are built from guides, outside `papers()`: PR #717 changed
// nine of their lines unseen when the screens took "p.a." and "per year" (Rahul, 29-12-2026, UX-110).
describe('the guides’ own Excel samples', () => {
  it('keep the approved words for a rate and an amount', () => {
    for (const d of [dscrExcel().doc, reportExcel(MADE).doc]) {
      const said = JSON.stringify(d);
      expect(said).not.toMatch(/Interest rate \(% p\.a\.\)|Growing [\d.]+% per year|Net present value at [\d.]+% p\.a\.|return, per year|per month at ₹|"per year, on/);
    }
    expect(JSON.stringify(dscrExcel().doc)).toMatch(/Interest rate \(% a year\)/);
    expect(JSON.stringify(reportExcel(MADE).doc)).toMatch(/a month at ₹/);
  });
});
