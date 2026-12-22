/**
 * Reads a downloaded document back with readers written by others, so the tests check the files as a PDF reader, a
 * spreadsheet and a word processor read them, not as our own writers meant them: pdf.js (Firefox's PDF reader) for the
 * PDF's text, page by page; read-excel-file for the workbook's sheets and cells; mammoth for the Word file's paragraphs
 * and tables, and JSZip for its header and footer (mammoth reads only the body) and for any formula in a workbook. Used
 * by the document tests and the site check.
 */
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import readExcelFile from 'read-excel-file/node';
import mammoth from 'mammoth';
import JSZip from 'jszip';

/** The text of each page, a line per row of text (top to bottom, left to right), spaces collapsed. */
export async function pdfPages(bytes) {
  const task = getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, disableFontFace: true, verbosity: 0 }), doc = await task.promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    const rows = new Map();
    for (const it of items) {
      if (!('str' in it) || !it.str.trim()) continue;
      const y = Math.round(it.transform[5]);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push([it.transform[4], it.str]);
    }
    pages.push([...rows.entries()].sort((a, b) => b[0] - a[0])
      .map(([, xs]) => xs.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(' ').replace(/\s+/g, ' ').trim()).join('\n'));
  }
  await task.destroy();
  return pages;
}

/**
 * Where each line of upright text stands on its page, top to bottom: its words, its baseline's height above the page's
 * foot in points, and its largest letter's size. For the checks of how a page is filled and of what is left at its foot
 * (D-DOC-41); text set on its side (a watermark, a spine) is not a line.
 */
export async function pdfLines(bytes) {
  const task = getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, disableFontFace: true, verbosity: 0 }), doc = await task.promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    const rows = new Map();
    for (const it of items) {
      if (!('str' in it) || !it.str.trim() || Math.abs(it.transform[1]) > 0.1) continue;
      const y = Math.round(it.transform[5]);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push([it.transform[4], it.str, Math.abs(it.transform[3])]);
    }
    pages.push([...rows.entries()].sort((a, b) => b[0] - a[0]).map(([y, xs]) => ({
      text: xs.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(' ').replace(/\s+/g, ' ').trim(), y, size: Math.max(...xs.map((x) => x[2])),
    })));
  }
  await task.destroy();
  return pages;
}

/**
 * Say it once on paper (REP1, docs/DESIGN.md; Rahul, UX-34.3): each word or label said more than `most` times on one PDF
 * page, as pdf.js reads it. Each run of text pdf.js gives (a cell, a tag, a tile's word) counts once: whole when it is a
 * label (three words at most, with a letter and no figure), else the words before its first figure when those are one
 * ("Benchmark 1.25"); and each line counts the label before a colon that opens it. Tiles side by side count each, as rows
 * do. Returns lines like 'page 2: "meets" 6 times'.
 */
export async function pdfRepeats(bytes, most = 3) {
  const task = getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, disableFontFace: true, verbosity: 0 }), doc = await task.promise;
  const norm = (t) => t.replace(/\s+/g, ' ').trim().replace(/[.:;,]+$/, '').toLowerCase();
  const label = (t) => t && t.length <= 32 && /\p{L}/u.test(t) && !/\d/.test(t) && t.split(' ').length <= 3;
  // A month before its year ("Aug 2027") is a date, data like a figure, not a word said again.
  const month = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*$/;
  // A size in an item's name ("12 mm", "800 × 1600 mm", "a geyser, 25 litres") is data like a date (REP4); a quantity's
  // unit is said once in its column's head, and a unit in the estimate's "other" column is on three rows at most.
  const size = /^(mm|litres)$/;
  // The words between the figures ("Meets 1.42", "1.42 Meets", "₹2.25 crore") are said as often as a bare word; a word of
  // grammar alone ("in 2027-28") is prose.
  const grammar = /^(a|an|the|in|of|and|or|to|at|by|for|on|from|with|as|is|over|each|per|than)$/;
  const words = (t) => { const n = norm(t); if (label(n)) return [n]; return n.split(/[₹\d][\d,.%]*/).map((c) => norm(c.replace(/^[\s,;:·()–—-]+|[\s()–—-]+$/g, ''))).filter((c) => c && c !== n && label(c) && !month.test(c) && !size.test(c) && !grammar.test(c)); };
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    const rows = new Map();
    for (const it of items) {
      if (!('str' in it) || !it.str.trim()) continue;
      const y = Math.round(it.transform[5]);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push([it.transform[4], it.str]);
    }
    const count = new Map(), add = (w) => count.set(w, (count.get(w) ?? 0) + 1);
    for (const xs of rows.values()) {
      const got = [...new Set(xs.sort((a, b) => a[0] - b[0]).flatMap(([, t]) => words(t)))];
      got.forEach(add);
      const lead = /^([\p{L}’' ]{2,30}):/u.exec(xs.map((x) => x[1]).join(' ').replace(/\s+/g, ' ').trim());
      if (lead && label(norm(lead[1])) && !got.includes(norm(lead[1]))) add(norm(lead[1]));
    }
    for (const [w, n] of count) if (n > most) out.push(`page ${i}: "${w}" ${n} times`);
  }
  await task.destroy();
  return out;
}

/** The workbook's sheets: { sheet: name, data: rows of strings and numbers }. */
export async function workbook(bytes) {
  return readExcelFile(Buffer.from(bytes));
}

const plain = (h) => h.replace(/<\/p>\s*<p>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/**
 * The Word file's body as mammoth reads it: a line per paragraph or heading, and a line per table row with its cells
 * joined by " | " (a cell's paragraphs by spaces). `messages`: anything mammoth could not read.
 */
export async function docxLines(bytes) {
  const { value: html, messages } = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) }, { styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='TOC Heading'] => p:fresh", "p[style-name='toc 1'] => p:fresh"] });
  const lines = [];
  for (const [, tr, , inner] of html.matchAll(/<tr>(.*?)<\/tr>|<(p|h\d)>(.*?)<\/\2>/g)) {
    if (tr !== undefined) lines.push([...tr.matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/g)].map((c) => plain(c[1])).join(' | '));
    else if (plain(inner)) lines.push(plain(inner));
  }
  return { lines, messages };
}

/** The text of one part of the Word file (like word/header1.xml), as JSZip reads it: the words of its runs, and its fields. */
export async function docxPart(bytes, name) {
  const zip = await JSZip.loadAsync(Buffer.from(bytes)), x = await zip.file(name)?.async('string');
  if (x === undefined) return undefined;
  return [...x.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:instrText[^>]*>([^<]*)<\/w:instrText>|<w:tab\/>/g)]
    .map((m) => (m[1] ?? (m[2] !== undefined ? `{${m[2].trim()}}` : '\t'))).join('');
}

/** One part of a zipped file (an Excel or Word copy) as text, or undefined. */
export async function zipPart(bytes, name) {
  return (await JSZip.loadAsync(Buffer.from(bytes))).file(name)?.async('string');
}

/** The parts of a zipped workbook that hold a formula: `<f>` in a cell, or `<c:f>` (a cell reference) in a chart (D-DOC-21). */
export async function formulaParts(bytes) {
  const zip = await JSZip.loadAsync(Buffer.from(bytes)), out = [];
  for (const [name, file] of Object.entries(zip.files)) {
    if (!file.dir && name.endsWith('.xml') && /<(?:c:)?f[ >]/.test(await file.async('string'))) out.push(name);
  }
  return out;
}
