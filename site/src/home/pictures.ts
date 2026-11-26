/**
 * The sample papers' pages as pictures (HOME2): each sample's PDF, the very file a download writes, its pages drawn by
 * pdf.js when the site is built, so the home shows the A4 pages a lender reads, whole and to scale (a live sheet drawn
 * small set its charts at the page's own size and ran a long table on past the page). Nothing is worded or worked out
 * here. pages/samples/[pic].webp.ts serves them: /samples/<file>-first-<width>.webp and /samples/<file>-inside-<width>.webp.
 */
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import { createCanvas } from '@napi-rs/canvas';

/** The widths drawn: a phone's two papers side by side, and a desktop's at twice its pixels. */
export const WIDTHS = [480, 960] as const;
export type Which = 'first' | 'inside';
/** An A4 page's height for a width (595 by 842 points). */
export const a4 = (width: number) => Math.round((width * 842) / 595);

export const picHref = (file: string, which: Which, width: number) => `/samples/${file}-${which}-${width}.webp`;
export const picSet = (file: string, which: Which) => WIDTHS.map((w) => `${picHref(file, which, w)} ${w}w`).join(', ');

/**
 * The page (from 1) that holds `heading` as a heading, not as a line of the contents (followed there by its dot leader);
 * the build stops if none does, so a caption never names a page that moved.
 */
export async function pageWith(pdf: PDFDocumentProxy, heading: string): Promise<number> {
  for (let n = 1; n <= pdf.numPages; n++) {
    const text = (await (await pdf.getPage(n)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' ').replace(/\s+/g, ' ');
    for (let at = text.indexOf(heading); at >= 0; at = text.indexOf(heading, at + 1))
      if (!/^ ?(\. ?){3}/.test(text.slice(at + heading.length))) return n;
  }
  throw new Error(`No page of the sample holds "${heading}".`);
}

/** One page of the PDF as a WebP picture `width` pixels wide. */
export async function picture(bytes: Uint8Array, at: { page: number } | { heading: string }, width: number): Promise<Uint8Array<ArrayBuffer>> {
  const task = getDocument({ data: bytes.slice(), verbosity: 0 }), pdf = await task.promise;
  try {
    const page = await pdf.getPage('page' in at ? at.page : await pageWith(pdf, at.heading));
    const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
    const canvas = createCanvas(width, a4(width));
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas: canvas as unknown as HTMLCanvasElement, canvasContext: context as unknown as CanvasRenderingContext2D, viewport }).promise;
    return new Uint8Array(await canvas.encode('webp', 82));
  } finally {
    await task.destroy();
  }
}
