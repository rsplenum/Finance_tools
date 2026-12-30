/**
 * What a laid-out page holds, in words and blocks (UX-100, Rahul 26-12-2026): `layout.ts` writes these beside the PDF's
 * drawing operators as it sets each page, so the on-screen report (`Sheets.tsx`) draws the same blocks on the same pages
 * as the PDF, and can never be laid out a second way. The PDF never reads them. Types only: no DOM, no figure.
 */
import type { Block, Cover, Limits, Row, Table, Test } from './doc';
import type { Font } from './face';

/** A run of words drawn in a picture: where its operator stands among the page's, and the words themselves. */
export interface TextMark { at: number; x: number; y: number; t: string; font: Font; size: number; color: string; end: boolean; spacing: number;
  /** On a plan: the paper's own colour round each letter, so it reads over a line. */
  halo?: true;
  /** On a loan's cover: the letters edged in this colour, and what follows, until its `Q`, drawn inside them only. */
  cut?: { color: string; w: number } }
export type Tests = Extract<Block, { kind: 'tests' }>;
type Figure = Extract<Block, { kind: 'figures' }>['items'][number];
/** A picture the PDF draws: its block (drawn again narrower on a phone), and its own operators on this page. */
export interface Art { k: 'art'; block: Block; x: number; w: number; inRow: boolean; ops: string[]; from: number; to: number; marks: TextMark[]; top: number; foot: number; whole: boolean; leaf?: boolean }
export interface TableSlice { k: 'table'; table: Table; g: number[]; rows: { r: Row; wash: boolean; sink?: number }[]; size: number; keyW: number; colW: number[] }
export type Frag =
  | { k: 'chapter'; n: string; words: string; sub?: string; ruled: boolean }
  | { k: 'title'; text: string; sub?: string; lead: boolean }
  | { k: 'heading'; text: string }
  | { k: 'words'; lines: string[]; size: number; muted: boolean }
  | { k: 'list'; items: { lines: string[]; cont: boolean }[]; small: boolean }
  | { k: 'pairs'; pairs: [string, string][] }
  | { k: 'facts'; lines: [string, string][][]; key: number; half: number }
  | { k: 'figures'; per: number; cell: number; items: Figure[] }
  | { k: 'box'; title: string; items: string[]; bullets: boolean }
  /** The line over a table: whose rows go on under it, and its unit. */
  | { k: 'over'; again?: string; unit?: string }
  | TableSlice
  | { k: 'ratios'; b: Tests; key: string }
  | { k: 'tests'; b: Tests; items: Test[]; head: boolean; foot: boolean }
  | { k: 'limits'; l: Limits }
  | { k: 'sign'; said: string; forLine: string; role: string; extra: string[] }
  /** A cover that fills its page: its contents and its particulars at the foot. */
  | { k: 'cover'; c: Cover; entries: string[]; lead: number }
  /** A cover that heads page 1, the paper running on under it. */
  | { k: 'head'; c: Cover; kicker: boolean }
  | { k: 'contents'; title: string; entries: string[]; two: boolean; compact: boolean }
  | Art
  /** A part not worked out yet, as so many faint lines: on the live paper alone (doc.ts `Part.ghost`). */
  | { k: 'ghost'; n: number }
  | { k: 'row'; cols: { w: number; frags: Frag[] }[] };
