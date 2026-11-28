/**
 * FLOW1 (Rahul, 28-11-2026): "Every initial choice the user makes should dictate what down the line choices he should be
 * served with. Initial choices should eliminate irrelevant choices for the selected scenario."
 *
 * Walks every early choice in each tool's choice map (`site/src/dscr/choices.ts`) with every later item it rules out
 * typed in first, as a user who changed their mind would leave it, and fails any ruled-out item that is still offered,
 * counted or printed. The site check walks the new business on the page (`scripts/site-check.mjs`).
 * Figures: fictional case A (docs/GOLDEN-CASES.md), and the sales below, worked by hand in the comments.
 */
import { describe, it, expect } from 'vitest';
import { DSCR_CHOICES, checksFor, clearCheck, fitted, lenderTyped, ruledOut } from '../site/src/dscr/choices';
import { ASSUMED, NO_LENDER, preview, type State } from '../site/src/dscr/model';
import { statementDoc } from '../site/src/dscr/document';
import { stressRoom, stressTests } from '../engine/lender';
import DEFAULTS from '../engine/data/defaults.json';
import { CASE_A, TARGETS } from './fixtures/case-a';

const TODAY = '2026-11-28';
/** Everything a new business must never be asked, typed in before the user picked "a new business". */
const STALE: Partial<State> = {
  lender: {
    ...NO_LENDER, sales: ['60 L', '60 L', '60 L', '60 L'],
    audited: { sales: '50 L', pbdit: '4 L', depreciation: '1 L', interest: '50,000', tax: '60,000' },
    wcBy: 'books', books: { stock: '6 L', debtors: '4 L', creditors: '2 L' }, wcPct: '', capex: '',
  },
  losses: { business: '3 L', fy: '2024-25', depreciation: '1 L' },
  past: { count: 2, cells: { pbt: ['3 L', '3.5 L'] } },
  sizing: { on: true, value: '30 L', ltvPct: '60' },
};
const RUNNING: State = { ...CASE_A, target: TARGETS, latestFy: '2025-26', newBusiness: false, ...STALE } as State;
const NEW: State = { ...RUNNING, newBusiness: true };
const textOf = (s: State) => JSON.stringify(statementDoc(s, preview(s), TODAY) ?? {});

describe('the DSCR: what "a new business" rules out', () => {
  it('names every item it rules out, and nothing for a running business', () => {
    expect([...ruledOut(NEW)].sort()).toEqual(['check:audited', 'lossesBefore', 'past', 'sizing', 'wc:books']);
    expect(ruledOut(RUNNING).size).toBe(0);
  });
  it('drops each ruled-out figure from what the model reads, and keeps it in the state for choosing back', () => {
    const f = fitted(NEW);
    expect([f.past, f.sizing, f.lender?.books]).toEqual([undefined, undefined, undefined]);
    expect(f.lender?.wcBy).toBe('pct');
    expect(Object.values(f.lender!.audited).every((x) => x === '')).toBe(true);
    expect(f.losses).toEqual({});
    expect(fitted(RUNNING)).toBe(RUNNING);
    expect(NEW.past?.count).toBe(2);
  });
  it('offers no last audited year among the bank’s other checks', () => {
    expect(checksFor(NEW)).toEqual(['sales', 'promoters', 'cash']);
    expect(checksFor(RUNNING)).toEqual(['sales', 'promoters', 'audited', 'cash']);
  });
  it('shows and prints no last audited year, no past years, no losses carried in', () => {
    const p = preview(NEW);
    expect(p.lender?.audited).toBeUndefined();
    expect(p.past).toBeUndefined();
    // Listed as assumed for a running business that typed no losses; never for a new one, whatever was typed before.
    const listed = (s: State) => preview({ ...s, assume: ASSUMED.assume }).assumed.map((a) => a.id);
    expect(listed({ ...RUNNING, losses: undefined })).toContain('lossesBefore');
    expect(listed(NEW)).not.toContain('lossesBefore');
    expect(listed({ ...NEW, losses: undefined })).not.toContain('lossesBefore');
    expect(textOf(NEW)).not.toMatch(/last audited year|audited\)/i);
    // The same figures typed for a running business do show: the rule, not a bug, takes them away.
    expect(preview(RUNNING).lender?.audited).toBeDefined();
  });
  it('is never told it is running', () => {
    // Drawn in December, the figures could start in the year drawn or the next: the page says which it takes, and why.
    const late = (s: State): State => ({ ...s, assume: ASSUMED.assume, planStart: ASSUMED.planStart, loan: { ...s.loan, disbursed: '2026-12' } });
    const start = (s: State) => preview(late(s)).assumed.find((a) => a.id === 'start');
    expect(start({ ...RUNNING, past: undefined })?.reason).toMatch(/running/);
    const def = DEFAULTS.assumptions.find((a) => a.id === 'start') as { reason: string; new: { reason: string } };
    expect(start(NEW)?.reason).toBe(def.new.reason);
    expect(start(NEW)?.reason).not.toMatch(/running/);
    expect(JSON.stringify(preview(late(NEW)).assumed)).not.toMatch(/The business is running/);
  });
  it('builds its working capital from nothing in the first year: the cash check asks no balance sheet', () => {
    const s: State = { ...NEW, lender: { ...NEW.lender!, wcPct: '20' } };
    const c = preview(s).lender?.cash;
    expect(c && 'needs' in c ? c.needs : []).not.toContainEqual(expect.stringMatching(/audited year's sales/));
  });
  it('covers every rule in the map', () => {
    for (const r of DSCR_CHOICES) {
      expect(r.holds(NEW)).toBe(true);
      for (const x of r.rulesOut) expect(ruledOut(NEW).has(x.id)).toBe(true);
    }
  });
});

describe('the DSCR: if things go worse, a way back', () => {
  it('clears one check to its default, and all of them at once', () => {
    const l = RUNNING.lender!;
    expect(clearCheck(l, 'sales').sales).toEqual([]);
    expect(clearCheck(l, 'audited').audited).toEqual(NO_LENDER.audited);
    const cash = clearCheck(l, 'cash');
    expect([cash.books, cash.wcBy, cash.wcPct, cash.capex]).toEqual([undefined, undefined, '', '']);
    expect(lenderTyped(l)).toBe(true);
    expect(lenderTyped(NO_LENDER)).toBe(false);
    // Cleared, the lines wait for sales again: a blank is never a figure.
    const p = preview({ ...RUNNING, lender: NO_LENDER });
    expect(p.lender?.stress).toEqual([]);
    expect(p.lender?.ask).toBeDefined();
  });
});

describe('the DSCR: why a stress falls so far', () => {
  it('a thin margin: costs 10% higher take more than all the profit', () => {
    // By hand: sales 1,00,00,000, profit before interest, depreciation and tax 9,00,000: 9% of sales. Costs are
    // 91,00,000; 10% more is 9,10,000, which is 9.1% of sales, more than the 9,00,000: the year is left 10,000 short.
    const r = stressRoom([{ fy: '2027-28', pbdit: 900000 }] as never, [{ fy: '2027-28', sales: 10000000 }], '2027-28');
    expect(r?.margin).toBeCloseTo(9, 10);
    expect(r?.take).toEqual([
      { id: 'price', label: 'Sales price 5% lower', pct: 5 },
      { id: 'costs', label: 'Costs 10% higher', pct: expect.closeTo(9.1, 10) },
    ]);
    expect(stressRoom([{ fy: '2027-28', pbdit: 900000 }] as never, [{ fy: '2027-28' }], '2027-28')).toBeUndefined();
  });
  it('case A on sales of 60 L a year: says why the costs line falls below 1.00', () => {
    // By hand: 2026-27's profit before interest, depreciation and tax is 5,00,000, 8.33% of 60,00,000. Costs 10% higher
    // take 10% of 55,00,000 = 5,50,000, which is 9.17% of sales: more than all of it, so the year's cash is below nil.
    const p = preview(RUNNING), costs = p.lender?.stress.find((l) => l.label === 'Costs 10% higher');
    expect(costs?.below).toBe(true);
    expect(p.lender?.room).toBe('Why so low: in 2026-27 your profit before interest, depreciation and tax is 8.3% of sales, and costs 10% higher take 9.2% of sales, more than all of it.');
  });
  it('the engine’s two computations agree on the costs line it explains', () => {
    // stressTests withholds a line its second computation (engine/lender-check.ts) does not match: a line means both agree.
    const p = preview(RUNNING);
    expect(p.lender?.blocked).toBeUndefined();
    expect(p.lender?.stress.length).toBe(2);
    expect(typeof stressTests).toBe('function');
  });
});
