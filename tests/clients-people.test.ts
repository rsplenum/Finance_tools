import { describe, expect, it } from 'vitest';
import { countLines, eligibility, questions, type EligInput } from '../engine/eligibility';
import { personIncomeOf } from '../engine/client';
import { lakhCrore } from '../engine/util';
import { EXAMPLE_CLIENT, clientProblems, keptPeople, peopleOf, personIncome, personYear, type Client, type Person } from '../site/src/clients/client';
import { brought, toEligibility } from '../site/src/clients/map';
import { gaveWay } from '../site/src/clients/map-eligibility';
import { told } from '../site/src/clients/told';
import { nameFor } from '../site/src/clients/ForClient';

/*
 * SUBS2b: a firm's partners and a company's directors in the client card, each with their own income from it, brought
 * over to the loan eligibility for the one the loan is for; the firm's or the company's profit never. All people and
 * figures are fictional, typed for this test (CLAUDE.md 15). Each expected figure is worked by hand in the comment
 * beside it, a second route apart from the engine: a year's figures added, then divided by 12 (a partner's or a
 * director's income is a year's and counts whole, `eligibility.json` `counted.verifiablePct` 100).
 */
const L = 100000;
const TODAY = '2026-11-30';
const base = { loan: 'personal', joint: false, applicants: [] } as unknown as EligInput;
const person = (id: string, name: string, y: Partial<Record<string, string>>): Person => ({ id, name, income: Object.keys(y).length ? { 2025: y } : {} });

// Five partners of the example firm (case K's books: its profit before tax 40.5 L in 2025-26, never anyone's own).
const FIVE: Person[] = [
  person('asha', 'Asha Mehta', { share: '9,00,000', remuneration: '6,00,000', capital: '1,80,000' }),
  person('ravi', 'Ravi Iyer', { share: '4,50,000', remuneration: '3.6 L', capital: '90,000' }),
  person('meera', 'Meera Nair', { share: '2.4 L', remuneration: '2,40,000', capital: '' }),
  person('kabir', 'Kabir Sethi', { share: '-1,20,000', remuneration: '1,80,000', capital: '30,000' }),
  person('zoya', 'Zoya Khan', {}),
];
const FIRM: Client = { ...EXAMPLE_CLIENT, borrower: 'firm', people: FIVE };
// The card brings the figures; the two ticks, verifiable and continuous (ELIG10; continuous stands for each of the last three
// years, ELIG6c), and the last ITR's tax, are the borrower's to say, never the card's. Here each is ticked both and the tax
// was nil, so each income counts as the card gives it.
const said = (I: EligInput): EligInput => ({ ...I, applicants: I.applicants.map((a) => ({ ...a, itr: { tax: 0 }, incomes: a.incomes.map((l) => ({ ...l, verifiable: true, continuous: true })) })) });
const counted = (I: EligInput) => countLines(said(I)).reduce((s, l) => s + l.counted, 0);

describe('five partners, each brought over on their own', () => {
  it('each partner’s own income for 2025-26, per month', () => {
    // By hand, a year then a month:
    //   Asha  9,00,000 + 6,00,000 + 1,80,000 = 16,80,000; / 12 = 1,40,000
    //   Ravi  4,50,000 + 3,60,000 +   90,000 =  9,00,000; / 12 =   75,000
    //   Meera 2,40,000 + 2,40,000 (no capital) = 4,80,000; / 12 =  40,000
    //   Kabir 1,80,000 + 30,000 = 2,10,000 (the share of a loss, 1,20,000, stays behind); / 12 = 17,500
    const hand: Record<string, number> = { asha: 1_40_000, ravi: 75_000, meera: 40_000, kabir: 17_500 };
    for (const [who, month] of Object.entries(hand)) {
      const I = toEligibility(FIRM, base, who);
      expect(I.applicants[0].profile).toBe('business');
      expect(counted(I)).toBeCloseTo(month, 6);
      // The firm's profit (40.5 L) is nowhere among the lines; no business line comes over.
      expect(I.applicants[0].incomes.some((l) => l.kind === 'business' || l.amount === 40.5 * L)).toBe(false);
    }
    expect(toEligibility(FIRM, base, 'asha').applicants[0].incomes).toEqual([
      { kind: 'share', amount: 9 * L }, { kind: 'remuneration', amount: 6 * L }, { kind: 'capital', amount: 1.8 * L }]);
  });
  it('the partner with nothing typed, and no partner picked, bring nothing', () => {
    expect(toEligibility(FIRM, base, 'zoya')).toBe(base);
    expect(toEligibility(FIRM, base)).toBe(base);
    expect(told(FIRM, 'eligibility', 'zoya')).toBe('Nothing yet: no income from the firm is typed for Zoya Khan in the card.');
    expect(brought(FIRM, 'eligibility')).toBe('Nothing yet: pick the partner the loan is for, with Change.');
    expect(brought({ ...FIRM, people: undefined }, 'eligibility')).toBe('Nothing yet: add each partner and their own income to the card.');
  });
  it('the band says what came over, from which year, and what stayed behind', () => {
    expect(told(FIRM, 'eligibility', 'asha')).toBe('Share of profit, remuneration and interest on capital for 2025-26, Asha Mehta’s own.');
    expect(told(FIRM, 'eligibility', 'meera')).toBe('Share of profit and remuneration for 2025-26, Meera Nair’s own.');
    expect(told(FIRM, 'eligibility', 'kabir')).toBe('Remuneration and interest on capital for 2025-26, Kabir Sethi’s own; not the share of profit, a loss.');
    expect(brought(FIRM, 'eligibility', 'asha')).toBe('Asha Mehta’s own income from the firm, never its profit.');
  });
  it('what the applicant typed before stays, unless the card now brings it', () => {
    // A rent of 30,000 a month typed by hand, and a share of profit typed by hand that the card's figure replaces.
    const was = { ...base, applicants: [{ age: 45, profile: 'salaried', incomes: [{ kind: 'rent', amount: 30000, taxes: 0, upkeep: 0 }, { kind: 'share', amount: 1 }] }] } as unknown as EligInput;
    const I = toEligibility(FIRM, was, 'ravi');
    expect(I.applicants[0].age).toBe(45);
    expect(I.applicants[0].incomes.map((l) => [l.kind, l.amount])).toEqual([['share', 4.5 * L], ['remuneration', 3.6 * L], ['capital', 0.9 * L], ['rent', 30000]]);
  });
});

describe('the card’s kinds, brought or left behind, replace the same kinds typed before (review of #338)', () => {
  // A share of profit of 6,00,000 typed by hand before the client was picked.
  const hand = (incomes: object[], profile = 'business') => ({ ...base, applicants: [{ age: 45, profile, hasOther: true, incomes }] }) as unknown as EligInput;
  const SIX = { kind: 'share', amount: 6 * L };
  it('a share of a loss on the card clears the share typed by hand; only the remuneration counts', () => {
    const c: Client = { ...FIRM, people: [person('k', 'Kabir Sethi', { share: '-1,20,000', remuneration: '1,80,000' })] };
    // By hand: the card's year brings the remuneration alone, 1,80,000 a year; / 12 = 15,000 a month. The share typed
    // by hand (6,00,000) gives way to the card's share, a loss, which stays behind: had it stayed, 7,80,000 / 12 = 65,000.
    const I = toEligibility(c, hand([SIX]), 'k');
    expect(I.applicants[0].incomes).toEqual([{ kind: 'remuneration', amount: 1.8 * L }]);
    expect(counted(I)).toBe(15_000);
    expect(gaveWay(c, hand([SIX]), 'k')).toBe('The share of profit typed before is cleared.');
    expect(told(c, 'eligibility', 'k')).toBe('Remuneration for 2025-26, Kabir Sethi’s own; not the share of profit, a loss.');
  });
  it('a card whose year brings nothing still clears those kinds, and leaves the rest as typed', () => {
    const c: Client = { ...FIRM, people: [person('k', 'Kabir Sethi', { share: '-3,00,000', remuneration: '0' })] };
    const rent = { kind: 'rent', amount: 30000, taxes: 0, upkeep: 0 };
    // By hand: nothing comes over, and the 6,00,000 share typed before is cleared: had it stayed, 6,00,000 / 12 = 50,000 a month.
    const I = toEligibility(c, hand([SIX, rent]), 'k');
    expect(I.applicants[0]).toMatchObject({ age: 45, profile: 'business', incomes: [rent] });
    expect(countLines(I).some((l) => l.kind === 'share')).toBe(false);
    expect(gaveWay(c, hand([SIX, rent]), 'k')).toBe('The share of profit typed before is cleared.');
    // Nothing typed before of those kinds: nothing changes, and nothing is said.
    expect(toEligibility(c, hand([rent]), 'k')).toEqual(hand([rent]));
    expect(gaveWay(c, hand([rent]), 'k')).toBeUndefined();
  });
  it('a salary typed before gives way to a partner’s income, and the band says so; a card that brings nothing leaves it', () => {
    const was = hand([{ kind: 'salary', amount: 50000, deductions: 5000 }, { kind: 'rent', amount: 30000, taxes: 0, upkeep: 0 }], 'salaried');
    // A business person's lines hold no salary (as when Business is picked by hand): it is cleared, never kept unseen.
    const I = toEligibility(FIRM, was, 'meera');
    expect(I.applicants[0].incomes.map((l) => l.kind)).toEqual(['share', 'remuneration', 'rent']);
    expect(gaveWay(FIRM, was, 'meera')).toBe('The salary typed before is cleared.');
    // Both: "The share of profit and the salary typed before are cleared."
    const both = hand([{ kind: 'salary', amount: 50000, deductions: 5000 }, SIX], 'salaried');
    expect(gaveWay({ ...FIRM, people: [person('k', 'Kabir Sethi', { share: '-1 L', remuneration: '1 L' })] }, both, 'k'))
      .toBe('The salary and the share of profit typed before are cleared.');
    // The card brings nothing: the applicant stays salaried, the salary with them.
    const none: Client = { ...FIRM, people: [person('k', 'Kabir Sethi', { share: '-1 L' })] };
    expect(toEligibility(none, was, 'k')).toBe(was);
    expect(gaveWay(none, was, 'k')).toBeUndefined();
  });
  it('a proprietor’s business income clears a salary typed before the same way', () => {
    const was = hand([{ kind: 'salary', amount: 50000, deductions: 5000 }, { kind: 'rent', amount: 30000, taxes: 0, upkeep: 0 }], 'salaried');
    const own: Client = { ...EXAMPLE_CLIENT, borrower: 'proprietor' };
    const I = toEligibility(own, was);
    expect(I.applicants[0].incomes.map((l) => l.kind)).toEqual(['business', 'rent']);
    expect(gaveWay(own, was)).toBe('The salary typed before is cleared.');
    expect(gaveWay(own, hand([{ kind: 'rent', amount: 30000, taxes: 0, upkeep: 0 }]))).toBeUndefined();
  });
});

describe('a director with a salary and a share of the profit', () => {
  const CO: Client = { ...EXAMPLE_CLIENT, borrower: 'company',
    people: [person('dev', 'Dev Rao', { director: '24,00,000', commission: '6 L' })] };
  it('the salary and the commission come over; the company’s profit never', () => {
    // By hand: 24,00,000 + 6,00,000 = 30,00,000 a year; / 12 = 2,50,000 a month.
    const I = toEligibility(CO, base, 'dev');
    expect(I.applicants[0].incomes).toEqual([{ kind: 'director', amount: 24 * L }, { kind: 'commission', amount: 6 * L }]);
    expect(counted(I)).toBe(2_50_000);
    expect(told(CO, 'eligibility', 'dev')).toBe('Salary as director and commission for 2025-26, Dev Rao’s own.');
    // A firm's kinds typed against a company (the card changed who runs it) never come over.
    expect(toEligibility({ ...CO, people: [person('dev', 'Dev Rao', { share: '5 L' })] }, base, 'dev')).toBe(base);
  });
  it('through the whole eligibility, the income counted is the same 2,50,000 per month', () => {
    const I = toEligibility(CO, base, 'dev');
    const r = eligibility({ ...I, today: TODAY, applicants: [{ ...said(I).applicants[0], age: 40 }], anyRunning: false, ratePct: 12, years: 5 } as EligInput);
    expect(r.counted).toBe(2_50_000);
  });
});

describe('a loss year', () => {
  it('a share of a loss alone brings nothing, and says so', () => {
    const c: Client = { ...FIRM, people: [person('kabir', 'Kabir Sethi', { share: '-3,00,000', remuneration: '0' })] };
    expect(toEligibility(c, base, 'kabir')).toBe(base);
    expect(told(c, 'eligibility', 'kabir')).toBe('Nothing: for 2025-26, Kabir Sethi’s share of profit and remuneration are a loss or nil, so no income comes over.');
    // The engine's reading of the year: nothing brought, both left, the total nil.
    expect(personIncomeOf({ 2025: { share: -3 * L, remuneration: 0 } }, ['share', 'remuneration', 'capital'])).toEqual({
      year: 2025, brings: [], left: [{ kind: 'share', amount: -3 * L }, { kind: 'remuneration', amount: 0 }], total: 0 });
  });
  it('the latest year with figures is the one read, an older better year never', () => {
    const p: Person = { id: 'a', name: 'Asha Mehta', income: { 2024: { share: '20 L' }, 2025: { share: '-1 L', remuneration: '2,40,000' } } };
    // By hand: 2025-26 is read; 2,40,000 / 12 = 20,000 a month; 2024-25's 20 L is never seen.
    const I = toEligibility({ ...FIRM, people: [p] }, base, 'a');
    expect(counted(I)).toBe(20_000);
  });
  it('a share of a loss may be typed; remuneration and interest on capital cannot be below nil', () => {
    const c: Client = { ...FIRM, people: [person('k', 'Kabir Sethi', { share: '-1 L', remuneration: '-5,000', capital: 'about 2 L' })] };
    const bad = clientProblems(c);
    expect(bad['p:k:share']).toBeUndefined();
    expect(bad['p:k:remuneration']).toBe('It cannot be below nil.');
    expect(bad['p:k:capital']).toBe('Type an amount, like 4,80,000 or 4.8 L.');
  });
});

describe('a lakh-crore figure', () => {
  it('₹1 lakh crore per year comes over whole and counts 1/12 of it per month', () => {
    const c: Client = { ...EXAMPLE_CLIENT, borrower: 'company', people: [person('d', 'Dev Rao', { director: '1,00,000 Cr' })] };
    // By hand: 1,00,000 crore = 1,00,000 × 1,00,00,000 = 10^12 a year; / 12 = 83,33,33,33,333.33 a month.
    const I = toEligibility(c, base, 'd');
    expect(I.applicants[0].incomes).toEqual([{ kind: 'director', amount: 1e12 }]);
    expect(counted(I)).toBeCloseTo(1e12 / 12, 2);
    expect(personIncome(c, c.people![0])!.total).toBe(1e12);
    expect(lakhCrore(1e12)).toBe('₹1,00,000 crore');
  });
});

describe('no person’s income typed', () => {
  it('a partner with a name and no figures is kept; one with neither is dropped', () => {
    const c: Client = { ...FIRM, people: [person('z', 'Zoya Khan', {}), person('blank', '  ', { share: '' })] };
    expect(keptPeople(c)).toEqual([{ id: 'z', name: 'Zoya Khan', income: {} }]);
    expect(peopleOf(c).map((p) => p.name)).toEqual(['Zoya Khan']);
    expect(toEligibility(c, base, 'z')).toBe(base);
  });
  it('figures without a name ask for one; a proprietor keeps no people', () => {
    const c: Client = { ...FIRM, people: [person('n', '', { share: '2 L' })] };
    expect(clientProblems(c)['p:n:name']).toBe('Give the partner’s name.');
    expect(clientProblems({ ...c, people: [person('n', 'ABCDE1234F', {})] })['p:n:name']).toBeTruthy();
    expect(keptPeople({ ...FIRM, borrower: 'proprietor' })).toBeUndefined();
    expect(peopleOf({ ...FIRM, borrower: 'proprietor' })).toEqual([]);
  });
});

describe('the eligibility asks only the streams picked (ELIG10, superseding SUBS2b)', () => {
  const one = (a: object) => questions({ loan: 'personal', joint: false, applicants: [{ incomes: [], ...a }] } as EligInput).find((s) => s.id === 'applicant')!;
  const tick = { verifiable: true, continuous: true };
  it('a partner with a share of profit alone: no business of their own is asked', () => {
    const ids = one({ age: 40, incomes: [{ kind: 'share', amount: 6 * L, ...tick }] }).questions.map((q) => q.id);
    for (const x of ['profit', 'depreciation', 'priorProfit']) expect(ids).not.toContain(x);
    expect(ids).toEqual(expect.arrayContaining(['streams', 'amount', 'itrTax']));
  });
  it('the card brings no ticks: they are optional (ELIG23 point 4), so its figures are asked all the same', () => {
    const s = one({ age: 40, incomes: [{ kind: 'share', amount: 6 * L }] });
    expect(s.questions.find((q) => q.id === 'streams')!.answered).toBe(true);
    expect(s.questions.map((q) => q.id)).toContain('amount');
  });
  it('a business of their own typed as nil, or a loss, answers the question; nothing more of it is asked', () => {
    for (const amount of [0, -2 * L]) {
      const s = one({ age: 40, incomes: [{ kind: 'business', amount, ...tick }, { kind: 'share', amount: 6 * L, ...tick }] });
      const ids = s.questions.map((q) => q.id);
      expect(s.questions.find((x) => x.id === 'profit')).toMatchObject({ answered: true });
      for (const x of ['depreciation', 'priorProfit']) expect(ids).not.toContain(x);
    }
  });
  it('a business of their own typed as well is asked in full', () => {
    const s = one({ age: 40, incomes: [{ kind: 'business', amount: 3 * L, ...tick }, { kind: 'share', amount: 6 * L, ...tick }] });
    expect(s.questions.map((q) => q.id)).toEqual(expect.arrayContaining(['profit', 'depreciation', 'itrTax', 'priorProfit']));
  });
});

describe('a project named for the person', () => {
  it('the eligibility kept for a partner carries their name', () => {
    expect(nameFor('eligibility', [], 'Asha Mehta')).toMatch(/ 1 for Asha Mehta$/);
    expect(personYear(TODAY)).toBe(2025);
    expect(personYear('2026-03-31')).toBe(2024);
    expect(personYear('2026-04-01')).toBe(2025);
  });
});
