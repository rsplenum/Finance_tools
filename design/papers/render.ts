/**
 * PAPER2, the papers' pre-design (Rahul, 14-12-2026): every downloadable report set as one A4 system, from the same `Doc`
 * the writers print today, so each figure here is the engine's as the paper already carries it and nothing is worked out.
 * HTML and CSS only, printed by Chromium (build.design.test.ts); once Rahul says it is better, pdf.ts and layout.ts take
 * these measures. The system, in one breath:
 *   - one face (IBM Plex Sans, D-DOC-19), four sizes (10, 11, 15, 24 pt), two weights, nothing under 10 pt (INK1);
 *   - ink, one grey, a hairline; teal only for section numbers and the benchmark; red only for what falls short;
 *   - nothing stretched (D-UX-430): every part is as wide as what it holds; no band, bar or rule runs across the page;
 *   - a graphic only where it answers faster than the figures, set inside the table of those figures (a dot on a short
 *     scale, a thin bar in a column of its own), never in place of them;
 *   - dense, never padded (Rahul, 14-12-2026: "quality over quantity"): sections run on, a page breaks only where it
 *     fills; small blocks stand side by side; a table of many years splits into tables that fit, not a half-empty page.
 */
import type { Block, Cell, Chart, Doc, Limits, Part, Row, Table, Test } from '../../site/src/doc/doc';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** "Less: tax" as "− tax" past three such lines (REP1, `signed` in doc.ts), as the PDF draws them. */
function signed(t: Table): Table {
  const n = t.rows.filter((r) => /^(Less|Add): /.test(r.cells[0]?.text ?? '')).length;
  if (n <= 3) return t;
  return { ...t, rows: t.rows.map((r) => ({ ...r, cells: r.cells.map((c, i) => (i ? c : { ...c, text: c.text.replace(/^Less: /, '− ').replace(/^Add: /, '+ ') })) })) };
}
/** Say it once: a benchmark "1.25 or more" as "≥ 1.25". */
const bound = (t: string) => t.replace(/^(.+?) or more$/, '≥ $1').replace(/^(.+?) or less$/, '≤ $1');
/** A section's number set apart from its words: "1. Can it repay?" → ["1", "Can it repay?"]; "Annex. How…" → ["Annex", …]. */
function numbered(t: string): [string, string] {
  const m = /^(\d+|Annex)\.\s+(.*)$/.exec(t);
  return m ? [m[1] === 'Annex' ? 'A' : m[1], m[2]] : ['', t];
}

// ---- Blocks ----

function title(b: Extract<Block, { kind: 'title' }>, first: boolean): string {
  if (b.small) {
    const [n, words] = numbered(b.text);
    return `<h2 class="section">${n ? `<span class="no">${esc(n)}</span>` : ''}${esc(words)}</h2>${b.sub ? `<p class="lede">${esc(b.sub)}</p>` : ''}`;
  }
  return `<header class="${first ? 'doc-title' : 'part-title'}"><h1>${esc(b.text)}</h1>${b.sub ? `<p class="sub">${esc(b.sub)}</p>` : ''}</header>`;
}

function facts(lines: [string, string][][]): string {
  const cell = ([k, v]: [string, string], span: boolean) => `<div class="k">${esc(k)}</div><div class="v${span ? ' span' : ''}">${esc(v)}</div>`;
  return `<div class="facts">${lines.map((l) => (l.length === 1 ? cell(l[0], true) : l.map((p) => cell(p, false)).join(''))).join('')}</div>`;
}

function pairs(p: [string, string][]): string {
  return `<dl class="pairs">${p.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

/** The answer: each test a figure in the large size, its benchmark under it; only a shortfall says its word, in red. */
function tests(b: Extract<Block, { kind: 'tests' }>): string {
  const all = b.items.every((t) => t.ok), n = b.items.length;
  const key = all ? `${n === 1 ? 'Meets' : n === 2 ? 'Both meet' : `All ${n} meet`} the ${b.targetName.toLowerCase()}` : `${b.items.filter((t) => !t.ok).length} of ${n} fall short of the ${b.targetName.toLowerCase()}`;
  const tile = (t: Test) => `<div class="test${t.ok ? '' : ' short'}">
    <div class="t-label">${esc(t.label)}</div>${t.sub ? `<div class="t-sub">${esc(t.sub)}</div>` : ''}
    <div class="t-value">${esc(t.value)}</div>
    <div class="t-target"><span class="mark" aria-hidden="true">${t.ok ? '✓' : '✕'}</span>${esc(bound(t.target))}${t.ok ? '' : ` <b>${esc(t.word)}</b>`}</div></div>`;
  return `<section class="tests"><h3>${esc(b.title)}<span class="key">${esc(key)}</span></h3><div class="tiles${n > 3 ? ' many' : ''}">${b.items.map(tile).join('')}</div>${b.said ? `<p>${esc(b.said)}</p>` : ''}</section>`;
}

function figures(items: Extract<Block, { kind: 'figures' }>['items']): string {
  return `<div class="figures">${items.map((f) => `<div class="fig"><div class="f-label">${esc(f.label)}</div><div class="f-value">${esc(f.value)}</div>${f.level ? `<div class="f-note"><b>${esc(f.level)}</b></div>` : ''}${f.note ? `<div class="f-note">${esc(f.note)}</div>` : ''}</div>`).join('')}</div>`;
}

/** A ratio's place on a short scale from nought, its benchmark a teal rule: the dot shows which year is weakest at a glance. */
function strip(value: number, level: number, top: number, tone: string): string {
  const at = (v: number) => `${Math.min(100, Math.max(0, (v / top) * 100)).toFixed(2)}%`;
  return `<span class="strip"><span class="axis"></span><span class="lvl" style="left:${at(level)}"></span><span class="dot ${tone}" style="left:${at(value)}"></span></span>`;
}
const scaleTop = (vals: number[], level: number) => { const m = Math.max(level * 1.6, ...vals.filter(Number.isFinite)); return Math.ceil(m * 2) / 2; };

/**
 * A chart, set as the table of its own figures with one narrow column drawn: 'cover' and 'level' a dot a year against the
 * benchmark; two amounts a row as two thin bars from a common start. The column is 44 mm whatever the page's width.
 */
function chart(c: Chart): string {
  const unit = `<div class="unit">${esc(c.unit)}</div>`;
  if (c.kind === 'cover' || c.kind === 'level') {
    const level = c.level ?? 0, ratios = c.rows.map((r) => Number(c.kind === 'level' ? r.texts[0] : r.ratio));
    const top = scaleTop(ratios, level);
    const head = c.kind === 'level' ? `<th>${esc(c.names[0])}</th>` : `<th>${esc(c.names[0])}</th><th>${esc(c.names[1])}</th><th>DSCR</th>`;
    const body = c.rows.map((r, i) => {
      const tone = r.tight ? 'short' : r.part ? 'part' : '';
      const fig = c.kind === 'level' ? `<td class="n ratio">${esc(r.texts[0])}</td>` : `<td class="n">${esc(r.texts[0])}</td><td class="n">${esc(r.texts[1])}</td><td class="n ratio">${esc(r.ratio ?? '')}</td>`;
      const group = r.group && r.group !== c.rows[i - 1]?.group ? `<tr class="group"><td colspan="6">${esc(r.group)}</td></tr>` : '';
      return `${group}<tr class="${tone}"><td class="lab">${esc(r.label)}${r.note ? `<span class="note">${esc(r.note)}</span>` : ''}${r.tight ? `<span class="note short">${esc(c.tightName)}</span>` : ''}</td>${fig}<td class="draw">${strip(ratios[i], level, top, tone)}</td></tr>`;
    }).join('');
    const scale = `<span class="scale"><span style="left:0">0</span><span class="lv" style="left:${((level / top) * 100).toFixed(2)}%">${level.toFixed(2)}</span><span style="left:100%">${top.toFixed(1)}</span></span>`;
    return `<figure class="chart"><figcaption><h3>${esc(c.title)}</h3>${unit}</figcaption><table class="ct"><thead><tr><th class="lab">Year</th>${head}<th class="draw">${scale}</th></tr></thead><tbody>${body}</tbody></table></figure>`;
  }
  const max = Math.max(...c.rows.flatMap((r) => r.values));
  const bar = (v: number, k: number) => `<span class="bar b${k}" style="width:${((v / max) * 100).toFixed(2)}%"></span>`;
  const body = c.rows.map((r) => `<tr class="${r.tight ? 'tight' : ''}"><td class="lab">${esc(r.label)}${r.tight && c.tightName ? `<span class="note accent">${esc(c.tightName)}</span>` : ''}</td><td class="n">${esc(r.texts[0])}</td><td class="n muted">${esc(r.texts[1])}</td><td class="draw"><span class="bars">${bar(r.values[0], 0)}${bar(r.values[1], 1)}</span></td>${c.rows.some((x) => x.note) ? `<td class="n">${esc(r.note ?? '')}</td>` : ''}</tr>`).join('');
  const noteHead = c.rows.some((x) => x.note) ? `<th>${/balance/.test(c.unit) ? 'Balance' : ''}</th>` : '';
  return `<figure class="chart"><figcaption><h3>${esc(c.title)}</h3>${unit}</figcaption><table class="ct"><thead><tr><th class="lab"></th><th><i class="sw b0"></i>${esc(c.names[0])}</th><th><i class="sw b1"></i>${esc(c.names[1])}</th><th class="draw"></th>${noteHead}</tr></thead><tbody>${body}</tbody></table></figure>`;
}

/** Limits as the short table they are: the one that sets the answer named beside it; the amount asked under it. */
function limits(l: Limits): string {
  if (l.rows.length === 1 && l.marker) {
    const r = l.rows[0];
    return `<section class="limits one"><h3>${esc(l.title)}</h3><div class="figures"><div class="fig"><div class="f-label">${esc(r.label)}</div><div class="f-value">${esc(r.text)}</div></div><div class="fig"><div class="f-label">${esc(l.marker.text.split(':')[0])}</div><div class="f-value muted">${esc(l.marker.text.split(':').slice(1).join(':').trim())}</div></div></div></section>`;
  }
  const rows = l.rows.map((r) => `<tr class="${r.sets ? 'sets' : ''}"><td class="lab">${esc(r.label)}</td><td class="n">${esc(r.text)}</td><td class="mark">${r.sets && l.rows.length > 1 ? esc(l.setsName) : ''}</td></tr>`).join('');
  return `<section class="limits"><h3>${esc(l.title)}</h3><table class="lt"><tbody>${rows}</tbody></table>${l.marker ? `<p class="small">${esc(l.marker.text)}</p>` : ''}</section>`;
}

function cellHtml(c: Cell | undefined, col: number, t: Table): string {
  const text = c?.text ?? '';
  if (col === 0) return `<td class="lab">${esc(text)}</td>`;
  const wrap = t.columns[col]?.wrap;
  // A figure with words (₹1,25,000, then ₹59,999) may break at its spaces; a bare figure never does.
  return `<td class="${wrap ? 'w' : / /.test(text) && text.length > 14 ? 'n say' : 'n'}">${esc(text)}</td>`;
}

function rowHtml(r: Row, t: Table): string {
  const cls = [r.kind ?? '', r.note ? 'rnote' : ''].filter(Boolean).join(' ');
  if (r.kind === 'head' && r.cells.length <= 1) return `<tr class="head"><td class="lab" colspan="${t.columns.length}">${esc(r.cells[0]?.text ?? '')}</td></tr>`;
  return `<tr${cls ? ` class="${cls}"` : ''}>${t.columns.map((_, i) => cellHtml(r.cells[i], i, t)).join('')}</tr>`;
}

/** Millimetres a column of figures needs at 10 pt: its longest text, about 2.05 mm a character, and its gutter. */
const colMm = (t: Table, i: number) => Math.max(t.columns[i].label.length * 1.85, ...t.rows.map((r) => (r.cells[i]?.text ?? '').length * 2.05)) + 4;
const MEASURE = 174;
/** A table of many years split into tables that fit the measure, the first column repeated in each (as pdf.ts `measure`). */
function table(t0: Table): string {
  const t = signed(t0);
  if (t.columns.some((c) => c.wrap) || t.columns.length <= 8) return one(t);
  const label = Math.min(58, Math.max(34, ...t.rows.map((r) => (r.cells[0]?.text ?? '').length * 1.9)) + 2);
  const groups: number[][] = [];
  let cur: number[] = [], w = label;
  for (let i = 1; i < t.columns.length; i++) {
    const c = colMm(t, i);
    if (cur.length && w + c > MEASURE) { groups.push(cur); cur = []; w = label; }
    cur.push(i); w += c;
  }
  groups.push(cur);
  if (groups.length === 1) return one(t);
  // Even groups: 9 years and a total in two of five, not eight and two.
  const per = Math.ceil((t.columns.length - 1) / groups.length), idx = t.columns.slice(1).map((_, k) => k + 1);
  return idx.reduce<number[][]>((a, i, k) => { (a[Math.floor(k / per)] ??= []).push(i); return a; }, [])
    .map((g, k) => one({ ...t, unit: k ? undefined : t.unit, columns: [t.columns[0], ...g.map((i) => t.columns[i])],
      rows: t.rows.map((r) => ({ ...r, cells: [r.cells[0], ...g.map((i) => r.cells[i])] })) }, label)).join('');
}
function one(t: Table, label?: number): string {
  const wide = false;
  const head = `<tr>${t.columns.map((c, i) => `<th class="${i === 0 ? 'lab' : c.wrap ? 'w' : 'n'}">${esc(c.label)}${c.sub ? `<span class="csub">${esc(c.sub)}</span>` : ''}</th>`).join('')}</tr>`;
  const long = t.rows.length > 24;
  const html = `<div class="tbl${wide ? ' wide' : ''}${long ? ' long' : ''}${t.columns.some((c) => c.wrap) ? ' wraps' : ''}">${t.unit ? `<div class="unit">${esc(t.unit)}</div>` : ''}<table><thead>${head}</thead><tbody>${t.rows.map((r) => rowHtml(r, t)).join('')}</tbody></table></div>`;
  return label ? html.replace('<table>', `<table><colgroup><col style="width:${label}mm"></colgroup>`) : html;
}

function signature(lines: string[]): string {
  const [said, ...rest] = lines;
  const forLine = rest.find((l) => /^For /.test(l)) ?? '', role = rest.find((l) => /signatory|seal|Signature/i.test(l)) ?? 'Authorised signatory';
  const extra = rest.filter((l) => l.trim() && l !== forLine && l !== role && !/^Date:/.test(l) && !/^Place:/.test(l));
  return `<section class="sign">${said && !/^For /.test(said) ? `<p class="small">${esc(said)}</p>` : ''}<div class="sign-grid">
    <div class="when"><div><span>Date</span><i></i></div><div><span>Place</span><i></i></div></div>
    <div class="who">${forLine ? `<div>${esc(forLine)}</div>` : ''}<i class="line"></i><div class="muted">${esc(role)}</div>${extra.map((l) => `<div class="muted">${esc(l)}</div>`).join('')}</div></div></section>`;
}

function contents(d: Doc, b: Extract<Block, { kind: 'contents' }>, pages: Record<string, number>): string {
  const items = d.parts.filter((p) => p.section).map((p) => { const [n, words] = numbered(p.section as string); return `<li><span class="cn">${esc(n)}</span><span class="ct">${esc(words)}</span><span class="cp">${pages[p.section as string] ?? ''}</span></li>`; }).join('');
  return `<nav class="contents${b.compact ? ' compact' : ''}"><h3>${esc(b.title)}</h3><ol>${items}</ol></nav>`;
}

function cover(b: Extract<Block, { kind: 'cover' }>, d: Doc): string {
  return `<section class="cover"><div class="c-top"><div class="c-kicker">${esc(b.kicker)}</div></div>
    <div class="c-main"><h1>${esc(b.title)}</h1>${b.sub ? `<p class="sub">${esc(b.sub)}</p>` : ''}<div class="c-lines">${b.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div></div>
    <dl class="pairs c-facts">${b.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></section>`;
}

function block(b: Block, d: Doc, first: boolean, pages: Record<string, number>): string {
  switch (b.kind) {
    case 'cover': return cover(b, d);
    case 'contents': return contents(d, b, pages);
    case 'title': return title(b, first);
    case 'heading': return `<h3>${esc(b.text)}</h3>`;
    case 'text': return `<p class="${b.small ? 'small' : ''}">${esc(b.text)}</p>`;
    case 'list': return `<ul class="${b.small ? 'small' : ''}">${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
    case 'pairs': return pairs(b.pairs);
    case 'facts': return facts(b.lines);
    case 'figures': return figures(b.items);
    case 'box': return `<aside class="box"><h3>${esc(b.title)}</h3><ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></aside>`;
    case 'table': return table(b.table);
    case 'chart': return chart(b.chart);
    case 'tests': return tests(b);
    case 'limits': return limits(b.limits);
    case 'drawing': case 'glance': return b.plain.map((x) => block(x, d, false, pages)).join('');
    case 'signature': return signature(b.lines);
    default: return '';
  }
}

const NARROW = new Set(['chart', 'figures', 'limits', 'contents', 'box', 'tests', 'pairs']);
function narrow(b: Block): boolean {
  if (b.kind === 'table') return !b.table.columns.some((c) => c.wrap) && b.table.columns.length <= 4;
  if (b.kind === 'contents') return !!b.compact;
  if (b.kind === 'pairs') return b.pairs.length <= 6 && b.pairs.every(([, v]) => v.length < 60);
  if (b.kind === 'glance' || b.kind === 'drawing') return false;
  return NARROW.has(b.kind);
}
function units(blocks: Block[], d: Doc, firstPart: boolean, pages: Record<string, number>): string {
  const out: { html: string; narrow: boolean }[] = [];
  let lead = '';
  // A heading that only repeats the title above it (Ratios, then Ratios) is said once.
  const said = new Set(blocks.filter((b) => b.kind === 'title').map((b) => (b as { text: string }).text.replace(/^\S+\.\s+/, '')));
  blocks.forEach((b, k) => {
    if (b.kind === 'heading' && said.has(b.text)) return;
    if (b.kind === 'drawing' || b.kind === 'glance') { out.push({ html: lead + units(b.plain, d, false, pages), narrow: false }); lead = ''; return; }
    const h = block(b, d, firstPart && k === 0, pages);
    if (b.kind === 'heading') { lead += h; return; }
    out.push({ html: `<div class="blk">${lead}${h}</div>`, narrow: narrow(b) }); lead = '';
  });
  if (lead) out.push({ html: lead, narrow: false });
  let html = '', row: string[] = [];
  const flush = () => { if (row.length > 1) html += `<div class="row">${row.join('')}</div>`; else html += row.join(''); row = []; };
  for (const u of out) { if (u.narrow) row.push(u.html); else { flush(); html += u.html; } }
  flush();
  return html;
}
function part(p: Part, i: number, d: Doc, pages: Record<string, number>): string {
  const cls = ['part', i > 0 ? 'flow' : ''].filter(Boolean).join(' ');
  // A cover's contents go on a page of their own after it.
  return `<div class="${cls}">${units(p.blocks, d, i === 0, pages)}</div>`;
}

export function css(face: { R: string; B: string }, d: Doc): string {
  const q = (s: string) => `"${s.replace(/"/g, '\\"')}"`;
  return `
@font-face { font-family: Plex; font-weight: 400; src: url(data:font/ttf;base64,${face.R}) format('truetype'); }
@font-face { font-family: Plex; font-weight: 600; src: url(data:font/ttf;base64,${face.B}) format('truetype'); }
:root { --ink:#0f172a; --grey:#475569; --hair:#cbd5e1; --faint:#e8ecf1; --teal:#0f766e; --red:#b91c1c; --green:#166534; }
@page { size: A4; margin: 17mm 18mm 15mm 18mm;
  @top-left { content: ${q(d.header)}; font: 400 10pt Plex; color: var(--grey); vertical-align: bottom; padding-bottom: 4mm; }
  @top-right { content: ${q(d.mark ?? '')}; font: 600 10pt Plex; color: var(--ink); vertical-align: bottom; padding-bottom: 4mm; }
  @bottom-left { content: ${q(d.footer)}; font: 400 10pt Plex; color: var(--grey); vertical-align: top; padding-top: 4mm; }
  @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 400 10pt Plex; color: var(--grey); vertical-align: top; padding-top: 4mm; } }
* { box-sizing: border-box; }
html { font-family: Plex, sans-serif; font-size: 11pt; line-height: 1.45; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; font-kerning: normal; }
body { margin: 0; }
b, strong { font-weight: 600; }
.muted { color: var(--grey); }

.part.flow { margin-top: 8mm; }
/* Neighbours that are narrow share a row, tops aligned, one gutter of 10 mm; past the measure, they wrap. */
.row { display: flex; flex-wrap: wrap; align-items: flex-start; column-gap: 10mm; }
.row > .blk { flex: none; max-width: 100%; }
.row .figures { grid-template-columns: repeat(2, 40mm); }
.row .tests + *, .row .tests { margin-bottom: 4mm; }
.blk > h3:first-child { margin-top: 5mm; }

/* Titles: the document's at 24, a section's at 15 with its number hanging in the margin in teal. */
.doc-title { margin: 0 0 4mm; }
.doc-title h1, .cover h1 { font-size: 24pt; line-height: 1.15; font-weight: 600; margin: 0; letter-spacing: -0.01em; }
.part-title h1 { font-size: 15pt; line-height: 1.25; font-weight: 600; margin: 0 0 1.5mm; }
.sub { font-size: 11pt; color: var(--grey); margin: 1.5mm 0 0; max-width: 130mm; }
h2.section { position: relative; font-size: 15pt; line-height: 1.25; font-weight: 600; margin: 0 0 3mm; max-width: 140mm; break-after: avoid; }
h2.section .no { position: absolute; right: 100%; margin-right: 4mm; color: var(--teal); }
.lede { color: var(--grey); margin: -2mm 0 4mm; }
h3 { font-size: 11pt; line-height: 1.35; font-weight: 600; margin: 5mm 0 2mm; break-after: avoid; }
h3 + * { break-before: avoid; }
p { margin: 0 0 2.5mm; max-width: 150mm; }
p.small, ul.small, .small { font-size: 10pt; color: var(--grey); }
ul { margin: 0 0 2.5mm; padding-left: 5mm; max-width: 150mm; font-size: 10pt; line-height: 1.4; }
ul li { margin: 0 0 1mm; padding-left: 1mm; }
ul li::marker { color: var(--grey); }

/* Facts two to a line: a fixed grid, label grey, value ink; a long value takes the line. */
.facts { display: grid; grid-template-columns: 30mm 57mm 30mm 57mm; column-gap: 0; row-gap: 1.2mm; margin: 0 0 4mm; font-size: 10pt; }
.facts .k { color: var(--grey); padding-right: 3mm; }
.facts .v { padding-right: 6mm; }
.facts .v.span { grid-column: 2 / span 3; }
dl.pairs { display: grid; grid-template-columns: 40mm minmax(0, 134mm); row-gap: 1.4mm; margin: 0 0 4mm; font-size: 10pt; }
dl.pairs dt { color: var(--grey); padding-right: 4mm; }
dl.pairs dd { margin: 0; }

/* The answer: tiles side by side, each as wide as its figure needs; a short teal tick over each, no box. */
.tests { margin: 1mm 0 4mm; }
.tests h3 { margin-top: 0; display: flex; gap: 4mm; align-items: baseline; }
.tests .key { font-size: 10pt; font-weight: 400; color: var(--grey); }
.tiles { display: grid; grid-auto-flow: column; grid-auto-columns: 52mm; column-gap: 6mm; row-gap: 4mm; }
.tiles.many { grid-auto-flow: row; grid-template-columns: repeat(4, 40mm); }
.test { position: relative; padding-top: 3mm; break-inside: avoid; }
.test::before { content: ""; position: absolute; top: 0; left: 0; width: 10mm; height: 2pt; background: var(--teal); }
.test.short::before { background: var(--red); }
.t-label { font-size: 10pt; font-weight: 600; }
.t-sub { font-size: 10pt; color: var(--grey); line-height: 1.35; }
.t-value { font-size: 24pt; line-height: 1.1; font-weight: 600; margin: 2mm 0 1mm; font-variant-numeric: tabular-nums; }
.tiles.many .t-value { font-size: 15pt; }
.test.short .t-value { color: var(--red); }
.t-target { font-size: 10pt; color: var(--grey); }
.t-target .mark { color: var(--green); margin-right: 1.5mm; font-weight: 600; }
.test.short .t-target, .test.short .mark { color: var(--red); }

/* Key figures: fixed cells of 40 mm, left to right, never spread to the edge. */
.figures { display: grid; grid-template-columns: repeat(4, 40mm); column-gap: 4mm; row-gap: 3mm; margin: 1mm 0 4mm; }
.fig { break-inside: avoid; }
.f-label { font-size: 10pt; color: var(--grey); line-height: 1.3; }
.f-value { font-size: 15pt; font-weight: 600; line-height: 1.25; margin-top: 0.5mm; font-variant-numeric: tabular-nums; }
.f-note { font-size: 10pt; color: var(--grey); line-height: 1.3; }

/* Tables: as wide as their columns; header grey over an ink hairline; faint rules a row; totals over an ink hairline. */
.tbl { margin: 0 0 4mm; width: max-content; max-width: 100%; }
.tbl.wraps { width: 100%; }
.unit, figcaption .unit { font-size: 10pt; color: var(--grey); text-align: right; margin-bottom: 1mm; }
table { border-collapse: collapse; font-size: 10pt; line-height: 1.35; font-variant-numeric: tabular-nums; }
.tbl.wraps table { width: 100%; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th { font-weight: 400; color: var(--grey); text-align: right; vertical-align: bottom; padding: 0 0 1.2mm 3mm; border-bottom: 0.75pt solid var(--ink); white-space: nowrap; }
th.lab, th.w { text-align: left; padding-left: 0; }
th.w { padding-left: 4mm; white-space: normal; }
th.n { white-space: normal; }
/* Words that explain a row take the room; the label column takes only what it needs. */
.tbl.wraps td.w:last-child { min-width: 50mm; }

.csub { display: block; }
td { padding: 0.75mm 0 0.75mm 3mm; border-bottom: 0.5pt solid var(--faint); vertical-align: top; }
td.lab { padding-left: 0; text-align: left; min-width: 30mm; max-width: 72mm; }
td.n { text-align: right; white-space: nowrap; }
td.n.say { white-space: normal; min-width: 22mm; }
td.w { text-align: left; padding-left: 5mm; }
tr.head { break-after: avoid; }
tr.head td { font-weight: 600; padding-top: 2.6mm; border-bottom: none; }
tr:first-child.head td { padding-top: 1.5mm; }
tr.total td, tr.ratio td { font-weight: 600; }
tr.total td { border-top: 0.75pt solid var(--ink); }
tr.rnote td { color: var(--grey); }
tbody tr:last-child td { border-bottom: none; }
/* A long run of rows (a schedule, a bill of quantities) sits closer: the rule under each row keeps the line. */
.tbl.long table { line-height: 1.25; }
.tbl.long td { padding: 0.3mm 0 0.3mm 3mm; }
.tbl.long td.lab { padding-left: 0; }
.tbl.long tr.head td { padding-top: 1.4mm; }

/* A chart is the table of its figures with one narrow drawn column. */
figure.chart { margin: 1mm 0 4mm; width: max-content; max-width: 100%; break-inside: avoid; }
figcaption { display: flex; justify-content: space-between; align-items: baseline; gap: 8mm; }
figcaption h3 { margin: 0 0 2mm; }
.ct td.draw, .ct th.draw { width: 40mm; padding-left: 6mm; }
.ct td.draw { vertical-align: middle; }
.ct td.ratio { font-weight: 600; }
.ct tr.short td.ratio, .ct .note.short { color: var(--red); }
.ct tr.part td { color: var(--grey); }
.ct .note { display: block; font-size: 10pt; color: var(--grey); line-height: 1.25; }
.ct .note.accent { color: var(--teal); }
.ct tr.tight td { font-weight: 600; }
.ct tr.group td { font-weight: 600; padding-top: 3mm; border-bottom: none; }
.strip { position: relative; display: block; height: 10pt; }
.strip .axis { position: absolute; left: 0; right: 0; top: 50%; border-top: 0.5pt solid var(--hair); }
.strip .lvl { position: absolute; top: 0; bottom: 0; border-left: 1pt solid var(--teal); }
.strip .dot { position: absolute; top: 50%; width: 6pt; height: 6pt; margin: -3pt 0 0 -3pt; border-radius: 50%; background: var(--ink); }
.strip .dot.short { background: var(--red); }
.strip .dot.part { background: #fff; border: 1pt solid var(--grey); }
.scale { position: relative; display: block; height: 10pt; }
.scale span { position: absolute; transform: translateX(-50%); font-size: 10pt; }
.scale .lv { color: var(--teal); }
.bars { display: block; }
.bar { display: block; height: 3.5pt; margin: 1pt 0; }
.bar.b0, .sw.b0 { background: var(--ink); }
.bar.b1, .sw.b1 { background: #94a3b8; }
.sw { display: inline-block; width: 6pt; height: 6pt; margin-right: 1.5mm; vertical-align: 0.5pt; }

/* Limits as a short table; the one that decides in ink, the rest grey. */
.limits { margin: 0 0 6mm; }
.lt td { color: var(--grey); }
.lt tr.sets td { color: var(--ink); font-weight: 600; }
.lt td.mark { color: var(--teal); font-weight: 600; padding-left: 5mm; }

/* What to look at: a rule down its side, as tall as the list, never across. */
/* The signature stays on the page of the words it signs. */
.sign { break-before: avoid; break-inside: avoid; }
.box { margin: 3mm 0 6mm; padding-left: 4mm; border-left: 2pt solid #b45309; max-width: 132mm; break-inside: avoid; }
.box h3 { margin-top: 0; }
.box ul { font-size: 10pt; margin-bottom: 0; }

/* The signature: date and place left, who signs right, a line to sign on. */
.sign { margin-top: 6mm; break-inside: avoid; }
.sign-grid { display: grid; grid-template-columns: 64mm 70mm; column-gap: 40mm; align-items: end; margin-top: 2mm; font-size: 10pt; }
.when div { display: flex; align-items: baseline; gap: 3mm; margin-top: 5mm; }
.when span { color: var(--grey); width: 12mm; }
.when i, .who .line { display: block; flex: 1; border-bottom: 0.5pt solid var(--ink); }
.who .line { height: 13mm; margin-bottom: 1.5mm; }

/* Contents: number, words, page; a column of 120 mm, no dot leaders. */
nav.contents { margin: 0 0 6mm; }
nav.contents ol { list-style: none; margin: 0; padding: 0; width: 120mm; }
nav.contents li { display: grid; grid-template-columns: 9mm 1fr 12mm; padding: 1.1mm 0; border-bottom: 0.5pt solid var(--faint); font-size: 10pt; }
nav.contents:not(.compact) li { font-size: 11pt; padding: 1.8mm 0; }
nav.contents .cn { color: var(--teal); font-weight: 600; }
nav.contents .cp { text-align: right; color: var(--grey); }
nav.contents:not(.compact) h3 { margin: 0 0 2mm; }

/* The cover: the name large, its facts and the contents under it on the same page; no band, no empty page. */
.cover { display: flex; flex-direction: column; margin-bottom: 8mm; }
.c-top { display: flex; justify-content: space-between; font-size: 10pt; }
.c-kicker { color: var(--grey); }
.c-main { margin-top: 3mm; }
.cover h1 { font-size: 24pt; }
.c-lines { margin-top: 5mm; font-size: 11pt; }
.c-lines p { margin: 0 0 1mm; }
.c-facts { margin-top: 10mm; }
`;
}

/** Rahul, 14-12-2026 (D-DOC-36): no assumptions on a paper, and how it is worked out in brief: its equations only. */
const ASSUMED = /^(Assumed until changed|Taken as given|What is assumed|How the years ahead were built)/;
const HOW = /^How .*work/;
/** Of a long method, the equations a lender checks; the rest is their own trade. */
const KEEP = /^(DSCR|Average DSCR|Break-even|Margin for working capital|Promoters|Current ratio|Total outside liabilities)/;
export function brief(d: Doc): Doc {
  const parts = d.parts.filter((p) => p.name !== 'Assumptions').map((p) => {
    const out: Block[] = [];
    let skip = false, how = false, eq: Extract<Block, { kind: 'pairs' }> | undefined;
    for (const b of p.blocks) {
      if (b.kind === 'heading') {
        skip = ASSUMED.test(b.text); const wasHow = how; how = HOW.test(b.text);
        // A second method heading joins the first: one short list, one heading.
        if (!skip && !(how && wasHow && eq)) out.push(b);
        continue;
      }
      if (skip) continue;
      // The long notes under a table (the ISCR's definition, the stresses spelled out) go: the table says it.
      if (b.kind === 'list' && /^(Interest service cover \(ISCR\):|Rate 1 point higher)/.test(b.items[0] ?? '')) continue;
      if (how && b.kind === 'list') { const items = b.items.filter((i) => / = |÷/.test(i)); if (items.length) out.push({ ...b, items }); continue; }
      if (how && b.kind === 'text' && !/ = |÷/.test(b.text)) continue;
      if (how && b.kind === 'pairs' && b.pairs.length > 6) {
        const pairs = b.pairs.filter(([k]) => KEEP.test(k));
        if (eq) eq.pairs.push(...pairs); else if (pairs.length) { eq = { ...b, pairs }; out.push(eq); }
        continue;
      }
      if (how && b.kind === 'pairs' && eq) { eq.pairs.push(...b.pairs.filter(([k]) => KEEP.test(k))); continue; }
      out.push(b);
    }
    return { ...p, blocks: out };
  });
  return { ...d, parts };
}
export function html(d0: Doc, face: { R: string; B: string }, pages: Record<string, number> = {}): string {
  const d = brief(d0);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(d.title)}</title><style>${css(face, d)}</style></head><body>${d.parts.map((p, i) => part(p, i, d, pages)).join('')}</body></html>`;
}
