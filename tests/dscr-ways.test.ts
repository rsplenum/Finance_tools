/**
 * The DSCR's two ways are one form (MODE4; Rahul, ledger UX-24, the project report the pattern: MODE3). What the page
 * relies on, held here:
 *
 *   A. the answers are one shape whichever view is on; a draft kept with Professional on is carried over with no figure moved;
 *   B. a Professional box left as it is holds the engine's assumption: putting it back changes no figure;
 *   C. a figure typed over an assumption is used and counted the reader's, and Put it back brings the assumption's figures back;
 *   D. the lines that count what Simple leaves out add up to the boxes Professional adds;
 *   E. no figure has two boxes: a question the reader answered another way in Professional is put away, and the row skips
 *      the cells a question's box holds.
 *
 * Every figure compared is the engine's own (`previewOf`), worked on the same facts two ways. The page's side (the heads
 * drawn, the pill, the reload) is the site check's (scripts/site-check.mjs, "MODE4").
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { blankCase, factText, previewOf, unanswered, type Case } from '../site/src/dscr/worked';
import { withBorrower, type State } from '../site/src/dscr/model';
import { canon, extrasOf, factsUnder, HEADS, hiddenFacts, leftOf, moreOf, proOnly, skipOf, slotsOf, SLOTS, boxesUnder } from '../site/src/dscr/heads';

const MONTH = '2026-10';
/** The figures a reader sees: the answer's ratios, the verdict and each year's statement. */
const figures = (s: State) => { const p = previewOf(s); return { average: p.average, lowest: p.lowest, verdict: p.verdict?.text, needs: p.needs, lines: p.statement?.lines.map((l) => [l.id, l.values]) }; };
const cases = () => DSCR_EXAMPLES.map((e) => [e.case.id, e.make(MONTH)] as const);

describe('the DSCR: one form, two ways (MODE4)', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T10:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });

  it('A: one shape of answers: carrying a case over moves no figure, for every worked case', () => {
    for (const [id, c] of cases()) {
      const kept = canon(c);
      expect(kept, id).toEqual(c);
      expect(figures(kept.s), id).toEqual(figures(c.s));
      // Carried over once, it stays as it is: the pill never rewrites an answer.
      expect(canon(kept), id).toEqual(kept);
    }
  });

  it('A: a draft kept with Professional on comes back with the same figures, the view dropped', () => {
    for (const [id, c] of cases()) {
      // The old Professional page marked every question the reader's; a question it held no figure for is open again.
      const old = { ...c, mine: [...c.mine, 'growth', 'depreciation', 'interest'] as Case['mine'], pro: true };
      const kept = canon(old);
      expect('pro' in kept, id).toBe(false);
      expect(kept.s, id).toEqual(c.s);
      expect(figures(kept.s), id).toEqual(figures(c.s));
      expect(kept.mine.every((f) => factText(kept.s, f).trim() !== ''), id).toBe(true);
      // Every question that held a figure is still the reader's.
      expect(c.mine.filter((f) => factText(c.s, f).trim()).every((f) => kept.mine.includes(f)), id).toBe(true);
    }
  });

  it('B: a box left as it is holds what the engine uses: Put it back changes no figure', () => {
    for (const [id, c] of cases()) {
      const was = figures(c.s);
      for (const slot of slotsOf(c.s).filter((x) => !x.mine(c.s))) {
        const s = slot.back(c.s);
        if (s !== c.s) expect(figures(s), `${id} ${slot.id}`).toEqual(was);
      }
    }
    // A blank case of each borrower: nothing typed, so every box is the engine's own.
    for (const who of ['proprietor', 'firm', 'company', 'llp']) {
      const s = withBorrower(blankCase(MONTH).s, who);
      expect(extrasOf(s).filter((x) => x.mine).map((x) => x.id), who).toEqual([]);
    }
  }, 60_000);

  it('C: a figure typed over an assumption is used, counted the reader\'s, and Put it back brings the assumption back', () => {
    const [, asha] = cases()[0];
    const typed: [string, (s: State) => State][] = [
      ['target', (s) => ({ ...s, target: { average: '1.75', minimum: '1.40' } })],
      ['interest', (s) => ({ ...s, modes: { ...s.modes, interestOther: 'same' } })],
      ['drawings', (s) => ({ ...withBorrower(s, 'proprietor'), drawings: '50,000' })],
    ];
    for (const [id, f] of typed) {
      const base = id === 'drawings' ? withBorrower(asha.s, 'proprietor') : asha.s, s = f(base);
      const slot = SLOTS.find((x) => x.id === id)!;
      expect(slot.applies(s), id).toBe(true);
      expect([slot.mine(base), slot.mine(s)], id).toEqual([false, true]);
      expect(extrasOf(s).find((x) => x.id === id)?.mine, id).toBe(true);
      // Used: the answer moves with it.
      expect(figures(s), id).not.toEqual(figures(base));
      // Put back: the assumption's figures again, to the paisa.
      expect(slot.mine(slot.back(s)), id).toBe(false);
      expect(figures(slot.back(s)), id).toEqual(figures(base));
    }
  });

  it('D: each head\'s line counts every box Professional adds there, and only those', () => {
    for (const [id, c] of cases()) {
      const list = extrasOf(c.s);
      let n = 0;
      for (const [head] of HEADS) {
        const m = moreOf(list, head), at = slotsOf(c.s, head);
        expect(m.assumed + m.yours + m.optional, `${id} ${head}`).toBe(at.length);
        n += at.length;
      }
      expect(n, id).toBe(slotsOf(c.s).length);
      for (const x of slotsOf(c.s)) expect(proOnly(c.s, x.id), `${id} ${x.id}`).toBe(true);
      // The walk's questions are on both views: never counted as Professional's alone.
      for (const f of factsUnder(c.s, 'business').filter((f) => !SLOTS.some((x) => x.id === f))) expect(proOnly(c.s, f), `${id} ${f}`).toBe(false);
      // What is left under each head is what is left in all.
      const left = leftOf(c);
      expect(Object.values(left).reduce((a, b) => a + b, 0), id).toBe(unanswered(c).length);
    }
  });

  it('E: no figure has two boxes', () => {
    const s = blankCase(MONTH).s;
    // The way the walk asks: its boxes hold the profit, the depreciation and the interest; the rows skip those cells.
    expect(hiddenFacts(s)).toEqual([]);
    expect([...skipOf(s)].sort()).toEqual(['depreciation:0', 'interestOther:0', 'pbdit:0', 'pbdit:rate']);
    // The profit given year by year in Professional: the walk's profit and growth are put away, the row holds every cell.
    const rows = { ...s, modes: { ...s.modes, pbdit: 'years' as const } };
    expect(hiddenFacts(rows).filter((f) => f === 'profit' || f === 'growth')).toEqual(['profit', 'growth']);
    expect(skipOf(rows).has('pbdit:0')).toBe(false);
    expect(boxesUnder(rows, 'business')).not.toContain('profit');
    expect(boxesUnder(s, 'business')).toContain('profit');
  });
});
