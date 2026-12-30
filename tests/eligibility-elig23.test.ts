// ELIG23 (Rahul's review of 18-12-2026): the engine's side of points 2, 4, 5, 6, 7, 11 and 12, each figure worked a
// second way here, by hand or month by month, beside the engine's own second computation (checkedEligibility). All people
// and figures are made up.
import { describe, expect, it } from 'vitest';
import { eligibility, questions, type Applicant, type EligInput } from '../engine/eligibility';
import { checkedEligibility } from '../engine/eligibility-check';

/** ₹1 a month for n months at a rate a year, worth today, summed month by month (not the closed form). */
const pv = (n: number, pct: number, from = 0) => { let s = 0; for (let k = from + 1; k <= from + n; k++) s += 1 / Math.pow(1 + pct / 1200, k); return s; };
const down = (x: number) => Math.floor(x / 1000 + 1e-9) * 1000;

// A salary of ₹1,20,000 a month; its last ITR: income ₹14,40,000, tax ₹1,80,000, other deductions ₹1,20,000.
// By hand: 1,20,000 − 1,80,000 ÷ 12 − 1,20,000 ÷ 12 = 1,20,000 − 15,000 − 10,000 = ₹95,000 a month counted.
const sal = (x: Partial<Applicant> = {}): Applicant => ({ age: 40, retireAge: 60, incomes: [{ kind: 'salary', amount: 120000, hasVariable: false, hasBonus: false }],
  itr: { tax: 180000, total: 1440000, other: 120000 }, ...x });
const B: EligInput = { loan: 'home', purpose: 'ready', asset: { value: 50000000, marginPct: 20 }, joint: false, ratePct: 9, letting: false, applicants: [sal()] };

describe('ELIG23 point 12: the tiered way with the rent as the second tier', () => {
  // Rent the home will earn, ₹25,000 a month, counted at 60%: ₹15,000. With the salary's ₹95,000, ₹1,10,000; 40% kept, so
  // the room is ₹66,000 to retirement (months 1 to 240) and 60% of ₹15,000 = ₹9,000 after it, to 360 months.
  // By hand at 9%: 66,000 × a(240) + 9,000 × a(120) deferred 240 months = 66,000 × 111.1450 + 9,000 × 13.1369
  // = 73,35,570 + 1,18,232 = ₹74,53,802, so ₹74,53,000; one level EMI over the 240 months, ₹73,35,000.
  const T: EligInput = { ...B, anyRunning: false, letting: true, letRent: 25000, home: 'own-away' };
  it('two tiers, the rent’s alone after retirement, worked month by month', () => {
    const e = checkedEligibility(T);
    expect([e.check.notes, e.missing]).toEqual([[], []]);
    expect(e.lines.map((l) => [l.kind, l.counted])).toEqual([['salary', 95000], ['future', 15000]]);
    expect([e.counted, e.room, e.keep]).toEqual([110000, 66000, 44000]);
    const t = e.ways.tiered!;
    expect(t.tiers.map((x) => [x.from, x.to, x.room])).toEqual([[1, 240, 66000], [241, 360, 9000]]);
    expect(t.largest).toBe(down(66000 * pv(240, 9) + 9000 * pv(120, 9, 240)));
    expect(t.largest).toBe(7453000);
    expect(e.ways.emi!.largest).toBe(down(66000 * pv(240, 9)));
    expect(e.ways.emi!.largest).toBe(7335000);
  });
  it('point 5: the rent counts whether or not they live in a home they own; the page is told to ask its proof', () => {
    const away = checkedEligibility(T), home = checkedEligibility({ ...T, home: 'own-live' }), blank = checkedEligibility({ ...T, home: undefined });
    expect([away.rentNeedsHome, home.rentNeedsHome, blank.rentNeedsHome]).toEqual([true, undefined, true]);
    expect([home.ways.tiered!.largest, blank.ways.tiered!.largest, blank.missing]).toEqual([7453000, 7453000, []]);
  });
  it('point 2: the income tax row typed a month is read as twelve months', () => {
    const m = checkedEligibility({ ...T, applicants: [sal({ itrPer: 'month', itr: { tax: 15000, total: 120000, other: 10000 } })] });
    expect([m.check.notes, m.counted, m.ways.tiered!.largest]).toEqual([[], 110000, 7453000]);
  });
});

describe('ELIG23 point 7: each applicant’s EMIs, the share paid as a percent', () => {
  // The salary alone: ₹95,000, 40% kept, room ₹57,000.
  const room = (more: Partial<EligInput>) => { const e = checkedEligibility({ ...B, ...more }); expect(e.check.notes).toEqual([]); return e; };
  it('an EMI of ₹20,000 at 50% takes ₹10,000 off the room; blank, all of it, said as assumed', () => {
    const none = room({ applicants: [sal({ noLoans: true })] });
    const half = room({ loans: [{ emi: 20000, sharePct: 50 }] });
    const blank = room({ loans: [{ emi: 20000 }] });
    // A case saved with "pays part" keeps its ₹5,000.
    const part = room({ loans: [{ emi: 20000, pays: 'part', part: 5000 }] });
    expect([none.room, half.room, blank.room, part.room]).toEqual([57000, 57000 - 10000, 57000 - 20000, 57000 - 5000]);
    expect([none.missing, half.missing, blank.missing]).toEqual([[], [], []]);
    expect([half.assumed.includes('runningShare'), blank.assumed.includes('runningShare')]).toEqual([false, true]);
    // A share past 100% or at nil is asked again.
    for (const sharePct of [0, 120]) expect(eligibility({ ...B, loans: [{ emi: 20000, sharePct }] }).missing).toEqual(['part']);
  });
  it('joint: each applicant answers, by a loan of theirs or none; a loan’s payer blank is the first', () => {
    const two = (a: Partial<Applicant>, b: Partial<Applicant>, loans: EligInput['loans']) => room({ joint: true, applicants: [sal(a), sal(b)], loans });
    expect(two({}, {}, [{ emi: 20000, sharePct: 50 }]).missing).toEqual(['running']);
    const done = two({}, { noLoans: true }, [{ emi: 20000, sharePct: 50 }]);
    // ₹1,90,000 counted, above ₹15 lakh a year, so ₹50,000 kept (eligibility.json's take-home rule): room ₹1,40,000 less
    // ₹10,000.
    expect([done.missing, done.counted, done.room]).toEqual([[], 190000, 140000 - 10000]);
    expect(two({ noLoans: true }, {}, [{ emi: 20000, who: 2 }]).room).toBe(140000 - 20000);
    const steps = questions({ ...B, joint: true, applicants: [sal(), sal({ noLoans: true })], loans: [{ emi: 20000, sharePct: 50 }] }).find((s) => s.id === 'running')!;
    expect(steps.questions.map((q) => `${q.id}${q.who ?? ''}${q.answered ? '' : '?'}`)).toEqual(['emis1', 'loanType1?', 'loanName1?', 'loanEmi1', 'loanEnds1?', 'loanLeft1?', 'loanShare1', 'loanBalance1?', 'emis2']);
  });
});

describe('ELIG23 points 4, 6 and 11: the ticks gate nothing, other deductions, a blank rate', () => {
  it('point 4: a business with its ticks blank counts as one ticked; the ticks are kept on the line', () => {
    const biz = (x: object) => checkedEligibility({ ...B, anyRunning: false, applicants: [{ age: 40, profile: 'business', incomes: [{ kind: 'business', amount: 1200000, depreciation: 0, ...x }], itr: { tax: 0 } }] });
    const bare = biz({}), ticked = biz({ verifiable: true, continuous: true }), off = biz({ verifiable: false, continuous: false });
    // By hand: 12,00,000 ÷ 12 = ₹1,00,000, nil tax.
    expect([bare.counted, ticked.counted, off.counted]).toEqual([100000, 100000, 100000]);
    expect([bare.lines[0].vouched, ticked.lines[0].vouched, off.lines[0].vouched]).toEqual([undefined, ['verifiable', 'continuous'], undefined]);
    expect([bare.check.notes, off.check.notes]).toEqual([[], []]);
  });
  it('point 6: the Simple way takes the salary’s other deductions from the income tax row; blank, nil, said', () => {
    const S = (itr: Applicant['itr'], x: Partial<Applicant> = {}) => checkedEligibility({ simple: true, loan: 'home', purpose: 'ready', asset: { value: 50000000, marginPct: 0 }, ratePct: 9, joint: false, letting: false,
      running: 0, ends: [], applicants: [{ age: 40, retireAge: 60, itr, incomes: [{ kind: 'salary', amount: 120000 }], ...x }] });
    // By hand: (14,40,000 − 1,80,000 − 1,20,000) ÷ 12 = ₹95,000; blank, (14,40,000 − 1,80,000) ÷ 12 = ₹1,05,000.
    const typed = S({ tax: 180000, other: 120000 }), blank = S({ tax: 180000 }), month = S({ tax: 15000, other: 10000 }, { itrPer: 'month' });
    expect([typed.counted, blank.counted, month.counted]).toEqual([95000, 105000, 95000]);
    expect([typed.assumed.includes('otherNil'), blank.assumed.includes('otherNil')]).toEqual([false, true]);
    expect([typed.check.notes, blank.check.notes, month.check.notes]).toEqual([[], [], []]);
    expect(typed.lines[0].simple?.deductions).toBe(120000);
  });
  it('point 6: the detailed way asks them, never assumed', () => {
    const e = eligibility({ ...B, anyRunning: false, applicants: [sal({ itr: { tax: 180000, total: 1440000 } })] });
    expect(e.missing).toEqual(['deductions']);
  });
  it('point 11: a blank rate is the personal loan’s 8.45%, said with its date; ₹57,000 a month for 60 months', () => {
    const e = checkedEligibility({ loan: 'personal', joint: false, anyRunning: false, years: 5, applicants: [sal()] });
    expect([e.check.notes, e.missing, e.rate?.pct, e.rate?.typed, e.rate?.date, e.assumed]).toEqual([[], [], 8.45, false, '2026-12-17', ['rateFill']]);
    expect(e.ways.emi!.largest).toBe(down(57000 * pv(60, 8.45)));
  });
});

describe('ELIG23 point 5: three years for every income, the Simple way', () => {
  // A profit of ₹12,00,000, ₹9,00,000 and ₹6,00,000; the ITR's tax ₹1,20,000, ₹60,000 and ₹30,000, no depreciation.
  // By hand: (10,80,000 + 8,40,000 + 5,70,000) ÷ 3 = ₹8,30,000 a year; without the third year, (10,80,000 + 8,40,000) ÷ 2
  // = ₹9,60,000.
  const biz = (x: object = {}): Applicant => ({ age: 40, noRetire: true, itr: { tax: 120000 }, itrPrior: { tax: 60000 }, itrPrior2: { tax: 30000 },
    incomes: [{ kind: 'business', amount: 1200000, prior: { profit: 900000 }, prior2: { profit: 600000 }, ...x }] });
  const S = (a: Applicant) => checkedEligibility({ simple: true, loan: 'home', purpose: 'ready', asset: { value: 50000000, marginPct: 0 }, ratePct: 9, joint: false, letting: false, running: 0, ends: [], applicants: [a] });
  it('the three years averaged, or the two when the third is blank', () => {
    const three = S(biz()), two = S(biz({ prior2: undefined }));
    expect([three.check.notes, three.lines[0].simple?.basis, three.lines[0].simple?.year]).toEqual([[], 'avg3', 830000]);
    expect([two.check.notes, two.lines[0].simple?.basis, two.lines[0].simple?.year]).toEqual([[], 'avg2', 960000]);
    expect(three.counted).toBeCloseTo(830000 / 12, 6);
  });
});
