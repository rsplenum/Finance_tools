/**
 * Letters for the downloaded documents: which characters the faces draw (face-metrics.ts, IBM Plex Sans; serif-metrics.ts,
 * IBM Plex Serif for the headings, PDF-REDESIGN), the glyph
 * that draws each, and the width of text, for the PDF writer and for sizing the Word copy's columns. `printable` says
 * whether a user's own text prints as typed.
 */
import { ADVANCES as SANS, CHARS, GLYPHS, type Font as SansFont } from './face-metrics';
import { SERIF_ADVANCES, SERIF_CHARS, SERIF_GLYPHS } from './serif-metrics';

/** R and B: IBM Plex Sans, Regular and SemiBold; S: IBM Plex Serif SemiBold, for the cover's title, chapters and headings. */
export type Font = SansFont | 'S';
const ADVANCES: Record<Font, number[]> = { ...SANS, S: SERIF_ADVANCES };

const GLYPH = new Map<string, number>([...CHARS].map((ch, i) => [ch, GLYPHS[i]]));
const SERIF = new Map<string, number>([...SERIF_CHARS].map((ch, i) => [ch, SERIF_GLYPHS[i]]));
/** Characters the face lacks, and what prints in their place: the spaces of other widths print as a space. */
const INSTEAD: Record<string, string> = {
  '\t': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ',
  '​': '', '‌': '', '‍': '', '﻿': '',
};
const QUERY = GLYPH.get('?') ?? 0, SERIF_QUERY = SERIF.get('?') ?? 0;

/** Whether text prints as typed: Latin letters, digits, the rupee sign and the usual signs. */
export const printable = (t: string) => [...t].every((ch) => GLYPH.has(ch) || ch in INSTEAD);

/** The glyphs that draw text in a face (the serif's numbers are its own); a character the face lacks prints as '?' (the
 * page asks for printable text first). Both faces are cut to the same characters (scripts/make-face.py). */
export function glyphs(t: string, font: Font = 'R'): number[] {
  const map = font === 'S' ? SERIF : GLYPH, query = font === 'S' ? SERIF_QUERY : QUERY, out: number[] = [];
  for (const ch of t) {
    const g = map.get(ch);
    if (g !== undefined) out.push(g);
    else for (const x of INSTEAD[ch] ?? '?') out.push(map.get(x) ?? query);
  }
  return out;
}

/** Each character's width in the face's units (a thousandth of the size), kept once read: the advances are whole numbers,
 * so a line's width adds up exactly, word by word (Q1, 29-11-2026: measuring each line again for every word, glyph by
 * glyph, was most of the report PDF's layout on a slow phone). */
const UNITS: Record<Font, Map<string, number>> = { R: new Map(), B: new Map(), S: new Map() };
/** Each word or cell's units, kept too: a layout measures the same cell for each size, width and page it tries (UX-93). */
const WHOLE: Record<Font, Map<string, number>> = { R: new Map(), B: new Map(), S: new Map() };
function units(t: string, font: Font): number {
  const whole = WHOLE[font], had = whole.get(t);
  if (had !== undefined) return had;
  const known = UNITS[font];
  let w = 0;
  for (const ch of t) {
    let u = known.get(ch);
    if (u === undefined) { u = 0; for (const g of glyphs(ch, font)) u += ADVANCES[font][g]; known.set(ch, u); }
    w += u;
  }
  if (whole.size > 20000) whole.clear();
  whole.set(t, w);
  return w;
}

/** Nothing on a paper under 10 pt (INK1): every size is raised to it when measured and when drawn, so a picture still lines up. */
export const FLOOR = 10;
let floor = FLOOR;
export const pt = (size: number) => Math.max(floor, size);
/** A table of many years may be set down to the table floor of 8.5 pt (Rahul, 22-12-2026), to keep its years in one table; nothing else goes under 10. */
export const TABLE_FLOOR = 8.5;
export function atTableFloor<T>(fn: () => T): T {
  const was = floor;
  floor = TABLE_FLOOR;
  try { return fn(); } finally { floor = was; }
}

/** The width of text in points (also how the Word copy sizes its columns). */
export function textWidth(t: string, font: Font, size: number): number {
  return (units(t, font) * pt(size)) / 1000;
}

/** Lines no wider than `max`: words stay whole unless one alone is wider than the line. */
export function wrap(t: string, font: Font, size: number, max: number): string[] {
  const lines: string[] = [], space = units(' ', font), fits = (u: number) => (u * pt(size)) / 1000 <= max;
  for (const para of t.split('\n')) {
    let line = '', w = 0;
    for (const word of para.split(/ +/)) {
      const ww = units(word, font), next = line ? w + space + ww : ww;
      if (fits(next)) { line = line ? `${line} ${word}` : word; w = next; continue; }
      if (line) lines.push(line);
      line = word; w = ww;
      while (line.length > 1 && !fits(w)) {
        let k = line.length - 1;
        while (k > 1 && textWidth(line.slice(0, k), font, size) > max) k--;
        lines.push(line.slice(0, k));
        line = line.slice(k); w = units(line, font);
      }
    }
    lines.push(line);
  }
  return lines;
}
