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
import { caseState } from './cma-excel';
import type { Guide, Row } from './report-guides';
import { RBI_WC } from './rbi';
import { sentence, turnoverWalk } from './walk';
import { WORKED } from './source-words';

const rs = (n: number) => `₹${inr(n)}`;
const pct = (n: number) => `${n}%`;
/** The sizes the table shows, as multiples of case K's year: a quarter, a half, the case, twice and five times, the last above the turnover method's ceiling. */
export const CC_SIZES = [0.25, 0.5, 1, 2, 5] as const;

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
  const name = 'a steel furniture manufacturer', rows: Row[] = CC_SIZES.map((k) => {
    const { set, l: x } = ccRow(c, k), off = x.aboveLine;
    return {
      cells: [rs(set.sales), off ? 'Not used' : rs(x.turnover.limit), off ? 'Not used' : x.turnover.short ? rs(x.turnover.short) : 'Nil', rs(x.second.limit), x.second.short ? rs(x.second.short) : 'Nil'],
      snap: { key: String(set.sales), set },
    };
  });
  /** What the limit takes off: the margin, or the net working capital where that is larger. */
  const taken = (x: { margin: number; nwc: number }) => (x.margin >= x.nwc ? `margin ${rs(x.margin)}` : `net working capital ${rs(x.nwc)}`);
  return {
    slug: 'cc-limit', hub: 'cma',
    question: 'CMA data for a cash credit limit, by the turnover and second methods',
    title: 'CMA data format for CC limit: the turnover and second methods worked',
    description: 'A cash credit limit from CMA data, worked on a steel furniture maker: 25% of sales less the 5% margin, the gap less 25% of current assets, and each margin shortfall.',
    lead: `A business pays for stock before it sells and waits to be paid after, so money stays tied up. RBI’s turnover method puts that need at ${pct(T.needPct)} of a year’s sales: the owner brings ${pct(T.marginPct)}, the bank lends ${pct(T.needPct - T.marginPct)}. The second method asks the owner’s long-term funds to cover ${pct(S.marginPct)} of current assets. Where those funds fall short, it gives a smaller limit, so the bank may lend less than ${pct(T.needPct - T.marginPct)} of sales.`,
    notes: [],
    who: { name, line: `Its sales and balance sheet for ${c.fy}, as its CMA data projects them.` },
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
      { head: 'The turnover method', steps: turnoverWalk({
        sales: c.sales, need: t.need, margin: t.margin, nwc: c.nwc, limit: t.limit, short: t.short,
        nwcEq: { name: 'Net working capital', op: '−', terms: [`current assets ${rs(c.currentAssets)}`, `other current liabilities ${rs(c.otherCl)}`, `bank borrowing ${rs(c.bankWc)}`], result: rs(c.nwc) },
      }) },
      { head: 'The second method', steps: [
        { say: 'The second method starts from the balance sheet instead of sales. First add up what the business will turn into cash within a year: its current assets.',
          eq: { name: 'Current assets', op: '+', terms: [`stock ${rs(f.stock)}`, `debtors ${rs(f.debtors)}`, `cash ${rs(f.cash)}`, `other ${rs(f.otherCa)}`], result: rs(c.currentAssets) } },
        { say: 'Part of these is already funded by suppliers not yet paid, other current liabilities apart from bank borrowing, and the term-loan instalments due within the year.',
          eq: { name: 'Other current liabilities (non-bank)', op: '+', terms: [`creditors ${rs(f.creditors)}`, `other ${rs(f.otherCl)}`, `12-month term loan ${rs(f.tlDue12)}`], result: rs(c.otherCl) } },
        { say: 'What is left, no one pays for yet. This is the working capital gap.',
          eq: { name: 'Working capital gap', op: '−', terms: [`current assets ${rs(c.currentAssets)}`, `other current liabilities ${rs(c.otherCl)}`], result: rs(s.gap) } },
        { say: `Banks ask the owner to pay for a quarter of the current assets with long-term money. Short-term money then pays for three quarters at most, so current assets stay at least 1.33 times total current liabilities.`,
          eq: { name: 'Margin', op: '×', terms: [pct(S.marginPct), `current assets ${rs(c.currentAssets)}`], result: rs(s.margin) } },
        { say: s.nwc > s.margin ? 'The net working capital is more than that quarter, so the bank deducts it from the gap instead and lends the rest. This is the limit.' : 'The bank deducts the whole quarter from the gap and lends the rest. This is the limit.',
          eq: { name: 'Limit', op: '−', terms: [`gap ${rs(s.gap)}`, taken(s)], result: rs(s.limit) } },
        ...(s.short > 0 ? [{ say: `Net working capital, ${rs(c.nwc)}, falls ${rs(s.short)} short of the ${rs(s.margin)} margin. The owner makes up this difference.`,
          eq: { name: 'Margin short', op: '−' as const, terms: [`margin ${rs(s.margin)}`, `net working capital ${rs(c.nwc)}`], result: rs(s.short) } }] : []),
      ] },
      { head: 'Which method the bank uses', text: [
        `Banks apply the turnover method to working-capital limits up to ${rs(T.maxLimit)} for a micro or small enterprise, in manufacturing or services, and up to ${rs(T.otherMaxLimit)} for other borrowers; above that, a bank may work out the limit by the second method. The business here works out to a limit of ${rs(t.limit)} by the turnover method, ${l.aboveLine ? `more than ${rs(T.maxLimit)}, so banks use the second method` : `within ${rs(T.maxLimit)}`}. Some banks check the second method on smaller limits too, so the two are shown side by side.`,
        `It holds a cash credit of ${rs(c.held)} now. The turnover method supports ${rs(t.limit)} and the second method ${rs(s.limit)}.`,
      ] },
      { head: 'Where each figure sits in the CMA data', table: { caption: `${sentence(name)}, ${c.fy}: Forms II, IV and V`, head: ['Figure', 'Form', c.fy], rows: [
        { cells: ['Sales', 'Form II, the operating statement', rs(c.sales)] },
        { cells: ['Current assets', 'Form IV, current assets and liabilities', rs(c.currentAssets)] },
        { cells: ['Current liabilities other than bank borrowing', 'Form IV', rs(c.otherCl)] },
        { cells: ['Net working capital', 'Form IV, current assets less all current liabilities', rs(c.nwc)] },
        { cells: ['Limit by the turnover method', 'Form V', rs(t.limit)] },
      ] }, text: ['The CMA page fills Form V by the turnover method. The second method uses the same Form IV figures, worked above.'] },
    ],
    calc: { kind: 'cclimit', sales: c.sales, nwc: c.nwc, currentAssets: c.currentAssets, otherCl: c.otherCl },
    bench: { head: 'The limit as the business grows', on: String(c.sales), text: `The same year at five sizes: the current assets and liabilities grow with the sales, and the net working capital stays at ${rs(c.nwc)}. Tap a row to try it above.`, table: {
      caption: 'Cash credit limit at five sizes of sales', head: ['Sales', 'Turnover method', `${pct(T.marginPct)} margin short`, 'Second method', `${pct(S.marginPct)} margin short`], rows,
    } },
    source: `The business’s figures are its CMA data’s projection for ${c.fy}. The turnover method: ${RBI_WC.name}, ${RBI_WC.turnover}; the second method: the same circular, ${RBI_WC.second}; read ${RBI_WC.read}. ${WORKED}`,
    cite: { text: RBI_WC.link, href: RBI_WC.href },
    own: { text: `Your own books in place of these figures: the CMA data works the limit from three audited years, this year’s estimate and next year’s projection, with Forms I to VI for the bank.`, href: cmaHref(), cta: 'Open the CMA data' },
  };
}
