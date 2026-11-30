/**
 * Reading the borrower's own workbook (.xlsx) or a .csv into cells for engine/read-sheet.ts (SUBS5): each sheet's cells
 * with their values as Excel holds them (a formula's last result, never the formula), whether each is formatted as a date,
 * the decimals its format shows, and the merged ranges. The reading twin of xlsx.ts, on unzip.ts; no library. An old .xls
 * or an .ods is not read: the borrower is asked to save it as .xlsx. Pure apart from DecompressionStream.
 */
import type { Sheet, SheetCell, SheetRange } from '../../../engine/read-sheet';
import { READ_SHEET } from '../../../engine/read-sheet';
import { entriesOf, fileOf } from './unzip';

export interface Book { sheets: Sheet[]; notes: string[] }
/** What stops a file being read, in the borrower's words. */
export class BookError extends Error {}

const ENTITY: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const text = (s: string) => s
  .replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (_, e: string) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e.toLowerCase()])
  .replace(/_x([0-9A-F]{4})_/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
const attr = (tag: string, name: string) => { const m = new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag); return m ? text(m[1]) : undefined; };
/** A string item's words: its plain <t>, or the runs of rich text, without the phonetic guide. */
const words = (si: string) => [...si.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>|<t\b[^>]*\/>/g)].map((m) => text(m[1] ?? '')).join('');

/** A cell reference's row and column, from 0 ("D14" is 13, 3). */
export function refOf(ref: string): { r: number; c: number } | undefined {
  const m = /^\$?([A-Z]{1,3})\$?(\d+)$/.exec(ref.toUpperCase());
  if (!m) return undefined;
  let c = 0;
  for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64;
  return { r: Number(m[2]) - 1, c: c - 1 };
}

// Built-in formats (ECMA-376 18.8.30): which show a date, and how many decimals a figure shows.
const DATE_IDS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58]);
const FRAC_IDS: Record<number, number> = { 1: 0, 2: 2, 3: 0, 4: 2, 9: 0, 10: 2, 11: 2, 37: 0, 38: 0, 39: 2, 40: 2, 48: 1 };
/** What a custom format shows: a date when it has day, month or year codes outside quotes and brackets; else its decimals. */
function formatOf(code: string): { date?: true; frac?: number } {
  const first = code.split(/(?<!\\);/)[0].replace(/"[^"]*"|\\.|\[[^\]]*\]|_.|\*./g, '');
  if (/general/i.test(first)) return {};
  if (/[dmyhs]/i.test(first.replace(/[eE][+-]/g, ''))) return { date: true };
  const dec = /\.([0#?]+)/.exec(first);
  return /[0#?]/.test(first) ? { frac: dec ? dec[1].length : 0 } : {};
}

async function readXlsx(bytes: Uint8Array): Promise<Book> {
  const entries = entriesOf(bytes);
  if (!entries) throw new BookError('This file is not a workbook that can be opened: save it again as .xlsx and choose it here.');
  const get = async (name: string) => { const e = entries.get(name.replace(/^\//, '')); return e ? new TextDecoder().decode(await fileOf(bytes, e)) : undefined; };
  const workbook = await get('xl/workbook.xml');
  if (!workbook) throw new BookError('This file has no sheets that can be read: save it again as .xlsx and choose it here.');
  const rels = new Map([...((await get('xl/_rels/workbook.xml.rels')) ?? '').matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => [attr(m[1], 'Id'), attr(m[1], 'Target') ?? '']));
  const strings = [...((await get('xl/sharedStrings.xml')) ?? '').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>|<si\b[^>]*\/>/g)].map((m) => words(m[1] ?? ''));
  // Each style's format: a date, or the decimals shown.
  const styles = (await get('xl/styles.xml')) ?? '';
  const custom = new Map([...styles.matchAll(/<numFmt\b([^>]*)\/?>/g)].map((m) => [Number(attr(m[1], 'numFmtId')), attr(m[1], 'formatCode') ?? '']));
  const xfBlock = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1] ?? '';
  const looks = [...xfBlock.matchAll(/<xf\b([^>]*?)\/?>/g)].map((m) => {
    const id = Number(attr(m[1], 'numFmtId') ?? 0);
    return custom.has(id) ? formatOf(custom.get(id)!) : DATE_IDS.has(id) ? { date: true as const } : id in FRAC_IDS ? { frac: FRAC_IDS[id] } : {};
  });
  const sheets: Sheet[] = [], notes: string[] = [], hidden: string[] = [];
  let count = 0;
  for (const m of workbook.matchAll(/<sheet\b([^>]*?)\/?>/g)) {
    const name = attr(m[1], 'name') ?? `Sheet ${sheets.length + 1}`, state = attr(m[1], 'state');
    if (state === 'hidden' || state === 'veryHidden') { hidden.push(name); continue; }
    const target = rels.get(attr(m[1], 'r:id'));
    if (!target) continue;
    const xml = await get(target.startsWith('/') ? target : `xl/${target}`);
    if (!xml) continue;
    const cells: SheetCell[] = [], merges: SheetRange[] = [];
    let row = -1;
    for (const rm of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      row = attr(rm[1], 'r') ? Number(attr(rm[1], 'r')) - 1 : row + 1;
      let col = -1;
      for (const cm of (rm[2] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const at = attr(cm[1], 'r'), pos = at ? refOf(at) : undefined;
        col = pos ? pos.c : col + 1;
        const body = cm[2] ?? '', t = attr(cm[1], 't') ?? 'n', look = looks[Number(attr(cm[1], 's') ?? 0)] ?? {};
        const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
        let value: number | string | undefined;
        if (t === 's') value = v !== undefined ? strings[Number(v)] : undefined;
        else if (t === 'inlineStr') value = words(/<is>([\s\S]*?)<\/is>/.exec(body)?.[1] ?? '');
        else if (t === 'str' || t === 'd') value = v !== undefined ? text(v) : undefined;
        else if (t === 'n' && v !== undefined && v.trim() !== '' && Number.isFinite(Number(v))) value = Number(v);
        if (value === undefined || value === '') continue;
        if (++count > READ_SHEET.maxCells) throw new BookError(`This workbook holds more than ${READ_SHEET.maxCells.toLocaleString('en-IN')} cells: keep only the statements' sheets and try again.`);
        cells.push({ r: pos?.r ?? row, c: col, v: value, ...(typeof value === 'number' && look.date ? { date: true } : {}), ...(typeof value === 'number' && look.frac !== undefined ? { frac: look.frac } : {}) });
      }
    }
    for (const mm of xml.matchAll(/<mergeCell\b[^>]*ref="([A-Z]+\d+):([A-Z]+\d+)"/g)) {
      const a = refOf(mm[1]), b = refOf(mm[2]);
      if (a && b) merges.push({ r0: a.r, c0: a.c, r1: b.r, c1: b.c });
    }
    sheets.push({ name, cells, ...(merges.length ? { merges } : {}) });
  }
  if (hidden.length) notes.push(`Hidden sheet${hidden.length > 1 ? 's' : ''} left out: ${hidden.map((h) => `'${h}'`).join(', ')}. Unhide ${hidden.length > 1 ? 'them' : 'it'} in Excel to read ${hidden.length > 1 ? 'them' : 'it'} too.`);
  return { sheets, notes };
}

/** A .csv's rows: fields split by its commas (or semicolons or tabs, whichever it uses), quotes kept together. */
function readCsv(s: string, name: string): Book {
  const firstLines = s.split(/\r?\n/, 5).join('\n'), outside = firstLines.replace(/"[^"]*"/g, '');
  const sep = [',', ';', '\t'].map((d) => [d, outside.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const cells: SheetCell[] = [];
  let r = 0, c = 0, field = '', quoted = false, i = 0;
  const end = () => { const v = field.trim(); if (v) { if (cells.length >= READ_SHEET.maxCells) throw new BookError(`This file holds more than ${READ_SHEET.maxCells.toLocaleString('en-IN')} cells: keep only the statements and try again.`); cells.push({ r, c, v: field.replace(/\s+$/, '') }); } field = ''; };
  for (; i < s.length; i++) {
    const ch = s[i];
    if (quoted) { if (ch === '"' && s[i + 1] === '"') { field += '"'; i++; } else if (ch === '"') quoted = false; else field += ch; continue; }
    if (ch === '"' && !field.trim()) { field = ''; quoted = true; }
    else if (ch === sep) { end(); c++; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; end(); r++; c = 0; }
    else field += ch;
  }
  end();
  return { sheets: [{ name: name.replace(/\.[^.]+$/, '') || 'Sheet 1', cells }], notes: [] };
}

/** The cells of a workbook (.xlsx, .xlsm) or a .csv, by its name and bytes. */
export async function bookOf(name: string, bytes: Uint8Array): Promise<Book> {
  if (bytes.length > READ_SHEET.maxBytes) throw new BookError(`This file is ${(bytes.length / 1e6).toFixed(1)} MB, more than the ${READ_SHEET.maxBytes / 1e6} MB read here: keep only the statements' sheets and save it again.`);
  const lower = name.toLowerCase(), head = [...bytes.subarray(0, 4)];
  if (head.join() === '208,207,17,224' || lower.endsWith('.xls')) throw new BookError('This is an older Excel file (.xls). Open it in Excel, save it as .xlsx (Excel Workbook) and choose that file here.');
  if (lower.endsWith('.ods') || lower.endsWith('.numbers')) throw new BookError('Save this file as .xlsx (Excel Workbook) and choose that file here.');
  if (lower.endsWith('.csv') || lower.endsWith('.txt')) return readCsv(new TextDecoder().decode(bytes).replace(/^﻿/, ''), name);
  if (head[0] !== 0x50 || head[1] !== 0x4b) throw new BookError('This file is not a workbook: choose the statements saved as .xlsx or .csv.');
  return readXlsx(bytes);
}
