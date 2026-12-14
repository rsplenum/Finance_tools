/**
 * The firm's look on every paper (SUBS6, feature 9 of docs/rows/SUBS1.md): its name, one address line, its colour and its
 * logo, typed once on the client book and kept on the device (`clients/store.ts`), then drawn at the top of every page of
 * the PDF (pdf.ts), in the Word copy's header (docx.ts) and in the Excel copy's printed header (xlsx.ts). "Made with
 * Arthaganit" stays in the footer on free papers; Pro and Enterprise drop it with SUBS8's plan (D-BIZ-40).
 * Pure: no DOM; the logo is made a JPEG on the page (`clients/Firm.tsx`), so all three writers embed it as it is.
 *
 * What a firm types is refused where it breaks a line that does not bend: "architect" anywhere, even in its own name
 * (CLAUDE.md 21, the Architects Act 1972, s. 37), and any PAN, GSTIN, Udyam or Aadhaar number (CLAUDE.md 19, `ids.ts`);
 * letters the PDF's face cannot print, and a colour too light to read on white (WCAG 2.2 AA, 4.5 to 1), are asked again.
 */
import { idIn } from '../ids';
import { FLOOR, printable, textWidth } from './face';
import { WIDTH } from './layout';
import type { Doc } from './doc';
import { SITE_NAME } from '../site';

/** The logo as a JPEG, in base64, and its size in pixels. */
export interface Logo { jpeg: string; w: number; h: number }
export interface Firm { name: string; address: string; colour: string; logo?: Logo }

export const blankFirm = (): Firm => ({ name: '', address: '', colour: '#1c335c' });

// The band at the top of a page, in points (pdf.ts draws it; the page's preview, `Firm.tsx`, follows it).
/** The logo's box: as tall as the name and the address line together, and never wider than three times that. */
export const LOGO_H = 26, LOGO_W = 78, LOGO_GAP = 8;
export const NAME_SIZE = 10.5, ADDRESS_SIZE = 7.5;
/** The room left beside the name for the paper's mark ("Provisional"), and beside the address for the paper's own header. */
export const NAME_W = WIDTH - LOGO_W - LOGO_GAP - 70, ADDRESS_W = 300;

/**
 * The name's size on a paper, in points: its own, or smaller where the paper's mark ("Preview · Worked example: fictional")
 * leaves less room beside it than the form allows a name, so the two never run into each other. `room` below 1 keeps a
 * margin where another program sets the type (the Word copy).
 */
export function nameSize(f: Firm, mark?: string, room = 1): number {
  const beside = mark && markBeside(f, mark, room) ? mark : undefined;
  const used = (f.logo ? logoBox(f.logo).w + LOGO_GAP : 0) + (beside ? textWidth(beside, 'B', 8) + 12 : 0);
  const w = textWidth(f.name.trim(), 'B', NAME_SIZE);
  return w ? Math.max(FLOOR, Math.min(NAME_SIZE, (NAME_SIZE * (WIDTH - used) * room) / w)) : NAME_SIZE;
}
/** Whether the mark stands beside the name: never under 10 pt (INK1), a name too long for both puts the mark on the address line. */
export function markBeside(f: Firm, mark: string, room = 1): boolean {
  const used = (f.logo ? logoBox(f.logo).w + LOGO_GAP : 0) + textWidth(mark, 'B', 8) + 12;
  return textWidth(f.name.trim(), 'B', FLOOR) <= (WIDTH - used) * room;
}
/** The logo's size on the paper, in points: its own shape, inside the box. */
export function logoBox(l: Logo): { w: number; h: number } {
  const k = Math.min(LOGO_H / l.h, LOGO_W / l.w);
  return { w: l.w * k, h: l.h * k };
}

/** A colour as its three parts, 0 to 1; none for anything but #rrggbb. */
export function rgbOf(colour: string): [number, number, number] | undefined {
  const m = /^#?([0-9a-f]{6})$/i.exec(colour.trim());
  if (!m) return undefined;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => x / 255) as [number, number, number];
}
/** How far a colour stands out from white paper (WCAG 2.2's contrast ratio). */
export function contrastOnWhite(colour: string): number {
  const c = rgbOf(colour);
  if (!c) return 0;
  const lin = c.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return 1.05 / (lum + 0.05);
}
/** The colour as six hex digits, no #, for the Word and Excel copies. */
export const hexOf = (colour: string) => colour.trim().replace(/^#/, '').toUpperCase();

export type FirmField = 'name' | 'address' | 'colour';
/** What is wrong with each part of a firm's look, in a few words for under its box; none when it can go on a paper. */
export function firmProblems(f: Firm): Partial<Record<FirmField, string>> {
  const out: Partial<Record<FirmField, string>> = {};
  const words = (k: 'name' | 'address', t: string, font: 'R' | 'B', size: number, room: number) => {
    const v = t.trim();
    if (k === 'name' && !v) return void (out.name = 'Type the firm’s name.');
    if (/architect/i.test(v)) return void (out[k] = 'This site cannot print the word “architect” on a document (the Architects Act, 1972). Leave it out.');
    if (idIn(v)) return void (out[k] = 'No PAN, GSTIN, Udyam or Aadhaar number here: our documents never print one.');
    if (!printable(v)) return void (out[k] = 'Type it in English letters: the PDF prints Latin letters only.');
    if (textWidth(v, font, size) > room) out[k] = 'Too long for one line at the top of the page: shorten it.';
  };
  words('name', f.name, 'B', NAME_SIZE, NAME_W);
  words('address', f.address, 'R', ADDRESS_SIZE, ADDRESS_W);
  if (!rgbOf(f.colour)) out.colour = 'Pick a colour.';
  else if (contrastOnWhite(f.colour) < 4.5) out.colour = 'Too light to read on a white page: pick a darker one.';
  return out;
}
/** A firm's look ready for a paper: its name set, and nothing in it refused. */
export const firmReady = (f: Firm | undefined): f is Firm => !!f && Object.keys(firmProblems(f)).length === 0;

/** The logo's bytes. */
export function logoBytes(l: Logo): Uint8Array<ArrayBuffer> {
  const s = atob(l.jpeg), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/**
 * A paper made under a Pro or Enterprise plan (SUBS8, D-BIZ-40): its footer without "Made with Arthaganit", in all three
 * files (they share `footer`); the date and how its figures were worked stay. A paper whose footer does not say it is as it was.
 */
export function unmarked(d: Doc): Doc {
  const made = `Made with ${SITE_NAME} on `;
  return d.footer.startsWith(made) ? { ...d, footer: `Made on ${d.footer.slice(made.length)}` } : d;
}
