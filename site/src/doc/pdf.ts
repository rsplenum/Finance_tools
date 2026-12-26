/**
 * The PDF file of a document laid out in layout.ts: A4 pages in IBM Plex Sans, with IBM Plex Serif for the headings,
 * embedded (cut to the letters a document prints, so "₹" prints as itself in every reader), on a warm off-white page with a
 * navy spine, a running header naming the chapter (PDF-REDESIGN), with bookmarks for its parts, links from the contents to them, and
 * its title shown in the reader's title bar. Pure: bytes in memory, no DOM. Loaded only at the download (download.ts).
 */
import { once, partTitle, PREVIEW_END, type Doc, type Part } from './doc';
import { CHARS, GLYPHS, METRICS, ADVANCES } from './face-metrics';
import { FACE_FILES } from './face-bytes';
import { SERIF_ADVANCES, SERIF_CHARS, SERIF_GLYPHS, SERIF_METRICS } from './serif-metrics';
import { SERIF_FILE } from './serif-bytes';
import { textWidth, wrap } from './face';
import { CONTENTS_NO, CONTENTS_PAGE, FOOT_SIZE, FOOT_Y, Layout, fenceOf, lay, LEFT, MUTED, NAVY, PAGE_H, PAGE_W, PAPER, SPINE, TEAL, TOP, TYPE, WIDTH, num, numbered } from './layout';
import { ADDRESS_SIZE, LOGO_GAP, LOGO_H, logoBox, markBeside, nameSize, rgbOf } from './firm';

const utf16 = (t: string) => `<FEFF${[...t].map((ch) => {
  const c = ch.codePointAt(0) ?? 63;
  if (c < 0x10000) return c.toString(16).padStart(4, '0');
  const v = c - 0x10000;
  return (0xd800 + (v >> 10)).toString(16) + (0xdc00 + (v & 0x3ff)).toString(16);
}).join('').toUpperCase()}>`;
const pdfDate = (d: Date) => `D:${d.toISOString().replace(/[-:T]/g, '').slice(0, 14)}Z`;
const hex4 = (n: number) => n.toString(16).padStart(4, '0').toUpperCase();

/** What each glyph reads as when text is copied or searched: its first character (a CMap, a hundred lines a block). */
function toUnicode(chars: string, glyphs: number[]): string {
  const seen = new Map<number, string>();
  [...chars].forEach((ch, i) => { if (!seen.has(glyphs[i])) seen.set(glyphs[i], ch); });
  const pairs = [...seen].sort((a, b) => a[0] - b[0]).map(([g, ch]) => `<${hex4(g)}> <${hex4(ch.charCodeAt(0))}>`);
  const blocks: string[] = [];
  for (let i = 0; i < pairs.length; i += 100) blocks.push(`${Math.min(100, pairs.length - i)} beginbfchar\n${pairs.slice(i, i + 100).join('\n')}\nendbfchar`);
  return ['/CIDInit /ProcSet findresource begin', '12 dict begin', 'begincmap',
    '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def', '/CMapName /Adobe-Identity-UCS def', '/CMapType 2 def',
    '1 begincodespacerange', '<0000> <FFFF>', 'endcodespacerange', ...blocks, 'endcmap', 'CMapName currentdict /CMap defineresource pop', 'end', 'end'].join('\n');
}

/** The document as a PDF file. */
export function pdfOf(whole: Doc, made: Date): Uint8Array<ArrayBuffer> {
  // A free preview (UX-83.1): the whole paper is laid, so its pages, their numbers and the contents are the paid paper's
  // own; only the pages before the first part behind payment are written, then one page that says where the rest is.
  const doc = once(whole), { L, sections, starts } = lay(doc);
  // Where the first part behind payment begins. Nothing of it is written: a page it shares with the preview keeps only
  // what was drawn before it, and the pages after are left out of the file.
  const { behind, from, keep } = whole.preview ? fenceOf(doc, L) : { behind: [], from: undefined, keep: L.pages.length };
  const partial = !!from && from.op > 0 && L.tops.get(behind[0])?.page === from.page;
  if (from && from.op > 0) L.pages[from.page] = L.pages[from.page].slice(0, from.op);
  // The contents' lines: each section's number in teal, its words and the page it starts on; each line a link to its part.
  const links = new Map<number, { rect: number[]; page: number; y: number }[]>();
  if (L.contents) {
    const on = L.contents.page, at = new Layout([L.pages[on]]), { ys, size, xs } = L.contents, w = L.contents.w ?? WIDTH;
    sections.forEach((x, i) => {
      // An annexure keeps its word in the contents ("Annexure E · Term loan repayment schedule"), its letter not set apart.
      const page = String((starts.get(x) ?? 0) + 1), annexure = /^Annexure /.test(x.section as string), [no, words] = annexure && !L.contents?.cover ? ['', x.section as string] : numbered(x.section as string);
      const x0 = xs?.[i] ?? LEFT;
      // On a cover's foot (D-DOC-41): the number, the name on as many lines as it takes, the page at the column's edge.
      if (L.contents?.cover) {
        const target = L.tops.get(x), lines = wrap(words, 'R', size, w - CONTENTS_NO - CONTENTS_PAGE), lh = L.contents.lh ?? size * 1.3;
        if (no) at.text(x0, ys[i], no, 'S', size, TEAL);
        lines.forEach((line, k) => at.text(x0 + CONTENTS_NO, ys[i] - k * lh, line, 'R', size));
        at.right(x0 + w, ys[i], page, 'R', size, MUTED);
        if (target && target.page < keep) links.set(on, [...(links.get(on) ?? []), { rect: [x0, ys[i] - (lines.length - 1) * lh - size * 0.35, x0 + w, ys[i] + size * 0.95], ...target }]);
        return;
      }
      const gap = 9 * 72 / 25.4, room = w - gap - 30;
      // Never cut short: a long line is set smaller, down to 8 pt, before it would be cut.
      let fit = size;
      while (fit > 8 && textWidth(words, 'R', fit) > room) fit -= 0.25;
      if (no) at.text(x0, ys[i], no, 'S', size, TEAL);
      at.text(x0 + gap, ys[i], words, 'R', fit);
      at.right(x0 + w, ys[i], page, 'R', size, MUTED);
      const target = L.tops.get(x);
      if (target && target.page < keep) links.set(on, [...(links.get(on) ?? []), { rect: [x0, ys[i] - size * 0.35, x0 + w, ys[i] + size * 0.95], ...target }]);
    });
  }
  // What every page carries but a cover: the header (cut to one line before its mark), the footer and the page number. A
  // cover carries the mark alone, so a sample or a provisional paper says so on its first page too (HOME2).
  const n = L.pages.length, foot = wrap(doc.footer, 'R', 10, WIDTH - textWidth(`Page ${L.pages.length} of ${L.pages.length}`, 'R', 10) - 4 * 72 / 25.4).slice(0, 2);
  const firm = doc.firm, rgb = firm && rgbOf(firm.colour), logo = firm?.logo && logoBox(firm.logo);
  // With the firm's look (SUBS6, firm.ts), its band heads every page, the cover too: the logo, the name in its colour and
  // the address line under it, over a rule in its colour; the paper's own header and mark sit at the right of the band.
  const textX = LEFT + (logo ? logo.w + LOGO_GAP : 0), addrW = firm ? Math.max(textWidth(firm.address.trim(), 'R', ADDRESS_SIZE), 0) : 0;
  const hs = firm ? 8 : 10, room = firm ? WIDTH - (textX - LEFT) - addrW - 16 : WIDTH - (doc.mark ? textWidth(doc.mark, 'B', 10) + 20 : 0);
  // The running header: the paper's own, then the chapter at the page's top, "Continued" where it began on a page before
  // (PDF-REDESIGN §2); the chapter's words cut at a word to the line, never the paper's own.
  const chapterOf = (p: Part | undefined, cont: boolean) => {
    if (!p || p === doc.parts[0]) return '';
    const said = (p.section ?? p.name).replace(/^(Annex [A-Z]), continued\..*$/, '$1').replace(/^(\d+)\.\s+/, '$1 ');
    return cont ? `${said} · Continued` : said;
  };
  // The chapter by its number or letter alone ("Chapter 7", "Annexure E · Continued"), where its words do not fit.
  const shortOf = (p: Part | undefined, cont: boolean) => {
    if (!p || p === doc.parts[0]) return '';
    const sec = p.section ?? p.name, a = /^Annex(?:ure)? ([A-Z])\b/.exec(sec), n = /^(\d+)\./.exec(sec);
    const said = a ? `Annexure ${a[1]}` : n ? `Chapter ${n[1]}` : '';
    return said && cont ? `${said} · Continued` : said;
  };
  // Never a title cut short (Rahul, 22-12-2026): the whole of each, the chapter by its number where its words do not fit.
  const headOf = (i: number) => {
    const own = doc.header, h = L.heads[i], ch = chapterOf(h?.part, !!h?.cont), sh = shortOf(h?.part, !!h?.cont);
    for (const t of [ch && `${own} · ${ch}`, sh && `${own} · ${sh}`, own]) if (t && textWidth(t, 'R', hs) <= room) return t;
    return wrap(own, 'R', hs, room)[0] ?? '';
  };
  const head = wrap(doc.header, 'R', hs, room)[0] ?? '';
  const band = (at: Layout, bare: boolean, head: string) => {
    if (!firm || !rgb) return;
    const colour = `${rgb.map((x) => num(x)).join(' ')}`;
    if (logo) at.ops.push(`q ${num(logo.w)} 0 0 ${num(logo.h)} ${num(LEFT)} ${num(PAGE_H - 20 - LOGO_H + (LOGO_H - logo.h) / 2)} cm /Logo Do Q`);
    at.text(textX, PAGE_H - 30, firm.name.trim(), 'B', nameSize(firm, doc.mark), `${colour} rg`);
    if (firm.address.trim()) at.text(textX, PAGE_H - 42, firm.address.trim(), 'R', ADDRESS_SIZE, MUTED);
    // A name too long to share its line puts the mark on the line under, in the paper's header's place.
    const up = !doc.mark || markBeside(firm, doc.mark);
    if (doc.mark) at.right(LEFT + WIDTH, PAGE_H - (up ? 30 : 42), doc.mark, 'B', 8);
    if (!bare && up) at.right(LEFT + WIDTH, PAGE_H - 42, head, 'R', 8, MUTED);
    at.ops.push(`${colour} RG 0.8 w ${num(LEFT)} ${num(PAGE_H - 49)} m ${num(LEFT + WIDTH)} ${num(PAGE_H - 49)} l S`);
  };
  // A preview's last page: how many pages it showed, then each part behind payment with the page it starts on, set as
  // the contents are, and what a payment opens. No page number: it is no page of the paper.
  const shown = L.pages.slice(0, keep);
  if (keep < n) {
    const ops: string[] = [], at = new Layout([ops]), listed = behind.filter((p) => !sections.length || p.section);
    let y = TOP - 30;
    at.text(LEFT, y, PREVIEW_END.title, 'S', TYPE.chapter);
    y -= 12; at.rule(LEFT, LEFT + WIDTH, y, 0.8, 0.6); y -= 26;
    for (const line of [PREVIEW_END.shown(keep, n, partial), PREVIEW_END.rest((L.tops.get(behind[0])?.page ?? keep) + 1, n)].flatMap((t) => wrap(t, 'R', TYPE.body, WIDTH))) { at.text(LEFT, y, line, 'R', TYPE.body); y -= 16; }
    y -= 14;
    for (const p of listed) {
      const said = partTitle(p), [no, words] = sections.length && !/^Annexure /.test(said) ? numbered(said) : ['', said], x0 = LEFT + (sections.length ? CONTENTS_NO : 0);
      const lines = wrap(words, 'R', TYPE.body, WIDTH - (x0 - LEFT) - CONTENTS_PAGE);
      if (no) at.text(LEFT, y, no, 'S', TYPE.body, TEAL);
      lines.forEach((line, k) => at.text(x0, y - k * 15, line, 'R', TYPE.body));
      at.right(LEFT + WIDTH, y, String((L.tops.get(p)?.page ?? 0) + 1), 'R', TYPE.body, MUTED);
      y -= lines.length * 15 + 7;
    }
    y -= 14;
    for (const line of wrap(PREVIEW_END.opens, 'B', TYPE.body, WIDTH)) { at.text(LEFT, y, line, 'B', TYPE.body); y -= 16; }
    shown.push(ops);
  }
  shown.forEach((ops, i) => {
    const at = new Layout([ops]), last = i >= keep;
    // The page: warm off-white under everything, the navy spine down its left edge over everything.
    ops.unshift(`q ${PAPER} 0 0 ${num(PAGE_W)} ${num(PAGE_H)} re f Q`);
    ops.push(`q ${NAVY} 0 0 ${num(SPINE)} ${num(PAGE_H)} re f Q`);
    if (doc.watermark) at.watermark(doc.watermark);
    if (last) {
      if (firm) band(at, false, head); else { at.text(LEFT, PAGE_H - 32, head, 'R', 10, MUTED); if (doc.mark) at.right(LEFT + WIDTH, PAGE_H - 32, doc.mark, 'B', 10); }
      foot.forEach((line, k) => at.text(LEFT, FOOT_Y - k * 12, line, 'R', FOOT_SIZE, MUTED));
      return;
    }
    // PAPER3: the header and footer at 10 pt in the margins, no rule under or over them.
    if (L.bare.has(i)) {
      // Over a drawing, the band or the mark on the paper's own colour, so it reads whatever is drawn there.
      if (L.drawn && (firm || doc.mark)) { const w = firm ? PAGE_W : textWidth(doc.mark!, 'B', 10) + 16, h = firm ? 49 : 20; at.ops.push(`q ${PAPER} ${num(firm ? 0 : LEFT + WIDTH - w + 8)} ${num(firm ? PAGE_H - h : PAGE_H - 38)} ${num(w)} ${num(h)} re f Q`); }
      if (firm) band(at, true, head); else if (doc.mark) at.right(LEFT + WIDTH, PAGE_H - 32, doc.mark, 'B', 10);
      return;
    }
    if (firm) band(at, false, headOf(i));
    else {
      if (!i && L.kicker) at.text(LEFT, PAGE_H - 32, L.kicker.toUpperCase(), 'B', 8, MUTED, 8 * 0.08);
      else at.text(LEFT, PAGE_H - 32, headOf(i), 'R', 10, MUTED);
      if (doc.mark) at.right(LEFT + WIDTH, PAGE_H - 32, doc.mark, 'B', 10);
    }
    // UX-76.4b: the footer 4 pt lower and the body's foot 8 pt higher leave 18 pt clear over the footer's line.
    foot.forEach((line, k) => at.text(LEFT, FOOT_Y - k * 12, line, 'R', FOOT_SIZE, MUTED));
    at.right(LEFT + WIDTH, FOOT_Y, `Page ${i + 1} of ${n}`, 'R', FOOT_SIZE, MUTED);
  });

  // Objects by number; a number is taken before its object is written, so objects can point at each other.
  const objects: string[] = [];
  const take = () => objects.push('');
  const put = (k: number, body: string) => { objects[k - 1] = body; return k; };
  const catalog = take(), pages = take(), info = take(), outlines = take();
  const faces = [
    { tag: 'PLXSNR', m: METRICS.R, file: FACE_FILES.R, advances: ADVANCES.R, chars: CHARS, glyphs: GLYPHS },
    { tag: 'PLXSNB', m: METRICS.B, file: FACE_FILES.B, advances: ADVANCES.B, chars: CHARS, glyphs: GLYPHS },
    { tag: 'PLXSFS', m: SERIF_METRICS, file: SERIF_FILE, advances: SERIF_ADVANCES, chars: SERIF_CHARS, glyphs: SERIF_GLYPHS },
  ];
  const fonts = faces.map((face) => {
    const m = face.m, name = `/${face.tag}+${m.name}`, bytes = atob(face.file);
    const file = put(take(), `<< /Length ${bytes.length} /Length1 ${bytes.length} >>\nstream\n${bytes}\nendstream`);
    const descriptor = put(take(), `<< /Type /FontDescriptor /FontName ${name} /Flags 32 /FontBBox [${m.bbox.join(' ')}] /ItalicAngle 0 /Ascent ${m.ascent} /Descent ${m.descent} /CapHeight ${m.capHeight} /StemV ${m.stemV} /FontFile2 ${file} 0 R >>`);
    const cid = put(take(), `<< /Type /Font /Subtype /CIDFontType2 /BaseFont ${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /DW 1000 /W [0 [${face.advances.join(' ')}]] /CIDToGIDMap /Identity >>`);
    const cmap = toUnicode(face.chars, face.glyphs), unicode = put(take(), `<< /Length ${cmap.length} >>\nstream\n${cmap}\nendstream`);
    return put(take(), `<< /Type /Font /Subtype /Type0 /BaseFont ${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${unicode} 0 R >>`);
  });
  // The firm's logo, a JPEG as it is (firm.ts): one image every page draws.
  const image = firm?.logo && (() => { const l = firm.logo!, b = atob(l.jpeg);
    return put(take(), `<< /Type /XObject /Subtype /Image /Width ${l.w} /Height ${l.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.length} >>\nstream\n${b}\nendstream`); })();
  const pageNos = shown.map(() => take());
  // A link's or a bookmark's target: the part's page, scrolled to a little above its first line.
  const dest = (t: { page: number; y: number }) => `[${pageNos[t.page]} 0 R /XYZ 0 ${num(Math.min(PAGE_H, t.y + (t.y >= TOP ? 36 : 14)))} null]`;
  shown.forEach((ops, i) => {
    const content = ops.join('\n'), stream = put(take(), `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    const annots = (links.get(i) ?? []).map((l) => put(take(), `<< /Type /Annot /Subtype /Link /Rect [${l.rect.map(num).join(' ')}] /Border [0 0 0] /Dest ${dest(l)} >>`));
    put(pageNos[i], `<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fonts[0]} 0 R /F2 ${fonts[1]} 0 R /F3 ${fonts[2]} 0 R >>${image ? ` /XObject << /Logo ${image} 0 R >>` : ''}${doc.watermark ? ' /ExtGState << /WM << /Type /ExtGState /ca 0.28 >> >>' : ''} >> /Contents ${stream} 0 R${annots.length ? ` /Annots [${annots.map((a) => `${a} 0 R`).join(' ')}]` : ''} >>`);
  });
  // Bookmarks: the first page's part (unless it is a section itself), then each section, in order.
  const marks: { title: string; page: number; y: number }[] = [];
  const first = doc.parts[0], firstTop = first && L.tops.get(first);
  if (first && firstTop && !first.section && sections.length) marks.push({ title: first.name, ...firstTop });
  for (const x of sections) { const t = L.tops.get(x); if (t && t.page < keep) marks.push({ title: x.section as string, ...t }); }
  const items = marks.map(() => take());
  marks.forEach((m, i) => put(items[i], `<< /Title ${utf16(m.title)} /Parent ${outlines} 0 R${i ? ` /Prev ${items[i - 1]} 0 R` : ''}${i < items.length - 1 ? ` /Next ${items[i + 1]} 0 R` : ''} /Dest ${dest(m)} >>`));
  put(outlines, items.length ? `<< /Type /Outlines /First ${items[0]} 0 R /Last ${items[items.length - 1]} 0 R /Count ${items.length} >>` : '<< /Type /Outlines /Count 0 >>');
  put(catalog, `<< /Type /Catalog /Pages ${pages} 0 R /Outlines ${outlines} 0 R${items.length ? ' /PageMode /UseOutlines' : ''} /ViewerPreferences << /DisplayDocTitle true >> /Lang (en-IN) >>`);
  put(pages, `<< /Type /Pages /Kids [${pageNos.map((k) => `${k} 0 R`).join(' ')}] /Count ${shown.length} >>`);
  put(info, `<< /Title ${utf16(doc.title)}${doc.author ? ` /Author ${utf16(doc.author)}` : ''} /Creator ${utf16(doc.creator)} /Producer ${utf16(doc.creator)} /CreationDate (${pdfDate(made)}) >>`);

  // Every character above is below 256 (the font files are bytes as characters), so a character is a byte and the
  // offsets count characters.
  let out = '%PDF-1.7\n%âãÏÓ\n';
  const offsets = objects.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // A plain loop: Uint8Array.from with a mapper called a function per byte, 30 ms of the PDF's 70 on a laptop and about
  // 200 ms of the report's tap on a slow phone (Q1, 29-11-2026).
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i);
  return bytes;
}
