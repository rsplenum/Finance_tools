/**
 * The trade packs (LIB2): how units of each kind usually work, for the report's descriptive chapters.
 * Each pack is a dated file in engine/data/report/trades/ (rule 13), its words drafted at build time and fixed by hand
 * (D-DOC-25), every paper tied to the rule it rests on. A pack's words are general to the trade, never the borrower's
 * fact: the report says so beside them. No digit in a pack's words: a figure is always the engine's (rule 12).
 */
import SNACKS from './data/report/trades/roasted-snacks.json';
import BOXES from './data/report/trades/corrugated-boxes.json';
import GARMENTS from './data/report/trades/garments.json';
import LAUNDRY from './data/report/trades/laundry.json';

/** A phrase: words, or variants of which the first whose conditions hold is used (as the library's). */
export type PackPhrase = string | { when?: string | string[]; text: string }[];
export interface PackSource { id: string; what: string; where: string; date: string; checked: boolean; quote?: string }
export interface PackPaper { what: string; why: string; source: string }
export interface PackRisk { id: string; risk: string; sign: string; words: string[] }
export interface TradePack {
  id: string; title: string; group: string; kind: 'make' | 'do'; date: string; reviewBy: string; sure: string; status: string;
  sources: PackSource[];
  process: [string, string][];
  parts: { trade: PackPhrase; usual: PackPhrase; buyers: PackPhrase; terms: PackPhrase };
  papers: PackPaper[];
  risks: PackRisk[];
}

export const TRADES: Record<string, TradePack> = Object.fromEntries(
  ([SNACKS, BOXES, GARMENTS, LAUNDRY] as unknown as TradePack[]).map((p) => [p.id, p]),
);

/** Every phrase of a pack, each variant once, for the checks. */
export function packWords(p: TradePack): string[] {
  const of = (ph: PackPhrase) => (typeof ph === 'string' ? [ph] : ph.map((v) => v.text));
  return [
    ...Object.values(p.parts).flatMap(of), ...p.process.flat(),
    ...p.papers.flatMap((x) => [x.what, x.why]), ...p.risks.flatMap((r) => [r.risk, r.sign]),
  ];
}
