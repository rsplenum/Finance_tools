/**
 * An Excel copy of the audited statements (.xlsx) into numbered lines (CMA4, step 5), on the phone, as pdf-lines.ts does
 * for a PDF: each sheet is a page and each row a line, its cells left to right. From there the reading is the PDF's
 * (Read.tsx): only these lines leave the phone, the AI points to where each head is, engine/read.ts copies the digits and
 * checks the printed totals, and nothing counts until the borrower ticks it. A cell's value is what Excel stored (a
 * formula's last result), never worked out here; a date is written as its day, month and year so the year ends read.
 * No library: the workbook is a zip (stored or deflated, opened with the browser's own DecompressionStream) of XML.
 */
import type { Line } from '../../../engine/read';

export interface Book { lines: Line[]; sheets: string[] }

const u16 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const u32 = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)) + b[i + 3] * 0x1000000;
const text = (b: Uint8Array) => new TextDecoder().decode(b);

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** The zip's files by name, each read when asked, from its central directory. */
export function unzip(b: Uint8Array): Map<string, () => Promise<Uint8Array>> {
  let end = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 0xffff); i--) if (u32(b, i) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error('not a zip');
  const files = new Map<string, () => Promise<Uint8Array>>();
  let p = u32(b, end + 16);
  for (let k = u16(b, end + 10); k > 0; k--) {
    if (u32(b, p) !== 0x02014b50) throw new Error('not a zip');
    const method = u16(b, p + 10), size = u32(b, p + 20), nameLen = u16(b, p + 28), local = u32(b, p + 42);
    const name = text(b.subarray(p + 46, p + 46 + nameLen));
    const start = local + 30 + u16(b, local + 26) + u16(b, local + 28), raw = b.subarray(start, start + size);
    files.set(name, () => (method === 0 ? Promise.resolve(raw) : method === 8 ? inflate(raw) : Promise.reject(new Error('not a zip'))));
    p += 46 + nameLen + u16(b, p + 30) + u16(b, p + 32);
  }
  return files;
}

const unescape = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) =>
  e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
    : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[e.toLowerCase()]);
const attrs = (s: string) => Object.fromEntries([...s.matchAll(/([\w:]+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1], unescape(m[2])]));
/** The text of every <t> inside, leaving out the phonetic runs. */
const runs = (xml: string) => [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((m) => unescape(m[1])).join('');

/** Excel's own date formats (by number), and a format of the workbook's own that writes a day, month or year. */
const DATE_IDS = new Set([14, 15, 16, 17, 22, 27, 28, 29, 30, 31, 34, 35, 36, 50, 51, 52, 53, 54, 57, 58]);
const isDateCode = (code: string) => /[dmy]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''));
const two = (n: number) => String(n).padStart(2, '0');
function dayOf(serial: number, from1904: boolean) {
  const d = new Date(Date.UTC(from1904 ? 1904 : 1899, from1904 ? 0 : 11, from1904 ? 1 : 30) + Math.floor(serial) * 86400000);
  return `${two(d.getUTCDate())}-${two(d.getUTCMonth() + 1)}-${d.getUTCFullYear()}`;
}
/** A stored number as written: to four places at most, so a formula's 0.30000000000000004 reads 0.3. */
const numberText = (v: number) => String(Number(v.toFixed(4)));

/** A column's letters (A, B, …, AA) as a number from 1. */
const column = (ref: string) => [...(ref.match(/^[A-Z]+/)?.[0] ?? '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);

/** The workbook's sheets, in its order, each row with any value as a line. Throws when it is not an Excel workbook. */
export async function linesOfXlsx(bytes: Uint8Array): Promise<Book> {
  const files = unzip(bytes);
  const read = async (name: string) => { const f = files.get(name); return f ? text(await f()) : undefined; };
  const book = await read('xl/workbook.xml');
  if (!book) throw new Error('not a workbook');
  const from1904 = /<workbookPr\b[^>]*\bdate1904\s*=\s*"(1|true)"/.test(book);

  const targets = new Map([...((await read('xl/_rels/workbook.xml.rels')) ?? '').matchAll(/<Relationship\b([^>]*)\/?>/g)]
    .map((m) => attrs(m[1])).map((a) => [a.Id, a.Target?.startsWith('/') ? a.Target.slice(1) : `xl/${a.Target}`]));
  const shared = [...((await read('xl/sharedStrings.xml')) ?? '').matchAll(/<si\b[^>]*\/>|<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => runs(m[1] ?? ''));
  const styles = (await read('xl/styles.xml')) ?? '';
  const codes = new Map([...styles.matchAll(/<numFmt\b([^>]*)\/?>/g)].map((m) => attrs(m[1])).map((a) => [Number(a.numFmtId), a.formatCode ?? '']));
  const xfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1] ?? '';
  const isDate = [...xfs.matchAll(/<xf\b([^>]*?)\/?>/g)].map((m) => {
    const id = Number(attrs(m[1]).numFmtId ?? 0), code = codes.get(id);
    return code !== undefined ? isDateCode(code) : DATE_IDS.has(id);
  });

  const lines: Line[] = [], sheets: string[] = [];
  for (const m of book.matchAll(/<sheet\b([^>]*?)\/?>/g)) {
    const a = attrs(m[1]), id = Object.entries(a).find(([k]) => k === 'id' || k.endsWith(':id'))?.[1];
    const xml = id ? await read(targets.get(id) ?? '') : undefined;
    sheets.push(a.name ?? `Sheet ${sheets.length + 1}`);
    if (!xml) continue;
    const page = sheets.length;
    let r = 0;
    for (const row of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      r = Number(attrs(row[1]).r) || r + 1;
      const cells: [number, string][] = [];
      let c = 0;
      for (const cell of (row[2] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ca = attrs(cell[1]), body = cell[2] ?? '';
        c = (ca.r && column(ca.r)) || c + 1;
        const v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body)?.[1];
        const t = ca.t ?? 'n';
        const value = t === 's' ? (v === undefined ? '' : shared[Number(v)] ?? '')
          : t === 'inlineStr' ? runs(/<is\b[^>]*>([\s\S]*?)<\/is>/.exec(body)?.[1] ?? '')
          : t === 'str' ? unescape(v ?? '')
          : t === 'd' ? (v ? (([y, mo, d]) => `${d}-${mo}-${y}`)(v.slice(0, 10).split('-')) : '')
          : t === 'n' && v !== undefined && Number.isFinite(Number(v)) ? (isDate[Number(ca.s ?? 0)] ? dayOf(Number(v), from1904) : numberText(Number(v)))
          : ''; // a boolean, an error (#DIV/0!) or an empty cell holds no figure
        const said = value.replace(/\s+/g, ' ').trim();
        if (said) cells.push([c, said]);
      }
      if (cells.length) lines.push({ page, line: r, text: cells.sort((x, y) => x[0] - y[0]).map((x) => x[1]).join(' ') });
    }
  }
  return { lines, sheets };
}

/** What a file is from its first bytes: a PDF, a zip (an .xlsx), an older Office file (.xls, or a workbook with a password). */
export function kindOf(b: Uint8Array): 'pdf' | 'zip' | 'office' | undefined {
  const head = String.fromCharCode(...b.subarray(0, 8));
  return head.startsWith('%PDF') ? 'pdf' : head.startsWith('PK\x03\x04') ? 'zip' : head.startsWith('\xd0\xcf\x11\xe0') ? 'office' : undefined;
}
