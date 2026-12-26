/**
 * The project report for a term loan with working capital. Who the borrower is (it sets the tax); the cost of the
 * project by head; the term loan and any other funds (the promoters' share is worked out); the loan's terms; sales and
 * costs; working capital. Then the report as the engine works it out, provisional while anything is missing, table by
 * table; what it assumes until changed; and the three downloads. Figures: engine/report.ts only, via model.ts.
 */
import { dmy } from '../dates';
import { Peek, useStepPop } from '../worked/Sheet';
import { CompanyRegime } from '../CompanyRegime';
import { LoanDraws } from '../LoanDraws';
import { lineMonth } from '../../../engine/sold-by';
import { Business, OfficerAsks, OtherScheme, PrimarySecurity, Quotations, SecurityPick } from './Blocks';
import { enterBox, enterTo, firstOpen } from './enter';
import { boxSays, explainOn, stepSays } from './explain';
import { officerNotes } from './officer-notes';
import { employeesOf, otherWorked, vehiclesOf } from './offers';
import { PartnersBoxes } from '../Partners';
import { DuesBoxes } from '../Dues';
import { Fragment, type ComponentChildren } from 'preact';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { parseMonth } from '../../../engine/parse';
import { SOLD_BY, soldBy } from '../../../engine/sold-by';
import { ALL_ANSWERED, questionsLeft, verdictWords, workWords } from '../verdict';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { StartRow } from '../worked/StartRow';
import { PayReturn, toDownloads, usePayReturn } from '../PayReturn';
import { Resume } from '../worked/Resume';
import { useProWay } from '../worked/ProFields';
import { FlowMark, type Flow } from '../worked/Flow';
import { MoreLine, ProSlot, keepPlace } from '../worked/Assumed';
import { Stop } from '../worked/Stop';
import { barHeight } from '../worked/barHeight';
import { answerRows } from './answers';
import { buildReportSheet } from './Review';
import type { SheetVerdict } from '../worked/LiveSheet';
import { bandsByBox, confirmBand, limitsByBox } from './limits';
import { AskBand } from './AskBand';
import { extrasOf, moreOf, proOnly, type ExtraHead } from './extras';
import { STEP_IDS, stepNamed, stepOfBox, stepsOf, type StepId } from './steps';
import { headInView } from '../worked/Rail';
import { ModuleShell } from '../worked/ModuleShell';
import { Empties, GO } from '../worked/go';
import { InlineChoice, InlineText } from '../worked/InlineEdit';
import { Paper, PaperPart, sheetId, still } from '../Paper';
import { forDocument, type Doc } from '../doc/doc';
import { Companion, restOf } from './Companion';
import { paperOpen } from './gate';
import { RequiredBox, autofill, afterDraw, STEP_HEAD, ToolTitle, answerRule, BUTTON, reach, Choice, Counter, FILLED, focusBox, goTo, HINT, SelectField, STATE, TextField, Tick, InAppNote, useStart, useHeld, useKept, useKeptMarks, keepYears, type TextProps } from '../fields';
import { PLAIN, W } from './words';
import { ExampleHint, ExampleLink, ExampleScope, caseIn, entryOf, libraryOf, markExample, useExample, useExampleOn } from '../LoadExample';
import { REPORT_EXAMPLES } from './examples';
import { carriedCase, carriedExample, carriedId } from './carry';
import { OdopPick } from './OdopPick';

/** The cases to load (UX-8.5): Meera Foods first, then a project in each sector (examples.ts). */
const LIB = libraryOf(REPORT_EXAMPLES);
/** The example by its id: a guide's case carried from its workbench (WB2, carry.ts), or one of the library's. */
const exampleOf = (id?: string) => { const g = carriedId(id); return g ? carriedExample(g, typeof location !== 'undefined' && /[?&](?!example=)[a-z]+=/.test(location.search)) : caseIn(LIB, id); };
import { misread, SHARED } from '../words';
import { Fig, Headline, WordTick, head as wordHead, rest as wordRest } from '../worked/answer/Headline';
import { AmountBars } from '../worked/Example';
import { fitted, ruledOut } from './choices';
import { Desk, Score, WayCard, Ways as WayList, type DeskLever, type WayPart } from '../MakeItWork';
import { inSentence, listed, benchmarkFields, withBenchmark } from '../board-model';
import { boxSaid } from '../ids';
import { useDownloadPages } from './pages';
import { Stack } from '../worked/Stack';
import { isoDate } from '../download';
import { monthText } from '../dscr/model';
import { overdueNote, todayIso } from '../../../engine/review';
import { sureLower, type Marked } from '../../../engine/sure';
import { allNeeds, docNeeds, fileName, paperDoc, PARTS, reportDoc, reportLevels, type LevelView } from './document';
import { priceLine, priceOf } from '../../../engine/price';
import { gateOn } from '../pay';
import { DEFAULT_LEVEL, type LevelId } from '../../../engine/report-compose';
import { Read } from './Read';
import { RunningLoans } from './Running';
import { LossesBoxes } from '../Losses';
import { W as DSCR_WORDS } from '../dscr/words';
import { isComposite, salesFyOf } from '../../../engine/report';
import { FixIt } from './FixIt';
import { LOCK_LEVERS, Locks, MendHead } from './Mend';
import { Cause } from '../worked/Mend';
import type { LockId } from '../../../engine/mend';
import { Ratios, WhatIf } from './CheckPage';
import { Scenarios } from '../worked/Scenarios';
import type { ScenarioText } from '../worked/scenarios';
import { withoutPencil } from './example';
import { ClientBand, useClientFor } from '../clients/ForClient';
import { Downloads } from '../Downloads';
import {
  CGFMU, CGTMSE, MUDRA, PMEGP, PMEGP_SHED, PMFME, PMFME_CIVIL, REPORT_REVIEW_BY, pmegpConditions, pmfmeConditions, activityOf, costLabel, lineWord, simpleCostOf, withPurpose, KIND_CHOICES, PURPOSE_CHOICES, ACTIVITY_CHOICES, AREA_CHOICES, BORROWER_CHOICES, CATEGORY_CHOICES, EMPTY, HEADS, NO_PRODUCT, REPAYMENT_CHOICES, HOLIDAY_INTEREST_CHOICES, SCHEME_CHOICES,
  COST_HEADS, MODE_WAYS, WC_CHOICES, ASSUMED_IN, canon, fixedMonthText, reasonOf, headsSum, holidayAssumed, periodLine, tenureLine, tenureText, withTenure, periodParts, duesYearsOf, repaymentView, wcByOf, workedBars, workedLine, aboveGapView, besideLine, type Mode,
  AS_TYPED, COLLATERAL_HINT, withProperty, amountOf, applyPlan, applySolution, assumptionsOf, boardOf, applyWay, answerPending, pendingOf, pendingIn, workView, guaranteeOf, mudraLine, plainOf, planOf, preview, sameLevers, statusText, tarunAsked, tidyAmount, undoPlan, viableOf,
  carryView, reportScenariosOf, heldOf, applyRepay, type CheckRow, type Repayment, type CarryView, type FixCard, type LeverId, type Levers, type PlanChange, type WorkCard, type WorkView, type PlanView, type ReportFacts, type ReportPreview, type ReportState,
  inputOf, type Scheme, type WcBy, type ViableView, type ViewRow, type ViewTable,
} from './model';
import { contributionView, factsOf, loanShareView, marginAssumed, mendOf, rateText, reportMisfitsOf, wcAskView } from './model';
import { LoanShare } from './LoanShare';
import { GOING_RATE } from '../../../engine/loan-share';
import { MisfitNote, Misfits } from './Misfits';

type Update = (f: (s: ReportState) => ReportState) => void;
const MUTED = 'text-ink-muted';
const SALES_BY: { value: ReportState['salesBy']; label: string }[] = [
  { value: 'drivers', label: 'Each product: monthly quantity and price' }, { value: 'typed', label: 'Annual sales I enter, with growth' },
  { value: 'expansion', label: 'Today\'s sales and a new line' }];
const bad = (t: string, read: (t: string) => unknown) => !!t.trim() && read(t) === undefined;
// COPY4: a misread box names its figure, its unit and an example, through the shared words (site/src/words.ts).
const notUnderstood = (t: string, read: (t: string) => unknown, line: string) => (bad(t, read) ? line : undefined);
const FIG: Record<string, string> = { 'fld-feeRate': 'the guarantee fee', 'fld-collateral': 'the collateral’s value', 'fld-tl-amount': 'the term loan',
  'fld-tl-rate': 'the interest rate', 'fld-bankMargin': 'the bank’s margin', 'fld-tenure': 'the total loan tenure', 'fld-subsidy': 'the subsidy', 'fld-unsecured': 'the unsecured loans',
  'fld-cashAtStart': 'the additional cash buffer', 'fld-wcLimit': 'the working-capital limit', 'fld-standing': 'the stock kept every year', 'fld-wcRate': 'the interest rate', 'fld-sales': 'the sales',
  'fld-salesGrowth': 'the growth', 'fld-priceGrowth': 'the price growth', 'fld-variablePct': 'the variable costs', 'fld-fixedMonth': 'the fixed costs',
  'fld-drawings': 'the drawings a month', 'fld-fixedGrowth': 'the growth' };
const figOf = (id: string) => FIG[id] ?? 'this figure';
const numberLine = (id: string, unit?: string) => (unit === '%' ? misread.percent(figOf(id), '10') : unit === 'months' ? misread.in(figOf(id), 'months', '84') : misread.number(figOf(id), '10'));
/** A control that removes itself hands the focus on, after the render (WCAG 2.4.3; docs/DESIGN.md, Focus). */
const focusNext = (sel: string) => afterDraw(() => document.querySelector<HTMLElement>(sel)?.focus());
// The box that changes an assumption, if one does (review finding 8); one only Professional shows turns Professional on first.
const ASSUMED_BOX: Record<string, string> = {
  days: 'fld-days-stock', utilisation: 'fld-utilisation', price: 'fld-priceGrowth', simpleCost: 'fld-cost-land', simpleFunds: 'fld-unsecured', simpleDrawn: 'fld-tl-disbursed',
  goingRate: 'fld-tl-rate', simpleMoratorium: 'fld-tl-moratorium', simpleRepaid: 'fld-tl-repayment', holidayInterest: 'fld-tl-holiday-interest', simpleFixedGrowth: 'fld-fixedGrowth', simpleWcRate: 'fld-wcRate',
  // MODE2b: the fee's rate, its scheme's and other loans' under the guarantee are each changed by the sanction letter's rate.
  guaranteeFee: 'fld-feeRate', cgtmseRate: 'fld-feeRate', cgtmseOther: 'fld-feeRate',
};
const ASSUMED_BOXES = new Set(Object.values(ASSUMED_BOX));
/** The box each of the engine's needs is typed in, by the first words of the need (engine/report.ts, and model.ts's words
 * in simple mode): each missing figure is a link to its box (UX8, review finding 2), turning Professional on when only it shows the box. */
const BOXES: [string, string][] = [
  ['Sales start month', 'fld-sellFrom'], ['Total loan tenure', 'fld-tenure'], ['Moratorium before the first instalment', 'fld-tl-moratorium'], ['Fixed costs a month', 'fld-fixedMonth'], ['Security for the loan', 'fld-security'],
  ['The working-capital limit: calculated', 'fld-wcBy'], ['The working-capital limit calculated', 'fld-wcBy'], ['Costs by head', 'rep-heads'],
  ['Type of borrower', 'fld-borrower'], ['What you take from the business', 'fld-drawings'], ['Cost of the project', 'cost'], ['The term loan: its amount', 'fld-tl-amount'],
  ['The term loan: its interest', 'fld-tl-rate'], ['The term loan: the month', 'fld-tl-disbursed'], ['The term loan: the moratorium', 'fld-tl-moratorium'], ['The term loan: the moratorium', 'fld-tl-moratorium'],
  ['The term loan: its total tenure', 'fld-tenure'], ['The term loan: a total tenure', 'fld-tenure'], ['The term loan: how', 'fld-tl-repayment'], ['Capital subsidy', 'fld-subsidy'],
  ['Unsecured', 'fld-unsecured'], ['Sales in', 'fld-sales'], ['Sales: growth', 'fld-salesGrowth'], ['Sales growth', 'fld-salesGrowth'], ['Capacity utilisation', 'fld-utilisation'], ['The price: growth', 'fld-priceGrowth'],
  ['Today\'s sales in', 'fld-sales'], ['Today\'s sales: growth', 'fld-salesGrowth'], ['The new line: capacity utilisation', 'fld-utilisation'], ['The new line: price growth', 'fld-priceGrowth'],
  ['Months from', 'fld-sellFrom'], ['PMEGP: the borrower', 'fld-category'], ['PMEGP: a town', 'fld-area'], ['PMEGP: manufacturing', 'fld-activity'],
  ['Materials', 'fld-variablePct'], ['Fixed costs in', 'fld-fixedMonth'], ['Fixed costs: growth', 'fld-fixedGrowth'], ['Fixed costs growth', 'fld-fixedGrowth'], ['Fixed costs by year', 'fld-fixedYears'], ['Days of stock', 'fld-days-stock'],
  ['Days of debtors', 'fld-days-debtors'], ['Days of creditors', 'fld-days-creditors'], ['Working-capital limit applied for', 'fld-wcLimit'],
  ['The working-capital limit: its', 'fld-wcRate'], ['The collateral', 'fld-collateral'], ['The additional cash buffer', 'fld-cashAtStart'], ['Existing loans', 'fld-running'], ['Existing loan', 'fld-running'],
  ['The year the business loss', 'fld-losses-fy'], ['The business loss brought', 'fld-losses-business'], ['The unabsorbed depreciation brought', 'fld-losses-depreciation'],
  ['The plant: what it can sell', 'fld-pending'], ['The shop: what it can sell', 'fld-pending'], ['The larger plant: its cost', 'fld-pending'],
  ['The partners’ pay a year', 'fld-partners-pay'], ['The interest to partners', 'fld-partners-interest'], ['The rate of interest to partners', 'fld-partners-rate'], ['The partners’ limits', 'fld-partners-pay'],
  ['The dues unpaid', 'fld-dues-amount'], ['The year the unpaid dues are for', 'fld-dues-owed'], ['The year the unpaid dues are paid', 'fld-dues-paid'],
  ['Other scheme: which one', 'fld-other-scheme'], ['Mudra: the term loan and', 'fld-tl-amount'], ['The term loan, subsidy and unsecured loans', 'fld-tl-amount'], ['Mudra: the loans come', 'fld-tarun'], ['CGTMSE: the loans', 'fld-security'], ['CGTMSE: the collateral', 'fld-collateral'], ['The guarantee fee', 'fld-feeRate'],
];
// What a line is sold by (OR6), its picks in the engine's order.
const UNIT_PICKS = SOLD_BY.map((u) => ({ value: u.id, label: u.label }));
// A product's line (D-UX-109): "Product 2: price a unit" is the price's box on the second line.
const LINE_FACT: [string, string][] = [['name', 'name'], ['monthly capacity', 'units'], ['price', 'price']];
/** Needs said under their box as well as counted on its step: the engine's refusal of figures typed, not a blank (O21's walk
 * of 3765fd9, W4: a term loan of ₹1000 Cr left the loan box silent and its step done, the need counted on Sales). */
const SAID_AT = ['The term loan, subsidy and unsecured loans'];
export const boxOf = (need: string): [string, string] | undefined => {
  const m = /^(?:Product|Service|Item|New (?:product|service|item)|New line, product) (\d+): (.*)$/.exec(need), fact = m && LINE_FACT.find(([w]) => m[2].startsWith(w));
  return fact ? [need, `fld-product-${Number((m as RegExpExecArray)[1]) - 1}-${fact[1]}`] : BOXES.find(([w]) => need.startsWith(w));
};
/** The document's own facts and their boxes, among the questions (D-UX-216); the report's words land on the download. */
const DOC_BOXES: [string, string][] = [['The business’s name', 'fld-rep-name'], ['What the business does', 'fld-rep-activity'],
  ['The business’s address', 'fld-rep-address'], ['The lender', 'fld-rep-lender'], ['Prepared by', 'fld-rep-preparedBy']];
const docBox = (need: string) => DOC_BOXES.find(([w]) => need.startsWith(w))?.[1];
/** A fact the document still needs, a link to its box when it has one. */
const docItem = (n: string) => {
  const to = docBox(n);
  return <li key={n}>{to ? <a href={`#${to}`} onClick={goTo(to)} class="inline-flex min-h-6 items-center text-link">{n}</a> : n}</li>;
};
/** "Answer it" beside the status (OR3, the owner's O7): the first question with a box, then the document's own facts,
 * which stand among the questions (the owner: three left that could not be seen); all answered, the check until done. */
function goOf(s: ReportState, p: ReportPreview, toBox: (need: string) => (e: Event) => void, ok: boolean) {
  const n = p.needs.find((x) => boxOf(x));
  if (n) return { to: (boxOf(n) as [string, string])[1], what: n, onClick: toBox(n) };
  if (p.needs.length || !p.view || p.blocked) return undefined;
  // All questions answered, the status leaves the screen (CHECK1): the check is a step of its own, not a question left.
  return undefined;
}
/** One tone a meaning (docs/archive/DESIGN-SITE.md, Colours): good meets, warn provisional, bad misses. */

/** The answer in words (review finding 3): the model's own sentence when a level misses; else what meets and what it cannot
 * read yet. Words only, from the model's checks; no figure. */
function verdictOf(p: ReportPreview): { head: string; work: string; text: string; tone: 'good' | 'warn' | 'bad' } | undefined {
  if (!p.view || p.blocked) return undefined;
  const c = p.checks ?? [], named = (v: string) => c.filter((k) => k.verdict === v).map((k) => inSentence(k.label));
  const wait = named('wait'), missed = named('misses').length, head = verdictWords('benchmark', c.length, missed, wait.length);
  const work = workWords(missed, wait.length, p.runsOut);
  if (p.misses) return { head, work, text: p.misses, tone: 'bad' };
  const whose = p.benchmarks ? ', yours where you changed them' : '';
  return wait.length ? { head, work, text: `${head}${whose}: ${listed(wait)}.`, tone: 'warn' } : { head, work, text: `${head}${whose}.`, tone: 'good' };
}

/** The answer bar's words (D-UX-84; CHECK1): whether the report works, and the questions left while any is, counting the
 * document's own facts as its file does (UXR3, UXR1's S4). The loan the business can carry leads the Check step, said once. */
function barText(s: ReportState, p: ReportPreview) {
  if (p.blocked || !p.view) return leftText(s, p);
  const said = p.checks?.length ? verdictOf(p)?.work : undefined, left = leftCount(s, p) > 0;
  return [said, (left || !said) && leftText(s, p)].filter(Boolean).join(' · ');
}

/** The verdict in one place at a time (Rahul, 16-11-2026: "Works" twice on the screen at the top of the check): while the
 * answer's own verdict is in view, above the bar, the bar's folds away; scrolled past, the bar takes it up. */
function useVerdictInView(bar: { current: HTMLElement | null }) {
  const [seen, setSeen] = useState(false);
  // Looked up on every scroll (the panel's own too) and every render: the verdict comes and goes with the figures.
  const look = () => {
    const foot = (bar.current?.closest('[data-builder-bar]')?.getBoundingClientRect().top ?? innerHeight) - 8;
    setSeen([...document.querySelectorAll('[data-verdict-head]')].some((h) => {
      const r = h.getBoundingClientRect();
      if (!r.height || r.bottom < 0 || r.top > foot) return false;
      // Inside a scrolling panel it must be within the panel's own view as well.
      for (let a = h.parentElement; a && a !== document.body; a = a.parentElement) {
        if (getComputedStyle(a).overflowY === 'visible') continue;
        const c = a.getBoundingClientRect();
        if (r.bottom < c.top || r.top > c.bottom) return false;
      }
      return true;
    }));
  };
  useEffect(look);
  useEffect(() => {
    let f = 0;
    const soon = () => { cancelAnimationFrame(f); f = requestAnimationFrame(look); };
    addEventListener('scroll', soon, { capture: true, passive: true }); addEventListener('resize', soon);
    return () => { cancelAnimationFrame(f); removeEventListener('scroll', soon, { capture: true }); removeEventListener('resize', soon); };
  }, []);
  return seen;
}

/** The answer bar (Rahul's review of the check, 16-11-2026, point 6: "Works" read as bland): the verdict in its tone, a
 * tick, a cross or a dot in a tinted ring, the verdict's words strong and the rest quiet. Its words are barText's, whole. */
function BarStatus({ s, p }: { s: ReportState; p: ReportPreview }) {
  const said = barText(s, p), vd = p.checks?.length ? verdictOf(p) : undefined, me = useRef<HTMLParagraphElement>(null), away = useVerdictInView(me);
  // While only answers are awaited, the steps-left line over the step says how many (UX1b): the bar says it once figures stand.
  if (!p.view && !p.blocked) return null;
  const tone = !vd ? 'none' : vd.work.startsWith('Does not') ? 'bad' : vd.work === 'Works' ? 'good' : 'warn';
  const m = /^(.*?)(: | · |$)(.*)$/.exec(said) as RegExpExecArray;
  return <p ref={me} data-testid="rep-answer-bar" data-answer aria-live="polite" data-tone={tone} data-away={away && vd ? '' : undefined} class="bar-status">
    <span class="bar-icon" aria-hidden="true">{tone === 'good' ? <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      : tone === 'bad' ? <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg>
        : <svg viewBox="0 0 16 16" width="10" height="10"><circle cx="8" cy="8" r="4" fill="currentColor" /></svg>}</span>
    <span class="min-w-0"><strong class="bar-head">{m[1]}</strong>{m[3] && <span class="bar-rest">{m[2]}{m[3]}</span>}</span>
  </p>;
}

/** The builder's steps (FLOW3, D-UX-433; steps.ts): one question a step, in the order a borrower tells it, the report last. */
const NAMES = Object.fromEntries(STEP_IDS.map((id) => [id, stepNamed(id).name])) as Record<StepId, string>;
/** The step last open on this device, beside the answers saved there (D-UX-341); the first step is not kept. */
const STEP_KEY = 'report-step';
const savedStep = (): StepId | undefined => {
  try {
    const at = localStorage.getItem(STEP_KEY) === 'download' ? 'check' : localStorage.getItem(STEP_KEY); // the old last step is the report now
    return localStorage.getItem('draft:report:v1') ? STEP_IDS.find((id) => id === at) : undefined;
  } catch { return undefined; }
};
const saveStep = (id: StepId) => { try { if (id === STEP_IDS[0]) localStorage.removeItem(STEP_KEY); else localStorage.setItem(STEP_KEY, id); } catch { /* the step is a convenience */ } };
/** What each step still needs: the engine's needs by their boxes. What the cover lacks is said at the files alone (PR-21): it changes no figure. */
export function leftOf(s: ReportState, p: ReportPreview): Record<StepId, number> {
  const out = Object.fromEntries(STEP_IDS.map((id) => [id, 0])) as Record<StepId, number>;
  for (const n of p.needs) { const b = boxOf(n); out[b ? stepOfBox(b[1], s) : 'sales']++; }
  return out;
}
/** What is left, counted once as the rail counts it (UX-44.2, "pick one"): the figures' answers on this case's steps and
 * the first page's facts. The status line, the answer bar and the rail all read it, so a bare case says one number. */
export function leftCount(s: ReportState, p: ReportPreview) {
  const left = leftOf(s, p);
  return stepsOf(s).reduce((n, x) => n + left[x.id], 0);
}
function leftText(s: ReportState, p: ReportPreview) {
  if (p.blocked) return statusText(p);
  const n = leftCount(s, p);
  return !n ? ALL_ANSWERED : questionsLeft(n);
}
/** The step's empty boxes, named after Continue (walk-and-space, repeat 2): the engine's needs asked in it, each with its box. */

function emptyOf(s: ReportState, p: ReportPreview, step: StepId): { label: string; to: string }[] {
  return p.needs.flatMap((n) => { const b = boxOf(n); return b && stepOfBox(b[1], s) === step ? [{ label: n, to: b[1] }] : []; })
    .filter((x, i, all) => all.findIndex((y) => y.to === x.to) === i);
}
/** The part of the paper a step fills: where the paper stands while the step is open. */
const partOf = (step: StepId, figures: boolean) => (({ project: PARTS.cover, kind: PARTS.cover, who: PARTS.cover, scheme: PARTS.cost, pmegp: PARTS.cost, pmfme: PARTS.cost, cost: PARTS.cost,
  loan: figures ? PARTS.repayment : PARTS.cost, security: PARTS.cost, wc: PARTS.cost, sales: PARTS.basis, costs: PARTS.basis, check: PARTS.glance }) as Record<StepId, string>)[step];
/** The one filled button of a step: the way on. */
const NEXT = FILLED.replace('sm:min-h-0', '');
/** A group of questions in a step: named only where the step holds more than one. */
function Group({ id, title, children }: { id: string; title?: string; children: ComponentChildren }) {
  return <section id={id} aria-labelledby={title ? `${id}-h` : undefined} class={title ? 'mt-10' : 'mt-2'}>
    {title && <h3 id={`${id}-h`} class="text-sub font-medium text-ink">{title}</h3>}
    {children}
  </section>;
}

/** The way picked on this device as it was kept before MODE3 (`way:report` now, worked/ProFields.tsx): read once, then dropped. */
const OLD_MODE_KEY = 'report-mode';
/** The page's blank: the answers are kept one way (`canon`), whichever boxes show. */
const BLANK: ReportState = { ...EMPTY, mode: 'simple' };

/** What the worked example takes over on the page, kept on load and put back on Clear (EXAMPLE1). */
type ExampleView = { step: StepId; used: PlanChange[]; fixNote?: { on: PlanChange[]; text: string } };

/** `children`: the page head (ToolHead, from the page), shown over the builder. */
export function ReportCalculator({ children }: { children?: ComponentChildren }) {
  // Opens empty (EMPTY1); the borrower's own case, kept on the device. The worked example (EXAMPLE1) is a case of its own,
  // loaded on a tap: the page reads and changes it while it is loaded, and the borrower's case and draft wait untouched.
  const [own, setOwn] = useState<ReportState>(BLANK);
  // One form, two views (MODE3; Rahul, ledger UX-24): the pill only chooses which boxes show. Simple shows the questions
  // that cannot be assumed; Professional shows every box, the rest filled with what is assumed. The answers are kept one
  // way (`canon`) and hold only what was typed, so the figures are the same both ways and a switch loses nothing.
  const [pro, setProWay] = useProWay('report');
  useEffect(() => { try { if (localStorage.getItem(OLD_MODE_KEY) === 'expert') setProWay(true); localStorage.removeItem(OLD_MODE_KEY); } catch { /* the way is a convenience */ } }, []);
  // The view the example takes over, set below; kept on load and put back on Clear.
  const view0 = useRef<() => ExampleView>(() => ({} as ExampleView)), back0 = useRef<(v: ExampleView) => void>(() => {}), enter0 = useRef<() => void>(() => {}), home0 = useRef<() => void>(() => {});
  const ex = useExample<ReportState, ExampleView>(own, setOwn, { make: (id) => { const g = carriedId(id); return canon(g ? carriedCase(g, location.search, new Date()) : entryOf(REPORT_EXAMPLES, id).make(new Date())); }, snap: () => view0.current(), restore: (v) => back0.current(v), enter: () => enter0.current(),
    blank: (x) => JSON.stringify(x) === JSON.stringify(BLANK), home: () => home0.current() });
  const s = ex.s, setS = ex.set;
  // SEO3: a business page's link opens its model (`?example=<id>`), once, as the library's own link would; the reader's
  // own case is kept and comes back on Clear.
  useEffect(() => { const id = new URLSearchParams(location.search).get('example'); if (id && (REPORT_EXAMPLES.some((e) => e.case.id === id) || carriedId(id))) ex.load(id); }, []);
  const update: Update = (f) => setS(f);
  const p = useMemo(() => preview(s), [s]);
  // TAX1: the first year of sales, before which a loss carried in arose (the losses box under Expert).
  const salesFy = useMemo(() => (s.salesBy === 'expansion' ? salesFyOf(inputOf(s)) : undefined), [s]);

  const period = useMemo(() => periodLine(s), [s]), tenure = useMemo(() => tenureLine(s), [s]), parts = useMemo(() => periodParts(s), [s]), misfits = useMemo(() => reportMisfitsOf(s), [s]);
  // Only the borrower's own case is kept: nothing done in the example is written to the draft. A draft kept the old
  // Professional way is carried over as it is read (`canon`).
  // Kept answers wait on the Carry on card (MODE2): the form opens blank until the reader picks them up.
  const held = useHeld(), keptReport = held.value<ReportState>('report');
  useKept('report', own, setOwn, BLANK, (x) => canon(withoutPencil(x)), held);
  // For a client (SUBS2): the name, trade, place and who runs it, from the card, over the borrower's own case.
  const cf = useClientFor<ReportState>('report', own, setOwn, () => import('../clients/map-report').then((m) => m.toReport), () => BLANK, undefined, held);
  // Opens the step a box is in before the focus goes to it (set once the steps are drawn, below).
  const into = useRef<(el: Element) => void>(() => {});
  // A box only Professional shows: Professional on, then the box, once it is drawn.
  const toPro = (id: string) => (e: Event) => {
    e.preventDefault();
    if (!pro) setProWay(true);
    let n = 0;
    const look = () => { const el = document.getElementById(id); if (el) { into.current(el); goTo(id)(e); } else if (++n < 30) requestAnimationFrame(look); };
    requestAnimationFrame(look);
  };
  // "Use this plan" (MV3): the fields it wrote, each marked with what it was, until undone or kept.
  const [used, setUsed0] = useState<PlanChange[]>([]);
  // What a way used at the check changed (MEND1): marked "changed at the check" in the data review until undone or the
  // form starts afresh; the figure it was is the first one, however many ways were used on it since.
  // Kept across a reload with the borrower's own case (MEND1d); the example's are its own, gone as it opens or closes.
  const [keptAt, setKeptAt] = useKeptMarks<PlanChange[]>('report', [], held), [exAt, setExAt] = useState<PlanChange[]>([]);
  useEffect(() => setExAt([]), [ex.on, ex.id]);
  const atCheck = ex.on ? exAt : keptAt, setAtCheck = ex.on ? setExAt : setKeptAt;
  const setUsed = (u: PlanChange[]) => { setUsed0(u); setAtCheck((a) => [...a, ...u.filter((c) => c.key !== 'pending' && !a.some((x) => x.field === c.field))]); };
  const use = (l: Levers) => { const a = applyPlan(s, l); setS(a.s); setUsed(a.changes); focusNext('#report-h'); };
  // Make it work's Use this (OR11d): one way's figures, with the same undo.
  const useWay = (w: WorkCard) => { const a = applyWay(s, w); setS(a.s); setUsed(a.changes); focusNext('#report-h'); };
  // A way to repay that makes it work, from the same list (CHECK1), under the same undo.
  const useRepay = (r: { value: Repayment; label: string }) => { const a = applyRepay(s, r.value, r.label); setS(a.s); setUsed(a.changes); focusNext('#report-h'); };
  // Fix it for me's Use this plan (FIX1): a whole plan's figures under the same undo, the banner saying the checks before and now.
  const [fixNote, setFixNote] = useState<{ on: PlanChange[]; text: string }>();
  const useFix = (c: FixCard) => { const a = applySolution(s, c); setS(a.s); setUsed(a.changes); setFixNote({ on: a.changes, text: c.counts }); focusNext('#report-h'); };
  // What the business can carry (CAP1): the whole report run a few dozen times, so worked once the figures rest, shown only
  // on the figures it was worked on; a closer's Use this goes under the same undo.
  const cbase = useMemo(() => JSON.stringify({ ...s, doc: undefined, words: undefined, story: undefined, read: undefined, scenarios: undefined }), [s]);
  const [carried, setCarried] = useState<{ on: string; v: CarryView | undefined }>();
  const live = !!p.view && !p.blocked;
  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => setCarried({ on: cbase, v: carryView(s) }), 200);
    return () => clearTimeout(t);
  }, [cbase, live]);
  const cv = live && carried?.on === cbase ? carried.v : undefined;
  // Its question answered: the line that said it was open gives way to what the answer wrote, under the same undo.
  const answer = (t: string) => { const a = answerPending(s, t); setS(a.s); setUsed0((u) => [...u.filter((c) => c.key !== 'pending'), ...a.changes]); };
  // No "These are right" (UX-43.11: "what is right?"): the files stand once the figures do; each figure is changed in place.
  const ok = !!p.view && !p.blocked;
  const undo = () => { setS((x) => undoPlan(x, used)); setUsed0([]); setAtCheck((a) => a.filter((c) => !used.some((u) => u.field === c.field && u.was === c.was))); };
  // Reset, with an Undo until the next figure is typed (review finding 5), as on every tool (UXR5b, S16).
  // A cleared form starts at its first head (ledger UX-24.1), and its Undo brings back the head the reader was on.
  const clearedAt = useRef<StepId>();
  const c0 = useStart('rep', own, setOwn, () => BLANK, () => { setUsed0([]); setAtCheck([]); clearedAt.current = step; flip('project'); }, { ex });
  const c = { ...c0, undo: () => { c0.undo(); if (clearedAt.current) flip(clearedAt.current); clearedAt.current = undefined; } };
  // The security cover's row links to the collateral field (review finding 4); property is chosen first.
  const toCollateral = (e: Event) => { e.preventDefault(); if (!withProperty(s)) update((x) => ({ ...x, security: 'property' })); afterDraw(() => reach('fld-collateral', (el) => { into.current(el); focusBox(el); })); };
  // A missing figure's link: to its box, in Expert when only it shows the box.
  const toBox = (need: string) => (e: Event) => {
    const b = boxOf(need);
    if (!b) return;
    return document.getElementById(b[1]) ? goTo(b[1])(e) : toPro(b[1])(e);
  };
  // The nearest plan's buttons: to the figure's box, in Expert when only it shows the box.
  const toField = (id: string) => (e: Event) => (id === 'fld-collateral' ? toCollateral(e) : document.getElementById(id) ? goTo(id)(e) : toPro(id)(e));
  const mark = (id: string, hint?: string) => { const c = used.find((u) => u.field === id); return c ? `Changed by the plan; it was ${c.was || 'empty'}.${hint ? ` ${hint}` : ''}` : hint; };
  // In the worked example, under each figure it filled: where it comes from in the borrower's papers (EXAMPLE1).
  const hinted = (id: string, el: ComponentChildren) => (ex.on && exampleOf(ex.id).hints[id] ? <div>{el}<ExampleHint id={id} /></div> : el);
  // Each setter builds on the latest state (x), never on the one this render saw.
  // REVIEW1 (D-UX-438): a hard limit the figures typed break is said under its box as it is typed, and flagged on its line in the review.
  const lims = limitsByBox(s);
  // RANGE1: a figure past a usual band asks once, under its box, never marking it wrong; a Yes keeps it.
  const bands = bandsByBox(s), ask = (id: string) => { const b = bands.get(id); return b && !b.confirmed ? <AskBand b={b} onYes={() => update((x) => confirmBand(x, b))} /> : undefined; };
  // PR-05: a line or two in plain words under each question, always in Simple, by its own switch in Expert.
  const explain = explainOn(s, pro);
  const amount = (id: string, label: ComponentChildren, value: string, set: (x: ReportState, t: string) => ReportState, hint?: string, more: Partial<TextProps> = {}) => {
    const at = p.needs.find((n) => SAID_AT.some((w) => n.startsWith(w)) && boxOf(n)?.[1] === id), lim = lims.get(id);
    return hinted(id, <TextField id={id} label={label} unit="₹" hint={mark(id, hint ?? boxSays(id, explain))} inputMode="decimal" value={value} tidy={tidyAmount}
      invalid={bad(value, amountOf) || !!at || !!lim} said={notUnderstood(value, amountOf, misread.amount(figOf(id), '10,00,000 or 10 L')) ?? lim ?? (at && `${at}.`)} onCommit={(t) => update((x) => set(x, t))} {...more} />);
  };
  // A figure with its unit in the box and no example there (UX9, review finding 6); one the page assumes says so in the box.
  const percent = (id: string, label: ComponentChildren, value: string, set: (x: ReportState, t: string) => ReportState, unit?: string, assumed?: string, hint?: string, more: Partial<TextProps> = {}) => hinted(id,
    <TextField id={id} label={label} unit={unit} byDefault={assumed || undefined} hint={mark(id, hint ?? boxSays(id, explain))} inputMode="decimal" value={value}
      invalid={bad(value, plainOf) || lims.has(id)} said={notUnderstood(value, plainOf, numberLine(id, unit)) ?? lims.get(id)} ask={id === 'fld-variablePct' ? undefined : ask(id)} onCommit={(t) => update((x) => set(x, t))} {...more} />);
  // A Professional box (ledger UX-24.4): filled with what is assumed, in the marigold accent, until the reader types over it;
  // one with nothing assumed for it (optional) carries the accent alone.
  const PRO: Partial<TextProps> = { pro: true }, PRO0: Partial<TextProps> = { pro: true, byDefault: '0', keepBlank: true };
  const tick = (id: string, label: string, on: boolean, set: (x: ReportState, v: boolean) => ReportState, hint?: string) =>
    <label class="mt-4 flex items-start gap-2 text-ink">
      <input id={id} type="checkbox" class="mt-1" checked={on} onChange={(e) => { const v = (e.currentTarget as HTMLInputElement).checked; update((x) => set(x, v)); }} />
      <span>{label}{hint && <span class={`block text-sm ${MUTED}`}>{hint}</span>}</span>
    </label>;
  // FLOW1: the page offers only what the case's early choices leave (`choices.ts`); the boxes still edit the saved answers.
  const fs = fitted(s), out = ruledOut(s);
  // The schemes this case may take: PMEGP not for an expansion, PMFME only for a unit that makes goods (ODOP1).
  const schemes = SCHEME_CHOICES.filter((o) => !o.value || o.value === 'mudra' || o.value === 'other' || !out.has(`scheme:${o.value}`));
  const g = guaranteeOf(fs);
  const hv = headsSum(s, 'variable'), hf = headsSum(s, 'fixed'), by = wcByOf(s), askedCost = simpleCostOf(s), worked = workedLine(s), beside = besideLine(s), wbars = workedBars(s), wcSum = wcAskView(s), composite = isComposite(inputOf(s)),
    share = loanShareView(s), ownSum = contributionView(s, p.view && !p.blocked ? p.view : undefined),
    barsSaid = wbars && (worked ?? `${wbars.unit} ${wbars.rows.map((b) => `${b.label}: ${b.text}`).join("; ")}.`);
  const sum = (testid: string, text: string) => <p data-testid={testid} class="mt-2 self-end text-ink @md:col-span-1">{text}</p>;
  const hybridBack = p.hybrid && <p data-testid="rep-hybrid" aria-live="polite" class="mt-2 text-sm text-ink">{p.hybrid}</p>;
  // The guarantee fee Professional may type: with security, or with the loan under Mudra (no security step there).
  const feeBox = <div class="mt-4 grid gap-4 @md:grid-cols-2">
    {percent('fld-feeRate', 'The guarantee fee, if the lender quotes another rate (% a year)', s.feeRate, (x, feeRate) => ({ ...x, feeRate }), '%', undefined,
      g === 'cgfmu' ? `Left empty, CGFMU's ${CGFMU.ratePct}% a year.` : 'Left empty, CGTMSE’s rate for the loans in all, less the concessions ticked.', PRO)}
  </div>;
  const collateralBox = () => amount('fld-collateral', 'Property: its market value', s.collateral, (x, collateral) => ({ ...x, collateral }), `Property offered beside the project’s assets. ${COLLATERAL_HINT}`);
  // The builder (BUILD1, D-UX-340; FLOW3): one question a step, every step in the page from load so its answers and its
  // boxes stay (rule 17's count is of them all); only the step in hand shows. The case so far stands on the right.
  const root = useRef<HTMLDivElement>(null), peek = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<StepId>('project');
  const pop = useStepPop(NAMES);
  // The worked example opens on the check, its answer and its paper at once; Clear puts the step and the rest back.
  view0.current = () => ({ step, used, fixNote });
  enter0.current = () => { flip('check', false); setUsed0([]); setFixNote(undefined); };
  // Start again (UX-8.4): the first head, nothing of the example left.
  home0.current = () => { enter0.current(); flip('project', false); };
  back0.current = (v) => { flip(v.step, false); setUsed0(v.used); setFixNote(v.fixNote); };
  // Shown at once, in the page itself, so a link's own jump and focus land on a box that is there; the state follows.
  const flip = (id: StepId, keep = true) => {
    root.current?.querySelectorAll<HTMLElement>('[data-step]').forEach((el) => { el.hidden = el.dataset.step !== id; });
    setStep(id); setWarned(undefined); setFar((n) => Math.max(n, STEP_IDS.indexOf(id)));
    if (keep && !ex.on) saveStep(id);
  };
  // KIT1 (UX-20.7): from the check, a box in another step opens that step in the one sheet over it; the reader stays.
  into.current = (el) => { const at = el.closest<HTMLElement>('[data-step]'); if (!at?.hidden) return; if (step === 'check') pop.open(at.dataset.step!, el.id || undefined); else flip(at.dataset.step as StepId); };
  // The rail, Back and Continue: the step's top comes into view under the site's bar, its question takes the focus.
  const go = (id: StepId) => { flip(id); afterDraw(() => headInView(root.current, id, id === 'check')); };
  // Continue (FLOW3; walk-and-space, repeat 2): it names the step's empty boxes first, one tap to each; a second press carries on.
  const [push, setPush] = useState(0), [warned, setWarned] = useState<StepId>();
  // How far the reader has come: a step passed with nothing left is ticked, though a choice kept as it stood reads back nothing.
  const [far, setFar] = useState(0);
  // A link to a box in another step opens that step first (the needs, a dash, Change, the check's lines).
  const linked = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    const to = a && document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (to) into.current(to);
  };

  // The step last open comes back with the answers saved on this device, as they are picked up (Carry on, MODE2).
  const backToStep = () => { const t = savedStep(); if (t) flip(t, false); };
  // A buyer back from paying lands at the downloads, the kept answers restored (UX-79.1a); the payment's note on any
  // other step has one button to the same place.
  const toFiles = () => { flip('check'); void toDownloads(); };
  usePayReturn('rep', held.on && !ex.on, held.go, () => flip('check'));
  // The paper: the document the PDF is written from (document.ts), a draft until the figures are checked.
  const [today, setToday] = useState('');
  // The sheet over the page holds the companion (a phone's "See the report") or the paper itself ("Open the full report").
  const [view, setView] = useState<'companion' | 'paper'>('companion');
  const [paid, setOpen] = useState(false);
  // The worked example's paper shows whole, marked as the example on every page (EXAMPLE1): it is not the borrower's.
  const open = paid || ex.on;
  // The pages open on `?paper=open` or once this borrower's report is paid (PAY1), and as soon as the payment lands.
  const file = fileName(s, p, 'pdf');
  useEffect(() => { const f = () => setOpen(paperOpen(file)); f(); addEventListener('paid', f); return () => removeEventListener('paid', f); }, [file]);
  useEffect(() => { setToday(isoDate(new Date())); }, []);
  const figures = !!p.view && !p.blocked;
  const paper = useMemo(() => { const d = paperDoc(s, p, today), m = ok || d.mark ? d : { ...d, mark: 'Draft' }; return ex.on ? markExample(m) : m; }, [s, p, today, ok, ex.on]);
  // The paper stands at the part the step fills.
  const stand = (smooth: boolean) => {
    const box = peek.current?.querySelector<HTMLElement>('[data-paper-scroll]'), el = document.getElementById(sheetId(partOf(step, figures)));
    if (box && el) box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 12, behavior: smooth && !still() ? 'smooth' : 'auto' });
  };
  useEffect(() => { stand(true); }, [step, view, figures]);
  const see = () => { setView('companion'); peek.current?.showModal(); };
  const openPaper = () => { setView('paper'); if (!peek.current?.open) peek.current?.showModal(); requestAnimationFrame(() => stand(false)); };
  // A page of the stack opened to read (STACK1): the paper at that part.
  const readAt = (part: string) => { setView('paper'); if (!peek.current?.open) peek.current?.showModal();
    requestAnimationFrame(() => { const box = peek.current?.querySelector<HTMLElement>('[data-paper-scroll]'), el = document.getElementById(sheetId(part));
      if (box && el) box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 12 }); }); };
  // The download's own pages at the type chosen, wherever the check says one (UX-93): never this paper's, which is shorter.
  const counted = useDownloadPages(s, p, today, figures, ex.on, step === 'check' ? 150 : 800), rest = restOf(counted), front = paper.parts.find((x) => x.section)?.section;
  const pages: [string, number][] = counted && front ? [[front, counted.sections[0][1]]] : [];
  // The companion: what the report reads, its outline and its pages small, behind "See the report" at every width (FLOW3:
  // the case so far holds the right; the answer comes at the end). A section of its outline opens its step.
  const toStep = (id: StepId) => { if (peek.current?.open) peek.current.close(); go(id); };
  // The answer heads the report's own page at every width (FLOW3, D-UX-433: the answer at the end, as on the DSCR).
  const answerEl = <Answer s={s} p={p} cv={cv} update={update} used={used} counts={fixNote?.on === used ? fixNote.text : undefined} undo={undo}
    keep={() => setUsed0([])} answer={answer} toBox={toBox} ok={ok} beside={false} pro={pro} />;
  const companion = <Companion s={s} p={p} cv={cv} left={leftOf(s, p)} ok={ok} step={step} go={toStep} paper={paper} counted={counted} open={open} onOpen={openPaper} sheet />;
  // Locked (Rahul's review of NEW2; open only with ?paper=open until PAY1), the paper shows its first page, the rest blank.
  const sheets = <div data-testid="rep-paper"><Paper doc={paper} label="Your project report so far" preview rest={rest} /></div>;
  // The steps this case is asked (steps.ts): PMEGP's only under PMEGP, none for security under Mudra.
  const steps = stepsOf(s), left = leftOf(s, p), at = Math.max(0, steps.findIndex((x) => x.id === step));
  // One step a page in both ways: Professional differs in what it shows and assumes, never in the walk (D-UX-435).
  const back = steps[at - 1], next = steps[at + 1];
  const pageEmpty = () => emptyOf(s, p, step);
  const asks = useMemo(() => officerNotes(s), [s]);
  // The answers the figures wait on, as the panel beside counts them ("The figures show once 13 more answers are in").
  const total = p.needs.length;
  // What is left in all, as the rail counts it: the figures' answers, the first page's facts and the write-up's.
  const leftAll = leftCount(s, p);
  const rows = answerRows(s);
  // What we assumed, each with the box that changes it (Professional turned on first where only it shows the box).
  const assumedRows = assumptionsOf(s).map((a) => { const to = ASSUMED_BOX[a.id]; return { ...a, to, go: to && !pro && proOnly(s, to) ? toPro(to) : undefined }; });
  const toRow = (id: string) => { if (!document.getElementById(id)) return toPro(id)(new Event("click"));
    reach(id, (el) => { into.current(el); afterDraw(() => { el.scrollIntoView({ block: "center" }); focusBox(el, { preventScroll: true }); }); }); };
  // PR-18: what a figure is measured in, on a line of its own under its name.
  const two = (name: string, by: string) => <>{name}<span class="block text-sm font-normal text-ink-muted"> {by}</span></>;
  // A step: its question as the heading, one line of why, what Professional adds, then the boxes (the STEP1 demo).
  const stepOf = (id: StepId, body: ComponentChildren) => {
    if (!steps.some((x) => x.id === id)) return null;
    const st = steps.find((x) => x.id === id)!;
    return pop.place(id, <section data-step={id} hidden={id !== step && pop.at !== id} aria-labelledby={`step-${id}-h`} class="@container">
      <h2 id={`step-${id}-h`} tabIndex={-1} class={pop.at === id ? 'sr-only' : STEP_HEAD}>{st.q}</h2>
      {st.why && pop.at !== id && <p data-testid={`rep-says-${id}`} class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{stepSays(id, s, explain) ?? st.why}</p>}
      {(id === 'who' || id === 'cost' || id === 'loan' || id === 'security' || id === 'sales' || id === 'costs') && more(id)}
      {pro && pop.at !== id && stepSays(id, s, true) && <label class="mt-3 inline-flex min-h-6 cursor-pointer items-center gap-2 text-sm text-ink-muted"><input id={`rep-explain-${id}`} type="checkbox" class="size-4 accent-ink" checked={!!s.explain}
        onChange={(e) => { const explain = (e.currentTarget as HTMLInputElement).checked; update((x) => ({ ...x, explain })); }} />Show explanations</label>}
      {body}
      {pop.at !== id && <OfficerAsks list={asks[id]} />}
    </section>);
  };
  const empties = warned === step ? pageEmpty() : [];
  useEffect(() => {
    if (!push || step === 'check') return;
    const bad = !!root.current?.querySelector(`[data-step="${step}"] [aria-invalid="true"]`);
    if ((pageEmpty().length || bad) && warned !== step) { setWarned(step); return; }
    setWarned(undefined);
    if (next) go(next.id);
  }, [push]);
  // PR-03, Smart Enter (`enter.ts`): the box is kept first, then what is empty is read off the page as it now stands.
  const [needed, setNeeded] = useState<string>(), empties0 = useRef(pageEmpty), walked = useRef(false);
  empties0.current = pageEmpty;
  const onEnter = (e: KeyboardEvent) => {
    const el = enterBox(e);
    if (!el) return;
    e.preventDefault();
    if (e.repeat) return;
    if (el.type === 'radio' && !el.checked) el.click();
    afterDraw(() => {
      const page = el.closest<HTMLElement>('[data-step]'), left = empties0.current().map((x) => x.to), to = page && enterTo(el, page, left);
      if (!to) return;
      setNeeded('hold' in to ? to.hold : undefined);
      if ('to' in to) { to.to.focus(); to.to.scrollIntoView({ block: 'nearest' }); } else if ('next' in to) { walked.current = !left.length; setPush((n) => n + 1); }
    });
  };
  // Come by Enter, the next step's first question left open takes the focus, so the keyboard walks on.
  useEffect(() => {
    setNeeded(undefined);
    if (!walked.current) return;
    walked.current = false;
    afterDraw(() => root.current?.querySelector<HTMLElement>(`[data-step="${step}"]`) && firstOpen(root.current.querySelector<HTMLElement>(`[data-step="${step}"]`) as HTMLElement)?.focus({ preventScroll: true }));
  }, [step]);
  const toEmpty = (to: string) => { const el = document.getElementById(to)?.matches('input, select, textarea, button') ? document.getElementById(to) : document.querySelector<HTMLElement>(`#${CSS.escape(to)} input, #${CSS.escape(to)} button, #${CSS.escape(to)} textarea`);
    if (el) { el.scrollIntoView({ block: 'center' }); focusBox(el as HTMLElement); } };
  // Where the reader stands, for the flow's rules (`worked/Flow.tsx`, FLOW2).
  const flow: Flow = { tool: 'report', at: step === 'check' ? 'answer' : 'form', way: pro ? 'pro' : 'simple', left: total };
  // The pill (MODE3, ledger UX-24.5 to .7): it shows or hides the Professional boxes and does nothing else. No answer is
  // rewritten, the head in hand stays, and what the reader was looking at keeps its place on the screen.
  const toWay = (m: Mode) => keepPlace(root.current, () => setProWay(m === 'expert'));
  // What Professional adds under each head, counted for its one line (extras.ts).
  const extras = extrasOf(s), turnWay = () => toWay(pro ? 'simple' : 'expert');
  const more = (id: ExtraHead) => <MoreLine pre={`rep-${id}`} more={moreOf(extras, id)} pro={pro} onTurn={turnWay} />;

  const inlineFor = (box: string): ((done: () => void) => ComponentChildren) | undefined => {
    if (box.startsWith('fld-borrower-')) return (done) => <InlineChoice label="Type of borrower" value={s.borrower} options={BORROWER_CHOICES} onPick={(borrower) => update((x) => ({ ...x, borrower }))} done={done} />;
    if (box.startsWith('fld-purpose-')) return (done) => <InlineChoice label="Purpose of the report" value={s.purpose} options={PURPOSE_CHOICES} onPick={(pu) => update((x) => withPurpose(x, pu as typeof PURPOSE_CHOICES[number]['value']))} done={done} />;
    if (box.startsWith('fld-kind-')) return (done) => <InlineChoice label="Type of business" value={s.kind} options={KIND_CHOICES} onPick={(kind) => update((x) => ({ ...x, kind: kind as typeof KIND_CHOICES[number]['value'] }))} done={done} />;
    if (box.startsWith('fld-scheme-')) return (done) => <InlineChoice label="Scheme" value={fs.scheme} options={schemes} onPick={(scheme) => update((x) => ({ ...x, scheme: scheme as Scheme }))} done={done} />;
    if (box.startsWith('fld-category-')) return (done) => <InlineChoice label="Category" value={s.category} options={CATEGORY_CHOICES} onPick={(category) => update((x) => ({ ...x, category: category as typeof CATEGORY_CHOICES[number]['value'] }))} done={done} />;
    if (box.startsWith('fld-area-')) return (done) => <InlineChoice label="Area" value={s.area} options={AREA_CHOICES} onPick={(area) => update((x) => ({ ...x, area: area as typeof AREA_CHOICES[number]['value'] }))} done={done} />;
    if (box.startsWith('fld-activity-')) return (done) => <InlineChoice label="Activity" value={activityOf(s)} options={ACTIVITY_CHOICES} onPick={(activity) => update((x) => ({ ...x, activity: activity as typeof ACTIVITY_CHOICES[number]['value'] }))} done={done} />;
    const costMatch = /^fld-cost-(.+)$/.exec(box);
    if (costMatch) {
      const h = HEADS.find((x) => x.id === costMatch[1]);
      if (h) return (done) => <InlineText box={box} label={costLabel(s, h)} unit="₹" inputMode="decimal" value={s.cost[h.id]} onCommit={(t) => update((x) => ({ ...x, cost: { ...x.cost, [h.id]: t } }))} done={done} />;
    }
    if (box === 'fld-tl-amount') return (done) => <InlineText box={box} label="Term loan" unit="₹" inputMode="decimal" value={s.loan.amount} onCommit={(amount) => update((x) => ({ ...x, loan: { ...x.loan, amount } }))} done={done} />;
    if (box === 'fld-tl-rate') return (done) => <InlineText box={box} label="Interest rate (% a year)" unit="%" inputMode="decimal" value={s.loan.ratePct} placeholder={rateText(s)} onCommit={(ratePct) => update((x) => ({ ...x, loan: { ...x.loan, ratePct } }))} done={done} />;
    if (box === 'fld-tenure') return (done) => <InlineText box={box} label="Total loan tenure (including moratorium)" unit="months" inputMode="numeric" value={tenureText(s)} onCommit={(tenure) => update((x) => withTenure(x, tenure))} done={done} />;
    if (box === 'fld-tl-moratorium') return (done) => <InlineText box={box} label="Moratorium before first instalment" unit="months" inputMode="decimal" value={s.loan.moratoriumMonths} placeholder={holidayAssumed(s)} onCommit={(moratoriumMonths) => update((x) => ({ ...x, loan: { ...x.loan, moratoriumMonths } }))} done={done} />;
    if (box === 'fld-tl-disbursed') return (done) => <InlineText label="First disbursement" value={s.loan.disbursed} placeholder={ASSUMED_IN.drawn()} onCommit={(disbursed) => update((x) => ({ ...x, loan: { ...x.loan, disbursed } }))} done={done} />;
    if (box === 'fld-tl-repayment' || box.startsWith('fld-tl-repayment-')) return (done) => <InlineChoice label="Repayment method" value={s.loan.repayment ?? ASSUMED_IN.repayment} options={REPAYMENT_CHOICES} onPick={(rep) => update((x) => ({ ...x, loan: { ...x.loan, repayment: rep === ASSUMED_IN.repayment ? undefined : (rep as Repayment) } }))} done={done} />;
    if (box === 'fld-tl-holiday-interest') return (done) => <InlineChoice label="Interest during the moratorium" value={s.loan.holidayInterest ?? ASSUMED_IN.holidayInterest} options={HOLIDAY_INTEREST_CHOICES} onPick={(hi) => update((x) => ({ ...x, loan: { ...x.loan, holidayInterest: hi === ASSUMED_IN.holidayInterest ? undefined : (hi as typeof HOLIDAY_INTEREST_CHOICES[number]['value']) } }))} done={done} />;
    if (box === 'fld-subsidy') return (done) => <InlineText label="Capital subsidy" unit="₹" inputMode="decimal" value={s.subsidy} onCommit={(subsidy) => update((x) => ({ ...x, subsidy }))} done={done} />;
    if (box === 'fld-unsecured') return (done) => <InlineText label="Unsecured loans" unit="₹" inputMode="decimal" value={s.unsecured} onCommit={(unsecured) => update((x) => ({ ...x, unsecured }))} done={done} />;
    if (box === 'fld-cashAtStart') return (done) => <InlineText label="Additional cash buffer kept in business" unit="₹" inputMode="decimal" value={s.cashAtStart ?? ''} onCommit={(cashAtStart) => update((x) => ({ ...x, cashAtStart }))} done={done} />;
    if (box === 'fld-collateral') return (done) => <InlineText label="Market value of collateral" unit="₹" inputMode="decimal" value={s.collateral} onCommit={(collateral) => update((x) => ({ ...x, collateral }))} done={done} />;
    if (box === 'fld-feeRate') return (done) => <InlineText label="Guarantee fee (% a year)" unit="%" inputMode="decimal" value={s.feeRate} onCommit={(feeRate) => update((x) => ({ ...x, feeRate }))} done={done} />;
    if (box.startsWith('fld-wcBy-')) return (done) => <InlineChoice label="Working capital" value={by} options={WC_CHOICES} onPick={(wcBy) => update((x) => ({ ...x, wcBy: wcBy as WcBy }))} done={done} />;
    if (box === 'fld-wcLimit') return (done) => <InlineText label="Working-capital limit" unit="₹" inputMode="decimal" value={s.wcLimit} onCommit={(wcLimit) => update((x) => ({ ...x, wcLimit }))} done={done} />;
    if (box === 'fld-wcRate') return (done) => <InlineText box={box} label="Interest rate on the limit (% a year)" unit="%" inputMode="decimal" value={s.wcRate} placeholder={rateText(s) || undefined} onCommit={(wcRate) => update((x) => ({ ...x, wcRate }))} done={done} />;
    const dayMatch = /^fld-days-(stock|debtors|creditors)$/.exec(box);
    if (dayMatch) {
      const k = dayMatch[1] as 'stock' | 'debtors' | 'creditors';
      return (done) => <InlineText label={`Days of ${k}`} unit="days" inputMode="decimal" value={s.days[k]} placeholder={EMPTY.days[k]} onCommit={(t) => update((x) => ({ ...x, days: { ...x.days, [k]: t } }))} done={done} />;
    }
    if (box === 'fld-sales') return (done) => <InlineText label="Sales in a full first year" unit="₹" inputMode="decimal" value={s.sales} onCommit={(sales) => update((x) => ({ ...x, sales }))} done={done} />;
    if (box === 'fld-salesGrowth') return (done) => <InlineText box={box} label="Sales growth a year (%)" unit="%" inputMode="decimal" value={s.salesGrowth} onCommit={(salesGrowth) => update((x) => ({ ...x, salesGrowth }))} done={done} />;
    const prodMatch = /^fld-product-(\d+)-(units|price)$/.exec(box);
    if (prodMatch) {
      const idx = Number(prodMatch[1]), pr = s.products[idx], u = pr && soldBy(pr.unit);
      if (pr && u) {
        return (done) => (
          <div class="space-y-3">
            <InlineText label={`${pr.name || `${lineWord(s)} ${idx + 1}`}: ${u.many} a month`} inputMode="decimal" value={pr.units}
              onCommit={(t) => update((x) => ({ ...x, products: x.products.map((q, i) => (i === idx ? { ...q, units: t } : q)) }))} done={done} />
            <InlineText label={`${pr.name || `${lineWord(s)} ${idx + 1}`}: price ${u.per}`} unit="₹" inputMode="decimal" value={pr.price}
              onCommit={(t) => update((x) => ({ ...x, products: x.products.map((q, i) => (i === idx ? { ...q, price: t } : q)) }))} done={done} />
          </div>
        );
      }
    }
    if (box === 'fld-sellFrom') return (done) => <InlineText label="Sales start month" value={s.sellFrom ?? ''} onCommit={(sellFrom) => update((x) => ({ ...x, sellFrom }))} done={done} />;
    if (box === 'fld-utilisation') return (done) => <InlineText label="Capacity utilisation by year (%)" unit="%" value={s.utilisation} placeholder={EMPTY.utilisation || undefined} onCommit={(utilisation) => update((x) => ({ ...x, utilisation }))} done={done} />;
    if (box === 'fld-priceGrowth') return (done) => <InlineText label="Price growth a year (%)" unit="%" inputMode="decimal" value={s.priceGrowth} placeholder={EMPTY.priceGrowth} onCommit={(priceGrowth) => update((x) => ({ ...x, priceGrowth }))} done={done} />;
    if (box === 'fld-variablePct') return (done) => <InlineText box={box} label="Variable costs (% of sales)" unit="%" inputMode="decimal" value={s.variablePct} onCommit={(variablePct) => update((x) => ({ ...x, variablePct }))} done={done} />;
    if (box === 'fld-fixedMonth') return (done) => <InlineText label="Fixed costs a month" unit="₹" inputMode="decimal" value={fixedMonthText(s)} onCommit={(t) => update((x) => (t === fixedMonthText(x) ? x : { ...x, fixedMonth: t, fixed: '' }))} done={done} />;
    if (box === 'fld-fixedGrowth') return (done) => <InlineText label="Fixed costs growth a year (%)" unit="%" inputMode="decimal" value={s.fixedGrowth} placeholder={ASSUMED_IN.fixedGrowth || undefined} onCommit={(fixedGrowth) => update((x) => ({ ...x, fixedGrowth }))} done={done} />;
    if (box === 'fld-fixedYears') return (done) => <InlineText label="Fixed costs by year" unit="₹" value={s.fixedYears ?? ''} onCommit={(fixedYears) => update((x) => ({ ...x, fixedYears }))} done={done} />;
    if (box === 'fld-drawings') return (done) => <InlineText label="Drawings a month" unit="₹" inputMode="decimal" value={s.drawings ?? ''} onCommit={(drawings) => update((x) => ({ ...x, drawings }))} done={done} />;
    const repDocMatch = /^fld-rep-(name|activity|address|lender|preparedBy)$/.exec(box);
    if (repDocMatch) {
      const k = repDocMatch[1] as keyof ReportFacts;
      const labels: Record<keyof ReportFacts, string> = { name: 'Business name', activity: 'Business activity', address: 'Address', lender: 'Lender', preparedBy: 'Prepared by' };
      return (done) => <InlineText label={labels[k]} value={s.doc[k]} onCommit={(t) => update((x) => ({ ...x, doc: { ...x.doc, [k]: t } }))} done={done} />;
    }
    return undefined;
  };
  const inlineAssumedFor = (a: { id: string }) => {
    const box = ASSUMED_BOX[a.id];
    return box ? inlineFor(box) : undefined;
  };

  const benchInlineFor = (ratioId: string): ((done: () => void) => ComponentChildren) | undefined => {
    const bf = benchmarkFields('fresh', s.benchmarks).find((x) => x.id === ratioId);
    if (!bf) return undefined;
    return (done) => (
      <InlineText
        label={bf.label ?? ratioId}
        value={bf.value}
        placeholder={bf.byDefault}
        onCommit={(t) => update((u) => ({ ...u, benchmarks: withBenchmark(u.benchmarks, ratioId, t) }))}
        onReset={() => update((u) => ({ ...u, benchmarks: withBenchmark(u.benchmarks, ratioId, '') }))}
        resetLabel="Use default"
        done={done}
      />
    );
  };

  // WS1 (UX-53.4): the sheet ends with the paper's chapters and their pages, one tap from the paper itself (shared, WS2).
  const sheetPaper = figures ? { doc: paper, counted: counted ?? null, what: 'the report', head: "The report's pages", onOpen: openPaper, tid: 'rep-sheet-pages' } : undefined;
  // GLANCE2 (ledger UX-61.2): the verdict written under the line in At a glance, from the same run the bar reads.
  const vd = figures && p.checks?.length ? verdictOf(p) : undefined;
  // PR-22: the year's own shortfall is said first; where every benchmark is met all the same, it is a note and stops nothing.
  const yearLine = p.loses ? undefined : p.operating?.line, yearStops = !!yearLine && (p.operating?.state === 'deficit' || !!p.misses);
  const sheetNote = [cv?.keepReady ?? p.ready, yearStops ? undefined : yearLine].filter(Boolean).join(' ');
  const sheetVerdict: SheetVerdict | undefined = vd && {
    ask: W.asked, word: wordHead(vd.work), tone: vd.work.startsWith('Does not') ? 'bad' : vd.tone === 'good' ? 'good' : 'warn',
    ...(cv?.most ? { most: cv.most } : {}), ...(cv ? { asked: cv.askedSaid } : {}), ...(sheetNote ? { note: sheetNote } : {}),
    // Said once (walk-and-space 6): each cause with what it falls short by; Make it work no longer repeats them.
    stops: [...(p.loses ? [p.loses] : []), ...(yearStops ? [yearLine as string] : []), ...heldOf(p.checks ?? []).map((h) => {
      const by = h.rows.filter((c) => c.short).map((c) => `${h.head.toLowerCase().includes(c.label.toLowerCase()) ? '' : `${c.label} `}${(c.short ?? '').charAt(0).toLowerCase()}${(c.short ?? '').slice(1).replace(/\.$/, '')}`);
      return `${h.head}: ${by.length ? `${by.join('; ')}.` : `${h.text.charAt(0).toLowerCase()}${h.text.slice(1)}`}`;
    })],
    testid: 'rep-glance-verdict',
  };
  const builtSheet = buildReportSheet({ ...(p.operating ? { alert: p.operating.line, alertBad: p.operating.state === 'deficit', ...(p.operating.brief ? { alertBrief: p.operating.brief } : {}) } : {}),
    s, p, pro, steps, at, left, total: leftAll, end: step === 'check', rows, toRow, onGo: (i) => go(steps[i].id), limits: lims, bands,
    inlineFor,
    inlineAssumedFor,
    benchInlineFor,
    preparedText: today ? `Prepared ${dmy(today)}` : undefined,
    done: (id) => left[id] === 0 && (id === 'check' ? ok : (rows[id]?.length ?? 0) > 0 || STEP_IDS.indexOf(id) < far),
    assumed: assumedRows, assumedBoxes: ASSUMED_BOXES, changed: new Map(atCheck.map((c) => [c.field, c.was])),
  });
  const reportSheet = { paper: sheetPaper, ...builtSheet, findings: builtSheet.findings && { ...builtSheet.findings, verdict: sheetVerdict } };

  return <><ExampleScope c={exampleOf(ex.id)} on={ex.on}>{pop.sheet}
  <ModuleShell
    rootRef={root}
    rootProps={{ 'data-builder': '', 'data-at': step, onKeyDown: onEnter }}
    class="builder"
    onClickCapture={linked}
    steps={steps}
    at={at}
    onGo={(i) => go(steps[i].id)}
    barLabel="Steps of the project report"
    barTid={(id) => `rep-bar-${id}`}
    wide={step === 'check'}
    sheet={reportSheet}
    head={<div class="builder-ask"><div class="builder-head">
      <ToolTitle tool="report" />
      {/* The two ways in, at the top of every step as in the other tools (UX-2.1), never after the questions. */}
      <ModeRow actions={<StartRow c={c} example={<ExampleLink lib={LIB} onLoad={ex.load} row />} client={cf} offExample={() => ex.clear()} />}><FlowMark f={flow} /><ModeSwitch ways={MODE_WAYS} at={pro ? 'expert' : 'simple'} extraCount={(() => { const m = moreOf(extras, step as ExtraHead); return m.assumed + m.yours + m.optional; })()} onPick={toWay} /></ModeRow>
      {!ex.on && <><ClientBand f={cf} /><PayReturn pre="rep" onOpen={toFiles} /><Resume held={held} onGo={backToStep} lines={keptReport && [keptReport.loan.amount.trim() ? `A loan of ₹${keptReport.loan.amount}` : undefined]} class="mt-3" /></>}
    </div></div>}
  >
      <RequiredBox.Provider value={needed}><div class="builder-steps">
      <div class="mt-4">
        {stepOf('project', <><Choice name="fld-purpose" legend="Purpose of the report" quiet options={PURPOSE_CHOICES} value={s.purpose}
          onChange={(p) => update((x) => withPurpose(x, p))} />
          <Business s={s} update={update} hinted={hinted} /></>)}
        {stepOf('kind', <Choice name="fld-kind" legend="Type of business" quiet options={KIND_CHOICES} value={s.kind} columns
          onChange={(kind) => update((x) => ({ ...x, kind }))} />)}
        {stepOf('who', <>
          <Choice name="fld-borrower" legend="Type of borrower" quiet options={BORROWER_CHOICES} value={s.borrower} columns
            onChange={(borrower) => update((x) => ({ ...x, borrower }))} />
          <ExampleHint id="fld-borrower" class="mt-1" />
          {/* T13 (LAW1b): a firm’s partners, in Expert only, so the default path keeps its count. */}
          {pro && s.borrower === 'firm' && <PartnersBoxes id="fld-partners" class="mt-6 pro-slot" value={s.partners} onChange={(f) => update((x) => ({ ...x, partners: f(x.partners ?? {}) }))} />}
          {/* DSCR8f: a company's regular rate, in Expert only; the concessional one is taken and said otherwise. */}
          {pro && <CompanyRegime id="fld-company-regime" class="mt-6 pro-slot" company={s.borrower === 'company'} value={s.companyRegime} onChange={(companyRegime) => update((x) => ({ ...x, companyRegime }))} />}
          {/* T6 (LAW1c): dues unpaid at the return's date, in Expert only, so the default path keeps its count. */}
          {pro && !out.has('dues') && <DuesBoxes nil id="fld-dues" class="mt-6 pro-slot" years={duesYearsOf(s)} value={s.dues} onChange={(f) => update((x) => ({ ...x, dues: f(x.dues ?? {}) }))} />}
        </>)}
        {stepOf('scheme', <>
          <Choice name="fld-scheme" legend="Government scheme" quiet options={schemes} value={fs.scheme} columns
            onChange={(scheme) => update((x) => ({ ...x, scheme }))} />
          {fs.scheme === 'other' && <OtherScheme s={s} update={update} />}
          {out.has('scheme:pmegp') && <p data-testid="rep-no-pmegp" class={`mt-2 ${HINT}`}>{W.noPmegp}</p>}
        </>)}
        {stepOf('pmegp', <>
          <p class={`mt-2 ${HINT}`}>The margin money is calculated under the scheme's rules, the guidelines of 2023: {sureLower(PMEGP as Marked)}. {overdueNote(REPORT_REVIEW_BY, todayIso())}</p>
          <Choice name="fld-category" legend="Borrower category" options={CATEGORY_CHOICES} value={s.category}
            onChange={(category) => update((x) => ({ ...x, category }))} />
          <Choice name="fld-area" legend="Location of the unit" options={AREA_CHOICES} value={s.area} columns
            onChange={(area) => update((x) => ({ ...x, area }))} />
          {s.kind !== 'making' && s.kind !== 'service' && <Choice name="fld-activity" legend="Activity" options={ACTIVITY_CHOICES} value={activityOf(s)} columns
            onChange={(activity) => update((x) => ({ ...x, activity }))} />}
          <p class="mt-4 font-medium text-ink">PMEGP finances the project only if all of these apply:</p>
          <ul data-testid="rep-pmegp-conditions" class="mt-2 list-disc space-y-1 pl-5 text-ink">{pmegpConditions(s).map((c) => <li key={c}>{c}</li>)}</ul>
          {tick('fld-pmegp-confirmed', 'All of these apply to my project', !!s.pmegpConfirmed, (x, pmegpConfirmed) => ({ ...x, pmegpConfirmed }))}
        </>)}
        {stepOf('pmfme', <>
          <p data-testid="rep-pmfme-notice" class="mt-2 text-ink">{PMFME.notice}</p>
          <OdopPick state={s.state} district={s.district} odopProduct={s.odopProduct} onPick={(v) => update((x) => ({ ...x, state: v.state, district: v.district, odopProduct: v.odopProduct }))} />
          {tick('fld-odop', s.odopProduct?.trim() ? `My unit makes ${s.odopProduct.trim().toLowerCase()}` : 'My unit makes this product', !!s.odop, (x, odop) => ({ ...x, odop }))}
          <p class="mt-4 font-medium text-ink">PMFME gives its grant only if all of these apply:</p>
          <ul data-testid="rep-pmfme-conditions" class="mt-2 list-disc space-y-1 pl-5 text-ink">{pmfmeConditions().map((c) => <li key={c}>{c}</li>)}</ul>
          {tick('fld-pmfme-confirmed', 'All of these apply to my project', !!s.pmfmeConfirmed, (x, pmfmeConfirmed) => ({ ...x, pmfmeConfirmed }))}
        </>)}
        {stepOf('cost', <><Group id="cost">
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {HEADS.filter((h) => (pro || askedCost.includes(h.id)) && !(h.id === 'machinery' && out.has('machinery'))).map((h) => <Fragment key={h.id}>{amount(`fld-cost-${h.id}`, costLabel(s, h), s.cost[h.id], (x, t) => ({ ...x, cost: { ...x.cost, [h.id]: t } }),
              h.id === 'building' && fs.scheme === 'pmegp' ? PMEGP_SHED : h.id === 'building' && fs.scheme === 'pmfme' ? PMFME_CIVIL : undefined, askedCost.includes(h.id) ? {} : PRO0)}</Fragment>)}
            {pro && !out.has('machinery') && amount('fld-vehicles', 'Commercial vehicles in the machinery cost', s.vehicles ?? '', (x, vehicles) => ({ ...x, vehicles }), 'Shown separately under security, as the bank’s charge is noted on their registration.', s.vehicles?.trim() && amountOf(s.vehicles) !== undefined && vehiclesOf(s) === undefined ? { ...PRO0, invalid: true, said: 'More than the machinery cost above. Type the vehicles’ part of it.' } : PRO0)}
          </div>
          {pro && !out.has('machinery') && <Quotations s={s} update={update} />}
        </Group>
          {/* PR-06: the working capital is part of the cost, so it is asked here and its sum shown here, never in a step of its own. */}
          <Group id="wc" title="Working capital">
          <p class={`mt-1 max-w-prose ${HINT}`}>{composite ? W.wcWhole : W.wcMargin}</p>
          <Choice name="fld-wcBy" legend={composite ? 'Working-capital loan (cash credit)' : 'Working-capital limit (cash credit)'} quiet options={WC_CHOICES} value={by} columns
            onChange={(wcBy) => update((x) => ({ ...x, wcBy }))} />
          <ExampleHint id="fld-wcBy" class="mt-1" />
          {wbars && by === 'worked' && wbars.rows.some((r) => r.key === 'turnover' && r.main) ? <div data-testid="rep-worked" class="mt-3 max-w-md">
            <p class="sr-only">{barsSaid}</p>
            <div aria-hidden="true"><AmountBars short unit={wbars.unit} rows={wbars.rows} /></div>
          </div> : worked && !wcSum && <p data-testid="rep-worked" class="mt-2 text-ink">{worked}</p>}
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {by === 'typed' && amount('fld-wcLimit', 'Working-capital limit applied for', s.wcLimit, (x, wcLimit) => ({ ...x, wcLimit }))}
            {/* UX-72.1: a stock held from the start (a layer farm's first flock), part of the stock every year and so of the gap the limit funds. */}
            {s.standingStock && amount('fld-standing', `Stock kept every year: ${s.standingStock.label}`, s.standingStock.amount, (x, amount) => ({ ...x, standingStock: { label: x.standingStock?.label ?? '', amount } }))}
            {pro && by !== undefined && by !== 'none' && !out.has('wcRate') && percent('fld-wcRate', 'Interest rate on the limit (% a year)', s.wcRate, (x, wcRate) => ({ ...x, wcRate }), '%', undefined, reasonOf('simpleWcRate'),
              { pro: true, byDefault: rateText(s), keepBlank: true })}
          </div>
          {/* BAL1: the three days side by side, never two and one alone under them. */}
          {pro && <div class="mt-4 grid gap-4 @md:grid-cols-3">
            {(['stock', 'debtors', 'creditors'] as const).map((k) => <Fragment key={k}>
              {percent(`fld-days-${k}`, `Days of ${k}`, s.days[k], (x, t) => ({ ...x, days: { ...x.days, [k]: t } }), undefined, EMPTY.days[k], undefined, PRO)}
            </Fragment>)}
          </div>}
          {/* SIM22e: under a limit typed, what the days would support, drawn once; the sentence is read aloud and printed on the paper. */}
          {beside && wbars && <div data-testid="rep-beside" class="mt-4 max-w-md">
            <p class="sr-only">{beside}</p>
            <div aria-hidden="true"><AmountBars short unit={wbars.unit} rows={wbars.rows} />
              <p class="mt-2 text-ink">Yours, as entered: ₹{tidyAmount(s.wcLimit)}.</p></div>
          </div>}
          {p.aboveGap && (() => { const v = aboveGapView(p.aboveGap); return <div data-testid="rep-above-gap-flag" class="mt-4 max-w-md">
            <AmountBars short unit={v.unit} rows={v.rows} />
            <p data-testid="rep-above-gap-line" class="mt-2 text-ink">{v.line}</p>
          </div>; })()}
          <div role="status" aria-live="polite">{wcSum && <Cause c={wcSum} id="rep-wc" plain />}</div>
          </Group>
        </>)}
        {stepOf('loan', <>
          <Group id="finance">
          {s.scheme === 'mudra' && <div data-testid="rep-mudra">
            <p class={`mt-2 ${HINT}`}>Mudra lends up to ₹{tidyAmount(String(MUDRA.mostInAll))} in total, the term loan and the working-capital limit together, at the bank's own rate: {MUDRA.levels.map((v) => `${v.label} up to ₹${tidyAmount(String(v.upTo))}`).join(', ')}.</p>
            <p data-testid="rep-mudra-level" class="mt-2 font-medium text-ink">{mudraLine(s)}</p>
            <p data-testid="rep-mudra-collateral" class={`mt-2 ${HINT}`}>No collateral needed up to ₹{tidyAmount(String(MUDRA.collateralFreeUpTo))}: {CGFMU.label.split(',')[0]} guarantees the loan, for a fee of {CGFMU.ratePct}% a year, in the projections as a finance cost. Apply on <a class="text-link underline underline-offset-4" href={MUDRA.apply.url} target="_blank" rel="noopener noreferrer">{MUDRA.apply.label}</a>.</p>
            {tarunAsked(s) && tick('fld-tarun', 'The borrower has taken and repaid a Tarun loan', !!s.tarunRepaid, (x, tarunRepaid) => ({ ...x, tarunRepaid }), `Only then Tarun Plus, above ₹${tidyAmount(String(MUDRA.levels[MUDRA.levels.length - 2].upTo))}.`)}
          </div>}
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {amount('fld-tl-amount', 'Term loan amount', s.loan.amount, (x, t) => ({ ...x, loan: { ...x.loan, amount: t } }), undefined, share ? { below: <LoanShare v={share} /> } : {})}
            {percent('fld-tl-rate', 'Interest rate (% a year)', s.loan.ratePct, (x, ratePct) => ({ ...x, loan: { ...x.loan, ratePct } }), '%', String(GOING_RATE.pct), W.goingRate, { suggested: true, keepBlank: true })}
            {/* PR-02 (D-POL-87): the whole tenure, the moratorium inside it, as a sanction letter states it; its instalments follow. */}
            {percent('fld-tenure', 'Total loan tenure (including moratorium)', tenureText(s), withTenure, 'months', undefined, tenure ?? 'From the first disbursement to the last instalment.')}
            {pro && percent('fld-bankMargin', 'Bank’s required margin %', s.bankMargin ?? '', (x, bankMargin) => ({ ...x, bankMargin }), '%', marginAssumed(s), W.bankMargin, { pro: true, keepBlank: true })}
            {pro && !out.has('subsidy') && amount('fld-subsidy', 'Capital subsidy', s.subsidy, (x, subsidy) => ({ ...x, subsidy }), undefined, (otherWorked(s)?.subsidy ?? 0) > 0 ? { pro: true, keepBlank: true, byDefault: tidyAmount(String(Math.round((otherWorked(s) as { subsidy: number }).subsidy))) } : PRO0)}
            {pro && amount('fld-unsecured', 'Unsecured loans, if any', s.unsecured, (x, unsecured) => ({ ...x, unsecured }), undefined, PRO0)}
            {/* PR-11: cash beyond the project margin, never part of the promoter's contribution. */}
            {pro && amount('fld-cashAtStart', 'Additional cash buffer kept in business (over and above project margin)', s.cashAtStart ?? '', (x, cashAtStart) => ({ ...x, cashAtStart }),
              undefined, PRO0)}
          </div>
          {/* PR-11: the promoter's contribution as the sum it is, the same figure as page 2, the balance sheet and the cash flow. */}
          <div data-testid="rep-own" role="status" aria-live="polite">{ownSum && <><Cause c={ownSum} id="rep-own" plain />
            {ownSum.over && <p data-testid="rep-own-over" class="mt-2 max-w-prose text-warn">{W.ownOver}</p>}</>}</div>
          {pro && s.salesBy === 'expansion' && <div id="rep-running" class="mt-4 pro-slot"><RunningLoans running={s.running} kept={s.existingEmis} onDone={(cards) => update((x) => ({ ...x, running: cards }))} /></div>}
          {/* TAX1: an expansion's losses carried in from its last return, the DSCR's own boxes; blank, none is taken (the assumption says so). */}
          {pro && s.salesBy === 'expansion' && salesFy && <fieldset id="rep-losses" data-testid="rep-losses" class="mt-6 pro-slot">
            <legend class="font-medium text-ink">{DSCR_WORDS.losses.title}</legend>
            <LossesBoxes value={s.losses} first={salesFy} count={false} other={false} onChange={(set) => update((x) => ({ ...x, losses: set(x.losses ?? {}) }))} />
          </fieldset>}
          </Group>
          <Group id="loan">
          {/* Professional adds the month the loan is drawn and the holiday, each filled with what is assumed (D-UX-112, D-UX-174). */}
          {pro && <div class="mt-4 grid gap-4 @md:grid-cols-2">
            <TextField id="fld-tl-disbursed" label="Month of first disbursement" type="month" value={s.loan.disbursed} pro byDefault={ASSUMED_IN.drawn()} keepBlank hint={reasonOf('simpleDrawn')}
              said={s.loan.disbursed.trim() ? (parseMonth(s.loan.disbursed) ? monthText(parseMonth(s.loan.disbursed) as string) : misread.month('the month of first disbursement')) : undefined}
              onCommit={(disbursed) => update((x) => ({ ...x, loan: { ...x.loan, disbursed } }))} />
            <TextField id="fld-tl-moratorium" label="Moratorium before the first instalment (months)" unit="months" pro byDefault={holidayAssumed(s)} keepBlank
              hint={mark('fld-tl-moratorium', holidayAssumed(s) ? reasonOf('simpleMoratorium') : W.holidayOpen)} inputMode="decimal" value={s.loan.moratoriumMonths} invalid={bad(s.loan.moratoriumMonths, plainOf)}
              said={notUnderstood(s.loan.moratoriumMonths, plainOf, misread.in('the moratorium', 'months', '6, or 0 if none'))} onCommit={(moratoriumMonths) => update((x) => ({ ...x, loan: { ...x.loan, moratoriumMonths } }))} />
          </div>}
          {/* A limit a misfit names is said once, in the misfit with its tap (MODE3c); the strip keeps the rest. */}
          {period && parts && <PeriodStrip parts={parts} checks={period.checks.filter((c) => c.within || !misfits.some((m) => m.field === (c.by === 'pmegp' ? 'tenure' : 'term')))} />}
          {misfits.map((m) => <MisfitNote key={m.field} m={m} update={update} />)}
          {/* A choice Professional adds stands at what is assumed until another is picked; picking the assumed one keeps nothing. */}
          {pro && <ProSlot id="fld-tl-repayment" mine={!!s.loan.repayment && s.loan.repayment !== ASSUMED_IN.repayment} reason={reasonOf('simpleRepaid')}
            onBack={() => update((x) => ({ ...x, loan: { ...x.loan, repayment: undefined } }))}>
            <Choice name="fld-tl-repayment" legend="Repayment method" options={REPAYMENT_CHOICES} value={s.loan.repayment ?? ASSUMED_IN.repayment}
              onChange={(repayment) => update((x) => ({ ...x, loan: { ...x.loan, repayment: repayment === ASSUMED_IN.repayment ? undefined : repayment } }))} />
          </ProSlot>}
          {pro && !out.has('holidayInterest') && <ProSlot id="fld-tl-holiday-interest" mine={!!s.loan.holidayInterest && s.loan.holidayInterest !== ASSUMED_IN.holidayInterest} reason={reasonOf('holidayInterest')}
            onBack={() => update((x) => ({ ...x, loan: { ...x.loan, holidayInterest: undefined } }))}>
            <Choice name="fld-tl-holiday-interest" legend="Interest during the moratorium" options={HOLIDAY_INTEREST_CHOICES} value={s.loan.holidayInterest ?? ASSUMED_IN.holidayInterest}
              onChange={(holidayInterest) => update((x) => ({ ...x, loan: { ...x.loan, holidayInterest: holidayInterest === ASSUMED_IN.holidayInterest ? undefined : holidayInterest } }))} />
          </ProSlot>}
          {/* DSCR8f (A8): drawn in stages inside the holiday, the DSCR's own part. */}
          {pro && !out.has('holidayInterest') && <LoanDraws class="mt-6 pro-slot" stage loan={amountOf(s.loan.amount)} draws={s.loan.draws} onChange={(draws) => update((x) => ({ ...x, loan: { ...x.loan, draws } }))} />}
          {/* Under Mudra there is no step for security: CGFMU's fee stands with the loan. */}
          {pro && g && s.scheme === 'mudra' && feeBox}
          </Group>
        </>)}
        {stepOf('security', <>
          <PrimarySecurity s={s} />
          <SecurityPick s={s} update={update} property={collateralBox()} under={s.security === 'hybrid' && hybridBack} />
          <ExampleHint id="fld-security" class="mt-1" />
          {pro && g === 'cgtmse' && <ProSlot id="fld-concessions" mine={(s.concessions ?? []).some(Boolean)} reason={W.noConcession} onBack={() => update((x) => ({ ...x, concessions: undefined }))}>
            <fieldset id="fld-concessions">
              <legend class="font-medium text-ink">Concessions that apply, each {CGTMSE.concessionPct}% off the fee</legend>
              {CGTMSE.groups.map((t, k) => <Fragment key={k}>{tick(`fld-concession-${k}`, t, !!s.concessions?.[k], (x, v) => ({ ...x, concessions: CGTMSE.groups.map((_, i) => (i === k ? v : !!x.concessions?.[i])) }))}</Fragment>)}
            </fieldset>
          </ProSlot>}
          {pro && g && feeBox}
        </>)}
        {stepOf('sales', <Group id="operations">
          {pro && <ProSlot id="fld-salesBy" mine={s.salesBy !== ASSUMED_IN.salesBy(s)} reason={W.salesByWhy(s.purpose === 'grow')} onBack={() => update((x) => ({ ...x, salesBy: ASSUMED_IN.salesBy(x) }))}>
            <Choice name="fld-salesBy" legend="Sales based on" options={SALES_BY} value={s.salesBy} columns
              onChange={(salesBy) => update((x) => ({ ...x, salesBy }))} />
          </ProSlot>}
          {pro && out.has('scheme:pmegp') && s.scheme === 'pmegp' && <p data-testid="rep-pmegp-set-aside" class={`mt-2 ${HINT}`}>{W.pmegpSetAside}</p>}
          {/* Sales typed, or today's beside a new line: asked both ways once sales come that way (MODE3). */}
          {s.salesBy !== 'drivers' && <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {amount('fld-sales', s.salesBy === 'expansion' ? 'Today\'s sales in a full first year' : 'Sales in a full first year', s.sales, (x, sales) => ({ ...x, sales }),
              s.salesBy === 'expansion' ? 'Current annual sales of the business, without the new line.' : undefined)}
            {percent('fld-salesGrowth', s.salesBy === 'expansion' ? 'Today\'s sales growth a year (%)' : 'Sales growth a year (%)', s.salesGrowth, (x, salesGrowth) => ({ ...x, salesGrowth }), '%')}
          </div>}
          {/* One line per product or service (D-UX-109): what it is, how many a month at full running, its price; they add up to sales. */}
          {s.salesBy !== 'typed' && <>
            {s.products.map((pr, k) => {
              const set = (f: keyof typeof pr) => (x: ReportState, t: string) => ({ ...x, products: x.products.map((q, i) => (i === k ? { ...q, [f]: t } : q)) });
              const u = soldBy(pr.unit), month = lineMonth(amountOf(pr.units), amountOf(pr.price));
              return <fieldset key={k} data-testid={`rep-product-${k}`} class={k ? 'mt-8' : 'mt-6'}>
                <legend class="font-medium text-ink">{s.salesBy === 'expansion' ? `New ${lineWord(s).toLowerCase()} ${k + 1}` : `${lineWord(s)} ${k + 1}`}</legend>
                {/* What it is sold by (OR6): the count and the price take its words; it changes no sum. */}
                <div class="mt-2 grid gap-4 @md:grid-cols-2">
                  {hinted(`fld-product-${k}-name`, <TextField id={`fld-product-${k}-name`} label="Name" value={pr.name} onCommit={(t) => update((x) => set('name')(x, t))} />)}
                  {hinted(`fld-product-${k}-unit`, <SelectField id={`fld-product-${k}-unit`} label="Unit of sale" value={u.id} options={UNIT_PICKS.some((o) => o.value === u.id) ? UNIT_PICKS : [...UNIT_PICKS, { value: u.id, label: u.label }]} onChange={(t) => update((x) => set('unit')(x, t))} />)}
                </div>
                {/* PR-16: the quantity and its price side by side at every width, then what they come to. */}
                <div class="mt-4 grid grid-cols-2 gap-4">
                  {percent(`fld-product-${k}-units`, two('Quantity a month', `${u.many}, at full capacity`), pr.units, set('units'))}
                  {amount(`fld-product-${k}-price`, two('Price', u.per), pr.price, set('price'))}
                </div>
                {month !== undefined && <p data-testid={`rep-product-month-${k}`} class="mt-2 text-ink"><span class="tabular-nums text-ink-muted">{tidyAmount(pr.units)} × ₹{tidyAmount(pr.price)} = </span><strong class="font-semibold tabular-nums">₹{tidyAmount(String(Math.round(month)))}</strong> a month</p>}
                {k > 0 && <button type="button" data-testid={`rep-product-remove-${k}`} class="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12"
                  onClick={() => update((x) => ({ ...x, products: x.products.filter((_, i) => i !== k) }))}>Remove this line</button>}
              </fieldset>;
            })}
            <button type="button" data-testid="rep-product-add" class="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12"
              onClick={() => update((x) => ({ ...x, products: [...x.products, NO_PRODUCT] }))}>Add another product or service</button>
          </>}
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {hinted('fld-sellFrom', <TextField id="fld-sellFrom" label="Sales start month" type="month" value={s.sellFrom ?? ''}
                hint={pro ? W.holiday : W.holidayTill}
                said={s.sellFrom?.trim() ? (parseMonth(s.sellFrom) ? monthText(parseMonth(s.sellFrom) as string) : misread.month('the sales start month', '03-2027 or Mar 2027')) : undefined}
                onCommit={(sellFrom) => update((x) => ({ ...x, sellFrom }))} />)}
            {pro && s.salesBy !== 'typed' && <>
              <TextField id="fld-utilisation" label={s.salesBy === 'expansion' ? 'New line: capacity utilisation by year (%)' : 'Capacity utilisation by year (%)'} unit="%" pro byDefault={EMPTY.utilisation || undefined}
                hint={mark('fld-utilisation', 'One figure a year from the first sales, such as 60, 70, 80; the last applies to later years.')} value={s.utilisation} ask={ask('fld-utilisation')} onCommit={(utilisation) => update((x) => ({ ...x, utilisation }))} />
              {percent('fld-priceGrowth', s.salesBy === 'expansion' ? 'Price growth a year at full capacity (%)' : 'Price growth a year (%)', s.priceGrowth, (x, priceGrowth) => ({ ...x, priceGrowth }), '%', EMPTY.priceGrowth, undefined, PRO)}
            </>}
          </div>
        </Group>)}
        {stepOf('costs', <Group id="running">
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {hv ? sum('rep-variable-sum', hv) : percent('fld-variablePct', two('Materials and other variable costs', '(% of sales)'), s.variablePct, (x, variablePct) => ({ ...x, variablePct }), '%', undefined, boxSays('fld-variablePct', explain) ?? 'Raw materials, packing, power for the machines and commission.')}
            {/* A month's figure, both ways; a year's figure kept from before shows by the month and stands until it is typed over (`canon`). */}
            {hf ? sum('rep-fixed-sum', hf) : amount('fld-fixedMonth', two('Fixed costs', 'a month'), fixedMonthText(s), (x, t) => (t === fixedMonthText(x) ? x : { ...x, fixedMonth: t, fixed: '' }), boxSays('fld-fixedMonth', explain) ?? 'Salaries, rent and other overheads.')}
            {/* DRAW (D-POL-52): a proprietor's drawings, asked in both modes: the one question a proprietor adds (rule 17). Beside the
                business's own costs, once what it does and sells is known (REPORT9, ledger UX-20.11: never on the first step). */}
            {s.borrower === 'proprietor' && amount('fld-drawings', 'Drawings a month', s.drawings ?? '', (x, drawings) => ({ ...x, drawings }),
              '0 if none. Drawings are paid from the business’s cash before the loan instalments.')}
            {pro && percent('fld-fixedGrowth', 'Fixed costs growth a year (%)', s.fixedGrowth, (x, fixedGrowth) => ({ ...x, fixedGrowth }), '%', undefined, reasonOf('simpleFixedGrowth'),
              { pro: true, byDefault: ASSUMED_IN.fixedGrowth || undefined, keepBlank: true })}
            {/* SEO3: fixed costs a year at a time, for a business whose costs follow a herd or a crop; typed, they stand in for the first year and its growth. */}
            {pro && <TextField id="fld-fixedYears" label="Fixed costs by year" unit="₹" pro hint={mark('fld-fixedYears', 'One figure a year from the first sales, separated by ; such as 98,600; 1,63,400. The last applies to later years. Replaces the monthly figure and its growth.')}
              value={s.fixedYears ?? ''} ask={ask('fld-fixedYears')} onCommit={(fixedYears) => update((x) => ({ ...x, fixedYears }))} />}
          </div>
          {/* RANGE1: the margin the costs leave, set against the usual for this kind of business: one ask under both boxes. */}
          {/* PR-22 (D-POL-88): costs above sales, or too little left for the loan's EMIs, said here as soon as the costs are in. */}
          <div data-testid="rep-operating" role="status" aria-live="polite">{p.operating && <div class="mt-5 max-w-xl">
            <p data-testid="rep-operating-line" class={`text-sm font-medium ${p.operating.state === 'deficit' ? 'text-bad' : 'text-warn'}`}>{p.operating.line}</p>
            <Cause c={p.operating.ledger} id="rep-operating" plain />
          </div>}</div>
          {ask('fld-variablePct') && <div data-testid="rep-margin-ask" aria-live="polite" class="mt-3 max-w-[40rem] text-sm text-warn">{ask('fld-variablePct')}</div>}
          {pro && <fieldset id="rep-heads" class="mt-6 pro-slot">
            <legend class="font-medium text-ink">Costs by head, if you have them</legend>
            <p class={`mt-1 ${HINT}`}>{W.heads}</p>
            <div class="mt-2 grid gap-4 @md:grid-cols-2">
              {COST_HEADS.variable.map((h) => <Fragment key={h.id}>{percent(`fld-head-${h.id}`, `${h.label} (% of sales)`, s.heads?.variable?.[h.id] ?? '',
                (x, t) => ({ ...x, heads: { ...x.heads, variable: { ...x.heads?.variable, [h.id]: t } } }), '%', undefined, 'hint' in h ? h.hint : undefined)}</Fragment>)}
              {COST_HEADS.fixed.map((h) => <Fragment key={h.id}>{amount(`fld-head-${h.id}`, `${h.label} a month`, s.heads?.fixed?.[h.id] ?? '',
                (x, t) => ({ ...x, heads: { ...x.heads, fixed: { ...x.heads?.fixed, [h.id]: t } } }))}
                {h.id === 'wages' && <TextField id="fld-employees" label="Number of employees" inputMode="numeric" value={s.employees ?? ''} hint="Shown with the wages in the report." invalid={!!s.employees?.trim() && employeesOf(s) === undefined}
                  said={s.employees?.trim() && employeesOf(s) === undefined ? 'Type the number of people, such as 12.' : undefined} onCommit={(employees) => update((x) => ({ ...x, employees }))} />}</Fragment>)}
            </div>
          </fieldset>}
        </Group>)}
        {stepOf('check', <>
          <Result s={s} p={p} update={update} use={use} useWay={useWay} useRepay={useRepay} useFix={useFix} toField={toField} toCollateral={toCollateral}
            top={answerEl}>
          {/* The end of the walk (UX-43.13 to .15, the demos' "end of the walk"): the write-up to read, a few lines in your own
              words, the cover with its facts on it, the files. Nothing to accept, no jump back to the top. */}
          {figures && <Group id="read" title="The write-up">
            <Read s={s} p={p} update={update} />
          </Group>}
          <Misfits ms={misfits} update={update} />
          {pro && <Group id="cover" title="Cover page">
            <Facts s={s} update={update} />
          </Group>}
          <Download s={s} p={p} onLevel={(level) => setS((x) => ({ ...x, level }))}
            stack={(files) => <Stack doc={paper} pages={pages} total={counted?.total} rest={rest} onRead={readAt} tid="rep-stack" previewOnly>{files}</Stack>} />
          </Result>
        </>)}
      </div>
      {/* The way on, under the step: Continue names the empty boxes first; Back; and See the report only after the report is prepared. */}
      {/* Its height is measured whenever it is drawn, for the sliders' score pinned just above it (barHeight, SIM0). */}
      <div data-builder-bar ref={barHeight} class="builder-bar">
        {step === 'check' && <BarStatus s={s} p={p} />}
        {step !== 'check' && empties.length > 0 && <Empties list={empties} onGo={toEmpty} testid="rep-empty" />}
        <div class="mt-1.5 flex flex-wrap items-center gap-2">
          {/* UXR1 D19: Continue, then Back, on the left, as in every other tool. */}
          {next && <button type="button" data-testid="rep-next" class={NEXT} onClick={() => setPush((n) => n + 1)}>{warned === step ? GO.anyway : GO.next}</button>}
          {back && <button type="button" data-testid="rep-back" class={BUTTON} onClick={() => go(back.id)}>{GO.back}</button>}
          {step === 'check' && figures && !p.needs.length && <button type="button" data-testid="rep-peek" class={BUTTON} onClick={openPaper}>See the report</button>}
          {/* UXR1 B9: no Download here; the files are in one place, at the end of the report. */}
        </div>
      </div>
      </div></RequiredBox.Provider>
    </ModuleShell>
    <Peek dialogRef={peek} tid="rep-peek" title={view === 'paper' ? (open ? 'Your report so far' : 'Report sample') : 'Your report'} onClose={() => setView('companion')}
      tools={view === 'paper' && <button type="button" data-testid="rep-peek-outline" class={BUTTON} onClick={() => setView('companion')}>Outline</button>}
      close={step === 'check' ? 'Close' : 'Back to the questions'} closeClass={NEXT} paper={view === 'paper' && sheets}>{companion}</Peek>
  </ExampleScope></>;
}

type RepayRow = NonNullable<ReturnType<typeof repaymentView>>['rows'][number];
const tone = (ok: boolean) => (ok ? 'text-good' : 'text-bad');
/** To "Make it work", from the answer or the download: the list comes to the top of the screen and takes the focus. */
const toWork = (e: Event) => {
  const el = document.getElementById('make-it-work');
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({ block: 'start' });
  el.focus({ preventScroll: true });
};
/** Make it work shows when a level misses or cash runs out (D-UX-247): the cash way mends the second alone. The security
 * cover is set aside: its collateral note says what meets it (engine/work.ts). */
const mendable = (p: ReportPreview) => !!p.view && !p.blocked && (!!p.short || !!p.checks?.some((c) => c.verdict === 'misses' && c.id !== 'securityCover'));

/** The Check step (CHECK1, D-UX-347; the owner's twelve notes of 14-11-2026): one flow, each thing said once. On the
 * paper, the answer: the largest loan the business can repay (CAP1), whether the report works, then every benchmark
 * once, the misses first under their cause with the rupees short. Under the paper, "Make it work": every way in one list,
 * each with the same "Use this" and the same undo; then the fine-tuning, closed. The status shows only while a question
 * is left: "All questions answered" beside a miss read as a pass. */
function Result({ s, p, update, use, useWay, useRepay, useFix, toField, toCollateral, glance, top, children }: {
  s: ReportState; p: ReportPreview; update: Update; use: (l: Levers) => void; useWay: (w: WorkCard) => void; useRepay: (r: RepayRow) => void;
  useFix: (c: FixCard) => void; toField: (id: string) => (e: Event) => void; toCollateral: (e: Event) => void;
  /** At a glance, the report's own page (GLANCE1), the first thing under the verdict (CHECK2). */
  glance?: ComponentChildren;
  /** The answer, at the head of the page on a phone; empty from 1024 px, where the panel beside the page holds it. */
  top?: ComponentChildren; children: ComponentChildren;
}) {
  const v = p.view, figures = !!v && !p.blocked, verdict = verdictOf(p);
  // The returns (IRR) are the answer's tiles (Rahul's review of the check, 16-11-2026, point 7), not notes here.
  const scheme = v?.key.filter((k) => k.note && !k.check && !/\(IRR\)$/.test(k.label)) ?? [];
  // Make it work (OR11d) runs the report a few hundred times (a quarter to a third of a second), so it is worked after the
  // figures rest and paint, and shown only on the figures it was worked on.
  const ask = mendable(p);
  // The paper's facts and words are no input of the figures (Q1): typing the business's name never reworks them.
  const wbase = useMemo(() => JSON.stringify({ ...s, promotersMost: '', doc: undefined, words: undefined, story: undefined, read: undefined }), [s]);
  const [work, setWork] = useState<{ on: string; w: WorkView | undefined }>();
  useEffect(() => {
    if (!ask) return;
    const t = setTimeout(() => setWork({ on: wbase, w: workView(s) }), 250);
    return () => clearTimeout(t);
  }, [wbase, ask]);
  const w = ask && work?.on === wbase ? work.w : undefined;
  // The ways to repay compared (OR5): three runs of the report, worked with the figures.
  const base = useMemo(() => JSON.stringify({ ...s, promotersMost: '', plantSales: '', plantCost: '', doc: undefined, words: undefined, story: undefined, read: undefined, scenarios: undefined }), [s]);
  // Scenarios (SUBS4): the report taken other ways beside the report as planned, each worked again in full.
  const scView = useCallback((l: ScenarioText[]) => reportScenariosOf({ ...s, scenarios: l }), [base]);
  const ways = useMemo(() => (p.view ? repaymentView(s) : undefined), [base, !!p.view]);
  // One of them stands among the ways to make it work only when the whole report then works: the engine's own run says so.
  const repay = useMemo(() => {
    const r = ask ? ways?.rows.find((x) => x.proposed && !x.now) : undefined, q = r && preview(applyRepay(s, r.value).s);
    return q && q.view && !q.blocked && !q.misses && !q.short ? r : undefined;
  }, [ways, ask]);
  // Fine-tune's "Choose the benchmarks" row, open or closed: the ratio table sits in it (CHECK2).
  const [bm, setBm] = useState(false);
  // How far sales can fall, costs rise and the rate climb (D-UX-50), in What if once every level meets (Rahul's review of
  // the check, 16-11-2026, point 3): the engine searches each break point, so it is worked after the figures rest.
  const [roomOn, setRoom] = useState<{ on: string; v: ViableView | undefined }>();
  const roomy = figures && !p.misses;
  useEffect(() => {
    if (!roomy) return;
    const t = setTimeout(() => setRoom({ on: base, v: viableOf(s) }), 300);
    return () => clearTimeout(t);
  }, [base, roomy]);
  const room = roomy && roomOn?.on === base && roomOn.v?.meets ? roomOn.v : undefined;
  // The sides the borrower holds (MEND1): the plans and the sliders are worked without them.
  const [locks, setLocks] = useState<LockId[]>([]);
  // Met on the project's own assets, the cover reads once: no note, no ask (UX5b, the critic's finding 3).
  const collateral = (c: CheckRow) => (p.collateralNote || (!s.collateral.trim() && s.scheme !== 'mudra' && c.verdict !== 'meets')) && <p data-testid="rep-collateral-note" class={HINT}>
    {p.collateralNote}{!s.collateral.trim() && s.scheme !== 'mudra' && <>{p.collateralNote ? ' ' : ''}<a href="#fld-collateral" data-testid="rep-to-collateral" onClick={toCollateral}
      class="text-link underline underline-offset-4">Type its market value</a>.</>}</p>;
  // What the scheme and the guarantee add, once (CHECK1), under At a glance (the summary it stood in folded into the data review, CHECK2).
  const schemeNotes = figures && scheme.length > 0 && <dl data-testid="rep-scheme" class="mt-3 space-y-2 border-t border-line pt-3 text-sm">{scheme.map((k) => <div key={k.label}>
    <dt class="text-ink-muted">{k.label}</dt>
    <dd class="font-medium num text-ink">{k.value}</dd>
    <dd class={HINT}>{k.note}</dd>
  </div>)}</dl>;
  // On a phone the answer heads the page; from 1024 px it heads the "Your report" panel beside it (`top` is then empty).
  // CHECK2 (UX-42.2): the step opens on the verdict, then the At a glance page itself, then Make it work, then the files.
  // The old blocks fold in: the figures are on the data review beside (REVIEW1), the benchmarks, If things go worse and
  // cases of your own are rows of Fine-tune, the schedule and every ratio are chapters of the report (see the sample).
  const benchmarks = figures && verdict && p.checks ? <Ratios s={s} p={p} update={update} head={verdict.head} w={w} emphasis={false} setEmphasis={() => {}} collateral={collateral} folded /> : undefined;
  const worse = figures && p.checks ? <WhatIf s={s} room={room} folded /> : undefined;
  const own = figures && p.checks ? <Scenarios list={s.scenarios ?? []} view={scView} head="h4" onChange={(l) => update((x) => ({ ...x, scenarios: l }))} /> : undefined;
  const tune = figures && <Tune s={s} p={p} base={base} ways={ways} update={update} use={use} bm={bm} setBm={setBm} benchmarks={benchmarks} worse={worse} own={own} locks={ask ? locks : undefined} />;
  // On a phone the answer heads the page; from 1024 px it heads the "Your report" panel beside it (`top` is then empty).
  return <section id="report" aria-labelledby="report-h" class="mt-4">
    <h2 id="report-h" tabIndex={-1} class="sr-only">The project report</h2>
    {top && <div class="check-answer">{top}</div>}
    <div class="check-main">
      {figures && glance}
      {schemeNotes}
      {/* MEND1: while the report misses, Make it work (why it failed + fixes), followed by Fine-tune (manual sliders, repayment, benchmarks); once it works, Fine-tune alone. */}
      {ask && <Work s={s} p={p} w={w} waiting={work?.on !== wbase} repay={repay} useWay={useWay} useRepay={useRepay} useFix={useFix} toField={toField}
        locks={locks} setLocks={setLocks} />}
      {tune}
      {children}
    </div>
  </section>;
}

/** The check's answer (D-UX-372; the answer as paper, Rahul, 15-11-2026): the largest loan, then the verdict in a word with
 * "Scroll to find out", then what to keep ready; one tone a meaning, never green under a miss. Above it what a way just
 * used changed, and a question it left open. On a phone it heads the check page; from 1024 px it heads the "Your report"
 * panel, which stands beside every step (Rahul's desktop note, 15-11-2026, D-UX-374: the panel no longer gives way). */
function Answer({ s, p, cv, update, used, counts, undo, keep, answer, toBox, ok, beside, pro }: {
  s: ReportState; p: ReportPreview; cv?: CarryView; update: Update; used: PlanChange[]; counts?: string; undo: () => void; keep: () => void;
  answer: (t: string) => void; toBox: (need: string) => (e: Event) => void; ok: boolean;
  /** In the panel beside the figures, not above them. */
  beside: boolean;
  /** Professional: the project's worth (IRR, NPV) beside the loan; Simple keeps to what the borrower needs (POL7). */
  pro: boolean;
}) {
  const v = p.view, figures = !!v && !p.blocked, verdict = verdictOf(p);
  const result = p.blocked ? 'blocked' : p.needs.length ? 'provisional' : 'ready', ask = mendable(p);
  const waits = pendingIn(s), pending = waits ? pendingOf(s)[waits] : undefined;
  // The verdict and its note are in the sheet under the line once these hold (GLANCE2); then the centre leaves them out.
  const inSheet = !!(figures && p.checks?.length && verdict);
  // Said beside the moratorium's own note when there is one, never in an empty card here.
  const before = p.beforeSale && !reportMisfitsOf(s).some((m) => m.field === 'holiday') ? p.beforeSale : undefined;
  return <>
      {used.length > 0 && <div data-testid="rep-used" role="status" class="mb-3 border-l-2 border-ink py-1 pl-4">
        <p class="font-medium text-ink">Used: these figures changed.</p>
        {counts && <p data-testid="rep-used-counts" class="mt-1 text-sm font-medium text-good">{counts}</p>}
        <ul class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink num">{used.map((c) => <li key={c.key}>{c.text ?? `${c.label}: ${c.was || 'none'} → ${c.now}`}</li>)}</ul>
        <div class="mt-2 flex flex-wrap gap-2">
          <button type="button" data-testid="rep-undo" class={BUTTON} onClick={undo}>Undo</button>
          <button type="button" data-testid="rep-keep" class={BUTTON} onClick={keep}>Keep these</button>
        </div>
      </div>}
      {/* A question the way just used left open (D-UX-252 (1)): asked at once, above the answer it holds back. */}
      {pending && <div data-testid="rep-pending" class="mb-3 border-l-2 border-warn py-1 pl-4">
        <TextField id="fld-pending" label={pending.label} hint={`${W.pending} ${pending.hint}`}
          unit="₹" inputMode="decimal" value="" tidy={tidyAmount} onCommit={answer} />
      </div>}
      {/* GLANCE2 (ledger UX-61.2): the verdict, the largest loan and what stops it are written in At a glance, under the
          line; the centre keeps only what is left to answer and what a way just used left open. */}
      {((!p.blocked && (!figures || p.needs.length > 0)) || p.blocked || (p.ready && !inSheet) || before || p.flags.length > 0 || !!cv?.addInterest) && <div class="paper shadow-paper rounded-card p-4 sm:p-6 lg:p-6">
        {!p.blocked && (!figures || p.needs.length > 0) && <Counter id="rep-status" result={result} text={leftText(s, p)} rule={!verdict} answer={!verdict}
          class={verdict ? 'mt-3' : ''} plain={!!verdict} go={goOf(s, p, toBox, ok)}>
          {/* One child, so the status stays one line when nothing is left (Counter reads any child as a list). */}
          {/* The list names what the count counts: the figures' answers, then the first page's facts. */}
          {p.needs.length > 0 ? <ul data-testid="rep-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{p.needs.map((n) => {
            const b = boxOf(n);
            return <li key={n}>{b ? <a href={`#${b[1]}`} onClick={toBox(n)} class="inline-flex min-h-6 items-center text-link">{n}</a> : n}</li>;
          })}</ul> : null}
        </Counter>}
        {p.blocked && <Stop testid="rep-stop" q={W.asked} blocked={p.blocked} fixes={[]} />}
        {p.ready && !inSheet && <p data-testid="rep-idc-ready" class="mt-3 text-sm text-ink">{p.ready}</p>}
        {before && <p data-testid="rep-before-sale" class="mt-3 text-sm text-ink">{before}</p>}
        {cv?.addInterest && <p data-testid="rep-carry-add-interest" class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 first:mt-0">
          <span class="text-sm text-ink">{cv.addInterest.text}</span><span class={`text-sm ${MUTED}`}>{cv.addInterest.reach}</span>
          <button type="button" data-testid="rep-carry-use-interest" class={`ml-auto ${BUTTON}`} onClick={() => update((x) => ({ ...x, loan: { ...x.loan, holidayInterest: 'added' } }))}>{W.use}</button></p>}
        {p.flags.length > 0 && <ul data-testid="rep-flags" class="mt-3 list-disc space-y-0.5 pl-5 text-sm text-warn">{p.flags.map((n) => <li key={n}>{n}</li>)}</ul>}
      </div>}
  </>;
}

/** The test ids of a way's card in Make it work, as the site check reads them. */
const WORK_TID = (part: WayPart, id: string) => (part === 'card' ? `rep-work-${id}` : `rep-work-${part}-${id}`);

/** Make it work (OR11d, D-UX-244 to D-UX-253; CHECK1): every way to mend the report in one list, each passing alone
 * (D-UX-352), none marked best (D-UX-229). First the ways that keep the loan as asked, then those that change it, then
 * the mixes of smaller changes (FixIt). "Use this" writes a way into the answers, with an undo; a way's question (the
 * plant's sales, the larger plant's cost) is asked once it is used, at the top of the step (D-UX-252 (1)). */
function Work({ s, p, w, waiting, repay: repay0, useWay, useRepay, useFix, toField, locks, setLocks }: {
  s: ReportState; p: ReportPreview; w?: WorkView; waiting: boolean; repay?: RepayRow; useWay: (c: WorkCard) => void; useRepay: (r: RepayRow) => void;
  useFix: (c: FixCard) => void; toField: (id: string) => (e: Event) => void;
  locks: LockId[]; setLocks: (l: LockId[]) => void;
}) {
  // MEND1: the count and the cause on the DSCR chart first (one run of the report), then whole plans worked at once.
  const mend = useMemo(() => mendOf(s), [s]);
  // PR-22 (D-POL-88): while the first full year loses money before the loan, only that year's own figures are offered: no
  // plan of the loan's, no way to repay.
  const loss = p.operating?.state === 'deficit', repay = loss ? undefined : repay0;
  const keep = w?.keep ?? [], change = w?.change ?? [], single = keep.length + change.length + (repay ? 1 : 0), kept = keep.length > 0 || !!repay;
  const firstStep = keep.length > 0 && keep.every((c) => c.first);
  const head = firstStep ? W.firstStep : loss ? W.yearFirst : W.oneAlone;
  const lead = firstStep ? W.firstStepLead : loss ? W.yearLead : p.misses ? (p.short ? W.workLeadBoth : W.workLead) : W.workLeadCash;
  // Each way on Make it work's card (TWIN2); a repayment taken to whole years has the fewest beside it (D-POL-24).
  const ways = (cs: WorkCard[]) => cs.map((c) => ({ id: c.key, title: c.head, ...(c.lines ? { lines: c.lines } : { text: c.text }),
    notes: c.first && c.still.length ? [...c.notes, `Still not met: ${listed(c.still.map(inSentence))}.`] : c.notes, ...(c.ask ? { ask: c.ask.note } : {}), ...(c.least ? { least: c.least } : {}), c }));
  const list = (cs: WorkCard[], testid: string, children?: ComponentChildren) => <WayList ways={ways(cs)} tid={WORK_TID} use={W.use} testid={testid} class="mt-2"
    onUse={(w) => useWay(w.c)} onLeast={(w) => w.c.least && useWay({ ...w.c, change: w.c.least.change })}>{children}</WayList>;
  return <section id="make-it-work" data-testid="rep-work" tabIndex={-1} aria-labelledby="make-it-work-h" class="mt-8">
    <h3 id="make-it-work-h" class="text-sub text-ink">{W.work}</h3>
    {mend && <MendHead v={mend} />}
    {!loss && <Locks on={locks} set={setLocks} />}
    {!loss && <FixIt s={s} useFix={useFix} toField={toField} auto locks={locks} />}
    {waiting ? <p data-testid="rep-work-wait" role="status" class={`mt-2 ${HINT}`}>{W.workWait}</p> : <>
      {w?.unmet && <p data-testid="rep-work-unmet" class="mt-6 max-w-prose text-sm text-ink">{w.unmet}</p>}
      {!w && <p data-testid="rep-work-wait" class={`mt-2 ${HINT}`}>{W.workNone}</p>}
      {single > 0 && <h4 data-testid="rep-work-one-h" class="mt-10 text-sub text-ink">{head}</h4>}
      {single > 0 && <p data-testid="rep-work-lead" class="mt-1 text-sm text-ink">{lead}</p>}
      {kept && <>
        {!loss && <h5 data-testid="rep-work-keep-h" class="mt-4 font-medium text-ink">{W.keep}</h5>}
        {list(keep, 'rep-work-keep', repay && <WayCard w={{ id: 'repay', title: W.repay, text: `${repay.label}: interest over the loan ${repay.interest}; ${repay.instalments}.` }}
          tid={WORK_TID} use={W.use} onUse={() => useRepay(repay)} />)}
      </>}
      {change.length > 0 && <>
        <h5 data-testid="rep-work-less-h" class="mt-4 font-medium text-ink">{kept ? W.less : W.lessOnly}</h5>
        {list(change, 'rep-work-less')}
      </>}
      {w?.useCannot && <p data-testid="rep-work-use-cannot" class="mt-2 text-sm text-ink">{w.useCannot}</p>}
    </>}
  </section>;
}

/** Each lever's two-word name under its upright slider (REV43c); its whole head is its accessible name. The levers that
 * lower the figure the knob shows, and those in rupees, moved a thousand a key press (UX-43c). */
const DOWN = new Set<LeverId>(['wc', 'promoters', 'fixed']), MONEY = new Set<LeverId>(['wc', 'promoters', 'unsecured', 'collateral']);
const DOCK_NAME: Record<LeverId, string> = { wc: 'Work\u00ading capital', promoters: 'Term loan', unsecured: 'Quasi capital', fixed: 'Fixed costs',
  sales: 'Sales', moratorium: 'Holi\u00adday', instalments: 'EMIs', collateral: 'Colla\u00adteral' };

/** Fine-tune it yourself (CHECK1): what a careful hand may still want, as one list of three, each closed until asked
 * (Rahul's review of the check, 16-11-2026, point 4: the benchmarks read as a heading of their own). The sliders, from
 * the figures as typed (D-UX-182 retired), with the score in view as they move: on a phone the benchmarks sat a screen
 * above the slider that changed them (the owner's note 10). The ways to repay compared (OR5) as cards, the way in use
 * named on the row itself; the benchmarks (BEN1), changed in the ratio table. How far sales can fall (D-UX-50) is in
 * What if now. */
function Tune({ s, p, base, ways, update, use, bm, setBm, benchmarks, worse, own, locks = [] }: {
  s: ReportState; p: ReportPreview; base: string; ways?: ReturnType<typeof repaymentView>; update: Update; use: (l: Levers) => void;
  /** CHECK2: the rows folded in from the old check page: the benchmark table (open or not), If things go worse, cases of your own. */
  bm: boolean; setBm: (on: boolean) => void; benchmarks?: ComponentChildren; worse?: ComponentChildren; own?: ComponentChildren;
  /** MEND1: a held side's sliders stay at the figures as typed, so they are not shown. */
  locks?: LockId[];
}) {
  const held = new Set(locks.flatMap((l) => LOCK_LEVERS[l]));
  const [planned, setPlan] = useState<{ on: string; plan: PlanView | undefined }>();
  const [lv, setLv] = useState<Levers>(AS_TYPED);
  const [touched, setTouched] = useState<LeverId[]>([]);
  // The sliders close when a figure changes under them: what they showed was worked on the figures before.
  const [openOn, setOpenOn] = useState<string>();
  const open = openOn === base;
  // The sliders show only on the figures they were worked on, read at render: a reset in an effect ran after
  // paint and could undo a tap that landed between a figure's render and that effect (the site check's intermittent miss, UX6).
  const plan = planned?.on === base ? planned.plan : undefined;
  const replan = (ids: LeverId[], at: Levers) => {
    const q = planOf(s, Object.fromEntries(ids.map((id) => [id, at[id]])));
    setPlan({ on: base, plan: q }); setTouched(ids); if (q) setLv(q.levers);
  };
  // Open, the sliders start from the figures as typed.
  useEffect(() => { if (open && !plan) replan([], AS_TYPED); }, [open, base]);
  useEffect(() => { if (plan) replan(touched, lv); }, [s.promotersMost]);
  const b = useMemo(() => (plan ? boardOf(plan, lv) : undefined), [plan, lv]);
  const move = (id: LeverId, n: number) => { setLv((l) => ({ ...l, [id]: n })); if (!touched.includes(id)) setTouched([...touched, id]); };
  const desk = () => {
    if (!plan || !b) return false;
    const group = (by: 'borrower' | 'lender') => plan.cards.filter((c) => c.by === by && !held.has(c.id)).map((c) => ({ id: c.id, head: c.head, short: DOCK_NAME[c.id],
      m: b.moves[c.id], value: lv[c.id], set: (n: number) => move(c.id, n), down: DOWN.has(c.id), step: MONEY.has(c.id) ? 1000 : 1 }));
    // Own capital (Rahul, UX-43d.1): the promoters' own money up, the term loan less by as much. One lever (`promoters`)
    // under two knobs, so the Term loan's knob moves with it; its figure the promoters' money in all, the engine's.
    const yours: DeskLever[] = group('borrower'), tl = yours.findIndex((x) => x.id === 'promoters');
    if (tl >= 0) yours.splice(tl, 0, { ...yours[tl], id: 'own', head: 'Higher promoters’ contribution, the term loan lower by the same amount', short: 'Contribution', m: b.own, down: false });
    const theirs = group('lender');
    return yours.length + theirs.length > 0 && <Desk testid='rep-dock' head='Slide up for more, down for less.'
      groups={[{ id: 'borrower', name: 'Yours to change', levers: yours }, { id: 'lender', name: 'If the lender agrees', levers: theirs }]} />;
  };
  const inUse = ways?.rows.find((r) => r.now);
  return <section id="fine-tune" data-testid="rep-tune" aria-labelledby="rep-tune-h" class="mt-8">
    <h4 id="rep-tune-h" class="text-sub text-ink">{W.tune}</h4>
    {/* Always there (Rahul, 15-11-2026): a report that works, by itself or by a way used, is still the borrower's to tune. */}
    <ul class="tune-list mt-3">
    <li><details data-testid="rep-sliders" class="tune-item" open={open} onToggle={(e) => setOpenOn((e.currentTarget as HTMLDetailsElement).open ? base : undefined)}>
      <summary data-testid="rep-levers" class="tune-row"><TuneHead title={W.adjust} sub="Move sales, costs, the loan and its terms, and watch each ratio." /></summary>
      {plan && b && <div data-testid="rep-plan" class="tune-body">
        <p class={HINT}>{W.sliders}</p>
        <TextField id="fld-promotersMost" class="mt-3" label="Maximum promoters’ contribution, if known" hint={W.most}
          unit="₹" inputMode="decimal" value={s.promotersMost} tidy={tidyAmount} invalid={bad(s.promotersMost, amountOf)}
          said={notUnderstood(s.promotersMost, amountOf, misread.amount('the maximum promoters’ contribution', '10,00,000 or 10 L'))} onCommit={(promotersMost) => update((x) => ({ ...x, promotersMost }))} />
        {desk()}
        {/* The score, pinned above the page's answer bar while a slider is on the screen (the shared part, REV43e). */}
        <Score pre="rep" checks={b.checks} line={b.count} ok={b.works && !b.cash} />
        {b.steps.length > 0 && <ol data-testid="rep-plan-steps" class="mt-3 list-decimal space-y-0.5 pl-5 text-sm text-ink">{b.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
        {b.promoters && <p data-testid="rep-plan-promoters" class={`mt-1 text-sm ${b.over ? 'font-medium text-bad' : 'text-ink'}`}>{b.promoters}</p>}
        {b.still.length > 0 && <ul data-testid="rep-plan-still" class="mt-2 list-disc space-y-0.5 pl-5 text-sm text-bad">{b.still.map((t) => <li key={t}>{keepYears(t)}</li>)}</ul>}
        <p data-testid="rep-plan-limits" class={HINT}>{plan.limits}{plan.atLimit ? ` ${plan.atLimit}` : ''}</p>
        {plan.mudraShort && <p data-testid="rep-mudra-short" class={`mt-2 ${STATE} text-warn`}>{plan.mudraShort}</p>}
        <div class="mt-3 flex flex-wrap gap-2">
          {b.steps.length > 0 && <button type="button" data-testid="rep-plan-use" class={FILLED} onClick={() => use(lv)}>Use these changes</button>}
          {!sameLevers(lv, AS_TYPED) && <button type="button" data-testid="rep-plan-back" class={BUTTON} onClick={() => replan([], AS_TYPED)}>Back to my figures</button>}
        </div>
      </div>}
    </details></li>
    {ways && <li><details data-testid="rep-repayment" class="tune-item">
      <summary class="tune-row"><TuneHead title={W.ways} sub={inUse ? `In use: ${inUse.label}` : ways.lead} /></summary>
      <div class="tune-body">
        <p data-testid="rep-repayment-lead" class="text-sm text-ink">{ways.lead}</p>
        <Ways ways={ways} use={(r) => { update((x) => ({ ...x, loan: { ...x.loan, repayment: r.value } })); focusNext('[data-testid="rep-repayment"] > summary'); }} />
        {ways.notes.map((n) => <p key={n} class={HINT}>{n}</p>)}
      </div>
    </details></li>}
    {/* The bank's own benchmarks (Rahul, 15-11-2026), changed in the ratio table itself, which now sits here (CHECK2). */}
    {benchmarks && <li><details data-testid="rep-to-benchmarks" class="tune-item" open={bm} onToggle={(e) => setBm((e.currentTarget as HTMLDetailsElement).open)}>
      <summary class="tune-row"><TuneHead title="Choose the benchmarks" sub="Each bank sets its own levels: tap one to change it." /></summary>
      <div class="tune-body">{benchmarks}</div>
    </details></li>}
    {/* If things go worse and cases of your own (POL7's Try it), folded in here (CHECK2): nothing changes the report until used. */}
    {worse && <li><details data-testid="rep-worse" class="tune-item">
      <summary class="tune-row"><TuneHead title="Sensitivity" sub="Sales lower, costs higher, the rate up: the stress test." /></summary>
      <div class="tune-body">{worse}</div>
    </details></li>}
    {own && <li><details data-testid="rep-own" class="tune-item">
      <summary class="tune-row"><TuneHead title="Your own scenarios" sub="Change the figures and compare the result with the plan." /></summary>
      <div class="tune-body">{own}</div>
    </details></li>}
    </ul>
  </section>;
}

/** A row's head in the Fine-tune list: what it does, and a line on what it holds. */
const TuneHead = ({ title, sub }: { title: string; sub: string }) => <span class="min-w-0 flex-1">
  <span class="block font-medium text-ink">{title}</span><span class="block text-sm text-ink-muted">{sub}</span>
</span>;

/** The ways to repay as cards (Rahul's review of the check, 16-11-2026, point 8; docs/UX-OVERHAUL.md §5): the way in use
 * framed and marked, each with its first instalment large and the instalments' shape beside it, the interest over the
 * loan as a bar against the dearest, and its ratios ✓ or ✗. Every figure is the engine's (engine/repayment.ts); the
 * shape is drawn from its first and last instalments. */
function Ways({ ways, use }: { ways: NonNullable<ReturnType<typeof repaymentView>>; use: (r: RepayRow) => void }) {
  const most = Math.max(...ways.rows.map((r) => r.interestN), 1), top = Math.max(...ways.rows.flatMap((r) => [r.firstN, r.lastN]), 1);
  return <ul class="way-cards mt-3">{ways.rows.map((r) => <li key={r.value} data-testid={`rep-way-${r.value}`} class="way-card" data-now={r.now || undefined}>
    <div class="flex flex-wrap items-center gap-1.5">
      {r.now && <span class="way-badge" data-kind="now">In use</span>}
      {r.proposed && <span class="way-badge" data-kind="good">Proposed</span>}
      {r.least && <span class="way-badge">Least interest</span>}
    </div>
    <p class="mt-1.5 font-medium text-ink">{r.label}</p>
    <div class="mt-2 flex items-end justify-between gap-3">
      <p class="min-w-0"><span class="block text-xl font-semibold num text-ink">{r.first}</span>
        <span class="block text-xs text-ink-muted">{r.per}, {r.then}</span></p>
      <Shape r={r} top={top} />
    </div>
    <div class="mt-3">
      <p class="flex justify-between gap-2 text-sm"><span class="text-ink-muted">Total interest</span><span class="font-medium num text-ink">{r.interest}</span></p>
      <div aria-hidden="true" class="mt-1 h-1.5 rounded-full bg-ink/6"><div class="h-1.5 rounded-full bg-ink-muted" style={{ width: `${(r.interestN / most) * 100}%` }} /></div>
    </div>
    <ul class="mt-3 space-y-1">{r.lines.map((l) => <li key={l.text} class={`flex gap-1.5 text-sm ${l.meets === undefined ? 'text-ink-muted' : tone(l.meets)}`}>
      {l.meets !== undefined && <span aria-hidden="true" class="font-semibold">{l.meets ? '✓' : '✗'}</span>}<span>{l.text}</span></li>)}</ul>
    {r.now ? <p class="way-using"><Tick />Your report uses this method</p>
      : <button type="button" data-testid={`rep-way-use-${r.value}`} aria-label={`${W.use}: ${r.label}`} class={`mt-3 w-full justify-center ${BUTTON}`} onClick={() => use(r)}>{W.use}</button>}
  </li>)}</ul>;
}

/** The instalments' shape, from the engine's first and last: level, falling, or rising a step a year. Six bars, to scale
 * against the largest instalment of every way, so the cards compare. Drawn only; the figures are in words beside it. */
function Shape({ r, top }: { r: RepayRow; top: number }) {
  const n = 6, h = (k: number) => {
    const f = r.style === 'emi' ? 0 : r.style === 'stepped' ? Math.floor((k * 4) / n) / 3 : k / (n - 1);
    return Math.max(0.08, (r.firstN + (r.lastN - r.firstN) * Math.min(1, f)) / top);
  };
  return <svg viewBox="0 0 60 32" width="60" height="32" aria-hidden="true" class="shrink-0 text-ink-muted">
    {Array.from({ length: n }, (_, k) => <rect key={k} x={k * 10 + 1} y={32 - h(k) * 30} width="8" height={h(k) * 30} rx="1.5" fill="currentColor" opacity={0.35 + (0.5 * k) / n} />)}
  </svg>;
}

/** Who the cover is for and who prepared it, in Expert: named only when given, as nothing stands in for them (MODE3). The
 * business itself is on the first step (PR-21, `Business`). */
function Facts({ s, update }: { s: ReportState; update: Update }) {
  const f = s.doc, set = (patch: Partial<ReportFacts>) => update((x) => ({ ...x, doc: { ...x.doc, ...patch } }));
  // In the worked example, under each fact it filled: where it comes from in the borrower's papers (EXAMPLE1).
  const ex = useExampleOn();
  const field = (id: keyof ReportFacts, label: string, hint?: string, cls?: string, byDefault?: string) => {
    const box = <TextField class={cls} id={`fld-rep-${id}`} autoComplete={autofill(id)} label={label} hint={hint} value={f[id]} said={boxSaid(f[id])} invalid={!!boxSaid(f[id])}
      byDefault={byDefault} keepBlank={byDefault !== undefined} onCommit={(t) => set({ [id]: t })} />;
    return ex?.hints[`fld-rep-${id}`] ? <div>{box}<ExampleHint id={`fld-rep-${id}`} /></div> : box;
  };
  return <Group id="facts">
    <div class="mt-4 grid gap-4 @md:grid-cols-2">
      {field('lender', 'Lender', SHARED.lender, 'pro-slot')}
      {field('preparedBy', 'Prepared by', SHARED.preparedBy, 'pro-slot')}
    </div>
  </Group>;
}

/** The report sample on the check page (Rahul's review of the check, 16-11-2026, point 1): its first three pages, the
 * cover, the contents and the report at a glance, as small pictures; a tap or the button opens them large. */
/** The files. A report that misses a benchmark, or runs out of cash, never reads as ready (the owner's note 12; D-UX-247):
 * the Check step's own words, the way to mend it first, the files after and quieter. Never blocked: the lender decides
 * (D-DOC-03), and its pages say the same. */
function Download({ s, p, onLevel, stack }: { s: ReportState; p: ReportPreview; onLevel: (l: LevelId) => void;
  /** The report as a stack of its pages, the files beside it (STACK1). */
  stack: (files: ComponentChildren) => ComponentChildren }) {
  const own = docNeeds(factsOf(s), s.words), ready = !!p.view && !p.blocked;
  // The levels are composed only once the files are offered: three reports' worth of work, kept while nothing changes.
  const levels = useMemo(() => (ready ? reportLevels(s, p, todayIso()) : undefined), [ready, s, p]);
  // Before the report shows figures the section is one line (UX8, review finding 9).
  if (!p.view || p.blocked) return <Group id="download"><p data-testid="rep-doc-wait" class={`mt-6 ${HINT}`}>{p.blocked
    ? 'No document while the two independent calculations do not agree.' : 'The PDF, an Excel copy and a Word copy come here, once the report shows figures.'}</p></Group>;
  const verdict = verdictOf(p), missed = !!verdict && (!!p.misses || !!p.runsOut), mend = mendable(p);
  // The verdict and the level first, since the level picks the chapters; then the pages as a stack, the files beside.
  return <Group id="download">
    <h3 id="download-h" tabIndex={-1} class="mt-6 text-sub font-medium text-ink">Choose the report type and download</h3>
    <p class={`mt-1 ${HINT}`}>{SHARED.files}</p>
    <div class="mt-6">
      {missed && <div data-testid="rep-doc-miss" class={answerRule(true)}>
        <p class={`${STATE} text-bad`}>{verdict.work}</p>
        <p class="mt-1 text-sm text-ink">{W.docMiss}</p>
        <a href={mend ? '#make-it-work' : '#report'} data-testid="rep-doc-work" class={`mt-2 inline-flex items-center ${FILLED}`} onClick={mend ? toWork : undefined}>{mend ? W.work : 'Back to your report'}</a>
      </div>}
      {/* No tick while the file is marked provisional, as when cash runs out (D-UX-49); a quiet line says why (D-UX-247). */}
      {(!missed || own.length > 0) && <p data-testid="rep-doc-status" class={`${missed ? 'mt-4 ' : ''}${STATE} ${own.length ? 'text-warn' : 'text-ink'}`}>{!allNeeds(s, p).length && <Tick />}{own.length && !p.needs.length && !p.blocked ? forDocument(own.length) : leftText(s, p)}</p>}
      {p.runsOut && <p data-testid="rep-doc-why" class={`mt-1 ${HINT}`}>The file is marked provisional while cash runs out in {p.runsOut}, as the answer says.</p>}
      {own.length > 0 && <ul data-testid="rep-doc-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{own.map(docItem)}</ul>}
      {missed && <p data-testid="rep-doc-as" class="mt-4 text-sm text-ink-muted">{W.docAs}</p>}
      {levels && levels.length > 1 && <LevelChoice levels={levels} value={s.level ?? DEFAULT_LEVEL} onChange={onLevel} />}
    </div>
    {stack(<>
      <Downloads pre="rep" level={s.level ?? DEFAULT_LEVEL} cards quiet={missed} doc={(today, preview) => reportDoc(s, p, today, preview)} name={(kind) => fileName(s, p, kind)} />
      <InAppNote id="rep-in-app" />
    </>)}
  </Group>;
}

/**
 * The level of report (TIERS): one engine, each level choosing its chapters. Each is drawn as this report's own chapters
 * at that level, a mark a chapter and the ones it adds over the standard level in marigold, so the choice shows what it
 * changes before it is made; the files below follow it.
 */
/** Each level's price (PRICE2, engine/data/price.json), shown on its choice while the gate is on: Rahul's go live, or a preview with `?pay=on`. */
const levelPrice = (l: LevelId) => priceOf('report', l);
function LevelChoice({ levels, value, onChange }: { levels: LevelView[]; value: LevelId; onChange: (l: LevelId) => void }) {
  return <div data-testid="rep-level"><Choice name="rep-level" legend="Report type" value={value} onChange={onChange} options={levels.map((l) => ({
    value: l.id, label: l.label,
    hint: <>
      <span class="mt-1 block">{l.chapters.length} chapters. {l.says}</span>
      {gateOn() && levelPrice(l.id) && <span data-testid={`rep-level-price-${l.id}`} class="mt-1 block font-medium num text-ink">{priceLine(levelPrice(l.id)!)}</span>}
    </>,
  }))} /></div>;
}

/**
 * The loan period as one strip (O2c, show-dont-tell): the holiday, then the instalments, on a scale of months, and a
 * marigold tick at the longest lenders commonly allow a small business; each part named under it, the limits read after.
 * The months are the engine's (engine/repayment.ts); only their share of the strip is worked here.
 */
function PeriodStrip({ parts: q, checks }: { parts: NonNullable<ReturnType<typeof periodParts>>; checks: { text: string; within: boolean }[] }) {
  const top = Math.max(q.months, q.most) * 1.04, at = (m: number) => `${((m / top) * 100).toFixed(2)}%`;
  return <figure data-testid="rep-period" class="m-0 mt-3 max-w-xl text-sm text-ink">
    <p class="flex items-baseline justify-between gap-3"><span class="text-ink-muted">Loan tenure</span><span class="figure text-base">{q.inAll}</span></p>
    <div aria-hidden="true" class="relative mt-1 h-3">
      <div class="absolute inset-y-0 left-0 rounded-sm bg-ink/6" style={{ width: at(q.most) }} />
      <div class="absolute inset-y-0 left-0 flex gap-0.5" style={{ width: at(q.months) }}>
        {q.holiday > 0 && <span class="h-full rounded-l-sm bg-ink/25" style={{ flex: `${q.holiday} 1 0` }} />}
        <span class={`h-full rounded-r-sm bg-ink ${q.holiday > 0 ? '' : 'rounded-l-sm'}`} style={{ flex: `${q.repayment} 1 0` }} />
      </div>
      <span class="absolute -inset-y-1 w-0.5 bg-marigold" style={{ left: at(q.most) }} />
    </div>
    <p class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
      {q.holiday > 0 && <span class="inline-flex items-center gap-1.5"><span class="inline-block size-2.5 rounded-[2px] bg-ink/25" />Moratorium {q.holidayText}</span>}
      <span class="inline-flex items-center gap-1.5"><span class="inline-block size-2.5 rounded-[2px] bg-ink" />{q.repaid} of instalments</span>
      <span class="inline-flex items-center gap-1.5"><span class="inline-block h-3 w-0.5 bg-marigold" />The longest lenders commonly allow</span>
    </p>
    {checks.map((c) => <p key={c.text} class={`mt-1 ${c.within ? 'text-ink-muted' : 'text-bad'}`}>{c.within ? '' : '✗ '}{c.text}</p>)}
  </figure>;
}