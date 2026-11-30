/**
 * What a tool takes from a client, said as the engine finds it (SUBS2): the light line (`brought` in `books.ts`) and, where
 * the books leave a gap, what is left. The DSCR names what is left to type for the client's latest year (the principal
 * repaid always, since no head holds it, and the profit when the books lack a line it needs); the eligibility says when
 * a loss or a gap in the books brings nothing over, and for a firm's partner or a company's director (SUBS2b) which of
 * their own incomes come over, for which year, and which stay behind. It works the profit with the engine (`engine/client.ts`, twice), so it
 * loads apart from the band, once a client is picked. Tested in tests/clients-map.test.ts.
 */
import { HEADS } from '../../../engine/cma';
import { pastLinesOf, profitOf } from '../../../engine/client';
import { PERSON_LABELS, peopleOf, personIncome } from './client';
import { fyOf } from '../../../engine/loan';
import { ROLE, bookYears, brought, headsOf, lowerFirst, type ToolId } from './books';
import type { Client } from './client';

const and = (w: string[]) => (w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}` : w[0]);
/** The heads a year's profit waits for, in the books' own words. */
const lacks = (c: Client, y: number) => {
  const p = profitOf(headsOf(c, y));
  return 'needs' in p ? and(p.needs.map((h) => lowerFirst(HEADS.find((x) => x.id === h)?.label ?? h))) : 'a line that reads as money';
};

export function told(c: Client, tool: ToolId, who?: string): string {
  const said = brought(c, tool, who), y = bookYears(c)[0];
  if (tool === 'eligibility' && ROLE[c.borrower]) return person(c, said, who);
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

/** A partner's or a director's own income: what comes over from their latest year in the card, and what stays behind. */
function person(c: Client, said: string, who?: string): string {
  const p = peopleOf(c).find((x) => x.id === who);
  if (!p) return said;
  const got = personIncome(c, p), name = p.name.trim(), of = ROLE[c.borrower]?.of;
  if (!got) return `Nothing yet: no income from the ${of} is typed for ${name} in the card.`;
  const fy = fyOf(got.year, 4), words = (xs: typeof got.brings) => and(xs.map((x) => lowerFirst(PERSON_LABELS[x.kind])));
  const why = got.left.every((x) => x.amount < 0) ? 'a loss' : got.left.every((x) => x.amount === 0) ? 'nil' : 'a loss or nil';
  if (!got.brings.length) return `Nothing: for ${fy}, ${name}’s ${words(got.left)} ${got.left.length > 1 ? 'are' : 'is'} ${why}, so no income comes over.`;
  const what = words(got.brings);
  return `${what.charAt(0).toUpperCase()}${what.slice(1)} for ${fy}, ${name}’s own${got.left.length ? `; not the ${words(got.left)}, ${why}` : ''}.`;
}
