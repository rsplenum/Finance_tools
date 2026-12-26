/**
 * The owners' own hand on the report's words (PR-29, PR-30): a paragraph of ours they rewrote, and chapters they add.
 *
 * A rewritten paragraph is kept as a template: every figure and name we put in it stays a place, not a number, so it keeps
 * up with the answers after the rewrite. It holds only while our own sentence reads the same but for those places. Once
 * the answers turn our sentence into another ("covered in every year" to "short in 2027-28"), theirs might no longer be
 * true, so ours prints again and the page offers theirs back. Pure: no figure is worked out here.
 */
import type { Block, Chapter, Span } from './report-compose';

/** A paragraph the owners rewrote: our sentence as it stood, and theirs, both with a place for each figure and name, and
 *  what stood in those places then, so their words can still be read once our sentence has changed. */
export interface TextEdit { was: string; now: string; had: string[] }
/** A chapter the owners add: its name and its words, both as typed. */
export interface OwnChapter { id: string; title: string; text: string }
export const OWN_MOST = 6, OWN_TITLE_MOST = 70, OWN_TEXT_MOST = 6000;

type Para = Extract<Block, { kind: 'para' }>;
const said = (x: Span): string => (x.t === 'br' ? '\n' : x.s);
export const wordsIn = (spans: Span[]): string => spans.map(said).join('');
const place = (i: number) => `⟦${i}⟧`;
const PLACE = /⟦(\d+)⟧/g;
/** The figures and names of a sentence: what stays live in a rewrite. */
const live = (spans: Span[]): string[] => spans.flatMap((x) => (x.t === 'fig' || x.t === 'typed' ? [x.s] : []));

/** Our sentence with a place for each figure and name in it. */
export function templateOf(spans: Span[]): string {
  let i = 0;
  return spans.map((x) => (x.t === 'fig' || x.t === 'typed' ? place(i++) : said(x))).join('');
}
/** Where a figure or name stands in a text as a whole word, from `at` on: "4" is not found in "14" or "4.5". */
function whole(text: string, s: string, at: number): number {
  for (let k = text.indexOf(s, at); s && k >= 0; k = text.indexOf(s, k + 1)) {
    const before = text[k - 1] ?? ' ', after = text.slice(k + s.length, k + s.length + 2);
    if (!/[\p{L}\p{N}]/u.test(before) && !(/[.,]/.test(before) && /\d/.test(text[k - 2] ?? '')) && !/^[\p{L}\p{N}]|^[.,]\d/u.test(after)) return k;
  }
  return -1;
}
/** The owners' text as a template: each figure and name of ours still in it goes back to its place. */
export function templateFrom(text: string, spans: Span[]): string {
  let out = text.replace(/[⟦⟧]/g, ''), at = 0;
  live(spans).forEach((s, i) => {
    const after = whole(out, s, at), k = after >= 0 ? after : whole(out, s, 0);
    if (k < 0) return;
    out = out.slice(0, k) + place(i) + out.slice(k + s.length);
    at = k + place(i).length;
  });
  return out.trim();
}
/** A template read with a sentence's figures and names as they are now; the rest is the owners' own words. */
export function filled(template: string, spans: Span[]): Span[] {
  const at = spans.filter((x) => x.t === 'fig' || x.t === 'typed'), out: Span[] = [];
  let from = 0;
  for (const m of template.matchAll(PLACE)) {
    if (m.index > from) out.push({ t: 'typed', s: template.slice(from, m.index) });
    const x = at[Number(m[1])];
    if (x) out.push(x);
    from = m.index + m[0].length;
  }
  if (from < template.length) out.push({ t: 'typed', s: template.slice(from) });
  return out;
}

/** The rewrite of a sentence of ours, to keep. */
export const editOf = (text: string, spans: Span[]): TextEdit => ({ was: templateOf(spans), now: templateFrom(text, spans), had: live(spans) });
/** A rewrite read as it stood when it was written. */
export const readThen = (e: TextEdit): string => e.now.replace(PLACE, (_, i) => e.had[Number(i)] ?? '');

/** A paragraph's name in its chapter: its piece, and which of that piece's paragraphs it is. */
export function keysOf(ch: Chapter): Map<Block, string> {
  const seen = new Map<string, number>(), out = new Map<Block, string>();
  for (const b of ch.blocks) {
    if (b.kind !== 'para') continue;
    const id = b.piece.split('@')[0], n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    out.set(b, `${ch.id}/${id}/${n}`);
  }
  return out;
}
/** Whether a rewrite still stands on our sentence as it reads now. */
export const holds = (e: TextEdit | undefined, spans: Span[]): e is TextEdit => !!e && e.was === templateOf(spans);

/** The chapters with the owners' paragraphs in place of ours; one they emptied stays out, a blank line makes two. */
export function withEdits(chapters: Chapter[], edits: Record<string, TextEdit> | undefined): Chapter[] {
  if (!edits || !Object.keys(edits).length) return chapters;
  return chapters.map((ch) => {
    const keys = keysOf(ch);
    let any = false;
    const blocks = ch.blocks.flatMap((b): Block[] => {
      const key = keys.get(b), e = key ? edits[key] : undefined;
      if (b.kind !== 'para' || !holds(e, b.spans)) return [b];
      any = true;
      const { title, head, kick, ...rest } = b as Para;
      return e.now.split(/\n\s*\n|\n/).map((t) => t.trim()).filter(Boolean)
        .map((t, i): Block => ({ ...rest, ...(i ? {} : { ...(kick ? { kick } : {}), ...(title ? { title } : {}), ...(head ? { head } : {}) }), spans: filled(t, b.spans), mine: true }));
    });
    return any ? { ...ch, blocks } : ch;
  });
}

const DASH = /^\s*[-*•–]\s+/;
/** A short line set straight above its paragraph or its list, ending like a name and not a sentence, is its heading. */
const heads = (line: string, next?: string) => !!next?.trim() && !DASH.test(line) && line.trim().length <= 60 && !/[.,;:!?]$/.test(line.trim());
/** An added chapter's words as the report's own blocks: paragraphs, headings over them, and lists. */
export function ownBlocks(text: string): Block[] {
  const mark = { rule: 'own', piece: 'own@1' }, typed = (s: string): Span[] => [{ t: 'typed', s: s.trim().replace(/\s+/g, ' ') }], out: Block[] = [];
  for (const part of text.replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = part.split('\n').filter((x) => x.trim());
    let title: Span[] | undefined;
    if (lines.length > 1 && heads(lines[0], lines[1])) title = typed(lines.shift() as string);
    let items: string[] = [];
    const list = () => { if (items.length) out.push({ ...mark, kind: 'list', ...(title ? { title } : {}), items: items.map((x) => ({ spans: typed(x) })) }); if (items.length) title = undefined; items = []; };
    for (const line of lines) {
      if (DASH.test(line)) { items.push(line.replace(DASH, '')); continue; }
      list();
      out.push({ ...mark, kind: 'para', ...(title ? { title } : {}), spans: typed(line) });
      title = undefined;
    }
    list();
  }
  return out;
}
/** The added chapters that print: named, and with something in them. */
export const ownPrinted = (own: OwnChapter[] | undefined): OwnChapter[] => (own ?? []).filter((o) => o.title.trim() && o.text.trim()).slice(0, OWN_MOST);
