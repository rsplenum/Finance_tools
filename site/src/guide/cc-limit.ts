/**
 * /cma/cc-limit/ (row B1-2 of docs/SEO-TODO.md, Archetype 2, D-BIZ-80): a cash credit limit from CMA data, by both methods, on
 * fictional case K, Kiran Steel Furniture (site/src/cma/example.ts, worked by hand in tests/cma.test.ts), as the CMA page
 * holds it. The projection year's sales, current assets, current liabilities and net working capital are read from the
 * CMA engine's own result when the site is built; the limits are engine/guide-schemes.ts `ccLimit`, each worked two ways.
 * Nothing here works a figure out: a figure the engine stops giving stops the build. The table under the workbench is
 * case K's year at five sizes, its current assets and liabilities scaled with the sales and its net working capital held,
 * each row worked by the same engine call its tap makes in the workbench (CcLimitBench.tsx).
 */
import { cma, type CmaYear } from '../../../engine/cma';
import { ccLimit, CC_RULES, type CcLimit } from '../../../engine/guide-schemes';
import { inr } from '../../../engine/util';
import { inputOf, startYearOf } from '../cma/model';
import { cmaHref } from '../cma/carry';
import { EXAMPLE_CLIENT } from '../clients/client';
import { caseState } from './cma-excel';
import type { Guide, Row } from './report-guides';

const rs = (n: number) => `₹${inr(n)}`;
const pct = (n: number) => `${n}%`;
/** The sizes the table shows, as multiples of case K's year: a quarter, a half, the case, twice and four times. */
export const CC_SIZES = [0.25, 0.5, 1, 2, 4] as const;

export interface CcCase { fy: string; sales: number; currentAssets: number; otherCl: number; bankWc: number; nwc: number; held: number; y: CmaYear }
/** Case K's projection year, the one the limit is set on, as the CMA engine works it. */
export function ccCase(startYear = startYearOf(new Date())): CcCase {
  const r = cma(inputOf(caseState(startYear)));
  if (!('years' in r)) throw new Error('/cma/cc-limit/: case K no longer works out whole');
  const y = r.years.at(-1)!;
  if (y.kind !== 'projection') throw new Error('/cma/cc-limit/: case K’s last year is not its projection');
  return { fy: y.fy, sales: y.f.sales, currentAssets: y.currentAssets, otherCl: y.currentLiabilities - y.f.bankWc, bankWc: y.f.bankWc, nwc: y.nwc, held: r.existingLimit, y };
}

/** A row of the table: case K's year at `k` times its size, the net working capital held. */
export function ccRow(c: CcCase, k: number): { set: { sales: number; nwc: number; ca: number; ocl: number }; l: CcLimit } {
  const set = { sales: Math.round(c.sales * k), nwc: c.nwc, ca: Math.round(c.currentAssets * k), ocl: Math.round(c.otherCl * k) };
  const l = ccLimit(set.sales, set.nwc, set.ca, set.ocl);
  if (!l) throw new Error(`/cma/cc-limit/: the row at ${k} times case K did not work out`);
  return { set, l };
}

export function ccLimitGuide(): Guide {
  const c = ccCase(), l = ccLimit(c.sales, c.nwc, c.currentAssets, c.otherCl);
  if (!l) throw new Error('/cma/cc-limit/: case K’s limits did not work out by both methods');
  const t = l.turnover, s = l.second, T = CC_RULES.turnover, S = CC_RULES.second, f = c.y.f;
  const name = EXAMPLE_CLIENT.name, rows: Row[] = CC_SIZES.map((k) => {
    const { set, l: x } = ccRow(c, k), off = x.aboveLine;
    return {
      cells: [rs(set.sales), off ? 'Not used' : rs(x.turnover.limit), off ? 'Not used' : x.turnover.short ? rs(x.turnover.short) : 'Nil', rs(x.second.limit), x.second.short ? rs(x.second.short) : 'Nil'],
      snap: { key: String(set.sales), set },
    };
  });
  /** What the limit takes off: the margin, or the net working capital where that is larger. */
  const taken = (x: { margin: number; nwc: number }) => (x.margin >= x.nwc ? `margin ${rs(x.margin)}` : `net working capital ${rs(x.nwc)}`);
  const short = (m: number, x: number, what: string) => (x > 0
    ? `${what}, ${rs(c.nwc)}, falls ${rs(x)} short of the ${rs(m)} margin. The bank still deducts the whole margin, and the owner makes up the shortfall with more capital or a long-term loan.`
    : `${what}, ${rs(c.nwc)}, covers the ${rs(m)} margin, so the bank deducts the net working capital instead.`);
  return {
    slug: 'cc-limit', hub: 'cma',
    question: 'CMA data for a cash credit limit, by the turnover and second methods',
    title: 'CMA data format for CC limit: the turnover and second methods worked',
    description: 'A cash credit limit from CMA data, worked on a steel furniture maker: 25% of sales less the 5% margin, the gap less 25% of current assets, and each margin shortfall.',
    lead: `A cash credit pays for stock and for what customers owe, less a part the owner must bring. ${name} expects ${rs(c.sales)} of sales in ${c.fy}, so it needs ${rs(t.need)} of working capital. By the turnover method the bank lends ${rs(t.limit)}; by the second method, ${rs(s.limit)}.${t.short > 0 ? ` Its net working capital falls ${rs(t.short)} short of the ${pct(T.marginPct)} margin.` : ''}`,
    notes: [`The turnover method’s ${pct(T.needPct)} and ${pct(T.marginPct)} are the Nayak Committee’s, adopted by RBI in 2001; the second method’s ${pct(S.marginPct)} is the Tandon Committee’s. Both are illustrative until checked against RBI’s own text.`],
    who: { name, line: `A sample steel furniture manufacturer, its year ${c.fy} as its CMA data projects it.` },
    facts: [
      { label: `Sales, ${c.fy}`, value: rs(c.sales) },
      { label: 'Current assets', value: rs(c.currentAssets) },
      { label: 'Current liabilities other than bank borrowing', value: rs(c.otherCl) },
      { label: 'Bank borrowing for working capital', value: rs(c.bankWc) },
      { label: 'Net working capital', value: rs(c.nwc) },
      { label: 'Cash credit held now', value: rs(c.held) },
    ],
    answer: [
      { label: 'By the turnover method', value: rs(t.limit) },
      { label: 'By the second method', value: rs(s.limit) },
      { label: 'Working capital needed', value: rs(t.need) },
      { label: `Short of the ${pct(T.marginPct)} margin`, value: rs(t.short) },
      { label: `Short of the ${pct(S.marginPct)} margin`, value: rs(s.short) },
    ],
    blocks: [
      { head: 'The turnover method', equations: [
        { name: 'Working capital needed', op: '×', terms: [pct(T.needPct), `sales ${rs(c.sales)}`], result: rs(t.need) },
        { name: 'Margin from the business', op: '×', terms: [pct(T.marginPct), `sales ${rs(c.sales)}`], result: rs(t.margin) },
        { name: 'Limit', op: '−', terms: [`need ${rs(t.need)}`, taken(t)], result: rs(t.limit) },
        ...(t.short > 0 ? [{ name: 'Margin short', op: '−' as const, terms: [`margin ${rs(t.margin)}`, `net working capital ${rs(c.nwc)}`], result: rs(t.short) }] : []),
      ], text: [short(t.margin, t.short, 'The net working capital in the books')] },
      { head: 'The second method', equations: [
        { name: 'Current assets', op: '+', terms: [`stock ${rs(f.stock)}`, `debtors ${rs(f.debtors)}`, `cash ${rs(f.cash)}`, `other ${rs(f.otherCa)}`], result: rs(c.currentAssets) },
        { name: 'Other current liabilities', op: '+', terms: [`creditors ${rs(f.creditors)}`, `other ${rs(f.otherCl)}`, `term loan due in 12 months ${rs(f.tlDue12)}`], result: rs(c.otherCl) },
        { name: 'Working capital gap', op: '−', terms: [rs(c.currentAssets), rs(c.otherCl)], result: rs(s.gap) },
        { name: 'Margin from the business', op: '×', terms: [pct(S.marginPct), `current assets ${rs(c.currentAssets)}`], result: rs(s.margin) },
        { name: 'Limit', op: '−', terms: [`gap ${rs(s.gap)}`, taken(s)], result: rs(s.limit) },
        ...(s.short > 0 ? [{ name: 'Margin short', op: '−' as const, terms: [`margin ${rs(s.margin)}`, `net working capital ${rs(c.nwc)}`], result: rs(s.short) }] : []),
      ], text: [`Suppliers, other dues and the term loan’s next 12 months already fund ${rs(c.otherCl)} of the current assets. Of the gap left, the owner funds ${pct(S.marginPct)} of the current assets from long-term funds and the bank lends the rest. ${short(s.margin, s.short, 'The same net working capital')}`] },
      { head: 'Which method the bank uses', text: [
        `The turnover method applies while the working capital needed, ${pct(T.needPct)} of sales, is ${rs(T.maxLimit)} or less. ${name} needs ${rs(t.need)}, ${l.aboveLine ? `more than ${rs(T.maxLimit)}, so lenders use the second method` : `within ${rs(T.maxLimit)}`}. Above ${rs(T.maxLimit)}, lenders work the limit by the second method; below it, lenders differ on whether they check the second method too, so the two are shown side by side.`,
        `${name} holds a cash credit of ${rs(c.held)} now. The turnover method supports ${rs(t.limit)} and the second method ${rs(s.limit)}.`,
      ] },
      { head: 'Where each figure sits in the CMA data', table: { caption: `${name}, ${c.fy}: Forms II, IV and V`, head: ['Figure', 'Form', `${name}, ${c.fy}`], rows: [
        { cells: ['Sales', 'Form II, the operating statement', rs(c.sales)] },
        { cells: ['Current assets', 'Form IV, current assets and liabilities', rs(c.currentAssets)] },
        { cells: ['Current liabilities other than bank borrowing', 'Form IV', rs(c.otherCl)] },
        { cells: ['Net working capital', 'Form IV, current assets less all current liabilities', rs(c.nwc)] },
        { cells: ['Limit by the turnover method', 'Form V', rs(t.limit)] },
      ] }, text: ['The CMA page fills Form V by the turnover method. The second method uses the same Form IV figures, worked above.'] },
    ],
    calc: { kind: 'cclimit', sales: c.sales, nwc: c.nwc, currentAssets: c.currentAssets, otherCl: c.otherCl },
    bench: { head: 'The limit as the business grows', on: String(c.sales), text: `${name}’s ${c.fy} at five sizes: the current assets and liabilities grow with the sales, and the net working capital stays at ${rs(c.nwc)}. Tap a row to try it above.`, table: {
      caption: 'Cash credit limit at five sizes of sales', head: ['Sales', 'Turnover method', `${pct(T.marginPct)} margin short`, 'Second method', `${pct(S.marginPct)} margin short`], rows,
    } },
    source: `${name} is the CMA page’s own example case, ${c.fy} its projection year. The turnover method: the Nayak Committee, adopted by RBI’s circular of 2 March 2001; the second method: the Tandon Committee, noted ${S.date.split('-').reverse().join('-')}; both marked illustrative until RBI’s text is read. Each figure is the engine’s, worked again by hand in the site’s tests.`,
    own: { text: `Your own books in place of ${name}’s: the CMA data works the limit from three audited years, this year’s estimate and next year’s projection, with Forms I to VI for the bank.`, href: cmaHref(), cta: 'Open the CMA data' },
  };
}
