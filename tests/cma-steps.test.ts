import { describe, expect, it } from 'vitest';
import { HEADS, yearName, type HeadId } from '../engine/cma';
import { BOOK_IDS, BOOK_STEPS, bookOf, leftOf, openAt, stopsOf } from '../site/src/cma/heads';
import { columnsOf, emptyState, exampleState, type CmaState } from '../site/src/cma/model';

/*
 * FLOW3 (D-UX-433): the CMA's 25-box books become eight steps by the accounts' own sections, as the step demo has them
 * (docs/design-reference/step-demos/README.md, CMA). Each head is asked in exactly one step, each blank box is named
 * under the step that holds it, and the walk is 12 steps, 13 when reading, 3 with no audited books.
 */
const base = (): CmaState => emptyState(2026);
const lefts = (s: CmaState, way: 'read' | 'type' | 'none' | '') => leftOf({ fit: s, way, pro: false, whole: false, needs: [], waits: [] });

describe('the CMA books in eight steps', () => {
  it('asks every one of the 25 heads in exactly one step, in the accounts’ order', () => {
    const asked = BOOK_STEPS.flatMap((b) => [...b.heads]);
    expect(asked.length).toBe(HEADS.length);
    expect(new Set(asked)).toEqual(new Set(HEADS.map((h) => h.id)));
    expect(BOOK_STEPS.filter((b) => b.part === 'pl').flatMap((b) => b.heads).slice(0, 2)).toEqual(['sales', 'otherIncome']);
  });

  it('walks 12 steps typed, 13 reading (a step for the file) and 3 with no books', () => {
    expect(stopsOf('type')).toEqual(['figures', ...BOOK_IDS, 'sales', 'limit', 'check']);
    expect(stopsOf('type').length).toBe(12);
    expect(stopsOf('read').length).toBe(13);
    expect(stopsOf('read')[1]).toBe('statement');
    expect(stopsOf('none')).toEqual(['figures', 'sales', 'check']);
    expect(stopsOf('').length).toBe(12);
  });

  it('names each blank box of the latest year under the step that asks it', () => {
    const l = lefts(base(), 'type');
    for (const b of BOOK_STEPS) expect(l[b.id].map((x) => x.to)).toEqual(b.heads.map((h) => `fld-cma-a3-${h}`));
    // Typed in b-in, the step is then clear and the walk opens on the costs.
    const s = base();
    s.figures.a3 = { ...s.figures.a3, sales: '1,00,00,000', otherIncome: '0' };
    expect(openAt(stopsOf('type'), lefts(s, 'type'))).toBe('b-cost');
  });

  it('waits on the file, not on 25 boxes, when reading and nothing is read yet', () => {
    const l = lefts(base(), 'read');
    expect(l.statement.map((x) => x.to)).toEqual(['read-file']);
    expect(BOOK_IDS.every((b) => l[b].length === 0)).toBe(true);
  });

  it('routes the engine’s needs beyond a blank box to their own step', () => {
    const K = exampleState(base()), a3 = columnsOf(K.startYear).find((c) => c.id === 'a3')!, y = yearName(a3.fy, a3.kind);
    const l = leftOf({ fit: K, way: 'type', pro: false, whole: true, waits: [],
      needs: [`${y}: the balance sheet does not balance`, `${y}: more term loan due within 12 months than owed`, `${y}: intangible assets`] });
    expect(l['b-current'].map((x) => x.to)).toContain('cma-books-balance-a3');
    expect(l['b-loans'].map((x) => x.to)).toContain('fld-cma-a3-tlDue12');
    expect(l['b-fixed'].map((x) => x.to)).toContain('fld-cma-intangibles-a3');
  });

  it('puts an earlier year’s blank head under its own step too', () => {
    const s = base();
    s.figures.a2 = { ...s.figures.a2, stock: '5,00,000' };
    const l = lefts(s, 'type');
    expect(l[bookOf('debtors' as HeadId)].some((x) => x.to === 'fld-cma-a2-debtors')).toBe(true);
  });
});
