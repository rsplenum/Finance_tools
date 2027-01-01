/** The repayment schedule page's cash way (UX-124): the boxes read, the answer said, and every button doing what it says. */
import { describe, expect, it } from 'vitest';
import { cashMost, holds } from '../engine/cash-most';
import { cashPhases, cashWays, flatRate, withWay } from '../engine/cash-ways';
import { asPaid, isSchedule, repaymentSchedule, type Schedule } from '../engine/schedule';
import { cashRow, cashSaid, rowGap, streamsOf, takeWay, type CashRow } from '../site/src/schedule/cash';
import { heroOf, notFit } from '../site/src/schedule/hero';
import { choose, ENTRIES, SHAPE_PLAN } from '../site/src/schedule/library';
import { answerOf, blank, planOf, viewOf, type Answer, type Facts } from '../site/src/schedule/model';
import { mostSaid, mostTake, takeMove } from '../site/src/schedule/most';

const row = (x: Partial<CashRow>): CashRow => ({ ...cashRow(), ...x });
const facts = (x: Partial<Facts>): Facts => ({ ...blank(), rate: '7.85', tenure: '360', holiday: '60', holidayInterest: 'paid', every: '1', kind: 'cash', take: 'soonest', ...x });
const RAHUL = [row({ amount: '5 L', for: '120' }), row({ amount: '4.13 L', for: '180' })];
const answer = (f: Facts): Answer => { const a = answerOf(f); if ('needs' in a) throw new Error(`still needs ${a.needs}`); return a; };
const made = (f: Facts): Schedule => { const s = repaymentSchedule(planOf(f)); if (!isSchedule(s)) throw new Error(`still needs ${s.needs}`); return s; };
const LATER = [row({ amount: '30000' }), row({ what: 'freed', amount: '40000', left: '18' }), row({ what: 'rent', amount: '60000', from: '37' })];
const CASES: [string, Facts][] = [
  ['one after another', facts({ amount: '6.5 Cr', cash: RAHUL })],
  ['sources that start and stop', facts({ amount: '90 L', rate: '9', tenure: '120', holiday: '', holidayInterest: '' as Facts['holidayInterest'], cash: LATER })],
  ['interest added', facts({ amount: '6.5 Cr', holidayInterest: 'added', cash: RAHUL })],
  ['a cushion', facts({ amount: '6.14 Cr', cover: '25', cash: RAHUL })],
  ['a harvest', facts({ amount: '40 L', rate: '9', tenure: '60', holiday: '', every: '6', start: '2027-05', cash: [row({ what: 'season', amount: '2 L', months: [4, 10, 11] })] })],
  ['one’s own principal', facts({ amount: '6.5 Cr', take: 'own', cash: RAHUL, runs: [{ count: '120', amount: '1 L' }, { count: '180', amount: '1.5 L' }] })],
];

describe('the sources of cash, read from the boxes', () => {
  it('one starts where the last ends, an EMI frees its cash after its last, a later start stands', () => {
    expect(streamsOf(RAHUL, 60, 360)).toEqual([{ what: 'income', amount: 500000, from: 61, to: 180 }, { what: 'income', amount: 413000, from: 181 }]);
    expect(streamsOf(LATER, 0, 120).map((s) => s?.from)).toEqual([1, 19, 37]);
  });
  it('names the one box that is missing, with its source', () => {
    const gap = (rows: CashRow[]) => rowGap(rows, streamsOf(rows, 0, 60));
    expect(gap([row({ amount: '5 L' })])).toBeUndefined();
    expect(gap([row({ for: '12' })])?.[1]).toBe('fld-cash-0-amount');
    expect(gap([row({ amount: '1 L' }), row({ what: 'freed', amount: '9000' })])).toEqual([expect.stringMatching(/^2\. .*EMIs are left/), 'fld-cash-1-left']);
    expect(gap([row({ what: 'season', amount: '2 L' })])?.[1]).toBe('fld-cash-0-months');
    expect(gap([row({ what: 'once', amount: '2 L' })])?.[1]).toBe('fld-cash-0-from');
  });
});

describe('a loan the cash does not repay', () => {
  it('each button fills the boxes with the change it names, and the loan is then repaid', () => {
    for (const [name, f] of CASES) {
      const p = planOf(f), ways = cashWays(p), said = cashSaid(p, made(f))!;
      expect(ways.length, name).toBeGreaterThan(1);
      for (const w of ways) {
        const after = made(takeWay(f, p, w)), s = repaymentSchedule(withWay(p, w)) as Schedule;
        expect(after.cash?.left, `${name}: ${w.id}`).toBe(0);
        expect(Math.abs(after.interest - s.interest), `${name}: ${w.id}`).toBeLessThan(Math.max(50, s.interest * 1e-4));
      }
      expect(said.left, name).toBeGreaterThan(0);
      expect(heroOf(answer(f)).label, name).toBe('Still unpaid at the end');
    }
  });
  it('the schedule as paid leaves the same amount, and its principal and balance add up to the loan', () => {
    for (const [name, f] of CASES) {
      const p = planOf(f), s = made(f), q = asPaid(p, s), left = s.cash!.left;
      expect(q.rows[q.rows.length - 1].closing, name).toBe(left);
      // Row by row: what opens, less what is repaid, is what closes, and the last one closes at what is left.
      for (const r of q.rows) expect(r.opening + (r.added ?? 0) - r.principal - (r.prepaid ?? 0), `${name} ${r.k}`).toBeCloseTo(r.closing, 0);
      expect(q.principal + q.prepaid + left, name).toBeCloseTo((p.amount as number) + q.added, 0);
      const ph = cashPhases(p); if (ph.length) expect(ph[ph.length - 1].closing, name).toBe(left);
    }
  });
});

describe('the largest loan the cash repays, on the page', () => {
  const find = (x: Partial<Facts>) => facts({ amount: '', find: 'most', take: '', ...x });
  const MOST: [string, Facts][] = [...CASES.slice(0, 5).map(([n, f]): [string, Facts] => [n, { ...f, amount: '', find: 'most', take: '' }]),
    ['one sum', find({ rate: '10', tenure: '60', holiday: '59', cash: [row({ what: 'once', amount: '20 L', from: '60' })] })]];
  it('the answer is a schedule inside both limits, and each way of paying and each change gives the loan it says', () => {
    for (const [name, f] of MOST) for (const take of ['', 'even', 'equal'] as const) {
      const g = { ...f, take }, a = answerOf(g), said = a.cashMost!;
      expect(said, name).toBeDefined();
      if (!('needs' in a)) { expect(a.plan.amount, name).toBe(said.amount); expect(holds(a.plan), name).toBe(true); expect(heroOf(a).label).toBe('The maximum loan your cash repays is'); }
      else expect(said.amount, name).toBe(0);
      for (const r of said.ranks) expect(answerOf({ ...g, take: r.take }).cashMost!.amount, `${name} ${r.take}`).toBe(r.amount);
      for (const m of said.moves) { const b = answerOf(takeMove(g, a.plan, m.move)).cashMost!; expect(b.amount, `${name} ${take} ${m.move.id}`).toBe(m.move.amount); expect(b.amount).toBeGreaterThan(said.amount); }
    }
  });
  it('Rahul’s case, in full', () => {
    const a = answer(find({ cash: RAHUL })), said = a.cashMost!;
    expect(said.amount).toBe(61423000); expect(said.ranks.map((r) => r.amount)).toEqual([61423000, 54206000, 50632000]);
    expect(said.sources).toHaveLength(2); expect(said.apart).toBeUndefined();
  });
  it('a first month with no cash repays nothing, says so, and says what would', () => {
    const a = answerOf(find({ rate: '9', tenure: '60', holiday: '', start: '2027-05', cash: [row({ what: 'season', amount: '2 L', months: [4, 10, 11] })] }));
    expect('needs' in a && a.needs).toEqual([]); expect(a.cashMost!.amount).toBe(0); expect(a.cashMost!.why).toMatch(/no cash/); expect(a.cashMost!.moves[0].move.id).toBe('every');
  });
  it('one payment in all is said as one payment, with nothing to rank', () => {
    const a = answer(MOST[5][1]); expect(a.cashMost!.per).toBe('repaid by one payment of ₹19,99,525 in month 60, after the 59-month moratorium. You pay the interest every month until then.'); expect(a.cashMost!.ranks).toHaveLength(1);
  });
  it('a cushion lowers the loan by its share', () => {
    const f = find({ cash: RAHUL }), p = planOf(f), full = mostSaid(p, mostTake(f))!.amount, held = cashMost({ ...p, cash: { ...p.cash!, cover: 1.25 } })!.amount;
    expect(Math.abs(held - full / 1.25)).toBeLessThan(2000);
  });
});

describe('the library', () => {
  it('every picture is a loan repaid in full', () => {
    for (const e of ENTRIES) {
      const s = repaymentSchedule({ ...SHAPE_PLAN, ...e.draw });
      if (!isSchedule(s)) throw new Error(`${e.id}: ${s.needs}`);
      expect(s.rows[s.rows.length - 1].closing, e.id).toBeLessThan(1); expect(s.cash?.left ?? 0, e.id).toBe(0);
    }
    expect(new Set(ENTRIES.map((e) => e.id)).size).toBe(ENTRIES.length);
  });
  it('another way chosen leaves the maximum loan’s door and keeps what was typed', () => {
    const f = facts({ amount: '', find: 'most', take: '', cash: RAHUL });
    for (const e of ENTRIES) { const g = choose(f, e.sets, e.id); expect(g.find, e.id).toBe(''); expect(g.rate, e.id).toBe('7.85'); expect(g.cash, e.id).toEqual(RAHUL); }
  });
  it('a flat rate’s instalment is the same loan at the rate it gives', () => {
    const f = flatRate(1000000, 10, 36, 1)!; expect(f.instalment).toBeCloseTo(1300000 / 36, 6);
    const s = repaymentSchedule({ amount: 1000000, ratePct: f.ratePct, tenureMonths: 36, holidayMonths: 0, every: 1, kind: 'emi', exact: true }) as Schedule;
    expect(s.first).toBeCloseTo(f.instalment, 3);
  });
});

it('a year’s lines add up with its one-time sums in them', () => {
  const f = facts({ amount: '20 L', rate: '12', tenure: '60', holiday: '', cash: [row({ amount: '50000' }), row({ what: 'once', amount: '3 L', from: '12' })] }), a = answer(f), v = viewOf(a.s, a.plan, '');
  expect(a.s.years.reduce((x, y) => x + y.principal + (y.prepaid ?? 0), 0)).toBeCloseTo(2000000, 0); expect(v).toBeDefined();
});
it('one thing does not fit, several do not', () => { expect(notFit('The number of instalments')).toMatch(/ does not fit$/); expect(notFit('The shares')).toMatch(/ do not fit$/); });

it('says who pays the moratorium interest: other funds, the cash listed for those months, or both', () => {
  // ₹1 crore at 9% is ₹75,000 per month; ₹50,000 of cash falls ₹25,000 short of it, 24 times over.
  const noted = (from: string, amount: string) => answer(facts({ amount: '1 Cr', rate: '9', tenure: '240', holiday: '24', cash: [row({ amount, from })] })).cash!.notes.filter((t) => /moratorium/.test(t)).join(' ');
  expect(noted('', '2 L')).toMatch(/₹75,000 per month\. It comes from other funds, because none of the cash you listed comes in before month 25/);
  expect(noted('1', '2 L')).toMatch(/the cash you listed for those months covers it/);
  expect(noted('1', '50000')).toMatch(/In every month of the moratorium your listed cash is less than this, so ₹6,00,000 in all has to come from other funds/);
});

it('a moratorium month with no cash allows no loan, and a cushion is named in the reason', () => {
  const why = (x: Partial<Facts>) => mostSaid(planOf(facts({ find: 'most', rate: '9', tenure: '120', ...x })), 'soonest')!.why;
  expect(why({ holiday: '12', start: '2027-05', cash: [row({ what: 'season', amount: '2 L', months: [5], from: '1' }), row({ amount: '1 L', from: '13' })] })).toMatch(/You have no cash in month \d+, so no loan can be repaid this way/);
  expect(why({ holiday: '', holidayInterest: '' as Facts['holidayInterest'], cover: '25', cash: LATER })).toMatch(/would use up your cushion/);
});
