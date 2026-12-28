/**
 * The firm's look on every paper (SUBS6): what the form refuses, the band each writer draws (read back by readers written
 * by others: pdf.js, JSZip), the look kept as one record, and each project's latest PDF kept for the client's zip.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { LOGO_GAP, NAME_SIZE, contrastOnWhite, firmProblems, firmReady, logoBox, logoBytes, markBeside, nameSize, type Firm } from '../site/src/doc/firm';
import { textWidth } from '../site/src/doc/face';
import { WIDTH } from '../site/src/doc/layout';
import { docText, type Doc } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { docxOf } from '../site/src/doc/docx';
import { headerOf, xlsxOf } from '../site/src/doc/xlsx';
import { zip } from '../site/src/doc/zip';
import { getFirm, listFiles, memoryBackend, removeClient, removeFirm, removeProject, putFile, restoreRecords, saveClient, saveFirm, saveProject, useBackend } from '../site/src/clients/store';
import { EXAMPLE_CLIENT } from '../site/src/clients/client';
import { docxPart, pdfPages, zipPart } from '../scripts/read-doc.mjs';
import JSZip from 'jszip';
import { statementDoc } from '../site/src/dscr/document';
import { exampleState, previewOf } from '../site/src/dscr/worked';

/** A 4 by 2 pixel JPEG, made once with @napi-rs/canvas: a logo as the page makes one. */
const JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAACAAQDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABgf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCLAFAF3//Z';
const FIRM: Firm = { name: 'Mehta & Rao Consultants', address: '14 MG Road, Pune · 98200 00000', colour: '#1c335c', logo: { jpeg: JPEG, w: 4, h: 2 } };
const MADE = new Date('2026-11-30T10:00:00Z');
const latin1 = (b: Uint8Array) => new TextDecoder('latin1').decode(b);
/** The DSCR's fictional example as its paper (tests/dscr-worked.test.ts works it twice), with or without the firm. */
const paper = (firm?: Firm): Doc => {
  const t = exampleState('2026-11'), s = { ...t, doc: { borrower: 'Shree Ganesh Traders', lender: 'A bank', preparedBy: '' } }, d = statementDoc(s, previewOf(s), '2026-11-30');
  if (!d) throw new Error('no paper');
  return firm ? { ...d, firm } : d;
};

describe('what the form refuses', () => {
  it('takes a firm with a name, an address and a dark colour', () => {
    expect(firmProblems(FIRM)).toEqual({});
    expect(firmReady(FIRM)).toBe(true);
    expect(firmReady({ ...FIRM, address: '', logo: undefined })).toBe(true);
  });
  it('asks for the name', () => {
    expect(firmProblems({ ...FIRM, name: '  ' }).name).toMatch(/Type the firm/);
  });
  it('refuses "architect" anywhere, even in its own name (CLAUDE.md 21)', () => {
    for (const name of ['Mehta Architects', 'ARCHITECTURAL services', 'architect']) expect(firmProblems({ ...FIRM, name }).name).toMatch(/Architects Act/);
    expect(firmProblems({ ...FIRM, address: 'Above the architect’s office, Pune' }).address).toMatch(/Architects Act/);
  });
  it('refuses a PAN, a GSTIN, an Udyam or an Aadhaar number (CLAUDE.md 19)', () => {
    // Fictional numbers of each shape; the Aadhaar one passes Verhoeff's check, as ids.ts asks.
    for (const t of ['PAN ABCDE1234F', 'GSTIN 27ABCDE1234F1Z5', 'UDYAM-MH-12-1234567', '2345 6789 0124']) {
      expect(firmProblems({ ...FIRM, address: t }).address, t).toMatch(/No PAN, GSTIN, Udyam or Aadhaar/);
      expect(firmProblems({ ...FIRM, name: `Mehta ${t}` }).name, t).toMatch(/No PAN, GSTIN, Udyam or Aadhaar/);
    }
  });
  it('asks again for letters the PDF cannot print, and for a line too long for the band', () => {
    expect(firmProblems({ ...FIRM, name: 'मेहता कंसल्टेंट्स' }).name).toMatch(/English letters/);
    expect(firmProblems({ ...FIRM, name: 'Mehta '.repeat(20) }).name).toMatch(/Too long/);
    expect(firmProblems({ ...FIRM, address: '14 MG Road, '.repeat(10) }).address).toMatch(/Too long/);
  });
  it('refuses a colour too light to read on white (WCAG 2.2 AA, 4.5 to 1)', () => {
    // Worked by hand: white is 21 to 1 against black; #767676 is the lightest grey that passes, at 4.54.
    expect(contrastOnWhite('#000000')).toBeCloseTo(21, 5);
    expect(contrastOnWhite('#767676')).toBeCloseTo(4.54, 2);
    expect(firmProblems({ ...FIRM, colour: '#767676' }).colour).toBeUndefined();
    expect(firmProblems({ ...FIRM, colour: '#f5c400' }).colour).toMatch(/Too light/);
    expect(firmProblems({ ...FIRM, colour: 'navy' }).colour).toMatch(/Pick a colour/);
  });
  it('sizes the logo inside its box, keeping its shape', () => {
    expect(logoBox({ jpeg: '', w: 4, h: 2 })).toEqual({ w: 52, h: 26 });
    expect(logoBox({ jpeg: '', w: 600, h: 100 })).toEqual({ w: 78, h: 13 });
    expect(logoBox({ jpeg: '', w: 100, h: 100 })).toEqual({ w: 26, h: 26 });
  });
});

describe('the band on every paper', () => {
  it('heads every page of the PDF after the cover with the band, the paper’s mark and header at its right, the logo embedded once', async () => {
    const bytes = pdfOf({ ...paper(FIRM), mark: 'Provisional' }, MADE), pages = await pdfPages(bytes);
    expect(pages.length).toBeGreaterThan(3);
    expect(pages[0]).toContain('Mehta & Rao Consultants'); // the cover carries the firm as its preparer, not as a band
    for (const p of pages.slice(1)) {
      const [first, second] = p.split('\n');
      expect(first).toBe('Mehta & Rao Consultants Provisional');
      expect(second.startsWith('14 MG Road, Pune · 98200 00000 DSCR statement · Shree Ganesh Traders')).toBe(true); // then the chapter (PDF-REDESIGN §2)
    }
    const raw = latin1(bytes);
    expect(raw.match(/\/Subtype \/Image/g)?.length).toBe(1);
    expect(raw).toMatch(/\/Filter \/DCTDecode/);
    expect(raw.match(/\/XObject << \/Logo \d+ 0 R >>/g)?.length).toBe(pages.length);
  });
  it('leaves the paper as it was without a firm', async () => {
    const pages = await pdfPages(pdfOf(paper(), MADE));
    expect(pages.join('\n')).not.toMatch(/Mehta/);
    expect(latin1(pdfOf(paper(), MADE))).not.toMatch(/\/Subtype \/Image/);
  });
  it('puts the same band in the Word copy’s headers, with the logo as its picture', async () => {
    const bytes = docxOf(paper(FIRM), MADE);
    for (const h of ['word/header1.xml']) {
      const t = await docxPart(bytes, h);
      expect(t, h).toBe('Mehta &amp; Rao Consultants14 MG Road, Pune · 98200 00000\tDSCR statement · Shree Ganesh Traders');
      expect(await zipPart(bytes, h.replace('word/', 'word/_rels/').replace('.xml', '.xml.rels')), h).toMatch(/media\/logo\.jpeg/);
    }
    const z = await JSZip.loadAsync(bytes);
    expect([...await z.file('word/media/logo.jpeg')!.async('uint8array')]).toEqual([...logoBytes(FIRM.logo!)]);
    expect(await zipPart(bytes, '[Content_Types].xml')).toMatch(/Extension="jpeg" ContentType="image\/jpeg"/);
    expect(await zipPart(bytes, 'word/header1.xml')).toMatch(/w:color w:val="1C335C"/);
  });
  it('prints the name and address in the Excel copy’s header', async () => {
    const xml = (await zipPart(xlsxOf(paper(FIRM), MADE), 'xl/worksheets/sheet1.xml'))!;
    expect(headerOf(paper(FIRM))).toMatch(/^&L&"-,Bold"&10&K1C335CMehta && Rao Consultants\n/);
    expect(xml).toMatch(/<oddHeader>&amp;L&amp;&quot;-,Bold&quot;&amp;10&amp;K1C335CMehta &amp;&amp; Rao Consultants&#10;/);
    expect(xml).toMatch(/14 MG Road, Pune · 98200 00000/);
  });
  // The longest name and address the form takes, with a logo and the widest mark a paper carries (review of SUBS6).
  const longest = (make: (n: number) => string, field: 'name' | 'address') => {
    let n = 1;
    while (!firmProblems({ ...FIRM, [field]: make(n + 1) })[field]) n++;
    return make(n);
  };
  const WIDE = 'Preview · Worked example: sample';
  const LONG: Firm = { ...FIRM, name: longest((n) => 'M'.repeat(n), 'name'), address: longest((n) => 'W'.repeat(n), 'address') };
  it('never lets the longest name run into the widest mark', () => {
    // Never under 10 pt (INK1): a name too long to share its line with the mark puts the mark on the line under.
    const used = logoBox(LONG.logo!).w + LOGO_GAP, size = nameSize(LONG, WIDE);
    expect(size).toBeGreaterThanOrEqual(10);
    if (markBeside(LONG, WIDE)) expect(used + textWidth(LONG.name, 'B', size) + 12 + textWidth(WIDE, 'B', 8)).toBeLessThanOrEqual(WIDTH + 1e-6);
    else expect(used + textWidth(LONG.name, 'B', size)).toBeLessThanOrEqual(WIDTH + 1e-6);
    expect(markBeside(FIRM, WIDE)).toBe(true);
    expect(nameSize(FIRM, 'Provisional')).toBe(NAME_SIZE);
  });
  it('keeps the Excel header within the 255 characters Excel reads, the paper’s own header giving way', () => {
    const h = headerOf({ ...paper(LONG), mark: WIDE, header: 'DSCR statement · ' + 'Shree Ganesh Traders and Allied Industries '.repeat(4) });
    expect(h.length).toBeLessThanOrEqual(255);
    expect(h).toMatch(/…$/);
    expect(h).toContain(LONG.name);
    expect(h).toContain(LONG.address);
  });
  it('reads as text with the firm first, for the tests that read a paper', () => {
    expect(docText(paper(FIRM)).split('\n').slice(0, 2)).toEqual(['Mehta & Rao Consultants', '14 MG Road, Pune · 98200 00000']);
  });
});

describe('the look and the files, kept on the device', () => {
  beforeEach(() => useBackend(memoryBackend()));
  it('keeps the firm as one record, a version a change, and gives it back when taken off', async () => {
    expect(await getFirm()).toBeUndefined();
    await saveFirm(FIRM, MADE);
    const r = await saveFirm({ ...FIRM, colour: '#003300' }, MADE);
    expect(r.version).toBe(2);
    expect((await getFirm())?.body.colour).toBe('#003300');
    const was = await removeFirm();
    expect(was?.body.name).toBe(FIRM.name);
    expect(await getFirm()).toBeUndefined();
  });
  it('keeps one file a project, the latest replacing the last, and loses it with its project or client', async () => {
    const c = await saveClient(EXAMPLE_CLIENT), p = await saveProject({ tool: 'dscr', name: 'DSCR 1', state: {} }, c.id), q = await saveProject({ tool: 'cma', name: 'CMA 1', state: {} }, c.id);
    const pdf = pdfOf(paper(FIRM), MADE);
    await putFile({ project: p.id, tool: 'dscr', name: 'DSCR 1', no: 'DS-2026-ABCDEF', v: 1, date: '2026-11-30', pdf });
    await putFile({ project: p.id, tool: 'dscr', name: 'DSCR 1', no: 'DS-2026-ABCDEF', v: 2, date: '2026-11-30', pdf });
    await putFile({ project: q.id, tool: 'cma', name: 'CMA 1', no: 'CM-2026-ABCDEF', v: 1, date: '2026-11-30', pdf });
    expect(await putFile({ project: 'gone', tool: 'cma', name: 'x', no: 'x', v: 1, date: '2026-11-30', pdf })).toBeUndefined();
    let fs = await listFiles(c.id);
    expect(fs.map((f) => [f.body.name, f.body.v]).sort()).toEqual([['CMA 1', 1], ['DSCR 1', 2]]);
    const rs = await removeProject(p.id);
    expect((await listFiles(c.id)).map((f) => f.body.name)).toEqual(['CMA 1']);
    await restoreRecords(rs);
    expect((await listFiles(c.id)).length).toBe(2);
    await removeClient(c.id);
    fs = await listFiles(c.id);
    expect(fs).toEqual([]);
  });
  it('puts a client’s papers in one zip a reader opens, each PDF as it was kept', async () => {
    const pdf = pdfOf(paper(FIRM), MADE), z = zip([{ name: 'DSCR 1 - No. DS-2026-ABCDEF v2.pdf', data: pdf }, { name: 'CMA 1 - No. CM-2026-ABCDEF v1.pdf', data: pdf }], MADE);
    const back = await JSZip.loadAsync(z);
    expect(Object.keys(back.files).sort()).toEqual(['CMA 1 - No. CM-2026-ABCDEF v1.pdf', 'DSCR 1 - No. DS-2026-ABCDEF v2.pdf']);
    expect((await pdfPages(await back.file('CMA 1 - No. CM-2026-ABCDEF v1.pdf')!.async('uint8array')))[0]).toMatch(/^Mehta & Rao Consultants/);
  });
});
