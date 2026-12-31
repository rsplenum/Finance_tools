/** DESK-ELIG: the credit officer on an eligibility, each figure worked again here by hand from the closed forms, apart
 * from the engine: the income kept, the EMI factor, RBI's bands, the purchase's sum. */
import { describe, expect, it } from 'vitest';
import type { EligInput } from '../engine/eligibility';
import { capOf, eligibility, wayRows } from '../engine/eligibility';
import { carriesAt, runElig } from '../engine/elig-seat';
import { eligDocuments } from '../engine/elig-documents';
import { eligDiagnosisOf, eligFragilityOf, eligMakeItWork, eligOfficerQueries, eligRead, ownCeiling, sameSays, tenure } from '../engine/elig-officer';
import { rs } from '../engine/util';
import { rateLine } from '../site/src/eligibility/glance';

const L = 100000;
/** A salaried applicant of 44 (retires at 60): ₹net a month in hand after tax, no loan running. */
const home = (net: number, o: Partial<EligInput> = {}): EligInput => ({ loan: 'home', purpose: 'resale', today: '2026-11-28', simple: true, joint: false,
  applicants: [{ dob: '1982-05-10', retireAge: 60, noLoans: true, incomes: [{ kind: 'salary', amount: net }], itr: { tax: 0, other: 0 } }],
  letting: false, asset: { value: 60 * L, marginPct: 20 }, ratePct: 8.5, ...o });
const withLoan = (i: EligInput, emi: number, balance?: number): EligInput => ({ ...i, anyRunning: true, applicants: i.applicants.map((a) => ({ ...a, noLoans: undefined })),
  loans: [{ type: 'car', emi, ends: '2045-06', who: 1, pays: 'all', ...(balance ? { balance } : {}) } as never] });
/** The loan an EMI repays: the plain sum of each month's instalment discounted, no closed form. */
const worth = (emi: number, pct: number, n: number) => { let v = 0; for (let k = 1; k <= n; k++) v += emi / (1 + pct / 1200) ** k; return v; };
const down = (n: number) => Math.floor(n / 1000) * 1000;
/** 60% of an income up to ₹15 lakh a year may go to EMIs; above it all but ₹50,000 a month. */
const room = (net: number, running = 0) => (net * 12 <= 15 * L ? net * 0.6 : net - 50000) - running;
const near = (a: number | undefined, b: number) => { expect(a).toBeDefined(); expect(Math.abs(a! - b)).toBeLessThanOrEqual(1000); };
const read = (i: EligInput) => eligRead(i, runElig(i))!;
const ask = (i: EligInput) => eligOfficerQueries(i, runElig(i));

describe('the competing ceilings', () => {
  // May 1982 + 60 years = May 2042; from November 2026 that is 15 years 6 months, 186 months.
  it.each([
    // [price, the LTV cap by RBI's bands and a margin of 10%]
    [30 * L, 27 * L], [35 * L, 30 * L], [60 * L, 48 * L], [90 * L, 72 * L], [120 * L, 90 * L],
  ])('a home of %i: the lowest of FOIR, LTV and age', (price, ltv) => {
    for (const net of [60000, 90000, 180000]) {
      const i = home(net, { asset: { value: price, marginPct: 10 } }), r = read(i);
      near(r.income, down(worth(room(net), 8.5, 360))); near(r.aged, down(worth(room(net), 8.5, 186)));
      expect(r.property).toBe(ltv);
      expect(r.eligible).toBe(Math.min(r.income, r.property!, r.aged));
      expect(r.binds).toBe(r.eligible === ltv ? 'property' : 'age');
    }
  });
  it('a loan against property: the bank’s margin alone, and its 15 years', () => {
    const i = home(90000, { loan: 'mortgage', purpose: undefined, forWhom: 'own', asset: { value: 100 * L, marginPct: 35 } }), r = read(i);
    expect(r.property).toBe(65 * L);
    near(r.eligible, down(worth(54000, 8.5, 180))); expect(r.binds).toBe('income');
    expect(r.funding).toBeUndefined();
  });
  it('the stamp duty and registration join the cost only on a home of ₹10 lakh or less', () => {
    expect(capOf(home(90000, { asset: { value: 9 * L, marginPct: 10 }, charges: 60000 }))!.amount).toBe(864000);
    expect(capOf(home(90000, { asset: { value: 11 * L, marginPct: 10 }, charges: 60000 }))!.amount).toBe(990000);
    expect(runElig(home(90000, { asset: { value: 9 * L, marginPct: 10 }, charges: 60000 })).check.ok).toBe(true);
  });
  it('the own money’s ceiling is the largest price it can carry, found by trying every price', () => {
    for (const own of [5 * L, 8 * L, 12 * L, 25 * L]) {
      const i = home(90000, { own, charges: 1 * L }), left = own - 1 * L;
      let best = 0;
      // Above ₹10 lakh, where the charges stay out of the cost the loan is measured on.
      for (let v = 11 * L; v <= 200 * L; v += 1000) { const c = capOf({ ...i, asset: { value: v, marginPct: 20 } })!.amount; if (v - c <= left + 1000) best = Math.max(best, Math.min(c, v - left)); }
      expect(Math.abs(ownCeiling(i)! - best)).toBeLessThanOrEqual(5000);
    }
  });
});

describe('the purchase and its shortfall', () => {
  // The brief's case: a home of ₹60 lakh, ₹12 lakh in hand, an income that carries about ₹32 lakh.
  const i = home(65000, { own: 12 * L, charges: 420000, applicants: [{ dob: '1991-05-10', retireAge: 60, noLoans: true, incomes: [{ kind: 'salary', amount: 41700 }], itr: { tax: 0, other: 0 } }] });
  it('names the exact gap', () => {
    const r = read(i), loan = down(worth(0.6 * 41700, 8.5, 294));
    near(r.eligible, loan);
    expect(r.funding).toMatchObject({ cost: 6420000, own: 12 * L });
    expect(r.funding!.gap).toBe(6420000 - r.eligible - 12 * L);
    const q = ask(i).find((x) => x.id === 'gap')!;
    expect(q.tone).toBe('stop'); expect(q.is).toBe(r.funding!.gap);
    expect(eligDiagnosisOf(i, runElig(i))!.short).toBe(r.funding!.gap);
  });
  it('is not worked while the money in hand is not given, and leaves out blank charges in words', () => {
    expect(read({ ...i, own: undefined }).funding).toBeUndefined();
    expect(ask({ ...i, own: undefined }).some((q) => q.id === 'gap')).toBe(false);
    expect(ask({ ...i, charges: undefined }).find((q) => q.id === 'gap')!.says).toContain('plus stamp duty and registration');
  });
});

describe('existing EMIs', () => {
  it('closing them unlocks what their EMI repays over the loan, up to the property’s limit', () => {
    const i = withLoan(home(90000, { asset: { value: 200 * L, marginPct: 25 } }), 18000, 6 * L), r = read(i);
    near(r.eligible, down(worth(54000 - 18000, 8.5, 186)));
    expect(Math.abs(r.closeAll!.unlocks - worth(18000, 8.5, 186))).toBeLessThanOrEqual(2000);
    expect(r.closeAll).toMatchObject({ emi: 18000, balance: 6 * L, property: false });
    const tight = read(withLoan(home(90000), 18000));
    expect(tight.closeAll).toMatchObject({ eligible: 48 * L, unlocks: 48 * L - tight.eligible, property: true });
    expect(ask(withLoan(home(90000), 18000)).find((q) => q.id === 'emis')!.says).toContain('Enter the balance of car loan 1 to see how much more you would have in hand');
  });
  it('are never named where none is given', () => {
    const q = ask(home(60000, { own: 12 * L }));
    expect(q.map((x) => x.says + x.question).join(' ')).not.toMatch(/existing/i);
  });
});

describe('the floating rate', () => {
  it('works the EMI, the FOIR and the largest loan at +1 and +2 points', () => {
    const i = home(90000, { asset: { value: 200 * L, marginPct: 25 }, wanted: 45 * L }), r = read(i);
    for (const s of r.stress) {
      const pay = 45 * L / worth(1, 8.5 + s.points, 186);
      expect(Math.abs(s.emi - pay)).toBeLessThanOrEqual(1);
      expect(s.foir).toBeCloseTo((s.emi / 90000) * 100, 6);
      near(s.largest, down(worth(54000, 8.5 + s.points, 186)));
      expect(s.fits).toBe(pay <= 54000);
    }
    // Today's EMI kept at the higher rate: count the months until the balance clears.
    let b = 45 * L, n = 0; while (b > 0 && n < 2000) { b = b * (1 + 9.5 / 1200) - r.emi; n++; }
    expect(r.stress[1].months).toBe(n); expect(r.stress[1].pastAge).toBe(n > 186);
    // 45 lakh at 9.5% over 186 months: 46,307 of 90,000 is 51.5%, inside 60%, so outlasting retirement alone is no query.
    expect(ask(i).some((q) => q.id === 'rateRise')).toBe(false);
  });

  // Rahul, 28-12-2026 (UX-104.1): a query only when the raised EMI, with the tenure held to retirement, is past the norm.
  // The month's payment by a route of its own: halve until 186 months of it clear the loan.
  const pays = (p: number, pct: number, n: number) => { let lo = 0, hi = p; for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; let b = p; for (let j = 0; j < n; j++) b = b * (1 + pct / 1200) - m; if (b > 0) lo = m; else hi = m; } return hi; };
  const wide = { asset: { value: 200 * L, marginPct: 25 } };
  const rise = (i: EligInput) => ask(i).find((q) => q.id === 'rateRise');
  it('48 lakh at 51.7%: +1% makes the EMI ₹49,395, 54.9%, so no query; At a glance says it', () => {
    const i = home(90000, { ...wide, wanted: 48 * L }), r = read(i);
    expect([r.instalments, r.emi]).toEqual([186, 46515]);
    expect(Math.ceil(pays(48 * L, 9.5, 186))).toBe(49395);
    expect(r.stress[1].emi).toBe(49395);
    expect([r.foir.toFixed(1), r.stress[1].foir.toFixed(1), r.stress[1].pastAge, r.stress[1].breaks]).toEqual(['51.7', '54.9', true, false]);
    expect(rise(i)).toBeUndefined();
    expect(JSON.stringify(rateLine(i, r))).toContain('Loan sought: at 9.5% (+1%), the tenure cannot extend past retirement: the EMI rises by ₹2,880 to ₹49,395 (FOIR 54.9%, within 60%).');
  });
  it('54.3 lakh at 58.5%: +1% breaches 60%, so the query fires and says both ways out', () => {
    const i = home(90000, { ...wide, wanted: 54.3 * L }), r = read(i), now = pays(54.3 * L, 8.5, 186), up = pays(54.3 * L, 9.5, 186);
    expect((now / 900).toFixed(1)).toBe('58.5'); expect((up / 900).toFixed(1)).toBe('62.1');
    expect(r.stress[1].breaks).toBe(true);
    let b = 54.3 * L, n = 0; while (b > 0) { b = b * (1 + 9.5 / 1200) - r.emi; n++; }
    expect([n, tenure(n)]).toEqual([216, '18 yrs']);
    expect(rise(i)!.says).toContain(`At 9.5% p.a. the EMI goes from ${rs(r.emi)} to ${rs(r.stress[1].emi)} and the FOIR becomes 62.1%, above the 60% limit.`);
    // The other way out, worked by the closed form: the largest loan ₹54,000 repays at 9.5% over the 186 months.
    expect(rise(i)!.says).toContain(`supports up to ₹${(down(worth(54000, 9.5, 186)) / L).toFixed(2)} lakh`);
    expect(rateLine(i, r)).toEqual([]);
  });
  it('a rise only +2 points breaches is no query, nor one a longer tenure still inside retirement can take', () => {
    // 51.5 lakh: 55.4% today, 58.9% at +1, 62.4% at +2.
    const two = home(90000, { ...wide, wanted: 51.5 * L }), t = read(two);
    expect([pays(51.5 * L, 9.5, 186) < 54000, pays(51.5 * L, 10.5, 186) > 54000]).toEqual([true, true]);
    expect([t.stress[1].fits, t.stress[2].fits, rise(two)]).toEqual([true, false, undefined]);
    // 43 lakh over 10 years: 59.2% today, 61.8% at +1; over 186 months at 9.5% it is 49.2%, so the lender extends it.
    const ten = home(90000, { ...wide, years: 10, wanted: 43 * L }), x = read(ten);
    expect([pays(43 * L, 9.5, 120) > 54000, pays(43 * L, 9.5, 186) < 54000]).toEqual([true, true]);
    expect([x.stress[1].fits, x.stress[1].breaks, rise(ten)]).toEqual([false, false, undefined]);
  });
});

describe('the quality of the income', () => {
  it('asks about variable pay, rent and a business’s returns only where they are entered', () => {
    const ids = (kind: string, amount: number) => ask({ ...home(90000), applicants: [{ age: 40, retireAge: 60, noLoans: true, itr: { tax: 0, total: 0, other: 0 }, itrPrior: { tax: 0, other: 0 },
      incomes: [{ kind: 'salary', amount: 60000, hasVariable: false, hasBonus: false }, { kind: kind as never, amount, taxes: 0, prior: { amount, profit: amount } }] }] }).map((q) => q.id);
    expect(ids('rent', 20000)).toContain('rent');
    expect(ids('business', 900000)).toContain('selfIncome');
    expect(ask(home(90000)).some((q) => ['variable', 'rent', 'selfIncome', 'selfAge', 'retire'].includes(q.id))).toBe(false);
  });
});

describe('why it falls short', () => {
  it('age and the income: the income is named too where the age alone leaves part of it unexplained', () => {
    // ₹90,000 a month carries ₹54,000: over 30 years without the age limit, over 186 months with it.
    const i = home(90000, { wanted: 90 * L, asset: { value: 200 * L, marginPct: 20 } }), d = eligDiagnosisOf(i, runElig(i))!, r = read(i);
    near(r.income, worth(54000, 8.5, 360)); near(r.eligible, worth(54000, 8.5, 186));
    expect(d.short).toBe(90 * L - r.eligible);
    expect(d.drivers).toEqual(['income', 'age']);
    expect(d.says).toContain('Your income supports at most ₹70.22 lakh. Your loan is also');
  });
  it('the age alone where it explains the whole of it', () => {
    const i = home(90000, { wanted: 60 * L, asset: { value: 200 * L, marginPct: 20 } });
    expect(eligDiagnosisOf(i, runElig(i))!.drivers).toEqual(['age']);
  });
});

describe('three postures', () => {
  const wide = { asset: { value: 200 * L, marginPct: 25 } };
  it('a cushion, the standard sanction and the most: each worked by hand', () => {
    // ₹90,000 a month, an EMI of ₹18,000 with ₹6 lakh left, 186 months at 8.5%. The limit is 60%: 54,000 less 18,000 leaves
    // 36,000. Ten points lower, 50%: 45,000 less 18,000 leaves 27,000. The loan closed: the whole 54,000.
    const i = withLoan(home(90000, wide), 18000, 6 * L), [c, b, a] = eligMakeItWork(i);
    near(c.loan, down(worth(27000, 8.5, 186))); near(b.loan, down(worth(36000, 8.5, 186))); near(a.loan, down(worth(54000, 8.5, 186)));
    expect([c.same, b.same, a.same]).toEqual([undefined, undefined, undefined]);
    expect([c.clears, b.clears, a.clears, a.clear]).toEqual([0, 0, 1, 6 * L]);
    expect(b.loan).toBe(read(i).eligible); expect(b.moves).toEqual([]); expect(c.moves).toEqual([{ id: 'foir', from: 0, to: -10 }]);
    expect(a.actions).toHaveLength(1); expect(a.actions[0]).toMatchObject({ id: 'close', k: 0, balance: 6 * L, extra: a.loan - b.loan, net: a.loan - b.loan - 6 * L });
    expect(sameSays(i, runElig(i), {})).toBeUndefined();
  });
  it('running EMIs that fill the lower FOIR leave no card at nil: the reason is said instead', () => {
    // 60% of 90,000 is 54,000 and 50% is 45,000: EMIs of 46,000 leave 8,000 under the first and nothing under the second.
    const i = withLoan(home(90000, wide), 46000, 6 * L), [c, b] = eligMakeItWork(i);
    expect(c.same).toBe('emis'); expect(c.loan).toBe(0); near(b.loan, down(worth(8000, 8.5, 186)));
    expect(sameSays(i, runElig(i), { conservative: 'emis' })).toBe('There is no conservative figure, because at a FOIR 10 percentage points below the bank’s limit your running EMIs leave nothing for a new EMI.');
  });
  it('the steps of the most add to the whole of what it adds, and the engine’s own run reaches the same loan', () => {
    const i = { ...withLoan(home(90000, wide), 18000, 6 * L), years: 10 }; i.loans = [...i.loans!, { type: 'Vehicle', emi: 5000, balance: 1 * L }];
    const [, b, a] = eligMakeItWork(i);
    expect(a.actions.map((x) => x.id)).toEqual(['months', 'close', 'close']);
    expect(a.actions.reduce((n, x) => n + x.extra, 0)).toBe(a.loan - b.loan);
    expect(a.run.read!.eligible).toBe(a.loan); expect(a.run.e.check.ok).toBe(true); expect(a.clear).toBe(7 * L);
  });
  it('the property the limit: one figure, no second card, and the line says why', () => {
    // ₹60 lakh at RBI's 80% is ₹48 lakh; ₹1,50,000 a month carries far more even ten points lower.
    const i = home(150000), all = eligMakeItWork(i);
    expect(all.map((s) => s.loan)).toEqual([48 * L, 48 * L, 48 * L]); expect(all.map((s) => s.same)).toEqual(['property', undefined, 'property']);
    expect(sameSays(i, runElig(i), { conservative: 'property', aggressive: 'property' })).toMatch(/^The bank’s limit of 80% of the property’s price limits the loan to ₹48 lakh\. Your income supports more than that/);
  });
  it('a loan that takes more cash than it adds is not closed', () => {
    const i = withLoan(home(90000, wide), 2000, 5 * L), a = eligMakeItWork(i)[2];
    expect([a.same, a.actions.length, a.clears]).toEqual(['cost', 0, 0]);
    expect(sameSays(i, runElig(i), { aggressive: 'cost' })).toContain('is more than the increase in your eligible loan');
  });
  it('no two cards shown are the same loan, over the whole spread of cases', () => {
    for (const net of [40000, 65000, 90000, 150000]) for (const emi of [0, 4000, 18000]) for (const years of [undefined, 8]) for (const value of [30 * L, 60 * L, 200 * L]) {
      const base = home(net, { asset: { value, marginPct: 20 }, years }), i = emi ? withLoan(base, emi, emi * 20) : base, shown = eligMakeItWork(i).filter((s) => !s.same);
      expect(new Set(shown.map((s) => s.loan)).size).toBe(shown.length);
      for (const s of shown) expect(s.loan).toBeLessThanOrEqual(capOf(i)!.amount);
    }
  });
});

describe('the cushion', () => {
  it('each threshold holds, and one step past it fails', () => {
    const i = home(90000, { asset: { value: 80 * L, marginPct: 20 } }), P = 45 * L, f = eligFragilityOf(i, P), fits = (net: number, pct: number) => down(worth(room(net), pct, 186) + 1e-6) >= P;
    expect(fits(90000, 8.5 + f.rate!.room)).toBe(true); expect(fits(90000, 8.5 + f.rate!.room + 0.02)).toBe(false);
    expect(fits(90000 * (1 - f.income!.room / 100), 8.5)).toBe(true); expect(fits(90000 * (1 - (f.income!.room + 0.1) / 100), 8.5)).toBe(false);
    // ₹45 lakh at 80%: ₹56.25 lakh, 29.6% under ₹80 lakh.
    expect(f.value!.room).toBeCloseTo(29.6, 5);
    expect(eligFragilityOf(i, 90 * L)).toEqual({});
  });
  it('never hangs on a figure of 10¹⁵', () => {
    const big = 1e15, t = performance.now();
    for (const i of [home(big, { own: big, charges: big, asset: { value: big, marginPct: 20 } }), home(90000, { asset: { value: big, marginPct: 20 }, own: 1, charges: big }), withLoan(home(big, { wanted: big }), 1e14, big), home(1, { own: 0 }), home(90000, { ratePct: 36, wanted: big })]) {
      const e = runElig(i); eligOfficerQueries(i, e); eligDiagnosisOf(i, e);
      for (const s of eligMakeItWork(i, e)) expect(Number.isFinite(s.seat.loan)).toBe(true);
    }
    expect(performance.now() - t).toBeLessThan(8000);
  });
});

describe('the documents to submit', () => {
  const ids = (i: EligInput) => eligDocuments(i, runElig(i)).groups.flatMap((g) => g.rows.map((r) => r.id));
  it('follow the income, the loans and the property', () => {
    expect(ids(home(90000))).toEqual(['kyc', 'worth', 'agreement', 'title', 'plan', 'ec', 'form16', 'payslips', 'salaryBank']);
    expect(ids(withLoan(home(90000, { own: 12 * L }), 18000))).toEqual(expect.arrayContaining(['loans', 'funds']));
    const self = home(1, { applicants: [{ age: 40, noLoans: true, itr: { tax: 0, total: 0, other: 0 }, itrPrior: { tax: 0, other: 0 }, incomes: [{ kind: 'business', amount: 900000, prior: { amount: 900000, profit: 900000 } }] }] } as never);
    expect(ids(self).filter((x) => ['itr', 'accounts', 'businessBank', 'gst'].includes(x))).toEqual(['itr', 'accounts', 'businessBank', 'gst']); expect(ids(self)).not.toContain('payslips');
    expect(ids(home(90000, { loan: 'personal', purpose: undefined, asset: undefined }))).toEqual(['kyc', 'worth', 'form16', 'payslips', 'salaryBank']);
  });
});

describe('a loan repaid in tiers, and a home being built', () => {
  const SAL = { kind: 'salary' as const, verifiable: true, continuous: true, deductions: 0, hasVariable: false, hasBonus: false };
  const big = { loan: 'home' as const, letting: false, ratePct: 8.5, asset: { value: 500 * L, marginPct: 20 } };
  /** Three salaries of ₹50,000 to 60, aged 35, 40 and 51: rooms of ₹1,00,000 for 108 months, ₹60,000 to 240, ₹30,000 to 300. */
  const tiers: EligInput = { ...big, purpose: 'ready', joint: true, running: 0, anyRunning: false,
    applicants: [35, 40, 51].map((age) => ({ profile: 'salaried' as const, age, retireAge: 60, incomes: [{ ...SAL, amount: 50000 }] })) };
  const plain = (pct: number) => { let v = 0; for (let k = 1; k <= 300; k++) v += (k <= 108 ? 100000 : k <= 240 ? 60000 : 30000) / (1 + pct / 1200) ** k; return v; };

  it('reads the largest loan at its first tier, inside the FOIR, not as one EMI it never pays', () => {
    const r = read(tiers);
    expect(r.eligible).toBe(down(plain(8.5)));
    expect(r.stepped).toBe(true);
    expect(r.emi).toBe(100000);
    expect(r.foir).toBeCloseTo((100000 / 150000) * 100, 6);
    expect(r.norm).toBeCloseTo((100000 / 150000) * 100, 6);
    expect([r.months, r.instalments]).toEqual([300, 300]);
  });
  it('raises each tier in one proportion when the rate rises, and says nothing of one EMI held', () => {
    const r = read(tiers);
    for (const s of r.stress.slice(1)) {
      const first = (100000 * r.loan) / plain(8.5 + s.points);
      expect(Math.abs(s.emi - first)).toBeLessThanOrEqual(12);
      expect(s.foir).toBeCloseTo((s.emi / 150000) * 100, 6);
      expect(s.fits).toBe(false);
      expect(s.months).toBeUndefined();
    }
    expect(JSON.stringify(ask(tiers))).not.toMatch(/Today’s EMI/);
  });
  it('a loan one EMI carries stays one EMI', () => {
    const r = read({ ...tiers, wanted: 30 * L });
    expect(r.stepped).toBeUndefined();
    expect(Math.abs(worth(r.emi, 8.5, r.instalments) - 30 * L)).toBeLessThan(200);
  });
  it.each(['paid', 'added'] as const)('a home ready in 24 months, its interest %s till then: 216 EMIs in 240 months', (interest) => {
    const r = read({ ...big, purpose: 'under-construction', running: 0, build: { months: 24, moratorium: true, interest }, applicants: [{ age: 40, retireAge: 60, incomes: [{ ...SAL, amount: 100000 }] }] });
    expect([r.months, r.instalments]).toEqual([240, 216]);
    const owed = (pct: number) => r.loan * (interest === 'added' ? (1 + pct / 1200) ** 24 : 1);
    expect(Math.abs(worth(r.emi, 8.5, 216) - owed(8.5))).toBeLessThan(200);
    // One point more, today's EMI held: month by month until nothing is left, after the 24 months' wait.
    let left = owed(9.5), n = 0;
    while (left > 1 && n < 900) { left = left * (1 + 9.5 / 1200) - r.emi; n++; }
    const s = r.stress[1];
    if (n >= 900) expect(s.months).toBeUndefined(); else expect(Math.abs(s.months! - 24 - n)).toBeLessThanOrEqual(1);
    expect(Math.abs(worth(s.emi, 9.5, 216) - owed(9.5))).toBeLessThan(200);
  });
});

describe('sums repaid at once stay as they are when the rate rises (DESK-ELIG)', () => {
  const worth = (pct: number, runs: [number, number][], sums: [number, number][]) => {
    let v = 0, k = 0;
    for (const [n, emi] of runs) for (let j = 0; j < n; j++) v += emi / (1 + pct / 1200) ** ++k;
    return v + sums.reduce((s, [at, amount]) => s + amount / (1 + pct / 1200) ** at, 0);
  };
  it('part repaid at retirement: the EMIs before and after rise in one proportion, the retirement money held', () => {
    const i = { loan: 'home', purpose: 'ready', today: '2026-11-28', joint: false, simple: true, anyRunning: false, home: 'own-live', letting: true, letValue: 20000000, asset: { value: 20000000, marginPct: 20 }, ratePct: 8.5,
      applicants: [{ dob: '1970-05-15', retireAge: 60, itr: { tax: 240000, other: 120000 }, incomes: [{ kind: 'salary', amount: 150000 }, { kind: 'oldPension', pensionBy: 'pay', amount: 100000, commute: true, commutePct: 40 }, { kind: 'future', amount: 20000000 }] }] } as unknown as EligInput;
    const e = runElig(i), r = eligRead(i, e)!, at = e.ways[e.main!]!.retire!;
    expect(at.prepaid).toBeGreaterThan(0);
    const runs: [number, number][] = [[at.month, at.before], [r.instalments - at.month, at.after]], sum: [number, number][] = [[at.month, at.prepaid]];
    expect(Math.abs(worth(8.5, runs, sum) - r.loan)).toBeLessThan(100); // the last EMI is the smaller one
    for (const s of r.stress.slice(1)) {
      const up = (r.loan - worth(8.5 + s.points, [], sum)) / worth(8.5 + s.points, runs, []);
      expect(Math.abs(s.emi - at.before * up)).toBeLessThan(2);
    }
  });
  it('a bullet planned: the EMI repays what the bullet does not, at each rate', () => {
    const i = { loan: 'home', purpose: 'ready', today: '2026-11-28', joint: false, anyRunning: false, running: 0, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5, wanted: 6000000, anyBullets: true, bullets: [{ amount: 2000000, at: 'end' }],
      applicants: [{ age: 40, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 100000, deductions: 0, hasVariable: false, hasBonus: false }] }] } as unknown as EligInput;
    const r = eligRead(i, runElig(i))!;
    expect(r.stepped).toBe(true);
    for (const s of r.stress) {
      const emi = (6000000 - worth(s.ratePct, [], [[r.instalments, 2000000]])) / worth(s.ratePct, [[r.instalments, 1]], []);
      expect(Math.abs(s.emi - emi)).toBeLessThan(3);
    }
  });
});

describe('age is asked about only for what it takes off the loan itself', () => {
  const says = (price: number) => ask({ ...home(90000), asset: { value: price * L, marginPct: 20 } }).find((q) => q.id === 'ageCap');
  it('the property already holds the loan below both: age takes nothing', () => {
    // A home of ₹50 lakh at 20% carries ₹40 lakh; a ₹54,000 EMI carries ₹70.2 lakh over 30 years and ₹55.7 lakh over 186 months.
    expect(says(50)).toBeUndefined();
  });
  it('the property stands between the two: only the part under it counts', () => {
    const at = down(worth(54000, 8.5, 186)), q = says(80)!;
    near(q.by, 64 * L - at); expect(q.says).toContain('(from ₹64 lakh to ');
  });
  it('the property is above both: the whole difference counts', () => { near(says(100)!.by, down(worth(54000, 8.5, 360)) - down(worth(54000, 8.5, 186))); });
});

// Rahul, 28-12-2026 (UX-104.2): his three rows on the home short of funds, as entered; one way recommended, and only one.
describe('repayment options', () => {
  const gap: EligInput = { ...home(90000), anyRunning: true, today: '2026-12-28', applicants: [{ dob: '1982-05-10', retireAge: 60, incomes: [{ kind: 'salary', amount: 90000 }], itr: { tax: 0, other: 0 } }],
    loans: [{ type: 'Vehicle', emi: 18000, ends: '2030-06', who: 1, pays: 'all', balance: 6 * L } as never], own: 12 * L, charges: 420000 };
  it('one EMI, stepped at the car loan’s end and equal principal, each worked again by hand', () => {
    const rows = wayRows(eligibility(gap)), by = (id: string) => rows.find((r) => r.id === id)!, n = 185, i = 8.5 / 1200;
    // 60% of 90,000 is 54,000: 36,000 while the car's 18,000 runs (to June 2030), 54,000 after it.
    near(by('emi').way.largest, down(worth(36000, 8.5, by('emi').way.months)));
    expect(by('emi').way.months).toBeGreaterThanOrEqual(n);
    const step = by('ends').way, [a, b] = step.tiers; let left = step.largest;
    for (let k = 1; k <= step.months; k++) left = left * (1 + i) - (k < b.from ? a.first : b.first);
    expect(Math.abs(left)).toBeLessThan(step.months * 4);
    expect([a.first <= 36000, b.first <= 54000]).toEqual([true, true]);
    // Equal principal: the first instalment, principal and a month's interest, is the largest and must fit 36,000.
    const eq = by('principal').way; near(eq.largest, down(36000 / (1 / eq.months + i)));
    expect(rows.map((r) => r.recommended ?? false)).toEqual(rows.map((r) => r.id === 'ends'));
    expect(by('ends').vs!.loan / by('emi').way.largest).toBeGreaterThan(0.1);
  });
  it('recommends none where no stepped way adds a tenth', () => {
    expect(wayRows(eligibility(home(90000))).some((r) => r.recommended)).toBe(false);
  });
});
