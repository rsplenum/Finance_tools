/** Look-free plumbing: rupees in Indian grouping, a DSCR to the right number of decimals, months and periods in words.
 * None of these works out a figure; each only writes one the engine gave. */
import { inr, rs } from '../../../../../engine/util';
import { parseAmount } from '../../../../../engine/parse';
import { NEAR_PCT } from '../../../../../engine/ratio-set';

export { inr, rs };

/** A DSCR to two decimals, or four where two would print it on the other side of the benchmark or its near edge
 * (1.2496 never prints 1.25): the rule of the DSCR page, kept as a rule, not a look. */
export function ratioText(x: number, benchmark?: number): string {
  const two = x.toFixed(2), sided = (edge: number) => x < edge !== Number(two) < edge;
  return benchmark !== undefined && Number.isFinite(benchmark) && (sided(benchmark) || sided(benchmark * (1 - NEAR_PCT / 100))) ? x.toFixed(4) : two;
}
export const benchText = (t: number) => t.toFixed(2);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** '2027-01' as January 2027. */
export const monthText = (ym: string) => { const [y, m] = ym.split('-').map(Number); return MONTHS[m - 1] ? `${MONTHS[m - 1]} ${y}` : ym; };
/** A count of months as years and months: 60 → "5 years", 33 → "2 years 9 months". */
export function periodText(months: number): string {
  const y = Math.floor(months / 12), m = months % 12;
  const ys = y ? `${y} year${y === 1 ? '' : 's'}` : '', ms = m ? `${m} month${m === 1 ? '' : 's'}` : '';
  return [ys, ms].filter(Boolean).join(' ') || '0 months';
}
/** A date typed as 1990-03-01 read back as 1 March 1990. */
export const dateText = (d: string) => { const [y, m, day] = d.split('-').map(Number); return MONTHS[m - 1] ? `${day} ${MONTHS[m - 1]} ${y}` : d; };

/** What the borrower typed, read as a number: Indian grouping, lakh and crore words allowed. */
export const amountOf = (s: string): number | undefined => {
  const t = s.trim();
  if (!t) return undefined;
  const n = parseAmount(t.replace(/₹/g, ''), true);
  return n !== undefined && Number.isFinite(n) ? n : undefined;
};
export const numberOf = (s: string): number | undefined => {
  const t = s.trim().replace(/%$/, '');
  if (!t || !/^-?\d*\.?\d+$/.test(t)) return undefined;
  return Number(t);
};
/** Typed digits shown back in Indian grouping as the borrower types (1500000 → 15,00,000), the text otherwise kept. */
export const groupTyped = (s: string) => (/^\d{4,}$/.test(s.replace(/,/g, '')) ? inr(Number(s.replace(/,/g, ''))) : s);
/** A stand-in's reason as a borrower reads it: the engine data's own words, less its references to files and decisions
 * and to options this page does not offer. */
export const plainWhy = (s: string) => s
  .split(/(?<=\.)\s+/).filter((x) => !/Professional mode|More options/.test(x)).join(' ')
  .replace(/\s*\([^()]*(?:docs\/|\.json|\.md|D-[A-Z]+-\d+)[^()]*\)/g, '')
  .replace(/,?\s*unless you enter it under More options[^.;]*/g, '')
  .replace(/[:;]\s*type a rate if either applies/g, '').replace(/;?\s*type the figure you expect to need/g, '')
  .replace(/\s+([.,;])/g, '$1').replace(/\s+/g, ' ').trim();
