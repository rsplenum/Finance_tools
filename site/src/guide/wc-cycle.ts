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
import { WORKED_ONCE } from './source-words';

const rs = (n: number) => `₹${inr(Math.round(n))}`;
/** Days as a person says them: whole, or to one decimal. */
export const dayWords = (n: number) => `${dayFigure(n)} ${dayFigure(n) === '1' ? 'day' : 'days'}`;
/** The bare figure, for a table whose column head says "(days)" once. */
export const dayFigure = (n: number) => { const r = Math.round(n * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };
/** The cash tied up, or freed when the balances come out below nil: never a negative "locked". */
export const tiedWords = (c: Pick<Cycle, 'tied'>) => (c.tied < 0 ? `Frees ${rs(-c.tied)}` : rs(c.tied));

const D = SECTORS.find((s) => s.id === 'distributor')!;
/** The case the workbench opens on: the distributor, 20% more sales a year. */
export const CYCLE_CASE = { sales: D.sales, costPct: D.costPct, stockDays: D.stockDays, debtorDays: D.debtorDays, creditorDays: D.creditorDays, growthPct: 20, limit: D.limit, oldDebtors: D.oldDebtors };
export const CYCLE_NAME = 'an electrical distributor';

export function cycleRows(): Row[] {
  return SECTORS.map((x) => {
    const c = cashCycle(x);
    if (!c) throw new Error(`/cma/working-capital/: the ${x.id} row did not work out`);
    return {
      cells: [x.name, dayFigure(x.stockDays), dayFigure(x.debtorDays), dayFigure(x.creditorDays), dayFigure(c.days), tiedWords(c)],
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
    question: 'Working capital limit calculation, with the cash cycle behind it',
    title: 'Working capital limit calculator: turnover method and MPBF',
    description: 'Work out a working capital limit by the turnover (Nayak) method and the second (MPBF) method, live: the margin, the current ratio and the cash cycle in days.',
    lead: `A business buys stock before it sells and is often paid weeks after the sale. Its suppliers also give it some days to pay. The days between paying its suppliers and being paid by its customers are its cash cycle. The business must fund its stock and the money customers owe it for those days, so a longer cycle or higher sales need more working capital.`,
    notes: [],
    who: { name: CYCLE_NAME, line: `Sales of ${rs(k.sales)} per year, on credit.` },
    facts: [
      { label: 'Annual sales', value: rs(k.sales) },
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
        { say: 'On a full balance sheet the bank adds cash and other current assets. It deducts the other current liabilities, leaving out bank borrowing, and the term-loan instalments due within the year. What is left is the working capital gap in the CMA.' },
        { say: `When sales rise, stock and debtors grow at once, while the profit on those sales comes in over the year. At ${k.growthPct}% more sales the same days lock ${rs(g.extra)} more, so a business can make a profit and still run short of cash.`,
          eq: { name: 'Extra cash needed', op: '−', terms: [{ label: `Tied up at sales of ${rs(g.sales)}`, value: rs(g.at.tied) }, { label: 'Tied up now', value: rs(c.tied) }], result: rs(g.extra) } },
        { say: `The owner brings a margin from the business’s own funds, and the bank’s cash credit funds the rest. Under the turnover method the margin is ${T.marginPct}% of sales, while the need is ${T.needPct}% of sales; under the second method it is ${100 - WC_RULES.mpbfSharePct}% of the current assets.`,
          see: { text: 'How a bank decides the cash credit limit: the turnover and second methods', href: '/cma/cc-limit/' } },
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
        `Margins of ${sm}% on stock and ${dm}% on debtors, and the ${age}-day age limit, are common in a cash credit sanction; each bank sets its own in the sanction letter. Banks deduct creditors from the stock they paid for, down to nil. Some banks deduct any creditors above the stock from the debtors too.`,
        p.binds === 'power' ? `Here the drawing power is ${rs(p.belowLimit)} below the limit: the business can use the full limit only after it holds more paid-for stock or more debtors not older than ${age} days.` : 'Here the limit is lower, so it sets what the business can draw.',
      ] },
    ],
    calc: { kind: 'cycle', ...k },
    bench: { head: 'The cycle by kind of business', on: D.id, text: 'Five kinds of business on one 2026 baseline; a business’s own books replace it. A kirana shop sells for cash and pays its suppliers later, so supplier credit frees cash for it. Tap a row to try it above.', table: {
      caption: 'Stock, debtor and creditor days, the cash cycle and the cash tied up, by kind of business',
      head: ['Business', 'Stock (days)', 'Debtors (days)', 'Creditors (days)', 'Cash cycle (days)', 'Cash tied up'], rows: cycleRows(),
    } },
    source: `The figures are set at 2026 levels, and a business’s own books replace them. A year is counted as ${year} days. The drawing-power margins and the age limit are bank practice. ${WORKED_ONCE}`,
    own: { text: 'To go on with a business’s own figures, open the projections. They take this year’s sales, stock days, debtor days and creditor days, and build three years ahead with each ratio against its benchmark.',
      href: projHref(k), cta: 'Open the projections' },
  };
}
