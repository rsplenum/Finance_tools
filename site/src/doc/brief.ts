import type { Block, Doc } from './doc';
/**
 * No assumptions on a paper, and how it is worked out in brief: its equations only (Rahul, 14-12-2026, D-DOC-36; PAPER2's
 * `brief` in design/papers/render.ts, carried into the builders by PAPER3). The assumptions stay on the page. Every
 * builder returns its paper through this, so the PDF, the Word copy, the Excel copy and the page's paper read alike.
 */
const ASSUMED = /^(Assumed until changed|Taken as given|What is assumed|How the years ahead were built|The years ahead, carried)/;
/** A method's heading: the page's ("How the loan is worked out") or the issued statement's ("Basis of DSCR computation", UX-77.4a). */
const HOW = /^How .*work|^Basis of .*computation$/;
/** Of a long method, the equations a lender checks; the rest is their own trade. */
const KEEP = /^(DSCR|Average DSCR|Break-even|Margin for working capital|Promoters|Current ratio|Total outside liabilities)/;
const EQUATION = / = |÷/;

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
      if (how && b.kind === 'list') { const items = b.items.filter((i) => EQUATION.test(i)); if (items.length) out.push({ ...b, items }); continue; }
      // Its words go but the equations, and the line that carries the basis of the return (voice.ts cuts its first sentence on paper).
      if (how && b.kind === 'text' && (!EQUATION.test(b.text) || /^Source:/.test(b.text)) && !/worked out twice/.test(b.text)) continue;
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
/** A builder whose paper goes out brief. */
export const briefed = <A extends unknown[]>(f: (...a: A) => Doc | undefined) => (...a: A): Doc | undefined => { const d = f(...a); return d && brief(d); };
