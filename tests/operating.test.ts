/**
 * PR-22 (D-POL-88): the operating check, and a "Make it work" a lender would believe. The case is Rahul's own (the
 * 37-point review of 25-12-2026): sales ₹150 lakh a year, variable costs 60%, fixed costs ₹5 lakh a month, drawings
 * ₹2 lakh a month. The page once answered it with "Sales growth: 6% → 96.5%".
 *
 * By hand, a full first year in ₹ lakh:
 *   sales 150 − variable 90 = 60; less fixed 60 = 0; less drawings 24 = −24, so a loss of ₹24 lakh before any EMI.
 *   Break-even sales = (60 + 24) ÷ (1 − 0.60) = 210.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OPERATING, operatingOf } from '../engine/operating';
import { projectReport, type ReportInput } from '../engine/report';
import { makeWork, type Change, type Way, type Work } from '../engine/work';
import { solve } from '../engine/solve';
import { diagnose } from '../engine/ratios';
import { makePlan } from '../engine/plan';
import { readingOf } from '../site/src/report/companion';
import { EMPTY, applyWay, carryView, mendOf, preview, workView, type ReportState } from '../site/src/report/model';

const LAKH = 1e5;
// The rest of the case, fictional: a small works with 30 days of stock, debtors and creditors.
const BASE = {
  taxBy: 'proprietor', cost: { building: 1000000, machinery: 3250000, furniture: 200000, preliminary: 100000 },
  loan: { amount: 25 * LAKH, ratePct: 10, disbursed: '2026-04', moratoriumMonths: 11, tenureMonths: 108, frequency: 'monthly', style: 'emi', interestInMoratorium: 'paid' },
  salesBy: 'typed', sales: 150 * LAKH, salesGrowthPct: 6, monthsToStart: 0, variablePct: 60, fixedCosts: 60 * LAKH, fixedGrowthPct: 5, drawingsMonth: 2 * LAKH,
  days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 500000, wcRatePct: 11,
} as unknown as ReportInput;
const caseOf = (o: Partial<ReportInput> = {}, loan: Partial<ReportInput['loan']> = {}): ReportInput => ({
  ...BASE, ...o, cost: { ...BASE.cost, ...o.cost }, loan: { ...BASE.loan, ...loan },
} as ReportInput);

/** Every change a way asks, held to what a lender would believe (engine/data/solve.json `operating`). */
const believable = (x: ReportInput, c: Change) => {
  const near = 1.0000001;
  if (c.sales !== undefined) expect(c.sales).toBeLessThanOrEqual((x.sales as number) * (1 + OPERATING.salesUpMostPct / 100) * near);
  if (c.salesGrowthPct !== undefined) expect(c.salesGrowthPct).toBeLessThanOrEqual(Math.max(OPERATING.salesGrowthMostPct, x.salesGrowthPct as number));
  if (c.fixedCosts !== undefined) expect(c.fixedCosts).toBeGreaterThanOrEqual((x.fixedCosts as number) * (1 - OPERATING.fixedCutMostPct / 100) / near);
  if (c.drawingsMonth !== undefined) expect(c.drawingsMonth).toBeGreaterThanOrEqual((x.drawingsMonth as number) * (1 - OPERATING.drawingsCutMostPct / 100) / near);
  if (c.variablePct !== undefined) expect(c.variablePct).toBeGreaterThanOrEqual((x.variablePct as number) - OPERATING.variableCutMostPoints - 1e-9);
};
const waysOf = (x: ReportInput): { ways: Way[]; w: Work } => { const w = makeWork(x); if (!('keep' in w)) throw new Error('no ways'); return { w, ways: [...w.keep, ...w.change] }; };

describe('the operating check on Rahul’s case', () => {
  it('reads the year as the hand check does', () => {
    const o = operatingOf(caseOf())!;
    expect(o.state).toBe('deficit');
    expect([o.sales, o.variable, o.gross, o.fixed, o.drawings, o.left].map((n) => +(n / LAKH).toFixed(6))).toEqual([150, 90, 60, 60, 24, -24]);
    expect(o.short / LAKH).toBeCloseTo(24, 6);
    expect(o.breakEven! / LAKH).toBeCloseTo(210, 6);
  });
  it('stands before the loan is typed, and leaves a firm’s drawings out', () => {
    expect(operatingOf(caseOf({}, { amount: undefined, ratePct: undefined } as never))?.state).toBe('deficit');
    // A firm draws nothing: 150 − 90 − 60 = nil left, against the loan's EMIs.
    const o = operatingOf(caseOf({ taxBy: 'firm' } as never))!;
    expect([o.state, o.left, o.drawings]).toEqual(['short', 0, 0]);
    expect(o.needed).toBeCloseTo(OPERATING.coverTimes * o.service!, 6);
  });
  it('turns at nil and at 1.25 times the first year’s EMIs', () => {
    const service = operatingOf(caseOf())?.service ?? operatingOf(caseOf({ sales: 400 * LAKH }))!.service!;
    // Sales that leave just the EMIs × 1.25, by hand: (60 + 24 lakh + 1.25 × EMIs) ÷ 0.40.
    const enough = (84 * LAKH + 1.25 * service) / 0.4;
    expect(operatingOf(caseOf({ sales: Math.ceil(enough) + 1 }))!.state).toBe('ok');
    expect(operatingOf(caseOf({ sales: Math.floor(enough) - 10 }))!.state).toBe('short');
    expect(operatingOf(caseOf({ sales: 210 * LAKH - 10 }))!.state).toBe('deficit');
  });
});

describe('“Make it work” on Rahul’s case', () => {
  // The old lever, kept here to show the case is the right one: with sales three months away, growth alone "worked" near 96%.
  const late = caseOf({ monthsToStart: 3 } as never);
  const works = (g: number) => { const r = projectReport({ ...late, salesGrowthPct: g }); return !('needs' in r) && !('blocked' in r) && diagnose(r, { ...late, salesGrowthPct: g }, 'fresh').misses.length === 0; };
  it('would have been answered by a growth no lender believes', () => {
    expect(works(OPERATING.salesGrowthMostPct)).toBe(false);
    expect(works(90)).toBe(false);
    expect(works(97)).toBe(true);
  });
  for (const [name, x] of [['sales from the start', caseOf()], ['sales after three months', late], ['a ₹50 lakh loan', caseOf({}, { amount: 50 * LAKH })], ['a ₹1 crore loan', caseOf({ cost: { machinery: 110 * LAKH } } as never, { amount: 100 * LAKH })]] as const) {
    it(`offers only what a lender believes: ${name}`, () => {
      const { ways, w } = waysOf(x);
      expect(w?.operating?.check.state).toBe('deficit');
      for (const way of ways) {
        believable(x, way.change);
        // The year's own figures only: no growth, tenure, moratorium or loan while the year loses money before the loan.
        expect(Object.keys(way.change).filter((k) => !['sales', 'fixedCosts', 'drawingsMonth', 'variablePct'].includes(k))).toEqual([]);
      }
      // Either a way is given, or the most every change can do is said with what it still lacks.
      expect(ways.length > 0 || !!w?.operating?.unmet).toBe(true);
      const s = solve(x) as { waits?: boolean; plans: unknown[] };
      expect([s.waits, s.plans.length]).toEqual([true, 0]);
    });
  }
  it('gives a way that ends the loss and passes, worked again through the whole report', () => {
    const x = caseOf(), { ways } = waysOf(x);
    expect(ways.length).toBeGreaterThan(0);
    for (const way of ways) {
      const y = { ...x, ...way.change } as ReportInput, o = operatingOf(y)!;
      // By hand on the changed year: sales × (1 − variable) − fixed − 12 × drawings.
      const left = y.sales! * (1 - y.variablePct! / 100) - y.fixedCosts! - 12 * y.drawingsMonth!;
      expect(o.left).toBeCloseTo(left, 2);
      expect(o.state).toBe('ok');
      const r = projectReport(y);
      if ('needs' in r || 'blocked' in r) throw new Error('no report');
      if (!way.first) expect(diagnose(r, y, 'fresh').misses).toEqual([]);
    }
  });
});

/** The same case as the page keeps it, typed as a borrower would. */
export const PAGE: ReportState = {
  ...EMPTY, mode: 'simple', borrower: 'proprietor', purpose: 'new', kind: 'making', cost: { ...EMPTY.cost, building: '10 L', machinery: '32.5 L', furniture: '2 L' },
  salesBy: 'typed', sales: '150 L', sellFrom: '2026-04', variablePct: '60', fixedMonth: '5 L', drawings: '2 L', salesGrowth: '6',
  loan: { ...EMPTY.loan, amount: '25 L', ratePct: '10', disbursed: 'Apr 2026', moratoriumMonths: '11' }, tenure: '108', wcBy: 'typed', wcLimit: '5 L', security: 'neither',
  days: { stock: '30', debtors: '30', creditors: '30' },
  doc: { name: 'Meera Foods', activity: 'Roasted snacks', address: 'Example village, Nashik', lender: '', preparedBy: '' },
} as ReportState;

describe('the page on Rahul’s case', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-04-15T10:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });
  const LINE = 'Your expenses exceed your revenue by ₹24,00,000 a year before loan EMIs: either sales are too low for these costs, or fixed costs or drawings are too high.';

  it('says it in plain words, with the year as a ledger, before the loan is typed too', () => {
    const p = preview(PAGE), early = preview({ ...PAGE, loan: { ...PAGE.loan, amount: '' } });
    expect([p.operating?.state, p.operating?.line]).toEqual(['deficit', LINE]);
    // The short line stays at the top of the sheet once the verdict, far down it, says the whole.
    expect(p.operating?.brief).toBe('Your expenses exceed your revenue by ₹24,00,000 a year before loan EMIs');
    expect(p.operating?.ledger.rows.map((r) => [r.label, r.value])).toEqual([['Sales', '₹1,50,00,000'], ['Less: variable costs', '₹90,00,000'], ['Less: fixed costs', '₹60,00,000'],
      ['Less: drawings', '₹24,00,000'], ['Loss before loan EMIs', '₹24,00,000']]);
    expect(p.operating?.ledger.short).toEqual({ label: 'Break-even sales at these costs', value: '₹2,10,00,000' });
    expect(early.view).toBeUndefined();
    expect(early.operating?.line).toBe(LINE);
    // The right pane says it while the figures wait, and beside them once they stand.
    expect(readingOf(early, undefined).flag).toEqual({ text: LINE, bad: true });
    expect(readingOf(p, undefined).flag).toEqual({ text: LINE, bad: true });
  });
  it('names the share of the capacity its sales are worked at, when they are not typed whole', () => {
    // 25,000 packets a month at ₹100 is ₹300 lakh a year at full capacity; the first year runs at 50%, so ₹150 lakh: the same loss.
    const s = { ...PAGE, salesBy: 'drivers', products: [{ name: 'Roasted snacks', units: '25000', price: '100', unit: 'packets' }], utilisation: '50, 60, 70' } as ReportState;
    const rows = preview(s).operating!.ledger.rows;
    expect([rows[0].label, rows[0].value]).toEqual(['Sales, at 50% of capacity', '₹1,50,00,000']);
    expect(rows.at(-1)?.value).toBe('₹24,00,000');
    expect(preview({ ...s, products: [{ ...s.products[0], units: '12500' }], utilisation: '100, 100, 100' }).operating!.ledger.rows[0].label).toBe('Sales');
  });
  it('never asks for cash to be kept ready to fund a loss', () => {
    const v = carryView(PAGE)!;
    expect(v.gap).toBe(true);
    expect([v.keepReady, v.addInterest]).toEqual([undefined, undefined]);
  });
  it('leads “Make it work” with the year, and a fix used ends the loss', () => {
    const w = workView(PAGE)!, cards = [...w.keep, ...w.change];
    expect(w.operating?.line).toBe(LINE);
    expect(mendOf(PAGE)?.cause?.head).toBe('Your expenses exceed your revenue by ₹24,00,000 a year before loan EMIs');
    expect(cards.length).toBeGreaterThan(0);
    for (const c of cards) {
      expect(`${c.head} ${c.text}`).not.toMatch(/growth|instalment|moratorium|tenure/i);
      const next = applyWay(PAGE, c), q = preview(next.s);
      expect(q.operating?.state).not.toBe('deficit');
      if (!c.first) { expect(q.operating).toBeUndefined(); expect(q.misses).toBeUndefined(); }
      expect(next.changes.filter((n) => n.key !== 'pending').map((n) => n.key).sort()).toEqual(Object.keys(c.change).map((k) => ({ sales: 'sales', fixedCosts: 'fixed', drawingsMonth: 'drawings', variablePct: 'variablePct' })[k]).sort());
    }
  });
  it('says no change is enough when each sale loses money, and never asks for more sales', () => {
    // At 110% of sales in variable costs, by hand: 150 − 165 − 60 − 24 = −99; at 105%, ₹45 lakh of fixed and ₹12 lakh of
    // drawings: 150 − 157.5 − 45 − 12 = −64.5.
    const s = { ...PAGE, variablePct: '110' }, w = workView(s)!, p = preview(s);
    expect(p.operating?.ledger.rows.at(-1)?.value).toBe('₹99,00,000');
    expect(p.operating?.line).toMatch(/^Every sale loses money/);
    expect([...w.keep, ...w.change]).toEqual([]);
    expect(w.unmet).toContain('still lose ₹64,50,000 a year before loan EMIs');
    expect(w.unmet).not.toContain('Sales');
  });
  it('never raises typed sales past what a lender believes in the sliders’ plan', () => {
    const plan = makePlan(caseOf({ taxBy: 'firm', fixedCosts: 45 * LAKH } as never));
    if (!('levers' in plan)) throw new Error('no plan');
    expect(plan.levers.sales).toBeLessThanOrEqual(OPERATING.salesUpMostPct * 10);
    // A year of EMIs is the fewest a plan may take (PR-02): 97 EMIs, so at most 85 fewer.
    expect(plan.limits.fewest).toBeGreaterThanOrEqual(12 - 180);
  });
});
