/**
 * The write-up's canvas, its pure part (PR-29, PR-30): which chapters of words it holds, in the report's order; which of
 * the owners' facts each block is made of, so a tap on the block opens those; and what a rewritten paragraph reads as.
 */
import type { Block, Chapter } from '../../../engine/report-compose';
import { filled, holds, keysOf, readThen, wordsIn, type TextEdit } from '../../../engine/report-own';
import { CHAPTER_TITLES } from '../doc/headings';
import { asksOf, chapterTitle, getAt, isRead, type Ask, type ReadId } from './read';
import type { StoryText } from './model';

/** The chapters the canvas holds. Those made of tables alone (the assumptions, the documents, the annexes) stay with the report's own pages. */
export const CANVAS = ['people', 'what', 'buyers', 'unit', 'timeline', 'cost', 'sales', 'repay', 'cases', 'risks', 'close'] as const;
/** Pieces that say how the report was made or what the owners sign: they print as they are, and are read on the paper. */
const FIXED = new Set(['fact.privacy', 'is-and-is-not', 'declaration']);
/** A sentence that is one of the owners' facts, whole: the tap changes the fact itself. */
export const FACT_OF: Record<string, string> = { 'why.this': 'why.this', 'why.here': 'why.here', 'why.now': 'why.now', 'market.reading': 'market' };
/** The facts a list or a picture is made of. */
const FACTS: Record<string, (path: string) => boolean> = {
  'fact.promoter': (p) => p === 'promoters', 'table.enterprise': (p) => p === 'enterprise',
  'picture.buyers-by-firmness': (p) => p === 'buyers', 'picture.price-ladder': (p) => p === 'sellers',
  'picture.process': (p) => p === 'steps' || p.startsWith('slowest.'), 'table.operating': (p) => p === 'ops', 'table.site': (p) => p === 'site',
  'table.inputs-people': (p) => p === 'inputs' || p === 'people', 'picture.timeline': (p) => p === 'timetable',
  'table.cases': (p) => /^(cases|respond)\./.test(p), 'table.risks': (p) => p === 'risks',
  'table.open': (p) => p === 'open', 'table.papers': (p) => p === 'papers',
};
export const pieceOf = (b: Block) => b.piece.split('@')[0];

export type Item =
  /** A paragraph: ours or their rewrite of it, by its key; or one of their own facts, by its path. */
  | { kind: 'para'; key: string; block: Extract<Block, { kind: 'para' }>; path?: string }
  /** Blocks made of the same facts, one after the other: a tap opens those facts in their place. */
  | { kind: 'facts'; key: string; blocks: Block[]; asks: Ask[] };
export interface CanvasChapter { id: string; title: string; no: string; items: Item[]; /** The facts no block here shows. */ add: Ask[]; own?: boolean }

const given = (st: StoryText | undefined, a: Ask) => { const v = getAt(st, a.path); return typeof v === 'string' ? !!v.trim() : Array.isArray(v) && v.length > 0; };

/** The inputs and the people share a piece: told apart by whose first row it is. */
function asksFor(b: Block, asks: Ask[], st: StoryText | undefined): Ask[] {
  const of = FACTS[pieceOf(b)], hit = of ? asks.filter((a) => of(a.path)) : [];
  if (pieceOf(b) !== 'table.inputs-people' || b.kind !== 'facts') return hit;
  const first = wordsIn(b.rows[0]?.[0] ?? []), mine = ((getAt(st, 'inputs') ?? []) as string[][]).some((r) => r?.[0]?.replace(/\s+/g, ' ').trim() === first);
  return hit.filter((a) => (a.path === 'inputs') === mine);
}

export function canvasOf(chapters: Chapter[], printed: (ch: { id: string }) => boolean, st: StoryText | undefined, cases: { id: string; label: string }[], doing: boolean): CanvasChapter[] {
  const by = new Map(chapters.map((ch) => [ch.id, ch])), out: CanvasChapter[] = [];
  for (const id of CANVAS) {
    if (!printed({ id })) continue;
    const ch = by.get(id), a = isRead(id) ? asksOf(id as ReadId, cases, doing) : { here: [], more: [] }, asks = [...a.here, ...a.more], items: Item[] = [], shown = new Set<string>();
    const keys = ch ? keysOf(ch) : new Map<Block, string>();
    for (const b of ch?.blocks ?? []) {
      const piece = pieceOf(b);
      if (FIXED.has(piece)) continue;
      if (b.kind === 'para') { items.push({ kind: 'para', key: keys.get(b) as string, block: b, ...(FACT_OF[piece] ? { path: FACT_OF[piece] } : {}) }); if (FACT_OF[piece]) shown.add(FACT_OF[piece]); continue; }
      const mine = asksFor(b, asks, st);
      if (!mine.length) continue; // The engine's own table or picture: on the report's pages, not here.
      const last = items.at(-1), key = `${id}/${mine[0].path}`;
      if (last?.kind === 'facts' && last.key === key) last.blocks.push(b); else items.push({ kind: 'facts', key, blocks: [b], asks: mine });
      for (const x of mine) if (given(st, x)) shown.add(x.path);
    }
    // The slowest step is one of the steps: asked with them, not before there are any.
    const add = asks.filter((x) => !shown.has(x.path) && !(x.path.startsWith('slowest.') && !given(st, x)));
    if (items.length || add.length) out.push({ id, title: ch ? chapterTitle(ch) : CHAPTER_TITLES[id] ?? id, no: ch?.no ?? '', items, add });
  }
  return out;
}

export interface Reading { text: string; mine: boolean; /** Emptied by the owners: it stays out of the report. */ out: boolean; /** What they wrote, when our sentence has changed since. */ lapsed?: string }
/** A paragraph as the canvas shows it: their words while our sentence still says the same thing, else ours, with theirs to hand. */
export function readingOf(b: Extract<Block, { kind: 'para' }>, e: TextEdit | undefined): Reading {
  if (holds(e, b.spans)) { const text = wordsIn(filled(e.now, b.spans)); return { text, mine: true, out: !text.trim() }; }
  return { text: wordsIn(b.spans).trim(), mine: false, out: false, ...(e ? { lapsed: readThen(e) } : {}) };
}
/** Sums, percentages and long numbers the owners typed themselves: nothing keeps those up to date. */
export function typedFigures(e: TextEdit): string[] {
  const hits = e.now.replace(/⟦\d+⟧/g, ' ').match(/₹\s?\d[\d,.]*(?:\s?(?:lakh|crore))?|\d[\d,.]*\s?(?:%|per cent|lakh|crore)|\d{1,3}(?:,\d{2,3})+/gi) ?? [];
  return [...new Set(hits.map((x) => x.trim().replace(/[.,]$/, '')))].filter((x) => !e.was.includes(x)).slice(0, 3);
}
