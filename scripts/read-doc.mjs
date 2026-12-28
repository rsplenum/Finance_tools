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
 * foot in points, its largest letter's size, and the points across the page where it starts and ends. For the checks of how a page is filled and of what is left at its foot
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
      rows.get(y).push([it.transform[4], it.str, Math.abs(it.transform[3]), it.width]);
    }
    pages.push([...rows.entries()].sort((a, b) => b[0] - a[0]).map(([y, xs]) => ({
      text: xs.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(' ').replace(/\s+/g, ' ').trim(), y, size: Math.max(...xs.map((x) => x[2])),
      left: Math.min(...xs.map((x) => x[0])), right: Math.max(...xs.map((x) => x[0] + x[3])),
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

const plain = (h) => h.replace(/<\/p>\s*<p>/g, ' ').replace(/<[^>]+>/g, '').replace(/\u2011/g, '-')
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
  return [...x.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:instrText[^>]*>([^<]*)<\/w:instrText>|<w:tab\/>|<w:noBreakHyphen\/>/g)]
    .map((m) => (m[1] ?? (m[2] !== undefined ? `{${m[2].trim()}}` : m[0] === '<w:tab/>' ? '\t' : '-'))).join('');
}

/** One part of a zipped file (an Excel or Word copy) as text, or undefined. */
export async function zipPart(bytes, name) {
  return (await JSZip.loadAsync(Buffer.from(bytes))).file(name)?.async('string');
}

const colOf = (letters) => [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
const cellAt = (ref) => { const m = /^([A-Z]{1,3})([1-9]\d*)$/.exec(ref); return m && { col: colOf(m[1]), row: Number(m[2]) }; };
const unxml = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/**
 * A formula read as a proof (D-DOC-40) and worked from the sheet's own numbers, or the reason it is not one. A proof is
 * one of three shapes and nothing else: a check, `ROUND(cell-(what it should be),places)`; a total, cells of the sheet
 * added and taken away (`SUM(B8:B10)`, `B8+B9-B10`); a ratio, `cell/cell` or `cell/cell*100`. What a check's cell should
 * be may also be the lowest of two cells or more, `MIN(B8:B10)` or `MIN(B8,B10)`, and nowhere else (DESK-ELIG). Every cell it reads is on
 * its own sheet and holds a number. No other function, no constant, no other sheet: nothing that could work a projection.
 */
function proofOf(formula, numberAt) {
  let i = 0;
  const f = formula, fail = (why) => { throw new Error(why); };
  const eat = (re) => { const m = re.exec(f.slice(i)); if (!m) return undefined; i += m[0].length; return m; };
  const cell = () => { const m = eat(/^[A-Z]{1,3}[1-9]\d*/); if (!m) return undefined; const v = numberAt(m[0]); if (v === undefined) fail(`${m[0]} holds no number`); return v; };
  /** The lowest of a run of cells down one column, or of cells named one by one: cells alone, two or more. */
  const least = () => {
    if (!eat(/^MIN\(/)) return undefined;
    const from = eat(/^([A-Z]{1,3}[1-9]\d*):([A-Z]{1,3}[1-9]\d*)\)/);
    if (from) {
      const p = cellAt(from[1]), q = cellAt(from[2]), all = [];
      if (p.col !== q.col || q.row <= p.row) fail('a MIN over anything but two cells or more of one column');
      for (let r = p.row; r <= q.row; r++) { const v = numberAt(from[1].replace(/\d+$/, '') + r); if (v === undefined) fail(`${r} holds no number`); all.push(v); }
      return Math.min(...all);
    }
    const all = [cell()];
    while (eat(/^,/)) all.push(cell());
    if (all.length < 2 || all.some((v) => v === undefined) || !eat(/^\)/)) fail('a MIN over anything but two cells or more of this sheet');
    return Math.min(...all);
  };
  const factor = () => {
    if (eat(/^SUM\(/)) {
      const a = eat(/^[A-Z]{1,3}[1-9]\d*/), colon = eat(/^:/), b = eat(/^[A-Z]{1,3}[1-9]\d*/);
      if (!a || !colon || !b || !eat(/^\)/)) fail('a SUM over anything but one range');
      const p = cellAt(a[0]), q = cellAt(b[0]);
      if (p.col !== q.col && p.row !== q.row) fail('a SUM over a block, not a run of cells');
      if (q.col < p.col || q.row < p.row || (q.col === p.col && q.row === p.row)) fail('a SUM over one cell or backwards');
      let sum = 0;
      for (let r = p.row; r <= q.row; r++) for (let c = p.col; c <= q.col; c++) {
        let letters = ''; for (let n = c; n > 0; n = Math.floor((n - 1) / 26)) letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters;
        const v = numberAt(letters + r); if (v === undefined) fail(`${letters}${r} holds no number`); sum += v;
      }
      return sum;
    }
    if (eat(/^\(/)) { const v = expr(); if (!eat(/^\)/)) fail('a bracket left open'); return v; }
    const v = cell(); if (v === undefined) fail('not a proof: only cells of this sheet, SUM, + − ÷ and ROUND');
    return v;
  };
  let divided = false, cells = 0;
  const term = () => {
    const a = factor(); cells++;
    if (!eat(/^\//)) return a;
    const b = factor(); cells++; divided = true;
    if (b === 0) fail('a division by nil');
    return (a / b) * (eat(/^\*100(?![\d.])/) ? 100 : 1);
  };
  function expr() { let v = term(); for (let m; (m = eat(/^[+-]/));) v += (m[0] === '+' ? 1 : -1) * term(); return v; }
  try {
    if (eat(/^ROUND\(/)) {
      const of = cell(); if (of === undefined || !eat(/^-/)) fail('a ROUND that is not a check of one cell');
      const should = least() ?? factor(), places = eat(/^,([0-4])\)$/);
      if (!places || i !== f.length) fail('a ROUND that is not a check of one cell');
      return { kind: 'check', worked: Number((of - should).toFixed(Number(places[1]))) + 0 };
    }
    const worked = expr();
    if (i !== f.length) fail('not a proof: only cells of this sheet, SUM, + − ÷ and ROUND');
    if (divided && !/^[A-Z]{1,3}\d+\/[A-Z]{1,3}\d+(\*100)?$/.test(f)) fail('a ratio is one cell over another');
    if (!divided && cells < 2 && !/^SUM\(/.test(f)) fail('one cell alone proves nothing');
    return { kind: divided ? 'ratio' : 'total', worked };
  } catch (e) { return { why: e.message }; }
}

/**
 * Every formula in a workbook's sheets, each read as a proof (D-DOC-40): its sheet's name, its cell, the formula, the
 * figure stored beside it (the engine's), what the formula comes to from the sheet's own numbers, and `why` when it is
 * not a proof or does not come to the stored figure (a check: nil; a total: to the rupee; a ratio: as printed, to 0.005).
 */
export async function proofs(bytes) {
  const zip = await JSZip.loadAsync(Buffer.from(bytes)), out = [];
  const book = (await zip.file('xl/workbook.xml')?.async('string')) ?? '', rels = (await zip.file('xl/_rels/workbook.xml.rels')?.async('string')) ?? '';
  const target = new Map([...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => [/\bId="([^"]*)"/.exec(m[0])?.[1], /\bTarget="([^"]*)"/.exec(m[0])?.[1]]));
  const named = new Map([...book.matchAll(/<sheet\b[^>]*>/g)].map((m) => [`xl/${target.get(/\br:id="([^"]*)"/.exec(m[0])?.[1])}`, unxml(/\bname="([^"]*)"/.exec(m[0])?.[1] ?? '')]));
  for (const [part, file] of Object.entries(zip.files)) {
    if (file.dir || !/^xl\/worksheets\/[^/]+\.xml$/.test(part)) continue;
    const xml = await file.async('string'), numbers = new Map(), found = [];
    for (const m of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /\br="([^"]*)"/.exec(m[1])?.[1] ?? '', type = /\bt="([^"]*)"/.exec(m[1])?.[1], body = m[2] ?? '';
      const v = /<v>([^<]*)<\/v>/.exec(body)?.[1], f = /<f\b([^>]*?)(?:\/>|>([\s\S]*?)<\/f>)/.exec(body);
      const value = v !== undefined && (type === undefined || type === 'n') && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined;
      if (value !== undefined) numbers.set(ref, value);
      if (f) found.push({ ref, value, formula: unxml(f[2] ?? ''), plain: !f[1].trim() });
    }
    for (const c of found) {
      const p = !c.plain ? { why: 'a shared or array formula' } : c.value === undefined ? { why: 'no figure stored beside the formula' } : proofOf(c.formula, (ref) => numbers.get(ref));
      const off = p.why ? undefined : p.kind === 'check' ? (c.value !== 0 || p.worked !== 0) : Math.abs(p.worked - c.value) > (p.kind === 'ratio' ? 0.005000001 : 0.0000001);
      out.push({ part, sheet: named.get(part) ?? part, cell: c.ref, formula: c.formula, value: c.value, ...(p.why ? { why: p.why } : { kind: p.kind, worked: p.worked, ...(off ? { why: `comes to ${p.worked}, not the ${c.value} stored` } : {}) }) });
    }
  }
  return out;
}

/**
 * What a workbook holds that is not the engine's figure or a proof of one (D-DOC-40, which rewrites D-DOC-21): a part
 * with a cell reference in a chart (`<c:f>`), or with a formula that is not a proof or does not come to the figure stored
 * beside it, named with its cell and the reason. Empty for every workbook this site writes.
 */
export async function formulaParts(bytes) {
  const zip = await JSZip.loadAsync(Buffer.from(bytes)), out = [];
  const stray = (await proofs(bytes)).filter((p) => p.why);
  for (const [name, file] of Object.entries(zip.files)) {
    if (file.dir || !name.endsWith('.xml')) continue;
    const xml = await file.async('string'), here = stray.filter((p) => p.part === name);
    if (here.length) out.push(...here.map((p) => `${name} ${p.cell}: =${p.formula}: ${p.why}`));
    else if (/<c:f[ >]/.test(xml) || (!/^xl\/worksheets\//.test(name) && /<f[ >]/.test(xml))) out.push(name);
  }
  return out;
}
