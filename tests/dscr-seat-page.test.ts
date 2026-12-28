/** DESK-DSCR: an arrangement written into the answers reads back as the very case the engine tried, on the books' walk, a
 * plan's one figure, an estimate and years typed one by one; the audited books stay as typed. */
import { describe, expect, it } from 'vitest';
import { seatRead, withDscrSeat, type DscrSeat } from '../engine/dscr-seat';
import { dscrCaseOf, setOf, type State } from '../site/src/dscr/model';
import { DSCR_EXAMPLES, MACHINE, running } from '../site/src/dscr/examples';
import { exampleCase, writeAhead } from '../site/src/dscr/worked';
import { applyDscrSeat, effectsOf, movesOf, trim } from '../site/src/dscr/seat';

const books = running(MACHINE, '2027-01').s;
const plan = exampleCase('2027-01').s;
const CASES: [string, State][] = [
  ['books, a growth', books],
  ['books, an estimate', writeAhead(books, { by: 'estimate', estimate: '32,00,000', growth: '' })],
  ['the example', plan],
  ...DSCR_EXAMPLES.map((e, i): [string, State] => [`example ${i + 1}`, (e.make('2027-01') as { s: State }).s]),
];
const SEATS: DscrSeat[] = [
  { amount: 1500000 }, { ratePct: 9.35 }, { tenure: 96 }, { tenure: 84, moratorium: 6 }, { style: 'stepped' }, { style: 'equal-principal' },
  { profit: 4100000 }, { growth: 4.5 }, { profit: 4100000, growth: 7.25 }, { drawings: 40000 },
  { amount: 2100000, ratePct: 10.5, tenure: 90, moratorium: 3, style: 'emi', profit: 3900000, growth: 6, drawings: 25000 },
];
const near = (a: unknown, b: unknown) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1 : JSON.stringify(a ?? 0) === JSON.stringify(b ?? 0));

describe('an arrangement written back', () => {
  it.each(CASES)('%s reads as the case tried', (_n, s) => {
    const c = dscrCaseOf(s)!;
    expect(c).toBeDefined();
    let tried = 0;
    for (const seat of SEATS) {
      if (seat.drawings !== undefined && s.borrower === 'company') continue;
      const want = withDscrSeat(c, seat);
      if (!want) continue;
      const out = applyDscrSeat(s, seat), got = dscrCaseOf(out.s)!;
      tried++;
      expect(got, JSON.stringify(seat)).toBeDefined();
      for (const k of ['amount', 'ratePct', 'moratoriumMonths', 'instalments', 'style', 'frequency'] as const) expect(got.loan[k], `${JSON.stringify(seat)} ${k}`).toEqual(want.loan[k]);
      got.proj.slice(0, got.shown).forEach((y, i) => { for (const k of ['pbdit', 'drawings', 'interestOther', 'depreciation'] as const) expect(near(y[k], want.proj[i][k]), `${JSON.stringify(seat)} ${y.fy} ${k}: ${y[k]} against ${want.proj[i][k]}`).toBe(true); });
      // Written, the sliders stand at what was set.
      expect(Object.keys(trim(got, seat)).filter((k) => !near(seat[k as 'amount'], seatRead(got)[k as 'amount']))).toEqual([]);
      expect(out.changes).toEqual(movesOf(c, seat));
      if (s.past) expect(out.s.past).toEqual(s.past);
    }
    expect(tried).toBeGreaterThan(5);
  });
  it('the books stand under a set profit, and it falls away once they are answered again', () => {
    const { s } = applyDscrSeat(books, { profit: 4100000 });
    expect(s.cells.pbdit).toEqual(books.cells.pbdit);
    expect(setOf(s)?.profit).toBe(4100000);
    const again = writeAhead(s, { by: 'growth', estimate: '', growth: '3' });
    expect(setOf(again)).toBeUndefined();
    expect(dscrCaseOf(again)!.proj[0].pbdit).toBe(dscrCaseOf(writeAhead(books, { by: 'growth', estimate: '', growth: '3' }))!.proj[0].pbdit);
  });
  it('what follows names the instalment and the interest', () => {
    const c = dscrCaseOf(books)!;
    expect(effectsOf(c, { amount: 1000000 }).map((e) => e.key)).toEqual(expect.arrayContaining(['level', 'interest', 'service']));
    expect(effectsOf(c, {})).toEqual([]);
  });
});
