/**
 * Loan eligibility from income (ELIG1, D-BIZ-32): the largest loan the applicants' income carries, every kind of income,
 * repaid four ways. Pure: no DOM. Rahul's norms (27-11-2026) live in `data/eligibility.json` (rule 13): a proved income
 * counts in full and cash never; rent less municipal taxes; future rent at 60% of 4% a year of the market value, when an
 * applicant owns the home the applicants live in; the applicants together keep 40% of the income counted up to ₹15 lakh
 * a year, ₹50,000 a month above, and EMIs (running and new) may use the rest; income stops counting at the exit age (75
 * for a business or a profession, the employer's retirement age for a salary).
 *
 * The income is laid out month by month from the loan's start: each income runs to its applicant's exit, future rent from
 * possession, a running EMI to its end. Each month's room for the new instalment is the income counted then, less what
 * the applicants keep, less the running EMIs then. The largest loan by each way of repaying:
 * - `emi`: one EMI over the tenure that carries the most, the EMI the least room in it.
 * - `tiered`: up to four tiers, each tier's EMI the room it has (Rahul): L = Σ EMI_k × a(n_k, r) × v^(months before tier k).
 * - `principal`: equal principal, interest on the balance on top: the first instalment of each stretch is its largest.
 * - `step`: an EMI that rises by a step each year, with the income taken to rise as much (the applicants say how much).
 * A property under construction: whether the instalments wait for possession (a moratorium) is asked, never assumed
 * (Rahul, 08-12-2026). With one, no instalment till possession; the interest is paid each month (it must fit the room
 * then) or added to the loan. With none, the EMIs start the month after the loan, as on a ready home. Every schedule is REPAY1's (`schedule.ts`, one engine for every tool), and every instalment
 * in it is held inside its month's room; every figure is worked again in `eligibility-check.ts`.
 *
 * A missing fact is never taken as 0 (rule 14): each figure shows from the facts it needs, and the result names what it
 * leaves out (D-UX-358). Running EMIs left blank: the figures stand "before running EMIs", provisional.
 *
 * ELIG2 (Rahul, 27-11-2026): eight loans. A home loan by its purpose (a moratorium only where a home is being built); a
 * mortgage loan or a loan against property for the applicants' own needs (a business's goes to the DSCR page); lease
 * rental discounting, repaid from the lease's rent: the EMI takes a share of the rent less the municipal taxes (asked;
 * blank takes Rahul's 85%, `defaults.json` `lrdShare`), with no take-home share, running EMI or exit age, and never past
 * the lease's months left; vehicle, personal and consumer loans; and the no-cost EMI, whose real cost is the GST on a
 * credit card's interest and any fee (`noCost`). Every loan against an asset is the lower of what the income carries and
 * the asset's cost less the lender's margin, and a bank's home loan also within RBI's ceiling; the result says which one
 * holds it (`limit`). Three more ways: step-down (the EMI falls a share a year), a balloon (a share of the loan paid on
 * top of the last EMI, from the vehicle's sale) and interest only, repaid at the end from a sum the applicants will have.
 */
import DATA from './data/eligibility.json';
import DEFAULTS from './data/defaults.json';
import { isSchedule, repaymentSchedule, tierAim, type Plan, type Schedule, type TierAim } from './schedule';
import { annuityFactor } from './loan';
import { borrowerOf, taxOn, STANDARD_DEDUCTION, type Borrower } from './tax';
import { least, round2 } from './util';
import { loanNames } from './loan-name';
import { REPO, overRepo } from './repo-rate';
import { ageOn, lastFyEnd, lastYearInterest, monthOf, monthsTo, monthsToExit, shareOf, type LoanInterest, type RunningLoan, type TermsFault } from './eligibility-facts';
export type { LoanInterest, RunningLoan, TermsFault } from './eligibility-facts';
export { PROFIT_YEAR, RUNNING_INTEREST, DATES, ageOn, lastFyEnd, fyLabel, monthsTo } from './eligibility-facts';

export type IncomeKind = 'salary' | 'director' | 'business' | 'profession' | 'share' | 'remuneration' | 'capital' | 'commission'
  | 'exempt' | 'pension' | 'oldPension' | 'farm' | 'interest' | 'rent' | 'future' | 'other' | 'cash' | 'lease' | 'addback'
  | 'variable' | 'bonus' | 'dividend' | 'brokerage' | 'presumptive' | 'huf';
export type LoanKind = 'home' | 'mortgage' | 'property' | 'lrd' | 'vehicle' | 'personal' | 'consumer' | 'pension' | 'nce';
export type Profile = 'salaried' | 'business' | 'professional';
export type PurposeId = 'under-construction' | 'ready' | 'resale' | 'plot-build' | 'build' | 'plot' | 'improve' | 'takeover';
export type Counts = 'full' | 'rent' | 'future' | 'none' | 'lease' | 'afterRetire';
export type WayId = 'emi' | 'tiered' | 'ends' | 'retire' | 'principal' | 'step' | 'down' | 'balloon' | 'bullet';
export const WAYS: WayId[] = ['emi', 'tiered', 'ends', 'retire', 'principal', 'step', 'down', 'balloon', 'bullet'];
/** The fact a way waits for, beyond the loan's own: the rise or the fall a year, the balloon's share, the sum at the end. */
export type WayFact = 'stepPct' | 'downPct' | 'balloonPct' | 'lump';

export interface IncomeRule { id: IncomeKind; label: string; period: 'month' | 'year' | 'value'; counts: Counts; exit: 'retire' | 'self' | 'none'; hint: string; why: string }
export interface LoanRule {
  /** The longest tenure; none for the pension loan, whose tenure is asked and bounded by the exit age asked (D-POL-55). */
  id: LoanKind; label: string; group: 'property' | 'other'; say: string; maxYears?: number; why: string;
  /** What the margin is taken on: the purpose's cost (a home loan), the property's value, or the price. */
  cost?: 'purpose' | 'value' | 'price';
  /** Asks whether the loan is for the applicants' own needs or a business's. */
  forWhom?: boolean;
  /** Repaid from a lease's rent. */
  lease?: boolean;
  /** Repaid from a guaranteed pension (D-POL-55): the pension only, its exit age and tenure asked. */
  pension?: boolean;
  ways: WayId[];
}
export interface PurposeRule { id: PurposeId; label: string; cost: 'value' | 'plot-build'; costLabel: string; build?: 'possession' | 'finish'; ltv?: boolean }
export interface ProfileRule {
  id: Profile; label: string; main: IncomeKind; own: IncomeKind[];
  /** Incomes that stand in for the main one (SUBS2b): with any of them above nil, the main income is asked but optional. */
  standIn?: { kinds: IncomeKind[]; why: string };
}
export interface WayRule { id: WayId; label: string; asks: WayFact | null }

export const INCOMES = DATA.incomes as IncomeRule[];
export const LOANS = DATA.loans as LoanRule[];
export const PURPOSES = DATA.purposes as PurposeRule[];
export const PROFILES = DATA.profiles as ProfileRule[];
export const COMMON = DATA.common as IncomeKind[];
export const WAY_RULES = DATA.ways as WayRule[];
export const MARGIN = DATA.margin;
export const FOR_WHOM = DATA.forWhom;
/** `chargesUpTo`, `now`, `nowSource`: the 2025 Directions' exception (stamp duty and registration counted in a home of ₹10 lakh or less), said on /home-loan/ (HLP1) and counted when typed (`chargesIn`). */
export const RBI_LTV = DATA.rbiLtv as { what: string; bands: { upTo?: number; pct: number }[]; noCharges: string; chargesUpTo: number; why: string; source: string; checked: string; now: string; nowSource: string };
export const LEASE = DATA.lease;
export const NO_COST = DATA.noCost;
/** Rahul's 85% (28-11-2026): the share of the net rent the EMI may take when the lender's share is not given. */
export const LRD_SHARE = DEFAULTS.assumptions.find((a) => a.id === 'lrdShare') as { id: string; what: string; value: number; shown: string; why: string; reason: string };
/** Rahul's 50% (01-12-2026): the share of the balance repaid at retirement from the benefits, when not given. */
export const RETIRE_SHARE = DEFAULTS.assumptions.find((a) => a.id === 'retireShare') as { id: string; what: string; value: number; shown: string; why: string; reason: string };
/** The pension under the old scheme: its share of the last basic pay + DA, and the part-repaid-at-retirement way. */
export const OLD_PENSION = DATA.oldPension;
/** The pension read from today's basic pay + DA, nothing commuted (ELIG5, for Rahul to confirm). */
export const LAST_PAY = DEFAULTS.assumptions.find((a) => a.id === 'lastPay') as { id: string; what: string; shown: string; brief: string; why: string; reason: string };
export const RETIRE = DATA.retire;
/** A running loan's end left blank (Rahul, 03-12-2026): it runs through the new loan; tiers at its end not available. */
export const RUNNING_END = DEFAULTS.assumptions.find((a) => a.id === 'runningEnd') as { id: string; what: string; shown: string; brief: string; why: string; reason: string };
/** Bullet repayments (ELIG7): what they are, and the ways they go with. */
export const BULLETS = DATA.bullets;
/** Commuting the old scheme's pension (ELIG6): the largest share, the years till it is restored, the factors by the age
 * next birthday (CCS (Commutation of Pension) Rules, 1981; engine/data/eligibility.json `commutation`). */
export const COMMUTATION = DATA.commutation as typeof DATA.commutation & { factors: Record<string, number> };
/** The pension taxed (ELIG6): as salary, at an individual's slabs in the new regime, less the standard deduction. */
export const PENSION_TAX = DATA.pensionTax;
/** Rent from a property let now, after its tax (ELIG6b, Rahul 01-12-2026): its share of the tax
 * on the applicant's total income today (engine/data/eligibility.json `rentTax`). */
export const RENT_TAX = DATA.rentTax;
/** Incomes read from the last ITR (ELIG6c, D-POL-40): counted only when in each of the last three years, each after its
 * share of the ITR's tax by its part of the gross total income. */
export const ITR = DATA.itr as typeof DATA.itr & { kinds: IncomeKind[]; untaxed: IncomeKind[] };
/** An income read from the last ITR, so asked whether it came in each of the last three years. */
export const fromItr = (k: IncomeKind) => ITR.kinds.includes(k);
const INDIVIDUAL = borrowerOf(PENSION_TAX.borrower) as Borrower;
export const TAKE_HOME = DATA.takeHome;
export const SALARY = DATA.salary;
/** ELIG-BOOST: the running loans' own rule: an EMI with this many months or fewer left is not counted. */
export const RUNNING = DATA.runningLoans;
export const PROFIT = DATA.profit as typeof DATA.profit & { kinds: IncomeKind[] };
/** Income under section 44AD (ELIG10): a profit, its depreciation deemed allowed, never struck after a loan's interest. */
export const PRESUMPTIVE = PROFIT.presumptive.kinds as IncomeKind[];
/** The income streams (ELIG10, UX-20.16 to 18): the kinds in groups, as the streams card offers them, and the kinds that
 * take no ticks (cash never counts; interest added back and future rent are the engine's own lines; a lease's rent). */
export const STREAMS = DATA.streams as Omit<typeof DATA.streams, 'groups' | 'tickless'> & { groups: { id: string; label: string; kinds: IncomeKind[] }[]; tickless: IncomeKind[] };
export const ticksFor = (k: IncomeKind) => !STREAMS.tickless.includes(k);
/** A stream as ticked (ELIG10): true when ticked both verifiable and continuous; false when either is not; undefined while
 * either is unanswered. Kinds without ticks are true. ELIG23 (Rahul, 18-12-2026, point 4): the ticks are optional and gate
 * nothing: an income unticked counts exactly as ticked; a tick only adds a note (`vouchedOf`, `CountedLine.vouched`). No
 * figure reads this. */
export function tickedOf(l: IncomeLine): boolean | undefined {
  if (!ticksFor(l.kind)) return true;
  if (l.verifiable === undefined || l.continuous === undefined) return undefined;
  return l.verifiable && l.continuous;
}
/** The ticks the borrower gave (ELIG23 point 4): the report says "the applicant states this income is verifiable and
 * continuous"; nothing counts more or less for them. */
export type Vouch = 'verifiable' | 'continuous';
export function vouchedOf(l: IncomeLine): Vouch[] {
  if (!ticksFor(l.kind)) return [];
  return [...(l.verifiable === true ? ['verifiable' as const] : []), ...(l.continuous === true ? ['continuous' as const] : [])];
}
/** Interest earned less interest paid, a year (ELIG10); undefined while the interest paid is not given. */
export function netInterest(l: IncomeLine): number | undefined {
  if (!ok(l.amount)) return undefined;
  return ok(l.paid) && l.paid >= 0 ? Math.max(0, l.amount - l.paid) : undefined;
}
export const FUTURE_RENT = DATA.futureRent;
/** The share of a future rent a lender leaves out (EL-28 point 2: "transparently tell him that banks might take a haircut of 40%"). */
export const FUTURE_HAIRCUT = 100 - FUTURE_RENT.countedPct;
export const EXIT = DATA.exit;
export const TIERS = DATA.tiers;
export const COUNTED = DATA.counted;
export const RENT = DATA.rent;
export const MORATORIUM = DATA.moratorium;
export const APPLICANTS_MOST = DATA.applicantsMost;
/** The pension loan (D-POL-55): the guaranteed pension only, the take-home on the gross pension, the exit age asked. */
export const PENSION_LOAN = DATA.pensionLoan;
/** Our take-home on a pension loan when the borrower types none (D-POL-55). */
/** A rent's municipal taxes and maintenance left blank: taken as nil, said under each box (EL-28 point 4). */
export const RENT_NIL = DEFAULTS.assumptions.find((a) => a.id === 'rentNil') as { id: string; what: string; shown: string; blank: string; brief: string; why: string; reason: string };
/** ELIG22 (D-UX-449 point 4): no retirement age, so income to 75 (`defaults.json` `noRetire`). */
export const NO_RETIRE = DEFAULTS.assumptions.find((a) => a.id === 'noRetire') as { id: string; what: string; shown: string; blank: string; brief: string; why: string; reason: string };
export const PENSION_KEEP = DEFAULTS.assumptions.find((a) => a.id === 'pensionKeep') as { id: string; what: string; shown: string; brief: string; why: string; reason: string };
export const ROUND_TO = DATA.round.to;
export const ELIG_DATA = { date: DATA.date, reviewBy: DATA.reviewBy, source: DATA.source, status: DATA.status };

export const incomeRule = (k: IncomeKind) => INCOMES.find((i) => i.id === k)!;
export const loanRule = (k: LoanKind) => LOANS.find((l) => l.id === k)!;
export const purposeRule = (k: PurposeId) => PURPOSES.find((p) => p.id === k)!;
export const profileRule = (k: Profile) => PROFILES.find((p) => p.id === k)!;
export const wayRule = (k: WayId) => WAY_RULES.find((w) => w.id === k)!;

/** A home loan's purposes that buy or build a home: only there can the home being bought earn a future rent. */
const BUYS: PurposeId[] = ['under-construction', 'ready', 'resale', 'plot-build', 'build'];

/** The incomes an applicant of this profile may add: the profile's own, then the common ones (future rent only on a home
 * loan that buys or builds a home). */
export function incomesFor(profile: Profile, loan?: LoanKind, purpose?: PurposeId): IncomeKind[] {
  const own = profileRule(profile).own;
  const common = COMMON.filter((k) => k !== 'future' || (loan === 'home' && (!purpose || BUYS.includes(purpose))));
  return [...own, ...common.filter((k) => !own.includes(k))];
}
/** A home loan whose purpose buys or builds a home: the applicants are asked whether they will let it (EL-3). */
export const letsOn = (i: EligInput) => i.loan === 'home' && Boolean(i.purpose && BUYS.includes(i.purpose));
/** A professional's "a salary or commission as well?" (the map's step 4). */
export const MORE: Partial<Record<Profile, IncomeKind[]>> = { professional: ['salary', 'commission'] };
/** The other incomes an applicant may add once "Any other income?" is yes: the profile's own beyond its main income and
 * the professional's "as well", then the common ones; future rent is a question of its own (step 6), never an income. */
export function otherKinds(profile: Profile): IncomeKind[] {
  const p = profileRule(profile), more = MORE[profile] ?? [];
  return incomesFor(profile).filter((k) => k !== p.main && !more.includes(k) && k !== 'future');
}

export interface IncomeLine {
  kind: IncomeKind;
  /** In the kind's period; a salary: the gross a month; a business or a profession: the net profit before tax, a year;
   * future rent: the property's market value. */
  amount?: number;
  /** Future rent: the rent expected a month, when the applicants give it (EL-28 point 2), over the value's 4%. */
  rentMonth?: number;
  /** Rent: the municipal taxes paid on the property, a year (0 when none). */
  taxes?: number;
  /** A salary (ELIG2, EL-1): the deductions a month (tax deducted, provident fund, professional tax; 0 when none). ELIG23
   * point 6: no longer asked; the applicant's other deductions a year (`ItrYear.other`) rule. Read only for a case saved
   * before, while `itr.other` is blank. */
  deductions?: number;
  /** A salary: does it include variable pay, and how much a month on average. */
  hasVariable?: boolean; variable?: number;
  /** A salary: an annual bonus; did it come in each of the last three years, and last year's bonus. */
  hasBonus?: boolean; bonus?: { all3?: boolean; amount?: number };
  /** A business or a profession, a year: the depreciation (its tax is its share of the last ITR's, ELIG6c). */
  depreciation?: number;
  /** ELIG11 (UX-22.7, Rahul 06-12-2026): the two years before the latest, for a profit (each year's profit and depreciation;
   * a year is given once its profit is typed, ELIG17) and for any other income a year (`amount`, that year's figure,
   * before tax). A profit's earlier year bears its part of that year's ITR tax, the applicant's (`Applicant.itrPrior`,
   * D-POL-63). */
  prior?: PriorYear; prior2?: PriorYear;
  /** ELIG11: what the borrower counts once an earlier year is given: the latest year, the two years' average or the three
   * years'; asked, never assumed. */
  basis?: Basis;
  /** An income from the last ITR (ELIG6c, D-POL-40): did it come in each of the last three years? No: not counted. */
  all3?: boolean;
  /** Interest added back: the running loan it is worked from (its place in `loans`). */
  loan?: number;
  /** The old scheme's pension (ELIG6, D-POL-37): will part of it be commuted for a lump sum, and what share in %. */
  commute?: boolean; commutePct?: number;
  /** A guaranteed pension (Rahul, 03-12-2026): typed as the pension a month (`pension`), or as the last basic pay + DA, the
   * pension its share (`pay`); and the tax on it, in % of it, when known (blank: the slabs, a stated assumption). */
  pensionBy?: 'pension' | 'pay'; pensionTaxPct?: number;
  /** ELIG10 (UX-20.18): the two ticks, verifiable (left to the user's judgement) and continuous (each of the last three years
   * and going on). ELIG23 point 4: optional; they gate nothing (an income unticked counts as ticked) and only add a note
   * (`CountedLine.vouched`). */
  verifiable?: boolean; continuous?: boolean;
  /** ELIG10 (UX-20.17): the age the stream lasts to; blank: the exit age (75). A salary's, its variable pay's and bonus's is
   * the applicant's retirement age. */
  exitAge?: number;
  /** Interest earned (ELIG10): the interest paid on money borrowed, a year (0 when none); counted net. */
  paid?: number;
  /** A salary (EL-21): whether the deductions typed hold the income tax; blank: they do (the slip's TDS, `salary.why`).
   * ELIG23 point 6: no longer asked (a salary bears its share of the year's ITR tax); read with `deductions` only. */
  taxIn?: boolean;
  /** Rent (EL-21): the maintenance paid on the property, a year (0 when none); asked; blank counts as nil, said (EL-28 point 4, `defaults.json` `rentNil`). */
  upkeep?: number;
  /** Where the income comes from, a name for the paper (EL-19); never read by the maths. */
  source?: string;
  /** ELIG22 (the canvas, D-UX-449): the period the figures were typed in, a month or a year, when not the income's own
   * (`IncomeRule.period`); the engine reads them in the income's own period (`typedPeriods`). */
  per?: 'month' | 'year';
}
/** An earlier year's figures (ELIG11): a profit's own; another income's, its amount. */
export interface PriorYear { profit?: number; depreciation?: number; amount?: number }
/** A year's ITR: its tax, and its gross total income (asked once the tax is above nil). ELIG23 point 6: `other`, the
 * applicant's other deductions from salary that year (NPS, EPF, PF, professional tax), asked with the tax when the
 * applicant has a salary; the latest year's comes off the salary counted (a twelfth a month). */
export interface ItrYear { tax?: number; total?: number; other?: number }
/** ELIG11 (Rahul, 06-12-2026): "the borrower picks the latest year, a 2-year average or a 3-year average". */
export type Basis = 'latest' | 'avg2' | 'avg3';
export interface Applicant {
  /** Salaried, business or professional: sets the incomes offered (ELIG2); before ELIG10, which asks the streams instead. */
  profile?: Profile;
  /** ELIG10 (UX-20.17): the applicant's name and what they do (a designation, a trade), for the paper; optional, kept on the
   * device. */
  name?: string; does?: string;
  /** The date of birth, 'YYYY-MM-DD' (ELIG2, EL-4): the age and the exit month are worked from it and today. */
  dob?: string;
  /** Age today, whole years (before ELIG2; a date of birth rules when given). */
  age?: number;
  /** The employer's retirement age, asked when the applicant has a salary. */
  retireAge?: number;
  /** ELIG22 (D-UX-449 point 4): the applicant said there is no retirement age; a salary then counts to 75 as every other
   * income does, a stated assumption (`defaults.json` `noRetire`). */
  noRetire?: boolean;
  /** A pension loan (D-POL-55): the age the loan must end by, asked (most often 75). */
  exitAge?: number;
  /** The questions' gates: a professional's salary or commission as well; any other income. */
  hasMore?: boolean; hasOther?: boolean;
  incomes: IncomeLine[];
  /** The last ITR filed (ELIG6c, D-POL-40): its tax, and its gross total income (asked once the tax is above nil). Each
   * income counted from it bears the tax by its part of that income. D-POL-63 (Rahul, 08-12-2026): the income tax is asked
   * once a year for an applicant, never on an income; so the two years before have their ITR here too, read once a
   * profit's figures for that year are given. */
  itr?: ItrYear; itrPrior?: ItrYear; itrPrior2?: ItrYear;
  /** ELIG-BOOST: the interest on running loans the profit and loss was charged last year, one figure a year, as typed; it
   * stands for the interest worked from each loan's terms (`plInterestOf`). */
  plInterest?: number;
  /** ELIG23 point 2: the period the ITR rows were typed in (tax, other deductions, total); blank, a year. A month's figures
   * are read as twelve times a year (`typedPeriods`). */
  itrPer?: 'month' | 'year';
  /** ELIG23 point 2: the other deductions row has a switch of its own (the canvas port); blank, as the tax row (`itrPer`). */
  otherPer?: 'month' | 'year';
  /** ELIG23 point 7: the applicant typed 0 for EMIs paid now (no running loan of theirs). */
  noLoans?: boolean;
}
/** A running loan that ends: its EMI (part of all the running EMIs) and the EMIs left to pay. */
export interface RunningEnd { emi?: number; monthsLeft?: number }
/** For future rent: does an applicant own a home, and do the applicants live in it? */
export type Home = 'own-live' | 'own-away' | 'none';
/** The asset the loan is against or buys: its value (a home's price, a building's or a work's cost, a vehicle's or goods'
 * price), a plot's price when a plot is bought and built on, and the lender's margin on it in %. */
export interface Asset { value?: number; plot?: number; marginPct?: number }
/** Lease rental discounting: the lease's rent a month, the municipal taxes a year, the lease's months left, and the share of
 * the net rent the lender lets the EMI take (blank: Rahul's 85%). */
export interface Lease { rent?: number; taxes?: number; monthsLeft?: number; sharePct?: number }
/** A no-cost EMI: the price, the months, whether on a credit card, and the processing fee (GST in it; 0 when none). The
 * rate charged is `ratePct`. */
export interface NoCostInput { price?: number; months?: number; card?: boolean; fee?: number }
export interface EligInput {
  loan?: LoanKind;
  /** ELIG22 (Rahul, D-UX-449): the Simple way. Each income counts as typed (no ticks); one income tax figure a year an
   * applicant, spread over that year's taxed incomes by size (depreciation, exempt profit and HUF income bear none); a
   * salary, its bonus and rent from the latest year, any other income the two years' average once the year before is
   * typed (`SIMPLE`, `eligibility.json` `simple`). */
  simple?: boolean;
  /** ELIG22 (the canvas): the EMI the applicants can afford a month; no instalment is worked above it. */
  afford?: number;
  /** A home loan's purpose. */
  purpose?: PurposeId;
  /** A mortgage loan or a loan against property: for the applicants' own needs, or for a business (the DSCR page). */
  forWhom?: 'own' | 'business';
  asset?: Asset;
  lease?: Lease;
  noCost?: NoCostInput;
  applicants: Applicant[];
  /** Today's date, 'YYYY-MM-DD', passed in by the page: every date becomes months from this month (ELIG2). */
  today?: string;
  /** More than one applicant repays (step 3); the applicants' cards follow it. */
  joint?: boolean;
  /** Any running loans, and each by its terms (ELIG2, EL-4): `running` and `ends` are worked from them when answered. */
  anyRunning?: boolean;
  loans?: RunningLoan[];
  /** The financial year (its end, 2026 for 2025-26) of the profit figures, for the interest added back; blank: the last
   * one ended before today (a stated assumption, `defaults.json` `profitYear`). */
  profitYear?: number;
  /** A home loan that buys or builds: will the applicants let it, and its market value; whether an applicant owns the
   * home they live in is `home`. */
  letting?: boolean;
  letValue?: number;
  /** The rent the applicants expect a month once the home is let (EL-28 point 2); blank, 4% a year of its market value. */
  letRent?: number;
  /** All EMIs running now, a month, all applicants together; undefined until typed (0 when none). */
  running?: number;
  /** Of the running EMIs, those that end, each with the EMIs left (More options); the rest run through the loan. */
  ends?: RunningEnd[];
  ratePct?: number;
  /** What the lender leaves the applicants a month after every EMI, as the lender says it (EL-28 point 3); blank, the rule
   * (40% up to ₹15 lakh a year, ₹50,000 a month above). A pension loan (D-POL-55): ours on the gross pension (`pensionKeep`). */
  takeHome?: number;
  /** The tenure wanted, whole years, the time to possession inside it; blank takes the longest allowed (a pension loan asks it). */
  years?: number;
  wanted?: number;
  /** What matters most on the loan asked (EL-21): which worked-out plan the answer shows; no figure reads it. */
  matters?: Matters;
  home?: Home;
  /** A property under construction: months to possession (or the month of possession or the finish, 'YYYY-MM', which
   * rules when given); whether the instalments wait till then (a moratorium: asked, never assumed); and, with one, the
   * interest till then paid or added to the loan (kept, and not read, once there is none). */
  build?: { months?: number; ready?: string; moratorium?: boolean; interest?: 'paid' | 'added' };
  /** The step-up way: the EMI's rise a year in %, the income taken to rise as much. */
  stepPct?: number;
  /** The step-down way: the EMI's fall a year in %, the income as it is. */
  downPct?: number;
  /** The balloon way: the share of the loan paid on top of the last EMI, in %. */
  balloonPct?: number;
  /** Interest only, repaid at the end: the sum the applicants will have at the loan's end to repay it. */
  lump?: number;
  /** Part repaid at retirement (ELIG5): the share of the balance repaid then, in % (blank: Rahul's 50%), and the retirement
   * benefits expected (gratuity, leave encashment, provident fund), which the share repaid must fit in when given. */
  retirePct?: number;
  benefits?: number;
  /** The repayment the borrower picks for the paper (EL-13, Rahul 01-12-2026: "User should also be able to choose tiers like
   * whether he wants two or three or four"; "the tiers with running emi ending dates should go in to report if user chooses
   * it"): 1 one EMI, 2 to 4 tiers by exit age, or 'ends' the tiers at a running loan's end. Blank, the rule leads: tiers by
   * exit age when they add `tiers.mainFromPct` (10%) or more, at the most tiers there are. Any other way by its id (ELIG8,
   * EL-14: "A with B's cost line"): a tap on a way makes it the answer, the headline, the chart and the paper. */
  repay?: number | WayId;
  /** Bullets (ELIG7; Rahul, 03-12-2026: "Add feature for bullet repayment for all category of applicants"): sums repaid on
   * top of the EMIs, each at retirement, with the last EMI or in a month; the EMI is worked again on the balance after each. */
  anyBullets?: boolean;
  bullets?: Bullet[];
  /** DESK-ELIG (Rahul's brief, 27-12-2026): the applicants' own money in hand for the purchase, and the stamp duty, registration
   * and other charges on it. Both optional and never assumed: they show whether the whole purchase is funded, and move no loan
   * but that of a home small enough for RBI to let the charges count (`RBI_LTV.chargesUpTo`). */
  own?: number;
  charges?: number;
  /** Never asked: the case worked as if no income ever stopped with age (`ageless`), or with only a share of every income
   * counted (`incomePct`, a percent), so the credit officer can say what the age costs and how far the income may fall. */
  ageless?: true;
  incomePct?: number;
  /** The answer page's FOIR lever and the Conservative card (ELIG-BOOST): the share of income EMIs may take, moved this many
   * percentage points from the rule's in every month (−10: ten points lower), so a month under any rule keeps its own. */
  foirShift?: number;
}

/** A bullet: its amount, and when: 'retire' (the month the salary stops: the earliest applicant's retirement), 'end' (with the
 * loan's last EMI) or a month, 'YYYY-MM'. */
export interface Bullet { amount?: number; at?: 'retire' | 'end' | 'month' | string }
/** A bullet as read: its place in `bullets`, its amount, when (`month` from the loan's start; none at the end), and why it
 * counts in no way: it falls before the first EMI, or at a retirement no applicant has. */
export interface BulletAt { k: number; amount: number; at: 'retire' | 'end' | 'month'; month?: number; out?: 'before' | 'noRetire' }
/** The ways a bullet works with: one EMI and the tiers; the EMI is worked again after each bullet. */
export const BULLET_WAYS = DATA.bullets.ways as WayId[];

export type Missing = 'income' | 'loan' | 'age' | 'retire' | 'rate' | 'running' | 'taxes' | 'home' | 'build' | 'ends'
  | 'purpose' | 'forWhom' | 'value' | 'plot' | 'margin' | 'leaseRent' | 'leaseTaxes' | 'leaseLeft' | 'price' | 'months' | 'card' | 'fee'
  | 'deductions' | 'variable' | 'bonus' | 'depreciation' | 'itr' | 'all3' | 'prior' | 'loans' | 'part' | 'terms' | 'let' | 'letValue' | 'commute'
  | 'pensionBy' | 'bullets' | 'exitAge' | 'years' | 'ticks' | 'interestPaid' | 'basis' | 'upkeep';

/** A salary counted after tax (EL-1): the gross a month less its deductions, plus the variable pay, plus last year's
 * bonus a month when it came in each of the last three years; `net` once the deductions are typed. */
export interface SalaryParts { gross: number; deductions?: number; variable?: number; bonus?: number; net?: number;
  /** EL-21: the income tax a year a salary bears when its deductions hold none: its own, or its share of the one figure. */
  tax?: number }
/** A business's or a profession's profit counted (EL-1), a year: profit plus depreciation less tax (`cash`); with the
 * years before (ELIG11), the latest, the two years' average or the three years', as the borrower picks (`year`, once the
 * tax is typed; the latest while an earlier year or the pick is wanted, said as missing). */
export interface ProfitParts {
  /** `tax`: the profit's share of the last ITR's tax (ELIG6c); each year before's: its share of that year's. */
  profit: number; depreciation?: number; tax?: number; cash?: number;
  prior?: YearCash; prior2?: YearCash; rose?: boolean; year?: number;
  /** Each pick's figure a year, for the borrower to choose by (ELIG11), and the pick counted. */
  options?: BasisFigures; basis?: Basis;
}
export interface YearCash { profit: number; depreciation?: number; tax: number; cash: number }
/** The figure a year each pick counts (ELIG11): the latest, and the averages its earlier years allow. */
export interface BasisFigures { latest: number; avg2?: number; avg3?: number }
/** The pick's figure (ELIG11): undefined while the pick is wanted or its years are not all given. */
const onBasis = (o: BasisFigures, b?: Basis) => (b === 'latest' ? o.latest : b === 'avg2' ? o.avg2 : b === 'avg3' ? o.avg3 : undefined);
/** An income a year other than a profit (ELIG11): its earlier years' amounts and the figure each pick counts, before tax;
 * the latest alone while no earlier year is given. `year`: the pick's (the latest while the pick or its years are wanted). */
export function yearsOf(l: IncomeLine, need: (m: Missing) => void = () => {}): { options: BasisFigures; year: number; basis?: Basis } {
  const y0 = l.amount ?? 0, y1 = l.prior?.amount, y2 = l.prior2?.amount;
  const has1 = ok(y1) && y1 >= 0, has2 = has1 && ok(y2) && y2 >= 0;
  const options: BasisFigures = { latest: y0, ...(has1 ? { avg2: (y0 + (y1 as number)) / 2 } : {}), ...(has2 ? { avg3: (y0 + (y1 as number) + (y2 as number)) / 3 } : {}) };
  if (!has1) return { options, year: y0 };
  const v = onBasis(options, l.basis);
  if (v === undefined) { need(l.basis === 'avg3' ? 'prior' : 'basis'); return { options, year: y0 }; }
  return { options, year: v, basis: l.basis };
}
/** The incomes a year whose earlier years are asked (ELIG11, UX-22.7: "for all income types"): each counted from a year's
 * figures; a profit's years are its own questions; cash never counts, and interest added back follows the profit. */
export const yearsAsked = (k: IncomeKind) => incomeRule(k).period === 'year' && k !== 'cash' && k !== 'addback' && !PROFIT.kinds.includes(k);
/** An income's share of the last ITR's tax (ELIG6c, D-POL-40): the ITR's tax × its part ÷ the gross total income (or the
 * incomes counted, when they add to more than the total typed). */
export interface ItrShare { part: number; tax: number; total: number; share: number }
/** A running loan as counted (ELIG2, EL-4, D-POL-31). */
export interface LoanView {
  /** Its place in `loans`, and the applicant who pays it (0 while not said). */
  k: number; who: number;
  /** Its name on the page and the paper (`loan-name.ts`). */
  name?: string;
  /** The whole EMI, the share of it the applicants pay (1 for all), and the EMI taken off a month. */
  emi?: number; share?: number; counted?: number;
  /** EMIs left from next month; undefined while no end is typed (it runs through the loan); 0 or less: ended. */
  monthsLeft?: number;
  /** Its interest is in the payer's profit and loss: last year's interest from its terms, or what is wrong with them. */
  inBooks?: boolean; interest?: LoanInterest; fault?: TermsFault;
  /** ELIG-BOOST: a year or less left, so the EMI is not counted; or closed before the loan, by a plan or a tick. */
  soon?: boolean; closed?: boolean;
}

/** One income as a lender counts it, a month, and the months it counts (from the loan's start, month 1). */
export interface CountedLine {
  who: number; kind: IncomeKind; label: string; amount: number; period: IncomeRule['period'];
  /** Its place among the applicant's incomes as typed (the sheet's row, ELIG13); the engine's own lines have none. */
  line?: number;
  /** A month as given (future rent: the yearly 4% of the market value, a month). */
  monthly: number;
  /** Counted a month. */
  counted: number;
  /** Why this much counts. */
  why: string;
  /** The first and last month it counts; `to` once the applicant's age (and retirement age) is known. */
  from: number; to?: number; exitAge?: number;
  /** Why a line counts nothing (yet): a fact missing, or interest added back to a profit that does not count. ELIG23
   * (points 4 and 5): nothing sets 'ticks', 'unticked', 'home' or 'notHome' any more; kept for a page that still reads them. */
  out?: 'taxes' | 'home' | 'notHome' | 'cash' | 'build' | 'deductions' | 'itr' | 'all3' | 'not3' | 'profit' | 'retire' | 'commute' | 'pensionBy'
    | 'ticks' | 'unticked' | 'interestPaid' | 'upkeep';
  /** A salary's parts, a profit's parts, the running loan whose interest is added back, the old scheme's pension's parts. */
  salary?: SalaryParts; profit?: ProfitParts; loan?: number; pension?: PensionParts; rent?: RentParts;
  /** ELIG11: an income a year other than a profit, with its earlier years: each pick's figure and the pick counted. */
  years?: { options: BasisFigures; year: number; basis?: Basis };
  /** An income from the last ITR other than a profit (ELIG6c): its share of the ITR's tax. */
  itr?: ItrShare;
  /** A commuted pension restored after its years (ELIG6): from this month the line counts this much a month instead. */
  restored?: { from: number; counted: number };
  /** ELIG22 (D-UX-449): the Simple way's working of the line. */
  simple?: SimpleParts;
  /** ELIG23 point 4: the ticks the borrower gave (verifiable, continuous), for the paper's note; they change no figure. */
  vouched?: Vouch[];
}

/** ELIG22 (Rahul, D-UX-449 points 1, 3 and 5): an income as the Simple way counts it, a year. `figures`: the latest year's
 * and, when averaged, the year before's, before tax; `depreciation`: a profit's, added back, bearing no tax; `shares`:
 * each year's share of that year's income tax (the tax × the line's part ÷ the year's taxed incomes, `totals`). */
export interface SimpleParts { basis: 'latest' | 'avg2' | 'avg3'; figures: number[]; depreciation?: number; shares: number[]; totals: number[];
  /** ELIG23 point 6: a salary's part of the applicant's other deductions that year (`ItrYear.other`, blank nil), a year. */
  deductions?: number;
  /** ELIG-BOOST: an earlier year borne at the latest year's tax rate (its own not typed); the share of the year counted (%). */
  heldTax?: boolean; pct?: number;
  /** The year counted before tax (the figure, or the two or three years' average, plus depreciation), its tax and after
   * tax (less a salary's other deductions). */
  gross: number; tax: number; year: number }

/** The old scheme's pension as counted (ELIG6, D-POL-37): half of the basic pay + DA typed; a share commuted for a lump
 * sum (the commuted pension a month × 12 × the factor at the age next birthday), the rest paid till the commuted part is
 * restored; each taxed at an individual's slabs, a year, and counted after the tax. */
export interface PensionParts {
  /** How it was typed (Rahul, 03-12-2026): the pension a month, or the basic pay + DA a month (`pay`, the amount typed), the
   * pension its share. */
  by: 'pension' | 'pay'; pay: number; gross: number;
  /** The tax in % of the pension, as typed; blank: the slabs. `ratePct`: the tax in % of the pension paid, either way. */
  taxPct?: number; ratePct: number;
  /** The share commuted (%; 0 when none), the pension commuted a month, the lump sum, its factor and the age it is read at. */
  commutePct: number; commuted: number; lump: number; factor?: number; ageNext?: number;
  /** The pension paid a month while commuted (all of it when none is), the tax on it a year, and after tax a month. */
  paid: number; tax: number; net: number;
  /** Restored: the month it is (from the loan's start), the full pension's tax a year and after tax a month. */
  restored?: { from: number; tax: number; net: number };
}

/** Rent from a property let now, after its tax (ELIG6b): the rent a year less the municipal taxes is its annual value; the
 * tax on the applicant's total income today shared to the rent by its part (the annual value
 * less 30%) of that income. */
export interface RentParts {
  /** The rent a year, the municipal taxes a year, the annual value, and the rent's part of the income taxed. */
  year: number; taxes: number; value: number; taxable: number;
  /** EL-21: the maintenance paid on the property, a year. */
  upkeep: number;
  /** The tax on the rent a year. */
  tax: number;
  /** Shared: the applicant's total income today and the tax on it, a year. */
  total?: number; totalTax?: number;
}

/** A stretch of months with the same room: the income counted, what the applicants keep, the running EMIs, the room. */
export interface Stretch { from: number; to: number; income: number; keep: number; running: number; room: number; who: number[] }

/** A tier of a way: months `from` to `to` (of the loan), the instalment(s) in it, the stretch of income behind it. */
export interface Tier extends Stretch {
  months: number; first: number; last: number;
  /** Tiers: the tier's EMI (its room) over its months, worth this today at the rate (the loan is their sum, rounded down). */
  value?: number;
}

/** The loan wanted in tiers for an aim (UX-22.10): each tier's months (of the loan), EMI and room, and the interest. */
export interface WantedTiers { tiers: { from: number; to: number; emi: number; room: number }[]; interest: number; first: number;
  /** Its interest less one EMI's on the same loan (below 0: less). */
  vsEmi: number;
  /** ELIG15: the months whose EMI pays less than the month's interest, so the balance grows (a low first tier). */
  grows?: Grows }
/** ELIG15: the months, of the loan, whose EMI is below the month's interest, so the balance grows: the first, the last and
 * how many (the schedule's `grows`, after any holiday). Said wherever the plan is, never hidden. */
export interface Grows { from: number; to: number; months: number }
/** The months a schedule's balance grows after the holiday, as `Grows`; undefined when it never does. */
export function growsOf(months: number[], hold: number): Grows | undefined {
  const g = months.filter((k) => k > hold);
  return g.length ? { from: g[0], to: g[g.length - 1], months: g.length } : undefined;
}

/** A count of tiers (1 is one EMI) and what it carries: the loan, the interest over it, the first and last EMI. */
/** `more`: what a count of tiers carries over one EMI, when one EMI is a way here. */
export interface TierCount { count: number; largest: number; interest: number; first: number; last: number; instalments: number; more?: number }

export interface Way {
  id: WayId;
  largest: number;
  /** Months from the loan's start to its last instalment, the time to possession inside. */
  months: number;
  instalments: number;
  tiers: Tier[];
  first: number; last: number;
  schedule: Schedule;
  /** All interest over the loan (added interest included). */
  interest: number;
  /** What the room carries, before rounding down: the loan is this, rounded down to the thousand (and lowered if need be). */
  worth: number;
  /** One EMI: the least room over its months, the EMI before rounding. */
  room?: number;
  /** Interest added till possession: what the instalments are worth at possession (the loan today is less by that interest). */
  atPossession?: number;
  /** Interest paid till possession: the most whose interest fits each month's room then, when it holds the loan down. */
  paidCap?: number;
  /** Lowered below the thousand under `worth` so that every instalment, rounded up to the rupee, fits its month's room. */
  lowered: boolean;
  /** What the room alone carries, before the asset's limit (`worth` is the lower of it and the limit). */
  roomWorth: number;
  /** Held to the asset's limit: `carries` is the loan the income alone would carry. */
  capped?: boolean;
  carries?: number;
  /** A balloon's amount on top of the last EMI; interest only: the sum repaid at the end. */
  balloon?: number;
  lump?: number;
  /** Part repaid at retirement: the month of retirement (from the loan's start), the balance then, the share and the sum
   * repaid from the benefits, the EMI before and after, and whether the benefits given hold the loan down. */
  retire?: { month: number; balance: number; sharePct: number; prepaid: number; before: number; after: number; byBenefits: boolean;
    /** Of the sum repaid then: from the benefits (the share of the balance), and the commuted pension's lump sum (ELIG6). */
    fromBenefits: number; lump: number };
  /** Bullets in this way (ELIG7): each with its month, the EMI that month and the one after, and its worth at the loan's start
   * (in the loan); one with the last EMI has no EMI after it. A bullet after the way's last month is not in it. */
  bullets?: { k: number; month: number; amount: number; before: number; after?: number; value: number; atEnd: boolean }[];
  /** With bullets: the first month whose EMI is below its interest, the balance rising till a bullet repays it (said, never hidden). */
  rises?: number;
  /** ELIG15: with no bullets, the months whose EMI is below the month's interest (a low first tier or step). */
  grows?: Grows;
}

/** What the asset allows: its cost less the lender's margin, and for a bank's home loan RBI's ceiling, the lower holding. */
export interface Cap { cost: number; marginPct: number; byMargin: number; rbi?: { pct: number; amount: number }; amount: number; sets: 'margin' | 'rbi';
  /** The stamp duty and registration in `cost`, on a home small enough for RBI to count them. */
  charges?: number }

/** A no-cost EMI's real cost: the EMI, the loan its EMIs repay at the rate, the seller's discount (the interest), and on a
 * credit card the GST on each month's interest; with the fee, the rate a year it really costs. */
export interface NoCost {
  price: number; months: number; emi: number;
  loan?: number; discount?: number; interest?: number; card?: boolean; gstPct: number; gst?: number; fee?: number; cost?: number; ratePct?: number;
  rows?: { k: number; opening: number; interest: number; principal: number; paid: number; gst: number }[];
}

export interface Eligibility {
  lines: CountedLine[];
  /** The income counted, what is kept, the running EMIs and the room, in the first month an instalment falls. */
  counted?: number; keep?: number; running?: number; room?: number;
  /** Months before the first instalment: the months to possession when the instalments wait for it (a moratorium), else 0. */
  hold: number;
  /** The longest the loan may run, months: by the loan, by the tenure asked, and by the last exit. */
  horizon?: { months: number; byLoan: number; asked?: number; byExit?: number; sets: 'loan' | 'asked' | 'exit' | 'lease' };
  /** The longest tenure the loan could run, months, whatever is asked: by the loan and by the last exit. The tenure question
   * names it, and a blank tenure takes it, the pension loan's too (Rahul, 06-12-2026). */
  longest?: number;
  stretches: Stretch[];
  ways: Partial<Record<WayId, Way>>;
  /** The way the answer leads with: tiers when they add the share in the data (10%) or more, else one EMI. */
  main?: WayId;
  /** What tiers add to the one-EMI loan, when they add anything; and what they add to the interest over the loan (less
   * when negative), so a small gain is weighed against its cost (ELIG6, D-POL-37). */
  more?: number; morePct?: number; moreInterest?: number;
  /** Tiers that also step up when a running loan ends (EL-9, the option): what they add to the way they are weighed
   * against (the tiers by exit age, else one EMI), its share, the interest they add, the running EMIs that end inside them,
   * and whether they are recommended: only when they add `tiers.endsFromPct` (10%) or more, a large EMI freed. */
  ends?: { against: WayId; more: number; morePct: number; moreInterest: number; recommended: boolean; freed: { emi: number; month: number }[] };
  /** One EMI and tiers by exit age, by the count of tiers (EL-13): 1 is one EMI, then each count from 2 to four that
   * carries more than the count before it, with its loan and the interest over it. The tiered way is the count picked
   * (`repay`), else the most. */
  counts?: TierCount[];
  /** Each count of tiers (2 to 4) as its own way, for drawing each (ELIG8); the one picked is also `ways.tiered`. */
  byCount?: Partial<Record<number, Way>>;
  /** The borrower picked the way the answer leads with (`repay`), over the rule. */
  chosen?: boolean;
  wanted?: { amount: number; fits: boolean; emi: number; months: number; need: number; incomeNeeded: number; more: number; income: number; running: number; overCap?: boolean;
    /** With bullets (ELIG7): what the bullets in its months are worth at the loan's start; the EMI repays the rest. */
    bullets?: number;
    /** One EMI's interest on the loan wanted, over its months. */
    interest: number;
    /** The months it is repaid in (after any holiday to its last), merged where the income, the running EMIs and the room
     * stay the same: the check draws each against the EMI and reads the tightest (MEND1c, `eligCauseOf`). */
    stretches: Stretch[];
    /** The loan wanted in the tiered way's tiers (UX-22.10, the schedule's presets UX-20.13), when it fits them and no lump
     * sum is planned: `firstLow` the first tier as low as the loan allows, `leastInterest` repaid as early as the room
     * allows; each tier's EMI at most its room (the schedule's `tierAim`). */
    aims?: Partial<Record<TierAim, WantedTiers>>;
    /** The loan wanted repaid each other way shown (ELIG15b, EL-19 point 6): that very sum, its schedule from the way's own
     * rule, where the way carries it and no lump sum is planned; tiers held as the way's are, scaled to the sum. One EMI is
     * above; the tiered way's when it has no aims. */
    ways?: Partial<Record<WayId, Way>> };
  missing: Missing[];
  provisional: boolean;
  noRoom?: boolean;
  noTenure?: boolean;
  /** Every income given is one a lender never counts (cash). */
  nothingCounts?: boolean;
  /** No income to count (PROVE3): every income typed is nil or a loss, so nothing is missing and no loan is carried. */
  noIncome?: boolean;
  /** A pension loan (D-POL-55): the gross pension a month, the tax on it a month (at the rate typed, else the slabs), the
   * take-home (the borrower's own, else ours on the gross), and the exit age. */
  pension?: { gross: number; tax: number; taxPct?: number; ratePct: number; keep: number; own: boolean; exitAge?: number };
  /** The first month an instalment falls, as one bar: kept, running EMIs, the main way's instalment, and what is left. */
  split?: { keep: number; running: number; emi: number; left: number; income: number; keepBy: KeepBy };
  /** FOIR (EL-28 point 3): the EMIs that month, running and new, as a % of the income counted. */
  foir?: number;
  /** A business's mortgage or loan against property: sized by the DSCR, on its page. */
  dscr?: boolean;
  cap?: Cap;
  /** What holds the main way's loan: the income, or the asset (its margin, or RBI's ceiling). */
  limit?: 'income' | 'property';
  /** The loan the income alone carries, by the way that would lead without the asset's limit. */
  carries?: number;
  /** A way the loan allows that waits for its own fact. */
  needs: Partial<Record<WayId, WayFact>>;
  /** Stated assumptions taken (rule 14's exception): Rahul's 85% of the net rent; the year of the profit figures. */
  assumed: ('lrdShare' | 'profitYear' | 'retireShare' | 'lastPay' | 'pensionTax' | 'runningEnd' | 'pensionKeep' | 'rentNil' | 'noRetire'
    | 'runningShare' | 'runningBooks' | 'otherNil' | 'rateFill')[];
  /** ELIG23 point 11: the rate the loan is worked at, as typed or, left blank, the dated rate (`rateOf`). */
  rate?: RateUsed;
  /** ELIG23 point 5: future rent counted while the applicants have not said they own the home they live in: banks usually
   * want proof that they own a home already. */
  rentNeedsHome?: boolean;
  /** ELIG22 (the canvas): the room the income leaves for a new EMI in the first month an instalment falls, before the EMI
   * the applicants can afford holds it (`afford`); `room` is after it. */
  free?: number;
  /** The bullets as read (ELIG7), those that count in no way with their reason. */
  bullets?: BulletAt[];
  /** Each applicant's age today (from the date of birth when given). */
  ages?: (number | undefined)[];
  /** The running loans by their terms, and the year of the profit figures whose interest is added back. */
  loans?: LoanView[];
  profitYear?: number;
  /** Lease rental discounting: the net rent a month and the share the EMI may take. */
  lease?: { net: number; sharePct: number; assumed: boolean };
  noCost?: NoCost;
}

/** A month's figure from an amount in its period (future rent: 4% a year of the value). */
export const monthly = (amount: number, period: IncomeRule['period']) =>
  period === 'year' ? amount / 12 : period === 'value' ? (amount * FUTURE_RENT.yieldPct) / 100 / 12 : amount;

/** ELIG22 (the canvas, D-UX-449): each figure typed a month or a year (`per`) read in its income's own period, so the rest
 * of the engine reads one period. Idempotent: a line in its own period, or already read, is left as it is. */
export function typedPeriods(i: EligInput): EligInput {
  if (!i.applicants?.some((a) => a.itrPer === 'month' || a.otherPer === 'month' || a.incomes.some((l) => l.per))) return i;
  // ELIG23 point 2: the ITR rows typed a month (the tax, the other deductions, the total) read as twelve times a year.
  const itrYear = (y: ItrYear | undefined, m: boolean, om: boolean): ItrYear | undefined => (y ? { ...y, ...(m && ok(y.tax) ? { tax: y.tax * 12 } : {}), ...(om && ok(y.other) ? { other: y.other * 12 } : {}), ...(m && ok(y.total) ? { total: y.total * 12 } : {}) } : y);
  const itrs = (a: Applicant): Partial<Applicant> => {
    const m = a.itrPer === 'month', om = (a.otherPer ?? a.itrPer) === 'month';
    if (!m && !om) return {};
    return { itrPer: undefined, otherPer: undefined, itr: itrYear(a.itr, m, om), itrPrior: itrYear(a.itrPrior, m, om), itrPrior2: itrYear(a.itrPrior2, m, om) };
  };
  return { ...i, applicants: i.applicants.map((a) => ({ ...a, ...itrs(a), incomes: a.incomes.map((l): IncomeLine => {
    if (!l.per) return l;
    const { per, ...rest } = l, own = incomeRule(l.kind).period;
    if (own === 'value' || own === per) return rest;
    const c = (n?: number) => (ok(n) ? (per === 'month' ? n * 12 : n / 12) : n);
    const yr = (q?: PriorYear) => (q ? { ...q, ...(ok(q.amount) ? { amount: c(q.amount) } : {}), ...(ok(q.profit) ? { profit: c(q.profit) } : {}), ...(ok(q.depreciation) ? { depreciation: c(q.depreciation) } : {}) } : q);
    return { ...rest, ...(ok(l.amount) ? { amount: c(l.amount) } : {}), ...(ok(l.depreciation) ? { depreciation: c(l.depreciation) } : {}),
      ...(l.prior ? { prior: yr(l.prior) } : {}), ...(l.prior2 ? { prior2: yr(l.prior2) } : {}) };
  }) })) };
}

/** ELIG22 (Rahul, D-UX-449): the Simple way's rules (`eligibility.json` `simple`). */
export const SIMPLE = DATA.simple as typeof DATA.simple & { latestOnly: IncomeKind[]; taxLatest: IncomeKind[] };
/** The incomes the Simple way counts by its own rule: every income counted in full, and rent. */
export const simpleCounts = (k: IncomeKind) => { const c = incomeRule(k).counts; return (c === 'full' || c === 'rent') && k !== 'addback'; };
/** A line's figure a year as typed for year y (0 the latest, 1 and 2 the years before): a profit's profit, another's amount. */
export const simpleFigure = (l: IncomeLine, y: 0 | 1 | 2): number | undefined => yearFigure(l, y);
/** ELIG22 (the canvas's sheet): a line's figure a year for year y (0 the latest, 1 and 2 the years before), as typed, a
 * month's figure twelve times; read after `typedPeriods`. Undefined while not typed. */
export function yearFigure(l: IncomeLine, y: 0 | 1 | 2): number | undefined {
  const p = y === 1 ? l.prior : l.prior2, n = y === 0 ? l.amount : PROFIT.kinds.includes(l.kind) ? p?.profit : p?.amount;
  return ok(n) ? (incomeRule(l.kind).period === 'month' ? n * 12 : n) : undefined;
}
/** The canvas's sheet: an applicant's incomes a year, each year's total of the figures typed (a gift and cash never
 * counted, so not added), and whether any figure of that year is typed. Read after `typedPeriods`. */
export function yearTotals(a: Applicant): (number | undefined)[] {
  return ([0, 1, 2] as const).map((y) => { const ns = a.incomes.filter((l) => l.kind !== 'cash' && incomeRule(l.kind).period !== 'value').map((l) => yearFigure(l, y)).filter(ok);
    return ns.length ? ns.reduce((t, n) => t + n, 0) : undefined; });
}
/** A profit's depreciation a year for year y, as typed; undefined when not (none is added). */
export function simpleDepreciation(l: IncomeLine, y: 0 | 1 | 2): number | undefined {
  if (!PROFIT.kinds.includes(l.kind) || PRESUMPTIVE.includes(l.kind)) return undefined;
  const n = y === 0 ? l.depreciation : y === 1 ? l.prior?.depreciation : l.prior2?.depreciation;
  return ok(n) && n >= 0 ? n : undefined;
}
/** A line's part of year y's taxed income (D-UX-449 point 3): its figure, above nil; HUF income, exempt profit and farm
 * income none (`itr.untaxed`), nor depreciation. */
export const simplePart = (l: IncomeLine, y: 0 | 1 | 2) =>
  ok(l.amount) && l.amount > 0 && simpleCounts(l.kind) && !ITR.untaxed.includes(l.kind) ? Math.max(0, simpleFigure(l, y) ?? 0) : 0;
/** An applicant's taxed incomes, a year, the latest and the two years before: the tax of each year is spread over them.
 * ELIG23 point 5: a salary's and rent's earlier years count here too, though their latest year is what counts. */
export const simpleTotals = (a: Applicant): number[] => ([0, 1, 2] as const).map((y) => a.incomes.reduce((t, l) => t + simplePart(l, y), 0));
/** The share of a salary's variable pay or annual bonus a lender counts (ELIG-BOOST, `salary.variablePct`, `bonusPct`); any
 * other income's, all of it. */
export const paidPct = (k: IncomeKind) => (k === 'variable' ? SALARY.variablePct : k === 'bonus' ? SALARY.bonusPct : 100);
/** The years the Simple way averages for a line (ELIG23 point 5): a salary and rent the latest; any other income, a bonus
 * among them (ELIG-BOOST), each year typed of the three, the year before first (the third only with it). */
export function simpleYears(l: IncomeLine): (0 | 1 | 2)[] {
  if (SIMPLE.latestOnly.includes(l.kind) || simpleFigure(l, 1) === undefined) return [0];
  return simpleFigure(l, 2) === undefined ? [0, 1] : [0, 1, 2];
}
/** The Simple way's working of one line (D-UX-449): salary and rent from the latest year, any other income the average of
 * the years typed (two or three, ELIG23 point 5); each year less its share of that year's income tax; a salary less its
 * part of the other deductions (ELIG23 point 6; blank, nil: `defaults.json` `otherNil`). Undefined while a year's tax the
 * line bears is not typed. */
export function simpleParts(a: Applicant, l: IncomeLine, totals = simpleTotals(a)): SimpleParts | undefined {
  const ys = simpleYears(l);
  const shares: number[] = [];
  let heldTax = false;
  for (const y of ys) {
    const part = simplePart(l, y);
    if (part <= 0) { shares.push(0); continue; }
    // ELIG-BOOST: an earlier year's tax left blank never blocks a bonus: that year bears the latest year's rate of tax
    // (`defaults.json` `bonusTax`).
    const own = (y === 0 ? a.itr : y === 1 ? a.itrPrior : a.itrPrior2)?.tax, held = !(ok(own) && own >= 0) && SIMPLE.taxLatest.includes(l.kind);
    const t = held ? a.itr?.tax : own, whole = held ? totals[0] : totals[y];
    if (!(ok(t) && t >= 0)) return undefined;
    if (held) heldTax = true;
    shares.push(whole > 0 ? (t * part) / whole : 0);
  }
  const figures = ys.map((y) => simpleFigure(l, y) ?? 0);
  // Depreciation: the latest year's alone while no earlier year's is typed; else each year's averaged (a blank one nil).
  const avg = (xs: number[]) => xs.reduce((x, y) => x + y, 0) / xs.length;
  const ds = ys.map((y) => simpleDepreciation(l, y)), later = ds.slice(1).some((d) => d !== undefined);
  const dep = !later ? ds[0] : avg(ds.map((d) => d ?? 0));
  const gross = avg(figures) + (dep ?? 0), tax = avg(shares);
  const ded = l.kind === 'salary' ? salaryOtherYear(a, l, true) : undefined;
  return { basis: ys.length === 3 ? 'avg3' : ys.length === 2 ? 'avg2' : 'latest', figures, ...(dep !== undefined ? { depreciation: dep } : {}), shares, totals: ys.map((y) => totals[y]),
    ...(heldTax ? { heldTax } : {}), ...(paidPct(l.kind) !== 100 ? { pct: paidPct(l.kind) } : {}),
    ...(ded !== undefined ? { deductions: ded } : {}), gross, tax, year: gross - tax - (ded ?? 0) };
}

/** What the applicants keep a month out of the income counted: 40% up to ₹15 lakh a year, ₹50,000 a month above. */
export function keepOf(income: number): number {
  return income <= TAKE_HOME.upToYear / 12 ? (income * TAKE_HOME.pct) / 100 : TAKE_HOME.aboveMonth;
}

/** The least income counted a month that leaves `need` for EMIs after what is kept (keepOf inverted). */
export function incomeFor(need: number, own?: number): number {
  if (need <= 0) return 0;
  if (own !== undefined) return need + own;
  const edge = TAKE_HOME.upToYear / 12, atEdge = edge - keepOf(edge);
  return need <= atEdge ? need / (1 - TAKE_HOME.pct / 100) : need + TAKE_HOME.aboveMonth;
}

/** The least income that leaves `need` with the FOIR moved (`foirShift`), found by halving on the room itself; a pension
 * loan's is the gross pension, taxed first. */
function incomeShifted(i: EligInput, need: number): number {
  if (need <= 0) return 0;
  const keep = keepFor(i), typed = pensionsOf(i).map(taxPctOf).find((x) => x !== undefined), s = i.foirShift as number;
  const room = (g: number) => {
    if (i.loan !== 'pension') return g - keep(g);
    const net = g - pensionTaxAt(g, typed) / 12, k = ownKeep(i) ?? keepOf(g);
    return net - Math.min(net, Math.max(0, k - (net * s) / 100));
  };
  let hi = Math.max(1, need) * 4;
  while (room(hi) < need && hi < 1e15) hi *= 2;
  return least(0, hi, (g) => room(g) >= need) ?? hi;
}

const ok = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);
/** A rent's municipal taxes or maintenance as typed; undefined when blank, taken as nil (defaults.json rentNil, EL-28 point 4). */
const nilBlank = (n: number | undefined) => (ok(n) && n >= 0 ? n : undefined);
/** ELIG23 point 6: the Simple way, a salary counted with the applicant's other deductions left blank, so taken as nil
 * (`defaults.json` `otherNil`). */
export const otherNilIn = (i: EligInput) => Boolean(i.simple) && i.applicants.some((a) => !(ok(a.itr?.other) && (a.itr?.other as number) >= 0) && a.incomes.some((l) => l.kind === 'salary' && ok(l.amount) && l.amount > 0));
/** A rent counted with its taxes or maintenance left blank, so taken as nil (EL-28 point 4). */
export const rentNilIn = (i: EligInput) => i.applicants.some((a) => a.incomes.some((l) => incomeRule(l.kind).counts === 'rent' && ok(l.amount) && l.amount > 0 && (nilBlank(l.taxes) === undefined || nilBlank(l.upkeep) === undefined)));

/** Months to possession or to the building's finish: a home loan whose purpose builds (the purpose not given: a build
 * typed); undefined while those months are not typed. */
export function holdOf(i: EligInput): number | undefined {
  if (!i.build || (i.loan && i.loan !== 'home') || (i.purpose && !purposeRule(i.purpose).build)) return 0;
  return i.build.months;
}
/** A moratorium may apply: a home loan whose purpose builds, or a build typed while the purpose is not given. */
export const buildsOn = (i: EligInput) => (!i.loan || i.loan === 'home') && (i.purpose ? Boolean(purposeRule(i.purpose).build) : Boolean(i.build));
/** Whether the instalments wait for possession (a moratorium), as the applicants said: undefined while a home being built
 * has not said; false where nothing is built. Never taken from the interest's answer (rule 14). */
export function moratoriumOf(i: EligInput): boolean | undefined { return buildsOn(i) ? i.build?.moratorium : false; }

/** The share of the net rent the EMI may take (lease rental discounting): as asked, else Rahul's 85%. */
export function leaseShare(i: EligInput): { pct: number; assumed: boolean } {
  const s = i.lease?.sharePct;
  return ok(s) && s > 0 && s <= 100 ? { pct: s, assumed: false } : { pct: LRD_SHARE.value, assumed: true };
}
/** What the applicants keep out of the income counted a month: the take-home share, or for lease rental discounting the
 * rent the EMI may not take. */
export function keepFor(i: EligInput): (income: number) => number {
  const rule = keepRule(i), s = i.foirShift;
  return ok(s) && s !== 0 ? (g: number) => Math.min(g, Math.max(0, rule(g) - (g * s) / 100)) : rule;
}
function keepRule(i: EligInput): (income: number) => number {
  if (i.loan === 'pension') {
    // D-POL-55: the take-home on the gross pension (or the borrower's own), whatever its tax; none once it stops counting.
    const k = pensionKeep(i).keep;
    return (g: number) => (g > 0 ? k : 0);
  }
  if (i.loan !== 'lrd') { const own = ownKeep(i); return own === undefined ? keepOf : (g: number) => (g > 0 ? own : 0); }
  const share = leaseShare(i).pct;
  return (g: number) => g * (1 - share / 100);
}

/** How the take-home that month was set (EL-28 points 2, 3): the lender's own typed, the share under the year's edge, the
 * most kept above it, the pension rule, or the lease's share of the rent. */
export type KeepBy = 'own' | 'pct' | 'most' | 'pension' | 'lease';
export function keepBy(i: EligInput, income: number): KeepBy {
  if (ok(i.foirShift) && i.foirShift !== 0) return 'own';
  if (i.loan === 'lrd') return 'lease';
  if (ownKeep(i) !== undefined) return 'own';
  if (i.loan === 'pension') return 'pension';
  return income <= TAKE_HOME.upToYear / 12 ? 'pct' : 'most';
}

/** The take-home the lender keeps a month, as the applicants typed it (EL-28 point 3); undefined: the rule. */
export const ownKeep = (i: EligInput): number | undefined => (ok(i.takeHome) && i.takeHome >= 0 ? i.takeHome : undefined);
/** A pension loan's pensions (D-POL-55, ELIG21): the first applicant's guaranteed pensions as typed, above nil; the ticks
 * gate none (ELIG23 point 4). */
export function pensionsOf(i: EligInput): IncomeLine[] {
  return (i.applicants[0]?.incomes ?? []).filter((x) => x.kind === 'pension' && ok(x.amount) && x.amount > 0);
}
/** A pension loan's pension a month (D-POL-55): the sum of the pensions that count; undefined while none. */
export function pensionGross(i: EligInput): number | undefined {
  const g = pensionsOf(i).reduce((t, l) => t + (l.amount as number), 0);
  return g > 0 ? g : undefined;
}
/** The tax a year on a pension loan's pensions (ELIG21): a rate typed on a pension taxes that pension; the pensions with
 * none are taxed together at the slabs, as one person's pension. */
export function pensionsTax(ls: IncomeLine[]): { tax: number; taxPct?: number; untyped: boolean } {
  const typed = ls.filter((l) => taxPctOf(l) !== undefined), rest = ls.filter((l) => taxPctOf(l) === undefined);
  const restMonth = rest.reduce((t, l) => t + (l.amount as number), 0);
  const tax = typed.reduce((t, l) => t + ((l.amount as number) * 12 * (taxPctOf(l) as number)) / 100, 0) + (restMonth > 0 ? pensionTax(restMonth) : 0);
  const rates = [...new Set(typed.map((l) => taxPctOf(l)))];
  return { tax, ...(!rest.length && rates.length === 1 ? { taxPct: rates[0] } : {}), untyped: rest.length > 0 };
}
/** A pension loan's take-home a month (D-POL-55): the borrower's own when typed, else ours on the gross pension (`keepOf`). */
export function pensionKeep(i: EligInput): { keep: number; own: boolean } {
  if (ok(i.takeHome) && i.takeHome >= 0) return { keep: i.takeHome, own: true };
  return { keep: keepOf(pensionGross(i) ?? 0), own: false };
}
/** The least gross pension a month that leaves `need` for EMIs on a pension loan: after its tax (the rate typed, else the
 * slabs) and the take-home. Found by halving: the room rises with the pension (the tax and ours take less than all of a rise). */
export function pensionFor(need: number, taxPct?: number, own?: number): number {
  if (need <= 0) return 0;
  const room = (g: number) => g - pensionTaxAt(g, taxPct) / 12 - (own ?? keepOf(g));
  let hi = Math.max(1, need) * 4;
  while (room(hi) < need) hi *= 2;
  return least(0, hi, (g) => room(g) >= need) ?? hi;
}

/** ELIG23 point 6: a salary's part of the applicant's other deductions from salary that year (NPS, EPF, PF, professional
 * tax: `ItrYear.other`, latest year), a year: the whole when one salary, else shared by the gross a month. Undefined while
 * not typed, unless `nil` (the Simple way: blank is nil, `defaults.json` `otherNil`). */
export function salaryOtherYear(a: Applicant | undefined, l: IncomeLine, nil = false): number | undefined {
  const o = a?.itr?.other, v = ok(o) && o >= 0 ? o : nil ? 0 : undefined;
  if (v === undefined || !a) return v;
  const all = a.incomes.reduce((t, x) => t + (x.kind === 'salary' && ok(x.amount) && x.amount > 0 ? x.amount : 0), 0);
  return all > 0 && ok(l.amount) && l.amount > 0 ? (v * l.amount) / all : 0;
}
/** A case saved before ELIG23: the salary's deductions a month typed on the line, the applicant's other deductions blank;
 * read the old way (EL-21: `taxIn`), never asked. */
export const oldDeductions = (a: Applicant | undefined, l: IncomeLine) =>
  l.kind === 'salary' && !(ok(a?.itr?.other) && (a?.itr?.other as number) >= 0) && ok(l.deductions) && l.deductions >= 0;
/** A salary after tax (EL-1): never with the deductions taken as nil; the variable pay and the bonus counted once their
 * answers are in, and said as missing until then. ELIG23 point 6: the deductions are the salary's part of the applicant's
 * other deductions (a twelfth a month), and the salary bears its share of the year's ITR tax. */
export function salaryParts(l: IncomeLine, need: (m: Missing) => void = () => {}, a?: Applicant): SalaryParts {
  const s: SalaryParts = { gross: l.amount ?? 0 };
  const other = oldDeductions(a, l) ? (l.deductions as number) * 12 : salaryOtherYear(a, l);
  if (other !== undefined) s.deductions = other / 12; else need('deductions');
  if (l.hasVariable === undefined || (l.hasVariable && !(ok(l.variable) && l.variable >= 0))) need('variable');
  else if (l.hasVariable) s.variable = ((l.variable as number) * SALARY.variablePct) / 100;
  const b = l.bonus ?? {};
  if (l.hasBonus === undefined || (l.hasBonus && (b.all3 === undefined || (b.all3 && !(ok(b.amount) && b.amount >= 0))))) need('bonus');
  else if (l.hasBonus && b.all3) s.bonus = (((b.amount as number) / 12) * SALARY.bonusPct) / 100;
  if (s.deductions === undefined) return s;
  const before = s.gross - s.deductions + (s.variable ?? 0) + (s.bonus ?? 0);
  if (!salaryTaxed(l, a)) { s.net = before; return s; }
  // EL-21, D-POL-63 (Rahul, 08-12-2026): deductions that hold no income tax: the salary bears its share of the year's ITR
  // tax by its part of the return's income; asked, never taken as nil.
  const t = a ? itrShareOf(a, itrPart(l, a))?.share : undefined;
  if (t === undefined) need('itr');
  else { s.tax = t; s.net = before - t / 12; }
  return s;
}

/** A profit after tax (EL-1): profit plus depreciation less tax, never with the tax taken as nil; with the years before,
 * the borrower's pick (ELIG11, Rahul 06-12-2026: "the borrower picks the latest year, a 2-year average or a 3-year
 * average"; it replaced the earlier rule, the average when the profit rose, the latest when it fell). */
export function profitParts(l: IncomeLine, need: (m: Missing) => void = () => {}, a?: Applicant): ProfitParts {
  const p: ProfitParts = { profit: l.amount ?? 0 };
  // Section 44AD (ELIG10): depreciation is deemed allowed in the income declared, so none is asked or added.
  if (PRESUMPTIVE.includes(l.kind)) p.depreciation = 0;
  else if (ok(l.depreciation) && l.depreciation >= 0) p.depreciation = l.depreciation; else need('depreciation');
  // ELIG6c (D-POL-40): the tax is the profit's share of the last ITR's, by its part of the gross total income.
  const s = a ? itrShareOf(a, Math.max(0, p.profit)) : undefined;
  if (s) p.tax = s.share; else need('itr');
  if (p.tax === undefined) return p;
  p.cash = p.profit + (p.depreciation ?? 0) - p.tax;
  p.year = p.cash;
  p.options = { latest: p.cash };
  // An earlier year (given once its profit is typed, ELIG17): its profit plus depreciation less its share of that year's
  // ITR tax, the applicant's (D-POL-63), by its part of that ITR's income; undefined while a figure is wanted.
  const yearCash = (q: PriorYear, n: 1 | 2): YearCash | undefined => {
    const t = (n === 1 ? a?.itrPrior : a?.itrPrior2) ?? {}, part = Math.max(0, q.profit as number);
    const tax = yearShare(t.tax, t.total, part, a ? Math.max(priorCounted(a, n), part) : part);
    const dep = PRESUMPTIVE.includes(l.kind) ? 0 : ok(q.depreciation) && q.depreciation >= 0 ? q.depreciation : undefined;
    if (tax === undefined || dep === undefined) return undefined;
    return { profit: q.profit as number, depreciation: dep, tax, cash: (q.profit as number) + dep - tax };
  };
  if (priorGiven(l)) {
    const y1 = yearCash(l.prior as PriorYear, 1);
    if (!y1) { need('prior'); return p; }
    p.prior = y1; p.rose = p.profit >= y1.profit;
    p.options.avg2 = (p.cash + y1.cash) / 2;
    if (prior2Given(l)) {
      const y2 = yearCash(l.prior2 as PriorYear, 2);
      if (!y2) need('prior');
      else { p.prior2 = y2; p.options.avg3 = (p.cash + y1.cash + y2.cash) / 3; }
    }
    const v = onBasis(p.options, l.basis);
    if (v === undefined) { if (l.basis !== 'avg3') need('basis'); else if (!prior2Given(l)) need('prior'); }
    else { p.year = v; p.basis = l.basis; }
  }
  return p;
}

/** A profit's earlier year is given once its profit is typed (ELIG17: no yes or no between the figures); the year before
 * that only with it. */
export const priorGiven = (l: IncomeLine) => ok(l.prior?.profit);
export const prior2Given = (l: IncomeLine) => priorGiven(l) && ok(l.prior2?.profit);
/** The applicant's profits of an earlier year that count (a profit in the latest year), each year's above nil: the least
 * that year's gross total income can be, so the parts never bear more than the whole tax (as `itrCounted`). */
export const priorCounted = (a: Applicant, n: 1 | 2) => a.incomes.reduce((s, l) => s + (PROFIT.kinds.includes(l.kind) && ok(l.amount) && l.amount > 0 && (n === 1 ? priorGiven(l) : prior2Given(l))
  ? Math.max(0, (n === 1 ? l.prior : l.prior2)?.profit as number) : 0), 0);
/** A salary that bears its share of the year's ITR tax: every salary (ELIG23 point 6), save one of a case saved before
 * whose deductions held the tax (EL-21, `taxIn` blank or yes). */
export const salaryTaxed = (l: IncomeLine, a?: Applicant) => l.kind === 'salary' && (!oldDeductions(a, l) || l.taxIn === false);
/** Such a salary a year, before its deductions: the gross, the variable pay counted and the bonus counted. */
const salaryYear = (l: IncomeLine) => ((l.amount ?? 0) + (l.hasVariable && ok(l.variable) && l.variable >= 0 ? (l.variable * SALARY.variablePct) / 100 : 0)) * 12
  + (l.hasBonus && l.bonus?.all3 && ok(l.bonus.amount) && l.bonus.amount >= 0 ? (l.bonus.amount * SALARY.bonusPct) / 100 : 0);
/** An income from the last ITR, its part of the gross total income a year (ELIG6c): a profit as typed, before tax; another
 * income a year; exempt and farm income none (no tax on them). */
export function itrPart(l: IncomeLine, a?: Applicant): number {
  // EL-21: a salary that bears the tax, by its gross a year with the variable pay and the bonus counted.
  if (l.kind === 'salary') return salaryTaxed(l, a) && ok(l.amount) && l.amount > 0 ? salaryYear(l) : 0;
  if (!ok(l.amount) || l.amount <= 0 || !fromItr(l.kind) || ITR.untaxed.includes(l.kind)) return 0;
  if (l.kind === 'interest') return netInterest(l) ?? 0;
  return PROFIT.kinds.includes(l.kind) ? l.amount : monthly(l.amount, incomeRule(l.kind).period) * 12;
}
/** The incomes an applicant's last ITR holds that count, by their parts (ELIG23 point 4: the ticks gate none). */
export const itrCounted = (a: Applicant) => a.incomes.reduce((s, l) => s + itrPart(l, a), 0);
/** A year's ITR tax shared to a part of its income: the tax × the part ÷ the gross total income (the larger of it and
 * `least`, so the parts never bear more than the whole tax); nil tax, nil share; undefined while the tax, or with a tax
 * the total, is not given. */
function yearShare(tax: number | undefined, total: number | undefined, part: number, least = part): number | undefined {
  if (part <= 0) return 0;
  if (!(ok(tax) && tax >= 0)) return undefined;
  if (tax === 0) return 0;
  if (!(ok(total) && total > 0)) return undefined;
  return (tax * part) / Math.max(total, least);
}
/** An income's share of the applicant's last ITR's tax (ELIG6c, D-POL-40); undefined while the ITR's tax or total is
 * wanted. */
export function itrShareOf(a: Applicant, part: number): ItrShare | undefined {
  const t = a.itr ?? {}, least = itrCounted(a);
  const share = yearShare(t.tax, t.total, part, Math.max(least, part));
  if (share === undefined) return undefined;
  return { part, tax: t.tax ?? 0, total: ok(t.total) && t.total > 0 ? Math.max(t.total, least) : least, share };
}

/** The applicant's age is known: a date of birth that reads (with today's date), or the age typed. */
const knowsAge = (a: Applicant, today?: string) => (a.dob ? monthOf(a.dob) !== undefined && monthOf(today) !== undefined : ok(a.age));
/** The applicant's business or profession, whose books may charge a running loan's interest. */
const booksOf = (a: Applicant) => a.profile === 'business' || a.profile === 'professional' || a.incomes.some((l) => PROFIT.kinds.includes(l.kind) && !PRESUMPTIVE.includes(l.kind));

/** The facts by date and by terms (ELIG2) turned into what the months need: a possession month into months; the letting
 * answer into future rent on the first applicant's card; the running loans into the EMIs taken off (the applicants' part)
 * and their ends, and each loan in a payer's books into last year's interest, added back to that payer's profit. */
export function prepare(i: EligInput, need: (m: Missing) => void = () => {}): { input: EligInput; loans?: LoanView[]; profitYear?: number; assumedYear?: boolean; noEnd?: boolean; allPaid?: boolean; booksBlank?: boolean } {
  if (i.loan === 'nce' || i.loan === 'lrd') return { input: i };
  const x: EligInput = { ...i, applicants: i.applicants.map((a) => ({ ...a, incomes: a.incomes.filter((l) => l.kind !== 'addback') })) };
  if (i.build?.ready !== undefined) {
    const m = monthsTo(i.today, i.build.ready);
    x.build = { ...i.build, months: m === undefined ? undefined : Math.max(0, m) };
  }
  if (i.letting !== undefined) {
    x.applicants = x.applicants.map((a) => ({ ...a, incomes: a.incomes.filter((l) => l.kind !== 'future') }));
    if (i.letting) {
      const value = ok(i.letValue) && i.letValue > 0 ? i.letValue : undefined, rent = ok(i.letRent) && i.letRent > 0 ? i.letRent : undefined;
      // ELIG23 point 5 (Rahul, 18-12-2026): future rent counts whether or not the applicants own the home they live in;
      // the result says when banks would want proof of a home owned (`rentNeedsHome`).
      if (value === undefined && rent === undefined) need('letValue');
      // The rent expected a month when given (EL-28 point 2), else 4% a year of the market value; 60% of it counts either way.
      else if (x.applicants[0]) x.applicants[0].incomes.push({ kind: 'future', amount: rent ?? value, ...(rent !== undefined ? { rentMonth: rent } : {}) });
    }
  }
  // ELIG23 point 7: each applicant's EMIs, answered by a loan of theirs or 0 typed; a loan typed counts while another
  // applicant's answer is still wanted.
  if (!runningAnswered(i)) need('running');
  const any = anyRunningOf(i);
  if (any === undefined) return { input: x };
  if (!any) return { input: { ...x, running: 0, ends: [] } };
  const loans = i.loans ?? [];
  if (!loans.length) need('loans');
  const fyEnd = ok(i.profitYear) ? i.profitYear : lastFyEnd(i.today);
  let assumedYear = false, booksBlank = false;
  const names = loanNames(loans), views = loans.map((l, k): LoanView => {
    // ELIG23 point 7: blank, the first applicant's; only its EMI is needed.
    const who: number | undefined = ok(l.who) && l.who >= 1 ? l.who : 1;
    const v: LoanView = { k, who, name: names[k] };
    // Its last EMI's month may be skipped (Rahul, 03-12-2026): the EMI then runs through the loan, a stated assumption; who
    // pays it, blank, the applicant alone (`defaults.json` `runningShare`).
    if (!(ok(l.emi) && l.emi > 0)) need('loans');
    if (!(ok(l.emi) && l.emi > 0)) return v;
    const share = shareOf(l);
    if ((ok(l.sharePct) || l.pays === 'part') && share === undefined) need('part');
    v.emi = l.emi; v.share = share ?? 1; v.counted = l.emi * v.share;
    // The months left typed (ELIG-BOOST) stand for the last EMI's month.
    if (l.ends) { v.monthsLeft = monthsTo(i.today, l.ends); if (v.monthsLeft === undefined) need('loans'); }
    else if (ok(l.left) && l.left >= 0) v.monthsLeft = Math.floor(l.left);
    // ELIG-BOOST: an EMI with a year or less left is not counted (`runningLoans.soonMonths`), nor its interest added back.
    if (v.monthsLeft !== undefined && v.monthsLeft > 0 && v.monthsLeft <= RUNNING.soonMonths) v.soon = true;
    else if (l.closed) v.closed = true;
    const payer = x.applicants[who - 1];
    // ELIG22: the Simple way adds no running loan's interest back to a profit (Professional asks it). ELIG23 point 7: left
    // blank, none is added back (less is counted).
    if (!payer || i.simple || v.soon || !booksOf(i.applicants[who - 1])) return v;
    // ELIG-BOOST: the interest typed from the profit and loss stands for every loan's, so none is worked beside it.
    if (plInterestOf(i.applicants[who - 1])) return v;
    v.inBooks = l.inBooks;
    // Blank: its interest is taken as not in the books, so none is added back (`defaults.json` `runningBooks`).
    if (l.inBooks === undefined && (v.monthsLeft === undefined || v.monthsLeft > 0)) booksBlank = true;
    if (!l.inBooks) return v;
    const li = lastYearInterest(l, i.today, fyEnd);
    if (!li || 'fault' in li) { need('terms'); if (li) v.fault = li.fault; return v; }
    v.interest = li;
    if (!ok(i.profitYear)) assumedYear = true;
    if (li.added > 0) payer.incomes.push({ kind: 'addback', amount: li.added, loan: k });
    return v;
  });
  // An EMI whose end is today's month or before has ended; one with no end typed runs through the loan (errs low).
  const due = views.filter((v) => ok(v.counted) && !v.soon && (v.monthsLeft === undefined || v.monthsLeft > 0));
  const live = due.filter((v) => !v.closed);
  // ELIG-BOOST: the interest on running loans typed from the profit and loss: the EMIs come off in full, so the interest
  // the profit already bore comes back, once, and never above a year of those EMIs (a cash credit's interest stays a cost).
  x.applicants.forEach((p, w) => {
    const typed = plInterestOf(i.applicants[w]);
    if (!typed) return;
    const year = 12 * due.filter((v) => v.who === w + 1).reduce((t, v) => t + (v.counted as number), 0);
    if (Math.min(typed, year) > 0) p.incomes.push({ kind: 'addback', amount: Math.min(typed, year) });
  });
  const allPaid = live.some((v) => !loans[v.k].pays && !ok(loans[v.k].sharePct));
  return {
    input: { ...x, running: live.reduce((s, v) => s + (v.counted as number), 0), ends: live.filter((v) => v.monthsLeft !== undefined).map((v) => ({ emi: v.counted, monthsLeft: v.monthsLeft })) },
    loans: views, profitYear: fyEnd, assumedYear,
    // A live EMI with its end skipped runs through the loan: said among the assumptions (`runningEnd`).
    noEnd: live.some((v) => v.monthsLeft === undefined),
    // A live EMI whose payer's share is blank: the applicant pays all of it (`runningShare`).
    allPaid,
    booksBlank,
  };
}

/** The interest on running loans an applicant's profit and loss holds, a year, as typed: only a profit struck after it (never
 * one under section 44AD) can hold any. Nil or blank: none. */
export const plInterestOf = (a?: Applicant): number | undefined =>
  (a && ok(a.plInterest) && a.plInterest > 0 && a.incomes.some((l) => PROFIT.kinds.includes(l.kind) && !PRESUMPTIVE.includes(l.kind)) ? a.plInterest : undefined);

/** The applicants whose EMIs are asked (ELIG23 point 7): a pension loan's one; joint, two or more; one alone, one. */
export const applicantCount = (i: EligInput) => (i.loan === 'pension' || i.joint === false ? 1 : i.joint ? Math.max(2, i.applicants.length) : Math.max(1, i.applicants.length));
/** An applicant's EMIs are answered (ELIG23 point 7): a running loan of theirs with its EMI (a loan's payer blank: the first
 * applicant), or 0 typed (`Applicant.noLoans`). */
export const emisAnswered = (i: EligInput, w: number) =>
  Boolean(i.applicants[w - 1]?.noLoans) || (i.loans ?? []).some((l) => (ok(l.who) && l.who >= 1 ? l.who : 1) === w && ok(l.emi) && l.emi > 0);
/** Every applicant has answered their EMIs, or a case saved before answered "any running loans?" for all (`anyRunning`), or
 * typed all the EMIs as one figure (`running`). */
export function runningAnswered(i: EligInput): boolean {
  if (i.anyRunning !== undefined || ok(i.running)) return true;
  for (let w = 1; w <= applicantCount(i); w++) if (!emisAnswered(i, w)) return false;
  return true;
}
/** Any running loans (ELIG23 point 7), worked from the applicants' answers: a loan with its EMI typed, yes; every applicant
 * 0, no; else a case saved before's one answer (`anyRunning`), else not yet known. */
export function anyRunningOf(i: EligInput): boolean | undefined {
  if ((i.loans ?? []).some((l) => ok(l.emi) && l.emi > 0)) return true;
  let none = true;
  for (let w = 1; w <= applicantCount(i); w++) if (!i.applicants[w - 1]?.noLoans) none = false;
  return none ? false : i.anyRunning;
}

/** ELIG23 point 11: the dated rates a blank rate takes (`eligibility.json` `rates`). */
export const RATES = { ...DATA.rates, home: { ...DATA.rates.home, repo: REPO.pct, pct: overRepo(DATA.rates.home.gap) } };
/** The rate the loan is worked at: as typed, or blank, the dated rate for its kind (a home loan's; any other loan, banks'
 * fresh loans' average), a stated assumption (`defaults.json` `rateFill`), unverified until the data says so. */
export interface RateUsed { pct: number; typed: boolean; why?: string; unverified?: boolean; date?: string }
export function rateOf(i: EligInput): RateUsed {
  if (ok(i.ratePct) && i.ratePct >= 0) return { pct: i.ratePct, typed: true };
  const r = i.loan === 'home' ? RATES.home : RATES.other;
  return { pct: r.pct, typed: false, why: r.why, unverified: r.sure !== 'verified' || RATES.sure !== 'verified', date: RATES.date };
}

/** Each income line counted, with the months it counts. */
export function countLines(i: EligInput, missing: Missing[] = []): CountedLine[] {
  const lines = countAll(i, missing), pct = i.incomePct;
  if (!ok(pct)) return lines;
  return lines.map((l) => ({ ...l, counted: (l.counted * pct) / 100, ...(l.restored ? { restored: { ...l.restored, counted: (l.restored.counted * pct) / 100 } } : {}) }));
}
/** An income that never stops with age: past the longest loan there is, in months. */
const NO_EXIT = 1200;
function countAll(i: EligInput, missing: Missing[]): CountedLine[] {
  if (i.loan === 'nce') return [];
  if (i.loan === 'lrd') {
    // The lease's rent less the municipal taxes, to the lease's end.
    const l = i.lease ?? {};
    if (!ok(l.rent) || l.rent <= 0) return [];
    const r = incomeRule('lease');
    const line: CountedLine = { who: 1, kind: 'lease', label: r.label, amount: l.rent, period: 'month', monthly: l.rent, counted: 0, why: r.why, from: 1 };
    if (!ok(l.taxes) || l.taxes < 0) line.out = 'taxes';
    else line.counted = Math.max(0, l.rent - l.taxes / 12);
    if (ok(l.monthsLeft) && l.monthsLeft > 0) line.to = Math.floor(l.monthsLeft);
    return [line];
  }
  if (i.loan === 'pension') {
    // D-POL-55: the guaranteed pension only, the first applicant's, less its tax (the rate typed, else the slabs), to the
    // exit age asked; no other income counts.
    // ELIG21: every pension the pensioner has counts, summed; ELIG23 point 4: ticked or not.
    const a = i.applicants[0];
    if (!a) return [];
    const ls = pensionsOf(i);
    if (!ls.length) return [];
    const m = ls.reduce((t, x) => t + (x.amount as number), 0), { tax, taxPct } = pensionsTax(ls);
    const line: CountedLine = { who: 1, kind: 'pension', label: 'Guaranteed pension', amount: m, period: 'month', monthly: m, counted: Math.max(0, m - tax / 12), why: PENSION_LOAN.income, from: 1,
      pension: { by: 'pension', pay: m, gross: m, ...(taxPct !== undefined ? { taxPct } : {}), ratePct: (tax / (m * 12)) * 100, commutePct: 0, commuted: 0, lump: 0, paid: m, tax, net: m - tax / 12 } };
    const to = !ok(a.exitAge) ? undefined : a.dob ? monthsToExit(a.dob, a.exitAge, i.today) : ok(a.age) ? Math.max(0, (a.exitAge - a.age) * 12) : undefined;
    if (ok(a.exitAge) && to !== undefined) { line.exitAge = a.exitAge; line.to = to; }
    return [line];
  }
  i = typedPeriods(i);
  const hold = holdOf(i);
  const out: CountedLine[] = [];
  i.applicants.forEach((a, w) => {
    const totals = i.simple ? simpleTotals(a) : undefined;
    for (const l of a.incomes) {
      if (!ok(l.amount) || l.amount <= 0 || l.kind === 'lease') continue;
      // With no retirement there is no pension after it.
      if (i.ageless && incomeRule(l.kind).counts === 'afterRetire') continue;
      const need = (x: Missing) => { if (!missing.includes(x)) missing.push(x); };
      // ELIG11: an income a year counts the borrower's pick of its years (the latest, or two or three years' average).
      // ELIG22 (D-UX-449): the Simple way counts each income as typed, by its own rule (`simpleParts`).
      const simple = Boolean(totals) && simpleCounts(l.kind);
      const yrs = !simple && yearsAsked(l.kind) ? yearsOf(l, need) : undefined;
      const e: IncomeLine = yrs ? { ...l, amount: yrs.year } : l;
      const r = incomeRule(l.kind), m = l.kind === 'future' && ok(l.rentMonth) ? l.rentMonth : monthly(e.amount as number, r.period);
      const line: CountedLine = { who: w + 1, kind: l.kind, label: r.label, amount: e.amount as number, period: l.kind === 'future' && ok(l.rentMonth) ? 'month' : r.period, line: a.incomes.indexOf(l), monthly: m, counted: 0, why: r.why, from: 1 };
      if (yrs && yrs.options.avg2 !== undefined) line.years = yrs;
      // ELIG23 point 4 (Rahul, 18-12-2026): the ticks are optional and gate nothing; those given are kept for the paper.
      const vouched = vouchedOf(l);
      if (vouched.length) line.vouched = vouched;
      if (simple) {
        const p = simpleParts(a, l, totals);
        if (!p) { line.out = 'itr'; need('itr'); }
        else { line.simple = p; line.counted = ((((Math.max(0, p.year) / 12) * paidPct(l.kind)) / 100) * COUNTED.verifiablePct) / 100; }
      } else if (l.kind === 'interest' && netInterest(e) === undefined) { line.out = 'interestPaid'; need('interestPaid'); }
      else if (l.kind === 'variable') line.counted = (((m * SALARY.variablePct) / 100) * COUNTED.verifiablePct) / 100;
      else if (l.kind === 'bonus') line.counted = (((m * SALARY.bonusPct) / 100) * COUNTED.verifiablePct) / 100;
      else if (l.kind === 'salary') {
        // A salary after tax: its deductions (the applicant's other deductions, ELIG23 point 6) asked, never taken as nil.
        const s = (line.salary = salaryParts(l, need, a));
        if (s.net === undefined) line.out = s.deductions === undefined ? 'deductions' : 'itr';
        else line.counted = (Math.max(0, s.net) * COUNTED.verifiablePct) / 100;
      } else if (PROFIT.kinds.includes(l.kind)) {
        const p = (line.profit = profitParts(l, need, a));
        if (p.year === undefined) line.out = 'itr';
        else line.counted = ((Math.max(0, p.year) / 12) * COUNTED.verifiablePct) / 100;
      } else if (l.kind === 'addback') {
        // Interest added back counts only beside a profit that counts, struck after the interest (never one under 44AD).
        if (out.some((o) => o.who === w + 1 && PROFIT.kinds.includes(o.kind) && !PRESUMPTIVE.includes(o.kind) && o.counted > 0)) line.counted = (m * COUNTED.verifiablePct) / 100;
        else line.out = 'profit';
        line.loan = l.loan;
      } else if (r.counts === 'afterRetire') {
        // The old scheme's pension: its share of the last basic pay + DA (today's, a stated assumption), from the month after
        // the applicant retires; that month needs the retirement age.
        // ELIG6: whether part is commuted is asked, never taken as none; the pension is counted after its tax.
        // Rahul, 03-12-2026: the pension a month or the last basic pay + DA, as the applicant knows it; its tax rate if known.
        const R = retireMonth(a, i.today), c = commuteOf(l);
        if (R === undefined) { line.out = 'retire'; need('retire'); }
        else if (!l.pensionBy) { line.out = 'pensionBy'; need('pensionBy'); line.from = R + 1; }
        else if (c === undefined) { line.out = 'commute'; need('commute'); line.from = R + 1; }
        else {
          const p = (line.pension = pensionParts(m, c, a.retireAge as number, R, l.pensionBy, taxPctOf(l)));
          line.counted = (p.net * COUNTED.verifiablePct) / 100; line.from = R + 1;
          if (p.restored) line.restored = { from: p.restored.from, counted: (p.restored.net * COUNTED.verifiablePct) / 100 };
        }
      } else if (r.counts === 'full' && fromItr(l.kind)) {
        // From the last ITR: less its share of that ITR's tax.
        // ELIG11: an average bears the latest ITR's tax by its part of that ITR's income, a stated assumption.
        const s = itrShareOf(a, itrPart(e, a)), net = l.kind === 'interest' ? (netInterest(e) as number) / 12 : m;
        if (!s) { line.out = 'itr'; need('itr'); }
        else { line.itr = s; line.counted = (Math.max(0, net - s.share / 12) * COUNTED.verifiablePct) / 100; }
      } else if (r.counts === 'full') line.counted = (m * COUNTED.verifiablePct) / 100;
      else if (r.counts === 'none') { line.counted = (m * COUNTED.cashPct) / 100; line.out = 'cash'; }
      else if (r.counts === 'rent') {
        // EL-21: "rent incurs municipal taxes, maintainence expenses"; EL-28 point 4 (Rahul, 08-12-2026): "If municipal taxes
        // and maintenance is not entered, assume zero and inform the user right below where we ask it" (defaults.json rentNil).
        const tx = nilBlank(l.taxes), up = nilBlank(l.upkeep);
        const t = (line.rent = rentParts(a, l)); line.counted = Math.max(0, m - (tx ?? 0) / 12 - (up ?? 0) / 12 - t.tax / 12);
      } else {
        // Future rent, from possession; ELIG23 point 5: whether or not the applicants own the home they live in.
        if (!ok(hold)) { line.out = 'build'; }
        else { line.counted = (m * FUTURE_RENT.countedPct) / 100; line.from = hold + 1; }
      }
      // To the applicant's exit: the retirement age entered for a salary, its variable pay and bonus; for any other stream
      // the age it lasts to (ELIG10), at most 75, and 75 when blank; from a date of birth, through the month the applicant
      // turns that age (DATA.dates).
      const exitAge = exitOf(a, l);
      const to = !ok(exitAge) ? undefined : a.dob ? monthsToExit(a.dob, exitAge, i.today) : ok(a.age) ? Math.max(0, (exitAge - a.age) * 12) : undefined;
      if (i.ageless) line.to = NO_EXIT;
      else if (ok(exitAge) && to !== undefined) { line.exitAge = exitAge; line.to = to; }
      out.push(line);
    }
  });
  return out;
}

/** The age a stream lasts to (ELIG10, UX-20.17): the retirement age for a salary, its variable pay and bonus; else the age
 * given, at most the exit age (75), and the exit age when blank. */
export function exitOf(a: Applicant, l: IncomeLine): number | undefined {
  // ELIG22 (D-UX-449 point 4): no retirement age, so a salary counts to the exit age as any other income.
  if (incomeRule(l.kind).exit === 'retire') return a.noRetire && !ok(a.retireAge) ? EXIT.self.age : a.retireAge;
  // ELIG-BOOST: interest added back to a profit lasts only as long as the profit does.
  const own = l.kind === 'addback' ? a.incomes.filter((x) => PROFIT.kinds.includes(x.kind) && !PRESUMPTIVE.includes(x.kind) && ok(x.amount) && x.amount > 0) : [];
  if (own.length) return Math.max(...own.map((x) => exitOf(a, x)!));
  return ok(l.exitAge) && l.exitAge > 0 ? Math.min(l.exitAge, EXIT.self.age) : EXIT.self.age;
}
/** The month an applicant retires, from the loan's start: the last month the salary counts (through the month they turn
 * the retirement age); undefined while the age or the retirement age is not known. */
export function retireMonth(a: Applicant, today?: string): number | undefined {
  if (!ok(a.retireAge)) return undefined;
  return a.dob ? monthsToExit(a.dob, a.retireAge, today) : ok(a.age) ? Math.max(0, (a.retireAge - a.age) * 12) : undefined;
}
/** The share of the old scheme's pension commuted, in %: 0 when none; undefined while not answered or out of range (up to
 * the largest the rules allow). */
export function commuteOf(l: IncomeLine): number | undefined {
  if (l.commute === false) return 0;
  if (l.commute !== true) return undefined;
  return ok(l.commutePct) && l.commutePct > 0 && l.commutePct <= COMMUTATION.largestPct ? l.commutePct : undefined;
}
/** The commutation factor at an age next birthday (the rules' table); undefined outside it. */
export const commuteFactor = (ageNext: number): number | undefined => COMMUTATION.factors[String(ageNext)];
/** The tax a year on a pension a month: as salary, less the standard deduction, at an individual's slabs (taxOn). */
export const pensionTax = (monthly: number) => taxOn(Math.max(0, monthly * 12 - STANDARD_DEDUCTION.amount), INDIVIDUAL);

/** The tax on a pension in % of it, as typed (0 to under 100); undefined when blank or out of range. */
export function taxPctOf(l: IncomeLine): number | undefined {
  return ok(l.pensionTaxPct) && l.pensionTaxPct >= 0 && l.pensionTaxPct < 100 ? l.pensionTaxPct : undefined;
}
/** The tax a year on a pension a month: at the rate typed, or at the slabs (`pensionTax`). */
const pensionTaxAt = (monthly: number, taxPct?: number) => (taxPct !== undefined ? (monthly * 12 * taxPct) / 100 : pensionTax(monthly));
/** The pension a month a line gives (Rahul, 03-12-2026): as typed, or the share of the basic pay + DA; undefined while either
 * is blank. */
export function pensionOf(l: IncomeLine): number | undefined {
  if (!ok(l.amount) || l.amount <= 0 || !l.pensionBy) return undefined;
  return l.pensionBy === 'pension' ? l.amount : (l.amount * OLD_PENSION.sharePct) / 100;
}
/** The rate assumed on a pension when its tax is not typed, shown at the question (Rahul, 03-12-2026: "say right then and
 * there that we are assuming x rate"): the slabs' tax a year in % of the pension paid at first (after the share commuted,
 * once typed) and, when commuted, once restored. Undefined until the pension is known. */
export function assumedPensionTaxPct(l: IncomeLine): { pct: number; restored?: number } | undefined {
  const gross = pensionOf(l);
  if (gross === undefined) return undefined;
  const c = commuteOf(l) ?? 0, paid = gross - (gross * c) / 100;
  const rate = (m: number) => (m > 0 ? (pensionTax(m) / (m * 12)) * 100 : 0);
  return c > 0 ? { pct: rate(paid), restored: rate(gross) } : { pct: rate(paid) };
}

/** A guaranteed pension, its parts (ELIG6; Rahul, 03-12-2026): the pension a month as typed, or half of the basic pay + DA; a
 * share c commuted at retirement (the month after month R), read at the age next birthday then (the retirement age + 1),
 * restored after its years; each stretch taxed a year, at the rate typed or the slabs, and counted after the tax. */
export function pensionParts(amount: number, c: number, retireAge: number, R: number, by: 'pension' | 'pay' = 'pay', taxPct?: number): PensionParts {
  const gross = by === 'pension' ? amount : (amount * OLD_PENSION.sharePct) / 100, commuted = (gross * c) / 100, paid = gross - commuted, tax = pensionTaxAt(paid, taxPct);
  const p: PensionParts = { by, pay: amount, gross, ...(taxPct !== undefined ? { taxPct } : {}), ratePct: paid > 0 ? (tax / (paid * 12)) * 100 : 0, commutePct: c, commuted, lump: 0, paid, tax, net: paid - tax / 12 };
  if (c > 0) {
    const ageNext = retireAge + 1, factor = commuteFactor(ageNext);
    p.ageNext = ageNext;
    if (factor !== undefined) { p.factor = factor; p.lump = Math.round(commuted * 12 * factor); }
    const full = pensionTaxAt(gross, taxPct);
    p.restored = { from: R + 1 + COMMUTATION.restoreYears * 12, tax: full, net: gross - full / 12 };
  }
  return p;
}

/** An applicant's income taxed today, a year (ELIG6b, `rentTax`): salary and a pension, with a director's salary, less the
 * standard deduction once; a profit as typed, before tax; rent let now at its annual value less 30% (once its municipal
 * taxes are given); interest, a partner's share, remuneration and interest on capital, commission and other income in full.
 * None: exempt and farm income, cash, future rent and the old scheme's pension (not paid yet). */
export function taxableToday(a: Applicant): number {
  let pay = 0, rest = 0;
  for (const l of a.incomes) {
    // Interest added back is in the profit already, before tax: never income again.
    if (!ok(l.amount) || l.amount <= 0 || l.kind === 'addback') continue;
    const r = incomeRule(l.kind), y = monthly(l.amount, r.period) * 12;
    if (l.kind === 'salary') pay += y + (l.hasVariable && ok(l.variable) && l.variable > 0 ? l.variable * 12 : 0) + (l.hasBonus && ok(l.bonus?.amount) && (l.bonus!.amount as number) > 0 ? (l.bonus!.amount as number) : 0);
    else if (l.kind === 'pension' || l.kind === 'director' || l.kind === 'variable' || l.kind === 'bonus') pay += y;
    else if (l.kind === 'interest') rest += netInterest(l) ?? 0;
    else if (PROFIT.kinds.includes(l.kind)) rest += l.amount;
    else if (r.counts === 'rent') rest += rentTaxable(y, nilBlank(l.taxes) ?? 0);
    else if (r.counts === 'full' && l.kind !== 'exempt' && l.kind !== 'farm') rest += y;
  }
  return Math.max(0, pay - STANDARD_DEDUCTION.amount) + rest;
}
/** Rent's part of the income taxed, a year: the annual value (the rent less the municipal taxes) less 30%. */
const rentTaxable = (year: number, taxes: number) => (Math.max(0, year - taxes) * (100 - RENT_TAX.houseDeductionPct)) / 100;
/** Rent from a property let now, after its tax (ELIG6b): its parts, once the municipal taxes are given. */
export function rentParts(a: Applicant, l: IncomeLine): RentParts {
  const year = monthly(l.amount ?? 0, incomeRule(l.kind).period) * 12, taxes = l.taxes ?? 0;
  const p: RentParts = { year, taxes, upkeep: l.upkeep ?? 0, value: Math.max(0, year - taxes), taxable: rentTaxable(year, taxes), tax: 0 };
  p.total = taxableToday(a); p.totalTax = taxOn(p.total, RENT_TAXPAYER);
  p.tax = p.total > 0 ? (p.totalTax * p.taxable) / p.total : 0;
  return p;
}
const RENT_TAXPAYER = borrowerOf(RENT_TAX.borrower) as Borrower;

/** The share repaid at retirement, and whether it is Rahul's 50% (not given). */
export function retireShare(i: EligInput): { pct: number; assumed: boolean } {
  return ok(i.retirePct) && i.retirePct > 0 && i.retirePct < 100 ? { pct: i.retirePct, assumed: false } : { pct: RETIRE_SHARE.value, assumed: true };
}

/** What the asset costs, the margin taken on: the purpose's cost (a plot and its building: both), the property's value,
 * or the price; undefined while not typed or for a loan against no asset. */
export function assetCost(i: EligInput): number | undefined {
  const rule = i.loan ? loanRule(i.loan) : undefined;
  if (!rule?.cost) return undefined;
  const a = i.asset ?? {};
  const value = ok(a.value) && a.value > 0 ? a.value : undefined;
  if (rule.cost === 'purpose') {
    if (!i.purpose) return undefined;
    if (purposeRule(i.purpose).cost === 'plot-build') return value !== undefined && ok(a.plot) && a.plot > 0 ? a.plot + value : undefined;
  }
  return value;
}

/** RBI's ceiling on a bank's home loan against its cost (RBI/2016-17/317): the largest loan within its band's share. */
export function rbiCeiling(cost: number): { pct: number; amount: number } {
  let best = 0, pct = 0, lo = 0;
  for (const b of RBI_LTV.bands) {
    const hi = b.upTo ?? Infinity, x = Math.min((cost * b.pct) / 100, hi);
    if (x > lo && x > best) { best = x; pct = b.pct; }
    lo = hi;
  }
  return { pct, amount: Math.floor(best / ROUND_TO + 1e-9) * ROUND_TO };
}

/** DESK-ELIG: a loan that buys or builds something, so its price is to be funded: a home (never one taken over from another
 * lender), a vehicle or goods. A loan against a property already owned funds no price. */
export const buysOn = (i: Pick<EligInput, 'loan' | 'purpose'>): boolean => (i.loan === 'home' ? !!i.purpose && i.purpose !== 'takeover' : i.loan === 'vehicle' || i.loan === 'consumer');
/** RBI lets a home of ₹10 lakh or less count its stamp duty, registration and other charges in its cost: those charges, when typed. */
export function chargesIn(i: EligInput): number {
  const price = assetCost(i);
  return price !== undefined && price <= RBI_LTV.chargesUpTo && i.loan === 'home' && !!i.purpose && purposeRule(i.purpose).ltv !== false && buysOn(i) && ok(i.charges) && i.charges > 0 ? i.charges : 0;
}

/** The most the asset allows: its cost less the lender's margin, and for a home loan within RBI's ceiling. */
export function capOf(i: EligInput): Cap | undefined {
  const price = assetCost(i), m = i.asset?.marginPct;
  if (price === undefined || !ok(m) || m < 0 || m >= 100) return undefined;
  const extra = chargesIn(i), cost = price + extra;
  const byMargin = Math.floor((cost * (100 - m)) / 100 / ROUND_TO + 1e-9) * ROUND_TO;
  const c: Cap = { cost, marginPct: m, byMargin, amount: byMargin, sets: 'margin', ...(extra ? { charges: extra } : {}) };
  if (i.loan === 'home' && i.purpose && purposeRule(i.purpose).ltv !== false) {
    c.rbi = rbiCeiling(cost);
    if (c.rbi.amount < byMargin) { c.amount = c.rbi.amount; c.sets = 'rbi'; }
  }
  return c;
}

/** A way's own facts, each within its range or left out: the rise, the fall, the balloon's share, the sum at the end. */
export type Facts = Partial<Record<WayFact, number>>;
export function factsOf(i: EligInput): Facts {
  const f: Facts = {};
  if (ok(i.stepPct) && i.stepPct > 0 && i.stepPct <= 50) f.stepPct = i.stepPct;
  if (ok(i.downPct) && i.downPct > 0 && i.downPct <= 50) f.downPct = i.downPct;
  if (ok(i.balloonPct) && i.balloonPct > 0 && i.balloonPct < 100) f.balloonPct = i.balloonPct;
  if (ok(i.lump) && i.lump > 0) f.lump = i.lump;
  return f;
}
/** The ways a loan allows (before the loan is chosen: ELIG1's four). */
export const waysFor = (loan?: LoanKind): WayId[] => (loan ? loanRule(loan).ways : ['emi', 'tiered', 'principal', 'step']);

/** The plan: income lines, running EMIs by month, the stretches of equal room up to the horizon. */
interface Layout { lines: CountedLine[]; hold: number; H: number; running: number; roomAt: (t: number, grow?: number) => number; at: (t: number) => Stretch;
  /** The months a running EMI is first gone (its last month + 1): the only months besides an exit a tier at a running
   * loan's end may start (EL-28 point 14: with no running loan, no such tiers). */
  freed: Set<number> }

function layout(i: EligInput, lines: CountedLine[], H: number, hold: number): Layout {
  const lrd = i.loan === 'lrd', keep = keepFor(i);
  const running = lrd ? 0 : i.running ?? 0;
  // ELIG22 (the canvas): no instalment above the EMI the applicants can afford.
  const most = affordOf(i);
  const ends = lrd ? [] : (i.ends ?? []).filter((e) => ok(e.emi) && e.emi > 0 && ok(e.monthsLeft) && e.monthsLeft >= 0);
  // A line whose applicant's age is not yet typed counts with no end: no way is worked until every end is known.
  const live = lines.filter((l) => l.counted > 0);
  const runAt = (t: number) => running - ends.filter((e) => (e.monthsLeft as number) < t).reduce((s, e) => s + (e.emi as number), 0);
  const at = (t: number): Stretch => {
    const on = live.filter((l) => l.from <= t && t <= (l.to ?? Infinity));
    const income = on.reduce((s, l) => s + (l.restored && t >= l.restored.from ? l.restored.counted : l.counted), 0), k = keep(income), run = runAt(t);
    return { from: t, to: t, income, keep: k, running: run, room: Math.min(income - k - run, most), who: [...new Set(on.map((l) => l.who))] };
  };
  // `grow`: the income × grow (the step-up way's income a year on); the running EMIs stay as they are.
  const roomAt = (t: number, grow = 1) => {
    const s = at(t), g = s.income * grow;
    return Math.min(g - keep(g) - s.running, most);
  };
  return { lines, hold, H, running, roomAt, at, freed: new Set(ends.map((e) => (e.monthsLeft as number) + 1)) };
}

/** The EMI the applicants can afford a month (ELIG22), when typed above nil; else no bound. */
export const affordOf = (i: EligInput) => (ok(i.afford) && i.afford > 0 ? i.afford : Infinity);

/** Months of equal room, merged, from month 1 to H. */
function stretchesOf(L: Layout): Stretch[] {
  const out: Stretch[] = [];
  for (let t = 1; t <= L.H; t++) {
    const s = L.at(t), last = out[out.length - 1];
    if (last && Math.abs(last.room - s.room) < 1e-9 && Math.abs(last.income - s.income) < 1e-9 && last.who.join() === s.who.join()) last.to = t;
    else out.push(s);
  }
  return out;
}

/** The loan each way carries before rounding, with its tenure (months from the start) and, for tiers, the cuts. */
interface Raw { L: number; T: number; free: number; low?: number; cuts?: { from: number; to: number; emi: number }[]; R?: number; low2?: number; byBenefits?: boolean;
  /** The bullets' worth in the loan (× the holiday's factor), when there are any. */
  pvb?: number }
/** The bullets in months (from the loan's start), each with its place in `bullets`, and the sum repaid with the last EMI. */
interface Bullets { mids: { k: number; m: number; B: number }[]; end: number; ends: { k: number; B: number }[] }
/** Part repaid at retirement: the month of retirement and the share (0 to 1), the benefits when given, and the lump sum of
 * a pension commuted then (0 when none), repaid on top of the share (ELIG6). */
interface RetireAt { R: number; p: number; benefits?: number; lump: number }

function rawWays(L: Layout, r: number, interest: 'paid' | 'added' | undefined, f: Facts, allowed: WayId[], ret?: RetireAt, bl?: Bullets): Partial<Record<WayId, Raw>> & { byCount?: Raw[] } {
  const M = L.hold, H = L.H, v = 1 / (1 + r);
  const hol = M > 0 && interest === 'added' ? Math.pow(v, M) : 1;
  // Bullets (ELIG7): in a way whose last EMI falls in month T, each sum is worth B × v^(m − M) at the loan's start (its month m,
  // or T with the last EMI); one after T is not in that way. The loan is what the EMIs and the bullets repay.
  const pvb = (T: number) => (!bl ? 0 : bl.mids.reduce((x, b) => x + (b.m <= T ? b.B * Math.pow(v, b.m - M) : 0), 0) + bl.end * Math.pow(v, T - M));
  // In a way ending in month T (ELIG12): the sums before it, by month, and the sum with its last instalment.
  const midsTo = (T: number) => (!bl ? [] : bl.mids.filter((b) => b.m < T));
  const endAt = (T: number) => (!bl ? 0 : bl.end + bl.mids.filter((b) => b.m === T).reduce((x, b) => x + b.B, 0));
  const withB = (b: number) => (bl ? { pvb: b * hol } : {});
  // Interest paid till possession must fit each month's room then: L × r ≤ room.
  let paidCap = Infinity;
  if (M > 0 && interest === 'paid') for (let t = 1; t <= M; t++) paidCap = Math.min(paidCap, r > 0 ? Math.max(0, L.roomAt(t)) / r : Infinity);
  const cap = (x: number) => Math.max(0, Math.min(x, paidCap));
  const room = Array.from({ length: H + 1 }, (_, t) => (t === 0 ? 0 : L.roomAt(t)));
  const out: Partial<Record<WayId, Raw>> & { byCount?: Raw[] } = {};
  const on = (id: WayId) => allowed.includes(id);

  // One EMI: the tenure whose least room × a(n) is the most; on a tie (a cap), the longer, for the smaller EMI.
  let best: Raw = { L: 0, T: 0, free: 0 };
  for (let T = M + 1, low = Infinity; T <= H; T++) {
    low = Math.min(low, room[T]);
    if (low <= 0) break;
    const b = pvb(T), free = (low * annuityFactor(r, T - M) + b) * hol, x = cap(free);
    if (x > best.L - 1e-6) best = { L: x, T, free, low, ...(bl ? { pvb: b * hol } : {}) };
  }
  if (best.L > 0) out.emi = best;

  // Tiers (EL-9, Rahul 01-12-2026): the months of positive room after possession, cut into at most four tiers, each at
  // its least room (exact, by trying every cut: a tier's value is its EMI × (a(end − M) − a(start − 1 − M))). By exit age
  // (`tiered`, the default): a tier starts only in the month after an applicant's income stops. At a running loan's end
  // (`ends`, the option): a tier may also start when a running EMI ends, or at any other change of room.
  const segs = stretchesOf(L).map((s) => ({ ...s, from: Math.max(s.from, M + 1) })).filter((s) => s.to > M);
  const pos: typeof segs = [];
  for (const s of segs) { if (s.room <= 0) break; pos.push(s); }
  const exits = new Set(L.lines.filter((l) => l.counted > 0 && l.to !== undefined).map((l) => (l.to as number) + 1));
  const byExit: typeof pos = [];
  for (const s of pos) {
    const last = byExit[byExit.length - 1];
    if (last && !exits.has(s.from)) { last.to = s.to; last.room = Math.min(last.room, s.room); }
    else byExit.push({ ...s });
  }
  // `each[k]`, when asked: the best cut into exactly k tiers, 2 to four (EL-13: the borrower picks the count).
  const tiersOf = (runs: typeof pos, each?: Raw[]): Raw | undefined => {
    if (!runs.length) return undefined;
    const span = (i: number, j: number) => annuityFactor(r, runs[j].to - M) - annuityFactor(r, runs[i].from - 1 - M);
    const lowOf = (i: number, j: number) => Math.min(...runs.slice(i, j + 1).map((s) => s.room));
    const K = TIERS.most, S = runs.length;
    // best[k][j]: the most value from tiers 1..k covering runs 0..j, with the cut that gives it.
    const val: number[][] = Array.from({ length: K + 1 }, () => Array(S).fill(-Infinity));
    const from: number[][] = Array.from({ length: K + 1 }, () => Array(S).fill(-1));
    for (let j = 0; j < S; j++) { val[1][j] = lowOf(0, j) * span(0, j); from[1][j] = 0; }
    for (let k = 2; k <= K; k++) for (let j = 0; j < S; j++) for (let i = 1; i <= j; i++) {
      const x = val[k - 1][i - 1] + lowOf(i, j) * span(i, j);
      if (x > val[k][j] + 1e-6) { val[k][j] = x; from[k][j] = i; }
    }
    // With bullets, a tenure is weighed with the bullets that fall in it (`pvb`); the cuts themselves do not move them.
    const tot = (k: number, j: number) => val[k][j] + pvb(runs[j].to);
    const cut = (bk: number, bj: number): Raw => {
      const cuts: { from: number; to: number; emi: number }[] = [];
      for (let k = bk, j = bj; k >= 1; k--) { const i = from[k][j]; cuts.unshift({ from: runs[i].from, to: runs[j].to, emi: lowOf(i, j) }); j = i - 1; }
      const b = pvb(runs[bj].to);
      return { L: cap(tot(bk, bj) * hol), T: runs[bj].to, free: tot(bk, bj) * hol, cuts, ...(bl ? { pvb: b * hol } : {}) };
    };
    if (each) for (let k = 2; k <= K; k++) {
      let bj = -1;
      for (let j = 0; j < S; j++) if (Number.isFinite(val[k][j]) && (bj < 0 || tot(k, j) > tot(k, bj) + 1e-6)) bj = j;
      if (bj >= 0) each[k] = cut(k, bj);
    }
    let bk = 1, bj = 0;
    for (let k = 1; k <= K; k++) for (let j = 0; j < S; j++) if (tot(k, j) > tot(bk, bj) + 1e-6) { bk = k; bj = j; }
    return cut(bk, bj);
  };
  if (on('tiered')) { const each: Raw[] = [], x = tiersOf(byExit, each); if (x) { out.tiered = x; out.byCount = each; } }
  // At a running loan's end: a tier may also start in the month a running EMI is gone, never at any other change of room
  // (EL-28 point 14: the rent from possession is not a loan's end).
  const byEnd: typeof pos = [];
  for (const s of pos) {
    const last = byEnd[byEnd.length - 1];
    if (last && !exits.has(s.from) && !L.freed.has(s.from)) { last.to = s.to; last.room = Math.min(last.room, s.room); }
    else byEnd.push({ ...s });
  }
  if (on('ends') && byEnd.length > byExit.length) { const x = tiersOf(byEnd); if (x) out.ends = x; }

  // Part repaid at retirement: EMI₁ (the least room to retirement) for n₁ = R − M instalments; then the share p of the
  // balance B repaid from the benefits, with the commuted pension's lump sum C (ELIG6), and EMI₂ (the least room after)
  // repays the rest over n₂ = T − R: L = [EMI₁ × a(n₁) + vⁿ¹ × B] × h, B = (EMI₂ × a(n₂) + C) ÷ (1 − p), held to
  // B × p ≤ the benefits when given.
  if (on('retire') && ret && ret.R > M && ret.R < H) {
    const n1 = ret.R - M;
    let e1 = Infinity;
    for (let t = M + 1; t <= ret.R; t++) e1 = Math.min(e1, room[t]);
    if (e1 > 0) {
      best = { L: 0, T: 0, free: 0 };
      const atR = !bl ? 0 : bl.mids.filter((b) => b.m === ret.R).reduce((x, b) => x + b.B, 0);
      for (let T = ret.R + 1, low = Infinity; T <= H; T++) {
        low = Math.min(low, room[T]);
        if (low <= 0) break;
        // Bullets (ELIG12): those after retirement repay part of what is left then, those before it or with it part of the
        // loan before the share; B is the balance at retirement after its own bullets, the share p of it repaid then.
        const after = !bl ? 0 : midsTo(T).filter((b) => b.m > ret.R).reduce((x, b) => x + b.B * Math.pow(v, b.m - ret.R), 0) + endAt(T) * Math.pow(v, T - ret.R);
        let B = (low * annuityFactor(r, T - ret.R) + ret.lump + after) / (1 - ret.p), by = false;
        // A bullet at retirement is most likely from the same benefits: the two are held within them together (errs low).
        if (ret.benefits !== undefined && B * ret.p + atR > ret.benefits) { B = Math.max(0, ret.benefits - atR) / ret.p; by = true; }
        // Held by the benefits, the lump sum alone may clear what is left: nothing for EMI₂ to repay is no way.
        if (B * (1 - ret.p) - after <= ret.lump) continue;
        const before = midsTo(T).filter((b) => b.m <= ret.R).reduce((x, b) => x + b.B * Math.pow(v, b.m - M), 0);
        const free = (e1 * annuityFactor(r, n1) + Math.pow(v, n1) * B + before) * hol, x = cap(free);
        if (x > best.L - 1e-6) best = { L: x, T, free, low: e1, low2: low, R: ret.R, byBenefits: by, ...withB(before + Math.pow(v, n1) * B) };
      }
      if (best.L > 0) out.retire = best;
    }
  }

  // Equal principal: instalment j (month M + j) is B/n × (1 + r(n − j + 1)), the largest at each stretch's start.
  // With bullets (ELIG12): a sum E with the last instalment is not shared, so each instalment repays (B − E)/n and the
  // interest on E too; a sum Bᵢ paid with instalment Jᵢ lowers each later principal by Bᵢ/(n − Jᵢ) (the principal left,
  // shared again over the instalments left): instalment j is (1 + r(n − j + 1)) × [(B − E)/n − Σ Bᵢ/(n − Jᵢ), Jᵢ < j] + r E.
  // Each within its room: B ≤ E + n × [(room − r E)/(1 + r(n − j + 1)) + Σ Bᵢ/(n − Jᵢ)]. A tenure whose sums would
  // repay more than the instalments leave is no way.
  if (on('principal')) {
    best = { L: 0, T: 0, free: 0 };
    for (let T = M + 1; T <= H; T++) {
      const n = T - M, E = endAt(T), mids = midsTo(T).map((b) => ({ J: b.m - M, B: b.B }));
      const cut = (j: number) => mids.reduce((x, b) => x + (b.J < j ? b.B / (n - b.J) : 0), 0);
      let B = Infinity;
      for (let t = M + 1; t <= T; t++) {
        const j = t - M;
        if (room[t] - r * E <= 0) { B = 0; break; }
        if (t === M + 1 || room[t] !== room[t - 1] || mids.some((b) => b.J === j - 1)) B = Math.min(B, E + n * ((room[t] - r * E) / (1 + r * (n - j + 1)) + cut(j)));
      }
      if (B <= 0) { if (E > 0) continue; break; }
      if (bl && (B - E) / n - cut(n + 1) <= 1e-9) continue;
      const b = mids.reduce((x, m) => x + m.B * Math.pow(v, m.J), 0) + E * Math.pow(v, n);
      const x = cap(B * hol);
      if (x > best.L - 1e-6) best = { L: x, T, free: B * hol, ...withB(b) };
    }
    if (best.L > 0) out.principal = best;
  }

  // Step-up and step-down: the EMI of repayment year y is EMI₀ × g, g = (1 + s)^y up or (1 − d)^y down. Up, the income
  // rises as much (EMI₀ ≤ room(y at g) ÷ g); down, it stays as it is (EMI₀ ≤ room ÷ g).
  const stepped = (id: 'step' | 'down', pct: number) => {
    const up = id === 'step', s = pct / 100;
    let b: Raw = { L: 0, T: 0, free: 0 }, e0 = Infinity, sum = 0;
    for (let T = M + 1; T <= H; T++) {
      const j = T - M, y = Math.floor((j - 1) / 12), g = Math.pow(up ? 1 + s : 1 - s, y);
      e0 = Math.min(e0, (up ? L.roomAt(T, g) : room[T]) / g);
      if (e0 <= 0) break;
      sum += g * Math.pow(v, j);
      // With bullets (ELIG12), their worth on top: the level is worked with them, the same before and after each.
      const pb = pvb(T), x = cap((e0 * sum + pb) * hol);
      if (x > b.L - 1e-6) b = { L: x, T, free: (e0 * sum + pb) * hol, ...withB(pb) };
    }
    if (b.L > 0) out[id] = b;
  };
  if (on('step') && f.stepPct !== undefined) stepped('step', f.stepPct);
  if (on('down') && f.downPct !== undefined) stepped('down', f.downPct);

  // A balloon: level EMIs at the least room, and a share b of the loan on top of the last: L = EMI × a(n) × h ÷ (1 − b × vⁿ × h).
  if (on('balloon') && f.balloonPct !== undefined) {
    const b = f.balloonPct / 100;
    best = { L: 0, T: 0, free: 0 };
    for (let T = M + 1, low = Infinity; T <= H; T++) {
      low = Math.min(low, room[T]);
      if (low <= 0) break;
      // With bullets (ELIG12), their worth on top of the EMIs': L = (EMI × a(n) + their worth) × h ÷ (1 − b × vⁿ × h).
      const n = T - M, pb = pvb(T), free = ((low * annuityFactor(r, n) + pb) * hol) / (1 - b * Math.pow(v, n) * hol), x = cap(free);
      if (x > best.L - 1e-6) best = { L: x, T, free, low, ...withB(free - (low * annuityFactor(r, n) * hol) / (1 - b * Math.pow(v, n) * hol)) };
    }
    if (best.L > 0) out.balloon = best;
  }

  // Interest only over the tenure, the loan repaid at the end from the sum the applicants will have: the month's interest
  // within the least room, and the loan within that sum.
  // With bullets (ELIG12): each sum before the end repays part of the loan in its month, so the interest after it is on
  // less (B − ΣBᵢ, Bᵢ before month t, within room t ÷ r); the sums with the end add to the sum repaid then.
  if (on('bullet') && f.lump !== undefined && H > M) {
    const mids = midsTo(H), E = endAt(H);
    let low = Infinity, top = Infinity;
    for (let t = M + 1; t <= H; t++) {
      low = Math.min(low, room[t]);
      top = Math.min(top, (r > 0 ? room[t] / r : Infinity) + mids.reduce((x, b) => x + (b.m < t ? b.B : 0), 0));
    }
    if (low > 0) {
      const most = mids.reduce((x, b) => x + b.B, 0) + f.lump + E, B = Math.min(top, most);
      // The sums before the end must leave something for the end to repay.
      if (!bl || B - mids.reduce((x, b) => x + b.B, 0) > 0) {
        const free = B * hol;
        out.bullet = { L: cap(free), T: H, free, low, ...withB(mids.reduce((x, b) => x + b.B * Math.pow(v, b.m - M), 0) + E * Math.pow(v, H - M)) };
      }
    }
  }
  return out;
}

/** The way's schedule (REPAY1's engine), the loan rounded down to the thousand (held to `target`, the asset's limit,
 * when given) and lowered until every instalment, and any interest paid till possession, fits its month's room. */
function fitWay(id: WayId, raw: Raw, L: Layout, ratePct: number, interest: 'paid' | 'added' | undefined, f: Facts, target?: number, ret?: RetireAt, bl?: Bullets, exact = false): Way | undefined {
  const r = ratePct / 1200, hol = L.hold > 0 && interest === 'added' ? Math.pow(1 + r, -L.hold) : 1;
  const M = L.hold, T = raw.T;
  // Held to the limit, or to the interest paid till possession, a tier's EMI is scaled down as much as the loan.
  const k = scaleOf(raw, target);
  // The bullets in this way (ELIG7, ELIG12): before its last month, each a prepayment; in it, paid with the last instalment
  // (interest only: on top of the sum repaid at the end, never a lump of the schedule's).
  const mids = (bl?.mids ?? []).filter((b) => b.m < T), end = bl ? bl.end + bl.mids.filter((b) => b.m === T).reduce((x, b) => x + b.B, 0) : 0;
  const plan = (amount: number): Plan => {
    const p: Plan = { amount, ratePct, tenureMonths: T, holidayMonths: M, every: 1, kind: 'emi', ...(M > 0 ? { holidayInterest: interest } : {}) };
    if (id === 'principal') p.kind = 'equal-principal';
    if (id === 'step') { p.kind = 'step'; p.stepPct = f.stepPct; }
    if (id === 'down') { p.kind = 'step'; p.stepPct = -(f.downPct as number); }
    if (id === 'balloon') { p.kind = 'balloon'; p.balloon = Math.round((amount * (f.balloonPct as number)) / 100); }
    if (id === 'bullet') p.kind = 'bullet';
    if ((id === 'tiered' || id === 'ends') && raw.cuts && raw.cuts.length > 1) {
      p.kind = 'tiered';
      p.tiers = raw.cuts.map((c, j) => (j < raw.cuts!.length - 1 ? { count: c.to - c.from + 1, instalment: Math.floor(c.emi * k) } : { count: c.to - c.from + 1 }));
    }
    if (id === 'retire' && raw.R !== undefined && ret) {
      // EMI₁ to retirement, held to the limit as a tier is; the level after it is worked out on the balance left.
      p.kind = 'tiered';
      p.tiers = [{ count: raw.R - M, instalment: Math.floor((raw.low as number) * k) }, { count: T - raw.R }];
    }
    if (bl) {
      // Bullets (ELIG7): one before the last month is a prepayment, the EMI worked again on the balance after it; the
      // EMIs before the last one in the last tier are held at the room (a tier of their own), as the loan was sized on them.
      // A bullet in the last month is paid with the last EMI, the level worked with it. Every other way (ELIG12) plans its
      // sums from the first instalment: a level stays the same before and after each (step-up, step-down, a balloon, the
      // EMI after retirement); equal principal and interest only share again the principal left.
      if (end > 0 && id !== 'bullet') p.endLump = end;
      if (id === 'step' || id === 'down' || id === 'balloon' || id === 'retire') p.planned = true;
      if (mids.length) {
        const last = Math.max(...mids.map((b) => b.m));
        if (id === 'emi') { p.kind = 'tiered'; p.tiers = [{ count: last - M, instalment: Math.floor((raw.low as number) * k) }, { count: T - last }]; }
        else if ((id === 'tiered' || id === 'ends') && raw.cuts) {
          const c = raw.cuts[raw.cuts.length - 1];
          if (last >= c.from && last < c.to) p.tiers = [...(p.tiers ?? []).slice(0, -1), { count: last - c.from + 1, instalment: Math.floor(c.emi * k) }, { count: c.to - last }];
        }
        p.tiersMost = TIERS.most + 1;
        const at = new Map<number, number>();
        for (const b of mids) at.set(b.m - M, (at.get(b.m - M) ?? 0) + b.B);
        p.prepay = [...at].map(([j, amount]) => ({ at: j, amount, then: 'smaller' as const }));
      }
    }
    if (id === 'retire' && raw.R !== undefined && ret) {
      // The share of the balance at retirement, after the bullets then, repaid from the benefits with the lump sum.
      const n1 = raw.R - M, s0 = repaymentSchedule(p);
      const at = isSchedule(s0) ? s0.rows.find((row) => row.instalment === n1) : undefined;
      if (at && at.closing > 0) p.prepay = [...(p.prepay ?? []), { at: n1, amount: Math.min(at.closing, Math.round(at.closing * ret.p) + ret.lump), then: 'smaller' }];
    }
    return p;
  };
  const roomFor = (t: number) => {
    if (id !== 'step' || t <= M) return L.roomAt(t);
    const g = Math.pow(1 + (f.stepPct as number) / 100, Math.floor((t - M - 1) / 12));
    return L.roomAt(t, g);
  };
  // What a month asks of the income: a balloon's last payment less the balloon; interest only, the interest.
  const fits = (s: Schedule, p: Plan) => {
    const lastK = s.rows[s.rows.length - 1]?.k;
    return s.rows.every((row) => {
      const asks = id === 'bullet' ? row.paid - row.principal
        : row.paid - (id === 'balloon' && row.k === lastK ? (p.balloon as number) : 0) - (p.endLump && row.instalment === T - M ? p.endLump : 0);
      return asks <= roomFor(row.k) + 1e-9 && (id !== 'bullet' || row.principal <= (f.lump as number) + end + 1e-9)
        && (id !== 'retire' || ret?.benefits === undefined || (row.prepaid ?? 0) - ret.lump <= ret.benefits + 1e-9);
    }) && (id !== 'retire' || (p.prepay ?? []).length === new Set(mids.map((b) => b.m)).size + 1);
  };
  // The loan asked in this way (ELIG15b, `exact`): that very sum, never lowered; undefined when a month cannot carry it.
  if (exact && target !== undefined) {
    const p = plan(target), s = repaymentSchedule(p);
    return isSchedule(s) && fits(s, p) ? wayOf(id, target, s, p, L, raw, r, hol, false, target, ret, bl) : undefined;
  }
  const top = Math.floor(Math.min(raw.L, target ?? Infinity) / ROUND_TO + 1e-9) * ROUND_TO;
  let amount = top, tries = 0;
  while (amount > 0) {
    const p = plan(amount), s = repaymentSchedule(p);
    if (isSchedule(s) && fits(s, p)) return wayOf(id, amount, s, p, L, raw, r, hol, amount < top, k < 1 ? (target as number) : undefined, ret, bl);
    amount -= tries++ < 100 ? ROUND_TO : Math.max(ROUND_TO, Math.floor(amount / 100 / ROUND_TO) * ROUND_TO);
  }
  return undefined;
}

/** How far a tier's EMI is scaled down: held to the limit, the limit over the loan; else held to the interest paid till
 * possession, the loan over what the room carries. */
const scaleOf = (raw: Raw, target?: number) => {
  // With bullets, only the EMIs scale: the bullets are sums the borrower will have, held whole (ELIG7).
  const b = raw.pvb ?? 0;
  if (b > 0) {
    const x = target !== undefined && target < raw.L ? target : raw.L < raw.free ? raw.L : raw.free;
    return raw.free - b > 0 ? Math.max(0, (x - b) / (raw.free - b)) : 1;
  }
  return target !== undefined && target < raw.L ? target / raw.L : raw.free > 0 && raw.L < raw.free ? raw.L / raw.free : 1;
};

function wayOf(id: WayId, largest: number, s: Schedule, p: Plan, L: Layout, raw: Raw, r: number, hol: number, lowered: boolean, target?: number, ret?: RetireAt, bl?: Bullets): Way {
  const M = L.hold, k = scaleOf(raw, target);
  const inst = s.rows.filter((r) => r.instalment);
  // The EMI after retirement: when the lump sum and the share from the benefits clear the whole balance then, the loan
  // closes at retirement, with no tier after it (found by the ELIG15b sweep once ticks stopped gating, ELIG23 point 4).
  const closed = id === 'retire' && raw.R !== undefined && ret !== undefined && s.rows.length > 0 && s.rows[s.rows.length - 1].k <= raw.R;
  // The tiers: the cuts for the tiered way; else each stretch of income the instalments fall in.
  const bounds = (id === 'tiered' || id === 'ends') && raw.cuts
    ? raw.cuts.map((c) => [c.from, c.to])
    : id === 'retire' && raw.R !== undefined ? (closed ? [[M + 1, raw.R]] : [[M + 1, raw.R], [raw.R + 1, raw.T]])
    : stretchesOf(L).filter((x) => x.to > L.hold && x.from <= raw.T).map((x) => [Math.max(x.from, L.hold + 1), Math.min(x.to, raw.T)]);
  const tiers: Tier[] = bounds.map(([from, to]) => {
    const rows = inst.filter((r) => r.k >= from && r.k <= to), at = L.at(from);
    // A tier's stretch: its least room (the income and the running EMIs of the month that sets it).
    let low = at;
    for (let t = from; t <= to; t++) { const x = L.at(t); if (x.room < low.room) low = x; }
    const tier: Tier = { ...low, from, to, months: to - from + 1, who: at.who, first: rows[0]?.paid ?? 0, last: rows[rows.length - 1]?.paid ?? 0 };
    if (id === 'tiered' || id === 'ends') tier.value = low.room * k * (annuityFactor(r, to - M) - annuityFactor(r, from - 1 - M)) * hol;
    return tier;
  });
  const w: Way = { id, largest, months: closed ? (raw.R as number) : raw.T, instalments: inst.length, tiers, first: s.first, last: s.last, schedule: s, interest: s.interest,
    worth: target ?? raw.L, lowered, roomWorth: raw.L };
  if (id === 'emi' || id === 'balloon') w.room = raw.low;
  if (hol < 1) w.atPossession = (target ?? raw.free) / hol;
  if (target === undefined && raw.L < raw.free - 1e-6) w.paidCap = raw.L;
  if (id === 'balloon') w.balloon = p.balloon;
  // The sum repaid at the end, apart from the bullets paid then (said on their own, ELIG12).
  if (id === 'bullet') w.lump = (s.rows[s.rows.length - 1]?.principal ?? 0) - (bl ? bl.end + bl.mids.filter((b) => b.m === raw.T).reduce((x, b) => x + b.B, 0) : 0);
  if (id === 'retire' && raw.R !== undefined && ret) {
    const n1 = raw.R - M, at = s.rows.find((row) => row.instalment === n1), next = s.rows.find((row) => row.instalment === n1 + 1);
    // The share alone: the bullets paid with the same instalment are said as bullets (ELIG12).
    const prepaid = (at?.prepaid ?? 0) - (bl?.mids ?? []).filter((b) => b.m === raw.R).reduce((x, b) => x + b.B, 0);
    w.room = raw.low;
    w.retire = { month: raw.R, balance: (at?.closing ?? 0) + prepaid, sharePct: ret.p * 100, prepaid, before: at?.paid ?? 0, after: next?.paid ?? 0, byBenefits: Boolean(raw.byBenefits),
      fromBenefits: prepaid - ret.lump, lump: ret.lump };
  }
  if (bl) {
    // Each bullet in this way: its month, the EMI that month (the last one less the lump paid with it) and the one after.
    const T = raw.T, list = [...bl.mids.map((b) => ({ k: b.k, m: b.m, B: b.B })), ...bl.ends.map((b) => ({ k: b.k, m: T, B: b.B }))].filter((b) => b.m <= T);
    w.bullets = list.sort((a, b) => a.m - b.m || a.k - b.k).map((b) => {
      const row = s.rows.find((x) => x.k === b.m), next = s.rows.find((x) => x.k === b.m + 1 && x.instalment), atEnd = b.m === T;
      // What the income pays that month: in the last, less the sums paid with it (a balloon too); interest only, the interest.
      const own = !row ? 0 : atEnd && id === 'bullet' ? row.paid - row.principal : row.paid - (atEnd ? (p.endLump ?? 0) + (id === 'balloon' ? (p.balloon ?? 0) : 0) : 0);
      return { k: b.k, month: b.m, amount: b.B, before: own, ...(next && !atEnd ? { after: next.paid } : {}),
        value: b.B * Math.pow(1 + r, -(b.m - M)) * hol, atEnd };
    });
    const up = s.rows.find((x) => x.instalment && x.principal < 0);
    if (up) w.rises = up.k;
  } else {
    const g = growsOf(s.grows, M);
    if (g) w.grows = g;
  }
  return w;
}

/** The bullets read (ELIG7): each at its month from the loan's start (month 1 is next month); at retirement, the month the
 * earliest salary stops (the retire way's month). One before the first EMI (month M + 1) or at a retirement no applicant
 * has counts in no way and says so; one not yet typed whole waits (`bullets`). Undefined when no bullet is asked. */
export function bulletsAt(i: EligInput, M: number, need: (m: Missing) => void = () => {}): BulletAt[] | undefined {
  if (!i.anyBullets) return undefined;
  const list: Bullet[] = i.bullets?.length ? i.bullets : [{}];
  const salaried = i.applicants.filter((a) => !(a.noRetire && !ok(a.retireAge)) && a.incomes.some((l) => ok(l.amount) && l.amount > 0 && incomeRule(l.kind).exit === 'retire'));
  const rs = salaried.map((a) => retireMonth(a, i.today)).filter(ok), R = rs.length ? Math.min(...rs) : undefined;
  const out: BulletAt[] = [];
  list.forEach((b, k) => {
    const at = b.at, month = at && at !== 'retire' && at !== 'end' ? monthsTo(i.today, at) : undefined;
    if (!ok(b.amount) || b.amount <= 0 || !at || (at !== 'retire' && at !== 'end' && month === undefined)) { need('bullets'); return; }
    if (at === 'end') { out.push({ k, amount: b.amount, at: 'end' }); return; }
    if (at === 'retire') {
      // The retirement age not typed yet: the month waits for it (`retire`), never taken as none.
      if (R === undefined) { if (salaried.length) need('retire'); else out.push({ k, amount: b.amount, at: 'retire', out: 'noRetire' }); return; }
      out.push({ k, amount: b.amount, at: 'retire', month: R, ...(R < M + 1 ? { out: 'before' as const } : {}) });
      return;
    }
    out.push({ k, amount: b.amount, at: 'month', month, ...((month as number) < M + 1 ? { out: 'before' as const } : {}) });
  });
  return out;
}
/** The bullets that count, as the ways read them. */
function bulletsFor(list?: BulletAt[]): Bullets | undefined {
  const on = (list ?? []).filter((b) => !b.out);
  if (!on.length) return undefined;
  const ends = on.filter((b) => b.at === 'end').map((b) => ({ k: b.k, B: b.amount }));
  return { mids: on.filter((b) => b.at !== 'end').map((b) => ({ k: b.k, m: b.month as number, B: b.amount })), end: ends.reduce((x, b) => x + b.B, 0), ends };
}

const monthsOk = (n?: number): n is number => ok(n) && Number.isInteger(n) && n >= 1 && n <= (loanRule('nce').maxYears ?? 0) * 12;

/** A no-cost EMI: the EMI is the price over the months; the loan is what those EMIs repay at the rate; the seller's
 * discount is the price less that loan, the interest; on a credit card each month's interest bears GST; with the fee, what
 * it really costs and its rate a year. Each figure shows once its facts are typed. */
export function noCostOf(i: EligInput): NoCost | undefined {
  const n = i.noCost ?? {};
  if (!ok(n.price) || n.price <= 0 || !monthsOk(n.months)) return undefined;
  const months = n.months, price = n.price, emi = round2(price / months);
  const o: NoCost = { price, months, emi, gstPct: NO_COST.gstPct };
  if (!ok(i.ratePct) || i.ratePct < 0) return o;
  const r = i.ratePct / 1200, loan = round2(emi * annuityFactor(r, months));
  o.loan = loan;
  o.discount = round2(price - loan);
  const rows: NonNullable<NoCost['rows']> = [];
  let bal = loan;
  for (let k = 1; k <= months; k++) {
    const interest = round2(bal * r);
    let principal = round2(emi - interest);
    if (k === months || principal > bal) principal = bal;
    rows.push({ k, opening: bal, interest, principal, paid: round2(principal + interest), gst: 0 });
    bal = round2(bal - principal);
  }
  o.rows = rows;
  o.interest = round2(rows.reduce((s, x) => s + x.interest, 0));
  if (n.card === undefined) return o;
  o.card = n.card;
  for (const x of rows) x.gst = n.card ? round2((x.interest * NO_COST.gstPct) / 100) : 0;
  o.gst = round2(rows.reduce((s, x) => s + x.gst, 0));
  if (!ok(n.fee) || n.fee < 0) return o;
  const fee = n.fee;
  o.fee = fee;
  o.cost = round2(o.gst + fee);
  // The rate a year it really costs: the monthly rate at which what is paid, GST included, is worth the price less the
  // fee today (by halving), × 12.
  if (o.cost <= 0) o.ratePct = 0;
  else {
    const pv = (x: number) => rows.reduce((s, row) => s + (row.paid + row.gst) / Math.pow(1 + x, row.k), 0) - (price - fee);
    // To the last digit (no tolerance), as it always was: the shared search runs its whole 200 halvings.
    o.ratePct = (least(0, 1, (r) => pv(r) <= 0, 0) ?? 1) * 1200;
  }
  return o;
}

export function eligibility(input: EligInput): Eligibility {
  let i = typedPeriods(input);
  const missing: Missing[] = [];
  const add = (m: Missing) => { if (!missing.includes(m)) missing.push(m); };
  // By the user's path (questions()): the loan, the applicants, their running loans, the home, the property, the new loan.
  const order: Missing[] = ['loan', 'purpose', 'forWhom', 'build', 'leaseRent', 'leaseTaxes', 'leaseLeft', 'price', 'months', 'card', 'fee', 'income',
    'age', 'exitAge', 'retire', 'ticks', 'pensionBy', 'commute', 'deductions', 'variable', 'bonus', 'depreciation', 'all3', 'interestPaid', 'itr', 'prior', 'basis', 'taxes', 'upkeep', 'running', 'loans', 'part', 'terms', 'ends', 'let', 'home',
    'letValue', 'value', 'plot', 'margin', 'rate', 'years', 'bullets'];
  const done = (o: Eligibility) => { o.missing.sort((a, b) => order.indexOf(a) - order.indexOf(b)); o.provisional = o.missing.length > 0; return o; };
  const lrd = i.loan === 'lrd', pensionLoan = i.loan === 'pension', rule = i.loan ? loanRule(i.loan) : undefined;
  let noIncome = false, noRetire = false;
  const base = (hold = 0): Eligibility => ({ lines: [], hold, stretches: [], ways: {}, missing, provisional: true, needs: {}, assumed: [] });

  // A no-cost EMI asks no income: it says what the EMI really costs.
  if (i.loan === 'nce') {
    const n = i.noCost ?? {};
    if (!ok(n.price) || n.price <= 0) add('price');
    if (!monthsOk(n.months)) add('months');
    if (!ok(i.ratePct) || i.ratePct < 0) add('rate');
    if (n.card === undefined) add('card');
    if (!ok(n.fee) || n.fee < 0) add('fee');
    const o = base();
    o.noCost = noCostOf(i);
    return done(o);
  }
  if (!i.loan) add('loan');
  if (i.loan === 'home' && !i.purpose) add('purpose');
  if (rule?.forWhom && !i.forWhom) add('forWhom');
  // A business's mortgage or loan against property is sized on the business's cash, by the DSCR.
  if (rule?.forWhom && i.forWhom === 'business') { const o = base(); o.missing = []; o.dscr = true; return done(o); }

  // The facts by date and by terms turned into months, EMIs and interest added back (prepare()).
  const prep = prepare(input, add);
  i = prep.input;
  // ELIG23 point 11 (Rahul, 18-12-2026): the rate left blank takes the dated rate, said among the assumptions.
  const rateUsed = rateOf(i);
  i = { ...i, ratePct: rateUsed.pct };
  // Whether the home bought will be let out, asked when it is bought (EL-3); a future rent typed the old way stands for it.
  if (letsOn(input) && input.letting === undefined && !input.applicants.some((a) => a.incomes.some((l) => l.kind === 'future'))) add('let');
  const builds = buildsOn(i);
  // The instalments wait for possession only when the applicants say so; the possession month still dates a future rent.
  const waits = moratoriumOf(i);
  const hold = waits === false ? 0 : i.build?.months;
  if (builds && (!i.build || !ok(i.build.months) || waits === undefined || (waits && !i.build.interest))) add('build');
  const lines = countLines(i, missing);
  if (lrd) {
    const l = i.lease ?? {};
    if (!ok(l.rent) || l.rent <= 0) add('leaseRent');
    if (!ok(l.taxes) || l.taxes < 0) add('leaseTaxes');
    if (!ok(l.monthsLeft) || l.monthsLeft <= 0) add('leaseLeft');
  } else if (pensionLoan) {
    // D-POL-55: the pension, the date of birth, the exit age, the running EMIs, the tenure (asked, no longest of its own).
    const a = i.applicants[0];
    if (!lines.length) add('income');
    if (!a || !knowsAge(a, i.today)) add('age');
    if (!a || !(ok(a.exitAge) && a.exitAge > 0)) add('exitAge');
    if (i.running === undefined) add('running');
  } else {
    // PROVE3: an income typed as nil or a loss is not missing: there is no income to count, said as such.
    const typed = i.applicants.some((a) => a.incomes.some((l) => l.kind !== 'addback' && ok(l.amount)));
    if (!lines.length && !typed) add('income');
    if (!lines.length && typed) noIncome = true;
    if (i.applicants.some((a) => a.incomes.some((l) => ok(l.amount) && l.amount > 0) && !knowsAge(a, i.today))) add('age');
    if (i.applicants.some((a) => a.incomes.some((l) => ok(l.amount) && l.amount > 0 && incomeRule(l.kind).exit === 'retire') && !ok(a.retireAge) && !a.noRetire)) add('retire');
    if (i.applicants.some((a) => a.noRetire && !ok(a.retireAge) && a.incomes.some((l) => ok(l.amount) && l.amount > 0 && incomeRule(l.kind).exit === 'retire'))) noRetire = true;
    if (i.running === undefined) add('running');
    const ends = i.ends ?? [];
    if (ends.some((e) => !ok(e.emi) || !ok(e.monthsLeft)) || ends.reduce((s, e) => s + (e.emi ?? 0), 0) > (i.running ?? 0) + 1e-9) add('ends');
  }
  if (rule?.cost) {
    const a = i.asset ?? {};
    if (!ok(a.value) || a.value <= 0) add('value');
    if (rule.cost === 'purpose' && i.purpose && purposeRule(i.purpose).cost === 'plot-build' && (!ok(a.plot) || a.plot <= 0)) add('plot');
    if (!ok(a.marginPct) || a.marginPct < 0 || a.marginPct >= 100) add('margin');
  }
  if (i.ratePct === undefined) add('rate');
  // A tenure typed as 0 or less is asked again (ELIG21, ChatGPT's batch 2, elig-26): a blank takes the longest
  // (UX-19.1), a typed nought or a negative is a slip, never read as blank.
  if (ok(i.years) && i.years <= 0) add('years');
  const M = ok(hold) ? hold : 0;
  // Bullets (ELIG7): read once the months to possession are known; with any that count, the ways are one EMI and the tiers.
  const bAt = lrd || pensionLoan ? undefined : bulletsAt(i, M, add), bl = bulletsFor(bAt);
  const out: Eligibility = { ...base(M), lines, ...(bAt ? { bullets: bAt } : {}) };
  if (noIncome) out.noIncome = true;
  if (!lrd) out.ages = i.applicants.map((a) => (a.dob ? ageOn(a.dob, i.today) : ok(a.age) ? a.age : undefined));
  if (prep.loans) { out.loans = prep.loans; out.profitYear = prep.profitYear; }
  if (prep.assumedYear) out.assumed.push('profitYear');
  if (prep.noEnd) out.assumed.push('runningEnd');
  if (prep.allPaid) out.assumed.push('runningShare');
  if (prep.booksBlank) out.assumed.push('runningBooks');
  if (rentNilIn(i) && !i.simple) out.assumed.push('rentNil');
  if (noRetire) out.assumed.push('noRetire');
  if (otherNilIn(i)) out.assumed.push('otherNil');
  out.rate = rateUsed;
  if (!rateUsed.typed) out.assumed.push('rateFill');
  // ELIG23 point 5: future rent counted while no applicant is said to own the home they live in.
  if (lines.some((l) => l.kind === 'future') && i.home !== 'own-live') out.rentNeedsHome = true;
  const cap = capOf(i);
  if (cap) out.cap = cap;
  if (lrd) {
    const s = leaseShare(i);
    if (s.assumed) out.assumed.push('lrdShare');
    if (lines[0] && !lines[0].out) out.lease = { net: lines[0].counted, sharePct: s.pct, assumed: s.assumed };
  }
  const allowed = waysFor(i.loan).filter((id) => !bl || BULLET_WAYS.includes(id)), f = factsOf(i);
  for (const id of allowed) { const a = wayRule(id).asks; if (a && f[a] === undefined) out.needs[id] = a; }
  if (!lines.length) return done(out);
  // Income all of a kind no lender counts (cash) is said, never left without a word (the ticks gate nothing, ELIG23 point 4).
  if (lines.every((l) => l.out === 'cash')) out.nothingCounts = true;

  // The longest the loan may run: by the loan, the tenure asked, and the last month any income counts (for lease rental
  // discounting, the lease's months left).
  // A pension loan has no longest of its own: the tenure asked, bounded by the exit age asked (D-POL-55); left blank, the
  // exit age alone bounds it (Rahul, 06-12-2026: "must suggest maximum if nothing entered").
  const asked = ok(i.years) && i.years > 0 ? i.years * 12 : undefined;
  const ends_ = lines.filter((l) => l.counted > 0).map((l) => l.to);
  const byExit = ends_.length && ends_.every((x) => x !== undefined) ? Math.max(...(ends_ as number[])) : undefined;
  const byLoan = rule?.maxYears !== undefined ? rule.maxYears * 12 : rule?.pension ? asked ?? byExit : undefined;
  const longest = Math.min(...[rule?.maxYears !== undefined ? rule.maxYears * 12 : undefined, byExit].filter(ok));
  if (Number.isFinite(longest)) out.longest = longest;
  // Before the loan or the ages are known, the room of the first month still shows.
  const H = Math.min(...[byLoan, asked, byExit].filter(ok), 12 * 100);
  const L = layout(i, lines, Math.max(H, M + 1), M);
  const s0 = L.at(M + 1);
  Object.assign(out, { counted: s0.income, keep: s0.keep, running: lrd ? 0 : i.running, room: s0.room, free: s0.income - s0.keep - (lrd ? 0 : s0.running) });
  if (s0.income > 0 && s0.room <= 0) out.noRoom = true;
  if (byLoan !== undefined && byExit !== undefined) {
    const sets = asked !== undefined && asked <= Math.min(byLoan, byExit) ? 'asked' : byExit < byLoan || (rule?.pension && asked === undefined) ? (lrd ? 'lease' : 'exit') : 'loan';
    out.horizon = { months: H, byLoan, asked, byExit, sets };
    if (H <= M) out.noTenure = true;
  }
  if (!out.horizon || out.noTenure || i.ratePct === undefined || missing.includes('build')) return done(out);

  out.stretches = stretchesOf(L).filter((x) => x.to > M);
  const r = i.ratePct / 1200, interest = waits ? i.build?.interest : undefined;
  // Part repaid at retirement: when an old-scheme pension counts, from the month after the earliest such retirement.
  const pensions = lines.filter((l) => l.kind === 'oldPension' && l.counted > 0);
  let ret: RetireAt | undefined;
  if (pensions.length && allowed.includes('retire')) {
    const sh = retireShare(i);
    const R = Math.min(...pensions.map((l) => l.from - 1));
    // The lump sums of the pensions commuted at that retirement (another applicant's, later, is not to hand then).
    const lump = pensions.filter((l) => l.from - 1 === R).reduce((x, l) => x + (l.pension?.lump ?? 0), 0);
    ret = { R, p: sh.pct / 100, ...(ok(i.benefits) && i.benefits >= 0 ? { benefits: i.benefits } : {}), lump };
    if (sh.assumed) out.assumed.push('retireShare');
  }
  // Today's pay stands for the last only when the pension is worked from the pay; the slabs only when no rate is typed.
  if (pensions.some((l) => l.pension?.by === 'pay')) out.assumed.push('lastPay');
  if (pensions.some((l) => l.pension && l.pension.taxPct === undefined)) out.assumed.push('pensionTax');
  // A pension loan (D-POL-55): the pension, its tax and the take-home said; ours and the slabs are stated assumptions.
  const pl = pensionLoan ? lines[0]?.pension : undefined;
  if (pensionLoan && pl) {
    const k = pensionKeep(i);
    if (pensionsTax(pensionsOf(i)).untyped) out.assumed.push('pensionTax');
    if (!k.own) out.assumed.push('pensionKeep');
    out.pension = { gross: pl.gross, tax: pl.tax / 12, ...(pl.taxPct !== undefined ? { taxPct: pl.taxPct } : {}), ratePct: pl.ratePct, keep: k.keep, own: k.own,
      ...(lines[0].exitAge !== undefined ? { exitAge: lines[0].exitAge } : {}) };
  }
  const raw = rawWays(L, r, interest, f, allowed, ret, bl);
  const rate: number = i.ratePct;
  const fit = (id: WayId, x: Raw): Way | undefined => {
    // One tier is the one EMI: tiers only when they cut the loan into two or more.
    if ((id === 'tiered' || id === 'ends') && (!x.cuts || x.cuts.length < 2)) return undefined;
    const w = fitWay(id, x, L, rate, interest, f, undefined, ret, bl);
    if (!w) return undefined;
    // Over the asset's limit: the way at the limit, saying what the income alone carries.
    if (cap && w.largest > cap.amount) {
      const c = fitWay(id, x, L, rate, interest, f, cap.amount, ret, bl);
      if (c) { c.capped = true; c.carries = w.largest; return c; }
    }
    return w;
  };
  for (const id of WAYS) {
    const x = raw[id];
    if (!x || !allowed.includes(id)) continue;
    const w = fit(id, x);
    if (w) out.ways[id] = w;
  }
  // Tiers that add nothing (the interest paid till possession, or the asset's limit, holds every way alike) are not a way
  // of their own.
  if (out.ways.tiered && out.ways.emi && out.ways.tiered.largest <= out.ways.emi.largest) delete out.ways.tiered;
  // One EMI and each count of tiers that carries more than the count before it (EL-13): the borrower picks among them.
  const byCount: Way[] = [];
  if (out.ways.tiered && raw.byCount) {
    const counts: TierCount[] = [];
    const row = (count: number, w: Way): TierCount => ({ count, largest: w.largest, interest: w.interest, first: w.first, last: w.last, instalments: w.instalments });
    if (out.ways.emi) counts.push(row(1, out.ways.emi));
    for (let k = 2; k < raw.byCount.length; k++) {
      const x = raw.byCount[k];
      const w = x && fit('tiered', x);
      if (!w || (counts.length && w.largest <= counts[counts.length - 1].largest)) continue;
      byCount[k] = w;
      counts.push({ ...row(k, w), ...(out.ways.emi ? { more: w.largest - out.ways.emi.largest } : {}) });
    }
    if (counts.filter((c) => c.count > 1).length) { out.counts = counts; out.byCount = Object.fromEntries(byCount.map((w, k) => [k, w]).filter(([, w]) => w)); }
  }
  // The count the borrower picked is the tiered way shown, and the one the ends are weighed against.
  const pick = i.repay;
  // Unpicked, the fewest tiers that carry the most: a count that adds nothing (held at the asset's limit) is not offered.
  const most = out.counts?.[out.counts.length - 1].count;
  if (typeof pick === 'number' && pick >= 2 && byCount[pick]) out.ways.tiered = byCount[pick];
  else if (most && most >= 2 && byCount[most]) out.ways.tiered = byCount[most];
  // Tiers at a running loan's end are an option beside the tiers by exit age: shown only when they add to them (EL-9).
  const weigh = out.ways.tiered ?? out.ways.emi, en = out.ways.ends;
  if (en && (!weigh || en.largest <= weigh.largest)) delete out.ways.ends;
  else if (en && weigh) {
    const more = en.largest - weigh.largest, morePct = (more / weigh.largest) * 100;
    const freed = (i.loan === 'lrd' ? [] : i.ends ?? []).filter((x) => ok(x.emi) && x.emi > 0 && ok(x.monthsLeft) && x.monthsLeft + 1 > M && x.monthsLeft < en.months)
      .map((x) => ({ emi: x.emi as number, month: (x.monthsLeft as number) + 1 })).sort((a, b) => a.month - b.month);
    out.ends = { against: out.ways.tiered ? 'tiered' : 'emi', more, morePct, moreInterest: en.interest - weigh.interest, recommended: morePct >= TIERS.endsFromPct, freed };
  }
  const e = out.ways.emi, t = out.ways.tiered;
  if (!e && !t) out.noRoom = true;
  if (e && t && t.largest > e.largest) {
    out.more = t.largest - e.largest;
    out.morePct = (out.more / e.largest) * 100;
    out.moreInterest = t.interest - e.interest;
  }
  out.main = t && (!e || (out.morePct ?? 0) >= TIERS.mainFromPct) ? 'tiered' : e ? 'emi' : undefined;
  // The borrower's pick leads over the rule (EL-13): one EMI, a count of tiers, or the tiers at a running loan's end.
  const picked: WayId | undefined = typeof pick === 'string' ? pick : pick === 1 ? 'emi' : typeof pick === 'number' && pick >= 2 ? 'tiered' : undefined;
  // Part repaid at retirement leads when it carries more than the way that would lead: it is the lender's structure for a
  // pension under the old scheme (Rahul, 01-12-2026); when it adds nothing it is not a way of its own, as tiers.
  const rw = out.ways.retire;
  if (rw && rw.largest > Math.max(out.ways.emi?.largest ?? 0, out.ways.tiered?.largest ?? 0)) out.main = 'retire';
  else if (rw) delete out.ways.retire;
  // The borrower's pick leads over both rules (ELIG8): any way there is.
  if (picked && out.ways[picked]) { out.main = picked; out.chosen = true; }
  if (out.main) {
    const m = out.ways[out.main]!;
    const first = m.schedule.rows.find((row) => row.k === M + 1)?.paid ?? 0;
    out.split = { keep: s0.keep, running: s0.running, emi: first, left: s0.income - s0.keep - (lrd ? 0 : s0.running) - first, income: s0.income, keepBy: keepBy(i, s0.income) };
    if (s0.income > 0) out.foir = ((s0.running + first) / s0.income) * 100;
    out.carries = m.carries ?? m.largest;
    if (cap) out.limit = m.capped ? 'property' : 'income';
  }

  // The loan wanted: against the main way's loan; its EMI over the one-EMI tenure (or the longest), and when it does not
  // fit, the income counted a month that would carry it in that tenure's tightest month.
  if (ok(i.wanted) && i.wanted > 0) {
    const T = e?.months ?? L.H;
    const p: Plan = { amount: i.wanted, ratePct: i.ratePct, tenureMonths: T, holidayMonths: M, every: 1, kind: 'emi', ...(M > 0 ? { holidayInterest: interest } : {}) };
    const s = repaymentSchedule(p);
    if (isSchedule(s)) {
      // With bullets, the EMI repays only what the bullets in its months leave: (loan ÷ hol − their worth) ÷ a(n), up to the rupee.
      const v = 1 / (1 + r), hol = M > 0 && interest === 'added' ? Math.pow(v, M) : 1;
      const pvb = !bl ? 0 : bl.mids.reduce((x, b) => x + (b.m <= T ? b.B * Math.pow(v, b.m - M) : 0), 0) + bl.end * Math.pow(v, T - M);
      const emi = bl ? Math.ceil(Math.max(0, i.wanted / hol - pvb) / annuityFactor(r, T - M) - 1e-9) : s.first;
      // The loan's months of equal room, merged (MEND1c: the check draws them against the EMI); the tightest the first lowest.
      const stretches: Stretch[] = [];
      for (let k = M + 1; k <= T; k++) {
        const x = L.at(k), last = stretches[stretches.length - 1];
        if (last && last.room === x.room && last.income === x.income && last.running === x.running) last.to = k;
        else stretches.push({ ...x });
      }
      let low = L.at(M + 1);
      for (let k = M + 1; k <= T; k++) { const x = L.at(k); if (x.room < low.room) low = x; }
      const main = out.main ? out.ways[out.main]! : undefined;
      const need = emi + low.running;
      // A pension loan: the gross pension a month that would carry it, after its tax and the take-home (D-POL-55).
      const k = pensionLoan ? pensionKeep(i) : undefined;
      const incomeNeeded = Math.ceil((ok(i.foirShift) && i.foirShift !== 0 ? incomeShifted(i, need) : lrd ? need / (leaseShare(i).pct / 100) : pl && k ? pensionFor(need, pl.taxPct ?? (pensionsTax(pensionsOf(i)).untyped ? undefined : pl.ratePct), k.own ? k.keep : undefined) : incomeFor(need, ownKeep(i))) - 1e-6);
      const against = pl ? pl.gross : low.income;
      out.wanted = { amount: i.wanted, fits: Boolean(main && i.wanted <= main.largest), emi, months: T, need, incomeNeeded, ...(bl ? { bullets: pvb * hol } : {}),
        more: Math.max(0, Math.ceil(incomeNeeded - against - 1e-9)), income: against, running: low.running, stretches,
        interest: s.interest, ...(cap && i.wanted > cap.amount ? { overCap: true } : {}) };
      // The tiers for the loan wanted (UX-22.10, as the schedule's presets): each tier's room its surplus, the schedule's
      // `tierAim` holding the later tiers at their room for the lowest first EMI, the earlier ones for the least interest.
      const tw = out.ways.tiered;
      if (!bl && tw && tw.tiers.length > 1 && i.wanted <= tw.largest) {
        const base: Plan = { amount: i.wanted, ratePct: i.ratePct, tenureMonths: tw.months, holidayMonths: M, every: 1, kind: 'tiered', ...(M > 0 ? { holidayInterest: interest } : {}),
          tiers: tw.tiers.map((t) => ({ count: t.to - t.from + 1, surplus: Math.floor(t.room) })) };
        const aims: Partial<Record<TierAim, WantedTiers>> = {};
        for (const aim of ['firstLow', 'leastInterest'] as TierAim[]) {
          const q = tierAim(base, aim), x = 'needs' in q ? undefined : repaymentSchedule(q);
          if (!x || !isSchedule(x) || !x.tiers || x.shortfall) continue;
          // The last instalment takes what is left, a few rupees over its EMI at times: never over its tier's room.
          if (x.rows.some((row) => row.k > M && row.paid > Math.floor(tw.tiers.find((t) => row.k >= t.from && row.k <= t.to)?.room ?? Infinity))) continue;
          const g = growsOf(x.grows, M);
          aims[aim] = { tiers: x.tiers.map((t, j) => ({ from: t.from + M, to: t.to + M, emi: t.instalment, room: Math.floor(tw.tiers[j].room) })), interest: x.interest, first: x.first, vsEmi: x.interest - s.interest, ...(g ? { grows: g } : {}) };
        }
        // Near the largest loan the two aims meet, and the rupee each EMI is rounded by can leave the lowest first EMI costing
        // less interest too: one plan best on both counts is both (₹54 on ₹1.41 crore withheld the whole answer).
        const low1 = aims.firstLow, li = aims.leastInterest;
        if (low1 && li && low1.interest < li.interest && low1.first <= li.first) aims.leastInterest = low1;
        if (aims.firstLow || aims.leastInterest) out.wanted.aims = aims;
      }
      // Every other way for the loan wanted (ELIG15b, EL-19 point 6: the ways judged on the interest in all and the first
      // EMI on the loan asked), so that the three picks weigh them all. Not with bullets, as the aims.
      if (!bl) {
        const ways: Partial<Record<WayId, Way>> = {};
        for (const id of WAYS) {
          const x = raw[id], w0 = out.ways[id];
          if (id === 'emi' || (id === 'tiered' && out.wanted.aims) || !x || !w0 || i.wanted > w0.largest) continue;
          const w = fitWay(id, x, L, rate, interest, f, i.wanted, ret, undefined, true);
          if (w) ways[id] = w;
        }
        if (Object.keys(ways).length) out.wanted.ways = ways;
      }
    }
  }
  return done(out);
}

/** The largest loan at another rate (EL-1, the rate to drag; Rahul, EL-7 point 1: "Raising the rate of interest should
 * lower the max elegible loan amount"): the whole case solved again at the moved rate, so the loan moves first, down when
 * the rate rises and up when it falls, and its EMI and interest follow. The way is the one shown (the main way unless
 * another is asked); the asset's limit may hold the loan still while the income has room to spare. */
export interface AtRate {
  ratePct: number; way: WayId;
  largest: number; change: number;
  first: number; last: number; interest: number; interestChange: number;
  limit?: 'income' | 'property';
  schedule: Schedule; at: Eligibility;
}
export function atRate(input: EligInput, e: Eligibility, ratePct: number, way: WayId | undefined = e.main): AtRate | undefined {
  const w = way ? e.ways[way] : undefined;
  if (!way || !w || !ok(ratePct) || ratePct < 0) return undefined;
  const at = eligibility({ ...input, ratePct }), v = at.ways[way];
  if (!v) return undefined;
  return { ratePct, way, largest: v.largest, change: v.largest - w.largest, first: v.first, last: v.last, interest: v.interest,
    interestChange: v.interest - w.interest, ...(at.limit ? { limit: at.limit } : {}), schedule: v.schedule, at };
}

/** The steps of the map (Rahul, EL-2): each answer decides what is left. */
export type StepId = 'loan' | 'purpose' | 'lease' | 'price' | 'who' | 'applicant' | 'running' | 'letting' | 'property' | 'newLoan' | 'ways';
export type QuestionId = 'loan' | 'forWhom' | 'purpose' | 'ready' | 'moratorium' | 'interest'
  | 'leaseRent' | 'leaseTaxes' | 'leaseLeft' | 'leaseShare' | 'price' | 'months' | 'card' | 'rate' | 'fee' | 'joint'
  | 'dob' | 'profile' | 'retireAge' | 'gross' | 'deductions' | 'hasVariable' | 'variable' | 'hasBonus' | 'bonusAll3' | 'bonus'
  | 'profit' | 'depreciation' | 'all3' | 'itrTax' | 'itrTotal' | 'itrTaxPrior' | 'itrTotalPrior' | 'itrTaxPrior2' | 'itrTotalPrior2' | 'priorProfit' | 'priorDepreciation' | 'prior2Profit' | 'prior2Depreciation' | 'priorAmount' | 'prior2Amount' | 'basis' | 'hasMore' | 'hasOther' | 'amount' | 'taxes'
  | 'anyRunning' | 'emis' | 'loanType' | 'loanEmi' | 'loanEnds' | 'loanWho' | 'loanPays' | 'loanPart' | 'loanShare' | 'loanInBooks' | 'loanAmount' | 'loanBalance' | 'loanOpened' | 'loanName' | 'loanLeft' | 'plInterest' | 'profitYear'
  | 'letting' | 'home' | 'letValue' | 'value' | 'plot' | 'margin' | 'years' | 'wanted' | 'stepPct' | 'downPct' | 'balloonPct' | 'lump' | 'retirePct' | 'benefits' | 'commute' | 'commutePct' | 'repay'
  | 'pensionBy' | 'pensionTaxPct' | 'anyBullets' | 'bulletAmount' | 'bulletAt' | 'bulletMonth' | 'pension' | 'exitAge' | 'takeHome' | 'letRent'
  | 'name' | 'does' | 'streams' | 'interestPaid' | 'taxIn' | 'upkeep' | 'afford' | 'itrOther' | 'itrOtherPrior' | 'itrOtherPrior2' | 'own' | 'charges';
/* ELIG23: 'anyRunning' and 'loanWho' (point 7), 'deductions' and 'taxIn' (point 6) are no longer asked; kept in the type for
 * a page that still names them. */
export interface Question {
  id: QuestionId; step: StepId;
  /** The applicant (1 is the first), the income line (its place in their incomes) and its kind, or the running loan. */
  who?: number; line?: number; kind?: IncomeKind; loan?: number;
  /** A bullet's place in `bullets`. */
  bullet?: number;
  answered: boolean;
  /** Left blank, the answer still stands (an assumption shown, or less counted). */
  optional?: boolean;
}
export interface Step {
  id: StepId; who?: number; questions: Question[];
  /** Every question that is not optional is answered. */
  answered: boolean;
  /** An applicant at or past the exit: their income cannot carry the loan, and nothing more is asked about them. */
  past?: boolean;
}

/** The questions that apply to this case, in the user's order, each answered or open (Rahul, EL-2): a question shows only
 * while every answer before it leaves it applicable; an unanswered gate (the loan, for whom, the purpose, one applicant or
 * more) ends the list until it is answered. The page, the paper's "what we asked" and the site check read this list. */
export function questions(i: EligInput): Step[] {
  const steps: Step[] = [];
  const step = (id: StepId, who?: number): Step => { const s: Step = { id, ...(who ? { who } : {}), questions: [], answered: true }; steps.push(s); return s; };
  const ask = (s: Step, id: QuestionId, answered: boolean, more: Partial<Question> = {}) => {
    s.questions.push({ id, step: s.id, ...(s.who ? { who: s.who } : {}), answered, ...more });
    if (!answered && !more.optional) s.answered = false;
  };
  const amt = (n?: number) => ok(n) && n >= 0, pos = (n?: number) => ok(n) && n > 0;
  const finish = () => steps.filter((s) => s.questions.length);

  const s1 = step('loan');
  ask(s1, 'loan', Boolean(i.loan));
  if (!i.loan) return finish();
  const rule = loanRule(i.loan);
  if (rule.forWhom) { ask(s1, 'forWhom', Boolean(i.forWhom)); if (i.forWhom !== 'own') return finish(); }

  if (i.loan === 'nce') {
    const s = step('price'), n = i.noCost ?? {};
    ask(s, 'price', pos(n.price)); ask(s, 'months', monthsOk(n.months)); ask(s, 'rate', amt(i.ratePct)); ask(s, 'card', n.card !== undefined); ask(s, 'fee', amt(n.fee));
    return finish();
  }
  if (i.loan === 'home') {
    const s = step('purpose');
    ask(s, 'purpose', Boolean(i.purpose));
    if (!i.purpose) return finish();
    if (purposeRule(i.purpose).build) {
      ask(s, 'ready', monthOf(i.build?.ready) !== undefined || ok(i.build?.months));
      // Whether the EMIs wait for possession is asked before the interest till then, which only a wait calls for.
      ask(s, 'moratorium', i.build?.moratorium !== undefined);
      if (i.build?.moratorium) ask(s, 'interest', Boolean(i.build.interest));
    }
  }
  if (i.loan === 'lrd') {
    const s = step('lease'), l = i.lease ?? {};
    ask(s, 'leaseRent', pos(l.rent)); ask(s, 'leaseTaxes', amt(l.taxes)); ask(s, 'leaseLeft', pos(l.monthsLeft)); ask(s, 'leaseShare', pos(l.sharePct), { optional: true });
  } else {
    let n = 1;
    if (i.loan === 'pension') {
      // D-POL-55: the pensioner alone; the pension, its tax (blank: the slabs), the date of birth and the exit age asked.
      const s = step('applicant', 1), a = i.applicants[0], k = a ? a.incomes.findIndex((l) => l.kind === 'pension') : -1, l = k >= 0 ? a!.incomes[k] : undefined;
      const q = { line: Math.max(0, k), kind: 'pension' as IncomeKind };
      ask(s, 'dob', Boolean(a && knowsAge(a, i.today)));
      ask(s, 'pension', Boolean(l && pos(l.amount)), q);
      ask(s, 'pensionTaxPct', Boolean(l && taxPctOf(l) !== undefined), { ...q, optional: true });
      ask(s, 'exitAge', Boolean(a && pos(a.exitAge)));
    } else {
      const sw = step('who');
      ask(sw, 'joint', i.joint !== undefined);
      if (i.joint === undefined) return finish();
      n = i.joint ? Math.max(2, i.applicants.length) : 1;
      for (let w = 1; w <= n; w++) applicantSteps(i, w, step, ask);
    }
    // ELIG23 point 7 (Rahul, 18-12-2026): each applicant's EMIs paid now, asked of each (`emis`, answered by a loan of
    // theirs with its EMI, or 0: `noLoans`); each loan by its type, EMI (the one fact needed), end, share paid and books,
    // the rest optional. A case saved before answered "any running loans?" for all (`anyRunning`).
    const sr = step('running');
    let books = false;
    // "Yes" said for all with no loan typed yet: the first applicant's first loan is asked, as before.
    const rows: RunningLoan[] = i.anyRunning === true && !i.loans?.length ? [{}] : i.loans ?? [];
    for (let w = 1; w <= n; w++) {
      ask(sr, 'emis', i.anyRunning !== undefined || emisAnswered(i, w), { who: w });
      rows.forEach((l, k) => {
        if ((ok(l.who) && l.who >= 1 ? l.who : 1) !== w) return;
        const q = { loan: k, who: w };
        ask(sr, 'loanType', Boolean(l.type), { ...q, optional: true });
        // ELIG-BOOST: the borrower's own name for it, optional; blank, its type and number.
        ask(sr, 'loanName', Boolean(l.name?.trim()), { ...q, optional: true });
        // The last EMI's month may be skipped, save for a loan in the books, whose interest needs it (Rahul, 03-12-2026).
        ask(sr, 'loanEmi', pos(l.emi), q); ask(sr, 'loanEnds', monthOf(l.ends) !== undefined, { ...q, optional: l.inBooks !== true });
        // ELIG-BOOST: the EMIs left, for a borrower who knows the count and not the month.
        if (monthOf(l.ends) === undefined) ask(sr, 'loanLeft', amt(l.left), { ...q, optional: true });
        // Blank, the applicant pays all of it (`defaults.json` `runningShare`).
        // ELIG23 point 7: the share as a percent, blank 100; a saved case's pays and part are still asked back.
        if (l.pays && !ok(l.sharePct)) {
          ask(sr, 'loanPays', true, { ...q, optional: true });
          if (l.pays === 'part') ask(sr, 'loanPart', pos(l.part) && (!ok(l.emi) || (l.part as number) <= l.emi), q);
        } else ask(sr, 'loanShare', ok(l.sharePct) && l.sharePct > 0 && l.sharePct <= 100, { ...q, optional: true });
        // ELIG-BOOST: the balance today, for what closing it takes; a business's books ask it with the loan's terms.
        const payer = i.applicants[w - 1], terms = Boolean(payer && booksOf(payer) && l.inBooks && !plInterestOf(payer));
        if (!terms) ask(sr, 'loanBalance', amt(l.balance), { ...q, optional: true });
        if (!payer || !booksOf(payer) || plInterestOf(payer)) return;
        // Blank, its interest is not added back to the profit (less is counted).
        ask(sr, 'loanInBooks', l.inBooks !== undefined, { ...q, optional: true });
        if (!l.inBooks) return;
        books = true;
        ask(sr, 'loanAmount', pos(l.amount), q); ask(sr, 'loanBalance', amt(l.balance), q); ask(sr, 'loanOpened', monthOf(l.opened) !== undefined, q);
      });
      // ELIG-BOOST: the interest on running loans in the profit and loss, one figure a year, optional, once a loan and a
      // profit from books stand together; blank, each loan's terms give it, or nothing is added back.
      const a = i.applicants[w - 1];
      if (a?.incomes.some((l) => PROFIT.kinds.includes(l.kind) && !PRESUMPTIVE.includes(l.kind)) && rows.some((l) => (ok(l.who) && l.who >= 1 ? l.who : 1) === w && pos(l.emi))) ask(sr, 'plInterest', amt(a.plInterest), { who: w, optional: true });
    }
    if (books) ask(sr, 'profitYear', ok(i.profitYear), { optional: true });
    if (letsOn(i)) {
      const s = step('letting');
      ask(s, 'letting', i.letting !== undefined);
      if (i.letting) {
        // ELIG23 point 5: whether an applicant owns the home they live in, optional: it gates nothing, and the result says
        // when banks would want proof of it (`rentNeedsHome`).
        ask(s, 'home', Boolean(i.home), { optional: true });
        // EL-28 point 2: the rent expected, optional; blank, the market value gives it (4% a year).
        ask(s, 'letRent', pos(i.letRent), { optional: true }); if (!pos(i.letRent)) ask(s, 'letValue', pos(i.letValue));
      }
    }
  }
  if (rule.cost) {
    const s = step('property'), a = i.asset ?? {};
    ask(s, 'value', pos(a.value));
    if (i.purpose && purposeRule(i.purpose).cost === 'plot-build') ask(s, 'plot', pos(a.plot));
    ask(s, 'margin', amt(a.marginPct) && (a.marginPct as number) < 100);
    // DESK-ELIG: the money in hand and the charges, optional: they show whether the whole purchase is funded.
    if (buysOn(i)) { ask(s, 'charges', amt(i.charges), { optional: true }); ask(s, 'own', amt(i.own), { optional: true }); }
  }
  const sn = step('newLoan');
  // ELIG23 point 11: blank, the dated rate (`rateOf`, `defaults.json` `rateFill`).
  ask(sn, 'rate', amt(i.ratePct), { optional: true });
  // The tenure, optional for every loan: blank takes the longest (Rahul, 06-12-2026); the pension's take-home too (D-POL-55).
  ask(sn, 'years', pos(i.years), { optional: true });
  // EL-28 point 3: what the lender leaves the applicants a month, for every loan an income repays; blank, the rule.
  if (i.loan !== 'lrd') ask(sn, 'takeHome', amt(i.takeHome), { optional: true });
  ask(sn, 'wanted', pos(i.wanted), { optional: true });
  const sx = step('ways'), f = factsOf(i);
  // Bullets (ELIG7; Rahul, 03-12-2026), for every applicant: asked first; each one's amount and when, once asked for. With
  // bullets the ways are one EMI and the tiers, so the other ways' facts and the retire way's are not asked.
  const bullets = i.loan !== 'lrd' && i.loan !== 'pension';
  if (bullets) {
    ask(sx, 'anyBullets', i.anyBullets !== undefined, { optional: true });
    if (i.anyBullets) (i.bullets?.length ? i.bullets : [{}]).forEach((b, k) => {
      ask(sx, 'bulletAmount', pos(b.amount), { bullet: k });
      // When: at retirement, with the last EMI, or in a month ('month' until the month is typed, then 'YYYY-MM').
      ask(sx, 'bulletAt', Boolean(b.at), { bullet: k });
      if (b.at && b.at !== 'retire' && b.at !== 'end') ask(sx, 'bulletMonth', monthOf(b.at) !== undefined, { bullet: k });
    });
  }
  const shown = (id: WayId) => !(bullets && i.anyBullets) || BULLET_WAYS.includes(id);
  // One EMI or tiers, and how many (EL-13): asked once the answer offers a choice, two counts or more, or tiers at a running
  // loan's end; blank, the rule leads (tiers when they add 10% or more, at the fewest that carry the most).
  if (offersRepay(i)) ask(sx, 'repay', i.repay !== undefined, { optional: true });
  for (const id of waysFor(i.loan).filter(shown)) { const q = wayRule(id).asks as keyof Facts | undefined; if (q) ask(sx, q as QuestionId, f[q] !== undefined, { optional: true }); }
  // Part repaid at retirement: asked only when an old-scheme pension is given and the loan allows the way; blank, Rahul's 50%
  // stands and the benefits are not held against the sum repaid then.
  if (waysFor(i.loan).includes('retire') && shown('retire') && i.applicants.some((a) => a.incomes.some((l) => l.kind === 'oldPension' && ok(l.amount) && l.amount > 0))) {
    ask(sx, 'retirePct', retireShare(i).assumed === false, { optional: true });
    ask(sx, 'benefits', ok(i.benefits) && i.benefits > 0, { optional: true });
  }
  return finish();
}

/**
 * Each way to repay as one row (ELIG8, EL-14, Rahul 01-12-2026: "A with B's cost line, and the still screen too and C, D as
 * well"): one EMI and each count of tiers on its own, then the other ways, in the order of `WAYS`. A row carries its way,
 * what a tap sets (`pick`), all it repays (the loan and the interest over it), what it gives and costs against one EMI, and
 * the rows that beat it: a loan at least as large for no more interest, one of them strictly (the trade-off map's hollow dots).
 */
export interface WayRow {
  key: string; id: WayId; pick: number | WayId; way: Way; main: boolean;
  /** The one way worth asking a lender for: it adds the data's share or more to the one-EMI loan. */
  recommended?: boolean;
  repaid: number;
  vs?: { loan: number; interest: number; repaid: number; months: number };
  beaten: string[];
}
export function wayRows(e: Eligibility): WayRow[] {
  const rows: Omit<WayRow, 'vs' | 'beaten' | 'main'>[] = [];
  const add = (key: string, id: WayId, pick: number | WayId, w: Way | undefined) => { if (w) rows.push({ key, id, pick, way: w, repaid: w.largest + w.interest }); };
  for (const id of WAYS) {
    if (id === 'tiered' && e.counts) for (const c of e.counts) { if (c.count >= 2) add(`tiered-${c.count}`, 'tiered', c.count, e.byCount?.[c.count]); }
    else if (id === 'emi') add('emi', 'emi', 1, e.ways.emi);
    else add(id, id, id, e.ways[id]);
  }
  const one = e.ways.emi, main = e.main ? e.ways[e.main] : undefined;
  // The one way recommended (UX-104.2): a stepped one that adds the data's share or more to the one-EMI loan; both do, the
  // step at a running loan's end only when it adds that share again to the tiers by exit age.
  const adds = (r?: { way: Way }) => !!one && !!r && r.way.largest - one.largest >= (one.largest * TIERS.mainFromPct) / 100;
  const ends = rows.find((r) => r.id === 'ends'), byAge = rows.filter((r) => r.id === 'tiered').at(-1);
  const best = adds(ends) && (e.ends?.recommended || !adds(byAge)) ? ends : adds(byAge) ? byAge : undefined;
  return rows.map((r) => ({
    ...r,
    ...(r === best ? { recommended: true } : {}),
    main: !!main && r.id === e.main && (r.id !== 'tiered' || r.way.tiers.length === main.tiers.length),
    ...(one && r.id !== 'emi' ? { vs: { loan: r.way.largest - one.largest, interest: r.way.interest - one.interest, repaid: r.repaid - (one.largest + one.interest), months: r.way.months - one.months } } : {}),
    beaten: rows.filter((o) => o !== r && o.way.largest >= r.way.largest && o.way.interest <= r.way.interest
      && (o.way.largest > r.way.largest || o.way.interest < r.way.interest)).map((o) => o.key),
  }));
}

/** A month's figure as a year's, and a year's as a month's (ELIG13, Rahul 08-12-2026: "It should be made clear whether we
 * are asking for monthly or annual"): the sheet says the other period under a money box. */
export const otherPeriod = (amount: number, per: 'month' | 'year') => (per === 'month' ? amount * 12 : amount / 12);

/** What matters most to the borrower on the loan asked (EL-19, EL-21): the largest loan, the least interest in all, or the
 * lowest first EMI. A pick among plans the engine already worked out; it changes no figure. */
export type Matters = 'loan' | 'interest' | 'first';
/** One plan for the loan asked: one EMI, the main tiers held for an aim, or another way (ELIG15b). `least`, `lowest`,
 * `most`: the least interest, the lowest first EMI and the most interest among the plans (each only when the plans differ
 * on it). `last`: the last EMI where it differs from the first; `atRetire`, `balloon`, `lump`: a sum the way repays
 * apart from the EMIs (at retirement from the benefits, with the last EMI, at the end). */
export interface AskedPlan { key: WayId | TierAim; first: number; interest: number; months: number; vsEmi: number; tiers?: WantedTiers['tiers']; grows?: Grows;
  last?: number; atRetire?: number; balloon?: number; lump?: number;
  least: boolean; lowest: boolean; most: boolean }
/** The plans for the loan asked and the one the pick takes (Rahul, 08-12-2026: the answer follows what matters most; the
 * lowest first EMI is offered, said to cost the most interest). Undefined while no loan is asked or it does not fit. With
 * 'loan', or no pick, the plan is one EMI, as before. */
export function askedPlans(e: Eligibility, matters?: Matters): { plans: AskedPlan[]; pick: AskedPlan } | undefined {
  const w = e.wanted;
  if (!w || !w.fits) return undefined;
  const raw: Omit<AskedPlan, 'least' | 'lowest' | 'most'>[] = [{ key: 'emi', first: w.emi, interest: w.interest, months: w.months, vsEmi: 0 }];
  for (const key of ['leastInterest', 'firstLow'] as TierAim[]) {
    const a = w.aims?.[key];
    if (!a || raw.some((p) => p.key !== 'emi' && p.first === a.first && p.interest === a.interest)) continue;
    raw.push({ key, first: a.first, interest: a.interest, months: a.tiers[a.tiers.length - 1].to, vsEmi: a.vsEmi, tiers: a.tiers, ...(a.grows ? { grows: a.grows } : {}) });
  }
  // Each other way (ELIG15b), in the ways' order: a level a tier for tiers and part repaid at retirement.
  for (const id of WAYS) {
    const x = w.ways?.[id];
    if (!x || raw.some((p) => p.first === x.first && p.interest === x.interest)) continue;
    const level = id === 'tiered' || id === 'ends' || id === 'retire';
    raw.push({ key: id, first: x.first, interest: x.interest, months: x.months, vsEmi: x.interest - w.interest,
      ...(level ? { tiers: x.tiers.map((t) => ({ from: t.from, to: t.to, emi: t.first, room: Math.floor(t.room) })) } : (id === 'principal' || id === 'step' || id === 'down') && x.last !== x.first ? { last: x.last } : {}),
      ...(x.retire ? { atRetire: x.retire.prepaid } : {}), ...(x.balloon ? { balloon: x.balloon } : {}), ...(x.lump ? { lump: x.lump } : {}),
      ...(x.grows ? { grows: x.grows } : {}) });
  }
  const lo = Math.min(...raw.map((p) => p.interest)), hi = Math.max(...raw.map((p) => p.interest)), f = Math.min(...raw.map((p) => p.first));
  const differ = hi > lo, firsts = raw.some((p) => p.first > f);
  const plans = raw.map((p) => ({ ...p, least: differ && p.interest === lo, most: differ && p.interest === hi, lowest: firsts && p.first === f }));
  const pick = matters === 'interest' ? plans.find((p) => p.interest === lo)! : matters === 'first' ? plans.find((p) => p.first === f)! : plans[0];
  return { plans, pick };
}

/** The answer offers a choice of repayment (EL-13): one EMI beside a count of tiers, two counts, or tiers at a running loan's end. */
export function offersRepay(i: EligInput): boolean {
  try {
    const e = eligibility({ ...i, repay: undefined });
    return (e.counts?.length ?? 0) >= 2 || Boolean(e.ends && e.ways.ends);
  } catch { return false; }
}

/** One applicant's card (the map's step 4; ELIG10, UX-20.16 to 18, Rahul 06-12-2026): the date of birth, the name and what
 * they do (both optional), then every income stream they have, each with the age it lasts to and two ticks, verifiable and
 * continuous; then each stream ticked both, its figures in turn. An applicant whose streams have all ended is said at once
 * and asked nothing more. */
function applicantSteps(i: EligInput, w: number, step: (id: StepId, who?: number) => Step, ask: (s: Step, id: QuestionId, answered: boolean, more?: Partial<Question>) => void) {
  const a: Applicant = i.applicants[w - 1] ?? { incomes: [] };
  const s = step('applicant', w);
  const amt = (n?: number) => ok(n) && n >= 0, pos = (n?: number) => ok(n) && n > 0;
  ask(s, 'dob', knowsAge(a, i.today));
  ask(s, 'name', Boolean(a.name?.trim()), { optional: true });
  ask(s, 'does', Boolean(a.does?.trim()), { optional: true });
  const picked = streamsAnswered(a, i.simple);
  ask(s, 'streams', picked);
  if (!picked) return;
  if (i.simple) { simpleAsks(a, s, ask); return; }
  // Every stream has ended (each through the month the applicant turns the age it lasts to): nothing to count.
  const live = a.incomes.filter((l) => ticksFor(l.kind));
  const left = (l: IncomeLine) => { const e = exitOf(a, l); return !ok(e) || !knowsAge(a, i.today) ? undefined : a.dob ? monthsToExit(a.dob, e, i.today) : Math.max(0, (e - (a.age as number)) * 12); };
  if (live.length && live.every((l) => left(l) === 0)) { s.past = true; return; }
  a.incomes.forEach((l, k) => {
    const q = { line: k, kind: l.kind };
    if (l.kind === 'addback' || l.kind === 'future' || l.kind === 'lease') return;
    // Cash never counts: its figure is asked only to be said, never needed.
    if (l.kind === 'cash') { ask(s, 'amount', pos(l.amount), { ...q, optional: true }); return; }
    // ELIG23 point 5: the two years before of an income whose latest year counts (a salary, its variable pay, rent, a
    // pension), each optional, for the paper.
    const before = () => { if (!pos(l.amount)) return; ask(s, 'priorAmount', amt(l.prior?.amount), { ...q, optional: true }); if (amt(l.prior?.amount)) ask(s, 'prior2Amount', amt(l.prior2?.amount), { ...q, optional: true }); };
    if (l.kind === 'salary') {
      // ELIG23 point 6: the deductions are the applicant's other deductions, asked with the year's income tax below.
      ask(s, 'gross', pos(l.amount), q);
      before();
      // Variable pay and a bonus are streams of their own (ELIG10); a salary typed before them still asks them here.
      if (l.hasVariable !== false) { ask(s, 'hasVariable', l.hasVariable !== undefined, q); if (l.hasVariable) ask(s, 'variable', amt(l.variable), q); }
      if (l.hasBonus !== false) {
        ask(s, 'hasBonus', l.hasBonus !== undefined, q);
        if (l.hasBonus) { ask(s, 'bonusAll3', l.bonus?.all3 !== undefined, q); if (l.bonus?.all3) ask(s, 'bonus', amt(l.bonus.amount), q); }
      }
    } else if (PROFIT.kinds.includes(l.kind)) {
      // PROVE3: a nil or a loss typed answers it: there is no profit to count, so its depreciation, ITR and year before are not asked.
      if (ok(l.amount) && l.amount <= 0) { ask(s, 'profit', true, q); return; }
      ask(s, 'profit', pos(l.amount), q);
      // Section 44AD: depreciation is deemed allowed in the income declared, never asked.
      if (!PRESUMPTIVE.includes(l.kind)) ask(s, 'depreciation', amt(l.depreciation), q);
      // ELIG11 (UX-22.7), ELIG17: the two years before, each given by typing its profit (never a yes or no between the
      // figures); once one is given, the borrower's pick of the years. Each year's ITR tax is the applicant's, asked last.
      ask(s, 'priorProfit', priorGiven(l), { ...q, optional: true });
      if (priorGiven(l)) {
        if (!PRESUMPTIVE.includes(l.kind)) ask(s, 'priorDepreciation', amt(l.prior?.depreciation), q);
        ask(s, 'prior2Profit', prior2Given(l), { ...q, optional: true });
        if (prior2Given(l) && !PRESUMPTIVE.includes(l.kind)) ask(s, 'prior2Depreciation', amt(l.prior2?.depreciation), q);
        ask(s, 'basis', l.basis !== undefined && (l.basis !== 'avg3' || prior2Given(l)), q);
      }
    } else if (l.kind === 'oldPension') {
      // A guaranteed pension (Rahul, 03-12-2026): typed as the pension a month or as the last basic pay + DA, asked first;
      // whether part is commuted (ELIG6, D-POL-37); its tax in % if known (blank: the slabs, said at the question).
      ask(s, 'pensionBy', Boolean(l.pensionBy), q);
      ask(s, 'amount', pos(l.amount), q);
      if (pos(l.amount)) {
        ask(s, 'commute', l.commute !== undefined, q);
        if (l.commute) ask(s, 'commutePct', commuteOf(l) !== undefined, q);
        ask(s, 'pensionTaxPct', taxPctOf(l) !== undefined, { ...q, optional: true });
      }
    } else {
      ask(s, 'amount', pos(l.amount), q);
      // Interest earned less interest paid on money borrowed (ELIG10): the interest paid asked, 0 when none.
      if (l.kind === 'interest') ask(s, 'interestPaid', amt(l.paid), q);
      // ELIG11 (UX-22.7): an income a year, its two years before, each optional; once one is given, the borrower's pick.
      if (yearsAsked(l.kind) && pos(l.amount)) {
        ask(s, 'priorAmount', amt(l.prior?.amount), { ...q, optional: true });
        if (amt(l.prior?.amount)) {
          ask(s, 'prior2Amount', amt(l.prior2?.amount), { ...q, optional: true });
          ask(s, 'basis', l.basis !== undefined && (l.basis !== 'avg3' || amt(l.prior2?.amount)), q);
        }
      } else if (priorAsked(l.kind)) before();
      if (incomeRule(l.kind).counts === 'rent') {
        ask(s, 'taxes', amt(l.taxes), { ...q, optional: true });
        ask(s, 'upkeep', amt(l.upkeep), { ...q, optional: true });
      }
    }
  });
  // D-POL-63 (Rahul, 08-12-2026: "For each year Ask tax deduction once at the end and tax deduction is not per inform
  // stream"): after the incomes, each year's ITR tax, and its gross total income once the tax is above nil (ELIG6c,
  // D-POL-40): the last ITR's once an income from it counts, an earlier year's once a profit above nil is given for it.
  // ELIG23 point 6 (Rahul, 18-12-2026): with a salary, the other deductions from salary each year (NPS, EPF, PF, professional
  // tax) under the tax: the latest year's needed, the years before optional. A case saved before with each salary's
  // deductions typed asks neither (`oldDeductions`).
  const pay = a.incomes.some((l) => l.kind === 'salary' && pos(l.amount) && !oldDeductions(a, l));
  const itrOf = (tax: QuestionId, total: QuestionId, y?: ItrYear) => { ask(s, tax, amt(y?.tax)); if (pos(y?.tax)) ask(s, total, pos(y?.total)); };
  if (itrCounted(a) > 0) { itrOf('itrTax', 'itrTotal', a.itr); if (pay) ask(s, 'itrOther', amt(a.itr?.other)); }
  if (priorCounted(a, 1) > 0) { itrOf('itrTaxPrior', 'itrTotalPrior', a.itrPrior); if (pay) ask(s, 'itrOtherPrior', amt(a.itrPrior?.other), { optional: true }); }
  if (priorCounted(a, 2) > 0) { itrOf('itrTaxPrior2', 'itrTotalPrior2', a.itrPrior2); if (pay) ask(s, 'itrOtherPrior2', amt(a.itrPrior2?.other), { optional: true }); }
}
/** ELIG23 point 5: the incomes whose two years before are asked (every income save future rent, a lease, cash, interest
 * added back and the old scheme's pension, which is not paid yet). A profit's are its own questions; an income a year's
 * make the borrower's pick in Expert (`yearsAsked`); the rest count their latest year. */
export const priorAsked = (k: IncomeKind) => !['future', 'lease', 'cash', 'addback', 'oldPension'].includes(k);

/** The Simple way's questions for an applicant (ELIG22, D-UX-449; ELIG23 points 5 and 6): each income's figure for the
 * latest year and the two years before, each optional (they make the average of the years typed for every income but
 * salary, variable pay, bonus and rent, which count their latest year); a profit's depreciation each year it is typed; one
 * income tax a year, the latest year's and, once a year before is typed for an income it averages, that year's, with the
 * salary's other deductions beside it (optional, blank nil: `otherNil`). No ticks, no choice of years, no total income,
 * no interest paid, no rent's taxes or upkeep, no variable pay: Professional asks those. A guaranteed pension is asked as
 * in Expert. */
function simpleAsks(a: Applicant, s: Step, ask: (s: Step, id: QuestionId, answered: boolean, more?: Partial<Question>) => void) {
  const amt = (n?: number) => ok(n) && n >= 0, pos = (n?: number) => ok(n) && n > 0;
  let prior = false, prior2 = false;
  a.incomes.forEach((l, k) => {
    const q = { line: k, kind: l.kind };
    if (l.kind === 'addback' || l.kind === 'future' || l.kind === 'lease') return;
    if (l.kind === 'cash') { ask(s, 'amount', pos(l.amount), { ...q, optional: true }); return; }
    if (l.kind === 'oldPension') {
      ask(s, 'pensionBy', Boolean(l.pensionBy), q);
      ask(s, 'amount', pos(l.amount), q);
      if (pos(l.amount)) {
        ask(s, 'commute', l.commute !== undefined, q);
        if (l.commute) ask(s, 'commutePct', commuteOf(l) !== undefined, q);
        ask(s, 'pensionTaxPct', taxPctOf(l) !== undefined, { ...q, optional: true });
      }
      return;
    }
    if (!simpleCounts(l.kind)) { ask(s, 'amount', pos(l.amount), q); return; }
    const profit = PROFIT.kinds.includes(l.kind), latest = SIMPLE.latestOnly.includes(l.kind) || SIMPLE.taxLatest.includes(l.kind);
    if (profit) {
      if (ok(l.amount) && l.amount <= 0) { ask(s, 'profit', true, q); return; }
      ask(s, 'profit', pos(l.amount), q);
      if (!PRESUMPTIVE.includes(l.kind)) ask(s, 'depreciation', amt(l.depreciation), q);
      ask(s, 'priorProfit', priorGiven(l), { ...q, optional: true });
      if (priorGiven(l)) {
        prior = true; if (!PRESUMPTIVE.includes(l.kind)) ask(s, 'priorDepreciation', amt(l.prior?.depreciation), q);
        ask(s, 'prior2Profit', prior2Given(l), { ...q, optional: true });
        if (prior2Given(l)) { prior2 = true; if (!PRESUMPTIVE.includes(l.kind)) ask(s, 'prior2Depreciation', amt(l.prior2?.depreciation), q); }
      }
      return;
    }
    ask(s, l.kind === 'salary' ? 'gross' : 'amount', pos(l.amount), q);
    // ELIG23 point 5: the two years before of every income, optional; a salary's and rent's only enter those
    // years' income for the tax, any other's make the average; a bonus's, without that year's tax (ELIG-BOOST).
    if (pos(l.amount)) {
      ask(s, 'priorAmount', amt(l.prior?.amount), { ...q, optional: true });
      if (amt(l.prior?.amount)) {
        if (!latest) prior = true;
        ask(s, 'prior2Amount', amt(l.prior2?.amount), { ...q, optional: true });
        if (!latest && amt(l.prior2?.amount)) prior2 = true;
      }
    }
  });
  // One income tax a year (and with a salary, the other deductions from it, optional: blank, nil, `otherNil`): the latest
  // year's, and each year before an income averages.
  const [t0, t1, t2] = simpleTotals(a), pay = a.incomes.some((l) => l.kind === 'salary' && pos(l.amount));
  if (t0 > 0) ask(s, 'itrTax', amt(a.itr?.tax));
  if (pay) ask(s, 'itrOther', amt(a.itr?.other), { optional: true });
  if (prior && t1 > 0) { ask(s, 'itrTaxPrior', amt(a.itrPrior?.tax)); if (pay) ask(s, 'itrOtherPrior', amt(a.itrPrior?.other), { optional: true }); }
  if (prior2 && t2 > 0) { ask(s, 'itrTaxPrior2', amt(a.itrPrior2?.tax)); if (pay) ask(s, 'itrOtherPrior2', amt(a.itrPrior2?.other), { optional: true }); }
}

/** The streams question is answered (ELIG10): at least one stream picked (its ticks optional, ELIG23 point 4), and the
 * retirement age when a salary (its variable pay, its bonus) or a guaranteed pension after retirement is among them. */
export function streamsAnswered(a: Applicant, _simple = false): boolean {
  const picked = a.incomes.filter((l) => l.kind !== 'addback' && l.kind !== 'future' && l.kind !== 'lease');
  if (!picked.length) return false;
  const retires = picked.some((l) => incomeRule(l.kind).exit === 'retire' || l.kind === 'oldPension');
  return !retires || (ok(a.retireAge) && a.retireAge > 0) || (Boolean(a.noRetire) && !picked.some((l) => l.kind === 'oldPension'));
}
