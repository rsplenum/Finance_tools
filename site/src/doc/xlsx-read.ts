/**
 * Reading the borrower's own workbook (.xlsx) or a .csv into cells for engine/read-sheet.ts (SUBS5): each sheet's cells
 * with their values as Excel holds them (a formula's last result, never the formula), whether each is formatted as a date,
 * the decimals its format shows, whether it is a percent, and the merged ranges. A formula with no figure saved, or an error
 * in place of one, comes as an unread cell, never as nothing (so never as nil). The reading twin of xlsx.ts, on unzip.ts; no
 * library. An old .xls, a workbook locked with a password or an .ods is not read: the borrower is told what to do. Nothing
 * is unpacked past the limits in engine/data/read-sheet.json. Pure apart from DecompressionStream.
 */
import type { Sheet, SheetCell, SheetRange } from '../../../engine/read-sheet';
import { READ_SHEET } from '../../../engine/read-sheet';
import { entriesOf, fileOf, ZipTooBig } from './unzip';

export interface Book { sheets: Sheet[]; notes: string[] }
/** What stops a file being read, in the borrower's words. */
export class BookError extends Error {}

const ENTITY: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const text = (s: string) => s
  .replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (_, e: string) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e.toLowerCase()])
  .replace(/_x([0-9A-F]{4})_/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
const attr = (tag: string, name: string) => { const m = new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag); return m ? text(m[1]) : undefined; };
/**
 * A string item's words: its plain <t>, or the runs of rich text, without the phonetic guide. An empty <t/> is tried first:
 * else `<t\b[^>]*>` takes its slash and runs on to the next item's </t>, shifting every label after it by one.
 */
const words = (si: string) => [...si.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*\/>|<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((m) => text(m[1] ?? '')).join('');

/** A cell reference's row and column, from 0 ("D14" is 13, 3). */
export function refOf(ref: string): { r: number; c: number } | undefined {
  const m = /^\$?([A-Z]{1,3})\$?(\d+)$/.exec(ref.toUpperCase());
  if (!m) return undefined;
  let c = 0;
  for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64;
  return { r: Number(m[2]) - 1, c: c - 1 };
}

// Built-in formats (ECMA-376 18.8.30): which show a date, which a percent (9 and 10), and how many decimals a figure shows.
const PCT_IDS = new Set([9, 10]);
const DATE_IDS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58]);
const FRAC_IDS: Record<number, number> = { 1: 0, 2: 2, 3: 0, 4: 2, 9: 0, 10: 2, 11: 2, 37: 0, 38: 0, 39: 2, 40: 2, 48: 1 };
/**
 * One section of a number format (positive; negative; zero): its condition ("[>=100000]"), how many thousands it divides
 * by (each comma after the last digit, as "#,##0," shows 20,000 as 20, Orchestrator 21's review of #344), and the Dr or
 * Cr it writes after the figure ('0.00" Dr";0.00" Cr"').
 */
interface Sec { cond?: { op: string; n: number }; scale: number; word?: 'dr' | 'cr' }
interface Look { date?: true; frac?: number; pct?: true; secs?: Sec[] }
const clean = (s: string) => s.replace(/"[^"]*"|\\.|\[[^\]]*\]|_.|\*./g, '');
/** What a custom format shows: a date when it has day, month or year codes outside quotes and brackets; else its decimals. */
function formatOf(code: string): Look {
  const raw = code.split(/(?<!\\);/), first = clean(raw[0]);
  if (/general/i.test(first)) return {};
  if (/[dmyhs]/i.test(first.replace(/[eE][+-]/g, ''))) return { date: true };
  const dec = /\.([0#?]+)/.exec(first);
  if (first.includes('%')) return { pct: true, frac: dec ? dec[1].length : 0 };
  if (!/[0#?]/.test(first)) return {};
  const secs = raw.slice(0, 3).map((x): Sec => {
    const c = /\[([<>=]{1,2})\s*(-?[\d.]+)\]/.exec(x), scale = [...clean(x).matchAll(/[0#?](,+)(?=[^0#?,]|$)/g)].pop()?.[1].length ?? 0;
    const lit = [...x.matchAll(/"([^"]*)"|\\(.)/g)].map((m) => m[1] ?? m[2]).join('').toLowerCase().replace(/[\s().]/g, '');
    return { ...(c ? { cond: { op: c[1], n: Number(c[2]) } } : {}), scale, ...(lit === 'dr' || lit === 'cr' ? { word: lit } : {}) };
  });
  return { frac: dec ? dec[1].length : 0, ...(secs.some((x) => x.scale || x.word) ? { secs } : {}) };
}
const holds = (c: { op: string; n: number }, v: number) => c.op === '>' ? v > c.n : c.op === '>=' ? v >= c.n : c.op === '<' ? v < c.n : c.op === '<=' ? v <= c.n : c.op === '<>' ? v !== c.n : v === c.n;
/** The section a value is shown by, as Excel picks it: by the conditions where there are any, else by its sign. */
function secOf(secs: Sec[], v: number): { sec: Sec; at: number } {
  if (secs.some((x) => x.cond)) {
    const at = secs.findIndex((x) => x.cond && holds(x.cond, v)), rest = secs.findIndex((x) => !x.cond);
    const k = at >= 0 ? at : rest >= 0 ? rest : 0;
    return { sec: secs[k], at: k };
  }
  const k = v < 0 && secs.length > 1 ? 1 : v === 0 && secs.length > 2 ? 2 : 0;
  return { sec: secs[k], at: k };
}
/**
 * A number cell's value as its format shows it: divided by its thousands, and with the Dr or Cr its format writes. Dr is
 * a debit; Cr is a credit where the format writes Dr in another section, or writes Cr only for what is below nil; else
 * Cr may be crore, asked as for text.
 */
function shown(v: number, look: Look): { v: number; mark?: 'dr' | 'cr'; crWord?: true } {
  if (!look.secs) return { v };
  const { sec, at } = secOf(look.secs, v), scaled = sec.scale ? Number((v / 1000 ** sec.scale).toPrecision(15)) : v;
  // A negative section shows the value without its minus: its Dr or Cr is its sign.
  if (sec.word === 'dr' || (sec.word === 'cr' && (look.secs.some((x) => x.word === 'dr') || (at === 1 && !look.secs[0].word)))) return { v: Math.abs(scaled), mark: sec.word };
  // A format writing Dr above nil and no word below it ("0.00 Dr";0.00) shows a credit with no minus: unmarked is the
  // credit (Orchestrator 22's review of cb2725c, N4).
  if (!sec.word && at === 1 && v < 0 && !look.secs.some((x) => x.cond) && look.secs[0].word === 'dr') return { v: Math.abs(scaled), mark: 'cr' };
  return sec.word === 'cr' ? { v: scaled, crWord: true } : { v: scaled };
}

const tooMany = () => new BookError(`This workbook holds more than ${READ_SHEET.maxCells.toLocaleString('en-IN')} cells: keep only the statements' sheets and try again.`);

async function readXlsx(bytes: Uint8Array): Promise<Book> {
  const entries = entriesOf(bytes);
  if (!entries) throw new BookError('This file is not a workbook that can be opened: save it again as .xlsx and choose it here.');
  let unpacked = 0;
  const get = async (name: string) => {
    const e = entries.get(name.replace(/^\//, ''));
    if (!e) return undefined;
    const part = await fileOf(bytes, e, Math.min(READ_SHEET.maxUnpacked, READ_SHEET.maxUnpackedAll - unpacked));
    unpacked += part.length;
    return new TextDecoder().decode(part);
  };
  const workbook = await get('xl/workbook.xml');
  if (!workbook) throw new BookError('This file has no sheets that can be read: save it again as .xlsx and choose it here.');
  const rels = new Map([...((await get('xl/_rels/workbook.xml.rels')) ?? '').matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => [attr(m[1], 'Id'), attr(m[1], 'Target') ?? '']));
  const shared = (await get('xl/sharedStrings.xml')) ?? '';
  let items = 0;
  for (let i = shared.indexOf('<si'); i >= 0; i = shared.indexOf('<si', i + 3)) if (++items > READ_SHEET.maxCells) throw tooMany();
  // An empty <si/> first, for the reason in words().
  const strings = [...shared.matchAll(/<si\b[^>]*\/>|<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => words(m[1] ?? ''));
  // Each style's format: a date, or the decimals shown.
  const styles = (await get('xl/styles.xml')) ?? '';
  const custom = new Map([...styles.matchAll(/<numFmt\b([^>]*)\/?>/g)].map((m) => [Number(attr(m[1], 'numFmtId')), attr(m[1], 'formatCode') ?? '']));
  const xfBlock = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1] ?? '';
  const looks = [...xfBlock.matchAll(/<xf\b([^>]*?)\/?>/g)].map((m) => {
    const id = Number(attr(m[1], 'numFmtId') ?? 0);
    return (custom.has(id) ? formatOf(custom.get(id)!) : DATE_IDS.has(id) ? { date: true as const } : id in FRAC_IDS ? { frac: FRAC_IDS[id], ...(PCT_IDS.has(id) ? { pct: true as const } : {}) } : {}) as Look;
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
        // A formula whose last result the file does not hold (a file written by a program, never opened in Excel), or an
        // error in place of a figure: shown as unread, never dropped, so the reader never offers nil for it.
        if (t === 'e' || (/<f\b/.test(body) && (v === undefined || (t !== 'str' && v.trim() === '')))) {
          if (++count > READ_SHEET.maxCells) throw tooMany();
          cells.push({ r: pos?.r ?? row, c: col, v: '', unread: true, ...(t === 'e' ? { error: text(v ?? '#N/A') } : {}) });
          continue;
        }
        let value: number | string | undefined;
        if (t === 's') value = v !== undefined ? strings[Number(v)] : undefined;
        else if (t === 'inlineStr') value = words(/<is>([\s\S]*?)<\/is>/.exec(body)?.[1] ?? '');
        else if (t === 'str' || t === 'd') value = v !== undefined ? text(v) : undefined;
        else if (t === 'n' && v !== undefined && v.trim() !== '' && Number.isFinite(Number(v))) value = Number(v);
        if (value === undefined || value === '') continue;
        if (++count > READ_SHEET.maxCells) throw tooMany();
        if (typeof value === 'string') { cells.push({ r: pos?.r ?? row, c: col, v: value }); continue; }
        const seen = look.date || look.pct ? { v: value } : shown(value, look);
        cells.push({ r: pos?.r ?? row, c: col, ...seen, ...(look.date ? { date: true } : {}), ...(look.frac !== undefined ? { frac: look.frac } : {}), ...(look.pct ? { pct: true } : {}) });
      }
    }
    for (const mm of xml.matchAll(/<mergeCell\b[^>]*ref="([A-Z]+\d+):([A-Z]+\d+)"/g)) {
      const a = refOf(mm[1]), b = refOf(mm[2]);
      if (!a || !b) continue;
      if (merges.length >= READ_SHEET.maxCells) throw tooMany();
      merges.push({ r0: Math.min(a.r, b.r), c0: Math.min(a.c, b.c), r1: Math.max(a.r, b.r), c1: Math.max(a.c, b.c) });
    }
    sheets.push({ name, cells, ...(merges.length ? { merges } : {}) });
  }
  if (hidden.length) notes.push(`Hidden sheet${hidden.length > 1 ? 's' : ''} left out: ${hidden.map((h) => `‘${h}’`).join(', ')}. Unhide ${hidden.length > 1 ? 'them' : 'it'} in Excel to read ${hidden.length > 1 ? 'them' : 'it'} too.`);
  return { sheets, notes };
}

/**
 * A .csv's rows: fields split by its commas, quotes kept together; by tabs or semicolons instead when one of them is on at
 * least half the lines of the first twenty that hold any of the three. Counting is no guide: "Sales;12,34,567.00;11,00,000.00"
 * has more commas than semicolons; and a title line holds none ("Share capital\t20,00,000" under it is read by its tab).
 */
function readCsv(s: string, name: string): Book {
  const lines = s.split(/\r?\n/, 20).map((l) => l.replace(/"[^"]*"/g, '')).filter((l) => /[\t;,]/.test(l));
  const sep = ['\t', ';'].find((d) => lines.length > 0 && lines.filter((l) => l.includes(d)).length * 2 >= lines.length) ?? ',';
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

/** Whether an old-container file holds an encrypted Office package: the name EncryptedPackage, as UTF-16, in its directory. */
function locked(bytes: Uint8Array): boolean {
  const word = [...'EncryptedPackage'].flatMap((ch) => [ch.charCodeAt(0), 0]);
  outer: for (let i = bytes.indexOf(word[0]); i >= 0 && i <= bytes.length - word.length; i = bytes.indexOf(word[0], i + 1)) {
    for (let k = 1; k < word.length; k++) if (bytes[i + k] !== word[k]) continue outer;
    return true;
  }
  return false;
}

/** The cells of a workbook (.xlsx, .xlsm) or a .csv, by its name and bytes. */
export async function bookOf(name: string, bytes: Uint8Array): Promise<Book> {
  if (bytes.length > READ_SHEET.maxBytes) throw new BookError(`This file is ${(bytes.length / 1e6).toFixed(1)} MB, more than the ${READ_SHEET.maxBytes / 1e6} MB read here: keep only the statements' sheets and save it again.`);
  const lower = name.toLowerCase(), head = [...bytes.subarray(0, 4)], ole = head.join() === '208,207,17,224', zip = head[0] === 0x50 && head[1] === 0x4b;
  // An Office file locked with a password is kept in the old container, whatever its name: its parts name EncryptedPackage.
  if (ole && locked(bytes)) throw new BookError('This workbook is locked with a password. Open it in Excel, take the password off (File, Info, Protect Workbook, Encrypt with Password, and clear it), save it as .xlsx and choose it here.');
  if (ole || (lower.endsWith('.xls') && !zip)) throw new BookError('This is an older Excel file (.xls). Open it in Excel, save it as .xlsx (Excel Workbook) and choose that file here.');
  if (lower.endsWith('.ods') || lower.endsWith('.numbers')) throw new BookError('Save this file as .xlsx (Excel Workbook) and choose that file here.');
  if (lower.endsWith('.csv') || lower.endsWith('.txt')) return readCsv(new TextDecoder().decode(bytes).replace(/^﻿/, ''), name);
  if (!zip) throw new BookError('This file is not a workbook: choose the statements saved as .xlsx or .csv.');
  try {
    return await readXlsx(bytes);
  } catch (e) {
    if (e instanceof ZipTooBig) throw new BookError(`This file unpacks to more than ${READ_SHEET.maxUnpacked / 1e6} MB in one part or ${READ_SHEET.maxUnpackedAll / 1e6} MB in all, far more than a statement's sheets: keep only the statements' sheets and save it again.`);
    throw e;
  }
}
