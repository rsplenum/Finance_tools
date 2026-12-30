/** The issued eligibility paper's own sentences on the made-up cases (ELIG-PAPER6): each line of text, note, list item
 * and worded cell of its six sections, finished with its figures. Their reader is a credit officer (Voice 2). */
import type { EligInput } from '../../engine/eligibility';
import { runElig } from '../../engine/elig-seat';
import { eligibilityDoc } from '../../site/src/eligibility/document';
import type { Block } from '../../site/src/doc/doc';
import { NOTE_CASES } from './notes';

const SENTENCE = /\S+ \S+ \S+ \S+ \S+/;
export function paperSaid(i: EligInput): string[] {
  const doc = eligibilityDoc(i, runElig(i), '2026-12-30'), out: string[] = [];
  let at = '';
  const add = (s: string | undefined) => { if (s && SENTENCE.test(s)) out.push(`[${at}] ${s}`); };
  const read = (b: Block): void => {
    if (b.kind === 'heading') at = `${at.split(':')[0]}: ${b.text.replace(/₹[\d,]+/g, '#')}`;
    else if (b.kind === 'text') add(b.text);
    else if (b.kind === 'list' || b.kind === 'box') b.items.forEach(add);
    else if (b.kind === 'pairs') b.pairs.forEach(([k, v]) => { add(v); add(k); });
    else if (b.kind === 'table') for (const r of b.table.rows) { for (const c of r.cells) add(c.text); add(typeof r.note === 'string' ? r.note : undefined); }
    else if ('plain' in b && Array.isArray(b.plain)) b.plain.forEach(read);
  };
  for (const p of doc?.parts ?? []) if (p.section) { at = p.section; p.blocks.forEach(read); }
  return [...new Set(out)];
}
export const paperCases = () => Object.fromEntries(Object.entries(NOTE_CASES).map(([k, i]) => [k, paperSaid(i)]));
