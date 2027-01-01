/**
 * The project report page's logic, apart from the page (as dscr/model.ts): typed text to the engine's input, and its
 * report to tables in words, with the engine's exact figures beside them for the Excel copy. The page and the document
 * show the same tables. Pure, no DOM. Figures: engine/report.ts only (with dscr.ts for profit, tax and DSCR).
 */
import { drawsAt, drawsOf, type DrawText } from '../LoanDraws';
import { borrowerOf, taxByWho, taxedAsBooked } from '../../../engine/tax';
import type { CoverStyle, Trade } from '../doc/cover-art';
import { SHARED } from '../words';
import { partnersIn, type PartnersText } from '../partners-in';
import { duesIn, duesYears, type DuesText } from '../dues-in';
import { fyRange } from '../../../engine/dscr';
import type { Filing, LevelId } from '../../../engine/report-compose';
import type { OwnChapter, TextEdit } from '../../../engine/report-own';
import { ALL_ANSWERED, questionsLeft, verdictWords } from '../verdict';
import { firstRun, ASSUMED_SET, ASSUMPTIONS, SHORTEST_EMIS, TENURE_NEED, TENURE_SHORT, COST_HEADS, HEADS, costsOf, MUDRA, PMEGP, REPORT_REVIEW_BY, limitAboveGap, mudraLevel, mudraShort, PMFME, projectReport, workedLimit, workingCapitalAsk, WORKING_CAPITAL, type AboveGap, type Activity, type Area, type Category, type HeadId, type Report, type ReportInput, type ReportYear } from '../../../engine/report';
import { parseAmount, parseMonth } from '../../../engine/parse';
import { primarySecurity, type Primary } from '../../../engine/security';
import { quoted } from '../../../engine/quotes';
import { LEVELS, collateralNeeded, diagnose, levelFor, partCure, type Levels, type RatioCheck, type RatioId } from '../../../engine/ratios';
import { ratioRows, type RatioRow } from '../../../engine/ratio-set';
import { carry, type Carry, type CloserId } from '../../../engine/capacity';
import { fixOf } from '../../../engine/fix';
import { makeViable, type Longer, type Outcome } from '../../../engine/viable';
import { AS_TYPED, LEVER_IDS, makePlan, salesByPrice, withLevers, type LeverId, type Levers } from '../../../engine/plan';
import { CAUSE_OF, makeWork, plantMachinery, type Cause, type Change, type Way as WorkWay, type WayId } from '../../../engine/work';
import { SOLVE, solve, type PlanId, type Solution } from '../../../engine/solve';
import { OPERATING, operatingOf, type Operating } from '../../../engine/operating';
import { barsOf, causeOf, lockedMoves, verdictOf as benchCount, type Bar, type LockId } from '../../../engine/mend';
import { compareRepayments, periodOf, type Way } from '../../../engine/repayment';
import { reportMisfits, type ReportMisfit } from '../../../engine/report-links';
import { monthText, scheduleView, type RepaymentWay, type ScheduleView } from '../worked/schedule';
import { PERIOD_MONTHS, STEPPED, ScheduleRefused, emisOf, fyAfter, instalmentsIn, stepOf, type HolidayInterest, type LoanTerms } from '../../../engine/loan';
import { termsOfCard, type LoanCard } from '../dscr/worked';
import { lossesOfText, lossesTyped, type LossesText } from '../losses-in';
import { breaksView, iscrView, lenderLine, runningOf, targetText, type IscrView, type LenderLine, type ReachView } from '../dscr/model';
import { broughtIn } from '../../../engine/officer';
import { WHAT_IF, caseRow, lenderReadings, moved } from '../../../engine/what-if';
import { LEVER_REFUSED, groupRatio, leverFix, leverOf, leverText, leversSet, loanText, minus, plainNumber, scenarioName, type LeverBad, signedPct, type ScenarioChange, type ScenarioText, type ScenarioView, type ScenariosView } from '../worked/scenarios';
import { LENDER } from '../../../engine/lender';
import { BORROWERS, LOSS_LINES, type SetOffYear } from '../../../engine/tax';
import { apart, inr, lakhCrore, saidApart } from '../../../engine/util';
import { rupees as rupeeText } from '../money';
import { ratio as sidedText, type CauseView } from '../worked/Mend';
import { lentFor, reviewSums } from '../../../engine/report-review';
import { GOING_RATE, LOAN_SHARE, isFarm, loanShare, usualShare, type ShareFor } from '../../../engine/loan-share';
import { testedAverage } from '../../../engine/dscr';
import { soldBy } from '../../../engine/sold-by';
import { onPaper } from '../ids';
import { fitted, ruledOut } from './choices';
import { employeesOf, guarantorOf, offersOf, offersText, otherName, otherOf, otherText, papersOffered, quotesOf, securitiesOf, vehiclesOf, withOffer, type Offer, type OtherSchemeId, type QuoteText } from './offers';
import type { PaperKind } from '../../../engine/security';
import { GUARANTEES } from '../../../engine/guarantee';
import { worthOf, type Worth } from '../../../engine/worth';
import { castReport } from '../../../engine/cast';
import type { Draft, Dropped, NoteId, SectionId } from '../../../engine/narrative';
import type { CheckGroup, CheckLine } from '../CheckStep';
import type { Version } from './arrange';
import {
  inSentence, labelOf, listed, ratioAt, rowOf, upPct, upRupees, type BoardMove, type CheckRow, type ViableLine, type ViableView,
  benchmarksNote, cureText, lakhFig, levelsOf, ratiosWord, type BenchmarkText,
} from '../board-model';

export type Repayment = 'emi' | 'monthly' | 'stepped' | 'quarterly';
export type Scheme = '' | 'pmegp' | 'pmfme' | 'mudra' | 'other';
/** Simple mode (where the page opens, D-UX-112) asks plain questions and assumes the rest, listed; expert mode
 * asks every field. A state without a mode is expert's. */
export type Mode = 'simple' | 'expert';
/** The working-capital limit: worked out by the engine, the borrower's own, or none (D-UX-112). */
export type WcBy = 'worked' | 'typed' | 'none';
/** What backs the loan beside the project's own assets, asked in simple mode (D-UX-112). */
export type Security = 'property' | 'hybrid' | 'cgtmse' | 'neither';
export interface ReportFacts { name: string; activity: string; address: string; lender: string; preparedBy: string }
export interface ReportState {
  borrower?: string;
  /** T13 (LAW1b), expert mode: a firm’s partners’ pay and interest a year, and the rate the deed pays (`site/src/Partners.tsx`). */
  partners?: PartnersText;
  /** T6 (LAW1c), Professional: the dues unpaid at the return's date, the year they are for and the year paid (`site/src/Dues.tsx`). */
  dues?: DuesText;
  /** DSCR8f (D-POL-30), Professional: a company's regular rate's id (engine/data/tax.json `companyRegular`); absent, the
   * concessional regime of section 200, the stated assumption (defaults.json `companyTax`). */
  companyRegime?: string;
  cost: Record<HeadId, string>;
  loan: { amount: string; ratePct: string; disbursed: string; moratoriumMonths: string; instalments: string; repayment?: Repayment; holidayInterest?: HolidayInterest; draws?: DrawText[] };
  subsidy: string; unsecured: string;
  /** The collateral's market value (D-UX-52), when property backs the loan. */
  collateral: string;
  /** Sales from one line per product, its use and the prices (the default, D-UX-109), or typed in expert mode, or in expert
   * mode today's sales (`sales`, `salesGrowth`) beside a new line by its products (D-UX-251 (a)). */
  salesBy: 'drivers' | 'typed' | 'expansion'; products: ProductRow[]; utilisation: string; priceGrowth: string; monthsToStart: string;
  scheme: Scheme; category?: Category; area?: Area; activity?: Activity;
  /** Why the report is made and what kind of business it is (UX-8.3, Rahul 04-12-2026: "what is the reason to make a project
   * report? So that we can ask only the questions that are relevant to them"), asked right after who borrows. The full set of
   * needs is NEED's (`docs/rows/NEED.md`); these two decide what the walk asks now. */
  purpose?: Purpose; kind?: Kind;
  /** RANGE1: the figures past a usual band the borrower said are right, each by its band and figure (`engine/report-bands.ts`
   * `key`): a change in the figure asks again. Not an input of the report. */
  confirmed?: string[];
  /** PMEGP's conditions confirmed; on Mudra, a Tarun loan repaid (only then Tarun Plus, above ₹10 lakh). */
  pmegpConfirmed?: boolean; tarunRepaid?: boolean;
  /** ODOP1, under PMFME: the state and district picked from the ministry's ODOP list and the product it gives (ODOP1b),
   * or, with no state, a district newer than the list and its product as typed; whether the unit makes that product; and
   * PMFME's conditions confirmed. */
  state?: string; district?: string; odopProduct?: string; odop?: boolean; pmfmeConfirmed?: boolean;
  /** CGTMSE's guarantee ticked, on a loan not under Mudra, and its concessions ticked (CGTMSE.groups, in order); a fee
   * rate typed from the sanction letter (% a year), over the scheme's, in expert mode. */
  cgtmse?: boolean; concessions?: boolean[]; feeRate: string;
  sales: string; salesGrowth: string; variablePct: string; fixed: string; fixedGrowth: string;
  /** SEO3: the fixed costs a year, one a year from the first sales (`;` between), in place of the first year and its growth. */
  fixedYears?: string;
  days: { stock: string; debtors: string; creditors: string };
  wcLimit: string; wcRate: string;
  /** The most the promoters can bring in all, on the plan's board only (MV3): not an input of the report. */
  promotersMost: string;
  /** The promoters' money kept in the business as cash at the start, beyond their share of the project (OR11d); and in
   * an expansion, its loans already running (O3): none (`[]`) or a card each, by their terms, unanswered until asked
   * (never read as none). `existingEmis`, a yearly figure kept from before O3, is never converted: the loans are asked
   * again by their terms, the old figure named beside the question. */
  /** PR-10: the bank's required margin, % of the cost; blank, the usual one for this kind of loan. It moves the loan's guidance alone. */
  bankMargin?: string;
  cashAtStart?: string; running?: LoanCard[]; existingEmis?: string;
  /** UX-72: a stock bought before the first sale and held ever after (a layer farm's flock), set by a business page's model
   * (site/src/report/business.ts), never asked on the form. */
  standingStock?: { label: string; amount: string };
  /** The month a worked case is set in (2026-12): its loan is drawn then, not in the month the page is built or read, so a
   * published figure stays as it was worked. Set where the case is made; never kept with a reader's answers (`canon`). */
  asOf?: string;
  /** TAX1: an expansion's losses carried in from its last return, the DSCR's own boxes (site/src/Losses.tsx), under Expert. */
  losses?: LossesText;
  /** DRAW (D-POL-52): a proprietor's drawings a month, what the owner takes to live on ('0' for none); asked of a
   * proprietor only, unanswered until typed. */
  drawings?: string;
  /** Make it work's questions, inside their cards (D-UX-251 (b)): the plant's sales a year running full and the larger
   * plant's cost. Not inputs of the report. */
  plantSales?: string; plantCost?: string;
  /** A question a way used left open (D-UX-252 (1)): listed with what is needed until answered. */
  pending?: 'plantSales' | 'plantCost';
  /** The benchmarks the user changed (BEN1), as typed; a ratio left out takes its default. Not an input of the report. */
  benchmarks?: BenchmarkText;
  doc: ReportFacts;
  /** The cover's drawing (COVER1, D-UX-437), set only by the borrower's tap on one; never guessed. Not an input of the report. */
  cover?: { style: CoverStyle; trade: Trade };
  mode?: Mode;
  /** Simple mode's own questions: the month sales start (the moratorium matches it), the total tenure in months from the
   * first disbursement, the moratorium inside it (PR-02, D-POL-87), and the fixed costs a month. */
  sellFrom?: string; tenure?: string; fixedMonth?: string;
  /** Kept only on a case from before the tenure was asked whole: the years to repay after the moratorium, read by
   * `tenureAsked` until the tenure is typed over them, so no figure of a kept case moves. */
  years?: string;
  /** How the limit is set; a state with only a limit typed is 'typed'. */
  wcBy?: WcBy;
  security?: Security;
  /** PR-15: which papers stand behind `security`, their values and the guarantor's name (`site/src/report/offers.ts`); absent on
   * an older case, whose coarse answer still says it. */
  offers?: Offer[]; paperValues?: Partial<Record<PaperKind, string>>; guarantor?: string;
  /** PR-05: a scheme beyond the three worked by their own rules: which, its name when the reader's own, its subsidy's share and
   * most. Its subsidy typed over in Expert is `subsidy`. */
  otherScheme?: OtherSchemeId; otherName?: string; otherPct?: string; otherCap?: string;
  /** PR-13, PR-14, PR-20, all Expert: the commercial vehicles within the machinery, the machines' quotations, the people
   * employed. None moves a figure of the report. */
  vehicles?: string; quotations?: QuoteText[]; employees?: string;
  /** The line under each question, on in Simple; in Expert a switch. A choice of form, never an answer. */
  explain?: boolean;
  /** Costs by head in expert mode, as typed (engine/data/report.json's costHeads): % of sales, or rupees a month. */
  heads?: { variable?: Record<string, string>; fixed?: Record<string, string> };
  /** The report's words (REP2, D-AI-02): the three notes, the sections as drafted and changed, and the borrower's tick. */
  words?: ReportWords;
  /** The owners' own facts for the chapters (WRITE1), as typed on the write-up step; read.ts cleans them for the report
   * (a record without its first fact, or a buyer without how firm, stays out and is named, never filled in: rule 14). */
  story?: StoryText;
  /** Paragraphs of the write-up the owners rewrote, and the chapters they add (PR-29, PR-30; engine/report-own.ts). */
  edits?: Record<string, TextEdit>;
  own?: OwnChapter[];
  /** The chapters the owners read and said are right, each by the fingerprint of its words then (read.ts): a change in
   * the words lapses it, a change in a figure alone does not. */
  read?: Record<string, string>;
  /** The level of report the files are made at (TIERS, engine/data/report/rules/levels.json): Advanced when not chosen.
   *  A choice of form, never an answer: it changes no figure, so it lapses no check (`checkKey`). */
  level?: LevelId;
  /** SUBS4: up to four scenarios, each a few of these answers changed (the term loan's amount, rate and tenure, the sales,
   * the costs), worked again in full beside the report as planned. Not an input of the report. */
  scenarios?: ScenarioText[];
  /** PR-28: up to four arrangements pinned over the cockpit's sliders, each its name and every figure it set. */
  versions?: Version[];
}
type Pairs = [string, string][];
/** The story as typed (WRITE1): every field optional, so a draft kept before it still opens (fields.tsx's useKept). */
export interface StoryText {
  promoters?: { name: string; role: string; past: string; brings: string }[];
  enterprise?: Pairs;
  why?: { this?: string; here?: string; now?: string };
  /** `firm` is '' until chosen: never a default (rule 14). */
  buyers?: { who: string; firm: string; said: string; date: string }[];
  sellers?: { who: string; band: string; note: string }[];
  market?: string;
  steps?: Pairs; slowest?: { step?: string; why?: string };
  ops?: Pairs; site?: Pairs; inputs?: Pairs; people?: Pairs; timetable?: Pairs;
  quotes?: { building?: string; machinery?: string };
  papers?: { what: string; date: string }[];
  risks?: { risk: string; hits: string; sign: string; does: string }[];
  respond?: { down?: string; severe?: string };
  open?: [string, string, string][];
  /** What would cause each case of things going worse, by the case's id. */
  cases?: Record<string, string>;
}
/** The notes as typed; the six sections, by AI from them (`ai`) or as the borrower writes; what the check left out; the tick. */
/** `fromAnswers`: the sections the AI drafted from the other answers, their note left empty (WORDS1). */
export interface ReportWords { notes: Record<NoteId, string>; draft?: Draft; ai?: boolean; dropped?: Dropped[]; fromAnswers?: SectionId[]; confirmed?: boolean }

/** A product or service as typed: what it is, how many a month at full running, its price a unit, and what it is sold by
 * (OR6; none is the piece, so a draft kept before the unit still opens). */
export interface ProductRow { name: string; units: string; price: string; unit?: string }
export const NO_PRODUCT: ProductRow = { name: '', units: '', price: '' };
const DAYS = (ASSUMPTIONS.find((a) => a.id === 'days')?.value ?? {}) as Record<string, number>;
const assumed = (id: string) => ASSUMPTIONS.find((a) => a.id === id)?.value;
export const EMPTY: ReportState = {
  cost: Object.fromEntries(HEADS.map((h) => [h.id, ''])) as Record<HeadId, string>,
  loan: { amount: '', ratePct: '', disbursed: '', moratoriumMonths: '', instalments: '' },
  subsidy: '', unsecured: '', collateral: '', salesBy: 'drivers', products: [NO_PRODUCT], monthsToStart: '', scheme: '',
  utilisation: ((assumed('utilisation') ?? []) as number[]).join(', '), priceGrowth: String(assumed('price') ?? ''), sales: '', salesGrowth: '', variablePct: '', fixed: '', fixedGrowth: '',
  // Assumed until changed (engine/data/report.json), listed on the page.
  days: { stock: String(DAYS.stock ?? ''), debtors: String(DAYS.debtors ?? ''), creditors: String(DAYS.creditors ?? '') },
  wcLimit: '', wcRate: '', feeRate: '', promotersMost: '', doc: { name: '', activity: '', address: '', lender: '', preparedBy: '' },
};
export const BORROWER_CHOICES = BORROWERS.map((b) => ({ value: b.id, label: b.label }));
export const REPAYMENT_CHOICES: { value: Repayment; label: string }[] = [
  { value: 'emi', label: 'EMI every month' }, { value: 'monthly', label: 'Equal principal every month' },
  { value: 'stepped', label: 'Stepped: less at first, rising each year' }, { value: 'quarterly', label: 'Equal principal every quarter' },
];
/** The holiday's interest (D-POL-13, IDC1): paid as it falls due, the stated assumption, added to the loan, or paid in one
 *  sum when the holiday ends (DSCR8f, A8), the DSCR's own words. */
export const HOLIDAY_INTEREST_CHOICES: { value: HolidayInterest; label: string }[] = [{ value: 'paid', label: 'Paid each month' }, { value: 'added', label: 'Added to the loan' }, { value: 'lump', label: 'Paid in one sum at its end' }];
export const SCHEME_CHOICES: { value: Scheme; label: string }[] = [{ value: '', label: 'None' }, { value: 'pmegp', label: 'PMEGP' }, { value: 'pmfme', label: 'PMFME' }, { value: 'mudra', label: 'Mudra' }, { value: 'other', label: 'Other scheme' }];
export const CGTMSE = GUARANTEES.cgtmse, CGFMU = GUARANTEES.cgfmu;
/** On Mudra, its level by the term loan and the limit typed; until both are typed, what it waits for. */
export function mudraLine(s: ReportState): string {
  const tl = amountOf(s.loan.amount), wc = limitOf(s);
  if (tl === undefined || wc === undefined) return 'The Mudra category shows once the term loan and the working-capital limit are entered.';
  const v = mudraLevel(tl + wc);
  return v ? `${v.label}: the term loan and the limit come to ₹${rupees(tl + wc)}${v.onlyAfterTarun ? ', only for a borrower who has repaid a Tarun loan' : ''}.`
    : `Term loan and limit come to ₹${rupees(tl + wc)}, more than the ₹${rupees(MUDRA.mostInAll)} Mudra lends in total.`;
}
/** Mudra's Tarun Plus, which asks whether a Tarun loan was repaid: above Tarun's most, or once ticked. */
export const tarunAsked = (s: ReportState) => s.scheme === 'mudra' && (!!s.tarunRepaid || (amountOf(s.loan.amount) ?? 0) + (limitOf(s) ?? 0) > (MUDRA.levels.find((v) => v.id === 'tarun') as { upTo: number }).upTo);

/** The guarantee on the loans as chosen: CGFMU's on Mudra, CGTMSE's when ticked on another loan. */
export const guaranteeOf = (s: ReportState) => (s.scheme === 'mudra' ? 'cgfmu' : cgtmseOn(s) ? 'cgtmse' : undefined);
const simple = (s: ReportState) => s.mode === 'simple';
/** CGTMSE in simple mode is the backing chosen (with a property only when ticked in expert mode); in expert mode, the tick. */
const cgtmseOn = (s: ReportState) => (simple(s) ? s.security === 'cgtmse' || s.security === 'hybrid' || (s.security === 'property' && !!s.cgtmse) : !!s.cgtmse);
/** Property backs the loan, in full or in part (CGTMSE's hybrid security), so its market value is asked. */
export const withProperty = (s: ReportState) => offersOf(s).includes('property');
/** What the report's documents chapter reads of the answers beyond the figures (PR-32): property offered as security, the
 *  security chosen at all, and a new business or one already running. In detail there is no such choice, so a collateral or
 *  a guarantee not entered is an answer; an "other" purpose says neither stage. */
export const filingOf = (s: ReportState): Filing => ({
  property: simple(s) && withProperty(s) && s.scheme !== 'mudra', securitySaid: !simple(s) || !!s.security,
  ...(s.purpose === 'new' ? { stage: 'new' } : s.purpose === 'grow' ? { stage: 'existing' } : {}),
  ...(papersOffered(s).length ? { papers: papersOffered(s) } : {}), ...(guarantorOf(s) ? { guarantor: guarantorOf(s) } : {}),
  ...(vehiclesOf(s) !== undefined ? { vehicles: vehiclesOf(s) } : {}), ...(quotesOf(s).length ? { quotes: quotesOf(s) } : {}),
  ...(otherOf(s) ? { other: { id: (otherOf(s) as { id: OtherSchemeId }).id, label: otherName(s) as string, paper: (otherOf(s) as { paper: string }).paper } } : {}),
  ...(employeesOf(s) !== undefined ? { employees: employeesOf(s) } : {}),
  ...(s.loan.draws?.some((d) => d.stage?.trim()) ? { stages: s.loan.draws.map((d) => onPaper(d.stage)) } : {}),
});
/** What the loan buys and is charged to the bank first, from the costs typed (PR-13). */
export const primaryOf = (s: ReportState): Primary | undefined => { const x = inputOf(s); return primarySecurity({ cost: x.cost, vehicles: vehiclesOf(fitted(s)), wcLimit: x.wcLimit }); };
/** The collateral counted: in simple mode only with a property chosen; never on Mudra. */
const collateralText = (s: ReportState) => (s.scheme === 'mudra' || (simple(s) && !withProperty(s)) ? '' : s.collateral);
/** How the limit is set: as chosen; until then a limit typed is the borrower's own, and with none it is worked out for them
 * (Rahul, 26-12-2026, UX-96.12), so the choice is never the one question left at the report. Read here and never written into
 * the blank state: a new key there would change the drafts' shape and drop every one kept. */
export const wcByOf = (s: ReportState): WcBy => s.wcBy ?? (s.wcLimit.trim() ? 'typed' : 'worked');
/** The limit the report uses: as typed, worked out, or none; undefined while it waits for a figure. */
export const limitOf = (s: ReportState) => inputOf(s).wcLimit;
export { MUDRA };
export const CATEGORY_CHOICES: { value: Category; label: string }[] = [
  { value: 'general', label: 'General' }, { value: 'special', label: 'Special: SC, ST, OBC, minority, woman, ex-serviceman, a person with a disability and others the scheme names' },
];
export const AREA_CHOICES: { value: Area; label: string }[] = [{ value: 'urban', label: 'Urban area' }, { value: 'rural', label: 'Rural area' }];
/** PMEGP's conditions in plain words, only those that apply (OR3, the owner's O1): the trading one only for a trading
 * business, which the report does not yet offer; the shed's stands under the building's box (`PMEGP_SHED`), not here. */
// The document keeps the guideline's own words, which a lender reads (brief-first: a CA's terms for the document).
type Condition = { text: string; guideline: string; when?: string };
export const pmegpConditions = (s: { activity?: string; kind?: Kind }, words: 'text' | 'guideline' = 'text') => {
  const a = s.activity ?? (s.kind === 'trading' ? 'trading' : activityOf({ kind: s.kind }));
  return (PMEGP.conditions as Condition[]).filter((c) => !c.when || c.when === a).map((c) => c[words]);
};
/** PMFME's conditions (ODOP1), in plain words or the guideline's. */
export const pmfmeConditions = (words: 'text' | 'guideline' = 'text') => (PMFME.conditions as Condition[]).map((c) => c[words]);
/** PMFME's line on the building, under its box: civil work counts only under 30% of the eligible cost. */
export const PMFME_CIVIL = (PMFME.conditions as Condition[]).find((c) => /civil work/.test(c.text))?.text ?? '';
export const PMEGP_SHED = (PMEGP.conditions as Condition[]).find((c) => c.when === 'shed')?.text ?? '';
export type { HeadId };
export type Purpose = 'new' | 'grow' | 'other';
export type Kind = 'making' | 'service' | 'trading' | 'profession';
export const PURPOSE_CHOICES: { value: Purpose; label: string; hint: string }[] = [
  { value: 'new', label: 'Start a new business', hint: 'A unit, a shop or a practice not yet in operation' },
  { value: 'grow', label: 'Expand an existing business', hint: 'Higher capacity, or a new product or service line' },
  { value: 'other', label: 'Other', hint: 'Buying a business, replacing machines or relocating: treated as a new project for now' },
];
export const KIND_CHOICES: { value: Kind; label: string; hint: string }[] = [
  { value: 'making', label: 'Manufacturing', hint: 'A factory or workshop: boxes, food, garments, parts' },
  { value: 'service', label: 'Services', hint: 'A clinic, a salon, repairs, transport, a lab' },
  { value: 'trading', label: 'Trading', hint: 'A shop, a wholesaler, a distributor' },
  { value: 'profession', label: 'Profession', hint: 'A freelancer or a practice: a consultant, a designer, a doctor' },
];
/** The cost heads Simple asks, by the kind of business: a trader's shop is fit-out, not machines; a freelancer's is a desk
 * and a computer. Professional asks every head. */
export const simpleCostOf = (s: { kind?: Kind }): HeadId[] =>
  s.kind === 'trading' ? ['building', 'furniture'] : s.kind === 'profession' ? ['furniture', 'otherAssets'] : SIMPLE_COST;
/** The purpose set, and with it how sales are asked: growing a running business asks today's sales beside the new line. */
export const withPurpose = (x: ReportState, purpose: Purpose): ReportState =>
  ({ ...x, purpose, salesBy: purpose === 'grow' ? 'expansion' : x.salesBy === 'expansion' ? 'drivers' : x.salesBy });
/** A cost head in the words of this kind of business, where its own label would not fit. */
/** The quotations against the machinery's cost (PR-14). */
export const quotedOf = (s: ReportState) => quoted(quotesOf(s), amountOf(s.cost.machinery));
export const costLabel = (s: { kind?: Kind }, h: { id: HeadId; label: string }) => (({
  service: { machinery: 'Equipment and machines' },
  trading: { building: 'The shop or godown: civil work', furniture: 'Racks, counters and fit-out' },
  profession: { furniture: 'The office: fit-out and furniture', otherAssets: 'Computers and equipment' },
} as Partial<Record<Kind, Partial<Record<HeadId, string>>>>)[s.kind as Kind]?.[h.id]) ?? h.label;
/** PMEGP's kind of unit, read from the kind of business when it says one, so it is never asked twice. */
export const activityOf = (s: { kind?: Kind; activity?: Activity }): Activity | undefined =>
  s.activity ?? (s.kind === 'making' ? 'manufacturing' : s.kind === 'service' ? 'service' : undefined);

/** What a sales line with no name of its own is called (UX-82.1): a service business sells services, never "Product 1".
 * Read from the kind of business, then from PMEGP's activity; neither said, it is an item. */
export const lineWord = (s: { kind?: Kind; activity?: Activity }): 'Service' | 'Product' | 'Item' => {
  const a = s.kind === 'profession' ? 'service' : s.kind === 'trading' ? 'trading' : activityOf(s);
  return a === 'service' ? 'Service' : a ? 'Product' : 'Item';
};
/** The engine's need for a line ("Product 2: price a unit") in the line's word: "Service 2: price a visit"; a new line's, "New service 2: …". */
export const lineNeed = (s: { kind?: Kind; activity?: Activity }, need: string): string => {
  const w = lineWord(s), m = /^(Product|New line, product) (\d+): (.*)$/.exec(need);
  if (!m) return need;
  const of = w === 'Item' ? m[3] : m[3].replace('name of the product or service', `name of the ${w.toLowerCase()}`);
  return `${m[1] === 'Product' ? w : `New ${w.toLowerCase()}`} ${m[2]}: ${of}`;
};

/** A name inside a sentence: its first letter small, unless it reads as an acronym (CNC parts, LED lamps). */
const inWords = (t: string) => (/^\p{Lu}{2}/u.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const joined = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** What the business does, from the walk (MODE3c: the cover never asks again what the kind of business and its products
 * already said): "Manufacture of corrugated boxes", "Trading in cement and steel", or the services by name. None while
 * no product is named, or when sales are typed whole (no products asked). Words only: no figure. */
export function drawnActivity(s: Pick<ReportState, 'kind' | 'products' | 'salesBy'>): string | undefined {
  const names = s.salesBy === 'typed' ? [] : s.products.map((p) => p.name.trim()).filter(Boolean);
  if (!names.length) return undefined;
  const list = joined(names.map(inWords));
  return s.kind === 'making' ? `Manufacture of ${list}` : s.kind === 'trading' ? `Trading in ${list}` : list.charAt(0).toUpperCase() + list.slice(1);
}
/** The report's own facts as the papers read them: what the business does as typed, else as the walk draws it. */
export const factsOf = (s: Pick<ReportState, 'doc' | 'kind' | 'products' | 'salesBy'>): ReportFacts =>
  s.doc.activity.trim() ? s.doc : { ...s.doc, activity: drawnActivity(s) ?? '' };
export const ACTIVITY_CHOICES: { value: Activity; label: string }[] = [{ value: 'manufacturing', label: 'Manufacturing' }, { value: 'service', label: 'Services' }];
/** The assumptions listed on the page: the use of the capacity and the price only while sales come from the drivers. */
// Each still standing, and the days only those not typed over (review finding 8: the ledger never lists a value changed).
// The guarantee's only while there is one: CGTMSE's rate and slab only at its own rate, its limit only with one, its
// margin money only under PMEGP.
// FLOW1: read through the choice map (`choices.ts`), so an assumption a choice rules out is never listed; with the
// engine's years, the losses' only where they can apply: a year's loss set off only with a loss year, the losses carried in
// only while a year pays tax. An expansion's own words where it differs (`expansion` on the assumption, report.json).
export function assumptionsOf(s0: ReportState, years?: TaxYears) {
  const s = fitted(s0);
  const days = (['stock', 'debtors', 'creditors'] as const).filter((k) => s.days[k] === EMPTY.days[k]);
  const g = guaranteeOf(s), own = !s.feeRate.trim(), limit = (limitOf(s) ?? 0) > 0;
  const shows: Record<string, boolean> = {
    simpleCost: HEADS.every((h) => simpleCostOf(s).includes(h.id) || !s.cost[h.id].trim()), simpleFunds: !s.unsecured.trim() && (s.scheme === 'pmegp' || s.scheme === 'pmfme' || !otherText(s)),
    simpleDrawn: !s.loan.disbursed.trim(), simpleRepaid: !s.loan.repayment, simpleMoratorium: !s.loan.moratoriumMonths.trim(), holidayInterest: !s.loan.holidayInterest && inputOf(s).loan.moratoriumMonths !== 0,
    wcUsed: wcByOf(s) !== 'none',
    goingRate: !s.loan.ratePct.trim(),
    simpleFixedGrowth: !s.fixedGrowth.trim(), simpleWcRate: !s.wcRate.trim() && limit,
    guaranteeFee: !!g && own, guaranteeFirst: !!g, cgtmseOther: g === 'cgtmse' && own, cgtmseRate: g === 'cgtmse' && own,
    cgtmseWc: g === 'cgtmse' && limit, cgtmsePmegp: g === 'cgtmse' && s.scheme === 'pmegp', cgtmsePmfme: g === 'cgtmse' && s.scheme === 'pmfme', cgtmseHybrid: g === 'cgtmse' && !!collateralText(s).trim(),
    runningOutside: s.salesBy === 'expansion' && !!s.running?.length,
    // CONV1: a subsidy comes off the assets' cost for the tax: said only while there is one, PMEGP's in its own words.
    subsidyTax: s.scheme !== 'pmegp' && s.scheme !== 'pmfme' && (inputOf(s).subsidy ?? 0) > 0, pmegpTax: s.scheme === 'pmegp', pmfmeTax: s.scheme === 'pmfme',
    // TAX1: a new unit has no loss from before its first year; an expansion's is asked under Expert: none until typed.
    lossesBefore: s.salesBy === 'expansion' && years?.taxed !== false && !lossesTyped(s.losses),
    losses: years?.loss !== false,
    // D-POL-08 (SIM22b (c)): a proprietor's slabs read the business's profit as the only income: said whenever one runs it.
    proprietorTax: s.borrower === 'proprietor',
    // DSCR8f: a company on no regular rate is taxed at the concessional one, said until a regular rate is picked.
    companyTax: s.borrower === 'company' && years?.taxed !== false && taxByWho(s.borrower, s.companyRegime) === 'company',
    // DRAW (D-POL-52): a proprietor is asked their drawings, so none is no longer assumed; any typed are held flat.
    drawings: s.borrower !== 'proprietor', drawingsFlat: s.borrower === 'proprietor' && (amountOf(s.drawings ?? '') ?? 0) > 0,
  };
  return ASSUMPTIONS.filter((a) => (shows[a.id] ?? true) && ('simple' in a ? simple(s) : true) && (s.salesBy !== 'typed' || (a.id !== 'utilisation' && a.id !== 'price'))
    && (a.id !== 'days' || days.length > 0) && (a.id !== 'utilisation' || s.utilisation === EMPTY.utilisation) && (a.id !== 'price' || s.priceGrowth === EMPTY.priceGrowth))
    .map((a) => (a.id === 'taxedAsBooked' && ((s.borrower === 'firm' && partnersIn(s.partners)) || duesIn(s.dues))
      ? { ...a, ...taxedAsBooked(s.borrower === 'firm' && partnersIn(s.partners) ? years?.partners ?? 0 : undefined, duesIn(s.dues)) }
      : a.id === 'days' && days.length < 3 ? { ...a, brief: days.map((k) => `${k} ${EMPTY.days[k]} days`).join(', '), shown: days.map((k) => `${k} ${EMPTY.days[k]} days`).join(', ') }
      : a.id === 'simpleFunds' && (s.scheme === 'pmegp' || s.scheme === 'pmfme') ? { ...a, shown: 'No unsecured loans' }
      : s.salesBy === 'expansion' && 'expansion' in a && a.expansion ? { ...a, ...(a.expansion as unknown as Partial<typeof a>) } : a));
}
/** The years the dues may be for (T6): from the year before the loan is drawn, through the loan's period. */
export function duesYearsOf(s: ReportState): string[] {
  const d = inputOf(s).loan?.disbursed, p = periodParts(s);
  return d ? duesYears(fyRange(fyAfter(d, 0), Math.ceil((p?.months ?? 120) / 12) + 1)) : [];
}
/** Whether any of the report's years makes a loss, and whether any pays tax: which loss assumptions can apply (FLOW1). */
export interface TaxYears { loss: boolean; taxed: boolean; /** T13: a firm's partners' add-back over all the years. */ partners?: number }
export const taxYearsOf = (ys: { pbt: number; tax: number; partnersAdded?: number }[]): TaxYears => ({ loss: ys.some((y) => y.pbt < 0), taxed: ys.some((y) => y.tax > 0), ...((n) => (n ? { partners: n } : {}))(ys.reduce((t, y) => t + (y.partnersAdded ?? 0), 0)) });
/** The fixed assets simple mode asks; the other heads are its assumption of none. */
export const SIMPLE_COST: HeadId[] = ['machinery', 'building'];
const thisMonth = () => monthOfDay(new Date());
/** The month a loan is drawn while its box is blank: the month the case is set in, else this month. */
const setIn = (s: { asOf?: string }) => s.asOf ?? thisMonth();
/** A day's month, as `asOf` holds it. */
export const monthOfDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthsFrom = (a: string, b: string) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
const addMonths = (a: string, n: number) => { const m = +a.slice(0, 4) * 12 + +a.slice(5, 7) - 1 + n; return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`; };
const figText = (n: number) => inr(n, Number.isInteger(n) ? 0 : 2);
const typedHeads = (h?: Record<string, string>) => Object.entries(h ?? {}).filter(([, t]) => t.trim());
const LABEL = Object.fromEntries([...COST_HEADS.variable, ...COST_HEADS.fixed].map((h) => [h.id, h.label]));

/** Instalments a year, by how the loan is repaid: four when quarterly, else twelve. */
const perYearOf = (s: ReportState) => (s.loan.repayment === 'quarterly' ? 4 : 12);
/** The total tenure in months, the moratorium inside it: as typed, or for a case kept the old way (years, or a count of
 * instalments, after the moratorium) that repayment added to its moratorium, once the moratorium is known. */
function tenureAsked(s: ReportState, moratorium?: number): number | undefined {
  if (s.tenure?.trim()) return plainOf(s.tenure);
  const kept = !simple(s) && s.loan.instalments.trim() ? plainOf(s.loan.instalments) : s.years?.trim() ? Math.round((plainOf(s.years) ?? NaN) * perYearOf(s)) : undefined;
  return kept === undefined || moratorium === undefined ? undefined : moratorium + (kept * 12) / perYearOf(s);
}
/** A tenure typed takes the place of whatever an older case kept. */
export const withTenure = (s: ReportState, tenure: string): ReportState => ({ ...s, tenure, years: '', loan: { ...s.loan, instalments: '' } });
/** What the tenure's box shows: the months typed, or an older case's years and instalments worked out whole. */
export const tenureText = (s: ReportState): string => {
  if (s.tenure?.trim()) return s.tenure;
  const n = tenureAsked(s, holidayOf(s));
  return n === undefined || !Number.isFinite(n) ? '' : String(+n.toFixed(2));
};
/** The moratorium in months: typed, or in simple mode the months to the first sales. */
const holidayOf = (s: ReportState) => (s.loan.moratoriumMonths.trim() ? plainOf(s.loan.moratoriumMonths) : simple(s) ? simpleTerms(s).toStart : undefined);
/** In simple mode, what it assumes or works out in place of the expert fields left empty (D-UX-112); a field typed in
 * expert mode is kept, and listed by `changedOf`. */
function simpleTerms(s: ReportState) {
  const drawn = s.loan.disbursed.trim() ? parseMonth(s.loan.disbursed) : setIn(s), sell = s.sellFrom?.trim() ? parseMonth(s.sellFrom) : undefined;
  const toStart = drawn && sell ? monthsFrom(drawn, sell) : undefined, month = s.fixedMonth?.trim() ? amountOf(s.fixedMonth) : undefined;
  // MODE3: a year's fixed costs kept from a case typed the old Professional way stand until a month's figure is typed over
  // them (`canon`).
  const yearly = s.fixed.trim() ? amountOf(s.fixed) ?? NaN : undefined;
  return { drawn, sell, toStart, fixed: month === undefined ? yearly : month * 12 };
}

/** The holiday simple mode assumes while its box is blank: the months to the first sales (D-UX-112), once they are known. */
export const holidayAssumed = (s: ReportState) => { const t = simpleTerms(s).toStart; return t !== undefined && t >= 0 ? String(t) : undefined; };

/** Simple mode's needs, in its words: its own questions in place of the expert fields they fill. */
export function simpleNeeds(s: ReportState): string[] {
  const t = simpleTerms(s), out: string[] = [];
  if (s.sellFrom?.trim() && !t.sell) out.push('Sales start month: a month, such as March 2027');
  else if (t.toStart !== undefined && t.toStart < 0) out.push('Sales start month: the month of first disbursement or later');
  if (s.scheme !== 'mudra' && !s.security) out.push('Security for the loan besides the project\'s own assets');
  if (s.scheme === 'other' && !s.otherScheme) out.push('Other scheme: which one');
  if (s.scheme !== 'mudra' && s.security === 'hybrid' && !collateralText(s).trim() && !securitiesOf(s)) out.push('The collateral: its market value, for the part CGTMSE does not guarantee');
  return out;
}
const SIMPLE_WORDS: [string, string | undefined][] = [
  ['Months from first disbursement to the start of sales', 'Sales start month'], [TENURE_NEED, 'Total loan tenure (including moratorium)'],
  [TENURE_SHORT, `Total loan tenure at least ${SHORTEST_EMIS} months longer than the moratorium`],
  ['Fixed costs in a full first year', 'Monthly fixed costs'], ['The working-capital limit: its interest rate', undefined],
];
const LIMIT_WAITS = 'The working-capital limit calculated: it needs the sales, the costs and the days';
/** The engine's needs as the page asks them: the limit's choice in both modes, simple mode's questions in its own. */
export function needsWords(s: ReportState, needs: string[]): string[] {
  const t = simpleTerms(s), by = wcByOf(s), words = needs.map((n) => (!n.startsWith('Working-capital limit applied for') || by === 'typed' ? lineNeed(s, n) : LIMIT_WAITS));
  // A limit worked out for them asks nothing of its own: the sales, the costs and the days it waits on are asked by name.
  const asked = (list: string[]) => { const own = list.filter((n) => n !== LIMIT_WAITS); return own.length ? own : list; };
  if (!simple(s)) return asked(words);
  // The holiday left empty is the months to the first sales, asked as the selling month; typed, it is its own box.
  const holiday: [string, string | undefined] = ['The term loan: the moratorium', s.loan.moratoriumMonths.trim() ? 'Moratorium before the first instalment' : undefined];
  // The engine's reason after its colon stays with the simple words (EDGE1): "Sales start month: sales would start after the loan is repaid".
  const mapped = words.map((n) => { const w = [...SIMPLE_WORDS, holiday].find(([k]) => n.startsWith(k)); return w ? w[1] && w[1] + n.slice(w[0].length).replace(/^[^:]*/, '') : n; })
    .filter((n): n is string => n !== undefined && !(t.toStart !== undefined && t.toStart < 0 && n.startsWith('Sales start month')));
  return asked([...new Set([...mapped, ...simpleNeeds(s)])]);
}

/** The two ways in, as the DSCR, the estimate and the CMA name them (UX-2.2: "professional not expert"); the saved value
 * stays `expert`, so a draft kept on a device opens as it was. */
export const MODE_WAYS: readonly [Mode, string][] = [['simple', 'Simple'], ['expert', 'Expert']];
export const WC_CHOICES: { value: WcBy; label: string }[] = [{ value: 'worked', label: 'Calculate it for me' }, { value: 'typed', label: 'I will enter my own' }, { value: 'none', label: 'None needed' }];
export const SECURITY_CHOICES: { value: Security; label: string; hint?: string }[] = [
  { value: 'property', label: 'Property', hint: 'Its market value counts towards the security cover' },
  { value: 'hybrid', label: 'Property for part, CGTMSE for the rest', hint: 'CGTMSE guarantees the part the property does not cover; the fee applies to that part only' },
  { value: 'cgtmse', label: 'CGTMSE guarantee', hint: 'The fee is shown in the projections as a finance cost' }, { value: 'neither', label: 'No collateral' }];
export { COST_HEADS };
/** The bank's share of the working-capital requirement, the rest being the promoters' margin (PR-01, D-POL-86). */
export const BANK_SHARE = 100 - WORKING_CAPITAL.marginPct;
/** The limit worked out as two bars (O2c): the two figures it is the lower of, the lower in ink as the answer; the engine's
 * figures (engine/report.ts), none worked out here. */
export function workedBars(s: ReportState): { unit: string; rows: { key: string; label: string; n: number; text: string; main?: boolean }[] } | undefined {
  // SIM22e: beside a limit typed, the same two bars say what the days would support (`besideLine` says it in words).
  const by = wcByOf(s);
  if (by === 'none') return undefined;
  const w = workedLimit(inputOf(s));
  if (!w) return undefined;
  const bank = WORKING_CAPITAL.turnoverBankPct, needLow = w.limit === w.need;
  return { unit: by === 'typed' ? 'From your stock, debtor and creditor days, the limit is the lower of the two.' : 'The limit is the lower of the two.', rows: [
    { key: 'need', label: `${BANK_SHARE}% of the working-capital requirement`, n: w.need, text: `₹${inr(w.need)}`, main: needLow },
    { key: 'turnover', label: `${bank}% of a full first year’s sales`, n: w.turnover, text: `₹${inr(w.turnover)}`, main: !needLow }] };
}
/** D-POL-50 on the page, under the limit asked: the limit and the gap it funds in a full first year on one scale, and one line of
 *  what the rest costs. Words only; every figure is the engine's (`limitAboveGap`, worked twice there). */
export function aboveGapView(a: AboveGap): { unit: string; rows: { key: string; label: string; n: number; text: string; main?: boolean; testid?: string }[]; line: string } {
  const rate = `${+a.ratePct.toFixed(2)}%`;
  return a.times === undefined
    ? { unit: 'No year has stock and debtors above creditors.', rows: [{ key: 'limit', label: 'Limit applied for', n: a.limit, text: `₹${inr(a.limit)}`, main: true }],
      line: `Drawn in full, as the report takes it, all of it sits as cash and costs ₹${inr(a.interest)} per year in interest at ${rate}. Your limit stands; the report says this once.` }
    : { unit: `The limit is ${a.times.toFixed(2)} times the gap it funds in a full first year, and moves with that gap each year.`, rows: [
      { key: 'limit', label: 'Limit applied for', n: a.limit, text: `₹${inr(a.limit)}`, main: true, testid: 'rep-above-limit' },
      { key: 'gap', label: `Stock and debtors less creditors, a full year at ${a.fy}’s rate`, n: a.gap, text: `₹${inr(a.gap)}`, testid: 'rep-above-gap' }],
      line: `At least ₹${inr(a.unused)} of it is more than the business holds, in every year. Drawn in full, as the report takes it, that part sits as cash and costs at least ₹${inr(a.interest)} per year in interest at ${rate}. Your limit stands; the report says this once.` };
}
/** The limit worked out, in words with the two figures it is the lower of (D-UX-112); figures from engine/report.ts. */
export function workedLine(s: ReportState): string | undefined {
  if (wcByOf(s) !== 'worked') return undefined;
  const w = workedLimit(inputOf(s)), bank = WORKING_CAPITAL.turnoverBankPct;
  return w ? `The limit works out to ₹${inr(w.limit)}, the lower of ${BANK_SHARE}% of the working-capital requirement, ₹${inr(w.need)}, and ${bank}% of a full first year's sales, ₹${inr(w.turnover)}.`
    : 'Worked out once the sales, the costs and the days are in.';
}
/** PR-01, PR-06: the working capital on the cost step, as a sum: the requirement, the bank's limit and what of it goes into
 * the cost. Every figure is the engine's (`workingCapitalAsk`, worked twice there). */
export function wcAskView(s: ReportState): CauseView | undefined {
  const a = workingCapitalAsk(inputOf(s));
  if (!a || !(a.need > 0.5)) return undefined;
  const rs = (n: number) => `₹${rupees(n)}`, share = `${+a.marginPct.toFixed(2)}%`;
  const limit = a.limit > 0.5 ? [{ label: a.composite ? 'Less: working-capital loan from the bank' : 'Working-capital limit (cash credit), beside the term loan', value: rs(a.limit) }] : [];
  return {
    head: 'Working capital in the cost of project',
    rows: [{ label: 'Requirement: stock and debtors less creditors, a full first year', value: rs(a.need) }, ...limit,
      ...(a.composite ? [{ label: `Your margin, ${share} of the requirement`, value: rs(a.margin) }] : [])],
    short: a.composite ? { label: 'In the cost of project, the whole requirement', value: rs(a.inCost) } : { label: `In the cost of project: your margin, ${share} of the requirement`, value: rs(a.inCost) },
    ...(!a.composite && a.limit > a.need - a.margin + 0.5 ? { note: `Your margin is at least ${WORKING_CAPITAL.marginPct}% of the requirement, whatever the limit.` } : {}),
  };
}
/** PR-11: the promoter's contribution on the loan step, as the sum it is: the cost less every other source. From the worked
 * report once there is one, else from the figures typed so far (`reviewSums`). */
export function contributionView(s: ReportState, view?: Pick<ReportView, 'tables'>): (CauseView & { over?: boolean }) | undefined {
  const rs = (n: number) => `₹${rupees(n)}`, sums = reviewSums(inputOf(s));
  const fin = view?.tables.find((t) => t.id === 'finance')?.rows, cost = view?.tables.find((t) => t.id === 'cost')?.rows.find((r) => r.kind === 'total')?.n?.[0];
  const beside = sums.exposure && !sums.wcAsk?.composite ? { note: `Outside this sum: a working-capital limit of ${rs(sums.exposure.wcLimit)}. Total credit exposure: ${rs(sums.exposure.total)}.` } : {};
  if (fin && cost !== undefined) {
    const parts = fin.slice(0, fin.findIndex((r) => r.kind === 'total')), own = parts[0], pct = /\(([\d.]+)%\)/.exec(own.label)?.[1];
    return { head: 'Promoter’s contribution (margin money)', rows: [{ label: 'Cost of project', value: rs(cost) },
      ...parts.slice(1).map((r) => ({ label: `Less: ${r.label.replace(/[:,(].*$/, '').trim().replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`, value: `₹${r.values[0]}` }))],
      short: { label: `Promoter’s contribution${pct ? `, ${pct}% of the cost` : ''}`, value: `₹${own.values[0]}` }, ...beside };
  }
  if (!sums.cost || !sums.funds || !sums.own) return undefined;
  const o = sums.own;
  return { head: 'Promoter’s contribution (margin money)', rows: [{ label: 'Cost of project so far', value: rs(sums.cost.total) }, ...sums.funds.lines.map((l) => ({ label: `Less: ${l.label.toLowerCase()}`, value: rs(l.amount) }))],
    ...(o.amount < -0.005 ? { over: true, short: { label: 'More than the cost so far', value: rs(-o.amount) } }
      : { short: { label: `Promoter’s contribution so far, ${o.pct.toFixed(2)}% of the cost`, value: rs(o.amount) } }), ...beside };
}
/** SIM22e: beside a limit typed, the one this site would work out from the days, named as the lower of the two
 *  (CONVENTIONS row 33, D-UX-112), for the page under the limit box and the paper under its working-capital table. The
 *  paper printed both methods year by year and never said which the site's own limit follows (ChatGPT's reading, 4).
 *  Words only: every figure is the engine's (`workedLimit`, worked twice there). */
export function besideLine(s: ReportState): string | undefined {
  if (wcByOf(s) !== 'typed') return undefined;
  const x = inputOf(s), w = workedLimit(x), typed = x.wcLimit;
  if (!w || typed === undefined || !(typed > 0.5)) return undefined;
  const bank = WORKING_CAPITAL.turnoverBankPct;
  const same = Math.abs(typed - w.limit) < 1;
  return `From your stock, debtor and creditor days, the limit works out to ₹${inr(w.limit)}, the lower of ${BANK_SHARE}% of the working-capital requirement, ₹${inr(w.need)}, and ${bank}% of a full first year's sales, ₹${inr(w.turnover)}. ${same ? 'The limit typed is the same.' : `The limit applied for is the one typed, ₹${inr(typed)}.`}`;
}
/** A side's costs added up from its heads, in words, while any is typed (expert mode). */
export function headsSum(s: ReportState, side: 'variable' | 'fixed'): string | undefined {
  if (!typedHeads(s.heads?.[side]).length) return undefined;
  const c = costsOf(inputOf(s)), n = side === 'variable' ? c.variablePct : c.fixedCosts;
  if (n === undefined || !Number.isFinite(n)) return undefined;
  return side === 'variable' ? `Materials and other variable costs: ${+n.toFixed(2)}% of sales, the heads added up.` : `Fixed costs: ₹${figText(n)} in a full first year, the heads added up.`;
}

/** What expert mode set apart from simple mode's assumptions, listed in simple mode with its value (D-UX-112). */
export function changedOf(s0: ReportState): string[] {
  const s = fitted(s0);
  if (!simple(s)) return [];
  const out: string[] = [], x = inputOf(s);
  const others = HEADS.filter((h) => !simpleCostOf(s).includes(h.id) && s.cost[h.id].trim());
  if (others.length) out.push(`The cost of the project: ${others.map((h) => `${h.label.toLowerCase()} ₹${s.cost[h.id]}`).join(', ')}`);
  if (s.scheme === 'other' && s.subsidy.trim()) out.push(`A capital subsidy of ₹${s.subsidy}`);
  if (s.unsecured.trim()) out.push(`Unsecured loans of ₹${s.unsecured}`);
  if (s.cashAtStart?.trim()) out.push(`₹${s.cashAtStart} of additional cash kept in the business`);
  if (s.loan.disbursed.trim()) out.push(`First disbursement in ${s.loan.disbursed}`);
  if (s.salesBy === 'typed') out.push('Sales entered by year, in place of the products');
  else {
    if (s.salesBy === 'expansion') out.push('Today\'s sales beside a new line');
    if (s.utilisation !== EMPTY.utilisation) out.push(`Use of the capacity by year: ${s.utilisation}%`);
    if (s.priceGrowth !== EMPTY.priceGrowth) out.push(`Prices growing ${s.priceGrowth}% per year`);
  }
  const days = (['stock', 'debtors', 'creditors'] as const).filter((k) => s.days[k] !== EMPTY.days[k]);
  if (days.length) out.push(`Days of ${days.map((k) => `${k} ${s.days[k]}`).join(', ')}`);
  const v = typedHeads(s.heads?.variable), f = typedHeads(s.heads?.fixed);
  if (v.length || f.length) out.push(`Costs by head: ${[...v.map(([id, t]) => `${LABEL[id].toLowerCase()} ${t}%`), ...f.map(([id, t]) => `${LABEL[id].toLowerCase()} ₹${t} per month`)].join(', ')}`);
  if (s.fixedYears?.trim()) out.push(`Fixed costs by year: ${fixedYearsOf(s.fixedYears).map((a) => (a === undefined ? '?' : rs(a))).join(', ')}`);
  else if (s.fixedGrowth.trim()) out.push(`Fixed costs growing ${s.fixedGrowth}% per year`);
  if (s.wcRate.trim() && (x.wcLimit ?? 0) > 0) out.push(`Interest rate on the limit: ${s.wcRate}%`);
  if (guaranteeOf(s) === 'cgtmse' && s.security === 'property') out.push('A CGTMSE guarantee beside the property');
  if (guaranteeOf(s) && s.feeRate.trim()) out.push(`A guarantee fee of ${s.feeRate}% p.a.`);
  if (guaranteeOf(s) === 'cgtmse' && (s.concessions ?? []).some(Boolean)) out.push('CGTMSE\'s concessions ticked');
  return out;
}

/** Switching modes: into expert, simple mode's answers and assumptions written into the fields they stand for; into
 * simple, the fields simple mode asks in its own words taken back, and those at its assumptions emptied again. */
export function withMode(s: ReportState, mode: Mode): ReportState {
  if ((s.mode ?? 'expert') === mode) return s;
  if (mode === 'expert') {
    // Each assumption is written beside the answer it goes with, so the figures do not change; one not yet reached stays asked.
    const t = simpleTerms(s), tenure = tenureText(s), keep = (a: string, b?: string) => (a.trim() || b === undefined ? a : b), has = (x?: string) => !!x?.trim(), wc = wcByOf(s);
    const g = s.scheme === 'mudra' ? {} : s.security === 'property' ? {} : s.security === 'hybrid' ? { cgtmse: true } : s.security ? { cgtmse: s.security === 'cgtmse', collateral: '' } : {};
    return {
      ...s, ...g, mode, ...(tenure ? { tenure, years: undefined } : {}), monthsToStart: t.toStart !== undefined && t.toStart >= 0 ? String(t.toStart) : s.monthsToStart,
      loan: { ...s.loan, disbursed: keep(s.loan.disbursed, has(s.sellFrom) ? t.drawn : undefined), moratoriumMonths: keep(s.loan.moratoriumMonths, t.toStart !== undefined && t.toStart >= 0 ? String(t.toStart) : undefined),
        instalments: tenure ? '' : s.loan.instalments, repayment: s.loan.repayment ?? (has(s.tenure) || has(s.years) ? 'emi' : undefined) },
      fixed: t.fixed !== undefined && Number.isFinite(t.fixed) ? figText(t.fixed) : s.fixed,
      fixedGrowth: keep(s.fixedGrowth, has(s.fixedMonth) ? String(assumed('simpleFixedGrowth')) : undefined),
      wcRate: wc === 'worked' || wc === 'typed' ? keep(s.wcRate, rateText(s)) : s.wcRate,
    };
  }
  // The month the loan is drawn, typed or as assumed (this month), so months to the first sales typed alone still give their month.
  const drawn = s.loan.disbursed.trim() ? parseMonth(s.loan.disbursed) : setIn(s), toStart = plainOf(s.monthsToStart), n = plainOf(s.loan.instalments), f = amountOf(s.fixed);
  const tenure = tenureText(s);
  const sell = drawn && toStart !== undefined && Number.isInteger(toStart) ? addMonths(drawn, toStart) : s.sellFrom;
  // Nothing ticked beside a loan typed was the old form's "nothing backs it": said, never asked again (MODE3).
  const security: Security | undefined = s.scheme === 'mudra' ? s.security : s.collateral.trim() ? (s.cgtmse ? 'hybrid' : 'property') : s.cgtmse ? 'cgtmse' : s.security || s.loan.amount.trim() ? 'neither' : undefined;
  // A year's fixed costs become a month's only when they divide to the paisa; else the year's figure stands, read as typed.
  const m = f !== undefined && Number.isFinite(f) ? +(f / 12).toFixed(2) : undefined, whole = m !== undefined && Math.abs(m * 12 - (f as number)) < 1e-6;
  return {
    ...s, mode, sellFrom: sell, monthsToStart: '', security, ...(security === 'hybrid' ? { cgtmse: undefined } : {}),
    // The tenure whole; a kept count of instalments whose moratorium is not yet known waits as the years after it.
    ...(tenure ? { tenure, years: undefined } : { years: n !== undefined && Number.isFinite(n) ? String(+(n / perYearOf(s)).toFixed(2)) : s.years }), fixedMonth: whole ? figText(m as number) : m !== undefined ? '' : s.fixedMonth, fixed: whole ? '' : s.fixed,
    loan: { ...s.loan, ...(s.loan.repayment === 'emi' ? { repayment: undefined } : {}), disbursed: drawn === setIn(s) ? '' : s.loan.disbursed, moratoriumMonths: s.loan.moratoriumMonths.trim() === s.monthsToStart.trim() ? '' : s.loan.moratoriumMonths, instalments: '' },
    fixedGrowth: s.fixedGrowth.trim() === String(assumed('simpleFixedGrowth')) ? '' : s.fixedGrowth, wcRate: s.wcRate.trim() === rateText(s) ? '' : s.wcRate,
  };
}
/** The answers as the page keeps them (MODE3, Rahul, ledger UX-24.5 and .6): one box a fact and only what the reader typed,
 * so the pill (Simple or Expert) only chooses which boxes show and never rewrites an answer. A case kept the old
 * Professional way (a draft on a device, a client's card) is carried over once: nothing typed is lost and no figure moves. */
export const canon = (s: ReportState): ReportState => {
  const way = withMode(s, 'simple'), { asOf, ...bare } = way, x: ReportState = asOf === undefined ? way : bare;
  // A subsidy typed before the schemes were named (PR-05): kept as one of the reader's own, so no figure of the case moves.
  // One whose PMEGP or PMFME the case itself sets aside (an expansion, a trader) stands without a scheme too.
  return fitted(x).scheme === '' && !x.otherScheme && x.subsidy.trim() && !/^[0.]+$/.test(x.subsidy.trim()) ? { ...x, scheme: 'other', otherScheme: 'custom' } : x;
};
/** A month's fixed costs as their box shows them: as typed, or a kept year's figure by the month until it is typed over. */
export const fixedMonthText = (s: ReportState) => { const f = amountOf(s.fixed); return s.fixedMonth?.trim() ? s.fixedMonth : f !== undefined && Number.isFinite(f) ? figText(+(f / 12).toFixed(2)) : ''; };
/** PR-09: the term loan's rate as typed, else the going one suggested in its box (engine/loan-share.ts `GOING_RATE`). */
export const rateText = (s: { loan: { ratePct: string } }): string => s.loan.ratePct.trim() || String(GOING_RATE.pct);
/** PR-10: who the usual share is read for: the scheme's rule first, then a dairy or poultry farm, trading, any other. */
export const shareFor = (s: ReportState): ShareFor =>
  s.scheme === 'pmegp' || s.scheme === 'pmfme' ? s.scheme : s.kind === 'trading' ? 'trading' : isFarm(s.doc.activity || drawnActivity(s) || '') ? 'farm' : 'msme';
export interface LoanShareView { width: number; mark: number; line: string; usual: string; over?: string }
/** The margin assumed in its Expert box: what the usual share leaves the borrower to bring. */
export const marginAssumed = (s: ReportState): string => String(100 - usualShare(shareFor(s), s.category).to);
/** PR-10: the loan's share of the cost beside the usual one, of the report's own cost once it is worked, else of the cost
 * so far (`lentFor`), by the engine's `loanShare`; the officer's query reads the same. */
export function loanShareView(s: ReportState): LoanShareView | undefined {
  const base = lentFor(inputOf(s), reportOf(s)), of = shareFor(s), v = base && loanShare({ cost: base.cost, loan: base.lent, of, category: s.category, marginPct: s.bankMargin?.trim() ? plainOf(s.bankMargin) : undefined });
  if (!v) return undefined;
  const two = (n: number) => `${+n.toFixed(2)}%`, band = v.from === v.to ? two(v.to) : `${two(v.from).slice(0, -1)} to ${two(v.to)}`;
  const label = of === 'pmegp' ? PMEGP.label : of === 'pmfme' ? PMFME.label : LOAN_SHARE[of].label;
  return {
    width: Math.min(100, v.pct), mark: v.to, line: `${two(v.pct)} of the cost of project${base.worked ? '' : ' so far'}`,
    usual: v.typed ? `With your bank’s margin, the loan can be up to ${band} of the cost of project.` : of === 'pmegp' || of === 'pmfme' ? `${label}: the bank sanctions up to ${band} of the cost of project.` : `Banks usually lend up to ${band} of the cost of project for ${label}.`,
    ...(v.over > 0 ? { over: `₹${rupees(v.over)} above that. The bank may ask for a larger contribution from you.` } : {}),
  };
}
/** What stands in a Professional box until the reader types over it (MODE3, ledger UX-24.4), each from the stated
 * assumptions (engine/data/report.json) as `inputOf` reads them: the page shows the same value the engine uses. */
export const ASSUMED_IN = {
  drawn: () => thisMonth(),
  fixedGrowth: String(assumed('simpleFixedGrowth') ?? ''),
  repayment: 'emi' as Repayment,
  holidayInterest: 'paid' as HolidayInterest,
  salesBy: (s: { purpose?: Purpose }): ReportState['salesBy'] => (s.purpose === 'grow' ? 'expansion' : 'drivers'),
};
/** Why an assumption is made, in its one short sentence (the same the assumptions list shows). */
export const reasonOf = (id: string): string | undefined => { const a = ASSUMPTIONS.find((x) => x.id === id); return a && 'reason' in a ? (a.reason as string) : undefined; };
export { ASSUMED_SET, ASSUMPTIONS, HEADS, PMEGP, PMFME, REPORT_REVIEW_BY };
/** A scheme's grant in its own words (ODOP1): PMEGP's margin money or PMFME's grant, each held, then set off against the loan. */
export const grantOf = (sc: { id: 'pmegp' | 'pmfme'; lockInYears: number }) => sc.id === 'pmfme'
  ? { name: 'PMFME grant', less: 'grant', held: `held in the bank's account for ${sc.lockInYears} years, then set off against the loan` }
  : { name: 'PMEGP margin money', less: 'margin money', held: `a deposit for ${sc.lockInYears} years, then set off against the loan` };

export const amountOf = (t: string) => (t.trim() ? parseAmount(t) : undefined);
export const plainOf = (t: string) => (t.trim() ? parseAmount(t.replace(/%\s*$/, ''), false) : undefined);
/**
 * A typed quantity, rate or count of months as a page or a paper reads it back (UX-77.1): the figure the engine took,
 * to two decimals at most, so a case that arrives worked out ("494.2708333333333" room nights, "31.349206" % of
 * sales) never prints its float. A `count` of a hundred or more reads whole, as the capacity's chapter says it.
 * Words that are no figure stay as typed.
 */
export const tidyPlain = (t: string, count = false) => {
  const n = plainOf(t);
  if (n === undefined || !Number.isFinite(n)) return t.trim();
  return count ? inr(n, Number.isInteger(n) || Math.abs(n) >= 100 ? 0 : 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') : String(Number(n.toFixed(2)));
};
export const tidyAmount = (t: string) => { const n = amountOf(t); return n === undefined ? t : inr(n, Number.isInteger(n) ? 0 : 2); };

/** The engine's input, from the case as its early choices leave it (FLOW1, `choices.ts`): a figure a choice rules out is
 * never counted, though the saved answers keep it. */
/** The fixed costs typed a year at a time: `;` or a new line between years (a comma is the lakh's own). */
export const fixedYearsOf = (t: string): (number | undefined)[] => t.split(/[;\n]+/).map((p) => p.trim()).filter(Boolean).map((p) => amountOf(p));

export function inputOf(s0: ReportState): ReportInput {
  const s = fitted(s0);
  const x = fieldsOf(s), v = typedHeads(s.heads?.variable), f = typedHeads(s.heads?.fixed);
  // Costs by head (expert mode): a side with a head typed is added up from its heads, in place of its total.
  if (v.length || f.length) x.costHeads = { variable: Object.fromEntries(v.map(([id, t]) => [id, plainOf(t) ?? NaN])), fixed: Object.fromEntries(f.map(([id, t]) => [id, amountOf(t) ?? NaN])) };
  if (v.length) x.variablePct = undefined;
  if (f.length) x.fixedCosts = undefined;
  if (simple(s)) {
    const t = simpleTerms(s);
    x.loan = { ...x.loan, disbursed: t.drawn, moratoriumMonths: s.loan.moratoriumMonths.trim() ? x.loan.moratoriumMonths : t.toStart, tenureMonths: tenureAsked(s, holidayOf(s)),
      ...(s.loan.repayment ? {} : { frequency: 'monthly', style: 'emi' }) };
    x.monthsToStart = t.toStart !== undefined && t.toStart < 0 ? undefined : t.toStart;
    if (!f.length) x.fixedCosts = t.fixed;
    if (!s.fixedGrowth.trim()) x.fixedGrowthPct = assumed('simpleFixedGrowth') as number;
    if (!s.wcRate.trim()) x.wcRatePct = x.loan.ratePct;
  }
  // SEO3: fixed costs typed a year at a time set the first year and each year's share of it; the growth then stands aside.
  const fy = s.fixedYears?.trim() ? fixedYearsOf(s.fixedYears) : [];
  if (fy.length && !f.length) { const first = fy[0]; x.fixedCosts = first; x.fixedShape = fy.map((a) => (a === undefined || first === undefined || first <= 0 ? NaN : a / first)); x.fixedGrowthPct = undefined; }
  const by = wcByOf(s);
  x.wcLimit = by === 'none' ? 0 : by === 'worked' ? workedLimit(x)?.limit : x.wcLimit;
  return x;
}

/** The input as the expert fields hold it. */
function fieldsOf(s: ReportState): ReportInput {
  const opt = (t: string) => (t.trim() ? amountOf(t) ?? NaN : undefined);
  const r = s.loan.repayment;
  return {
    taxBy: taxByWho(s.borrower, s.companyRegime),
    ...(s.borrower === 'firm' && partnersIn(s.partners) ? { partners: partnersIn(s.partners) } : {}),
    ...(duesIn(s.dues) ? { dues: duesIn(s.dues) } : {}),
    cost: Object.fromEntries(HEADS.map((h) => [h.id, opt(s.cost[h.id])]).filter(([, v]) => v !== undefined)),
    loan: {
      amount: amountOf(s.loan.amount), ratePct: plainOf(rateText(s)), disbursed: parseMonth(s.loan.disbursed), moratoriumMonths: plainOf(s.loan.moratoriumMonths),
      tenureMonths: tenureAsked(s, holidayOf(s)), ...(r ? { frequency: r === 'quarterly' ? 'quarterly' : 'monthly', style: r === 'emi' || r === 'stepped' ? r : 'equal-principal' } : {}),
      ...(s.loan.holidayInterest ? { holidayInterest: s.loan.holidayInterest } : {}),
      ...(drawsOf(s.loan.draws) && (plainOf(s.loan.moratoriumMonths) ?? 0) > 0 ? { draws: drawsOf(s.loan.draws, amountOf(s.loan.amount)) } : {}),
    },
    subsidy: s.scheme === 'pmegp' || s.scheme === 'pmfme' ? undefined : opt(s.scheme === 'other' ? otherText(s) : s.subsidy), unsecured: opt(s.unsecured), cashAtStart: opt(s.cashAtStart ?? ''),
    ...(s.standingStock && opt(s.standingStock.amount) !== undefined ? { standingStock: { label: s.standingStock.label, amount: opt(s.standingStock.amount) as number } } : {}),
    ...(s.borrower === 'proprietor' ? { drawingsMonth: opt(s.drawings ?? '') } : {}),
    ...(s.salesBy === 'expansion' && s.running ? { running: s.running.map((c) => runningOf(termsOfCard(c))) } : {}),
    ...(s.salesBy === 'expansion' && lossesOfText(s.losses) ? { lossesBefore: lossesOfText(s.losses) } : {}),
    collateral: opt(collateralText(s)), ...(securitiesOf(s) ? { securities: securitiesOf(s) } : {}),
    salesBy: s.salesBy, monthsToStart: plainOf(s.monthsToStart),
    ...(s.salesBy !== 'drivers' ? { sales: amountOf(s.sales), salesGrowthPct: plainOf(s.salesGrowth) } : {}),
    ...(s.salesBy === 'typed' ? {} : {
      products: s.products.map((p) => ({ name: p.name, unitsMonth: plainOf(p.units), price: amountOf(p.price), unit: soldBy(p.unit).id })),
      priceGrowthPct: plainOf(s.priceGrowth),
      utilisationPct: s.utilisation.split(/[,\s]+/).filter(Boolean).map((t) => plainOf(t) ?? NaN),
    }),
    ...(s.scheme === 'pmegp' ? { scheme: { id: 'pmegp' as const, category: s.category, area: s.area, activity: activityOf(s), confirmed: !!s.pmegpConfirmed } }
      : s.scheme === 'pmfme' ? { scheme: { id: 'pmfme' as const, ...(s.state ? { state: s.state } : {}), ...(s.district?.trim() ? { district: s.district.trim() } : {}), ...(s.odopProduct?.trim() ? { odopProduct: s.odopProduct.trim() } : {}), odop: !!s.odop, confirmed: !!s.pmfmeConfirmed } }
      : s.scheme === 'mudra' ? { scheme: { id: 'mudra' as const, tarunRepaid: !!s.tarunRepaid } } : {}),
    ...(guaranteeOf(s) ? { guarantee: { ...(guaranteeOf(s) === 'cgtmse' ? { cgtmse: true, concessions: (s.concessions ?? []).filter(Boolean).length } : {}),
      ...(s.feeRate.trim() ? { ratePct: plainOf(s.feeRate) ?? NaN } : {}) } } : {}), variablePct: plainOf(s.variablePct), fixedCosts: amountOf(s.fixed), fixedGrowthPct: plainOf(s.fixedGrowth),
    days: { stock: plainOf(s.days.stock), debtors: plainOf(s.days.debtors), creditors: plainOf(s.days.creditors) },
    wcLimit: amountOf(s.wcLimit), wcRatePct: plainOf(s.wcRate),
  };
}

// ---- The report as tables, for the page and the document alike ----

export type RowKind = 'head' | 'total' | 'ratio';
/** A row: its words for each column, and the engine's exact figures (`fig`: rupees, or a ratio or percentage). */
/** `id` marks cash available (A) and debt service (B), which the year by year draws (TWIN3). */
/** `memo`: a line beside the sum, not in it (TAX1: the loss brought forward, set off and carried on, by the profit before tax). */
export interface ViewRow { label: string; values: string[]; n?: (number | undefined)[]; kind?: RowKind; fig?: 'ratio'; id?: 'available' | 'service'; memo?: true }
/** A table: `first` heads the column naming each row; `columns` head the others (the years, or "Rupees"). */
export interface ViewTable { id: string; title: string; first: string; columns: string[]; rows: ViewRow[] }

const rupees = (x: number) => inr(x);
const ratio = (x?: number) => (x === undefined || !Number.isFinite(x) ? '—' : x.toFixed(2));
const pct = (x?: number) => (x === undefined || !Number.isFinite(x) ? '—' : `${x.toFixed(2)}%`);

/** A row of amounts, one for each year, from a field of the report's years. */
const line = (ys: ReportYear[], label: string, f: (y: ReportYear) => number, kind?: RowKind): ViewRow =>
  ({ label, values: ys.map((y) => rupees(f(y))), n: ys.map(f), ...(kind ? { kind } : {}) });
const head = (label: string): ViewRow => ({ label, values: [], kind: 'head' });
/**
 * The loss lines under the profit before tax (TAX1, D-POL-28), from the engine's set-off, as on the DSCR: brought forward,
 * set off against this year's profit, the profit taxed, any lapsed past its eight years, carried forward. Memo lines beside
 * the sum, never in it; none when no year has a loss.
 */
function lossRows(ys: ReportYear[], losses?: SetOffYear[]): ViewRow[] {
  if (!losses) return [];
  const of = (k: 'brought' | 'setOff' | 'taxable' | 'lapsed' | 'carried', label: string): ViewRow => {
    const n = ys.map((y) => losses.find((l) => l.fy === y.fy)?.[k]);
    return { label, values: n.map((x) => (x === undefined ? '—' : rupees(x))), n, memo: true };
  };
  return [of('brought', LOSS_LINES.brought), of('setOff', LOSS_LINES.setOff), of('taxable', LOSS_LINES.taxable),
    ...(losses.some((l) => l.lapsed > 0) ? [of('lapsed', LOSS_LINES.lapsed)] : []), of('carried', LOSS_LINES.carried)];
}
const ratios = (ys: ReportYear[], label: string, f: (y: ReportYear) => number | undefined, show = ratio): ViewRow =>
  ({ label, values: ys.map((y) => show(f(y))), n: ys.map(f), fig: 'ratio' });

/** `key`: the answer's figures; `check`, the lender's ratio (CheckRow's id) a figure is read against, said beside it on the page. */
/** `returns`: the engine's project and promoters' IRR and the project's NPV at the term loan's rate, as printed; a return the
 *  engine withholds (no change of sign in its flows) stays undefined, and the sheet says "—" (REV47). */
export interface ReportReturns { projectIrr?: string; promotersIrr?: string; npv?: string; ratePct: number }
export interface ReportView { tables: ViewTable[]; key: { label: string; value: string; note?: string; check?: string }[]; years: string[]; returns?: ReportReturns }

/** The costs in the profit and loss: by head where typed (D-UX-112), each side's total otherwise. */
const costRows = (ys: ReportYear[]): ViewRow[] => {
  const hv = ys[0]?.heads?.variable ?? [], hf = ys[0]?.heads?.fixed ?? [];
  const by = (side: 'variable' | 'fixed', i: number) => (y: ReportYear) => y.heads?.[side][i]?.amount ?? 0;
  return [
    ...(hv.length ? hv.map((h, i) => line(ys, `Less: ${h.label.toLowerCase()}`, by('variable', i))) : [line(ys, 'Less: materials and other variable costs', (y) => y.variable)]),
    ...(hf.length ? hf.map((h, i) => line(ys, `Less: ${h.label.toLowerCase()}`, by('fixed', i))) : [line(ys, 'Less: fixed costs', (y) => y.fixed)]),
  ];
};

/** The project's worth (NPV1, engine/worth.ts) as a table: what is put in at the first draw, what comes back each year and
 * at the end, then the net present value at the term loan's rate and the internal rate of return, the project's and the
 * promoters' side by side (their present value at the loan's rate would mean little, so it is not shown). A figure not
 * given shows "—". */
const worthTable = (w: Worth): ViewTable => {
  const at = (flows: Worth['project']['flows'], k: number) => flows[k]?.amount;
  const p = w.project.flows, q = w.promoters.flows, n = p.length, last = p[n - 1].fy as string;
  const pair = (label: string, a?: number, b?: number, kind?: RowKind): ViewRow => ({ label, values: [rupees(a as number), rupees(b as number)], n: [a, b], ...(kind ? { kind } : {}) });
  return {
    id: 'worth', title: 'The project’s worth, discounted', first: 'Rupees', columns: ['The project', 'The promoters'],
    rows: [
      pair('Put in at the first draw', at(p, 0), at(q, 0)),
      ...p.slice(1, n - 1).map((f, k) => pair(`In ${f.fy}`, f.amount, at(q, k + 1))),
      pair(`Left at the end of ${last}, at book value`, at(p, n - 1), at(q, n - 1)),
      pair(`Net present value at ${w.ratePct}% p.a., the term loan’s rate`, w.project.npv, undefined, 'total'),
      { label: 'Internal rate of return, per year', values: [pct(w.project.irrPct), pct(w.promoters.irrPct)], n: [w.project.irrPct, w.promoters.irrPct], kind: 'ratio', fig: 'ratio' },
    ],
  };
};

/** The worth in words beside the largest loan: the project's value at the loan's rate and its return, then the promoters'
 * return; or why a figure is not given. */
export function worthLine(w: Worth | { why: string }): string {
  if ('why' in w) return `${w.why}.`;
  const p = w.project, q = w.promoters, rs = (x: number) => `₹${rupees(Math.abs(x))}`;
  const value = p.npv === undefined ? '' : p.npv >= 0
    ? `At ${w.ratePct}% p.a., the loan’s rate, the project is worth ${rs(p.npv)} more than it costs`
    : `At ${w.ratePct}% p.a., the loan’s rate, the project is worth ${rs(p.npv)} less than it costs`;
  const back = p.irrPct !== undefined ? `it returns ${p.irrPct.toFixed(1)}% per year` : `its return is not calculated: ${p.why}`;
  const own = q.irrPct !== undefined ? `your investment ${q.irrPct.toFixed(1)}% p.a.` : `the return on your investment is not calculated: ${q.why}`;
  return `${value ? `${value}; ${back}` : back.charAt(0).toUpperCase() + back.slice(1)}, ${own}.`;
}

/** The worth as three tiles beside the largest loan (Rahul's review of the check, 16-11-2026, point 7: the line read as
 * a load of text): the project's return, the promoters' own, and its value at the loan's rate; a figure the engine does
 * not give stays out, and why it is not given goes under the tiles. */
export interface WorthTile { id: 'irr' | 'own' | 'npv'; label: string; value: string; unit?: string; note: string; tone?: 'good' | 'bad' }
export function worthTiles(w: Worth | { why: string }): { tiles: WorthTile[]; why: string[] } | undefined {
  if ('why' in w) return undefined;
  const p = w.project, q = w.promoters, tiles: WorthTile[] = [], why: string[] = [];
  // Rahul's second look (16-11-2026): the tiles read as a first draft. Each now a ruled line on a phone, three across a
  // wider panel: the name, the figure with its unit, the term a banker knows it by. The NPV's sign is said in its name.
  if (p.irrPct !== undefined) tiles.push({ id: 'irr', label: 'The project’s return', value: `${p.irrPct.toFixed(1)}%`, unit: 'per year', note: 'IRR' });
  else why.push(`The project’s return is not calculated: ${p.why}.`);
  if (q.irrPct !== undefined) tiles.push({ id: 'own', label: 'Return on your investment', value: `${q.irrPct.toFixed(1)}%`, unit: 'per year', note: 'promoters’ IRR' });
  else why.push(`Return on your investment is not calculated: ${q.why}.`);
  if (p.npv !== undefined) tiles.push({ id: 'npv', label: p.npv < 0 ? 'Worth less than it costs' : 'Worth more than it costs', value: `₹${rupees(Math.abs(p.npv))}`,
    note: `NPV at ${w.ratePct}%, the loan’s rate`, tone: p.npv < 0 ? 'bad' : 'good' });
  return tiles.length ? { tiles, why } : undefined;
}

/** The tables as printed from `r` (the cast report, row CAST); `exact`, the engine's own, for what the engine works again. */
export function viewOf(r: Report, x?: ReportInput, exact: Report = r, lv?: Levels): ReportView {
  // One reading a DSCR (Rahul, 24-12-2026): the table and the tiles print a year's ratio as the chart and the benchmark's
  // row do, four places where two would put it on the wrong side of its benchmark.
  const lowAt = levelFor('dscrLowest', 'fresh', lv), avgAt = levelFor('dscrAverage', 'fresh', lv);
  const low = (v?: number) => (v === undefined || !Number.isFinite(v) ? ratio(v) : sidedText(v, lowAt)), avg = (v?: number) => (v === undefined || !Number.isFinite(v) ? ratio(v) : sidedText(v, avgAt));
  const w = x ? worthOf(exact, x) : undefined, worth = w && !('why' in w) ? w : undefined;
  const ys = r.years, years = ys.map((y) => y.fy), any = (f: (y: ReportYear) => number) => ys.some((y) => Math.abs(f(y)) > 0.005);
  const apart = any((y) => y.depreciation - y.taxDepreciation);
  const t = r.plan.statement.total, pt = r.plan.profitTotal, total = (x?: number) => (t && x !== undefined ? rupees(x) : '');
  const runs = r.years.some((y) => y.tlInterestRunning > 0.005 || y.principalRunning > 0.005);
  // DRAW: a proprietor's drawings, a line in the cash flow, the capital account and the DSCR only when there are some.
  const drew = any((y) => y.flow.drawings);
  const cost: ViewTable = {
    id: 'cost', title: 'Cost of the project', first: 'Item', columns: ['Rupees'],
    rows: [...r.cost.map((c) => ({ label: c.label, values: [rupees(c.amount)], n: [c.amount] })),
      { label: 'Total cost of the project', values: [rupees(r.projectCost)], n: [r.projectCost], kind: 'total' }],
  };
  const f = r.finance, sc = r.scheme, g = r.guarantee, subsidyLabel = sc ? grantOf(sc).name : 'Capital subsidy';
  const finance: ViewTable = {
    id: 'finance', title: 'Means of finance', first: 'Source', columns: ['Rupees'],
    rows: [
      { label: `Promoters’ contribution (${f.promoterPct.toFixed(2)}%)`, values: [rupees(f.promoter)], n: [f.promoter] },
      ...(sc ? [{ label: `${grantOf(sc).name}, ${sc.ratePct}% of ₹${rupees(sc.base)}${sc.capped ? ` up to ₹${rupees(sc.ceiling as number)}` : ''}: ${grantOf(sc).held}`, values: [rupees(f.subsidy)], n: [f.subsidy] }]
        : f.subsidy ? [{ label: 'Capital subsidy', values: [rupees(f.subsidy)], n: [f.subsidy] }] : []),
      ...(f.unsecured ? [{ label: 'Unsecured loans', values: [rupees(f.unsecured)], n: [f.unsecured] }] : []),
      { label: sc ? `Term loan: ₹${rupees(sc.sanctioned)} applied for, less the ${grantOf(sc).less}` : r.mudra ? `Term loan under Mudra (${r.mudra.level.label}), with no collateral` : 'Term loan', values: [rupees(f.termLoan)], n: [f.termLoan] },
      // Who pays the interest before the first sale (the cost's line, D-POL-13): the loan when it is added, an
      // expansion's own earnings when paid; a new unit's promoters pay it within their contribution.
      ...(f.interestAdded > 0.005 ? [{ label: 'Interest before the first sale, added to the term loan', values: [rupees(f.interestAdded)], n: [f.interestAdded] }] : []),
      ...(f.earnings > 0.005 ? [{ label: 'Interest before the first sale, paid from the business’s own earnings', values: [rupees(f.earnings)], n: [f.earnings] }] : []),
      ...(f.wcLoan > 0.005 ? [{ label: 'Working-capital loan (cash credit)', values: [rupees(f.wcLoan)], n: [f.wcLoan] }] : []),
      { label: 'Total means of finance', values: [rupees(f.total)], n: [f.total], kind: 'total' },
      // PR-01: the cash-credit limit beside the means of finance, as the revolving facility, and all the bank lends.
      ...(r.wcLimit > 0.5 ? [...(f.wcLoan > 0.005 ? [] : [{ label: 'Also: working-capital limit (cash credit), a revolving facility', values: [rupees(r.wcLimit)], n: [r.wcLimit] }]),
        { label: 'Total credit exposure: term loan and working-capital limit', values: [rupees(r.exposure.total)], n: [r.exposure.total] }] : []),
      // SIM22c: what the promoters' contribution carries besides the assets, said once under the total.
      ...(r.idc.promoters > 0.005 ? [{ label: 'Within the promoters’ contribution: the interest on the term loan before the first sale', values: [rupees(r.idc.promoters)], n: [r.idc.promoters] }] : []),
      ...(f.kept ? [{ label: 'Also kept in business: additional cash buffer, over and above the project margin', values: [rupees(f.kept)], n: [f.kept] },
        { label: 'Total capital brought in, as in the balance sheet', values: [rupees(f.capital)], n: [f.capital] }] : []),
    ],
  };
  // PR-11: the capital in its parts, so the promoters' contribution on the balance sheet and in the cash flow is the one in
  // the means of finance, to the rupee; the extra cash (and an expansion's own earnings) on lines of their own. One line
  // when the contribution is all of it.
  const capitalRows = (whole: (y: ReportYear) => number, held: (y: ReportYear) => 0 | 1): ViewRow[] => (Math.abs(f.capital - f.promoter) < 0.005
    ? [line(ys, 'Promoters’ contribution', whole)]
    : [line(ys, 'Promoters’ contribution', (y) => held(y) * f.promoter), ...(f.earnings > 0.005 ? [line(ys, 'Interest before the first sale, paid from the business’s own earnings', (y) => held(y) * f.earnings)] : []),
      ...(f.kept > 0.005 ? [line(ys, 'Additional cash buffer kept in business', (y) => held(y) * f.kept)] : [])]);
  // Sales by product (D-UX-109): each line's units sold, price a unit and sales a year, in its own unit (OR6); the lines
  // add up to the sales.
  const whole = (x: number) => (Math.abs(x - Math.round(x)) < 1e-6 ? inr(Math.round(x)) : inr(x, 2));
  const names = ys[0].products?.map((p) => p.name) ?? [];
  const sales: ViewTable | undefined = names.length ? {
    id: 'sales', title: 'Sales by product', first: 'Rupees', columns: years,
    rows: [...names.flatMap((name, i) => [head(name),
      { label: soldBy(ys[0].products?.[i].unit).sold, values: ys.map((y) => whole((y.products as NonNullable<ReportYear['products']>)[i].units)), n: ys.map((y) => (y.products as NonNullable<ReportYear['products']>)[i].units), fig: 'ratio' as const },
      { label: `Price ${soldBy(ys[0].products?.[i].unit).per}`, values: ys.map((y) => whole((y.products as NonNullable<ReportYear['products']>)[i].price)), n: ys.map((y) => (y.products as NonNullable<ReportYear['products']>)[i].price) },
      line(ys, 'Sales', (y) => (y.products as NonNullable<ReportYear['products']>)[i].sales)]),
    ...(ys[0].today !== undefined ? [line(ys, 'Today\'s sales', (y) => y.today as number)] : []), line(ys, 'Total sales', (y) => y.sales, 'total')],
  } : undefined;
  const pl: ViewTable = {
    id: 'pl', title: 'Projected profit and loss', first: 'Rupees', columns: years,
    rows: [
      ...(ys.some((y) => y.months < 12) ? [{ label: ys[0].today !== undefined ? 'Months of the new line\'s sales' : 'Months of sales', values: ys.map((y) => String(y.months)), n: ys.map((y) => y.months), fig: 'ratio' as const }] : []),
      ...(ys.some((y) => y.utilisationPct !== undefined) ? [ratios(ys, ys[0].today !== undefined ? 'The new line\'s use' : 'Use of the capacity', (y) => y.utilisationPct, (x) => (x === undefined ? '—' : `${x}%`))] : []),
      // An expansion's sales in two (D-UX-251 (a)): today's business, the whole year, and the new line, for its months.
      ...(ys[0].today !== undefined ? [line(ys, 'Today\'s sales', (y) => y.today as number), line(ys, 'The new line\'s sales', (y) => y.line as number)] : []),
      line(ys, 'Sales', (y) => y.sales), ...costRows(ys),
      line(ys, 'Profit before interest, depreciation and tax', (y) => y.pbdit, 'total'),
      line(ys, 'Less: depreciation', (y) => y.depreciation), line(ys, 'Less: preliminary expenses written off', (y) => y.preliminary),
      // O3: with loans already running, the term-loan interest in two, the new loan's and theirs.
      ...(runs ? [line(ys, 'Less: interest on the new term loan', (y) => y.tlInterestNew), line(ys, 'Less: interest on loans already running', (y) => y.tlInterestRunning)]
        : [line(ys, 'Less: interest on the term loan', (y) => y.tlInterest)]),
      line(ys, 'Less: interest on working capital', (y) => y.wcInterest),
      ...(g ? [line(ys, `Less: guarantee fee (${g.id.toUpperCase()})`, (y) => y.guaranteeFee)] : []),
      line(ys, 'Profit before tax', (y) => y.pbt, 'total'),
      // Interest added to the loan is not deducted for tax until the instalments repay it (D-POL-29).
      // And a firm's partners paid above the year's limits are added back for the tax (T13, LAW1b).
      // And the tax's own depreciation, written-down value at its rates, half a year for an asset first used under 180
      // days, where it differs from the books' (SIM1p): the bridge from the books' profit to the tax's (READ, 05-12-2026).
      ...(any((y) => y.interestAdded) || any((y) => y.released) || any((y) => y.partnersAdded) || any((y) => y.duesAdded) || apart ? [
        ...(any((y) => y.interestAdded) || any((y) => y.released) ? [line(ys, r.idc.way === 'lump' ? 'Add: moratorium interest owed on the loan, not yet paid nor deducted for tax' : 'Add: interest added to the loan, not paid, not yet deducted for tax', (y) => y.interestAdded),
          line(ys, r.idc.way === 'lump' ? 'Less: moratorium interest paid in the year, deducted then' : 'Less: added interest repaid in the year, deducted then', (y) => y.released)] : []),
        ...(any((y) => y.duesAdded) ? [line(ys, `Add: ${SHARED.duesLine.charAt(0).toLowerCase()}${SHARED.duesLine.slice(1)}`, (y) => y.duesAdded)] : []),
        ...(any((y) => y.partnersAdded) ? [line(ys, `Add: ${SHARED.partnersLine.charAt(0).toLowerCase()}${SHARED.partnersLine.slice(1)}`, (y) => y.partnersAdded)] : []),
        ...(apart ? [line(ys, 'Add: depreciation in the books', (y) => y.depreciation), line(ys, 'Less: depreciation the tax allows', (y) => y.taxDepreciation)] : []),
        line(ys, 'Profit for tax', (y) => y.taxProfit, 'total')] : []),
      ...lossRows(ys, r.plan.losses),
      line(ys, 'Less: tax', (y) => y.tax), line(ys, 'Profit after tax', (y) => y.pat, 'total'),
    ],
  };
  const bs: ViewTable = {
    id: 'bs', title: 'Projected balance sheet, at each year end', first: 'Rupees', columns: years,
    rows: [
      head('Liabilities'), ...capitalRows((y) => y.capital, () => 1), ...(any((y) => y.subsidy) ? [line(ys, subsidyLabel, (y) => y.subsidy)] : []),
      line(ys, 'Profit retained', (y) => y.retained), ...(drew ? [line(ys, 'Less: the owner\'s drawings to date', (y) => y.drawnToDate)] : []), line(ys, 'Net worth', (y) => y.netWorth, 'total'),
      ...(any((y) => y.unsecured) ? [line(ys, 'Unsecured loans', (y) => y.unsecured)] : []), line(ys, 'Term loan', (y) => y.termLoan),
      line(ys, 'Working-capital loan', (y) => y.wcLoan), line(ys, 'Creditors', (y) => y.creditors), line(ys, 'Total liabilities', (y) => y.liabilities, 'total'),
      head('Assets'), line(ys, 'Fixed assets at cost', (y) => y.grossBlock), line(ys, 'Less: depreciation to date', (y) => y.accumulated),
      line(ys, 'Net fixed assets', (y) => y.netBlock, 'total'), ...(any((y) => y.preliminaryLeft) || any((y) => y.preliminary) ? [line(ys, 'Preliminary expenses not written off', (y) => y.preliminaryLeft)] : []),
      line(ys, 'Stock', (y) => y.stock), line(ys, 'Debtors', (y) => y.debtors), line(ys, 'Cash and bank', (y) => y.cash), line(ys, 'Total assets', (y) => y.assets, 'total'),
    ],
  };
  const cf: ViewTable = {
    id: 'cf', title: 'Projected cash flow', first: 'Rupees', columns: years,
    rows: [
      head('Sources'), ...capitalRows((y) => y.flow.capital, (y) => (y === ys[0] ? 1 : 0)), ...(any((y) => y.flow.subsidy) ? [line(ys, subsidyLabel, (y) => y.flow.subsidy)] : []),
      ...(any((y) => y.flow.unsecured) ? [line(ys, 'Unsecured loans', (y) => y.flow.unsecured)] : []), line(ys, 'Term loan drawn', (y) => y.flow.termLoan),
      line(ys, 'Profit after tax', (y) => y.flow.pat), line(ys, 'Depreciation', (y) => y.flow.depreciation), line(ys, 'Preliminary expenses written off', (y) => y.flow.preliminary),
      line(ys, 'Working-capital loan', (y) => y.flow.wcLoan), line(ys, 'Increase in creditors', (y) => y.flow.creditors), line(ys, 'Total sources', (y) => y.flow.sources, 'total'),
      head('Uses'), line(ys, 'Fixed assets', (y) => y.flow.fixedAssets), line(ys, 'Preliminary expenses', (y) => y.flow.preliminarySpent),
      line(ys, 'Increase in stock', (y) => y.flow.stock), line(ys, 'Increase in debtors', (y) => y.flow.debtors), line(ys, 'Term loan repaid', (y) => y.flow.repaid),
      ...(drew ? [line(ys, 'The owner\'s drawings', (y) => y.flow.drawings)] : []),
      line(ys, 'Total uses', (y) => y.flow.uses, 'total'),
      line(ys, 'Net cash flow', (y) => y.flow.net), line(ys, 'Cash at the start of the year', (y) => y.flow.opening), line(ys, 'Cash at the end of the year', (y) => y.flow.closing, 'total'),
    ],
  };
  // The DSCR, with its Total column from the engine (the average is total A ÷ total B).
  const withTotal = (row: ViewRow, x?: number, text?: string): ViewRow => (t ? { ...row, values: [...row.values, text ?? total(x)], n: [...(row.n ?? []), x] } : row);
  const dscr: ViewTable = {
    id: 'dscr', title: 'Debt service coverage ratio (DSCR)', first: 'Rupees', columns: [...years, ...(t ? ['Total'] : [])],
    rows: [
      head('Cash available for debt service'),
      withTotal(line(ys, 'Profit after tax', (y) => y.pat), pt?.pat), withTotal(line(ys, 'Add: depreciation', (y) => y.depreciation), pt?.depreciation),
      withTotal(line(ys, 'Add: preliminary expenses written off', (y) => y.preliminary), pt?.nonCash), ...(runs ? [withTotal(line(ys, 'Add: interest on the new term loan', (y) => y.tlInterestNew), pt?.interestNew), withTotal(line(ys, 'Add: interest on loans already running', (y) => y.tlInterestRunning), pt?.interestRunning)]
        : [withTotal(line(ys, 'Add: interest on the term loan', (y) => y.tlInterest), pt?.interestTL)]),
      // DRAW (D-POL-54): a proprietor's drawings come out of the cash before the loan is served.
      ...(drew ? [withTotal(line(ys, 'Less: the owner\'s drawings', (y) => y.flow.drawings), t?.figures.drawings === undefined ? undefined : -t.figures.drawings)] : []),
      withTotal({ ...line(ys, 'Cash available (A)', (y) => y.available, 'total'), id: 'available' }, t?.available),
      head('Debt service'),
      ...(runs ? [withTotal(line(ys, 'Principal on the new term loan', (y) => y.principal), r.plan.splitTotal?.principalNew), withTotal(line(ys, 'Principal on loans already running', (y) => y.principalRunning), r.plan.splitTotal?.principalRunning)]
        : [withTotal(line(ys, 'Principal', (y) => y.servicePrincipal), t?.figures.principalTL)]),
      withTotal(line(ys, runs ? 'Interest on term loans, paid' : 'Interest on the term loan, paid', (y) => y.serviceInterest), t?.figures.interestTL),
      withTotal({ ...line(ys, 'Debt service (B)', (y) => y.service, 'total'), id: 'service' }, t?.service),
      withTotal({ label: 'DSCR (A ÷ B)', values: ys.map((y) => low(y.dscr)), n: ys.map((y) => y.dscr), kind: 'ratio', fig: 'ratio' }, r.average, avg(r.average)),
      // D-POL-25: the average again without the last part year, which a lender reads beside it; its years are the ones before.
      ...(r.without && t ? [withTotal({ label: `Average without ${r.without.fy}, the last part year`, values: ys.map(() => ''), n: ys.map(() => undefined), kind: 'ratio', fig: 'ratio' }, r.without.average, avg(r.without.average))] : []),
    ],
  };
  const bep: ViewTable = {
    id: 'bep', title: 'Break-even', first: 'Rupees', columns: years,
    rows: [
      line(ys, 'Sales', (y) => y.sales), line(ys, 'Contribution (sales less variable costs)', (y) => y.contribution),
      line(ys, 'Fixed costs, with depreciation, write-off and interest', (y) => y.fixedAll),
      { label: 'Break-even sales', values: ys.map((y) => (y.bepSales === undefined ? '—' : rupees(y.bepSales))), n: ys.map((y) => y.bepSales), kind: 'total' },
      ratios(ys, 'Break-even, as a share of sales', (y) => y.bepPct, pct), ratios(ys, 'Cash break-even, as a share of sales', (y) => y.cashBepPct, pct),
    ],
  };
  const keyRatios: ViewTable = {
    id: 'ratios', title: 'Key ratios', first: 'Ratio', columns: years,
    rows: [
      ratios(ys, 'Current ratio', (y) => y.currentRatio), ratios(ys, 'Debt-equity', (y) => y.debtEquity),
      ratios(ys, 'TOL/TNW', (y) => y.tolTnw), ratios(ys, 'Interest cover', (y) => y.interestCover),
      ratios(ys, 'Net profit margin', (y) => y.netMarginPct, pct), ratios(ys, 'Net fixed assets ÷ term loan', (y) => y.facr), ratios(ys, 'DSCR', (y) => y.dscr),
      ...(r.collateral ? [ratios(ys, 'Security cover, with the collateral at its realisable value', (y) => y.securityCover)] : []),
    ],
  };
  // PR-15: the property's three values are its own; each paper stands on its own line at the share counted.
  const c = r.collateral, pap = r.papers, place = c ? c.market - (pap?.value ?? 0) : 0, collateral: ViewTable | undefined = c && {
    id: 'collateral', title: 'Collateral', first: 'Value', columns: ['Rupees'],
    rows: [
      ...(place > 0 || !pap ? [['Market value of the property offered, beside the project\'s assets', place], [`Realisable sale value, ${LEVELS.collateral.rsvPct}% of it: counted in the security cover`, c.rsv - (pap?.counted ?? 0)],
        [`Distress sale value, ${LEVELS.collateral.dsvPct}% of it`, c.dsv - (pap?.counted ?? 0)]] as [string, number][] : []).map(([label, n]) => ({ label, values: [rupees(n)], n: [n] })),
      ...(pap?.lines ?? []).map((l) => ({ label: `${l.label}, ${+((l.counted / l.value) * 100).toFixed(2)}% of its value counted`, values: [rupees(l.counted)], n: [l.counted] })),
      ...(pap && (place > 0 || pap.lines.length > 1) ? [{ label: 'Counted in the security cover', values: [rupees(c.rsv)], n: [c.rsv], kind: 'total' as const }] : []),
    ],
  };
  const wc: ViewTable = {
    id: 'wc', title: 'Working capital', first: 'Rupees', columns: years,
    rows: [
      line(ys, 'Stock', (y) => y.stock), line(ys, 'Debtors', (y) => y.debtors), line(ys, 'Current assets', (y) => y.currentAssets, 'total'),
      line(ys, 'Less: creditors', (y) => y.creditors), line(ys, 'Working-capital requirement', (y) => y.gap, 'total'),
      // The shares are the rule's, read from its dated data (rule 13), as the security cover's are above. With no limit
      // asked, the bank's share and the limit are not printed (FLOW1: the choice of none rules them out): the gap is the
      // owners' to meet.
      ...(r.wcLimit > 0.5 ? [
        line(ys, `Bank finance, ${BANK_SHARE}% of the working-capital requirement`, (y) => y.mpbf),
        line(ys, `By turnover: working capital, ${WORKING_CAPITAL.turnoverNeedPct}% of sales`, (y) => y.turnoverNeed), line(ys, `By turnover: bank finance, ${WORKING_CAPITAL.turnoverBankPct}% of sales`, (y) => y.turnoverBank),
        line(ys, 'Limit applied for', () => r.wcLimit, 'total'),
      ] : []),
    ],
  };
  const schedule: ViewTable = {
    id: 'schedule', title: 'Repayment schedule of the term loan', first: 'Year', columns: ['Interest', 'Principal', 'Balance at year end'],
    // SIM22c: a year that bears interest before the first sale says where its interest went, each part the engine's
    // (`idc.years`), the two adding to the year's figure as printed, in the Excel copy too (row CAST).
    rows: r.plan.schedule.flatMap((d) => {
      const s = r.idc.years.find((y) => y.fy === d.fy), to = r.idc.assets > 0.005 ? 'to the assets’ cost' : 'with the preliminary expenses';
      return [{ label: d.fy, values: [rupees(d.interest), rupees(d.principal), rupees(d.closing)], n: [d.interest, d.principal, d.closing] },
        ...(!s ? [] : s.after > 0.005 ? [
          { label: `Of which before sales, ${to}`, values: [inr(s.shown[0]), '', ''], n: [s.shown[0], undefined, undefined] },
          { label: 'Of which after, in the profit and loss', values: [inr(s.shown[1]), '', ''], n: [s.shown[1], undefined, undefined] }]
          : [{ label: `All before sales, ${to}`, values: [inr(s.shown[0]), '', ''], n: [s.shown[0], undefined, undefined] }])];
    }),
  };
  return {
    years,
    ...(worth ? { returns: { ratePct: worth.ratePct,
      ...(worth.project.irrPct !== undefined ? { projectIrr: pct(worth.project.irrPct) } : {}),
      ...(worth.promoters.irrPct !== undefined ? { promotersIrr: pct(worth.promoters.irrPct) } : {}),
      ...(worth.project.npv !== undefined ? { npv: `${worth.project.npv < 0 ? '−' : ''}₹${rupees(Math.abs(worth.project.npv))}` } : {}) } } : {}),
    tables: [cost, finance, ...(collateral ? [collateral] : []), ...(sales ? [sales] : []), pl, bs, cf, dscr, bep, keyRatios, ...(worth ? [worthTable(worth)] : []), wc, schedule],
    key: [
      { label: 'Cost of the project', value: `₹${rupees(r.projectCost)}` },
      ...(sc ? [{ label: grantOf(sc).name, value: `₹${rupees(sc.subsidy)}`, note: `${sc.ratePct}% of ₹${rupees(sc.base)}${sc.capped ? `, held to ₹${rupees(sc.ceiling as number)}` : ''}, set off after ${sc.lockInYears} years` }] : []),
      ...(r.mudra ? [{ label: 'Mudra', value: r.mudra.level.label, note: `₹${rupees(r.mudra.total)} in all, the term loan and the limit; no collateral up to ₹${rupees(r.mudra.collateralFreeUpTo)}` }] : []),
      ...(g ? [{ label: `Guarantee fee (${g.id.toUpperCase()})`, value: `${g.ratePct}% p.a.`, note: `₹${rupees(g.total)} over the loan${g.beforeStart > 0.005 ? `, ₹${rupees(g.beforeStart)} of it before sales start` : ''}` }] : []),
      ...(r.average !== undefined ? [{ label: 'Average DSCR', value: avg(r.average), note: 'cash for repayment over all years ÷ all repayments', check: 'dscrAverage' }] : []),
      ...(r.without ? [{ label: `Average DSCR without ${r.without.fy}`, value: avg(r.without.average), note: 'the last part year left out: both must reach the benchmark', check: 'dscrAverage' }] : []),
      ...(r.lowest ? [{ label: 'Lowest DSCR', value: low(r.lowest.dscr), note: `in ${r.lowest.fy}`, check: 'dscrLowest' }] : []),
      ...(worth?.project.irrPct !== undefined ? [{ label: 'The project’s return (IRR)', value: pct(worth.project.irrPct), note: `per year; worth ₹${rupees(Math.abs(worth.project.npv as number))} ${(worth.project.npv as number) >= 0 ? 'more' : 'less'} than its cost at ${worth.ratePct}%, the term loan’s rate` }] : []),
      ...(worth?.promoters.irrPct !== undefined ? [{ label: 'The promoters’ return (IRR)', value: pct(worth.promoters.irrPct), note: 'per year, on their own money' }] : []),
    ],
  };
}

/** `short`: cash below nil, which keeps the report provisional; `flags`: the scheme's rules to look at, never a decision;
 * `checks`: each lender's ratio against its level, `misses` their summary when any misses, with "Make it viable" beside it
 * (D-UX-50, D-UX-52); `collateralNote`: what the security cover needs. */
export interface ReportPreview {
  needs: string[]; blocked?: string; view?: ReportView; short?: string; runsOut?: string; flags: string[];
  /** Whether a year makes a loss and whether one pays tax: which loss assumptions apply (FLOW1). */
  taxYears?: TaxYears;
  checks?: CheckRow[]; misses?: string; /** The ratios that miss their benchmark, named in a list. */ missed?: string; collateralNote?: string;
  /** FIND3: every sale loses money, in plain words beside the verdict (`Report.losesOnSale`). */
  loses?: string;
  /** PR-22 (D-POL-88): the first full year's own sales and costs leave a loss, or too little for the loan's EMIs. Said from
   * the moment the sales and costs are in, before the loan is. */
  operating?: OperatingView;
  /** The term loan's life month by month (O2, as the DSCR's): the engine's own schedule in words. */
  schedule?: ScheduleView;
  /** CGTMSE beside collateral (hybrid security, OR7): the part it guarantees, read back. */
  hybrid?: string;
  /** Which benchmarks are the user's, and a looser one's warning (BEN1). */
  benchmarks?: string;
  /** A new unit paying the interest before its first sale: the amount to keep ready (D-POL-13). */
  ready?: string;
  /** An instalment before the first sale (SIM1p point 5): the holiday ends before sales start; the month, the sum and the
   *  year whose cash pays it, from the engine's schedule. */
  beforeSale?: string;
  /** The project's worth and return, and the promoters' return, in words (NPV1, engine/worth.ts). */
  worth?: string;
  /** The same as tiles, when the engine gives a figure. */
  worthTiles?: { tiles: WorthTile[]; why: string[] };
  /** Every ratio year by year (RATIOS, engine/ratio-set.ts), against the benchmarks the user set, as chapter 8 prints them. */
  ratios?: RatioRow[];
  /** How far from the benchmark (DSCR8d, D-12 points 3 and 9): the lowest year's break points and the DSCR over all
   *  borrowings, from `lenderReadings` (engine/what-if.ts), in the DSCR's own words (`breaksView`, `lenderLine`). */
  readings?: { breaks?: NonNullable<ReachView['breaks']>; all?: LenderLine; /** The level the lowest year over all borrowings falls below (D-POL-51). */ allBelow?: string;
    /** ISCR2 (D-POL-75): the interest service cover beside the DSCR, the engine's `iscr` on the report's plan; no pass or fail. */
    iscr?: IscrView };
  /** A limit asked far above the gap it funds in a full first year (D-POL-50): the engine's figures, each worked twice there, and its
   *  sentence for the paper. Said once; the limit stands and no figure changes. */
  aboveGap?: AboveGap;
}


/** An instalment due before the first sale (SIM1p point 5): a holiday typed that ends before sales start (12 months from a
 * December draw, the first sale in the January after) puts instalments in months with no sales. Said, with the cash that
 * pays them; never mended silently, as the holiday is the lender's term. The proving ground's examiner reads it too (SIM22). */
export const beforeSaleOf = (r: Report) => {
  const due = r.debt.months.filter((m) => m.instalment && m.month < r.start), first = due[0];
  return first ? { beforeSale: `Your first instalment, ₹${rupees(first.paid)} in ${monthText(first.month)}, falls before your first sale in ${monthText(r.start)}: the moratorium ends before sales start${due.length > 1 ? `, and ${due.length - 1} more ${due.length > 2 ? 'fall' : 'falls'} before it too` : ''}. ${first.fy}'s cash pays ${due.length > 1 ? 'them' : 'it'}, and the cash check counts ${due.length > 1 ? 'them' : 'it'}; a moratorium to the month of the first sale moves ${due.length > 1 ? 'them' : 'it'} after.` } : {};
};
/** Cash running out in words (D-UX-247): the first year under nil, then the amount short at the lowest, and its year when later. */
const runsOut = (c: NonNullable<Report['cashShort']>, rs: (n: number) => string) =>
  `Cash runs out in ${c.first}: ₹${rs(c.need)} short at its lowest${c.fy === c.first ? '' : `, in ${c.fy}`}.`;
/** FIND3 (rule 16): a business that loses on every sale, said in plain words; the engine's figures, worked twice there. */
export const losesWords = (l: NonNullable<Report['losesOnSale']>) => l.lossPer100 > 0.005
  ? `Every sale loses money: materials and other variable costs take ₹${figText(l.variablePct)} of each ₹100 of sales, so each ₹100 sold loses ₹${figText(l.lossPer100)} before any fixed cost or the loan. Selling more only loses more: the price or these costs must change.`
  : 'Every sale only pays its own materials and other variable costs, which take all of each ₹100 of sales: nothing is left for the fixed costs or the loan, however much is sold. The price or these costs must change.';
/** The operating check in words (engine/operating.ts): one line for the right pane and the verdict, and the year as a
 * ledger for Running costs and Make it work. None while the year covers the loan, or before it can be read. */
/** `brief`: a deficit in one short line, for a head and for the top of the sheet once the verdict says the rest. */
export interface OperatingView { state: 'deficit' | 'short'; line: string; brief?: string; ledger: CauseView }
export function operatingView(o: Operating | undefined, x?: ReportInput): OperatingView | undefined {
  if (!o || (o.state !== 'deficit' && o.state !== 'short')) return undefined;
  const rs = (n: number) => `₹${rupees(n)}`, owner = o.drawings > 0;
  // The sheet shows the sales at full capacity, so a first year below it says its share (the two never read as a slip).
  const use = x && x.salesBy !== 'typed' ? x.utilisationPct?.[0] : undefined;
  const rows: CauseView['rows'] = [
    { label: use !== undefined && use < 100 ? `Sales, at ${figText(use)}% of capacity` : 'Sales', value: rs(o.sales) }, { label: 'Less: variable costs', value: rs(o.variable) }, { label: 'Less: fixed costs', value: rs(o.fixed) },
    ...(owner ? [{ label: 'Less: drawings', value: rs(o.drawings) }] : []),
  ];
  const head = 'A full first year, before the loan', note = o.drawingsOpen ? { note: 'Drawings are still to be entered: they lower this further.' } : {};
  if (o.state === 'deficit') {
    // A sale that loses money is not mended by more of it, so the line about sales too low is never said of one.
    const line = o.breakEven === undefined ? losesWords({ variablePct: (o.variable / o.sales) * 100, lossPer100: Math.max(0, (o.variable / o.sales) * 100 - 100) } as NonNullable<Report['losesOnSale']>)
      : `Your expenses exceed your revenue by ${rs(o.short)} per year before loan EMIs: either sales are too low for these costs, or fixed costs${owner ? ' or drawings' : ''} are too high.`;
    return { state: 'deficit', line, brief: `Your expenses exceed your revenue by ${rs(o.short)} per year before loan EMIs`, ledger: { head, rows: [...rows, { label: 'Loss before loan EMIs', value: rs(o.short), bad: true }],
      ...(o.breakEven !== undefined ? { short: { label: 'Break-even sales at these costs', value: `₹${upRupees(o.breakEven)}` } } : {}), ...note } };
  }
  return { state: 'short', line: `A bank looks for ${o.times} times the first year’s loan EMIs to be left after costs${owner ? ' and drawings' : ''}. A full first year falls ${rs(o.short)} short of that.`,
    ledger: { head, rows: [...rows, { label: 'Left for loan EMIs', value: rs(o.left), bad: true }, { label: 'The first year of loan EMIs', value: rs(o.service as number) }, { label: `${o.times} times those EMIs`, value: rs(o.needed as number) }],
      short: { label: 'Short by', value: `₹${upRupees(o.short)}` }, ...note } };
}
const worthOf2 = (r: Report, x: ReportInput) => { const w = worthOf(r, x), tiles = worthTiles(w); return { worth: worthLine(w), ...(tiles ? { worthTiles: tiles } : {}) }; };
export function preview(s0: ReportState): ReportPreview {
  const s = fitted(s0), x = inputOf(s), r = projectReport(x);
  if ('blocked' in r) return { needs: [], blocked: r.blocked, flags: [] };
  // A need simple mode words away is still the engine's stop: said as the engine says it rather than lost (EDGE1, UX-49.1).
  const op = operatingView(operatingOf(x), x), operating = op ? { operating: op } : {};
  if ('needs' in r) { const w = needsWords(s, r.needs); return { needs: w.length ? w : r.needs, flags: [], ...operating }; }
  const asks = simple(s) ? simpleNeeds(s) : [];
  if (asks.length) return { needs: asks, flags: [], ...operating };
  const waits = pendingIn(s), open = waits ? [pendingOf(s)[waits].need] : [];
  // The tables print the cast report (row CAST): parts that add to their totals; every check reads the engine's own.
  const shown = castReport(r), lv = levelsOf(s.benchmarks), c = shown.cashShort, d = diagnose(r, x, 'fresh', lv), own = benchmarksNote(d.checks);
  // FIND2 (D-POL-58): a part first year's DSCR under its benchmark sets no suggestion; the cure that fits goes with its note.
  const cure = partCure(r, x, 'fresh', lv), checks = d.checks.map((k) => rowOf(k)).map((k) => (cure && k.id === 'dscrLowest' && k.partFirst ? { ...k, cure: cureText(cure) } : k));
  const sc = d.checks.find((k) => k.id === 'securityCover') as RatioCheck, need = sc.meets ? undefined : collateralNeeded(r, x, 'fresh', lv);
  const collateralNote = need === undefined ? undefined : need === 0
    ? `Security cover: the project’s own assets reach ${sc.level.toFixed(2)} without collateral.`
    : `Security cover: collateral with a market value of ₹${rupees(need)} or more brings it to ${sc.level.toFixed(2)}.`;
  return {
    needs: open, view: viewOf(shown, x, r, lv), schedule: lifeOf(shown), taxYears: taxYearsOf(shown.years), ...worthOf2(r, x), ratios: ratioRows(r.years.map((y) => y.books), 'report', 'fresh', lv), flags: [...r.scheme?.flags ?? [], ...(r.odd ?? []).map((o) => o.text), ...(r.idc.short ? [`Interest before the new line’s first sale, from the business’s own earnings: ₹${apart(r.idc.business, Math.max(0, r.idc.short.spare), 0, inr).join(' > ₹')} to spare in ${r.idc.short.fy} after its loans.`] : [])], checks,
    ...beforeSaleOf(r), ...(r.losesOnSale ? { loses: losesWords(r.losesOnSale) } : {}), ...operating,
    ...(limitAboveGap(r, x) ? { aboveGap: limitAboveGap(r, x) } : {}),
    ...(r.idc.promoters > 0.005 ? { ready: `Keep ₹${rupees(shown.idc.promoters)} ready for interest before your first sale: it is part of your share of the cost.` } : {}),
    ...(d.misses.length ? { missed: listed(d.misses.map(labelOf)), misses: `${verdictWords('benchmark', d.checks.length, d.misses.length, d.checks.filter((k) => k.meets === undefined).length)}: ${listed(d.misses.map(labelOf))}.` } : {}),
    ...readingsOf(r, lv),
    ...(collateralNote ? { collateralNote } : {}), ...(own ? { benchmarks: own } : {}), ...(hybridLine(r) ? { hybrid: hybridLine(r) } : {}),
    ...(c ? { runsOut: c.first, short: `${runsOut(c, rupees)} The promoters would need that much more, or the costs or loans be changed, to keep it at nil or above.` } : {}),
  };
}

/** The lender's readings in the DSCR's words: none worked out here; a reading the engine cannot give is left out. */
function readingsOf(r: Report, lv: Levels): Pick<ReportPreview, 'readings'> {
  const x = lenderReadings(r, 'fresh', lv), b = x.breaks && 'fy' in x.breaks ? x.breaks : undefined;
  // Rahul, 05-12-2026 (D-POL-51): the DSCR over all borrowings is judged against the level the term-loan DSCR is held
  // to, and a lowest year below it is said beside it; the verdict stays the term-loan DSCR's (D-POL-01).
  const level = levelFor('dscrLowest', 'fresh', lv);
  const a = x.allBorrowings && 'rows' in x.allBorrowings ? lenderLine(LENDER.all.label, x.allBorrowings, { minimum: level }) : undefined;
  const ic = x.iscr && 'years' in x.iscr ? iscrView(x.iscr) : undefined;
  const readings = { ...(b ? { breaks: breaksView(b, level) } : {}), ...(a ? { all: a } : {}), ...(a?.lowMeets === false ? { allBelow: level.toFixed(2) } : {}), ...(ic ? { iscr: ic } : {}) };
  return Object.keys(readings).length ? { readings } : {};
}

/** The loan's life from the engine's schedule and the terms it was worked on: their way of repaying named as the page
 *  names it, the stepped rise as the engine sets it. */
function lifeOf(r: Report): ScheduleView {
  const t = r.loanTerms, style = t.style ?? 'emi';
  const way: RepaymentWay = style === 'emi' ? 'emi' : style === 'stepped' ? 'stepped' : t.frequency === 'quarterly' ? 'quarterly' : 'monthly';
  return scheduleView(r.debt, way, style === 'stepped' ? stepOf(t as LoanTerms) : 0, t.moratoriumMonths, t.holidayInterest === 'lump');
}

/** CGTMSE beside collateral, read back from the engine's figures: the part guaranteed and the part the property backs. */
function hybridLine(r: Report): string | undefined {
  const g = r.guarantee;
  return g?.id === 'cgtmse' && g.collateral > 0
    ? `CGTMSE guarantees = loans ₹${rupees(g.cover)} − the ${r.papers ? 'collateral' : 'property'}'s ₹${rupees(g.collateral)} = ₹${rupees(g.guaranteed)}; the ${r.papers ? 'collateral' : 'property'} is set against the term loan first. Its fee is on that part only.`
    : undefined;
}

/** The tenure's two parts, as the line under its box and every fix say them: "6 months moratorium + 84 monthly EMIs". */
export const tenureSplit = (l: ReportInput['loan'], n = emisOf(l) ?? 0) => {
  const hold = l.moratoriumMonths ?? 0;
  return `${hold ? `${hold} month${hold === 1 ? '' : 's'} moratorium + ` : ''}${n} ${l.frequency === 'quarterly' ? 'quarterly instalments' : l.style === 'emi' || !l.style ? 'monthly EMIs' : 'monthly instalments'}`;
};
/** The line under the tenure's box, live as it is typed: its two parts. One too short to repay in is a limit (engine/report-review.ts). */
export function tenureLine(s: ReportState): string | undefined {
  const l = inputOf(s).loan, hold = l.moratoriumMonths, n = emisOf(l), each = PERIOD_MONTHS[l.frequency ?? 'monthly'];
  if (n === undefined || hold === undefined || l.tenureMonths === undefined || hold < 0 || l.tenureMonths - hold < SHORTEST_EMIS) return undefined;
  const last = hold + n * each;
  return `${tenureSplit(l, n)}${last < l.tenureMonths ? `, the last in month ${last}` : ''}`;
}
/** The loan period read back under its boxes (D-UX-174): the holiday and the repayment in all, each limit on it within or
 * not (engine/repayment.ts); undefined until both are known. It says once what a loan past the longest is. */
export function periodLine(s: ReportState): { text: string; checks: { text: string; within: boolean; by: 'pmegp' | 'msme' }[] } | undefined {
  const p = periodOf(inputOf(s));
  if (!p) return undefined;
  const repaid = years(p.repayment, 12);
  const text = `Loan tenure: ${years(p.months, 12)} (${p.holiday ? `a moratorium of ${p.holiday} month${p.holiday === 1 ? '' : 's'}, then` : 'no moratorium,'} ${repaid} of instalments).`;
  const checks = p.limits.map((l) => ({ within: l.within, by: l.by, text: l.by === 'pmegp'
    ? `PMEGP repays over ${(l.least as number) / 12} to ${l.most / 12} years after the moratorium: ${repaid} is ${l.within ? 'within' : 'outside'}.`
    : l.within ? `Within the ${l.most} months banks commonly allow a small business.`
      : `Longer than the ${l.most} months banks commonly allow a small business. Reduce the total tenure to ${l.most} months or less.` }));
  // The scheme's own limit first.
  return { text, checks: [...checks.filter((_, k) => p.limits[k].by === 'pmegp'), ...checks.filter((_, k) => p.limits[k].by !== 'pmegp')] };
}

/** The loan period as a strip (O2c): the holiday and the instalments in months, and the longest lenders commonly allow
 * a small business, from engine/repayment.ts; with each part in words. */
export function periodParts(s: ReportState): { holiday: number; repayment: number; months: number; most: number; inAll: string; holidayText: string; repaid: string } | undefined {
  const p = periodOf(inputOf(s));
  if (!p) return undefined;
  const most = p.limits.find((l) => l.by === 'msme')?.most ?? p.months;
  return { holiday: p.holiday, repayment: p.repayment, months: p.months, most, inAll: `${years(p.months, 12)} in total`,
    holidayText: p.holiday ? `${p.holiday} month${p.holiday === 1 ? '' : 's'}` : 'none', repaid: years(p.repayment, 12) };
}

/** The loan terms the borrower typed that no longer fit the case (MODE3c, engine/report-links.ts): a holiday ending before
 * the first sale, a PMEGP repayment outside its band, a loan longer than the longest. Notes, never enforced. */
export function reportMisfitsOf(s: ReportState): ReportMisfit[] {
  const x = inputOf(s), p = periodOf(x);
  return reportMisfits({
    holidayMonths: x.loan.moratoriumMonths, holidayTyped: !!s.loan.moratoriumMonths.trim(), toStartMonths: x.monthsToStart, monthsEach: PERIOD_MONTHS[x.loan.frequency ?? 'monthly'],
    repaymentMonths: p?.repayment, pmegp: x.scheme?.id === 'pmegp', ...(x.loan.disbursed ? { drawn: x.loan.disbursed } : {}),
  });
}
/** A misfit's one tap: the fitting holiday or years put in the box, as if typed. */
export function takeReportMisfit(s: ReportState, m: ReportMisfit): ReportState {
  return takeOf(s, m.take);
}
/** A misfit's second tap (PROVE1): the first sale moved to the month of the first instalment, in the box it is typed in. */
export function takeReportMisfitAlt(s: ReportState, m: ReportMisfit): ReportState {
  const k = m.alt?.take.toStart, drawn = simpleTerms(s).drawn;
  if (k === undefined) return s;
  return s.monthsToStart.trim() ? { ...s, monthsToStart: String(k) } : drawn ? { ...s, sellFrom: addMonths(drawn, k) } : s;
}
function takeOf(s: ReportState, t: ReportMisfit['take']): ReportState {
  if (!t) return s;
  // The holiday left blank follows the first sale (`holidayAssumed`), so it keeps fitting when the sale moves.
  return 'holiday' in t ? { ...s, loan: { ...s.loan, moratoriumMonths: '' } } : { ...s, tenure: String(t.tenure), years: undefined };
}

/** A way to repay as the comparison shows it: the engine's figures in words, none worked out here. `lines`: the ratios in
 * question on this way, each with its tone. */
export interface WayLine { text: string; meets?: boolean }
export interface WayRow {
  value: Repayment; label: string; interest: string; instalments: string; lines: WayLine[]; meets: boolean; proposed: boolean; now: boolean; least: boolean;
  /** The card's figures (Rahul's review of the check, 16-11-2026, point 8): the first instalment and what it does after,
   * and the engine's own amounts, for the instalments' shape and the interest's bar. */
  style: Way['style']; first: string; per: string; then: string; firstN: number; lastN: number; interestN: number;
  /** One line a way (UX-96.7): the payment, and where it goes when it changes ("₹1.56L → ₹0.79L/mo"); the interest over the loan. */
  pay: string; cost: string;
}
export interface RepaymentView { lead: string; rows: WayRow[]; notes: string[] }
/** An amount in the few characters a row has: crore and lakh to two places, whole rupees where two places would lose too much. */
const inLakh = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)}Cr` : `₹${(n / 1e5).toFixed(2)}L`);
const payLine = (w: Way) => {
  const per = w.frequency === 'quarterly' ? '/quarter' : '/mo', short = Math.max(w.first, w.last) >= 1e5 ? inLakh : (n: number) => `₹${rupees(n)}`;
  return w.style === 'emi' ? `₹${rupees(w.first)}${per}` : `${short(w.first)} → ${short(w.last)}${per}`;
};
const valueOf = (w: Way): Repayment => (w.frequency === 'quarterly' ? 'quarterly' : w.style === 'equal-principal' ? 'monthly' : w.style);
const stepText = (w: Way) => `${+(w.step * 100).toFixed(1)}%`;
const wayLabel = (w: Way) => (w.style === 'stepped' ? `Stepped: rising ${stepText(w)} per year` : (REPAYMENT_CHOICES.find((c) => c.value === valueOf(w)) as { label: string }).label);
/** A ratio on one way, in the bars' words: its worst year's figure, then whether it meets its target. The part first
 * year, shown and never judged (D-POL-47, D-POL-49), is said once, on the checks, never again on each way. */
function wayLine(k: RatioCheck): WayLine {
  const r = rowOf({ ...k, partFirst: undefined }), read = k.worst !== undefined && !k.why && !k.na ? `${k.label} ${r.worst}` : `${k.label}: ${inSentence(r.worst)}`;
  return k.meets === undefined ? { text: `${read}.` } : { text: `${read}: ${k.meets ? 'meets' : 'misses'}, benchmark ${r.level}.`, meets: k.meets };
}
/** The ways to repay compared (OR5, D-UX-198; engine/repayment.ts): each on the interest it pays over the loan and the
 * ratios in question, the cheapest first, and the cheapest that misses no benchmark proposed. The ratios in question are
 * those a way misses (the owner's ask: never the DSCR when it is not one of them); when every way meets them all, the
 * lowest-year DSCR, the ratio the instalments move most. The way in use stays as typed (EMI in simple mode, an assumption
 * listed) until the borrower takes another. */
export function repaymentView(s: ReportState): RepaymentView | undefined {
  const c = compareRepayments(inputOf(s), levelsOf(s.benchmarks));
  if (!c) return undefined;
  const missed = new Set(c.ways.flatMap((w) => w.misses)), asked = c.now.checks.map((k) => k.id).filter((id) => missed.has(id));
  const rows = c.ways.map((w, i): WayRow => {
    const low = w.checks.find((k) => k.id === 'dscrLowest'), every = w.frequency === 'quarterly' ? 'quarter' : 'month';
    const lowest = w.lowest && low ? `${ratioAt(w.lowest.dscr, low)} in ${w.lowest.fy}` : '—';
    return {
      value: valueOf(w), label: wayLabel(w), interest: `₹${rupees(w.interest)}`, meets: !w.misses.length, proposed: w === c.proposed, now: w === c.now,
      style: w.style, first: `₹${rupees(w.first)}`, per: w.style === 'emi' ? `per ${every}` : `the first ${w.style === 'stepped' ? 'year, per month' : every}`,
      then: w.style === 'emi' ? `the same every ${every}` : w.style === 'stepped' ? `rising each year to ₹${rupees(w.last)}` : `falling to ₹${rupees(w.last)}`,
      firstN: w.first, lastN: w.last, interestN: w.interest,
      pay: payLine(w), cost: w.interest >= 1e5 ? inLakh(w.interest) : `₹${rupees(w.interest)}`,
      least: i === 0 && !c.proposed && c.ways.length > 1,
      instalments: w.style === 'emi' ? `₹${rupees(w.first)} per month` : w.style === 'stepped' ? `₹${rupees(w.first)} per month in the first year, rising to ₹${rupees(w.last)}`
        : `₹${rupees(w.first)} the first ${every}, falling to ₹${rupees(w.last)}`,
      lines: !asked.length ? [{ text: `Lowest-year DSCR ${lowest}. Meets every benchmark.`, meets: true }]
        // More than two in question: the bars above show each, so a way says only what it misses.
        : asked.length > 2 ? [w.misses.length ? { text: `Misses ${listed(w.misses.map(labelOf))}.`, meets: false } : { text: 'Meets every benchmark.', meets: true }]
          : [...asked.map((id) => wayLine(w.checks.find((k) => k.id === id) as RatioCheck)), ...(w.misses.length ? [] : [{ text: 'Meets every benchmark.', meets: true }])],
    };
  });
  const p = rows.find((r) => r.proposed), same = c.ways.every((w) => w.misses.join() === c.now.misses.join());
  const them = asked.length > 2 ? `${asked.length} ratios` : listed(asked.map(labelOf));
  const lead = rows.length === 1 ? 'One way to repay quarterly instalments: equal principal.'
    : p ? `${p.label} pays the least interest of the ways that meet every benchmark${p.now ? ': the way in use' : ''}.`
      : same ? `${them[0].toUpperCase()}${them.slice(1)} ${asked.length > 1 ? 'miss' : 'misses'} whichever way the loan is repaid: the ways differ in the interest and the instalments. What fixes ${asked.length > 1 ? 'them' : 'it'} is under “Make it work” above.`
        : 'No way to repay meets every benchmark with the figures as typed.';
  const notes = [
    ...(c.ways.some((w) => w.style === 'stepped') ? [`A stepped instalment is level within each year and rises each new year by up to ${STEPPED.stepPct}%. The last year's is held to ${STEPPED.lastToFirstMost} times the first year's at most, until a bank sets its own.`] : []),
    ...(c.noStep === 'quarterly' ? ['An EMI and a stepped instalment are worked every month: choose monthly instalments to compare them.']
      : c.noStep === 'short' ? ['No stepped way: the instalments end within a year.'] : []),
  ];
  return { lead, rows, notes };
}

/** The collateral field's hint: what its values are (engine/data/ratios.json, the owner's figures). */
export const COLLATERAL_HINT = `Its realisable sale value, ${LEVELS.collateral.rsvPct}% of it, counts in the security cover; its distress sale value, ${LEVELS.collateral.dsvPct}%, is shown.`;

/** The project stands on its own figures (Rahul, 26-12-2026, UX-96.1): every benchmark is met, the cash never runs out and the
 * first full year does not lose money. A benchmark not worked out yet holds nothing back. Until then the page keeps to why,
 * the fixes and the sliders; the report, its write-up and its cover come after. */
export const standsOf = (p: ReportPreview) => !!p.view && !p.blocked && !p.misses && !p.runsOut && p.operating?.state !== 'deficit';

/** The status counts only questions with a box (OR11's O1): cash below nil is a result, said by the verdict, and keeps
 * only the document provisional (D-UX-49, `allNeeds`). */
export const statusText = (p: ReportPreview, more = 0) => {
  const n = p.needs.length + more;
  return p.blocked ? 'No figures' : n ? questionsLeft(n) : ALL_ANSWERED;
};

const years = (n: number, perYear: number) => {
  const y = Math.floor(n / perYear), m = ((n % perYear) * 12) / perYear;
  return [y ? `${y} year${y > 1 ? 's' : ''}` : '', m ? `${m} month${m > 1 ? 's' : ''}` : ''].filter(Boolean).join(' ');
};

/** "Make it viable" (D-UX-50, D-UX-52) as a board (MV2b): the engine's changes (engine/viable.ts), each alone, the rest as
 * typed, the borrower's first, then the lender's. Each card: the lever, how far it moves (and a bar of now against needed),
 * the ratios it brings to their level and those it leaves short, and whether it is within reach. */
/** Cash running out that a change leaves. */
const cashLeft = (o: Outcome) => (o.cashNeed ? `Cash still runs out: the promoters would need ₹${upRupees(o.cashNeed)} more.` : undefined);
const chips = (o: Outcome) => ({ fixes: o.fixes.map(labelOf), still: o.still.map(labelOf) });
/** What sets a change's answer: the tests that miss one step short of it, each with its year (SIM1p, point 6). */
const setByOf = (o: Outcome) => (o.setBy?.length ? ` Set by ${o.setBy.map((b) => `${labelOf(b.id)}${b.fy ? ` in ${b.fy}` : ''}`).join(' and ')}.` : '');

export function viableOf(s: ReportState): ViableView | undefined {
  const lv = levelsOf(s.benchmarks), v = makeViable(inputOf(s), lv);
  if ('needs' in v || 'blocked' in v) return undefined;
  const lines: ViableLine[] = [], sl = v.sales, push = (l: Omit<ViableLine, 'by'>, by: ViableLine['by'] = 'borrower') => lines.push({ ...l, by });
  const none = { fixes: [], still: [] }, rs = (x: number) => `₹${rupees(x)}`;
  const smaller = (id: string, head: string, l: NonNullable<typeof v.loan>, text: string) =>
    push({ id, head, text: `${text}${setByOf(l)}`, move: `${rs(l.now - l.largest)} less`, bars: { now: l.now, to: l.largest, nowText: rs(l.now), toText: rs(l.largest) }, note: cashLeft(l), ...chips(l) });
  if (sl && v.meets) {
    push({ id: 'sales', head: 'Sales can fall', ...none, ...(sl.tenths < 0 ? {
      move: `${(-sl.tenths / 10).toFixed(1)}%`, at: -sl.tenths / 10, bars: { now: sl.now, to: sl.needed, nowText: rs(sl.now), toText: `₹${upRupees(sl.needed)}` },
      // The fall is the card's figure (`move`), so the words do not repeat it (review finding 10).
      text: `Sales in ${sl.fy}: ₹${rupees(sl.now)} → ₹${upRupees(sl.needed)}, and every ratio still meets its benchmark.`,
      span: [{ id: 'sales', what: `Sales in ${sl.fy}`, now: rs(sl.now), to: `₹${upRupees(sl.needed)}` }],
    } : { text: 'Any fall in sales makes a ratio miss its benchmark.' }) });
    // Rahul's review of NEW2 (point 4): the costs and the interest rate beside the sales, worked the same way by the engine.
    const pc = (n: number) => `${(Math.round(n * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}%`, or = (c: boolean) => (c ? ' or more' : '');
    if (v.costs) {
      const c = v.costs;
      push({ id: 'costs', head: 'Costs can rise', ...none, ...(c.tenths > 0 ? {
        move: `${(c.tenths / 10).toFixed(1)}%${or(c.capped)}`, at: c.tenths / 10,
        text: `Variable costs: ${pc(c.variable.now)} → ${pc(c.variable.most)} of sales; fixed costs: ₹${rupees(c.fixed.now)} → ₹${rupees(c.fixed.most)} per year; together, and every ratio still meets its benchmark.`,
        span: [{ id: 'variable', what: 'Variable costs', now: pc(c.variable.now), to: `${pc(c.variable.most)}${or(c.capped)}` },
          { id: 'fixed', what: 'Fixed costs', now: rs(c.fixed.now), to: `${rs(c.fixed.most)}${or(c.capped)}` }],
      } : { text: 'Costs cannot rise at all before a ratio misses its level.' }) });
    } else if (v.costsNone) push({ id: 'costs', head: 'Costs can rise', text: v.costsNone, ...none });
    if (v.rate) {
      const r = v.rate;
      push({ id: 'rate', head: 'The interest rate can rise', ...none, ...(r.tenths > 0 ? {
        move: `+${(r.tenths / 10).toFixed(1)} points${or(r.capped)}`, at: r.tenths / 10,
        text: `The term loan’s rate: ${pc(r.term.now)} → ${pc(r.term.most)}${r.wc ? `; the working-capital limit’s: ${pc(r.wc.now)} → ${pc(r.wc.most)}` : ''}; and every ratio still meets its benchmark.`,
        span: [{ id: 'term', what: 'Term loan’s rate', now: pc(r.term.now), to: `${pc(r.term.most)}${or(r.capped)}` },
          ...(r.wc ? [{ id: 'wcRate', what: 'Interest rate on the limit', now: pc(r.wc.now), to: `${pc(r.wc.most)}${or(r.capped)}` }] : [])],
      } : { text: 'The interest rate cannot rise at all before a ratio misses its level.' }) });
    } else if (v.rateNone) push({ id: 'rate', head: 'The interest rate can rise', text: v.rateNone, ...none });
  } else if (sl) {
    const u = sl.use, distinct = u ? u.needed.filter((x, k) => k === 0 || Math.abs(x - u.needed[k - 1]) > 1e-9) : [], top = u ? Math.max(...u.needed) : 0;
    push({ id: 'sales', head: 'Higher sales', move: `+${(sl.tenths / 10).toFixed(1)}%`, ...chips(sl),
      bars: { now: sl.now, to: sl.needed, nowText: rs(sl.now), toText: `₹${upRupees(sl.needed)}` },
      text: `Sales ${(sl.tenths / 10).toFixed(1)}% higher in every year: ₹${rupees(sl.now)} → ₹${upRupees(sl.needed)} in ${sl.fy}.${setByOf(sl)}`,
      ...(u?.overFull ? { reach: { out: true, text: `Out of reach at this capacity: it needs ${upPct(top)}% of it. Only a higher price or a larger capacity can support it.` } }
        // PR-22 (D-POL-88): no lender believes a first year this much higher on its own, so it is never offered as a way.
        : sl.tenths > OPERATING.salesUpMostPct * 10 ? { reach: { out: true, text: `Out of reach: a bank would not accept sales more than ${OPERATING.salesUpMostPct}% above the plan. Look at the costs and the loan first.` } }
        : u?.overMost ? { reach: { out: false, text: `Above the ${LEVELS.capacity.mostUsePct}% use of the capacity a plan takes at most: give the reason it can.` } } : {}),
      note: [
        sl.price && u ? `That is a price of ₹${sl.price.now} → ₹${(Math.ceil(sl.price.needed * 100 - 1e-6) / 100).toFixed(2)} ${soldBy(s.products[0]?.unit).per} at the same use, or the use of the capacity at ${distinct.map((x) => `${upPct(x)}%`).join(', then ')} at the same price.`
          : u ? `That is every price ${(sl.tenths / 10).toFixed(1)}% higher at the same use, or the use of the capacity at ${distinct.map((x) => `${upPct(x)}%`).join(', then ')} at the same prices.` : '',
        cashLeft(sl) ?? '',
      ].filter(Boolean).join(' ') || undefined });
  } else if (v.salesNone) push({ id: 'sales', head: 'Higher sales', text: v.salesNone, ...none });
  if (v.loan) smaller('loan', 'A smaller term loan', v.loan, `Term loan: ₹${rupees(v.loan.now)} → at most ₹${rupees(v.loan.largest)}, with ₹${upRupees(v.loan.more)} more from the promoters.`);
  else if (v.loanNone) push({ id: 'loan', head: 'A smaller term loan', text: v.loanNone, ...none });
  if (v.wc) smaller('wc', 'A smaller working-capital limit', v.wc, `Working-capital limit: ₹${rupees(v.wc.now)} → at most ₹${rupees(v.wc.largest)}, ${v.wc.more >= 0.5 ? `with ₹${upRupees(v.wc.more)} more margin from the promoters` : 'with no more margin from the promoters'}.`);
  else if (v.wcNone) push({ id: 'wc', head: 'A smaller working-capital limit', text: v.wcNone, ...none });
  if (v.own) {
    const o = v.own;
    push({ id: 'own', head: 'A larger cash buffer', text: `Additional cash buffer kept in business: ${rs(o.now)} → ${rs(o.needed)}, over and above the project margin.${setByOf(o)}`,
      move: `+${rs(o.needed - o.now)}`, bars: { now: o.now, to: o.needed, nowText: rs(o.now), toText: rs(o.needed) }, note: cashLeft(o), ...chips(o) });
  } else if (v.ownNone) push({ id: 'own', head: 'A larger cash buffer', text: v.ownNone, ...none });
  if (v.collateral && v.collateral.now !== undefined && v.collateral.needed > v.collateral.now) {
    const c = v.collateral as { now: number; needed: number };
    push({ id: 'collateral', head: 'More collateral', move: `+${rs(c.needed - c.now)}`, bars: { now: c.now, to: c.needed, nowText: rs(c.now), toText: rs(c.needed) },
      text: `Collateral at market value: ₹${rupees(c.now)} → ₹${rupees(c.needed)}, for the security cover.`,
      fixes: [labelOf('securityCover')], still: v.diagnosis.misses.filter((id) => id !== 'securityCover').map(labelOf) });
  }
  const longest = LEVELS.term.longestMonths;
  const longer = (id: string, head: string, l: Longer, unit: string, text: string) =>
    push({ id, head, text: `${text}${setByOf(l)}`, move: `+${l.needed - l.now} ${unit}${l.needed - l.now > 1 ? 's' : ''}`, bars: { now: l.now, to: l.needed, nowText: String(l.now), toText: String(l.needed) }, note: cashLeft(l), ...chips(l) }, 'lender');
  if (v.moratorium) longer('moratorium', 'A longer moratorium', v.moratorium, 'month', `Moratorium before the first instalment: ${v.moratorium.now} → ${v.moratorium.needed} months, the total tenure within ${longest} months.`);
  else if (v.moratoriumNone) push({ id: 'moratorium', head: 'A longer moratorium', text: v.moratoriumNone, ...none }, 'lender');
  if (v.instalments) {
    const i = v.instalments, every = i.perYear === 4 ? 'quarterly' : 'monthly';
    longer('repayment', 'A longer tenure', i, 'instalment', `${every.charAt(0).toUpperCase()}${every.slice(1)} instalments after the moratorium: ${i.now} → ${i.needed}, ${years(i.needed, i.perYear)}, the total tenure within ${longest} months.`);
  } else if (v.instalmentsNone) push({ id: 'repayment', head: 'A longer tenure', text: v.instalmentsNone, ...none }, 'lender');
  return {
    meets: v.meets, title: v.meets ? 'Headroom: every ratio meets the benchmarks' : 'The levers: any one of these alone', lines,
    foot: `${ratiosWord(lv) === 'default benchmark ratios' ? 'The default benchmark ratios' : 'The benchmark ratios: yours where you changed them, else the defaults'}, meant for a new or increased loan and not yet checked against an RBI publication; each bank sets its own. Each change is worked alone by the engine, the rest as typed. Change the figures above only to what the business can really reach: a bank tests sales against the market and the capacity.`,
  };
}

// ---- Make it work (OR11d, D-UX-249 to D-UX-252): what holds the loan back, then the ways that make it work alone ----

const CAUSE_WORDS: Record<Cause, [string, string]> = {
  earns: ['Repayment capacity too low', 'The cash and the profit fall short of the instalments and the interest.'],
  cushion: ['Current ratio too low', 'Stock, debtors and cash are low against the debts due within a year.'],
  own: ['Promoters’ contribution too low', 'Debt is high compared with the promoters’ capital.'],
  assets: ['The assets wear out faster than the loan is repaid', 'The fixed assets, written down each year, lose value faster than the term loan is repaid.'],
};
/** The benchmarks missed, under what holds each back (engine/work.ts's causes), from the rows the page already has: the
 * Check step groups them at once, without waiting for Make it work. The security cover has no cause: its row says its own. */
export function heldOf(checks: CheckRow[]): { cause: Cause; head: string; text: string; rows: CheckRow[] }[] {
  return (Object.keys(CAUSE_WORDS) as Cause[]).map((cause) => {
    const rows = checks.filter((c) => c.verdict === 'misses' && CAUSE_OF[c.id as RatioId] === cause);
    // Only the interest cover missed: the cash pays the loan (the DSCRs, which set the largest loan, meet), so "earns too
    // little for this loan" would contradict the figure above it (Rahul's review of NEW2): it is the profit, thin
    // against the interest, that holds it back.
    const [head, text] = cause === 'earns' && rows.length > 0 && rows.every((r) => r.id === 'interestCover') ? THIN_PROFIT : CAUSE_WORDS[cause];
    return { cause, head, text, rows };
  }).filter((h) => h.rows.length > 0);
}
const THIN_PROFIT: [string, string] = ['Interest cover too low', 'The cash pays the instalments, but the profit before interest and tax is too low against all the interest.'];
/** The ways that change the loan; the rest keep it as asked. */
const LOAN_WAYS = new Set<WayId>(['fix', 'wc', 'moratorium', 'instalments', 'loan']);
/** A question a way leaves open (D-UX-251 (b)): the plant's sales at full running, or the larger plant's cost. Its card
 * says it in a line (`note`); Use this then asks it once, at the top of the step (CHECK1). */
export interface WorkAsk { id: 'plantSales' | 'plantCost'; label: string; hint: string; value: string; note: string }
export interface WorkCard {
  id: WayId; key: string; head: string; text: string; notes: string[]; fixes: string[]; still: string[]; reaches: boolean; ask?: WorkAsk;
  /** The figures Use this writes. */
  change: Change;
  /** A mix's changes, one a line (PR-22); `first`: a first step only, the year's costs and first EMIs covered with other
   * benchmarks still short (`still`). */
  lines?: string[]; first?: true;
  /** A repayment taken to whole years (D-POL-24): the fewest instalments that work, the line said of them, their button. */
  least?: { line: string; use: string; change: Change };
}
export interface WorkView {
  held: { cause: Cause; head: string; text: string; rows: CheckRow[] }[]; misses: number;
  years: { fy: string; dscr: string; meets: boolean; months: number }[]; dscrLevel: string;
  cash?: string; amount: string;
  keep: WorkCard[]; keepNot: WorkCard[]; useCannot?: string;
  change: WorkCard[]; changeNot: WorkCard[]; changeNone?: string;
  /** PR-22: the year loses money before the loan, or leaves too little for it: its own figures are mended first. `unmet`:
   * what every realistic change together still leaves. */
  operating?: OperatingView; unmet?: string;
}
/** A ratio to two places, or to four where two would contradict its verdict (1.2496 against 1.25). */
export const ratioText = (v: number, level: number) => sidedText(v, level);
const pctOf = (n: number) => `${+n.toFixed(2)}%`;
export const usesOf = (u?: number[]) => (u ?? []).map(pctOf).join(', ');
const priceText = (n: number) => `₹${inr(n, Number.isInteger(n) ? 0 : 2)}`;

/** Make it work on the page: none while the report has no figures, or misses nothing (the security cover aside) and its cash
 * stays at nil or above. */
export function workView(s: ReportState): WorkView | undefined {
  const x = inputOf(s), lv = levelsOf(s.benchmarks), sales = amountOf(s.plantSales ?? ''), cost = amountOf(s.plantCost ?? '');
  const w0 = makeWork(x, { levels: lv, ...(sales !== undefined && sales > 0 ? { plantSales: sales } : {}), ...(cost !== undefined && cost > 0 ? { plantCost: cost } : {}) });
  // FLOW1, REPORT9: a way the case's early choices rule out (a trader's larger plant) is never offered.
  const out = ruledOut(s), offered = (ws: WorkWay[]) => (out.has('plant') ? ws.filter((v) => v.id !== 'capacity') : ws);
  const w = 'keep' in w0 ? { ...w0, keep: offered(w0.keep), change: offered(w0.change), not: offered(w0.not) } : w0;
  if ('needs' in w || 'blocked' in w || (w.meets && !w.cash)) return undefined;
  const rs = (n?: number) => `₹${rupees(n ?? 0)}`, label = (ids: RatioId[]) => ids.map(labelOf);
  const perYear = x.loan.frequency === 'quarterly' ? 4 : 12, n0 = emisOf(x.loan) as number, prods = x.products ?? [];
  // The term a bank writes: the holiday and the instalments together (D-POL-24).
  const hold = x.loan.moratoriumMonths ?? 0, monthsOf = (n: number, h = hold) => h + (n * 12) / perYear, termOf = (n: number) => years(monthsOf(n), 12);
  const was = x.loan.tenureMonths as number, longer = (n: number) => `${was} → ${monthsOf(n)} months`;
  const unit = soldBy(s.products[0]?.unit), first = w.years[0], most = LEVELS.capacity.mostUsePct;
  const at85 = (c: Change) => (c.utilisationPct ? `, with capacity utilisation in every year: ${usesOf(x.utilisationPct)} → ${most}%` : '');
  const each = (c: Change, f: 'price' | 'unitsMonth') => (c.products ?? []).map((p, i) => {
    const name = prods[i]?.name?.trim() || (prods.length > 1 ? `${lineWord(s)} ${i + 1}` : ''), u = soldBy(prods[i]?.unit);
    const now = prods[i]?.[f] as number, to = p[f];
    return `${name ? `${name}: ` : ''}${f === 'price' ? `${priceText(now)} → ${priceText(to)} ${u.per}` : `${inr(now)} → ${inr(to)} ${u.many} per month at full capacity`}`;
  }).join('; ');
  const byMonth = (n?: number) => rs((n ?? 0) / 12);
  // A mix (PR-22): each of its changes in the words of the way it is, one a line.
  const partsOf = (c: Change): string[] => [
    ...(c.sales !== undefined ? [words.sales(c)[1]] : c.products ? [words.price(c)[1]] : c.utilisationPct ? [words.use(c)[1]] : []),
    ...(c.fixedCosts !== undefined ? [words.fixed(c)[1]] : []), ...(c.drawingsMonth !== undefined ? [words.drawings(c)[1]] : []), ...(c.variablePct !== undefined ? [words.variable(c)[1]] : []),
  ];
  const words: Record<WayId, (c: Change) => [string, string]> = {
    fixed: (c) => ['Lower fixed costs', `Monthly fixed costs: ${byMonth(costsOf(x).fixedCosts)} → ${byMonth(c.fixedCosts)}.`],
    drawings: (c) => ['Lower drawings', `Monthly drawings: ${rs(x.drawingsMonth)} → ${rs(c.drawingsMonth)}.`],
    combo: (c) => ['Several changes together', partsOf(c).join(' ')],
    sales: (c) => ['Sell more', `${x.salesBy === 'expansion' ? 'Existing sales' : 'Sales'} in a full first year: ${rs(x.sales)} → ${rs(c.sales)}.`],
    salesLonger: (c) => [`Sell a little more, over a tenure of ${termOf(c.instalments as number)}`,
      `Sales in a full first year: ${rs(x.sales)} → ${rs(c.sales)}; total tenure: ${longer(c.instalments as number)}, at the bank’s discretion.`],
    use1: (c) => ['Fill faster in the first year', `Capacity utilisation in the first year: ${pctOf((x.utilisationPct ?? [])[0])} → ${pctOf((c.utilisationPct ?? [])[0])}, the later years as entered: ${usesOf(c.utilisationPct)}.`],
    use: (c) => ['Fill faster', `Capacity utilisation: ${usesOf(x.utilisationPct)} → ${usesOf(c.utilisationPct)}.`],
    price: (c) => [c.utilisationPct ? `Charge more, and run at ${most}%` : 'Charge more', `${prods.length > 1 ? 'Every price higher: ' : 'A price of '}${each(c, 'price')}${at85(c)}.`],
    capacity: (c) => [`${x.salesBy === 'expansion' ? 'A larger line' : 'A larger plant'}${c.utilisationPct ? `, run at ${most}%` : ''}`, `${each(c, 'unitsMonth')}${at85(c)}.`],
    growth: (c) => ['Grow faster', c.salesGrowthPct !== undefined ? `Annual sales growth: ${pctOf(x.salesGrowthPct as number)} → ${pctOf(c.salesGrowthPct)}.`
      : `Annual price growth: ${pctOf(x.priceGrowthPct as number)} → ${pctOf(c.priceGrowthPct as number)}.`],
    cash: (c) => ['Keep a larger cash buffer', `Additional cash buffer kept in business: ${rs(x.cashAtStart ?? 0)} → ${rs(c.cashAtStart)}, over and above the project margin.`],
    variable: (c) => ['A better margin', `Materials and other variable costs: ${pctOf(costsOf(x).variablePct as number)} → ${pctOf(c.variablePct as number)} of sales.`],
    fix: (c) => [c.instalments !== undefined ? `Borrow less, over a tenure of ${termOf(c.instalments)}` : 'Borrow less',
      `Term loan: ${rs(x.loan.amount)} → ${rs(c.amount)}${c.instalments !== undefined ? `; total tenure: ${longer(c.instalments)}` : ''}.`],
    loan: (c) => ['Borrow less', `Term loan: ${rs(x.loan.amount)} → ${rs(c.amount)}.`],
    wc: (c) => ['A smaller working-capital limit', `Working-capital limit: ${rs(x.wcLimit)} → ${rs(c.wcLimit)}.`],
    moratorium: (c) => ['A longer moratorium', `Moratorium before the first instalment: ${x.loan.moratoriumMonths} → ${c.moratoriumMonths} months, the total tenure ${was} → ${monthsOf(n0, c.moratoriumMonths)} months, at the bank’s discretion.`],
    instalments: (c) => ['A longer tenure', `Total tenure: ${longer(c.instalments as number)} (${tenureSplit(x.loan, c.instalments)}), at the bank’s discretion.`],
  };
  const pw = plantWord(s);
  const askOf = (a: NonNullable<WorkWay['ask']>): WorkAsk => (a.id === 'plantSales' ? {
    id: a.id, label: pendingOf(s).plantSales.label, hint: `At most ${most}% of it in the busiest year.`, value: s.plantSales ?? '',
    note: a.given === undefined ? `It needs a ${pw} that sells ₹${upRupees(a.need)} per year at full capacity. If you use it, you will be asked how much your own unit can sell.`
      : a.within ? `Within the ${pw}: it needs ₹${upRupees(a.need)} per year at full capacity.` : `Beyond the ${pw}: needed at full capacity ₹${upRupees(a.need)} per year > ${rs(a.given)} it can sell.`,
  } : {
    id: a.id, label: 'Cost of the larger plant (₹)', hint: 'Machinery and building together.', value: s.plantCost ?? '',
    note: a.given === undefined ? 'If you use this, enter the cost of the larger plant: until then the figures use the present plant’s cost.' : 'The increase is added to machinery; the promoters contribute their share of it.',
  });
  // Sales typed as one sum a year (PR-04) ask nothing of the plant: its line shows only when the borrower gave the plant's own sales.
  const asked = (v: WorkWay) => !!v.ask && !(s.salesBy === 'typed' && v.ask.id === 'plantSales' && v.ask.given === undefined);
  const card = (v: WorkWay, k: number): WorkCard => {
    const [head, text] = words[v.id](v.change), notes: string[] = [];
    if (v.promotersMore !== undefined && v.promotersMore >= 0.5 && v.id !== 'cash') notes.push(`The promoters bring ₹${upRupees(v.promotersMore)} more.`);
    if (v.cashNeed) notes.push(`Cash still runs out: the promoters would need ₹${upRupees(v.cashNeed)} more at the start.`);
    // A part first year (D-UX-252 (5)): kept as the engine reads it, and said on the card that moves it.
    if (v.id === 'use1' && first && first.months < 12) notes.push(`${first.fy} has ${first.months} month${first.months === 1 ? '' : 's'} of sales: its use counts for those months only. Whether a part year counts is the bank’s rule.`);
    const l = v.least, ln = l?.change.instalments as number;
    return { id: v.id, key: `${v.id}-${k}`, head, text, notes, fixes: label(v.fixes), still: label(v.still), reaches: !v.still.length, change: v.change, ...(v.id === 'combo' ? { lines: partsOf(v.change) } : {}), ...(v.first ? { first: true as const } : {}), ...(asked(v) ? { ask: askOf(v.ask as NonNullable<WorkWay['ask']>) } : {}),
      ...(l ? { least: { change: l.change, use: `Use ${monthsOf(ln)} months`, line: `${l.interestLess >= 0 ? 'Shortest' : 'Longest'} tenure that works: ${monthsOf(ln)} months in total, ${rs(Math.abs(l.interestLess))} ${l.interestLess >= 0 ? 'less' : 'more'} interest. Banks set the tenure in whole years.` } } : {}) };
  };
  const dl = w.diagnosis.checks.find((c) => c.id === 'dscrLowest')?.level;
  const cards = (ws: WorkWay[]) => ws.map(card), notOf = (loan: boolean) => cards(w.not.filter((v) => LOAN_WAYS.has(v.id) === loan));
  const uc = w.useCannot, op = operatingView(w.operating?.check, x), un = w.operating?.unmet;
  // Every realistic change together (PR-22): what it still leaves, so no change is offered as if it could be enough.
  const unmet = un && `These changes together, the most a bank would accept, still ${un.check.state === 'deficit' ? `lose ${rs(un.check.short)} per year before loan EMIs` : `fall ${rs(un.check.short)} per year short of what the loan needs`}: ${partsOf(un.change).map((t) => t.replace(/\.$/, '')).join('; ')}. ${un.check.breakEven === undefined ? 'The selling price must go up first.' : 'The project needs a lower cost or a different plan.'}`;
  return {
    held: w.held.map((h) => ({ cause: h.cause, head: CAUSE_WORDS[h.cause][0], text: CAUSE_WORDS[h.cause][1], rows: h.checks.map((c) => rowOf(c)) })), misses: w.missed.length,
    years: dl === undefined ? [] : w.years.filter((y) => y.dscr !== undefined).map((y) => ({ fy: y.fy, months: y.months, dscr: ratioText(y.dscr as number, dl), meets: (y.dscr as number) >= dl - 1e-9 })),
    dscrLevel: dl === undefined ? '' : dl.toFixed(2), ...(w.cash ? { cash: runsOut(w.cash, upRupees) } : {}), amount: rs(x.loan.amount),
    keep: cards(w.keep), keepNot: notOf(false), change: cards(w.change), changeNot: notOf(true),
    ...(uc ? { useCannot: `More use of the capacity cannot support it alone: even ${most}% in every year leaves ${listed(label(uc.still).map(inSentence))} short${uc.needed ? `; at the same price it would need ${usesOf(uc.needed.map((n) => Math.ceil(n * 10 - 1e-6) / 10))}` : ''}.` } : {}),
    ...(op ? { operating: op } : {}), ...(unmet ? { unmet } : {}),
    ...(w.change.length || op?.state === 'deficit' ? {} : { changeNone: 'No change to the loan alone works, even at half the amount. Use a loan change together with one of the options above.' }),
  };
}

// ---- The combined plan (MV3, D-UX-52): the levers together, as sliders on the board ----

const HEAD: Record<LeverId, string> = {
  wc: 'A smaller working-capital limit', promoters: 'A smaller term loan', unsecured: 'More unsecured loans', fixed: 'Lower fixed costs',
  sales: 'Higher sales', collateral: 'More collateral', moratorium: 'A longer moratorium', instalments: 'A longer tenure',
};
/** Each lever's card worked alone on MV2b's board (viableOf), by its id there. */
export const ALONE: Partial<Record<LeverId, string>> = { wc: 'wc', promoters: 'loan', sales: 'sales', collateral: 'collateral', moratorium: 'moratorium', instalments: 'repayment' };
const LIMIT_OF: Record<LeverId, string> = {
  wc: 'the promoters’ money', promoters: 'the promoters’ money', unsecured: '', fixed: '', sales: 'the use of the capacity', collateral: '', moratorium: 'the term', instalments: 'the term',
};
/** The slider for lower fixed costs runs to half: no limit is known, the borrower sets it. */
const FIXED_MOST = 500;

export interface PlanCard { id: LeverId; by: 'borrower' | 'lender'; head: string }
/** The engine's plan (engine/plan.ts) for the board: the levers it sets, the cards in its order and the limits it kept. */
export interface PlanView {
  x: ReportInput; lv: Levels; levers: Levers; cards: PlanCard[]; limits: string; atLimit?: string;
  most?: number; promotersNow: number; leastLoan: number; termRoom: number; monthsEach: number; salesMost?: number;
  /** The instalments lever at its lowest (0 or less): the lowest-year DSCR still meets there (OR2b). */
  fewest: number;
  /** On Mudra, when the promoters' most and Mudra's ₹20 lakh in all cannot fund the project (D-UX-111). */
  mudraShort?: string;
}

/** The sliders under Make it work (OR11d): the levers as typed, those in `held` as the borrower set them, with their
 * limits; none while the report has no figures. */
export function planOf(s: ReportState, held: Partial<Levers> = {}): PlanView | undefined {
  const x = inputOf(s), m = amountOf(s.promotersMost), most = m !== undefined && Number.isFinite(m) && m >= 0 ? m : undefined;
  const lv = levelsOf(s.benchmarks), q = makePlan(x, { ...(most !== undefined ? { promotersMost: most } : {}), held, levels: lv, typed: true });
  if ('needs' in q || 'blocked' in q) return undefined;
  const L = q.limits, room = (x.loan.amount as number) - L.leastLoan;
  const byPrice = salesByPrice(x), cover = q.diagnosis.checks.find((c) => c.id === 'securityCover');
  // The sliders this case has a use for (UX-97.3): sales always, whichever way they were typed; security only while its cover is not met.
  const show: Record<LeverId, boolean> = {
    wc: (x.wcLimit ?? 0) > 0, promoters: room >= 1, unsecured: room >= 1, fixed: (x.fixedCosts ?? 0) > 0, sales: true,
    collateral: q.levers.collateral > 0 || (x.collateral !== undefined && !!cover && !cover.na && !cover.meets), moratorium: L.termRoom >= 1, instalments: L.termRoom >= L.monthsEach || L.fewest < 0,
  };
  const head = (id: LeverId) => (id !== 'instalments' || L.fewest >= 0 ? HEAD[id] : L.termRoom >= L.monthsEach ? 'A shorter or longer tenure' : 'A shorter tenure');
  const limited = [...new Set(q.atLimit.map((id) => LIMIT_OF[id]).filter(Boolean))];
  const r = x.scheme?.id === 'mudra' && most !== undefined ? projectReport(x) : undefined;
  const short = r && !('needs' in r) && !('blocked' in r) ? mudraShort(r, most as number) : undefined;
  return {
    ...(short !== undefined ? { mudraShort: `On Mudra, ₹${rupees(short)} of the project is left unfunded. The promoters contribute at most ₹${rupees(most as number)}; Mudra lends at most ₹${rupees(MUDRA.mostInAll)} in total. A loan to a small enterprise outside Mudra, which CGTMSE can guarantee, can be larger: choose None for the scheme, then a CGTMSE guarantee.` } : {}),
    x, lv, levers: q.levers, cards: LEVER_IDS.filter((id) => show[id]).map((id) => ({ id, by: id === 'moratorium' || id === 'instalments' ? 'lender' : 'borrower', head: head(id) })),
    limits: `The limits kept: ${most !== undefined ? `the promoters contribute at most ₹${rupees(most)} in total` : 'no more from the promoters, since their maximum is not entered'}; ${L.sales === undefined
      ? 'sales with no limit known, so a bank will test them against the market' : byPrice
      ? `capacity utilisation as entered, already ${LEVELS.capacity.mostUsePct}% or more, so higher sales come only from higher prices; sales at most ${OPERATING.salesUpMostPct}% higher` : `capacity utilisation at most ${LEVELS.capacity.mostUsePct}% in any year`}; the total tenure within ${LEVELS.term.longestMonths} months; unsecured loans and fixed costs only as you set them.`,
    ...(limited.length ? { atLimit: `At the limit: ${listed(limited)}.` } : {}),
    ...(most !== undefined ? { most } : {}), promotersNow: q.promoters.now, leastLoan: L.leastLoan, termRoom: L.termRoom, monthsEach: L.monthsEach, fewest: L.fewest,
    ...(L.sales !== undefined ? { salesMost: byPrice ? OPERATING.salesUpMostPct * 10 : L.sales } : {}),
  };
}

/** The board at the sliders (one run of the report): the bars, the verdict, the plan in steps, the promoters' money. */
export interface BoardView {
  checks?: CheckRow[]; works: boolean; verdict: string; still: string[]; line: string;
  /** The score in a few words, for the line that stays in view under the sliders: how many miss, and cash when it runs out. */
  count: string; cash?: string;
  steps: string[]; moves: Record<LeverId, BoardMove>;
  /** The Own capital knob (UX-43d.1): the `promoters` lever read the other way, the promoters' money in all over it. */
  own: BoardMove;
}

/** What the cockpit says of a trial beside the plan, each figure from the engine's own run of the two: all the promoters
 * put in, the cash they keep over the project's cost with it, against the most they can; and the interest service cover. */
export interface TrialView { promoters: string; over: boolean; iscr?: IscrView }
const reportOf = (s: ReportState): Report | undefined => { const r = projectReport(inputOf(s)); return 'needs' in r || 'blocked' in r ? undefined : r; };
/** All the promoters put in on these answers, as a table's cell. */
export const broughtText = (s: ReportState): string | undefined => { const r = reportOf(s); return r && rupees(broughtIn(r)); };
export function trialOf(s: ReportState, at: ReportState): TrialView | undefined {
  const was = reportOf(s), r = at === s ? was : reportOf(at);
  if (!was || !r) return undefined;
  const m = amountOf(s.promotersMost), most = m !== undefined && Number.isFinite(m) && m >= 0 ? m : undefined, p = broughtIn(r), over = most !== undefined && p > most + 1e-6, iscr = readingsOf(r, levelsOf(s.benchmarks)).readings?.iscr;
  return { over, ...(iscr ? { iscr } : {}),
    promoters: `Promoters’ total contribution${r.finance.kept > 0.005 || was.finance.kept > 0.005 ? ', cash buffer included' : ''}: ${rs(broughtIn(was))} → ${rs(p)}${most === undefined ? '' : over
      ? `, more than the ${rs(most)} they can contribute: ${rs(Math.round(p) - Math.round(most))} over` : `, within the ${rs(most)} they can contribute`}.` };
}

/** The sensitivity desk (UX-63.4): sales lower, costs higher and the rate up, each by its slider, all at once. */
export interface Stress { sales: number; costs: number; rate: number }
const ALL = WHAT_IF.cases.find((c) => c.id === 'all') as { salesPct: number; costsPct: number; ratePoints: number };
export const STRESS_START: Stress = { sales: -ALL.salesPct, costs: ALL.costsPct, rate: ALL.ratePoints };
export const STRESS_TOP = WHAT_IF.desk;
export interface StressView {
  checks?: CheckRow[]; ok: boolean; count: string;
  /** Each slider's figure over it and its words for a screen reader (the shared desk's BoardMove). */
  moves: Record<keyof Stress, BoardMove>;
}
/** The whole report worked again under the three sliders and read by the same benchmarks (engine/what-if.ts `moved`,
 * as each What if case is): the score in a few words and every ratio. When the engine cannot work it, its reason. */
export function stressOf(s: ReportState, t: Stress): StressView | undefined {
  const x = inputOf(s), base = projectReport(x);
  if ('needs' in base || 'blocked' in base) return undefined;
  const pts = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''));
  const moves: Record<keyof Stress, BoardMove> = {
    sales: { move: t.sales ? `Sales ${t.sales}% lower` : 'Sales as planned', to: 'than planned', max: STRESS_TOP.salesPct, min: 0, fig: { n: `${t.sales}%`, unit: 'lower' } },
    costs: { move: t.costs ? `Costs ${t.costs}% higher` : 'Costs as planned', to: 'than planned', max: STRESS_TOP.costsPct, min: 0, fig: { n: `${t.costs}%`, unit: 'higher' } },
    rate: { move: t.rate ? `Rate ${pts(t.rate)} ${t.rate === 1 ? 'point' : 'points'} higher` : 'Rate as planned', to: 'on the term loan and the working-capital limit', max: STRESS_TOP.ratePoints, min: 0, fig: { n: `+${pts(t.rate)}`, unit: t.rate === 1 ? 'point' : 'points' } },
  };
  const y = moved(x, { salesPct: -t.sales, costsPct: t.costs, ratePoints: t.rate }), r = projectReport(y);
  if ('needs' in r || 'blocked' in r) return { ok: false, count: `Not calculated: ${'blocked' in r ? r.blocked : r.needs.join('; ')}`, moves };
  const lv = levelsOf(s.benchmarks), checks = diagnose(r, y, 'fresh', lv).checks.map((k) => rowOf(k)), miss = checks.filter((c) => c.verdict === 'misses'), cash = r.cashShort;
  return {
    checks, moves, ok: !miss.length && !cash,
    count: `${miss.length ? `Misses ${miss.length} of ${checks.length} benchmarks` : 'Meets every benchmark'}${cash ? `${miss.length ? ', and' : ', but'} cash runs out in ${cash.first}` : ''}`,
  };
}

export function boardOf(q: PlanView, l: Levers): BoardView {
  const x = q.x, y = withLevers(x, l), rs = (n?: number) => `₹${rupees(n ?? 0)}`, had = x.collateral ?? 0;
  const room = (x.loan.amount as number) - q.leastLoan, typed = x.salesBy === 'typed', pct = (t: number) => `${(t / 10).toFixed(1)}%`;
  const byPrice = salesByPrice(x), first = firstRun(y);
  const uses = (u?: number[]) => (u ?? []).map((p) => `${p}%`).join(', ');
  // The figure each slider sets, short, over its upright slider (UX-43c): money in lakh, as Rahul's dock drew it.
  const lakh = lakhFig;
  const moves: Record<LeverId, BoardMove> = {
    wc: { move: `${rs(l.wc)} less`, to: `A limit of ${rs(y.wcLimit)}`, max: x.wcLimit ?? 0, fig: lakh(y.wcLimit) },
    promoters: { move: `${rs(l.promoters)} less`, to: `A term loan of ${rs(y.loan.amount)}`, max: room - l.unsecured, fig: lakh(y.loan.amount as number) },
    unsecured: { move: `${rs(l.unsecured)} more`, to: `Unsecured loans of ${rs(y.unsecured)}, a term loan of ${rs(y.loan.amount)}`, max: room - l.promoters, fig: lakh(y.unsecured) },
    fixed: { move: `${pct(l.fixed)} lower`, to: `${rs(y.fixedCosts)} in a full first year`, max: FIXED_MOST, fig: lakh(y.fixedCosts) },
    sales: { move: `+${pct(l.sales)}`, to: typed ? `${rs(y.sales)} in a full first year` : byPrice ? `${l.sales ? `Prices ${pct(l.sales)} higher, sales of ` : ''}${rs(first)} in a full first year` : `Capacity utilisation at ${uses(y.utilisationPct)}`, max: q.salesMost ?? Math.max(GRID_UP, q.levers.sales),
      fig: typed || byPrice ? lakh(first) : { n: `${+(y.utilisationPct?.[0] ?? 0).toFixed(1)}%`, unit: 'year 1' } },
    collateral: { move: `${rs(l.collateral)} more`, to: `A market value of ${rs(had + l.collateral)}`, max: Math.max(1000000, 2 * q.levers.collateral, had), fig: lakh(had + l.collateral) },
    moratorium: { move: `+${l.moratorium} month${l.moratorium === 1 ? '' : 's'}`, to: `A moratorium of ${y.loan.moratoriumMonths} months`, max: q.termRoom - l.instalments * q.monthsEach,
      fig: { n: `${y.loan.moratoriumMonths}`, unit: y.loan.moratoriumMonths === 1 ? 'month' : 'months' } },
    instalments: { move: l.instalments < 0 ? `${-l.instalments * q.monthsEach} months less` : `+${l.instalments * q.monthsEach} months`, to: `A total tenure of ${y.loan.tenureMonths} months`, max: Math.floor((q.termRoom - l.moratorium) / q.monthsEach), min: q.fewest,
      fig: { n: `${y.loan.tenureMonths}`, unit: 'months' } },
  };
  for (const id of LEVER_IDS) {
    const m = moves[id];
    moves[id] = { ...m, max: Math.max(0, m.max, l[id]), ...(m.min !== undefined ? { min: Math.min(0, m.min, l[id]) } : {}), ...(l[id] ? {} : { move: 'As entered' }) };
  }
  const step: Record<LeverId, () => string> = {
    wc: () => `Working-capital limit: ${rs(x.wcLimit)} → ${rs(y.wcLimit)}.`,
    promoters: () => `Term loan: ${rs(x.loan.amount)} → ${rs(y.loan.amount)}, the balance from the promoters.`,
    unsecured: () => `Unsecured loans: ${rs(x.unsecured)} → ${rs(y.unsecured)}, the term loan lower by the same amount.`,
    fixed: () => `Fixed costs in a full first year: ${rs(x.fixedCosts)} → ${rs(y.fixedCosts)}, ${pct(l.fixed)} lower.`,
    sales: () => (typed ? `Sales in a full first year: ${rs(x.sales)} → ${rs(y.sales)}, ${pct(l.sales)} higher.` : byPrice ? `Prices ${pct(l.sales)} higher: sales in a full first year ${rs(firstRun(x))} → ${rs(first)}.` : `Capacity utilisation: ${uses(x.utilisationPct)} → ${uses(y.utilisationPct)}.`),
    collateral: () => `Collateral at market value: ${had ? rs(had) : 'none'} → ${rs(had + l.collateral)}.`,
    moratorium: () => `Moratorium before the first instalment: ${x.loan.moratoriumMonths} → ${y.loan.moratoriumMonths} months${l.instalments ? '' : `, the total tenure ${x.loan.tenureMonths} → ${y.loan.tenureMonths} months`}, at the bank’s discretion.`,
    instalments: () => `Total tenure: ${x.loan.tenureMonths} → ${y.loan.tenureMonths} months${l.instalments > 0 ? ', at the bank’s discretion' : ''}.`,
  };
  const steps = LEVER_IDS.filter((id) => l[id]).map((id) => step[id]()), r = projectReport(y);
  // Own capital: the term loan's lever read upward, its figure the promoters' money in all from the engine's run.
  const fin = 'needs' in r || 'blocked' in r ? undefined : r.finance.promoter;
  const { fig: _tl, ...tlMove } = moves.promoters;
  const own: BoardMove = { ...tlMove, move: l.promoters ? `${rs(l.promoters)} more` : 'As entered',
    to: fin === undefined ? moves.promoters.to : `Promoters’ contribution ${rs(fin)}, a term loan of ${rs(y.loan.amount)}`, ...(fin === undefined ? {} : { fig: lakh(fin) }) };
  if ('needs' in r || 'blocked' in r) {
    const why = 'blocked' in r ? r.blocked : `No figures with these changes: ${r.needs.join('; ')}.`;
    return { works: false, verdict: why, still: [], line: 'No figures', count: 'No figures', steps, moves, own };
  }
  const d = diagnose(r, y, 'fresh', q.lv), checks = d.checks.map((k) => rowOf(k)), miss = checks.filter((c) => c.verdict === 'misses');
  const cash = r.cashShort;
  const still = [...miss.map((c) => `${c.label}: ${c.worst}, benchmark ${c.level}.${c.short ? ` ${c.short}` : ''}`),
    ...(cash ? [runsOut(cash, upRupees)] : [])];
  return {
    checks, works: !miss.length, still, steps, moves, own,
    verdict: miss.length ? `With these changes it still does not work as structured: it misses ${miss.length === 1 ? 'one' : miss.length} of the ${ratiosWord(q.lv)}.`
      : `With these changes it meets every ${ratiosWord(q.lv).replace('ratios', 'ratio')}${checks.some((c) => c.verdict === 'wait') ? ' that can be read' : ''}.`,
    line: miss.length ? `Misses ${miss.length}: ${listed(miss.map((c) => inSentence(c.label)))}` : 'Meets every benchmark',
    count: `${miss.length ? `Misses ${miss.length} of ${checks.length} benchmarks` : 'Meets every benchmark'}${cash ? `${miss.length ? ', and' : ', but'} cash runs out in ${cash.first}` : ''}`,
    ...(cash ? { cash: cash.first } : {}),
  };
}
/** Typed sales have no known limit: the slider runs to double, or the plan's if more. */
const GRID_UP = 1000;

/** A field "Use this plan" writes: its place in the state, its input on the page, its name in the banner (MV3). */
export type Key = 'loan.amount' | 'unsecured' | 'wcLimit' | 'fixed' | 'drawings' | 'sales' | 'utilisation' | 'collateral' | 'loan.moratoriumMonths' | 'tenure'
  // Make it work's ways (OR11d) write these too, and mark a question they leave open (`pending`, D-UX-252 (1)).
  | 'salesGrowth' | 'priceGrowth' | 'variablePct' | 'cashAtStart' | 'cost.machinery' | 'pending' | `product.${number}.price` | `product.${number}.units`
  // A way to repay used from Make it work (CHECK1).
  | 'loan.repayment';
/** `text`: the banner's words when a was-and-now would not read (a question left open). */
export interface PlanChange { key: Key; field: string; label: string; was: string; now: string; text?: string }
export const WRITES: { key: Key; field: string; label: string; by: LeverId[] }[] = [
  { key: 'loan.amount', field: 'fld-tl-amount', label: 'Term loan', by: ['promoters', 'unsecured'] },
  { key: 'unsecured', field: 'fld-unsecured', label: 'Unsecured loans', by: ['unsecured'] },
  { key: 'wcLimit', field: 'fld-wcLimit', label: 'Working-capital limit', by: ['wc'] },
  { key: 'fixed', field: 'fld-fixedMonth', label: 'Fixed costs', by: ['fixed'] },
  { key: 'sales', field: 'fld-sales', label: 'Sales', by: ['sales'] },
  { key: 'utilisation', field: 'fld-utilisation', label: 'Capacity utilisation', by: ['sales'] },
  { key: 'collateral', field: 'fld-collateral', label: 'Collateral', by: ['collateral'] },
  { key: 'loan.moratoriumMonths', field: 'fld-tl-moratorium', label: 'Moratorium', by: ['moratorium'] },
  // The tenure holds the moratorium, so a longer moratorium with the same EMIs writes both boxes.
  { key: 'tenure', field: 'fld-tenure', label: 'Total loan tenure (months)', by: ['instalments', 'moratorium'] },
];
// The limit, fixed costs and instalments as the report uses them: worked out, added up from the heads or from simple
// mode's own questions, which "Use this plan" writes back in their place (D-UX-112).
export const productKey = (k: Key) => { const m = /^product\.(\d+)\.(price|units)$/.exec(k); return m ? { i: +m[1], f: m[2] as 'price' | 'units' } : undefined; };
export const get = (s: ReportState, k: Key): string => {
  const pk = productKey(k);
  if (pk) return s.products[pk.i]?.[pk.f] ?? '';
  if (k === 'cost.machinery') return s.cost.machinery;
  if (k === 'pending') return s.pending ?? '';
  if (k === 'loan.repayment') return s.loan.repayment ?? '';
  if (k === 'cashAtStart') return s.cashAtStart ?? '';
  if (k === 'variablePct' && typedHeads(s.heads?.variable).length) { const v = costsOf(inputOf(s)).variablePct; return v === undefined ? '' : String(v); }
  if (k === 'wcLimit' && wcByOf(s) !== 'typed') return figText(limitOf(s) ?? 0);
  if (k === 'fixed' && (simple(s) || typedHeads(s.heads?.fixed).length)) { const f = costsOf(inputOf(s)).fixedCosts; return f === undefined ? '' : figText(f); }
  if (k === 'tenure') return tenureText(s);
  return k.startsWith('loan.') ? s.loan[k.slice(5) as 'amount'] : s[k as 'sales'] ?? '';
};
export const put = (s: ReportState, k: Key, t: string): ReportState => {
  const n = amountOf(t), f = typedHeads(s.heads?.fixed), month = f.reduce((a, [, h]) => a + (amountOf(h) ?? 0), 0);
  if (k === 'wcLimit') return { ...s, wcLimit: t, ...(wcByOf(s) === 'typed' ? {} : { wcBy: 'typed' as const }) };
  const pk = productKey(k);
  if (pk) return { ...s, products: s.products.map((p, i) => (i === pk.i ? { ...p, [pk.f]: t } : p)) };
  if (k === 'cost.machinery') return { ...s, cost: { ...s.cost, machinery: t } };
  if (k === 'pending') return { ...s, pending: (t || undefined) as ReportState['pending'] };
  if (k === 'loan.repayment') return { ...s, loan: { ...s.loan, repayment: (t || undefined) as Repayment | undefined } };
  // Variable costs typed by head: each head scaled by as much, so they add up to the figure (as fixed costs, D-UX-112).
  const v = typedHeads(s.heads?.variable), vs = v.length ? costsOf(inputOf(s)).variablePct : undefined, vn = plainOf(t);
  if (k === 'variablePct' && vs && vn !== undefined) return { ...s, heads: { ...s.heads, variable: Object.fromEntries(v.map(([id, h]) => [id, String(+(((plainOf(h) ?? 0) * vn) / vs).toFixed(4))])) } };
  if (k === 'fixed' && f.length && month > 0 && n !== undefined) {
    return { ...s, heads: { ...s.heads, fixed: Object.fromEntries(f.map(([id, h]) => [id, figText(+(((amountOf(h) ?? 0) * n) / (12 * month)).toFixed(2))])) } };
  }
  // Typed a year at a time (SEO3): every year moves by as much, or the years as typed would go on standing over the new figure.
  const fy = k === 'fixed' && s.fixedYears?.trim() ? fixedYearsOf(s.fixedYears) : [];
  if (fy[0] && n !== undefined) return { ...s, fixedYears: fy.map((a) => (a === undefined ? '?' : figText(+((a * n) / (fy[0] as number)).toFixed(2)))).join('; ') };
  if (k === 'fixed' && simple(s)) return { ...s, fixedMonth: n === undefined ? t : figText(+(n / 12).toFixed(2)), fixed: '' };
  // The box shows a month's figure while one is typed, so the year's takes its place rather than standing behind it.
  if (k === 'fixed') return { ...s, fixed: t, ...(s.fixedMonth?.trim() ? { fixedMonth: '' } : {}) };
  if (k === 'tenure') return withTenure(s, t); // the older case's count cleared too, so it never comes back behind an emptied box
  if (k === 'collateral' && simple(s)) return withProperty(s) ? { ...s, collateral: t } : { ...withOffer(s, 'property', true), collateral: t };
  // Releases typed in rupees keep their share of the loan, so the plan written is the plan that was solved.
  if (k === 'loan.amount') return { ...s, loan: { ...s.loan, amount: t, ...(s.loan.draws ? { draws: drawsAt(s.loan.draws, amountOf(s.loan.amount), n) } : {}) } };
  return k.startsWith('loan.') ? { ...s, loan: { ...s.loan, [k.slice(5)]: t } } : { ...s, [k]: t };
};
/** The same figure, give or take the paise a split into heads or months leaves: under a rupee for money only. A share, a
 * count or a rate moves by less than one and is still a change (65% to 64.4% was dropped as "the same", so "Use this"
 * on a better margin wrote nothing: Rahul's review of NEW2). */
export const MONEY_KEYS = new Set<string>(['sales', 'fixed', 'drawings', 'cashAtStart', 'cost.machinery', 'loan.amount', 'wcLimit', 'unsecured', 'collateral']);
export const same = (a: string, b: string, k?: Key) => {
  if (a === b) return true;
  const x = amountOf(a), y = amountOf(b);
  if (x === undefined || y === undefined) return false;
  // A price is typed whole, never split, and a rupee is much of a ₹12 one: half a paisa apart is the same.
  return Math.abs(x - y) < (k && MONEY_KEYS.has(k) ? 1 : k && productKey(k)?.f === 'price' ? 0.005 : 1e-9);
};

/** "Use this plan": the plan's figures (engine/plan.ts's withLevers) written into the fields, and what each was. */
export function applyPlan(s: ReportState, l: Levers): { s: ReportState; changes: PlanChange[] } {
  const y = withLevers(inputOf(s), l), fig = (n?: number) => inr(n ?? 0, Number.isInteger(n) ? 0 : 2);
  const text: Partial<Record<Key, () => string>> = {
    'loan.amount': () => fig(y.loan.amount), unsecured: () => fig(y.unsecured), wcLimit: () => fig(y.wcLimit), fixed: () => fig(y.fixedCosts),
    sales: () => fig(y.sales), utilisation: () => (y.utilisationPct ?? []).join(', '), collateral: () => fig(y.collateral),
    'loan.moratoriumMonths': () => String(y.loan.moratoriumMonths), tenure: () => String(y.loan.tenureMonths),
  };
  const byPrice = salesByPrice(inputOf(s));
  const prices = !l.sales || !byPrice ? [] : (y.products ?? []).map((q, i) => ({ key: `product.${i}.price` as Key, field: `fld-product-${i}-price`, label: `Price, ${s.products[i]?.name.trim() || `line ${i + 1}`}`,
    was: get(s, `product.${i}.price`), now: figText(q.price as number) }));
  const changes = [...WRITES.filter((w) => w.by.some((id) => l[id]) && (w.key === 'sales' ? s.salesBy === 'typed' : w.key !== 'utilisation' || (s.salesBy !== 'typed' && !byPrice)))
    .map((w) => ({ key: w.key, field: w.key === 'fixed' && typedHeads(s.heads?.fixed).length ? 'rep-heads' : w.field, label: w.label, was: get(s, w.key), now: (text[w.key] as () => string)() })), ...prices].filter((c) => !same(c.was, c.now, c.key));
  return { s: changes.reduce((t, c) => put(t, c.key, c.now), s), changes };
}
/** Undo: each field the plan wrote back as it was, unless it has been changed since. */
export const undoPlan = (s: ReportState, changes: PlanChange[]) => changes.reduce((t, c) => (same(get(t, c.key), c.now, c.key) ? put(t, c.key, c.was) : t), s);
/** What sells, in the words of the kind of business: a trader's shop, anyone else's plant (REPORT9). */
const plantWord = (s: { kind?: Kind }) => (s.kind === 'trading' ? 'shop' : 'plant');
/** A question Make it work leaves open (D-UX-252 (1)): its words in the needs, its box's label and hint, in the words of the
 * kind of business. */
export const pendingOf = (s: { kind?: Kind }): Record<NonNullable<ReportState['pending']>, { need: string; label: string; hint: string }> => ({
  plantSales: { need: `The ${plantWord(s)}: what it can sell in a year, at full capacity (₹)`, label: `The ${plantWord(s)}: annual sales at full capacity (₹)`, hint: `The way you used needs the busiest year at most ${LEVELS.capacity.mostUsePct}% of it.` },
  plantCost: { need: 'The larger plant: its cost of machinery and building (₹)', label: 'Cost of the larger plant (₹)', hint: 'Machinery and building together: the increase is added to machinery.' },
});
export const PENDING = pendingOf({});
/** The question left open that still holds the report: never what the plant can sell when the sales are typed by the year
 * (PR-04): an installed capacity is then an extra, not a need. */
export const pendingIn = (s: ReportState): ReportState['pending'] => (s.pending === 'plantSales' && s.salesBy === 'typed' ? undefined : s.pending);

/** "Use this" on a way of Make it work (OR11d): its figures written into the answers, each with what it was, for the
 * banner and its undo; a question the card left open is marked, so the report stays provisional (D-UX-252 (1)). */
export function applyWay(s: ReportState, card: { change: Change; ask?: { id: 'plantSales' | 'plantCost'; value: string } }): { s: ReportState; changes: PlanChange[] } {
  const c = card.change, ex = s.salesBy === 'expansion', heads = typedHeads(s.heads?.variable).length > 0;
  const w: [Key, string, string, string | undefined][] = [];
  const add = (k: Key, field: string, label: string, v: string | undefined) => { if (v !== undefined) w.push([k, field, label, v]); };
  add('sales', 'fld-sales', ex ? 'Existing sales' : 'Sales', c.sales === undefined ? undefined : figText(c.sales));
  add('utilisation', 'fld-utilisation', 'Use of the capacity', c.utilisationPct?.join(', '));
  (c.products ?? []).forEach((p, i) => {
    const name = s.products[i]?.name.trim() || `line ${i + 1}`;
    add(`product.${i}.units`, `fld-product-${i}-units`, `Units per month, ${name}`, String(p.unitsMonth));
    add(`product.${i}.price`, `fld-product-${i}-price`, `Price, ${name}`, figText(p.price));
  });
  add('salesGrowth', 'fld-salesGrowth', 'Annual sales growth', c.salesGrowthPct === undefined ? undefined : String(c.salesGrowthPct));
  add('priceGrowth', 'fld-priceGrowth', 'Annual price growth', c.priceGrowthPct === undefined ? undefined : String(c.priceGrowthPct));
  add('variablePct', heads ? 'rep-heads' : 'fld-variablePct', 'Variable costs (% of sales)', c.variablePct === undefined ? undefined : String(c.variablePct));
  add('fixed', typedHeads(s.heads?.fixed).length ? 'rep-heads' : 'fld-fixedMonth', 'Fixed costs', c.fixedCosts === undefined ? undefined : figText(c.fixedCosts));
  add('drawings', 'fld-drawings', 'Monthly drawings', c.drawingsMonth === undefined ? undefined : figText(c.drawingsMonth));
  add('cashAtStart', 'fld-cashAtStart', 'Additional cash buffer kept in business', c.cashAtStart === undefined ? undefined : figText(c.cashAtStart));
  add('cost.machinery', 'fld-cost-machinery', 'Machinery', c.machinery === undefined ? undefined : figText(c.machinery));
  add('loan.amount', 'fld-tl-amount', 'Term loan', c.amount === undefined ? undefined : figText(c.amount));
  add('loan.moratoriumMonths', 'fld-tl-moratorium', 'Moratorium', c.moratoriumMonths === undefined ? undefined : String(c.moratoriumMonths));
  if (c.instalments !== undefined || c.moratoriumMonths !== undefined) {
    const l = inputOf(s).loan;
    add('tenure', 'fld-tenure', 'Total loan tenure (months)', String((c.moratoriumMonths ?? l.moratoriumMonths ?? 0) + (c.instalments ?? emisOf(l) ?? 0) * PERIOD_MONTHS[l.frequency ?? 'monthly']));
  }
  add('wcLimit', 'fld-wcLimit', 'Working-capital limit', c.wcLimit === undefined ? undefined : figText(c.wcLimit));
  const changes: PlanChange[] = w.map(([key, field, label, now]) => ({ key, field, label, was: get(s, key), now: now as string })).filter((x) => !same(x.was, x.now, x.key));
  const a = card.ask;
  if (a && !a.value.trim() && s.pending !== a.id && !(a.id === 'plantSales' && s.salesBy === 'typed')) changes.push({ key: 'pending', field: 'fld-pending', label: 'A question left', was: s.pending ?? '', now: a.id, text: `A question left: ${pendingOf(s)[a.id].label}` });
  return { s: changes.reduce((t, x) => put(t, x.key, x.now), s), changes };
}
// ---- Fix it for me (FIX1, D-UX-346, D-UX-351): whole plans that pass, from engine/solve.ts ----

/** A plan as a card: each move as "was → becomes", what the promoters bring, the checks it passes, and the figures "Use
 * this plan" writes; `counts` is the strip once it is used. */
export interface FixCard { id: PlanId; title: string; lines: string[]; brings?: string; passes: string; counts: string; change: Change;
  /** The plan's DSCR by year for its small chart (MEND1), at the lowest year's level; and how much of its room it uses. */
  bars: Bar[]; level: number; strain: number;
  /** A plan whose repayment was taken to whole years (D-POL-24): the plan as found, its line and its button. */
  least?: { line: string; use: string; card: FixCard } }
/** The plans that pass; or, when none does, the nearest and what it leaves short, each with the box that moves it. */
export interface FixView { plans: FixCard[]; nearest?: { still: { text: string; field: string; box: string }[] } }
const FIX_BOX: Record<RatioId, [string, string]> = {
  currentRatio: ['fld-wcLimit', 'Working-capital limit'], tolTnw: ['fld-tl-amount', 'Term loan'], debtEquity: ['fld-tl-amount', 'Term loan'], facr: ['fld-tl-amount', 'Term loan'],
  dscrAverage: ['', ''], dscrLowest: ['', ''], interestCover: ['', ''], securityCover: ['fld-collateral', 'The collateral'],
};
/** A plan's moves as the figures Use this writes (engine/work.ts's Change), read off the plan's own inputs. */
const changeOf = (p: Solution): Change => {
  const y = p.input, has = (id: string) => p.moves.some((m) => m.id === id);
  return {
    ...(has('loan') ? { amount: y.loan.amount } : {}), ...(has('cash') ? { cashAtStart: y.cashAtStart } : {}), ...(has('wc') ? { wcLimit: y.wcLimit } : {}),
    ...(has('moratorium') ? { moratoriumMonths: y.loan.moratoriumMonths } : {}), ...(has('instalments') ? { instalments: emisOf(y.loan) } : {}),
    ...(has('use') ? { utilisationPct: y.utilisationPct } : {}), ...(has('priceGrowth') ? { priceGrowthPct: y.priceGrowthPct } : {}),
    ...(has('sales') ? { sales: y.sales } : {}),
    ...(has('price') ? { products: (y.products ?? []).map((q) => ({ unitsMonth: q.unitsMonth as number, price: q.price as number })) } : {}),
  };
};
let fixed: { on: string; v: FixView | undefined } | undefined;
/** The lowest year's DSCR level, the bank's own where typed (ratios.json), for a chart's line. */
const lowestLevel = (lv?: Levels) => levelFor('dscrLowest', 'fresh', lv);
/** Fix it for me on the page: none while the report has no figures or already works. Each plan is written into the
 * answers as typed text and run again; one that no longer passes there is not offered. Worked once for the same answers. */
export function solvedOf(s: ReportState, locks: readonly LockId[] = []): FixView | undefined {
  const on = JSON.stringify([s, [...locks].sort()]);
  if (fixed?.on === on) return fixed.v;
  const x = inputOf(s), lv = levelsOf(s.benchmarks), most = amountOf(s.promotersMost);
  const q = solve(x, { levels: lv, locked: lockedMoves(locks), ...(most !== undefined && most >= 0 ? { promotersMost: most } : {}) });
  const view = (): FixView | undefined => {
    // PR-22: while the year loses money before the loan, no plan of the loan's is offered; the year's own ways lead.
    if ('needs' in q || 'blocked' in q || q.waits) return undefined;
    const read = (d: { checks: RatioCheck[] }) => d.checks.filter((c) => c.meets !== undefined), met = (d: { checks: RatioCheck[] }) => d.checks.filter((c) => c.meets).length;
    const before = `${met(q.base.diagnosis)} of ${read(q.base.diagnosis).length}`, names = s.products.map((r, i) => r.name.trim() || `line ${i + 1}`);
    const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`, money = (n: number) => (n ? `₹${figText(n)}` : 'none');
    const tenures = (y: ReportInput) => `${x.loan.tenureMonths} → ${y.loan.tenureMonths} months`;
    const cardOf = (p: Pick<Solution, 'id' | 'moves' | 'input' | 'promoters' | 'strain'>): FixCard | undefined => {
      const change = changeOf(p as Solution), y = inputOf(applyWay(s, { change }).s), r = projectReport(y);
      if ('needs' in r || 'blocked' in r) return undefined;
      const d = diagnose(r, y, 'fresh', lv);
      if (d.misses.length || r.cashShort) return undefined;
      const lines = p.moves.flatMap((m): string[] => {
        switch (m.id) {
          case 'loan': return [`Term loan: ${money(m.from)} → ${money(m.to)}`];
          case 'cash': return [`Additional cash buffer kept in business: ${money(m.from)} → ${money(m.to)}`];
          case 'wc': return [`Working-capital limit: ${money(m.from)} → ${money(m.to)}`];
          case 'moratorium': return [`Moratorium before the first instalment: ${months(m.from)} → ${months(m.to)}${p.moves.some((k) => k.id === 'instalments') ? '' : `, the total tenure ${tenures(y)}`}`];
          case 'instalments': return [`Total tenure: ${tenures(y)} (${tenureSplit(y.loan)})`];
          case 'use': return [`Capacity utilisation by year: ${usesOf(x.utilisationPct)} → ${usesOf(y.utilisationPct)}`];
          case 'price': return (y.products ?? []).map((n, i) => `Price${names.length > 1 ? `, ${names[i]}` : ''}: ${priceText(x.products?.[i]?.price as number)} → ${priceText(n.price as number)}`);
          case 'sales': return [`${s.salesBy === 'expansion' ? 'Existing sales' : 'Sales'} per year: ${money(m.from)} → ${money(m.to)}`];
          default: return [`Annual rise in prices: ${pctOf(m.from)} → ${pctOf(m.to)}`];
        }
      });
      const more = r.finance.promoter + r.finance.kept - p.promoters.now, n = read(d).length;
      const level = lowestLevel(lv);
      return { id: p.id, title: SOLVE.plans.find((k) => k.id === p.id)?.label ?? p.id, lines, change, bars: barsOf(r, level), level, strain: p.strain,
        ...(Math.abs(more) >= 0.5 ? { brings: more > 0 ? `You contribute ₹${upRupees(more)} more.` : `You contribute ₹${rupees(-more)} less.` } : {}),
        passes: `Passes all ${n} checks${q.base.report.cashShort ? ', and cash never runs out' : ''}`, counts: `Before: ${before}. Now: ${met(d)} of ${n}.` };
    };
    const plans = q.plans.filter((p) => p.works).flatMap((p): FixCard[] => {
      const c = cardOf(p);
      if (!c) return [];
      // The plan as found sits beside the one in whole years, only where it too passes once written into the answers.
      const l = p.least, lc = l && cardOf({ ...p, moves: l.moves, input: l.input }), ln = l?.input.loan.tenureMonths as number;
      return [{ ...c, ...(l && lc ? { least: { card: lc, use: `Use ${ln} months`,
        line: `${l.interestLess >= 0 ? 'Shortest' : 'Longest'} tenure that works: ${ln} months in total, ₹${rupees(Math.abs(l.interestLess))} ${l.interestLess >= 0 ? 'less' : 'more'} interest. Banks set the tenure in whole years.` } } : {}) }];
    });
    // The least strained first (D-UX-176): the plan that asks the least of its room leads.
    if (plans.length) return { plans: plans.sort((a, b) => a.strain - b.strain) };
    const near = q.plans.find((p) => !p.works), sales: [string, string] = s.salesBy === 'typed' ? ['fld-sales', 'Sales'] : ['fld-utilisation', 'Capacity utilisation'];
    const still = near ? [
      ...near.still.map((id) => { const [field, box] = FIX_BOX[id][0] ? FIX_BOX[id] : sales; const n = labelOf(id); return { text: `${n[0].toUpperCase()}${n.slice(1)} stays short`, field, box }; }),
      ...(near.runsOut ? [{ text: `Cash still runs out in ${near.runsOut}`, field: 'fld-cashAtStart', box: 'Additional cash buffer kept in business' }] : []),
    ] : [];
    return { plans: [], nearest: { still } };
  };
  fixed = { on, v: view() };
  return fixed.v;
}
/** "Use this plan": the plan's figures written into the answers, with what each was, for the banner and its undo. */
export const applySolution = (s: ReportState, card: FixCard) => applyWay(s, { change: card.change });

// ---- The check that makes it work (MEND1, D-UX-438): the count, the cause on the DSCR chart; engine/mend.ts ----

/** The head of Make it work: how many benchmarks are missed and when cash runs out, the DSCR by year against the lowest year's
 * level, and the cause of the weakest year in a line, its shortfall in rupees. Every figure is the engine's. */
export interface MendView { count: string; bars: Bar[]; level: number; cause?: CauseView }
let mended: { on: string; v: MendView | undefined } | undefined;
/** Rupees of each ₹100 cut, never rounded up, to two places. */
const cut2 = (n: number) => (Math.floor(n * 100 + 1e-9) / 100).toFixed(2);
export function mendOf(s: ReportState): MendView | undefined {
  const on = JSON.stringify(s);
  if (mended?.on === on) return mended.v;
  const x = inputOf(s), r = projectReport(x), lv = levelsOf(s.benchmarks);
  let v: MendView | undefined;
  if (!('needs' in r) && !('blocked' in r)) {
    const d = diagnose(r, x, 'fresh', lv), n = benchCount(r, d), level = lowestLevel(lv), c = causeOf(r, d);
    const miss = n.read - n.met, cash = n.cashShort ? `cash runs out in ${n.cashShort}` : '';
    const count = n.works ? 'Every benchmark is met.' : `${miss ? `${miss} of ${n.read} benchmarks missed` : ''}${miss && cash ? ', and ' : ''}${cash}.`;
    // UX-41.1: the cause as a ledger, a figure a row, never an equation in a sentence.
    const cause: CauseView | undefined = c && {
      head: `${c.fy}, the lowest year`,
      rows: [
        ...(c.kind === 'sale' ? [{ label: 'Materials and other variable costs of each ₹100 of sales', value: `₹${figText(c.variablePct as number)}` },
          ...((c.lossPer100 as number) > 0.005 ? [{ label: 'Lost on each ₹100 of sales', value: `₹${figText(c.lossPer100 as number)}`, bad: true }] : [{ label: 'Left of each ₹100 of sales', value: `₹${figText(c.lossPer100 as number)}`, bad: true }])] : []),
        ...(c.kind === 'part' ? [{ label: 'Months of sales', value: `${c.months}` }] : []),
        ...(c.kind === 'ramp' ? [{ label: 'Capacity utilisation', value: `${c.use}%` }, { label: 'Capacity utilisation later', value: `${c.useLater}%` }] : []),
        ...(c.kind === 'thin' ? [{ label: 'Available for the loan from each ₹100 of sales', value: `₹${cut2(c.keptPer100)}` }] : []),
        { label: 'Loan repayments', value: `₹${rupees(c.service)}` },
        ...(c.kind === 'heavy' ? [{ label: 'Repayments in an average year', value: `₹${rupees(c.serviceAverage)}` }] : []),
        { label: 'DSCR (cash ÷ repayments due)', value: ratioText(c.dscr, c.level), bad: true },
        { label: 'The benchmark', value: `${c.level.toFixed(2)} or more` },
      ],
      short: { label: 'More cash needed that year', value: `₹${upRupees(c.short)}` },
      why: ({ sale: (c.lossPer100 ?? 0) > 0.005 ? 'Every sale loses money: selling more only loses more.' : 'Every sale only pays its own costs: selling more leaves nothing more.', part: 'The year has only some months of sales.', ramp: 'Sales are still building up.', heavy: 'It is the year of the highest loan repayments.',
        thin: 'The business keeps little of its sales for the loan.' } as const)[c.kind],
    };
    // PR-22 (D-POL-88): a year that loses money before the loan is the cause, whichever year reads lowest.
    const op = c?.kind === 'sale' ? undefined : operatingView(operatingOf(x), x);
    // Said in the head too: on a phone the sheet that says it in full is a tap away.
    const loss = op?.brief ? { ...op.ledger, head: op.brief, why: 'Changing the loan’s terms will not remove this loss. Change the first year’s sales or costs first.' } : undefined;
    v = { count: count.charAt(0).toUpperCase() + count.slice(1), bars: barsOf(r, level), level, ...(loss ?? cause ? { cause: loss ?? cause } : {}) };
  }
  mended = { on, v };
  return v;
}

// ---- What the business can carry (CAP1, docs/CAPACITY-FIRST.md §5.1): engine/capacity.ts's figure, its limit and the
// changes that close the gap, each alone, in words; Use this writes one as typed text, under the same undo as a plan. ----

/** A change that closes the gap, or how far it reaches: "was → becomes", and `change` when Use this can write it. */
export interface CarryCloser { id: CloserId; text: string; reach: string; closes: boolean; change?: Change }
/** `share` and `gapAt`: the bar's fill and the loan asked, as parts of its track (the larger of the two loans). */
export interface CarryView {
  line: string; bar: string; how: CauseView; gap: boolean; share: number; asked: number;
  /** GLANCE2: the line's parts for At a glance: the loan carried with its label, and the loan asked, in words. */
  most?: { label: string; value: string }; askedSaid: string;
  closers: CarryCloser[]; after?: string; keepReady?: string;
  /** A smaller loan, at the typed repayment, that meets every benchmark ratio the largest loan does not (RC-3), in words. */
  passes?: string;
  /** The holiday's interest added to the loan, when cash runs short and the promoters pay it (D-POL-13): in words. */
  addInterest?: { text: string; reach: string };
}
const CLOSER_LABEL: Record<CloserId, string> = {
  term: 'Total loan tenure', holiday: 'Moratorium before the first instalment', use: 'Capacity utilisation by year', price: 'Price', own: 'Your margin money',
};
let carried: { on: string; v: CarryView | undefined } | undefined;
/** The figure on the page: none while the report has no figures. Worked once for the same answers. */
export function carryView(s: ReportState): CarryView | undefined {
  const on = JSON.stringify(s);
  if (carried?.on === on) return carried.v;
  const x = inputOf(s), lv = levelsOf(s.benchmarks), most = amountOf(s.promotersMost);
  const c = carry(x, { levels: lv, ...(most !== undefined && most >= 0 ? { promotersMost: most } : {}) });
  const view = (): CarryView | undefined => {
    if ('needs' in c || 'blocked' in c) return undefined;
    const rs = (n: number) => `₹${rupees(n)}`, months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;
    const names = s.products.map((r, i) => r.name.trim() || `line ${i + 1}`);
    const low = levelFor('dscrLowest', 'fresh', lv), avg = levelFor('dscrAverage', 'fresh', lv);
    // When the project's cost stops it, the figure is not what the business can repay (RC1's critic: the next line said so).
    const capped = c.limitedBy.check === 'cost' && c.carries > 0;
    // Money in a sentence in lakh or crore (UXR2b), the loan carried and the loan asked read apart when close.
    const [carriesSaid, askedSaid] = saidApart(c.carries, c.asked);
    const line = capped ? `The maximum this project can borrow is ${carriesSaid}. You applied for ${askedSaid}.`
      : c.carries > 0 ? `The maximum loan your business can repay is ${carriesSaid}. You applied for ${askedSaid}.`
      : `Your business cannot support a term loan on these figures yet. You applied for ${lakhCrore(c.asked)}.`;
    // Rahul's review of the check (16-11-2026, point 6): "Carries the … asked" read as jargon.
    const bar = c.carries <= 0 ? `Cannot repay a term loan yet` : c.gap > 0 ? (capped ? `Can borrow ${carriesSaid} < ${askedSaid} applied for` : `Can repay ${carriesSaid} < ${askedSaid} applied for`) : `Can repay the full ${lakhCrore(c.asked)} loan`;
    // RC-3: the year's figures are the ones at the loan carried; the tables' are at the loan asked, so say which.
    const atLoan = c.carries > 0 && c.carries !== c.asked ? `At a loan of ${carriesSaid}: ` : '';
    const lead = (t: string) => (atLoan ? atLoan + t[0].toLowerCase() + t.slice(1) : t);
    const l = c.limitedBy, h = c.how;
    // Nothing left for the loan is said in words (SIM0's walk: "has ₹-1,57,969 for the loan … can pay up to ₹-1,26,376"
    // on the Moradabad case, Rahul's video): the shortfall as a positive figure, and no "can pay up to" below nil.
    // UX-41, UX-42.1: never an equation in a sentence. The year that stops it is the head; the cash, the bank's times and
    // what that lets it pay stand a row each, the last under a rule, as the check's cause (`Cause` in worked/Mend.tsx).
    const short = h.available <= 0;
    const why = (l.why ?? '').replace(/\.$/, '');
    const where = h.part ? `The years before ${h.part}, the last part year` : h.fy ? `${h.fy}, the year with the lowest surplus` : 'Over the whole loan';
    const ledger: CauseView = short
      ? { head: lead(where), rows: [{ label: 'Cash available for the loan', value: h.available < 0 ? `${rs(-h.available)} short` : 'Nothing', bad: true }] }
      : { head: lead(where), rows: [{ label: 'Cash available for the loan', value: rs(h.available) }, { label: `÷ the cover a bank keeps${h.part || !h.fy ? ', on average' : ''}`, value: String(h.level) }],
          // UX-43.7: read as one sum, cash ÷ cover = what it can pay; never "1.25 times what it pays".
          short: { label: '= Instalments and interest it can pay', value: rs(Math.floor(h.forInstalments)) } };
    const how: CauseView = l.check === 'cash' ? { head: `A larger loan runs the cash short in ${l.fy}.`, rows: [] }
      // The project's cost caps it (Rahul's second look, 16-11-2026): the cost stops it, not the repaying; the figure is
      // the headline's, so it is not said again here.
      : l.check === 'cost' && /more than the cost of the project/.test(why) ? { head: 'The limit here is the cost of project, not your repayment capacity: this loan, with any subsidy and unsecured loans, already covers the full cost, so you contribute no margin money.', rows: [] }
      : l.check === 'cost' ? { head: `No more can be borrowed: ${why.charAt(0).toLowerCase()}${why.slice(1)}.`, rows: [] }
      : ledger;
    const textOf = (k: Carry['closers'][number]): string => {
      const y = k.input ?? x;
      switch (k.id) {
        case 'term': return `${CLOSER_LABEL.term}: ${months(x.loan.tenureMonths as number)} → ${months(y.loan.tenureMonths as number)}`;
        case 'holiday': return `${CLOSER_LABEL.holiday}: ${months(k.from)} → ${months(k.to ?? k.from)}`;
        case 'use': return k.input ? `${CLOSER_LABEL.use}: ${usesOf(x.utilisationPct)} → ${usesOf(y.utilisationPct)}` : `${CLOSER_LABEL.use}: first year ${pctOf(k.from)} → ${pctOf(k.to ?? k.from)}`;
        case 'price': return k.input && names.length > 1
          ? (y.products ?? []).map((n, i) => `${CLOSER_LABEL.price}, ${names[i]}: ${priceText(x.products?.[i]?.price as number)} → ${priceText(n.price as number)}`).join('; ')
          : `${CLOSER_LABEL.price}${names.length > 1 ? `, ${names[0]}` : ''}: ${priceText(k.from)} → ${priceText(k.to ?? k.from)}`;
        default: return k.to === undefined ? CLOSER_LABEL.own : `${CLOSER_LABEL.own}: ${rs(k.from)} → ${rs(k.to)}, the term loan ${rs(k.reaches)}`;
      }
    };
    const changeOfCloser = (k: Carry['closers'][number]): Change | undefined => {
      const y = k.input;
      if (!y) return undefined;
      switch (k.id) {
        case 'term': return { instalments: emisOf(y.loan) };
        case 'holiday': return { moratoriumMonths: y.loan.moratoriumMonths };
        case 'use': return { utilisationPct: y.utilisationPct };
        case 'price': return { products: (y.products ?? []).map((q) => ({ unitsMonth: q.unitsMonth as number, price: q.price as number })) };
        default: return { amount: y.loan.amount };
      }
    };
    // Written into the answers as typed text and run again: one that no longer meets both DSCRs there gets no button.
    const holds = (change: Change) => {
      const r = projectReport(inputOf(applyWay(s, { change }).s));
      return !('needs' in r) && !('blocked' in r) && !!r.lowest && r.lowest.dscr >= low - 1e-9 && r.average !== undefined && (testedAverage(r) as number) >= avg - 1e-9;
    };
    const ORDER: CloserId[] = ['term', 'use', 'price', 'own', 'holiday'];
    const closers = [...c.closers].sort((a, b) => +b.closes - +a.closes || ORDER.indexOf(a.id) - ORDER.indexOf(b.id)).map((k): CarryCloser => {
      const change = k.closes ? changeOfCloser(k) : undefined;
      const reach = k.closes ? (k.id === 'own' ? `A smaller loan: you contribute the ${lakhCrore(c.gap)} shortfall as margin money` : `Supports the ${lakhCrore(c.asked)} applied for`)
        : k.id === 'own' ? (k.reaches > 0 ? `Cuts the loan by more than ${SOLVE.loanCutMostPct}%, or past your maximum contribution` : 'Even the smallest loan misses')
        : k.reaches > 0 ? `Supports ${lakhCrore(k.reaches)} at most: not enough alone` : 'Supports no loan alone';
      return { id: k.id, text: textOf(k), reach, closes: k.closes, ...(change && holds(change) ? { change } : {}) };
    });
    const after = c.verdict === 'notAsItStands' ? `No single change, or combination of changes, supports the loan amount you applied for. ${CLOSER_LABEL[c.nearest ?? 'own']} comes closest.`
      : c.verdict === 'closable' && !c.closers.some((k) => k.closes) ? 'No single change supports the loan applied for; Make it work, below, combines them.' : undefined;
    const top = Math.max(c.asked, c.carries);
    // A year that loses money before the loan is not mended by cash kept ready (PR-22): the loss is said, never a sum to fund it.
    const loses = operatingOf(x)?.state === 'deficit';
    // RC-3: the largest loan repaid may still leave other benchmark ratios short; the smaller loan that meets every one, at
    // the repayment as typed, is said under the headline (engine/fix.ts, the same figure as Make it work's "Borrow less").
    const fx = c.carries > 0 && c.also.some((k) => !k.meets && k.id !== 'securityCover') ? fixOf(x, lv)?.fixes.find((k) => k.instalments.needed === k.instalments.now) : undefined;
    const passes = fx && fx.loan.needed < Math.min(c.carries, c.asked) ? `Repaying is not all a bank looks at: every benchmark ratio is met at a smaller loan, ${lakhCrore(fx.loan.needed)}, as in Make it work’s Borrow less.` : undefined;
    return { line, bar, how, askedSaid: `You applied for ${c.carries > 0 ? askedSaid : lakhCrore(c.asked)}`,
      ...(c.carries > 0 ? { most: { label: capped ? 'Maximum this project can borrow' : 'Maximum loan it can repay', value: carriesSaid } } : {}),
      ...(passes ? { passes } : {}), gap: c.gap > 0, share: top > 0 ? (100 * c.carries) / top : 0, asked: top > 0 ? (100 * c.asked) / top : 0, closers,
      ...(after ? { after } : {}),
      ...(c.keepReady !== undefined && !loses ? { keepReady: `Cash runs short before the sales come in, whatever the loan: keep an additional cash buffer of ₹${upRupees(c.keepReady)} ready.` } : {}),
      ...(c.addInterest && !loses ? { addInterest: { text: `Add the moratorium interest to the loan: ${lakhCrore(c.addInterest.less)} less margin money in total`,
        reach: `${c.addInterest.keepReady === undefined ? 'Cash stays at nil or above' : `Still ${lakhCrore(Math.ceil(c.addInterest.keepReady))} short`}; the business then supports ${lakhCrore(c.addInterest.carries)}` } } : {}) };
  };
  carried = { on, v: view() };
  return carried.v;
}
/** "Use this" on a closer: its figure written into the answers as typed text, with what it was, for the banner and its undo. */
export const applyCloser = (s: ReportState, k: CarryCloser) => applyWay(s, { change: k.change as Change });

/** The answer to the question left open: the plant's sales are kept beside the report; the larger plant's cost sets the
 * machinery (engine/work.ts's plantMachinery), a change the banner lists and its undo takes back. Not understood, it
 * stays open. */
export function answerPending(s: ReportState, t: string): { s: ReportState; changes: PlanChange[] } {
  const n = amountOf(t);
  if (!s.pending || n === undefined || !Number.isFinite(n) || n <= 0) return { s, changes: [] };
  if (s.pending === 'plantSales') return { s: { ...s, plantSales: t, pending: undefined }, changes: [] };
  const now = figText(plantMachinery(inputOf(s), n)), was = get(s, 'cost.machinery');
  return { s: { ...put(s, 'cost.machinery', now), plantCost: t, pending: undefined },
    changes: same(was, now, 'cost.machinery') ? [] : [{ key: 'cost.machinery', field: 'fld-cost-machinery', label: 'Machinery', was, now }] };
}
/** "Use this" on a way to repay, among Make it work's ways (CHECK1): written with what it was, under the same undo. */
export function applyRepay(s: ReportState, value: Repayment, label?: string): { s: ReportState; changes: PlanChange[] } {
  const was = get(s, 'loan.repayment'), name = (v: string) => REPAYMENT_CHOICES.find((c) => c.value === v)?.label ?? 'as assumed';
  return { s: put(s, 'loan.repayment', value), changes: [{ key: 'loan.repayment', field: 'fld-tl-repayment', label: 'How it is repaid', was, now: value,
    text: `How it is repaid: ${name(was)} → ${label ?? name(value)}` }] };
}
export const sameLevers = (a: Levers, b: Levers) => LEVER_IDS.every((id) => a[id] === b[id]);
export { AS_TYPED, LEVER_IDS, inSentence, type BoardMove, type CheckRow, type LeverId, type Levers, type ViableLine, type ViableView };

// ---- Check and confirm (OR8, the owner's O13) ----

const rs = rupeeText;
const num = (n?: number, unit = '') => (n === undefined || !Number.isFinite(n) ? '—' : `${Number.isInteger(n) ? inr(n) : inr(n, 2)}${unit}`);
const labelIn = <T,>(cs: { value: T; label: string }[], v?: T) => cs.find((c) => c.value === v)?.label ?? '—';
/** A row of the years' words, a run of the same at its end said once ("60% in 2026-27, 70% from 2027-28"). */
const byYear = (values: string[], years: string[]) => {
  let k = values.length - 1;
  while (k > 0 && values[k - 1] === values[k]) k--;
  return [...values.slice(0, k).map((t, i) => `${t} in ${years[i]}`), `${values[k]} ${k < values.length - 1 ? 'from' : 'in'} ${years[k]}`].join(', ');
};

/** What was collected, read back before the report (OR8): the engine's input as parsed and its tables' words, a group a
 * section; nothing is added up here. The benchmarks are the page's (p.checks). */
export function checkOf(s0: ReportState, p: ReportPreview): CheckGroup[] {
  const s = fitted(s0), v = p.view;
  if (!v) return [];
  const x = inputOf(s), table = (id: string) => v.tables.find((t) => t.id === id);
  const rows = (id: string) => (table(id)?.rows ?? []).filter((r) => r.kind !== 'head').map((r) => ({ label: r.label, value: `₹${r.values[0]}` }));
  const g = guaranteeOf(s), own = 'The project’s own assets only', backs = s.scheme === 'mudra' ? 'A CGFMU guarantee, under Mudra, with no collateral'
    : simple(s) ? (!offersOf(s).length ? (s.security ? own : '') : offersText(s) ?? '')
      : [x.collateral ? 'Property' : '', g === 'cgtmse' ? 'a CGTMSE guarantee' : ''].filter(Boolean).join(' and ') || own;
  const business: CheckLine[] = [
    { label: 'Type of borrower', value: [labelIn(BORROWER_CHOICES, s.borrower), s.borrower === 'company' && s.companyRegime ? borrowerOf(taxByWho(s.borrower, s.companyRegime))?.label : ''].filter(Boolean).join(', ') },
    { label: 'Government scheme', value: labelIn(SCHEME_CHOICES, s.scheme) },
    { label: 'Security for the loan', value: backs },
    ...(x.collateral ? [{ label: 'Market value of collateral', value: rs(x.collateral) }] : []),
  ];
  const period = periodLine(s)?.text.replace(/^Loan tenure: /, '').replace(/\.$/, '');
  const way = s.loan.repayment ?? (simple(s) ? 'emi' : undefined);
  const loan: CheckLine[] = [
    { label: 'Interest rate', value: num(x.loan.ratePct, '% p.a.') },
    ...(period ? [{ label: 'Loan tenure', value: period }] : []),
    { label: 'Repayment method', value: labelIn(REPAYMENT_CHOICES, way) },
  ];
  const use = table('pl')?.rows.find((r) => r.label === 'Use of the capacity' || r.label === 'The new line\'s use');
  const sales: CheckLine[] = x.salesBy === 'typed'
    ? [{ label: 'Sales in a full first year', value: rs(x.sales) }, { label: 'Annual sales growth', value: num(x.salesGrowthPct, '%') }]
    : [...(x.salesBy === 'expansion' ? [{ label: 'Today\'s sales in a full first year', value: rs(x.sales) }, { label: 'Today\'s annual sales growth', value: num(x.salesGrowthPct, '%') }] : []),
      ...(x.products ?? []).map((r, i) => {
      const u = soldBy(r.unit);
      return { label: r.name?.trim() || `${lineWord(s0)} ${i + 1}`, value: `${num(r.unitsMonth, ` ${u.many}`)} per month at full capacity, at ${rs(r.price)} ${u.per}` };
    }), ...(use ? [{ label: 'Capacity utilisation', value: byYear(use.values, v.years) }] : [])];
  const c = costsOf(x), fixedHeads = typedHeads(s.heads?.fixed).length > 0, month = simple(s) && !fixedHeads ? amountOf(s.fixedMonth ?? '') : undefined;
  const costs: CheckLine[] = [
    { label: 'Materials and other variable costs', value: num(c.variablePct, '% of sales') },
    x.fixedShape ? { label: 'Fixed costs by year', value: x.fixedShape.map((f) => rs((c.fixedCosts as number) * f)).join(', ') }
      : month !== undefined ? { label: 'Fixed costs', value: `${rs(month)} per month` } : { label: 'Fixed costs', value: `${rs(c.fixedCosts)} in a full first year` },
    ...(simple(s) || x.fixedShape ? [] : [{ label: 'Annual fixed-cost growth', value: num(x.fixedGrowthPct, '%') }]),
  ];
  const by = wcByOf(s);
  const wc: CheckLine[] = [
    { label: 'Working-capital limit', value: by === 'none' ? 'None needed' : by === 'worked' ? `${rs(x.wcLimit)}, calculated` : `${rs(x.wcLimit)}, as entered` },
    ...(by === 'none' ? [] : [{ label: 'Interest rate on the limit', value: num(x.wcRatePct, '% p.a.') }]),
  ];
  return [
    { id: 'business', title: 'Promoter and enterprise', to: 'fld-borrower', lines: business },
    { id: 'cost', title: 'Cost of project', to: 'cost', lines: rows('cost') },
    { id: 'finance', title: 'Means of finance', to: 'finance', lines: rows('finance') },
    { id: 'loan', title: 'Term loan', to: 'loan', lines: loan },
    { id: 'sales', title: 'Products and sales', to: 'operations', lines: sales },
    { id: 'costs', title: 'Running costs', to: 'running', lines: costs },
    { id: 'wc', title: 'Working capital', to: 'wc', lines: wc },
    { id: 'document', title: 'Cover page details', to: 'facts', lines: facts(factsOf(s)) },
  ];
}

/** The report's first page in the check (D-UX-216): a fact it needs reads "Not given yet"; one it may leave out, only once typed. */
const facts = (f: ReportFacts): CheckLine[] => [
  { label: 'Business name', value: f.name.trim() || 'Not added yet' },
  { label: 'Business activity', value: f.activity.trim() || 'Not added yet' },
  { label: 'Business address', value: f.address.trim() || 'Not added yet' },
  ...(f.lender.trim() ? [{ label: 'Bank', value: f.lender.trim() }] : []),
  ...(f.preparedBy.trim() ? [{ label: 'Prepared by', value: f.preparedBy.trim() }] : []),
];

/** The check's key (OR8): the engine's input and the benchmarks; a change to either asks for the check again. The
 * document's own facts and words are not in it. */
export const checkKey = (s: ReportState) => JSON.stringify([inputOf(s), s.benchmarks ?? null]);

// ---- Scenarios (SUBS4) ----

/** The levers the project report offers a scenario: the term loan's amount, rate and whole tenure, and the sales and the
 * costs, moved as What if moves them (`moved`, engine/what-if.ts). */
export const REPORT_LEVERS: ScenariosView['levers'] = [
  { key: 'amount', label: 'Loan', hint: 'Term loan amount, as 40 L or 40,00,000', unit: '₹' },
  { key: 'ratePct', label: 'Rate', hint: '% p.a.', unit: '%' },
  { key: 'tenure', label: 'Tenure', hint: 'Total tenure in months, including the moratorium', unit: 'months' },
  { key: 'salesPct', label: 'Sales', hint: 'Every year: % higher, or a minus for lower', unit: '%' },
  { key: 'costsPct', label: 'Costs', hint: 'Running costs, every year: % higher, or a minus for lower', unit: '%' },
];
/** The whole tenure in months, the holiday inside it, as the engine's input holds the loan. */
const tenureOf = (l: ReportInput['loan']) => l.tenureMonths;

/**
 * The report as planned and each scenario, the whole report worked again by the engine (SUBS4): the rate goes in as the
 * borrower would retype it (a blank limit's rate follows it, as in simple mode), the amount and the whole tenure into the
 * loan (the instalments follow, `emisOf`), the sales and the costs through What if's own
 * `moved`; each read by the same benchmarks (`caseRow`). Undefined until the report as planned can be worked.
 */
export function reportScenariosOf(s: ReportState): ScenariosView | undefined {
  const x = inputOf(s), lv = levelsOf(s.benchmarks);
  const low = levelFor('dscrLowest', 'fresh', lv), avg = levelFor('dscrAverage', 'fresh', lv);
  const base = caseRow('typed', 'As planned', x, lv, true);
  if (base.lowest === undefined) return undefined;
  const instalmentText = (y: ReportInput, n: number) => (y.loan.style === 'emi' ? `EMI ${rupeeText(n)} per month`
    : y.loan.style === 'stepped' ? `${rupeeText(n)} per month in the first year, then rising` : `First instalment ${rupeeText(n)}, then less as the balance falls`);
  const read = (id: string, name: string, y: ReportInput, changes: ScenarioChange[], bad: LeverBad[] = [], row?: ReturnType<typeof caseRow>): ScenarioView => {
    // A lever that cannot be read is marked, never worked around: nothing is worked until it reads.
    if (bad.length) return { id, name, changes, needs: [], bad };
    const r = row ?? (id === 'typed' ? base : caseRow(id, name, y, lv, true));
    if (r.lowest === undefined) return { id, name, changes, needs: [projectNeeds(y)] };
    // The average its verdict is on: with a last part year, the lower of the two (D-POL-25).
    const wLow = !!r.without && r.average !== undefined && r.without.average < r.average;
    const av = wLow ? r.without!.average : r.average;
    // The benchmarks named and counted alone, the cash said apart, as What if says them (O21's walk of 3765fd9, W2: all three
    // at once read "Misses 3 benchmarks; cash runs short" there and "the lowest year and 2 more" here, the cash counted in).
    const named = r.misses.map((m) => SHORT_BENCHMARK[m] ?? m);
    const missed = [...(named.length ? [named.length > 2 ? `${named.slice(0, 2).join(', ')} and ${named.length - 2} more` : named.join(', ')] : []),
      ...(r.cashShort ? [`cash runs short in ${r.cashShort}`] : [])];
    return {
      id, name, changes, needs: [],
      lowest: { n: r.lowest, text: minus(ratioText(r.lowest, low)), ...(r.lowestFy ? { fy: r.lowestFy } : {}) },
      ...(av !== undefined ? { average: minus(ratioText(av, avg)), ...(wLow ? { without: r.without!.fy } : {}) } : {}),
      dscrMeets: !r.misses.some((m) => m === 'dscrAverage' || m === 'dscrLowest'), lowMeets: !r.misses.includes('dscrLowest'),
      // Two named at most, so the ladder's line stays a line on a phone; the rest counted.
      meets: !missed.length, ...(missed.length ? { misses: missed.join('; ') } : {}),
      ...(r.instalment ? { instalment: instalmentText(y, r.instalment) } : {}), ...(r.interest !== undefined ? { interest: `₹${inr(r.interest)}` } : {}),
    };
  };
  const was = { amount: x.loan.amount, ratePct: x.loan.ratePct, tenure: tenureOf(x.loan) };
  type Moves = { amount?: number; ratePct?: string; tenure?: number; salesPct?: number; costsPct?: number };
  // The plan with a scenario's levers, as the borrower would retype them: the rate as typed (a blank limit's rate follows
  // it), the amount and the instalments into the loan, the sales and the costs through What if's own `moved`. The limit
  // worked out from the plan's sales and costs is worked again from the moved ones, as retyping them would (What if keeps
  // it: a stress on the plan as asked); a typed limit stays as typed.
  const plan = (v: Moves): { y: ReportInput; limit?: number } => {
    let y = v.ratePct !== undefined ? inputOf({ ...s, loan: { ...s.loan, ratePct: v.ratePct } }) : x;
    if (v.amount !== undefined) y = { ...y, loan: { ...y.loan, amount: v.amount } };
    if (v.tenure !== undefined) y = { ...y, loan: { ...y.loan, tenureMonths: v.tenure } };
    const m = moved(y, { ...(v.salesPct !== undefined ? { salesPct: v.salesPct } : {}), ...(v.costsPct !== undefined ? { costsPct: v.costsPct } : {}) });
    if (!(v.salesPct || v.costsPct) || wcByOf(s) !== 'worked') return { y: m };
    const limit = workedLimit(m)?.limit;
    return { y: { ...m, wcLimit: limit }, ...(limit !== undefined ? { limit } : {}) };
  };
  // Terms the schedule cannot work throw its refusal: refused, as the reading is live while the box is typed in; any other
  // error is a fault and goes through (O20's review). The engine's own check withholding the figures ('blocked') is said as
  // it is, never put on a lever.
  const engine = (y: ReportInput) => { try { return projectReport(y); } catch (e) { if (e instanceof ScheduleRefused) return undefined; throw e; } };
  const works = (v: Moves) => { const r = engine(plan(v).y); return !!r && !('needs' in r); };
  const rows = (s.scenarios ?? []).map((sc, i) => {
    const name = scenarioName(sc, i), bad: LeverBad[] = [], changes: ScenarioChange[] = [], v: Moves = {};
    for (const k of leversSet(sc, REPORT_LEVERS.map((l) => l.key))) {
      const lever = REPORT_LEVERS.find((l) => l.key === k)!, n = leverOf(sc, k);
      if (n === undefined || Number.isNaN(n)) { bad.push({ key: k, said: leverFix(sc, k) }); continue; }
      if (k === 'amount') { v.amount = n; changes.push({ key: k, label: lever.label, was: was.amount !== undefined ? loanText(was.amount) : '', now: loanText(n) }); }
      // The rate goes in as typed, never as a figure turned back to text ("1e-7"), which the plan's field cannot read; the card
      // shows the rate worked, never the text (O20's review: "1,1" read "1,1%" and was worked at 11%).
      if (k === 'ratePct') { v.ratePct = leverText(sc, k); changes.push({ key: k, label: lever.label, was: was.ratePct !== undefined ? `${plainNumber(was.ratePct)}%` : '', now: `${plainNumber(n)}%` }); }
      if (k === 'tenure') {
        const hold = x.loan.moratoriumMonths ?? 0, f = x.loan.frequency ?? 'monthly', each = instalmentsIn(n, hold, f);
        if (!(each >= 1 && Number.isInteger(each))) { bad.push({ key: k, said: `type more months than the moratorium of ${hold}${f === 'quarterly' ? ', the months after it whole quarters' : ''}` }); continue; }
        v.tenure = n; changes.push({ key: k, label: lever.label, was: was.tenure !== undefined ? `${was.tenure} months` : '', now: `${plainNumber(n)} months` });
      }
      if (k === 'salesPct') { v.salesPct = n; changes.push({ key: k, label: lever.label, was: '', now: signedPct(n) }); }
      if (k === 'costsPct') { v.costsPct = n; changes.push({ key: k, label: lever.label, was: '', now: signedPct(n) }); }
    }
    if (bad.length) return read(sc.id, name, x, changes, bad);
    const p = plan(v), e = engine(p.y);
    if (e && 'blocked' in e) return { id: sc.id, name, changes, needs: [e.blocked] };
    const r = e ? caseRow(sc.id, name, p.y, lv, true) : { id: sc.id, label: name, misses: [] };
    if (r.lowest === undefined) {
      // The plan as typed works, so the scenario's levers are why it cannot (O19's review, 30-11-2026: costs 60% higher
      // put the materials past the sales, and the plan's field was blamed, with a limit that was never worked): each lever
      // that fails on its own is marked, else all of them together; no limit is shown.
      const keys = (Object.keys(v) as (keyof Moves)[]);
      const alone = keys.filter((k) => !works({ [k]: v[k] }));
      // A lever the engine refuses for a reason of its own names that reason (O20's review of d7c1cd9: ₹1,000 Cr was "cannot be
      // worked" beside "up to 10,000 Cr", the loan, subsidy and unsecured loans having passed the project's cost), alone and as
      // the engine gives it, never under "type a smaller amount" nor lowercased (O21's review of 3765fd9: ₹5 L under a hybrid
      // cover read "type a smaller amount: cGTMSE: …", the amount being too small for it).
      const why = (k: keyof Moves) => { const e = engine(plan({ [k]: v[k] }).y); return e && 'needs' in e && e.needs.length ? e.needs.join('; ') : undefined; };
      return read(sc.id, name, p.y, changes, (alone.length ? alone : keys).map((k) => {
        // The loan alone: the engine's own words say why.
        const w = alone.length && k === 'amount' ? why(k) : undefined;
        return { key: k, said: w ?? LEVER_REFUSED[k] };
      }));
    }
    if (p.limit !== undefined && x.wcLimit !== undefined && Math.round(p.limit) !== Math.round(x.wcLimit)) {
      changes.push({ key: 'wcLimit', label: 'Working-capital limit', was: `₹${inr(x.wcLimit)}`, now: `₹${inr(p.limit)}` });
    }
    return read(sc.id, name, p.y, changes, [], r);
  });
  return {
    typed: read('typed', 'As planned', x, []), rows, level: low, levelText: targetText(low),
    levers: REPORT_LEVERS.map((v) => {
      const now = v.key === 'amount' && was.amount !== undefined ? `₹${inr(was.amount)}` : v.key === 'ratePct' && was.ratePct !== undefined ? `${plainNumber(was.ratePct)}%`
        : v.key === 'tenure' && was.tenure !== undefined ? `${was.tenure} months` : undefined;
      return now ? { ...v, now } : v;
    }),
  };
}
/** What the report still needs, in a line, when a scenario cannot be worked. */
function projectNeeds(y: ReportInput): string {
  const r = projectReport(y);
  return 'needs' in r ? r.needs.join('; ') : 'blocked' in r ? r.blocked : 'It cannot be calculated';
}
const SHORT_BENCHMARK: Partial<Record<RatioId, string>> = {
  dscrAverage: 'the average DSCR', dscrLowest: 'the lowest year', interestCover: 'interest cover', tolTnw: 'all debts to net worth',
  debtEquity: 'debt to equity', facr: 'assets to loan', currentRatio: 'the current ratio', securityCover: 'security cover',
};
