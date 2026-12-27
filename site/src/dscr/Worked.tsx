/**
 * The DSCR as one form (MODE4; Rahul, ledger UX-24, the project report the pattern): five heads under the shared rail
 * from the first screen, the answer beside them. Simple shows the boxes no one can assume (the walk's questions, the
 * count Rahul set); Professional shows every other box too, each a real box filled with the engine's stated assumption
 * (engine/data/defaults.json) until typed over, then "Yours" with Put it back. The pill turns the view in place and never
 * an answer: the answers are one shape whichever view is on, and the view is kept apart (`useProWay`). Below: why, what
 * would make it work, the bank's other tests, and the paper. Figures: the engine only, by way of `worked.ts` and `model.ts`.
 */
import type { ComponentChildren } from 'preact';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { isoDate } from '../download';
import { fileName, statementDoc } from './document';
import { readBack as amountRead } from '../amount';
import { SHARED, beyond, plain } from '../words';
import { afterDraw, useStart, BUTTON, STEP_HEAD, ToolTitle, Choice, focusBox, goTo, HINT, keepYears, LABEL, RequiredBox, TextField, Tick } from '../fields';
import { keepMarks, keptMarks, useWorkedKept, over } from '../worked/kept';
import { MAIN, QUIET } from '../worked/parts';
import { Stop as EngineStop, TellUs } from '../worked/Stop';
import { STOP } from '../worked/stop-words';
import { Asked, Pin, Tests, toBlock, Weigh, YearBars } from '../worked/answer/parts';
import { storyOf } from './answer';
import { Rupee } from './Case';
import { Scenarios } from '../worked/Scenarios';
import type { ScenarioText } from '../worked/scenarios';
import { changedInPlace, DocFactsForm, InPlace, LenderLines, needLinks, type Update } from './Calculator';
import { InlineChoice, InlineText } from '../worked/InlineEdit';
import DEFAULTS_FILE from '../../../engine/data/defaults.json';
import { inr } from '../../../engine/util';
import { ASSUMED_SET, BORROWER_CHOICES, frontDoor, scenariosOf, latestChoices, statusText, tidyAmount, type AssumedLine, type Preview, type State } from './model';
import {
  blankCase, cardsOf, changedFacts, unanswered, unansweredNeeds, withoutExample, factProblem, factsOf, factText,
  GIVES, interestProblem, markOf, money, NEW_BUSINESS, NONE_FACTS, previewOf, profitParts, readingOf, walkOf, withMine, writeAhead, writeBooks,
  writeFact, writeLoans, writeRepayment, writeSizing, writeYears, booksOf, booksProblems, sizingYears,
  type SizingKey, type Case, type FactId,
} from './worked';
import { KEPT_VERSION } from './worked';
import { amountOf, misfitsOf, runOf, yearsOf } from './model';
import { AskHelp } from './AskHelp';
import { MISFIT_STEP, MisfitNote, Misfits } from './Misfits';
import { caseOf, VARIANTS, type CaseRow } from './case-view';
import { Sheet } from '../worked/Sheet';
import { AheadAsk, BooksAsk, LoansAsk, RepayAsk, SizeAsk, YearsAsk } from './LoanAsk';
import { N, STORY, W } from './words';
import { ExampleLink, ExampleScope, caseIn, entryOf, libraryOf, useExample } from '../LoadExample';
import { DSCR_EXAMPLES } from './examples';
import { carriedDscr, carriedDscrCase, carriedDscrExample } from './carry';
import { ClientBand, useClientFor } from '../clients/ForClient';
import { flagged } from '../account/local';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { StartRow } from '../worked/StartRow';
import { useProWay } from '../worked/ProFields';
import { FlowMark, may, type Flow } from '../worked/Flow';
import type { ReviewChapter, ReviewLine } from '../worked/Review';
import { ModuleShell } from '../worked/ModuleShell';
import type { SheetKpi } from '../worked/LiveSheet';
import { MEASURE } from '../worked/Desk';
import { DeskFoot, HintsTick, OfficerAsks, assumedLines, glancePart, hintsOn, reportPages, useDesk, usePaid, viability } from '../desk';
import type { DeskConfig } from '../desk/contract';
import type { Moved } from '../desk/Cockpit';
import { Cockpit, type DscrTrial } from './Cockpit';
import { DscrFiles, assumedEdit, assumedRows, boxOf, caseNotes, usePadDoc } from './desk';
import { D, WHY } from './desk-words';
import { dscrAsks, dscrNotes } from './officer-notes';
import { MoreLine, ProSlot, keepPlace } from '../worked/Assumed';
import { canon, extrasOf, factShown, hiddenFacts, moreIn, skipOf, slotsOf, type HeadId, type Slot } from './heads';
import { booksOpen, BY_YEAR, lastOfHead, LB_KEYS, PL_KEYS, stepLeft, stepOf, stepOfSlot, stepsOf, yearOpen, type Step, type StepId } from './steps';
import { PayReturn, toDownloads, usePayReturn } from '../PayReturn';
// The rail's stops (FLOW3, D-UX-433): the steps that ask, one question each, as this case's answers call for them; then Your
// answer's own page, the last (UX-30.1); every fact stands in the notepad's Case notes beside each step (DESK-DSCR), so
// Your case is no step of its own.
type Stop = StepId | 'answer';
const stopsOf = (s: State): [Stop, string, string][] => [...stepsOf(s).map((x): [Stop, string, string] => [x.id, x.name, x.short]),
  ['answer', N.form.answer, N.form.answerShort]];
const LAST = 'answer' as const;
/** The page on the shared desk (docs/DESK-ROLLOUT.md): four pages in its notepad, the walk ending at the answer. */
const DESK: Omit<DeskConfig<Stop>, 'steps'> = { pre: 'dscr', answer: LAST, pages: ['notes', 'glance', 'assumed', 'report'] };
/** A box's label inside its step, where the step's heading already asks the question; the whole question in the sheet. */
const SHORT: Partial<Record<FactId, string>> = { profit: 'Profit', depreciation: 'Depreciation', interest: 'Working-capital interest', growth: 'Sales growth', amount: 'Amount', rate: 'Interest rate' };

/** The cases to load (UX-8.5): Asha Traders first, then each kind of loan and borrower (examples.ts). */
const LIB = libraryOf(DSCR_EXAMPLES);

const thisMonth = () => isoDate(new Date()).slice(0, 7);
/** Version 2 (21-11-2026): working-capital interest, each running loan's terms and the new loan's start are asked; one
 * EMI figure for every running loan no longer stands. Version 3 (REV7, 22-11-2026): the audited accounts and the year
 * ahead are asked; the finance cost comes in its two parts. Version 4 (EMPTY1, 26-11-2026): the page opens empty; an
 * older draft's unanswered facts held the example's figures, now dropped. Since MODE4 the view never rides with the
 * answers: a draft kept with Professional on comes back in one shape (`canon`), and Professional with it. Kept in worked.ts, where the walk's seeds read it. */

/** An older draft brought forward: each fact it held is the borrower's; the rest stay unanswered (EMPTY1). */
function forward(old: { v: number; c: unknown } | { legacy: unknown }): Case | undefined {
  const c = forwardOld(old);
  return c && withoutExample(c, thisMonth());
}
function forwardOld(old: { v: number; c: unknown } | { legacy: unknown }): Case | undefined {
  // Version 1: the answers stand, but one EMI figure for all running loans is asked again, loan by loan, and the three new
  // questions are asked (they are not the borrower's yet).
  if (!('legacy' in old)) {
    if ((old.v < 1 || old.v > 3) || !old.c || typeof old.c !== 'object') return undefined;
    const c = over(blankCase(thisMonth()), old.c) as Case & { pro?: boolean };
    // Version 2: the answers stand; the audited accounts and the year ahead are new questions, so not yet the borrower's.
    if (old.v >= 2) return c;
    let s = c.s;
    if (c.mine.includes('emis') && s.modes.otherLoans === 'none') s = writeFact(s, 'emis', '');
    return { ...c, s, mine: c.mine.filter((id) => !(id === 'emis' && s.modes.otherLoans === 'emi')) };
  }
  const d = old.legacy as { s?: unknown } | null;
  if (!d || !d.s || typeof d.s !== 'object') return undefined;
  const s = over(frontDoor(thisMonth()), d.s) as State;
  return { s, mine: (['borrower', 'profit', 'growth', 'amount', 'rate', 'years', 'depreciation'] as FactId[]).filter((id) => factText(s, id).trim()) };
}

/** One question as the form asks it: the borrower's answer in the box, empty until given. */
interface Question { id: FactId; question: string; hint?: string; value: string; unit?: string; none?: boolean; choices?: { value: string; label: string }[] }
function questionOf(c: Case, id: FactId): Question {
  const mine = c.mine.includes(id), base = { id, question: N.ask.q[id], hint: N.ask.hint[id] };
  if (id === 'borrower') return { ...base, value: mine ? c.s.borrower ?? '' : '', choices: BORROWER_CHOICES.map((b) => ({ value: b.id, label: b.label })) };
  if (id === 'fy') {
    // The latest year whose accounts close, and the year before it while that audit is open (point 7); a year kept from before stays offered.
    const [last, before] = latestChoices(thisMonth()), kept = c.s.latestFy && ![last, before].includes(c.s.latestFy) ? [c.s.latestFy] : [];
    return { ...base, value: mine ? factText(c.s, 'fy') : '', choices: [
      { value: last, label: N.ask.fyChoice(last) }, { value: before, label: N.ask.fyOpen(before, last) }, ...kept.map((v) => ({ value: v, label: N.ask.fyChoice(v) })),
      { value: NEW_BUSINESS, label: N.ask.fyNew }] };
  }
  const unit = id === 'profit' || id === 'amount' || id === 'interest' || id === 'depreciation' ? '₹' : id === 'years' ? 'years' : '%';
  // The working capital's share is asked of the interest given with the profit, when it was given in its parts.
  const all = id === 'interest' && c.parts ? amountOf(c.parts[1] ?? '') : undefined;
  return {
    ...base, value: mine ? factText(c.s, id) : '', unit, none: NONE_FACTS.includes(id),
    ...(id === 'profit' && c.s.latestFy ? { hint: N.ask.profitIn(c.s.latestFy) } : id === 'profit' && c.s.newBusiness ? { hint: N.ask.profitNew } : {}),
    ...(id === 'depreciation' && c.s.newBusiness ? { hint: N.ask.depreciationNew } : {}),
    ...(all ? { hint: N.ask.interestOf(money(all)) } : {}),
  };
}
/** The questions answered by a box of their own making: the running loans' cards, the tenure, the start, the books. */
const CUSTOM = new Set<FactId>(['emis', 'years', 'repayment', 'sizing', 'books', 'ahead']);
const BY_ID = new Map(DEFAULTS_FILE.assumptions.map((a) => [a.id, a]));
const WAYS = [['simple', N.mode.simple], ['pro', N.mode.pro]] as const;
const isBlank = (x: Case) => !x.mine.length && JSON.stringify(x.s) === JSON.stringify(blankCase(thisMonth()).s);

type Held = { c: Case; pro: boolean };
/** Which answers a slider's change shows on, so the notes say what each was. */
const MOVED: Partial<Record<string, string>> = { amount: 'amount', rate: 'ratePct', years: 'tenure', growth: 'growth', ahead: 'profit', repayment: 'style', 'slot-drawings': 'drawings' };
/** Beside what it draws, while it is open in the notepad, the same box in the step is put away: one box, one place. */
function InPad({ on, children }: { on: (open: boolean) => void; children: ComponentChildren }) { useLayoutEffect(() => { on(true); return () => on(false); }, []); return <>{children}</>; }

export function DscrWorked() {
  // Opens empty (EMPTY1, Rahul, 26-11-2026): never an example; a draft the borrower kept waits on its card, Carry on or
  // Start fresh (Rahul, 22-11-2026, point 1: nothing fills itself on opening).
  const [ownCase, setOwnCase] = useState<Case>(() => blankCase(thisMonth()));
  const [held, setHeld] = useState<Held>();
  const [past, setPast] = useState<Case[]>([]), last = useRef(0);
  // What the last change used from the cockpit moved, each with what it was (UX-98).
  const [used, setUsed] = useState<Moved[]>([]);
  // The year weighed (Demo B): the lowest until another is tapped in the strip.
  const [yr, setYr] = useState<string>();
  // The desk comes after the case it walks: what loads a case turns the page through this.
  const turn = useRef<(id: Stop) => void>(() => {}), setHead = (id: Stop) => turn.current(id), headNow = useRef<Stop>('who');
  // Your case's one sheet (FLOW2): the row open in it; and for each assumption no box holds, changed there, the line as the
  // engine listed it and the case before, so the row stays (yours) with Put it back.
  const [sheet, setSheet] = useState<CaseRow>(), [inPad, setInPad] = useState<CaseRow>();
  const [kept, setKept] = useState<Record<string, { line: AssumedLine; s: State }>>({});
  // A figure typed that the engine cannot read: kept in its box with what is wrong, never written.
  const [bad, setBad] = useState<Partial<Record<FactId, { t: string; problem: string }>>>({});
  // The boxes with their own Save start again from the case when it changes under them (undo, an example, a fix, clear).
  // Where each figure is found (POL4b, UX-32 §4): one switch in each head, never a fold under every box; shared by the heads.
  const [where, setWhere] = useState(false);
  const [gen, setGen] = useState(0), bump = () => { setGen((g) => g + 1); setBad({}); };
  const [pro, setProWay] = useProWay('dscr');
  // The worked example (EXAMPLE1): loaded on a tap, a case of its own the page reads and changes while it is loaded; the
  // borrower's own case and their kept draft wait untouched, and Clear puts the page back as it was.
  const heldBefore = useRef(false);
  const ex = useExample<Case, { past: Case[]; used: Moved[]; head: Stop; held?: Held }>(ownCase, setOwnCase, {
    // DSCR-WB: a guide's workbench opens its own case here (`?example=guide-<slug>`), drawn in the guide's month with the
    // reader's figures in place, so the statement and the guide agree to the rupee.
    make: (id) => { const g = carriedDscr(id); return g ? carriedDscrCase(g, location.search) : entryOf(DSCR_EXAMPLES, id).make(thisMonth()); },
    snap: () => { heldBefore.current = !!held; return { past, used, head: headNow.current, held }; },
    restore: (v) => { setPast(v.past); setUsed(v.used); setHead(v.head); setHeld(v.held); bump(); },
    // Loaded, every answer is in: it opens on the answer's page, the verdict first and the statement under it (UX-29.2, UX-30.1).
    enter: () => { setPast([]); setUsed([]); setHeld(undefined); setHead(LAST); bump(); toBlock('answer'); },
    // A kept draft waiting on its card is answers to return to: Clear puts its card back, never the empty start.
    blank: (x: Case): boolean => isBlank(x) && !heldBefore.current,
    home: () => { setPast([]); setUsed([]); setHead('who'); bump(); },
  });
  // DSCR-WB: a guide's link opens its case, once, as the library's own link would; the reader's own case waits for Clear.
  useEffect(() => { const id = new URLSearchParams(location.search).get('example'); if (id && (DSCR_EXAMPLES.some((e) => e.case.id === id) || carriedDscr(id))) ex.load(id); }, []);
  const exCase = () => { const g = carriedDscr(ex.id); return g ? carriedDscrExample(g, /[?&](?!example=)[a-z]+=/.test(location.search)) : caseIn(LIB, ex.id); };
  // Reset (UX-60): the borrower's case and any sample emptied, back to the first question, with Undo until the next change.
  const fresh = () => { setPast([]); setUsed([]); setHeld(undefined); bump(); setHead('who'); };
  const start = useStart('dscr', ownCase, setOwnCase, () => blankCase(thisMonth()), fresh, { ex, typed: ownCase.mine.length > 0, undone: bump });
  const c = ex.s, setC = ex.set;
  const steps = stepsOf(c.s), STOPS = stopsOf(c.s);
  // The shared desk (DESK-DSCR, `../desk`): the step in hand, Continue and Enter, and the officer's notepad. A step's cards
  // (the loans, the books, the years) are written before it is left; one typed but not yet written is not asked for again.
  const typedIn = (to: string) => { const el = document.getElementById(to); return el instanceof HTMLInputElement && !el.matches('[type="radio"], [type="checkbox"]') && !!el.value.trim(); };
  const desk: ReturnType<typeof useDesk<Stop>> = useDesk<Stop>({ ...DESK, steps: STOPS.map(([id]) => id), start: 'who' }, {
    next: () => STOPS[STOPS.findIndex(([x]) => x === desk.step) + 1]?.[0],
    empty: () => { const st = steps.find((x) => x.id === desk.step); return st ? emptyOf(st).filter((l) => !typedIn(l.to)) : []; },
    save: () => desk.root.current?.querySelectorAll<HTMLButtonElement>(`[data-step="${desk.step}"] [data-save]`).forEach((b) => b.click()) });
  const { root, step: head, flip, go: goHead } = desk;
  turn.current = flip; headNow.current = head;
  // Only the borrower's own answers are kept, in one shape: the view is never written with them (UX-24.6).
  useWorkedKept<Case>({ tool: 'dscr', version: KEPT_VERSION, blank: () => blankCase(thisMonth()), forward, isBlank },
    ownCase, (x) => setHeld({ c: canon(x), pro: !!(x as Case & { pro?: boolean }).pro }));
  // The fix in use, with the case before it (so Take back still works), kept across a reload with the borrower's own case
  // (MEND1d): written as it changes while that case shows, never the example's nor while kept answers wait on their card.
  const marksReady = useRef(false);
  useEffect(() => { if (!marksReady.current) { marksReady.current = true; return; } if (!ex.on && !held) keepMarks('dscr', used.length ? { used, before: past[past.length - 1] } : undefined); }, [used]);
  // Kept answers put aside by typing a new case: their marks go with them, never to come back on the new one (review MUST).
  const release = () => { if (held && !ex.on) keepMarks('dscr', undefined); setHeld(undefined); };
  // Carry on: the kept answers back on the page, with the fix they were using and the way they were asked.
  const carryOn = (h: Held) => {
    const m = keptMarks<{ used: Moved[]; before?: Case }>('dscr');
    setHeld(undefined); setOwnCase(h.c); if (Array.isArray(m?.used)) { setUsed(m.used); if (m.before) setPast([canon(m.before)]); } if (h.pro) setProWay(true); bump();
  };
  // For a client (SUBS2): who runs it, its latest year and that year's books from the card, over the borrower's own case.
  const cf = useClientFor<Case>('dscr', ownCase, setOwnCase, () => import('../clients/map-dscr').then((m) => m.toDscr), () => blankCase(thisMonth()));
  const p = useMemo(() => previewOf(c.s), [c.s]);
  // MODE2c: the borrower's figures a later answer left behind, flagged on their step and together on the answer page.
  const misfits = useMemo(() => misfitsOf(c.s), [c.s]);
  const r = readingOf(c, p);
  const now = thisMonth();

  // Undo: every change, the last twenty; typing counts as one change a pause.
  const remember = (x: Case, typing = false) => {
    const t = Date.now();
    if (typing && t - last.current < 1500) { last.current = t; return; }
    last.current = typing ? t : 0;
    setPast((h) => [...h.slice(-19), x]);
  };
  // Saved again as it stood (a card left by Back) is no change: nothing to undo, and a plan in use stays marked.
  const write = (f: (x: Case) => Case, typing = false) => { if (JSON.stringify(f(c)) === JSON.stringify(c)) return; remember(c, typing); setC(f); setUsed([]); release(); };
  const undo = () => { const h = past[past.length - 1]; if (!h) return; setPast(past.slice(0, -1)); setC(h); setUsed([]); last.current = 0; bump(); };
  // A change in a Professional box: whatever fact it touched becomes the borrower's, and so does a question whose box the
  // reader's own way of giving the row has put away; one put back opens its question again, empty, if it holds nothing.
  const update: Update = (f) => write((x) => {
    const s = f(x.s), was = hiddenFacts(x.s), hid = hiddenFacts(s), open = was.filter((id) => !hid.includes(id) && !factText(s, id).trim());
    return { ...x, s, mine: withMine(x.mine, [...changedFacts(x.s, s), ...hid]).filter((id) => !open.includes(id)) };
  }, true);
  // A change from the answer: one change, undone in one step.
  const change: Update = (f) => { remember(c); setC((x) => { const s = f(x.s); return { ...x, s, mine: withMine(x.mine, changedFacts(x.s, s)) }; }); setUsed([]); release(); bump(); };
  // A trial put to use, or a stance taken: every answer it moved is the borrower's, and one Undo puts them all back.
  const put = (s: State, moved: Moved[]) => { remember(c); setC((x) => ({ ...x, s, mine: withMine(x.mine, changedFacts(x.s, s)) })); setUsed(moved); release(); bump(); };
  // A question's box: checked by the engine's own reading; a blank box never answers a question not yet answered, but
  // "None" does, where none is an answer (`none`: interest, depreciation, EMIs).
  const setFact = (id: FactId, t: string, none = false) => {
    const problem = t.trim() ? factProblem(id, t) ?? (id === 'interest' ? interestProblem(c, t) : undefined) : undefined;
    if (problem) { setBad((b) => ({ ...b, [id]: { t, problem } })); return; }
    setBad((b) => { const { [id]: _, ...rest } = b; return rest; });
    if (!t.trim() && !none && !c.mine.includes(id)) return;
    write((x) => {
      // The profit in its parts is kept while the figure is their sum; one figure typed over them drops them.
      const kept = id !== 'profit' ? x.parts : x.parts && amountOf(profitParts(x.parts).text ?? '') === amountOf(t) ? x.parts : undefined;
      const { parts: _, ...rest } = x;
      // A figure cleared is a question open again; "none" is an answer where none is one (interest, depreciation).
      const open = !t.trim() && !NONE_FACTS.includes(id);
      return { ...rest, s: writeFact(x.s, id, t), mine: open ? x.mine.filter((m) => m !== id) : withMine(x.mine, [id]), ...(kept ? { parts: kept } : {}) };
    }, true);
  };
  const fromParts = (total: string, parts: string[]) => {
    const dep = parts[2]?.trim();
    // The parts' sum stands in the box in place of anything typed there that could not be read.
    setBad((b) => { const { profit: _, depreciation: __, ...rest } = b; return rest; });
    write((x) => { const s = writeFact(x.s, 'profit', total); return { ...x, s: dep ? writeFact(s, 'depreciation', dep) : s, mine: withMine(x.mine, dep ? ['profit', 'depreciation'] : ['profit']), parts }; });
  };
  const scView = useCallback((l: ScenarioText[]) => scenariosOf({ ...c.s, scenarios: l }), [c.s]);

  const into = (el: Element) => { const at = el.closest<HTMLElement>('[data-step]'); if (at?.hidden) flip(at.dataset.step as Stop); };
  // A buyer back from paying lands at the downloads, the kept answers restored (UX-79.1a); the payment's note on any
  // other step has one button to the same place.
  const toFiles = () => { flip(LAST); desk.openReport(); void toDownloads(); };
  usePayReturn('', !!held && !ex.on, () => { if (held) carryOn(held); }, () => { flip(LAST); desk.openReport(); });
  const linked = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    const to = a && document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (to) into(to);
  };
  // The view turned in place (UX-24.5): what is in sight stays where it is.
  const toWay = (on: boolean) => keepPlace(root.current, () => setProWay(on));
  // To a box: its head opened and the box in hand; a box only Professional shows turns Professional on first. A past year's
  // line is in the audited accounts' box; a firm's partners are in Expert's own boxes.
  const toBox = (to?: string) => {
    if (!to) { if (!pro) toWay(true); return; }
    // KIT1 (UX-20.7): from the answer, the box opens in the one sheet over it, as Your case's rows do; the reader stays.
    if (head === LAST) {
      const fact = to.startsWith('fld-past-') ? 'books' : /^(?:fld-fd-|in-)(.+)$/.exec(to)?.[1];
      const r = view.sections.flatMap((x) => x.rows).find((x) => (x.edit.kind === 'fact' && x.edit.id === fact)
        || (x.edit.kind === 'assumption' && x.edit.where === to) || (x.edit.kind === 'slot' && to.startsWith(`fld-dscr-${x.edit.id}`)));
      if (r) { openRow(r); return; }
    }
    const find = () => {
      const el = document.getElementById(to) ?? document.getElementById(`in-${to}`);
      return el ?? (to.startsWith('fld-past-') ? document.getElementById('fld-fd-books') : null);
    };
    const reachIt = (el: HTMLElement) => { into(el); afterDraw(() => goTo(el.id)(new Event('click'))); };
    const el = find();
    if (el) { reachIt(el); return; }
    if (!pro) setProWay(true);
    let n = 0;
    const look = () => { const x = find(); if (x) reachIt(x); else if (++n < 30) requestAnimationFrame(look); };
    requestAnimationFrame(look);
  };

  const left = unanswered(c), pencil = left.length > 0;
  const mark = pencil ? markOf(c) : undefined;
  const target = c.s.target, levelN = Number(target.minimum);
  // The picture and all that rests on every fact wait for them (Rahul, 21-11-2026, point 1): never while a question is
  // unanswered, whichever view is on. A missing benchmark alone leaves the figures right and the verdict open.
  const waiting = r.state === 'wait' && !p.blocked && !p.average, whole = !waiting && !p.blocked && !pencil;
  // Where the reader stands, for the rules every tool shares (worked/Flow.tsx).
  const flow: Flow = { tool: 'dscr', at: whole ? 'answer' : 'form', way: pro ? 'pro' : 'simple',
    // The figures wait on the facts, never on the lender's target: with the facts in and no target they stand, provisional (D-UX-358).
    left: Math.max(p.statement && !p.blocked ? 0 : Math.max(1, p.needs.length), left.length) };
  const story = storyOf(p, r, [], target.minimum), S = STORY;
  const run = runOf(c.s, yearsOf(c.s));
  // 1. Can my business carry this loan? The one word, the one sentence; what is still needed in its place while it waits.
  const needs = r.state === 'wait' && !p.blocked;
  // The engine's block said where the answer goes (EDGE1, UX-49.1), as every tool says it.
  const stuck = p.blocked ?? (!p.needs.length && (!p.statement || !p.verdict) ? STOP.stuck : undefined);
  const can = stuck ? <EngineStop id="answer" testid="reading" q={story.can.q} blocked={stuck} contact={!!p.blocked} fixes={[]} /> : <Asked id="answer" testid="reading" first fig="sentence" q={story.can.q} word={story.can.word} a={needs ? undefined : story.can.a} state={r.state} pencil={pencil} spoken={r.text}>
    {needs && <Needs c={c} p={p} go={toBox} />}
  </Asked>;

  // 2. Why, or why not (Demo B, UX-19.5): one year weighed, the lowest until another is tapped; how far it holds as one
  // figure; every year as a strip of cells; the tests; the loan's instalment and interest. The same in both views.
  const w = whole ? story.why : undefined, k = w?.key;
  const atYear = w && (w.years.find((y) => y.key === yr) ?? w.years.find((y) => y.label === w.low && !y.key.startsWith('past-')) ?? w.years[w.years.length - 1]);
  const top = w ? Math.max(1, ...w.years.map((y) => Math.max(y.cash, y.due, w.level !== undefined ? w.level * y.due : 0))) * 1.04 : 1;
  const lineAt = (fy: string, id: string) => { const i = p.statement?.years.indexOf(fy) ?? -1; return i >= 0 ? p.statement!.lines.find((l) => l.id === id)?.values[i] : undefined; };
  const pastYear = !!atYear?.key.startsWith('past-'), lowAt = !!atYear && !pastYear && atYear.label === w?.low;
  const figAt = (id: 'available' | 'service', n: number) => { const t = atYear && !pastYear ? lineAt(atYear.label, id) : undefined; return rupees(t ?? inr(n)); };
  const yearNote = atYear && w?.notes.find((n) => n.startsWith(`${atYear.label}:`));
  const notes = w && <>
    {w.notes.slice(1).filter((n) => !/^\d{4}-\d\d: /.test(n)).map((n) => <p key={n}>{keepYears(n)}</p>)}
    {run && <p data-testid="years-run">{W.start.run(run.past[0] ?? run.drawn, run.drawn, run.repay, run.holiday)}</p>}
    {story.state === 'carries' && p.fewest && <p data-testid="dscr-fewest-line">{p.fewest.text}</p>}
    {p.past?.reconcile && <p data-testid="years-reconcile" class="text-ink">{p.past.reconcile}</p>}
  </>;
  // ISCR (Rahul, 14-12-2026): the interest cover beside the lender's tests, the ratio alone.
  const ic = w?.iscr;
  // The benchmarks themselves are the cockpit's, over this; here only what it does not say.
  const tests = w && <>
    {ic && <div data-testid="iscr" class="mt-6">
      <Tests testid="iscr-tests" caption={S.why.iscr.caption} head={{ ...S.why.tests, what: S.why.iscr.what }} yes={S.why.tests.yes} no={S.why.tests.no} rows={ic.rows}
        tid={(id) => ({ 'iscr-minimum': 'dscr-iscr-lowest', 'iscr-average': 'dscr-iscr-average' })[id]} />
      <p class="ans-note mt-2">{S.why.iscr.level}{ic.whole ? ` ${S.why.iscr.whole}` : ''}</p>
    </div>}
  </>;
  const yearsIn = w && <><p class="ans-note mt-1 text-ink">{w.a}</p>
    <div class="ans-why">
      <div class="min-w-0">
        {atYear && <Weigh row={atYear} top={top} level={w.level} title={lowAt ? S.why.key(atYear.label) : S.why.one(atYear.label, pastYear)}
          cash={{ label: S.why.names.cash, value: figAt('available', atYear.cash) }} due={{ label: S.why.names.due, value: figAt('service', atYear.due) }}
          gap={lowAt && k?.gap ? { label: (k.gap.short ? S.why.names.short : S.why.names.above)(w.levelText), value: k.gap.text, short: k.gap.short } : undefined}
          mark={w.levelText.trim() ? S.why.names.mark(w.levelText) : undefined} />}
      </div>
      <div class="min-w-0">
        <h3 class="ans-h3">{S.why.every}</h3>
        <p class="ans-note mt-1">{S.why.tap}</p>
        {w.years.length > 0 && atYear && <YearBars rows={w.years} low={w.low} at={atYear.key} level={w.level} levelText={w.levelText} label={S.why.picture(w.years.length)} onPick={setYr} />}
        <div class="ans-note space-y-1">
          {yearNote && <p data-testid="part-line">{keepYears(yearNote)}</p>}
          {pastYear && <p>{W.kindLead}</p>}
          {notes}
        </div>
        {tests}
      </div>
    </div>
  </>;
  // The loan's instalment and interest stand once, in the cockpit's ways to repay.
  const why = yearsIn && <details id="why" data-testid="years-band" class="ans-fold"><summary>{S.why.stand}</summary><div class="mt-3">{yearsIn}</div></details>;

  // The bank's other tests, benchmark controls, and the loan taken other ways: in view once the answer is whole.
  const others = whole && <>
    {p.lender && <section aria-label={W.worse} class="mt-8"><LenderLines v={p.lender} edit={{ s: c.s, update }} head="h3" level={Number.isFinite(levelN) ? { n: levelN, text: target.minimum } : undefined} /></section>}
    <Scenarios list={c.s.scenarios ?? []} view={scView} head="h3" quiet onChange={(l) => change((x) => ({ ...x, scenarios: l }))} />
  </>;
  const more = others && (pro ? others : <details data-testid="more-tests" class="ans-fold"><summary>{S.room.more}</summary>{others}</details>);
  // Your case (FLOW2): every fact, whose it is; the stop and the paper's first part read it alike.
  const view = useMemo(() => caseOf(c, p, Object.values(kept).map((k) => k.line)), [c, p, kept]);
  // The statement line by line, on the page itself, under the cockpit: the paper's own pages stand in the notepad.
  const working = may.working(flow) && <div data-flow-working><details id="working" data-testid="dscr-working" class="ans-fold"><summary>{D.working}</summary><div class="mt-3"><Working p={p} s={c.s} /></div></details></div>;

  // The form: each head's questions, then in Expert its other boxes, each filled with the engine's assumption.
  const extras = extrasOf(c.s), skip = useMemo(() => skipOf(c.s), [c.s]);
  // A box alone in the sheet keeps its own fold; in a head, the head's switch shows every box's help at once.
  const help = (id: FactId, alone: boolean) => {
    const card = <AskHelp id={id} borrower={c.mine.includes('borrower') ? c.s.borrower : undefined} />;
    return alone ? <details class="ans-fold mt-3"><summary>{N.form.help}</summary><div class="mt-3">{card}</div></details>
      : where && <div data-testid={`dscr-help-${id}`} class="mt-3">{card}</div>;
  };
  const hintOf = (id: FactId, q: Question) => (ex.on ? exCase().hints[id] : undefined) ?? q.hint;
  // The books in their steps (FLOW3): each step writes the lines it asks; the books are the borrower's once all six stand.
  const booksAsk = (keys: readonly SizingKey[] | undefined, bare: boolean) => <BooksAsk key={`books-${keys?.[0] ?? 'all'}-${gen}`} s={c.s} label={N.form.save}
    tid={keys === PL_KEYS ? 'dscr-save-pl' : 'dscr-save-books'} bare={bare} keys={keys}
    onDone={(a) => write((x) => { const s = writeBooks(x.s, a), open = booksProblems(booksOf(s)).length > 0;
      return { ...x, s, mine: open ? x.mine.filter((m) => m !== 'books') : withMine(x.mine, GIVES.books ?? ['books']) }; })} />;
  // In a step the box's own Save is the step's Continue (`bare`); alone in the sheet it keeps its Save.
  const custom = (id: FactId, alone: boolean) => {
    const key = `${id}-${gen}`, tid = `dscr-save-${id}`, label = N.form.save, mine = c.mine.includes(id), bare = !alone;
    const save = (f: (s: State) => State) => write((x) => ({ ...x, s: f(x.s), mine: withMine(x.mine, GIVES[id] ?? [id]) }));
    if (id === 'emis') return <LoansAsk key={key} cards={cardsOf(c.s)} now={now} label={label} tid={tid} bare={bare} onDone={(cards) => save((s) => writeLoans(s, cards))} />;
    if (id === 'years') return <YearsAsk key={key} s={c.s} now={now} mine={mine} label={label} tid={tid} bare={bare} onDone={(a) => save((s) => writeYears(s, a))} />;
    if (id === 'repayment') return <RepayAsk key={key} s={c.s} now={now} mine={mine} label={label} tid={tid} bare={bare} onDone={(a) => save((s) => writeRepayment(s, a))} />;
    if (id === 'sizing') return <SizeAsk key={key} s={c.s} mine={mine} label={label} tid={tid} bare={bare} onDone={(a) => save((s) => writeSizing(s, a))} />;
    if (id === 'books') return booksAsk(alone ? undefined : LB_KEYS, bare);
    return <AheadAsk key={key} s={c.s} mine={mine} label={label} tid={tid} bare={bare} onDone={(a) => save((s) => writeAhead(s, a))} />;
  };
  const box = (id: FactId, alone = false) => {
    // Said once: a hint the step's own line already says is not said again under the box.
    const q = questionOf(c, id), own = hintOf(id, q), hint = !alone && own === stepsOf(c.s).find((x) => x.facts.includes(id))?.why ? undefined : own, mine = c.mine.includes(id);
    if (q.choices) return <div key={id} data-fact={id}>
      <Choice name={`fld-fd-${id}`} legend={q.question} options={q.choices} value={q.value || undefined} onChange={(v) => setFact(id, v)} columns quiet={!alone} />
      {hint && <p class={HINT}>{hint}</p>}{help(id, alone)}
    </div>;
    if (CUSTOM.has(id)) return <fieldset key={id} id={`fld-fd-${id}`} data-fact={id} class={alone ? 'mt-8 min-w-0' : 'mt-4 min-w-0'}>
      <legend class={alone ? LABEL : 'sr-only'}>{q.question}</legend>
      {hint && alone && <p class={HINT}>{hint}</p>}
      <div class="mt-3">{custom(id, alone)}</div>
      {mine && <p data-testid={`dscr-saved-${id}`} class="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-muted"><Tick />{N.form.saved}</p>}
      {help(id, alone)}
    </fieldset>;
    const bd = bad[id], value = bd?.t ?? q.value;
    return <div key={id} data-fact={id} class="mt-6">
      <TextField id={`fld-fd-${id}`} label={alone ? q.question : SHORT[id] ?? q.question} hint={hint} unit={q.unit} inputMode="decimal" value={value} tidy={q.unit === '₹' ? tidyAmount : undefined}
        said={id === 'amount' && value.trim() ? amountRead(value) : bd?.problem ?? (value ? readBack(c, id, value) : mine && q.none ? N.ask.none : undefined)} invalid={!!bd} onCommit={(t) => setFact(id, t)} />
      {q.none && !(mine && !value) && <button type="button" data-testid={`dscr-none-${id}`} class={`${QUIET}`} onClick={() => setFact(id, '', true)}>{N.ask.none}</button>}
      {id === 'profit' && <ProfitParts key={`parts-${gen}`} given={c.parts} onUse={fromParts} />}
      {help(id, alone)}
    </div>;
  };
  const slot = (x: Slot) => {
    const names = VARIANTS[x.id] ?? [x.assumption], line = p.assumed.find((a) => names.includes(a.id)), a = BY_ID.get(x.assumption);
    return <div key={x.id} class="mt-8">
      <ProSlot id={`dscr-${x.id}`} mine={x.mine(c.s)} reason={line?.reason ?? a?.reason} onBack={() => update(x.back)}>
        <h3 class="text-base font-semibold text-ink">{N.filled.plain[x.assumption]?.[0] ?? a?.what}</h3>
        <div class="mt-3"><InPlace id={x.assumption} s={c.s} update={update} skip={skip} /></div>
      </ProSlot>
    </div>;
  };
  // A step (FLOW3, the STEP1 demo): its question as the heading, one line of why, the boxes that answer it; in
  // Professional the boxes it holds besides, each filled with the engine's assumption until typed over.
  // A box open in the sheet or in the notepad is put away here, so no two boxes hold one answer.
  const away = (kind: 'fact' | 'slot', id: string) => [sheet, inPad].some((r) => r?.edit.kind === kind && r.edit.id === id);
  const shownIn = (st: Step) => st.facts.filter((f) => walkOf(c.s).includes(f) && factShown(c.s, f) && !away('fact', f));
  // D20: a step of the accounts, reached before their year is named, says so with one way to the year, never an empty step.
  const [explain, setExplain] = useState(false), hints = hintsOn(pro, explain);
  // The officer's questions, once every fact is in: on the case as entered in the steps; on the changes being tried, while
  // the cockpit holds some, in the notepad and its bar (UX-98.2).
  const asks = useMemo(() => (whole ? dscrAsks(c.s) : []), [c.s, whole]), asksIn = useMemo(() => dscrNotes(asks), [asks]);
  const [trial, setTrial] = useState<DscrTrial>(), live = useMemo(() => (trial ? dscrAsks(trial.s) : asks), [trial, asks]);
  const section = (st: Step) => yearOpen(c.s) && BY_YEAR.includes(st.id) ? <section key={st.id} data-step={st.id} hidden={head !== st.id} aria-labelledby={`step-${st.id}-h`} class="@container max-w-[40rem]">
    <h2 id={`step-${st.id}-h`} tabIndex={-1} class={STEP_HEAD}>{st.q}</h2>
    <p data-testid="dscr-year-first" class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{N.form.yearFirst}</p>
    <button type="button" data-testid="dscr-to-year" class={`${QUIET} mt-4`} onClick={() => goHead('fy')}>{N.form.toYear}</button>
  </section> : <section key={st.id} data-step={st.id} hidden={head !== st.id} aria-labelledby={`step-${st.id}-h`} class="@container max-w-[40rem]">
    <h2 id={`step-${st.id}-h`} tabIndex={-1} class={STEP_HEAD}>{st.q}</h2>
    <p class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{st.why}</p>
    {pro && WHY[st.id] && <HintsTick id={`dscr-explain-${st.id}`} on={explain} set={setExplain} />}
    {hints && WHY[st.id] && <p data-testid={`dscr-says-${st.id}`} class="mt-2 max-w-prose text-sm text-ink-muted text-pretty">{WHY[st.id]}</p>}
    <MoreLine pre={`dscr-${st.id}`} more={moreIn(st.slots, extras)} pro={pro} onTurn={() => toWay(!pro)} />
    {st.id === 'repay' && <p data-testid="dscr-lender-lead" class="mt-3 max-w-prose text-base text-ink-muted">{N.form.lender(target.average, target.minimum)}</p>}
    {(st.keys || st.facts.length > 0) && <button type="button" data-testid={`dscr-where-${st.id}`} aria-pressed={where} class={`${QUIET} mt-3`} onClick={() => setWhere((w) => !w)}>{N.form.where}</button>}
    {st.keys && !st.facts.length ? <div id="fld-fd-pl" data-fact="pl" class="mt-4">{booksAsk(st.keys, true)}{help('books', false)}</div> : shownIn(st).map((f) => box(f))}
    {pro && st.slots.map((id) => slotsOf(c.s).find((x) => x.id === id)).filter((x): x is Slot => !!x && !away('slot', x.id)).map(slot)}
    {/* The EMI follows the amount, the rate and the years (MODE2c's links): said where they are typed, worked by the engine. */}
    {st.id === 'loan' && p.loanLine && <p data-testid="dscr-loan-follows" class="mt-4 text-sm text-ink-muted">{N.form.follows(p.loanLine.instalment)}</p>}
    {misfits.filter((m) => MISFIT_STEP[m.field] === st.id).map((m) => <MisfitNote key={m.field} m={m} update={change} />)}
    <OfficerAsks pre="dscr" list={asksIn[st.id]} />
  </section>;
  const at = Math.max(0, STOPS.findIndex(([x]) => x === head)), prev = STOPS[at - 1], ahead = STOPS[at + 1];
  const rowStep = (r: CaseRow, h: HeadId): StepId => (r.edit.kind === 'fact' ? stepOf(c.s, r.edit.id) : r.edit.kind === 'slot' ? stepOfSlot(c.s, r.edit.id) : lastOfHead(c.s, h)) ?? 'repay';
  // REVIEW2: a step's chapter in the data review. Its answers as typed, each opening the one sheet; a figure the engine
  // cannot take (D-UX-438) on its line as typed, with its fix, a tap back to its box; the assumptions it holds; on the
  // loan's last step, what the loan costs from the engine's schedule.
  // The fix said on the line is the one said under its box (the amount's own reading there).
  const problemOf = (id: FactId | undefined, bd: { t: string; problem: string }) => (id === 'amount' && bd.t.trim() ? amountRead(bd.t) : undefined) ?? bd.problem;
  const factInline = (id: FactId): ((done: () => void) => preact.ComponentChildren) | undefined => {
    const q = questionOf(c, id);
    if (q.choices) {
      return (done) => <InlineChoice label={q.question} value={q.value || undefined} options={q.choices!} onPick={(v) => setFact(id, v)} done={done} />;
    }
    if (!CUSTOM.has(id)) {
      return (done) => <InlineText box={`fld-fd-${id}`} label={SHORT[id] ?? q.question} unit={q.unit} inputMode="decimal" value={bad[id]?.t ?? q.value} onCommit={(t) => setFact(id, t)} done={done} />;
    }
    if (id === 'years') {
      return (done) => <InlineText box="years-in" label={q.question} unit="years" inputMode="decimal" value={c.s.loan.instalments ? String(Math.round(Number(c.s.loan.instalments) / 12)) : ''}
        onCommit={(t) => { const n = Number(t); if (Number.isFinite(n) && n > 0) write((x) => ({ ...x, s: writeYears(x.s, { years: String(n), holiday: x.s.loan.moratoriumMonths || '0', ...(x.s.loan.holidayInterest ? { holidayInterest: x.s.loan.holidayInterest } : {}) }), mine: withMine(x.mine, ['years']) })); }} done={done} />;
    }
    if (id === 'repayment') {
      return (done) => <InlineChoice label={q.question} value={c.s.loan.repayment ?? 'emi'}
        options={[{ value: 'emi', label: 'EMI' }, { value: 'equal-principal', label: 'Equal principal' }, { value: 'stepped', label: 'Stepped' }]}
        onPick={(v) => write((x) => ({ ...x, s: { ...x.s, loan: { ...x.s.loan, repayment: v as State['loan']['repayment'] } }, mine: withMine(x.mine, ['repayment']) }))} done={done} />;
    }
    return undefined;
  };
  const bookInline = (k: SizingKey, at: string) => (done: () => void) => <InlineText label={N.size.lines[k]} unit="₹" inputMode="decimal" value={at}
    onCommit={(t) => write((x) => { const b = booksOf(x.s), s = writeBooks(x.s, { ...b, years: b.years.map((yr, i) => (i === 0 ? { ...yr, [k]: t } : yr)) }); return { ...x, s, mine: booksProblems(booksOf(s)).length ? x.mine.filter((m) => m !== 'books') : withMine(x.mine, GIVES.books ?? ['books']) }; })} done={done} />;
  const bookLine = (k: SizingKey, step: 'pl' | 'lb', at: string): ReviewLine => ({ key: `${step}-${k}`, label: N.size.lines[k], text: `₹${at}`, go: () => goHead(step), inline: bookInline(k, at) });
  const linesOf = (st: Step): ReviewLine[] => {
    // The profit and tax read back from the books as typed, each editable right in place.
    if (st.id === 'pl') { const y = booksOf(c.s).years[0]; return y ? PL_KEYS.filter((k) => y[k].trim()).map((k) => bookLine(k, 'pl', y[k])) : []; }
    // The books' borrowings read back a line each, as the profit's are; two or more audited years stay one line over their table.
    const one = st.id === 'lb' && booksOf(c.s).years.length === 1 ? booksOf(c.s).years[0] : undefined;
    const rows = view.sections.flatMap((x) => x.rows.filter((r) => r.whose === 'yours' && rowStep(r, x.id) === st.id && !(one && r.key === 'books')));
    const out: ReviewLine[] = [...(one ? LB_KEYS.filter((k) => one[k].trim()).map((k) => bookLine(k, 'lb', one[k])) : []), ...rows.map((x): ReviewLine => { const was = used.find((u) => u.key === MOVED[x.key])?.was;
      const bd = x.edit.kind === 'fact' ? bad[x.edit.id] : undefined;
      const inline = x.edit.kind === 'fact' ? factInline(x.edit.id) : x.key === 'target' ? (done: () => void) => (
        <div class="space-y-3">
          <InlineText label="Average DSCR benchmark" inputMode="decimal" value={c.s.target.average} onCommit={(average) => update((s) => ({ ...s, target: { ...s.target, average } }))} done={done} />
          <InlineText label="Lowest year DSCR benchmark" inputMode="decimal" value={c.s.target.minimum} onCommit={(minimum) => update((s) => ({ ...s, target: { ...s.target, minimum } }))} done={done} />
        </div>
      ) : undefined;
      // A wrong figure in a box never filled right is still asked for (`left`): counted once, not again for its flag.
      return { key: x.key, label: x.label, text: bd?.t ?? x.value, go: () => openRow(x), ...(inline ? { inline } : {}), ...(bd ? { limit: problemOf(x.edit.kind === 'fact' ? x.edit.id : undefined, bd), counted: x.edit.kind === 'fact' && left.includes(x.edit.id) } : {}),
        ...(pro && x.edit.kind === 'slot' ? { yours: true } : {}), ...(was !== undefined && was !== x.value ? { was } : {}) }; })];
    for (const id of st.facts) { const bd = bad[id];
      const inline = factInline(id);
      if (bd && !rows.some((r) => r.edit.kind === 'fact' && r.edit.id === id)) out.push({ key: `bad-${id}`, label: SHORT[id] ?? questionOf(c, id).question, text: bd.t, limit: problemOf(id, bd), counted: left.includes(id),
        ...(inline ? { inline } : {}),
        go:() => { goHead(st.id); afterDraw(() => focusBox(document.getElementById(`fld-fd-${id}`))); } }); }
    return out;
  };
  const chapters: ReviewChapter[] = STOPS.map(([id, , short]) => {
    const st = steps.find((x) => x.id === id);
    if (!st) return { id, name: short, left: 0, done: whole, lines: [], stop: true };
    const n = stepLeft(c, st);
    return { id, name: short, left: n, done: n === 0 && (st.facts.length > 0 || !!st.keys), lines: [] };
  });
  // The case stands when it meets every benchmark set; until then only the cockpit shows, unless this file was bought before.
  const { open: paid, bought } = usePaid('dscr', fileName(c.s, p, 'pdf')), { viable, gated } = viability({ stands: r.state === 'carries', figures: whole, bought });
  // The answer's page (UX-30.1): the one Make it work or Fine-tune first; once the case stands, how each year pays, the bank's
  // other tests, the statement line by line and the names it carries (DESK-DSCR). The rail's Answer opens it; a loaded example and Carry on land here.
  const answerPage = <section key={LAST} data-step={LAST} hidden={head !== LAST} data-answered={head === LAST && whole ? '' : undefined} aria-labelledby={`step-${LAST}-h`} class="ans-page">
    <h2 id={`step-${LAST}-h`} tabIndex={-1} class="sr-only">{N.form.answer}</h2>
    <div class={MEASURE}>
      {!whole && <div class="max-w-3xl" aria-live="polite">{can}</div>}
      {whole && <div id="answer"><Cockpit s={c.s} update={change} put={put} used={used} undo={undo} keep={() => setUsed([])} gated={gated} mend={!viable} why={gated && !trial ? yearsIn : undefined} onTrial={setTrial} asks={{ n: live.length, onReview: () => desk.review() }} /></div>}
      <Misfits ms={misfits} update={change} />
      {whole && !gated && <>{why}{more}{working}<div class="mt-10 max-w-3xl"><DocFactsForm s={c.s} update={update} /></div></>}
      {head === LAST && <p data-testid="dscr-kept" class="mt-8 text-sm text-ink-muted"><Kept /></p>}
    </div>
  </section>;

  // A line of the notes with no box of its own to open in place, and an answer reached from the answer's page: the one sheet.
  const keepRow = (r: CaseRow) => { if (r.edit.kind === 'assumption') { const id = r.edit.id, line = p.assumed.find((a) => a.id === id); if (line && !kept[id]) setKept((k) => ({ ...k, [id]: { line, s: c.s } })); } };
  const openRow = (r: CaseRow) => { keepRow(r); setSheet(r); };
  // Back to the button it was opened from: the row on Your case, or the answer on the rail (RAIL1).
  const shut = () => { const k = sheet?.key; setSheet(undefined); afterDraw(() => [...document.querySelectorAll<HTMLElement>(`[data-testid="case-edit-${k}"], [data-case-entry][data-k="${k}"]`)].find((b) => b.offsetParent)?.focus()); };
  const slotOf = (id: string) => slotsOf(c.s).find((x) => x.id === id);
  const inSheet = (r: CaseRow) => {
    const e = r.edit;
    if (e.kind === 'fact') return box(e.id, true);
    if (e.kind === 'slot') { const x = slotOf(e.id); return x && slot(x); }
    const k = kept[e.id], mine = !p.assumed.some((a) => a.id === e.id);
    return <div data-testid={`in-place-${e.id}`}><InPlace id={e.id} s={c.s} update={update} skip={skip} />
      {mine && k && <button type="button" data-testid={`back-${e.id}`} class={`${QUIET} mt-3`} onClick={() => update(() => k.s)}>{N.filled.back}</button>}</div>;
  };
  const caseSheet = sheet && <Sheet title={N.yourCase.sheet(sheet.label)} onClose={shut} testid="case-sheet">
    <div class="-mt-6">{inSheet(sheet)}</div>
    <div class="mt-6"><button type="button" data-testid="case-sheet-done" class={MAIN} onClick={shut}>{N.yourCase.done}</button></div>
  </Sheet>;

  // The step's empty boxes, named after Continue: each a tap to its box (walk-and-space, repeat 2).
  const emptyOf = (st: Step): { label: string; to: string }[] => {
    if (yearOpen(c.s) && BY_YEAR.includes(st.id)) return [];
    if (st.keys) { const fys = sizingYears(c.s);
      return booksOpen(c.s, st.keys).map((x) => { const [k, i] = x.at.split('-'); return { label: N.size.lines[k as SizingKey] + (fys.length > 1 ? `, FY ${fys[Number(i)]}` : ''), to: `size-${i}-${k}` }; }); }
    const open = new Set(unanswered(c));
    return st.facts.filter((f) => open.has(f) && walkOf(c.s).includes(f) && factShown(c.s, f)).map((f) => ({ label: SHORT[f] ?? N.label[f], to: `fld-fd-${f}` }));
  };
  const shownFact = (id: FactId) => {
    const t = factsOf(c).find((f) => f.id === id)?.text?.trim();
    return t && t !== '—' ? t : undefined;
  };
  // The read-back already carries its ₹ or % (factsOf); a typed figure may too: each mark said once ("₹₹10 lakh", PR #505).
  const rupee = (t: string) => (t.startsWith('₹') ? t : `₹${t}`), pct = (t: string) => (t.endsWith('%') ? t : `${t}%`);
  const loanAmt = (c.s.loan.amount ?? '').trim();
  const loanRate = (c.s.loan.ratePct ?? '').trim();
  const loanYears = shownFact('years');
  const dscrKpis: SheetKpi[] = [
    { id: 'borrower', label: 'Borrower', value: c.s.borrower ? BORROWER_CHOICES.find((b) => b.id === c.s.borrower)?.label : undefined },
    { id: 'loan', label: 'Loan amount', value: shownFact('amount') ? rupee(shownFact('amount')!) : (loanAmt && loanAmt !== '—' ? rupee(loanAmt) : undefined) },
    { id: 'rate', label: 'Rate', value: loanRate ? pct(loanRate) : undefined },
    { id: 'tenure', label: 'Tenure', value: loanYears },
  ];
  const most = p.one?.amount ?? p.largest?.most;
  if (whole) dscrKpis.push({ id: 'avg', label: 'Average DSCR', value: p.average }, { id: 'low', label: 'Minimum DSCR', value: p.lowest, sub: p.lowestYear }, { id: 'max', label: 'Maximum eligible loan', value: most !== undefined ? `₹${inr(most)}` : undefined });
  // The case as the officer reads it: the notes with their questions, what is assumed, the pages of the download itself.
  const figures = whole, [today, setToday] = useState('');
  useEffect(() => setToday(isoDate(new Date())), []);
  const made = usePadDoc(c.s, p, view, { today, on: figures, example: !!ex.on, wait: head === LAST ? 120 : 600 });
  const padPages = useMemo(() => (made ? reportPages(made.doc, paid || !!ex.on) : []), [made, paid, ex.on]);
  const rowsAll = view.sections.flatMap((x) => x.rows), padRow = (r: CaseRow) => assumedEdit(<InPad on={(open) => { if (open) keepRow(r); setInPad(open ? r : undefined); }}><div class="-mt-6">{inSheet(r)}</div></InPad>);
  const editOf = (to: string) => { const book = /^size-0-(.+)$/.exec(to), fact = /^fld-fd-(.+)$/.exec(to);
    if (book) return bookInline(book[1] as SizingKey, booksOf(c.s).years[0]?.[book[1] as SizingKey] ?? '');
    return fact ? factInline(fact[1] as FactId) : undefined; };
  const parts = caseNotes({ steps, asks: live, linesOf, emptyOf, leftOf: (st) => stepLeft(c, st), toBox: (to) => { if (head === LAST) { toBox(to); return; } const st = steps.find((x) => emptyOf(x).some((l) => l.to === to)); if (st) goHead(st.id); afterDraw(() => { const el = document.getElementById(to), b = el?.matches('input, select') ? el : el?.querySelector<HTMLElement>('input, select, button'); if (b) focusBox(b); }); },
    edit: editOf, totals: whole && p.schedule ? { loan: { label: D.instalment, value: p.schedule.level } } : {} });
  // Drawings nobody gave are no gap in the form, but the officer's question about them needs their box beside it.
  const drawRow = rowsAll.find((r) => r.key === 'slot-drawings');
  if (drawRow?.whose === 'assumed') parts.find((x) => x.id === 'who')?.blanks.push({ key: boxOf(drawRow.key), label: drawRow.label, wanted: false, inline: padRow(drawRow), go: () => openRow(drawRow) });
  const assumedList = assumedRows(view, (key) => key === inPad?.key || !!kept[key.replace('assumed-', '')], (id) => { const a = p.assumed.find((x) => x.id === id) ?? BY_ID.get(id); return a && { why: a.why, ...(a.reason ? { reason: a.reason } : {}) }; });
  const tryP = useMemo(() => trial && previewOf(trial.s), [trial]);
  const tryGlance = useMemo(() => { const d = trial && tryP && today ? statementDoc(trial.s, tryP, today, caseOf({ ...c, s: trial.s }, tryP, [])) : undefined; return d && glancePart(d); }, [trial, tryP, today]);
  const ok = trial ? trial.ok : r.state === 'carries', now_ = tryP ?? p;
  const pane = desk.pane({ queries: live, parts, left: left.length, figures, stuck, gate: gated ? (trial?.ok ? D.gateTry : D.gate) : undefined, toNext: () => { const st = steps.find((x) => stepLeft(c, x) > 0); if (st) goHead(st.id); },
    ...(whole ? { verdict: [ok ? D.works : D.short, ...(now_.lowest ? [D.lowest(now_.lowest)] : [])].join(' · ') } : {}),
    ...(trial ? { preview: { glance: tryGlance } } : {}),
    known: { kpis: dscrKpis }, assumed: { lines: made ? assumedLines(made.doc, () => undefined) : [], rows: assumedList.map((x) => x.row), editLine: () => undefined, editRow: (a) => { const r = assumedList.find((x) => x.row.id === a.id)?.from; return r && padRow(r); } },
    ...(made ? { paper: { doc: made.doc, pages: padPages, counted: made.pages, files: <DscrFiles s={c.s} p={p} view={view} asked={unansweredNeeds(c)} total={made.pages.total} /> } } : {}),
  });
  return <ExampleScope c={ex.on ? exCase() : caseIn(LIB, ex.id)} on={ex.on}><div ref={root} data-testid="report" data-across data-mode={pro ? 'pro' : 'simple'} data-example={ex.on || undefined} class="pb-6" onKeyDown={desk.onEnter} onClickCapture={linked}>
    <FlowMark f={flow} />
    {!ex.on && <ClientBand key="client" f={cf} />}
    <ModuleShell kept={head === LAST ? '' : <Kept />}
      wide={head === LAST}
      steps={STOPS.map(([id, name, short], idx) => ({ id, name: short, full: name, done: !!chapters[idx]?.done }))}
      at={at}
      onGo={(i) => goHead(STOPS[i][0])}
      barLabel="Steps of the DSCR"
      barTid={(id) => `dscr-bar-${id}`}
      sheet={{
        chapters,
        title: c.s.doc.borrower,
        untitled: N.form.untitled,
        subtitle: c.s.borrower ? `${BORROWER_CHOICES.find((b) => b.id === c.s.borrower)?.label ?? c.s.borrower}${loanYears ? ` · ${loanYears}` : ''}` : undefined,
        label: N.form.rail,
        tid: (id) => `dscr-head-${id}`,
        left: left.length,
        leftTid: 'dscr-left',
        sheet: N.form.sheet,
        endWord: N.form.end,
        counted: true,
        all: head === LAST,
      }}
      phoneBar={pane.phoneBar} rail={pane.rail}
      head={<>
    <ToolTitle tool="dscr" id="dscr-title" focus title={N.title} />
    <ModeRow actions={<StartRow c={start} example={<ExampleLink lib={LIB} onLoad={ex.load} row />} client={cf} offExample={() => ex.clear()} />}><ModeSwitch ways={WAYS} at={pro ? 'pro' : 'simple'} label={N.mode.label} extraCount={(() => { const st = steps.find((x) => x.id === head); if (!st) return 0; const m = moreIn(st.slots, extras); return m.assumed + m.yours + m.optional; })()} onPick={(m) => toWay(m === 'pro')} /></ModeRow>
    {!ex.on && <PayReturn pre="" class="mt-6" onOpen={toFiles} />}
    {held && !ex.on && <Resume c={held.c} p={previewOf(held.c.s)} r={readingOf(held.c, previewOf(held.c.s))}
      onGo={() => {
        const h = held;
        carryOn(h);
        // Carry on comes back to the next question: the step that asks it, or the answer once all are in.
        flip(stepsOf(h.c.s).find((x) => stepLeft(h.c, x) > 0)?.id ?? LAST);
      }}
      onFresh={() => { setOwnCase(blankCase(thisMonth())); fresh(); keepMarks('dscr', undefined); }} />}
    {/* MODE4: what a figure leaves out, once one shows; before that the rail's counts and the answer's chips say it. */}
    {mark && !waiting && head === LAST && <p data-testid="mark" class="mt-2 text-base text-ink-muted"><span class="mr-1.5 inline-flex items-center rounded-full bg-warn-tint px-2 py-0.5 text-sm font-semibold text-warn">{N.provisional}</span>{' '}{mark}</p>}
    {head === LAST && !waiting && <Pin watch="answer-h" state={r.state} word={story.can.word} a={needs ? r.text : story.can.a} />}
    </>}>
        <RequiredBox.Provider value={desk.needed}>
        <div class="mt-6 lg:mt-8">{steps.map(section)}{answerPage}</div>
        {caseSheet}
        {/* Continue, then Back, under the boxes on the left; at the answer, the way to the statement's pages once the case stands. */}
        <DeskFoot pre="dscr" desk={desk} next={ahead?.[0]} back={prev?.[0]}>
          {head === LAST && figures && viable && <button type="button" data-testid="dscr-peek" data-flow-report="" class={BUTTON} onClick={() => desk.openReport()}>{D.see}</button>}
        </DeskFoot>
        </RequiredBox.Provider>
    </ModuleShell>
  </div></ExampleScope>;
}

/** The profit in its parts (the walk's swap, kept on the form): net profit, interest, depreciation and tax, added by the
 * engine; the total is the profit, and its depreciation answers that question too. */
function ProfitParts({ given, onUse }: { given?: string[]; onUse: (total: string, parts: string[]) => void }) {
  const P = N.ask.parts, [vals, setVals] = useState<string[]>(given ?? ['', '', '', '']), [tried, setTried] = useState(false);
  const sum = profitParts(vals);
  const go = () => { setTried(true); if (sum.text && !sum.problem) onUse(sum.text, vals); };
  return <details data-testid="dscr-parts" class="ans-fold mt-3" open={!!given?.length}>
    <summary>{P.open}</summary>
    <div class="mt-3 grid gap-3">
      {P.items.map((label, i) => <TextField key={label} id={`fld-fd-profit-part-${i}`} label={label} unit="₹" inputMode={i ? 'decimal' : 'text'} value={vals[i] ?? ''}
        hint={i ? undefined : P.minus} said={tried && sum.at === i ? sum.problem : undefined} invalid={tried && sum.at === i}
        onCommit={(t) => setVals((v) => { const n = [...v]; n[i] = t; return n; })} />)}
      <p class="flex items-baseline justify-between gap-3 text-base font-semibold text-ink"><span>= {P.total}</span>
        <output data-testid="dscr-parts-total" aria-live="polite" class="num">{sum.total ?? '—'}</output></p>
      <div><button type="button" data-testid="dscr-parts-use" class={MAIN} onClick={go}>{N.form.useTotal}</button></div>
    </div>
  </details>;
}

/** A statement's figure as rupees, a loss with a true minus sign before the ₹. */
const rupees = (t: string) => (t.startsWith('-') ? `−₹${t.slice(1)}` : `₹${t}`);

const KEPT = 'Your answers stay on this device, in this browser only.';
/** The kept line, true for a device signed in to an account (SUBS7): a client's projects then travel, sealed. Read after the page wakes, so the server's page and the first paint agree. */
function Kept() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(flagged()), []);
  return <>{on ? 'Your answers stay in this browser; a client’s projects are synced across your devices, encrypted.' : KEPT}</>;
}

/** What a figure typed reads as, in the engine's words (₹6 lakh), or nothing when it is said as typed. */
function readBack(c: Case, id: FactId, t: string): string | undefined {
  if (factProblem(id, t) || !t.trim()) return undefined;
  const text = factsOf({ s: writeFact(c.s, id, t), mine: [...c.mine, id] }).find((f) => f.id === id)?.text;
  return text && text.replace(/[\s,%]/g, '') !== t.replace(/[\s,%]/g, '') ? N.ask.reads(text) : undefined;
}

/**
 * How it adds up (Rahul, 21-11-2026: "more intuitive … no repetitive communication and no confusing turn of phrase"):
 * where the answer stands, the one sum read down from the profit to the DSCR, what it leaves out, the bank's other
 * checks, the past years and the schedule. The targets are the tiles' and the room to move sits with the ways that
 * work, above; neither is said again here.
 */
/** An empty box, drawn as one: a dashed outline (what is still needed). */
const EMPTY = 'inline-flex min-h-9 items-center rounded-full border border-dashed border-edge px-3.5 text-ink';

/**
 * What is still needed (Rahul, 21-11-2026, point 2: "find a more intuitive way to communicate it"): the count, large, and
 * each one as an empty box, a tap from its own box in the form. Never a sentence listing them.
 */
function Needs({ c, p, go }: { c: Case; p: Preview; go: (to: string) => void }) {
  const links = needLinks(c.s, p);
  return <div data-testid="todo" class="mt-1">
    <p class="flex items-baseline gap-3"><span data-testid="todo-count" class="figure text-[2.75rem] leading-none text-ink">{links.length}</span>
      <span class="text-lg text-ink-muted">{N.todo.left(links.length)}</span></p>
    <ul aria-label={N.todo.label} class="mt-4 flex flex-wrap gap-2">
      {links.map((l) => <li key={l.full}>{l.to
        ? <a href={`#${l.to}`} title={l.full} onClick={(e) => { e.preventDefault(); go(l.to as string); }} class={`${EMPTY} min-h-11 text-base hover:bg-ink/6`}>
          {l.text}<span aria-hidden="true" class="ml-1.5 text-ink-muted">→</span></a>
        : <span title={l.full} class={`${EMPTY} min-h-11 text-base`}>{l.text}</span>}</li>)}
    </ul>
  </div>;
}


function Working({ s, p }: { s: State; p: Preview }) {
  return <div class="mb-4">
    <p data-testid="dscr-status" data-result={p.blocked ? 'blocked' : p.needs.length ? 'provisional' : 'ready'} class="ans-status mb-1 text-base text-ink">{statusText(p)}</p>
    {p.needs.length > 0 && <ul data-testid="dscr-needs" aria-label={N.todo.label} class="mb-3 flex flex-wrap gap-2">{needLinks(s, p).map((l) => <li key={l.full} title={l.full} class={`${EMPTY} text-sm`}>{l.text}</li>)}</ul>}
    {p.blocked && <><p data-testid="dscr-blocked" role="alert" class="text-bad">{p.blocked}</p><TellUs /></>}
    {p.past?.reconcile && <p data-testid="dscr-reconcile" class="mt-2 text-sm text-ink-muted">{keepYears(p.past.reconcile)}</p>}
    {p.beforeStart && <p data-testid="dscr-before-start" class="mt-2 text-sm text-ink-muted">{p.beforeStart}</p>}
    {p.notCounted && <p data-testid="dscr-not-counted" class="mt-2 text-sm text-ink-muted">{p.notCounted}</p>}
    {p.notes.length > 0 && <ul data-testid="dscr-notes" class="mt-2 space-y-0.5 text-sm text-warn">{p.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
  </div>;
}

/** The assumptions in their data file's order, so a line changed in place keeps its place. */
const IN_ORDER = DEFAULTS_FILE.assumptions.map((a) => a.id);

/**
 * What we filled in, as a term sheet (PIC2, Rahul, 13-11-2026: "We still haven't figured out the 'We filled in the rest'
 * section"): under each group's head, a ruled line for each assumption, what it is on the left and as taken on the
 * right, the way a lender's key facts statement or a "check your answers" page lays out what was settled. A tap on a
 * line opens its reason and Change. With `edit` (Simple mode), Change opens the line's own control right under it
 * (Rahul, 21-11-2026: "the change should happen right where the change button appears"), with Done and Put it back
 * beside it; the answer above moves as it is typed, and a line changed stays listed as changed by you. Without it, or for
 * a line with no control here, Change goes to its box in Expert mode. A figure on a line is the data file's own.
 */
function Assumed({ p, onChange, edit }: { p: Preview; onChange: (where?: string) => void; edit?: { s: State; update: Update } }) {
  const F = N.filled;
  // The line open for a change, and for each line changed here, the line as it was listed and the case when Change was tapped.
  const [open, setOpen] = useState<string>();
  const [was, setWas] = useState<Record<string, { line: AssumedLine; s: State }>>({});
  const box = useRef<HTMLDivElement>(null);
  // The line's control takes the focus as it is drawn; on a touch screen its box waits for a tap (focusBox).
  useLayoutEffect(() => {
    if (!open) return;
    const first = box.current?.querySelector<HTMLElement>('input:not([type=radio]), input:checked, select, textarea, input');
    focusBox(first, { preventScroll: true });
    box.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [open]);
  const held = new Set(p.assumed.map((a) => a.id));
  const lines = [...p.assumed, ...Object.values(was).map((w) => w.line).filter((l) => !held.has(l.id))]
    .sort((x, y) => IN_ORDER.indexOf(x.id) - IN_ORDER.indexOf(y.id));
  const rows = lines.map((a) => ({ ...a, mine: !held.has(a.id), why: plain(a.why), what: F.plain[a.id]?.[0] ?? a.what, shown: F.plain[a.id]?.[1] ?? a.shown }));
  if (!rows.length) return null;
  const groups = (Object.keys(F.groups) as (keyof typeof F.groups)[]).map((g) => [g, rows.filter((a) => (F.of[a.id] ?? 'profit') === g)] as const).filter(([, r]) => r.length);
  const row = (id: string) => document.querySelector<HTMLDetailsElement>(`[data-testid="assumed-${id}"] details`);
  const change = (a: AssumedLine) => {
    if (!edit || !changedInPlace(a.id)) { onChange(a.where); return; }
    const line = p.assumed.find((x) => x.id === a.id) ?? was[a.id]?.line ?? a;
    setWas((w) => ({ ...w, [a.id]: { line, s: edit.s } }));
    setOpen(a.id);
  };
  const done = (id: string) => { setOpen(undefined); const d = row(id); if (d) { d.open = false; d.querySelector('summary')?.focus(); } };
  return <div data-testid="dscr-assumed" class="terms">
    {groups.map(([g, list]) => <section key={g} aria-labelledby={`assumed-${g}`}>
      <h3 id={`assumed-${g}`} class="terms-head">{F.groups[g]}</h3>
      <ul class="terms-list">
        {list.map((a) => <li key={a.id} data-testid={`assumed-${a.id}`} data-mine={a.mine || undefined} class="terms-row">
          <details class="assumed" onToggle={(e) => { if (!(e.currentTarget as HTMLDetailsElement).open && open === a.id) setOpen(undefined); }}>
            <summary class="terms-line">
              <span class="terms-what">{a.what}</span>{' '}
              <span class="terms-value">{a.mine ? <span class="inline-flex items-center gap-1.5"><Tick />{F.mine}</span> : a.shown}</span>
              <svg aria-hidden="true" viewBox="0 0 16 16" class="assumed-chev"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" /></svg>
              {/* Why, in one sentence, at a glance; the whole of it and where it comes from on tap (NEW4). */}
              {a.reason && !a.mine && <span data-testid={`assumed-${a.id}-reason`} class="terms-reason">{a.reason}</span>}
            </summary>
            <div class="terms-why">
              {beyond(a.why, a.mine ? undefined : a.reason) && <p>{beyond(a.why, a.mine ? undefined : a.reason).replace(/\.?$/, '.')}</p>}
              <p class="mt-1">{SHARED.ownSet(ASSUMED_SET)}</p>
              {a.where && open !== a.id && (edit && changedInPlace(a.id)
                ? <button type="button" data-testid={`change-${a.id}`} class={`${QUIET}`} onClick={() => change(a)}>{F.change1}<span class="sr-only">: {a.what}</span></button>
                : <a href={`#${a.where}`} class={`${QUIET}`} onClick={(e) => { e.preventDefault(); change(a); }}>{F.change1}<span class="sr-only">: {a.what}</span></a>)}
            </div>
            {edit && open === a.id && <div ref={box} data-testid={`in-place-${a.id}`} role="group" aria-label={`${F.change1}: ${a.what}`} class="terms-edit">
              <InPlace id={a.id} s={edit.s} update={edit.update} />
              <div class="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" data-testid={`done-${a.id}`} onClick={() => done(a.id)}
                  class="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-base font-semibold text-canvas hover:bg-ink/85">{F.done}</button>
                {a.mine && was[a.id] && <button type="button" data-testid={`back-${a.id}`} class={QUIET} onClick={() => edit.update(() => was[a.id].s)}>{F.back}</button>}
              </div>
            </div>}
          </details>
        </li>)}
      </ul>
    </section>)}
  </div>;
}

/** Answers kept from a last visit (point 1): the start shows them as one card to pick up, never as the report. */
function Resume({ c, p, r, onGo, onFresh }: { c: Case; p: Preview; r: ReturnType<typeof readingOf>; onGo: () => void; onFresh: () => void }) {
  const walk = walkOf(c.s), done = walk.every((id) => c.mine.includes(id)), asked = amountOf(c.s.loan.amount);
  const who = BORROWER_CHOICES.find((b) => b.id === c.s.borrower)?.label;
  return <div data-testid="resume" class="mt-8 max-w-[44rem] rounded-card border border-line bg-field px-4 py-3">
    <p class="kicker text-ink-muted">{N.resume.title}</p>
    <div class="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div class="min-w-0">
        <p class="text-base text-ink">{[who, asked && c.mine.includes('amount') ? N.resume.loan(money(asked)) : undefined].filter(Boolean).join(' · ') || N.resume.some}</p>
        {done && r.hero ? <p class="mt-1 text-base text-ink-muted">{r.hero.lead.replace(/^can support/, N.resume.carries)} <span class="figure text-xl text-ink"><Rupee text={r.hero.figure} /></span>{p.average ? ` · DSCR ${p.average}` : ''}</p>
          : <p class="mt-1 text-base text-ink-muted">{N.resume.count(c.mine.filter((id) => walk.includes(id)).length, walk.length)}</p>}
      </div>
      <div class="flex items-center gap-1">
        <button type="button" data-testid="resume-go" class="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-canvas hover:bg-ink/85" onClick={onGo}>{done ? N.resume.see : N.resume.go}</button>
        <button type="button" data-testid="resume-fresh" class={QUIET} onClick={onFresh}>{N.resume.fresh}</button>
      </div>
    </div>
  </div>;
}
