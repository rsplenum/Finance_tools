/**
 * The project report for a term loan with working capital. Who the borrower is (it sets the tax); the cost of the
 * project by head; the term loan and any other funds (the promoters' share is worked out); the loan's terms; sales and
 * costs; working capital. Then the report as the engine works it out, provisional while anything is missing, table by
 * table; what it assumes until changed; and the three downloads. Figures: engine/report.ts only, via model.ts.
 */
import { useStepPop } from '../worked/Sheet';
import { PartnersBoxes } from '../Partners';
import { Fragment, type ComponentChildren } from 'preact';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { parseMonth } from '../../../engine/parse';
import { SOLD_BY, soldBy } from '../../../engine/sold-by';
import { verdictWords, workWords } from '../verdict';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { Resume } from '../worked/Resume';
import { useProWay } from '../worked/ProFields';
import { FlowMark, may, type Flow } from '../worked/Flow';
import { MoreLine, ProSlot, keepPlace } from '../worked/Assumed';
import { barHeight } from '../worked/barHeight';
import { answerRows } from './answers';
import { Review } from './Review';
import { limitsByBox } from './limits';
import { extrasOf, moreOf, proOnly, type ExtraHead } from './extras';
import { STEP_IDS, stepNamed, stepOfBox, stepsOf, type StepId } from './steps';
import { headInView } from '../worked/Rail';
import { Empties, GO } from '../worked/go';
import { Paper, sheetCount, sheetId, still } from '../Paper';
import type { Doc } from '../doc/doc';
import { Companion, SAMPLE, SAMPLE_WORDS, lockedWords } from './Companion';
import { paperOpen } from './gate';
import { wordsNeeds, wordsTrue } from './words';
import { autofill, afterDraw, answerRule, BUTTON, reach, Choice, Counter, FILLED, focusBox, goTo, HINT, How, SelectField, STATE, TextField, Tick, InAppNote, useStart, StartLine, useHeld, useKept, useKeptMarks, keepYears, type TextProps } from '../fields';
import { PLAIN, SHORT, W } from './words';
import { ExampleBand, ExampleHint, ExampleLink, ExampleScope, caseIn, entryOf, libraryOf, markExample, useExample, useExampleOn } from '../LoadExample';
import { REPORT_EXAMPLES } from './examples';

/** The cases to load (UX-8.5): Meera Foods first, then a project in each sector (examples.ts). */
const LIB = libraryOf(REPORT_EXAMPLES);
import { SHARED } from '../words';
import { Fig, Headline, WordTick, head as wordHead, rest as wordRest } from '../worked/answer/Headline';
import { AmountBars } from '../worked/Example';
import { RatioYears } from '../worked/RatioYears';
import { SideBySide, Y, YearByYear, type YearItem } from '../worked/YearByYear';
import { Schedule } from '../dscr/Schedule';
import { fitted, ruledOut } from './choices';
import { PlanLever, WayCard, Ways as WayList, type WayPart } from '../MakeItWork';
import { inSentence, listed } from '../board-model';
import { boxSaid } from '../ids';
import { sectionPages } from '../doc/layout';
import { CoverPick } from './Cover';
import { isoDate } from '../download';
import { monthText } from '../dscr/model';
import { overdueNote, todayIso } from '../../../engine/review';
import { sureLower, type Marked } from '../../../engine/sure';
import { allNeeds, docNeeds, docStatus, fileName, paperDoc, PARTS, readLine, readNeeds, reportDoc, reportLevels, type LevelView } from './document';
import { priceLine, priceOf } from '../../../engine/price';
import { gateOn } from '../pay';
import { DEFAULT_LEVEL, type LevelId } from '../../../engine/report-compose';
import { readBox } from './read';
import { Read } from './Read';
import { Words } from './Words';
import { RunningLoans } from './Running';
import { FixIt } from './FixIt';
import { LOCK_LEVERS, Locks, MendHead } from './Mend';
import { Cause } from '../worked/Mend';
import type { LockId } from '../../../engine/mend';
import { Live, Ratios, Summary, WhatIf, type Assumption } from './CheckPage';
import { Scenarios } from '../worked/Scenarios';
import type { ScenarioText } from '../worked/scenarios';
import type { CheckState } from '../CheckStep';
import { withoutPencil } from './example';
import { ClientBand, ClientLink, useClientFor } from '../clients/ForClient';
import { Downloads } from '../Downloads';
import {
  CGFMU, CGTMSE, MUDRA, PMEGP, PMEGP_SHED, REPORT_REVIEW_BY, pmegpConditions, activityOf, costLabel, simpleCostOf, withPurpose, KIND_CHOICES, PURPOSE_CHOICES, ACTIVITY_CHOICES, AREA_CHOICES, BORROWER_CHOICES, CATEGORY_CHOICES, EMPTY, HEADS, NO_PRODUCT, REPAYMENT_CHOICES, HOLIDAY_INTEREST_CHOICES, SCHEME_CHOICES,
  COST_HEADS, MODE_WAYS, SECURITY_CHOICES, WC_CHOICES, ASSUMED_IN, canon, fixedMonthText, reasonOf, headsSum, holidayAssumed, periodLine, periodParts, repaymentView, wcByOf, workedBars, workedLine, aboveGapView, besideLine, type Mode,
  AS_TYPED, COLLATERAL_HINT, withProperty, amountOf, applyPlan, applySolution, assumptionsOf, boardOf, applyWay, answerPending, pendingOf, workView, guaranteeOf, mudraLine, plainOf, planOf, preview, sameLevers, statusText, tarunAsked, tidyAmount, undoPlan, viableOf,
  checkKey, carryView, reportScenariosOf, heldOf, applyRepay, type CheckRow, type Repayment, type CarryView, type FixCard, type LeverId, type Levers, type PlanChange, type WorkCard, type WorkView, type PlanView, type ReportFacts, type ReportPreview, type ReportState,
  type ViableView, type ViewRow, type ViewTable,
} from './model';
import { mendOf } from './model';

type Update = (f: (s: ReportState) => ReportState) => void;
const MUTED = 'text-ink-muted';
const SALES_BY: { value: ReportState['salesBy']; label: string }[] = [
  { value: 'drivers', label: 'Each product: how many a month and its price' }, { value: 'typed', label: 'Sales I type, with their growth' },
  { value: 'expansion', label: 'Today\'s sales and a new line' }];
const bad = (t: string, read: (t: string) => unknown) => !!t.trim() && read(t) === undefined;
const notUnderstood = (t: string, read: (t: string) => unknown, example: string) => (bad(t, read) ? `Not understood. Type ${example}.` : undefined);
/** A control that removes itself hands the focus on, after the render (WCAG 2.4.3; docs/DESIGN.md, Focus). */
const focusNext = (sel: string) => afterDraw(() => document.querySelector<HTMLElement>(sel)?.focus());
// The box that changes an assumption, if one does (review finding 8); one only Professional shows turns Professional on first.
const ASSUMED_BOX: Record<string, string> = {
  days: 'fld-days-stock', utilisation: 'fld-utilisation', price: 'fld-priceGrowth', simpleCost: 'fld-cost-land', simpleFunds: 'fld-unsecured', simpleDrawn: 'fld-tl-disbursed',
  simpleMoratorium: 'fld-tl-moratorium', simpleRepaid: 'fld-tl-repayment', holidayInterest: 'fld-tl-holiday-interest', simpleFixedGrowth: 'fld-fixedGrowth', simpleWcRate: 'fld-wcRate',
  // MODE2b: the fee's rate, its scheme's and other loans' under the guarantee are each changed by the sanction letter's rate.
  guaranteeFee: 'fld-feeRate', cgtmseRate: 'fld-feeRate', cgtmseOther: 'fld-feeRate',
};
const ASSUMED_BOXES = new Set(Object.values(ASSUMED_BOX));
/** The box each of the engine's needs is typed in, by the first words of the need (engine/report.ts, and model.ts's words
 * in simple mode): each missing figure is a link to its box (UX8, review finding 2), turning Professional on when only it shows the box. */
const BOXES: [string, string][] = [
  ['When you will start selling', 'fld-sellFrom'], ['Repayment period after the holiday', 'fld-years'], ['Holiday before the first instalment', 'fld-tl-moratorium'], ['Fixed costs a month', 'fld-fixedMonth'], ['What backs the loan', 'fld-security'],
  ['The working-capital limit: worked', 'fld-wcBy'], ['The working-capital limit worked', 'fld-wcBy'], ['Costs by head', 'rep-heads'],
  ['Who the borrower', 'fld-borrower'], ['What you take from the business', 'fld-drawings'], ['Cost of the project', 'cost'], ['The term loan: its amount', 'fld-tl-amount'],
  ['The term loan: its interest', 'fld-tl-rate'], ['The term loan: the month', 'fld-tl-disbursed'], ['The term loan: the moratorium', 'fld-tl-moratorium'],
  ['The term loan: the number', 'fld-years'], ['The term loan: how', 'fld-tl-repayment'], ['Capital subsidy', 'fld-subsidy'],
  ['Unsecured', 'fld-unsecured'], ['Sales in', 'fld-sales'], ['Sales: growth', 'fld-salesGrowth'], ['Use of the capacity', 'fld-utilisation'], ['The price: growth', 'fld-priceGrowth'],
  ['Today\'s sales in', 'fld-sales'], ['Today\'s sales: growth', 'fld-salesGrowth'], ['The new line: its use', 'fld-utilisation'], ['The new line: its price\'s growth', 'fld-priceGrowth'],
  ['Months from', 'fld-sellFrom'], ['PMEGP: the borrower', 'fld-category'], ['PMEGP: a town', 'fld-area'], ['PMEGP: manufacturing', 'fld-activity'],
  ['Materials', 'fld-variablePct'], ['Fixed costs in', 'fld-fixedMonth'], ['Fixed costs: growth', 'fld-fixedGrowth'], ['Days of stock', 'fld-days-stock'],
  ['Days of debtors', 'fld-days-debtors'], ['Days of creditors', 'fld-days-creditors'], ['The working-capital limit you will ask for', 'fld-wcLimit'],
  ['The working-capital limit: its', 'fld-wcRate'], ['The collateral', 'fld-collateral'], ['Your own money kept', 'fld-cashAtStart'], ['Loans already running', 'fld-running'], ['Loan already running', 'fld-running'],
  ['The plant: what it can sell', 'fld-pending'], ['The shop: what it can sell', 'fld-pending'], ['The larger plant: its cost', 'fld-pending'],
  ['The partners’ pay a year', 'fld-partners-pay'], ['The interest to partners', 'fld-partners-interest'], ['The rate of interest to partners', 'fld-partners-rate'], ['The partners’ limits', 'fld-partners-pay'],
  ['Mudra: the term loan and', 'fld-tl-amount'], ['The term loan, subsidy and unsecured loans', 'fld-tl-amount'], ['Mudra: the loans come', 'fld-tarun'], ['CGTMSE: the loans', 'fld-security'], ['CGTMSE: the collateral', 'fld-collateral'], ['The guarantee fee', 'fld-feeRate'],
];
// What a line is sold by (OR6), its picks in the engine's order.
const UNIT_PICKS = SOLD_BY.map((u) => ({ value: u.id, label: u.label }));
// A product's line (D-UX-109): "Sales, line 2: the price a unit" is the price's box on the second line.
const LINE_FACT: [string, string][] = [['what', 'name'], ['how many', 'units'], ['the price', 'price']];
/** Needs said under their box as well as counted on its step: the engine's refusal of figures typed, not a blank (O21's walk
 * of 3765fd9, W4: a term loan of ₹1000 Cr left the loan box silent and its step done, the need counted on Sales). */
const SAID_AT = ['The term loan, subsidy and unsecured loans'];
export const boxOf = (need: string): [string, string] | undefined => {
  const m = /^(?:Sales, line|The new line, product) (\d+): (.*)$/.exec(need), fact = m && LINE_FACT.find(([w]) => m[2].startsWith(w));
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
  const d = docNeeds(s.doc, s.words)[0], to = d && (docBox(d) ?? (ok ? 'download' : undefined));
  if (to) return { to, what: d, onClick: goTo(to) };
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
  if (p.blocked || !p.view) return statusText(p);
  const said = p.checks?.length ? verdictOf(p)?.work : undefined, left = p.needs.length + docNeeds(s.doc, s.words).length > 0;
  return [said, (left || !said) && docStatus(s, p)].filter(Boolean).join(' · ');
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
/** What each step still needs: the engine's needs by their boxes, and the cover's facts with the write-up (POL7). */
export function leftOf(s: ReportState, p: ReportPreview): Record<StepId, number> {
  const out = Object.fromEntries(STEP_IDS.map((id) => [id, 0])) as Record<StepId, number>;
  for (const n of p.needs) { const b = boxOf(n); out[b ? stepOfBox(b[1], s) : 'sales']++; }
  out.words = wordsNeeds(s.words).length + (p.view && !p.blocked && readNeeds(s, p).length ? 1 : 0) + docNeeds(s.doc, s.words).filter(docBox).length;
  return out;
}
/** The step's empty boxes, named after Continue (walk-and-space, repeat 2): the engine's needs asked in it, each with its box. */

function emptyOf(s: ReportState, p: ReportPreview, step: StepId): { label: string; to: string }[] {
  if (step === 'words') return docNeeds(s.doc, s.words).flatMap((n) => { const to = docBox(n); return to ? [{ label: n, to }] : []; });
  return p.needs.flatMap((n) => { const b = boxOf(n); return b && stepOfBox(b[1], s) === step ? [{ label: n, to: b[1] }] : []; })
    .filter((x, i, all) => all.findIndex((y) => y.to === x.to) === i);
}
/** The part of the paper a step fills: where the paper stands while the step is open. */
const partOf = (step: StepId, figures: boolean) => (({ project: PARTS.cover, kind: PARTS.cover, who: PARTS.cover, scheme: PARTS.cost, pmegp: PARTS.cost, cost: PARTS.cost,
  loan: figures ? PARTS.repayment : PARTS.cost, security: PARTS.cost, wc: PARTS.cost, sales: PARTS.basis, costs: PARTS.basis, words: PARTS.business, check: PARTS.glance }) as Record<StepId, string>)[step];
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
type ExampleView = { step: StepId; used: PlanChange[]; fixNote?: { on: PlanChange[]; text: string }; checked?: string; seen: boolean };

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
  const ex = useExample<ReportState, ExampleView>(own, setOwn, { make: (id) => canon(entryOf(REPORT_EXAMPLES, id).make(new Date())), snap: () => view0.current(), restore: (v) => back0.current(v), enter: () => enter0.current(),
    blank: (x) => JSON.stringify(x) === JSON.stringify(BLANK), home: () => home0.current() });
  const s = ex.s, setS = ex.set;
  const update: Update = (f) => setS(f);
  const p = useMemo(() => preview(s), [s]);

  const period = useMemo(() => periodLine(s), [s]), parts = useMemo(() => periodParts(s), [s]);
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
  // Check and confirm (OR8): the page's own state, never the draft's (a field there drops older drafts, useKept), so a
  // reload asks again. The tables show once checked; a download only on the figures as checked.
  const key = useMemo(() => checkKey(s), [s]);
  const [checked, setChecked] = useState<string>();
  const [seen, setSeen] = useState(false);
  const ok = checked === key;
  // The bar's way on at the check (Rahul, 15-11-2026): to the confirm, or once confirmed, to the files.
  const toDownload = () => {
    const t = document.querySelector<HTMLElement>(ok ? '[data-testid="rep-download-pdf"]' : '[data-testid="rep-confirm"]');
    t?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    t?.focus({ preventScroll: true });
  };
  const confirm = () => { setChecked(key); setSeen(true); focusNext('#download-h'); };
  const undo = () => { setS((x) => undoPlan(x, used)); setUsed0([]); setAtCheck((a) => a.filter((c) => !used.some((u) => u.field === c.field && u.was === c.was))); };
  // Clear all, with an undo until the next figure is typed (review finding 5), as on every tool (UXR5b, S16).
  // A cleared form starts at its first head (ledger UX-24.1), and its Undo brings back the head the reader was on.
  const clearedAt = useRef<StepId>();
  const c0 = useStart('rep', own, setOwn, () => BLANK, () => { setUsed0([]); setAtCheck([]); setChecked(undefined); setSeen(false); clearedAt.current = step; flip('project'); });
  const c = { ...c0, undo: () => { c0.undo(); if (clearedAt.current) flip(clearedAt.current); clearedAt.current = undefined; } };
  // The security cover's row links to the collateral field (review finding 4); property is chosen first.
  const toCollateral = (e: Event) => { e.preventDefault(); if (!withProperty(s)) update((x) => ({ ...x, security: 'property' })); afterDraw(() => reach('fld-collateral', (el) => { into.current(el); focusBox(el); })); };
  // A missing figure's link: to its box, in Professional when only it shows the box.
  const toBox = (need: string) => (e: Event) => {
    const b = boxOf(need);
    if (!b) return;
    return document.getElementById(b[1]) ? goTo(b[1])(e) : toPro(b[1])(e);
  };
  // The nearest plan's buttons: to the figure's box, in Professional when only it shows the box.
  const toField = (id: string) => (e: Event) => (id === 'fld-collateral' ? toCollateral(e) : document.getElementById(id) ? goTo(id)(e) : toPro(id)(e));
  const mark = (id: string, hint?: string) => { const c = used.find((u) => u.field === id); return c ? `Changed by the plan; it was ${c.was || 'empty'}.${hint ? ` ${hint}` : ''}` : hint; };
  // In the worked example, under each figure it filled: where it comes from in the borrower's papers (EXAMPLE1).
  const hinted = (id: string, el: ComponentChildren) => (ex.on && caseIn(LIB, ex.id).hints[id] ? <div>{el}<ExampleHint id={id} /></div> : el);
  // Each setter builds on the latest state (x), never on the one this render saw.
  // REVIEW1 (D-UX-438): a hard limit the figures typed break is said under its box as it is typed, and flagged on its line in the review.
  const lims = limitsByBox(s);
  const amount = (id: string, label: string, value: string, set: (x: ReportState, t: string) => ReportState, hint?: string, more: Partial<TextProps> = {}) => {
    const at = p.needs.find((n) => SAID_AT.some((w) => n.startsWith(w)) && boxOf(n)?.[1] === id), lim = lims.get(id);
    return hinted(id, <TextField id={id} label={label} unit="₹" hint={mark(id, hint)} inputMode="decimal" value={value} tidy={tidyAmount}
      invalid={bad(value, amountOf) || !!at || !!lim} said={notUnderstood(value, amountOf, '10,00,000 or 10 L') ?? lim ?? (at && `${at}.`)} onCommit={(t) => update((x) => set(x, t))} {...more} />);
  };
  // A figure with its unit in the box and no example there (UX9, review finding 6); one the page assumes says so in the box.
  const percent = (id: string, label: string, value: string, set: (x: ReportState, t: string) => ReportState, unit?: string, assumed?: string, hint?: string, more: Partial<TextProps> = {}) => hinted(id,
    <TextField id={id} label={label} unit={unit} byDefault={assumed || undefined} hint={mark(id, hint)} inputMode="decimal" value={value}
      invalid={bad(value, plainOf) || lims.has(id)} said={notUnderstood(value, plainOf, 'a number, like 10') ?? lims.get(id)} onCommit={(t) => update((x) => set(x, t))} {...more} />);
  // A Professional box (ledger UX-24.4): filled with what is assumed, in the marigold accent, until the reader types over it;
  // one with nothing assumed for it (optional) carries the accent alone.
  const PRO: Partial<TextProps> = { pro: true }, PRO0: Partial<TextProps> = { pro: true, byDefault: '0', keepBlank: true }, OPTIONAL: Partial<TextProps> = { class: 'pro-slot' };
  const tick = (id: string, label: string, on: boolean, set: (x: ReportState, v: boolean) => ReportState, hint?: string) =>
    <label class="mt-4 flex items-start gap-2 text-ink">
      <input id={id} type="checkbox" class="mt-1" checked={on} onChange={(e) => { const v = (e.currentTarget as HTMLInputElement).checked; update((x) => set(x, v)); }} />
      <span>{label}{hint && <span class={`block text-sm ${MUTED}`}>{hint}</span>}</span>
    </label>;
  // FLOW1: the page offers only what the case's early choices leave (`choices.ts`); the boxes still edit the saved answers.
  const fs = fitted(s), out = ruledOut(s);
  const g = guaranteeOf(fs);
  const hv = headsSum(s, 'variable'), hf = headsSum(s, 'fixed'), by = wcByOf(s), askedCost = simpleCostOf(s), worked = workedLine(s), beside = besideLine(s), wbars = workedBars(s),
    barsSaid = wbars && (worked ?? `${wbars.unit} ${wbars.rows.map((b) => `${b.label}: ${b.text}`).join("; ")}.`);
  const sum = (testid: string, text: string) => <p data-testid={testid} class="mt-2 self-end text-ink @md:col-span-1">{text}</p>;
  const hybridBack = p.hybrid && <p data-testid="rep-hybrid" aria-live="polite" class="mt-2 text-sm text-ink">{p.hybrid}</p>;
  // The guarantee fee Professional may type: with security, or with the loan under Mudra (no security step there).
  const feeBox = <div class="mt-4 grid gap-4 @md:grid-cols-2">
    {percent('fld-feeRate', 'The guarantee fee, if the lender quotes another rate (% a year)', s.feeRate, (x, feeRate) => ({ ...x, feeRate }), '%', undefined,
      g === 'cgfmu' ? `Left empty, CGFMU's ${CGFMU.ratePct}% a year.` : 'Left empty, CGTMSE’s rate for the loans in all, less the concessions ticked.', PRO)}
  </div>;
  const collateralBox = () => amount('fld-collateral', 'Collateral: its market value', s.collateral, (x, collateral) => ({ ...x, collateral }), `Property offered beside the project's assets. ${COLLATERAL_HINT}`);
  // The builder (BUILD1, D-UX-340; FLOW3): one question a step, every step in the page from load so its answers and its
  // boxes stay (rule 17's count is of them all); only the step in hand shows. The case so far stands on the right.
  const root = useRef<HTMLDivElement>(null), peek = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<StepId>('project');
  const pop = useStepPop(NAMES);
  // The worked example opens on the check, its answer and its paper at once; Clear puts the step and the rest back.
  view0.current = () => ({ step, used, fixNote, checked, seen });
  enter0.current = () => { flip('check', false); setUsed0([]); setFixNote(undefined); setChecked(undefined); setSeen(false); };
  // Start again (UX-8.4): the first head, nothing of the example left.
  home0.current = () => { enter0.current(); flip('project', false); };
  back0.current = (v) => { flip(v.step, false); setUsed0(v.used); setFixNote(v.fixNote); setChecked(v.checked); setSeen(v.seen); };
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
  // The paper: the document the PDF is written from (document.ts), a draft until the figures are checked.
  const [today, setToday] = useState(''), [large, setLarge] = useState(false);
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
  const pages = useMemo(() => sectionPages(paper), [paper]);
  // The paper stands at the part the step fills.
  const stand = (smooth: boolean) => {
    const box = peek.current?.querySelector<HTMLElement>('[data-paper-scroll]'), el = document.getElementById(sheetId(partOf(step, figures)));
    if (box && el) box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 12, behavior: smooth && !still() ? 'smooth' : 'auto' });
  };
  useEffect(() => { stand(true); }, [step, view, figures]);
  /** A tap on the paper brings it close where it was tapped, and a second tap takes it back: the phone's way to read a line. */
  const zoom = (e: MouseEvent) => {
    const box = (e.currentTarget as HTMLElement).parentElement!, sheet = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const fx = (e.clientX - sheet.left) / sheet.width, fy = (e.clientY - sheet.top) / sheet.height, x = e.clientX - box.getBoundingClientRect().left, y = e.clientY - box.getBoundingClientRect().top;
    const inner = e.currentTarget as HTMLElement;
    setLarge(!large);
    requestAnimationFrame(() => { const r = inner.getBoundingClientRect(); box.scrollTo({ left: Math.max(0, fx * r.width - x + 12), top: Math.max(0, fy * r.height - y + 12) }); });
  };
  const see = () => { setView('companion'); peek.current?.showModal(); };
  const openPaper = () => { setView('paper'); if (!peek.current?.open) peek.current?.showModal(); requestAnimationFrame(() => stand(false)); };
  // The companion: what the report reads, its outline and its pages small, behind "See the report" at every width (FLOW3:
  // the case so far holds the right; the answer comes at the end). A section of its outline opens its step.
  const toStep = (id: StepId) => { if (peek.current?.open) peek.current.close(); go(id); };
  // The answer heads the report's own page at every width (FLOW3, D-UX-433: the answer at the end, as on the DSCR).
  const answerEl = <Answer s={s} p={p} cv={cv} update={update} used={used} counts={fixNote?.on === used ? fixNote.text : undefined} undo={undo}
    keep={() => setUsed0([])} answer={answer} toBox={toBox} ok={ok} beside={false} pro={pro} />;
  const companion = <Companion s={s} p={p} cv={cv} left={leftOf(s, p)} ok={ok} step={step} go={toStep} paper={paper} pages={pages} open={open} onOpen={openPaper} sheet />;
  // Locked (Rahul's review of NEW2; open only with ?paper=open until PAY1), the paper shows its first page, the rest blank.
  const sheets = <div data-testid="rep-paper"><Paper doc={paper} pages={pages} label="Your project report so far" only={open ? undefined : SAMPLE} /></div>;
  // The steps this case is asked (steps.ts): PMEGP's only under PMEGP, none for security under Mudra.
  const steps = stepsOf(s), left = leftOf(s, p), at = Math.max(0, steps.findIndex((x) => x.id === step));
  // One step a page in both ways: Professional differs in what it shows and assumes, never in the walk (D-UX-435).
  const back = steps[at - 1], next = steps[at + 1];
  const pageEmpty = () => emptyOf(s, p, step);
  // The answers the figures wait on, as the panel beside counts them ("The figures show once 13 more answers are in").
  const total = p.needs.length;
  // What is left in all, as the rail counts it: the figures' answers, the first page's facts and the write-up's.
  const leftAll = steps.reduce((n, x) => n + left[x.id], 0);
  const rows = answerRows(s);
  // What we assumed, each with the box that changes it (Professional turned on first where only it shows the box).
  const assumedRows = assumptionsOf(s).map((a) => { const to = ASSUMED_BOX[a.id]; return { ...a, to, go: to && !pro && proOnly(s, to) ? toPro(to) : undefined }; });
  const toRow = (id: string) => { if (!document.getElementById(id)) return toPro(id)(new Event("click"));
    reach(id, (el) => { into.current(el); afterDraw(() => { el.scrollIntoView({ block: "center" }); focusBox(el, { preventScroll: true }); }); }); };
  // A step: its question as the heading, one line of why, what Professional adds, then the boxes (the STEP1 demo).
  const stepOf = (id: StepId, body: ComponentChildren) => {
    if (!steps.some((x) => x.id === id)) return null;
    const st = steps.find((x) => x.id === id)!;
    return pop.place(id, <section data-step={id} hidden={id !== step && pop.at !== id} aria-labelledby={`step-${id}-h`} class="@container">
      <h2 id={`step-${id}-h`} tabIndex={-1} class={pop.at === id ? 'sr-only' : 'text-lg font-semibold text-ink outline-none text-balance new:text-title new:font-medium'}>{st.q}</h2>
      {st.why && pop.at !== id && <p class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{st.why}</p>}
      {(id === 'who' || id === 'cost' || id === 'loan' || id === 'security' || id === 'wc' || id === 'sales' || id === 'costs' || id === 'words') && more(id)}
      {body}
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

  return <>{children}<ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}>{pop.sheet}
  <div ref={root} data-builder data-at={step} class="builder" onClickCapture={linked}>
    <div class="builder-ask">
      <div class="builder-head">
      {/* The two ways in, at the top of every step as in the other tools (UX-2.1), never after the questions. */}
      <ModeRow actions={!ex.on && <>{!held.on && !c.typed && !c.undoable && <ExampleLink lib={LIB} onLoad={ex.load} row />}<StartLine c={c} bare><ClientLink f={cf} /></StartLine></>}><FlowMark f={flow} /><ModeSwitch ways={MODE_WAYS} at={pro ? 'expert' : 'simple'} onPick={toWay} /></ModeRow>
      {ex.on ? <ExampleBand onClear={ex.clear} lib={LIB} onLoad={ex.load} /> : <><ClientBand f={cf} /><Resume held={held} onGo={backToStep} lines={keptReport && [keptReport.loan.amount.trim() ? `A loan of ₹${keptReport.loan.amount}` : undefined]} class="mt-3" /></>}
      </div>
      {/* FLOW3 (D-UX-433): the case so far on the right from 1024 px, every step with its answers as typed, each a tap back to
          its box; on a phone a slim bar under the top bar that opens it as a sheet. */}
      <div data-rail-col class="builder-rail max-lg:contents">
        <Review s={s} p={p} pro={pro} steps={steps} at={at} left={left} total={leftAll} end={step === 'check'} rows={rows} toRow={toRow} onGo={(i) => go(steps[i].id)} limits={lims}
          done={(id) => left[id] === 0 && (id === 'check' ? ok : id === 'words' ? figures : (rows[id]?.length ?? 0) > 0 || STEP_IDS.indexOf(id) < far)}
          assumed={assumedRows} assumedBoxes={ASSUMED_BOXES} changed={new Map(atCheck.map((c) => [c.field, c.was]))} />
      </div>
      <div class="builder-steps">
      <div class="mt-6">
        {stepOf('project', <Choice name="fld-purpose" legend="What is the report for?" quiet options={PURPOSE_CHOICES} value={s.purpose}
          onChange={(p) => update((x) => withPurpose(x, p))} />)}
        {stepOf('kind', <Choice name="fld-kind" legend="What kind of business is it?" quiet options={KIND_CHOICES} value={s.kind} columns
          onChange={(kind) => update((x) => ({ ...x, kind }))} />)}
        {stepOf('who', <>
          <Choice name="fld-borrower" legend="Who is the borrower?" quiet options={BORROWER_CHOICES} value={s.borrower} columns
            onChange={(borrower) => update((x) => ({ ...x, borrower }))} />
          <ExampleHint id="fld-borrower" class="mt-1" />
          {/* T13 (LAW1b): a firm’s partners, in Professional only, so the default path keeps its count. */}
          {pro && s.borrower === 'firm' && <PartnersBoxes id="fld-partners" class="mt-6 pro-slot" value={s.partners} onChange={(f) => update((x) => ({ ...x, partners: f(x.partners ?? {}) }))} />}
        </>)}
        {stepOf('scheme', <>
          <Choice name="fld-scheme" legend="A government scheme" quiet options={out.has('scheme:pmegp') ? SCHEME_CHOICES.filter((o) => o.value !== 'pmegp') : SCHEME_CHOICES} value={fs.scheme} columns
            onChange={(scheme) => update((x) => ({ ...x, scheme }))} />
          {out.has('scheme:pmegp') && <p data-testid="rep-no-pmegp" class={`mt-2 ${HINT}`}>{W.noPmegp}</p>}
        </>)}
        {stepOf('pmegp', <>
          <p class={`mt-2 ${HINT}`}>The margin money is worked out by the scheme's rules, the guideline of 2023: {sureLower(PMEGP as Marked)}. {overdueNote(REPORT_REVIEW_BY, todayIso())}</p>
          <Choice name="fld-category" legend="The borrower's category" options={CATEGORY_CHOICES} value={s.category}
            onChange={(category) => update((x) => ({ ...x, category }))} />
          <Choice name="fld-area" legend="Where the unit is" options={AREA_CHOICES} value={s.area} columns
            onChange={(area) => update((x) => ({ ...x, area }))} />
          {s.kind !== 'making' && s.kind !== 'service' && <Choice name="fld-activity" legend="What it does" options={ACTIVITY_CHOICES} value={activityOf(s)} columns
            onChange={(activity) => update((x) => ({ ...x, activity }))} />}
          <p class="mt-4 font-medium text-ink">PMEGP finances the project only if each of these holds:</p>
          <ul data-testid="rep-pmegp-conditions" class="mt-2 list-disc space-y-1 pl-5 text-ink">{pmegpConditions(s).map((c) => <li key={c}>{c}</li>)}</ul>
          {tick('fld-pmegp-confirmed', 'Each of these holds for my project', !!s.pmegpConfirmed, (x, pmegpConfirmed) => ({ ...x, pmegpConfirmed }))}
        </>)}
        {stepOf('cost', <Group id="cost">
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {HEADS.filter((h) => (pro || askedCost.includes(h.id)) && !(h.id === 'machinery' && out.has('machinery'))).map((h) => <Fragment key={h.id}>{amount(`fld-cost-${h.id}`, costLabel(s, h), s.cost[h.id], (x, t) => ({ ...x, cost: { ...x.cost, [h.id]: t } }),
              h.id === 'building' && fs.scheme === 'pmegp' ? PMEGP_SHED : undefined, askedCost.includes(h.id) ? {} : PRO0)}</Fragment>)}
          </div>
        </Group>)}
        {stepOf('loan', <>
          <Group id="finance">
          {s.scheme === 'mudra' && <div data-testid="rep-mudra">
            <p class={`mt-2 ${HINT}`}>Mudra lends up to ₹{tidyAmount(String(MUDRA.mostInAll))} in all, the term loan and the working-capital limit together, at the bank's own rate: {MUDRA.levels.map((v) => `${v.label} up to ₹${tidyAmount(String(v.upTo))}`).join(', ')}.</p>
            <p data-testid="rep-mudra-level" class="mt-2 font-medium text-ink">{mudraLine(s)}</p>
            <p data-testid="rep-mudra-collateral" class={`mt-2 ${HINT}`}>No collateral needed up to ₹{tidyAmount(String(MUDRA.collateralFreeUpTo))}: {CGFMU.label.split(',')[0]} guarantees the loan, for a fee of {CGFMU.ratePct}% a year, in the projections as a finance cost. Apply on <a class="text-link underline underline-offset-4" href={MUDRA.apply.url} target="_blank" rel="noopener noreferrer">{MUDRA.apply.label}</a>.</p>
            {tarunAsked(s) && tick('fld-tarun', 'The borrower has taken and repaid a Tarun loan', !!s.tarunRepaid, (x, tarunRepaid) => ({ ...x, tarunRepaid }), `Only then Tarun Plus, above ₹${tidyAmount(String(MUDRA.levels[MUDRA.levels.length - 2].upTo))}.`)}
          </div>}
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {amount('fld-tl-amount', 'Term loan you will ask for', s.loan.amount, (x, t) => ({ ...x, loan: { ...x.loan, amount: t } }))}
            {percent('fld-tl-rate', 'Interest rate (% a year)', s.loan.ratePct, (x, ratePct) => ({ ...x, loan: { ...x.loan, ratePct } }), '%')}
            {/* The repayment after the holiday, in years, both ways (MODE3): its instalments follow from how it is repaid. */}
            {percent('fld-years', 'Repayment period after the holiday (years)', s.years ?? '', (x, years) => ({ ...x, years }), 'years')}
            {pro && !out.has('subsidy') && amount('fld-subsidy', 'Capital subsidy, if any', s.subsidy, (x, subsidy) => ({ ...x, subsidy }), undefined, PRO0)}
            {pro && amount('fld-unsecured', 'Unsecured loans, if any', s.unsecured, (x, unsecured) => ({ ...x, unsecured }), undefined, PRO0)}
            {pro && amount('fld-cashAtStart', 'Your own money kept in the business, if any', s.cashAtStart ?? '', (x, cashAtStart) => ({ ...x, cashAtStart }),
              'Cash at the start, beyond your share of the project.', OPTIONAL)}
          </div>
          {pro && s.salesBy === 'expansion' && <div id="rep-running" class="mt-4 pro-slot"><RunningLoans running={s.running} kept={s.existingEmis} onDone={(cards) => update((x) => ({ ...x, running: cards }))} /></div>}
          </Group>
          <Group id="loan">
          {/* Professional adds the month the loan is drawn and the holiday, each filled with what is assumed (D-UX-112, D-UX-174). */}
          {pro && <div class="mt-4 grid gap-4 @md:grid-cols-2">
            <TextField id="fld-tl-disbursed" label="Month the loan is first drawn" type="month" value={s.loan.disbursed} pro byDefault={ASSUMED_IN.drawn()} keepBlank hint={reasonOf('simpleDrawn')}
              said={s.loan.disbursed.trim() ? (parseMonth(s.loan.disbursed) ? monthText(parseMonth(s.loan.disbursed) as string) : 'Not understood. Type 2026-04 or Apr 2026.') : undefined}
              onCommit={(disbursed) => update((x) => ({ ...x, loan: { ...x.loan, disbursed } }))} />
            <TextField id="fld-tl-moratorium" label="Holiday before the first instalment (months)" unit="months" pro byDefault={holidayAssumed(s)} keepBlank
              hint={mark('fld-tl-moratorium', holidayAssumed(s) ? reasonOf('simpleMoratorium') : W.holidayOpen)} inputMode="decimal" value={s.loan.moratoriumMonths} invalid={bad(s.loan.moratoriumMonths, plainOf)}
              said={notUnderstood(s.loan.moratoriumMonths, plainOf, 'a number, like 6')} onCommit={(moratoriumMonths) => update((x) => ({ ...x, loan: { ...x.loan, moratoriumMonths } }))} />
          </div>}
          {period && parts && <PeriodStrip parts={parts} checks={period.checks} />}
          {/* A choice Professional adds stands at what is assumed until another is picked; picking the assumed one keeps nothing. */}
          {pro && <ProSlot id="fld-tl-repayment" mine={!!s.loan.repayment && s.loan.repayment !== ASSUMED_IN.repayment} reason={reasonOf('simpleRepaid')}
            onBack={() => update((x) => ({ ...x, loan: { ...x.loan, repayment: undefined } }))}>
            <Choice name="fld-tl-repayment" legend="How it is repaid" options={REPAYMENT_CHOICES} value={s.loan.repayment ?? ASSUMED_IN.repayment}
              onChange={(repayment) => update((x) => ({ ...x, loan: { ...x.loan, repayment: repayment === ASSUMED_IN.repayment ? undefined : repayment } }))} />
          </ProSlot>}
          {pro && !out.has('holidayInterest') && <ProSlot id="fld-tl-holiday-interest" mine={!!s.loan.holidayInterest && s.loan.holidayInterest !== ASSUMED_IN.holidayInterest} reason={reasonOf('holidayInterest')}
            onBack={() => update((x) => ({ ...x, loan: { ...x.loan, holidayInterest: undefined } }))}>
            <Choice name="fld-tl-holiday-interest" legend="Interest in the holiday" options={HOLIDAY_INTEREST_CHOICES} value={s.loan.holidayInterest ?? ASSUMED_IN.holidayInterest}
              onChange={(holidayInterest) => update((x) => ({ ...x, loan: { ...x.loan, holidayInterest: holidayInterest === ASSUMED_IN.holidayInterest ? undefined : holidayInterest } }))} />
          </ProSlot>}
          {/* Under Mudra there is no step for security: CGFMU's fee stands with the loan. */}
          {pro && g && s.scheme === 'mudra' && feeBox}
          </Group>
        </>)}
        {stepOf('security', <>
          <Choice name="fld-security" legend="What backs the loan besides the project's own assets?" quiet options={SECURITY_CHOICES} value={s.security}
            onChange={(security) => update((x) => ({ ...x, security }))} />
          <ExampleHint id="fld-security" class="mt-1" />
          {withProperty(s) && <div class="mt-4 grid gap-4 @md:grid-cols-2">{collateralBox()}</div>}
          {s.security === 'hybrid' && hybridBack}
          {pro && g === 'cgtmse' && <ProSlot id="fld-concessions" mine={(s.concessions ?? []).some(Boolean)} reason={W.noConcession} onBack={() => update((x) => ({ ...x, concessions: undefined }))}>
            <fieldset id="fld-concessions">
              <legend class="font-medium text-ink">Concessions that apply, each {CGTMSE.concessionPct}% off the fee</legend>
              {CGTMSE.groups.map((t, k) => <Fragment key={k}>{tick(`fld-concession-${k}`, t, !!s.concessions?.[k], (x, v) => ({ ...x, concessions: CGTMSE.groups.map((_, i) => (i === k ? v : !!x.concessions?.[i])) }))}</Fragment>)}
            </fieldset>
          </ProSlot>}
          {pro && g && feeBox}
        </>)}
        {stepOf('wc', <Group id="wc">
          <Choice name="fld-wcBy" legend="The working-capital limit (cash credit)" quiet options={WC_CHOICES} value={by} columns
            onChange={(wcBy) => update((x) => ({ ...x, wcBy }))} />
          <ExampleHint id="fld-wcBy" class="mt-1" />
          {wbars && by === 'worked' ? <div data-testid="rep-worked" class="mt-3 max-w-md">
            <p class="sr-only">{barsSaid}</p>
            <div aria-hidden="true"><AmountBars unit={wbars.unit} rows={wbars.rows} /></div>
          </div> : worked && <p data-testid="rep-worked" class="mt-2 text-ink">{worked}</p>}
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {by === 'typed' && amount('fld-wcLimit', 'Working-capital limit you will ask for', s.wcLimit, (x, wcLimit) => ({ ...x, wcLimit }))}
            {pro && by !== undefined && by !== 'none' && !out.has('wcRate') && percent('fld-wcRate', 'Its interest rate (% a year)', s.wcRate, (x, wcRate) => ({ ...x, wcRate }), '%', undefined, reasonOf('simpleWcRate'),
              { pro: true, byDefault: s.loan.ratePct.trim() || undefined, keepBlank: true })}
          </div>
          {/* BAL1: the three days side by side, never two and one alone under them. */}
          {pro && <div class="mt-4 grid gap-4 @md:grid-cols-3">
            {(['stock', 'debtors', 'creditors'] as const).map((k) => <Fragment key={k}>
              {percent(`fld-days-${k}`, `Days of ${k}`, s.days[k], (x, t) => ({ ...x, days: { ...x.days, [k]: t } }), 'days', EMPTY.days[k], undefined, PRO)}
            </Fragment>)}
          </div>}
          {/* SIM22e: under a limit typed, what the days would support, drawn once; the sentence is read aloud and printed on the paper. */}
          {beside && wbars && <div data-testid="rep-beside" class="mt-4 max-w-md">
            <p class="sr-only">{beside}</p>
            <div aria-hidden="true"><AmountBars unit={wbars.unit} rows={wbars.rows} />
              <p class="mt-2 text-ink">Yours, as typed: ₹{tidyAmount(s.wcLimit)}.</p></div>
          </div>}
          {p.aboveGap && (() => { const v = aboveGapView(p.aboveGap); return <div data-testid="rep-above-gap-flag" class="mt-4 max-w-md">
            <AmountBars unit={v.unit} rows={v.rows} />
            <p data-testid="rep-above-gap-line" class="mt-2 text-ink">{v.line}</p>
          </div>; })()}
        </Group>)}
        {stepOf('sales', <Group id="operations">
          {pro && <ProSlot id="fld-salesBy" mine={s.salesBy !== ASSUMED_IN.salesBy(s)} reason={W.salesByWhy(s.purpose === 'grow')} onBack={() => update((x) => ({ ...x, salesBy: ASSUMED_IN.salesBy(x) }))}>
            <Choice name="fld-salesBy" legend="Sales come from" options={SALES_BY} value={s.salesBy} columns
              onChange={(salesBy) => update((x) => ({ ...x, salesBy }))} />
          </ProSlot>}
          {pro && out.has('scheme:pmegp') && s.scheme === 'pmegp' && <p data-testid="rep-pmegp-set-aside" class={`mt-2 ${HINT}`}>{W.pmegpSetAside}</p>}
          {/* Sales typed, or today's beside a new line: asked both ways once sales come that way (MODE3). */}
          {s.salesBy !== 'drivers' && <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {amount('fld-sales', s.salesBy === 'expansion' ? 'Today\'s sales in a full first year' : 'Sales in a full first year', s.sales, (x, sales) => ({ ...x, sales }),
              s.salesBy === 'expansion' ? 'What the business sells now, every month of each year, without the new line.' : undefined)}
            {percent('fld-salesGrowth', s.salesBy === 'expansion' ? 'Today\'s sales: growth a year (%)' : 'Sales: growth a year (%)', s.salesGrowth, (x, salesGrowth) => ({ ...x, salesGrowth }), '%')}
          </div>}
          {/* One line per product or service (D-UX-109): what it is, how many a month at full running, its price; they add up to sales. */}
          {s.salesBy !== 'typed' && <>
            {s.products.map((pr, k) => {
              const set = (f: keyof typeof pr) => (x: ReportState, t: string) => ({ ...x, products: x.products.map((q, i) => (i === k ? { ...q, [f]: t } : q)) });
              const u = soldBy(pr.unit);
              return <fieldset key={k} data-testid={`rep-product-${k}`} class="mt-4">
                <legend class="font-medium text-ink">{s.salesBy === 'expansion' ? (s.products.length > 1 ? `The new line: product or service ${k + 1}` : 'What the new line sells')
                  : s.products.length > 1 ? `Product or service ${k + 1}` : 'What it sells'}</legend>
                {/* What it is sold by (OR6): the count and the price take its words; it changes no sum. */}
                <div class="mt-2 grid gap-4 @md:grid-cols-2">
                  {hinted(`fld-product-${k}-name`, <TextField id={`fld-product-${k}-name`} label="What it is" value={pr.name} onCommit={(t) => update((x) => set('name')(x, t))} />)}
                  {hinted(`fld-product-${k}-unit`, <SelectField id={`fld-product-${k}-unit`} label="Sold by" value={u.id} options={UNIT_PICKS} onChange={(t) => update((x) => set('unit')(x, t))} />)}
                  {percent(`fld-product-${k}-units`, `How many ${u.many} a month at full running`, pr.units, set('units'))}
                  {amount(`fld-product-${k}-price`, `Price ${u.per}`, pr.price, set('price'))}
                </div>
                {k > 0 && <button type="button" data-testid={`rep-product-remove-${k}`} class="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12"
                  onClick={() => update((x) => ({ ...x, products: x.products.filter((_, i) => i !== k) }))}>Remove this line</button>}
              </fieldset>;
            })}
            <button type="button" data-testid="rep-product-add" class="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12"
              onClick={() => update((x) => ({ ...x, products: [...x.products, NO_PRODUCT] }))}>Add another product or service</button>
          </>}
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {hinted('fld-sellFrom', <TextField id="fld-sellFrom" label="When will you start selling?" type="month" value={s.sellFrom ?? ''}
                hint={pro ? W.holiday : W.holidayTill}
                said={s.sellFrom?.trim() ? (parseMonth(s.sellFrom) ? monthText(parseMonth(s.sellFrom) as string) : 'Not understood. Type 2027-03 or Mar 2027.') : undefined}
                onCommit={(sellFrom) => update((x) => ({ ...x, sellFrom }))} />)}
            {pro && s.salesBy !== 'typed' && <>
              <TextField id="fld-utilisation" label={s.salesBy === 'expansion' ? 'The new line\'s use by year (%)' : 'Use of the capacity by year (%)'} unit="%" pro byDefault={EMPTY.utilisation || undefined}
                hint={mark('fld-utilisation', 'One a year from the first sales, like 60, 70, 80; the last holds after.')} value={s.utilisation} onCommit={(utilisation) => update((x) => ({ ...x, utilisation }))} />
              {percent('fld-priceGrowth', s.salesBy === 'expansion' ? 'The price: growth a year once the line is full (%)' : 'The price: growth a year (%)', s.priceGrowth, (x, priceGrowth) => ({ ...x, priceGrowth }), '%', EMPTY.priceGrowth, undefined, PRO)}
            </>}
          </div>
        </Group>)}
        {stepOf('costs', <Group id="running">
          <div class="mt-4 grid gap-4 @md:grid-cols-2">
            {hv ? sum('rep-variable-sum', hv) : percent('fld-variablePct', 'Materials and other variable costs (% of sales)', s.variablePct, (x, variablePct) => ({ ...x, variablePct }), '%')}
            {/* A month's figure, both ways; a year's figure kept from before shows by the month and stands until it is typed over (`canon`). */}
            {hf ? sum('rep-fixed-sum', hf) : amount('fld-fixedMonth', 'Fixed costs a month', fixedMonthText(s), (x, t) => (t === fixedMonthText(x) ? x : { ...x, fixedMonth: t, fixed: '' }), 'Salaries, rent and other overheads.')}
            {/* DRAW (D-POL-52): a proprietor's drawings, asked in both modes: the one question a proprietor adds (rule 17). Beside the
                business's own costs, once what it does and sells is known (REPORT9, ledger UX-20.11: never on the first step). */}
            {s.borrower === 'proprietor' && amount('fld-drawings', 'What you take from the business a month to live on', s.drawings ?? '', (x, drawings) => ({ ...x, drawings }),
              '0 if none. It comes out of the business’s cash before the loan is paid.')}
            {pro && percent('fld-fixedGrowth', 'Fixed costs: growth a year (%)', s.fixedGrowth, (x, fixedGrowth) => ({ ...x, fixedGrowth }), '%', undefined, reasonOf('simpleFixedGrowth'),
              { pro: true, byDefault: ASSUMED_IN.fixedGrowth || undefined, keepBlank: true })}
          </div>
          {pro && <fieldset id="rep-heads" class="mt-6 pro-slot">
            <legend class="font-medium text-ink">Costs by head, if you have them</legend>
            <p class={`mt-1 ${HINT}`}>{W.heads}</p>
            <div class="mt-2 grid gap-4 @md:grid-cols-2">
              {COST_HEADS.variable.map((h) => <Fragment key={h.id}>{percent(`fld-head-${h.id}`, `${h.label} (% of sales)`, s.heads?.variable?.[h.id] ?? '',
                (x, t) => ({ ...x, heads: { ...x.heads, variable: { ...x.heads?.variable, [h.id]: t } } }), '%', undefined, 'hint' in h ? h.hint : undefined)}</Fragment>)}
              {COST_HEADS.fixed.map((h) => <Fragment key={h.id}>{amount(`fld-head-${h.id}`, `${h.label} a month`, s.heads?.fixed?.[h.id] ?? '',
                (x, t) => ({ ...x, heads: { ...x.heads, fixed: { ...x.heads?.fixed, [h.id]: t } } }))}</Fragment>)}
            </div>
          </fieldset>}
        </Group>)}
        {stepOf('words', <>
          {/* The write-up is the document's own words, counted with them outside rule 17's ceiling (it sat in the download before NEW2). */}
          <div id="read"><Read s={s} p={p} update={update} /></div>
          <div id="words"><Words s={s} update={update} /></div>
          {/* The cover's facts last (POL7, UX-32 §6): the business's name and address are for the paper, asked once the figures stand. */}
          <Facts s={s} update={update} pro={pro} />
          {/* The cover drawn from what the business makes, once it has a name to put under it (COVER1). */}
          <CoverPick s={s} update={update} paper={paper} />
        </>)}
        {stepOf('check', <>
          <Result s={s} p={p} cv={cv} update={update} use={use} useWay={useWay} useRepay={useRepay} useFix={useFix} toField={toField} toCollateral={toCollateral}
            state={ok ? 'done' : checked ? 'lapsed' : 'open'} top={answerEl} assumed={assumedRows}>
          <Download s={s} p={p} ok={ok} lapsed={!!checked && !ok} onConfirm={confirm} onLevel={(level) => setS((x) => ({ ...x, level }))}
            sample={<Sample paper={paper} pages={pages} open={open} onOpen={openPaper} />} />
          {/* The statements on the screen only once the pages are open (PAY1; ?paper=open for now): locked, the report is not
              shown whole to be copied (Rahul's review of NEW2, point 1). */}
          {open && p.view && (ok || seen) && p.view.tables.map((t) => <ReportTable key={t.id} t={t} />)}
          <How><p>{SHARED.twice}</p><p>{W.bars}</p></How>
          </Result>
        </>)}
      </div>
      {/* The way on, under the step: Continue names the empty boxes first; Back; the report so far. On the check, the files. */}
      {/* Its height is measured whenever it is drawn, for the sliders' score pinned just above it (barHeight, SIM0). */}
      <div data-builder-bar ref={barHeight} class="builder-bar">
        {step === 'check' && <BarStatus s={s} p={p} />}
        {step !== 'check' && empties.length > 0 && <Empties list={empties} onGo={toEmpty} testid="rep-empty" />}
        <div class="mt-1.5 flex flex-wrap items-center gap-2">
          {back && <button type="button" data-testid="rep-back" class={BUTTON} onClick={() => go(back.id)}>{GO.back}</button>}
          {step !== 'check' && <button type="button" data-testid="rep-peek" class={BUTTON} onClick={see}>See the report</button>}
          {/* The report sample beside the way to the files (Rahul's review of the check, 16-11-2026, point 1). */}
          {step === 'check' && p.view && !p.blocked && may.report(flow) && <button type="button" data-testid="rep-sample" data-flow-report class={BUTTON} onClick={openPaper}><span>View<span class="max-sm:hidden"> report</span> sample</span></button>}
          {step === 'check' && p.view && !p.blocked && may.report(flow) && <button type="button" data-testid="rep-get" data-flow-report class={`ml-auto ${NEXT}`} onClick={toDownload}>{ok ? 'Download' : 'Get the report'}</button>}
          {next && <button type="button" data-testid="rep-next" class={`ml-auto ${NEXT}`} onClick={() => setPush((n) => n + 1)}>{warned === step ? GO.anyway : GO.next}</button>}
        </div>
      </div>
      </div>
    </div>
    <dialog ref={peek} data-testid="rep-peek-sheet" aria-labelledby="peek-h" class="peek" onClose={() => { setView('companion'); setLarge(false); }}>
      <div class="peek-head">
        <h2 id="peek-h" class="mr-auto font-medium text-ink">{view === 'paper' ? (open ? 'Your report so far' : 'Report sample') : 'Your report'}</h2>
        {view === 'paper' && <button type="button" data-testid="rep-peek-outline" class={BUTTON} onClick={() => setView('companion')}>Outline</button>}
        {view === 'paper' && <button type="button" data-testid="rep-peek-size" class={BUTTON} aria-pressed={large} onClick={() => setLarge(!large)}>Larger</button>}
        <button type="button" data-testid="rep-peek-close" class={NEXT} onClick={() => peek.current?.close()}>Back to the questions</button>
      </div>
      {view === 'paper'
        ? <div data-paper-scroll class="peek-body"><div class={`peek-paper${large ? ' peek-large' : ''}`} onClick={zoom}>{sheets}</div></div>
        : <div class="peek-body">{companion}</div>}
    </dialog>
  </div></ExampleScope></>;
}

const head = (label: string, key: string | number) => <p key={key} class={`pt-2 text-xs font-semibold tracking-wide uppercase ${MUTED}`}>{label}</p>;
const line = (label: string, value: string | undefined, kind: ViewRow['kind'], key: string | number, memo?: boolean) =>
  <p key={key} class={`flex justify-between gap-3 py-0.5 ${memo ? `pl-3 text-xs ${MUTED}` : `text-ink ${kind ? 'font-semibold' : ''}`}`}><span>{label}</span><span class="text-right num">{value}</span></p>;

/** One of the report's tables as paper, its years across from 640 px; below, a card a year naming its rows (review finding 7,
 * docs/DESIGN.md, Table). The repayment's rows are its years, so a card a row; a table of one column stays a table. */
function ReportTable({ t }: { t: ViewTable }) {
  if (t.id === 'dscr') return <DscrYears t={t} />;
  const byRow = t.first === 'Year', cards = t.columns.length > 1;
  return <details open={t.id === 'cost' || t.id === 'finance'} class="paper mt-4 rounded-card">
    <summary class="flex min-h-11 cursor-pointer items-center px-4 py-2 font-medium text-ink">{t.title}</summary>
    <div class={`overflow-x-auto px-4 pb-4 ${cards ? 'max-sm:hidden' : ''}`} tabIndex={0} role="region" aria-label={t.title}>
      <TableGrid t={t} />
    </div>
    {cards && byRow && <YearRows t={t} />}
    {cards && !byRow && <div class="space-y-3 px-4 pb-4 text-sm sm:hidden">
      {t.columns.map((c, k) => <div key={c} data-testid={`rep-${t.id}-card-${k}`} class="rounded-card border border-line bg-field px-4 py-3">
        <p class="font-medium text-ink">{c}</p>
        <div class="mt-1">{t.rows.map((r, i) => (r.kind === 'head' ? head(r.label, i) : line(r.label, r.values[k], r.kind, i, r.memo)))}</div>
      </div>)}
    </div>}
  </details>;
}

/** A table a row a year on a phone (the schedule): its words once, in a header the years line up under; each row only its
 * figures, each named for a screen reader (FLOW1, Rahul 28-11-2026: "the word balance in every line"). */
function YearRows({ t }: { t: ViewTable }) {
  const cols = { gridTemplateColumns: `4.2rem repeat(${t.columns.length}, minmax(0, 1fr))` };
  return <div class="px-4 pb-4 text-sm sm:hidden">
    <div role="presentation" aria-hidden="true" style={cols} class="grid items-end gap-x-2 border-b border-line pb-1.5 text-xs font-medium text-ink-muted">
      <span>{t.first}</span>{t.columns.map((c) => <span key={c} class="text-right">{c}</span>)}
    </div>
    <div class="divide-y divide-line/60">
      {t.rows.map((r, i) => <div key={i} data-testid={`rep-${t.id}-card-${i}`} style={cols} class="grid items-baseline gap-x-2 py-2 num text-ink">
        <span class="font-medium">{r.label}</span>
        {t.columns.map((c, k) => <span key={c} class="text-right"><span class="sr-only">{c} </span>{r.values[k] ?? '—'}</span>)}
      </div>)}
    </div>
  </div>;
}

/** A table's rows under its columns, as a project report sets them out. */
function TableGrid({ t }: { t: ViewTable }) {
  const cols = t.columns.length + 1;
  return <table data-testid={`rep-${t.id}`} class="w-full border-collapse text-sm">
    <thead><tr class="border-b border-line">
      <th scope="col" class="py-2 pr-3 text-left font-medium text-ink-muted">{t.first}</th>
      {t.columns.map((c) => <th key={c} scope="col" class="px-2 py-2 text-right font-medium whitespace-nowrap text-ink-muted">{c}</th>)}
    </tr></thead>
    <tbody>
      {t.rows.map((r, i) => r.kind === 'head'
        ? <tr key={i}><th colSpan={cols} scope="colgroup" class="pt-3 pb-1 text-left text-xs font-semibold tracking-wide text-ink-muted uppercase">{r.label}</th></tr>
        : <tr key={i} class={`border-b border-line ${r.kind ? 'border-t border-t-ink/25' : ''}`}>
          <th scope="row" class={`min-w-48 py-1.5 pr-3 text-left ${r.memo ? `pl-4 font-normal ${MUTED}` : `${r.kind ? 'font-semibold' : 'font-normal'} text-ink`}`}>{r.label}</th>
          {r.values.map((x, k) => <td key={k} class={`px-2 py-1.5 text-right whitespace-nowrap num ${r.memo ? MUTED : `${r.kind ? 'font-semibold' : ''} text-ink`}`}>{x}</td>)}
        </tr>)}
    </tbody>
  </table>;
}

/**
 * The DSCR year by year as the DSCR itself draws it (TWIN3, the shared part): a year's cash against its debt service on
 * a card, a turn of the wheel to the next year, the Total last; on a wide screen the years side by side a tap away.
 * Every figure is the engine's row as the paper prints it; the average without the last part year (D-POL-25) goes under
 * the Total's card.
 */
function DscrYears({ t }: { t: ViewTable }) {
  const [dscr, ...also] = t.rows.filter((r) => r.kind === 'ratio');
  const lines = t.rows.filter((r) => r.kind !== 'ratio' || r === dscr);
  const items: YearItem<ViewRow>[] = t.columns.map((c, k) => {
    const all = c === 'Total';
    return {
      key: all ? 'total' : c, lines, at: (l) => l.values[k] ?? '', n: (l) => l.n?.[k],
      tile: { r: dscr?.values[k] ?? '', ...(all ? { name: Y.allYearsShort } : {}) },
      ...(all ? { head: Y.allYears } : {}),
      after: all && also.length > 0 ? <dl class="mt-3 grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1 px-1 text-sm num">
        {also.map((r) => [<dt key={`t${r.label}`} class={MUTED}>{r.label}</dt>, <dd key={`d${r.label}`} class="text-right font-semibold text-ink">{r.values[k]}</dd>])}
      </dl> : undefined,
    };
  });
  return <YearByYear pre="rep-dscr-" title={t.title} sub={Y.sum} items={items} start="total" space="mt-4">
    <SideBySide label={t.title}><TableGrid t={t} /></SideBySide>
  </YearByYear>;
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
function Result({ s, p, cv, update, use, useWay, useRepay, useFix, toField, toCollateral, state, assumed, top, children }: {
  s: ReportState; p: ReportPreview; cv?: CarryView; update: Update; use: (l: Levers) => void; useWay: (w: WorkCard) => void; useRepay: (r: RepayRow) => void;
  useFix: (c: FixCard) => void; toField: (id: string) => (e: Event) => void; toCollateral: (e: Event) => void;
  state: CheckState; assumed: Assumption[];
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
  // The figure being changed in place (D-UX-372): on a phone the rest of the page dims to it; a tap outside finishes it.
  const [editing, setEditing] = useState<string>();
  // Fine-tune's "Choose the benchmarks": the table's benchmarks stand out a moment as what to tap, until one is.
  const [bm, setBm] = useState(false);
  useEffect(() => { if (!bm) return; const t = setTimeout(() => setBm(false), 4000); return () => clearTimeout(t); }, [bm]);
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
  const toBenchmarks = (e?: Event) => {
    e?.preventDefault(); setBm(true);
    afterDraw(() => {
      const t = document.getElementById('benchmarks');
      t?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      t?.focus({ preventScroll: true });
    });
  };
  // Met on the project's own assets, the cover reads once: no note, no ask (UX5b, the critic's finding 3).
  const collateral = (c: CheckRow) => (p.collateralNote || (!s.collateral.trim() && s.scheme !== 'mudra' && c.verdict !== 'meets')) && <p data-testid="rep-collateral-note" class={HINT}>
    {p.collateralNote}{!s.collateral.trim() && s.scheme !== 'mudra' && <>{p.collateralNote ? ' ' : ''}<a href="#fld-collateral" data-testid="rep-to-collateral" onClick={toCollateral}
      class="text-link underline underline-offset-4">Type its market value</a>.</>}</p>;
  // What the scheme and the guarantee add, once (CHECK1), beside the scheme in the summary's business section.
  const schemeNotes = figures && scheme.length > 0 && <dl data-testid="rep-scheme" class="mt-3 space-y-2 border-t border-line pt-3 text-sm">{scheme.map((k) => <div key={k.label}>
    <dt class="text-ink-muted">{k.label}</dt>
    <dd class="font-medium num text-ink">{k.value}</dd>
    <dd class={HINT}>{k.note}</dd>
  </div>)}</dl>;
  // On a phone the answer heads the page; from 1024 px it heads the "Your report" panel beside it (`top` is then empty).
  return <section id="report" aria-labelledby="report-h" class="mt-4" data-editing={editing ? '' : undefined}>
    <h2 id="report-h" tabIndex={-1} class="sr-only">The project report</h2>
    {top && <div class="check-answer">{top}</div>}
    <div class="check-main">
      {figures && <Summary s={s} p={p} update={update} state={state} assumed={assumed} open={editing} setOpen={setEditing}
        live={<Live cv={cv} work={verdict?.work} />} scheme={schemeNotes} toStep={toField} />}
      {figures && verdict && p.checks && <Ratios s={s} p={p} update={update} head={verdict.head} w={w} emphasis={bm} setEmphasis={setBm} collateral={collateral} />}
      {/* MEND1: while the report misses, the sliders sit in Make it work, under the plans and their locks; once it works,
          in Try it, still the borrower's to tune. */}
      {ask && <Work s={s} p={p} w={w} waiting={work?.on !== wbase} repay={repay} useWay={useWay} useRepay={useRepay} useFix={useFix} toField={toField}
        locks={locks} setLocks={setLocks} tune={figures && <Tune s={s} p={p} base={base} ways={ways} update={update} use={use} toBenchmarks={toBenchmarks} locks={locks} />} />}
      {/* One place to try things (POL7, UX-32 §6): the report with things worse, cases of your own and the sliders, under one
          head after the fixes; each nothing to the report until it is used. */}
      {figures && <section id="try-it" data-testid="rep-try" aria-labelledby="try-it-h" class="mt-12">
        <h3 id="try-it-h" class="text-title text-ink">Try it</h3>
        <p class={`max-w-prose ${HINT}`}>See how the report holds if things go worse, try cases of your own, or move the figures yourself. Nothing here changes your report until you use it.</p>
        {p.checks && <WhatIf s={s} room={room} names={Object.fromEntries(p.checks.map((c) => [c.id, c.label]))} />}
        {p.checks && <Scenarios list={s.scenarios ?? []} view={scView} head="h4" onChange={(l) => update((x) => ({ ...x, scenarios: l }))} />}
        {!ask && <Tune s={s} p={p} base={base} ways={ways} update={update} use={use} toBenchmarks={toBenchmarks} />}
      </section>}
      {/* The loan's life (O2), as the DSCR draws it: what it costs, the balance falling, each payment's split, the years. */}
      {figures && p.schedule && <div id="loan-life"><Schedule sch={p.schedule} /></div>}
      {/* Every ratio, year by year (RATIOS): chapter 8's table on the papers, drawn. */}
      {figures && p.ratios && <RatioYears rows={p.ratios} id="ratios-years" testid="rep-ratio-years" title="Every ratio, year by year"
        lede="How the business stands each year: what it owes against what it owns, what it earns, how fast its money turns, and where it breaks even." />}
      {children}
    </div>
  </section>;
}

/** The check page's parts as links, under the answer in the "Your report" panel on a desktop. */
function partsOf(p: ReportPreview) {
  return [
    { id: 'check', label: 'Your figures' }, { id: 'benchmarks', label: 'The benchmark ratios' },
    ...(mendable(p) ? [{ id: 'make-it-work', label: W.work }] : []), { id: 'try-it', label: 'Try it' },
    ...(p.ratios?.length ? [{ id: 'ratios-years', label: 'Every ratio, year by year' }] : []), { id: 'download', label: 'Download' },
  ];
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
  const v = p.view, figures = !!v && !p.blocked, verdict = verdictOf(p), own = figures && !p.needs.length ? docNeeds(s.doc, s.words) : [];
  const result = p.blocked ? 'blocked' : p.needs.length ? 'provisional' : 'ready', ask = mendable(p);
  const pending = s.pending ? pendingOf(s)[s.pending] : undefined;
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
      {/* The answer as paper (Rahul, 15-11-2026): the largest loan, then the verdict in a word with the why below, then
          what to keep ready. One tone a meaning, never green under a miss. */}
      <div class="paper shadow-paper rounded-card p-4 sm:p-6 lg:p-6">
        {/* In the DSCR's headline type (UX-19.4): the question muted, the verdict its large word (the tick alone marks
            "Works", Rahul, 16-11-2026), the largest loan the sentence; its bar under it. "Scroll to find out" only under a
            miss: it leads to the reasons, then Make it work. The word alone is the verdict the answer bar looks for: the
            whole headline, sentence and all, kept it "in view" too long and faded the bar's own verdict out under a reader. */}
        {verdict && <Headline q={W.asked} level={3} testid={`${p.misses ? 'rep-misses' : 'rep-verdict'}-work`} state={verdict.work.startsWith('Does not') ? 'short' : 'carries'}
          answered attrs={{ 'data-answer': true }}>
          <b data-verdict-head class={verdict.work.startsWith('Does not') ? 'text-bad' : undefined}>{verdict.work === 'Works' && <WordTick />}{wordHead(verdict.work)}</b>
          {wordRest(verdict.work) && <span class="ans-rest"><span class="sr-only">:</span>{wordRest(verdict.work)}</span>}
          {cv && <><span class="sr-only">. </span><span data-testid="rep-carry-line"><Fig text={cv.line} /></span></>}
        </Headline>}
        {verdict && figures && p.checks && verdict.work.startsWith('Does not') && <a href="#benchmarks" data-testid="rep-to-ratios" class="mt-1 inline-block py-0.5 text-sm text-link underline underline-offset-4">Scroll to find out<span aria-hidden="true"> ↓</span></a>}
        {cv && <Carries c={cv} ready={false} said={!!verdict} add={() => update((x) => ({ ...x, loan: { ...x.loan, holidayInterest: 'added' } }))} />}
        {/* The project's worth beside the largest loan (NPV1): its value at the loan's rate and its return, then the
            promoters' own return; the table is in the pages, 6.5. */}
        {figures && pro && (p.worthTiles ? <WorthTiles w={p.worthTiles} /> : p.worth && <p data-testid="rep-worth" class={`-mt-2 mb-4 text-sm ${MUTED}`}>{p.worth}</p>)}
        {cv?.keepReady && <p data-testid="rep-carry-ready" class="mt-2 font-medium text-warn">{cv.keepReady}</p>}
        {ask && <a href="#make-it-work" data-testid="rep-to-work" class={`mt-3 inline-flex items-center ${FILLED}`} onClick={toWork}>{W.toWork}</a>}
        {(!figures || p.needs.length > 0 || own.length > 0) && <Counter id="rep-status" result={result} text={v ? docStatus(s, p) : statusText(p)} rule={!verdict} answer={!verdict}
          class={verdict ? 'mt-3' : ''} plain={!!verdict} go={goOf(s, p, toBox, ok)}>
          {/* One child, so the status stays one line when nothing is left (Counter reads any child as a list). */}
          {p.needs.length > 0 ? <ul data-testid="rep-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{p.needs.map((n) => {
            const b = boxOf(n);
            return <li key={n}>{b ? <a href={`#${b[1]}`} onClick={toBox(n)} class="inline-flex min-h-6 items-center text-link">{n}</a> : n}</li>;
          })}</ul> : own.length > 0 && <ul data-testid="rep-doc-left" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{own.map(docItem)}</ul>}
        </Counter>}
        {p.blocked && <p role="alert" class={`mt-3 ${answerRule(true)} text-ink`}>{p.blocked}</p>}
        {p.ready && <p data-testid="rep-idc-ready" class="mt-3 text-sm text-ink">{p.ready}</p>}
        {p.beforeSale && <p data-testid="rep-before-sale" class="mt-3 text-sm text-ink">{p.beforeSale}</p>}
        {p.flags.length > 0 && <ul data-testid="rep-flags" class="mt-3 list-disc space-y-0.5 pl-5 text-sm text-warn">{p.flags.map((n) => <li key={n}>{n}</li>)}</ul>}
      </div>
  </>;
}

/** The project's worth under the largest loan (Rahul's review of the check, 16-11-2026, point 7; his second look the same
 * day: the tiles read as a first draft, boxed and indented, the third alone on a row): a ruled line each on a phone, the
 * name and its term left, the figure right; three across a wider panel, split by hairlines. A figure not given says why. */
function WorthTiles({ w }: { w: NonNullable<ReportPreview['worthTiles']> }) {
  return <div data-testid="rep-worth" class="worth-wrap -mt-1 mb-6">
    <dl class="worth">{w.tiles.map((x) => <div key={x.id} data-testid={`rep-worth-${x.id}`} class="worth-item">
      <dt class="worth-name"><span class="worth-label">{x.label}</span><span class="worth-note">{x.note}</span></dt>
      <dd class={`worth-value ${x.tone === 'bad' ? 'text-bad' : 'text-ink'}`}>{x.value}{x.unit && <span class="worth-unit"> {x.unit}</span>}</dd>
    </div>)}</dl>
    {w.why.map((x) => <p key={x} class={HINT}>{x}</p>)}
  </div>;
}

/** What the business can carry, first (CAP1, docs/CAPACITY-FIRST.md §4 rule 1): the figure beside the loan asked, one bar
 * (the loan carried in ink, the gap to the loan asked dashed, the asked a line, as the ratios' bars) and the tightest
 * year. What closes the gap is "Make it work", said once there (CHECK1). */
function Carries({ c, add, ready = true, said = false }: { c: CarryView; add: () => void; ready?: boolean;
  /** Its line is already the verdict's sentence, in the headline above (UX-19.4): the bar and the why alone here. */
  said?: boolean }) {
  return <div data-testid="rep-carry" class={said ? 'mt-3 mb-4' : 'mb-4'}>
    {!said && <p data-testid="rep-carry-line" class="text-title text-ink">{c.line}</p>}
    <div aria-hidden="true" class="relative mt-2 h-3 rounded-full bg-surface">
      <div class="h-3 rounded-full bg-ink-muted" style={{ width: `${c.share}%` }} />
      {c.gap && <div class="absolute inset-y-0 rounded-full border-2 border-dashed border-ink-muted" style={{ left: `${c.share}%`, width: `${c.asked - c.share}%` }} />}
      <div class="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `calc(${c.asked}% - 2px)` }} />
    </div>
    {c.how.rows.length ? <div data-testid="rep-carry-how"><Cause c={c.how} id="rep-carry" plain /></div>
      : <p data-testid="rep-carry-how" class="mt-1 text-sm text-ink-muted">{c.how.head}</p>}
    {c.passes && <p data-testid="rep-carry-passes" class="mt-1 text-sm font-medium text-ink">{c.passes}</p>}
    {ready && c.keepReady && <p data-testid="rep-carry-ready" class="mt-1 text-sm font-medium text-warn">{c.keepReady}</p>}
    {c.addInterest && <p data-testid="rep-carry-add-interest" class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span class="text-sm text-ink">{c.addInterest.text}</span><span class={`text-sm ${MUTED}`}>{c.addInterest.reach}</span>
      <button type="button" data-testid="rep-carry-use-interest" class={`ml-auto ${BUTTON}`} onClick={add}>{W.use}</button></p>}
  </div>;
}

/** The test ids of a way's card in Make it work, as the site check reads them. */
const WORK_TID = (part: WayPart, id: string) => (part === 'card' ? `rep-work-${id}` : `rep-work-${part}-${id}`);

/** Make it work (OR11d, D-UX-244 to D-UX-253; CHECK1): every way to mend the report in one list, each passing alone
 * (D-UX-352), none marked best (D-UX-229). First the ways that keep the loan as asked, then those that change it, then
 * the mixes of smaller changes (FixIt). "Use this" writes a way into the answers, with an undo; a way's question (the
 * plant's sales, the larger plant's cost) is asked once it is used, at the top of the step (D-UX-252 (1)). */
function Work({ s, p, w, waiting, repay, useWay, useRepay, useFix, toField, locks, setLocks, tune }: {
  s: ReportState; p: ReportPreview; w?: WorkView; waiting: boolean; repay?: RepayRow; useWay: (c: WorkCard) => void; useRepay: (r: RepayRow) => void;
  useFix: (c: FixCard) => void; toField: (id: string) => (e: Event) => void;
  locks: LockId[]; setLocks: (l: LockId[]) => void; tune: ComponentChildren;
}) {
  // MEND1: the count and the cause on the DSCR chart first (one run of the report), then whole plans worked at once.
  const mend = useMemo(() => mendOf(s), [s]);
  const keep = w?.keep ?? [], change = w?.change ?? [], single = keep.length + change.length + (repay ? 1 : 0), kept = keep.length > 0 || !!repay;
  // Each way on Make it work's card (TWIN2); a repayment taken to whole years has the fewest beside it (D-POL-24).
  const ways = (cs: WorkCard[]) => cs.map((c) => ({ id: c.key, title: c.head, text: c.text, notes: c.notes, ...(c.ask ? { ask: c.ask.note } : {}), ...(c.least ? { least: c.least } : {}), c }));
  const list = (cs: WorkCard[], testid: string, children?: ComponentChildren) => <WayList ways={ways(cs)} tid={WORK_TID} use={W.use} testid={testid} class="mt-2"
    onUse={(w) => useWay(w.c)} onLeast={(w) => w.c.least && useWay({ ...w.c, change: w.c.least.change })}>{children}</WayList>;
  return <section id="make-it-work" data-testid="rep-work" tabIndex={-1} aria-labelledby="make-it-work-h" class="mt-8">
    <h3 id="make-it-work-h" class="text-sub text-ink">{W.work}</h3>
    {mend && <MendHead v={mend} />}
    <Locks on={locks} set={setLocks} />
    <FixIt s={s} useFix={useFix} toField={toField} auto locks={locks} />
    {tune}
    {waiting ? <p data-testid="rep-work-wait" role="status" class={`mt-2 ${HINT}`}>{W.workWait}</p> : <>
      {!w && <p data-testid="rep-work-wait" class={`mt-2 ${HINT}`}>{W.workNone}</p>}
      {single > 0 && <h4 data-testid="rep-work-one-h" class="mt-10 text-sub text-ink">{W.oneAlone}</h4>}
      {single > 0 && <p data-testid="rep-work-lead" class="mt-1 text-sm text-ink">{p.misses ? (p.short ? W.workLeadBoth : W.workLead) : W.workLeadCash}</p>}
      {kept && <>
        <h5 data-testid="rep-work-keep-h" class="mt-4 font-medium text-ink">{W.keep}</h5>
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

/** Fine-tune it yourself (CHECK1): what a careful hand may still want, as one list of three, each closed until asked
 * (Rahul's review of the check, 16-11-2026, point 4: the benchmarks read as a heading of their own). The sliders, from
 * the figures as typed (D-UX-182 retired), with the score in view as they move: on a phone the benchmarks sat a screen
 * above the slider that changed them (the owner's note 10). The ways to repay compared (OR5) as cards, the way in use
 * named on the row itself; the benchmarks (BEN1), changed in the ratio table. How far sales can fall (D-UX-50) is in
 * What if now. */
function Tune({ s, p, base, ways, update, use, toBenchmarks, locks = [] }: {
  s: ReportState; p: ReportPreview; base: string; ways?: ReturnType<typeof repaymentView>; update: Update; use: (l: Levers) => void; toBenchmarks: (e: Event) => void;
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
  const cards = (by: 'borrower' | 'lender', title: string) => {
    const cs = plan && b ? plan.cards.filter((c) => c.by === by && !held.has(c.id)) : [];
    return cs.length > 0 && b && <>
      <h5 class="mt-4 text-base font-semibold text-ink">{title}</h5>
      <ul class="mt-1 space-y-2">{cs.map((c) => <PlanLever key={c.id} id={c.id} head={c.head} m={b.moves[c.id]} value={lv[c.id]} set={(n) => move(c.id, n)} />)}</ul>
    </>;
  };
  const mark = (c: CheckRow) => (c.verdict === 'meets' ? ['✓', 'Meets', 'text-good'] : c.verdict === 'misses' ? ['✗', 'Misses', 'text-bad'] : ['–', 'Not read yet', MUTED]);
  const inUse = ways?.rows.find((r) => r.now);
  return <section id="fine-tune" data-testid="rep-tune" aria-labelledby="rep-tune-h" class="mt-8">
    <h4 id="rep-tune-h" class="text-sub text-ink">{W.tune}</h4>
    {/* Always there (Rahul, 15-11-2026): a report that works, by itself or by a way used, is still the borrower's to tune. */}
    <ul class="tune-list mt-3">
    <li><details data-testid="rep-sliders" class="tune-item" open={open} onToggle={(e) => setOpenOn((e.currentTarget as HTMLDetailsElement).open ? base : undefined)}>
      <summary data-testid="rep-levers" class="tune-row"><TuneHead title={W.adjust} sub="Move sales, costs, the loan and its terms, and watch each ratio." /></summary>
      {plan && b && <div data-testid="rep-plan" class="tune-body">
        <p class={HINT}>{W.sliders}</p>
        <TextField id="fld-promotersMost" class="mt-3" label="The most the promoters can bring in all, if known" hint={W.most}
          unit="₹" inputMode="decimal" value={s.promotersMost} tidy={tidyAmount} invalid={bad(s.promotersMost, amountOf)}
          said={notUnderstood(s.promotersMost, amountOf, '10,00,000 or 10 L')} onCommit={(promotersMost) => update((x) => ({ ...x, promotersMost }))} />
        {cards('borrower', 'Your changes')}
        {cards('lender', 'The lender’s, if it agrees')}
        {/* The score, pinned above the page's answer bar while a slider is on the screen: every benchmark's figure as it
            moves, in two or three words each. Only its first line is read out as it changes. */}
        <div data-testid="rep-plan-line" data-pinned-score class="sticky z-[5] mt-3 border-y border-line bg-canvas py-2" style={{ bottom: 'var(--builder-bar-h, 0px)' }}>
          <p data-testid="rep-plan-count" aria-live="polite" class={`text-sm font-medium ${tone(b.works && !b.cash)}`}>With these changes: {b.count}</p>
          {/* The ratio table follows the sliders down (Rahul, 15-11-2026): each benchmark, its figure as they move, ✓ or ✗. */}
          {b.checks && <table class="plan-table mt-1 w-full border-collapse text-xs">
            <thead class="sr-only"><tr><th scope="col">Ratio</th><th scope="col">Benchmark</th><th scope="col">With these changes</th></tr></thead>
            <tbody class="grid grid-cols-1 gap-x-6 sm:grid-cols-2">{b.checks.map((c) => {
              const [sign, said, ink] = mark(c);
              return <tr key={c.id} data-testid={`rep-plan-chip-${c.id}`} class="flex items-baseline gap-2">
                <th scope="row" class={`min-w-0 flex-1 truncate text-left font-normal ${MUTED}`}>{SHORT[c.id] ?? c.label}</th>
                <td class={`num ${MUTED}`}>{c.level.replace(/ or more$/, '+').replace(/ or less$/, ' max')}</td>
                <td class={`w-14 text-right font-medium num ${ink}`}><span class="sr-only">{said}: </span>{c.value ?? '—'}</td>
                <td aria-hidden="true" class={`w-3 ${ink}`}>{sign}</td>
              </tr>;
            })}</tbody>
          </table>}
        </div>
        {b.steps.length > 0 && <ol data-testid="rep-plan-steps" class="mt-3 list-decimal space-y-0.5 pl-5 text-sm text-ink">{b.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
        {b.promoters && <p data-testid="rep-plan-promoters" class={`mt-1 text-sm ${b.over ? 'font-medium text-bad' : 'text-ink'}`}>{b.promoters}</p>}
        {b.still.length > 0 && <ul data-testid="rep-plan-still" class="mt-2 list-disc space-y-0.5 pl-5 text-sm text-bad">{b.still.map((t) => <li key={t}>{keepYears(t)}</li>)}</ul>}
        <p data-testid="rep-plan-limits" class={HINT}>{plan.limits}{plan.atLimit ? ` ${plan.atLimit}` : ''}</p>
        {plan.mudraShort && <p data-testid="rep-mudra-short" class={`mt-2 ${STATE} text-warn`}>{plan.mudraShort}</p>}
        <div class="mt-3 flex flex-wrap gap-2">
          {b.steps.length > 0 && <button type="button" data-testid="rep-plan-use" class={FILLED} onClick={() => use(lv)}>Use these changes</button>}
          {!sameLevers(lv, AS_TYPED) && <button type="button" data-testid="rep-plan-back" class={BUTTON} onClick={() => replan([], AS_TYPED)}>Back to as typed</button>}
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
    {/* The third way in (Rahul, 15-11-2026): the bank's own benchmarks, changed in the ratio table itself. */}
    <li><a href="#benchmarks" data-testid="rep-to-benchmarks" onClick={toBenchmarks} class="tune-row tune-link">
      <TuneHead title="Choose the benchmarks" sub="Your bank’s own levels, set in the ratio table above." /><span class="tune-go" aria-hidden="true">→</span></a></li>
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
      <p class="flex justify-between gap-2 text-sm"><span class="text-ink-muted">Interest over the loan</span><span class="font-medium num text-ink">{r.interest}</span></p>
      <div aria-hidden="true" class="mt-1 h-1.5 rounded-full bg-ink/6"><div class="h-1.5 rounded-full bg-ink-muted" style={{ width: `${(r.interestN / most) * 100}%` }} /></div>
    </div>
    <ul class="mt-3 space-y-1">{r.lines.map((l) => <li key={l.text} class={`flex gap-1.5 text-sm ${l.meets === undefined ? 'text-ink-muted' : tone(l.meets)}`}>
      {l.meets !== undefined && <span aria-hidden="true" class="font-semibold">{l.meets ? '✓' : '✗'}</span>}<span>{l.text}</span></li>)}</ul>
    {r.now ? <p class="way-using"><Tick />Your report uses this way</p>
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

/** The report's first page (D-UX-216): its own facts among the questions, before the check, so none is left unseen. They
 * change no figure, so a change to one does not ask for the check again (`checkKey`). */
function Facts({ s, update, pro }: { s: ReportState; update: Update; pro: boolean }) {
  const f = s.doc, set = (patch: Partial<ReportFacts>) => update((x) => ({ ...x, doc: { ...x.doc, ...patch } }));
  // In the worked example, under each fact it filled: where it comes from in the borrower's papers (EXAMPLE1).
  const ex = useExampleOn();
  const field = (id: keyof ReportFacts, label: string, hint?: string, cls?: string) => {
    const box = <TextField class={cls} id={`fld-rep-${id}`} autoComplete={autofill(id)} label={label} hint={hint} value={f[id]} said={boxSaid(f[id])} invalid={!!boxSaid(f[id])} onCommit={(t) => set({ [id]: t })} />;
    return ex?.hints[`fld-rep-${id}`] ? <div>{box}<ExampleHint id={`fld-rep-${id}`} /></div> : box;
  };
  return <Group id="facts">
    <div class="mt-4 grid gap-4 @md:grid-cols-2">
      {field('name', 'Business’s name')}
      {field('activity', 'What the business does', 'Like “Manufacture of corrugated boxes”.')}
      {field('address', 'Business’s address')}
      {/* Named on the cover only when given: Professional's, as nothing stands in for them (MODE3). */}
      {pro && field('lender', 'Lender', SHARED.lender, 'pro-slot')}
      {pro && field('preparedBy', 'Prepared by', SHARED.preparedBy, 'pro-slot')}
    </div>
  </Group>;
}

/** The report sample on the check page (Rahul's review of the check, 16-11-2026, point 1): its first three pages, the
 * cover, the contents and the report at a glance, as small pictures; a tap or the button opens them large. */
function Sample({ paper, pages, open, onOpen }: { paper: Doc; pages: [string, number][]; open: boolean; onOpen: () => void }) {
  return <div data-testid="rep-sample-box" class="mt-3">
    <div class="thumbs sample-thumbs cursor-zoom-in" data-locked={open ? undefined : ''} aria-hidden="true" onClick={onOpen}>
      <Paper doc={paper} pages={pages} label="" bare only={SAMPLE} cut />
    </div>
    <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
      <button type="button" data-testid="rep-sample-open" class={BUTTON} onClick={onOpen}>{open ? 'See every page' : SAMPLE_WORDS}</button>
      {!open && <span class={`text-sm ${MUTED}`}>{lockedWords(sheetCount(paper))}</span>}
    </div>
  </div>;
}

/** The files. A report that misses a benchmark, or runs out of cash, never reads as ready (the owner's note 12; D-UX-247):
 * the Check step's own words, the way to mend it first, the files after and quieter. Never blocked: the lender decides
 * (D-DOC-03), and its pages say the same. */
function Download({ s, p, ok, lapsed, onConfirm, onLevel, sample }: { s: ReportState; p: ReportPreview; ok: boolean; lapsed: boolean; onConfirm: () => void; onLevel: (l: LevelId) => void; sample: ComponentChildren }) {
  const own = docNeeds(s.doc, s.words), ready = !!p.view && !p.blocked && ok, reads = readLine(s, p), first = reads && readBox(readNeeds(s, p)[0]);
  // The levels are composed only once the files are offered: three reports' worth of work, kept while nothing changes.
  const levels = useMemo(() => (ready ? reportLevels(s, p, todayIso()) : undefined), [ready, s, p]);
  // Before the report shows figures the section is one line (UX8, review finding 9).
  if (!p.view || p.blocked) return <Group id="download"><p data-testid="rep-doc-wait" class={`mt-6 ${HINT}`}>{p.blocked
    ? 'No document while the two computations disagree.' : 'The PDF, an Excel copy and a Word copy come here, once the report shows figures.'}</p></Group>;
  // The way to the files at the end of the page, where a reader who scrolled past everything lands (Rahul, 15-11-2026: at
  // the bottom there was only "Works" and Back). The bar's "Get the report" comes here too.
  if (!ready) return <Group id="download">
    <h3 id="download-h" tabIndex={-1} class="mt-6 text-sub font-medium text-ink">Report sample</h3>
    <p class={`mt-1 ${HINT}`}>The cover, the contents and the report at a glance, as the lender will read them.</p>
    {sample}
    <p data-testid="rep-doc-wait" class="mt-6 text-sm text-ink">The PDF, an Excel copy and a Word copy come here once you confirm your figures.</p>
    {lapsed && <p role="status" data-testid="rep-confirm-lapsed" class="mt-2 text-sm font-medium text-warn">Your figures changed since you checked them: check them again.</p>}
    <button type="button" data-testid="rep-confirm" class={`mt-3 ${FILLED}`} onClick={onConfirm}>These are right</button>
  </Group>;
  const verdict = verdictOf(p), missed = !!verdict && (!!p.misses || !!p.runsOut), mend = mendable(p);
  return <Group id="download">
    <h3 id="download-h" tabIndex={-1} class="mt-6 text-sub font-medium text-ink">Download</h3>
    <p class={`mt-1 ${HINT}`}>{SHARED.files}</p>
    <div class="mt-6">
      {missed && <div data-testid="rep-doc-miss" class={answerRule(true)}>
        <p class={`${STATE} text-bad`}>{verdict.work}</p>
        <p class="mt-1 text-sm text-ink">{W.docMiss}</p>
        <a href={mend ? '#make-it-work' : '#report'} data-testid="rep-doc-work" class={`mt-2 inline-flex items-center ${FILLED}`} onClick={mend ? toWork : undefined}>{mend ? W.work : 'Go to Check'}</a>
      </div>}
      {/* No tick while the file is marked provisional, as when cash runs out (D-UX-49); a quiet line says why (D-UX-247). */}
      {(!missed || own.length > 0) && <p data-testid="rep-doc-status" class={`${missed ? 'mt-4 ' : ''}${STATE} ${own.length ? 'text-warn' : 'text-ink'}`}>{!allNeeds(s, p).length && <Tick />}{docStatus(s, p)}</p>}
      {p.runsOut && <p data-testid="rep-doc-why" class={`mt-1 ${HINT}`}>The file is marked provisional while cash runs out in {p.runsOut}, as the answer says.</p>}
      {own.length > 0 && <ul data-testid="rep-doc-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{own.map(docItem)}</ul>}
      {/* The chapters to confirm are said here as what they are, never counted with the questions (WRITE1, CHECK1). */}
      {reads && <p data-testid="rep-doc-read" class={`mt-2 ${HINT}`}>{reads}. {first && <a href={`#${first}`} onClick={goTo(first)} class="text-link underline underline-offset-4">Read the write-up</a>}</p>}
      {missed && <p data-testid="rep-doc-as" class="mt-4 text-sm text-ink-muted">{W.docAs}</p>}
      {levels && levels.length > 1 && <LevelChoice levels={levels} value={s.level ?? DEFAULT_LEVEL} onChange={onLevel} />}
      <Downloads pre="rep" level={s.level ?? DEFAULT_LEVEL} cards quiet={missed} doc={(today, preview) => reportDoc(s, p, today, preview)} name={(kind) => fileName(s, p, kind)} />
      <InAppNote id="rep-in-app" />
      <h4 class="mt-6 text-sm font-medium text-ink">Report sample</h4>
      {sample}
    </div>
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
  return <div data-testid="rep-level"><Choice name="rep-level" legend="How full a report" value={value} onChange={onChange} options={levels.map((l) => ({
    value: l.id, label: l.label,
    hint: <>
      <span aria-hidden="true" class="mt-1 flex flex-wrap gap-0.5">{l.chapters.map((ch) => <span key={ch.id} class={`h-1.5 w-3 rounded-sm ${l.added.includes(ch.id) ? 'bg-marigold' : 'bg-ink/30'}`} />)}</span>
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
    <p class="flex items-baseline justify-between gap-3"><span class="text-ink-muted">Loan period</span><span class="figure text-base">{q.inAll}</span></p>
    <div aria-hidden="true" class="relative mt-1 h-3">
      <div class="absolute inset-y-0 left-0 rounded-sm bg-ink/6" style={{ width: at(q.most) }} />
      <div class="absolute inset-y-0 left-0 flex gap-0.5" style={{ width: at(q.months) }}>
        {q.holiday > 0 && <span class="h-full rounded-l-sm bg-ink/25" style={{ flex: `${q.holiday} 1 0` }} />}
        <span class={`h-full rounded-r-sm bg-ink ${q.holiday > 0 ? '' : 'rounded-l-sm'}`} style={{ flex: `${q.repayment} 1 0` }} />
      </div>
      <span class="absolute -inset-y-1 w-0.5 bg-marigold" style={{ left: at(q.most) }} />
    </div>
    <p class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
      {q.holiday > 0 && <span class="inline-flex items-center gap-1.5"><span class="inline-block size-2.5 rounded-[2px] bg-ink/25" />Holiday {q.holidayText}</span>}
      <span class="inline-flex items-center gap-1.5"><span class="inline-block size-2.5 rounded-[2px] bg-ink" />{q.repaid} of instalments</span>
      <span class="inline-flex items-center gap-1.5"><span class="inline-block h-3 w-0.5 bg-marigold" />The longest lenders commonly allow</span>
    </p>
    {checks.map((c) => <p key={c.text} class={`mt-1 ${c.within ? 'text-ink-muted' : 'text-bad'}`}>{c.within ? '' : '✗ '}{c.text}</p>)}
  </figure>;
}