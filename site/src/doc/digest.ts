/**
 * What a paper said, in short (SUBS3): its facts as printed (label and value) and its key figures (the strip, the tests
 * against benchmarks, the largest loans), each with the engine's number where the paper carries it. Kept with each version
 * at download, so comparing two versions shows what each paper told the lender, even after a rule or a word changes.
 * Nothing is worked out here (CLAUDE.md 12): a figure's number is the engine's own (`n`, a limit's value), or its printed
 * text read back when it is one plain number; anything else is shown as words, with no bar. A fact that is an ID number
 * (a GSTIN, PAN, Udyam or Aadhaar, by its label or its shape) is never kept (CLAUDE.md 19); the tables and the text are
 * not read, so two digests alike say the facts and key figures are the same, not the whole paper.
 */
import type { Block, Doc } from './doc';

export interface DigestFigure { label: string; text: string; n?: number }
export interface Digest { facts: [string, string][]; figures: DigestFigure[] }

/** A printed figure read back as its number: "1.47", "18,00,000", "Rs. 18,00,000", "₹ 4,50,000", "12.5%" or "-3,20,000". */
export function numberIn(text: string): number | undefined {
  const t = text.trim().replace(/^(?:rs\.?|₹)\s*/i, '').replace(/%$/, '');
  if (!/^-?\d{1,3}(?:,\d{2,3})*(?:\.\d+)?$|^-?\d+(?:\.\d+)?$/.test(t)) return undefined;
  const n = Number(t.replace(/,/g, ''));
  return Number.isFinite(n) ? n : undefined;
}

/** An ID number's label, or its shape: a PAN, a GSTIN, an Udyam number or twelve digits (as `report/read.ts`'s, kept small here). */
const ID_LABEL = /\b(?:gstin|pan|udyam|aadhaa?r)\b/i;
const ID_SHAPE = /\b[A-Z]{5}\d{4}[A-Z]\b|\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b|\bUDYAM-[A-Z]{2}-\d{2}-\d{7}\b|\b\d{4}\s?\d{4}\s?\d{4}\b/i;

export function digestOf(d: Doc): Digest {
  const facts = new Map<string, string>(), figures = new Map<string, DigestFigure>();
  const fact = (k: string, v: string) => { if (k && !facts.has(k) && !ID_LABEL.test(k) && !ID_SHAPE.test(v)) facts.set(k, v); };
  const figure = (f: DigestFigure) => { if (f.label && !figures.has(f.label)) figures.set(f.label, f); };
  const read = (b: Block) => {
    if (b.kind === 'cover') b.facts.forEach(([k, v]) => fact(k, v));
    else if (b.kind === 'pairs') b.pairs.forEach(([k, v]) => fact(k, v));
    else if (b.kind === 'facts') b.lines.flat().forEach(([k, v]) => fact(k, v));
    else if (b.kind === 'figures') b.items.forEach((f) => figure({ label: f.label, text: f.value, n: numberIn(f.value) }));
    else if (b.kind === 'tests') b.items.forEach((t) => figure({ label: t.sub ? `${t.label}, ${t.sub}` : t.label, text: t.value, n: t.n }));
    else if (b.kind === 'limits') b.limits.rows.forEach((r) => figure({ label: r.label, text: r.text, n: r.value }));
  };
  for (const p of d.parts) p.blocks.forEach(read);
  return { facts: [...facts], figures: [...figures.values()] };
}

export interface Change { label: string; was?: string; now?: string }
export interface FigureChange { label: string; was?: DigestFigure; now?: DigestFigure }
/** Two versions side by side: the facts that differ (added, gone or changed) and every key figure either paper printed. */
export function compareDigests(a: Digest, b: Digest): { facts: Change[]; figures: FigureChange[]; same: boolean } {
  const fa = new Map(a.facts), fb = new Map(b.facts);
  const facts = [...new Set([...fa.keys(), ...fb.keys()])].filter((k) => fa.get(k) !== fb.get(k)).map((label) => ({ label, was: fa.get(label), now: fb.get(label) }));
  const ga = new Map(a.figures.map((f) => [f.label, f])), gb = new Map(b.figures.map((f) => [f.label, f]));
  const figures = [...new Set([...ga.keys(), ...gb.keys()])].map((label) => ({ label, was: ga.get(label), now: gb.get(label) }));
  return { facts, figures, same: !facts.length && figures.every((f) => f.was?.text === f.now?.text) };
}
