/**
 * The CMA's two ways are one form in heads (MODE4c; Rahul, ledger UX-24; the DSCR the pattern, tests/dscr-ways.test.ts).
 * What the page relies on, held here:
 *
 *   A. the same answers typed through Simple's boxes (the books card, the gaps card, the one sales box) and through
 *      Professional's grids land as one state, in whatever order the boxes are met, and the engine reads the same figures
 *      from it, Simple or Professional, for every worked case and every way in;
 *   B. what is left under each head is the same list both ways; only the box that answers it differs, and each box named
 *      is one the way in hand draws, or one of Professional's (a tap there turns Professional on);
 *   C. each head's line counts every box Professional adds there, and moves from assumed to the reader's when one is typed;
 *   D. a draft the old page kept comes back with the same figures and opens at the head that holds its next question, or
 *      at the answer once nothing is left; an old Professional draft with books and no way chosen comes back as typed.
 *
 * Every figure compared is the engine's own (`preview`, `first`), worked from the same facts two ways. The page's side
 * (the heads drawn, the pill, the reload) is the site check's (scripts/site-check.mjs, "MODE4c").
 */
import { describe, expect, it } from 'vitest';
import { HEADS, type HeadId, type YearId } from '../engine/cma';
import { first, withAhead, type Pencil } from '../site/src/cma/ahead';
import { fitted, type CmaWay } from '../site/src/cma/choices';
import { CMA_HOME } from '../site/src/cma/home-case';
import { cellInto, keptWay, leftOf, moreOf, openAt, salesInto, stopsOf, waitsOn, type Lefts, type Stop } from '../site/src/cma/heads';
import { levelsOf } from '../site/src/cma/levers';
import { emptyState, exampleState, preview, tidyAmount, type CmaState } from '../site/src/cma/model';

type Both = { s: CmaState; pencil: Pencil };
const AUDITED: YearId[] = ['a1', 'a2', 'a3'];
const LATEST: YearId = 'a3';
/** The worked cases: K (site/src/cma/example.ts, worked by hand in tests/cma.test.ts) and W (home-case.ts, tests/home-story.test.ts). */
const CASES: [string, CmaState][] = [['K', exampleState(emptyState(2026))], ['W', CMA_HOME]];
const WAYS: CmaWay[] = ['type', 'read', 'none'];

/** The page's effect after every change: the years ahead refilled in pencil, never over a figure typed (Front.tsx `placed`). */
const settle = (b: Both): Both => { const r = withAhead(b.s, b.pencil); return { s: r.s, pencil: r.pencil }; };
const put = (b: Both, f: (s: CmaState) => CmaState): Both => settle({ s: f(b.s), pencil: b.pencil });

/** What the page reads from the answers, as Front.tsx works it: the state the way leaves, the engine's reading, what is left. */
function page(b: Both, way: CmaWay | '', pro: boolean, reading = false) {
  const fit = fitted(b.s, way, b.pencil);
  const shown = fit === b.s ? withAhead(b.s, b.pencil) : withAhead(fit, {});
  const ink = fit === b.s ? b.pencil : {};
  const books = !!shown.ahead;
  const noToday = books && !fit.existingLimit.trim();
  const p = preview(noToday ? { ...fit, existingLimit: '0' } : fit);
  const pAll = noToday ? preview(fit) : p;
  const lv = pAll.view && !pAll.blocked ? levelsOf(fit) : undefined;
  const lefts = leftOf({ fit, way, pro, whole: books, ahead: shown.needs, needs: pAll.needs, waits: waitsOn(lv), reading: reading && way === 'read' && !pro });
  return { fit, p, pAll, lefts, one: books ? undefined : first(fit, ink) };
}
/** The figures a reader sees: the reading's limits and key lines, the forms, what is still needed, the first figure. */
const figures = (x: ReturnType<typeof page>) => ({
  needs: x.pAll.needs, blocked: x.pAll.blocked, limits: x.p.view?.limits, key: x.pAll.view?.key, tables: x.pAll.view?.tables.map((t) => t.rows.map((r) => r.values)),
  first: x.one && { limit: x.one.limit },
});
const whats = (l: Lefts) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.map((x) => x.what)]));

/** Simple: the latest year on the books card, the earlier years on the gaps card, the one sales box, then the limit. */
function bySimple(c: CmaState, way: CmaWay): Both[] {
  let b = settle({ s: emptyState(c.startYear), pencil: {} });
  const steps = [b];
  if (way !== 'none') {
    for (const h of HEADS) b = put(b, (s) => cellInto(s, LATEST, h.id, tidyAmount(c.figures[LATEST][h.id])));
    steps.push(b);
    for (const y of AUDITED.filter((x) => x !== LATEST)) for (const h of HEADS) b = put(b, (s) => cellInto(s, y, h.id, tidyAmount(c.figures[y][h.id])));
    steps.push(b);
  }
  b = put(b, (s) => salesInto(s, c.figures.proj.sales));
  steps.push(b);
  if (way !== 'none') {
    b = put(b, (s) => ({ ...s, existingLimit: c.existingLimit, loanCase: c.loanCase }));
    steps.push(b);
  }
  return steps;
}
/** Professional: the books' grid a year at a time from the oldest, the sales in the years ahead's grid, then the limit. */
function byPro(c: CmaState, way: CmaWay): Both[] {
  let b = settle({ s: emptyState(c.startYear), pencil: {} });
  const steps = [b];
  if (way !== 'none') {
    for (const y of AUDITED) { for (const h of HEADS) b = put(b, (s) => cellInto(s, y, h.id, tidyAmount(c.figures[y][h.id]))); steps.push(b); }
  }
  // 'none' in Professional asks the sales in Simple's box (its years ahead's grid rests on the books).
  b = put(b, (s) => (way === 'none' ? salesInto(s, c.figures.proj.sales) : cellInto(s, 'proj', 'sales' as HeadId, tidyAmount(c.figures.proj.sales))));
  steps.push(b);
  if (way !== 'none') {
    b = put(b, (s) => ({ ...s, existingLimit: c.existingLimit, loanCase: c.loanCase }));
    steps.push(b);
  }
  return steps;
}

describe('the CMA: one form in heads, two ways (MODE4c)', () => {
  it('A: the same answers through Simple\'s boxes and Professional\'s grids are one state, with the same figures, for every worked case and way', () => {
    for (const [id, c] of CASES) for (const way of WAYS) {
      const simple = bySimple(c, way).at(-1)!, pro = byPro(c, way).at(-1)!;
      expect(pro.s, `${id} ${way}`).toEqual(simple.s);
      expect(pro.pencil, `${id} ${way}`).toEqual(simple.pencil);
      const a = figures(page(simple, way, false)), b = figures(page(pro, way, true));
      expect(b, `${id} ${way}`).toEqual(a);
      // Every way that keeps the books reads them whole; with none, the first figure from the sales alone.
      if (way === 'none') expect(a.first?.limit, `${id} ${way}`).toBeGreaterThan(0);
      else expect(a.limits?.length, `${id} ${way}`).toBeGreaterThan(0);
    }
  });

  it('A: the sales typed as lakh or crore in Simple\'s box are the same state as the figure in Professional\'s cell', () => {
    const s = emptyState(2026);
    for (const t of ['5.2 Cr', '520 L', '5,20,00,000', '52000000']) expect(salesInto(s, t), t).toEqual(cellInto(s, 'proj', 'sales' as HeadId, tidyAmount(t)));
    // Clearing the box clears the cell: never a 0 standing for a fact not given (CLAUDE.md 14).
    expect(salesInto(salesInto(s, '5.2 Cr'), '  ').figures.proj.sales).toBe('');
  });

  it('B: what is left under each head is one list both ways, and each box named is the way\'s own or Professional\'s', () => {
    const simpleOnly = /^(cma-gap-|read$|cma-books-balance$)/;
    for (const [id, c] of CASES) for (const way of WAYS) for (const steps of [bySimple(c, way), byPro(c, way)]) for (const b of steps) {
      const s = page(b, way, false), p = page(b, way, true);
      expect(whats(p.lefts), `${id} ${way}`).toEqual(whats(s.lefts));
      for (const l of Object.values(p.lefts).flat()) expect(simpleOnly.test(l.to ?? ''), `${id} ${way} ${l.to}`).toBe(false);
      for (const l of s.lefts.books) expect(/^(cma-gap-|read|read-file|cma-books-balance|fld-cma-a3-|fld-cma-intangibles-)/.test(l.to ?? ''), `${id} ${way} ${l.to}`).toBe(true);
      // No head the way leaves out holds anything: with no books, nothing under the books or the limit.
      for (const stop of ['figures', 'books', 'sales', 'limit', 'check'] as Stop[]) if (!stopsOf(way).includes(stop)) expect(s.lefts[stop], `${id} ${way} ${stop}`).toEqual([]);
    }
    // With a statement open in Simple's reader, its own boxes ask the gaps: the same list, every box the reader.
    const [, k] = CASES[0];
    const half = put(settle({ s: emptyState(2026), pencil: {} }), (s) => cellInto(s, LATEST, 'sales' as HeadId, k.figures[LATEST].sales));
    const open = page(half, 'read', false, true), shut = page(half, 'read', false);
    expect(whats(open.lefts)).toEqual(whats(shut.lefts));
    expect(open.lefts.books.length).toBeGreaterThan(0);
    expect(open.lefts.books.every((l) => l.to === 'read')).toBe(true);
    expect(shut.lefts.books.every((l) => l.to?.startsWith('cma-gap-'))).toBe(true);
  });

  it('C: each head\'s line counts every box Professional adds there, and a box typed moves to the reader\'s', () => {
    const boxes = (stop: Stop, way: CmaWay) => ({ figures: 2, books: way === 'none' ? 0 : 2, sales: way === 'none' ? 0 : 1, limit: 3, check: 0 })[stop];
    for (const [id, c] of CASES) for (const way of WAYS) {
      const b = bySimple(c, way).at(-1)!;
      const pencil = Object.keys(b.pencil).length;
      for (const stop of stopsOf(way)) {
        const m = moreOf(stop, b.s, { way, today: c.startYear, pencil });
        expect(m.assumed + m.yours + m.optional, `${id} ${way} ${stop}`).toBe(boxes(stop, way));
      }
    }
    const [, k] = CASES[0];
    const s = bySimple(k, 'type').at(-1)!.s;
    const was = moreOf('limit', s, { way: 'type', today: 2026, pencil: 0 }), now = moreOf('limit', { ...s, quasi: true }, { way: 'type', today: 2026, pencil: 0 });
    expect([now.assumed, now.yours]).toEqual([was.assumed - 1, was.yours + 1]);
  });

  it('D: a draft the old page kept comes back with its figures and opens where its next question is', () => {
    for (const [id, c] of CASES) for (const way of WAYS) {
      const steps = bySimple(c, way);
      for (const b of steps) {
        // The draft as the device keeps it (`useKept`: JSON, the same shape and key as before MODE4c).
        const kept: Both = JSON.parse(JSON.stringify(b));
        expect(figures(page(kept, way, false)), `${id} ${way}`).toEqual(figures(page(b, way, false)));
        const at = openAt(stopsOf(way), page(kept, way, false).lefts);
        const l = page(kept, way, false).lefts;
        if (at === 'check') expect(stopsOf(way).every((x) => !l[x].length), `${id} ${way}`).toBe(true);
        else expect(l[at].length, `${id} ${way} ${at}`).toBeGreaterThan(0);
      }
      // A whole case opens at the answer. With no books, a draft without sales opens at the sales; with books, one with
      // a box of the latest year blank opens at the books, and one without today's limit at the limit. (With the books whole, the
      // sales left blank come back in pencil from them, the stated assumption on the years ahead, as before MODE4c.)
      const whole = steps.at(-1)!;
      expect(openAt(stopsOf(way), page(whole, way, false).lefts), `${id} ${way}`).toBe('check');
      if (way === 'none') expect(openAt(stopsOf(way), page(settle({ ...whole, s: salesInto(whole.s, '') }), way, false).lefts), id).toBe('sales');
      else {
        const part = settle({ ...steps[1], s: cellInto(steps[1].s, LATEST, 'debtors' as HeadId, '') });
        expect(openAt(stopsOf(way), page(part, way, false).lefts), `${id} ${way}`).toBe('books');
        expect(openAt(stopsOf(way), page(settle({ ...whole, s: { ...whole.s, existingLimit: '' } }), way, false).lefts), `${id} ${way}`).toBe('limit');
      }
    }
  });

  it('D: an old Professional draft with books typed and no way chosen comes back as typed, its figures as they were', () => {
    for (const [id, c] of CASES) {
      const b = settle({ s: c, pencil: {} });
      expect(keptWay('', b.s), id).toBe('type');
      expect(figures(page(b, keptWay('', b.s), true)), id).toEqual(figures(page(b, 'type', true)));
      expect(openAt(stopsOf('type'), page(b, 'type', false).lefts), id).toBe('check');
      // A way chosen is never changed; a draft with no books typed is still asked where its figures are.
      for (const way of WAYS) expect(keptWay(way, b.s), `${id} ${way}`).toBe(way);
      expect(keptWay('', salesInto(emptyState(c.startYear), c.figures.proj.sales))).toBe('');
      expect(keptWay('', emptyState(c.startYear))).toBe('');
    }
  });
});
