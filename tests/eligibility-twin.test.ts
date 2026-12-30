/**
 * ELIG2's twin against the engine (rule 15, Rahul 28-11-2026): tests/eligibility-twin.ts works the eligibility again from
 * Rahul's norms alone, in whole paise and exact fractions; every figure of the engine's must match it, the loan, the
 * tenure and the EMIs to the paisa, the values today to half a paisa. The named cases also hold to the figures worked by
 * hand in the header of tests/eligibility.test.ts (copied from there); the sweep holds the engine to the twin on the
 * 120 fixed cases the Python model ran (replaced by this twin, Rahul 28-11-2026), made again here, with no saved answers.
 * Every figure is fictional.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkedEligibility } from '../engine/eligibility-check';
import { askedPlans, eligibility, type EligInput } from '../engine/eligibility';
import { fixedToNumber, qToNumber, mixCases, rupees, sweepCases, twin, type TwinInput, type TwinResult } from './eligibility-twin';

type Engine = ReturnType<typeof checkedEligibility>;
const engine = (c: TwinInput): Engine => checkedEligibility(c as unknown as Parameters<typeof checkedEligibility>[0]);
const HALF_PAISA = 0.005;

/** Every difference between the twin and the engine on one case, as plain lines (none: they agree). */
function differences(c: TwinInput, t: TwinResult = twin(c), e: Engine = engine(c)): string[] {
  const out: string[] = [];
  const exact = (what: string, a: unknown, b: unknown) => { if (a !== b) out.push(`${what}: twin ${String(a)}, engine ${String(b)}`); };
  const near = (what: string, a: number | undefined, b: number | undefined, by: number) => {
    if (a === undefined || b === undefined ? a !== b : !(Math.abs(a - b) <= by)) out.push(`${what}: twin ${a}, engine ${b}`);
  };
  if (e.check.notes.length) out.push(`the engine's own check: ${e.check.notes.join('; ')}`);
  if (c.loan === 'nce') {
    const a = t.noCost, b = e.noCost;
    exact('no-cost EMI', Boolean(a), Boolean(b));
    if (!a || !b) return out;
    const p = (x?: bigint) => (x === undefined ? undefined : rupees(x));
    for (const k of ['emi', 'loan', 'discount', 'interest', 'gst', 'fee', 'cost'] as const) exact(`no-cost ${k}`, p(a[k]), b[k]);
    exact('no-cost card', a.card, b.card);
    near('no-cost rate %', a.ratePct === undefined ? undefined : fixedToNumber(a.ratePct), b.ratePct, 1e-6);
    exact('no-cost rows', a.rows?.length, b.rows?.length);
    (a.rows ?? []).forEach((r, k) => {
      const s = b.rows?.[k];
      for (const f of ['opening', 'interest', 'principal', 'paid', 'gst'] as const) exact(`no-cost row ${r.k} ${f}`, rupees(r[f]), s?.[f]);
    });
    return out;
  }
  exact('ways', Object.keys(t.ways).sort().join(' '), Object.keys(e.ways).sort().join(' '));
  for (const [id, w] of Object.entries(t.ways)) {
    const v = e.ways[id as keyof Engine['ways']];
    if (!v) continue;
    exact(`${id} largest`, rupees(w.largest), v.largest);
    exact(`${id} months`, w.months, v.months);
    exact(`${id} first`, rupees(w.first), v.first);
    exact(`${id} last`, rupees(w.last), v.last);
    exact(`${id} interest`, rupees(w.interest), v.interest);
    near(`${id} worth`, fixedToNumber(w.worth), v.worth, HALF_PAISA);
    near(`${id} roomWorth`, fixedToNumber(w.roomWorth), v.roomWorth, HALF_PAISA);
  }
  exact('cap', t.cap ? rupees(t.cap.amount) : undefined, e.cap?.amount);
  exact('limit', t.limit, e.limit);
  exact('main', t.main, e.main);
  exact('chosen', t.chosen, e.chosen);
  exact('counts', t.counts?.map((x) => x.count).join(' '), e.counts?.map((x) => x.count).join(' '));
  for (const { count, way: w } of t.counts ?? []) {
    const v = e.counts?.find((x) => x.count === count);
    if (!v) continue;
    for (const k of ['largest', 'first', 'last', 'interest'] as const) exact(`${count} tiers' ${k}`, rupees(w[k]), v[k]);
    exact(`${count} tiers' instalments`, w.instalments, v.instalments);
  }
  near('morePct', t.morePct === undefined ? undefined : qToNumber(t.morePct), e.morePct, 1e-9);
  for (const l of t.loans ?? []) {
    const v = e.loans?.find((x) => x.k === l.k)?.interest;
    near(`running loan ${l.k + 1}'s interest last year`, l.interest === undefined ? undefined : fixedToNumber(l.interest), v?.interest, HALF_PAISA);
  }
  return out;
}

/** The twin's figures in rupees, for the hand-worked checks: each way's largest, worth (to the paisa) and tenure. */
function figures(c: TwinInput) {
  const t = twin(c), e = engine(c);
  expect(differences(c, t, e)).toEqual([]);
  const way = (id: string) => { const w = t.ways[id]; return w && { largest: rupees(w.largest), worth: Math.round(fixedToNumber(w.worth) * 100) / 100, months: w.months, first: rupees(w.first), last: rupees(w.last) }; };
  const room = (k: number) => Math.round(qToNumber(t.rooms[k].room) * 100) / 100;
  return { t, e, way, room };
}

// ---- The named cases: Rahul's norms, each fact and each way at least once ----
const TODAY = '2026-11-28';
const SAL = { deductions: 0, hasVariable: false, hasBonus: false };
const BIZ = { depreciation: 0, all3: true };
/** No tax in the last ITR (ELIG6c). */
const NIL = { tax: 0 };
const READY = { purpose: 'ready', letting: false, asset: { value: 50000000, marginPct: 20 } };
const R1: TwinInput = { loan: 'home', ...READY, today: TODAY, joint: true, applicants: [
  { profile: 'business', dob: '1976-11-01', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: NIL },
  { profile: 'professional', dob: '1966-11-01', incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 900000, ...BIZ }], itr: NIL }], running: 0, ratePct: 8.5, wanted: 20000000, stepPct: 5 };
const LOAN = { emi: 21248, ends: '2029-04', pays: 'all' as const, inBooks: true, amount: 1000000, balance: 545324, opened: '2024-04' };
const OWNER: TwinInput = { loan: 'home', ...READY, today: TODAY, applicants: [{ profile: 'business', dob: '1986-06-15', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0, all3: true }], itr: { tax: 0 } }],
  anyRunning: true, loans: [LOAN], ratePct: 8.5 };
const F4: TwinInput = { loan: 'home', ...READY, applicants: [30, 50, 57, 64].map((age) => ({ profile: 'business', age, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 400000, ...BIZ }], itr: NIL })), running: 0, ratePct: 8.5 };
const S1: TwinInput = { loan: 'home', ...READY, letting: true, letValue: 5000000, applicants: [{ profile: 'salaried', age: 35, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 80000, ...SAL }, { kind: 'rent', verifiable: true, continuous: true, amount: 20000, taxes: 12000, upkeep: 0 }] }],
  home: 'own-live', running: 8000, ratePct: 8.5, wanted: 6000000 };
const B1 = (interest: 'paid' | 'added'): TwinInput => ({ loan: 'home', ...READY, purpose: 'under-construction', applicants: [{ profile: 'salaried', age: 40, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 100000, ...SAL }] }], running: 0, ratePct: 8.5, build: { months: 24, moratorium: true, interest } });
const ENDS: TwinInput = { loan: 'vehicle', asset: { value: 2000000, marginPct: 10 }, applicants: [{ profile: 'salaried', age: 30, retireAge: 58, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 60000, ...SAL }] }], running: 20000, ends: [{ emi: 12000, monthsLeft: 18 }], ratePct: 9.5 };
const LRD: TwinInput = { loan: 'lrd', lease: { rent: 500000, taxes: 600000, monthsLeft: 120 }, asset: { value: 600000000, marginPct: 40 }, applicants: [], ratePct: 9.5 };
const VEH: TwinInput = { loan: 'vehicle', asset: { value: 50000000, marginPct: 10 }, applicants: [{ profile: 'salaried', age: 30, retireAge: 58, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 60000, ...SAL }] }], running: 0, ratePct: 9.5, balloonPct: 20, stepPct: 5, downPct: 5 };
const MORT: TwinInput = { loan: 'mortgage', forWhom: 'own', asset: { value: 500000000, marginPct: 40 }, applicants: [{ profile: 'business', age: 50, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: NIL }], running: 0, ratePct: 10, lump: 2000000 };
const NCE = (card: boolean): TwinInput => ({ loan: 'nce', applicants: [], ratePct: 15, noCost: { price: 60000, months: 6, card, fee: 199 } });
const PROP: TwinInput = { loan: 'property', forWhom: 'own', today: TODAY, asset: { value: 30000000, marginPct: 40 }, applicants: [{ profile: 'professional', age: 42, incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 2400000, depreciation: 50000, all3: true }, { kind: 'interest', verifiable: true, continuous: true, amount: 120000, paid: 0, all3: true }], itr: { tax: 300000, total: 2520000 } }], running: 15000, ratePct: 10.5, stepPct: 5, lump: 3000000 };
const PERSONAL: TwinInput = { loan: 'personal', today: TODAY, applicants: [{ profile: 'salaried', age: 33, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 90000, deductions: 4000, hasVariable: false, hasBonus: false }] }], running: 5000, ratePct: 12, downPct: 5 };
const CONSUMER: TwinInput = { loan: 'consumer', today: TODAY, asset: { value: 150000, marginPct: 10 }, applicants: [{ profile: 'salaried', age: 28, retireAge: 58, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 40000, ...SAL }] }], running: 0, ratePct: 14 };
/** Running EMIs of ₹25,000 on a salary of ₹30,000 for the first 12 months, while interest is added till possession at 24. */
const SHORT_HOLD: TwinInput = { loan: 'home', ...READY, purpose: 'under-construction', today: TODAY, applicants: [{ profile: 'salaried', age: 40, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 30000, ...SAL }] }],
  running: 25000, ends: [{ emi: 25000, monthsLeft: 12 }], ratePct: 8.5, build: { months: 24, moratorium: true, interest: 'added' } };
/** VEH's applicant buying a vehicle of ₹24,46,667: 90% is ₹22,02,000.30, the limit ₹22,02,000, what the room's ₹22,02,645.64 rounds down to. */
const AT_LIMIT: TwinInput = { ...VEH, asset: { value: 2446667, marginPct: 10 }, balloonPct: undefined, stepPct: undefined, downPct: undefined };

describe('ELIG2 twin: the engine against the twin, on the named cases and the hand-worked figures', () => {
  it('R1, Rahul’s two applicants: one income lasts longer, so the one EMI holds to the lowest surplus of its tenure', () => {
    const { t, way } = figures(R1);
    expect(t.rooms.map((r) => [r.from, r.to, qToNumber(r.room)])).toEqual([[1, 180, 125000], [181, 300, 60000]]);
    expect(way('emi')).toMatchObject({ largest: 12693000, worth: 12693711.65, months: 180, first: 124993 });
    expect(way('tiered')).toMatchObject({ largest: 14052000, worth: 14052044.26 });
    expect(way('principal')).toMatchObject({ largest: 10449000, worth: 10449557.52, months: 205 });
    expect(way('step')).toMatchObject({ largest: 16921000, worth: 16921211.46, months: 180 });
    expect([t.main, Math.round(qToNumber(t.morePct!) * 100) / 100, t.limit]).toEqual(['tiered', 10.71, 'income']);
  });

  it('a business owner’s running loan in the books: last year’s interest added back, paid whole and paid in part', () => {
    const whole = figures(OWNER);
    expect(Math.round(fixedToNumber(whole.t.loans![0].interest!) * 100) / 100).toBe(77198.16);
    expect([whole.room(0), whole.t.rooms[0].to, whole.room(1)]).toEqual([42611.91, 29, 63859.91]);
    expect([whole.way('emi')?.largest, whole.way('ends')?.largest, whole.way('principal')?.largest]).toEqual([5541000, 7749000, 4321000]);
    expect([whole.way('emi')?.worth, whole.way('ends')?.worth, whole.way('principal')?.worth]).toEqual([5541833.91, 7749959.41, 4321207.59]);
    const part = figures({ ...OWNER, loans: [{ ...LOAN, pays: 'part', part: 10624 }] });
    expect(Math.round(fixedToNumber(part.t.loans![0].added!) * 100) / 100).toBe(38599.08);
    expect([part.way('emi')?.worth, part.way('ends')?.worth, part.way('principal')?.worth]).toEqual([6672526.26, 7776589, 5202857.32]);
  });

  it('EL-9, Rahul’s paper LE-2026-B24NE6: tiers by exit age only; the running loans’ ends an option, not recommended at 9.5%', () => {
    // Applicant 1 salaried to 60 (month 259), applicant 2 in business to 75 (past the 30 years); running EMIs of ₹15,000
    // (to Nov 2030) and ₹8,629 (to Nov 2029). Before EL-9 the tiers stepped up at each loan's end: ₹2,47,34,000.
    const C: TwinInput = { loan: 'home', purpose: 'ready', letting: true, home: 'own-live', letValue: 37500000, asset: { value: 37500000, marginPct: 25 }, today: '2026-12-01', joint: true,
      applicants: [
        { dob: '1988-07-22', profile: 'salaried', retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 139648, deductions: 12474, hasVariable: false, hasBonus: false }] },
        { dob: '1985-08-31', profile: 'business', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 448063, depreciation: 28697, all3: true, prior: { profit: 1024408, depreciation: 25792 } }], itr: { tax: 0 }, itrPrior: { tax: 0 } },
      ],
      anyRunning: true, loans: [{ emi: 15000, ends: '2030-11', who: 1, pays: 'all' }, { emi: 8629, ends: '2029-11', who: 2, pays: 'all', inBooks: false }], ratePct: 7.5 };
    const { t, way } = figures(C);
    expect(t.ways.tiered?.tiers?.map((x) => [x.from, x.to])).toEqual([[1, 259], [260, 360]]);
    expect([way('emi')?.largest, way('tiered')?.largest, way('ends')?.largest, t.main]).toEqual([21562000, 22586000, 24734000, 'emi']);
    expect(t.ends).toEqual({ more: 214800000n, recommended: false });
  });

  it('F4, four applicants: four tiers', () => {
    const { t, way } = figures(F4);
    expect(t.ways.tiered?.tiers?.length).toBe(4);
    expect(way('emi')).toMatchObject({ largest: 7130000, worth: 7130800.88, months: 132 });
    expect(way('tiered')).toMatchObject({ largest: 9290000, worth: 9290296.76 });
    expect(way('principal')).toMatchObject({ largest: 7764000, worth: 7764239.16, months: 274 });
  });

  it('F5, four applicants and a running loan that ends: tiers by exit age, four; at the loan’s end, five stretches held to four (EL-7 point 4, EL-9)', () => {
    const F5: TwinInput = { ...F4, running: undefined, today: '2026-11-28', joint: true, anyRunning: true, loans: [{ emi: 20000, ends: '2031-11', who: 1, pays: 'all', inBooks: false }] };
    const { t, way } = figures(F5);
    expect(t.ways.tiered?.tiers?.length).toBe(4);
    expect(t.ways.tiered?.tiers?.map((x) => [x.from, x.to])).toEqual([[1, 132], [133, 216], [217, 300], [301, 360]]);
    expect(way('tiered')).toMatchObject({ largest: 7578000 });
    expect(t.ways.ends?.tiers?.map((x) => [x.from, x.to])).toEqual([[1, 60], [61, 132], [133, 216], [217, 300]]);
    expect(way('ends')).toMatchObject({ largest: 8198000 });
    // 6,20,000 more than the tiers by exit age, 8.2%: under 10%, so not recommended.
    expect(t.ends).toEqual({ more: 62000000n, recommended: false });
    expect(way('emi')).toMatchObject({ largest: 6626000 });
    // EL-13: one EMI and each count of tiers, every one worked by every cut into exactly that many.
    expect(t.counts?.map((x) => [x.count, rupees(x.way.largest), rupees(x.way.interest)])).toEqual([[1, 6626000, 6332945], [2, 7176000, 9141713], [3, 7461000, 9295412], [4, 7578000, 10373038]]);
    // Picked, the pick leads, the tiers at the loan's end too, though under 10%.
    for (const [repay, main, n] of [[1, 'emi', 4], [2, 'tiered', 2], [3, 'tiered', 3], ['ends', 'ends', 4]] as const) {
      const x = figures({ ...F5, repay }).t;
      expect([x.main, x.chosen, x.ways.tiered?.tiers?.length]).toEqual([main, true, n]);
    }
  });

  it('EL-13, Rahul’s three applicants, the eldest’s income stopping in 9 years: one EMI, two tiers or three, each its loan and interest', () => {
    const T3: TwinInput = { loan: 'home', ...READY, joint: true, applicants: [35, 40, 51].map((age) => ({ profile: 'salaried', age, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 50000, ...SAL }] })), running: 0, ratePct: 8.5 };
    const { t, way } = figures(T3);
    expect(t.counts?.map((x) => [x.count, rupees(x.way.largest), rupees(x.way.interest), x.way.months])).toEqual([[1, 7530000, 3269271, 108], [2, 9926000, 8793833, 240], [3, 10194000, 10320837, 300]]);
    // Unpicked: three tiers lead, the first ending as the eldest retires (month 108).
    expect([t.main, t.chosen, t.ways.tiered?.tiers?.map((x) => x.to)]).toEqual(['tiered', undefined, [108, 240, 300]]);
    expect(way('tiered')?.largest).toBe(10194000);
    expect(figures({ ...T3, repay: 2 }).t.ways.tiered?.tiers?.map((x) => x.to)).toEqual([108, 240]);
    expect(figures({ ...T3, repay: 1 }).t.main).toBe('emi');
    // A ₹1.25 crore home: RBI's 75% holds two tiers and three alike to ₹93,75,000, so three are not offered.
    const held = figures({ ...T3, asset: { value: 12500000, marginPct: 20 } }).t;
    expect([rupees(held.cap!.amount), held.counts?.map((x) => x.count), held.ways.tiered?.tiers?.length]).toEqual([9375000, [1, 2], 2]);
  });

  it('S1, a salary, rent and future rent: counted while they live in their home, and while away (ELIG23 point 5)', () => {
    const { t, way, room } = figures(S1);
    expect([qToNumber(t.rooms[0].income), room(0), t.rooms[0].to, room(1)]).toEqual([109000, 57400, 300, 9400]);
    expect(way('emi')).toMatchObject({ largest: 7128000, worth: 7128423.92 });
    expect(way('tiered')).toMatchObject({ largest: 7183000, worth: 7183555.61 });
    expect(way('principal')?.largest).toBe(5510000);
    expect(t.main).toBe('emi');
    // ELIG23 point 5: future rent no longer waits on the home they live in; the page asks for the home's proof instead.
    expect(figures({ ...S1, home: 'own-away' }).way('emi')?.largest).toBe(7128000);
  });

  it('G1, Rahul’s government employee (ELIG5): half the balance repaid at retirement, a smaller EMI from the pension', () => {
    const G1: TwinInput = { loan: 'home', purpose: 'ready', today: '2026-12-01', home: 'own-live', letting: true, letValue: 20000000,
      asset: { value: 20000000, marginPct: 20 }, ratePct: 8.5, running: 0, applicants: [{ profile: 'salaried', dob: '1970-05-15', retireAge: 60, incomes: [
        { kind: 'salary', verifiable: true, continuous: true, amount: 150000, deductions: 30000, hasVariable: false, hasBonus: false }, { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pay', amount: 100000, commute: false }, { kind: 'future', amount: 20000000 }] }] };
    const { t, way } = figures(G1);
    expect(way('retire')).toMatchObject({ largest: 12113000, worth: 12113726.87, first: 110000 });
    expect([way('tiered')?.largest, way('emi')?.largest, t.main]).toEqual([8007000, 6021000, 'retire']);
    expect(figures({ ...G1, retirePct: 40 }).way('retire')).toMatchObject({ largest: 10745000, worth: 10745149.47 });
    expect(figures({ ...G1, benefits: 2000000 }).t.main).toBe('tiered');
  });


  it('X, Rahul’s Applicant X (ELIG6): nothing commuted, the figures stand; 40% commuted, the room after retirement falls till restored', () => {
    const X = (c: object): TwinInput => ({ loan: 'home', purpose: 'under-construction', today: '2026-12-01', joint: false, build: { months: 24, moratorium: true, interest: 'paid' },
      home: 'own-live', letting: true, letValue: 24000000, asset: { value: 24000000, marginPct: 20 }, ratePct: 7.35, wanted: 18000000, anyRunning: false, running: 0,
      applicants: [{ dob: '1970-05-17', profile: 'salaried', retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 255460, deductions: 64890, hasVariable: false, hasBonus: false },
        { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pay', amount: 208640, ...c }, { kind: 'future', amount: 24000000 }] }] });
    const none = figures(X({ commute: false })), forty = figures(X({ commute: true, commutePct: 40 }));
    expect([none.way('retire')?.largest, none.way('retire')?.first, none.way('tiered')?.largest, none.way('emi')?.largest]).toEqual([18000000, 147896, 13077000, 11688000]);
    expect([rupees(none.t.ways.tiered!.interest), rupees(none.t.ways.emi!.interest)]).toEqual([10468540, 10186043]);
    expect(forty.t.rooms.map((r) => [r.from, r.to, qToNumber(r.room)])).toEqual([[1, 24, 140570], [25, 41, 188570], [42, 221, 66355.2]]);
    // ELIG6b: the lump sum (41,728 × 12 × 8.194) joins the sum repaid at retirement, so the loan is the property's limit again.
    expect([forty.way('retire')?.largest, forty.way('retire')?.first, forty.way('tiered')?.largest, forty.way('emi')?.largest]).toEqual([18000000, 147896, 9547000, 7580000]);
  });
  it('X letting a flat now (ELIG6b): the rent after its share of the tax on the whole income', () => {
    const X = (rent: object): TwinInput => ({ loan: 'home', purpose: 'under-construction', today: '2026-12-01', joint: false, build: { months: 24, moratorium: true, interest: 'paid' },
      home: 'own-live', letting: true, letValue: 24000000, asset: { value: 24000000, marginPct: 20 }, ratePct: 7.35, wanted: 18000000, anyRunning: false, running: 0,
      applicants: [{ dob: '1970-05-17', profile: 'salaried', retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 255460, deductions: 64890, hasVariable: false, hasBonus: false },
        { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pay', amount: 208640, commute: false }, { kind: 'future', amount: 24000000 }, { kind: 'rent', verifiable: true, continuous: true, amount: 40000, taxes: 24000, upkeep: 0, ...rent }] }] });
    // The rent a month in the room, the take-home floor met by the salary (by hand, tests/eligibility.test.ts ELIG6b):
    // 33,211.3326 (D-POL-63: no tax is typed on an income, so the rent's is always its share).
    const shared = figures(X({}));
    expect(shared.room(0) - figures(X({ amount: 0 })).room(0)).toBeCloseTo(33211.33, 2);
  });
    it('B1, possession in 24 months: interest paid till then, and interest added', () => {
    const paid = figures(B1('paid')), added = figures(B1('added'));
    expect(paid.way('emi')).toMatchObject({ largest: 6626000, worth: 6626484.73 });
    expect(paid.t.ways.emi!.interest > 0n && rupees(paid.t.ways.emi!.largest) * 8.5 / 1200 <= 60000).toBe(true);
    expect(added.way('emi')).toMatchObject({ largest: 5593000, worth: 5593883.19 });
  });

  it('P74 and DOB: a pension at 74, and a date of birth', () => {
    expect(figures({ loan: 'home', ...READY, applicants: [{ age: 74, incomes: [{ kind: 'pension', verifiable: true, continuous: true, amount: 60000, all3: true }], itr: NIL }], running: 0, ratePct: 9 }).way('emi'))
      .toMatchObject({ largest: 411000, worth: 411656.86, months: 12 });
    const dob = figures({ loan: 'home', ...READY, today: TODAY, applicants: [{ profile: 'business', dob: '1966-06-15', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: NIL }], running: 0, ratePct: 8.5 });
    expect(dob.way('emi')).toMatchObject({ largest: 6007000, worth: 6007573.28, months: 175 });
    expect(dob.way('principal')?.worth).toBe(4688372.09);
  });

  it('AB, a salary to 60 and a business to 75, with running EMIs', () => {
    const { way } = figures({ loan: 'home', ...READY, applicants: [{ profile: 'business', age: 45, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 50000, ...SAL }, { kind: 'business', verifiable: true, continuous: true, amount: 1500000, ...BIZ }], itr: NIL }], running: 25000, ratePct: 8.5 });
    expect(way('emi')).toMatchObject({ largest: 10154000, worth: 10154969.32, months: 180 });
    expect(way('tiered')).toMatchObject({ largest: 11580000, worth: 11580166.83 });
    expect(way('principal')).toMatchObject({ largest: 8579000, worth: 8579823.7, months: 219 });
  });

  it('a salary with variable pay and a bonus; profit over two years, risen (averaged) and fallen (latest)', () => {
    const sal = figures({ loan: 'home', ...READY, applicants: [{ profile: 'salaried', age: 40, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 100000, deductions: 10000, hasVariable: true, variable: 5000, hasBonus: true, bonus: { all3: true, amount: 120000 } }] }], running: 0, ratePct: 8.5 });
    expect([qToNumber(sal.t.rooms[0].income), sal.room(0), sal.t.rooms[0].to]).toEqual([97500, 58500, 240]);
    expect([sal.way('emi')?.worth, sal.way('principal')?.worth]).toEqual([6741004.13, 5200000]);
    // ELIG11: the borrower's pick, made as the earlier rule would (rose: the average; fell: the latest).
    const biz = (latest: [number, number, number], prior: [number, number, number], basis: 'latest' | 'avg2' | 'avg3', prior2?: [number, number, number]) => figures({ loan: 'home', ...READY, applicants: [{ profile: 'business', age: 40, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: latest[0], depreciation: latest[1], all3: true,
      prior: { profit: prior[0], depreciation: prior[1] }, basis,
      ...(prior2 ? { prior2: { profit: prior2[0], depreciation: prior2[1] } } : {}) }], itr: { tax: latest[2], total: latest[0] }, itrPrior: { tax: prior[2], total: prior[0] },
      ...(prior2 ? { itrPrior2: { tax: prior2[2], total: prior2[0] } } : {}) }], running: 0, ratePct: 8.5 });
    const rose = biz([1200000, 100000, 200000], [1000000, 100000, 150000], 'avg2'), fell = biz([1000000, 100000, 150000], [1200000, 100000, 200000], 'latest');
    expect([Math.round(qToNumber(rose.t.rooms[0].income) * 100) / 100, rose.room(0), rose.way('emi')?.worth, rose.way('principal')?.worth]).toEqual([85416.67, 51250, 6665249.22, 5197183.1]);
    expect([fell.room(0), fell.way('emi')?.worth, fell.way('principal')?.worth]).toEqual([47500, 6177548.06, 4816901.41]);
    // ELIG11 (UX-22.7): three years. Model-worked by hand: 11,00,000; 9,50,000; and 8,00,000 + 1,00,000 − 1,00,000 =
    // 8,00,000; the average 28,50,000 ÷ 3 = 9,50,000 a year, 79,166.67 a month: the latest year's of `fell`, so its room too.
    const three = biz([1200000, 100000, 200000], [1000000, 100000, 150000], 'avg3', [800000, 100000, 100000]);
    expect([Math.round(qToNumber(three.t.rooms[0].income) * 100) / 100, Math.round(three.room(0) * 100) / 100]).toEqual([79166.67, 47500]);
  });
  it('ELIG11: a partner’s remuneration over three years, the pick bearing the latest ITR’s tax by its part', () => {
    const rem = (basis: 'latest' | 'avg2' | 'avg3') => figures({ loan: 'home', ...READY, applicants: [{ profile: 'business', age: 45, incomes: [{ kind: 'remuneration', verifiable: true, continuous: true, amount: 900000, prior: { amount: 720000 }, prior2: { amount: 600000 }, basis }],
      itr: { tax: 90000, total: 900000 } }], running: 0, ratePct: 8.5 });
    // Model-worked by hand: 10% tax; 8,10,000, 7,29,000 and 6,66,000 a year counted.
    expect((['latest', 'avg2', 'avg3'] as const).map((b) => Math.round(qToNumber(rem(b).t.rooms[0].income) * 100) / 100)).toEqual([67500, 60750, 55500]);
  });

  it('the asset’s limit, binding and not: RBI’s bands, an improvement, a plot and a building', () => {
    const cap = (asset: TwinInput['asset'], purpose = 'ready', build?: TwinInput['build']) => figures({ ...R1, purpose, asset, build });
    expect([25e5, 35e5, 1e7, 2e7].map((value) => rupees(cap({ value, marginPct: 10 }).t.cap!.amount))).toEqual([2250000, 3000000, 7500000, 15000000]);
    expect(rupees(cap({ value: 2e7, marginPct: 10 }, 'improve').t.cap!.amount)).toBe(18000000);
    expect(rupees(cap({ value: 2e6, plot: 1e6, marginPct: 10 }, 'plot-build', { months: 12, interest: 'paid' }).t.cap!.amount)).toBe(2700000);
    const held = cap({ value: 1e7, marginPct: 20 });
    expect([held.t.limit, held.way('emi')?.largest, held.t.ways.emi?.capped, held.t.ways.tiered]).toEqual(['property', 7500000, true, undefined]);
    const free = figures(R1);
    expect([rupees(free.t.cap!.amount), free.t.cap!.sets, free.t.limit]).toEqual([37500000, 'rbi', 'income']);
  });

  it('lease rental discounting: the share asked (70%, 75%) and left blank (85%, assumed)', () => {
    const l85 = figures(LRD), l70 = figures({ ...LRD, lease: { ...LRD.lease, sharePct: 70 } });
    expect([l85.room(0), l85.way('emi')?.worth, l85.way('principal')?.worth, l85.t.ways.emi?.months]).toEqual([382500, 29560063.36, 23538461.54, 120]);
    expect([l70.room(0), l70.way('emi')?.worth, l70.way('principal')?.worth]).toEqual([315000, 24343581.59, 19384615.38]);
    const l75 = figures({ ...LRD, lease: { ...LRD.lease, sharePct: 75 }, stepPct: 5 });
    expect([l75.room(0), Object.keys(l75.t.ways).sort()]).toEqual([337500, ['emi', 'principal', 'step']]);
  });

  it('a vehicle: one EMI, a balloon, equal principal, step-up and step-down; running EMIs that end', () => {
    const { way } = figures(VEH);
    expect([way('emi')?.worth, way('balloon')?.worth, way('principal')?.worth, way('step')?.worth, way('down')?.worth]).toEqual([2202645.64, 2455909.82, 1816216.22, 2515284.89, 1935083.95]);
    expect([way('emi')?.largest, way('balloon')?.largest, way('principal')?.largest, way('step')?.largest, way('down')?.largest]).toEqual([2202000, 2455000, 1816000, 2515000, 1935000]);
    const ends = figures(ENDS);
    expect([ends.room(0), ends.t.rooms[0].to, ends.room(1)]).toEqual([16000, 18, 28000]);
    expect([ends.way('emi')?.worth, ends.way('emi')?.largest, ends.way('ends')?.worth, ends.way('ends')?.largest, ends.t.ends?.recommended]).toEqual([978953.62, 978000, 1512590.89, 1512000, true]);
  });

  it('a mortgage with interest only, a loan against property, a personal loan, a consumer loan', () => {
    const mort = figures(MORT);
    expect(mort.way('emi')?.worth).toBe(5583446.33);
    expect([mort.way('bullet')?.largest, mort.way('bullet')?.first, rupees(mort.t.ways.bullet!.lump!)]).toEqual([2000000, 16667, 2000000]);
    const ways = (c: TwinInput) => Object.keys(figures(c).t.ways).sort();
    expect(ways(PROP)).toEqual(['bullet', 'emi', 'principal', 'step']);
    expect(ways(PERSONAL)).toEqual(['down', 'emi']);
    expect(ways(CONSUMER)).toEqual(['emi']);
  });

  it('a no-cost EMI, on a credit card and not', () => {
    const card = twin(NCE(true)).noCost!, plain = twin(NCE(false)).noCost!;
    expect(differences(NCE(true))).toEqual([]);
    expect(differences(NCE(false))).toEqual([]);
    expect([card.emi, card.loan, card.interest, card.gst, card.cost].map((x) => rupees(x!))).toEqual([10000, 57460.1, 2539.91, 457.19, 656.19]);
    expect(Math.round(fixedToNumber(card.ratePct!) * 1000) / 1000).toBe(3.759);
    expect([plain.gst, plain.cost].map((x) => rupees(x!))).toEqual([0, 199]);
  });
});

describe('ELIG6c twin: incomes from the last ITR, after their share of its tax (D-POL-40)', () => {
  it('Rahul’s scenario: ₹1,34,375 per month counted, as worked by hand in tests/eligibility.test.ts (ELIG23 point 4)', () => {
    const { t } = figures({ loan: 'home', ...READY, applicants: [{ profile: 'business', age: 45, incomes: [
      { kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0, all3: true }, { kind: 'commission', verifiable: true, continuous: false, amount: 200000, all3: false },
      { kind: 'interest', verifiable: true, continuous: true, amount: 100000, paid: 0, all3: true }, { kind: 'exempt', verifiable: true, continuous: true, amount: 300000, all3: true }], itr: { tax: 250000, total: 2000000 } }], running: 0, ratePct: 8.5 });
    // Exactly 16,12,500 ÷ 12: the rational, not a float. The commission's ticks no longer gate it (ELIG23 point 4).
    expect([t.rooms[0].income.n * 12n, t.rooms[0].income.d]).toEqual([1612500n * t.rooms[0].income.d, t.rooms[0].income.d]);
  });
});

describe('ELIG2 twin: the 120-case sweep, every loan, profile and way', () => {
  const cases = sweepCases();
  it('makes 120 cases, every loan among them', () => {
    expect(cases.length).toBe(120);
    expect(new Set(cases.map((c) => c.loan)).size).toBe(9);
  });
  it('the engine matches the twin on every case', () => {
    const bad: string[] = [];
    cases.forEach((c, k) => { const d = differences(c); if (d.length) bad.push(`case ${k} (${c.loan}): ${d.join(' | ')}`); });
    expect(bad).toEqual([]);
  });
});

// ELIG14: a rent's tax is its share of the whole income taxed today; with interest paid beside interest earned, variable pay
// or a bonus on their own lines, or interest added back to a profit, the check once read that whole income apart from
// the engine and withheld good cases (₹55 to over ₹5,000 a month apart).
describe('ELIG14 twin: a rent beside other incomes taxed today, 40 mixes', () => {
  it('the engine, its check and the twin agree on every mix', () => {
    const bad: string[] = [];
    mixCases().forEach((c, k) => { const d = differences(c); if (d.length) bad.push(`mix ${k}: ${d.join(' | ')}`); });
    expect(bad).toEqual([]);
  });
});

// Where the engine and the twin part, reported to Rahul on 28-11-2026 and pinned here until Rahul decides: the twin is
// not bent to agree. When the engine changes, these fail and say which way it went.
describe('ELIG2 twin: the engine and the twin part (for Rahul to decide)', () => {
  it('interest added till possession: months that pay nothing ask nothing of the room (the engine asks room ≥ 0, eligibility.ts:769)', () => {
    // Months 25–240: room 30,000 − 12,000 = ₹18,000. 18,000 × a(216) ÷ (1+r)^24 = 0.3 × B1's 55,93,883.19 = 16,78,164.96.
    const t = twin(SHORT_HOLD), e = engine(SHORT_HOLD);
    expect([rupees(t.ways.emi!.largest), Math.round(fixedToNumber(t.ways.emi!.worth) * 100) / 100, t.ways.emi!.months]).toEqual([1678000, 1678164.96, 240]);
    expect(rupees(t.ways.principal!.largest)).toBe(1297000);
    expect([Object.keys(e.ways), e.noRoom]).toEqual([[], true]);
  });

  it('the room’s loan rounds down to exactly the asset’s limit: the engine says the income holds and keeps worth above the limit (eligibility.ts:960)', () => {
    const t = twin(AT_LIMIT), e = engine(AT_LIMIT), w = t.ways.emi!;
    expect([rupees(w.largest), fixedToNumber(w.worth), w.capped, t.limit]).toEqual([2202000, 2202000, true, 'property']);
    expect([e.ways.emi!.largest, Math.round(e.ways.emi!.worth * 100) / 100, e.ways.emi!.capped, e.limit]).toEqual([2202000, 2202645.64, undefined, 'income']);
    expect(differences(AT_LIMIT)).toEqual(['emi worth: twin 2202000, engine 2202645.640578063', 'limit: twin property, engine income']);
  });
});

describe('ELIG2 twin: independence', () => {
  it('imports nothing of the engine’s but its data files', () => {
    const src = readFileSync('tests/eligibility-twin.ts', 'utf8');
    const from = [...src.matchAll(/\b(?:import|export)\b[^;'"]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)|\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)|^\s*import\s*['"]([^'"]+)['"]/gm)]
      .map((m) => m[1] ?? m[2] ?? m[3] ?? m[4]);
    expect(from.length).toBeGreaterThan(0);
    expect(from.filter((p) => p.includes('engine/') && !/^\.\.\/engine\/data\/[\w-]+\.json$/.test(p))).toEqual([]);
    expect(from.filter((p) => !p.startsWith('../engine/data/'))).toEqual([]);
  });
});

describe('ELIG15b: the loan asked repaid each way, over the sweep and the mixes', () => {
  // Each case at three shares of its largest loan, a few hundred rupees off the thousand: every way that carries the loan
  // asked is planned at that very sum, walked again by the check (closed, each month within its room, the payments worth the
  // loan, the way's own rule), and the picks take the least interest and the lowest first EMI among every plan.
  it('every plan holds, and the picks are the least and the lowest', () => {
    let planned = 0;
    for (const base of [...sweepCases(), ...mixCases()]) {
      const e0 = eligibility(base as EligInput), main = e0.main ? e0.ways[e0.main] : undefined;
      if (!main) continue;
      for (const f of [0.3, 0.6, 0.95]) {
        const i = { ...base, wanted: Math.round((main.largest * f) / 1000) * 1000 + 537 } as EligInput, e = checkedEligibility(i);
        expect(e.check.notes).toEqual([]);
        const p = askedPlans(e, 'interest'), q = askedPlans(e, 'first');
        if (!p || !q) continue;
        planned += Object.keys(e.wanted?.ways ?? {}).length;
        expect(p.pick.interest).toBe(Math.min(...p.plans.map((x) => x.interest)));
        expect(q.pick.first).toBe(Math.min(...q.plans.map((x) => x.first)));
        for (const x of p.plans) expect(x.vsEmi).toBe(x.interest - e.wanted!.interest);
      }
    }
    expect(planned).toBeGreaterThan(300);
  }, 30000); // the sweep and the mixes, each way planned: ~3 s alone, past the 5 s default when CI runs every file at once (as capacity)
});
