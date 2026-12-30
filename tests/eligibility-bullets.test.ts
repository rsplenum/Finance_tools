/**
 * Rahul's asks of 03-12-2026 on the eligibility (ELIG7 with them): a running loan's end may be skipped; bullet repayments
 * (lump sums) for every applicant; a guaranteed pension given as the pension a month or as the basic pay + DA; its tax rate,
 * asked, with the rate assumed said at the question. Each figure here is worked a second way in its comment (CLAUDE.md 15)
 * and again by the engine's own check (`engine/eligibility-check.ts`).
 */
import { describe, expect, it } from 'vitest';
import { assumedPensionTaxPct, eligibility, questions, type EligInput } from '../engine/eligibility';
import { checkEligibility, checkedEligibility } from '../engine/eligibility-check';
import { lineWhy, nothingLine, noRoomLine, repayPlan, whyNone } from '../site/src/eligibility/words';

const TODAY = '2026-12-03';
/** Rahul's case, 03-12-2026 (fictional, worked at home): born 11-05-1970, retiring at 65; a salary of ₹2,55,000 a month
 * less ₹65,000 of deductions; a running EMI of ₹27,400, its end not given; ₹40 lakh repaid at retirement; a pension of
 * ₹1,80,000 a month after; a home of ₹2,29,00,000 under construction, possession after 12 months; 8% a year. */
const rahul = (interest: 'paid' | 'added', more: Partial<EligInput> = {}): EligInput => ({
  loan: 'home', purpose: 'under-construction', today: TODAY, joint: false,
  applicants: [{ dob: '1970-05-11', profile: 'salaried', retireAge: 65, hasOther: true,
    incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 255000, deductions: 65000, hasVariable: false, hasBonus: false },
      { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pension', amount: 180000, commute: false }] }],
  anyRunning: true, loans: [{ emi: 27400, pays: 'all' }], letting: false,
  build: { months: 12, moratorium: true, interest }, asset: { value: 22900000, marginPct: 20 }, ratePct: 8,
  anyBullets: true, bullets: [{ amount: 4000000, at: 'retire' }], ...more,
} as EligInput);

const sal = (dob: string, amount: number, retireAge = 60) => ({ dob, profile: 'salaried' as const, retireAge, hasOther: false, incomes: [{ kind: 'salary' as const, verifiable: true, continuous: true, amount, deductions: 0, hasVariable: false, hasBonus: false }] });
const biz = (dob: string, amount: number) => ({ dob, profile: 'business' as const, hasOther: false, incomes: [{ kind: 'business' as const, verifiable: true, continuous: true, amount, depreciation: 0, all3: true }], itr: { tax: 0 } });
const mk = (o: Partial<EligInput>): EligInput => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: false, anyRunning: false, letting: false, asset: { value: 90000000, marginPct: 20 }, ratePct: 8.5, applicants: [], ...o } as EligInput);

describe('Rahul’s case, 03-12-2026: ₹40 lakh at retirement, a pension of ₹1,80,000 after', () => {
  // By hand. Month 1 is January 2027; the 65th birthday falls in May 2035, month 101; the pension from month 102; the loan
  // runs to 75, May 2045, month 221: 12 months to possession, then 209 EMIs. r = 8%/12.
  // Room before retirement: 2,55,000 − 65,000 = 1,90,000 counted, less 50,000 kept (the take-home floor), less 27,400 =
  // 1,12,600. The pension's tax a year: 21,60,000 − 75,000 standard deduction = 20,85,000; the new regime's slabs give
  // 20,000 + 40,000 + 60,000 + 80,000 + 25% × 85,000 = 2,21,250, with 4% cess 2,30,100: 10.65% of 21,60,000; a month
  // 1,80,000 − 19,175 = 1,60,825, and the room after 1,60,825 − 50,000 − 27,400 = 83,425.
  // One EMI, the holiday's interest paid: 83,425 × (1 − 1.0066667^−209) / 0.0066667 = 83,425 × 112.587 = 93,92,8xx; the
  // ₹40 lakh at month 101, 89 months after the EMIs' start: 40,00,000 × 1.0066667^−89 = 40,00,000 × 0.553572 = 22,14,286;
  // together 1,16,07,1xx, to the thousand below: 1,16,07,000.
  it('the pension per month, taxed at the slabs: 10.65% assumed and said, ₹1,60,825 counted', () => {
    const i = rahul('paid');
    const t = assumedPensionTaxPct(i.applicants[0].incomes[1]);
    expect(t?.pct).toBeCloseTo(10.6528, 3);
    const e = eligibility(i);
    const p = e.lines.find((l) => l.pension)?.pension;
    expect(p?.tax).toBe(230100);
    expect(p?.net).toBe(160825);
    expect(e.assumed).toEqual(expect.arrayContaining(['pensionTax', 'runningEnd']));
    expect(e.assumed).not.toContain('lastPay');
  });

  it('interest paid to possession: one EMI ₹1,16,07,000 with the lump sum worth ₹22,14,286; tiers ₹1,35,60,000', () => {
    const i = rahul('paid'), e = eligibility(i);
    const emi = e.ways.emi!, tiered = e.ways.tiered!;
    expect(emi.largest).toBe(11607000);
    expect(emi.months).toBe(221);
    expect(emi.instalments).toBe(209);
    expect(emi.first).toBe(83425);
    expect(Math.round(emi.bullets![0].value)).toBe(2214286);
    expect(emi.bullets!.map((b) => [b.month, b.amount, b.atEnd])).toEqual([[101, 4000000, false]]);
    expect(tiered.largest).toBe(13560000);
    expect(tiered.tiers[0].first).toBe(112600);
    expect(tiered.tiers.at(-1)!.from).toBe(102);
    // Each way's schedule repays the ₹40 lakh in month 101, and the engine's check agrees, figure by figure.
    for (const w of [emi, tiered]) expect(w.schedule.rows.find((r) => r.k === 101)?.prepaid).toBe(4000000);
    expect(checkEligibility(i, e).ok).toBe(true);
    expect(checkedEligibility(i).check.notes).toEqual([]);
  });

  it('interest added to the loan: one EMI ₹1,07,17,000, tiers ₹1,25,21,000; without the lump sum, less', () => {
    const i = rahul('added'), e = eligibility(i);
    expect(e.ways.emi!.largest).toBe(10717000);
    expect(e.ways.tiered!.largest).toBe(12521000);
    expect(checkEligibility(i, e).ok).toBe(true);
    const plain = eligibility(rahul('paid', { anyBullets: false }));
    expect(plain.ways.emi!.largest).toBeLessThan(11607000);
    expect(plain.ways.emi!.bullets).toBeUndefined();
  });
});

describe('Rahul’s case with the home let after possession (EL-15 point 1, 03-12-2026)', () => {
  // By hand, a second way (a short script apart from the engine, 03-12-2026). The rent: 4% a year of ₹2,29,00,000 is
  // 76,333.33 a month; a lender counts 60%, 45,800, from possession, month 13 (`engine/data/eligibility.json` `future`).
  // Room: months 1 to 12, 1,90,000 − 50,000 − 27,400 = 1,12,600 (no rent yet); months 13 to 101, 1,90,000 + 45,800 − 50,000
  // − 27,400 = 1,58,400; from month 102, 1,60,825 + 45,800 − 50,000 − 27,400 = 1,29,225 (above ₹15 lakh a year, 50,000 kept).
  // r = 8%/12; a(209) = 112.590456, a(89) = 66.964270, a(120) = 82.421481, v^89 = 0.553572, v^12 = 0.923361.
  // Interest paid to possession: one EMI 1,29,225 × 112.590456 + 40,00,000 × 0.553572 = 1,29,225 × 112.590456 + 22,14,286
  //   = 1,67,63,788, to the thousand 1,67,63,000; its interest till possession 1,67,63,000 × r = 1,11,753, inside 1,12,600.
  //   Tiers would carry 1,58,400 × 66.964270 + 0.553572 × 1,29,225 × 82.421481 + 22,14,286 = 1,87,17,470, but the interest
  //   till possession must fit 1,12,600: 1,12,600 / r = 1,68,90,000. That adds 1,27,000 to one EMI, under 10%: one EMI leads.
  //   Scaled to 1,68,90,000 the tiers are 1,40,859.67 and 1,14,915; the engine rounds the first and works the last again on
  //   the balance, 1,14,917.
  // Interest added: one EMI 1,67,63,788 × 0.923361 = 1,54,79,035, to the thousand 1,54,79,000. Tiers 1,87,17,470 × 0.923361
  //   = 1,72,82,991, held to RBI's 75% of 2,29,00,000 = 1,71,75,000; grown to 1,86,00,517 at possession, the tiers 1,57,277
  //   then 1,28,309 (the engine, on the balance: 1,28,310). Tiers add 16,96,000 to one EMI, 10.96%: they lead.
  const let_ = { letting: true, home: 'own-live', letValue: 22900000 } as Partial<EligInput>;

  it('counts ₹45,800 of rent from possession: room 1,58,400 to retirement, 1,29,225 after', () => {
    const e = eligibility(rahul('paid', let_));
    const rent = e.lines.find((l) => l.kind === 'future')!;
    expect(rent.monthly).toBeCloseTo(76333.33, 2);
    expect([rent.counted, rent.from, rent.to]).toEqual([45800, 13, 221]);
    expect(e.stretches.map((x) => [x.from, x.to, x.income, x.keep, x.running, x.room])).toEqual([[13, 101, 235800, 50000, 27400, 158400], [102, 221, 206625, 50000, 27400, 129225]]);
  });

  it('interest paid: one EMI ₹1,67,63,000 leads; tiers ₹1,68,90,000, held by the interest till possession', () => {
    const i = rahul('paid', let_), e = eligibility(i);
    expect(e.ways.emi!.largest).toBe(16763000);
    expect(e.ways.emi!.first).toBe(129225);
    expect(e.ways.emi!.schedule.rows.find((r) => r.k === 1)?.paid).toBe(111753);
    expect(e.ways.tiered!.largest).toBe(16890000);
    expect(e.ways.tiered!.paidCap).toBe(16890000);
    expect(e.ways.tiered!.tiers.map((t) => [t.from, t.to, t.room, t.first])).toEqual([[13, 101, 158400, 140859], [102, 221, 129225, 114917]]);
    expect(e.main).toBe('emi');
    expect(checkEligibility(i, e).ok).toBe(true);
    expect(checkedEligibility(i).check.notes).toEqual([]);
  });

  it('interest added: tiers ₹1,71,75,000, held by RBI’s 75% (they carry ₹1,72,82,000); one EMI ₹1,54,79,000', () => {
    const i = rahul('added', let_), e = eligibility(i);
    expect(e.ways.emi!.largest).toBe(15479000);
    expect(e.ways.tiered!.largest).toBe(17175000);
    expect(e.cap?.amount).toBe(17175000);
    expect(e.limit).toBe('property');
    expect(e.carries).toBe(17282000);
    expect(e.ways.tiered!.tiers.map((t) => t.first)).toEqual([157277, 128310]);
    expect(e.main).toBe('tiered');
    expect(checkEligibility(i, e).ok).toBe(true);
    expect(checkedEligibility(i).check.notes).toEqual([]);
  });

  it('the plan says what is paid and when, and whose income pays it, never how many tiers may be drawn (EL-15 point 2)', () => {
    const i = rahul('paid', let_), e = eligibility(i);
    const plan = repayPlan(e.ways.emi!, e, 1).map((p) => [p.kind, p.from, p.to, p.pay, p.note]);
    expect(plan).toEqual([
      ['hold', 1, 12, '₹1,11,753 per month', 'Until possession, only the interest is paid.'],
      ['emi', 13, 101, '₹1,29,225 per month', '7 years 5 months, from the applicant’s salary and the future rent of the property. The applicant’s income allows an EMI of up to ₹1,58,400.'],
      ['lump', 101, 101, '₹40,00,000 at once', 'Paid at retirement, in addition to that month’s EMI.'],
      ['emi', 102, 221, '₹1,29,208 per month', '10 years, from the applicant’s pension and the future rent of the property. The applicant’s income allows an EMI of up to ₹1,29,225. The last EMI is ₹1,29,172.'],
    ]);
    const added = eligibility(rahul('added', let_));
    expect(repayPlan(added.ways.tiered!, added, 1).map((p) => p.pay)).toEqual(['No EMI', '₹1,57,277 per month', '₹40,00,000 at once', expect.stringMatching(/^₹1,28,310 per month/)]);
    for (const p of [...repayPlan(e.ways.tiered!, e, 1), ...plan.map((x) => ({ note: x[4] as string, pay: x[3] as string }))]) expect(`${p.pay} ${p.note}`).not.toMatch(/up to four|tiers here|room/i);
  });
});

describe('the voice: the page says "your", the document "the applicant’s" (COPY8)', () => {
  it('the same plan, page and document, differ only in whose income pays', () => {
    const e = eligibility(rahul('paid', { letting: true, home: 'own-live', letValue: 22900000 } as Partial<EligInput>));
    const paper = repayPlan(e.ways.emi!, e, 1).map((p) => p.note), page = repayPlan(e.ways.emi!, e, 1, 'page').map((p) => p.note);
    expect(page[1]).toBe('7 years 5 months, from your salary and this home’s rent. Your income allows an EMI of up to ₹1,58,400.');
    expect(page.map((n) => n.replaceAll('your ', 'the applicant’s ').replaceAll('Your ', 'The applicant’s ').replaceAll('this home’s rent', 'the future rent of the property'))).toEqual(paper);
    expect(page.join(' ')).not.toMatch(/applicant/);
  });
  it('nothing counts: only the causes this case has, and no income is ever told to tick its boxes', () => {
    const cash = eligibility({ loan: 'home', purpose: 'ready', today: '2026-12-06', joint: false, applicants: [{ age: 40, incomes: [{ kind: 'cash', amount: 500000 }] }], running: 0, anyRunning: false, ratePct: 8.5 });
    expect(cash.nothingCounts).toBe(true);
    expect(nothingLine(cash, 'page')).toBe('A bank counts none of the income given: cash income never counts. Add an income that bank entries, Form 26AS or an agreement prove.');
    const unticked = eligibility({ loan: 'personal', today: '2026-12-06', joint: false, running: 0, anyRunning: false, ratePct: 11, years: 5,
      applicants: [{ age: 40, profile: 'business', incomes: [{ kind: 'interest', verifiable: true, continuous: false, amount: 600000 }] }] });
    // ELIG23 point 4 (Rahul, 18-12-2026): a box left unticked takes nothing away; what still stops this one is its interest paid.
    expect(unticked.lines[0].vouched).toEqual(['verifiable']);
    expect(unticked.lines[0].out).toBe('interestPaid');
    expect(nothingLine(unticked)).not.toMatch(/tick/);
    expect(lineWhy({ out: 'notHome' } as never, undefined, 'page')).toBe('Does not count: you do not own the home you live in.');
    expect(lineWhy({ out: 'notHome' } as never)).toBe('Does not count: the applicants do not own the home they live in.');
    expect(noRoomLine({ counted: 100, keep: 50, running: 50 } as never, 'page')).toBe('The income counted is ₹100 per month. After ₹50 for your living expenses and ₹50 of running EMIs, nothing is left for a new EMI. A loan becomes possible when a running loan ends or the income increases.');
  });
});

describe('a running loan’s end, skipped', () => {
  it('asked, optional: blank, its EMI runs through and the tiers at its end are not offered', () => {
    const i = rahul('paid');
    const run = questions(i).find((s) => s.id === 'running')!;
    expect(run.questions.find((q) => q.id === 'loanEnds')?.optional).toBe(true);
    const e = eligibility(i);
    expect(e.missing).not.toContain('ends');
    expect(e.ways.ends).toBeUndefined();
    expect(e.provisional).toBe(false);
    // Given, the ways at its end come back and the note goes.
    const given = eligibility(rahul('paid', { loans: [{ emi: 27400, pays: 'all', ends: '2030-03' }] }));
    expect(given.assumed).not.toContain('runningEnd');
  });
});

describe('a guaranteed pension, given either way, its tax rate typed', () => {
  it('the basic pay + DA of ₹3,60,000 gives the same pension as ₹1,80,000 typed', () => {
    const a = eligibility(rahul('paid'));
    const b = eligibility(rahul('paid', { applicants: [{ ...rahul('paid').applicants[0], incomes: [rahul('paid').applicants[0].incomes[0], { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pay', amount: 360000, commute: false }] }] }));
    expect(b.lines.find((l) => l.pension)?.pension?.net).toBe(160825);
    expect(b.ways.emi!.largest).toBe(a.ways.emi!.largest);
    expect(b.assumed).toContain('lastPay');
  });
  it('a tax rate typed, 10%: ₹1,62,000 per month counted, no rate assumed', () => {
    const e = eligibility(rahul('paid', { applicants: [{ ...rahul('paid').applicants[0], incomes: [rahul('paid').applicants[0].incomes[0], { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pension', amount: 180000, commute: false, pensionTaxPct: 10 }] }] }));
    expect(e.lines.find((l) => l.pension)?.pension?.net).toBe(162000);
    expect(e.assumed).not.toContain('pensionTax');
  });
  it('how it is given, asked before the amount; unanswered, the pension waits, named', () => {
    const i = rahul('paid', { applicants: [{ ...rahul('paid').applicants[0], incomes: [rahul('paid').applicants[0].incomes[0], { kind: 'oldPension', verifiable: true, continuous: true, amount: 180000, commute: false }] }] });
    const ids = questions(i).find((s) => s.id === 'applicant')!.questions.map((q) => q.id);
    expect(ids.indexOf('pensionBy')).toBeGreaterThan(-1);
    expect(ids.indexOf('pensionBy')).toBeLessThan(ids.lastIndexOf('amount'));
    expect(eligibility(i).missing).toContain('pensionBy');
  });
});

describe('bullets for every applicant, at any month or with the last EMI (ELIG7)', () => {
  const cases: Record<string, EligInput> = {
    midOne: mk({ applicants: [sal('1985-03-10', 150000)], anyBullets: true, bullets: [{ amount: 1500000, at: '2032-06' }] }),
    endOne: mk({ applicants: [sal('1985-03-10', 150000)], anyBullets: true, bullets: [{ amount: 2500000, at: 'end' }] }),
    two: mk({ applicants: [sal('1985-03-10', 150000)], anyBullets: true, bullets: [{ amount: 1000000, at: '2030-01' }, { amount: 2000000, at: 'end' }] }),
    jointMid: mk({ joint: true, applicants: [sal('1972-01-10', 200000), biz('1980-06-01', 1500000)], anyBullets: true, bullets: [{ amount: 3000000, at: '2033-03' }, { amount: 500000, at: 'retire' }] }),
    capped: mk({ applicants: [sal('1985-03-10', 400000)], asset: { value: 6000000, marginPct: 20 }, anyBullets: true, bullets: [{ amount: 1500000, at: '2032-06' }] }),
    buildAdded: mk({ purpose: 'under-construction', build: { months: 18, moratorium: true, interest: 'added' }, applicants: [sal('1985-03-10', 120000)], anyBullets: true, bullets: [{ amount: 4000000, at: '2031-06' }, { amount: 1000000, at: 'end' }] }),
    ends: mk({ applicants: [sal('1985-03-10', 150000)], anyRunning: true, loans: [{ emi: 40000, ends: '2029-04', pays: 'all' }], anyBullets: true, bullets: [{ amount: 1500000, at: '2034-06' }] }),
    wanted: mk({ wanted: 15000000, applicants: [sal('1985-03-10', 150000)], anyBullets: true, bullets: [{ amount: 1500000, at: '2032-06' }, { amount: 1000000, at: 'end' }] }),
    bizEnd: mk({ applicants: [biz('1975-06-01', 2400000)], anyBullets: true, bullets: [{ amount: 5000000, at: 'end' }] }),
  };
  it.each(Object.keys(cases))('%s: the engine and its check agree, and each lump sum lifts the loan', (name) => {
    const i = cases[name], e = eligibility(i);
    expect(checkEligibility(i, e).ok).toBe(true);
    expect(checkedEligibility(i).check.notes).toEqual([]);
    const plain = eligibility({ ...i, anyBullets: false });
    const w = e.ways.emi!, p = plain.ways.emi!;
    expect(w.largest).toBeGreaterThanOrEqual(p.largest);
    // Every way goes with lump sums (ELIG12), and none of the plain ways carries less for them.
    for (const id of ['emi', 'principal', 'step', 'down', 'balloon', 'bullet'] as const) {
      if (plain.ways[id]) expect(e.ways[id]?.largest).toBeGreaterThanOrEqual(plain.ways[id]!.largest);
    }
  });

  it('a lump sum with the last EMI: the schedule ends at nil, the last EMI less the sum paid with it', () => {
    const e = eligibility(cases.endOne), w = e.ways.emi!;
    const last = w.schedule.rows.at(-1)!;
    expect(w.bullets).toHaveLength(1);
    expect(w.bullets![0].atEnd).toBe(true);
    expect(last.closing).toBeCloseTo(0, 0);
    expect(last.paid - 2500000).toBe(w.bullets![0].before);
  });

  it('a lump sum large against the EMI: the balance rising till it is said, never hidden', () => {
    const e = eligibility(cases.buildAdded);
    const w = Object.values(e.ways).find((x) => x?.rises);
    expect(w?.rises).toBeGreaterThan(18);
    const row = w!.schedule.rows.find((r) => r.k === w!.rises)!;
    expect(row.principal).toBeLessThan(0);
  });

  it('a lump sum before the first EMI, or at a retirement no salary reaches: counted in none, said', () => {
    const before = eligibility(mk({ purpose: 'under-construction', build: { months: 18, moratorium: true, interest: 'added' }, applicants: [sal('1985-03-10', 120000)], anyBullets: true, bullets: [{ amount: 400000, at: '2027-06' }] }));
    expect(before.bullets?.[0].out).toBe('before');
    expect(before.ways.emi!.bullets ?? []).toEqual([]);
    const noRetire = eligibility(mk({ applicants: [biz('1975-06-01', 2400000)], anyBullets: true, bullets: [{ amount: 5000000, at: 'retire' }] }));
    expect(noRetire.bullets?.[0].out).toBe('noRetire');
  });

  it('the questions: whether, then each one’s amount and when, and the month only when one is chosen', () => {
    const ids = (b: Partial<EligInput>) => questions(mk({ applicants: [sal('1985-03-10', 150000)], ...b })).find((s) => s.id === 'ways')!.questions
      .filter((q) => q.id.startsWith('bullet') || q.id === 'anyBullets').map((q) => q.id + (q.bullet !== undefined ? q.bullet : '') + (q.answered ? '' : '?'));
    expect(ids({})).toEqual(['anyBullets?']);
    expect(ids({ anyBullets: false })).toEqual(['anyBullets']);
    expect(ids({ anyBullets: true })).toEqual(['anyBullets', 'bulletAmount0?', 'bulletAt0?']);
    expect(ids({ anyBullets: true, bullets: [{ amount: 1, at: 'month' }, { amount: 2, at: 'end' }] })).toEqual(['anyBullets', 'bulletAmount0', 'bulletAt0', 'bulletMonth0?', 'bulletAmount1', 'bulletAt1']);
    expect(eligibility(mk({ applicants: [sal('1985-03-10', 150000)], anyBullets: true, bullets: [{ amount: 1500000 }] })).missing).toContain('bullets');
  });
});

describe('lump sums in every way of repaying (ELIG12, UX-22.9)', () => {
  // By hand, a second way (a short script apart from the engine, 07-12-2026). Born 10-03-1975, a salary of ₹1,50,000, retiring
  // at 60: month 1 is January 2027, the last salary month March 2035, month 99. ₹18 lakh a year is over ₹15 lakh, so 50,000 is
  // kept: room 1,00,000. r = 8.5%/12; v^99 = 0.488296 (25,00,000 × v^99 = 12,42,981), v^66 = 0.627600 (15,00,000 × v^66 = 9,41,400).
  const one = (bullets: EligInput['bullets'], more: Partial<EligInput> = {}) => mk({ applicants: [sal('1975-03-10', 150000)], anyBullets: true, bullets, stepPct: 5, downPct: 3, ...more });
  const agree = (i: EligInput) => { const e = eligibility(i); expect(checkEligibility(i, e).notes).toEqual([]); return e; };

  it('step-up 5%: ₹25 lakh with the last EMI lifts ₹83,38,000 to ₹95,81,000; ₹15 lakh in June 2032 to ₹92,79,000', () => {
    // The room grows with the step (the income does), so the first EMI is the least: 1,00,000. Σ 1.05^⌊(k−1)/12⌋ v^k over 99
    // months = 83.382640: 83,38,264 alone; + 12,42,981 = 95,81,245; + 9,41,400 = 92,79,664: to the thousand below.
    const end = agree(one([{ amount: 2500000, at: 'end' }])), mid = agree(one([{ amount: 1500000, at: '2032-06' }]));
    expect([eligibility({ ...one([]), anyBullets: false }).ways.step!.largest, end.ways.step!.largest, mid.ways.step!.largest]).toEqual([8338000, 9581000, 9279000]);
    // The level is planned with the lump sum from the first EMI: the EMI the same before it and after it.
    const b = mid.ways.step!.bullets![0];
    expect([b.month, b.before, b.after]).toEqual([66, mid.ways.step!.schedule.rows[65].paid, mid.ways.step!.schedule.rows[66].paid]);
    expect(Math.abs(b.after! - b.before)).toBeLessThanOrEqual(Math.ceil(b.before * 0.05) + 2);
  });

  it('step-down 3%: ₹25 lakh with the last EMI gives ₹77,05,000', () => {
    // Σ 0.97^⌊(k−1)/12⌋ v^k = 64.628597; 1,00,000 × 64.628597 + 12,42,981 = 77,05,840.
    expect(agree(one([{ amount: 2500000, at: 'end' }])).ways.down!.largest).toBe(7705000);
  });

  it('equal principal: ₹25 lakh with the last EMI lifts ₹58,19,000 to ₹72,88,000; one in the middle adds nothing', () => {
    // The first instalment is the largest: (L − E)/n + L r ≤ 1,00,000, so L = (n × 1,00,000 + E) ÷ (1 + n r), n = 99,
    // 1 + n r = 1.701250: 99,00,000 ÷ 1.70125 = 58,19,250; (99,00,000 + 25,00,000) ÷ 1.70125 = 72,88,758. A sum in the
    // middle lowers only the instalments after it, never the first.
    const end = agree(one([{ amount: 2500000, at: 'end' }])), mid = agree(one([{ amount: 1500000, at: '2032-06' }]));
    expect([end.ways.principal!.largest, mid.ways.principal!.largest]).toEqual([7288000, 5819000]);
    expect(end.ways.principal!.schedule.rows.at(-1)!.closing).toBeCloseTo(0, 0);
  });

  it('a balloon of 20%: ₹3 lakh with the last EMI lifts a car loan of ₹17,03,000 to ₹18,90,000', () => {
    // A salary of ₹40,000: 60% counts, room 24,000; 84 months at 8.5%: a(84) = 63.145324, v^84 = 0.552721.
    // L = (24,000 × 63.145324 + 3,00,000 × 0.552721) ÷ (1 − 0.2 × 0.552721) = 18,90,261; without, 17,03,836.
    const i = mk({ loan: 'vehicle', asset: { value: 3000000, marginPct: 20 }, applicants: [sal('1985-03-10', 40000)], anyBullets: true, bullets: [{ amount: 300000, at: 'end' }], balloonPct: 20 });
    const e = agree(i), w = e.ways.balloon!;
    expect([eligibility({ ...i, anyBullets: false }).ways.balloon!.largest, w.largest, w.balloon]).toEqual([1703000, 1890000, 378000]);
    // The last month: the EMI from the income, the balloon from the sale, the ₹3 lakh from the borrower's sum.
    expect(w.bullets![0].before).toBe(w.schedule.rows.at(-1)!.paid - 300000 - 378000);
  });

  it('interest only: ₹20 lakh in June 2031 and ₹10 lakh at the end lift ₹50 lakh to ₹80 lakh', () => {
    // A mortgage loan, a salary of ₹2,00,000: room 1,50,000; ₹50 lakh at the end. The loan is the sums repaid: 50 + 20 + 10
    // lakh = 80 lakh; its interest 80,00,000 × 8.5%/12 = 56,667, inside the room; after June 2031, 60,00,000 × r = 42,500.
    const i = mk({ loan: 'mortgage', applicants: [sal('1980-03-10', 200000)], anyBullets: true, bullets: [{ amount: 2000000, at: '2031-06' }, { amount: 1000000, at: 'end' }], lump: 5000000 });
    const w = agree(i).ways.bullet!;
    expect([w.largest, w.first, w.lump, w.schedule.rows[54].paid]).toEqual([8000000, 56667, 5000000, 42500]);
  });

  it('part repaid at retirement: ₹40 lakh then lifts Rahul’s case, interest added, to ₹1,60,36,000', () => {
    // Rahul's case above, interest added till possession: EMI₁ = 1,12,600 over months 13 to 101 (Σ v^k = 61.832226 at 8%),
    // EMI₂ = 83,425 over the 120 months after; half the balance at retirement from the benefits: B = 83,425 × 82.421481 ÷ 0.5
    // = 1,37,52,024. The ₹40 lakh comes off before the share: 1,12,600 × 61.832226 + 0.511147 × (1,37,52,024 + 40,00,000)
    // = 1,60,36,196; the share then half the balance left, 1,37,51,640 → 68,75,820.
    const e = agree(rahul('added')), w = e.ways.retire!;
    expect([e.main, w.largest, w.retire!.prepaid, w.bullets![0].amount]).toEqual(['retire', 16036000, 6875820, 4000000]);
    // With the benefits given, the lump sum at retirement and the share are held within them together (errs low): ₹50 lakh
    // leaves ₹10 lakh for the share, and the way adds nothing over the tiers.
    expect(agree(rahul('added', { benefits: 5000000 })).ways.retire).toBeUndefined();
  });
});

describe('why no loan shows (EDGE1): the page and the case notes say the cause, and nothing while a loan shows', () => {
  const base = mk({ applicants: [sal('1982-05-10', 90000)], ratePct: 8.5, years: 15 } as Partial<EligInput>), why = (o: Partial<EligInput>) => whyNone({ ...base, ...o }, checkedEligibility({ ...base, ...o }));
  it('a loan that stands gives no reason', () => { expect(checkedEligibility(base).main).toBeDefined(); expect(why({})).toBeUndefined(); });
  it('an EMI of ₹2.50 is named as the cause, never the income', () => { expect(why({ afford: 2.5 })).toMatch(/most you can afford, is too small for a loan/); });
  it('a take-home above the income is named as the cause', () => { expect(why({ takeHome: 95000 })).toBe('The income counted is ₹90,000 per month, which is less than ₹95,000 for your living expenses. So nothing is left for a new EMI. A loan becomes possible when the income increases.'); });
  it('two workings that differ name the entries to look at', () => { expect(why({ wanted: 2.5 })).toMatch(/did not agree\. Check for an amount far too small/); });
  it('nothing is said while an answer is still to give', () => { expect(why({ ratePct: undefined })).toBeUndefined(); });
});
