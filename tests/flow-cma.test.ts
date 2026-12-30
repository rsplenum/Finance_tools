import { describe, expect, it } from 'vitest';
import { HEADS, type HeadId, type YearId } from '../engine/cma';
import { parseAmount as amountOf } from '../engine/parse';
import { inr } from '../engine/util';
import { AHEAD, aheadRules, projectAhead } from '../engine/cma-ahead';
import DATA from '../engine/data/cma.json';
import { projFixes } from '../engine/projections-fix';
import { first, withAhead } from '../site/src/cma/ahead';
import { assumptionsFor, CMA_CHOICES, fitted, rulesFor, ruledOut } from '../site/src/cma/choices';
import { cmaDoc } from '../site/src/cma/document';
import { levelsOf } from '../site/src/cma/levers';
import { emptyState, exampleState, inputOf, preview, type CmaState } from '../site/src/cma/model';
import { fitted as projFitted, ruledOut as projRuledOut, PROJ_CHOICES } from '../site/src/projections/choices';
import { projDoc } from '../site/src/projections/document';
import { booksTotals, cmaFrom, emptyState as projEmpty, preview as projPreview, type ProjState } from '../site/src/projections/model';
import { P as W } from '../site/src/projections/words';
import { CASE_Q, P_LAST, Q_BEFORE, Q_LAST } from './proj-cases';

/*
 * FLOW1 (Rahul, 28-11-2026): "Initial choices should eliminate irrelevant choices for the selected scenario." One test per
 * rule of the CMA's and the projections' choice maps (site/src/cma/choices.ts, site/src/projections/choices.ts): the
 * ruled-out figures are typed FIRST, then the choice is made, and nothing ruled out may be offered, counted or printed.
 * The cases are the fictional ones already worked by hand: case K (site/src/cma/example.ts, tests/cma.test.ts) and cases
 * P and Q (tests/proj-cases.ts, tests/projections.test.ts). Every figure asserted is the engine's, with a second route here.
 */

const AUDITED: YearId[] = ['a1', 'a2', 'a3'];
const blank = (row: Record<HeadId, string>) => HEADS.every((h) => !row[h.id].trim());
const K: CmaState = exampleState(emptyState(2026));

describe('CMA: the choice map', () => {
  it('names every rule and what it rules out; only "No audited books yet" rules anything out', () => {
    expect(CMA_CHOICES.map((r) => r.when)).toEqual(['No audited books yet']);
    expect([...ruledOut('none')].sort()).toEqual(['ahead', 'books', 'reading', 'today']);
    for (const w of ['read', 'type', '', undefined] as const) expect(ruledOut(w).size, String(w)).toBe(0);
  });

  it('a running case with books: fitted hands back the very same state for every way that keeps them', () => {
    expect(fitted(K, 'type')).toBe(K);
    expect(fitted(K, 'read')).toBe(K);
    expect(fitted(K, '')).toBe(K);
    const placed = withAhead(K, {});
    expect(fitted(placed.s, 'type', placed.pencil)).toBe(placed.s);
  });

  it('is idempotent: fitted on its own result changes nothing', () => {
    const once = fitted(K, 'none');
    expect(once).not.toBe(K);
    expect(fitted(once, 'none')).toBe(once);
    // And the saved state is untouched: choosing back brings every typed figure back.
    expect(K.figures.a1.sales).toBe('3,00,00,000');
    expect(fitted(K, 'type')).toBe(K);
  });
});

describe('CMA rule: no audited books yet (books, the years ahead from them, the limit today, the reading)', () => {
  // Typed first: case K's three audited years, its estimate and projection in ink, and the limit today; then "none".
  const fit = fitted(K, 'none');

  it('the audited years and the limit today are blank; the borrower\'s own figures for the years ahead are kept (ink)', () => {
    for (const y of AUDITED) expect(blank(fit.figures[y]), y).toBe(true);
    expect(fit.existingLimit).toBe('');
    expect(fit.figures.est).toBe(K.figures.est);
    expect(fit.figures.proj).toBe(K.figures.proj);
  });

  it('nothing from the books is counted or printed: no reading by the books, no papers from them', () => {
    const p = preview(fit);
    expect(p.view).toBeUndefined();
    expect(p.needs.length).toBeGreaterThan(0);
    expect(cmaDoc(fit, p, '2026-11-28', false, 'none')).toBeUndefined();
    // The engine's input carries no audited year at all.
    const x = inputOf(fit);
    for (const y of AUDITED) expect(Object.keys(x.figures[y] ?? {}), y).toEqual([]);
    expect(x.existingLimit).toBeUndefined();
  });

  it('the limit is the first figure, from the sales expected alone (the engine\'s, worked twice)', () => {
    // Case K's projection sales 520 lakh = 5,20,00,000. Need 25% = 1,30,00,000; your 5% = 26,00,000; the rest the bank's part,
    // 1,30,00,000 − 26,00,000 = 1,04,00,000. Second route: (25% − 5%) × 5,20,00,000 = 20% × 5,20,00,000 = 1,04,00,000.
    const f = first(fit, {})!;
    expect(f.limit).toBe(10400000);
    expect(f.need).toBe(13000000);
    expect(f.margin).toBe(2600000);
  });

  it('the years ahead the books wrote as estimates are taken away, and their rules are not shown', () => {
    // The books typed first (a1-a3 only), the years ahead filled in pencil from them, then "none".
    const books: CmaState = { ...K, figures: { ...K.figures, est: emptyState(2026).figures.est, proj: emptyState(2026).figures.proj } };
    const placed = withAhead(books, {});
    expect(placed.ahead).toBeDefined();
    expect(Object.keys(placed.pencil).length).toBeGreaterThan(0);
    const f = fitted(placed.s, 'none', placed.pencil);
    for (const y of [...AUDITED, 'est', 'proj'] as YearId[]) expect(blank(f.figures[y]), y).toBe(true);
    expect(rulesFor('none', placed.ahead)).toEqual([]);
    // With the books kept, the same case shows its rules (no year ahead makes a loss, so neither rule on a loss).
    // The profit the tax sees follows the tax (LAW1, T6, T13).
    expect(rulesFor('type', placed.ahead).map((r) => r.id)).toEqual(AHEAD.rules.map((r) => r.id).filter((id) => id !== 'losses' && id !== 'otherIncome').flatMap((id) => (id === 'tax' ? [id, 'taxedAsBooked'] : [id])));
  });

  it('the stated assumption on the years says this case\'s own reason, with its source in the data file', () => {
    const none = assumptionsFor('none').find((a) => a.id === 'years')!;
    const kept = assumptionsFor('type').find((a) => a.id === 'years')!;
    expect(none.shown).not.toMatch(/three before the estimate are audited/);
    expect(none.shown).toMatch(/no audited books yet/);
    expect(none.reason).toMatch(/A new business has no audited year/);
    expect(kept.shown).not.toBe(none.shown);
    expect(kept).not.toHaveProperty('none');
    expect(none).not.toHaveProperty('source');
    expect(none).not.toHaveProperty('sure');
    const data = DATA.assumptions.find((a) => a.id === 'years') as { none?: { source?: string } };
    expect(data.none?.source).toMatch(/Forms II to VI/);
    // Every other stated assumption is the same for both ways.
    expect(assumptionsFor('none').filter((a) => a.id !== 'years')).toEqual(assumptionsFor('type').filter((a) => a.id !== 'years'));
  });
});

describe('CMA rule: the rule on a year\'s loss shows only when a year ahead makes one', () => {
  it('case K makes no loss ahead: the rule is not shown or printed', () => {
    const a = projectAhead(inputOf(K));
    expect('figures' in a && a.losses).toBeFalsy();
    expect(aheadRules('figures' in a ? a : undefined).some((r) => r.id === 'losses' || r.id === 'otherIncome')).toBe(false);
    // Two dropped without a loss, and the profit the tax sees added (LAW1, T6, T13).
    expect(aheadRules(undefined)).toHaveLength(AHEAD.rules.length - 1);
  });

  it('a fictional loss year (case K\'s 2025-26 with selling costs raised by 60 lakh): the rule is shown', () => {
    // K's 2025-26: 390 + 3 − (253 + 39 + 7) − 25 − (19 + 60) − 7 − 2.5 = −19.5 lakh before tax. The years ahead keep its
    // shape (selling costs at 79/390 of sales), so the estimate makes a loss too and the engine attaches `losses`.
    const sga = String(79 * 100000);
    const loss: CmaState = { ...K, figures: { ...K.figures, a3: { ...K.figures.a3, sga } } };
    const a = projectAhead(inputOf(loss));
    expect('figures' in a).toBe(true);
    const ahead = a as Exclude<typeof a, { needs: string[] } | { blocked: string }>;
    expect(ahead.losses?.length).toBeGreaterThan(0);
    expect(aheadRules(ahead).some((r) => r.id === 'losses')).toBe(true);
    expect(aheadRules(ahead).some((r) => r.id === 'otherIncome')).toBe(true);
    expect(rulesFor('type', ahead).some((r) => r.id === 'losses')).toBe(true);
    expect(rulesFor('none', ahead)).toEqual([]);
  });
});

describe('CMA: no term loan, so the DSCR and FACR are not counted', () => {
  // Case K with no term loan in any year: each year's term loan moved to capital (30 + 30, 30 + 24, 30 + 18, 30 + 12 and
  // 40 + 40 lakh), so every balance sheet still balances, and no term-loan interest or instalment.
  const cap: Record<YearId, number> = { a1: 60, a2: 54, a3: 48, est: 42, proj: 80 };
  const s: CmaState = { ...K, figures: Object.fromEntries((Object.keys(K.figures) as YearId[]).map((y) =>
    [y, { ...K.figures[y], termLoans: '0', tlDue12: '0', tlInterest: '0', capital: String(cap[y] * 100000) }])) as CmaState['figures'] };
  const lv = levelsOf(s)!;

  it('the three show their reason, and the verdict counts only those that apply, none "not worked out yet"', () => {
    for (const id of ['dscrAverage', 'dscrLowest', 'facr']) expect(lv.checks!.find((c) => c.id === id)!.worst, id).toMatch(/^No term loan/);
    // DESK-CMA: the limit within the MPBF, the closing cash and the net long-term funds stand beside the eight ratios, with the ISCR.
    const out = lv.checks!.filter((c) => /^No term loan/.test(c.worst ?? '')).map((c) => c.id);
    expect(out.sort()).toEqual(['dscrAverage', 'dscrLowest', 'facr']);
    expect(lv.checks).toHaveLength(12);
    expect(lv.counted).toBe(9);
    expect(lv.waiting).toBe(0);
    // Case K itself, with its term loan, counts all twelve.
    expect(levelsOf(K)!.counted).toBe(12);
  });
});

// ---- The projections ----

const text = (b: Record<HeadId, number>) => Object.fromEntries(HEADS.map((h) => [h.id, String(b[h.id])])) as Record<HeadId, string>;
const base = projEmpty(2026);
const P: ProjState = { ...base, audited: 'yes', borrower: 'proprietor', books: { ...base.books, last: text(P_LAST) }, estSales: '2.16 Cr', growth: '10' };
const Q: ProjState = { ...base, audited: 'no', borrower: 'firm', books: { before: text(Q_BEFORE), last: text(Q_LAST) }, growth: '10' };

describe('Projections: the choice map', () => {
  it('names its one rule: last year audited rules out the year before', () => {
    expect(PROJ_CHOICES.map((r) => r.when)).toEqual(['Last year’s books are audited']);
    expect([...projRuledOut(P)]).toEqual(['before']);
    expect(projRuledOut(Q).size).toBe(0);
    expect(projRuledOut(base).size).toBe(0);
  });

  it('fitted hands back the same state when nothing is ruled out, or nothing was typed there; and is idempotent', () => {
    expect(projFitted(Q)).toBe(Q);
    expect(projFitted(P)).toBe(P);
  });
});

describe('Projections rule: last year audited (the year before is not asked, counted or carried to the CMA)', () => {
  // Typed first: the year before (Q's), then last year's books answered as audited.
  const typed: ProjState = { ...P, books: { before: text(Q_BEFORE), last: text(P_LAST) } };
  const fit = projFitted(typed);

  it('the year before is blank as the answer leaves it; the saved state keeps it', () => {
    expect(blank(fit.books.before)).toBe(true);
    expect(fit.books.last).toBe(typed.books.last);
    expect(projFitted(fit)).toBe(fit);
    expect(typed.books.before.sales).toBe('18500000');
  });

  it('it is not counted: the limit is case P\'s own, as if it had never been typed', () => {
    // Case P's limit for 2027-28, 32,29,086 since main's PROJ1b (tests/projections-document.test.ts, worked in tests/projections.test.ts).
    expect(projPreview(typed).view!.limit.n).toBe(3229086);
    expect(projPreview(P).view!.limit.n).toBe(3229086);
  });

  it('it is not carried to the CMA the page fills', () => {
    const c = cmaFrom(typed, projPreview(typed).p);
    expect(blank(c.figures.a2)).toBe(true);
    expect(c.figures.a3.sales).toBe('20000000');
    // Unaudited, the year before is asked, so it goes over.
    expect(cmaFrom(Q, projPreview(Q).p).figures.a2.sales).toBe('18500000');
  });
});

describe('Projections: the net profit line says what the engine computes', () => {
  it('after tax: case P\'s last year 10,95,000, never the 14,60,000 before it', () => {
    // Before tax: 2,00,50,000 (sales and other income) − 1,30,00,000 − 20,00,000 − 6,00,000 − 14,00,000 − 10,00,000
    //   − 3,50,000 − 2,40,000 = 14,60,000; less tax 3,65,000 = 10,95,000.
    // Second route: gross profit 2,00,00,000 − 1,56,00,000 = 44,00,000; − 14,00,000 − 10,00,000 − 5,90,000 + 50,000
    //   − 3,65,000 = 10,95,000.
    expect(W.netProfit).toMatch(/after tax/);
    expect(booksTotals(P, 'last').netProfit).toBe(1095000);
  });
});

describe('Projections: a change that cannot apply is not offered', () => {
  it('no drawings to lower: "Lower drawings" is neither a fix nor "not enough alone"', () => {
    // Case Q on thinner capital, 1,00,000 not 5,00,000 (cash 1,00,000 not 5,00,000, so both sides fall by 4,00,000 and the
    // balance sheet still balances), with drawings already at 0% of profit: it still misses TOL/TNW (and, since main's
    // PROJ1b, the current ratio too).
    const thin = { ...CASE_Q, drawingsPct: 0, past: { ...CASE_Q.past, last: { ...Q_LAST, capital: 100000, cash: 100000 } } };
    const fx = projFixes(thin)!;
    expect(fx.missed).toContain('tolTnw');
    expect(fx.fixes.map((f) => f.id)).not.toContain('drawingsPct');
    expect(fx.cannot).not.toContain('drawingsPct');
    // Case Q using no bank borrowing at all: "Less bank borrowing" is not weighed either.
    const none = projFixes({ ...CASE_Q, bankWc: 0 })!;
    expect(none.missed.length).toBeGreaterThan(0);
    expect([...none.fixes.map((f) => f.id), ...none.cannot]).not.toContain('bankWc');
    // With drawings to lower, the lever applies (it is a fix or falls short, either way it is weighed).
    const full = projFixes(CASE_Q)!;
    expect([...full.fixes.map((f) => f.id), ...full.cannot]).toContain('drawingsPct');
  });
});

describe('Projections: no term loan, so the DSCR and FACR are not counted', () => {
  // Case P with no term loan: the 24,00,000 of it moved to capital (15,00,000 + 24,00,000 = 39,00,000), so the balance
  // sheet still balances, and no term-loan interest.
  const last = { ...P_LAST, termLoans: 0, tlDue12: 0, tlInterest: 0, capital: 3900000 };
  const s: ProjState = { ...P, books: { ...P.books, last: text(last) } };
  const v = projPreview(s).view!;

  it('each reads "Not counted" with its reason, never a figure or "Not read yet"', () => {
    for (const id of ['dscrAverage', 'dscrLowest', 'facr']) {
      const k = v.checks.find((c) => c.id === id)!;
      expect(k, id).toBeDefined();
      expect(k.verdict, id).toBe('na');
      expect(k.worst, id).toBe('');
      expect(k.na, id).toMatch(/No term loan/);
    }
    expect(v.checks.some((c) => c.worst === '0.00')).toBe(false);
    expect(v.verdict).not.toMatch(/not worked out yet/i);
  });

  it('the papers say "Not applicable"', () => {
    const d = projDoc({ ...s, doc: { name: 'Sample Metals', lender: '', preparedBy: '' } }, projPreview(s), '2026-11-28')!;
    const cells = d.parts.flatMap((p) => p.blocks).flatMap((b) => (b.kind === 'table' ? b.table.rows : [])).flatMap((r) => r.cells.map((c) => c.text));
    expect(cells.filter((t) => t === 'Not applicable').length).toBeGreaterThanOrEqual(3);
    expect(cells).not.toContain('Not read yet');
  });
});

describe('CMA: the red verdict’s gap is the engine’s figure (rule 12, RC2b)', () => {
  // The example's projected year: borrow exactly the limit by the turnover method, the cash moving with it so the net
  // working capital, and so the limit, stay as they were; then 16 L more.
  const limitOf = (s: CmaState) => preview(s).view?.limits.find((l) => l.key === 'limit')?.n as number;
  const borrowing = (s: CmaState, n: number): CmaState => {
    const p = s.figures.proj, was = amountOf(p.bankWc) as number, cash = amountOf(p.cash) as number;
    return { ...s, figures: { ...s.figures, proj: { ...p, bankWc: inr(n, 2), cash: inr(cash + n - was, 2) } } };
  };
  const lim = limitOf(K);

  it('a plan equal to the limit shows no gap', () => {
    const at = borrowing(K, lim), v = preview(at).view;
    expect(limitOf(at)).toBeCloseTo(lim, 2);
    expect(v?.over).toBeUndefined();
  });

  it('a plan 16 L above it shows the engine’s 16 L', () => {
    const at = borrowing(K, lim + 1600000), v = preview(at).view;
    expect(limitOf(at)).toBeCloseTo(lim, 2);
    expect(v?.over).toBe('₹16.00 lakh'); // in its own unit to two places, never ₹0.16 crore (POL3)
  });
});
