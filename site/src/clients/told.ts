/**
 * What a tool takes from a client, said as the engine finds it (SUBS2): the light line (`brought` in `books.ts`) and, where
 * the books leave a gap, what is left. The DSCR names what is left to type for the client's latest year (the principal
 * repaid always, since no head holds it, and the profit when the books lack a line it needs); the eligibility says when
 * a loss or a gap in the books brings nothing over. It works the profit with the engine (`engine/client.ts`, twice), so it
 * loads apart from the band, once a client is picked. Tested in tests/clients-map.test.ts.
 */
import { HEADS } from '../../../engine/cma';
import { pastLinesOf, profitOf } from '../../../engine/client';
import { fyOf } from '../../../engine/loan';
import { bookYears, brought, headsOf, type ToolId } from './books';
import type { Client } from './client';

const and = (w: string[]) => (w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}` : w[0]);
/** The heads a year's profit waits for, in the books' own words. */
const lacks = (c: Client, y: number) => {
  const p = profitOf(headsOf(c, y));
  return 'needs' in p ? and(p.needs.map((h) => (HEADS.find((x) => x.id === h)?.label ?? h).toLowerCase())) : 'a line that reads as money';
};

export function told(c: Client, tool: ToolId): string {
  const said = brought(c, tool), y = bookYears(c)[0];
  if (y === undefined) return said;
  const l = pastLinesOf(headsOf(c, y)), fy = fyOf(y, 4);
  if (tool === 'eligibility' && c.borrower === 'proprietor') {
    if (l.pbt === undefined) return `Nothing yet: the profit for ${fy} needs its ${lacks(c, y)} in the card.`;
    if (l.pbt <= 0) return `Nothing: ${fy} shows ${l.pbt < 0 ? 'a loss' : 'no profit'} before tax, so there is no business income to bring over.`;
    return said;
  }
  if (tool === 'dscr') return `${said} Left to type for ${fy}: ${l.pbt === undefined ? `the profit before tax (the card lacks its ${lacks(c, y)}) and ` : ''}the term-loan principal repaid.`;
  return said;
}
