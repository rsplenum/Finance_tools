/**
 * Pages for the downloaded documents (doc.ts): A4, laid out once for the PDF (pdf.ts), whose page numbers the Word copy's
 * contents also shows. Text in the embedded face (face.ts), rules, shaded boxes and strips, facts two to a line, a chart
 * of bars, and tables whose rows continue on the next page with their header, and whose columns split into further
 * tables when there are too many for the width. Pure: drawing operators in memory, no DOM.
 */
import { limitScale, noteOf, type Block, type Chart, type Cover, type Doc, type Limits, type Part, type Row, type Table, type Test } from './doc';
import { levelShare } from '../worked/level-scale';
import { glyphs, textWidth, wrap, type Font } from './face';

// ---- Pages ----

export const PAGE_W = 595.28, PAGE_H = 841.89, LEFT = 42, WIDTH = PAGE_W - 2 * LEFT, TOP = PAGE_H - 60, BOTTOM = 60;
export const INK = '0.1 g', MUTED = '0.33 g', SHADE = '0.925 g', NAVY = '0.11 0.2 0.36 rg', NAVY_LINE = '0.11 0.2 0.36 RG';
export const num = (x: number) => String(Math.round(x * 100) / 100);
/** Text as the face's glyph numbers, two bytes each (Identity-H). */
const hex = (t: string) => glyphs(t).map((g) => g.toString(16).padStart(4, '0')).join('');

export class Layout {
  pages: string[][] = [];
  y = TOP;
  /** Pages without the running header and footer (a cover). */
  bare = new Set<number>();
  /** Where the contents' lines go, drawn once every part's page is known, and their size. */
  contents?: { page: number; ys: number[]; size: number };
  /** Each part's top: its page and the height its first line starts at (a bookmark's and a contents link's target). */
  tops = new Map<Part, { page: number; y: number }>();
  /** A document of numbered sections: an annex's (small) title in navy over a rule, kept with what follows. */
  sectioned = false;
  /** A new layout, or one that draws on pages already laid out. */
  constructor(pages?: string[][]) { if (pages) this.pages = pages; else this.newPage(); }
  newPage() { this.pages.push([]); this.y = TOP; }
  get ops() { return this.pages[this.pages.length - 1]; }
  /** A new page unless `h` more points fit on this one. */
  room(h: number) { if (this.y - h < BOTTOM && this.y < TOP) this.newPage(); }
  /** `spacing`: extra points between letters (a cover's kicker). */
  text(x: number, baseline: number, t: string, font: Font, size: number, color = INK, spacing = 0) {
    this.ops.push(`BT ${color} /F${font === 'B' ? 2 : 1} ${num(size)} Tf${spacing ? ` ${num(spacing)} Tc` : ''} ${num(x)} ${num(baseline)} Td <${hex(t)}> Tj${spacing ? ' 0 Tc' : ''} ET`);
  }
  right(x: number, baseline: number, t: string, font: Font, size: number, color = INK) {
    this.text(x - textWidth(t, font, size), baseline, t, font, size, color);
  }
  /** A word across the page from its lower left, centred, faint (pdf.ts gives the page the /WM see-through state). */
  watermark(t: string) {
    const size = 96, a = Math.atan2(PAGE_H, PAGE_W) * 0.8, c = Math.cos(a), s = Math.sin(a), w = textWidth(t, 'B', size), h = size * 0.7;
    // The word's middle on the page's middle: back half its width along the slope, and down half its capitals across it.
    const x = PAGE_W / 2 - (w / 2) * c + (h / 2) * s, y = PAGE_H / 2 - (w / 2) * s - (h / 2) * c;
    this.ops.push(`q /WM gs BT 0.11 0.2 0.36 rg /F2 ${size} Tf ${num(c)} ${num(s)} ${num(-s)} ${num(c)} ${num(x)} ${num(y)} Tm <${hex(t)}> Tj ET Q`);
  }
  rule(x1: number, x2: number, y: number, width = 0.5, gray = 0.6) {
    this.ops.push(`${gray} G ${width} w ${num(x1)} ${num(y)} m ${num(x2)} ${num(y)} l S`);
  }
  /** A filled band from the top `y` down `h` points. */
  shade(x: number, y: number, w: number, h: number, fill = SHADE) {
    this.ops.push(`${fill} ${num(x)} ${num(y - h)} ${num(w)} ${num(h)} re f`);
  }
  /** Lines of text from the cursor down, each on the page it fits. */
  lines(lines: string[], x: number, size: number, font: Font = 'R', color = INK) {
    const lh = size * 1.38;
    for (const line of lines) {
      this.room(lh);
      this.text(x, this.y - size, line, font, size, color);
      this.y -= lh;
    }
  }
}

const SIZE = 9.5, LH = SIZE * 1.38;
/** A table this short (its header and rows) is kept on one page, with its heading; a longer one runs on. */
const KEEP = (TOP - BOTTOM) * 0.6;

/** The cover: the kind of document, the name large, what it is for, and its facts at the foot; then a new page. */
function cover(L: Layout, c: Cover) {
  L.bare.add(L.pages.length - 1);
  L.shade(0, PAGE_H, PAGE_W, 10, NAVY);
  let y = PAGE_H - 170;
  L.text(LEFT, y, c.kicker.toUpperCase(), 'B', 10, NAVY, 2);
  y -= 16;
  L.ops.push(`${NAVY_LINE} 2 w ${num(LEFT)} ${num(y)} m ${num(LEFT + 46)} ${num(y)} l S`);
  y -= 22;
  for (const line of wrap(c.title, 'B', 30, WIDTH)) { L.text(LEFT, y - 26, line, 'B', 30); y -= 37; }
  if (c.sub) for (const line of wrap(c.sub, 'R', 14, WIDTH)) { L.text(LEFT, y - 16, line, 'R', 14, MUTED); y -= 20; }
  y -= 18;
  for (const t of c.lines) for (const line of wrap(t, 'R', 11, WIDTH)) { L.text(LEFT, y - 11, line, 'R', 11); y -= 16; }
  // The facts at the foot, above any mark: a rule, then each name and its value.
  const key = 110, rows = c.facts.map(([k, v]) => ({ k, v: wrap(v, 'R', 10, WIDTH - key) }));
  const markH = c.mark ? 18 + 13 * (1 + wrap(c.mark.text, 'R', 9.5, WIDTH - 24).length) : 0;
  let f = BOTTOM + 20 + (markH ? markH + 22 : 0) + rows.reduce((a, r) => a + r.v.length * 14 + 5, 0);
  L.rule(LEFT, LEFT + WIDTH, f + 12, 0.6, 0.6);
  for (const r of rows) {
    L.text(LEFT, f - 10, r.k, 'R', 10, MUTED);
    r.v.forEach((t, i) => L.text(LEFT + key, f - 10 - i * 14, t, 'R', 10));
    f -= r.v.length * 14 + 5;
  }
  if (c.mark) {
    const top = BOTTOM + 20 + markH, lines = wrap(c.mark.text, 'R', 9.5, WIDTH - 24);
    L.ops.push(`1 0.96 0.86 rg 0.85 0.62 0.2 RG 0.8 w ${num(LEFT)} ${num(top - markH)} ${num(WIDTH)} ${num(markH)} re B`);
    L.text(LEFT + 12, top - 9 - 10, c.mark.title, 'B', 10.5);
    lines.forEach((t, i) => L.text(LEFT + 12, top - 9 - 10 - 15 - i * 13, t, 'R', 9.5));
  }
  L.newPage();
}

/** One block from the cursor down; `next` lets a heading stay with the table after it; `entries`, the contents' lines. */
function block(L: Layout, b: Block, next: Block | undefined, entries: string[]) {
  switch (b.kind) {
    case 'cover':
      cover(L, b);
      return;
    case 'contents': {
      // Whole, a page of its own after a cover; compact, a short list on page 1. Each line links to its part.
      const [head, size, gap] = b.compact ? [12, SIZE, 16] : [17, 11, 24];
      if (b.compact) { L.y -= 9; L.room(head + 12 + entries.length * gap); }
      L.text(LEFT, L.y - head, b.title, 'B', head);
      L.y -= head * (b.compact ? 1.8 : 2.35);
      L.contents = { page: L.pages.length - 1, ys: entries.map((_, i) => L.y - size - i * gap), size };
      L.y -= entries.length * gap;
      return;
    }
    case 'title': {
      const size = b.small ? 14 : 17;
      const navy = b.small && L.sectioned;
      if (navy) L.room(size * 1.3 + 90);
      for (const line of wrap(b.text, 'B', size, WIDTH)) { L.text(LEFT, L.y - size, line, 'B', size, navy ? NAVY : INK); L.y -= size * 1.3; }
      if (navy) { L.y -= 1; L.ops.push(`${NAVY_LINE} 0.8 w ${num(LEFT)} ${num(L.y)} m ${num(LEFT + WIDTH)} ${num(L.y)} l S`); L.y -= 6; }
      L.y -= 3;
      if (b.sub) L.lines(wrap(b.sub, 'R', 10.5, WIDTH), LEFT, 10.5, 'R', MUTED);
      L.y -= 8;
      return;
    }
    case 'heading': {
      L.y -= 9;
      // Never the last line of a page, and on the same page as a short table after it.
      const table = next?.kind === 'table' ? groupHeight(next.table) : 0;
      L.room(18 + (table && table < KEEP ? table : 3 * LH));
      L.text(LEFT, L.y - 12, b.text, 'B', 12);
      L.y -= 19;
      return;
    }
    case 'text': {
      const size = b.small ? 8 : SIZE;
      L.lines(wrap(b.text, 'R', size, WIDTH), LEFT, size, 'R', b.small ? MUTED : INK);
      L.y -= 3;
      return;
    }
    case 'list': {
      const size = b.small ? 8 : SIZE, lh = size * 1.38;
      for (const item of b.items) {
        const lines = wrap(item, 'R', size, WIDTH - 11);
        lines.forEach((line, i) => {
          L.room(lh);
          if (!i) L.text(LEFT + 1, L.y - size, '•', 'R', size, b.small ? MUTED : INK);
          L.text(LEFT + 11, L.y - size, line, 'R', size, b.small ? MUTED : INK);
          L.y -= lh;
        });
        L.y -= 1.5;
      }
      L.y -= 3;
      return;
    }
    case 'pairs': {
      const key = 132;
      for (const [k, v] of b.pairs) {
        const kl = wrap(k, 'R', SIZE, key - 10), vl = wrap(v, 'R', SIZE, WIDTH - key), n = Math.max(kl.length, vl.length);
        L.room(Math.min(n, 3) * LH);
        for (let i = 0; i < n; i++) {
          L.room(LH);
          if (kl[i]) L.text(LEFT, L.y - SIZE, kl[i], 'R', SIZE, MUTED);
          if (vl[i]) L.text(LEFT + key, L.y - SIZE, vl[i], 'R', SIZE);
          L.y -= LH;
        }
        L.y -= 2;
      }
      L.y -= 3;
      return;
    }
    case 'facts': {
      // Two to a line: each fact's name in a column of its own, its value beside it; one fact alone runs across.
      const key = 78, half = WIDTH / 2;
      for (const line of b.lines) {
        // More than two to a line would run off the page, its figures lost (FILM6 found the schedule's paper cut so).
        if (line.length > 2) throw new Error(`A line of facts holds ${line.length}: two at most (${line.map(([k]) => k).join(', ')}).`);
        const cols = line.map(([k, v], i) => {
          const x = LEFT + i * half, w = line.length > 1 ? half - key - 8 : WIDTH - key;
          return { x, k: wrap(k, 'R', SIZE, key - 6), v: wrap(v, 'R', SIZE, w) };
        });
        const n = Math.max(...cols.map((c) => Math.max(c.k.length, c.v.length)));
        L.room(n * LH);
        for (const c of cols) {
          c.k.forEach((t, i) => L.text(c.x, L.y - SIZE - i * LH, t, 'R', SIZE, MUTED));
          c.v.forEach((t, i) => L.text(c.x + key, L.y - SIZE - i * LH, t, 'R', SIZE));
        }
        L.y -= n * LH + 1.5;
      }
      L.y -= 4;
      return;
    }
    case 'figures': {
      // A shaded strip: each figure's name, the figure in large bold, the lender's level and its note.
      const pad = 8, w = WIDTH / Math.max(1, b.items.length);
      const notes = b.items.map((f) => [...(f.level ? wrap(f.level, 'B', 8, w - 2 * pad) : []), ...(f.note ? wrap(f.note, 'R', 8, w - 2 * pad) : [])]);
      const h = 2 * pad + 11 + 17 + 10.5 * Math.max(0, ...notes.map((n) => n.length));
      L.y -= 6;
      L.room(h + 6);
      L.shade(LEFT, L.y, WIDTH, h);
      b.items.forEach((f, i) => {
        const x = LEFT + i * w + pad;
        L.text(x, L.y - pad - 8, f.label, 'R', 8, MUTED);
        L.text(x, L.y - pad - 11 - 13, f.value, 'B', 14);
        const level = f.level ? wrap(f.level, 'B', 8, w - 2 * pad).length : 0;
        notes[i].forEach((t, k) => L.text(x, L.y - pad - 28 - 8 - k * 10.5, t, k < level ? 'B' : 'R', 8, k < level ? INK : MUTED));
      });
      L.y -= h + 8;
      return;
    }
    case 'box': {
      const pad = 8, items = b.items.map((i) => wrap(i, 'R', SIZE, WIDTH - 2 * pad - 11));
      const h = 2 * pad + LH * (1 + items.reduce((a, l) => a + l.length, 0));
      L.room(h + 6);
      L.ops.push(`1 0.96 0.86 rg 0.85 0.62 0.2 RG 0.8 w ${num(LEFT)} ${num(L.y - h)} ${num(WIDTH)} ${num(h)} re B`);
      let y = L.y - pad;
      L.text(LEFT + pad, y - SIZE, b.title, 'B', SIZE);
      y -= LH;
      for (const lines of items) lines.forEach((line, i) => {
        if (!i) L.text(LEFT + pad + 1, y - SIZE, '•', 'R', SIZE);
        L.text(LEFT + pad + 11, y - SIZE, line, 'R', SIZE);
        y -= LH;
      });
      L.y -= h + 8;
      return;
    }
    case 'table':
      L.y -= 4;
      table(L, b.table);
      return;
    case 'tests':
      tests(L, b.title, b.targetName, b.items, b.said);
      return;
    case 'limits':
      limits(L, b.limits);
      return;
    case 'chart':
      if (b.chart.kind === 'level') levelChart(L, b.chart);
      else if (b.chart.kind === 'cover') coverChart(L, b.chart);
      else chart(L, b.chart);
      return;
    case 'signature':
      L.y -= 18;
      L.room(b.lines.length * 1.6 * LH);
      for (const line of b.lines) {
        if (line) L.text(LEFT, L.y - SIZE, line, 'R', SIZE);
        L.y -= 1.6 * LH;
      }
  }
}

// ---- A chart: two bars a year, like the page's (Bars.tsx) ----

const BAR_A = '0.1 g', BAR_B = '0.62 0.65 0.7 rg', COVER_CASH = '0.8 0.82 0.86 rg', WARN_CASH = '0.96 0.8 0.55 rg', WARN_TINT = '1 0.96 0.86 rg', WARN = '0.6 0.36 0 rg';

/** Each year's two amounts as bars from a common start, the figure at each bar's end, the tightest year shaded and named. */
function chart(L: Layout, c: Chart) {
  // The label column fits the longest label (a stage's name) and the note under it (a break-even share: cut, it lost its
  // figure, PAPER2a review), never under a year's 76 pt.
  const label = Math.min(150, Math.max(76, ...c.rows.map((r) => Math.max(textWidth(r.label, 'B', 8.5), noteOf(c, r) ? textWidth(noteOf(c, r), 'B', 7) : 0) + 8))), room = 64, most = Math.max(1, ...c.rows.flatMap((r) => r.values)), span = WIDTH - label - room;
  const bar = c.rows.length > 10 ? 5 : 7, gap = 2, row = 2 * bar + gap + (c.rows.length > 10 ? 6 : 9);
  L.y -= 10;
  L.room(16 + 16 + Math.min(c.rows.length, 6) * row);
  L.text(LEFT, L.y - 11, c.title, 'B', 11);
  L.right(LEFT + WIDTH, L.y - 11, c.unit, 'R', 8, MUTED);
  L.y -= 19;
  // The key: a swatch and a name for each bar.
  let x = LEFT;
  c.names.forEach((name, i) => {
    L.ops.push(`${i ? BAR_B : BAR_A} ${num(x)} ${num(L.y - 7.5)} 10 5 re f`);
    L.text(x + 14, L.y - 8, name, 'R', 8, MUTED);
    x += 14 + textWidth(name, 'R', 8) + 16;
  });
  L.y -= 16;
  for (const r of c.rows) {
    L.room(row);
    const top = L.y, note = noteOf(c, r);
    if (r.tight) L.shade(LEFT - 4, top + 2, WIDTH + 8, row - 2, WARN_TINT);
    L.text(LEFT, top - 8.5, r.label, r.tight ? 'B' : 'R', 8.5);
    if (note) L.text(LEFT, top - 18, wrap(note, 'B', 7, label - 6)[0], r.tight ? 'B' : 'R', 7, r.tight ? WARN : MUTED);
    r.values.forEach((v, i) => {
      const y = top - 2 - i * (bar + gap), w = Math.max(1.5, (Math.max(0, v) / most) * span);
      L.ops.push(`${i ? BAR_B : BAR_A} ${num(LEFT + label)} ${num(y - bar)} ${num(w)} ${num(bar)} re f`);
      L.text(LEFT + label + w + 4, y - bar + 0.5, r.texts[i], i ? 'R' : 'B', 7.5, i ? MUTED : INK);
    });
    L.y -= row;
  }
  L.y -= 6;
}

/**
 * A ratio a row against its benchmark (DSCR-D, after SPEC4's "Can it repay?"), on the page's scale (level-scale.ts, PAPER1f):
 * one bar from nought, the benchmark a
 * dashed rule across it (white where the bar runs past it), the figure in a column of its own so no rule crosses it.
 * The first row's level runs as one rule through every row that shares it, named once above; a row with a level of its
 * own (the average, below the years) stands apart, under a hairline, with its own rule and its level named at its end.
 */
function levelChart(L: Layout, c: Chart) {
  const first = c.rows[0], same = (r: Chart['rows'][number]) => r.texts[1] === first.texts[1] && r.values[1] === first.values[1];
  // Many rows (a long loan) close up: each note beside its year rather than under it, so page 1 keeps its other answers.
  const many = c.rows.length > 8, noteW = many ? Math.max(0, ...c.rows.map((r) => (noteOf(c, r) ? textWidth(noteOf(c, r), 'B', 7) + 6 : 0))) : 0;
  const label = Math.min(many ? 190 : 150, Math.max(70, ...c.rows.map((r) => (many ? textWidth(r.label, 'B', 8.5) + noteW : Math.max(textWidth(r.label, 'B', 8.5), textWidth(noteOf(c, r), 'B', 7)))))) + 10, fig = 34;
  const own = c.rows.filter((r) => !same(r)), lvl = own.length ? Math.max(...own.map((r) => textWidth(r.texts[1], 'R', 7.5))) + 12 : 0;
  // The page's scale (level-scale.ts): the first row's level at a fixed place, a square root above it, a cut past the cap.
  const scale = levelShare(first.values[1], c.rows.map((r) => r.values[0])), span = WIDTH - label - fig - lvl - 10, x0 = LEFT + label;
  const at = (v: number) => x0 + scale.share(Number.isFinite(v) ? v : 0) * span;
  const bar = many ? 7 : 9, row = many ? 15.5 : c.rows.some((r) => r.note || r.tight) ? 24 : 19;
  L.y -= 10;
  L.room(19 + 13 + Math.min(c.rows.length, 6) * row);
  L.text(LEFT, L.y - 11, c.title, 'B', 11);
  L.right(LEFT + WIDTH, L.y - 11, c.unit, 'R', 8, MUTED);
  L.y -= 19;
  const name = first.texts[1], w = textWidth(name, 'B', 7.5), nx = Math.min(Math.max(at(first.values[1]) - w / 2, x0), LEFT + WIDTH - fig - lvl - w);
  L.text(nx, L.y - 8, name, 'B', 7.5);
  L.y -= 13;
  c.rows.forEach((r, i) => {
    const shared = same(r);
    if (!shared && i) { L.y -= 5; L.ops.push(`q 0.8 G 0.5 w ${num(LEFT)} ${num(L.y + 2)} m ${num(LEFT + WIDTH)} ${num(L.y + 2)} l S Q`); L.y -= 3; }
    L.room(row);
    const t = L.y, note = noteOf(c, r), end = at(r.values[0]), lx = at(r.values[1]), base = t - (many ? 2.5 : 3) - bar;
    if (r.tight) L.shade(LEFT - 4, t + 1, WIDTH + 8, row - 1, WARN_TINT);
    L.text(LEFT, many ? base + 0.5 : t - 9.5, r.label, r.tight ? 'B' : 'R', 8.5);
    if (note && many) L.text(LEFT + textWidth(r.label, 'B', 8.5) + 6, base + 0.5, note, r.tight ? 'B' : 'R', 7, r.tight ? WARN : MUTED);
    else if (note) L.text(LEFT, t - 19, wrap(note, 'B', 7, label - 8)[0], r.tight ? 'B' : 'R', 7, r.tight ? WARN : MUTED);
    // Nought, the bar, then the level: ink above and below the bar, white across it where the bar runs past.
    L.ops.push(`q 0.6 G 0.6 w ${num(x0)} ${num(t)} m ${num(x0)} ${num(t - row)} l S Q`);
    L.ops.push(`${BAR_A} ${num(x0)} ${num(base)} ${num(Math.max(1.5, end - x0))} ${num(bar)} re f`);
    L.ops.push(`q 0.1 G 1 w [2.2 1.6] 0 d ${num(lx)} ${num(shared ? t : base + bar + 3)} m ${num(lx)} ${num(shared ? t - row : base - 3)} l S Q`);
    if (end > lx + 0.5) L.ops.push(`q 1 G 1 w [2.2 1.6] 0 d ${num(lx)} ${num(base + bar)} m ${num(lx)} ${num(base)} l S Q`);
    // Past the cap, the bar is cut near its end: a white slant, as on the page.
    if (scale.broken(r.values[0])) L.ops.push(`q 1 g ${num(end - 12)} ${num(base - 1)} m ${num(end - 8.5)} ${num(base - 1)} l ${num(end - 5.5)} ${num(base + bar + 1)} l ${num(end - 9)} ${num(base + bar + 1)} l f Q`);
    L.right(x0 + span + 10 + fig, base + 1.5, r.texts[0], 'B', 9.5);
    if (!shared) L.text(x0 + span + 10 + fig + 12, base + 1.5, r.texts[1], 'R', 7.5, MUTED);
    L.y -= row;
  });
  L.y -= 6;
}

/**
 * The years in one picture, as the page draws them (YearChart.tsx; Rahul, 22-11-2026, point 5): a year's cash as a light
 * bar from nought, what is due drawn dark inside it, so the bar shows how many times the dues fit in the cash; the DSCR in
 * its own column at the right; a marigold mark where the cash must reach for the benchmark. A year below it is shaded and
 * named. Its amounts, cash / due, sit just past the cash bar's end.
 */
function coverChart(L: Layout, c: Chart) {
  // Many rows: a note sits after the year on its line, so the column holds both, never a note under the bars (F-1 point 1).
  const many = c.rows.length > 8, label = Math.min(many ? 190 : 150, Math.max(64, ...c.rows.map((r) => (many
    ? textWidth(r.label, 'B', 8.5) + (noteOf(c, r) ? 6 + textWidth(noteOf(c, r), 'B', 7) : 0)
    : Math.max(textWidth(r.label, 'B', 8.5), textWidth(noteOf(c, r), 'B', 7)))))) + 10;
  const amounts = Math.max(...c.rows.map((r) => textWidth(`${r.texts[0]} / ${r.texts[1]}`, 'R', 7.5))) + 8, fig = 40;
  const span = WIDTH - label - amounts - fig, x0 = LEFT + label, lv = c.level !== undefined && Number.isFinite(c.level) ? c.level : undefined;
  const top = Math.max(1, ...c.rows.map((r) => Math.max(r.values[0], lv !== undefined ? lv * r.values[1] : 0)));
  const at = (v: number) => x0 + (Math.max(0, v) / top) * span;
  const bar = many ? 7 : 9, row = many ? 15.5 : c.rows.some((r) => r.note || r.tight) ? 24 : 19;
  L.y -= 10;
  L.room(19 + 14 + Math.min(c.rows.length, 6) * row);
  L.text(LEFT, L.y - 11, c.title, 'B', 11);
  L.right(LEFT + WIDTH, L.y - 11, c.unit, 'R', 8, MUTED);
  L.y -= 19;
  // The key: the cash, the due, and the marigold mark.
  let x = LEFT;
  c.names.forEach((name, i) => {
    L.ops.push(`${i ? BAR_A : COVER_CASH} ${num(x)} ${num(L.y - 7.5)} 12 5.5 re f`);
    L.text(x + 16, L.y - 8, name, 'R', 8, MUTED);
    x += 16 + textWidth(name, 'R', 8) + 16;
  });
  if (lv !== undefined && c.levelName) {
    L.ops.push(`q ${MARIGOLD} 1.6 w ${num(x + 1)} ${num(L.y - 2)} m ${num(x + 1)} ${num(L.y - 10)} l S Q`);
    L.text(x + 7, L.y - 8, c.levelName, 'R', 8, MUTED);
  }
  L.y -= 15;
  c.rows.forEach((r) => {
    // A note too long for the label's column runs to a second line, never cut (F-1 point 1: no word clipped, on paper too).
    const note = noteOf(c, r), lines = note && !many ? wrap(note, 'B', 7, label - 8) : [], h = row + 8 * Math.max(0, lines.length - 1);
    L.room(h);
    const t = L.y, base = t - (many ? 2.5 : 3) - bar, end = at(r.values[0]);
    if (r.tight) L.shade(LEFT - 4, t + 1, WIDTH + 8, h - 1, WARN_TINT);
    L.text(LEFT, many ? base + 0.5 : t - 9.5, r.label, r.tight ? 'B' : 'R', 8.5);
    if (note && many) L.text(LEFT + textWidth(r.label, 'B', 8.5) + 6, base + 0.5, note, r.tight ? 'B' : 'R', 7, r.tight ? WARN : MUTED);
    else lines.forEach((x, j) => L.text(LEFT, t - 19 - 8 * j, x, r.tight ? 'B' : 'R', 7, r.tight ? WARN : MUTED));
    L.ops.push(`${r.tight ? WARN_CASH : COVER_CASH} ${num(x0)} ${num(base)} ${num(Math.max(1.5, end - x0))} ${num(bar)} re f`);
    L.ops.push(`${r.tight ? WARN : BAR_A} ${num(x0)} ${num(base)} ${num(Math.max(1.5, at(r.values[1]) - x0))} ${num(bar)} re f`);
    if (lv !== undefined && r.values[1] > 0) {
      const mx = at(lv * r.values[1]);
      L.ops.push(`q 1 G 2.6 w ${num(mx)} ${num(base + bar + 2.5)} m ${num(mx)} ${num(base - 2.5)} l S Q`);
      L.ops.push(`q ${MARIGOLD} 1.6 w ${num(mx)} ${num(base + bar + 2.5)} m ${num(mx)} ${num(base - 2.5)} l S Q`);
    }
    L.text(Math.max(end, lv !== undefined ? at(lv * r.values[1]) : end) + 5, base + 1, `${r.texts[0]} / ${r.texts[1]}`, 'R', 7.5, MUTED);
    if (r.ratio) L.right(LEFT + WIDTH, base + 1, r.ratio, r.part && !r.tight ? 'R' : 'B', r.part && !r.tight ? 8.5 : 10, r.tight ? WARN : r.part ? MUTED : INK);
    L.y -= h;
  });
  L.y -= 6;
}

const bold = (r: Row): Font => (r.kind ? 'B' : 'R');

/** A table's measures: the first column's width, the others', and the groups of columns that fit the width (the Word copy splits the same way). */
export function measure(t: Table) {
  const size = t.size === 'small' ? 7.8 : 8.5, lh = size * 1.42, pad = 5;
  const body = t.rows.filter((r) => r.kind !== 'head');
  // The first column as wide as its longest name, within limits (a longer one wraps); a head row runs across the table.
  const keyW = Math.min(190, Math.max(52, textWidth(t.columns[0].label, 'B', size), ...body.map((r) => textWidth(r.cells[0]?.text ?? '', bold(r), size)))) + pad;
  const colW = t.columns.slice(1).map((c, j) => (c.wrap ? 0 : Math.max(40, textWidth(c.label, 'B', size), c.sub ? textWidth(c.sub, 'R', size - 1) : 0,
    ...body.map((r) => textWidth(r.cells[j + 1]?.text ?? '', bold(r), size))) + 2 * pad));
  // Columns of words share what the others leave, so the table fits the width.
  const shares = t.columns.slice(1).reduce((a, c) => a + (c.wrap ?? 0), 0);
  if (shares) {
    const left = WIDTH - keyW - colW.reduce((a, w) => a + w, 0);
    t.columns.slice(1).forEach((c, j) => { if (c.wrap) colW[j] = Math.max(40, Math.floor((left * c.wrap) / shares)); });
  }
  // Columns in groups that fit the width, each group a table of its own with the first column repeated.
  const groups: number[][] = [];
  let used = WIDTH;
  colW.forEach((w, j) => {
    if (used + w > WIDTH) { groups.push([]); used = keyW; }
    groups[groups.length - 1].push(j);
    used += w;
  });
  const hasSub = t.columns.some((c) => c.sub), headerH = lh * (hasSub ? 2 : 1) + 4;
  return { size, lh, pad, keyW, colW, groups, hasSub, headerH };
}

/** A row's lines: its first cell's, and each column of words'. */
const rowLines = (t: Table, r: Row, m: ReturnType<typeof measure>) => Math.max(wrap(r.cells[0]?.text ?? '', bold(r), m.size, m.keyW - m.pad).length,
  ...t.columns.slice(1).map((c, j) => (c.wrap ? wrap(r.cells[j + 1]?.text ?? '', bold(r), m.size, m.colW[j] - 2 * m.pad).length : 1)));
/** Rows as tall as their lines; a head row a line more. */
const rowHeight = (t: Table, r: Row, m: ReturnType<typeof measure>, width: number) => r.kind === 'head'
  ? wrap(r.cells[0]?.text ?? '', 'B', m.size, width - 6).length * m.lh + 6
  : rowLines(t, r, m) * m.lh + (r.kind === 'ratio' ? 6 : r.kind ? 2 : 0);

/** The height of one group of columns: the header and every row. */
function groupHeight(t: Table): number {
  const m = measure(t);
  return m.headerH + 8 + (t.unit ? 11 : 0) + t.rows.reduce((a, r) => a + rowHeight(t, r, m, WIDTH), 0);
}

function table(L: Layout, t: Table) {
  const m = measure(t), { size, lh, pad, keyW, colW, groups, hasSub } = m, whole = groupHeight(t);
  groups.forEach((g, gi) => {
    if (gi) L.y -= 12;
    if (whole < KEEP) L.room(whole);
    const spare = WIDTH - keyW - g.reduce((a, j) => a + colW[j], 0), extra = Math.max(0, Math.min(22, spare / g.length));
    const rights: number[] = [];
    g.reduce((x, j) => { rights.push(x + colW[j] + extra); return x + colW[j] + extra; }, LEFT + keyW);
    const end = rights[rights.length - 1];
    if (t.unit) { L.room(m.headerH + 3 * lh + 11); L.right(end, L.y - 7.5, t.unit, 'R', 7.5, MUTED); L.y -= 11; }
    const header = () => {
      const h = m.headerH - 2;
      L.room(h + 2 * lh);
      L.text(LEFT, L.y - size, t.columns[0].label, 'B', size);
      g.forEach((j, k) => {
        const c = t.columns[j + 1];
        if (c.wrap) L.text(rights[k] - colW[j] - extra + pad, L.y - size, c.label, 'B', size);
        else L.right(rights[k] - pad, L.y - size, c.label, 'B', size);
        if (c.sub) L.right(rights[k] - pad, L.y - size - lh, c.sub, 'R', size - 1, MUTED);
      });
      L.y -= h;
      L.rule(LEFT, end, L.y, 0.7, 0.35);
      L.y -= 2;
    };
    header();
    for (const r of t.rows) {
      if (r.kind === 'head') {
        // A group's name on a shaded band across the table.
        const lines = wrap(r.cells[0]?.text ?? '', 'B', size, end - LEFT - 6), h = rowHeight(t, r, m, end - LEFT);
        if (L.y - h - lh < BOTTOM) { L.newPage(); header(); }
        L.y -= 2;
        L.shade(LEFT, L.y, end - LEFT, h - 2);
        L.y -= 2;
        lines.forEach((line) => { L.text(LEFT + 3, L.y - size, line, 'B', size); L.y -= lh; });
        L.y -= 2;
        continue;
      }
      const f = bold(r), lines = wrap(r.cells[0]?.text ?? '', f, size, keyW - pad);
      if (L.y - rowHeight(t, r, m, end - LEFT) < BOTTOM) { L.newPage(); header(); }
      if (r.kind === 'ratio') { L.rule(LEFT, end, L.y, 0.8, 0.3); L.y -= 3; }
      else if (r.kind) { L.rule(LEFT + keyW, end, L.y, 0.5, 0.55); L.y -= 2; }
      lines.forEach((line, i) => L.text(LEFT, L.y - size - i * lh, line, f, size));
      g.forEach((j, k) => {
        const text = r.cells[j + 1]?.text ?? '';
        if (!t.columns[j + 1].wrap) return L.right(rights[k] - pad, L.y - size, text, f, size);
        wrap(text, f, size, colW[j] - 2 * pad).forEach((line, i) => L.text(rights[k] - colW[j] - extra + pad, L.y - size - i * lh, line, f, size));
      });
      L.y -= rowLines(t, r, m) * lh;
      if (r.kind === 'ratio') { L.y -= 1; L.rule(LEFT, end, L.y, 0.8, 0.3); L.y -= 2; }
    }
    L.y -= 8;
  });
}

// ---- The file ----

/** UTF-16 text for the document's properties (any letters). */

/** The document laid out: its pages, and the page each part starts on. */
export function lay(doc: Doc) {
  const L = new Layout(), parts = doc.parts, sections = parts.filter((p) => p.section), starts = new Map<Part, number>();
  L.sectioned = sections.length > 0;
  parts.forEach((part, i) => {
    if (i && part.flow) { L.y -= 22; L.room(160); }
    else if (i && L.y < TOP) L.newPage();
    starts.set(part, L.pages.length - 1);
    L.tops.set(part, { page: L.pages.length - 1, y: L.y });
    part.blocks.forEach((b, k) => block(L, b, part.blocks[k + 1], sections.map((x) => x.section as string)));
  });
  return { L, sections, starts };
}

/** The contents' lines with the PDF page each starts on (the Word copy's contents field shows them until Word updates it). */
export function sectionPages(doc: Doc): [string, number][] {
  const { sections, starts } = lay(doc);
  return sections.map((x) => [x.section as string, (starts.get(x) ?? 0) + 1]);
}


// ---- Tests against benchmarks, and limits on one scale (PAPER1f) ----

const GOOD = '0.08 0.45 0.27 rg', BAD = '0.72 0.17 0.12 rg', MARIGOLD = '0.85 0.62 0.2 RG', TAG = '0.55 0.34 0 rg';

/** A circle as four Bézier curves, for a mark. */
function circle(cx: number, cy: number, r: number): string {
  const k = 0.5523 * r, p = (x: number, y: number) => `${num(x)} ${num(y)}`;
  return `${p(cx + r, cy)} m ${p(cx + r, cy + k)} ${p(cx + k, cy + r)} ${p(cx, cy + r)} c ${p(cx - k, cy + r)} ${p(cx - r, cy + k)} ${p(cx - r, cy)} c `
    + `${p(cx - r, cy - k)} ${p(cx - k, cy - r)} ${p(cx, cy - r)} c ${p(cx + k, cy - r)} ${p(cx + r, cy - k)} ${p(cx + r, cy)} c`;
}

/** The page's mark (Pictures.tsx `Mark`): a filled disc with a tick, or a cross, in white; never colour alone, a word beside it. */
function mark(L: Layout, cx: number, cy: number, r: number, ok: boolean) {
  const at = (x: number, y: number) => `${num(cx + ((x - 10) * r) / 7.5)} ${num(cy - ((y - 10) * r) / 7.5)}`;
  const path = ok ? `${at(6, 10.5)} m ${at(8.6, 13.1)} l ${at(14, 7.6)} l` : `${at(7, 7)} m ${at(13, 13)} l ${at(13, 7)} m ${at(7, 13)} l`;
  L.ops.push(`q ${ok ? GOOD : BAD} ${circle(cx, cy, r)} f 1 G ${num(r * 0.24)} w 1 J 1 j ${path} S Q`);
}

/**
 * Each test a tile side by side, as SPEC4's summary sets its figures out: what is tested, the figure large, then the
 * answer (a mark and its word) and the benchmark. A tile that falls short is on the warning tint, under an amber edge.
 */
function tests(L: Layout, title: string, targetName: string, items: Test[], said?: string) {
  // Four tiles to a row at most (the project report tests eight ratios, O2c), all rows on the same columns.
  const gap = 8, cols = Math.min(4, Math.max(1, items.length)), w = (WIDTH - gap * (cols - 1)) / cols, pad = 9;
  const saidLines = said ? wrap(said, 'R', SIZE, WIDTH) : [];
  L.y -= 10;
  for (let r = 0; r * cols < items.length; r++) {
    const row = items.slice(r * cols, (r + 1) * cols);
    const labels = row.map((t) => wrap(t.label, 'B', 8.5, w - 2 * pad).slice(0, 2)), labH = 10 * Math.max(1, ...labels.map((x) => x.length));
    const subs = row.map((t) => (t.sub ? wrap(t.sub, 'R', 7.5, w - 2 * pad) : [])), subH = 9.5 * Math.max(0, ...subs.map((x) => x.length));
    // The benchmark beside the answer where it fits, else on a line of its own under it, the row alike.
    const beside = (t: Test) => pad + 15 + textWidth(t.word, 'B', 9.5) + 8 + textWidth(`${targetName} ${t.target}`, 'R', 8.5) <= w - pad, under = !row.every(beside);
    const h = pad + labH + subH + 25 + 15 + (under ? 11 : 0) + pad - 2, last = (r + 1) * cols >= items.length;
    L.room((r ? 0 : 19) + h + (last ? saidLines.length * LH : 0) + 6);
    if (!r) { L.text(LEFT, L.y - 11, title, 'B', 11); L.y -= 19; }
    row.forEach((t, i) => {
      const x = LEFT + i * (w + gap), top = L.y;
      if (t.ok) L.shade(x, top, w, h);
      else L.ops.push(`1 0.96 0.86 rg 0.85 0.62 0.2 RG 0.8 w ${num(x)} ${num(top - h)} ${num(w)} ${num(h)} re B`);
      let y = top - pad - 8;
      labels[i].forEach((line, k) => L.text(x + pad, y - k * 10, line, 'B', 8.5, MUTED));
      subs[i].forEach((line, k) => L.text(x + pad, y - 10 * labels[i].length - k * 9.5, line, 'R', 7.5, MUTED));
      y -= labH + subH + 20;
      L.text(x + pad, y, t.value, 'B', 20);
      y -= 17;
      mark(L, x + pad + 5.5, y + 3, 5.5, t.ok);
      L.text(x + pad + 15, y, t.word, 'B', 9.5, t.ok ? GOOD : BAD);
      const against = `${targetName} ${t.target}`;
      if (!under) L.text(x + pad + 15 + textWidth(t.word, 'B', 9.5) + 8, y, against, 'R', 8.5, MUTED);
      else L.text(x + pad, y - 12, wrap(against, 'R', 8.5, w - 2 * pad)[0], 'R', 8.5, MUTED);
    });
    L.y -= h + 6;
  }
  if (saidLines.length) L.lines(saidLines, LEFT, SIZE, 'R', INK);
  L.y -= 2;
}

/**
 * Amounts on one straight scale from nought (Pictures.tsx `Limits`): each limit a bar, the one that sets the loan in ink
 * and named, the others grey; the amount applied for a marigold line across them all, named under them.
 */
function limits(L: Layout, l: Limits) {
  const label = 150, fig = 78, span = WIDTH - label - fig - 8, x0 = LEFT + label, row = 23, bar = 8, tag = l.rows.length > 1;
  // One limit far past the rest would squash them to slivers: it is cut near its end, its figure beside it (limitScale).
  const { share, broken } = limitScale(l), at = (v: number) => x0 + share(v) * span;
  L.y -= 10;
  L.room(19 + l.rows.length * row + 22);
  L.text(LEFT, L.y - 11, l.title, 'B', 11);
  L.right(LEFT + WIDTH, L.y - 11, l.unit, 'R', 8, MUTED);
  L.y -= 21;
  const first = L.y;
  for (const r of l.rows) {
    const t = L.y, mid = t - 8;
    L.text(LEFT, t - 9, wrap(r.label, r.sets ? 'B' : 'R', 9, label - 10)[0], r.sets ? 'B' : 'R', 9, r.sets ? INK : MUTED);
    if (r.sets && tag) L.text(LEFT, t - 19, l.setsName, 'B', 7.5, TAG);
    const end = at(r.value), b0 = mid - bar / 2;
    L.ops.push(`0.93 g ${num(x0)} ${num(b0)} ${num(span)} ${num(bar)} re f`);
    L.ops.push(`${r.sets ? INK : '0.66 g'} ${num(x0)} ${num(b0)} ${num(Math.max(1.5, end - x0))} ${num(bar)} re f`);
    if (broken(r.value)) L.ops.push(`q 1 g ${num(end - 12)} ${num(b0 - 1)} m ${num(end - 8.5)} ${num(b0 - 1)} l ${num(end - 5.5)} ${num(b0 + bar + 1)} l ${num(end - 9)} ${num(b0 + bar + 1)} l f Q`);
    L.right(LEFT + WIDTH, mid - 3.3, r.text, r.sets ? 'B' : 'R', 9.5, r.sets ? INK : MUTED);
    L.y -= row;
  }
  if (l.marker) {
    const mx = at(l.marker.value);
    L.ops.push(`q ${MARIGOLD} 1.6 w ${num(mx)} ${num(first + 2)} m ${num(mx)} ${num(L.y + 4)} l S Q`);
    L.ops.push(`q ${MARIGOLD} 1.6 w ${num(LEFT + 1)} ${num(L.y - 2)} m ${num(LEFT + 1)} ${num(L.y - 10)} l S Q`);
    L.text(LEFT + 8, L.y - 9.5, l.marker.text, 'R', 8.5, MUTED);
    L.y -= 14;
  }
  L.y -= 4;
}
