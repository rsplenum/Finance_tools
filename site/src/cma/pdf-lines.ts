/**
 * A text PDF into numbered lines (U1, D-UX-48), on the phone (an Excel workbook: xlsx-lines.ts): pdf.js reads the text pieces and engine/read.ts groups them
 * into lines. Only these lines leave the phone; the PDF itself never does. tests/read.test.ts runs the same code in node.
 */
import { READ, linesOfPage, looksScanned, type Line } from '../../../engine/read';
import { kindOf, linesOfXlsx } from './xlsx-lines';

/** A file's numbered lines; for a workbook, its sheets' names, sheet n being page n. */
export interface Book { lines: Line[]; sheets?: string[] }

interface Piece { str?: string; transform?: number[]; width?: number }
export interface PdfDoc { numPages: number; getPage(n: number): Promise<{ getTextContent(): Promise<{ items: unknown[] }> }> }

export async function linesOfPdf(doc: PdfDoc): Promise<Line[]> {
  const out: Line[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const { items } = await (await doc.getPage(p)).getTextContent();
    out.push(...linesOfPage(p, (items as Piece[]).flatMap((i) => (typeof i.str === 'string' && i.transform ? [{ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width ?? 0 }] : []))));
  }
  return out;
}

/** The file's lines (a PDF's pages, or an Excel workbook's sheets, CMA4), or what to tell the borrower when it cannot be
 * read: neither, scanned, empty or too long. */
export async function linesOfFile(file: File): Promise<Book | string> {
  const bytes = new Uint8Array(await file.arrayBuffer()), kind = kindOf(bytes);
  let book: Book;
  if (kind === 'office') return 'This is an older Excel file (.xls) or one with a password: save it as an Excel workbook (.xlsx) without one, or type the figures.';
  if (kind === 'zip') {
    try { book = await linesOfXlsx(bytes); }
    catch { return 'This file could not be opened as an Excel workbook: type the figures, or upload the PDF your CA sends.'; }
    if (!book.lines.length) return 'This workbook holds no figures: type them, or upload the PDF your CA sends.';
  } else {
    const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    try { book = { lines: await linesOfPdf(await pdfjs.getDocument({ data: bytes }).promise) }; }
    catch { return 'This file could not be opened as a PDF: type the figures, or upload the PDF your CA sends.'; }
    if (looksScanned(book.lines)) return 'This looks scanned: type the figures, or upload the text PDF your CA sends.';
  }
  const { lines } = book;
  if (lines.length > READ.maxLines || lines.reduce((s, l) => s + l.text.length, 0) > READ.maxChars) return `This ${kind === 'zip' ? 'workbook' : 'PDF'} is too long to read: upload the audited statements alone, or type the figures.`;
  return book;
}
