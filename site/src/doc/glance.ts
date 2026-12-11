/**
 * At a glance (GLANCE1, REVIEW.md "The plan" 3): the report's findings as one page of pictures, no prose. The DSCR as one
 * bar a year (the cash for debt service its height, the debt service a band within it from nought, the ratio on top, the
 * cash the benchmark needs a marigold tick); the profit and loss as one bar a year (the sales its height, cut into the
 * costs, interest and depreciation, tax and the profit after tax, the EBITDA marked beside it); under each, the year and
 * the figures in a row a line.
 *
 * Pure geometry: the marks in points, y down from the drawing's top, the same for the PDF (layout.ts) and the page's paper
 * (Paper.tsx), so the page shows the paper itself. Every figure printed is a text the engine's tables already show; the
 * numbers only place the marks (a bar's height, the benchmark's tick at the due times the level). White A4, navy and
 * marigold the only colours, the greys a step apart that a photocopy keeps, nothing under 0.75 pt.
 */

/** A mark's colour, named by its job: each paper maps it to its own (the PDF's greys, the page's ink mixed into its paper). */
export type Tone = 'ink' | 'muted' | 'navy' | 'marigold' | 'g1' | 'g2' | 'g3' | 'g4' | 'paper' | 'tint' | 'warn' | 'bad' | 'rule' | 'wash';
export type Mark =
  | { k: 'rect'; x: number; y: number; w: number; h: number; tone: Tone }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; tone: Tone; w: number }
  | { k: 'text'; x: number; y: number; s: string; size: number; bold?: boolean; tone: Tone; anchor?: 'start' | 'middle' | 'end'; tip?: string };

export interface GlanceDscr {
  title: string;
  /** The panel's own unit (UX-43.10: lakh or crore by its largest figure), said once in its head; else the drawing's. */
  unit?: string;
  names: { cash: string; due: string; ratio: string; level?: string; tight: string };
  /** The benchmark the lowest year is tested against: its tick on each bar sits at the year's due times it. */
  level?: number;
  rows: { label: string; cash: number; due: number; cashText: string; dueText: string; ratio?: string; tight?: boolean; note?: string }[];
}
/** The parts a year's sales go to, bottom up. */
export type Seg = 'variable' | 'fixed' | 'finance' | 'tax' | 'profit';
export const SEGS: Seg[] = ['variable', 'fixed', 'finance', 'tax', 'profit'];
export interface GlancePl {
  title: string;
  /** The panel's own unit, as the DSCR's. */
  unit?: string;
  names: Record<Seg, string> & { sales: string; ebitda: string };
  /** `parts`: the profit and loss's own lines, each in its group, in the statement's order; `pat` places the profit's part. */
  rows: { label: string; sales: number; salesText: string; parts: { seg: Seg; value: number }[]; ebitda?: number; ebitdaText: string; patText: string; pat: number }[];
}
/** The head box (REV43c, Rahul's image 2): the cost and the NPV, the NPV drawn against the cost, the view in words and
 * the returns. `n` only scales the two bars; the texts are the engine's figures as its tables print them. */
export interface GlanceHead {
  word: string; ok: boolean; say: string;
  cost: { label: string; text: string; n: number };
  npv?: { label: string; text: string; n: number };
  returns: { label: string; text: string }[];
}
/** A ratio's row: its years place the strip's bars (`one` a single figure, drawn as one bar across), the level the
 * benchmark's line; `value` and `levelText` are the engine's words; `tip` its working, behind a tap on the page. */
export interface GlanceRatio {
  label: string; tip?: string; years: { fy: string; v?: number }[]; one?: number;
  level?: number; at?: 'least' | 'most'; value: string; levelText: string; verdict?: 'meets' | 'misses';
}
export interface GlanceRatios {
  names: { ratio: string; years: string; value: string; level: string; view: string; meets: string; misses: string };
  groups: { label: string; question: string; rows: GlanceRatio[] }[];
}
/** `spoken`: the drawing read aloud with every figure in whole rupees, where the marks print them shorter (UX-43.10). */
export interface Glance {
  unit: string; head?: GlanceHead; ratios?: GlanceRatios; takeaways?: { title: string; items: { ok: boolean; text: string }[] };
  dscr?: GlanceDscr; pl?: GlancePl; spoken?: string;
}

/** The parts some year's bar is cut into, in the stack's order: what the key names. */
const segsOf = (p: GlancePl) => SEGS.filter((k) => p.rows.some((r) => r.parts.some((x) => x.seg === k && x.value > 0)) || (k === 'profit' && p.rows.some((r) => r.pat > 0)));

/** The words the drawing prints, in reading order: what `docText` reads for it. */
export function glanceText(g: Glance): string[] {
  const out: string[] = [];
  if (g.head) {
    const h = g.head;
    out.push(`${h.word}: ${h.say}`, `${h.cost.label}: ${h.cost.text}`, ...(h.npv ? [`${h.npv.label}: ${h.npv.text}`] : []), ...h.returns.map((r) => `${r.label}: ${r.text}`));
  }
  if (g.ratios) {
    const n = g.ratios.names;
    out.push([n.ratio, n.years, n.value, n.level, n.view].join(' | '));
    for (const gr of g.ratios.groups) out.push(`${gr.label}: ${gr.question}`, ...gr.rows.map((r) => `${r.label}: ${[r.value, r.levelText, r.verdict === 'misses' ? n.misses : ''].filter(Boolean).join(' | ')}`));
  }
  if (g.takeaways) out.push(g.takeaways.title, ...g.takeaways.items.map((t) => t.text));
  if (g.dscr || g.pl) out.push((g.dscr ? g.dscr.unit : g.pl?.unit) ?? g.unit);
  if (g.dscr) {
    const d = g.dscr;
    out.push(d.title, [d.names.cash, d.names.due, d.names.level, d.names.ratio, d.rows.some((r) => r.tight) ? d.names.tight : ''].filter(Boolean).join(' | '),
      ...d.rows.map((r) => `${r.label}: ${[r.ratio ?? r.note ?? '', r.cashText, r.dueText].filter(Boolean).join(' | ')}`));
  }
  if (g.pl) {
    const p = g.pl;
    if (g.dscr && p.unit) out.push(p.unit);
    out.push(p.title, [...segsOf(p).map((k) => p.names[k]), p.names.ebitda].join(' | '),
      ...p.rows.map((r) => `${r.label}: ${[r.salesText, r.ebitdaText, r.patText].join(' | ')}`));
  }
  return out;
}

/** About how wide a line of text runs (the face's figures are 0.6 of an em): enough to fit a column, never to place a word. */
export const roughWidth = (s: string, size: number, bold = false) =>
  [...s].reduce((a, c) => a + (/[0-9]/.test(c) ? 0.6 : /[,.:;' ]/.test(c) ? 0.28 : /[A-Z₹%]/.test(c) ? 0.66 : 0.52), 0) * size * (bold ? 1.05 : 1);

const TONES: Record<Seg, Tone> = { variable: 'g1', fixed: 'g2', finance: 'g3', tax: 'g4', profit: 'navy' };
const PH = 92, GUTTER = 66, ROW = 10, FIG = 7;

/** A key: each swatch and its words, flowing on as many lines as the width needs. */
function key(marks: Mark[], top: number, width: number, items: { tone: Tone; kind: 'box' | 'tick' | 'bracket' | 'none'; text: string }[]) {
  let x = 0, y = top;
  for (const it of items) {
    const w = (it.kind === 'none' ? 0 : 13) + roughWidth(it.text, 7.5) + 12;
    if (x && x + w > width) { x = 0; y += 11; }
    if (it.kind === 'box') marks.push({ k: 'rect', x, y: y - 6.5, w: 9, h: 7, tone: it.tone });
    if (it.kind === 'tick') marks.push({ k: 'line', x1: x, y1: y - 3, x2: x + 10, y2: y - 3, tone: it.tone, w: 1.5 });
    if (it.kind === 'bracket') marks.push({ k: 'line', x1: x + 4, y1: y - 7.5, x2: x + 4, y2: y + 0.5, tone: it.tone, w: 1.3 },
      { k: 'line', x1: x + 1.5, y1: y - 7.5, x2: x + 4, y2: y - 7.5, tone: it.tone, w: 1 }, { k: 'line', x1: x + 1.5, y1: y + 0.5, x2: x + 4, y2: y + 0.5, tone: it.tone, w: 1 });
    marks.push({ k: 'text', x: x + (it.kind === 'none' ? 0 : 13), y, s: it.text, size: 7.5, tone: 'muted' });
    x += w;
  }
  return y;
}

/** A figure's size in its column: 7 pt, smaller only where the column is too narrow for the widest of them. */
const fitSize = (texts: string[], cw: number, bold = false) => Math.max(5.5, Math.min(FIG, ...texts.map((t) => (FIG * (cw - 4)) / Math.max(1, roughWidth(t, FIG, bold)))));

/** The rows of figures under a panel's years: the row's name at the left, each year's figure under its bar. */
function figureRows(marks: Mark[], top: number, cw: number, lines: { name: string; texts: string[]; tones?: Tone[]; bold?: boolean }[]) {
  lines.forEach((l, j) => {
    const y = top + j * ROW, size = fitSize(l.texts, cw, l.bold);
    if (j) marks.push({ k: 'line', x1: 0, y1: y - ROW + 2.5, x2: GUTTER + cw * l.texts.length, y2: y - ROW + 2.5, tone: 'rule', w: 0.75 });
    marks.push({ k: 'text', x: 0, y, s: l.name, size: 7, tone: 'muted' });
    l.texts.forEach((t, i) => marks.push({ k: 'text', x: GUTTER + cw * (i + 0.5), y, s: t, size, bold: l.bold, tone: l.tones?.[i] ?? 'ink', anchor: 'middle' }));
  });
  return top + (lines.length - 1) * ROW;
}

function dscrPanel(marks: Mark[], d: GlanceDscr, top: number, width: number, unit?: string): number {
  marks.push({ k: 'text', x: 0, y: top + 10, s: d.title, size: 9.5, bold: true, tone: 'ink' });
  if (unit) marks.push({ k: 'text', x: width, y: top + 10, s: unit, size: 7.5, tone: 'muted', anchor: 'end' });
  const tight = d.rows.some((r) => r.tight);
  const kEnd = key(marks, top + 24, width, [
    { tone: 'g1', kind: 'box', text: d.names.cash }, { tone: 'navy', kind: 'box', text: d.names.due },
    ...(d.level !== undefined && d.names.level ? [{ tone: 'marigold' as Tone, kind: 'tick' as const, text: d.names.level }] : []),
    { tone: 'ink', kind: 'none', text: d.names.ratio },
    ...(tight ? [{ tone: 'tint' as Tone, kind: 'box' as const, text: d.names.tight }] : []),
  ]);
  const n = d.rows.length, cw = (width - GUTTER) / Math.max(1, n), bw = Math.min(cw * 0.46, 40), plot = kEnd + 18, base = plot + PH;
  const top0 = Math.max(1, ...d.rows.map((r) => Math.max(r.cash, r.due, d.level !== undefined ? r.due * d.level : 0)));
  const y = (v: number) => base - (Math.max(0, v) / top0) * PH;
  d.rows.forEach((r, i) => {
    const cx = GUTTER + cw * (i + 0.5), x = cx - bw / 2;
    if (r.tight) marks.push({ k: 'rect', x: cx - cw / 2 + 1.5, y: plot - 14, w: cw - 3, h: base - plot + 14 + 2 * ROW + 6, tone: 'tint' });
    if (r.cash > 0) marks.push({ k: 'rect', x, y: y(r.cash), w: bw, h: base - y(r.cash), tone: 'g1' });
    if (r.due > 0) marks.push({ k: 'rect', x, y: y(r.due), w: bw, h: base - y(r.due), tone: 'navy' });
    // Due above the cash (a DSCR under 1): where the cash ends, a white line across the band.
    if (r.due > r.cash && r.cash > 0) marks.push({ k: 'line', x1: x, y1: y(r.cash), x2: x + bw, y2: y(r.cash), tone: 'paper', w: 1 });
    const tick = d.level !== undefined && r.due > 0 ? y(r.due * d.level) : base;
    if (tick < base) marks.push({ k: 'line', x1: x - 3, y1: tick, x2: x + bw + 3, y2: tick, tone: 'marigold', w: 1.5 });
    const head = Math.min(y(r.cash), y(r.due), tick) - 4;
    if (r.ratio) marks.push({ k: 'text', x: cx, y: head, s: r.ratio, size: 9, bold: true, tone: r.tight ? 'warn' : 'ink', anchor: 'middle' });
    else if (r.note) marks.push({ k: 'text', x: cx, y: head, s: r.note, size: 6.5, tone: 'muted', anchor: 'middle' });
  });
  marks.push({ k: 'line', x1: GUTTER - 4, y1: base, x2: width, y2: base, tone: 'muted', w: 0.75 });
  const years = base + 10;
  d.rows.forEach((r, i) => marks.push({ k: 'text', x: GUTTER + cw * (i + 0.5), y: years, s: r.label, size: fitSize(d.rows.map((x) => x.label), cw, true), bold: true, tone: 'ink', anchor: 'middle' }));
  return figureRows(marks, years + ROW + 1, cw, [{ name: d.names.cash, texts: d.rows.map((r) => r.cashText) }, { name: d.names.due, texts: d.rows.map((r) => r.dueText) }]);
}

function plPanel(marks: Mark[], p: GlancePl, top: number, width: number, unit?: string): number {
  marks.push({ k: 'text', x: 0, y: top + 10, s: p.title, size: 9.5, bold: true, tone: 'ink' });
  if (unit) marks.push({ k: 'text', x: width, y: top + 10, s: unit, size: 7.5, tone: 'muted', anchor: 'end' });
  const present = segsOf(p);
  const kEnd = key(marks, top + 24, width, [...present.map((k) => ({ tone: TONES[k], kind: 'box' as const, text: p.names[k] })), { tone: 'marigold', kind: 'bracket', text: p.names.ebitda }]);
  const n = p.rows.length, cw = (width - GUTTER) / Math.max(1, n), bw = Math.min(cw * 0.46, 40), plot = kEnd + 14, base = plot + PH;
  // The stack, bottom up: each line's part, then the profit's where there is one.
  const stacks = p.rows.map((r) => [...r.parts.filter((x) => x.value > 0), ...(r.pat > 0 ? [{ seg: 'profit' as Seg, value: r.pat }] : [])]);
  const top0 = Math.max(1, ...p.rows.map((r, i) => Math.max(r.sales, stacks[i].reduce((a, x) => a + x.value, 0))));
  const y = (v: number) => base - (Math.max(0, v) / top0) * PH;
  p.rows.forEach((r, i) => {
    const cx = GUTTER + cw * (i + 0.5), x = cx - bw / 2;
    let at = 0, ebitdaFrom: number | undefined;
    stacks[i].forEach((part, j) => {
      const from = at;
      at += part.value;
      marks.push({ k: 'rect', x, y: y(at), w: bw, h: y(from) - y(at), tone: TONES[part.seg] });
      if (j) marks.push({ k: 'line', x1: x, y1: y(from), x2: x + bw, y2: y(from), tone: 'paper', w: 0.75 });
      if (part.seg !== 'variable' && part.seg !== 'fixed' && ebitdaFrom === undefined) ebitdaFrom = from;
    });
    // The EBITDA: what the sales leave over the costs, beside the bar from the costs' top to the sales.
    const from = ebitdaFrom ?? at;
    if (r.sales > from) {
      const bx = x + bw + 3;
      marks.push({ k: 'line', x1: bx, y1: y(from), x2: bx, y2: y(r.sales), tone: 'marigold', w: 1.3 },
        { k: 'line', x1: bx - 2.5, y1: y(from), x2: bx, y2: y(from), tone: 'marigold', w: 1 }, { k: 'line', x1: bx - 2.5, y1: y(r.sales), x2: bx, y2: y(r.sales), tone: 'marigold', w: 1 });
    }
    // A loss year: the costs run past the sales; the sales a line across them.
    if (at > r.sales + 0.5) marks.push({ k: 'line', x1: x - 4, y1: y(r.sales), x2: x + bw + 4, y2: y(r.sales), tone: 'bad', w: 1.2 });
  });
  marks.push({ k: 'line', x1: GUTTER - 4, y1: base, x2: width, y2: base, tone: 'muted', w: 0.75 });
  const years = base + 10;
  p.rows.forEach((r, i) => marks.push({ k: 'text', x: GUTTER + cw * (i + 0.5), y: years, s: r.label, size: fitSize(p.rows.map((x) => x.label), cw, true), bold: true, tone: 'ink', anchor: 'middle' }));
  return figureRows(marks, years + ROW + 1, cw, [
    { name: p.names.sales, texts: p.rows.map((r) => r.salesText) },
    { name: p.names.ebitda, texts: p.rows.map((r) => r.ebitdaText) },
    { name: p.names.profit, texts: p.rows.map((r) => r.patText), tones: p.rows.map((r) => (r.pat < 0 ? 'bad' : 'ink')), bold: true },
  ]);
}

/** Lines of words no wider than `w` at `size`: the drawing's own wrap, rough widths, never splitting a word. */
function lines(t: string, size: number, w: number, bold = false): string[] {
  const out: string[] = [];
  for (const word of t.split(' ')) {
    const last = out[out.length - 1];
    if (last !== undefined && roughWidth(`${last} ${word}`, size, bold) <= w) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}

/** The head box: on the tint, the view in words and the returns at the left; the cost and the NPV with their bars at the
 * right, the NPV's bar to the cost's scale. Narrow, the two halves stack. */
function headPanel(marks: Mark[], h: GlanceHead, top: number, width: number): number {
  const pad = 12, wide = width >= 400, half = wide ? width * 0.46 : width - 2 * pad;
  const start = marks.length;
  let y = top + pad + 13;
  marks.push({ k: 'text', x: pad, y, s: h.word, size: 15, bold: true, tone: h.ok ? 'navy' : 'bad' });
  for (const l of lines(h.say, 8, half - 4)) { y += 11; marks.push({ k: 'text', x: pad, y, s: l, size: 8, tone: 'muted' }); }
  y += 6;
  for (const r of h.returns) {
    y += 12;
    marks.push({ k: 'text', x: pad, y, s: r.label, size: 8, tone: 'muted' }, { k: 'text', x: pad + half - 4, y, s: r.text, size: 9, bold: true, tone: 'ink', anchor: 'end' });
  }
  const leftEnd = y;
  // The cost and the NPV: a figure each, and one bar each on the cost's scale.
  const bx = wide ? width * 0.54 : pad, bw = wide ? width * 0.46 - pad : width - 2 * pad;
  let r = wide ? top + pad + 2 : leftEnd + 14;
  const most = Math.max(1, h.cost.n, h.npv ? Math.abs(h.npv.n) : 0);
  for (const f of [h.cost, ...(h.npv ? [h.npv] : [])]) {
    r += 11;
    marks.push({ k: 'text', x: bx, y: r, s: f.label, size: 8, tone: 'muted' }, { k: 'text', x: bx + bw, y: r, s: f.text, size: 10, bold: true, tone: f === h.cost ? 'ink' : f.n < 0 ? 'bad' : 'navy', anchor: 'end' });
    r += 5;
    marks.push({ k: 'rect', x: bx, y: r, w: Math.max(1.5, (Math.abs(f.n) / most) * bw), h: 7, tone: f === h.cost ? 'g2' : f.n < 0 ? 'bad' : 'navy' });
    r += 13;
  }
  const end = Math.max(leftEnd, r - 6) + pad;
  marks.splice(start, 0, { k: 'rect', x: 0, y: top, w: width, h: end - top, tone: 'wash' });
  return end;
}

const RH = 21, NAME = 8, SMALL = 7;
/** The ratios in their groups: the name (its working behind a tap), the years as a strip of bars with the benchmark's line,
 * the figure, the benchmark and the lender's word. Narrow, the strip and the benchmark take a second line. */
function ratiosPanel(marks: Mark[], t: GlanceRatios, top: number, width: number): number {
  const wide = width >= 400;
  const c = wide
    ? { strip: [width * 0.33, width * 0.57], value: width * 0.68, level: width * 0.83, chip: width * 0.86 }
    : { strip: [0, width * 0.5], value: width * 0.7, level: width, chip: width * 0.73 };
  const chipW = width - c.chip, n = t.names;
  let y = top + 8;
  const head = (x: number, s: string, anchor: 'start' | 'middle' | 'end' = 'start') => marks.push({ k: 'text', x, y, s, size: SMALL, tone: 'muted', anchor });
  head(0, n.ratio);
  if (wide) { head(c.strip[0], n.years); head(c.level, n.level, 'end'); }
  head(c.value, n.value, 'end'); head(c.chip + chipW / 2, n.view, 'middle');
  y += 6;
  for (const g of t.groups) {
    y += 8;
    marks.push({ k: 'line', x1: 0, y1: y, x2: width, y2: y, tone: 'ink', w: 0.75 });
    y += 13;
    marks.push({ k: 'text', x: 0, y, s: g.label, size: 9, bold: true, tone: 'navy' });
    const q = roughWidth(g.label, 9, true) + 8;
    if (wide && q + roughWidth(g.question, SMALL) < width) marks.push({ k: 'text', x: q, y, s: g.question, size: SMALL, tone: 'muted' });
    else { y += 10; marks.push({ k: 'text', x: 0, y, s: g.question, size: SMALL, tone: 'muted' }); }
    y += 2;
    g.rows.forEach((r, i) => {
      if (i) marks.push({ k: 'line', x1: 0, y1: y, x2: width, y2: y, tone: 'rule', w: 0.5 });
      const base = y + (wide ? RH / 2 + 3 : 12);
      marks.push({ k: 'text', x: 0, y: base, s: r.label, size: NAME, tone: 'ink', ...(r.tip ? { tip: r.tip } : {}) });
      marks.push({ k: 'text', x: c.value, y: base, s: r.value, size: 9, bold: true, tone: r.verdict === 'misses' ? 'bad' : 'ink', anchor: 'end' });
      // The lender's chip: a tick where it meets, the words only on the exception (Say it once, docs/DESIGN.md).
      if (r.verdict === 'meets') {
        const cx = c.chip + 1 + chipW / 2;
        marks.push({ k: 'rect', x: cx - 11, y: base - 9, w: 22, h: 12, tone: 'g1' },
          { k: 'line', x1: cx - 4, y1: base - 3.5, x2: cx - 1.2, y2: base - 1, tone: 'navy', w: 1.4 }, { k: 'line', x1: cx - 1.2, y1: base - 1, x2: cx + 4, y2: base - 7, tone: 'navy', w: 1.4 });
      } else if (r.verdict) {
        marks.push({ k: 'rect', x: c.chip + 2, y: base - 9, w: chipW - 2, h: 12, tone: 'tint' });
        marks.push({ k: 'text', x: c.chip + 1 + chipW / 2, y: base - 0.5, s: n.misses, size: SMALL, bold: true, tone: 'bad', anchor: 'middle' });
      }
      const sTop = wide ? y + 4 : base + 6, sH = wide ? RH - 8 : 13;
      strip(marks, r, c.strip[0], sTop, c.strip[1] - c.strip[0], sH);
      marks.push({ k: 'text', x: c.level, y: wide ? base : sTop + sH - 2, s: r.levelText, size: SMALL, tone: 'muted', anchor: 'end' });
      y = wide ? y + RH : sTop + sH + 4;
    });
  }
  return y;
}

/** A ratio's years as a strip: a bar a year from nought, the benchmark a marigold line across; a year on the wrong side
 * of it in the warning red. One figure (`one`) is one bar lying across the strip, the benchmark a tick on it. */
function strip(marks: Mark[], r: GlanceRatio, x: number, top: number, w: number, h: number) {
  const vals = r.years.map((y) => y.v).filter((v): v is number => v !== undefined && Number.isFinite(v));
  const most = Math.max(1e-9, ...(r.one !== undefined ? [r.one] : vals), r.level ?? 0) * 1.12;
  const bad = (v: number) => r.level !== undefined && (r.at === 'most' ? v > r.level + 1e-9 : v < r.level - 1e-9);
  if (r.one !== undefined) {
    const mid = top + h / 2;
    marks.push({ k: 'rect', x, y: mid - 3, w: Math.max(1.5, (Math.max(0, r.one) / most) * w), h: 6, tone: bad(r.one) ? 'bad' : 'g3' });
    if (r.level !== undefined) marks.push({ k: 'line', x1: x + (r.level / most) * w, y1: mid - 6, x2: x + (r.level / most) * w, y2: mid + 6, tone: 'marigold', w: 1.5 });
    return;
  }
  const n = Math.max(1, r.years.length), cw = w / n, bw = Math.min(cw * 0.55, 12);
  r.years.forEach((yr, i) => {
    const cx = x + cw * (i + 0.5);
    if (yr.v === undefined || !Number.isFinite(yr.v)) { marks.push({ k: 'line', x1: cx - bw / 2, y1: top + h, x2: cx + bw / 2, y2: top + h, tone: 'rule', w: 0.75 }); return; }
    const bh = Math.max(1, (Math.max(0, yr.v) / most) * h);
    marks.push({ k: 'rect', x: cx - bw / 2, y: top + h - bh, w: bw, h: bh, tone: bad(yr.v) ? 'bad' : 'g3' });
  });
  marks.push({ k: 'line', x1: x, y1: top + h, x2: x + w, y2: top + h, tone: 'rule', w: 0.5 });
  if (r.level !== undefined) { const ly = top + h - (r.level / most) * h; marks.push({ k: 'line', x1: x, y1: ly, x2: x + w, y2: ly, tone: 'marigold', w: 1.2 }); }
}

/** The key takeaways: a tick for each that holds, a cross for each that does not. */
function takeawaysPanel(marks: Mark[], t: NonNullable<Glance['takeaways']>, top: number, width: number): number {
  let y = top + 10;
  marks.push({ k: 'text', x: 0, y, s: t.title, size: 9.5, bold: true, tone: 'ink' });
  y += 4;
  for (const it of t.items) {
    const ls = lines(it.text, 8, width - 16);
    y += 13;
    if (it.ok) marks.push({ k: 'line', x1: 1, y1: y - 3.5, x2: 3.8, y2: y - 1, tone: 'navy', w: 1.4 }, { k: 'line', x1: 3.8, y1: y - 1, x2: 8.5, y2: y - 7, tone: 'navy', w: 1.4 });
    else marks.push({ k: 'line', x1: 1.5, y1: y - 7, x2: 7.5, y2: y - 1, tone: 'bad', w: 1.4 }, { k: 'line', x1: 7.5, y1: y - 7, x2: 1.5, y2: y - 1, tone: 'bad', w: 1.4 });
    ls.forEach((l, i) => marks.push({ k: 'text', x: 16, y: y + i * 10.5, s: l, size: 8, tone: 'ink' }));
    y += (ls.length - 1) * 10.5;
  }
  return y;
}

/** The marks, and the height they take, for a drawing `width` points wide: the head box, the ratios in their groups and
 * the takeaways (REV43c), then the DSCR's panel over the profit and loss's. */
export function glanceMarks(g: Glance, width: number): { h: number; marks: Mark[] } {
  const marks: Mark[] = [];
  let y = 0;
  if (g.head) y = headPanel(marks, g.head, y, width) + 22;
  if (g.ratios) y = ratiosPanel(marks, g.ratios, y, width) + 22;
  if (g.takeaways) y = takeawaysPanel(marks, g.takeaways, y, width) + 26;
  if (g.dscr) y = dscrPanel(marks, g.dscr, y, width, g.dscr.unit ?? g.unit) + 22;
  if (g.pl) y = plPanel(marks, g.pl, y, width, g.pl.unit ?? (g.dscr ? undefined : g.unit)) + 22;
  return { h: Math.max(0, y - 18), marks };
}
