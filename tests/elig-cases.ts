/** Fictional cases the eligibility's paper is read on (DESK-ELIG): a salaried home purchase short of money, a self-employed
 * loan against property, a personal loan, a loan on rent, and a purchase with money to spare. Made up for the tests, of nobody. */
import type { EligInput } from '../engine/eligibility';

const TODAY = '2026-11-28', L = 100000, NIL = { tax: 0, other: 0 };
const car = { type: 'Vehicle', emi: 18000, ends: '2030-06', who: 1, pays: 'all', balance: 6 * L };
const salaried = (amount: number, o: object = {}) => ({ dob: '1982-05-10', retireAge: 60, incomes: [{ kind: 'salary', amount }], itr: NIL, ...o });
const made = (o: object) => ({ today: TODAY, simple: true, joint: false, ...o }) as unknown as EligInput;

export const HOME_GAP = made({ loan: 'home', purpose: 'resale', applicants: [salaried(90000)], letting: false, asset: { value: 60 * L, marginPct: 20 }, ratePct: 8.5, own: 12 * L, charges: 4.2 * L, anyRunning: true, loans: [car] });
export const HOME_SPARE = made({ loan: 'home', purpose: 'resale', applicants: [salaried(180000, { noLoans: true })], letting: false, asset: { value: 60 * L, marginPct: 20 }, ratePct: 8.5, own: 30 * L, wanted: 40 * L });
export const LAP_SELF = made({ loan: 'mortgage', forWhom: 'own', applicants: [{ dob: '1986-08-15', itr: { tax: 0, total: 0, other: 0 }, itrPrior: NIL, incomes: [{ kind: 'business', amount: 9 * L, prior: { amount: 9 * L, profit: 9 * L } }] }], asset: { value: 80 * L, marginPct: 40 }, ratePct: 10.5, wanted: 35 * L, anyRunning: true, loans: [car, { type: 'Personal', emi: 7000, ends: '2029-03', who: 1, pays: 'all' }] });
export const PERSONAL = made({ loan: 'personal', applicants: [salaried(70000, { noLoans: true })], ratePct: 13, wanted: 8 * L });
export const LRD = made({ loan: 'lrd', applicants: [], lease: { rent: 5 * L, taxes: 6 * L, monthsLeft: 120 }, asset: { value: 500 * L, marginPct: 40 }, ratePct: 9.5 });

/** Three applicants whose incomes stop at different ages, repaid in tiers (T3 of tests/eligibility.test.ts), and a flat under
 * construction whose EMIs start at possession (B1 there). */
const steady = { verifiable: true, continuous: true }, plain = { deductions: 0, hasVariable: false, hasBonus: false };
export const TIERS = { loan: 'home', purpose: 'ready', letting: false, asset: { value: 500 * L, marginPct: 20 }, ratePct: 8.5, joint: true, anyRunning: false, running: 0,
  applicants: [35, 40, 51].map((age) => ({ profile: 'salaried', age, retireAge: 60, incomes: [{ kind: 'salary', ...steady, amount: 50000, ...plain }] })) } as unknown as EligInput;
export const BUILDING = { loan: 'home', purpose: 'under-construction', joint: false, letting: false, asset: { value: 500 * L, marginPct: 20 }, ratePct: 8.5, anyRunning: false, running: 0, build: { months: 24, moratorium: true, interest: 'paid' },
  applicants: [{ age: 40, retireAge: 60, incomes: [{ kind: 'salary', ...steady, amount: 100000, ...plain }] }] } as unknown as EligInput;

/** Salaried, a co-applicant, a bonus over two years, rent, and three existing loans with one marked for closure (ELIG-PAPER6). */
export const HOME_BONUS: EligInput = { simple: true, loan: 'home', purpose: 'ready', today: '2026-12-07', ratePct: 8.5, letting: false, joint: true,
  asset: { value: 9000000, marginPct: 20 }, anyRunning: true, own: 2000000, charges: 600000,
  applicants: [{ age: 38, retireAge: 60, profile: 'salaried', itr: { tax: 180000 }, incomes: [{ kind: 'salary', per: 'year', amount: 1500000 }, { kind: 'bonus', amount: 300000, prior: { amount: 200000 } }, { kind: 'rent', per: 'month', amount: 15000 }] },
    { age: 35, retireAge: 60, noLoans: true, profile: 'salaried', itr: { tax: 0 }, incomes: [{ kind: 'salary', per: 'year', amount: 600000 }] }],
  loans: [{ type: 'Vehicle', emi: 14000, balance: 420000 }, { type: 'Personal', emi: 11000, balance: 250000 }, { type: 'Consumer', emi: 4000, balance: 60000, closed: true }] } as EligInput;
/** A proprietor's business: depreciation and the interest its profit already bore added back, two existing loans (ELIG-PAPER6). */
export const HOME_BOOKS: EligInput = { simple: true, loan: 'home', purpose: 'ready', today: '2026-12-07', ratePct: 9, letting: false, joint: false,
  asset: { value: 8000000, marginPct: 20 }, anyRunning: true, own: 2500000, charges: 500000,
  applicants: [{ age: 44, profile: 'business', plInterest: 180000, itr: { tax: 150000 }, incomes: [{ kind: 'business', amount: 1400000, depreciation: 240000, exitAge: 65 }] }],
  loans: [{ type: 'Business', emi: 25000, balance: 900000 }, { type: 'Vehicle', emi: 12000, balance: 300000 }] } as EligInput;

export const ELIG_CASES: Record<string, EligInput> = { 'home gap': HOME_GAP, 'home spare': HOME_SPARE, 'property self-employed': LAP_SELF, personal: PERSONAL, lrd: LRD, tiers: TIERS, 'under construction': BUILDING,
  'home bonus': HOME_BONUS, 'home books': HOME_BOOKS };
