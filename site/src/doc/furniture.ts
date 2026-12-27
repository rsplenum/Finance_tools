/**
 * What every page of a paper carries round its body: the running header, the mark, the footer and the page number, and
 * the contents' lines. One place for the PDF (pdf.ts) and the on-screen report (sheets.ts), so the two read the same
 * (UX-100). Pure: words and measures, nothing drawn.
 */
import type { Doc, Part } from './doc';
import { textWidth, wrap } from './face';
import { ADDRESS_SIZE, LOGO_GAP, logoBox, rgbOf } from './firm';
import { LEFT, WIDTH, numbered, type Layout, type lay } from './layout';

export function furnitureOf(doc: Doc, L: Layout) {
  const n = L.pages.length, foot = wrap(doc.footer, 'R', 10, WIDTH - textWidth(`Page ${n} of ${n}`, 'R', 10) - 4 * 72 / 25.4).slice(0, 2);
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
  return { n, foot, firm, rgb, logo, textX, headOf, head: wrap(doc.header, 'R', hs, room)[0] ?? '' };
}

/** The contents' lines as the paper prints them: each section's number, its words and the page it starts on. An
 *  annexure keeps its word in a plain list ("Annexure E · Term loan repayment schedule"), its letter not set apart. */
export function contentsOf({ L, sections, starts }: Pick<ReturnType<typeof lay>, 'L' | 'sections' | 'starts'>) {
  return sections.map((part) => {
    const said = part.section as string, annexure = /^Annexure /.test(said), [no, words] = annexure && !L.contents?.cover ? ['', said] : numbered(said);
    return { part, said, annexure, no, words, page: (starts.get(part) ?? 0) + 1 };
  });
}
