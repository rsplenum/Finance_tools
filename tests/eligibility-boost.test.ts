/**
 * ELIG-BOOST (Rahul, 30-12-2026): the bonus over up to three years, the depreciation and the loan interest a profit already
 * bore, the EMIs with a year or less left, and each running loan's name. Every expected figure is worked by hand in its
 * comment or by plain arithmetic here, apart from the engine; the exact twin runs the same rules on random cases.
 */
import { describe, expect, it } from 'vitest';
import type { Applicant, EligInput } from '../engine/eligibility';
import { checkedEligibility } from '../engine/eligibility-check';
import { bridgesOf, closureRows, eligMakeItWork, eligOfficerQueries, eligRead, runEligSeat } from '../engine/elig-officer';
import { maskOf, runElig, seatOf } from '../engine/elig-seat';
import { loanName, loanNames, loanTag } from '../engine/loan-name';
import { wayRows } from '../engine/eligibility';
import { closureSaid, stops } from '../site/src/eligibility/Deck';
import { yearEmis } from '../site/src/eligibility/StepEmi';
import { loanFacts, principalSays, repayPlan, stepSays } from '../site/src/eligibility/words';

const TODAY = '2026-12-07';
const home = (a: Partial<Applicant>, more: Partial<EligInput> = {}): EligInput => ({ simple: true, loan: 'home', purpose: 'ready',
  asset: { value: 20000000, marginPct: 0 }, ratePct: 8.5, today: TODAY, letting: false, joint: false, applicants: [{ age: 40, retireAge: 60, incomes: [], noLoans: !more.loans, ...a }], ...more });
const got = (i: EligInput) => { const e = checkedEligibility(i); expect(e.check.notes).toEqual([]); return e; };
const salary = { kind: 'salary' as const, per: 'year' as const, amount: 1200000 };

describe('a salary’s bonus: the years typed averaged, half of it counted', () => {
  const run = (bonus: object | undefined, itr = { tax: 0 }) => got(home({ profile: 'salaried', itr, incomes: [salary, ...(bonus ? [{ kind: 'bonus' as const, ...bonus }] : [])] })).counted;
  it('one, two and three years, nil tax', () => {
    // 12,00,000 ÷ 12 = 1,00,000. Bonus 2,40,000: half ÷ 12 = 10,000. With 1,20,000 before: average 1,80,000, 7,500.
    // With 60,000 two years before: average 1,40,000, 5,833.33.
    expect(run(undefined)).toBe(100000);
    expect(run({ amount: 240000 })).toBeCloseTo(110000, 6);
    expect(run({ amount: 240000, prior: { amount: 120000 } })).toBeCloseTo(107500, 6);
    expect(run({ amount: 240000, prior: { amount: 120000 }, prior2: { amount: 60000 } })).toBeCloseTo(100000 + 140000 / 2 / 12, 6);
  });
  it('the earlier years never ask their tax: each bears the latest year’s rate', () => {
    // Income 14,40,000, tax 1,44,000: 10%. Salary after it 10,80,000 (90,000 a month); the bonus's average 1,80,000 less 10%
    // is 1,62,000, half ÷ 12 = 6,750.
    const e = got(home({ profile: 'salaried', itr: { tax: 144000 }, incomes: [salary, { kind: 'bonus', amount: 240000, prior: { amount: 120000 } }] }));
    expect(e.missing).toEqual([]);
    expect(e.counted).toBeCloseTo(96750, 6);
    expect(e.lines.find((l) => l.kind === 'bonus')?.simple).toMatchObject({ heldTax: true, pct: 50 });
  });
});

describe('a business: depreciation and the interest its profit already bore', () => {
  const biz = (a: Partial<Applicant> = {}, more: Partial<EligInput> = {}, inc: object = {}) => got(home({ profile: 'business', itr: { tax: 0 }, incomes: [{ kind: 'business', amount: 1200000, depreciation: 0, ...inc }], ...a },
    { loans: [{ type: 'Business', emi: 25000 }], ...more }));
  it('depreciation adds back whole; the interest typed comes back once', () => {
    // 12,00,000 ÷ 12 = 1,00,000; depreciation 1,20,000 adds 10,000; interest 1,80,000 adds 15,000.
    expect(biz().counted).toBe(100000);
    expect(biz({}, {}, { depreciation: 120000 }).counted).toBeCloseTo(110000, 6);
    const e = biz({ plInterest: 180000 }, {}, { depreciation: 120000 });
    expect(e.counted).toBeCloseTo(125000, 6);
    // The room: 60% of the income less the whole EMI of 25,000. Without the interest back, the interest would be taken twice:
    // in the profit and in the EMI.
    expect(e.room).toBeCloseTo(125000 * 0.6 - 25000, 6);
  });
  it('the interest added back stops when the profit does, never running on to 75', () => {
    // Aged 40, the profit to 65: 25 years, 300 months. 1,80,000 ÷ 12 = 15,000 a month beside it, and nothing after.
    const e = got(home({ profile: 'business', plInterest: 180000, itr: { tax: 0 }, incomes: [{ kind: 'business', amount: 1200000, depreciation: 0, exitAge: 65 }] }, { loans: [{ emi: 25000 }] }));
    expect(e.lines.map((l) => [l.kind, l.counted, l.to])).toEqual([['business', 100000, 300], ['addback', 15000, 300]]);
  });
  it('no interest comes back that no EMI takes: never above a year of the EMIs, nil with no EMI, nil under section 44AD', () => {
    expect(biz({ plInterest: 900000 }).counted).toBeCloseTo(100000 + 25000, 6);
    expect(got(home({ profile: 'business', plInterest: 180000, itr: { tax: 0 }, incomes: [{ kind: 'business', amount: 1200000, depreciation: 0 }] })).counted).toBe(100000);
    const plain = got(home({ profile: 'business', incomes: [{ kind: 'presumptive', amount: 1200000 }], itr: { tax: 0 } }, { loans: [{ emi: 25000 }] }));
    const typed = got(home({ profile: 'business', plInterest: 180000, incomes: [{ kind: 'presumptive', amount: 1200000 }], itr: { tax: 0 } }, { loans: [{ emi: 25000 }] }));
    expect(typed.counted!).toBe(plain.counted);
  });
  it('the terms’ own add-back gives way to the typed one: one or the other, never both', () => {
    const full = { simple: undefined, profitYear: 2026, loans: [{ emi: 25000, amount: 2000000, balance: 1500000, opened: '2022-04', ends: '2033-04', inBooks: true, sharePct: 100 }] } as Partial<EligInput>;
    const inc = { verifiable: true, continuous: true };
    const terms = biz({}, full, inc), typed = biz({ plInterest: 100000 }, full, inc);
    const base = biz({}, { ...full, loans: [{ ...full.loans![0], inBooks: false }] }, inc).counted!;
    expect(terms.counted!).toBeGreaterThan(base);
    expect(typed.counted! - base).toBeCloseTo(100000 / 12, 6);
  });
});

describe('running loans: a year or less left, and one closed before the new loan', () => {
  const sal = (loans: EligInput['loans']) => got(home({ profile: 'salaried', itr: { tax: 0 }, incomes: [salary] }, { loans }));
  it('12 EMIs left is not counted; 13 is', () => {
    // 1,00,000 a month, 60% for EMIs: 60,000.
    expect(sal([{ emi: 20000, ends: '2027-12' }]).room).toBe(60000);
    expect(sal([{ emi: 20000, ends: '2028-01' }]).room).toBe(40000);
    expect(sal([{ emi: 20000, left: 12 }]).room).toBe(60000);
    expect(sal([{ emi: 20000, left: 13 }]).room).toBe(40000);
    expect(sal([{ emi: 20000, left: 12 }]).loans?.[0].soon).toBe(true);
  });
  it('closed: its EMI goes, its interest in the profit still comes back', () => {
    expect(sal([{ emi: 20000, closed: true }, { emi: 5000 }]).room).toBe(55000);
    const e = got(home({ profile: 'business', plInterest: 120000, itr: { tax: 0 }, incomes: [{ kind: 'business', amount: 1200000, depreciation: 0 }] }, { loans: [{ emi: 25000, closed: true }] }));
    expect([e.counted, e.room]).toEqual([110000, 66000]);
  });
});

describe('the running loans’ names', () => {
  const loans = [{ type: 'Personal', emi: 10956 }, { type: 'Vehicle', emi: 1042 }, { type: 'Personal', emi: 5000 }, { emi: 900 }, { type: 'Credit card', emi: 700 }, { type: 'Other' }];
  it('the type numbered among its own, with no name asked for', () => {
    expect(loanNames(loans)).toEqual(['Personal loan 1', 'Vehicle loan 1', 'Personal loan 2', 'Running loan 1', 'Credit card EMI 1', 'Other loan 1']);
    expect([loanTag(loans, 0), loanTag(loans, 1), loanTag(loans, 5), loanName(undefined, 0)]).toEqual(['Personal loan 1 (₹10,956/mo)', 'Vehicle loan 1 (₹1,042/mo)', 'Other loan 1', 'Running loan 1']);
  });
});

describe('the FOIR moved by points', () => {
  it('ten points lower takes a tenth of the income off the room, in every month', () => {
    // 1,00,000: 60% is 60,000, 50% is 50,000. 2,00,000 a month keeps 50,000 (75%): ten points lower leaves 1,30,000.
    const at = (amount: number, foirShift?: number) => got(home({ profile: 'salaried', itr: { tax: 0 }, incomes: [{ kind: 'salary', per: 'year', amount }] }, { foirShift })).room;
    expect([at(1200000), at(1200000, -10), at(1200000, 5)]).toEqual([60000, 50000, 65000]);
    expect([at(2400000), at(2400000, -10)]).toEqual([150000, 130000]);
  });
});

describe('closing a running loan: the extra loan, the cash and what is left', () => {
  /** What an EMI repays over n months: each instalment discounted and added, no closed form. */
  const worth = (emi: number, pct: number, n: number) => { let v = 0; for (let k = 1; k <= n; k++) v += emi / (1 + pct / 1200) ** k; return v; };
  const case1 = (value: number, loans: EligInput['loans']) => home({ age: 40, itr: { tax: 0 }, profile: 'salaried', incomes: [{ ...salary, amount: 1200000 }] }, { asset: { value, marginPct: 20 }, loans });
  it('Rahul’s own figures: ₹7 lakh paid to free ₹15,000 per month over 20 years', () => {
    // Age 40 to 60 is 240 months; ₹15,000 at 8.5% over them repays 17,28,461, so 10,28,461 is left after the ₹7 lakh. (His
    // ₹17.35 lakh is the same sum at about 8.45%.)
    const i = case1(20000000, [{ type: 'Personal', emi: 15000, balance: 700000 }]), c = eligRead(i, runElig(i))!.closures[0];
    expect(Math.abs(c.unlocks - worth(15000, 8.5, 240))).toBeLessThanOrEqual(1000);
    expect(c.net).toBe(c.unlocks - 700000); expect(c.times).toBeCloseTo(c.unlocks / 700000, 10); expect(c.capped).toBe(false);
    expect(Math.round(c.net! / 1000)).toBe(Math.round((worth(15000, 8.5, 240) - 700000) / 1000));
  });
  it('never promises more than the property allows', () => {
    // 80% of ₹60 lakh is ₹48 lakh. 60% of ₹1,00,000 less ₹15,000 is ₹45,000: about ₹51.85 lakh, over it already. With
    // ₹22,000 of EMIs, ₹38,000 carries ₹43.78 lakh, so closing adds only up to ₹48 lakh, not the 25.35 lakh the EMI is worth.
    const none = case1(6000000, [{ emi: 15000, balance: 700000 }]), i = case1(6000000, [{ emi: 22000, balance: 700000 }]);
    expect(eligRead(none, runElig(none))!.closures[0]).toMatchObject({ unlocks: 0, net: -700000, capped: true });
    const r = eligRead(i, runElig(i))!, c = r.closures[0];
    expect(c).toMatchObject({ eligible: 4800000, unlocks: 4800000 - r.eligible, net: 4800000 - r.eligible - 700000, capped: true });
    expect(r.eligible + c.unlocks).toBe(4800000);
  });
  it('a loan with a year or less left takes nothing and is offered no closing', () => {
    const i = case1(20000000, [{ type: 'Personal', emi: 15000, balance: 100000, left: 9 }, { type: 'Vehicle', emi: 5000, balance: 150000 }]), e = runElig(i), run = runEligSeat(i, e, seatOf(i, e, 0));
    expect(eligRead(i, e)!.closures.map((c) => c.k)).toEqual([1]);
    expect(closureRows(i, run)).toEqual([expect.objectContaining({ k: 0, soon: true, extra: 0, left: 9 }), expect.objectContaining({ k: 1, soon: false, closed: false, name: 'Vehicle loan 1' })]);
  });
  it('the checklist: ticked, each says what it gives with the others as they stand; unticked again, the case is as before', () => {
    const i = case1(20000000, [{ type: 'Personal', emi: 15000, balance: 700000 }, { type: 'Vehicle', emi: 5000, balance: 150000 }]), e = runElig(i), base = seatOf(i, e, 0);
    const both = runEligSeat(i, e, { ...base, close: maskOf([0, 1]) }), rows = closureRows(i, both);
    expect(rows.map((r) => r.closed)).toEqual([true, true]);
    rows.forEach((r, n) => expect(Math.abs(r.extra - worth([15000, 5000][n], 8.5, 240))).toBeLessThanOrEqual(1000));
    // The case written back with both closed, one then unticked.
    const back = runEligSeat(both.input, both.e, { ...seatOf(both.input, both.e, 0), close: maskOf([1]) }), one = runEligSeat(i, e, { ...base, close: maskOf([1]) });
    expect(back.read!.eligible).toBe(one.read!.eligible);
    expect(runEligSeat(both.input, both.e, { ...seatOf(both.input, both.e, 0), close: 0 }).read!.eligible).toBe(eligRead(i, e)!.eligible);
  });
  it('a closure that adds as much as it takes, or less, says what it is compared with', () => {
    const of = (balance: number) => ({ ...case1(20000000, [{ type: 'Personal', emi: 15000, balance }]), wanted: 6000000 }), says = (i: EligInput) => bridgesOf(i, runElig(i))!.list.find((b) => b.id === 'close')!.does;
    const adds = eligRead(of(700000), runElig(of(700000)))!.closures[0].unlocks;
    expect(says(of(adds))).toMatch(/so you have no more in hand than before$/);
    expect(says(of(adds + 100000))).toMatch(/, so it is better to keep it running$/);
    const row = { k: 0, name: 'Personal loan 1', emi: 15000, soon: false, closed: false, capped: false, extra: adds } as unknown as Parameters<typeof closureSaid>[0];
    expect(closureSaid({ ...row, balance: adds, net: 0 })).toMatch(/^The extra loan only equals what you pay to close it, so you have no more in hand than before\.$/);
    expect(closureSaid({ ...row, balance: adds + 100000, net: -100000 })).toMatch(/^Closing it costs more than the extra loan you get, so it is better to keep it running\.$/);
  });
  it('the ways to meet a shortfall come from what was entered', () => {
    const i = { ...case1(20000000, [{ type: 'Personal', emi: 15000, balance: 700000 }]), wanted: 6000000, years: 12 }, b = bridgesOf(i, runElig(i))!;
    expect(b.list.map((x) => x.id)).toEqual(['months', 'close', 'bonus', 'partner', 'price']);
    const biz = { ...home({ profile: 'business', itr: { tax: 0 }, incomes: [{ kind: 'business', amount: 1200000 }] }, { loans: [{ emi: 15000 }] }), wanted: 9000000 }, w = bridgesOf(biz, runElig(biz))!;
    expect(w.list.map((x) => x.id)).toEqual(expect.arrayContaining(['depreciation', 'plInterest', 'other', 'close', 'partner'])); expect(w.list.some((x) => x.id === 'bonus')).toBe(false);
    // Depreciation of ₹1 lakh per year: 60% of 8,333 is ₹5,000 more EMI.
    expect(w.list.find((x) => x.id === 'depreciation')!.does).toMatch(/^Banks add depreciation back to your profit because it is not paid out in cash, so each ₹1 lakh of annual depreciation increases the loan by ₹\d/);
    const capped = { ...case1(6000000, undefined), wanted: 5500000 }, c = bridgesOf(capped, runElig(capped))!;
    expect(c.list.map((x) => x.id)).toEqual(['own', 'price']);
  });
});

describe('the credit officer’s notes: the rule, the figures, what can be done', () => {
  const notes = (i: EligInput) => eligOfficerQueries(i, runElig(i));
  const i = { ...home({ age: 38, itr: { tax: 0 }, profile: 'salaried', incomes: [{ ...salary, amount: 1200000 }, { kind: 'bonus', amount: 400000 }] }, { letting: true, letRent: 60000, loans: [{ type: 'Personal', emi: 15000 }, { type: 'Vehicle', emi: 5000 }] }), wanted: 9000000 } as EligInput;
  it('no bare equation, no "a month", no numbered "Loan 1"', () => {
    const all = notes(i).map((q) => q.says + ' ' + q.question).join('\n');
    expect(all).not.toMatch(/a month|a year|\bLoan \d| [−=×÷] /);
    expect(all).toContain('Enter the balance of each loan');
    for (const q of notes(i)) expect(q.says).toMatch(/^[A-Z][a-z]/);
  });
  it('the age’s note reads as Rahul wrote it', () => {
    const q = notes({ ...i, letting: false, letRent: undefined }).find((x) => x.id === 'ageCap')!;
    expect(q.says).toMatch(/^Because your loan must end by retirement at age 60 \(22 years left instead of 30\), your maximum eligible loan drops by ₹[\d.]+ lakh \(from ₹[\d.]+ lakh to ₹[\d.]+ lakh\)\. Adding a younger earning co-applicant can extend the tenure\.$/);
  });
});

describe('the most: the running loans it closes, against every combination', () => {
  const debts = [{ type: 'Personal' as const, emi: 12000, balance: 300000 }, { type: 'Vehicle' as const, emi: 15000, balance: 700000 }, { type: 'Personal' as const, emi: 4000, balance: 900000 }, { type: 'Gold' as const, emi: 20000, balance: 1500000 }];
  it('none leaves more cash after what it takes to close, far from the property’s limit and just under it', () => {
    for (const value of [20000000, 6000000, 5600000, 5000000]) {
      const i = home({ profile: 'salaried', itr: { tax: 0 }, incomes: [{ ...salary, amount: 1800000 }] }, { asset: { value, marginPct: 20 }, loans: debts }), now = eligRead(i, runElig(i))!.eligible;
      const net = (ks: number[]) => { const x = { ...i, loans: debts.map((l, k) => ({ ...l, closed: ks.includes(k) })) }, r = eligRead(x, runElig(x))!; return r.eligible - now - ks.reduce((n, k) => n + debts[k].balance, 0); };
      const best = Math.max(...Array.from({ length: 16 }, (_, m) => net([0, 1, 2, 3].filter((k) => (m >> k) & 1))));
      const a = eligMakeItWork(i, undefined, ['aggressive'])[0], ks = a.actions.map((x) => x.k!);
      expect(net(ks)).toBe(best); expect(a.extra).toBe(best + (a.clear ?? 0));
      expect(a.actions.every((x) => x.extra > 0)).toBe(true);
    }
  });
});

describe('the repayment’s words and its picture', () => {
  const i = home({ profile: 'salaried', itr: { tax: 0 }, incomes: [salary] }, { stepPct: 5, downPct: 5 }), rows = wayRows(got(i)), row = (id: string) => rows.find((r) => r.id === id)!;
  it('equal principal: from Month 1 to the final month, with what it saves and what it takes off the loan', () => {
    const says = principalSays(row('principal'));
    expect(says).toMatch(/^Your EMI is ₹[\d,]+ in Month 1 and falls every month to ₹[\d,]+ in the last month/);
    expect(says).toMatch(/you pay ₹[\d.]+ (lakh|crore) less interest in total, but your eligible loan is ₹[\d.]+ lakh smaller, because the highest EMI, in Month 1, must be within your repayment capacity\.$/); expect(says).not.toContain('→');
  });
  it('a bar a year: each 5% above, or below, the one before it, to the rupee', () => {
    for (const [id, by] of [['step', 1.05], ['down', 0.95]] as const) {
      const ys = yearEmis(row(id).way);
      expect(ys.length).toBe(Math.ceil(row(id).way.instalments / 12)); expect(Math.abs(ys[0] - row(id).way.first)).toBeLessThanOrEqual(1);
      for (let k = 1; k < ys.length - 1; k++) expect(Math.abs(ys[k] - ys[0] * by ** k)).toBeLessThanOrEqual(2);
      expect(stepSays(row(id), 5)).toContain(`${id === 'step' ? 'rises' : 'falls'} 5% every year`);
    }
  });
  it('a running loan on one line: the EMI, then the facts given', () => {
    const x: EligInput = { ...i, loans: [{ type: 'Personal', emi: 10956, ends: '2029-06', balance: 285000 }] };
    expect(loanFacts(x, 0, (id) => ({ loanEnds: '06-2029', loanBalance: '₹2,85,000' } as Record<string, string>)[id])).toMatch(/^₹10,956\/mo.*last EMI 06-2029/);
  });
});

describe('the largest loan, typed as the loan wanted', () => {
  it('still answers in tiers, and no card carries a loan with an EMI of nil', () => {
    const two = (a: number, b: number, more: Partial<EligInput> = {}): EligInput => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: true, applicants: [
      { dob: '1976-11-01', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: a, depreciation: 0 }], itr: { tax: 0 } },
      { dob: '1966-11-01', incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: b, depreciation: 0 }], itr: { tax: 0 } }],
    anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5, stepPct: 5, ...more });
    let tiered = 0;
    for (const [a, b] of [[1200000, 900000], [1500000, 600000], [1840000, 1110000], [900000, 900000]]) for (const ratePct of [8.5, 9.35]) {
      const i = two(a, b, { ratePct }), e = got(i);
      if (e.main !== 'tiered') continue;
      tiered++;
      const top = e.ways.tiered!.largest;
      for (const wanted of [top, top - 1000, top - 2000]) {
        const w = got({ ...i, wanted });
        expect(w.wanted?.fits, `${wanted}`).toBe(true);
        const { firstLow: low, leastInterest: li } = w.wanted!.aims ?? {};
        if (low && li) { expect(li.interest).toBeLessThanOrEqual(low.interest); expect(low.first).toBeLessThanOrEqual(li.first); }
      }
      for (const s of eligMakeItWork(i)) if (s.loan > 0) expect(s.emi, `${s.id} at ${a}, ${b}, ${ratePct}`).toBeGreaterThan(0);
    }
    expect(tiered).toBeGreaterThan(3);
  }, 60000);
});

describe('the repayment plan names each running loan', () => {
  // 30 EMIs left on the vehicle loan and 66 on the personal one: the first ends after month 30, the second after month 66.
  const e = got(home({ profile: 'salaried', itr: { tax: 0 }, incomes: [salary] }, { loans: [{ type: 'Vehicle', emi: 15000, left: 30 }, { type: 'Personal', emi: 10956, left: 66 }, { type: 'Personal', emi: 4000, left: 7 }] }));
  const plan = repayPlan(e.ways.emi!, e, 1, 'page');
  it('says which loans run on and which has ended, never one with a year or less left', () => {
    expect(plan.map((p) => [p.from, p.brief])).toEqual([
      [1, 'while Vehicle loan 1 (₹15,000/mo) and Personal loan 1 (₹10,956/mo) continue'],
      [31, 'after Vehicle loan 1 ends'],
      [67, 'after Personal loan 1 ends'],
    ]);
    expect(plan[1].note).toContain('; Vehicle loan 1 has ended.');
    expect(JSON.stringify(plan)).not.toMatch(/running loan/i);
  });
  it('two that end together are both named', () => {
    const x = got(home({ profile: 'salaried', itr: { tax: 0 }, incomes: [salary] }, { loans: [{ type: 'Vehicle', emi: 15000, left: 30 }, { type: 'Gold', emi: 9000, left: 30 }] }));
    expect(repayPlan(x.ways.emi!, x, 1, 'page').map((p) => p.brief)[1]).toBe('after Vehicle loan 1 and Gold loan 1 end');
  });
});

describe('a loan that comes to an exact thousand is never held back', () => {
  it('income 1,00,000 and EMIs of 24,000: the first principal EMI is 36,000 to the rupee', () => {
    // Room 60,000 − 24,000 = 36,000 = 32,00,000 ÷ 240 + 32,00,000 × 8.5% ÷ 12, so the loan is exactly 32,00,000 before the
    // EMI is rounded up; the check read it a hair under and said the two workings differed.
    const e = got(home({ profile: 'salaried', itr: { tax: 0 }, incomes: [salary] }, { loans: [{ type: 'Vehicle', emi: 24000, left: 30 }] }));
    expect(e.ways.principal!.worth).toBeCloseTo(3200000, 4);
    expect(e.ways.principal!.largest).toBe(3199000);
  });
});

describe('a slider never holds more stops than a finger can use', () => {
  it('an income typed with fifteen digits widens the step instead of freezing the page', () => {
    const list = stops(0, 2 * 999999999999999, 1000, 0, 123456);
    expect(list.length).toBeLessThanOrEqual(503);
    expect(list).toContain(123456);
    expect(list.every((n, k) => k === 0 || n > list[k - 1])).toBe(true);
  });
  it('an ordinary run keeps its own step', () => {
    expect(stops(12, 60, 12, 50)).toEqual([12, 24, 36, 48, 50, 60]);
  });
});
