/**
 * Where an unbalanced year's gap may be (CMA4, D-UX-46), in words: the engine's slips (engine/cma-gap.ts), most likely
 * first, each naming the box to look at; or, when no one figure explains it, the whole gap and half of it to look for on
 * the audited balance sheet. Nothing here changes a figure: the year stays as typed until the borrower changes one.
 */
import { gapOf, type Slip } from '../../../engine/cma-gap';
import { HEADS, type HeadId, type YearId } from '../../../engine/cma';
import { inr } from '../../../engine/util';
import { inputOf, type CmaState } from './model';

export interface GapItem { text: string; head: HeadId }
/** A line of the hints: its words, and the box it points to (or, for two digits swapped, a box for each figure). */
export interface GapLine { text: string; head?: HeadId; items?: GapItem[] }
export interface GapView { title: string; lines: GapLine[]; sides: string; diff: number }

const rs = (n: number) => `₹${inr(Math.abs(n), Number.isInteger(n) ? 0 : 2)}`;
const LABEL = Object.fromEntries(HEADS.map((h) => [h.id, h.label])) as Record<HeadId, string>;
const ASSET = new Set(HEADS.slice(HEADS.findIndex((h) => h.id === 'netBlock')).map((h) => h.id));
const UNIT: Record<number, string> = { 1: 'a zero left off', 2: 'two zeros left off', 3: 'typed in thousands', 5: 'typed in lakh', 7: 'typed in crore' };
const zeros = (p: number) => `${['', 'a zero', 'two zeros', 'three zeros', 'four zeros', 'five zeros', 'six zeros', 'seven zeros'][p]} too many`;

/** `plain`: the Simple view's words for the two sides (what it has, what it owes and owns), else the assets and liabilities. */
function lineOf(x: Slip, plain: boolean): GapLine {
  const h = x.head as HeadId, name = h && LABEL[h], loss = x.amount < 0;
  const has = plain ? 'what it has' : 'the assets', owes = plain ? 'what it owes and owns' : 'the liabilities';
  switch (x.kind) {
    case 'rounding': return { text: `It may be rounding: the figures are to the nearest ${rs(x.amount)}, and rounding them can leave a gap this small. Typed to the rupee, from the audited statements, they will match.` };
    case 'dueTwice': return { head: h, text: `The ${rs(x.amount)} of term loans due within 12 months may be in ${name} too: it belongs only inside the term loans.` };
    case 'dueLeftOut': return { head: h, text: `${name} may be typed without the ${rs(x.amount)} due within 12 months: type them whole, with that part inside.` };
    case 'profitLeftOut': return { head: h, text: loss ? `${name} may not yet take off this year’s loss, ${rs(x.amount)}.` : `${name} may not yet hold this year’s profit kept, ${rs(x.amount)} (the net profit less drawings).` };
    case 'profitTwice': return { head: h, text: loss ? `${name} may take off this year’s loss, ${rs(x.amount)}, twice.` : `${name} may hold this year’s profit kept, ${rs(x.amount)}, twice.` };
    case 'side': return { head: h, text: h === 'cash' ? `${name}, ${rs(x.amount)}, may be an overdraft: that is bank borrowing, on the other side.`
      : `${name}, ${rs(x.amount)}, may belong with ${ASSET.has(h) ? owes : has}, on the other side.` };
    case 'twice': return { head: h, text: `${name}, ${rs(x.amount)}, may be counted twice: also inside another figure of ${ASSET.has(h) ? has : owes}.` };
    case 'unit': return { head: h, text: `${name}, typed ${rs(x.typed as number)}, may be ${rs(x.would as number)}: ${(x.power as number) > 0 ? UNIT[x.power as number] : zeros(-(x.power as number))}.` };
    case 'swap': return { head: h, text: `${name}: ${rs(x.typed as number)} may be ${rs(x.would as number)}` };
  }
}

/** The hints for one year of the page, or undefined while it balances or a box of its balance sheet is still empty. */
export function gapView(s: CmaState, y: YearId, plain = false): GapView | undefined {
  const g = gapOf(inputOf(s).figures[y] ?? {});
  if (!g) return undefined;
  // In the engine's order, the swaps as one line of boxes, rounding last.
  const lines = g.slips.filter((x) => x.kind !== 'swap' && x.kind !== 'rounding').map((x) => lineOf(x, plain));
  const swaps = g.slips.filter((x) => x.kind === 'swap');
  if (swaps.length) lines.push({ text: swaps.length === 1 ? 'Two digits may be swapped:' : 'Two digits may be swapped in one of these:',
    items: swaps.map((x) => ({ text: lineOf(x, plain).text, head: x.head as HeadId })) });
  for (const x of g.slips) if (x.kind === 'rounding') lines.push(lineOf(x, plain));
  const found = lines.length > 0;
  if (!found) {
    lines.push({ text: `Look on the audited balance sheet for ${rs(g.whole)}: a figure left out or counted twice. Or for ${rs(g.half)}: one on the wrong side.` });
    if (g.nine) lines.push({ text: 'The gap divides by 9, as two digits swapped would leave: check each figure’s digits.' });
  }
  const [has, owes] = plain ? ['What it has', 'what it owes and owns'] : ['The assets', 'the liabilities'];
  return {
    diff: g.diff, lines,
    title: found ? `Where the ${rs(g.diff)} may be` : `No one figure explains the ${rs(g.diff)}`,
    sides: `${has} add${plain ? 's' : ''} to ${rs(g.assets)}, ${owes} to ${rs(g.liabilities)}: the audited totals show which side is off. Nothing here is changed for you.`,
  };
}
