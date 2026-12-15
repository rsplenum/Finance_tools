/**
 * Pages for the downloaded documents (doc.ts): A4, laid out once for the PDF (pdf.ts), whose page numbers the Word copy's
 * contents also shows. Text in the embedded face (face.ts), rules, shaded boxes and strips, facts two to a line, a chart
 * of bars, and tables whose rows continue on the next page with their header, and whose columns split into further
 * tables when there are too many for the width. Pure: drawing operators in memory, no DOM.
 */
import { fractionOf, limitScale, limitsShort, noteOf, rowsKey, shortOnTiles, type Block, type Chart, type Cover, type Doc, type Drawing, type Limits, type Part, type Row, type Table, type Test, type TierDrawing, signed, testsKey, tierScale, tightInKey } from './doc';
import { levelShare } from '../worked/level-scale';
import { glyphs, pt, textWidth, wrap, type Font } from './face';
import { glanceMarks, type Tone } from './glance';
import { coverPlan, type Cmd, type Ink, type Item } from './cover-art';
import { inkOf, marksSegs, textAt, type PlanFloor, type Seg } from './plan-sheet';

// ---- Pages ----

export const PAGE_W = 595.28, PAGE_H = 841.89, LEFT = 42, WIDTH = PAGE_W - 2 * LEFT, TOP = PAGE_H - 60, BOTTOM = 60;
/**
 * The papers' type and ink (INK1, after the A4 business sheet Rahul shared, 11-12-2026): four sizes, nothing under 10 pt;
 * one ink for figures, one grey for labels, one colour for what falls short. Bold only on totals; a dark hairline under
 * each head, a light one above each total, and no shaded band, strip or box.
 */
export const TYPE = { label: 10, body: 10.5, key: 14, title: 18 } as const;
export const SHORT = '0.72 0.17 0.12 rg';
export const INK = '0.1 g', MUTED = '0.32 g', SHADE = '0.925 g', NAVY = '0.11 0.2 0.36 rg', NAVY_LINE = '0.11 0.2 0.36 RG';
export const num = (x: number) => String(Math.round(x * 100) / 100);
/** Text as the face's glyph numbers, two bytes each (Identity-H). */
const hex = (t: string) => glyphs(t).map((g) => g.toString(16).padStart(4, '0')).join('');

export class Layout {
  pages: string[][] = [];
  y = TOP;
  /** Pages without the running header and footer (a cover). */
  bare = new Set<number>();
  /** Where the contents' lines go, drawn once every part's page is known, and their size. */
  contents?: { page: number; ys: number[]; size: number; xs?: number[]; w?: number };
  /** Each part's top: its page and the height its first line starts at (a bookmark's and a contents link's target). */
  tops = new Map<Part, { page: number; y: number }>();
  /** A document of numbered sections: an annex's (small) title in navy over a rule, kept with what follows. */
  sectioned = false;
  /** The cover's accent: navy, or the firm's own colour when its look is on the paper (SUBS6), as fill and as stroke. */
  accent = { fill: NAVY, line: NAVY_LINE };
  /** A new layout, or one that draws on pages already laid out. */
  constructor(pages?: string[][]) { if (pages) this.pages = pages; else this.newPage(); }
  newPage() { this.pages.push([]); this.y = TOP; }
  get ops() { return this.pages[this.pages.length - 1]; }
  /** A new page unless `h` more points fit on this one. */
  room(h: number) { if (this.y - h < BOTTOM && this.y < TOP) this.newPage(); }
  /** `spacing`: extra points between letters (a cover's kicker). */
  text(x: number, baseline: number, t: string, font: Font, size: number, color = INK, spacing = 0) {
    this.ops.push(`BT ${color} /F${font === 'B' ? 2 : 1} ${num(pt(size))} Tf${spacing ? ` ${num(spacing)} Tc` : ''} ${num(x)} ${num(baseline)} Td <${hex(t)}> Tj${spacing ? ' 0 Tc' : ''} ET`);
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

const SIZE = TYPE.body, LH = SIZE * 1.38, LABEL = TYPE.label;
/** A table this short (its header and rows) is kept on one page, with its heading; a longer one runs on. */
const KEEP = (TOP - BOTTOM) * 0.6;

/** The cover's drawing (COVER1) as PDF paths, y turned up; the tokens in the paper's own colours, the plain mark in the firm's. */
function art(L: Layout, items: Item[]) {
  const tone = (i: Ink) => (i === 'ink' ? '0.1 0.1 0.1' : i === 'paper' ? '1 1 1' : i === 'marigold' ? '0.85 0.62 0.2' : i === 'navy' ? L.accent.fill.replace(/ rg$/, '')
    : [1, 3, 5].map((k) => num(parseInt(i.slice(k, k + 2), 16) / 255)).join(' '));
  const pt = (x: number, y: number) => `${num(x)} ${num(PAGE_H - y)}`;
  const path = (d: Cmd[]) => d.map((c) => (c[0] === 'Z' ? 'h' : c[0] === 'C' ? `${pt(c[1], c[2])} ${pt(c[3], c[4])} ${pt(c[5], c[6])} c` : `${pt(c[1], c[2])} ${c[0] === 'M' ? 'm' : 'l'}`)).join(' ');
  for (const i of items) {
    if ('clip' in i) { L.ops.push(`q ${path(i.clip)} W n`); art(L, i.items); L.ops.push('Q'); continue; }
    const stroke = i.stroke && i.w ? `${tone(i.stroke)} RG ${num(i.w)} w ` : '';
    L.ops.push(`${i.fill ? `${tone(i.fill)} rg ` : ''}${stroke}${path(i.d)} ${i.fill && stroke ? 'B' : i.fill ? 'f' : 'S'}`);
  }
}

/** The cover: the kind of document, the name large, what it is for, and its facts at the foot; then a new page. With a
 * drawing (REV43b), every word is set in the box its composition keeps clear, and none rises into the drawing. */
function cover(L: Layout, c: Cover) {
  L.bare.add(L.pages.length - 1);
  const plan = c.art && coverPlan(c.art.trade, c.art.style, c.title);
  const box = plan ? plan.text : { x: LEFT, y: 160, w: WIDTH, h: PAGE_H - 160 - BOTTOM - 20 };
  const left = box.x, width = box.w, bottom = PAGE_H - box.y - box.h;
  if (!plan) L.shade(0, PAGE_H, PAGE_W, 10, L.accent.fill);
  else { L.ops.push('1 J 1 j'); art(L, plan.items); L.ops.push('0 J 0 j'); }
  // The facts at the foot, above any mark: measured first, so the words above never run into them.
  const key = Math.min(110, Math.round(width * 0.3)), rows = c.facts.map(([k, v]) => ({ k, v: wrap(v, 'R', 10, width - key) }));
  const markH = c.mark ? 18 + 13 * (1 + wrap(c.mark.text, 'R', 9.5, width - 24).length) : 0;
  let f = bottom + (markH ? markH + 22 : 0) + rows.reduce((a, r) => a + r.v.length * 14 + 5, 0);
  // The words: a long name steps its title down (40 to 18 pt); without a drawing, only past that do the words rise.
  const sub = c.sub ? wrap(c.sub, 'R', 14, width) : [], lines = c.lines.flatMap((t) => wrap(t, 'R', 11, width));
  const floor = f + 12 + 24, start = PAGE_H - box.y - 10;
  const height = (size: number) => 38 + wrap(c.title, 'B', size, width).length * Math.round(size * 37 / 30) + sub.length * 20 + 18 + lines.length * 16;
  const size = [40, 34, 30, 26, 22, 18].find((s) => start - height(s) >= floor) ?? 18;
  let y = plan ? start : Math.min(Math.max(start, floor + height(size)), PAGE_H - 170);
  L.text(left, y, c.kicker.toUpperCase(), 'B', 10, L.accent.fill, 2);
  y -= 16;
  L.ops.push(`${L.accent.line} 2 w ${num(left)} ${num(y)} m ${num(left + 46)} ${num(y)} l S`);
  y -= 22;
  for (const line of wrap(c.title, 'B', size, width)) { L.text(left, y - Math.round(size * 26 / 30), line, 'B', size); y -= Math.round(size * 37 / 30); }
  for (const line of sub) { L.text(left, y - 16, line, 'R', 14, MUTED); y -= 20; }
  y -= 18;
  for (const line of lines) { L.text(left, y - 11, line, 'R', 11); y -= 16; }
  L.rule(left, left + width, f + 12, 0.6, 0.6);
  for (const r of rows) {
    L.text(left, f - 10, r.k, 'R', 10, MUTED);
    r.v.forEach((t, i) => L.text(left + key, f - 10 - i * 14, t, 'R', 10));
    f -= r.v.length * 14 + 5;
  }
  if (c.mark) {
    const top = bottom + markH, lines = wrap(c.mark.text, 'R', 9.5, width - 24);
    L.ops.push(`1 0.96 0.86 rg 0.85 0.62 0.2 RG 0.8 w ${num(left)} ${num(top - markH)} ${num(width)} ${num(markH)} re B`);
    L.text(left + 12, top - 9 - 10, c.mark.title, 'B', 10.5);
    lines.forEach((t, i) => L.text(left + 12, top - 9 - 10 - 15 - i * 13, t, 'R', 9.5));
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
      // Compact, its lines close up as far as the body's line height before the list leaves page 1 for a page of its own.
      const [head, size, wide] = b.compact ? [12, SIZE, 16] : [17, 11, 24];
      if (b.compact) L.y -= 9;
      // Compact, in two columns (INK1: the 10 pt type leaves page 1 no room for a line each), read down the first, then the second.
      const cols = b.compact && entries.length > 1 ? 2 : 1, rows = Math.ceil(entries.length / cols), colGap = 24, w = (WIDTH - colGap * (cols - 1)) / cols;
      const gap = b.compact ? Math.max(LH, Math.min(wide, (L.y - BOTTOM - head * 1.8 - size) / Math.max(1, rows - 1 || 1))) : wide;
      // The room it takes as drawn: the title, the gaps between its lines and the last line itself, not a gap after it.
      if (b.compact) L.room(head * 1.8 + (rows - 1) * gap + size + 2);
      L.text(LEFT, L.y - head, b.title, 'B', head);
      L.y -= head * (b.compact ? 1.8 : 2.35);
      L.contents = { page: L.pages.length - 1, ys: entries.map((_, i) => L.y - size - (i % rows) * gap), size,
        ...(cols > 1 ? { xs: entries.map((_, i) => LEFT + Math.floor(i / rows) * (w + colGap)), w } : {}) };
      L.y -= rows * gap;
      return;
    }
    case 'title': {
      const size = b.small ? TYPE.key : TYPE.title;
      const navy = b.small && L.sectioned;
      if (navy) L.room(size * 1.3 + 90);
      for (const line of wrap(b.text, 'B', size, WIDTH)) { L.text(LEFT, L.y - size, line, 'B', size, navy ? NAVY : INK); L.y -= size * 1.3; }
      if (navy) { L.y -= 1; L.ops.push(`${NAVY_LINE} 0.8 w ${num(LEFT)} ${num(L.y)} m ${num(LEFT + WIDTH)} ${num(L.y)} l S`); L.y -= 6; }
      L.y -= 3;
      if (b.sub) L.lines(wrap(b.sub, 'R', SIZE, WIDTH), LEFT, SIZE, 'R', MUTED);
      L.y -= 8;
      return;
    }
    case 'heading': {
      L.y -= 9;
      // Never the last line of a page, and on the same page as a short table after it.
      const table = next?.kind === 'table' ? groupHeight(next.table) : 0;
      L.room(22 + (table && table < KEEP ? table : 3 * LH));
      for (const line of wrap(b.text, 'B', TYPE.key, WIDTH)) { L.text(LEFT, L.y - TYPE.key, line, 'B', TYPE.key); L.y -= TYPE.key * 1.3; }
      L.y -= 4;
      return;
    }
    case 'text': {
      const size = b.small ? LABEL : SIZE;
      L.lines(wrap(b.text, 'R', size, WIDTH), LEFT, size, 'R', b.small ? MUTED : INK);
      L.y -= 3;
      return;
    }
    case 'list': {
      const size = b.small ? LABEL : SIZE, lh = size * 1.38;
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
        const kl = wrap(k, 'R', LABEL, key - 10), vl = wrap(v, 'R', SIZE, WIDTH - key), n = Math.max(kl.length, vl.length);
        L.room(Math.min(n, 3) * LH);
        for (let i = 0; i < n; i++) {
          L.room(LH);
          if (kl[i]) L.text(LEFT, L.y - SIZE, kl[i], 'R', LABEL, MUTED);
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
      // The names' column as wide as the longest name, within 78 to 100 pt, so a name of two words keeps to one line (INK1).
      const key = Math.min(100, Math.max(78, ...b.lines.flat().map(([k]) => textWidth(k, 'R', LABEL) + 8))), half = WIDTH / 2;
      for (const line of b.lines) {
        // More than two to a line would run off the page, its figures lost (FILM6 found the schedule's paper cut so).
        if (line.length > 2) throw new Error(`A line of facts holds ${line.length}: two at most (${line.map(([k]) => k).join(', ')}).`);
        const cols = line.map(([k, v], i) => {
          const x = LEFT + i * half, w = line.length > 1 ? half - key - 8 : WIDTH - key;
          return { x, k: wrap(k, 'R', LABEL, key - 6), v: wrap(v, 'R', SIZE, w) };
        });
        const n = Math.max(...cols.map((c) => Math.max(c.k.length, c.v.length)));
        L.room(n * LH);
        for (const c of cols) {
          c.k.forEach((t, i) => L.text(c.x, L.y - SIZE - i * LH, t, 'R', LABEL, MUTED));
          c.v.forEach((t, i) => L.text(c.x + key, L.y - SIZE - i * LH, t, 'R', SIZE));
        }
        L.y -= n * LH + 1.5;
      }
      L.y -= 4;
      return;
    }
    case 'figures': {
      // A strip on the paper itself (INK1: no shade): each figure's name, the figure in large bold, the lender's level and its note. A strip whose
      // figures cannot all stand side by side in 14 pt (a Mudra case's seven) breaks into even rows, so no figure runs
      // into the next (GLANCE1 review).
      // A rounded figure's "about" (lakhCrore, UXR2b) sits small over the figure, so the figure keeps its width: a
      // line under the names at their spacing, 9 pt more (Tripadi's page 1 has no room for a whole line).
      const said = b.items.map((f) => (f.value.startsWith('about ') ? { about: true, value: f.value.slice(6) } : { about: false, value: f.value }));
      const pad = 8, n = b.items.length, widest = Math.max(0, ...said.map((f) => textWidth(f.value, 'B', TYPE.key)));
      let cols = Math.max(1, n);
      while (cols > 1 && widest > WIDTH / cols - 2 * pad) cols--;
      const rows = Math.ceil(n / cols), per = Math.ceil(n / rows);
      for (let r = 0; r < rows; r++) {
        const items = b.items.slice(r * per, (r + 1) * per), shown = said.slice(r * per, (r + 1) * per), w = WIDTH / per;
        const notes = items.map((f) => [...(f.level ? wrap(f.level, 'R', LABEL, w - 2 * pad) : []), ...(f.note ? wrap(f.note, 'R', LABEL, w - 2 * pad) : [])]);
        // A name too long for its share of the strip wraps, and every figure moves down with the longest (GLANCE1: five
        // figures to a line ran "The promoters’ return (IRR)" past the strip's edge).
        const labels = items.map((f) => wrap(f.label, 'R', LABEL, w - 2 * pad)), named = Math.max(1, ...labels.map((l) => l.length));
        const more = 12.5 * (named - 1) + (shown.some((f) => f.about) ? 9 : 0);
        // No box around it, so no padding above its names: the strip starts where its first line does.
        const h = pad + 13 + 17 + more + 12.5 * Math.max(0, ...notes.map((x) => x.length));
        L.y -= r ? 0 : 4;
        L.room(h + 6);
        items.forEach((f, i) => {
          const x = LEFT + i * w;
          labels[i].forEach((t, k) => L.text(x, L.y - 10 - k * 12.5, t, 'R', LABEL, MUTED));
          if (shown[i].about) L.text(x, L.y - 13.5 - more, 'about', 'R', LABEL, MUTED);
          L.text(x, L.y - 13 - 14 - more, shown[i].value, 'B', TYPE.key);
          const level = f.level ? wrap(f.level, 'R', LABEL, w - 2 * pad).length : 0;
          notes[i].forEach((t, k) => L.text(x, L.y - 30 - more - 10 - k * 12.5, t, 'R', LABEL, k < level ? INK : MUTED));
        });
        L.y -= h + (r < rows - 1 ? 2 : 4);
      }
      return;
    }
    case 'box': {
      // What is still needed (INK1): no fill and no border; its head in the colour for what falls short, a dark hairline under.
      const pad = 4, items = b.items.map((i) => wrap(i, 'R', SIZE, WIDTH - 11));
      const h = pad + LH + 4 + LH * items.reduce((a, l) => a + l.length, 0) + pad;
      L.room(h + 6);
      let y = L.y - pad;
      L.text(LEFT, y - SIZE, b.title, 'R', SIZE, SHORT);
      y -= LH;
      L.rule(LEFT, LEFT + WIDTH, y + 1, 0.6, 0.25);
      y -= 4;
      for (const lines of items) lines.forEach((line, i) => {
        if (!i) L.text(LEFT + 1, y - SIZE, '•', 'R', SIZE);
        L.text(LEFT + 11, y - SIZE, line, 'R', SIZE);
        y -= LH;
      });
      L.y -= h + 8;
      return;
    }
    case 'table':
      L.y -= 4;
      table(L, signed(b.table));
      return;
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
      tierDrawing(L, b.tiers);
      return;
    case 'glance':
      glance(L, b, entries);
      return;
    case 'plan':
      for (const f of b.plan.floors) planFloor(L, f);
      return;
    case 'chart':
      if (b.chart.kind === 'level') levelChart(L, b.chart);
      else if (b.chart.kind === 'cover') coverChart(L, b.chart);
      else chart(L, b.chart);
      return;
    case 'signature': {
      // As a CA's statement is signed (INK1): the lines before "For …" across the page; "For …" and the signatory at the
      // right, with room to sign between; the date and place at the left, level with the signatory's last lines.
      const step = 1.5 * LH, fr = b.lines.findIndex((l) => /^For /.test(l)), sg = b.lines.indexOf('Authorised signatory');
      const split = fr >= 0 && sg > fr, before = split ? b.lines.slice(0, fr) : b.lines, right = split ? b.lines.slice(fr, sg + 1) : [], left = split ? b.lines.slice(sg + 1) : [];
      L.y -= 14;
      L.room((before.length + Math.max(right.length, left.length)) * step);
      for (const line of before) { if (line) L.text(LEFT, L.y - SIZE, line, 'R', SIZE); L.y -= step; }
      const rows = Math.max(right.length, left.length), rx = LEFT + WIDTH * 0.58;
      right.forEach((line, i) => { if (line) L.text(rx, L.y - SIZE - (rows - right.length + i) * step, line, 'R', SIZE); });
      left.forEach((line, i) => { if (line) L.text(LEFT, L.y - SIZE - (rows - left.length + i) * step, line, 'R', SIZE); });
      L.y -= rows * step;
    }
  }
}

// ---- A chart: two bars a year, like the page's (Bars.tsx) ----

/** A chart's title, its unit at the right on the same line, or under it where both do not fit (INK1's larger title). */
function chartHead(L: Layout, title: string, unit: string) {
  const beside = textWidth(title, 'B', TYPE.key) + 16 + textWidth(unit, 'R', LABEL) <= WIDTH;
  L.text(LEFT, L.y - TYPE.key, title, 'B', TYPE.key);
  if (beside) L.right(LEFT + WIDTH, L.y - TYPE.key, unit, 'R', LABEL, MUTED);
  else { L.y -= TYPE.key + 4; L.text(LEFT, L.y - LABEL, unit, 'R', LABEL, MUTED); L.y += TYPE.key + 4 - LABEL - 4; }
  L.y -= TYPE.key + 9;
}

// What falls short in the one colour (INK1): its figures and words in SHORT, its bar a light step of it; no tinted band behind a row.
const BAR_A = '0.1 g', BAR_B = '0.62 0.65 0.7 rg', COVER_CASH = '0.8 0.82 0.86 rg', WARN_CASH = '0.93 0.74 0.71 rg', WARN_TINT = '1 0.95 0.94 rg', WARN = SHORT;

/** Each year's two amounts as bars from a common start, the figure at each bar's end, the tightest year shaded and named. */
function chart(L: Layout, c: Chart) {
  // The label column fits the longest label (a stage's name) and the note under it (a break-even share: cut, it lost its
  // figure, PAPER2a review), never under a year's 76 pt.
  const label = Math.min(150, Math.max(76, ...c.rows.map((r) => Math.max(textWidth(r.label, 'B', 8.5), noteOf(c, r) ? textWidth(noteOf(c, r), 'B', 7) : 0) + 8))), room = 64, most = Math.max(1, ...c.rows.flatMap((r) => r.values)), span = WIDTH - label - room;
  const bar = c.rows.length > 10 ? 6 : 7, gap = 3, row = Math.max(2 * bar + gap + (c.rows.length > 10 ? 8 : 11), c.rows.some((r) => noteOf(c, r)) ? 28 : 0);
  L.y -= 10;
  L.room(16 + 16 + Math.min(c.rows.length, 6) * row);
  chartHead(L, c.title, c.unit);
  // The key: a swatch and a name for each bar.
  let x = LEFT;
  c.names.forEach((name, i) => {
    L.ops.push(`${i ? BAR_B : BAR_A} ${num(x)} ${num(L.y - 7.5)} 10 5 re f`);
    L.text(x + 14, L.y - 8, name, 'R', 8, MUTED);
    x += 14 + textWidth(name, 'R', 8) + 16;
  });
  if (tightInKey(c)) { L.ops.push(`${WARN_CASH} ${num(x)} ${num(L.y - 7.5)} 10 5 re f`); L.text(x + 16, L.y - 8, c.tightName, 'B', 8, WARN); }
  L.y -= 16;
  for (const r of c.rows) {
    L.room(row);
    const top = L.y, note = noteOf(c, r);
    L.text(LEFT, top - 9, r.label, r.tight ? 'B' : 'R', 8.5);
    if (note) L.text(LEFT, top - 21, wrap(note, 'B', 7, label - 6)[0], r.tight ? 'B' : 'R', 7, r.tight ? WARN : MUTED);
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
 * A ratio a row against its benchmark (DSCR-D, after SPEC4's "Repayment capacity"), on the page's scale (level-scale.ts, PAPER1f):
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
  const bar = many ? 8 : 9, row = many ? 17 : 21, rowOf = (r: Chart['rows'][number]) => (!many && noteOf(c, r) ? 31 : row);
  L.y -= 10;
  L.room(19 + 13 + Math.min(c.rows.length, 6) * row);
  chartHead(L, c.title, c.unit);
  const name = first.texts[1], w = textWidth(name, 'B', 7.5), nx = Math.min(Math.max(at(first.values[1]) - w / 2, x0), LEFT + WIDTH - fig - lvl - w);
  L.text(nx, L.y - 8, name, 'B', 7.5);
  L.y -= 13;
  c.rows.forEach((r, i) => {
    const shared = same(r);
    // A case named once, above its first year (REP1: never "Much worse" on six rows).
    if (r.group && r.group !== c.rows[i - 1]?.group) { L.room(13 + row); L.text(LEFT, L.y - 10, r.group, 'R', LABEL, INK); L.y -= 15; }
    if (!shared && i) { L.y -= 5; L.ops.push(`q 0.8 G 0.5 w ${num(LEFT)} ${num(L.y + 2)} m ${num(LEFT + WIDTH)} ${num(L.y + 2)} l S Q`); L.y -= 3; }
    const h = rowOf(r);
    L.room(h);
    const t = L.y, note = noteOf(c, r), end = at(r.values[0]), lx = at(r.values[1]), base = t - (many ? 2.5 : 3) - bar;
    L.text(LEFT, many ? base + 0.5 : t - 9.5, r.label, r.tight ? 'B' : 'R', 8.5);
    if (note && many) L.text(LEFT + textWidth(r.label, 'B', 8.5) + 6, base + 0.5, note, r.tight ? 'B' : 'R', 7, r.tight ? WARN : MUTED);
    else if (note) L.text(LEFT, t - 22, wrap(note, 'B', 7, label - 8)[0], r.tight ? 'B' : 'R', 7, r.tight ? WARN : MUTED);
    // Nought, the bar, then the level: ink above and below the bar, white across it where the bar runs past.
    L.ops.push(`q 0.6 G 0.6 w ${num(x0)} ${num(t)} m ${num(x0)} ${num(t - h)} l S Q`);
    L.ops.push(`${BAR_A} ${num(x0)} ${num(base)} ${num(Math.max(1.5, end - x0))} ${num(bar)} re f`);
    L.ops.push(`q 0.1 G 1 w [2.2 1.6] 0 d ${num(lx)} ${num(shared ? t : base + bar + 3)} m ${num(lx)} ${num(shared ? t - h : base - 3)} l S Q`);
    if (end > lx + 0.5) L.ops.push(`q 1 G 1 w [2.2 1.6] 0 d ${num(lx)} ${num(base + bar)} m ${num(lx)} ${num(base)} l S Q`);
    // Past the cap, the bar is cut near its end: a white slant, as on the page.
    if (scale.broken(r.values[0])) L.ops.push(`q 1 g ${num(end - 12)} ${num(base - 1)} m ${num(end - 8.5)} ${num(base - 1)} l ${num(end - 5.5)} ${num(base + bar + 1)} l ${num(end - 9)} ${num(base + bar + 1)} l f Q`);
    L.right(x0 + span + 10 + fig, base + 1.5, r.texts[0], 'B', 9.5);
    if (!shared) L.text(x0 + span + 10 + fig + 12, base + 1.5, r.texts[1], 'R', 7.5, MUTED);
    L.y -= h;
  });
  L.y -= 6;
}

/**
 * The years in one picture, as the page draws them (`Columns` in worked/answer/parts.tsx; ANSWER2b): a column a year on
 * one rupee scale, the years left to right. The cash for the loan is the open box (dashed in a part year), what is due the
 * solid one inside it, the benchmark a line across at benchmark × the due; a red hatch only where the cash stops short of
 * that line. Under each column, the year's ratio, the year, its amounts (cash / due) and its note. Past twelve years the
 * columns wrap into rows, the scale one for all.
 */
function coverChart(L: Layout, c: Chart) {
  const n = c.rows.length, per = Math.ceil(n / Math.ceil(n / 12)), gap = per > 7 ? 6 : 12, col = (WIDTH - (per - 1) * gap) / per;
  const lv = c.level !== undefined && Number.isFinite(c.level) ? c.level : undefined;
  const top = Math.max(1, ...c.rows.map((r) => Math.max(r.values[0], r.values[1], lv !== undefined ? lv * r.values[1] : 0))) * 1.04;
  const plot = n > 12 ? 64 : 84, hOf = (v: number) => (Math.min(top, Math.max(0, v)) / top) * plot, box = Math.min(col, 34);
  // What goes under a column, each line its own: the amounts split at " / " where the column is too narrow for them.
  const under = (r: Chart['rows'][number]) => {
    const amt = `${r.texts[0]} / ${r.texts[1]}`, fit = textWidth(amt, 'R', 7) <= col;
    return { amounts: fit ? [amt] : [`${r.texts[0]} /`, r.texts[1]], note: noteOf(c, r) ? wrap(noteOf(c, r), 'R', 6.5, col) : [] };
  };
  L.y -= 10;
  L.room(19 + 15 + plot + 40);
  chartHead(L, c.title, c.unit);
  // The key: the cash's open box, the due's solid one, the benchmark's line, as the columns draw them.
  let x = LEFT;
  c.names.forEach((name, i) => {
    L.ops.push(i ? `${BAR_A} ${num(x)} ${num(L.y - 8)} 10 6 re f` : `q 0.1 G 0.8 w ${num(x + 0.4)} ${num(L.y - 7.6)} 9.2 5.2 re S Q`);
    L.text(x + 14, L.y - 8, name, 'R', 8, MUTED);
    x += 14 + textWidth(name, 'R', 8) + 16;
  });
  if (lv !== undefined && c.levelName) {
    L.ops.push(`q 0.1 G 1.6 w ${num(x)} ${num(L.y - 5)} m ${num(x + 12)} ${num(L.y - 5)} l S Q`);
    L.text(x + 16, L.y - 8, c.levelName, 'R', 8, MUTED);
    x += 16 + textWidth(c.levelName, 'R', 8) + 16;
  }
  // Say it once (REP1): past three short years, the hatch is named here, not under each column.
  if (tightInKey(c)) {
    L.ops.push(`q ${num(x)} ${num(L.y - 9)} 10 7 re W n 0.72 0.17 0.12 RG 0.7 w ${[-7, -3, 1, 5, 9].map((d) => `${num(x + d)} ${num(L.y - 9)} m ${num(x + d + 7)} ${num(L.y - 2)} l`).join(' ')} S Q`);
    L.text(x + 14, L.y - 8, c.tightName, 'B', 8, WARN);
  }
  L.y -= 16;
  for (let s = 0; s < n; s += per) {
    const band = c.rows.slice(s, s + per), notes = band.map(under);
    const grouped = band.some((r) => r.group), foot = 24 + Math.max(...notes.map((u) => u.amounts.length * 9.5 + (u.note.length ? 1.5 + u.note.length * 9 : 0))) + 8;
    L.room((grouped ? 13 : 0) + plot + foot);
    // A kind of year named once, over its own years (FLOW1): the word, and a hairline over its columns.
    if (grouped) {
      band.forEach((r, i) => {
        if (!r.group || r.group === band[i - 1]?.group) return;
        let k = i; while (k + 1 < band.length && band[k + 1].group === r.group) k++;
        const x0 = LEFT + i * (col + gap), x1 = LEFT + k * (col + gap) + col;
        L.text(x0, L.y - 8, r.group.split(':')[0], 'R', LABEL, MUTED);
        L.ops.push(`q 0.75 G 0.5 w ${num(x0)} ${num(L.y - 11)} m ${num(x1)} ${num(L.y - 11)} l S Q`);
      });
      L.y -= 13;
    }
    const base = L.y - plot;
    band.forEach((r, i) => {
      const cx = LEFT + i * (col + gap), bx = cx + (col - box) / 2, cash = hOf(r.values[0]), due = hOf(r.values[1]);
      const need = lv !== undefined && r.values[1] > 0 ? hOf(lv * r.values[1]) : undefined;
      // The cash: an open box from nought, dashed in a part year.
      if (cash > 0) L.ops.push(`q 0.1 G 0.8 w ${r.part ? '[2 1.5] 0 d ' : ''}${num(bx + 0.4)} ${num(base)} m ${num(bx + 0.4)} ${num(base + cash - 0.4)} l ${num(bx + box - 0.4)} ${num(base + cash - 0.4)} l ${num(bx + box - 0.4)} ${num(base)} l S Q`);
      if (due > 0) L.ops.push(`${BAR_A} ${num(bx)} ${num(base)} ${num(box)} ${num(due)} re f`);
      // Short of the benchmark: the gap between the cash and the line, hatched red.
      if (need !== undefined && r.tight && need > cash) {
        const y0 = base + cash, h = need - cash, lines: string[] = [];
        for (let d = -h; d < box; d += 4) lines.push(`${num(bx + d)} ${num(y0)} m ${num(bx + d + h)} ${num(y0 + h)} l`);
        L.ops.push(`q ${num(bx)} ${num(y0)} ${num(box)} ${num(h)} re W n 0.72 0.17 0.12 RG 0.7 w ${lines.join(' ')} S Q`);
        L.ops.push(`q 0.72 0.17 0.12 RG 0.6 w ${num(bx + 0.3)} ${num(y0)} m ${num(bx + 0.3)} ${num(y0 + h)} l ${num(bx + box - 0.3)} ${num(y0 + h)} m ${num(bx + box - 0.3)} ${num(y0)} l S Q`);
      }
      if (need !== undefined) L.ops.push(`q ${r.tight ? '0.72 0.17 0.12 RG' : '0.1 G'} 1.6 w ${num(bx - 3)} ${num(base + need)} m ${num(bx + box + 3)} ${num(base + need)} l S Q`);
      // Under it: the ratio, the year, its amounts and its note, centred on the column.
      const mid = cx + col / 2, u = notes[i], tone = r.tight ? WARN : MUTED;
      let y = base - 12;
      if (r.ratio) { const f: Font = r.part && !r.tight ? 'R' : 'B', sz = r.part && !r.tight ? 9 : 10; L.text(mid - textWidth(r.ratio, f, sz) / 2, y, r.ratio, f, sz, r.tight ? WARN : r.part ? MUTED : INK); }
      y -= 11.5;
      L.text(mid - textWidth(r.label, r.tight ? 'B' : 'R', 8) / 2, y, r.label, r.tight ? 'B' : 'R', 8);
      for (const a of u.amounts) { y -= 9.5; L.text(mid - textWidth(a, 'R', 7) / 2, y, a, 'R', 7, MUTED); }
      if (u.note.length) y -= 1.5;
      for (const t of u.note) { y -= 9; L.text(mid - textWidth(t, 'R', 6.5) / 2, y, t, 'R', 6.5, tone); }
    });
    // The nought line under the columns.
    L.ops.push(`q 0.75 G 0.5 w ${num(LEFT)} ${num(base)} m ${num(LEFT + WIDTH)} ${num(base)} l S Q`);
    L.y = base - foot;
  }
  L.y -= 4;
}

/** Bold only on totals (INK1): a head row and a line are in the regular weight. */
const bold = (r: Row): Font => (r.kind === 'total' || r.kind === 'ratio' ? 'B' : 'R');

const sum = (xs: number[]) => xs.reduce((a, x) => a + x, 0), shares = (t: Table) => t.columns.slice(1).reduce((a, c) => a + (c.wrap ?? 0), 0);
/** A table's measures: the first column's width, the others', and the groups of columns that fit the width (the Word copy splits the same way). */
export function measure(t: Table) {
  // Every table in the label size, small or not: nothing on a paper under 10 pt (INK1); more columns split into more tables.
  const size = LABEL, lh = size * 1.3, pad = 5;
  const body = t.rows.filter((r) => r.kind !== 'head');
  // A column as wide as its figures and its head; where that would split the table, its head wraps to its longest word.
  const words = (x: string) => Math.max(0, ...x.split(' ').map((w) => textWidth(w, 'R', size)));
  const widths = (head: (x: string) => number) => t.columns.slice(1).map((c, j) => (c.wrap ? 0 : Math.max(40, head(c.label), c.sub ? textWidth(c.sub, 'R', size) : 0,
    ...body.map((r) => textWidth(r.cells[j + 1]?.text ?? '', bold(r), size))) + 2 * pad));
  let colW = widths((x) => textWidth(x, 'R', size));
  if (sum(colW) + 120 + (t.columns.some((c) => c.wrap) ? 100 : 0) > WIDTH) colW = widths(words);
  // The first column as wide as its longest name, within limits (a longer one wraps); a head row runs across the table.
  // Where the figures leave room on one line (a few years), the names take up to 260 pt of it, so fewer of them wrap.
  const room = WIDTH - colW.reduce((a, w) => a + w, 0) - pad, most = colW.some((w) => !w) ? 190 : Math.max(190, Math.min(260, room));
  const want = t.key ? Math.floor(WIDTH * t.key) : Math.min(most, Math.max(52, textWidth(t.columns[0].label, 'R', size), ...body.map((r) => textWidth(r.cells[0]?.text ?? '', bold(r), size)))) + pad;
  // Rather than split off a column or two (a lone Total), the names wrap narrower, down to 100 pt (INK1b: the estimate's
  // detailed estimate, four units headed and the rest, split its Rate and Amount off at 120).
  let keyW = !t.key && !shares(t) && want + sum(colW) > WIDTH && sum(colW) + 100 <= WIDTH ? Math.floor(WIDTH - sum(colW)) : want;
  // Columns of words share what the others leave, so the table fits the width; never narrower than their longest word or
  // figure, for a figure never wraps (INK1). Where that still runs past the width, the names wrap narrower first.
  const shared = shares(t);
  if (shared) {
    const longest = (texts: string[]) => Math.max(0, ...texts.flatMap((x) => x.split(' ').map((w) => textWidth(w, 'R', size))));
    // The first column never wider than its longest entry on one line (a bill's "3.2" gave its 85 pt to nothing).
    keyW = Math.min(keyW, Math.max(40, textWidth(t.columns[0].label, 'R', size), ...body.map((r) => textWidth(r.cells[0]?.text ?? '', bold(r), size))) + 2 * pad);
    const least = t.columns.slice(1).map((c, j) => (c.wrap ? Math.max(40, longest(body.map((r) => r.cells[j + 1]?.text ?? '')) + 2 * pad) : 0));
    const left = WIDTH - keyW - colW.reduce((a, w) => a + w, 0);
    t.columns.slice(1).forEach((c, j) => { if (c.wrap) colW[j] = Math.max(least[j], Math.floor((left * c.wrap) / shared)); });
    if (keyW + sum(colW) > WIDTH) keyW = Math.max(Math.min(keyW, longest(body.map((r) => r.cells[0]?.text ?? '')) + pad), Math.floor(WIDTH - sum(colW)));
  }
  // Columns in groups that fit the width, each group a table of its own with the first column repeated.
  const groups: number[][] = [];
  let used = WIDTH;
  colW.forEach((w, j) => {
    if (used + w > WIDTH) { groups.push([]); used = keyW; }
    groups[groups.length - 1].push(j);
    used += w;
  });
  const heads = t.columns.slice(1).map((c, j) => wrap(c.label, 'R', size, colW[j] - 2 * pad));
  const hasSub = t.columns.some((c) => c.sub), headerH = lh * (Math.max(1, ...heads.map((h) => h.length)) + (hasSub ? 1 : 0)) + 4;
  return { size, lh, pad, keyW, colW, groups, hasSub, headerH, heads };
}

/** A row's lines: its first cell's, and each column of words'. */
const rowLines = (t: Table, r: Row, m: ReturnType<typeof measure>) => Math.max(wrap(r.cells[0]?.text ?? '', bold(r), m.size, m.keyW - m.pad).length,
  ...t.columns.slice(1).map((c, j) => (c.wrap ? wrap(r.cells[j + 1]?.text ?? '', bold(r), m.size, m.colW[j] - 2 * m.pad).length : 1)));
/** Rows as tall as their lines; a head row a line more. */
const rowHeight = (t: Table, r: Row, m: ReturnType<typeof measure>, width: number) => r.kind === 'head'
  ? wrap(r.cells[0]?.text ?? '', 'R', m.size, width).length * m.lh + 5
  : rowLines(t, r, m) * m.lh + (r.kind ? 3 : 0);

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
    if (t.unit) { L.room(m.headerH + 3 * lh + 13); L.right(end, L.y - size, t.unit, 'R', size, MUTED); L.y -= 13; }
    const header = () => {
      const h = m.headerH - 2;
      L.room(h + 2 * lh);
      // The heads in grey, a dark hairline under them (INK1).
      L.text(LEFT, L.y - size, t.columns[0].label, 'R', size, MUTED);
      g.forEach((j, k) => {
        const c = t.columns[j + 1];
        m.heads[j].forEach((line, i) => {
          if (c.wrap) L.text(rights[k] - colW[j] - extra + pad, L.y - size - i * lh, line, 'R', size, MUTED);
          else L.right(rights[k] - pad, L.y - size - i * lh, line, 'R', size, MUTED);
        });
        if (c.sub) L.right(rights[k] - pad, L.y - size - m.heads[j].length * lh, c.sub, 'R', size, MUTED);
      });
      L.y -= h;
      L.rule(LEFT, end, L.y, 0.6, 0.25);
      L.y -= 2;
    };
    header();
    for (const r of t.rows) {
      if (r.kind === 'head') {
        // A group's name across the table, a dark hairline under it (INK1: no shaded band, no bold).
        const lines = wrap(r.cells[0]?.text ?? '', 'R', size, end - LEFT), h = rowHeight(t, r, m, end - LEFT);
        if (L.y - h - lh < BOTTOM) { L.newPage(); header(); }
        L.y -= 3;
        lines.forEach((line) => { L.text(LEFT, L.y - size, line, 'R', size); L.y -= lh; });
        L.rule(LEFT, end, L.y + 1, 0.6, 0.25);
        L.y -= 2;
        continue;
      }
      const f = bold(r), lines = wrap(r.cells[0]?.text ?? '', f, size, keyW - pad);
      if (L.y - rowHeight(t, r, m, end - LEFT) < BOTTOM) { L.newPage(); header(); }
      // A total in bold under a light hairline across its figures; a ratio is a total too (INK1).
      if (r.kind) { L.rule(LEFT + keyW, end, L.y, 0.5, 0.7); L.y -= 3; }
      const ink = r.note ? MUTED : INK;
      lines.forEach((line, i) => L.text(LEFT, L.y - size - i * lh, line, f, size, ink));
      g.forEach((j, k) => {
        const text = r.cells[j + 1]?.text ?? '';
        if (!t.columns[j + 1].wrap) return L.right(rights[k] - pad, L.y - size, text, f, size, ink);
        wrap(text, f, size, colW[j] - 2 * pad).forEach((line, i) => L.text(rights[k] - colW[j] - extra + pad, L.y - size - i * lh, line, f, size));
      });
      L.y -= rowLines(t, r, m) * lh;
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
  // The firm's colour, #rrggbb as firm.ts checks it (not imported: firm.ts reads this file's sizes).
  const hex = doc.firm && /^#?([0-9a-f]{6})$/i.exec(doc.firm.colour.trim())?.[1];
  if (hex) { const c = [0, 2, 4].map((i) => num(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' '); L.accent = { fill: `${c} rg`, line: `${c} RG` }; }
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

const GOOD = '0.08 0.45 0.27 rg', BAD = SHORT, MARIGOLD = '0.85 0.62 0.2 RG', TAG = '0.55 0.34 0 rg';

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
 * Each test a tile side by side, as SPEC4's summary sets its figures out: what is tested, the figure large, then its
 * benchmark as a sign ("≥ 1.25"), named once in the line under the title (`testsKey`). Say it once (REP1): only a tile
 * that falls short says so, with its mark, on the warning tint under an amber edge; the tiles that meet stand quiet.
 */
function tests(L: Layout, b: { title: string; targetName: string; items: Test[]; said?: string; rows?: boolean }) {
  if (b.rows) return testRows(L, b);
  const { title, items, said } = b, key = testsKey(b) ?? '';
  // Four tiles to a row at most (the project report tests eight ratios, O2c), all rows on the same columns.
  const gap = 8, cols = Math.min(4, Math.max(1, items.length)), w = (WIDTH - gap * (cols - 1)) / cols, pad = 9;
  const saidLines = said ? wrap(said, 'R', SIZE, WIDTH) : [];
  L.y -= 10;
  for (let r = 0; r * cols < items.length; r++) {
    const row = items.slice(r * cols, (r + 1) * cols);
    const labels = row.map((t) => wrap(t.label, 'R', LABEL, w - pad).slice(0, 2)), labH = 12.5 * Math.max(1, ...labels.map((x) => x.length));
    const subs = row.map((t) => (t.sub ? wrap(t.sub, 'R', LABEL, w - pad) : [])), subH = 12.5 * Math.max(0, ...subs.map((x) => x.length));
    // A miss's benchmark beside its answer where it fits, else on a line of its own under it, the row alike.
    const wd = (t: Test) => (shortOnTiles(b) ? t.word : ''), gapW = (t: Test) => (wd(t) ? textWidth(wd(t), 'R', LABEL) + 8 : 0);
    const beside = (t: Test) => t.ok || 15 + gapW(t) + textWidth(t.target, 'R', LABEL) <= w - pad, under = !row.every(beside);
    const h = labH + subH + 22 + 15 + (under ? 13 : 0), last = (r + 1) * cols >= items.length;
    // The key on the title's line, at its right, as a chart's unit sits (a line of its own only where both do not fit).
    const keyBeside = textWidth(title, 'B', TYPE.key) + 16 + textWidth(key, 'R', LABEL) <= WIDTH, top = keyBeside || !key ? 24 : 37;
    L.room((r ? 0 : top) + h + (last ? saidLines.length * LH : 0) + 6);
    if (!r) { L.text(LEFT, L.y - TYPE.key, title, 'B', TYPE.key); if (keyBeside) L.right(LEFT + WIDTH, L.y - TYPE.key, key, 'R', LABEL, MUTED); else L.text(LEFT, L.y - 30, key, 'R', LABEL, MUTED); L.rule(LEFT, LEFT + WIDTH, L.y - top + 4, 0.6, 0.25); L.y -= top; }
    row.forEach((t, i) => {
      const x = LEFT + i * (w + gap), top = L.y;
      // INK1: no tile, no fill; the figure in the key size, its benchmark in grey, a miss marked in the colour for what falls short.
      let y = top - 10;
      labels[i].forEach((line, k) => L.text(x, y - k * 12.5, line, 'R', LABEL, MUTED));
      subs[i].forEach((line, k) => L.text(x, y - 12.5 * labels[i].length - k * 12.5, line, 'R', LABEL, MUTED));
      y -= labH + subH + 16;
      L.text(x, y, t.value, 'B', TYPE.key, t.ok ? INK : SHORT);
      y -= 15;
      if (t.ok) { L.text(x, y, t.target, 'R', LABEL, MUTED); return; }
      mark(L, x + 5.5, y + 3.5, 5.5, false);
      if (wd(t)) L.text(x + 15, y, wd(t), 'R', LABEL, SHORT);
      if (!under) L.text(x + 15 + gapW(t), y, t.target, 'R', LABEL, MUTED);
      else L.text(x, y - 13, wrap(t.target, 'R', LABEL, w - pad)[0], 'R', LABEL, MUTED);
    });
    L.y -= h + 6;
  }
  if (saidLines.length) L.lines(saidLines, LEFT, SIZE, 'R', INK);
  L.y -= 2;
}

/**
 * Tests a line each, as the live sheet sets its Key ratios (UX-47.5): the name (a "÷" name as a stacked fraction, its
 * qualifier beside it), the figure, then its year and benchmark in grey; a miss in the colour for what falls short, marked.
 */
function testRows(L: Layout, b: { title: string; targetName: string; items: Test[]; said?: string }) {
  const { title, items, said } = b, key = rowsKey(b) ?? '', small = LABEL, fig = LEFT + WIDTH * 0.5, meta = fig + 12;
  const saidLines = said ? wrap(said, 'R', SIZE, WIDTH) : [];
  // The year beside the figure, wrapped where a long one would run past the benchmark ("2027-28 on the project’s own assets").
  const lead = (t: Test) => (t.ok ? 0 : 12 + (shortOnTiles(b) ? textWidth(t.word, 'R', LABEL) + 8 : 0));
  const subLines = (t: Test) => (t.sub ? wrap(t.sub, 'R', LABEL, LEFT + WIDTH - meta - lead(t) - textWidth(t.target, 'R', LABEL) - 10) : []);
  const height = (t: Test) => Math.max(fractionOf(t.label) ? 2 * small + 13 : 21, subLines(t).length * 12.5 + 8);
  L.y -= 10;
  const keyBeside = textWidth(title, 'B', TYPE.key) + 16 + textWidth(key, 'R', LABEL) <= WIDTH, top = keyBeside || !key ? 24 : 37;
  L.room(top + height(items[0]) * Math.min(3, items.length));
  L.text(LEFT, L.y - TYPE.key, title, 'B', TYPE.key);
  if (keyBeside) L.right(LEFT + WIDTH, L.y - TYPE.key, key, 'R', LABEL, MUTED); else L.text(LEFT, L.y - 30, key, 'R', LABEL, MUTED);
  L.rule(LEFT, LEFT + WIDTH, L.y - top + 4, 0.6, 0.25);
  L.y -= top - 2;
  items.forEach((t, i) => {
    const h = height(t), mid = L.y - h / 2, f = fractionOf(t.label);
    L.room(h + (i === items.length - 1 ? saidLines.length * LH : 0));
    if (f) {
      // The top over the bottom, a hairline between, each centred on the wider; the qualifier after, in grey.
      const den = f.den.charAt(0).toUpperCase() + f.den.slice(1), w = Math.max(textWidth(f.top, 'R', small), textWidth(den, 'R', small)) + 6;
      L.text(LEFT + (w - textWidth(f.top, 'R', small)) / 2, mid + 3, f.top, 'R', small);
      L.rule(LEFT, LEFT + w, mid, 0.5, 0.35);
      L.text(LEFT + (w - textWidth(den, 'R', small)) / 2, mid - 3 - small * 0.78, den, 'R', small);
      if (f.note) L.text(LEFT + w + 6, mid - 3.5, f.note, 'R', small, MUTED);
    } else L.text(LEFT, mid - 3.5, t.label, 'R', LABEL);
    L.right(fig, mid - 3.5, t.value, 'B', 11, t.ok ? INK : SHORT);
    let x = meta;
    if (!t.ok) { mark(L, x + 4.5, mid, 4.5, false); x += 12; if (shortOnTiles(b)) { L.text(x, mid - 3.5, t.word, 'R', LABEL, SHORT); x += textWidth(t.word, 'R', LABEL) + 8; } }
    const sl = subLines(t), y0 = mid - 3.5 + ((sl.length - 1) * 12.5) / 2;
    sl.forEach((line, k) => L.text(x, y0 - k * 12.5, line, 'R', LABEL, MUTED));
    if (sl.length) x += Math.max(...sl.map((line) => textWidth(line, 'R', LABEL))) + 10;
    L.text(x, mid - 3.5, t.target, 'R', LABEL, MUTED);
    L.y -= h;
    if (i < items.length - 1) L.rule(LEFT, LEFT + WIDTH, L.y, 0.4, 0.85);
  });
  L.y -= 8;
  if (saidLines.length) L.lines(saidLines, LEFT, SIZE, 'R', INK);
  L.y -= 2;
}

/**
 * Amounts on one straight scale from nought (Pictures.tsx `Limits`): each limit a bar, the one that sets the loan in ink
 * and named, the others grey; the amount applied for a marigold line across them all, named under them.
 */
function limits(L: Layout, l: Limits) {
  const label = 150, fig = 78, span = WIDTH - label - fig - 8, x0 = LEFT + label, bar = 8, tag = l.rows.length > 1, row = tag ? 26 : 18;
  // One limit far past the rest would squash them to slivers: it is cut near its end, its figure beside it (limitScale).
  const { share, broken } = limitScale(l), at = (v: number) => x0 + share(v) * span, short = limitsShort(l);
  L.y -= 12.5;
  L.room(19 + l.rows.length * row + 22);
  chartHead(L, l.title, short.unit);
  const first = L.y;
  for (const r of l.rows) {
    const t = L.y, mid = t - 8;
    // Bold only on totals (INK1): the limit that sets the loan in the ink, the rest in the grey.
    L.text(LEFT, t - 9, wrap(r.label, 'R', 9, label - 10)[0], 'R', 9, r.sets ? INK : MUTED);
    if (r.sets && tag) L.text(LEFT, t - 21, l.setsName, 'B', 7.5, TAG);
    const end = at(r.value), b0 = mid - bar / 2;
    L.ops.push(`0.93 g ${num(x0)} ${num(b0)} ${num(span)} ${num(bar)} re f`);
    L.ops.push(`${r.sets ? INK : '0.66 g'} ${num(x0)} ${num(b0)} ${num(Math.max(1.5, end - x0))} ${num(bar)} re f`);
    if (broken(r.value)) L.ops.push(`q 1 g ${num(end - 12)} ${num(b0 - 1)} m ${num(end - 8.5)} ${num(b0 - 1)} l ${num(end - 5.5)} ${num(b0 + bar + 1)} l ${num(end - 9)} ${num(b0 + bar + 1)} l f Q`);
    L.right(LEFT + WIDTH, mid - 3.3, short.text(r.value), 'R', 9.5, r.sets ? INK : MUTED);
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
  L.text(LEFT, L.y - TYPE.key, d.title, 'B', TYPE.key);
  L.y -= TYPE.key + 9;
  const base = L.y - above - H;
  d.rows.forEach((r, i) => {
    const b = sc.blocks[i], x = LEFT + b.from * WIDTH + (i ? gap : 0), w = b.width * WIDTH - (i ? gap : 0) - (i < n - 1 ? gap : 0);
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
  L.rule(LEFT, LEFT + WIDTH, base, 0.6, 0.35);
  // The key: a filled swatch, an outlined one, a dashed line, each with its words.
  let x = LEFT;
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
const FILL: Record<Tone, string> = { ink: INK, muted: MUTED, navy: NAVY, marigold: '0.85 0.62 0.2 rg', g1: '0.84 g', g2: '0.68 g', g3: '0.52 g', g4: '0.38 g',
  paper: '1 g', tint: WARN_TINT, warn: WARN, bad: '0.72 0.17 0.12 rg', rule: '0.6 g' };
const stroke = (t: Tone) => FILL[t].replace(/ rg$/, ' RG').replace(/ g$/, ' G');

/** The glance's marks (glance.ts) from the cursor down, kept on one page; its plain tables instead where they would not fit. */
function glance(L: Layout, b: Extract<Block, { kind: 'glance' }>, entries: string[]) {
  const { h, marks } = glanceMarks(b.glance, WIDTH);
  if (h > TOP - BOTTOM - 20) { b.plain.forEach((x, i) => block(L, x, b.plain[i + 1], entries)); return; }
  L.y -= 12;
  L.room(h);
  const top = L.y, X = (x: number) => LEFT + x, Y = (y: number) => top - y;
  for (const m of marks) {
    if (m.k === 'rect') L.ops.push(`q ${FILL[m.tone]} ${num(X(m.x))} ${num(Y(m.y + m.h))} ${num(m.w)} ${num(m.h)} re f Q`);
    else if (m.k === 'line') L.ops.push(`q ${stroke(m.tone)} ${num(m.w)} w ${num(X(m.x1))} ${num(Y(m.y1))} m ${num(X(m.x2))} ${num(Y(m.y2))} l S Q`);
    else {
      const font: Font = m.bold ? 'B' : 'R', w = textWidth(m.s, font, m.size);
      L.text(X(m.x) - (m.anchor === 'middle' ? w / 2 : m.anchor === 'end' ? w : 0), Y(m.y), m.s, font, m.size, FILL[m.tone]);
    }
  }
  L.y -= h + 8;
}

// ---- Drawings of words (PAPER2b, after SPEC4's chapters 3 to 5 and Annex B) ----

type Plan = { h: number; draw: (top: number) => void };
type Kind<K extends Drawing['kind']> = Extract<Drawing, { kind: K }>;
const ARROW = '0.55 g', HAIR = '0.85 G', LIGHT = '0.965 g', FADE = ['0.72 0.75 0.79 rg', '0.82 0.84 0.87 rg', '0.9 0.91 0.93 rg'];
const box = (x: number, top: number, w: number, h: number, fill: string, stroke?: string) =>
  `q ${fill} ${stroke ? `${stroke} 0.8 w ` : ''}${num(x)} ${num(top - h)} ${num(w)} ${num(h)} re ${stroke ? 'B' : 'f'} Q`;

/** A drawing under its title, kept on one page; its title and table instead where it would not fit on one. */
function drawing(L: Layout, b: Extract<Block, { kind: 'drawing' }>, entries: string[]) {
  const d = b.drawing, plan = PLANS[d.kind](L, d as never), title = wrap(d.title, 'B', TYPE.key, WIDTH), head = title.length * 18 + 7;
  if (head + plan.h > TOP - BOTTOM - 20) { b.plain.forEach((x, i) => block(L, x, b.plain[i + 1], entries)); return; }
  L.y -= 12.5;
  L.room(head + plan.h);
  title.forEach((line, i) => L.text(LEFT, L.y - TYPE.key - i * 18, line, 'B', TYPE.key));
  L.y -= head;
  plan.draw(L.y);
  L.y -= plan.h + 8;
}

/** The steps as boxes left to right (six to a row at most), an arrow between each; the slowest on the warning tint. */
function flow(L: Layout, d: Kind<'flow'>): Plan {
  const n = d.steps.length, per = Math.ceil(n / Math.ceil(n / 6)), arrow = 14, pad = 6, w = (WIDTH - (per - 1) * arrow) / per, tw = w - 2 * pad;
  const boxes = d.steps.map((s) => ({ s, name: wrap(s.name, 'B', 8.5, tw), does: wrap(s.does, 'R', 7.5, tw), flag: s.flag ? wrap(s.flag, 'B', 7, tw) : [] }));
  const hOf = (x: (typeof boxes)[number]) => 2 * pad + x.name.length * 12.5 + (x.does.length ? 2 + x.does.length * 12.5 : 0) + (x.flag.length ? 3 + x.flag.length * 12.5 : 0);
  const rows = Array.from({ length: Math.ceil(n / per) }, (_, r) => boxes.slice(r * per, (r + 1) * per)), hs = rows.map((r) => Math.max(...r.map(hOf)));
  return {
    h: hs.reduce((a, b) => a + b, 0) + (rows.length - 1) * 10,
    draw: (top) => rows.forEach((row, r) => {
      const t = top - hs.slice(0, r).reduce((a, b) => a + b + 10, 0), h = hs[r];
      row.forEach((x, i) => {
        const left = LEFT + i * (w + arrow);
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
  const k = d.levels.length, gap = 6, pad = 6, cw = (WIDTH - (k - 1) * gap) / k, tw = cw - 2 * pad, strip = d.axis ? 15 : 0;
  const heads = d.levels.map((l) => ({ name: wrap(l.name, 'B', 8.5, tw), means: l.means ? wrap(l.means, 'R', 7, tw) : [] }));
  const headH = Math.max(...heads.map((x) => 2 * pad + x.name.length * 12.5 + x.means.length * 12.5));
  const cards = d.levels.map((l) => l.cards.map((c) => ({ who: wrap(c.who, 'B', 8, tw), said: wrap(c.said, 'R', 7.5, tw), date: c.date })));
  const cardH = (c: (typeof cards)[number][number]) => 2 * pad - 1 + c.who.length * 12.5 + c.said.length * 12.5 + (c.date ? 12.5 : 0);
  const colH = cards.map((cs) => cs.reduce((a, c) => a + cardH(c) + 4, 0));
  // From navy (the firmest) to a light grey-blue (the loosest): white words on the dark half, ink on the light.
  const tint = (i: number) => { const t = k > 1 ? i / (k - 1) : 0, c = [0.11, 0.2, 0.36].map((v, j) => v + ([0.86, 0.88, 0.92][j] - v) * t); return { fill: `${c.map(num).join(' ')} rg`, dark: t < 0.5 }; };
  return {
    h: strip + headH + 4 + Math.max(...colH),
    draw: (top) => {
      if (d.axis) {
        const [a, b] = d.axis, x1 = LEFT + textWidth(a, 'B', 7.5) + 6, x2 = LEFT + WIDTH - textWidth(b, 'B', 7.5) - 6;
        L.text(LEFT, top - 8, a, 'B', 7.5, MUTED);
        L.right(LEFT + WIDTH, top - 8, b, 'B', 7.5, MUTED);
        L.ops.push(`q 0.6 G 0.6 w ${num(x1)} ${num(top - 5.5)} m ${num(x2 - 5)} ${num(top - 5.5)} l S Q`, `${ARROW} ${num(x2 - 6)} ${num(top - 2.5)} m ${num(x2 - 6)} ${num(top - 8.5)} l ${num(x2)} ${num(top - 5.5)} l f`);
      }
      const t0 = top - strip;
      d.levels.forEach((_, i) => {
        const x = LEFT + i * (cw + gap), { fill, dark } = tint(i);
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

/** Months across, shaded in turn; each row's label and its "when" as written, a bar over its months or a dot on its day. */
function timeline(L: Layout, d: Kind<'timeline'>): Plan {
  const label = 170, m = d.months.length, cw = (WIDTH - label) / m, x0 = LEFT + label, head = 30, ms = 10;
  const rows = d.rows.map((r) => ({ r, label: wrap(r.label, r.mark ? 'B' : 'R', 8.5, label - 12), when: wrap(r.when, 'R', 7, label - 12) }));
  const hOf = (x: (typeof rows)[number]) => Math.max(24, 7 + x.label.length * 12.5 + x.when.length * 12.5 + 3), hs = rows.map(hOf), body = hs.reduce((a, b) => a + b, 0);
  return {
    h: head + body,
    draw: (top) => {
      d.months.forEach(([name, year], i) => {
        const cx = x0 + (i + 0.5) * cw;
        if (i % 2 === 0) L.shade(x0 + i * cw, top - head + 4, cw, body + 4, '0.955 g');
        L.text(cx - textWidth(name, 'B', ms) / 2, top - 9, name, 'B', ms, MUTED);
        if (year) L.text(cx - textWidth(year, 'R', 6.5) / 2, top - 22, year, 'R', 10, MUTED);
      });
      let t = top - head;
      rows.forEach((x, i) => {
        const h = hs[i], mid = t - 10;
        L.ops.push(`q ${HAIR} 0.4 w ${num(LEFT)} ${num(t)} m ${num(LEFT + WIDTH)} ${num(t)} l S Q`);
        let y = t - 13;
        for (const line of x.label) { L.text(LEFT, y, line, x.r.mark ? 'B' : 'R', 8.5); y -= 12.5; }
        for (const line of x.when) { L.text(LEFT, y + 1, line, 'R', 7, MUTED); y -= 12.5; }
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
  const label = 170, x0 = LEFT + label, span = WIDTH - label - 4, markH = d.marks.length ? d.marks.length * 13 + 4 : 0;
  // An open band ("Above ₹400 a kg") gets a third past its start, so it reads as running on rather than as a sliver.
  const most = Math.max(1, ...d.rows.flatMap((r) => (r.open ? [r.lo * 1.35] : [r.lo * 1.15, r.hi * 1.15])), ...d.marks.map((m) => m.value * 1.15));
  const at = (v: number) => x0 + (Math.max(0, v) / most) * span;
  const rows = d.rows.map((r) => ({ r, label: wrap(r.label, 'B', 8.5, label - 12), how: r.how ? wrap(r.how, 'R', 7, label - 12) : [] }));
  const hs = rows.map((x) => Math.max(32, 6 + x.label.length * 12.5 + x.how.length * 12.5 + 4)), body = hs.reduce((a, b) => a + b, 0);
  const tops = hs.map((_, i) => hs.slice(0, i).reduce((a, b) => a + b, 0));
  return {
    h: markH + body,
    draw: (top) => {
      const b0 = top - markH, end = b0 - body;
      // The tracks and bars, then the marks' lines over them, then the words on white so no line crosses a price.
      rows.forEach(({ r }, i) => {
        const t = b0 - tops[i], lo = at(r.lo), hi = r.open ? x0 + span : Math.max(at(r.hi), lo + 3);
        L.ops.push(`0.95 g ${num(x0)} ${num(t - 22)} ${num(span)} 8 re f`);
        if (r.open) {
          const solid = Math.max(3, hi - lo - 3 * 9);
          L.ops.push(`${BAR_B} ${num(lo)} ${num(t - 22)} ${num(solid)} 8 re f`);
          FADE.forEach((f, k) => L.ops.push(`${f} ${num(lo + solid + k * 9)} ${num(t - 22)} 9 8 re f`));
        } else L.ops.push(`${BAR_B} ${num(lo)} ${num(t - 22)} ${num(hi - lo)} 8 re f`);
        L.ops.push(`q ${HAIR} 0.4 w ${num(LEFT)} ${num(t - hs[i])} m ${num(LEFT + WIDTH)} ${num(t - hs[i])} l S Q`);
      });
      d.marks.forEach((mk, i) => {
        const mx = at(mk.value), base = top - 10 - i * 13;
        L.ops.push(`q ${MARIGOLD} 1.4 w ${num(mx)} ${num(base + 6)} m ${num(mx)} ${num(end + 2)} l S Q`);
      });
      rows.forEach((x, i) => {
        const { r } = x, t = b0 - tops[i], tw = textWidth(r.text, 'R', 7.5), tx = Math.min(at(r.lo), x0 + span - tw);
        let y = t - 11;
        for (const line of x.label) { L.text(LEFT, y, line, 'B', 8.5); y -= 12.5; }
        for (const line of x.how) { L.text(LEFT, y + 1, line, 'R', 7, MUTED); y -= 12.5; }
        L.shade(tx - 2, t - 2.5, tw + 4, 9.5, '1 g');
        L.text(tx, t - 9.5, r.text, 'R', 7.5);
      });
      // Each mark named on a line of its own above the bands, its line running from there down through them all.
      d.marks.forEach((mk, i) => {
        const mx = at(mk.value), w = textWidth(`${mk.label}  ${mk.text}`, 'B', 7.5), base = top - 10 - i * 13;
        const tx = mx + 4 + w <= LEFT + WIDTH ? mx + 4 : mx - 4 - w;
        L.text(tx, base, mk.label, 'B', 7.5, TAG);
        L.text(tx + textWidth(`${mk.label}  `, 'B', 7.5), base, mk.text, 'B', 7.5);
      });
    },
  };
}

/** A frame for each photograph, three to a row: dashed, hatched, its caption and the line under it in the middle. */
function frames(L: Layout, d: Kind<'frames'>): Plan {
  const gap = 10, w = (WIDTH - 2 * gap) / 3, fh = 92, n = d.items.length, rows = Math.ceil(n / 3);
  return {
    h: rows * fh + (rows - 1) * gap,
    draw: (top) => d.items.forEach((it, i) => {
      const x = LEFT + (i % 3) * (w + gap), t = top - Math.floor(i / 3) * (fh + gap);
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

const rgb = (hex: string) => [0, 2, 4].map((i) => num(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');

/** One floor under its name, kept on one page, drawn at its scale from the text's left edge: the rooms, walls, doors and
 * windows as the page draws them (drawing.ts), in the paper's greys (plan-sheet.ts), each label on a white halo. */
function planFloor(L: Layout, f: PlanFloor) {
  const head = f.name ? 22 : 0, h = f.h * f.px;
  L.y -= 10;
  L.room(head + h);
  if (f.name) { L.text(LEFT, L.y - TYPE.key, f.name, 'B', TYPE.key); L.y -= head; }
  const top = L.y, X = (x: number) => num(LEFT + x), Y = (y: number) => num(top - y);
  const path = (segs: Seg[]) => segs.map((s) => (s.k === 'Z' ? 'h' : s.k === 'M' ? `${X(s.x)} ${Y(s.y)} m` : s.k === 'L' ? `${X(s.x)} ${Y(s.y)} l` : `${X(s.x1)} ${Y(s.y1)} ${X(s.x2)} ${Y(s.y2)} ${X(s.x)} ${Y(s.y)} c`)).join(' ');
  for (const m of f.marks) {
    if (m.t === 'text') {
      const t = textAt(m, f.px), color = `${rgb(inkOf(m.c).fill ?? '1A1A1A')} rg`, at = `${X(t.x)} ${Y(t.y)} Td <${hex(m.text)}> Tj`;
      L.ops.push(`q 1 G 2.4 w 1 j BT 1 Tr /F${t.font === 'B' ? 2 : 1} ${num(t.size)} Tf ${at} ET Q`, `BT ${color} /F${t.font === 'B' ? 2 : 1} ${num(t.size)} Tf ${at} ET`);
      continue;
    }
    const ink = inkOf(m.c), segs = marksSegs(m, f.px);
    if (!segs.length) continue;
    const style = [ink.fill ? `${rgb(ink.fill)} rg` : '', ink.stroke ? `${rgb(ink.stroke)} RG ${num(ink.width ?? 0.5)} w` : '', ink.square ? '2 J' : '', ink.dash ? `[${ink.dash.map(num).join(' ')}] 0 d` : ''].filter(Boolean).join(' ');
    L.ops.push(`q ${style} ${path(segs)} ${ink.fill && ink.stroke ? 'B' : ink.fill ? 'f' : 'S'} Q`);
  }
  L.y -= h + 6;
}
