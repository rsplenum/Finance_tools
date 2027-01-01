/**
 * Pages for the downloaded documents (doc.ts): A4, laid out once for the PDF (pdf.ts), whose page numbers the Word copy's
 * contents also shows. Text in the embedded face (face.ts), rules, shaded boxes and strips, facts two to a line, a chart
 * of bars, and tables whose rows continue on the next page with their header, and whose columns split into further
 * tables when there are too many for the width. Pure: drawing operators in memory, no DOM.
 */
import { bound, freeParts, once, wordsOnArt, shortOnTiles, type Block, type Chart, type Cover, type Doc, type Drawing, type Limits, type Part, type Row, type Table, type Test, type TierDrawing, signed, tierScale, tightInKey, noteOf } from './doc';
import { glyphs, pt, textWidth, wrap, type Font, atTableFloor, TABLE_FLOOR as FINE } from './face';
import { ASCENT, coverPlan, type Cmd, type Ink, type Item, type WordInk } from './cover-art';
import { glanceMarks, glanceRoom, type Tone } from './glance';
import type { Art, Frag, TableSlice, TextMark } from './frag';
import { inkOf, marksSegs, textAt, type PlanFloor, type Seg } from './plan-sheet';


// ---- Pages ----

export const num = (x: number) => String(Math.round(x * 100) / 100);
/** Millimetres in points: the pre-design's measures (design/papers/render.ts, PAPER3) are in millimetres. */
const MM = 72 / 25.4;
/** A4, its margins 18 mm at the sides (a measure of 174 mm), room above for the running header or the firm's band. */
export const PAGE_W = 595.28, PAGE_H = 841.89, LEFT = 18 * MM, WIDTH = PAGE_W - 2 * LEFT, TOP = PAGE_H - 58, BOTTOM = 58;
/** The footer's baseline and type size. UX-76.4b: nothing of a page's body stands within 18 pt of the footer's line, so
 *  the lowest a block may reach, `BOTTOM`, is the footer's top and 18 pt more. */
export const FOOT_Y = 30, FOOT_SIZE = 10, FOOT_CLEAR = 18;
/** Where a page without a firm's band starts: 17 mm down, as the pre-design's pages (PAPER3). */
export const TOP_BARE = PAGE_H - 17 * MM;
/**
 * The papers' type and ink (PAPER3, after the pre-design Rahul approved, 14-12-2026; PDF-REDESIGN, 22-12-2026): IBM Plex
 * Sans for the words and the tables, IBM Plex Serif for the cover's title, the chapters and the headings, nothing under
 * 10 pt; slate navy for the words and figures on a warm off-white page with a navy spine at its left edge, steel blue for
 * labels and rules, terracotta only for what falls short or is still needed. No band, bar or rule runs across the page:
 * each block as wide as it holds.
 */
export const TYPE = { label: 10, body: 11, key: 15, title: 24, chapter: 18, cover: 28 } as const;
export const rgb = (h: string) => [1, 3, 5].map((k) => num(parseInt(h.slice(k, k + 2), 16) / 255)).join(' ');
export const INK = `${rgb('#203c50')} rg`, MUTED = `${rgb('#6f8798')} rg`, SHORT = `${rgb('#a86b50')} rg`;
/** The chapters' numbers and the benchmark's tick: steel blue, as the labels (once teal). */
export const TEAL = MUTED;
const GREEN = INK, AMBER = rgb('#a86b50'), RULE = rgb('#c5d0d8'), FAINT = rgb('#e3e8ec'), INK_RGB = rgb('#203c50'), STEEL = rgb('#6f8798');
export const SHADE = `${rgb('#eef2f5')} rg`, NAVY = `${rgb('#203c50')} rg`, NAVY_LINE = `${rgb('#203c50')} RG`;
/** The page: warm off-white, and the navy spine down its left edge, 1.2 mm wide (pdf.ts draws both on every page). */
export const PAPER = `${rgb('#fffefa')} rg`, SPINE = 1.2 * 72 / 25.4;
/** Text as the face's glyph numbers, two bytes each (Identity-H). */
const hex = (t: string, font: Font = 'R') => glyphs(t, font).map((g) => g.toString(16).padStart(4, '0')).join('');
const FACE: Record<Font, string> = { R: '/F1', B: '/F2', S: '/F3' };

export class Layout {
  pages: string[][] = [];
  /** Where this paper's pages start: under the firm's band, or higher without one. */
  top = TOP;
  y = TOP;
  /** The lowest ink drawn on this page (a descender, a rule): a heading keeps its 5 mm from it, the gaps before it overlapping as the pre-design's margins do (PAPER3). */
  low = TOP;
  /** The column a block draws in: the measure, or its place in a row of narrow blocks. */
  x = LEFT;
  w = WIDTH;
  /** Drawing inside a row of narrow blocks (key figures two to a line there). */
  inRow = false;
  /** Drawn again for a phone's column (`laidAt`): what is wider than it folds, and never runs past it. No paper sets this. */
  phone = false;
  /** The next title is the document's own (24 pt). */
  lead = false;
  /** Pages without the running header and footer (a cover). */
  bare = new Set<number>();
  /** Where the contents' lines go, drawn once every part's page is known: their baselines, left edge and width. */
  contents?: { page: number; ys: number[]; size: number; xs?: number[]; w?: number;
    /** On the cover's foot: every line's number set apart (an annexure's letter too), a long name on a second line `lh` under. */
    cover?: boolean; lh?: number };
  /** Each part's top: its page and the height its first line starts at (a bookmark's and a contents link's target). */
  tops = new Map<Part, { page: number; y: number }>();
  /** Where each part's drawing begins: the page it was on when its turn came and how much was drawn on that page by
   *  then. Everything drawn after is that part's or a later one's, so a free preview is cut exactly there (UX-83.1). */
  begun = new Map<Part, { page: number; op: number; frag: number }>();
  /** A document of numbered sections. */
  sectioned = false;
  /** The cover's accent: navy, or the firm's own colour when its look is on the paper (SUBS6), as fill and as stroke. */
  accent = { fill: NAVY, line: NAVY_LINE };
  /** The part being laid out, and, page by page, the part at its top, `cont` where it began on a page before (the running
   * header's chapter, "Continued" after it: PDF-REDESIGN §2). */
  current?: Part;
  heads: { part?: Part; cont: boolean }[] = [];
  /** The page the contents begin at the top of, if one: a chapter after them goes on under them, not on a page of its own. */
  alone?: number;
  /** The cover took a page of its own: the contents after it stand on theirs, and At a glance starts the next. */
  covered = false;
  /** That page is a drawing (PR-31): a firm's band or a mark over it stands on the paper's own colour, never on the drawing. */
  drawn = false;
  /** A plain cover head at the top of page 1 sets its kicker in the running head's place, where it says the same. */
  kicker?: string;
  /** The last heading drawn: a table it heads says so over its header where it runs on to a new page. */
  heading = '';
  /** The height of a short note under the table being laid: its last rows keep it company. */
  trail = 0;
  /** The block after the next one, for a heading that keeps a table with the note under it. */
  beyond?: Block;
  /** The compact grammar (D-DOC-41): a table keeps to one page up to a third of a page; a longer one splits after a subtotal. */
  compact = false;
  /** The part being laid is followed by one that runs on under it: its ending is never alone atop a page (D-DOC-41). */
  runsOn = false;
  /** Points left clear over the last row of the next table, so its total stands level with the table beside it (`side`). */
  sink = 0;
  /** How tall a table may be and still be kept whole on one page. */
  get keep() { return this.compact ? THIRD : KEEP; }
  /** A new layout, or one that draws on pages already laid out. */
  constructor(pages?: string[][]) { if (pages) this.pages = pages; else this.newPage(); }
  // What each page holds, block by block, for the on-screen report (frag.ts, UX-100): written beside the operators, never read by them.
  frags: Frag[][] = [];
  /** A column's own list, where blocks stand side by side. */
  into?: Frag[];
  /** Above nought while a block that is already one fragment draws its parts. */
  private quiet = 0;
  marks?: TextMark[];
  private get list() { return this.into ?? this.frags[this.frags.length - 1] ?? []; }
  put(f: Frag) { if (!this.quiet) this.list.push(f); }
  /** One fragment for all that `draw` draws. */
  as(f: Frag, draw: () => void) { this.put(f); this.quiet++; try { draw(); } finally { this.quiet--; } }
  /** The fragment being filled, or a fresh one where the page has turned under it. */
  run<F extends Frag>(f: F | undefined, make: () => F): F { const at = this.list; if (f && (this.quiet || at[at.length - 1] === f)) return f; const fresh = make(); this.put(fresh); return fresh; }
  /** A picture: the operators `draw` writes, a fragment on each page it reaches, with the words in them. */
  art(b: Block, draw: () => void, leaf = false) {
    if (this.quiet) { draw(); return; }
    const first = this.pages.length - 1, start = this.ops.length, y0 = this.y, marks: TextMark[][] = [];
    const turn = () => { this.marks = []; marks[this.pages.length - 1] = this.marks; };
    this.quiet++; this.turned = turn; turn();
    try { draw(); } finally { this.quiet--; this.marks = undefined; this.turned = undefined; }
    // A leaf (a cover drawn whole) turns the page after itself: nothing of it stands on the next one.
    const last = this.pages.length - 1 - (leaf ? 1 : 0);
    // Room was asked before the first mark: a picture that went over whole stands on the next page alone.
    const from = !leaf && first < last && this.pages[first].length === start ? first + 1 : first;
    for (let p = from; p <= last; p++) {
      const f: Art = { k: 'art', block: b, x: this.x, w: this.w, inRow: this.inRow, ops: this.pages[p], from: p === first ? start : 0, to: this.pages[p].length, marks: marks[p] ?? [],
        top: p === first ? y0 : this.top, foot: p === last && !leaf ? Math.min(this.y, this.low) : this.inks[p] ?? BOTTOM, whole: from === last, ...(leaf ? { leaf } : {}) };
      (this.into ?? this.frags[p]).push(f);
    }
  }
  private turned?: () => void;
  /** The lowest ink of each page left behind (the page being laid has `low`). */
  inks: number[] = [];
  /** One page's foot lifted (D-DOC-41, balanced tail pages): what would stand under it runs over to the next page. */
  lift?: { page: number; by: number };
  /** Pages whose gaps close a step or two (UX-76.4a): the page before one that would open on a chapter's last few lines. */
  snug?: Map<number, number>;
  /** How far the gaps close where this is being laid, 0 to 2: a part that keeps to its page, or a page marked snug. */
  get tight() { return Math.max(SNUG, this.held ?? this.snug?.get(this.pages.length - 1) ?? 0); }
  /** A scratch layout measures at the step of the page it measures for. */
  held?: number;
  /** The foot of the page being laid: nothing is set under it. */
  get foot() { return this.lift && this.pages.length - 1 === this.lift.page ? BOTTOM + this.lift.by : BOTTOM; }
  newPage() { if (this.pages.length) this.inks[this.pages.length - 1] = this.low; this.pages.push([]); this.frags.push([]); this.turned?.(); this.heads.push({ part: this.current, cont: true }); this.y = this.top; this.low = this.top; }
  get ops() { return this.pages[this.pages.length - 1]; }
  /** A new page unless `h` more points fit on this one. */
  room(h: number) { if (this.y - h < this.foot && this.y < this.top) this.newPage(); }
  /** `spacing`: extra points between letters (a cover's kicker). */
  /** A part not yet begun: its first word drawn sets the page and height it starts at, after any move to a new page. */
  opening?: { part: Part; starts: Map<Part, number> };
  text(x: number, baseline: number, t: string, font: Font, size: number, color = INK, spacing = 0, end = false) {
    this.marks?.push({ at: this.ops.length, x: end ? x + textWidth(t, font, size) : x, y: baseline, t, font, size: pt(size), color, end, spacing });
    this.low = Math.min(this.low, baseline - size * 0.25);
    if (this.opening) {
      const { part, starts } = this.opening, page = this.pages.length - 1;
      starts.set(part, page);
      this.tops.set(part, { page, y: Math.min(PAGE_H - 20, baseline + size * 1.2) });
      // A part whose first words open its page heads that page.
      if (baseline > this.top - 3 * size) this.heads[page] = { part, cont: false };
      this.opening = undefined;
    }
    this.ops.push(`BT ${color} ${FACE[font]} ${num(pt(size))} Tf${spacing ? ` ${num(spacing)} Tc` : ''} ${num(x)} ${num(baseline)} Td <${hex(t, font)}> Tj${spacing ? ' 0 Tc' : ''} ET`);
  }
  /** Lines of text edged in `edge`, `w` points wide, whose letters then clip what is drawn until the `Q` that ends them. */
  cutText(rows: { x: number; y: number; t: string; font: Font; size: number; color: string }[], edge: string, w: number) {
    for (const r of rows) this.marks?.push({ at: this.ops.length, x: r.x, y: r.y, t: r.t, font: r.font, size: pt(r.size), color: r.color, end: false, spacing: 0, cut: { color: edge, w } });
    this.ops.push(`q 1 j ${edge.replace(/ rg$/, ' RG')} ${num(w)} w BT 5 Tr ${rows.map((r) => `${FACE[r.font]} ${num(pt(r.size))} Tf 1 0 0 1 ${num(r.x)} ${num(r.y)} Tm <${hex(r.t, r.font)}> Tj`).join(' ')} ET`);
  }
  right(x: number, baseline: number, t: string, font: Font, size: number, color = INK) {
    this.text(x - textWidth(t, font, size), baseline, t, font, size, color, 0, true);
  }
  /** A word up the right margin, centred, in faint letter-spaced capitals (pdf.ts gives the page the /WM see-through state):
   *  subtle, and clear of every line of text, which stops 18 mm short of the edge (Rahul, 22-12-2026). */
  watermark(t: string) {
    const size = 13, spacing = 2.4, word = t.toUpperCase(), w = textWidth(word, 'B', size) + spacing * (word.length - 1);
    const x = PAGE_W - 7 * MM, y = PAGE_H / 2 - w / 2;
    this.ops.push(`q /WM gs BT ${NAVY} /F2 ${num(pt(size))} Tf ${num(spacing)} Tc 0 1 -1 0 ${num(x)} ${num(y)} Tm <${hex(word, 'B')}> Tj 0 Tc ET Q`);
  }
  rule(x1: number, x2: number, y: number, width = 0.5, gray = 0.6) {
    this.low = Math.min(this.low, y);
    this.ops.push(`${gray} G ${width} w ${num(x1)} ${num(y)} m ${num(x2)} ${num(y)} l S`);
  }
  /** A rule in one of the papers' colours (r g b). */
  hair(x1: number, x2: number, y: number, width: number, color: string) {
    this.low = Math.min(this.low, y);
    this.ops.push(`${color} RG ${width} w ${num(x1)} ${num(y)} m ${num(x2)} ${num(y)} l S`);
  }
  /** A filled band from the top `y` down `h` points. */
  shade(x: number, y: number, w: number, h: number, fill = SHADE) {
    this.ops.push(`${fill} ${num(x)} ${num(y - h)} ${num(w)} ${num(h)} re f`);
  }
  /** Lines of text from the cursor down, each on the page it fits. */
  lines(lines: string[], x: number, size: number, font: Font = 'R', color = INK, lh = size * 1.45) {
    // A paragraph of up to four lines stays on one page; a longer one starts with two.
    this.room((lines.length <= 4 ? lines.length : 2) * lh);
    let f: Extract<Frag, { k: 'words' }> | undefined;
    lines.forEach((line, i) => {
      // The last two lines together: never one alone atop a page (PDF-REDESIGN §2).
      this.room((lines.length > 4 && i === lines.length - 2 ? 2 : 1) * lh);
      (f = this.run(f, () => ({ k: 'words', lines: [], size, muted: color === MUTED }))).lines.push(line);
      this.text(x, this.y - size * 1.05, line, font, size, color);
      this.y -= lh;
    });
  }
}

const SIZE = TYPE.body, LH = SIZE * 1.45, LABEL = TYPE.label, LH10 = LABEL * 1.4;
/** A paragraph's measure: the page's whole printable width, 174 mm (PR-35, Rahul 25-12-2026), so words and tables end on one line at the right. */
const MEASURE = WIDTH;
/** A table this short (its header and rows) is kept on one page, with its heading; a longer one runs on. */
const KEEP = (TOP - BOTTOM) * 0.6;
/** The compact grammar's keep (D-DOC-41): a table up to a third of a page stays whole; a longer one may split, after a
 *  subtotal where one falls with six rows on each side. */
const THIRD = (TOP - BOTTOM) / 3, SPLIT_ROWS = 6;
/** Between the two columns of a `side` block, and between the two sets of a long narrow table. */
export const SIDE_GAP = 10 * MM, SETS_GAP = 9 * MM;
/** A table shorter than this keeps to one page (PAPER3: the pre-design lets a longer one run on). */
const SHORT_TABLE = (TOP - BOTTOM) * 0.15;

/** A section's number set apart from its words, two figures as a report sets them: "1. Promoter and enterprise" → ["01",
 *  "Promoter and enterprise"]; "Annexure E · Term loan repayment schedule" → ["E", "Term loan repayment schedule"]; "Annex. How…" → ["A", …]. */
export function numbered(t: string): [string, string] {
  const a = /^Annexure ([A-Z])\s+·\s+(.*)$/.exec(t);
  if (a) return [a[1], a[2]];
  const m = /^(\d+|Annex)\.\s+(.*)$/.exec(t);
  return m ? [m[1] === 'Annex' ? 'A' : m[1].padStart(2, '0'), m[2]] : ['', t];
}
/** The contents on a cover's foot: the room its numbers and its page numbers take in a column. */
export const CONTENTS_NO = 8 * MM, CONTENTS_PAGE = 9 * MM;

/** A box of what is still needed, or a sample's notice: a short amber rule at its left, its head, its lines. */
function noticeBox(L: Layout, title: string, items: string[], bullets = true) {
  const pad = 4 * MM, w = L.w - pad, x = L.x + pad;
  const lines = items.map((i) => wrap(i, 'R', LABEL, w - (bullets ? 12 : 0)));
  const h = LH + 2 * MM + lines.reduce((a, l) => a + l.length * LH10 + 2, 0);
  L.y -= 3 * MM;
  L.room(h);
  L.put({ k: 'box', title, items, bullets });
  const top = L.y;
  L.text(x, L.y - SIZE, title, 'B', SIZE);
  L.y -= LH + 2 * MM;
  for (const ls of lines) ls.forEach((line, i) => {
    if (bullets && !i) L.text(x + 1, L.y - LABEL, '•', 'R', LABEL);
    L.text(x + (bullets ? 12 : 0), L.y - LABEL, line, 'R', LABEL);
    L.y -= LH10 + (i === ls.length - 1 ? 2 : 0);
  });
  L.ops.push(`${AMBER} RG 2 w ${num(L.x + 1)} ${num(top)} m ${num(L.x + 1)} ${num(L.y + 2)} l S`);
  L.y -= 6 * MM - 2;
}

/** Columns of the widths given, each widened to what it needs from what the others can spare, the last column first. */
export function spread(needs: number[], widths: number[]): number[] {
  const out = [...widths];
  for (let i = 0; i < out.length; i++) for (let j = out.length - 1; j >= 0; j--) {
    const short = needs[i] - out[i], spare = j === i ? 0 : Math.min(short, out[j] - needs[j]);
    if (short > 0 && spare > 0) { out[i] += spare; out[j] -= spare; }
  }
  return out;
}

/**
 * The cover as a page of its own, set in type alone (Rahul, 22-12-2026): the kicker in spaced capitals, the title large in
 * the serif, its line under it and a navy rule; the key figures in a band of three under thin rules; what is still needed;
 * and the paper's particulars across the foot, each under a hairline. No header or footer on it, the mark only.
 */
/** The room over a cover's name, before its contents ask for some of it. */
const COVER_LEAD = 34 * MM;
function fullCover(L: Layout, c: Cover, entries: string[], lead: number): number {
  L.bare.add(L.pages.length - 1);
  L.covered = true;
  const cap = (t: string, x: number, y: number, size: number, color: string) => L.text(x, y, t.toUpperCase(), 'B', size, color, size * 0.08);
  L.y = TOP_BARE - lead;
  cap(c.kicker, L.x, L.y - 8, 8, MUTED);
  L.y -= 8 + 7 * MM;
  const big = 32;
  for (const line of wrap(c.title, 'S', big, L.w)) { L.text(L.x, L.y - big * 0.95, line, 'S', big); L.y -= big * 1.12; }
  if (c.sub) { L.y -= 1.5 * MM; for (const line of wrap(c.sub, 'S', 13, 140 * MM)) { L.text(L.x, L.y - 13, line, 'S', 13, MUTED); L.y -= 13 * 1.4; } }
  L.y -= 6 * MM;
  L.hair(L.x, L.x + L.w, L.y, 1.2, INK_RGB);
  L.y -= 9 * MM;
  for (const t of c.lines) { L.lines(wrap(t, 'S', 12, 140 * MM), L.x, 12, 'S', INK); L.y -= 1 * MM; }
  const figs = (c.figures ?? []).slice(0, 3);
  if (figs.length) {
    if (c.lines.length) L.y -= 6 * MM;
    const gap = 8 * MM, w = (L.w - gap * 2) / 3, top = L.y;
    let low = top;
    figs.forEach((f, i) => {
      const x = L.x + i * (w + gap);
      L.hair(x, x + w, top, 0.8, STEEL);
      let y = top - 4 * MM;
      cap(f.label, x, y - 7, 7, MUTED); y -= 7 + 3.5 * MM;
      L.text(x, y - 20, f.value, 'S', 20, INK); y -= 20 + 2.5 * MM;
      for (const line of f.note ? wrap(f.note, 'R', 9, w) : []) { L.text(x, y - 9, line, 'R', 9, MUTED); y -= 9 * 1.35; }
      low = Math.min(low, y);
    });
    L.y = low - 8 * MM;
  }
  if (c.mark) noticeBox(L, c.mark.title, [c.mark.text], false);
  if (c.facts.length) pairs(L, c.facts);
  for (const t of c.notes ?? []) { for (const line of wrap(t, 'R', LABEL, 140 * MM)) { L.text(L.x, L.y - LABEL, line, 'R', LABEL, MUTED); L.y -= LH10; } L.y -= 1 * MM; }
  // The particulars across the foot, three to a row, the last row on the bottom margin.
  const meta = c.meta ?? [];
  const cols = 3, gap = 8 * MM, w = (L.w - gap * (cols - 1)) / cols, rows: [string, string][][] = [];
  for (let i = 0; i < meta.length; i += cols) rows.push(meta.slice(i, i + cols));
  // UX-80.5: a third each, unless a value needs more to stay on one line (a reference of wide letters left "1" alone on
  // a second line): then its column takes what the others can spare,
  // never less than their own labels (“Prepared on” ran past the margin beside a long term).
  const ws = spread([0, 1, 2].map((i) => Math.max(0, ...rows.map((r) => (r[i] ? Math.max(textWidth(r[i][1], 'R', 9.5), textWidth(r[i][0].toUpperCase(), 'B', 7) + r[i][0].length * 7 * 0.08) + 0.5 : 0)))), [w, w, w]);
  const xs3 = ws.map((_, i) => L.x + ws.slice(0, i).reduce((a, b) => a + b + gap, 0));
  const heights = rows.map((r) => 4 * MM + 7 + 2 * MM + Math.max(...r.map(([, v], i) => wrap(v, 'R', 9.5, ws[i]).length)) * 9.5 * 1.35 + 4 * MM);
  const foot = BOTTOM + heights.reduce((a, b) => a + b, 0);
  // The contents, quiet, in two columns just over the particulars (D-DOC-41): the chapters on the left, the annexures on
  // the right, each line a link drawn once every part's page is known (pdf.ts); a long name takes a second line.
  if (c.contents && entries.length) {
    const size = LABEL, lh = size * 1.3, between = 1.3 * MM, cw = (L.w - SIDE_GAP) / 2, room = cw - CONTENTS_NO - CONTENTS_PAGE;
    const annexed = entries.map((e) => /^Annexure /.test(e)), first = annexed.indexOf(true), cut = first > 0 ? first : Math.ceil(entries.length / 2);
    const lines = entries.map((e) => wrap(numbered(e)[1], 'R', size, room).length);
    const tall = (a: number, b: number) => lines.slice(a, b).reduce((t, n) => t + n * lh + between, 0);
    const head = 7 + 4 * MM, body = Math.max(tall(0, cut), tall(cut, entries.length));
    const top = Math.min(L.y - 6 * MM, (meta.length ? foot : BOTTOM) + 9 * MM + head + body);
    const ys: number[] = [], xs: number[] = [];
    [[0, cut, L.x, c.contents], [cut, entries.length, L.x + cw + SIDE_GAP, first > 0 ? 'Annexures' : '']].forEach(([a, b, x, label]) => {
      L.hair(x as number, (x as number) + cw, top, 0.5, RULE);
      if (label) cap(label as string, x as number, top - 4 * MM - 7 + 4 * MM - 4 * MM, 7, MUTED);
      let y = top - head - 2 * MM;
      for (let i = a as number; i < (b as number); i++) { ys[i] = y - size; xs[i] = x as number; y -= lines[i] * lh + between; }
    });
    L.contents = { page: L.pages.length - 1, ys, size, xs, w: cw, cover: true, lh };
    L.y = top - head - 2 * MM - body;
  }
  const over = Math.max(0, (meta.length ? foot + 6 * MM : BOTTOM) - L.y);
  if (meta.length) {
    let y = Math.min(L.y, foot);
    rows.forEach((r, k) => {
      r.forEach(([label, v], i) => {
        const x = xs3[i], w = ws[i];
        L.hair(x, x + w, y, 0.5, RULE);
        cap(label, x, y - 4 * MM - 7, 7, MUTED);
        wrap(v, 'R', 9.5, w).forEach((line, j) => L.text(x, y - 4 * MM - 7 - 2 * MM - 9.5 - j * 9.5 * 1.35, line, 'R', 9.5));
      });
      y -= heights[k];
    });
  }
  L.newPage();
  return over;
}

/** A cover's drawing (COVER1) as PDF paths, y turned up; the tokens in the paper's own colours, the plain mark in the firm's. */
function art(L: Layout, items: Item[]) {
  const tone = (i: Ink) => (i === 'ink' ? '0.1 0.1 0.1' : i === 'paper' ? '1 1 1' : i === 'marigold' ? '0.85 0.62 0.2' : i === 'navy' ? L.accent.fill.replace(/ rg$/, '')
    : [1, 3, 5].map((k) => num(parseInt(i.slice(k, k + 2), 16) / 255)).join(' '));
  const at = (x: number, y: number) => `${num(x)} ${num(PAGE_H - y)}`;
  const path = (d: Cmd[]) => d.map((c) => (c[0] === 'Z' ? 'h' : c[0] === 'C' ? `${at(c[1], c[2])} ${at(c[3], c[4])} ${at(c[5], c[6])} c` : `${at(c[1], c[2])} ${c[0] === 'M' ? 'm' : 'l'}`)).join(' ');
  for (const i of items) {
    if ('clip' in i) { L.ops.push(`q ${path(i.clip)} W n`); art(L, i.items); L.ops.push('Q'); continue; }
    const stroke = i.stroke && i.w ? `${tone(i.stroke)} RG ${num(i.w)} w ` : '';
    L.ops.push(`${i.fill ? `${tone(i.fill)} rg ` : ''}${stroke}${path(i.d)} ${i.fill && stroke ? 'B' : i.fill ? 'f' : 'S'}`);
  }
}
/** The cover drawn from what the business makes, where the owner picked one (PR-31, over D-DOC-38): a page of its own, every
 *  word set into the drawing where its plan puts it, no figure on it (D-UX-437); the contents take the page after it. */
function drawnCover(L: Layout, c: Cover & { art: NonNullable<Cover['art']> }) { L.art({ kind: 'cover', ...c }, () => drawCover(L, c), true); }
function drawCover(L: Layout, c: Cover & { art: NonNullable<Cover['art']> }) {
  L.bare.add(L.pages.length - 1);
  L.covered = L.drawn = true;
  const plan = coverPlan(c.art.trade, c.art.style, wordsOnArt(c)), tone = (i: WordInk) => (i === 'muted' ? MUTED : i === 'navy' ? L.accent.fill : i === 'ink' ? INK : i === 'paper' ? '1 1 1 rg' : i === 'marigold' ? '0.85 0.62 0.2 rg'
    : `${[1, 3, 5].map((k) => num(parseInt(i.slice(k, k + 2), 16) / 255)).join(' ')} rg`);
  L.ops.push('1 J 1 j');
  art(L, plan.items);
  L.ops.push('0 J 0 j');
  const cut = plan.words.filter((w) => w.cut), at = plan.words.findIndex((w) => w.cut);
  plan.words.forEach((w, k) => {
    if (!w.cut) L.text(w.x, PAGE_H - w.y - w.size * ASCENT, w.t, w.font, w.size, tone(w.ink), w.spacing ?? 0);
    // The lines that are cut are one text object, edged and then the clip of what is drawn through them (Tr 5), so a reader finds each once.
    else if (k === at) {
      L.cutText(cut.map((x) => ({ x: x.x, y: PAGE_H - x.y - x.size * ASCENT, t: x.t, font: x.font, size: x.size, color: tone(x.ink) })), tone(w.cut.ink), w.cut.w);
      art(L, plan.through ?? []);
      L.ops.push('Q');
    }
  });
  if (plan.over) { L.ops.push('1 J 1 j'); art(L, plan.over); L.ops.push('0 J 0 j'); }
  L.newPage();
}

function cover(L: Layout, c: Cover, entries: string[] = []) {
  if (c.art) { drawnCover(L, { ...c, art: c.art }); return; }
  if (c.figures?.length || c.meta?.length) {
    // The room over the name gives way to a long list of contents, so that it stands clear of the particulars at the foot.
    const over = fullCover(new Layout(), c, entries, COVER_LEAD);
    L.as({ k: 'cover', c, entries, lead: Math.max(8 * MM, COVER_LEAD - over) }, () => fullCover(L, c, entries, Math.max(8 * MM, COVER_LEAD - over)));
    return;
  }
  // Without figures or particulars (PAPER3), the cover heads page 1 and the paper runs on under it: the kicker in spaced
  // capitals, the name in the serif, what it is for, a navy rule, its lines and its facts as pairs.
  {
    const heads = L.pages.length === 1 && L.y >= L.top - 1;
    L.as({ k: 'head', c, kicker: !heads }, () => {
    if (heads) L.kicker = c.kicker;
    else { L.text(L.x, L.y - 8, c.kicker.toUpperCase(), 'B', 8, MUTED, 8 * 0.08); L.y -= 8 + 2.5 * MM; }
    for (const line of wrap(c.title, 'S', TYPE.title, L.w)) { L.text(L.x, L.y - TYPE.title * 0.95, line, 'S', TYPE.title); L.y -= TYPE.title * 1.12; }
    if (c.sub) { L.y -= 1 * MM; L.lines(wrap(c.sub, 'R', SIZE, 130 * MM), L.x, SIZE, 'R', MUTED); }
    L.y -= 1.5 * MM;
    L.hair(L.x, L.x + L.w, L.y, 1, INK_RGB);
    L.y -= 3 * MM;
    // A page 1 that runs on under its head (the CMA, the DSCR) keeps the head tight: its facts follow the rule at once.
    for (const t of c.lines) { L.lines(wrap(t, 'R', SIZE, MEASURE), L.x, SIZE); L.y -= 1 * MM; }
    });
    if (c.lines.length && c.facts.length) L.y -= 5 * MM;
    pairs(L, c.facts);
    if (c.mark) noticeBox(L, c.mark.title, [c.mark.text], false);
    if (c.lines.length || c.facts.length || c.mark) L.y -= 4 * MM;
    return;
  }
}

/** Pairs: each name in grey in a column of 40 mm, its value beside it. */
function pairs(L: Layout, list: [string, string][]) {
  const key = 40 * MM, lh = LABEL * 1.45, vw = Math.min(L.w - key, 134 * MM);
  let f: Extract<Frag, { k: 'pairs' }> | undefined;
  for (const [k, v] of list) {
    const kl = wrap(k, 'R', LABEL, key - 3 * MM), vl = wrap(v, 'R', LABEL, vw), n = Math.max(kl.length, vl.length);
    L.room(Math.min(n, 3) * lh);
    (f = L.run(f, () => ({ k: 'pairs', pairs: [] }))).pairs.push([k, v]);
    for (let i = 0; i < n; i++) {
      L.room(lh);
      if (kl[i]) L.text(L.x, L.y - LABEL, kl[i], 'R', LABEL, MUTED);
      if (vl[i]) L.text(L.x + key, L.y - LABEL, vl[i], 'R', LABEL);
      L.y -= lh;
    }
    L.y -= 1.4 * MM;
  }
  L.y -= 4 * MM - 1.4 * MM;
}

/** Two blocks side by side hold a chart wider than half the measure: they stand one under the other. */
const stacks = (b: Extract<Block, { kind: 'side' }>, w: number) => b.plain.some((k) => k.kind === 'chart' && chartWidth(k.chart) > (w - SIDE_GAP) / 2);
/** One block from the cursor down; `next` lets a heading stay with what follows; `entries`, the contents' lines. */
function block(L: Layout, b: Block, next: Block | undefined, entries: string[]) {
  blockOf(L, b, next, entries);
  // A heading names the table under it, through a line of words at most: once anything else is drawn, a table that runs
  // over a page is not “<that heading>, continued” (the DSCR’s working under “The loan” and its facts).
  if (b.kind !== 'heading' && b.kind !== 'title' && b.kind !== 'text') L.heading = '';
}
function blockOf(L: Layout, b: Block, next: Block | undefined, entries: string[]) {
  switch (b.kind) {
    case 'cover':
      cover(L, b, entries);
      return;
    case 'side': {
      // Two columns side by side (D-DOC-41): each as wide as half the measure, whole on one page; with `level`, the
      // shorter side's table leaves room over its last row, so the two totals stand on one line.
      const w = (L.w - SIDE_GAP) / 2, [x0, w0, r0] = [L.x, L.w, L.inRow], sides = [b.plain.slice(0, b.split), b.plain.slice(b.split)];
      const draw = (to: Layout, blocks: Block[], x: number, sink: number) => {
        const at = blocks.map((k) => k.kind).lastIndexOf('table');
        to.x = x; to.w = w; to.inRow = true;
        blocks.forEach((k, i) => { if (i === at) to.sink = sink; block(to, k, blocks[i + 1], entries); });
        to.sink = 0;
      };
      const tall = sides.map((blocks) => { const m = new Layout(); m.held = L.tight; m.sectioned = L.sectioned; m.compact = L.compact; draw(m, blocks, x0, 0); return m.pages.length > 1 ? Infinity : m.top - m.y; });
      const most = Math.max(...tall);
      // Too tall for a page side by side: one under the other, as any reader of `plain` takes them.
      if (stacks(b, L.w) || !Number.isFinite(most) || most > TOP - BOTTOM) { b.plain.forEach((k, i) => block(L, k, b.plain[i + 1], entries)); return; }
      L.room(most);
      // Each side starts from the same height and the same ink above (a heading sets itself under the last ink).
      const top = L.y, low0 = L.low;
      let low = top, ink = low0;
      const cols = sides.map(() => ({ w, frags: [] as Frag[] })), into = L.into;
      L.put({ k: 'row', cols });
      sides.forEach((blocks, i) => { L.y = top; L.low = low0; L.into = cols[i].frags; draw(L, blocks, x0 + i * (w + SIDE_GAP), b.level ? most - tall[i] : 0); low = Math.min(low, L.y); ink = Math.min(ink, L.low); });
      L.into = into;
      [L.x, L.w, L.inRow, L.y, L.low] = [x0, w0, r0, low, ink];
      return;
    }
    case 'contents': {
      // Number, words and page in a column of 120 mm, a faint rule under each; each line links to its part (pdf.ts).
      // A short list on a paper of the compact grammar (D-DOC-41) stands in two columns, read down the left and then down
      // the right, so the page it closes keeps its room: four chapters take two lines, not four.
      const two = !!b.compact && L.compact && entries.length >= 4, gap = 8 * MM, lines = two ? Math.ceil(entries.length / 2) : entries.length;
      const size = b.compact ? LABEL : SIZE, w = two ? (L.w - gap) / 2 : Math.min(L.w, 120 * MM), head = LH + 2 * MM;
      // Whole on one page, its title with it: a list split across pages reads as two lists. A long list closes its lines up
      // as far as 1.2 mm apart before it leaves the cover's page for a page of its own.
      const full = size * 1.45 + (b.compact ? 2.2 : 3.6) * MM, tight = size * 1.45 + 1.2 * MM;
      L.room(head + lines * tight);
      if (L.y >= L.top && !L.covered) L.alone = L.pages.length - 1;
      L.put({ k: 'contents', title: b.title, entries, two, compact: !!b.compact });
      const row = Math.max(tight, Math.min(full, (L.y - BOTTOM - head) / Math.max(1, lines)));
      L.text(L.x, L.y - SIZE, b.title, 'B', SIZE);
      L.y -= LH + 2 * MM;
      const ys: number[] = [], each: number[] = [];
      for (let i = 0; i < lines; i++) {
        each.push(L.y - row / 2 - size * 0.35);
        L.y -= row;
        L.hair(L.x, L.x + w, L.y, 0.5, FAINT);
        if (two && lines + i < entries.length) L.hair(L.x + w + gap, L.x + 2 * w + gap, L.y, 0.5, FAINT);
      }
      entries.forEach((_, i) => ys.push(each[i % lines]));
      L.contents = { page: L.pages.length - 1, ys, size, xs: entries.map((_, i) => (i < lines ? L.x : L.x + w + gap)), w };
      L.y -= 6 * MM;
      return;
    }
    case 'title': {
      if (b.small) {
        // A section: 15 pt, its number hanging in the margin in teal; kept with what follows.
        // PDF-REDESIGN: its number large in the serif, in steel, hanging in the margin; its words in the serif at 18 pt; a short navy rule under.
        // Rahul's reference (22-12-2026): the number in the serif, in steel, before the words, a navy rule across the
        // measure under them; a chapter that runs on under the one before opens under a hairline across the page.
        const [n, words] = numbered(b.text), size = TYPE.chapter, nw = n ? textWidth(n, 'S', 22) + 3.5 * MM : 0;
        const lines = wrap(words, 'S', size, L.w - nw);
        // A table that runs on under no heading of its own says its chapter's words, never the last chapter's heading.
        if (L.compact) L.heading = words;
        L.room(lines.length * size * 1.25 + 9 * MM + 90);
        L.as({ k: 'chapter', n, words, sub: b.sub, ruled: L.y < L.top - 1 }, () => {
        if (L.y < L.top - 1) { L.y = Math.min(L.y, L.low - (7 - 1.5 * L.tight) * MM); L.hair(L.x, L.x + L.w, L.y, 0.5, RULE); L.y -= (6 - L.tight) * MM; }
        lines.forEach((line, i) => {
          if (!i && n) L.text(L.x, L.y - size, n, 'S', 22, TEAL);
          L.text(L.x + nw, L.y - size, line, 'S', size);
          L.y -= size * 1.25;
        });
        L.y -= 1.5 * MM;
        L.hair(L.x, L.x + L.w, L.y, 0.9, INK_RGB);
        L.y -= 5 * MM;
        if (b.sub) { L.y += 2 * MM; L.lines(wrap(b.sub, 'R', SIZE, MEASURE), L.x, SIZE, 'R', MUTED); L.y -= 4 * MM; }
        });
        return;
      }
      // The document's own title at 24 pt; a part's at 15.
      const size = L.lead ? TYPE.title : TYPE.chapter, lh = size * (L.lead ? 1.15 : 1.25);
      L.room(lh + 3 * LH);
      L.as({ k: 'title', text: b.text, sub: b.sub, lead: L.lead }, () => {
        for (const line of wrap(b.text, 'S', size, L.w)) { L.text(L.x, L.y - size * 0.95, line, 'S', size); L.y -= lh; }
        if (b.sub) { L.y -= 1.5 * MM; L.lines(wrap(b.sub, 'R', SIZE, 130 * MM), L.x, SIZE, 'R', MUTED); }
      });
      L.y -= L.lead ? 4 * MM : 1.5 * MM;
      return;
    }
    case 'heading': {
      // 5 mm under the last ink, the block's own gap above counted in, not added to (margins that overlap).
      L.y = Math.min(L.y, L.low - (5 - L.tight) * MM);
      // Never the last line of a page, and on the same page as a short table after it.
      // A chart's line of small words goes with it under the compact grammar, so the heading asks room for both, or the
      // chart would move over the page and leave the heading behind (D-DOC-41).
      const noted = next?.kind === 'table' || (L.compact && next?.kind === 'chart' && L.beyond?.kind === 'text' && !!L.beyond.small);
      const beyond = L.beyond, note = noted && beyond?.kind === 'text' ? wrap(beyond.text, 'R', beyond.small ? LABEL : SIZE, Math.min(L.w, MEASURE)) : [];
      const trail = note.length && note.length <= 4 ? note.length * (beyond?.kind === 'text' && beyond.small ? LABEL : SIZE) * 1.45 + 2.5 * MM : 0;
      const table = next?.kind === 'table' ? groupHeight(signed(next.table), L.w) : 0, hs = TYPE.body + 1;
      // Never a heading alone at a page's foot: it keeps its table whole when that fits on six tenths of a page, else its
      // first rows; a strip of figures (a line of them about 80 pt), a picture or a set of tests its first part.
      // A block that never splits is measured as drawn, at this column's width; one taller than six tenths of a page, its first part.
      const drawn = (x: Block) => { const m = new Layout(); m.held = L.tight; m.sectioned = L.sectioned; m.compact = L.compact; m.x = L.x; m.w = L.w; m.inRow = L.inRow; block(m, x, undefined, []); return m.pages.length > 1 ? Infinity : m.top - m.y; };
      const whole = next && ['figures', 'chart', 'drawing', 'tests', 'glance', 'limits', 'tiers'].includes(next.kind) ? drawn(next) : 0;
      // Under the compact grammar a heading, its few lines of words and the table they introduce stay together: the heading
      // and its sentence never close a page with their table over it (D-DOC-41, the DSCR’s interest service cover).
      /** A long table's opening under its heading: its first rows, or its header and six rows a set where it prints in two. */
      const opens = (t: Table) => (L.inRow ? undefined : setsStart(t, L.w)) ?? Math.max(6 * LH, tableStart(signed(t), L.w));
      const said = L.compact && next?.kind === 'text' && beyond?.kind === 'table' ? wrap(next.text, 'R', next.small ? LABEL : SIZE, Math.min(L.w, MEASURE)) : [];
      /** Under a third of a page, or a calculation that must be read whole (`sum`). */
      const keeps = (h: number, t: Table) => h < L.keep || (!!t.sum && h <= L.top - L.foot - 40);
      const under = said.length && said.length <= 4 && beyond?.kind === 'table' ? groupHeight(signed(beyond.table), L.w) : 0;
      const lead = under ? said.length * (next?.kind === 'text' && next.small ? LABEL : SIZE) * 1.45 + 2.5 * MM + (keeps(under, (beyond as { table: Table }).table) ? under : opens((beyond as { table: Table }).table)) : 0;
      const after = lead || (table ? (keeps(table, (next as { table: Table }).table) ? table + trail : opens((next as { table: Table }).table)) : whole ? (whole < KEEP ? whole + trail : next?.kind === 'figures' ? Math.min(KEEP, Math.ceil(next.items.length / 4) * 80) : 10 * LH) : 3 * LH);
      L.room(20 + after);
      L.heading = b.text;
      L.put({ k: 'heading', text: b.text });
      for (const line of wrap(b.text, 'S', hs, L.w)) { L.text(L.x, L.y - hs, line, 'S', hs); L.y -= hs * 1.35; }
      L.y -= 2 * MM;
      return;
    }
    case 'text': {
      const size = b.small ? LABEL : SIZE;
      L.lines(wrap(b.text, 'R', size, Math.min(L.w, MEASURE)), L.x, size, 'R', b.small ? MUTED : INK);
      L.y -= (2.5 - 0.5 * L.tight) * MM;
      return;
    }
    case 'list': {
      const ink = b.small ? MUTED : INK, indent = 6 * MM;
      let f: Extract<Frag, { k: 'list' }> | undefined;
      for (const item of b.items) {
        const lines = wrap(item, 'R', LABEL, Math.min(L.w, MEASURE) - indent);
        lines.forEach((line, i) => {
          L.room(LH10);
          const was = f;
          f = L.run(f, () => ({ k: 'list', items: [], small: !!b.small }));
          if (!i || f !== was) f.items.push({ lines: [], cont: !!i });
          f.items[f.items.length - 1].lines.push(line);
          if (!i) L.text(L.x + 2 * MM, L.y - LABEL, '•', 'R', LABEL, ink);
          L.text(L.x + indent, L.y - LABEL, line, 'R', LABEL, ink);
          L.y -= LH10;
        });
        L.y -= (1 - 0.35 * L.tight) * MM;
      }
      L.y -= 1.5 * MM;
      return;
    }
    case 'pairs':
      pairs(L, b.pairs);
      return;
    case 'facts': {
      // Two to a line on a fixed grid (30, 57, 30, 57 mm): each name in grey, its value beside it; one alone takes the line.
      // The compact grammar (D-DOC-41) widens the names' column to its longest name, up to 40 mm, so a name of three words
      // keeps to one line and the block to its fewest lines.
      const widest = Math.max(0, ...b.lines.flat().map(([k]) => textWidth(k, 'R', LABEL))) + 3 * MM;
      // On the compact grammar the second pair starts where a second table beside the first does (PR-33), and takes the rest.
      const key = L.compact ? Math.max(30 * MM, Math.min(40 * MM, widest)) : 30 * MM, half = L.compact ? (L.w + SIDE_GAP) / 2 : 87 * MM, lh = LABEL * 1.45;
      let f: Extract<Frag, { k: 'facts' }> | undefined;
      for (const line of b.lines) {
        // More than two to a line would run off the page, its figures lost (FILM6 found the schedule's paper cut so).
        if (line.length > 2) throw new Error(`A line of facts holds ${line.length}: two at most (${line.map(([k]) => k).join(', ')}).`);
        const cols = line.map(([k, v], i) => ({ x: L.x + i * half, k: wrap(k, 'R', LABEL, key - 2 * MM), v: wrap(v, 'R', LABEL, line.length > 1 ? half - key - 2 * MM : L.w - key) }));
        const n = Math.max(...cols.map((c) => Math.max(c.k.length, c.v.length)));
        L.room(n * lh);
        (f = L.run(f, () => ({ k: 'facts', lines: [], key, half }))).lines.push(line);
        for (const c of cols) {
          c.k.forEach((t, i) => L.text(c.x, L.y - LABEL - i * lh, t, 'R', LABEL, MUTED));
          c.v.forEach((t, i) => L.text(c.x + key, L.y - LABEL - i * lh, t, 'R', LABEL));
        }
        L.y -= n * lh + 1.2 * MM;
      }
      L.y -= 4 * MM - 1.2 * MM;
      return;
    }
    case 'figures': {
      // Each figure in a cell of 40 mm, four to a line (two inside a row of blocks): its name in grey, the figure at 15 pt,
      // the lender's level in bold and its note. A figure never wraps: a wide one widens every cell. A rounded figure's
      // "about" (lakhCrore, UXR2b) sits small over the figure, so the figure keeps its width.
      const said = b.items.map((f) => (f.value.startsWith('about ') ? { about: true, value: f.value.slice(6) } : { about: false, value: f.value }));
      const gap = STRIP_GAP, least = Math.max(40 * MM, ...said.map((f) => textWidth(f.value, 'B', TYPE.key) + 4));
      const per = Math.max(1, Math.min(L.inRow ? 2 : 4, Math.floor((L.w + gap) / (least + gap)), b.items.length));
      // Four to a line end on the margin, as the tables under them do (PR-35).
      const cell = per === 4 ? (L.w - 3 * gap) / 4 : least;
      L.y -= 1 * MM;
      // Each line of figures as tall as its tallest cell, a navy rule over each figure; the whole strip on one page (PDF-REDESIGN §2).
      const lines = [];
      for (let s = 0; s < b.items.length; s += per) {
        const items = b.items.slice(s, s + per), shown = said.slice(s, s + per);
        const labels = items.map((f) => wrap(f.label, 'R', LABEL, cell - 2));
        const notes = items.map((f) => [...(f.level ? wrap(f.level, 'B', LABEL, cell - 2).map((t) => ({ t, b: true })) : []), ...(f.note ? wrap(f.note, 'R', LABEL, cell - 2).map((t) => ({ t, b: false })) : [])]);
        // Each figure straight under its own name, its note under it, as the pre-design's cells stack (PAPER3): the line is as tall as its
        // tallest cell. An "about" over one figure keeps a line over each in the row, so names of one line keep their figures level.
        const nameH = labels.map((l) => Math.max(1, l.length) * 13), aboutH = shown.map(() => (shown.some((f) => f.about) ? 13 : 0));
        const h = Math.max(...items.map((_, i) => nameH[i] + aboutH[i] + 20.5 + 13 * notes[i].length));
        lines.push({ items, shown, labels, notes, nameH, aboutH, h });
      }
      const strip = lines.reduce((t, l) => t + l.h + 5.5 * MM, 0);
      if (strip < KEEP) L.room(strip);
      let f: Extract<Frag, { k: 'figures' }> | undefined;
      for (const { items, shown, labels, notes, nameH, aboutH, h } of lines) {
        const fig = 1.5 + 19;
        L.room(h + 2.5 * MM);
        (f = L.run(f, () => ({ k: 'figures', per, cell, items: [] }))).items.push(...items);
        items.forEach((_, i) => L.hair(L.x + i * (cell + gap), L.x + i * (cell + gap) + cell, L.y, 0.9, INK_RGB));
        L.y -= 2.5 * MM;
        items.forEach((_, i) => {
          const x = L.x + i * (cell + gap);
          labels[i].forEach((t, k) => L.text(x, L.y - LABEL - k * 13, t, 'R', LABEL, MUTED));
          const named = nameH[i], about = aboutH[i];
          if (shown[i].about) L.text(x, L.y - named - LABEL, 'about', 'R', LABEL, MUTED);
          L.text(x, L.y - named - about - 1.5 - TYPE.key, shown[i].value, 'B', TYPE.key);
          notes[i].forEach((n, k) => L.text(x, L.y - named - about - fig - LABEL - k * 13, n.t, n.b ? 'B' : 'R', LABEL, n.b ? INK : MUTED));
        });
        L.y -= h + 3 * MM;
      }
      L.y -= 1 * MM;
      return;
    }
    case 'box':
      noticeBox(L, b.title, b.items);
      return;
    case 'table': {
      // A short note under the table goes with its last rows, never alone atop a page (PDF-REDESIGN §2).
      const size = next?.kind === 'text' ? (next.small ? LABEL : SIZE) : 0, note = next?.kind === 'text' ? wrap(next.text, 'R', size, Math.min(L.w, MEASURE)) : [];
      L.trail = note.length && note.length <= 4 ? note.length * size * 1.45 + 2.5 * MM : 0;
      table(L, signed(b.table));
      L.trail = 0;
      return;
    }
    case 'tests':
      tests(L, b);
      return;
    case 'limits':
      limits(L, b.limits);
      return;
    case 'drawing':
      drawing(L, b, entries);
      return;
    case 'tiers':
      L.art(b, () => tierDrawing(L, b.tiers));
      return;
    case 'glance':
      glance(L, b, entries);
      return;
    case 'plan':
      for (const f of b.plan.floors) L.art({ kind: 'plan', plan: { ...b.plan, floors: [f] } }, () => planFloor(L, f));
      return;
    case 'chart': {
      // Under the compact grammar a chart's line of small words goes with it, never alone atop the next page (D-DOC-41).
      const note = L.compact && next?.kind === 'text' && next.small ? wrap(next.text, 'R', LABEL, Math.min(L.w, MEASURE)) : [];
      L.trail = note.length && note.length <= 4 ? note.length * LABEL * 1.45 + 2.5 * MM : 0;
      L.art(b, () => chart(L, b.chart));
      L.trail = 0;
      return;
    }
    case 'signature': {
      // Date and place at the left with a line to write on; at the right "For …", a line to sign on and who signs.
      const said = b.lines[0] && !/^For /.test(b.lines[0]) && !/^(Date|Place):/.test(b.lines[0]) ? b.lines[0] : '';
      const rest = b.lines.slice(said ? 1 : 0), forLine = rest.find((l) => /^For /.test(l)) ?? '';
      const role = rest.find((l) => /signatory|seal|Signature/i.test(l)) ?? 'Authorised signatory';
      const extra = rest.filter((l) => l.trim() && l !== forLine && l !== role && !/^Date:/.test(l) && !/^Place:/.test(l));
      const rx = L.x + 104 * MM, rw = 70 * MM, forLines = forLine ? wrap(forLine, 'R', LABEL, rw) : [], h = 14.5 * forLines.length + 13 * MM + 1.5 * MM + 14.5 * (1 + extra.length);
      L.y -= 6 * MM;
      // The sentence over the signature goes with it, never alone at a page's foot.
      const saidLines = said ? wrap(said, 'R', LABEL, Math.min(L.w, MEASURE)) : [];
      L.room((saidLines.length ? saidLines.length * LABEL * 1.45 + 2 * MM : 0) + h + 2 * MM);
      L.as({ k: 'sign', said, forLine, role, extra }, () => {
      if (said) { L.lines(saidLines, L.x, LABEL, 'R', MUTED); L.y -= 2 * MM; }
      L.room(h + 2 * MM);
      L.y -= 2 * MM;
      const top = L.y, base = top - h;
      let y = top;
      // Whom it is signed for keeps to the line's width: a long name goes on to a second, never past the page's edge.
      for (const l of forLines) { L.text(rx, y - LABEL, l, 'R', LABEL); y -= 14.5; }
      y -= 13 * MM;
      L.hair(rx, rx + rw, y, 0.5, INK_RGB);
      y -= 1.5 * MM;
      for (const l of [role, ...extra]) { L.text(rx, y - LABEL, l, 'R', LABEL, MUTED); y -= 14.5; }
      // The date and place, level with the foot of who signs.
      [['Date:', base + 14.5 + 5 * MM], ['Place:', base + 2]].forEach(([k, at]) => {
        const yy = at as number;
        L.text(L.x, yy, k as string, 'R', LABEL, MUTED);
        L.hair(L.x + 15 * MM, L.x + 64 * MM, yy - 1, 0.5, INK_RGB);
      });
      L.y = base;
      });
    }
  }
}

// ---- Tables: each as wide as its columns (PAPER3) ----

/** Bold on totals and ratios; a head row too, as the group's name. */
const bold = (r: Row): Font => (r.kind === 'total' || r.kind === 'ratio' || r.kind === 'head' ? 'B' : 'R');
const sum = (xs: number[]) => xs.reduce((a, x) => a + x, 0);
/** Between the four of a strip of figures, and of a line of the key ratios under it: narrow enough that a cell holds "2028-29 (2027-28: 1.39)". */
const STRIP_GAP = 3.5 * MM;
/** The gutter before a column of figures, and before a column of words. */
const GUTTER = 3 * MM, WORDS = 5 * MM, NOTE_W = 26 * MM;
/** The air a bold head keeps before the column to its left, and how far a first column's head may run past its column
 *  before it wraps: half the gutter (PAPER-HEADS; `tests/paper-voice.test.ts` holds both). */
const HEAD_CLEAR = 3.6, KEY_SLACK = 4.25;

/**
 * A table's measures: the first column's width, the others', and the groups of columns that fit the measure (the Word
 * copy splits the same way). As wide as the measure it is given (PR-35, Rahul 25-12-2026, which sets aside PAPER3's "as
 * wide as its columns"): the names take the room they would wrap for, and the figures share the rest evenly; `own` gives
 * the width the columns alone ask, for a table that may stand beside another. A column of words takes what the others
 * leave. `air` is what a name's cell needs over its text (Word's cell margins). A table of many years splits into tables of even size (nine years and a total in two of five, not eight and two).
 */
export function measure(t: Table, width = WIDTH, own = false, air = 0): ReturnType<typeof measureWith> {
  // Kept by the table's own rows and heads (UX-93): a paper is laid page by page, and asks the same table's widths at each try.
  const known = MEASURED.get(t.rows) ?? [], had = known.find((k) => k.columns === t.columns && k.fine === t.fine && k.sets === t.sets && k.width === width && k.own === own && k.air === air && k.close === CLOSE);
  if (had) return had.m;
  const m = atTableFloor(() => measureSized(t, width, own, air));
  still(m);
  MEASURED.set(t.rows, [...known, { columns: t.columns, fine: t.fine, sets: t.sets, width, own, air, close: CLOSE, m }]);
  return m;
}
/** Shared from now on, so never changed: a write to it stops at once. */
const still = (o: object) => { Object.values(o).forEach((v) => { if (v && typeof v === 'object') still(v); }); Object.freeze(o); };
const MEASURED = new WeakMap<Row[], (Pick<Table, 'columns' | 'fine' | 'sets'> & { width: number; own: boolean; air: number; close: boolean; m: ReturnType<typeof measureWith> })[]>();
function measureSized(t: Table, width: number, own: boolean, air: number): ReturnType<typeof measureWith> {
  if (t.fine) return measureAt(t, width, FINE, own, air);
  // A sum worked down the page is read as one piece: a step smaller, so it stays on one page with its working on one line.
  if (t.sum) return measureAt(t, width, SMALLER[0], own, air);
  const at = measureAt(t, width, LABEL, own, air);
  // Seven years that split at 10 pt stay one table at 9 pt, inside the brief's print floor: the reader reads a year across one row.
  // So does a table of words whose figures at their widest leave no room (DESK-ELIG: a crore and three tiers ran past the margin).
  const holds = (m: typeof at) => m.groups.length < 2 && m.keyW + sum(m.colW) <= width + 0.01;
  if (holds(at)) return at;
  for (const size of SMALLER) { const m = measureAt(t, width, size, own, air); if (holds(m)) return m; }
  return at;
}
/** Set while a paper of the compact grammar is laid out (D-DOC-41): its statements' rows stand close. */
let CLOSE = false;
/** A part that keeps to its page (`onePage`) closes its gaps by this many steps, 0 to 2, while it is laid. */
let SNUG = 0;
/** The room under a table or a chart: 4 mm, less on a page that closes up (to 1.5 mm at its second step). */
const under = (L: Layout) => (4 - 1.25 * L.tight) * MM;
/** The sizes tried, in turn, to keep a table's years in one table: never under the table floor of 8.5 pt (D-DOC-39 as
 *  rewritten, Rahul 22-12-2026: a branch's laser printer must print it clean). */
const SMALLER = [9, 8.5];

function measureAt(t: Table, width: number, size: number, own: boolean, air: number): ReturnType<typeof measureWith> {
  // Where words wrap, the figures' heads break at their words only where that makes the table shorter, as the pre-design's do.
  const whole = measureWith(t, width, false, size, own, air);
  if (!t.columns.some((c) => c.wrap)) return whole;
  const broken = measureWith(t, width, true, size, own, air), tall = (m: typeof whole) => m.headerH + sum(t.rows.map((r) => rowLines(t, r, m) * m.lh));
  return tall(broken) < tall(whole) ? broken : whole;
}

function measureWith(t: Table, width: number, brk: boolean, size: number, own: boolean, air: number) {
  // Rows set close: a table of more than 24 rows; under the compact grammar (D-DOC-41) a statement of eight or more, and a strip of formulas.
  const long = t.rows.length > 24 || !!t.fine || (CLOSE && t.rows.length >= 8), lh = size * (long ? 1.25 : 1.35), pad = (long ? 0.3 : 0.75) * MM;
  const body = t.rows.filter((r) => r.kind !== 'head' || r.cells.length > 1);
  const words = (x: string) => Math.max(0, ...x.split(' ').map((w) => textWidth(w, 'R', size)));
  // A figure column is as wide as its figures; a note of words in it ("not given") wraps to that width, never widens it.
  const cellW = (j: number) => {
    const ws = body.map((r) => [r.cells[j]?.text ?? '', textWidth(r.cells[j]?.text ?? '', bold(r), size)] as const);
    const plain = ws.filter(([x, w]) => j === 0 || !/\s/.test(x.trim()) || w <= NOTE_W).map(([, w]) => w);
    return Math.max(0, ...plain, ...ws.filter(([x, w]) => j && /\s/.test(x.trim()) && w > NOTE_W).map(([x]) => words(x)));
  };
  const wraps = t.columns.some((c) => c.wrap);
  // Figures at their widest; a head on one line where the table fits, else broken at its words.
  // A head is drawn bold: its column keeps HEAD_CLEAR before it, whatever the regular weight measured (PAPER-HEADS).
  const wordsBold = (x: string) => Math.max(0, ...x.split(' ').map((w) => textWidth(w, 'B', size)));
  const figure = (head: (x: string) => number, drawn: (x: string) => number = (x) => textWidth(x, 'B', size)) => t.columns.slice(1).map((c, k) => (c.wrap ? 0
    : Math.max(GUTTER + Math.max(head(c.label), c.sub ? textWidth(c.sub, 'R', size) : 0, cellW(k + 1)), HEAD_CLEAR + Math.max(drawn(c.label), c.sub ? textWidth(c.sub, 'B', size) : 0))));
  const labelMost = Math.max(textWidth(t.columns[0].label, 'R', size), cellW(0)) + 2;
  let colW = figure((x) => textWidth(x, 'R', size));
  let keyW = Math.min(72 * MM, Math.max(t.sets ? 0 : 30 * MM, labelMost));
  // Names that wrap give way before a head breaks: "Amount (₹)" stays on one line beside a long name (D-DOC-41).
  const yields = !!t.columns[0].wrap && !t.columns.slice(1).some((c) => c.wrap) && 34 * MM + sum(colW) <= width && (colW.length === 1 || labelMost <= 2 * (width - sum(colW)) - 4);
  if (keyW + sum(colW) > width && !yields) colW = figure(words, wordsBold);
  if (brk) colW = figure(words, wordsBold);
  if (wraps) {
    // Columns of words share what the others leave, never narrower than their longest word; the last at least 50 mm.
    const least = t.columns.slice(1).map((c, k) => (c.wrap ? WORDS + 2 + Math.max(40, ...body.map((r) => words(r.cells[k + 1]?.text ?? ''))) : 0));
    const shares = sum(t.columns.slice(1).map((c) => c.wrap ?? 0));
    keyW = Math.min(keyW, Math.max(30 * MM, width - sum(colW) - sum(least)));
    // A first column that never wraps ("1", "Tier 1") keeps only its own width; the words take the rest (PAPER3, set aside the 30 mm floor here).
    if (!t.columns[0].wrap) keyW = Math.min(keyW, labelMost + GUTTER);
    // Names that wrap take their share, never more than they need nor less than their longest word: where room is short
    // the 30 mm floor yields to the share (the ways' names, 30 to the EMI's 44, so an EMI's range keeps to two lines).
    const keyShare = t.columns[0].wrap ?? 0, pool = width - sum(colW), share = (pool * keyShare) / (shares + keyShare);
    const keyWord = 2 + Math.max(words(t.columns[0].label), ...body.map((r) => words(r.cells[0]?.text ?? '')));
    if (keyShare && shares) keyW = Math.max(keyWord, Math.min(Math.max(keyW, Math.min(labelMost, share)), pool - sum(least), share));
    const left = width - keyW - sum(colW);
    t.columns.slice(1).forEach((c, k) => { if (c.wrap) colW[k] = Math.max(least[k], (left * c.wrap) / shares); });
    // The shares add back to the width but for a float's last place: there the names keep their width, or a name that
    // fitted to the point lost a hair and broke ("Working-capital / limit", UX-81.1).
    // No column of words is wider than its longest line while another breaks: what it does not need goes to the rest, a
    // figure with its year first ("−0.06 · 2028-29" on one line), then the names (PR-35).
    const longest = (j: number, f: Font) => Math.max(textWidth(t.columns[j].label, 'B', size), ...body.map((r) => textWidth(r.cells[j]?.text ?? '', bold(r) === 'B' ? 'B' : f, size)));
    let spare = sum(t.columns.slice(1).map((c, k) => { const most = WORDS + 2 + longest(k + 1, 'R'), extra = c.wrap ? Math.max(0, colW[k] - Math.max(least[k], most)) : 0; colW[k] -= extra; return extra; }));
    t.columns.slice(1).forEach((c, k) => { const short = c.wrap ? 0 : GUTTER + longest(k + 1, 'R') - colW[k]; if (short > 0 && short <= Math.min(spare, 24)) { colW[k] += short; spare -= short; } });
    if (t.columns[0].wrap && spare > 0) { const more = Math.min(spare, Math.max(0, labelMost - keyW)); keyW += more; spare -= more; }
    const wants = t.columns.slice(1).map((c, k) => (c.wrap ? Math.max(0, WORDS + 2 + longest(k + 1, 'R') - colW[k]) : 0)), all = sum(wants);
    if (spare > 0) t.columns.slice(1).forEach((c, k) => { if (c.wrap) colW[k] += all > spare ? (spare * wants[k]) / all : wants[k]; });
    const over = keyW + sum(colW) - width;
    if (over > 0) keyW = Math.max(60, over < 1e-6 ? keyW : width - sum(colW));
    // Only the names wrap (the limits): they take the room they need, up to the measure, as the pre-design's full-width table gives them.
    if (!t.columns.slice(1).some((c) => c.wrap)) keyW = Math.max(keyW, Math.min(labelMost, width - sum(colW)));
  }
  // Columns in groups that fit the measure, each group a table of its own with the first column repeated; even groups.
  let groups: number[][] = [colW.map((_, k) => k)];
  // Names squeezed under 34 mm by many figure columns (seven to ten years) wrap a word a line, or break one: the years
  // split into groups instead, each with the names at their width (PDF-REDESIGN: nothing shrunk to fit).
  const squeezed = wraps && colW.length > 3 && !t.columns.slice(1).some((c) => c.wrap) && keyW < Math.min(34 * MM, labelMost);
  // Names that will not fit beside the years wrap, down to the same 34 mm, before the years split.
  if (!wraps && keyW + sum(colW) > width && width - sum(colW) >= 34 * MM) keyW = width - sum(colW);
  if ((!wraps && keyW + sum(colW) > width) || squeezed) {
    keyW = Math.min(58 * MM, Math.max(34 * MM, labelMost));
    let count = 1, used = keyW;
    colW.forEach((w) => { if (used + w > width) { count++; used = keyW; } used += w; });
    const per = Math.ceil(colW.length / count);
    groups = [];
    colW.forEach((_, k) => (groups[Math.floor(k / per)] ??= []).push(k));
    // Even groups that still run past the measure fall back to filling each as far as it goes.
    if (groups.some((g) => keyW + sum(g.map((k) => colW[k])) > width)) {
      groups = [];
      used = width;
      colW.forEach((w, k) => { if (used + w > width) { groups.push([]); used = keyW; } groups[groups.length - 1].push(k); used += w; });
    }
  }
  // The whole measure (PR-35): first the names, up to one line each, then every figure's column the same, group by group.
  if (!own) {
    const spare = (g: number[]) => width - keyW - sum(g.map((k) => colW[k])), room = Math.min(...groups.map(spare));
    if (room > 0 && labelMost + air > keyW) keyW += Math.min(room, labelMost + air - keyW);
    for (const g of groups) { const each = spare(g) / Math.max(1, g.length); if (each > 0) g.forEach((k) => { colW[k] += each; }); }
  }
  // A hair over the column: a head that set its column's width ("No." over two digits) must not break on a rounding.
  const heads = t.columns.slice(1).map((c, k) => wrap(c.label, 'R', size, Math.max(10, colW[k] - (c.wrap ? WORDS : GUTTER) + 0.01)));
  // The first column's head, bold, on as many lines as its column asks (PAPER-HEADS): "₹ lakh unless otherwise stated"
  // over seven years of figures ran into the first year. A head that is over by less than the gutter's half stays whole.
  const keyHead = t.sets ? [t.columns[0].label] : wrap(t.columns[0].label, 'B', size, Math.max(10, keyW + KEY_SLACK));
  const hasSub = t.columns.some((c) => c.sub), headerH = lh * Math.max(keyHead.length, Math.max(1, ...heads.map((h) => h.length)) + (hasSub ? 1 : 0)) + 1.2 * MM + 1;
  return { size, lh, pad, keyW, colW, groups, hasSub, headerH, heads, keyHead, long };
}

/** A row's lines: its first cell's, and each column of words'. */
const rowLines = (t: Table, r: Row, m: ReturnType<typeof measure>) => atTableFloor(() => Math.max(wrap(r.cells[0]?.text ?? '', bold(r), m.size, m.keyW - 2).length,
  ...t.columns.slice(1).map((c, j) => wrap(r.cells[j + 1]?.text ?? '', bold(r), m.size, m.colW[j] - (c.wrap ? WORDS : GUTTER)).length)));
const isHead = (r: Row) => r.kind === 'head' && r.cells.length <= 1;
/** Rows as tall as their lines; a group's name with room above it. */
const rowHeight = (t: Table, r: Row, m: ReturnType<typeof measure>, width: number, first = false) => atTableFloor(() => isHead(r)
  ? wrap(r.cells[0]?.text ?? '', 'B', m.size, width).length * m.lh + m.pad + (first ? 1.5 : m.long ? 1.4 : 2.6) * MM
  : rowLines(t, r, m) * m.lh + 2 * m.pad);

/** The height of one group of columns: the unit, the header and every row. */
function groupHeight(t: Table, width = WIDTH): number {
  const m = measure(t, width), w = m.keyW + sum(m.colW);
  return m.headerH + 4 * MM + (t.unit ? 13 : 0) + t.rows.reduce((a, r, i) => a + rowHeight(t, r, m, w, !i), 0);
}
/** The width a table's own columns ask, its widest group of them: whether it may stand beside another block. */
function tableWidth(t: Table, width = WIDTH) {
  const m = measure(t, width, true);
  return Math.min(width, m.keyW + Math.max(...m.groups.map((g) => sum(g.map((k) => m.colW[k])))));
}

/** A table's header band and row wash reach this far past its text on each side. */
const EDGE = 1.2 * MM, ZEBRA = `${rgb('#f4f4f0')} rg`, HEAD_INK = '1 g';

/**
 * The rows a long table opens with under the compact grammar (D-DOC-41): six lines of it or more, a row of wrapped words
 * counting its lines, and never fewer than two rows.
 */
function openingRows(t: Table, width: number): number {
  return atTableFloor(() => {
    const m = measure(t, width);
    let lines = 0, n = 0;
    while (n < t.rows.length && (lines < SPLIT_ROWS || n < 2)) lines += rowLines(t, t.rows[n++], m);
    return n;
  });
}

/** What a long table needs to start on a page: its header and first two rows, as `tableAt` asks. */
function tableStart(t: Table, width: number, rows = 2) {
  return atTableFloor(() => { const m = measure(t, width); return m.headerH + (t.unit ? 13 : 0) + t.rows.slice(0, rows).reduce((a, r, i) => a + rowHeight(t, r, m, WIDTH, !i), 0); });
}

function table(L: Layout, t: Table) {
  atTableFloor(() => tableAt(L, t));
}
type Measure = ReturnType<typeof measure>;
/** The right edge of each column of a group, from the table's left edge at `x`. */
const rightsOf = (m: Measure, g: number[], x: number) => { const out: number[] = []; g.reduce((at, k) => { out.push(at + m.colW[k]); return at + m.colW[k]; }, x + m.keyW); return out; };
/** A table's header at the cursor: the heads in white on a navy band, at the foot of their cell, as an issued statement sets them. */
function tableHead(L: Layout, t: Table, m: Measure, g: number[]) {
  const { size, lh, colW, hasSub } = m, rights = rightsOf(m, g, L.x), end = rights[rights.length - 1] ?? L.x + m.keyW;
  const band = L.y, lines = Math.max(m.keyHead.length, Math.max(1, ...g.map((k) => m.heads[k].length)) + (hasSub ? 1 : 0)), base = L.y - 1 * MM - lines * lh;
  L.shade(L.x - EDGE, band, end - L.x + 2 * EDGE, band - (base - 1.6 * MM), NAVY);
  m.keyHead.forEach((line, n) => L.text(L.x, base + lh - size + (m.keyHead.length - 1 - n) * lh, line, 'B', size, HEAD_INK));
  g.forEach((k, i) => {
    const c = t.columns[k + 1], hs = [...m.heads[k], ...(c.sub ? [c.sub] : [])];
    hs.forEach((line, n) => {
      const y = base + lh - size + (hs.length - 1 - n) * lh;
      if (c.wrap) L.text(rights[i] - colW[k] + WORDS - MM, y, line, 'B', size, HEAD_INK);
      else L.right(rights[i], y, line, 'B', size, HEAD_INK);
    });
  });
  L.y = base - 1.6 * MM;
}
/** One row at the cursor, `h` tall: a group's name in bold across the table; else its cells, a total in bold over an ink
 *  hairline, every other row (`wash`) on a pale wash, a faint rule under it (`ruled`). */
function tableRow(L: Layout, t: Table, m: Measure, g: number[], r: Row, h: number, wash: boolean, ruled: boolean) {
  const { size, lh, pad, keyW, colW } = m, rights = rightsOf(m, g, L.x), end = rights[rights.length - 1] ?? L.x + keyW;
  if (isHead(r)) {
    // A group's name in bold across the table, room above it, no rule under.
    L.y -= h - wrap(r.cells[0]?.text ?? '', 'B', size, end - L.x).length * lh - pad;
    wrap(r.cells[0]?.text ?? '', 'B', size, end - L.x).forEach((line) => { L.text(L.x, L.y - size, line, 'B', size); L.y -= lh; });
    L.y -= pad;
    return;
  }
  const f = bold(r), ink = r.note ? MUTED : INK, top = L.y - pad;
  if (wash) L.shade(L.x - EDGE, L.y, end - L.x + 2 * EDGE, h, ZEBRA);
  if (r.kind === 'total') L.hair(L.x, end, L.y, 0.75, INK_RGB);
  wrap(r.cells[0]?.text ?? '', f, size, keyW - 2).forEach((line, i) => L.text(L.x, top - size - i * lh + 1.5, line, f, size, ink));
  g.forEach((k, i) => {
    const text = r.cells[k + 1]?.text ?? '';
    if (!t.columns[k + 1].wrap) return wrap(text, f, size, colW[k] - GUTTER).forEach((line, n) => L.right(rights[i], top - size - n * lh + 1.5, line, f, size, ink));
    wrap(text, f, size, colW[k] - WORDS).forEach((line, n) => L.text(rights[i] - colW[k] + WORDS, top - size - n * lh + 1.5, line, f, size, ink));
  });
  L.y -= h;
  if (ruled) L.hair(L.x, end, L.y, 0.5, FAINT);
}

/**
 * A long, narrow table as two sets of its columns on a page (D-DOC-41, Rahul 22-12-2026): read down the left set, then
 * down the right, never across; the header over each set on every page; the last page's two sets level. A set never ends
 * on a group's name and never opens on a subtotal. False, with nothing drawn, where two sets would print under the
 * table floor or the table stands in a row: it is then set as one.
 */
/** A table asked for in two sets, measured for a set's half of `width`: undefined where it is too short for two sets or
 *  a set would not hold its columns at the table floor (figures of ten digits: a loan of ₹10 crore and more), and it
 *  prints as one (D-DOC-41). */
export function setMeasure(t: Table, width = WIDTH): Measure | undefined {
  if (t.sets !== 2 || t.rows.length < 2 * SPLIT_ROWS) return undefined;
  const w = (width - SETS_GAP) / 2, m = measure(t, w);
  return m.groups.length > 1 || m.keyW + sum(m.colW) > w + 0.5 ? undefined : m;
}
/** The room a table in two sets asks before it starts, its header and six rows a set (`twoSets`); undefined where it
 *  prints as one. A heading over it asks the same, or the table goes over and leaves the heading at the foot (UX-77). */
function setsStart(t: Table, width: number): number | undefined {
  return atTableFloor(() => { const m = setMeasure(t, width); return m && (t.unit ? 13 : 0) + m.headerH + sum(t.rows.slice(0, 2 * SPLIT_ROWS).map((r) => rowHeight(t, r, m, (width - SETS_GAP) / 2))); });
}
function twoSets(L: Layout, t: Table): boolean {
  const w = (L.w - SETS_GAP) / 2, m0 = L.inRow ? undefined : setMeasure(t, L.w);
  if (!m0) return false;
  // Each set as wide as its half of the measure: what its columns leave is shared among the figures, so the two sets stand even.
  const spare = (w - m0.keyW - sum(m0.colW)) / Math.max(1, m0.colW.length), m: Measure = { ...m0, colW: m0.colW.map((c) => c + spare) };
  const g = m.groups[0], rows = t.rows, n = rows.length, hs = rows.map((r) => rowHeight(t, r, m, w)), x0 = L.x, w0 = L.w, heading = L.heading;
  const tall = (a: number, b: number) => sum(hs.slice(a, b));
  /** A set's end: no group's name last in it, no subtotal first in the next. */
  const settle = (from: number, k: number, step: -1 | 1) => { while (k > from + 1 && k < n && (isHead(rows[k - 1]) || rows[k].kind === 'total')) k += step; return k; };
  const take = (from: number, limit: number) => { let k = from, used = 0; while (k < n && used + hs[k] <= limit) used += hs[k++]; return settle(from, Math.max(k, Math.min(n, from + 1)), -1); };
  const set = (from: number, to: number, x: number, into: Frag[]) => {
    const f: TableSlice = { k: 'table', table: t, g, rows: [], size: m.size, keyW: m.keyW, colW: m.colW };
    into.push(f);
    L.x = x; L.w = w;
    tableHead(L, t, m, g);
    let washed = 0;
    for (let i = from; i < to; i++) { const r = rows[i], wash = !isHead(r) && washed++ % 2 === 1; f.rows.push({ r, wash }); tableRow(L, t, m, g, r, hs[i], wash, i < to - 1 && !isHead(rows[i + 1])); }
    L.x = x0; L.w = w0;
  };
  L.room((t.unit ? 13 : 0) + m.headerH + tall(0, 2 * SPLIT_ROWS));
  if (t.unit) { L.put({ k: 'over', unit: t.unit }); L.right(L.x + L.w, L.y - m.size, t.unit, 'R', m.size, MUTED); L.y -= 13; }
  for (let i = 0, page = 0; i < n; page++) {
    if (page) { L.newPage(); if (heading) { L.put({ k: 'over', again: `${heading}, continued` }); L.text(L.x, L.y - LABEL, `${heading}, continued`, 'R', LABEL, MUTED); L.y -= LH10 + 1 * MM; } }
    // 2 mm of air over the foot: two shaded sets to the last line crowd the footer (D-DOC-41).
    const top = L.y, room = top - BOTTOM - m.headerH - 1 - 2 * MM;
    let a = take(i, room), b = a < n ? take(a, room) : a;
    // A few last rows alone atop a page (120 months: one month and its year): this page and the last share the rows evenly,
    // each at least half full (D-DOC-41, balanced tail pages).
    if (b < n && tall(b, n) / 2 < THIRD / 2) { const even = Math.min(room, tall(i, n) / 4); a = take(i, even); b = a < n ? take(a, even) : a; }
    // The last page: the two sets level, the left never the shorter.
    if (b >= n) {
      const half = tall(i, n) / 2;
      let k = i, used = 0;
      while (k < n && used < half) used += hs[k++];
      k = settle(i, k, 1);
      if (k < n && tall(i, k) <= room) { a = k; b = n; }
    }
    const cols = [{ w, frags: [] as Frag[] }, { w, frags: [] as Frag[] }];
    L.put({ k: 'row', cols });
    set(i, a, x0, cols[0].frags);
    const left = L.y;
    if (b > a) { L.y = top; set(a, b, x0 + w + SETS_GAP, cols[1].frags); }
    L.y = Math.min(left, L.y);
    i = b;
  }
  L.y -= 4 * MM;
  return true;
}

/** The rows one of a table's groups of columns prints: a row whose only figure stands in another group (an average under the
 *  last years) is left out here, never printed as a name with nothing beside it (PR-35). */
export const rowsIn = (t: Table, g: number[], of: number): Row[] => {
  const has = (r: Row, k: number) => !!r.cells[k + 1]?.text;
  return of < 2 ? t.rows : t.rows.filter((r) => g.some((k) => has(r, k)) || !r.cells.slice(1).some((c) => c?.text));
};

function tableAt(L: Layout, table: Table) {
  if (twoSets(L, table)) return;
  const m = measure(table, L.w), { lh, keyW, colW, groups } = m, sink = L.sink;
  L.sink = 0;
  groups.forEach((g, gi) => {
    const rows = rowsIn(table, g, groups.length), t = rows.length < table.rows.length ? { ...table, rows } : table;
    const less = sum(table.rows.filter((r) => !rows.includes(r)).map((r) => rowHeight(table, r, m, L.w)));
    const end = L.x + keyW + sum(g.map((k) => colW[k])), whole = groupHeight({ ...table, unit: gi ? undefined : table.unit }, L.w) - less + sink;
    // UX-76.4d, UX-83.4: a later table of years goes whole to the next page, under the heading it continues, never
    // broken across two: on every paper of the compact grammar, where it fits a page and the page it leaves is half full.
    if (gi && L.compact && whole <= L.top - L.foot && L.y - 3 * MM - whole < L.foot && L.top - L.y >= (L.top - L.foot) / 2) {
      L.newPage();
      if (L.heading) { L.put({ k: 'over', again: `${L.heading}, continued` }); L.text(L.x, L.y - LABEL, `${L.heading}, continued`, 'R', LABEL, MUTED); L.y -= LH10 + 1 * MM; }
    } else if (gi) L.y -= 3 * MM;
    // A short table stays whole; a long one starts where its header and first two rows fit (PAPER3: the pre-design keeps only
    // a row whole), six under the compact grammar, and runs on under its header.
    const opening = L.compact ? openingRows(t, L.w) : 2;
    if (whole < L.keep || (t.sum && whole <= L.top - L.foot)) L.room(whole + (t.sum ? 0 : L.trail));
    else L.room(m.headerH + (t.unit && !gi ? 13 : 0) + t.rows.slice(0, opening).reduce((a, r, i) => a + rowHeight(t, r, m, WIDTH, !i), 0));
    if (t.unit && !gi) { L.room(m.headerH + 3 * lh + 13); L.put({ k: 'over', unit: t.unit }); L.right(end, L.y - m.size, t.unit, 'R', m.size, MUTED); L.y -= 13; }
    const heading = L.heading;
    let onPage = 0, shaded = 0, slice: TableSlice;
    const header = (again = false) => {
      L.room(m.headerH + 2 * lh);
      // Run on to a new page, a table says whose rows these are, over its header (PDF-REDESIGN §2).
      if (again && heading) { L.put({ k: 'over', again: `${heading}, continued` }); L.text(L.x, L.y - LABEL, `${heading}, continued`, 'R', LABEL, MUTED); L.y -= LH10 + 1 * MM; }
      onPage = 0;
      slice = { k: 'table', table: t, g, rows: [], size: m.size, keyW, colW };
      L.put(slice);
      tableHead(L, t, m, g);
      shaded = 0;
    };
    header();
    // Each row measured once (UX-93): measured again under every row above it, a ten-year schedule took most of the layout's time.
    const plain = t.rows.map((r) => rowHeight(t, r, m, end - L.x)), hs = t.rows.map((r, ri) => (ri ? plain[ri] : rowHeight(t, r, m, end - L.x, true)));
    t.rows.forEach((r, ri) => {
      const h = hs[ri], last = ri === t.rows.length - 1, left = t.rows.length - ri;
      // A group's name never ends a page: it goes over with the row under it.
      const keep = isHead(r) && t.rows[ri + 1] ? plain[ri + 1] : 0;
      // Never one or two rows alone atop a page: where the last three do not all fit, they go over together.
      const rest = sum(plain.slice(ri));
      // A long table's last rows stay where they fit, though the note under them goes over: six rows and a note alone
      // on a page left the one before it a third empty (PR-37).
      const lengthy = L.compact && t.rows.length >= 2 * SPLIT_ROWS;
      // A group's name whose rows go over that way goes with them (ELIG-PAPER6: "Salaried income" ended a page alone).
      const widow = left - (t.groups && isHead(r) ? 1 : 0) <= (lengthy ? SPLIT_ROWS : 3) && left > 0 && L.y - rest - (lengthy ? 0 : L.trail) < L.foot && onPage >= 2;
      // The compact grammar splits a long table after a subtotal (D-DOC-41): where the rows down to the next subtotal do
      // not all fit under this one, they start the next page together, six rows or more on each side of the break.
      let split = false;
      if (L.compact && ri && t.rows[ri - 1].kind === 'total' && onPage >= SPLIT_ROWS && left >= SPLIT_ROWS) {
        const to = t.rows.findIndex((x, k) => k >= ri && x.kind === 'total'), run = sum(hs.slice(ri, to < 0 ? t.rows.length : to + 1));
        split = L.y - run < L.foot && run < TOP - BOTTOM - m.headerH - 2 * LH;
      }
      if (L.y - h - keep - (last ? sink : 0) < L.foot || widow || split) { L.newPage(); header(true); }
      onPage++;
      // A levelled total (a `side` block): the room over it that sets it on the line of the total beside it.
      if (last && sink && !isHead(r)) L.y -= sink;
      const after = t.rows[ri + 1], wash = !isHead(r) && shaded++ % 2 === 1 && !(last && sink > 0);
      slice.rows.push({ r, wash, ...(last && sink && !isHead(r) ? { sink } : {}) });
      tableRow(L, t, m, g, r, h, wash, !last && !(after && isHead(after)));
    });
    L.y -= under(L);
  });
}

// ---- Charts: the table of their own figures with one narrow drawn column (PAPER3) ----

const BAR_A = INK, BAR_B = `${rgb('#a9b8c3')} rg`, MARIGOLD = `${STEEL} RG`, WARN = SHORT, WARN_TINT = `${rgb('#f6ece7')} rg`;
/** The drawn column: 40 mm at least and 85 at most, after a gutter of 6 mm; the measure's room goes to it first (PR-35). */
const BAR_ROW = LABEL * 1.35 + 1.5 * MM; // a row's height in `grid`, so a rule drawn row by row runs unbroken
const TRACK = 40 * MM, DRAW_MOST = 85 * MM, DRAW_GAP = 6 * MM;
const scaleTop = (vals: number[], level: number) => Math.ceil(Math.max(level * 1.6, ...vals.filter(Number.isFinite)) * 2) / 2;
/** The least room between the nought's figure and the benchmark's on a ratio's scale. */
export const AXIS_GAP = 3;
/**
 * A ratio's scale on a track (UX-77.3): from nought to just past the highest of `values`, the years the benchmark is
 * tested on, and never so far that the benchmark's figure runs into the nought's ("0" and "1.25" read as "10.25" once a
 * year of 26.83 stretched the scale to 27). `zero` is how far the nought's figure reaches past the track's start. A
 * ratio past the top stands at the track's end (`past`), the top's figure then said with a plus. `nought`: the nought's
 * figure has its room before the benchmark's; on a track too short for all three it has not, and a head leaves it out.
 */
export function levelAxis(values: number[], level: number, track: number, zero: number) {
  const need = zero + AXIS_GAP + textWidth(level.toFixed(2), 'R', LABEL) / 2;
  const widest = level > 0 ? Math.max(Math.ceil(level * 1.6 * 2) / 2, Math.floor(((level * track) / need) * 2) / 2) : Infinity;
  // The benchmark's figure also clears the top's, which stands at the track's end: on a short track the scale grows
  // by halves until it does (the nought's figure is then the one a head may leave out).
  const said = (t: number) => `${t.toFixed(1)}${values.some((v) => Number.isFinite(v) && v > t) ? '+' : ''}`;
  const half = textWidth(level.toFixed(2), 'R', LABEL) / 2, clear = (t: number) => (level / t) * track + half + AXIS_GAP <= track - textWidth(said(t), 'R', LABEL);
  let top = Math.min(scaleTop(values, level), widest);
  for (let i = 0; level > 0 && i < 40 && !clear(top); i++) top += 0.5;
  const past = (v: number) => Number.isFinite(v) && v > top;
  return { top, at: (v: number) => Math.min(1, Math.max(0, v / top)) * track, past, topText: said(top), nought: level <= 0 || (level / top) * track - half >= zero + AXIS_GAP - 1e-9 };
}

type Col = { head: string; right: boolean; w: number; swatch?: string };
type Line = { t: string; f: Font; c: string };
/** `reach` is how far a rule drawn row by row goes each side of the bar's middle: to the next row, or on a phone's folded row the bar's own line, so it never crosses the figures above it. */
type GridRow = { cells: Line[][]; group?: string; draw?: (x: number, mid: number, reach: number) => void };

/** The columns' widths: each as wide as its head and cells, a gutter before all but the first. */
function widths(cols: Omit<Col, 'w'>[], rows: GridRow[]): Col[] {
  return cols.map((c, i) => ({ ...c, w: (i ? GUTTER : 0) + (c.swatch ? 6 + 1.5 * MM : 0) + Math.max(textWidth(c.head, 'R', LABEL), ...rows.flatMap((r) => (r.cells[i] ?? []).map((l) => textWidth(l.t, l.f, LABEL)))) + (i ? 0 : 2) }));
}

/** A table of lines with an optional drawn column at its right; its header repeated on a new page. */
function grid(L: Layout, title: string, unit: string, cols: Col[], rows: GridRow[], scale?: (x: number, base: number) => void, after = 0, draw = TRACK, fold = 0) {
  const long = rows.length > 24 || (CLOSE && rows.length >= 6), lh = LABEL * (long ? 1.25 : 1.35), pad = (long ? 0.3 : 0.75) * MM, drawn = rows.some((r) => r.draw);
  const width = fold ? L.w : sum(cols.map((c) => c.w)) + (drawn ? DRAW_GAP + draw : 0) + after, end = L.x + width;
  const xs: number[] = [];
  cols.reduce((x, c) => { xs.push(x); return x + c.w; }, L.x);
  // Folded for a phone, the drawn column stands on a line of its own under the row's figures, and the scale under the heads.
  const dx = fold ? L.x + fold : L.x + sum(cols.map((c) => c.w)) + DRAW_GAP, under2 = fold && drawn ? lh : 0;
  const hOf = (r: GridRow) => (r.group ? lh + 3 * MM : Math.max(1, ...r.cells.map((c) => c.length)) * lh + 2 * pad + (r.draw ? under2 : 0));
  const headH = lh + 1.2 * MM + (scale ? 2 + under2 : 0);
  // Beside another block (a row, a `side`), a title wider than its column breaks at its words.
  const titled = (L.inRow || L.phone) && textWidth(title, 'B', SIZE) > L.w ? wrap(title, 'B', SIZE, L.w) : [title];
  const whole = titled.length * LH + 2 * MM + 13 + headH + sum(rows.map(hOf));
  L.y -= 1 * MM;
  L.room(whole < KEEP ? whole + L.trail : titled.length * LH + 2 * MM + 13 + headH + 3 * lh);
  titled.forEach((line, i) => { if (i) L.y -= LH; L.text(L.x, L.y - SIZE, line, 'B', SIZE); });
  // The unit on the title's line where both fit, as the pre-design sets it; else on a line of its own.
  const beside = unit && titled.length === 1 && textWidth(title, 'B', SIZE) + 6 * MM + textWidth(unit, 'R', LABEL) <= width;
  if (beside) L.right(end, L.y - SIZE, unit, 'R', LABEL, MUTED);
  L.y -= LH + 2 * MM;
  if (unit && !beside) { L.right(end, L.y - LABEL, unit, 'R', LABEL, MUTED); L.y -= 13; }
  const header = () => {
    const base = L.y - lh + 3;
    cols.forEach((c, i) => {
      const w = textWidth(c.head, 'R', LABEL), sw = c.swatch ? 6 + 1.5 * MM : 0;
      const x = c.right ? xs[i] + c.w - w - sw : xs[i] + (i ? GUTTER : 0);
      if (c.swatch) L.ops.push(`${c.swatch} ${num(x)} ${num(base + 0.5)} 6 6 re f`);
      L.text(x + sw, base, c.head, 'R', LABEL, MUTED);
    });
    if (scale) scale(dx, base - under2);
    L.y -= headH;
    L.hair(L.x, end, L.y, 0.75, INK_RGB);
  };
  header();
  rows.forEach((r, i) => {
    const h = hOf(r);
    if (L.y - h < L.foot) { L.newPage(); header(); }
    if (r.group) { L.text(L.x, L.y - 3 * MM - LABEL, r.group, 'B', LABEL); L.y -= h; return; }
    const top = L.y - pad;
    r.cells.forEach((lines, k) => lines.forEach((l, n) => {
      const y = top - LABEL - n * lh + 1.5;
      if (cols[k].right) L.right(xs[k] + cols[k].w, y, l.t, l.f, LABEL, l.c); else L.text(xs[k] + (k ? GUTTER : 0), y, l.t, l.f, LABEL, l.c);
    }));
    r.draw?.(dx, fold ? L.y - h + pad + lh / 2 : top - lh / 2 + 1, fold ? lh / 2 : BAR_ROW / 2);
    L.y -= h;
    if (i < rows.length - 1 && !rows[i + 1].group) L.hair(L.x, end, L.y, 0.5, FAINT);
  });
  L.y -= under(L);
}

/** The chart's width as drawn, for a row of narrow blocks. */
function chartWidth(c: Chart): number {
  const { cols, rows } = chartGrid(c);
  const { notes } = chartGrid(c);
  return sum(cols.map((x) => x.w)) + (rows.some((r) => r.draw) ? DRAW_GAP + TRACK : 0) + (notes ? notes + DRAW_GAP : 0);
}

/** A chart as columns and rows: 'cover' and 'level' a dot a row against the benchmark; 'bars' one bar a row; two amounts a row as two thin bars. */
function chartGrid(c: Chart, L?: Layout, DRAW = TRACK): { cols: Col[]; rows: GridRow[]; scale?: (x: number, base: number) => void; notes?: number } {
  const push = (op: string) => L?.ops.push(op);
  const labelCell = (r: Chart['rows'][number], tone: string): Line[] => [
    { t: r.label, f: r.tight && c.kind !== 'cover' && c.kind !== 'level' ? 'B' : 'R', c: tone },
    ...(r.note ? [{ t: r.note, f: 'R' as Font, c: MUTED }] : []),
    ...(r.tight && c.tightName && !tightInKey(c) ? [{ t: c.tightName, f: 'R' as Font, c: c.kind === 'cover' || c.kind === 'level' ? SHORT : INK }] : []),
  ];
  const group = (r: Chart['rows'][number], i: number) => (r.group && r.group !== c.rows[i - 1]?.group ? [{ cells: [], group: r.group }] : []);
  // Months of cash against what falls due carry no ratio (the first year's chart): two amounts a row, as two bars, never an empty DSCR column.
  if ((c.kind === 'cover' && c.rows.some((r) => r.ratio)) || c.kind === 'level') {
    const level = c.level ?? c.rows[0]?.values[1] ?? 0, ratios = c.rows.map((r) => (c.kind === 'level' ? r.values[0] : Number(r.ratio)));
    // The scale is the tested years' alone: a year the benchmark is not tested on (`out`: a moratorium's, with next to
    // nothing due) prints its ratio muted and has no dot, so it cannot stretch the scale the other years are read on.
    const zeroW = textWidth('0', 'R', LABEL), axis = levelAxis(ratios.filter((_, i) => !c.rows[i].out), level, DRAW, zeroW / 2), at = axis.at;
    const years = c.rows.every((r) => /^\d{4}/.test(r.label)) ? 'Year' : '';
    const heads = c.kind === 'level' ? [years, c.names[0]] : [years, c.names[0], c.names[1], 'DSCR'];
    const rows: GridRow[] = c.rows.flatMap((r, i) => {
      const tone = r.part ? MUTED : INK, ratio = { f: 'B' as Font, c: r.out ? MUTED : r.tight ? SHORT : tone };
      const figs: Line[][] = c.kind === 'level' ? [[{ t: r.texts[0], ...ratio }]] : [[{ t: r.texts[0], f: 'R', c: tone }], [{ t: r.texts[1], f: 'R', c: tone }], [{ t: r.ratio ?? '', ...ratio }]];
      const v = ratios[i];
      return [...group(r, i), { cells: [labelCell(r, tone), ...figs], draw: (x: number, mid: number) => {
        push(`${RULE} RG 0.5 w ${num(x)} ${num(mid)} m ${num(x + DRAW)} ${num(mid)} l S`);
        push(`${asStroke(TEAL)} 1 w ${num(x + at(level))} ${num(mid - 5)} m ${num(x + at(level))} ${num(mid + 5)} l S`);
        if (Number.isFinite(v) && !r.out) push(r.part && !r.tight ? `1 g ${asStroke(MUTED)} 1 w ${circle(x + at(v), mid, 2.5)} B` : `${r.tight ? SHORT : INK} ${circle(x + at(v), mid, 3)} f`);
      } }];
    });
    const scale = (x: number, base: number) => {
      const lv = level.toFixed(2), tp = axis.topText, lx = x + at(level);
      // The nought's figure is centred on the track's start, as the benchmark's is on its line.
      L?.text(x - zeroW / 2, base, '0', 'R', LABEL, MUTED);
      L?.text(lx - textWidth(lv, 'R', LABEL) / 2, base, lv, 'R', LABEL, TEAL);
      L?.right(x + DRAW, base, tp, 'R', LABEL, MUTED);
    };
    return { cols: widths(heads.map((h, i) => ({ head: h, right: i > 0 })), rows), rows, scale };
  }
  if (c.kind === 'bars') {
    // One bar a row from nought, or from where the bar before ended (a waterfall); the level a rule across every row.
    let run = 0, top = 0;
    for (const r of c.rows) { top = Math.max(top, r.values[0]); run = r.step === 'up' ? run + r.values[0] : r.step === 'down' ? run - r.values[0] : 0; top = Math.max(top, run); }
    const most = Math.max(1, c.level ?? 0, top), at = (v: number) => (Math.max(0, v) / most) * DRAW, falls = c.rows.some((r) => r.step);
    run = 0;
    const rows: GridRow[] = c.rows.flatMap((r, i) => {
      const v = r.values[0], end = r.step === 'up' ? run + v : r.step === 'down' ? run - v : v, from = r.step ? Math.min(run, end) : 0, to = r.step ? Math.max(run, end) : v;
      const f: Font = r.tight ? 'B' : 'R', tone = r.part ? MUTED : INK;
      run = end;
      return [...group(r, i), { cells: [[{ t: [r.label, noteOf(c, r)].filter(Boolean).join(', '), f, c: tone }], [{ t: r.texts[0], f, c: tone }]], draw: (x: number, mid: number, reach: number) => {
        push(`${r.tight && falls ? SHORT : r.part || r.step === 'down' || (!falls && !r.tight) ? BAR_B : BAR_A} ${num(x + at(from))} ${num(mid - 4)} ${num(Math.max(1, at(to) - at(from)))} 8 re f`);
        if (c.level !== undefined) push(`${asStroke(SHORT)} 1 w ${num(x + at(c.level))} ${num(mid - reach)} m ${num(x + at(c.level))} ${num(mid + reach)} l S`);
      } }];
    });
    const scale = c.level === undefined || !c.levelName ? undefined : (x: number, base: number) => {
      const w = textWidth(c.levelName!, 'R', LABEL);
      L?.text(Math.min(Math.max(x, x + at(c.level!) - w / 2), x + DRAW - w), base, c.levelName!, 'R', LABEL, SHORT);
    };
    return { cols: widths([{ head: '', right: false }, { head: c.names[0], right: true }], rows), rows, ...(scale ? { scale } : {}) };
  }
  const most = Math.max(1, ...c.rows.flatMap((r) => r.values)), notes = c.rows.some((r) => r.note);
  const rows: GridRow[] = c.rows.flatMap((r, i) => {
    const f: Font = r.tight ? 'B' : 'R';
    const cells: Line[][] = [[{ t: r.label, f, c: INK }, ...(r.tight && c.tightName && !tightInKey(c) ? [{ t: c.tightName, f: 'R' as Font, c: MUTED }] : [])],
      [{ t: r.texts[0], f, c: INK }], [{ t: r.texts[1], f, c: MUTED }]];
    return [...group(r, i), { cells, draw: (x: number, mid: number) => r.values.forEach((v, k) => {
      push(`${k ? BAR_B : BAR_A} ${num(x)} ${num(mid + (k ? -4.5 : 1))} ${num(v > 0 ? Math.max(1, (v / most) * DRAW) : 0)} 3.5 re f`);
    }) }];
  });
  // A row's note (a balance) in a column of its own after the bars.
  const cols = widths([{ head: '', right: false }, { head: c.names[0], right: true, swatch: BAR_A }, { head: c.names[1], right: true, swatch: BAR_B }], rows);
  if (notes) {
    const nw = Math.max(textWidth(/balance/.test(c.unit) ? 'Balance' : '', 'R', LABEL), ...c.rows.map((r) => textWidth(r.note ?? '', 'R', LABEL)));
    return { cols, rows, notes: nw, scale: (x, base) => { if (/balance/.test(c.unit)) L?.right(x + DRAW + DRAW_GAP + nw, base, 'Balance', 'R', LABEL, MUTED); } };
  }
  return { cols, rows };
}

/**
 * A 'level' chart of two to four cases under the compact grammar (D-DOC-41): a row a year, each case's ratio and its dot
 * on a track of its own, side by side on one scale. The cases are read across a year, and the chart stands a third or a
 * quarter as tall as one case under another: four cases over ten years are eleven rows on one page, never forty rows
 * with two left over the page (UX-77.5); four stand a little closer, on slimmer tracks. False, with nothing drawn, where
 * the cases do not fit the measure.
 */
function casesAcross(L: Layout, c: Chart): boolean {
  const names = [...new Set(c.rows.map((r) => r.group ?? ''))];
  if (!L.compact || c.kind !== 'level' || names.length < 2 || names.length > 4 || names.includes('') || !c.rows.every((r) => /^\d{4}/.test(r.label))) return false;
  const years = [...new Set(c.rows.map((r) => r.label))].sort();
  const level = c.level ?? c.rows[0]?.values[1] ?? 0;
  const yearW = Math.max(textWidth('Year', 'R', LABEL), ...years.map((y) => textWidth(y, 'R', LABEL))) + 2;
  const valW = GUTTER + Math.max(textWidth(c.names[0], 'R', LABEL), ...c.rows.map((r) => textWidth(r.texts[0], 'B', LABEL)));
  const n = names.length, gap = (n > 3 ? 5 : 7) * MM, inner = 3 * MM;
  const track = (L.w - yearW - n * (gap + valW + inner)) / n;
  if (track < (n > 3 ? 18 : 22) * MM || names.some((g) => textWidth(g, 'B', LABEL) > valW + inner + track)) return false;
  const width = yearW + n * (gap + valW + inner + track), end = L.x + width;
  const lh = LABEL * 1.25, pad = 0.5 * MM, rowH = lh + 2 * pad, headH = 2 * lh + 1.2 * MM + 2;
  const marked = c.rows.some((r) => r.tight) && !!c.tightName;
  const axis = levelAxis(c.rows.filter((r) => !r.out).map((r) => r.values[0]), level, track, textWidth('0', 'R', LABEL)), at = axis.at, x0 = (k: number) => L.x + yearW + k * (gap + valW + inner + track) + gap;
  L.y -= 1 * MM;
  L.room(LH + 2 * MM + headH + years.length * rowH + (marked ? lh + 1 * MM : 0) + L.trail);
  L.text(L.x, L.y - SIZE, c.title, 'B', SIZE);
  const beside = c.unit && textWidth(c.title, 'B', SIZE) + 6 * MM + textWidth(c.unit, 'R', LABEL) <= width;
  if (beside) L.right(end, L.y - SIZE, c.unit, 'R', LABEL, MUTED);
  L.y -= LH + 2 * MM;
  if (c.unit && !beside) { L.right(end, L.y - LABEL, c.unit, 'R', LABEL, MUTED); L.y -= 13; }
  // The head: each case's name over its own columns; under it the ratio's name and the scale.
  const base = L.y - 2 * lh + 3;
  L.text(L.x, base, 'Year', 'R', LABEL, MUTED);
  names.forEach((g, k) => {
    const x = x0(k), tx = x + valW + inner, lv = level.toFixed(2), lx = tx + at(level);
    L.text(x + GUTTER, base + lh, g, 'B', LABEL);
    L.right(x + valW, base, c.names[0], 'R', LABEL, MUTED);
    if (axis.nought) L.text(tx, base, '0', 'R', LABEL, MUTED);
    L.text(lx - textWidth(lv, 'R', LABEL) / 2, base, lv, 'R', LABEL, TEAL);
    L.right(tx + track, base, axis.topText, 'R', LABEL, MUTED);
  });
  L.y -= headH;
  L.hair(L.x, end, L.y, 0.75, INK_RGB);
  years.forEach((year, i) => {
    const y = L.y - pad - LABEL + 1.5, mid = L.y - pad - lh / 2 + 1;
    L.text(L.x, y, year, 'R', LABEL);
    names.forEach((g, k) => {
      const r = c.rows.find((x) => x.group === g && x.label === year);
      if (!r) return;
      const x = x0(k), tx = x + valW + inner, tone = r.tight ? SHORT : r.part ? MUTED : INK, v = r.values[0];
      L.right(x + valW, y, r.texts[0], 'B', LABEL, tone);
      L.ops.push(`${RULE} RG 0.5 w ${num(tx)} ${num(mid)} m ${num(tx + track)} ${num(mid)} l S`);
      L.ops.push(`${asStroke(TEAL)} 1 w ${num(tx + at(level))} ${num(mid - 5)} m ${num(tx + at(level))} ${num(mid + 5)} l S`);
      if (Number.isFinite(v) && !r.out) L.ops.push(r.part && !r.tight ? `1 g ${asStroke(MUTED)} 1 w ${circle(tx + at(v), mid, 2.5)} B` : `${r.tight ? SHORT : INK} ${circle(tx + at(v), mid, 3)} f`);
    });
    L.y -= rowH;
    if (i < years.length - 1) L.hair(L.x, end, L.y, 0.5, FAINT);
  });
  // What the marked years are, said once under the chart.
  if (marked) { L.y -= 1 * MM; L.ops.push(`${SHORT} ${circle(L.x + 3, L.y - lh / 2, 3)} f`); L.text(L.x + 10, L.y - LABEL, c.tightName, 'R', LABEL, SHORT); L.y -= lh; }
  L.y -= under(L);
  return true;
}

function chart(L: Layout, c: Chart) {
  if (casesAcross(L, c)) return;
  // As wide as the measure (PR-35): the drawn column first, then the figures' columns, each the same.
  const spare = Math.max(0, L.w - chartWidth(c)), fold = L.phone && chartWidth(c) > L.w ? textWidth('0', 'R', LABEL) / 2 + 1 : 0, noted = fold ? chartGrid(c).notes ?? 0 : 0;
  const DRAW = fold ? L.w - 2 * fold - (noted ? noted + DRAW_GAP : 0) : Math.min(DRAW_MOST, TRACK + spare), g = chartGrid(c, L, DRAW);
  const each = fold ? (L.w - sum(g.cols.map((x) => x.w))) / Math.max(1, g.cols.length - 1) : Math.max(0, spare - (DRAW - TRACK)) / Math.max(1, g.cols.length - 1);
  g.cols.forEach((col, i) => { if (i) col.w += each; });
  let rows = g.rows;
  if (g.notes) {
    // The note beside the bars, right-aligned after the drawn column.
    const nw = g.notes;
    let k = 0;
    rows = rows.map((r) => {
      if (r.group) return r;
      const row = c.rows[k++], draw = r.draw;
      return { ...r, draw: (x: number, mid: number, reach: number) => { draw?.(x, mid, reach); if (row.note) L.right(x + DRAW + DRAW_GAP + nw + fold, mid - 3.5, row.note, 'R', LABEL, MUTED); } };
    });
  }
  const scale = g.notes && g.scale && fold ? (x: number, base: number) => g.scale!(x + fold, base) : g.scale;
  grid(L, c.title, c.unit, g.cols, rows, scale, g.notes ? g.notes + DRAW_GAP : 0, DRAW, fold);
}

const asStroke = (fill: string) => fill.replace(/ rg$/, ' RG').replace(/ g$/, ' G');

// ---- The file ----

/** Narrow blocks share a row, tops aligned, a gutter of 10 mm between; past the measure, they wrap (PAPER3). */
const ROW_GAP = 10 * MM;
/** A block's own width where it is narrow enough to stand beside another; undefined where it takes the measure. */
function narrowWidth(b: Block): number | undefined {
  switch (b.kind) {
    case 'chart': return chartWidth(b.chart);
    case 'figures': return Math.min(b.items.length, 2) * 40 * MM + (b.items.length > 1 ? 4 * MM : 0);
    case 'limits': return limitsWidth(b.limits);
    case 'contents': return b.compact ? 120 * MM : undefined;
    case 'box': return Math.min(WIDTH, 4 * MM + Math.max(textWidth(b.title, 'B', SIZE), ...b.items.map((i) => 12 + textWidth(i, 'R', LABEL))));
    case 'tests': return b.items.length > 3 ? undefined : b.items.length * 52 * MM + (b.items.length - 1) * 6 * MM;
    case 'pairs': return b.pairs.length <= 6 && b.pairs.every(([, v]) => v.length < 60) ? 40 * MM + Math.max(...b.pairs.map(([, v]) => textWidth(v, 'R', LABEL))) : undefined;
    case 'table': return !b.table.columns.some((c) => c.wrap) && b.table.columns.length <= 4 ? tableWidth(signed(b.table)) : undefined;
    default: return undefined;
  }
}

type Unit = { blocks: Block[]; w?: number };
type Kind2<K extends Block['kind']> = Extract<Block, { kind: K }>;
/** A part's blocks in units: a heading kept with the block it heads; a heading that repeats the title above it said once. */
function unitsOf(blocks0: Block[]): Unit[] {
  // The glance prints as its plain blocks, the dot chart and the short tables (PAPER3, as the pre-design), unless it is drawn (UX-96.3).
  const blocks = blocks0.flatMap((b) => (b.kind === 'glance' && !b.drawn ? b.plain : [b]));
  const said = new Set(blocks.filter((b) => b.kind === 'title').map((b) => (b as { text: string }).text.replace(/^\S+\.\s+/, '')));
  const out: Unit[] = [];
  let lead: Block[] = [];
  for (const b of blocks) {
    if (b.kind === 'heading' && said.has(b.text)) continue;
    if (b.kind === 'heading') { lead.push(b); continue; }
    const w = narrowWidth(b), head = lead.length ? Math.max(...lead.map((h) => textWidth((h as { text: string }).text, 'B', SIZE))) : 0;
    out.push({ blocks: [...lead, b], w: w === undefined || w > WIDTH ? undefined : Math.max(w, head) });
    lead = [];
  }
  if (lead.length) out.push({ blocks: lead });
  return out;
}

/** Draw a unit's blocks in the column at `x`, `w` wide. */
function drawUnit(L: Layout, u: Unit, x: number, w: number, entries: string[], inRow: boolean, after?: Block) {
  const [x0, w0, r0] = [L.x, L.w, L.inRow];
  L.x = x; L.w = w; L.inRow = inRow;
  u.blocks.forEach((b, k) => { L.beyond = u.blocks[k + 2] ?? (k + 2 === u.blocks.length ? after : undefined); block(L, b, u.blocks[k + 1] ?? after, entries); });
  L.beyond = undefined;
  L.x = x0; L.w = w0; L.inRow = r0;
}

/** How tall a row of units stands, laid out on a page of its own. */
function rowHeightOf(L: Layout, row: Unit[], entries: string[], ink = false) {
  return Math.max(...row.map((u) => {
    const s = new Layout();
    s.sectioned = L.sectioned; s.compact = L.compact;
    drawUnit(s, u, LEFT, u.w ?? WIDTH, entries, true);
    // To its last ink only, where asked: the space a block leaves under itself need not fit on the page it ends.
    return s.pages.length > 1 ? Infinity : TOP - (ink ? Math.max(s.y, Math.min(TOP, s.low)) : s.y);
  }));
}

/** `after`: the block that follows these in their part, where only a part's opening is laid: a heading reads it for the
 *  note that trails its table, as it will when the whole part is laid. */
function units(L: Layout, blocks: Block[], entries: string[], opened = false, after?: Block) {
  const all = unitsOf(blocks);
  for (let i = 0; i < all.length;) {
    const u = all[i];
    // Narrow neighbours that fit the measure side by side.
    const row: Unit[] = [];
    let used = 0;
    while (i + row.length < all.length && all[i + row.length].w !== undefined && used + (row.length ? ROW_GAP : 0) + (all[i + row.length].w as number) <= WIDTH) {
      used += (row.length ? ROW_GAP : 0) + (all[i + row.length].w as number);
      row.push(all[i + row.length]);
    }
    // The room a row leaves goes to its tables and charts, each the same, so the row ends where the words do (PR-35).
    const grow = row.filter((x) => { const k = x.blocks[x.blocks.length - 1].kind; return k === 'table' || k === 'chart'; }).length;
    if (row.length > 1 && grow) row.forEach((x, k) => { const kind = x.blocks[x.blocks.length - 1].kind; if (kind === 'table' || kind === 'chart') row[k] = { ...x, w: (x.w as number) + (WIDTH - used) / grow }; });
    const h = row.length > 1 ? rowHeightOf(L, row, entries) : Infinity;
    if (row.length > 1 && h < TOP - BOTTOM) {
      L.room(h);
      // Each unit starts from the same height and the same ink above: a heading sets itself under the last ink, which
      // must be the ink above the row, never its neighbour's just drawn (it dropped the second column under the first).
      const top = L.y, low0 = L.low;
      let x = LEFT, low = top, ink = low0;
      const cols = row.map((r) => ({ w: r.w as number, frags: [] as Frag[] })), into = L.into;
      L.put({ k: 'row', cols });
      for (const r of row) {
        L.y = top; L.low = low0;
        const page = L.pages.length;
        L.into = cols[row.indexOf(r)].frags;
        drawUnit(L, r, x, r.w as number, entries, true);
        L.into = into;
        if (L.pages.length !== page) throw new Error(`A row of blocks ran past its page: ${row.map((x) => x.blocks.map((b) => b.kind + (b.kind === 'heading' ? ' ' + b.text : '')).join('+')).join(' | ')}; h ${Math.round(h)}, y ${Math.round(top)}.`);
        low = Math.min(low, L.y); ink = Math.min(ink, L.low);
        x += (r.w as number) + ROW_GAP;
      }
      L.y = low; L.low = ink;
      i += row.length;
      continue;
    }
    // The last two blocks before a signature go with it (the average and the note under the statement), so it never stands alone atop a page.
    const sig = [1, 2].find((k) => all[i + k]?.blocks.some((b) => b.kind === 'signature'));
    if (sig) {
      const h = all.slice(i, i + sig + 1).reduce((a, x) => a + rowHeightOf(L, [{ ...x, w: undefined }], entries), 0);
      // The one right before it goes with it up to half a page (a box of observations), the two before it up to a third.
      if (h < (TOP - BOTTOM) / (sig === 1 ? 2 : 3)) L.room(h);
    }
    // A part's short ending never alone atop a page (a heading or two and their lines, PDF-REDESIGN §2): where this unit
    // fits on this page and the one, two or three after it, the part's last, are short and do not, they all start the next.
    // (Measured one under another, so only where none of them stands beside another.)
    // Never the first unit under a part's title: moving it would leave the title alone at the foot.
    // Under the compact grammar a part the next runs on under has no ending to keep: the next chapter follows it down the page.
    if (!(L.compact && L.runsOn) && i >= all.length - 4 && i < all.length - 1 && L.y < L.top && !(i === 0 && opened) && all.slice(i).every((x) => x.w === undefined)) {
      const tall = (x: Unit) => rowHeightOf(L, [{ ...x, w: undefined }], entries);
      // The last of them is measured to its ink: the space under it is the page's foot (D-DOC-41).
      const last = all.length - 1, inked = L.compact ? rowHeightOf(L, [{ ...all[last], w: undefined }], entries, true) : tall(all[last]);
      const a = tall(u), b = all.slice(i + 1, last).reduce((t, x) => t + tall(x), 0) + inked;
      if (b < 12 * LH && L.y - a >= L.foot && L.y - a - b < L.foot) L.newPage();
    }
    drawUnit(L, u, LEFT, WIDTH, entries, false, all[i + 1]?.blocks[0] ?? after);
    i++;
  }
}

/** The document laid out: its pages, and the page each part starts on. */
export function lay(doc: Doc) {
  const was = CLOSE;
  CLOSE = !!doc.compact;
  try {
    // UX-76.4a: a chapter's last few lines never open a page alone where closing the gaps of the page before, a step or
    // two, brings them back under their own chapter; kept only where it adds no page.
    let first = layOut(doc);
    const snug = new Map<number, number>(), tried = new Set<number>();
    // A page a break left under seven tenths full, the next block missing its foot by a few points: its gaps close the
    // same step or two where that brings the paper a page shorter, or fills the page with no page added and none left
    // emptier than the emptiest was (a line added to a chapter never costs a page, nor leaves one half blank).
    const fills = (laid: typeof first) => laid.L.inks.slice(0, laid.L.pages.length - 1).map((y) => (laid.L.top - Math.min(laid.L.top, y)) / (laid.L.top - BOTTOM));
    // So does a page whose break leaves the next one, not the last, under half (ELIG-PAPER6: a chapter missed its foot by ten points).
    const short = (laid: typeof first) => fills(laid).flatMap((x, p, all) => (p > 0 && (x < 0.7 || (all[p + 1] ?? 1) < 0.5) ? [p] : []));
    const left = new Set<number>();
    for (let page = short(first).find((p) => !left.has(p)); doc.compact && page !== undefined && left.size < 4; page = short(first).find((p) => !left.has(p))) {
      left.add(page);
      for (const step of [1, 2]) {
        const again = layOut(doc, undefined, new Map([...snug, [page, step]]));
        const fuller = again.L.pages.length === first.L.pages.length && fills(again)[page] >= 0.7 && (fills(first)[page] < 0.7 ? Math.min(...fills(again)) >= Math.min(...fills(first)) : fills(again)[page + 1] >= 0.5);
        if (again.L.pages.length < first.L.pages.length || fuller) { first = again; snug.set(page, step); break; }
      }
    }
    for (let page = first.stubs.find((p) => !tried.has(p)); doc.compact && page !== undefined && tried.size < 6; page = first.stubs.find((p) => !tried.has(p))) {
      tried.add(page);
      for (const step of [1, 2]) {
        const again = layOut(doc, undefined, new Map([...snug, [page, step]]));
        if (again.L.pages.length <= first.L.pages.length && !again.stubs.includes(page)) { first = again; snug.set(page, step); break; }
      }
    }
    const tail = doc.compact ? closing(doc, first) : undefined;
    // Balanced tail pages (D-DOC-41): the page a declaration closes on never stands under half full while the page
    // before it is full. That page's foot is lifted and the lines under it run over: first so the two pages stand even,
    // then by only what brings the last to half. Kept where both stand at least half full and no page is added. Too few
    // lines for two halves: a stub is still brought to a quarter, the page before it kept half full.
    if (tail && tail.page > 1 && tail.from < tail.page && tail.fills[tail.page] < 0.5) {
      const { page, inks, room } = tail, slack = inks[page - 1] - BOTTOM;
      const tries: [number, number][] = [[slack + (inks[page] - inks[page - 1]) / 2, 0.5], [slack + (0.5 - tail.fills[page]) * room + LH, 0.5], ...(tail.fills[page] < 0.25 ? [[slack + (0.25 - tail.fills[page]) * room + LH, 0.25] as [number, number]] : [])];
      for (const [by, least] of tries) {
        const again = layOut(doc, { page: page - 1, by }, snug), now = closing(doc, again);
        if (now && again.L.pages.length === first.L.pages.length && now.page === page && now.fills[page] >= least && now.fills[page - 1] >= 0.5) return again;
      }
    }
    return first;
  } finally { CLOSE = was; }
}
/** The page that a part ending with the place to sign closes on, the page its run of chapters starts on, and how full each page stands. */
function closing(doc: Doc, laid: ReturnType<typeof layOut>) {
  const { L, starts, broke } = laid, at = doc.parts.findIndex((p) => p.ends), next = doc.parts[at + 1];
  if (at < 0 || (next && !broke.has(next))) return undefined;
  const page = next ? (starts.get(next) ?? L.pages.length) - 1 : L.pages.length - 1, inks = [...L.inks], room = L.top - BOTTOM;
  inks[L.pages.length - 1] = L.low;
  let k = at;
  while (k > 0 && doc.parts[k].flow) k--;
  return { page, from: starts.get(doc.parts[k]) ?? page, inks, room, fills: inks.map((y) => (L.top - Math.min(L.top, y)) / room) };
}
function layOut(doc: Doc, lift?: { page: number; by: number }, snug?: Map<number, number>) {
  const L = new Layout(), parts = doc.parts, sections = parts.filter((p) => p.section), starts = new Map<Part, number>(), broke = new Set<Part>(), full = new Set<Part>();
  /** The parts kept to their page only by closing their gaps (`onePage`): at their usual gaps they run over. */
  const tight = new Set<Part>();
  /** The pages before those that open on the last few lines of a part another follows (under six lines of them). */
  const stubs: number[] = [];
  L.lift = lift;
  L.snug = snug;
  L.sectioned = sections.length > 0;
  L.compact = !!doc.compact;
  if (!doc.firm) L.y = L.low = L.top = TOP_BARE;
  // The firm's colour, #rrggbb as firm.ts checks it (not imported: firm.ts reads this file's sizes).
  const hex = doc.firm && /^#?([0-9a-f]{6})$/i.exec(doc.firm.colour.trim())?.[1];
  if (hex) { const c = [0, 2, 4].map((i) => num(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' '); L.accent = { fill: `${c} rg`, line: `${c} RG` }; }
  const entries = sections.map((x) => x.section as string);
  parts.forEach((part, i) => {
    // PDF-REDESIGN §2: a chapter, an annex, every part that does not flow, starts a page of its own, but under contents
    // that stand alone at the top of theirs. A part that flows (a declaration, a short note) runs on under the one before,
    // never in the page's bottom quarter, unless the whole of it fits there (a page of two lines is worse).
    // Measured as it runs on: started just under a page's top, so a title draws the hairline and the gap above it that it draws mid-page.
    const scratch = () => { const s = new Layout(); s.held = L.tight; s.sectioned = L.sectioned; s.compact = L.compact; s.y = s.low = s.top - 1.5; return s; };
    const whole = () => { const s = scratch(); units(s, part.blocks, entries); return s.pages.length === 1 && s.top - s.y < L.y - L.foot - 8 * MM; };
    // The contents are no chapter: they close the page before where they fit (PAPER3's one-page glance).
    const opens = part.splitStarts ? part.blocks.find((b) => b.kind === 'table' && !b.again) : undefined;
    const split = opens?.kind === 'table' && measure(signed(opens.table), L.w).groups.length > 1;
    const flows = (part.flow && !split) || part.blocks.some((b) => b.kind === 'contents');
    // The compact grammar (D-DOC-41) lets a chapter open lower: only a page's last sixth is too low for one.
    // D-DOC-41's fill floor: a break gives way where the part before spilt a little onto this page and would leave it
    // under half full (a glance of many cost lines); never under a signature or a part that ends with the place to sign,
    // which end their page: the declaration keeps its room, and the annexures their fresh page.
    const before = parts[i - 1];
    const spilt = L.compact && !!before && (starts.get(before) ?? 0) < L.pages.length - 1 && L.y > BOTTOM + (TOP - BOTTOM) / 2 && !before.ends && !before.blocks.some((b) => b.kind === 'signature');
    const chapter = (!flows && !spilt) || (L.y < L.foot + (TOP - BOTTOM) / (L.compact ? 6 : 4) && !whole());
    // A part that runs on and went over only because its page was full is no break of the paper's (see `breaksOf`).
    if (i && chapter && L.y < L.top && L.alone !== L.pages.length - 1 && flows && !spilt) full.add(part);
    if (i && chapter && L.y < L.top && L.alone !== L.pages.length - 1) { broke.add(part); L.current = part; L.newPage(); L.heads[L.pages.length - 1] = { part, cont: false }; }
    L.current = part;
    // Parts that flow run on (PAPER3): a part starts a page only where the last is full, or after a page of its own (a cover); 8 mm under the last ink.
    // Its heading and opening words go only where the first table's head and two rows follow them, never alone at a page's foot.
    // A plan to scale is a sheet: its annex starts a page of its own (PLAN1).
    if (i && L.y < L.top && part.blocks.some((b) => b.kind === 'plan')) { broke.add(part); L.newPage(); }
    const pagesBefore = L.pages.length;
    if (i && L.y < L.top) {
      // Two blocks side by side that stand one under the other are two blocks: the second may follow overleaf (PR-35).
      const own = part.blocks.flatMap((b) => (b.kind === 'side' && stacks(b, L.w) ? b.plain : [b]));
      const fits = whole();
      L.y = Math.min(L.y, L.low - 8 * MM);
      const s = scratch(), [open, next] = own;
      if (open) block(s, open, next, entries);
      const words = own.slice(1).findIndex((b) => b.kind !== 'text');
      units(s, own.slice(1, words < 0 ? undefined : 1 + words), entries);
      // With the first block it heads: a short table moves whole, so its title goes with it, never alone at a page's foot.
      const t = scratch();
      if (open) block(t, open, next, entries);
      const body = own.slice(1).findIndex((b) => b.kind !== 'text' && b.kind !== 'heading');
      // A chapter of words alone (D-DOC-41): its title, its opening words and its first heading with the words under it
      // are its opening; the whole of it is never asked for, or a page of words would always start a fresh page.
      const opening = own.slice(1, body >= 0 ? 2 + body : L.compact && words >= 0 ? 3 + words : undefined);
      units(t, opening, entries);
      // A part that fits whole in what is left goes there (a short chapter under the last); else its opening needs room for what follows.
      // The compact grammar (D-DOC-41) keeps a block whole only up to a third of a page: a longer statement opens under its
      // title with its header and six rows and runs on, so a part never leaves most of a page blank to start a fresh one.
      const lead = own[1 + body], long = L.compact && body >= 0 && t.pages.length === 1 && lead.kind === 'table' && !lead.table.sets && groupHeight(signed(lead.table), WIDTH) >= L.keep;
      // A schedule in two sets is long the same way: it opens under its title with its header and six rows a set, and
      // runs on, never moved whole to a fresh page that leaves this one mostly blank.
      const sets = L.compact && body >= 0 && lead.kind === 'table' && lead.table.sets ? setMeasure(lead.table, WIDTH) : undefined;
      if (!fits && sets && lead.kind === 'table' && (t.pages.length > 1 || t.top - t.y >= L.keep)) {
        const o = scratch(), tb = lead.table, half = (WIDTH - SETS_GAP) / 2;
        if (open) block(o, open, next, entries);
        units(o, own.slice(1, 1 + body), entries);
        L.room(o.top - o.y + (tb.unit ? 13 : 0) + sets.headerH + sum(tb.rows.slice(0, 2 * SPLIT_ROWS).map((r) => rowHeight(tb, r, sets, half))) + 2 * LH);
      } else if (!fits && long) {
        const o = scratch();
        if (open) block(o, open, next, entries);
        units(o, own.slice(1, 1 + body), entries);
        L.room(o.top - o.y + tableStart(signed((lead as Kind2<'table'>).table), WIDTH, openingRows(signed((lead as Kind2<'table'>).table), WIDTH)) + 2 * LH);
      } else if (!fits && L.compact && body >= 0 && lead.kind === 'table' && !lead.table.sets && measure(signed(lead.table), WIDTH).groups.length > 1) {
        // Many years in two groups of columns: the first group opens the part, kept whole; the second may follow overleaf.
        const o = scratch();
        if (open) block(o, open, next, entries);
        units(o, own.slice(1, 1 + body), entries);
        L.room(o.top - o.y + groupHeight(signed(lead.table), WIDTH) + 2 * LH);
      } else if (!fits) {
        L.room(words >= 0 && t.pages.length === 1 ? t.top - t.y : (s.pages.length > 1 ? 3 * LH : s.top - s.y) + (words < 0 ? 0 : 6 * LH));
        // That height is the opening's own; a heading in it asks more room than it takes (its table whole, and what
        // trails the table), so by a point or two the title could stay and its heading and table go over, the title
        // alone at the page's foot (UX-77). The opening is laid from this height as it will be, the block after it in
        // view (a note of a few lines under the table is kept with it): where any of it goes over, all of it does.
        if (L.y < L.top && words >= 0 && t.pages.length === 1) {
          const here = scratch();
          here.runsOn = L.runsOn;
          here.y = here.low = here.foot + (L.y - L.foot);
          if (open) block(here, open, next, entries);
          // The place to sign takes the table before it along, so where it follows at once it is part of what is laid.
          const signs = own[1 + opening.length]?.kind === 'signature';
          units(here, signs ? own.slice(1, 2 + opening.length) : opening, entries, !!open && open.kind === 'title', own[1 + opening.length + (signs ? 1 : 0)]);
          if (here.pages.length > 1) L.newPage();
        }
      }
    }
    // A schedule in two sets that went over whole to a fresh page starts one as much as a chapter does: the Word copy
    // breaks there too (D-DOC-41), or its two columns would open under the annexure before and end on a stub of a few
    // months. Other parts keep Word's own flow: a break forced where Word had room only makes its copy longer.
    if (L.compact && L.pages.length > pagesBefore && part.blocks.some((b) => b.kind === 'table' && !!b.table.sets)) { broke.add(part); full.delete(part); }
    starts.set(part, L.pages.length - 1);
    L.tops.set(part, { page: L.pages.length - 1, y: L.y });
    L.begun.set(part, { page: L.pages.length - 1, op: L.ops.length, frag: L.frags[L.pages.length - 1].length });
    L.opening = { part, starts };
    // Under the compact grammar a short spill is followed down its page by the next part too (the break gives way, above),
    // so a part's ending is kept from standing alone only before a signature's page end, a plan's sheet or the paper's end.
    const next = parts[i + 1];
    L.runsOn = !!next?.flow || (L.compact && !!next && !part.blocks.some((b) => b.kind === 'signature') && !next.blocks.some((b) => b.kind === 'plan'));
    const [first, ...rest] = part.blocks;
    const laid = (to: Layout) => {
      if (first) { to.lead = i === 0; block(to, first, rest[0], entries); to.lead = false; }
      units(to, rest, entries, !!first && first.kind === 'title');
    };
    // A part that keeps to its page (UX-76.1): measured from the top of a page, as it starts; where it runs over, its gaps
    // close a step at a time until it fits. One that no step brings onto the page is laid at its usual gaps and runs on.
    if (part.onePage && L.y >= L.top) {
      const fitsAt = (step: number) => { SNUG = step; const m = new Layout(); m.sectioned = L.sectioned; m.compact = L.compact; m.runsOn = L.runsOn; m.y = m.low = m.top = L.top; laid(m); return m.pages.length === 1; };
      SNUG = [0, 1, 2, 3].find(fitsAt) ?? 0;
      if (SNUG) tight.add(part);
    }
    try { laid(L); } finally { SNUG = 0; }
    if (part.ghost) L.put({ k: 'ghost', n: part.ghost });
    L.opening = undefined;
    const last = L.pages.length - 1;
    if (L.compact && next && !part.ends && last > (starts.get(part) ?? last) && L.y < L.top && L.top - L.y < 6 * LH) stubs.push(last - 1);
  });
  return { L, sections, starts, broke, full, stubs, tight };
}

/** One block set again at another width (UX-100): a picture on a phone, drawn by the same code at the phone's measure. */
export function laidAt(b: Block, w: number, compact: boolean): Frag[] {
  const was = CLOSE;
  CLOSE = compact;
  try { const L = new Layout(); L.compact = compact; L.phone = true; L.w = w; block(L, b, undefined, []); return L.frags.flat(); } finally { CLOSE = was; }
}

/** Where a free preview stops (UX-83.1), in a paper laid as `once` gives it: the parts behind payment, where the first of them begins, and the pages kept. */
export function fenceOf(doc: Doc, L: Layout) {
  const behind = doc.parts.slice(freeParts(doc)).filter((p) => L.begun.has(p)), from = behind.length ? L.begun.get(behind[0]) : undefined;
  return { behind, from, keep: from ? from.page + (from.op > 0 ? 1 : 0) : L.pages.length };
}

/** A download's pages as a screen says them (UX-93): how many there are, how many of them the free preview holds, and the contents' lines, each with its page. */
export interface PaperPages { total: number; free: number; sections: [string, number][] }
export function paperPages(whole: Doc): PaperPages {
  const doc = once(whole), { L, sections, starts } = lay(doc);
  return { total: L.pages.length, free: fenceOf(doc, L).keep, sections: sections.map((x) => [x.section as string, (starts.get(x) ?? 0) + 1]) };
}

/** The contents' lines with the PDF page each starts on (the Word copy's contents field shows them until Word updates it). */
export function sectionPages(whole: Doc): [string, number][] {
  const doc = once(whole);
  const { sections, starts } = lay(doc);
  return sections.map((x) => [x.section as string, (starts.get(x) ?? 0) + 1]);
}

/**
 * The parts the Word copy starts on a page of their own: those the paper's own order starts one before (the glance, the
 * first chapter, the first annexure, a schedule that goes over whole). A part that went over in the PDF only because its
 * page was full runs on in Word: Word fills a page by its own rules, a line or two longer than the PDF's, and a break
 * set there left the few lines Word carried over alone on a page (VOICE2-REPORT: seven lines on page 6 of the worked
 * report). The same after a part the PDF kept to its page only by closing its gaps (`onePage`): Word closes none, so
 * the part runs over there, and the next part runs on under it.
 */
export function breaksOf(whole: Doc): Set<number> {
  const doc = once(whole), { broke, full, tight } = lay(doc);
  return new Set(doc.parts.flatMap((p, i) => (broke.has(p) && !full.has(p) && !tight.has(doc.parts[i - 1]) ? [i] : [])));
}

/** Every part with the PDF page it starts on, and the pages in all, for a page that shows a paper page by page (B1-5). */
export function partPages(whole: Doc): { parts: { name: string; section?: string; page: number }[]; pages: number } {
  const doc = once(whole), { L, starts } = lay(doc); // as the PDF prints it, each statement once
  return { parts: doc.parts.map((p) => ({ name: p.name, ...(p.section ? { section: p.section } : {}), page: (starts.get(p) ?? 0) + 1 })), pages: L.pages.length };
}

// ---- Tests against benchmarks, and limits ----

const GOOD = GREEN, TAG = MUTED;

/** A circle as four Bézier curves, for a mark. */
function circle(cx: number, cy: number, r: number): string {
  const k = 0.5523 * r, p = (x: number, y: number) => `${num(x)} ${num(y)}`;
  return `${p(cx + r, cy)} m ${p(cx + r, cy + k)} ${p(cx + k, cy + r)} ${p(cx, cy + r)} c ${p(cx - k, cy + r)} ${p(cx - r, cy + k)} ${p(cx - r, cy)} c `
    + `${p(cx - r, cy - k)} ${p(cx - k, cy - r)} ${p(cx, cy - r)} c ${p(cx + k, cy - r)} ${p(cx + r, cy - k)} ${p(cx + r, cy)} c`;
}

/** A tick or a cross drawn in a line of text, in the colour of what it says (the face has neither sign). */
function sign(L: Layout, x: number, baseline: number, ok: boolean) {
  const s = (a: number, b: number) => `${num(x + a)} ${num(baseline + b)}`;
  L.ops.push(`q ${asStroke(ok ? GREEN : SHORT)} 1.1 w 1 J 1 j ${ok ? `${s(0, 3.6)} m ${s(2.4, 1)} l ${s(7, 7)} l` : `${s(0.5, 0.5)} m ${s(6.5, 6.5)} l ${s(6.5, 0.5)} m ${s(0.5, 6.5)} l`} S Q`);
}

/** The key beside the tests' title: whether each meets the benchmark, or how many fall short. */
export function testsSaid(b: { items: Test[]; targetName: string; short?: string }) {
  const n = b.items.length, short = b.items.filter((t) => !t.ok).length, name = b.targetName.toLowerCase();
  return short ? `${short} of ${n} ${short === 1 ? 'falls' : 'fall'} short of the ${name}${b.short ? `: ${b.short}` : ''}` : `Each against the ${name}`;
}

/**
 * The report's key ratios (PR-33, Rahul 25-12-2026): a ruled grid of four to a line, three short lines a cell: the ratio's
 * name, its figure with the benchmark beside it, then the year it is read in. The one that falls short carries a red rule
 * and says so. What a year or an average leaves out is said once under the grid, never in a cell.
 */
function ratioGrid(L: Layout, b: Extract<Block, { kind: 'tests' }>) {
  const cols = 4, gap = STRIP_GAP, w = (L.w - (cols - 1) * gap) / cols, pad = (2.4 - 0.35 * L.tight) * MM, vs = 13, lead = 3 - 0.6 * L.tight, hs = TYPE.body + 1;
  const line = (t: Test) => [!t.ok && shortOnTiles(b) ? t.word : '', t.sub].filter(Boolean).join(', ').replace(/\(([^)]*)\)/, (m) => m.replace(/ /g, '\u00a0'));
  // The grid is a table: where a year's line runs over by a letter or two ("2028-29 (2027-28: −0.13)"), its small letters go to 9 pt.
  const small = 9, set = <T,>(fn: () => T): T => (b.items.some((t) => wrap(line(t), 'R', small, w).length > 1) ? atTableFloor(fn) : fn());
  // The names of the ones that fall short stand beside the title where they fit; else the count alone, as each is marked in the grid.
  const room = L.w - textWidth(b.title, 'S', hs) - 4 * MM, key = [testsSaid(b), testsSaid({ ...b, short: undefined })].find((k) => textWidth(k, 'R', LABEL) <= room) ?? testsSaid({ ...b, short: undefined }), said = b.said ? wrap(b.said, 'R', small, L.w) : [];
  const rows = Array.from({ length: Math.ceil(b.items.length / cols) }, (_, r) => b.items.slice(r * cols, (r + 1) * cols).map((t) => {
    const word = !t.ok && shortOnTiles(b) ? t.word : '';
    return { t, word, name: wrap(t.label, 'B', LABEL, w), sub: set(() => wrap(line(t), 'R', small, w)) };
  }));
  const heightOf = (row: (typeof rows)[number]) => 2 * pad + 13 * Math.max(...row.map((c) => c.name.length)) + lead + vs * 1.3 + 12 * Math.max(...row.map((c) => c.sub.length));
  L.y = Math.min(L.y, L.low - (5 - L.tight) * MM);
  L.room(hs * 1.35 + 2 * MM + rows.reduce((a, r) => a + heightOf(r), 0) + (said.length ? said.length * 12.5 + 1.5 * MM : 0));
  L.heading = b.title;
  L.put({ k: 'ratios', b, key });
  L.text(L.x, L.y - hs, b.title, 'S', hs);
  L.text(L.x + textWidth(b.title, 'S', hs) + 4 * MM, L.y - hs, key, 'R', LABEL, MUTED);
  L.y -= hs * 1.35;
  L.y -= 1.5 * MM;
  rows.forEach((row, r) => {
    const h = heightOf(row), names = Math.max(...row.map((c) => c.name.length));
    L.hair(L.x, L.x + L.w, L.y, r ? 0.5 : 0.9, r ? RULE : INK_RGB);
    row.forEach(({ t, word, name, sub }, i) => {
      const x = L.x + i * (w + gap), tone = t.ok ? INK : SHORT;
      if (!t.ok) L.hair(x, x + w, L.y, 1.8, SHORT.replace(/ rg$/, ''));
      let y = L.y - pad;
      name.forEach((line) => { L.text(x, y - LABEL, line, 'B', LABEL); y -= 13; });
      y -= 13 * (names - name.length) + lead;
      // A reading in words ("Not defined") is set a size or two smaller, so its benchmark keeps clear of the next cell.
      const size = [vs, 12, 11, 10].find((z) => textWidth(t.value, 'B', z) + 3 * MM + 11 + textWidth(bound(t.target), 'R', LABEL) <= w - 1) ?? 10;
      const base = y - vs, fig = x + textWidth(t.value, 'B', size) + 3 * MM;
      L.text(x, base, t.value, 'B', size, tone);
      sign(L, fig, base, t.ok);
      L.text(fig + 11, base, bound(t.target), 'R', LABEL, t.ok ? MUTED : SHORT);
      y -= vs * 1.3;
      set(() => sub.forEach((line, k) => {
        // The comma goes with the bold word, so no reader of the PDF finds a space before it.
        const first = !k && word && line.startsWith(word) ? (line[word.length] === ',' ? `${word},` : word) : '';
        if (first) L.text(x, y - small, first, 'B', small, SHORT);
        L.text(x + (first ? textWidth(first, 'B', small) : 0), y - small, line.slice(first.length), 'R', small, MUTED);
        y -= 12;
      }));
    });
    L.y -= h;
  });
  L.hair(L.x, L.x + L.w, L.y, 0.5, RULE);
  if (said.length) { L.y -= 1.5 * MM; said.forEach((line) => { L.text(L.x, L.y - small, line, 'R', small, MUTED); L.y -= 12.5; }); }
  L.y -= 1 * MM;
}

/**
 * Each test a tile (PAPER3): a short teal tick over it (red when short), what is tested in bold, its year in grey, the
 * figure large, then its benchmark beside a tick. Only a tile that falls short says its word, in red.
 */
function tests(L: Layout, b: Extract<Block, { kind: 'tests' }>) {
  if (b.rows) { ratioGrid(L, b); return; }
  const { title, items, said } = b, key = testsSaid(b), many = items.length > 3;
  const cols = many ? 4 : items.length, w = many ? 40 * MM : 52 * MM, gap = many ? Math.min(6 * MM, (L.w - 4 * w) / 3) : 6 * MM, vs = many ? TYPE.key : TYPE.title;
  const saidLines = said ? wrap(said, 'R', SIZE, Math.min(L.w, MEASURE)) : [];
  L.y -= 1 * MM;
  // The key beside the title where it fits; a long list of the ones that fall short wraps under it.
  const beside = textWidth(title, 'B', SIZE) + 4 * MM + textWidth(key, 'R', LABEL) <= L.w, keyLines = beside ? [key] : wrap(key, 'R', LABEL, L.w);
  const head = beside ? LH + 2 * MM : LH + 14 * keyLines.length + 2 * MM, between = (4 - L.tight) * MM;
  let f: Extract<Frag, { k: 'tests' }> | undefined;
  for (let r = 0; r * cols < items.length; r++) {
    const row = items.slice(r * cols, (r + 1) * cols);
    const labels = row.map((t) => wrap(t.label, 'B', LABEL, w - 4)), subs = row.map((t) => (t.sub ? wrap(t.sub, 'R', LABEL, w - 4) : []));
    const targets = row.map((t) => wrap(bound(t.target) + (t.ok || !shortOnTiles(b) ? '' : ` ${t.word}`), 'R', LABEL, w - 12));
    const top = 3 * MM, labH = 14 * Math.max(1, ...labels.map((x) => x.length)), subH = 13.5 * Math.max(0, ...subs.map((x) => x.length));
    const fig = 2 * MM + vs * 1.1 + 1 * MM, h = top + labH + subH + fig + 14 * Math.max(1, ...targets.map((x) => x.length));
    L.room((r ? between : head) + h + (r * cols + cols >= items.length ? saidLines.length * LH : 0));
    f = L.run(f, () => ({ k: 'tests', b, items: [], head: !r, foot: false }));
    f.items.push(...row);
    if (!r) {
      L.text(L.x, L.y - SIZE, title, 'B', SIZE);
      if (beside) L.text(L.x + textWidth(title, 'B', SIZE) + 4 * MM, L.y - SIZE, key, 'R', LABEL, MUTED);
      else keyLines.forEach((line, k) => L.text(L.x, L.y - LH - LABEL - 14 * k, line, 'R', LABEL, MUTED));
      L.y -= head;
    } else L.y -= between;
    row.forEach((t, i) => {
      const x = L.x + i * (w + gap), tone = t.ok ? INK : SHORT;
      L.ops.push(`${t.ok ? TEAL : SHORT} ${num(x)} ${num(L.y - 2)} ${num(10 * MM)} 2 re f`);
      let y = L.y - top;
      labels[i].forEach((line) => { L.text(x, y - LABEL, line, 'B', LABEL); y -= 14; });
      y -= labH - 14 * labels[i].length;
      subs[i].forEach((line) => { L.text(x, y - LABEL, line, 'R', LABEL, MUTED); y -= 13.5; });
      y -= subH - 13.5 * subs[i].length + 2 * MM;
      L.text(x, y - vs * 0.9, t.value, 'B', vs, tone);
      y -= vs * 1.1 + 1 * MM;
      sign(L, x, y - LABEL + 0.5, t.ok);
      targets[i].forEach((line, k) => {
        const word = !t.ok && k === targets[i].length - 1 && shortOnTiles(b) && line.endsWith(` ${t.word}`);
        const plain = word ? line.slice(0, -t.word.length - 1) : line;
        L.text(x + 11, y - LABEL, plain, 'R', LABEL, t.ok ? MUTED : SHORT);
        if (word) L.text(x + 11 + textWidth(`${plain} `, 'R', LABEL), y - LABEL, t.word, 'B', LABEL, SHORT);
        y -= 14;
      });
    });
    L.y -= h;
  }
  L.y -= between;
  if (saidLines.length) { L.lines(saidLines, L.x, SIZE, 'R', INK); L.y -= 2.5 * MM; }

}
/** The limits as the short table they are (PAPER3): the one that sets the answer in bold, named beside it in teal; the
 * amount asked under them. One limit and the amount asked: two figures side by side. */
function limitsGrid(l: Limits): { cols: Col[]; rows: GridRow[] } {
  const many = l.rows.length > 1;
  const rows: GridRow[] = l.rows.map((r) => ({ cells: [[{ t: r.label, f: r.sets ? 'B' : 'R', c: r.sets ? INK : MUTED }], [{ t: r.text, f: r.sets ? 'B' : 'R', c: r.sets ? INK : MUTED }],
    ...(many ? [[{ t: r.sets ? l.setsName : '', f: 'B' as Font, c: TAG }]] : [])] }));
  return { cols: widths([{ head: '', right: false }, { head: '', right: true }, ...(many ? [{ head: '', right: false }] : [])], rows), rows };
}
function limitsWidth(l: Limits): number {
  if (l.rows.length === 1 && l.marker) return 84 * MM;
  return Math.max(textWidth(l.title, 'B', SIZE), sum(limitsGrid(l).cols.map((c) => c.w)));
}
function limits(L: Layout, l: Limits) {
  if (l.rows.length === 1 && l.marker) {
    const r = l.rows[0], [k, ...v] = l.marker.text.split(':');
    L.y -= 1 * MM;
    L.room(LH + 2 * MM + 60);
    L.as({ k: 'limits', l }, () => {
    L.text(L.x, L.y - SIZE, l.title, 'B', SIZE);
    L.y -= LH + 2 * MM;
    const inRow = L.inRow;
    L.inRow = true;
    block(L, { kind: 'figures', items: [{ label: r.label, value: r.text }, { label: k, value: v.join(':').trim() || l.marker!.text }] }, undefined, []);
    L.inRow = inRow;
    });
    return;
  }
  const g = limitsGrid(l);
  L.y -= 1 * MM;
  L.room(LH + 2 * MM + l.rows.length * 18 + (l.marker ? 20 : 0));
  L.as({ k: 'limits', l }, () => {
  L.text(L.x, L.y - SIZE, l.title, 'B', SIZE);
  L.y -= LH + 2 * MM;
  const xs: number[] = [];
  g.cols.reduce((x, c) => { xs.push(x); return x + c.w; }, L.x);
  const end = xs[xs.length - 1] + g.cols[g.cols.length - 1].w;
  g.rows.forEach((r, i) => {
    const top = L.y - 0.75 * MM;
    r.cells.forEach((lines, k) => lines.forEach((ln) => {
      if (g.cols[k].right) L.right(xs[k] + g.cols[k].w, top - LABEL + 1.5, ln.t, ln.f, LABEL, ln.c);
      else L.text(xs[k] + (k ? GUTTER : 0), top - LABEL + 1.5, ln.t, ln.f, LABEL, ln.c);
    }));
    L.y -= LABEL * 1.35 + 1.5 * MM;
    if (i < g.rows.length - 1) L.hair(L.x, end, L.y, 0.5, FAINT);
  });
  if (l.marker) { L.y -= 1 * MM; L.lines(wrap(l.marker.text, 'R', LABEL, Math.min(L.w, MEASURE)), L.x, LABEL, 'R', MUTED); }
  L.y -= 6 * MM;
  });
}

// ---- A tiered repayment drawn (UX-19.7) ----

/**
 * The tiers as blocks side by side on one scale from nought (doc.ts `TierDrawing`): width the instalments, height the EMI;
 * a set tier filled navy, a worked one outlined; the surplus a marigold dashed line across its block. The EMI is written
 * on each block's top, the tier and its instalments under it; a key under the drawing.
 */
function tierDrawing(L: Layout, d: TierDrawing) {
  const H = 112, above = 15, below = 26, key = 18, gap = 1.5, sc = tierScale(d), n = d.rows.length;
  L.y -= 12.5;
  L.room(21 + above + H + below + key);
  L.text(L.x, L.y - TYPE.key, d.title, 'B', TYPE.key);
  L.y -= TYPE.key + 9;
  const base = L.y - above - H;
  d.rows.forEach((r, i) => {
    const b = sc.blocks[i], x = L.x + b.from * L.w + (i ? gap : 0), w = b.width * L.w - (i ? gap : 0) - (i < n - 1 ? gap : 0);
    const h = Math.max(1, sc.height(r.emi) * H), mid = x + w / 2;
    if (r.set) L.ops.push(`q ${NAVY} ${num(x)} ${num(base)} ${num(w)} ${num(h)} re f Q`);
    else L.ops.push(`q 0.95 0.96 0.97 rg ${NAVY_LINE} 1.2 w ${num(x + 0.6)} ${num(base + 0.6)} ${num(Math.max(0.1, w - 1.2))} ${num(Math.max(0.1, h - 1.2))} re B Q`);
    const fit = (t: string, font: 'B' | 'R', size: number) => (textWidth(t, font, size) <= w + 2 * gap ? size : Math.max(6, size * (w + 2 * gap) / textWidth(t, font, size)));
    const emiSize = fit(r.emiText, 'B', 9.5);
    // Over the block's top, or over the surplus line where that runs just above it, so the line never strikes the figure.
    const sh = r.surplus === undefined ? 0 : sc.height(r.surplus) * H, lift = sh > h && sh - h < 14 ? sh : h;
    L.text(mid - textWidth(r.emiText, 'B', emiSize) / 2, base + lift + 4, r.emiText, 'B', emiSize);
    if (r.surplus !== undefined) {
      const sy = base + sc.height(r.surplus) * H;
      L.ops.push(`q ${MARIGOLD} 1.6 w [3 2] 0 d ${num(x)} ${num(sy)} m ${num(x + w)} ${num(sy)} l S Q`);
    }
    const ls = fit(r.label, 'B', 8.5), cs = fit(r.countText, 'R', 8);
    L.text(mid - textWidth(r.label, 'B', ls) / 2, base - 11, r.label, 'B', ls);
    L.text(mid - textWidth(r.countText, 'R', cs) / 2, base - 21, r.countText, 'R', cs, MUTED);
  });
  L.rule(L.x, L.x + L.w, base, 0.6, 0.35);
  // The key: a filled swatch, an outlined one, a dashed line, each with its words.
  let x = L.x;
  const ky = base - below - 9;
  L.ops.push(`q ${NAVY} ${num(x)} ${num(ky - 1)} 9 8 re f Q`); x += 13;
  L.text(x, ky, d.keys.set, 'R', 8, MUTED); x += textWidth(d.keys.set, 'R', 8) + 16;
  L.ops.push(`q 0.95 0.96 0.97 rg ${NAVY_LINE} 1 w ${num(x + 0.5)} ${num(ky - 0.5)} 8 7 re B Q`); x += 13;
  L.text(x, ky, d.keys.worked, 'R', 8, MUTED); x += textWidth(d.keys.worked, 'R', 8) + 16;
  if (d.rows.some((r) => r.surplus !== undefined)) {
    L.ops.push(`q ${MARIGOLD} 1.6 w [3 2] 0 d ${num(x)} ${num(ky + 3)} m ${num(x + 14)} ${num(ky + 3)} l S Q`); x += 18;
    L.text(x, ky, d.keys.surplus, 'R', 8, MUTED);
  }
  L.y = base - below - key;
}


// ---- At a glance (GLANCE1, glance.ts) ----

/** Each tone as a fill; a stroke is the same colour in capitals. Greys a step apart a photocopy keeps; navy and marigold the only colours. */
const FILL: Record<Tone, string> = { ink: INK, muted: MUTED, navy: NAVY, marigold: `${STEEL} rg`, g1: '0.83 0.84 0.85 rg', g2: '0.67 0.71 0.73 rg', g3: '0.52 0.58 0.61 rg', g4: '0.34 0.43 0.48 rg',
  paper: PAPER, tint: WARN_TINT, warn: WARN, bad: `${rgb('#8f5640')} rg`, rule: `${STEEL} rg` };
const stroke = (t: Tone) => FILL[t].replace(/ rg$/, ' RG').replace(/ g$/, ' G');

/** The glance's marks (glance.ts) from the cursor down, kept on one page; its plain tables instead where they would not fit. */
function glance(L: Layout, b: Extract<Block, { kind: 'glance' }>, entries: string[]) {
  // A chart of many years on a phone keeps its years' room and scrolls in its box, the bars upright (UX-99.4).
  const view = L.w, need = L.phone ? glanceRoom(b.glance) : 0, wide = need > view + 6;
  if (wide) L.w = need;
  const { h, marks } = glanceMarks(wide ? { ...b.glance, beside: undefined } : b.glance, L.w, undefined, view);
  if (h > TOP - BOTTOM - 20) { b.plain.forEach((x, i) => block(L, x, b.plain[i + 1], entries)); return; }
  L.art(b, () => {
  L.y -= 12;
  L.room(h);
  const top = L.y, X = (x: number) => L.x + x, Y = (y: number) => top - y;
  for (const m of marks) {
    if (m.k === 'rect') L.ops.push(`q ${FILL[m.tone]} ${num(X(m.x))} ${num(Y(m.y + m.h))} ${num(m.w)} ${num(m.h)} re f Q`);
    else if (m.k === 'line') L.ops.push(`q ${stroke(m.tone)} ${num(m.w)} w ${num(X(m.x1))} ${num(Y(m.y1))} m ${num(X(m.x2))} ${num(Y(m.y2))} l S Q`);
    else {
      const font: Font = m.bold ? 'B' : 'R', w = textWidth(m.s, font, m.size);
      L.text(X(m.x) - (m.anchor === 'middle' ? w / 2 : m.anchor === 'end' ? w : 0), Y(m.y), m.s, font, m.size, FILL[m.tone]);
    }
  }
  L.y -= h + 8;
  });
}

// ---- Drawings of words (PAPER2b, after SPEC4's chapters 3 to 5 and Annex B) ----

type Plan = { h: number; draw: (top: number) => void };
type Kind<K extends Drawing['kind']> = Extract<Drawing, { kind: K }>;
const ARROW = '0.55 g', HAIR = '0.85 G', LIGHT = '0.965 g', FADE = ['0.72 0.75 0.79 rg', '0.82 0.84 0.87 rg', '0.9 0.91 0.93 rg'];
const box = (x: number, top: number, w: number, h: number, fill: string, stroke?: string) =>
  `q ${fill} ${stroke ? `${stroke} 0.8 w ` : ''}${num(x)} ${num(top - h)} ${num(w)} ${num(h)} re ${stroke ? 'B' : 'f'} Q`;

/** A drawing under its title, kept on one page; its title and table instead where it would not fit on one. */
function drawing(L: Layout, b: Extract<Block, { kind: 'drawing' }>, entries: string[]) {
  const d = b.drawing, plan = PLANS[d.kind](L, d as never), title = wrap(d.title, 'B', TYPE.key, L.w), head = title.length * 18 + 7;
  if (head + plan.h > TOP - BOTTOM - 20) { b.plain.forEach((x, i) => block(L, x, b.plain[i + 1], entries)); return; }
  L.art(b, () => {
  L.y -= 12.5;
  L.room(head + plan.h);
  title.forEach((line, i) => L.text(L.x, L.y - TYPE.key - i * 18, line, 'B', TYPE.key));
  L.y -= head;
  plan.draw(L.y);
  L.y -= plan.h + 8;
  });
}

/** The steps as boxes left to right (six to a row at most), an arrow between each; the slowest on the warning tint. */
function flow(L: Layout, d: Kind<'flow'>): Plan {
  const n = d.steps.length, per = Math.ceil(n / Math.ceil(n / 6)), arrow = 14, pad = 6, w = (L.w - (per - 1) * arrow) / per, tw = w - 2 * pad;
  const boxes = d.steps.map((s) => ({ s, name: wrap(s.name, 'B', 8.5, tw), does: wrap(s.does, 'R', 7.5, tw), flag: s.flag ? wrap(s.flag, 'B', 7, tw) : [] }));
  const hOf = (x: (typeof boxes)[number]) => 2 * pad + x.name.length * 12.5 + (x.does.length ? 2 + x.does.length * 12.5 : 0) + (x.flag.length ? 3 + x.flag.length * 12.5 : 0);
  const rows = Array.from({ length: Math.ceil(n / per) }, (_, r) => boxes.slice(r * per, (r + 1) * per)), hs = rows.map((r) => Math.max(...r.map(hOf)));
  return {
    h: hs.reduce((a, b) => a + b, 0) + (rows.length - 1) * 10,
    draw: (top) => rows.forEach((row, r) => {
      const t = top - hs.slice(0, r).reduce((a, b) => a + b + 10, 0), h = hs[r];
      row.forEach((x, i) => {
        const left = L.x + i * (w + arrow);
        L.ops.push(x.s.mark ? box(left, t, w, h, WARN_TINT, MARIGOLD) : box(left, t, w, h, SHADE));
        let y = t - pad - 8;
        for (const line of x.name) { L.text(left + pad, y, line, 'B', 8.5); y -= 12.5; }
        y -= 1.5;
        for (const line of x.does) { L.text(left + pad, y, line, 'R', 7.5, MUTED); y -= 12.5; }
        y -= 2;
        for (const line of x.flag) { L.text(left + pad, y, line, 'B', 7, WARN); y -= 12.5; }
        if (i < row.length - 1) { const ax = left + w + 3.5, mid = t - h / 2; L.ops.push(`${ARROW} ${num(ax)} ${num(mid + 4)} m ${num(ax)} ${num(mid - 4)} l ${num(ax + 7)} ${num(mid)} l f`); }
      });
    }),
  };
}

/** A column for each level, firmer to looser: its name over a band shaded from navy to light, its buyers as cards under it. */
function firmness(L: Layout, d: Kind<'firmness'>): Plan {
  // On a phone the levels stand one under the other, firmest first, each as wide as the column.
  const fold = L.phone, k = d.levels.length, gap = 6, pad = 6, cw = fold ? L.w : (L.w - (k - 1) * gap) / k, tw = cw - 2 * pad, strip = d.axis ? 15 : 0;
  const heads = d.levels.map((l) => ({ name: wrap(l.name, 'B', 8.5, tw), means: l.means ? wrap(l.means, 'R', 7, tw) : [] }));
  const headHs = heads.map((x) => 2 * pad + x.name.length * 12.5 + x.means.length * 12.5), tallest = Math.max(...headHs);
  const cards = d.levels.map((l) => l.cards.map((c) => ({ who: wrap(c.who, 'B', 8, tw), said: wrap(c.said, 'R', 7.5, tw), date: c.date })));
  const cardH = (c: (typeof cards)[number][number]) => 2 * pad - 1 + c.who.length * 12.5 + c.said.length * 12.5 + (c.date ? 12.5 : 0);
  const colH = cards.map((cs) => cs.reduce((a, c) => a + cardH(c) + 4, 0));
  // From navy (the firmest) to a light grey-blue (the loosest): white words on the dark half, ink on the light.
  const tint = (i: number) => { const t = k > 1 ? i / (k - 1) : 0, c = [0.11, 0.2, 0.36].map((v, j) => v + ([0.86, 0.88, 0.92][j] - v) * t); return { fill: `${c.map(num).join(' ')} rg`, dark: t < 0.5 }; };
  return {
    h: fold ? 2 * strip + headHs.reduce((a, x, i) => a + x + 4 + colH[i] + 4, 0) : strip + tallest + 4 + Math.max(...colH),
    draw: (top) => {
      if (d.axis && fold) d.axis.forEach((s, i) => L.text(L.x, i ? top - 2 * strip - headHs.reduce((a, x, j) => a + x + 8 + colH[j], 0) + 6 : top - 8, s, 'B', 7.5, MUTED));
      else if (d.axis) {
        const [a, b] = d.axis, x1 = L.x + textWidth(a, 'B', 7.5) + 6, x2 = L.x + L.w - textWidth(b, 'B', 7.5) - 6;
        L.text(L.x, top - 8, a, 'B', 7.5, MUTED);
        L.right(L.x + L.w, top - 8, b, 'B', 7.5, MUTED);
        L.ops.push(`q 0.6 G 0.6 w ${num(x1)} ${num(top - 5.5)} m ${num(x2 - 5)} ${num(top - 5.5)} l S Q`, `${ARROW} ${num(x2 - 6)} ${num(top - 2.5)} m ${num(x2 - 6)} ${num(top - 8.5)} l ${num(x2)} ${num(top - 5.5)} l f`);
      }
      d.levels.forEach((_, i) => {
        const x = fold ? L.x : L.x + i * (cw + gap), t0 = top - strip - (fold ? headHs.slice(0, i).reduce((a, h, j) => a + h + 8 + colH[j], 0) : 0), headH = fold ? headHs[i] : tallest, { fill, dark } = tint(i);
        L.ops.push(box(x, t0, cw, headH, fill));
        let y = t0 - pad - 9;
        for (const line of heads[i].name) { L.text(x + pad, y, line, 'B', 8.5, dark ? '1 g' : INK); y -= 12.5; }
        for (const line of heads[i].means) { L.text(x + pad, y, line, 'R', 7, dark ? '0.86 0.89 0.94 rg' : INK); y -= 12.5; }
        let ct = t0 - headH - 4;
        for (const c of cards[i]) {
          const h = cardH(c);
          L.ops.push(box(x, ct, cw, h, '1 g', '0.75 G'));
          let cy = ct - pad - 9;
          for (const line of c.who) { L.text(x + pad, cy, line, 'B', 8); cy -= 12.5; }
          for (const line of c.said) { L.text(x + pad, cy, line, 'R', 7.5); cy -= 12.5; }
          if (c.date) L.text(x + pad, cy - 0.5, c.date, 'R', 7, MUTED);
          ct -= h + 4;
        }
      });
    },
  };
}

/** A long timeline's ticks (UX-77.2): past ten months a name a month runs into the next ("MayJun") and the years into
 *  each other ("20262027"), so only some months are named, each with its year ("Dec '26"): the first, the last, and the
 *  quarter ends between them that stand clear of both and of each other; half-years, then years, where quarters would
 *  touch. Each tick is its column `i`, its words and where they start; none starts before `x0` or ends past `right`. */
export const TICK_SIZE = 8.5, TICK_GAP = 6;
export function timelineTicks(months: [string, string][], x0: number, right: number): { i: number; text: string; x: number; w: number }[] {
  const m = months.length, cw = (right - x0) / m;
  let year = '';
  const all = months.map(([name, y], i) => {
    year = y || year;
    const text = year ? `${name} ’${year.slice(-2)}` : name, w = textWidth(text, 'B', TICK_SIZE);
    return { i, name, text, w, x: Math.min(right - w, Math.max(x0, x0 + (i + 0.5) * cw - w / 2)) };
  });
  const clear = (a: (typeof all)[number], b: (typeof all)[number]) => a.x + a.w + TICK_GAP <= b.x || b.x + b.w + TICK_GAP <= a.x;
  const ends = m > 1 ? [all[0], all[m - 1]] : [all[0]];
  for (const every of [['Mar', 'Jun', 'Sep', 'Dec'], ['Mar', 'Sep'], ['Dec'], []]) {
    const kept = [...ends];
    // From the first month on: a tick that would touch one already kept (the ends first) is left out.
    for (const c of all.slice(1, -1)) if (every.includes(c.name) && kept.every((k) => clear(k, c))) kept.push(c);
    const inOrder = kept.sort((p, q) => p.i - q.i), wanted = all.slice(1, -1).filter((c) => every.includes(c.name)).length;
    // Quarters hold while most of them fit; where the columns are so narrow that few do, the wider step reads evenly.
    if (inOrder.length - ends.length >= Math.ceil(wanted / 2) || !every.length) return inOrder.map(({ i, text, x, w }) => ({ i, text, x, w }));
  }
  return [];
}
/** More than ten months from the first to the last: named by ticks, never a name a month. */
const LONG_TIMELINE = 11;

/** Months across, shaded in turn; each row's label and its "when" as written, a bar over its months or a dot on its day. */
function timeline(L: Layout, d: Kind<'timeline'>): Plan {
  // On a phone each row's name runs the whole column, its track on a line of its own under it.
  const fold = L.phone, label = fold ? 0 : 170, m = d.months.length, cw = (L.w - label) / m, x0 = L.x + label, head = 30, ms = 10, room = fold ? L.w : label - 12;
  const ticks = m > LONG_TIMELINE || (fold && cw < 30) ? timelineTicks(d.months, x0, L.x + L.w) : undefined;
  const rows = d.rows.map((r) => ({ r, label: wrap(r.label, r.mark ? 'B' : 'R', 8.5, room), when: wrap(r.when, 'R', 7, room) }));
  const hOf = (x: (typeof rows)[number]) => Math.max(24, 7 + x.label.length * 12.5 + x.when.length * 12.5 + 3) + (fold && x.r.at ? 14 : 0), hs = rows.map(hOf), body = hs.reduce((a, b) => a + b, 0);
  return {
    h: head + body,
    draw: (top) => {
      d.months.forEach(([name, year], i) => {
        const cx = x0 + (i + 0.5) * cw;
        if (i % 2 === 0) L.shade(x0 + i * cw, top - head + 4, cw, body + 4, '0.955 g');
        if (ticks) return;
        L.text(cx - textWidth(name, 'B', ms) / 2, top - 9, name, 'B', ms, MUTED);
        if (year) L.text(cx - textWidth(year, 'R', ms) / 2, top - 22, year, 'R', ms, MUTED);
      });
      // A named month's own mark over its column, so the eye finds which column the words name.
      ticks?.forEach((k) => {
        L.text(k.x, top - 12, k.text, 'B', TICK_SIZE, MUTED);
        L.ops.push(`q ${HAIR} 0.6 w ${num(x0 + (k.i + 0.5) * cw)} ${num(top - 17)} m ${num(x0 + (k.i + 0.5) * cw)} ${num(top - 23)} l S Q`);
      });
      let t = top - head;
      rows.forEach((x, i) => {
        const h = hs[i], mid = fold ? t - h + 9 : t - 10;
        L.ops.push(`q ${HAIR} 0.4 w ${num(L.x)} ${num(t)} m ${num(L.x + L.w)} ${num(t)} l S Q`);
        let y = t - 13;
        for (const line of x.label) { L.text(L.x, y, line, x.r.mark ? 'B' : 'R', 8.5); y -= 12.5; }
        for (const line of x.when) { L.text(L.x, y + 1, line, 'R', 7, MUTED); y -= 12.5; }
        const at = x.r.at;
        if (at && x.r.event) L.ops.push(`q ${x.r.mark ? GOOD : NAVY} ${circle(x0 + (at[0] + 0.5) * cw, mid, 4.2)} f Q`);
        else if (at) L.ops.push(`${BAR_B} ${num(x0 + at[0] * cw + 2)} ${num(mid - 4)} ${num((at[1] - at[0] + 1) * cw - 4)} 8 re f`);
        t -= h;
      });
    },
  };
}

/** The price bands on one scale from nought, each with its price as written; our prices as marigold lines across them. */
function bands(L: Layout, d: Kind<'bands'>): Plan {
  // On a phone a band's name runs the whole column, its price and its track under it (`drop`).
  const fold = L.phone, label = fold ? 0 : 170, room = fold ? L.w : label - 12, x0 = L.x + label, span = L.w - label - 4, markH = d.marks.length ? d.marks.length * 13 + 4 : 0;
  // An open band ("Above ₹400 a kg") gets a third past its start, so it reads as running on rather than as a sliver.
  const most = Math.max(1, ...d.rows.flatMap((r) => (r.open ? [r.lo * 1.35] : [r.lo * 1.15, r.hi * 1.15])), ...d.marks.map((m) => m.value * 1.15));
  const at = (v: number) => x0 + (Math.max(0, v) / most) * span;
  const rows = d.rows.map((r) => ({ r, label: wrap(r.label, 'B', 8.5, room), how: r.how ? wrap(r.how, 'R', 7, room) : [] })), drop = rows.map((x) => (fold ? x.label.length * 12.5 + x.how.length * 12.5 + 2 : 0));
  const hs = rows.map((x, i) => (fold ? drop[i] + 30 : Math.max(32, 6 + x.label.length * 12.5 + x.how.length * 12.5 + 4))), body = hs.reduce((a, b) => a + b, 0);
  const tops = hs.map((_, i) => hs.slice(0, i).reduce((a, b) => a + b, 0));
  return {
    h: markH + body,
    draw: (top) => {
      const b0 = top - markH, end = b0 - body;
      // The tracks and bars, then the marks' lines over them, then the words on white so no line crosses a price.
      rows.forEach(({ r }, i) => {
        const t = b0 - tops[i] - drop[i], lo = at(r.lo), hi = r.open ? x0 + span : Math.max(at(r.hi), lo + 3);
        L.ops.push(`0.95 g ${num(x0)} ${num(t - 22)} ${num(span)} 8 re f`);
        if (r.open) {
          const solid = Math.max(3, hi - lo - 3 * 9);
          L.ops.push(`${BAR_B} ${num(lo)} ${num(t - 22)} ${num(solid)} 8 re f`);
          FADE.forEach((f, k) => L.ops.push(`${f} ${num(lo + solid + k * 9)} ${num(t - 22)} 9 8 re f`));
        } else L.ops.push(`${BAR_B} ${num(lo)} ${num(t - 22)} ${num(hi - lo)} 8 re f`);
        L.ops.push(`q ${HAIR} 0.4 w ${num(L.x)} ${num(b0 - tops[i] - hs[i])} m ${num(L.x + L.w)} ${num(b0 - tops[i] - hs[i])} l S Q`);
      });
      d.marks.forEach((mk, i) => {
        const mx = at(mk.value), base = top - 10 - i * 13;
        L.ops.push(`q ${MARIGOLD} 1.4 w ${num(mx)} ${num(base + 6)} m ${num(mx)} ${num(end + 2)} l S Q`);
      });
      rows.forEach((x, i) => {
        const { r } = x, t = b0 - tops[i], tw = textWidth(r.text, 'R', 7.5), tx = Math.min(at(r.lo), x0 + span - tw);
        let y = t - 11;
        for (const line of x.label) { L.text(L.x, y, line, 'B', 8.5); y -= 12.5; }
        for (const line of x.how) { L.text(L.x, y + 1, line, 'R', 7, MUTED); y -= 12.5; }
        L.shade(tx - 2, t - drop[i] - 2.5, tw + 4, 9.5, '1 g');
        L.text(tx, t - drop[i] - 9.5, r.text, 'R', 7.5);
      });
      // Each mark named on a line of its own above the bands, its line running from there down through them all.
      d.marks.forEach((mk, i) => {
        const mx = at(mk.value), w = textWidth(`${mk.label}  ${mk.text}`, 'B', 7.5), base = top - 10 - i * 13;
        const tx = mx + 4 + w <= L.x + L.w ? mx + 4 : mx - 4 - w;
        L.text(tx, base, mk.label, 'B', 7.5, TAG);
        L.text(tx + textWidth(`${mk.label}  `, 'B', 7.5), base, mk.text, 'B', 7.5);
      });
    },
  };
}

/** A frame for each photograph, three to a row: dashed, hatched, its caption and the line under it in the middle. */
function frames(L: Layout, d: Kind<'frames'>): Plan {
  const gap = 10, w = (L.w - 2 * gap) / 3, fh = 92, n = d.items.length, rows = Math.ceil(n / 3);
  return {
    h: rows * fh + (rows - 1) * gap,
    draw: (top) => d.items.forEach((it, i) => {
      const x = L.x + (i % 3) * (w + gap), t = top - Math.floor(i / 3) * (fh + gap);
      const cap = it.caption ? wrap(it.caption, 'B', 8.5, w - 24).slice(0, 3) : [], note = wrap(it.note, 'R', 7.5, w - 24).slice(0, 2);
      const hatch = Array.from({ length: Math.ceil((w + fh) / 9) }, (_, k) => { const s = x - fh + k * 9; return `${num(s)} ${num(t - fh)} m ${num(s + fh)} ${num(t)} l`; }).join(' ');
      L.ops.push(`q ${LIGHT} ${num(x)} ${num(t - fh)} ${num(w)} ${num(fh)} re f ${num(x)} ${num(t - fh)} ${num(w)} ${num(fh)} re W n 0.9 G 0.4 w ${hatch} S Q`);
      const th = cap.length * 12.5 + note.length * 12.5 + 10, ty = t - (fh - th) / 2;
      L.ops.push(box(x + 8, ty, w - 16, th, LIGHT));
      L.ops.push(`q 0.6 G 0.7 w [3 2] 0 d ${num(x)} ${num(t - fh)} ${num(w)} ${num(fh)} re S Q`);
      let y = ty - 5 - 8;
      for (const line of cap) { L.text(x + (w - textWidth(line, 'B', 8.5)) / 2, y, line, 'B', 8.5); y -= 12.5; }
      for (const line of note) { L.text(x + (w - textWidth(line, 'R', 7.5)) / 2, y, line, 'R', 7.5, MUTED); y -= 12.5; }
    }),
  };
}

const PLANS: { [K in Drawing['kind']]: (L: Layout, d: Kind<K>) => Plan } = { flow, firmness, timeline, bands, frames };

// ---- A plan of rooms to scale (PLAN1) ----

const rgbOf = (hex: string) => [0, 2, 4].map((i) => num(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');

/** One floor under its name, kept on one page, drawn at its scale from the text's left edge: the rooms, walls, doors and
 * windows as the page draws them (drawing.ts), in the paper's greys (plan-sheet.ts), each label on a white halo. */
function planFloor(L: Layout, given: PlanFloor) {
  // On a phone the whole plan stands in the column, smaller; never half of it.
  const f = L.phone && given.w * given.px > L.w ? { ...given, px: L.w / given.w } : given;
  const head = f.name ? 22 : 0, h = f.h * f.px;
  L.y -= 10;
  L.room(head + h);
  if (f.name) { L.text(L.x, L.y - TYPE.key, f.name, 'B', TYPE.key); L.y -= head; }
  const top = L.y, X = (x: number) => num(L.x + x), Y = (y: number) => num(top - y);
  const path = (segs: Seg[]) => segs.map((s) => (s.k === 'Z' ? 'h' : s.k === 'M' ? `${X(s.x)} ${Y(s.y)} m` : s.k === 'L' ? `${X(s.x)} ${Y(s.y)} l` : `${X(s.x1)} ${Y(s.y1)} ${X(s.x2)} ${Y(s.y2)} ${X(s.x)} ${Y(s.y)} c`)).join(' ');
  for (const m of f.marks) {
    if (m.t === 'text') {
      const t = textAt(m, f.px), color = `${rgbOf(inkOf(m.c).fill ?? '1A1A1A')} rg`, at = `${X(t.x)} ${Y(t.y)} Td <${hex(m.text)}> Tj`;
      L.ops.push(`q 1 G 2.4 w 1 j BT 1 Tr /F${t.font === 'B' ? 2 : 1} ${num(t.size)} Tf ${at} ET Q`, `BT ${color} /F${t.font === 'B' ? 2 : 1} ${num(t.size)} Tf ${at} ET`);
      L.marks?.push({ at: L.ops.length - 1, x: L.x + t.x, y: top - t.y, t: m.text, font: t.font, size: t.size, color, end: false, spacing: 0, halo: true });
      continue;
    }
    const ink = inkOf(m.c), segs = marksSegs(m, f.px);
    if (!segs.length) continue;
    const style = [ink.fill ? `${rgbOf(ink.fill)} rg` : '', ink.stroke ? `${rgbOf(ink.stroke)} RG ${num(ink.width ?? 0.5)} w` : '', ink.square ? '2 J' : '', ink.dash ? `[${ink.dash.map(num).join(' ')}] 0 d` : ''].filter(Boolean).join(' ');
    L.ops.push(`q ${style} ${path(segs)} ${ink.fill && ink.stroke ? 'B' : ink.fill ? 'f' : 'S'} Q`);
  }
  L.y -= h + 6;
}
