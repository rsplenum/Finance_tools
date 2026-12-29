/**
 * Each tile's small film (HOME1, Rahul's demo 7a's `graphic`), drawn as SVG from its sample's own figures (home/tiles.ts):
 * every bar, line and label is the engine's, never a shape in between (CLAUDE.md 12; show-dont-tell). The motion is CSS
 * (home/home.css, `.a-…` with its start in `--d`), paused until the tile plays it (`data-play`),
 * so it plays once as the tile comes into view and again under the pointer (home/tile-play.ts), and rests on its last frame; without scripts
 * or under reduced motion it shows that last frame. Words in the film (`.ft`) show only where the film is wide enough to
 * read them (home.css): on a small tile the shapes speak and the big figure answers.
 * Every motion ends by 2.6 s, the length the clock plays.
 */
import { lakhCrore } from '../../../engine/util';
import type { FilmData } from './tiles';

/** The film's colours (HOME9): drawn straight on the tile in its own colours, so it turns with the theme. The tile's text
 *  colour for the marks; its accent (`--fig`, the big figure's colour) for the mark that matters; faint mixes of the text
 *  colour for the rest; the tile's ground (`--bg`) for words set on a mark. */
const mix = (pc: number) => `color-mix(in oklch, currentColor ${pc}%, transparent)`;
export const FILM_C = { ink: 'currentColor', mari: 'var(--fig)', red: 'currentColor', muted: mix(72), line: mix(22), blue: mix(50), ground: 'var(--bg)' };
const C = FILM_C;
// Every picture is drawn on one sheet, 520 by 290; `CROP` below cuts it to its shapes.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n2 = (x: number) => +x.toFixed(2);
type A = { a?: string; d?: number };
/** An element's motion: its class and when it starts. */
const mo = ({ a, d = 0 }: A) => (a ? ` class="a-${a}" style="--d:${d.toFixed(2)}s"` : '');
const rect = (x: number, y: number, w: number, h: number, fill: string, m: A = {}, more = '') =>
  `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(Math.max(0, w))}" height="${n2(Math.max(0, h))}" fill="${fill}"${more}${mo(m)}/>`;
interface TextOpt { size?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number; num?: boolean; word?: boolean }
/** A word or figure; `word` marks it as one the film shows only when wide enough (`.ft`). */
const text = (x: number, y: number, s: string, o: TextOpt = {}, m: A = {}) => {
  const cls = [o.word !== false ? 'ft' : '', m.a ? `a-${m.a}` : ''].filter(Boolean).join(' ');
  return `<text x="${n2(x)}" y="${n2(y)}" font-size="${o.size ?? 15}" fill="${o.fill ?? C.muted}" text-anchor="${o.anchor ?? 'start'}" font-weight="${o.weight ?? 500}"${o.num ? ' font-family="Inter, sans-serif"' : ''}${cls ? ` class="${cls}"` : ''}${m.a ? ` style="--d:${(m.d ?? 0).toFixed(2)}s"` : ''}>${esc(s)}</text>`;
};
const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, more = '', m: A = {}) =>
  `<line x1="${n2(x1)}" y1="${n2(y1)}" x2="${n2(x2)}" y2="${n2(y2)}" stroke="${stroke}"${more}${mo(m)}/>`;
const short = (fy: string) => (/^\d{4}-\d{2}$/.test(fy) ? fy.slice(2) : fy);

/** A level line across a chart, dashed in ledger red, with its words at the end. */
const level = (x1: number, x2: number, y: number, words: string[], d: number) =>
  line(x1, y, x2, y, C.red, ' stroke-width="1.5" stroke-dasharray="5 5"', { a: 'up', d }) +
  words.map((w, i) => text(x2 + 8, y - 2 + i * 16, w, { fill: C.red, weight: 600, size: 14 }, { a: 'up', d: d + 0.1 })).join('');

function dscr(f: Extract<FilmData, { id: 'dscr' }>): string {
  const base = 252, s = Math.min(70, 196 / Math.max(...f.values)), out: string[] = [];
  out.push(text(10, 18, 'Cash available ÷ instalments, year by year', { size: 14 }));
  f.values.forEach((v, i) => {
    const x = 22 + i * 47, h = v * s, low = v === f.lowest;
    out.push(rect(x, base - h, 32, h, low ? C.mari : C.ink, { a: 'gy', d: i * 0.07 }, ` rx="3"${f.part[i] ? ' fill-opacity="0.28"' : ''}`));
    out.push(text(x + 16, base - h - 8, v.toFixed(2), { anchor: 'middle', fill: C.ink, size: 15, num: true }, { a: 'up', d: 0.5 + i * 0.07 }));
    out.push(text(x + 16, base + 20, short(f.years[i]), { anchor: 'middle', size: 12 }));
  });
  out.push(level(10, 440, base - f.level * s, ['Lender’s', `level ${f.level.toFixed(2)}`], 0.3));
  return out.join('');
}

function report(f: Extract<FilmData, { id: 'report' }>): string {
  const out: string[] = [], whole = f.loan.n + f.own.n, wl = (480 - 4) * (f.loan.n / whole);
  out.push(text(20, 20, `What it costs, ${f.cost}`, { fill: C.ink, weight: 600 }));
  out.push(rect(20, 30, 480, 26, C.blue, { a: 'gx', d: 0 }, ' rx="4"'));
  out.push(text(20, 86, 'Means of finance', { fill: C.ink, weight: 600 }));
  out.push(rect(20, 96, wl, 26, C.ink, { a: 'gx', d: 0.3 }, ' rx="4"'), rect(24 + wl, 96, 476 - wl, 26, C.mari, { a: 'gx', d: 0.55 }, ' rx="4"'));
  out.push(text(30, 114, `Term loan ${f.loan.text}`, { fill: C.ground, size: 13, weight: 600 }, { a: 'up', d: 0.7 }));
  out.push(text(34 + wl, 114, `Own funds ${f.own.text}`, { fill: C.ground, size: 13, weight: 600 }, { a: 'up', d: 0.9 }));
  out.push(text(20, 156, 'Repayment capacity, year by year', { fill: C.ink, weight: 600 }));
  const base = 282, s = 108 / Math.max(...f.values);
  f.values.forEach((v, i) => {
    const x = 20 + i * 76, h = v * s;
    out.push(rect(x, base - h, 56, h, C.ink, { a: 'gy', d: 0.9 + i * 0.08 }, ' rx="3"'));
    out.push(text(x + 28, base - h - 6, v.toFixed(2), { anchor: 'middle', fill: C.ink, size: 13, num: true }, { a: 'up', d: 1.2 + i * 0.08 }));
  });
  out.push(level(14, 396, base - f.level * s, ['Benchmark'], 0.8));
  out.push(`<circle cx="478" cy="196" r="18" fill="${C.mari}"${mo({ a: 'pop', d: 1.5 })}/>`);
  out.push(`<path d="M469 196l6 6 12-12" fill="none" stroke="${C.ground}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"${mo({ a: 'draw', d: 1.8 })}/>`);
  return out.join('');
}

function cma(f: Extract<FilmData, { id: 'cma' }>): string {
  const out: string[] = [];
  ['I', 'II', 'III', 'IV', 'V', 'VI'].forEach((r, i) => {
    const x = 14 + i * 84;
    out.push(`<g${mo({ a: 'deal', d: i * 0.09 })}>${rect(x, 8, 68, 80, C.ground, {}, ` rx="3" stroke="${C.ink}" stroke-width="1.3"`)}` +
      `<text x="${x + 34}" y="40" font-size="20" fill="${C.ink}" font-family="Inter, sans-serif" text-anchor="middle">${r}</text>` +
      [50, 60, 70].map((y, j) => rect(x + 12, y, 44 - j * 8, 3, C.line)).join('') + '</g>');
  });
  out.push(text(14, 112, 'Forms I to VI, then the limit', { fill: C.ink, weight: 600 }));
  const max = Math.max(...f.bars.map((b) => b.n)), x0 = 14, wMax = 492;
  f.bars.forEach((b, i) => {
    const y = 132 + i * 52, w = wMax * (b.n / max);
    out.push(rect(x0, y, w, 34, b.main ? C.mari : C.line, { a: 'gx', d: 0.6 + i * 0.2 }, ` rx="5"${b.main ? ` stroke="${C.ink}" stroke-width="1.5"` : ''}`));
    out.push(text(x0 + 12, y + 22, b.label, { fill: C.ink, size: 14, weight: b.main ? 700 : 500 }, { a: 'up', d: 0.9 + i * 0.2 }));
    out.push(text(x0 + w - 12, y + 22, b.text, { fill: C.ink, size: 15, anchor: 'end', num: true, weight: 600 }, { a: 'up', d: 1.0 + i * 0.2 }));
  });
  return out.join('');
}

function estimate(f: Extract<FilmData, { id: 'estimate' }>): string {
  const out: string[] = [], top = [...f.parts].sort((a, b) => b.n - a.n), shown = top.slice(0, 5), rest = top.slice(5);
  const rows = rest.length ? [...shown, { name: 'The rest', n: rest.reduce((t, p) => t + p.n, 0), text: '' }] : shown;
  const total = rows.reduce((t, p) => t + p.n, 0), colH = 230, base = 266, x = 400;
  out.push(text(20, 22, 'The work, by its share of the cost', { fill: C.ink, weight: 600 }));
  let y = base;
  rows.forEach((p, i) => {
    const h = colH * (p.n / total), d = 0.2 + i * 0.3;
    y -= h;
    out.push(rect(x, y, 96, h, i === 0 ? C.mari : i % 2 ? C.ink : C.blue, { a: 'gy', d }, ` stroke="${C.ground}" stroke-width="2"`));
    const ty = 50 + i * 36;
    out.push(rect(20, ty - 13, 14, 14, i === 0 ? C.mari : i % 2 ? C.ink : C.blue, { a: 'pop', d }, ' rx="3"'));
    out.push(text(42, ty, p.name, { fill: C.ink, size: 15, weight: 600 }, { a: 'up', d }));
    // Where the film is too small for its words (`.fs`, home.css), each part's share stands as a bar in their place.
    out.push(rect(42, ty - 12, 330 * (p.n / rows[0].n), 12, i === 0 ? C.mari : i % 2 ? C.ink : C.blue, { a: 'gx', d }, ' rx="3" data-fs=""'));
    if (p.text) out.push(text(372, ty, p.text, { fill: C.ink, size: 15, anchor: 'end', num: true }, { a: 'up', d: d + 0.05 }));
  });
  out.push(text(448, base + 20, f.total, { anchor: 'middle', fill: C.ink, weight: 700, num: true, size: 16 }, { a: 'up', d: 2.0 }));
  return out.join('');
}

function projections(f: Extract<FilmData, { id: 'projections' }>): string {
  const out: string[] = [], base = 236, max = Math.max(...f.sales), x = (i: number) => 50 + i * 105, y = (v: number) => base - 170 * (v / max);
  const pts = f.sales.map((v, i) => [x(i), y(v)] as const), firstAhead = f.past + 1;
  out.push(line(20, base, 510, base, C.line, ' stroke-width="1.5"'));
  out.push(line(x(f.past) + 52, 30, x(f.past) + 52, base, C.muted, ' stroke-width="1" stroke-dasharray="3 4"'));
  out.push(text(x(f.past) + 60, 40, 'Projected →', { fill: C.ink, weight: 600 }));
  const ahead = pts.slice(f.past);
  out.push(`<polygon points="${ahead.map(([a, b]) => `${n2(a)},${n2(b)}`).join(' ')} ${n2(ahead[ahead.length - 1][0])},${base} ${n2(ahead[0][0])},${base}" fill="${C.mari}" fill-opacity="0.22"${mo({ a: 'up', d: 0.9 })}/>`);
  out.push(`<path d="M${pts.slice(0, f.past + 1).map(([a, b]) => `${n2(a)} ${n2(b)}`).join(' L')}" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" pathLength="1" stroke-dasharray="1"${mo({ a: 'draw', d: 0 })}/>`);
  out.push(`<path d="M${ahead.map(([a, b]) => `${n2(a)} ${n2(b)}`).join(' L')}" fill="none" stroke="${C.mari}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"${mo({ a: 'draw', d: 0.45 })}/>`);
  pts.forEach(([a, b], i) => out.push(`<circle cx="${n2(a)}" cy="${n2(b)}" r="6" fill="${C.ground}" stroke="${i < firstAhead ? C.ink : C.mari}" stroke-width="3"${mo({ a: 'pop', d: 0.2 + i * 0.25 })}/>`));
  f.years.forEach((fy, i) => out.push(text(x(i), base + 22, short(fy), { anchor: 'middle', fill: C.ink, weight: 600, size: 14 })));
  out.push(text(x(0), base + 40, 'the books', { anchor: 'middle', size: 12 }), text(x(1), base + 40, 'estimate', { anchor: 'middle', size: 12 }));
  const last = f.sales.length - 1;
  out.push(text(pts[0][0], pts[0][1] - 14, `Sales ${lakhCrore(f.sales[0])}`, { anchor: 'start', fill: C.ink, size: 13 }, { a: 'up', d: 0.3 }));
  out.push(text(pts[last][0], pts[last][1] - 14, lakhCrore(f.sales[last]), { anchor: 'end', fill: C.ink, size: 13 }, { a: 'up', d: 1.5 }));
  return out.join('');
}

function eligibility(f: Extract<FilmData, { id: 'eligibility' }>): string {
  const out: string[] = [], node = [214, 150] as const, n = f.incomes.length;
  f.incomes.forEach((inc, i) => {
    const y = 150 + (i - (n - 1) / 2) * 76;
    out.push(text(16, y - 4, inc.label, { fill: C.ink, size: 24, weight: 700, word: false }, { a: 'up', d: i * 0.1 }));
    out.push(text(16, y + 14, inc.text, { size: 13 }, { a: 'up', d: 0.05 + i * 0.1 }));
    out.push(`<path d="M120 ${y} C 170 ${y}, 160 ${node[1]}, ${node[0]} ${node[1]}" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-dasharray="6 7"${mo({ a: 'up', d: i * 0.1 })}/>`);
  });
  out.push(`<circle cx="${node[0]}" cy="${node[1]}" r="11" fill="${C.ink}"${mo({ a: 'pop', d: 0.5 })}/>`);
  // Each month's room for an EMI, as long as it lasts: the tiers, to scale in months and rupees.
  const x0 = 244, x1 = 506, base = 250, end = f.tiers[f.tiers.length - 1].to, top = Math.max(...f.tiers.map((t) => t.room)), sx = (x1 - x0) / end, sy = 120 / top;
  out.push(line(x0, base, x1, base, C.line, ' stroke-width="1.5"'));
  f.tiers.forEach((t, i) => {
    const xa = x0 + (t.from - 1) * sx, w = (t.to - t.from + 1) * sx, h = t.room * sy, d = 0.7 + i * 0.35;
    out.push(rect(xa, base - h, w - 2, h, i ? C.blue : C.mari, { a: 'gy', d }, ' rx="3"'));
    out.push(text(xa + 8, base - h + 20, t.text, { fill: C.ground, size: 13, weight: 600 }, { a: 'up', d: d + 0.2 }));
    out.push(text(xa + 8, base + 18, `months ${t.from}–${t.to}`, { size: 12 }));
  });
  out.push(text(x0, 54, 'Maximum loan', { fill: C.ink, size: 15, weight: 700 }, { a: 'up', d: 1.4 }));
  out.push(text(x0, 82, f.largest, { fill: C.ink, size: 34, num: true, word: false }, { a: 'up', d: 1.5 }));
  return out.join('');
}

function schedule(f: Extract<FilmData, { id: 'schedule' }>): string {
  const out: string[] = [], base = 248, max = Math.max(...f.interest.map((x, i) => x + f.principal[i])), s = 190 / max, step = 480 / f.years.length;
  out.push(text(20, 30, 'Each year’s instalments, interest and principal', { size: 14 }));
  f.years.forEach((fy, i) => {
    const x = 24 + i * step, w = step * 0.62, hi = f.interest[i] * s, hp = f.principal[i] * s;
    out.push(`<g${mo({ a: 'gy', d: i * 0.12 })}>${rect(x, base - hi - hp, w, hi, C.ink)}${rect(x, base - hp, w, hp, C.mari)}</g>`);
    out.push(text(x + w / 2, base + 20, fy.replace('Year ', 'Y'), { anchor: 'middle', size: 12 }));
  });
  out.push(text(24, base - (f.interest[0] + f.principal[0]) * s - 10, 'Interest', { fill: C.ink, size: 14, weight: 700 }, { a: 'up', d: 1.0 }));
  out.push(text(500, base - 10, 'Principal', { fill: C.ink, size: 14, weight: 700, anchor: 'end' }, { a: 'up', d: 1.1 }));
  return out.join('');
}

const DRAW: { [K in FilmData['id']]: (f: Extract<FilmData, { id: K }>) => string } = { dscr, report, cma, estimate, projections, eligibility, schedule };

/** Each picture's own edges when its words are off, as [x, y, width, height]: a tile shows the shapes alone, so it is cut to
 *  them and never keeps the empty room its words stood in. The project report's key names its shapes, so it is cut the same. */
export const CROP: Record<FilmData['id'], readonly [number, number, number, number]> = {
  report: [14, 26, 486, 258], dscr: [10, 52, 446, 204], cma: [12, 6, 496, 264], estimate: [20, 34, 478, 234],
  projections: [20, 40, 490, 200], eligibility: [14, 52, 494, 202], schedule: [20, 56, 484, 196],
};

/** The film as an SVG, `label` read by a screen reader in place of the picture. */
export function filmSvg(f: FilmData, label: string): string {
  const body = (DRAW[f.id] as (x: FilmData) => string)(f);
  const [x, y, w, h] = CROP[f.id];
  return `<svg viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="xMinYMax meet" role="img" aria-label="${esc(label)}" font-family="Inter, sans-serif" class="block size-full overflow-visible">${body}</svg>`;
}
