/**
 * At a glance (GLANCE1, REVIEW.md "The plan" 3): the report's findings as one page of pictures, no prose. The DSCR as one
 * bar a year (the cash for debt service its height, the debt service a band within it from nought, the ratio on top, the
 * cash the benchmark needs a marigold tick); the profit and loss as one bar a year (the sales its height, cut into the
 * costs, interest and depreciation, tax and the profit after tax, the EBITDA marked beside it); under each, the year and
 * the figures in a row a line.
 *
 * Pure geometry: the marks in points, y down from the drawing's top, the same for the PDF (layout.ts) and the page's paper
 * (Sheets.tsx), so the page shows the paper itself. Every figure printed is a text the engine's tables already show; the
 * numbers only place the marks (a bar's height, the benchmark's tick at the due times the level). White A4, navy and
 * marigold the only colours, the greys a step apart that a photocopy keeps, nothing under 0.75 pt.
 */

/** A mark's colour, named by its job: each paper maps it to its own (the PDF's greys, the page's ink mixed into its paper). */
export type Tone = 'ink' | 'muted' | 'navy' | 'marigold' | 'g1' | 'g2' | 'g3' | 'g4' | 'paper' | 'tint' | 'warn' | 'bad' | 'rule';
export type Mark =
  | { k: 'rect'; x: number; y: number; w: number; h: number; tone: Tone }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; tone: Tone; w: number }
  | { k: 'text'; x: number; y: number; s: string; size: number; bold?: boolean; tone: Tone; anchor?: 'start' | 'middle' | 'end' };

export interface GlanceDscr {
  title: string;
  /** The panel's own unit (UX-43.10: lakh or crore by its largest figure), said once in its head; else the drawing's. */
  unit?: string;
  names: { cash: string; due: string; ratio: string; level?: string; tight: string };
  /** The benchmark the lowest year is tested against: its tick on each bar sits at the year's due times it. */
  level?: number;
  /** The panel read aloud, in whole rupees. */
  spoken?: string;
  rows: { label: string; cash: number; due: number; cashText: string; dueText: string; ratio?: string; tight?: boolean; note?: string;
    /** The year's own mark, where each year has its own level: the CMA's assessed limit over the borrowing (else `level` times the due). */
    mark?: number; markText?: string }[];
}
/** The parts a year's sales go to, bottom up. */
export type Seg = 'variable' | 'fixed' | 'finance' | 'tax' | 'profit';
export const SEGS: Seg[] = ['variable', 'fixed', 'finance', 'tax', 'profit'];
export interface GlancePl {
  title: string;
  /** The panel's own unit, as the DSCR's. */
  unit?: string;
  names: Record<Seg, string> & { sales: string; ebitda: string };
  spoken?: string;
  /** `parts`: the profit and loss's own lines, each in its group, in the statement's order; `pat` places the profit's part. */
  rows: { label: string; sales: number; salesText: string; parts: { seg: Seg; value: number }[]; ebitda?: number; ebitdaText: string; patText: string; pat: number }[];
}
/** `spoken`: the drawing read aloud with every figure in whole rupees, where the marks print them shorter (UX-43.10). */
export interface Glance { unit: string;
  /** One panel alone on its page (the DSCR's glance): bars tall enough to read a year against the next. */
  tall?: true; dscr?: GlanceDscr; pl?: GlancePl; spoken?: string;
  /** The two panels side by side where the drawing is wide enough for both, one under the other on a phone (the CMA's one-page glance). */
  beside?: true;
  /** The rows' names where a panel is slim, by the name its key says in full: the room goes to the figures. */
  slim?: Record<string, string> }

/** The narrowest drawing that holds two panels side by side, and the gap between them. */
const BESIDE = 370, BESIDE_GAP = 20;
/** Under this a panel is slim (half of a notepad): its title small enough to share its line with the unit, its names never under a figure. */
const SLIM = 215;

/** The parts some year's bar is cut into, in the stack's order: what the key names. */
const segsOf = (p: GlancePl) => SEGS.filter((k) => p.rows.some((r) => r.parts.some((x) => x.seg === k && x.value > 0)) || (k === 'profit' && p.rows.some((r) => r.pat > 0)));

/** The drawing's name for a reader who cannot see it: its panels' titles. */
export const glanceName = (g: Glance) => [g.dscr?.title, g.pl?.title].filter(Boolean).join('; ');

/** The words the drawing prints, in reading order: what `docText` reads for it. */
export function glanceText(g: Glance): string[] {
  const out: string[] = [(g.dscr ? g.dscr.unit : g.pl?.unit) ?? g.unit];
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
// INK1: words and figures at 10 pt (a phone's narrow drawing may close its figures up, never the A4's), titles at 14.
// INK1b: the plots 72 pt tall, not 92, so At a glance keeps its returns table on its one page.
const ROW = 13, FIG = 10, LABEL = 10;
/** A panel's title: 14 pt over a full page, 12 where two stand side by side (set by glanceMarks for each drawing). */
let TITLE = 14;
/** The names' column, as wide as the longest name of the drawing (set by glanceMarks for each drawing). */
let GUTTER = 66;
/** The bars' height, 72 pt or a tall panel's 132 (set by glanceMarks for each drawing). */
let PH = 72;
/** The slim drawing's own row names (set by glanceMarks for each drawing). */
let SHORT: Record<string, string> = {};

/** A key: each swatch and its words, flowing on as many lines as the width needs. */
function key(marks: Mark[], top: number, width: number, items: { tone: Tone; kind: 'box' | 'tick' | 'bracket' | 'none'; text: string }[]) {
  let x = 0, y = top;
  // A name wider than the whole drawing runs on to a second line under itself.
  const fits = items.flatMap((it) => {
    const words = it.text.split(' '), room = width - 13;
    let n = words.length;
    while (n > 1 && roughWidth(words.slice(0, n).join(' '), LABEL) > room) n--;
    return n === words.length ? [it] : [{ ...it, text: words.slice(0, n).join(' ') }, { ...it, kind: 'none' as const, text: words.slice(n).join(' '), run: true }];
  }) as ((typeof items)[number] & { run?: boolean })[];
  for (const it of fits) {
    if (it.run) { x = 0; y += 11; marks.push({ k: 'text', x: 13, y, s: it.text, size: LABEL, tone: 'muted' }); x = 13 + roughWidth(it.text, LABEL) + 14; continue; }
    const w = (it.kind === 'none' ? 0 : 13) + roughWidth(it.text, LABEL) + 14;
    if (x && x + w > width) { x = 0; y += 14; }
    if (it.kind === 'box') marks.push({ k: 'rect', x, y: y - 6.5, w: 9, h: 7, tone: it.tone });
    if (it.kind === 'tick') marks.push({ k: 'line', x1: x, y1: y - 3, x2: x + 10, y2: y - 3, tone: it.tone, w: 1.5 });
    if (it.kind === 'bracket') marks.push({ k: 'line', x1: x + 4, y1: y - 7.5, x2: x + 4, y2: y + 0.5, tone: it.tone, w: 1.3 },
      { k: 'line', x1: x + 1.5, y1: y - 7.5, x2: x + 4, y2: y - 7.5, tone: it.tone, w: 1 }, { k: 'line', x1: x + 1.5, y1: y + 0.5, x2: x + 4, y2: y + 0.5, tone: it.tone, w: 1 });
    marks.push({ k: 'text', x: x + (it.kind === 'none' ? 0 : 13), y, s: it.text, size: LABEL, tone: it.tone === 'warn' ? 'warn' : 'muted' });
    x += w;
  }
  return y;
}

/** A figure's size in its column: 10 pt, smaller only where a phone's column is too narrow for the widest of them (the PDF raises it to 10). */
const fitSize = (texts: string[], cw: number, bold = false) => Math.max(6, Math.min(FIG, ...texts.map((t) => (FIG * (cw - 4)) / Math.max(1, roughWidth(t, FIG, bold)))));

/** Past this many years a chart writes them short, "28-29" (Rahul, 27-12-2026, UX-99.4). */
const FULL_YEARS = 6;
/** The years under the bars. Many of them, or a phone's few, are written short, so that none touches the next. */
function yearRow(marks: Mark[], y: number, cw: number, labels: string[]) {
  const said = labels.length > FULL_YEARS || fitSize(labels, cw, true) < 9 ? labels.map((l) => l.replace(/^20(\d\d-\d\d)$/, '$1')) : labels, size = fitSize(said, cw, true);
  said.forEach((s, i) => marks.push({ k: 'text', x: GUTTER + cw * (i + 0.5), y, s, size, bold: true, tone: 'ink', anchor: 'middle' }));
}

/** The rows of figures under a panel's years: the row's name at the left, each year's figure under its bar. */
function figureRows(marks: Mark[], top: number, cw: number, lines: { name: string; texts: string[]; tones?: Tone[]; bold?: boolean }[]) {
  lines.forEach((l, j) => {
    const y = top + j * ROW, size = fitSize(l.texts, cw, l.bold);
    if (j) marks.push({ k: 'line', x1: 0, y1: y - ROW + 2.5, x2: GUTTER + cw * l.texts.length, y2: y - ROW + 2.5, tone: 'rule', w: 0.75 });
    marks.push({ k: 'text', x: 0, y, s: SHORT[l.name] ?? l.name, size: LABEL, tone: 'muted' });
    l.texts.forEach((t, i) => marks.push({ k: 'text', x: GUTTER + cw * (i + 0.5), y, s: t, size, bold: l.bold, tone: l.tones?.[i] ?? 'ink', anchor: 'middle' }));
  });
  return top + (lines.length - 1) * ROW;
}

/** A panel's title with its unit at the right. A title too wide for both breaks at its words, the unit on its last line. Returns the room the extra lines take. */
function titleRow(marks: Mark[], title: string, top: number, width: number, unit?: string): number {
  const room = width - (unit ? roughWidth(unit, LABEL) + 10 : 0), lines: string[] = [''];
  for (const w of title.split(' ')) { const on = `${lines[lines.length - 1]} ${w}`.trim(); if (lines[lines.length - 1] && roughWidth(on, TITLE, true) > room) lines.push(w); else lines[lines.length - 1] = on; }
  const more = (lines.length - 1) * (TITLE + 4);
  lines.forEach((s, i) => marks.push({ k: 'text', x: 0, y: top + 12 + i * (TITLE + 4), s, size: TITLE, bold: true, tone: 'ink' }));
  if (unit) marks.push({ k: 'text', x: width, y: top + 12 + more, s: unit, size: LABEL, tone: 'muted', anchor: 'end' });
  return more;
}

function dscrPanel(marks: Mark[], d: GlanceDscr, top: number, width: number, view: number, unit?: string): number {
  top += titleRow(marks, d.title, top, view, unit);
  const tight = d.rows.some((r) => r.tight);
  const kEnd = key(marks, top + 32, view, [
    { tone: 'g1', kind: 'box', text: d.names.cash }, { tone: 'navy', kind: 'box', text: d.names.due },
    ...((d.level !== undefined || d.rows.some((r) => r.mark !== undefined)) && d.names.level ? [{ tone: 'marigold' as Tone, kind: 'tick' as const, text: d.names.level }] : []),
    { tone: 'ink', kind: 'none', text: d.names.ratio },
    ...(tight ? [{ tone: 'warn' as Tone, kind: 'none' as const, text: d.names.tight }] : []),
  ]);
  const n = d.rows.length, cw = (width - GUTTER) / Math.max(1, n), bw = Math.min(cw * 0.46, 40), plot = kEnd + 18, base = plot + PH;
  const top0 = Math.max(1, ...d.rows.map((r) => Math.max(r.cash, r.due, r.mark ?? (d.level !== undefined ? r.due * d.level : 0))));
  const y = (v: number) => base - (Math.max(0, v) / top0) * PH;
  d.rows.forEach((r, i) => {
    const cx = GUTTER + cw * (i + 0.5), x = cx - bw / 2;
    if (r.cash > 0) marks.push({ k: 'rect', x, y: y(r.cash), w: bw, h: base - y(r.cash), tone: 'g1' });
    if (r.due > 0) marks.push({ k: 'rect', x, y: y(r.due), w: bw, h: base - y(r.due), tone: 'navy' });
    // Due above the cash (a DSCR under 1): where the cash ends, a white line across the band.
    if (r.due > r.cash && r.cash > 0) marks.push({ k: 'line', x1: x, y1: y(r.cash), x2: x + bw, y2: y(r.cash), tone: 'paper', w: 1 });
    const tick = r.mark !== undefined ? y(r.mark) : d.level !== undefined && r.due > 0 ? y(r.due * d.level) : base;
    if (tick < base) marks.push({ k: 'line', x1: x - 3, y1: tick, x2: x + bw + 3, y2: tick, tone: 'marigold', w: 1.5 });
    const head = Math.min(y(r.cash), y(r.due), tick) - 4;
    if (r.ratio) marks.push({ k: 'text', x: cx, y: head, s: r.ratio, size: LABEL, bold: true, tone: r.tight ? 'warn' : 'ink', anchor: 'middle' });
    else if (r.note) marks.push({ k: 'text', x: cx, y: head, s: r.note, size: LABEL, tone: 'muted', anchor: 'middle' });
  });
  marks.push({ k: 'line', x1: GUTTER - 4, y1: base, x2: width, y2: base, tone: 'muted', w: 0.75 });
  const years = base + 13;
  yearRow(marks, years, cw, d.rows.map((r) => r.label));
  return figureRows(marks, years + ROW + 1, cw, [{ name: d.names.cash, texts: d.rows.map((r) => r.cashText) }, { name: d.names.due, texts: d.rows.map((r) => r.dueText) },
    ...(d.rows.some((r) => r.markText) && d.names.level ? [{ name: d.names.level, texts: d.rows.map((r) => r.markText ?? '—') }] : [])]);
}

function plPanel(marks: Mark[], p: GlancePl, top: number, width: number, view: number, unit?: string): number {
  top += titleRow(marks, p.title, top, view, unit);
  const present = segsOf(p);
  const kEnd = key(marks, top + 32, view, [...present.map((k) => ({ tone: TONES[k], kind: 'box' as const, text: p.names[k] })), { tone: 'marigold', kind: 'bracket', text: p.names.ebitda }]);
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
  const years = base + 13;
  yearRow(marks, years, cw, p.rows.map((r) => r.label));
  return figureRows(marks, years + ROW + 1, cw, [
    { name: p.names.sales, texts: p.rows.map((r) => r.salesText) },
    { name: p.names.ebitda, texts: p.rows.map((r) => r.ebitdaText) },
    { name: p.names.profit, texts: p.rows.map((r) => r.patText), tones: p.rows.map((r) => (r.pat < 0 ? 'bad' : 'ink')), bold: true },
  ]);
}

/** The room a chart needs, in points: each year keeps a column its widest figure reads in, so on a phone a chart of many
 * years is wider than its box and scrolls; the bars stay upright and the figures 10 pt at every tenure (UX-99.4). */
const NAMES = 80, YEAR_ROOM = 32;
export const glanceRoom = (g: Glance): number => Math.max(0, ...[
  g.dscr?.rows.map((r) => [r.ratio, r.note, r.cashText, r.dueText, r.markText]), g.pl?.rows.map((r) => [r.salesText, r.ebitdaText, r.patText]),
].map((rows) => (rows ? NAMES + rows.length * Math.max(YEAR_ROOM, ...rows.flat().map((s) => roughWidth(s ?? '', FIG, true) + 5)) : 0)));

/** The marks, and the height they take, for a drawing `width` points wide: the DSCR's panel over the profit and loss's.
 * `view`: how much of it shows at once, where it scrolls: the title, its unit and the key stay inside that. */
export function glanceMarks(g: Glance, width: number, title = 14, view = width): { h: number; marks: Mark[] } {
  if (g.beside && g.dscr && g.pl && width >= BESIDE) {
    const w = (width - BESIDE_GAP) / 2, size = w < SLIM ? 9.6 : 12, left = glanceMarks({ ...g, pl: undefined }, w, size), right = glanceMarks({ ...g, dscr: undefined }, w, size), by = w + BESIDE_GAP;
    return { h: Math.max(left.h, right.h), marks: [...left.marks, ...right.marks.map((m) => (m.k === 'line' ? { ...m, x1: m.x1 + by, x2: m.x2 + by } : { ...m, x: m.x + by }))] };
  }
  const marks: Mark[] = [];
  let y = 0;
  TITLE = title;
  SHORT = width < SLIM ? g.slim ?? {} : {};
  PH = g.tall ? 132 : 72;
  const names = [...(g.dscr ? [g.dscr.names.cash, g.dscr.names.due] : []), ...(g.pl ? [g.pl.names.sales, g.pl.names.ebitda, g.pl.names.profit] : [])].map((n) => SHORT[n] ?? n);
  GUTTER = Math.min(view * (view < SLIM ? 0.42 : 0.3), Math.max(width < SLIM ? 0 : 66, ...names.map((n) => roughWidth(n, LABEL) + 8)));
  const head = view < width ? view - 24 : view; // the unit stands clear of the scrolling edge's fade
  if (g.dscr) y = dscrPanel(marks, g.dscr, y, width, head, g.dscr.unit ?? g.unit) + 22;
  if (g.pl) y = plPanel(marks, g.pl, y, width, head, g.pl.unit ?? (g.dscr ? undefined : g.unit)) + 22;
  return { h: Math.max(0, y - 18), marks };
}
