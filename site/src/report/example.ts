/**
 * The page's worked example (BUILD1, D-UX-342): a fictional snack maker whose project passes every check, in simple mode,
 * so the builder shows a report a lender would read. Home's intro keeps its own case, which misses (home-case.ts).
 *
 * Simple mode draws the loan this month, so the example's sales start is set from today: three months on, or the next
 * April when that would leave the first financial year under six months of sales. A first year of a few months carries
 * its interest on a few months' sales and misses interest cover: true of such a year, and not what an example is for.
 * tests/report-example.test.ts works its first year by hand and holds it passing for every month it can be opened in.
 */
import { EMPTY, monthOfDay, type ReportState } from './model';

/** The month sales start, as the page's month field holds it (2027-04). */
export function exampleSellFrom(today: Date): string {
  const d = new Date(today.getFullYear(), today.getMonth() + 3, 1);
  if (d.getMonth() < 3) d.setMonth(3); else if (d.getMonth() > 9) d.setMonth(15);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** The first of a month (2026-12), for a page that works its cases from one month: local, as `exampleSellFrom` reads it. */
export const monthStart = (month: string): Date => { const [y, m] = month.split('-').map(Number); return new Date(y, m - 1, 1); };

export const reportExample = (today = new Date()): ReportState => ({
  ...EMPTY, asOf: monthOfDay(today), mode: 'simple', borrower: 'firm',
  cost: { ...EMPTY.cost, building: '6 L', machinery: '20 L' },
  products: [{ name: 'Roasted chana', units: '3,000', price: '220', unit: 'kg' }, { name: 'Roasted peanuts', units: '2,000', price: '220', unit: 'kg' }],
  sellFrom: exampleSellFrom(today), variablePct: '68', fixedMonth: '1 L',
  loan: { ...EMPTY.loan, amount: '18 L', ratePct: '10' }, years: '5', wcBy: 'worked', security: 'neither',
  doc: { name: 'Meera Foods', activity: 'Roasted snacks', address: 'Example village, Nashik', lender: '', preparedBy: '' },
});

/**
 * A draft kept before EMPTY1 (27-11-2026), when the five-question door wrote its answers over this example and kept the rest
 * in pencil: every fact still as the example wrote it goes back to empty, so a draft never brings the example's figures back
 * (rule 14). What the borrower typed or changed stays. A draft with no `pencil` comes back as it was.
 */
export function withoutPencil(s: ReportState): ReportState {
  const old = s as ReportState & { pencil?: Record<string, string> };
  if (!old.pencil) return s;
  const { pencil, ...rest } = old, x = reportExample() as unknown as Record<string, unknown>, e = EMPTY as unknown as Record<string, unknown>;
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const out: Record<string, unknown> = { ...rest };
  for (const k of Object.keys(x)) {
    if (k === 'mode') continue;
    const v = out[k], xv = x[k], ev = e[k];
    if (xv && typeof xv === 'object' && !Array.isArray(xv) && v && typeof v === 'object') {
      const o = { ...(v as Record<string, unknown>) };
      for (const j of Object.keys(xv)) if (same(o[j], (xv as Record<string, unknown>)[j])) o[j] = (ev as Record<string, unknown>)?.[j];
      out[k] = o;
    } else if (same(v, xv)) out[k] = ev;
  }
  // The door's own guesses from the borrower's figures (a split of the cost, costs from sales) and the sales month are
  // still not the borrower's while they stand as written: they go too.
  const r = out as unknown as ReportState;
  if (pencil.sellFrom !== undefined && pencil.sellFrom === (r.sellFrom ?? '')) r.sellFrom = EMPTY.sellFrom;
  if (pencil.split === `${r.cost.building}|${r.cost.machinery}`) r.cost = { ...r.cost, building: EMPTY.cost.building, machinery: EMPTY.cost.machinery };
  if (pencil.costs === `${r.variablePct}|${r.fixedMonth}`) { r.variablePct = EMPTY.variablePct; r.fixedMonth = EMPTY.fixedMonth; }
  return r;
}
