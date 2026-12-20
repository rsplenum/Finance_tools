/**
 * /cma/working-capital/ (row 6a of docs/SEO-TODO.md, Archetype 2, D-UX-453; outline docs/rows/wc-rewrite.md): the cash
 * cycle. The page owns how long a business's money stays in its trade, how many rupees that is, why a growing business
 * that makes a profit runs short of cash, and the sanctioned limit against drawing power. It leaves how a bank sizes the
 * limit to /cma/cc-limit/ (one linked line) and the full drawing-power sheet to row 41. Every figure is engine/cash-cycle.ts
 * on the distributor of engine/data/working-capital.json's 2026 baseline, worked by hand in tests/cash-cycle.test.ts;
 * the table is the five kinds of business there, each row worked by the same call its tap makes (CycleBench.tsx).
 */
import { cashCycle, cycleGrowth, daysOf, drawingPower, CYCLE_RULES, DP_RULES, SECTORS, type Cycle } from '../../../engine/cash-cycle';
import { WC_RULES } from '../../../engine/guide-schemes';
import { inr } from '../../../engine/util';
import { projHref } from '../projections/carry';
import type { Guide, Row } from './report-guides';

const rs = (n: number) => `₹${inr(Math.round(n))}`;
/** Days as a person says them: whole, or to one decimal. */
export const dayWords = (n: number) => { const r = Math.round(n * 10) / 10; return `${Number.isInteger(r) ? r : r.toFixed(1)} days`; };
/** The cash tied up, or freed when the balances come out below nil: never a negative "locked". */
export const tiedWords = (c: Pick<Cycle, 'tied'>) => (c.tied < 0 ? `Frees ${rs(-c.tied)}` : rs(c.tied));

const D = SECTORS.find((s) => s.id === 'distributor')!;
/** The case the workbench opens on: the distributor, 20% more sales a year. */
export const CYCLE_CASE = { sales: D.sales, costPct: D.costPct, stockDays: D.stockDays, debtorDays: D.debtorDays, creditorDays: D.creditorDays, growthPct: 20, limit: D.limit, oldDebtors: D.oldDebtors };
export const CYCLE_NAME = 'Vega Distributors';

export function cycleRows(): Row[] {
  return SECTORS.map((x) => {
    const c = cashCycle(x);
    if (!c) throw new Error(`/cma/working-capital/: the ${x.id} row did not work out`);
    return {
      cells: [x.name, dayWords(x.stockDays), dayWords(x.debtorDays), dayWords(x.creditorDays), c.covered ? `${dayWords(c.days)}, suppliers cover it` : dayWords(c.days), tiedWords(c)],
      snap: { key: x.id, set: { sales: x.sales, costPct: x.costPct, stockDays: x.stockDays, debtorDays: x.debtorDays, creditorDays: x.creditorDays, limit: x.limit, oldDebtors: x.oldDebtors } },
    };
  });
}

export function wcCycleGuide(): Guide {
  const k = CYCLE_CASE, c = cashCycle(k), g = cycleGrowth(k, k.growthPct);
  if (!c || !g) throw new Error('/cma/working-capital/: the case’s cycle did not work out');
  const d = daysOf({ sales: k.sales, cost: c.cost, stock: c.stock, debtors: c.debtors, creditors: c.creditors })!;
  const p = drawingPower({ stock: c.stock, creditors: c.creditors, debtors: c.debtors, oldDebtors: k.oldDebtors, limit: k.limit });
  if (!p) throw new Error('/cma/working-capital/: the case’s drawing power did not work out');
  const T = WC_RULES.turnover, P = DP_RULES, age = P.debtorAgeDays, sm = p.rules.stockMarginPct, dm = p.rules.debtorMarginPct, year = CYCLE_RULES.daysInYear;
  return {
    slug: 'working-capital', hub: 'cma',
    question: 'Working capital cycle: the days and rupees a business’s trade locks up',
    title: 'Working capital days calculation: the cash cycle in days and rupees',
    description: 'Stock days, debtor days and creditor days worked into the cash cycle and the rupees it locks, why growth needs more cash, and drawing power against the limit.',
    lead: `A business pays for stock before it sells, and its customers pay later still; its suppliers wait for it in turn. The days between paying out and being paid are its cash cycle. A distributor selling ${rs(k.sales)} a year with a ${dayWords(c.days)} cycle has ${rs(c.tied)} locked in its trade, and ${rs(g.extra)} more when sales grow ${k.growthPct}%.`,
    notes: [],
    who: { name: CYCLE_NAME, line: `A distributor of electrical goods selling ${rs(k.sales)} a year.` },
    facts: [
      { label: 'Sales in a year', value: rs(k.sales) },
      { label: 'Cost of sales', value: `${k.costPct}% of sales` },
      { label: 'Stock days', value: dayWords(k.stockDays) },
      { label: 'Debtor days', value: dayWords(k.debtorDays) },
      { label: 'Creditor days', value: dayWords(k.creditorDays) },
      { label: 'Sanctioned limit', value: rs(k.limit) },
      { label: `Debtors past ${age} days`, value: rs(k.oldDebtors) },
    ],
    answer: [
      { label: 'Cash cycle', value: dayWords(c.days) },
      { label: 'Cash tied up in trade', value: rs(c.tied) },
      { label: `More at ${k.growthPct}% growth`, value: rs(g.extra) },
      { label: 'Drawing power', value: rs(p.power) },
      { label: 'The business can draw', value: rs(p.canDraw) },
    ],
    blocks: [
      { head: 'From paying for stock to being paid', steps: [
        { say: 'Money goes out first. A business pays for its stock before anyone buys from it.' },
        { say: `The stock then waits, on the shelf or in production, until it sells. Counted against what the goods cost, the days it waits are the stock days.`,
          eq: { name: 'Stock days', op: '×', terms: [{ label: 'Stock', value: rs(c.stock) }, { label: 'Cost of sales', value: rs(c.cost), op: '÷' }, { label: 'Days in a year', value: String(year) }], result: dayWords(d.stockDays) } },
        { say: 'Goods sold on credit bring cash only when the customer pays, so the business waits again. Counted against the sales, these are the debtor days.',
          eq: { name: 'Debtor days', op: '×', terms: [{ label: 'Debtors', value: rs(c.debtors) }, { label: 'Sales', value: rs(k.sales), op: '÷' }, { label: 'Days in a year', value: String(year) }], result: dayWords(d.debtorDays) } },
        { say: 'The business pays its own suppliers later, and that covers part of the wait. These are the creditor days, on purchases in a textbook; here on the cost of sales, which is the same when stock holds steady.',
          eq: { name: 'Creditor days', op: '×', terms: [{ label: 'Creditors', value: rs(c.creditors) }, { label: 'Cost of sales', value: rs(c.cost), op: '÷' }, { label: 'Days in a year', value: String(year) }], result: dayWords(d.creditorDays) } },
        { say: 'The days that no supplier credit covers are the days the business funds, from its own money or a bank’s. This is the cash conversion cycle.',
          eq: { name: 'Cash cycle', op: '+', terms: [{ label: 'Stock days', value: dayWords(k.stockDays) }, { label: 'Debtor days', value: dayWords(k.debtorDays) }, { label: 'Creditor days', value: dayWords(k.creditorDays), op: '−' }], result: dayWords(c.days) } },
        { say: 'To turn days into rupees, use the balances. Stock and suppliers’ bills are counted at what the goods cost, and debtors at the selling price, profit included.' },
        { say: 'The money in stock and debtors, less what is owed to suppliers, is the cash tied up in trade. This is the operating working capital.',
          eq: { name: 'Cash tied up in trade', op: '+', terms: [{ label: 'Stock', value: rs(c.stock) }, { label: 'Debtors', value: rs(c.debtors) }, { label: 'Creditors', value: rs(c.creditors), op: '−' }], result: rs(c.tied) } },
        { say: 'On a full balance sheet the bank adds cash and other current assets. It takes off the other current liabilities, leaving out bank borrowing, and the term-loan instalments due within the year. What is left is the working capital gap in the CMA.' },
        { say: `When sales rise, stock and debtors grow at once, while the profit on those sales comes in over the year. At ${k.growthPct}% more sales the same days lock ${rs(g.extra)} more, so a business can make a profit and still run short of cash.`,
          eq: { name: 'Extra cash needed', op: '−', terms: [{ label: `Tied up at sales of ${rs(g.sales)}`, value: rs(g.at.tied) }, { label: 'Tied up now', value: rs(c.tied) }], result: rs(g.extra) } },
        { say: `The owner brings a margin from the business’s own funds, and the bank’s cash credit funds the rest. Under the turnover method the margin is ${T.marginPct}% of sales, while the need is ${T.needPct}% of sales; under the second method it is ${100 - WC_RULES.mpbfSharePct}% of the current assets.`,
          see: { text: 'How a bank sizes the cash credit limit: the turnover and second methods', href: '/cma/cc-limit/' } },
        { say: `The sanctioned limit is the most the business may borrow in the year. Each month its stock statement sets how much of it can be drawn. Stock not yet paid for is left out, and so are debtors past ${age} days. A margin is kept back on each, and what is left is the drawing power.`,
          eq: { name: 'Drawing power', op: '+', terms: [{ label: 'Stock paid for', value: rs(p.paidStock) }, { label: `Debtors within ${age} days`, value: rs(p.eligibleDebtors), op: '+' },
            { label: `Margins, ${sm}% on stock and ${dm}% on debtors`, value: rs(p.margins), op: '−' }], result: rs(p.power) } },
        { say: 'The business can draw the lower of the drawing power and the limit.' },
      ] },
      { head: 'Drawing power this month', equations: [
        { name: 'Stock paid for', op: '−', terms: [`stock ${rs(c.stock)}`, `creditors ${rs(c.creditors)}`], result: rs(p.paidStock) },
        { name: `Debtors within ${age} days`, op: '−', terms: [`debtors ${rs(c.debtors)}`, `past ${age} days ${rs(k.oldDebtors)}`], result: rs(p.eligibleDebtors) },
        { name: 'Drawing power', op: '−', terms: [`stock paid for and debtors ${rs(p.base)}`, `margins ${rs(p.margins)}`], result: rs(p.power) },
        { name: 'The business can draw', op: 'lower', terms: [{ label: 'Drawing power', value: rs(p.power) }, { label: 'Sanctioned limit', value: rs(k.limit) }], result: rs(p.canDraw) },
      ], text: [
        `Margins of ${sm}% on stock and ${dm}% on debtors, and the ${age}-day age limit, are common in a cash credit sanction; each lender sets its own in the sanction letter. Creditors come off the stock they paid for, down to nil; some lenders take creditors above the stock off the debtors too.`,
        p.binds === 'power' ? `Here the drawing power is ${rs(p.belowLimit)} below the limit: the business can use the full limit only when its stock paid for and its debtors within ${age} days grow.` : 'Here the limit is lower, so it sets what the business can draw.',
      ] },
    ],
    calc: { kind: 'cycle', ...k },
    bench: { head: 'The cycle by kind of business', on: D.id, text: 'Five kinds of business on one 2026 baseline; a business’s own books replace it. A kirana shop sells for cash and pays its suppliers later, so supplier credit frees cash for it. Tap a row to try it above.', table: {
      caption: 'Stock, debtor and creditor days, the cash cycle and the cash tied up, by kind of business',
      head: ['Business', 'Stock', 'Debtors', 'Creditors', 'Cash cycle', 'Cash tied up'], rows: cycleRows(),
    } },
    source: `The figures are one 2026 baseline. Days are counted on a year of ${year} days, as Corporate Finance Institute’s worked example counts them (Cash Conversion Cycle, read 20-12-2026); its figures are worked again in the site’s tests. The drawing-power margins and the age limit are lender practice. Each figure is the engine’s, worked again by hand in the site’s tests.`,
    cite: { text: 'Corporate Finance Institute: Cash Conversion Cycle', href: 'https://corporatefinanceinstitute.com/resources/accounting/cash-conversion-cycle/' },
    own: { text: 'To go on with a business’s own figures, open the projections. They take this year’s sales, stock days, debtor days and creditor days, and build three years ahead with each ratio against its benchmark.',
      href: projHref(k), cta: 'Open the projections' },
  };
}
