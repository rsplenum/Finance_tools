/**
 * A small PDF writer for the demo's reports: A4 pages of text, filled rectangles, lines and hatching, in IBM Plex Sans
 * (the site's document face, site/src/doc/face-*.ts, embedded as a CID font so ₹ prints). Pages are drawn top-down in
 * points; the writer flips them into PDF space.
 */
import { glyphs, textWidth } from '../../../doc/face';
import { ADVANCES, CHARS, GLYPHS, METRICS, type Font } from '../../../doc/face-metrics';
import { FACE_FILES } from '../../../doc/face-bytes';

export const PAGE_W = 595.28, PAGE_H = 841.89;
export type RGB = [number, number, number];
export const INK: RGB = [0.07, 0.07, 0.07], MUTED: RGB = [0.34, 0.34, 0.34], PEN: RGB = [0.11, 0.23, 0.72], RED: RGB = [0.71, 0.14, 0.09], LINE: RGB = [0.86, 0.87, 0.89], EDGE: RGB = [0.49, 0.53, 0.6];

const num = (n: number) => (Math.round(n * 100) / 100).toString();
const hex4 = (n: number) => n.toString(16).padStart(4, '0').toUpperCase();
const col = (c: RGB, op: 'rg' | 'RG') => `${c.map(num).join(' ')} ${op}`;

export class Page {
  ops: string[] = [];
  /** Text at (x, top-down y of its baseline). */
  text(t: string, x: number, y: number, o: { size?: number; bold?: boolean; color?: RGB; align?: 'left' | 'right' | 'center'; dotted?: boolean } = {}) {
    const size = o.size ?? 10, f: Font = o.bold ? 'B' : 'R', w = textWidth(t, f, size);
    const x0 = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
    this.ops.push(`BT /${f === 'R' ? 'F1' : 'F2'} ${num(size)} Tf ${col(o.color ?? INK, 'rg')} ${num(x0)} ${num(PAGE_H - y)} Td <${glyphs(t).map(hex4).join('')}> Tj ET`);
    // Typed figures: a dotted baseline under the ballpoint (rule 2 on paper).
    if (o.dotted) for (let d = x0; d < x0 + w; d += 3) this.rect(d, y + 2.2, 1, 0.8, o.color ?? PEN);
    return w;
  }
  rect(x: number, y: number, w: number, h: number, fill: RGB) { this.ops.push(`${col(fill, 'rg')} ${num(x)} ${num(PAGE_H - y - h)} ${num(w)} ${num(h)} re f`); }
  frame(x: number, y: number, w: number, h: number, stroke: RGB, width = 0.8, dash?: number[]) {
    this.ops.push(`${dash ? `[${dash.join(' ')}] 0 d ` : ''}${col(stroke, 'RG')} ${num(width)} w ${num(x)} ${num(PAGE_H - y - h)} ${num(w)} ${num(h)} re S${dash ? ' [] 0 d' : ''}`);
  }
  line(x1: number, y1: number, x2: number, y2: number, stroke: RGB, width = 0.6) { this.ops.push(`${col(stroke, 'RG')} ${num(width)} w ${num(x1)} ${num(PAGE_H - y1)} m ${num(x2)} ${num(PAGE_H - y2)} l S`); }
  /** Red hatching over a rectangle: the cash short. */
  hatch(x: number, y: number, w: number, h: number, c: RGB) {
    this.rect(x, y, w, h, [1, 0.93, 0.92]);
    this.ops.push(`q ${num(x)} ${num(PAGE_H - y - h)} ${num(w)} ${num(h)} re W n ${col(c, 'RG')} 1.2 w`);
    for (let d = -h; d < w; d += 4) this.ops.push(`${num(x + d)} ${num(PAGE_H - y - h)} m ${num(x + d + h)} ${num(PAGE_H - y)} l S`);
    this.ops.push('Q');
    this.frame(x, y, w, h, c, 0.8);
  }
}
export const width = (t: string, size: number, bold = false) => textWidth(t, bold ? 'B' : 'R', size);

function toUnicode(): string {
  const seen = new Map<number, string>();
  [...CHARS].forEach((ch, i) => { if (!seen.has(GLYPHS[i])) seen.set(GLYPHS[i], ch); });
  const pairs = [...seen].sort((a, b) => a[0] - b[0]).map(([g, ch]) => `<${hex4(g)}> <${hex4(ch.charCodeAt(0))}>`);
  const blocks: string[] = [];
  for (let i = 0; i < pairs.length; i += 100) blocks.push(`${Math.min(100, pairs.length - i)} beginbfchar\n${pairs.slice(i, i + 100).join('\n')}\nendbfchar`);
  return ['/CIDInit /ProcSet findresource begin', '12 dict begin', 'begincmap', '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def',
    '/CMapName /Adobe-Identity-UCS def', '/CMapType 2 def', '1 begincodespacerange', '<0000> <FFFF>', 'endcodespacerange', ...blocks, 'endcmap',
    'CMapName currentdict /CMap defineresource pop', 'end', 'end'].join('\n');
}
const utf16 = (t: string) => `<FEFF${[...t].map((c) => { const u = c.codePointAt(0) as number; return u > 0xffff ? hex4(0xd800 + ((u - 0x10000) >> 10)) + hex4(0xdc00 + ((u - 0x10000) & 0x3ff)) : hex4(u); }).join('')}>`;

/** The pages as a PDF file's bytes. */
export function pdfBytes(pages: Page[], title: string): Uint8Array<ArrayBuffer> {
  const objects: string[] = [];
  const take = () => objects.push('');
  const put = (k: number, body: string) => { objects[k - 1] = body; return k; };
  const catalog = take(), tree = take(), info = take();
  const fonts = (['R', 'B'] as Font[]).map((f) => {
    const m = METRICS[f], name = `/${f === 'R' ? 'PLXSNR' : 'PLXSNB'}+${m.name}`, bytes = atob(FACE_FILES[f]);
    const file = put(take(), `<< /Length ${bytes.length} /Length1 ${bytes.length} >>\nstream\n${bytes}\nendstream`);
    const descriptor = put(take(), `<< /Type /FontDescriptor /FontName ${name} /Flags 32 /FontBBox [${m.bbox.join(' ')}] /ItalicAngle 0 /Ascent ${m.ascent} /Descent ${m.descent} /CapHeight ${m.capHeight} /StemV ${m.stemV} /FontFile2 ${file} 0 R >>`);
    const cid = put(take(), `<< /Type /Font /Subtype /CIDFontType2 /BaseFont ${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /DW 1000 /W [0 [${ADVANCES[f].join(' ')}]] /CIDToGIDMap /Identity >>`);
    const cmap = toUnicode(), unicode = put(take(), `<< /Length ${cmap.length} >>\nstream\n${cmap}\nendstream`);
    return put(take(), `<< /Type /Font /Subtype /Type0 /BaseFont ${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${unicode} 0 R >>`);
  });
  const kids = pages.map((p) => {
    const content = p.ops.join('\n'), stream = put(take(), `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    return put(take(), `<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fonts[0]} 0 R /F2 ${fonts[1]} 0 R >> >> /Contents ${stream} 0 R >>`);
  });
  put(catalog, `<< /Type /Catalog /Pages ${tree} 0 R /ViewerPreferences << /DisplayDocTitle true >> /Lang (en-IN) >>`);
  put(tree, `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`);
  put(info, `<< /Title ${utf16(title)} /Creator (Arthaganit) /Producer (Arthaganit) >>`);
  let out = '%PDF-1.7\n%âãÏÓ\n';
  const offsets = objects.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i);
  return bytes;
}

/** Hands the bytes to the browser as a download. */
export function download(bytes: Uint8Array<ArrayBuffer>, name: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
