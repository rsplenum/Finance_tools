/**
 * The DSCR (NEW1, finished in NEW1b from Rahul's review of 12-11-2026): what DSCR is in a few words, then the eight
 * questions one a screen (so a phone's keyboard never hides the box), then the report: the reading in one sentence, the
 * figures a lender reads first, the DSCR by year against the level, the cash against the repayments, the ways that work
 * when it falls short, the answers as one sentence of tappable figures and the paper. Undo and Start over sit on top of
 * the report. Closed below: the working; Professional mode, which lists what we assumed and holds every setting; the
 * paper. Figures: the engine only, by way of `worked.ts` and `model.ts`.
 */
import type { ComponentChildren } from 'preact';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { isoDate } from '../download';
import { SHARED, beyond, plain } from '../words';
import { focusBox, goTo, keepYears, keypad, Tick } from '../fields';
import { Ask, type AskQuestion, type Still } from '../worked/Ask';
import { Taking } from '../worked/Still';
import { useWorkedKept, over } from '../worked/kept';
import { MAIN, QUIET, Reading } from '../worked/parts';
import { Asked, CaseLine, Facts, Paper, Pin, Plans, Tall, Tests, Tile, toBlock, Using, Weigh, YearStrip, type CaseFact } from '../worked/answer/parts';
import { storyOf } from './answer';
import { Answer, Rupee } from './Case';
import { Sheet } from '../worked/Sheet';
import { Scenarios } from '../worked/Scenarios';
import type { ScenarioText } from '../worked/scenarios';
import { changedInPlace, DownloadSection, InPlace, LenderLines, needLinks, PastTable, Professionals, StatementSheet, type Update } from './Calculator';
import DEFAULTS_FILE from '../../../engine/data/defaults.json';
import { inr } from '../../../engine/util';
import { ASSUMED_SET, BORROWER_CHOICES, frontDoor, scenariosOf, latestChoices, statusText, withInstalments, type AssumedLine, type Preview, type State } from './model';
import {
  applyOption, blankCase, cardsOf, changedFacts, unanswered, unansweredNeeds, withoutExample, FACTS, factProblem, factsOf, factText,
  AUDITED_WALK, askedBy, GIVES, interestProblem, markOf, money, NEW_BUSINESS, NONE_FACTS, optionsFor, previewOf, profitParts, readingOf, walkOf, withMine, writeAhead, writeBooks,
  writeFact, writeLoans, writeRepayment, writeSizing, writeYears,
  tallOf, type Case, type FactId, type OptionCard,
} from './worked';
import { amountOf, runOf, yearsOf } from './model';
import { AskHelp } from './AskHelp';
import { AheadAsk, BooksAsk, LoansAsk, RepayAsk, SizeAsk, YearsAsk } from './LoanAsk';
import { Limits, Room } from './Pictures';
import { N, STORY, W } from './words';
import { ExampleBand, ExampleHint, ExampleLink, ExampleScope, caseIn, entryOf, libraryOf, useExample } from '../LoadExample';
import { DSCR_EXAMPLES } from './examples';

/** The cases to load (UX-8.5): Asha Traders first, then each kind of loan and borrower (examples.ts). */
const LIB = libraryOf(DSCR_EXAMPLES);
import { ClientBand, ClientLink, useClientFor } from '../clients/ForClient';
import { flagged } from '../account/local';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { ProFields, proFieldsAt, proFieldsOn, type ProField } from '../worked/ProFields';
import { FlowMark, may, type Flow } from '../worked/Flow';

const thisMonth = () => isoDate(new Date()).slice(0, 7);
/** Version 2 (21-11-2026): working-capital interest, each running loan's terms and the new loan's start are asked; one
 * EMI figure for every running loan no longer stands. Version 3 (REV7, 22-11-2026): the audited accounts and the year
 * ahead are asked; the finance cost comes in its two parts. Where a case opens is worked out from it (`viewOf`). */
const KEPT_VERSION = 4;
/** Version 4 (EMPTY1, 26-11-2026): the page opens empty; an older draft's unanswered facts held the example's figures, now dropped. */

type View = { at: 'intro' } | { at: 'ask'; i: number; from: 'intro' | 'report'; single?: boolean } | { at: 'report' };
/** Two ways in (NEW1c, Rahul, 12-11-2026): Simple ends on the answer and says what it filled in; Professional on every field. */
type Mode = 'simple' | 'pro';
/** The kept case: the answers and, for a professional, the mode. */
type Kept = Case & { pro?: boolean };

/** Where a case opens: nothing answered, the start; every needed fact answered, the report; else the next question. */
function viewOf(c: Case): View {
  if (!c.mine.length) return { at: 'intro' };
  const walk = walkOf(c.s);
  if (walk.every((id) => c.mine.includes(id))) return { at: 'report' };
  return { at: 'ask', i: Math.max(0, walk.findIndex((id) => !c.mine.includes(id))), from: 'intro' };
}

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

/** One question as the screen asks it: the borrower's answer in the box, empty until given. */
function questionOf(c: Case, id: FactId): AskQuestion {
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
    ...(all ? { hint: N.ask.interestOf(money(all)) } : {}), ...(id === 'profit' && c.parts ? { parts: c.parts } : {}),
  };
}

export function DscrWorked() {
  // Opens empty (EMPTY1, Rahul, 26-11-2026): never an example; a draft the borrower kept comes back.
  const [ownCase, setOwnCase] = useState<Case>(() => blankCase(thisMonth()));
  const [view, setView] = useState<View>({ at: 'intro' });
  // Answers kept from a last visit never open the report by themselves (Rahul, 22-11-2026, point 1: "Opening DSCR
  // immediately fills the form and takes you to output … confusing to a new user"): the start shows, with a card to pick up.
  const [resume, setResume] = useState(false);
  const [mode, setMode] = useState<Mode>('simple');
  // The Professional fields (MODE1): the question each was first shown on, and those the reader changed, as they were listed.
  const proBook = useRef(new Map<string, number>());
  const [proMine, setProMine] = useState<Record<string, { line: AssumedLine; s?: State; at?: View }>>({});
  const [past, setPast] = useState<Case[]>([]), last = useRef(0);
  const [used, setUsed] = useState<{ title: string; was?: { amount: string; term: string } }>();
  const [cleared, setCleared] = useState<Case>();
  const [open, setOpen] = useState<FactId>();
  // The year weighed (Demo B): the lowest until another is tapped in the strip.
  const [yr, setYr] = useState<string>();
  // Professional mode, from the start: every fact the borrower's and empty, the stated assumptions kept.
  const [emptied, setEmptied] = useState<Case>();
  // The worked example (EXAMPLE1): loaded on a tap, a case of its own the page reads and changes while it is loaded; the
  // borrower's own case and their kept draft wait untouched, and Clear puts the page back as it was, view and undo alike.
  const ex = useExample<Case, { view: View; mode: Mode; resume: boolean; past: Case[]; used?: { title: string }; cleared?: Case; open?: FactId; emptied?: Case }>(ownCase, setOwnCase, {
    make: (id) => entryOf(DSCR_EXAMPLES, id).make(thisMonth()),
    snap: () => ({ view, mode, resume, past, used, cleared, open, emptied }),
    restore: (v) => { setView(v.view); setMode(v.mode); setResume(v.resume); setPast(v.past); setUsed(v.used); setCleared(v.cleared); setOpen(v.open); setEmptied(v.emptied); },
    enter: () => { setView({ at: 'report' }); setMode('simple'); setResume(false); setPast([]); setUsed(undefined); setCleared(undefined); setOpen(undefined); setEmptied(undefined); },
    blank: (x) => !x.mine.length && JSON.stringify(x.s) === JSON.stringify(blankCase(thisMonth()).s),
    home: () => { setView({ at: 'intro' }); setMode('simple'); setResume(false); setPast([]); setUsed(undefined); setCleared(undefined); setOpen(undefined); setEmptied(undefined); },
  });
  const c = ex.s, setC = ex.set;
  // The mode is kept with the answers, so a professional comes back to every field. Only the borrower's own case is kept,
  // with the mode it had before an example was loaded: nothing done in the example is ever written to the draft.
  const ownMode = ex.on ? ex.before?.mode ?? mode : mode;
  const kept = useMemo<Kept>(() => (ownMode === 'pro' ? { ...ownCase, pro: true } : ownCase), [ownCase, ownMode]);
  useWorkedKept<Kept>({
    tool: 'dscr', version: KEPT_VERSION, blank: () => blankCase(thisMonth()), forward,
    isBlank: (x) => !x.mine.length && JSON.stringify(x.s) === JSON.stringify(blankCase(thisMonth()).s),
  }, kept, (x) => { setOwnCase({ s: x.s, mine: x.mine, ...(x.parts ? { parts: x.parts } : {}) }); setMode(x.pro ? 'pro' : 'simple'); setResume(true); });
  // For a client (SUBS2): who runs it, its latest year and that year's books from the card, over the borrower's own case.
  const cf = useClientFor<Case>('dscr', ownCase, setOwnCase, () => import('../clients/map-dscr').then((m) => m.toDscr), () => blankCase(thisMonth()));
  const p = useMemo(() => previewOf(c.s), [c.s]);
  const r = readingOf(c, p);
  const options = useMemo(() => (r.state === 'short' || r.state === 'cannot' ? optionsFor(c.s, p) : []), [c.s, p, r.state]);

  // Undo: every change made from the report, the last twenty; typing in Professional mode counts as one change a pause.
  const remember = (x: Case, typing = false) => {
    const now = Date.now();
    if (typing && now - last.current < 1500) { last.current = now; return; }
    last.current = typing ? now : 0;
    setPast((h) => [...h.slice(-19), x]);
  };
  const undo = () => { const h = past[past.length - 1]; if (!h) return; changed.current = true; setPast(past.slice(0, -1)); setC(h); setUsed(undefined); last.current = 0; };
  const own = c.mine.length > 0;

  // A change from Professional mode: whatever fact it touched becomes the borrower's.
  const update: Update = (f) => { remember(c, true); setC((x) => { const s = f(x.s); return { s, mine: withMine(x.mine, changedFacts(x.s, s)) }; }); };
  // A change from a button on the report: one change, undone in one step.
  const change: Update = (f) => { remember(c); setC((x) => { const s = f(x.s); return { s, mine: withMine(x.mine, changedFacts(x.s, s)) }; }); };
  // The scenarios as the engine reads them, over the case as it stands (SUBS4).
  const scView = useCallback((l: ScenarioText[]) => scenariosOf({ ...c.s, scenarios: l }), [c.s]);
  // DSCR7, point 7: where the report was left. Back, or one answer changed, returns to that very place; the last answer
  // of the walk lands at the top of the answer itself.
  const placeY = useRef<number | undefined>(undefined), land = useRef<'kept' | 'answer' | undefined>(undefined);
  const ask = (i: number, from: 'intro' | 'report', single = false) => {
    if (from === 'report' && !single) remember(c);
    if (view.at === 'report') placeY.current = scrollY;
    setView({ at: 'ask', i, from, single });
  };
  // Simple walks the questions; Professional opens on the whole form (Rahul, 21-11-2026: the two had become the same).
  // Professional from an empty start opens on the empty form, every fact the borrower's to give (`empty`).
  // One walk for both ways (MODE1, Rahul, ledger UX-20.4: "one screen with a toggle, not two different flows"): Professional
  // asks the same questions, each with its extra fields under it, filled with what is assumed from the answers so far.
  const begin = (m: Mode) => { setResume(false); setMode(m); ask(0, 'intro'); };
  // Every field on one page, from a Professional question: from an empty start the empty form, every fact the borrower's to give.
  const toForm = (where = '') => { if (!c.mine.length) setC(empty()); toPro(where); setView({ at: 'report' }); };
  /** An answer written: the fact is the borrower's, and the next question, or the report. */
  const answerWith = (i: number, write: (x: Case) => Case) => {
    if (view.at !== 'ask') return;
    if (view.single) remember(c);
    // The walk follows the answers (REV7): the year of audited accounts, or none, sets which questions come next.
    const next = write(c);
    setC(next);
    setUsed(undefined);
    if (view.single || i + 1 >= walkOf(next.s).length) { land.current = view.single ? 'kept' : 'answer'; setView({ at: 'report' }); }
    else setView({ ...view, i: i + 1 });
  };
  const answer = (i: number, t: string, parts?: string[]) => {
    const id = walkOf(c.s)[i];
    answerWith(i, (x) => {
      // The profit in its parts: the parts are kept to open again as typed, and its depreciation answers that question too.
      // One figure typed over them that is not their sum drops them.
      const kept = id !== 'profit' ? x.parts : parts ?? (x.parts && amountOf(profitParts(x.parts).text ?? '') === amountOf(t) ? x.parts : undefined);
      const dep = id === 'profit' && parts?.[2]?.trim() ? parts[2] : undefined;
      const s = writeFact(x.s, id, t);
      return {
        s: dep ? writeFact(s, 'depreciation', dep) : s, mine: withMine(x.mine, dep ? [id, 'depreciation'] : [id]),
        ...(kept ? { parts: kept } : {}),
      };
    });
  };
  const now = thisMonth();
  const back = () => {
    if (view.at !== 'ask') return;
    if (view.single) { land.current = 'kept'; setView({ at: 'report' }); }
    else if (view.i > 0) setView({ ...view, i: view.i - 1 });
    else { land.current = view.from === 'report' ? 'kept' : undefined; setView(view.from === 'report' ? { at: 'report' } : { at: 'intro' }); }
  };
  const use = (o: OptionCard, least?: boolean) => { changed.current = true; remember(c); const said = (id: FactId) => factsOf(c).find((x) => x.id === id)?.text ?? ''; setUsed({ title: least && o.least ? `${o.title}, ${o.least.term}` : o.title, was: { amount: said('amount'), term: said('years') } }); setC(applyOption(c, least && o.least ? o.least : o)); };
  const startOver = () => { setCleared(c); setPast([]); setUsed(undefined); setC(blankCase(thisMonth())); setView({ at: 'intro' }); };
  const empty = (): Case => ({ s: frontDoor(thisMonth()), mine: [...FACTS] });
  const isEmpty = c.mine.length === FACTS.length && JSON.stringify(c.s) === JSON.stringify(empty().s);
  const emptyForm = () => { remember(c); setEmptied(c); setC(empty()); setUsed(undefined); };

  // Into Professional mode from anywhere: at the field asked for (a Change beside an assumption, the lender's tests), else
  // at the top of the form, once the form is drawn.
  const [goal, setGoal] = useState<string>();
  const toPro = (where = '') => { setMode('pro'); setGoal(where); };
  // DSCR7, point 7: in Simple, what is still needed opens its own question, one at a time, and comes back to the report
  // in Simple; only a need no question asks goes to its box in Professional.
  const toNeed = (where = '') => {
    if (mode === 'pro') { toPro(where); return; }
    const i = walkOf(c.s).findIndex((id) => !c.mine.includes(id));
    if (i >= 0) ask(i, 'report', true); else toPro(where);
  };
  // To Simple from Professional (FLOW2, ledger UX-9.3: the switch led to a page with nothing to do): while the figures
  // wait, a box left blank is a question not yet answered, so Simple asks it, one a screen; with every figure in, the answer.
  const toSimple = () => {
    setMode('simple');
    scrollTo({ top: 0 });
    if (!p.needs.length) return;
    const mine = c.mine.filter((id) => factText(c.s, id).trim() !== ''), next = { ...c, mine }, left = unanswered(next);
    if (!left.length) return;
    setC(next);
    ask(walkOf(next.s).indexOf(left[0]), mine.length ? 'report' : 'intro');
  };
  // Where the reader stands, for the rules every tool shares (worked/Flow.tsx).
  const flow: Flow = { tool: 'dscr', at: view.at === 'intro' ? 'door' : view.at === 'ask' ? (view.single ? 'edit' : 'ask') : mode === 'pro' ? 'form' : 'answer', way: view.at === 'ask' && view.single ? 'simple' : mode,
    // The figures wait on the facts, never on the lender's target: with the facts in and no target they stand, provisional (D-UX-358).
    left: Math.max(p.statement && !p.blocked ? 0 : Math.max(1, p.needs.length), mode === 'pro' ? 0 : unanswered(c).length) };
  const WAYS = [['simple', N.mode.simple], ['pro', N.mode.pro]] as const;
  // The step of the form in hand: the year-by-year waits for the last (Rahul, 21-11-2026, point 1).
  const [proAt, setProAt] = useState({ i: 0, n: 1 });
  useEffect(() => {
    if (goal === undefined || mode !== 'pro') return;
    setGoal(undefined);
    requestAnimationFrame(() => {
      if (goal) goTo(goal)(new Event('click'));
      else scrollTo({ top: 0 });
    });
  }, [goal, mode]);

  // A new screen starts at its top; the report's heading takes the focus, so a screen reader starts there too.
  const heading = useRef<HTMLHeadingElement>(null), first = useRef(true);
  // At commit, not after the frame: Preact runs useEffect after the next frame, by which time the browser has dropped the
  // focus from the last step's button to the page (WCAG 2.4.3; the site check caught the gap under load).
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    // A question opens at its top, wherever the report was scrolled to (DSCR7, point 7: it opened at the old place).
    if (view.at === 'ask') { scrollTo({ top: 0 }); return; }
    const how = land.current, y = placeY.current;
    land.current = undefined;
    heading.current?.focus({ preventScroll: true });
    if (view.at === 'report' && how === 'kept' && y !== undefined) { scrollTo({ top: y }); return; }
    placeY.current = undefined;
    // The answer lands at the page's top, by its title and the switch, as the estimate's and the CMA's do (FLOW2: the
    // answer scrolled to the window's top hid both).
    scrollTo({ top: 0 });
  }, [view]);

  // Use this and Undo take themselves away: the focus and the view go to the answer they changed, at commit (RC1, WCAG
  // 2.4.3; at 360 the new answer was above the screen).
  const changed = useRef(false);
  useLayoutEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    const a = document.querySelector<HTMLElement>('[data-testid="reading"]') ?? heading.current;
    a?.focus({ preventScroll: true });
    a?.scrollIntoView({ block: 'start' });
  }, [used, c]);

  if (view.at === 'ask') {
    const walk = walkOf(c.s), id = walk[view.i];
    const write = (f: (s: State) => State) => answerWith(view.i, (x) => ({ ...x, s: f(x.s), mine: withMine(x.mine, GIVES[id] ?? [id]) }));
    const body = id === 'emis'
      ? (label: string) => <LoansAsk cards={cardsOf(c.s)} now={now} label={label} onDone={(cards) => write((s) => writeLoans(s, cards))} />
      : id === 'years'
        ? (label: string) => <YearsAsk s={c.s} now={now} mine={c.mine.includes(id)} label={label} onDone={(a) => write((s) => writeYears(s, a))} />
        : id === 'repayment'
          ? (label: string) => <RepayAsk s={c.s} now={now} mine={c.mine.includes(id)} label={label} onDone={(a) => write((s) => writeRepayment(s, a))} />
          : id === 'sizing'
            ? (label: string) => <SizeAsk s={c.s} mine={c.mine.includes(id)} label={label} onDone={(a) => write((s) => writeSizing(s, a))} />
            : id === 'books'
              ? (label: string) => <BooksAsk s={c.s} label={label} onDone={(a) => write((s) => writeBooks(s, a))} />
              : id === 'ahead'
                ? (label: string) => <AheadAsk s={c.s} mine={c.mine.includes(id)} label={label} onDone={(a) => write((s) => writeAhead(s, a))} />
                : undefined;
    const q = questionOf(c, id);
    // The Professional fields of this question (MODE1): what the engine still assumes, and what the reader changed here.
    const held = new Set(p.assumed.map((a) => a.id));
    const proAll = [...p.assumed, ...Object.values(proMine).map((w) => w.line).filter((l) => !held.has(l.id))].sort((x, y) => IN_ORDER.indexOf(x.id) - IN_ORDER.indexOf(y.id));
    const homeOf = (aid: string) => { const at = (PRO_AT[aid] ?? []).map((f) => walk.indexOf(f)).find((n) => n >= 0); return at ?? walk.length - 1; };
    const proRows = mode === 'pro' && !view.single ? proFieldsAt(proBook.current, proAll, homeOf, view.i) : { own: [], carried: [] };
    const proField = (a: AssumedLine): ProField => {
      const mine = !held.has(a.id), was = proMine[a.id];
      return { id: a.id, what: N.filled.plain[a.id]?.[0] ?? a.what, shown: mine ? N.filled.mine : N.filled.plain[a.id]?.[1] ?? a.shown, reason: a.reason, mine,
        ...(changedInPlace(a.id) ? { edit: () => <InPlace id={a.id} s={c.s} update={update} /> } : { go: () => toForm(a.where) }),
        ...(mine && was?.s && was.at === view ? { back: () => update(() => was.s!) } : {}) };
    };
    // In the worked example, each question says where its figure comes from in the borrower's papers (EXAMPLE1).
    const hint = ex.on ? caseIn(LIB, ex.id).hints[id] : undefined;
    // The still screen (UX1b): the steps left over the card, the answers so far under it, newest first, each a tap back to
    // its question; on a desktop the answer takes shape beside them, the engine's figure or what it still waits on.
    const said = new Map(factsOf(c).map((f) => [f.id, f.text]));
    const textOf = (q: FactId) => said.get(q) ?? (q === 'books' ? said.get('profit') : q === 'ahead' ? said.get('growth') : undefined);
    const toQ = (q: FactId) => { const i = walk.indexOf(q); if (i >= 0) setView({ ...view, i }); };
    const nameOf = (q: FactId) => N.ask.named[q] ?? N.label[q];
    const still: Still = {
      names: walk.map(nameOf),
      answers: walk.filter((q) => q !== id && c.mine.includes(q) && textOf(q)).map((q) => ({ title: nameOf(q), rows: [[nameOf(q), textOf(q)!, q]] })),
      onRow: (q) => toQ(q as FactId),
      aside: <Taking pre="dscr" head={N.ask.taking}>{r.state === 'wait' && !p.blocked
        ? <Needs c={c} p={p} go={() => toQ(walk.find((q) => !c.mine.includes(q)) ?? id)} />
        : r.hero ? <Answer hero={r.hero} onTap={toQ} bar={!(p.one && p.one.limits.length > 1)} /> : <Reading text={r.text} state={r.state} pencil={unanswered(c).length > 0} />}</Taking>,
      over: { label: N.report.over, go: startOver },
    };
    return <ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}><FlowMark f={flow} />{ex.on ? <ExampleBand onClear={ex.clear} lib={LIB} onLoad={ex.load} /> : <ClientBand f={cf} />}<Ask q={hint ? { ...q, hint } : q} at={view.i + 1} of={walk.length} single={view.single} body={body} still={ex.on ? undefined : still}
      mode={{ ways: WAYS, at: mode, label: N.mode.label, onPick: (m) => { if (m === 'pro') proFieldsOn(proBook.current, proAll, homeOf, view.i); setMode(m as Mode); } }}
      pro={mode === 'pro' && !view.single ? <ProFields key={id} pre="pro" fields={proRows.own.map(proField)} carried={proRows.carried.map(proField)}
        onOpen={(fid) => { const line = proAll.find((a) => a.id === fid); if (line) setProMine((w) => ({ ...w, [fid]: { line: w[fid]?.line ?? line, s: c.s, at: view } })); }}
        all={ex.on ? undefined : () => toForm()} /> : undefined}
      words={{ ...N.ask, last: mode === 'pro' && !view.single ? N.ask.fields : N.ask.see }} onBack={back}
      problem={(t) => factProblem(id, t) ?? (id === 'interest' ? interestProblem(c, t) : undefined)}
      reads={(t) => (id === 'borrower' ? undefined : readBack(c, id, t))} onAnswer={(t, parts) => answer(view.i, t, parts)}
      parts={id === 'profit' ? { ...N.ask.parts, under: [N.ask.parts.minus], totalLabel: N.ask.parts.total, sum: profitParts } : undefined}
      help={<AskHelp id={id} borrower={c.mine.includes('borrower') ? c.s.borrower : undefined} />} /></ExampleScope>;
  }

  const target = c.s.target;
  if (view.at === 'intro') {
    const way = 'flex min-h-12 w-full flex-col items-start rounded-card px-5 py-4 text-left';
    // The first screen (O1; Rahul's first review, point 9): the words write themselves (write.ts). No example beside them
    // (EMPTY1, Rahul, 26-11-2026): a figure shows only from the borrower's own answers.
    return <section data-testid="intro" aria-labelledby="dscr-title" class="relative isolate pb-16 pt-6 sm:py-10 lg:min-h-[34rem]">
      <FlowMark f={flow} />
      <div>
        <div class="flex min-h-[62svh] flex-col justify-center sm:min-h-0">
          <div>
          <h1 id="dscr-title" ref={heading} tabIndex={-1} data-settle data-whole class="max-w-[14ch] text-hero text-ink text-balance outline-none">{N.title}</h1>
          <p data-testid="intro-lead" class="mt-5 max-w-[34rem] text-lg text-ink-muted text-pretty sm:text-xl">{N.intro.lead(target.average.trim() || '1.50')}</p>
          {/* Under the lead, as every tool's head puts it (ToolHead.astro), never at the page's foot: the foot is the same on every page (Rahul, UX-7.4). */}
          <p data-testid="kept-line" class="mt-2 max-w-prose text-sm text-pretty text-ink-muted"><Kept /></p>
          </div>
          {resume && c.mine.length > 0 && <Resume c={c} p={p} r={r} onGo={() => { setResume(false); setView(viewOf(c)); }} onFresh={() => { setResume(false); startOver(); }} />}
          <div role="group" aria-label="How to start" class="mt-9 grid max-w-[44rem] gap-3 sm:grid-cols-2">
            <button type="button" data-testid="start" class={`${way} bg-ink text-canvas hover:bg-ink/85`} onClick={() => begin('simple')}>
              <span class="text-lg font-semibold">{N.intro.simple}</span><span class="mt-0.5 text-base">{N.intro.simpleLine(AUDITED_WALK.length)}</span></button>
            <button type="button" data-testid="start-pro" class={`${way} border border-line bg-surface text-ink hover:bg-ink/6`} onClick={() => begin('pro')}>
              <span class="text-lg font-semibold">{N.intro.pro}</span><span class="mt-0.5 text-base text-ink-muted">{N.intro.proLine()}</span></button>
          </div>
          <ExampleLink lib={LIB} onLoad={ex.load} class="mt-6" />
          {cf.client || cf.lost ? <div class="mt-6"><ClientBand f={cf} /></div> : null}{!cf.client && cf.clients?.length ? <div class="text-base"><ClientLink f={cf} /></div> : null}
          {cleared && <p role="status" class="mt-6 flex flex-wrap items-center gap-x-2 text-base text-ink-muted">{N.report.overDone}
            <button type="button" data-testid="clear-undo" class={`${QUIET} -ml-1`} onClick={() => { setC(cleared); setView(viewOf(cleared)); setCleared(undefined); }}>{N.report.undo}</button></p>}
        </div>
      </div>
    </section>;
  }

  const left = unanswered(c), pencil = left.length > 0, pro = mode === 'pro';
  const mark = pencil ? markOf(c) : undefined;
  const levelN = Number(target.minimum);
  // The picture and all that rests on every fact wait for them (Rahul, 21-11-2026, point 1: "it is of course not correct
  // until all information is obtained from the user"): in Simple, never while a question is unanswered; in Professional,
  // where every figure is in sight, on the form's last step. Waiting means a figure cannot be worked out yet; a missing
  // benchmark alone leaves the figures right and the verdict open.
  const waiting = r.state === 'wait' && !p.blocked && !p.average, whole = !waiting && !p.blocked && (pro || !pencil);
  const proLast = proAt.i >= proAt.n - 1, shown = whole && (!pro || proLast);
  // The answer's story (ANSWER2a, D-UX-415): one object, the same in both modes. Everything below only sets it down:
  // no sentence, pass or fail, or order is decided here (`answer.ts`).
  const story = storyOf(p, r, options, target.minimum), S = STORY;
  const run = runOf(c.s, yearsOf(c.s));
  // Every figure changes where it is shown (point 10): a tap opens its question; the answer moves as you go.
  // On the audited walk a base figure opens the books, the growth the year ahead (REV7): they are never asked alone there.
  // A figure typed or picked on its own row (UX-15, D-UX-416): the same checks and the same write as the one sheet's.
  const setRow = (rid: string, v: string): string | undefined => {
    const id = rid as FactId, problem = factProblem(id, v) ?? (id === 'interest' ? interestProblem(c, v) : undefined);
    if (problem) return problem;
    setFact((x) => {
      const kept = id !== 'profit' ? x.parts : x.parts && amountOf(profitParts(x.parts).text ?? '') === amountOf(v) ? x.parts : undefined;
      return { s: writeFact(x.s, id, v), mine: withMine(x.mine, GIVES[id] ?? [id]), ...(kept ? { parts: kept } : {}) };
    });
    return undefined;
  };
  const tap = (id: string) => { const q = askedBy(c.s, id as FactId); setOpen((o) => (o === q ? undefined : q)); };
  const setFact = (write: (x: Case) => Case) => { remember(c); setC(write); setUsed(undefined); setOpen(undefined); };
  const editor = open && <InlineFact key={open} c={c} id={open} now={now} onWrite={setFact} onClose={() => setOpen(undefined)} />;
  const toPaper = () => toBlock('paper');
  const next = pencil ? { kind: 'ask', label: N.report.yours, go: () => ask(Math.max(0, walkOf(c.s).findIndex((id) => !c.mine.includes(id))), 'report') }
    : { kind: 'paper', label: N.report.paper, go: toPaper };
  const amountTo = (n: number) => change((x) => ({ ...x, loan: { ...x.loan, amount: inr(n) } }));
  // A fix used or taken back moves the answer, which may be screens away: the answer takes the focus and comes into view,
  // and its status line says the new sentence (the review of #381: focus dropped to the page, nothing announced).
  const useFix = (o: OptionCard, least?: boolean) => { use(o, least); toBlock('answer'); };
  const takeBack = () => { undo(); toBlock('answer'); };

  const roomOf = (part?: 'amount' | 'repay') => <Room part={part} p={p} longer={options.some((o) => o.id === 'longer')}
    at={(n) => { const q = previewOf({ ...c.s, loan: withInstalments(c.s.loan, String(n)) }); return q.blocked ? undefined : { lowest: q.lowest, meets: q.verdict?.meets === true }; }}
    onAmount={amountTo} onFewest={(n) => change((x) => ({ ...x, loan: withInstalments(x.loan, String(n)) }))} />;
  // 1. Can my business carry this loan? The one word, the one sentence; what is still needed in its place while it waits.
  const needs = r.state === 'wait' && !p.blocked;
  const can = <Asked id="answer" testid="reading" first q={story.can.q} word={story.can.word} a={needs ? undefined : story.can.a} state={r.state} pencil={pencil} spoken={r.text}>
    {needs && <Needs c={c} p={p} go={toNeed} />}
    {used && <Using text={used.was ? S.fix.using(used.title, used.was.amount, used.was.term) : N.options.used(used.title)} back={S.fix.back} onBack={takeBack} />}
    {!waiting && <Limits p={p} onAmount={amountTo} />}
    {pro && story.state === 'carries' && whole && own && roomOf('amount')}
  </Asked>;

  // 2. Why, or why not (Demo B, UX-19.5): one sentence; one year weighed, the lowest until another is tapped; how far it
  // holds as one figure; every year as a strip of cells; the tests. The years' notes are the year's own, said when it is weighed.
  const w = story.why, k = w?.key;
  const atYear = w && (w.years.find((y) => y.key === yr) ?? w.years.find((y) => y.label === w.low && !y.key.startsWith('past-')) ?? w.years[w.years.length - 1]);
  const top = w ? Math.max(1, ...w.years.map((y) => Math.max(y.cash, y.due, w.level !== undefined ? w.level * y.due : 0))) * 1.04 : 1;
  const lineAt = (fy: string, id: string) => { const i = p.statement?.years.indexOf(fy) ?? -1; return i >= 0 ? p.statement!.lines.find((l) => l.id === id)?.values[i] : undefined; };
  const pastYear = !!atYear?.key.startsWith('past-'), lowAt = !!atYear && !pastYear && atYear.label === w?.low;
  const figAt = (id: 'available' | 'service', lakh: string) => { const t = atYear && !pastYear ? lineAt(atYear.label, id) : undefined; return t ? rupees(t) : `₹${lakh} lakh`; };
  const yearNote = atYear && w?.notes.find((n) => n.startsWith(`${atYear.label}:`));
  const tile = story.room?.tile;
  const why = w && whole && <Asked id="why" testid="years-band" q={w.q} a={w.a}>
    <div class="ans-why">
      <div class="min-w-0">
        {atYear && <Weigh row={atYear} top={top} level={w.level} title={lowAt ? S.why.key(atYear.label) : S.why.one(atYear.label, pastYear)}
          cash={{ label: S.why.names.cash, value: figAt('available', atYear.cashText) }} due={{ label: S.why.names.due, value: figAt('service', atYear.dueText) }}
          gap={lowAt && k?.gap ? { label: (k.gap.short ? S.why.names.short : S.why.names.above)(w.levelText), value: k.gap.text, short: k.gap.short } : undefined}
          mark={w.levelText.trim() ? S.why.names.mark(w.levelText) : undefined} />}
        {!pro && tile && <Tile testid="dscr-reach" big={tile.big} line={tile.line} />}
        {!pro && !tile && story.room?.q === S.room.q && <p data-testid="dscr-reach" class="ans-note text-ink">{keepYears(story.room.a)}</p>}
      </div>
      <div class="min-w-0">
        <h3 class="ans-h3">{S.why.every}</h3>
        <p class="ans-note mt-1">{S.why.tap}</p>
        {w.years.length > 0 && atYear && <YearStrip rows={w.years} low={w.low} at={atYear.key} label={S.why.picture(w.years.length)} onPick={setYr} />}
        <div class="ans-note space-y-1">
          {yearNote && <p data-testid="part-line">{keepYears(yearNote)}</p>}
          {w.notes.slice(1).filter((n) => !/^\d{4}-\d\d: /.test(n)).map((n) => <p key={n}>{keepYears(n)}</p>)}
          {pastYear && <p>{W.kindLead}</p>}
          {pro && run && <p data-testid="years-run">{W.start.run(run.past[0] ?? run.drawn, run.drawn, run.repay, run.holiday)}</p>}
          {p.past?.reconcile && <p data-testid="years-reconcile" class="text-ink">{p.past.reconcile}</p>}
        </div>
        <Tests caption={story.open ? S.why.ratiosCaption : S.why.tests.caption} head={S.why.tests} yes={S.why.tests.yes} no={S.why.tests.no} rows={w.tests}
          tid={(id) => ({ minimum: 'dscr-lowest', average: 'dscr-average', 'average-without': 'dscr-average-without' })[id]} />
      </div>
    </div>
    {pro && w.loan && <Facts title={S.why.loan.title} rows={w.loan} tid={(id) => `dscr-${id}`} />}
  </Asked>;

  // Room to move, worked by the engine for the line you drag: with the plans when it falls short, with the room when it carries.

  // 3. What would make it work? The ready plans, each one line and one "Use this"; or what it would take; said only when short.
  const fix = story.fix && <Asked id="fix" q={story.fix.q} a={story.fix.a}>
    <Plans plans={story.fix.plans} use={N.options.use} onUse={(id, least) => { const o = options.find((x) => x.id === id); if (o) useFix(o, least); }} />
    {pro && roomOf('amount')}
    {/* The shortest repayment that works, only where no plan above already offers a longer term. */}
    {pro && !options.some((o) => o.id === 'longer') && roomOf('repay')}
  </Asked>;

  // 3, when it carries: how much room there is; either way the borrower's own figures, each changed where it stands
  // (Simple; in Professional the form beside the answer is those figures). Then the bank's other tests and the loan
  // taken other ways, each closed until asked for.
  const others = whole && (!pro || proLast) && <>
    {p.lender && <section aria-label={W.worse} class="mt-8"><LenderLines v={p.lender} edit={{ s: c.s, update }} head="h3" level={Number.isFinite(levelN) ? { n: levelN, text: target.minimum } : undefined} /></section>}
    <Scenarios list={c.s.scenarios ?? []} view={scView} head="h3" quiet onChange={(l) => change((x) => ({ ...x, scenarios: l }))} />
  </>;
  // In Simple they wait under the figures, closed, saying what they add (UX-14: the page says each thing once).
  const more = others && (pro ? others : <details data-testid="more-tests" class="ans-fold"><summary>{S.room.more}</summary>{others}</details>);
  // Your figures, a row each (UX-14): each on its rule. A plain figure or a pick the borrower gave is typed or picked
  // where it stands (UX-15, D-UX-416: Rahul, "raise it"; eight at most, the proposal's count); the rest open the one sheet.
  const b = p.reach?.breaks, loanRow = whole ? w?.loan : undefined;
  const noteOf: Partial<Record<FactId, { note: ComponentChildren; bad?: boolean }>> = {
    ...(loanRow ? { amount: { note: <>{loanRow[0].label} <span data-testid="dscr-instalment">{loanRow[0].value}</span>; <span data-testid="dscr-total-interest">{loanRow[1].value}</span> {S.room.interest}</> } } : {}),
    ...(whole && story.state === 'carries' && p.fewest ? { years: { note: <span data-testid="dscr-fewest-line">{p.fewest.text}</span> } } : {}),
    ...(whole && run ? { repayment: { note: <span data-testid="years-run">{W.start.run(run.past[0] ?? run.drawn, run.drawn, run.repay, run.holiday)}</span> } } : {}),
    ...(whole && story.fix?.kind === 'plans' && b?.pbdit?.way === 'rise' ? { profit: { note: S.room.profit(b.fy, b.pbdit.by, b.pbdit.pct) } } : {}),
  };
  // The case as one sentence on the desk (Demo B): the figures in the engine's own words (`factsOf`), each typed, picked
  // or tapped where it stands; what the story says of a figure under it, a short line each; in the worked example, where
  // each figure comes from in the borrower's papers (EXAMPLE1).
  const facts: CaseFact[] = pro ? [] : factsOf(c).map((fa) => {
    const q = questionOf(c, fa.id), raw = q.value || (q.choices ? '' : factText(c.s, fa.id)), n = q.unit === '₹' ? amountOf(raw) : undefined;
    const own = askedBy(c.s, fa.id) === fa.id && fa.kind === 'ink' && !!raw.trim();
    // A figure is typed in the sentence only while the sentence shows it as a figure ("no depreciation" is tapped).
    const as = own && q.choices ? 'pick' : own && TYPED.has(fa.id) && /\d/.test(fa.text) ? 'type' : 'tap';
    return { id: fa.id, label: S.room.label[fa.id] ?? fa.label, as, text: fa.text, kind: fa.kind, value: n !== undefined ? inr(n) : raw, unit: q.unit, keys: keypad(q.unit, 'decimal'),
      ...(q.choices ? { choices: q.choices } : {}), before: fa.before, after: fa.after };
  });
  const filledTo = () => { const d = document.getElementById('filled-fold') as HTMLDetailsElement | null; if (!d) return; d.open = true; d.scrollIntoView({ block: 'start' }); d.querySelector('summary')?.focus({ preventScroll: true }); };
  const figures = pro
    ? (story.room?.q === S.room.q && shown ? <Asked id="room" testid="dscr-reach" q={story.room!.q} a={story.room!.a}><div class="mt-4">{roomOf('repay')}</div></Asked> : undefined)
    : <CaseLine title={S.case.title} label={S.case.label} facts={facts} onSet={setRow} onTap={tap}>
      {(Object.keys(noteOf) as FactId[]).length > 0 && <ul class="ans-case-notes">{ROW_ORDER.filter((id) => noteOf[id]).map((id) => <li key={id}>{noteOf[id]!.note}</li>)}</ul>}
      {ex.on && <div class="ans-case-hints"><p>{S.case.hints}</p><ul>{facts.map((r) => <li key={r.id}><b>{r.label}</b><ExampleHint id={r.id} class="" /></li>)}</ul></div>}
      {p.assumed.length > 0 && may.working(flow) && <button type="button" data-testid="to-filled" class="ans-case-more" onClick={filledTo}>{S.case.filled(p.assumed.length)}</button>}
    </CaseLine>;
  // The one next step: the question still open, or the paper (FLOW2, ledger UX-9.2: only once the figures stand).
  const step = (next.kind !== 'paper' || (pro && may.report(flow))) && <div class="mt-8"><button type="button" data-testid="next" data-next={next.kind} data-flow-report={next.kind === 'paper' ? '' : undefined} class={MAIN} onClick={next.go}>{next.label}</button></div>;

  const tail = <>{more}{step}</>;

  // 4. What do I hand the lender? The statement itself, on its sheet, as the lender reads it; what was filled in as its
  // notes, from the engine's own list; the three files made here, on this page (FLOW2, UX-9.4: all of it waits for the figures).
  const told = new Map(factsOf(c).map((x) => [x.id, x.text])), sayable = (['borrower', 'amount', 'rate', 'years', 'repayment'] as FactId[]).every((id) => c.mine.includes(id) && told.get(id));
  const paperSub = sayable ? S.paper.sub(told.get('borrower')!, told.get('amount')!, told.get('rate')!, told.get('years')!, told.get('repayment')!) : undefined;
  const paper = <Asked id="paper" q={story.paper.q} a={may.working(flow) ? story.paper.a : undefined} class="ans-wide">
    {!may.working(flow) ? <p class="ans-note"><span data-testid="doc-wait">{SHARED.wait}</span></p> : <div data-flow-working>
      <Paper title={S.paper.sheet} sub={paperSub}>
        {/* Demo B: the working and the assumptions each a closed fold saying what it holds; the files open below them. */}
        <details id="working" class="ans-fold2"><summary><span>{S.paper.working}<small>{S.paper.workingSub(p.statement?.years.length ?? 0)}</small></span></summary>
          <Working p={p} s={c.s} /></details>
        {p.assumed.length > 0 && <details id="filled-fold" class="ans-fold2"><summary><span>{S.paper.filled}<small>{S.paper.filledSub(p.assumed.length)}</small></span></summary>
          <Filled p={p} onChange={toPro} edit={{ s: c.s, update }} pro={pro} /></details>}
        <div class="ans-take"><DownloadSection s={c.s} p={p} update={update} asked={unansweredNeeds(c)} bare /></div>
      </Paper>
    </div>}
  </Asked>;

  return <ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}><div data-testid="report" data-across data-mode={mode} data-example={ex.on || undefined} class="pb-6">
    <FlowMark f={flow} />
    {ex.on ? <ExampleBand key="example" onClear={ex.clear} lib={LIB} onLoad={ex.load} /> : <ClientBand key="client" f={cf} />}
    <div key="top">
      <ModeRow><ModeSwitch ways={WAYS} at={mode} label={N.mode.label} onPick={(m) => (m === 'pro' ? toPro() : toSimple())} /></ModeRow>
      <h1 id="dscr-title" ref={heading} tabIndex={-1} class="font-heading text-base font-semibold text-ink outline-none">{N.title}</h1>
    </div>
    <nav key="nav" aria-label="Your answers" class="mt-1 -ml-3 flex flex-wrap items-center">
      {own && !pro && <button type="button" data-testid="change-answers" class={QUIET} onClick={() => ask(0, 'report')}>{N.report.change}</button>}
      {past.length > 0 && <button type="button" data-testid="report-undo" class={QUIET} onClick={undo}>{N.report.undo}</button>}
      {ex.on ? null : own ? <button type="button" data-testid="clear" class={QUIET} onClick={startOver}>{N.report.over}</button>
        : <button type="button" data-testid="back-start" class={QUIET} onClick={() => setView({ at: 'intro' })}>{N.ask.back}</button>}
    </nav>
    {mark && <p key="mark" data-testid="mark" class="mt-2 text-base text-ink-muted"><span class="mr-1.5 inline-flex items-center rounded-full bg-warn-tint px-2 py-0.5 text-sm font-semibold text-warn">{N.provisional}</span>{' '}{mark}</p>}
    <Pin watch="answer-h" state={r.state} word={story.can.word} a={needs ? r.text : story.can.a} />
    {pro
      // Professional: every field, filled in, beside the answer it moves (on a phone, the DSCR stays in view as you type).
      ? <div key="pro" class="mt-4 lg:mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-12">
        <section id="more-options" aria-label={N.mode.pro} class="min-w-0">
          <Professionals s={c.s} update={update} onStep={(i, n) => setProAt((x) => (x.i === i && x.n === n ? x : { i, n }))}
            bar={<div data-testid="pro-strip" aria-live="polite" class="flex flex-wrap items-center justify-between gap-x-3 lg:hidden">
              <p class="text-sm font-medium text-ink tabular-nums">{waiting ? N.todo.strip(p.needs.length) : N.pro.strip(p.average ?? '—', p.lowest ?? '—')}</p>
              <a href="#pro-result" class={`${QUIET} -mr-3`}>{waiting ? N.pro.seeLeft : N.pro.see}</a>
            </div>}
            lead={<>
              <p class="mt-3 text-base text-ink-muted">{isEmpty ? N.pro.leadEmpty : N.pro.lead}</p>
              {(!isEmpty || emptied) && <p class="mt-1 flex flex-wrap items-center gap-x-2 text-base text-ink-muted">{N.blank.lead}
                {!isEmpty && <button type="button" data-testid="dscr-clear" class={`${QUIET} -ml-1`} onClick={emptyForm}>{N.blank.go}</button>}
                {isEmpty && emptied && <button type="button" data-testid="dscr-clear-undo" class={`${QUIET} -ml-1`} onClick={() => { setC(emptied); setEmptied(undefined); }}>{N.blank.undo}</button>}</p>}
            </>}
            end={<a href="#pro-result" data-testid="pro-see" class={`${MAIN} lg:hidden`}>{waiting ? N.pro.seeLeft : N.pro.see}</a>} />
        </section>
        <div id="pro-result" data-under-bar class="ans-side mt-12 scroll-mt-14 [--under-gap:1rem] lg:sticky lg:mt-0 lg:max-h-[calc(100svh-var(--bar-h,4.25rem)-2rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
          {can}{why}{fix}{figures}{tail}
        </div>
      </div>
      // Simple (Demo B, UX-19.5): the answer lands first, under the title and the switch (DSCR7 point 7), then the case
      // as one sentence whose figures change where they stand, what would make it work, why. The bands fill a desk's width.
      : <div key="simple" class="mt-5 sm:mt-7">
        {can}
        <section id="front-door" aria-label="Your answers" class="mt-8 sm:mt-10">{figures}</section>
        {fix}{why}{tail}
      </div>}
    {paper}
    {editor}
  </div></ExampleScope>;
}

/** A statement's figure as rupees, a loss with a true minus sign before the ₹. */
const rupees = (t: string) => (t.startsWith('-') ? `−₹${t.slice(1)}` : `₹${t}`);

const KEPT = 'Your answers stay on this device, in this browser only.';
/** The kept line, true for a device signed in to an account (SUBS7): a client's projects then travel, sealed. Read after the page wakes, so the server's page and the first paint agree. */
function Kept() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(flagged()), []);
  return <>{on ? 'Your answers stay in this browser; a client’s projects are kept in step on your devices, sealed.' : KEPT}</>;
}

/** What a figure typed reads as, in the engine's words (₹6 lakh), or nothing when it is said as typed. */
function readBack(c: Case, id: FactId, t: string): string | undefined {
  if (factProblem(id, t) || !t.trim()) return undefined;
  const text = factsOf({ s: writeFact(c.s, id, t), mine: [...c.mine, id] }).find((f) => f.id === id)?.text;
  return text && text.replace(/[\s,%]/g, '') !== t.replace(/[\s,%]/g, '') ? text : undefined;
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

/** The figures shown in full as typed, and the order the rows come in: the business, then the loan, then who and when. */
const TYPED = new Set<FactId>(['profit', 'growth', 'interest', 'depreciation', 'amount', 'rate']);
const ROW_ORDER: FactId[] = ['profit', 'books', 'growth', 'ahead', 'interest', 'depreciation', 'emis', 'amount', 'rate', 'years', 'repayment', 'borrower', 'fy', 'sizing'];

function Working({ s, p }: { s: State; p: Preview }) {
  // On a phone the statement is a row a year; on a desk every line against every year. Both are the engine's figures.
  const tall = p.statement ? tallOf(p.statement, p.partYears) : undefined, T = STORY.paper.tall;
  const below = new Set((p.marks ?? []).filter((m) => m.counted && !m.meets).map((m) => m.fy)), avg = (p.verdict?.rows ?? []).find((x) => x.id === 'average');
  return <div>
    <p data-testid="dscr-status" data-result={p.blocked ? 'blocked' : p.needs.length ? 'provisional' : 'ready'} class="ans-status mb-1 text-base text-ink">{statusText(p)}</p>
    {p.needs.length > 0 && <ul data-testid="dscr-needs" aria-label={N.todo.label} class="mb-3 flex flex-wrap gap-2">{needLinks(s, p).map((l) => <li key={l.full} title={l.full} class={`${EMPTY} text-sm`}>{l.text}</li>)}</ul>}
    {p.blocked && <p data-testid="dscr-blocked" role="alert" class="text-bad">{p.blocked}</p>}
    {tall && <Tall unit={tall.unit} tight={tall.tight} cols={tall.cols} all={T.all} total={tall.total && { ...tall.total, bad: avg?.ok === false }}
      rows={tall.rows.map((y) => ({ ...y, low: y.fy === p.lowestYear, bad: below.has(y.fy) }))} />}
    <div class={tall ? 'ans-wide-only' : undefined}><StatementSheet st={p.statement} parts={p.partYears} past={p.past} low={p.lowestYear} below={below} /></div>
    {tall && <p class="ans-foot ans-tall-only">{tall.rows.some((y) => y.part) ? `${STORY.paper.part} ` : ''}{T.foot}</p>}
    <PastTable p={p} />
    {p.beforeStart && <p data-testid="dscr-before-start" class="mt-2 text-sm text-ink-muted">{p.beforeStart}</p>}
    {p.notCounted && <p data-testid="dscr-not-counted" class="mt-2 text-sm text-ink-muted">{p.notCounted}</p>}
    {p.notes.length > 0 && <ul data-testid="dscr-notes" class="mt-2 space-y-0.5 text-sm text-warn">{p.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
  </div>;
}

/** The assumptions in their data file's order, so a line changed in place keeps its place. */
const IN_ORDER = DEFAULTS_FILE.assumptions.map((a) => a.id);
/**
 * The question each assumption sits under in Professional (MODE1): the first of these the walk in hand asks; one with no
 * question of its own (the bank's test) sits under the last, just before the answer.
 */
const PRO_AT: Record<string, FactId[]> = {
  tax: ['borrower'], proprietorTax: ['borrower'], companyTax: ['borrower'], taxedAsBooked: ['borrower'], drawings: ['borrower'], drawingsFlat: ['borrower'], pensionTax: ['borrower'], pensionKeep: ['borrower'],
  start: ['fy'], profitYear: ['fy'],
  margin: ['profit', 'books'], asset: ['profit', 'books'], nonCash: ['profit', 'books'], losses: ['profit', 'books'], lossesBefore: ['profit', 'books'], pastSplit: ['books', 'profit'],
  aheadEstimate: ['growth', 'ahead'], interest: ['interest', 'books', 'profit'], interestNone: ['interest', 'books', 'profit'], depreciation: ['depreciation', 'books', 'profit'],
  otherLoans: ['emis'], runningEmi: ['emis'], runningEnd: ['emis'], promoters: ['emis'], lrdShare: ['emis'], retireShare: ['emis'], lastPay: ['emis'],
  loanPurpose: ['amount'], oneDraw: ['amount'], loanStart: ['repayment'],
};

/**
 * What we filled in, as a term sheet (PIC2, Rahul, 13-11-2026: "We still haven't figured out the 'We filled in the rest'
 * section"): under each group's head, a ruled line for each assumption, what it is on the left and as taken on the
 * right, the way a lender's key facts statement or a "check your answers" page lays out what was settled. A tap on a
 * line opens its reason and Change. With `edit` (Simple mode), Change opens the line's own control right under it
 * (Rahul, 21-11-2026: "the change should happen right where the change button appears"), with Done and Put it back
 * beside it; the answer above moves as it is typed, and a line changed stays listed as changed by you. Without it, or for
 * a line with no control here, Change goes to its box in Professional mode. A figure on a line is the data file's own.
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
                ? <button type="button" data-testid={`change-${a.id}`} class={`${QUIET} -ml-3`} onClick={() => change(a)}>{F.change1}<span class="sr-only">: {a.what}</span></button>
                : <a href={`#${a.where}`} class={`${QUIET} -ml-3`} onClick={(e) => { e.preventDefault(); change(a); }}>{F.change1}<span class="sr-only">: {a.what}</span></a>)}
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

/** Simple mode says what it filled in from the answers (Rahul, 12-11-2026), and the way to change it. */
function Filled({ p, onChange, edit, pro }: { p: Preview; onChange: (where?: string) => void; edit: { s: State; update: Update }; pro?: boolean }) {
  if (!p.assumed.length) return null;
  return <section data-testid="filled" aria-label={STORY.paper.notes}>
    <p class="ans-sub">{N.filled.tap}</p>
    <div><Assumed p={p} onChange={onChange} edit={edit} /></div>
    {!pro && <button type="button" data-testid="to-pro" onClick={() => onChange()} class={QUIET}>{N.filled.change}</button>}
  </section>;
}

/** Answers kept from a last visit (point 1): the start shows them as one card to pick up, never as the report. */
function Resume({ c, p, r, onGo, onFresh }: { c: Case; p: Preview; r: ReturnType<typeof readingOf>; onGo: () => void; onFresh: () => void }) {
  const walk = walkOf(c.s), done = walk.every((id) => c.mine.includes(id)), asked = amountOf(c.s.loan.amount);
  const who = BORROWER_CHOICES.find((b) => b.id === c.s.borrower)?.label;
  return <div data-testid="resume" class="mt-8 max-w-[44rem] rounded-card border border-line bg-surface px-5 py-4">
    <p class="caps text-ink-muted">{N.resume.title}</p>
    <div class="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div class="min-w-0">
        <p class="text-base text-ink">{[who, asked && c.mine.includes('amount') ? N.resume.loan(money(asked)) : undefined].filter(Boolean).join(' · ') || N.resume.some}</p>
        {done && r.hero ? <p class="mt-1 text-base text-ink-muted">{r.hero.lead.replace(/^can carry/, N.resume.carries)} <span class="figure text-xl text-ink"><Rupee text={r.hero.figure} /></span>{p.average ? ` · DSCR ${p.average}` : ''}</p>
          : <p class="mt-1 text-base text-ink-muted">{N.resume.count(c.mine.filter((id) => walk.includes(id)).length, walk.length)}</p>}
      </div>
      <div class="flex items-center gap-1">
        <button type="button" data-testid="resume-go" class="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-canvas hover:bg-ink/85" onClick={onGo}>{done ? N.resume.see : N.resume.go}</button>
        <button type="button" data-testid="resume-fresh" class={QUIET} onClick={onFresh}>{N.resume.fresh}</button>
      </div>
    </div>
  </div>;
}

/** One question, opened in place under the sentence that shows its answer (point 10, and D-UX-347: no jump to another screen). */
function InlineFact({ c, id, now, onWrite, onClose }: { c: Case; id: FactId; now: string; onWrite: (f: (x: Case) => Case) => void; onClose: () => void }) {
  const q = questionOf(c, id), [t, setT] = useState(q.value || (q.choices ? '' : factText(c.s, id)));
  const [bad, setBad] = useState<string>();
  const box = useRef<HTMLInputElement>(null), top = useRef<HTMLDivElement>(null);
  // The box takes the focus as the sheet is drawn, never a frame later; on a touch screen it waits for a tap (focusBox).
  useLayoutEffect(() => { focusBox(box.current ?? top.current?.querySelector<HTMLElement>('[aria-pressed],input,button'), { preventScroll: true }); }, []);
  const mark = (x: Case) => withMine(x.mine, GIVES[id] ?? [id]);
  const save = (v: string) => {
    const problem = factProblem(id, v) ?? (id === 'interest' ? interestProblem(c, v) : undefined);
    if (problem) { setBad(problem); return; }
    onWrite((x) => {
      const kept = id !== 'profit' ? x.parts : x.parts && amountOf(profitParts(x.parts).text ?? '') === amountOf(v) ? x.parts : undefined;
      return { s: writeFact(x.s, id, v), mine: mark(x), ...(kept ? { parts: kept } : {}) };
    });
  };
  const done = 'Done';
  const body = id === 'emis' ? <LoansAsk cards={cardsOf(c.s)} now={now} label={done} onDone={(cards) => onWrite((x) => ({ ...x, s: writeLoans(x.s, cards), mine: mark(x) }))} />
    : id === 'years' ? <YearsAsk s={c.s} now={now} mine={c.mine.includes(id)} label={done} onDone={(a) => onWrite((x) => ({ ...x, s: writeYears(x.s, a), mine: mark(x) }))} />
      : id === 'repayment' ? <RepayAsk s={c.s} now={now} mine={c.mine.includes(id)} label={done} onDone={(a) => onWrite((x) => ({ ...x, s: writeRepayment(x.s, a), mine: mark(x) }))} />
        : id === 'sizing' ? <SizeAsk s={c.s} mine={c.mine.includes(id)} label={done} onDone={(a) => onWrite((x) => ({ ...x, s: writeSizing(x.s, a), mine: mark(x) }))} />
          : id === 'books' ? <BooksAsk s={c.s} label={done} onDone={(a) => onWrite((x) => ({ ...x, s: writeBooks(x.s, a), mine: mark(x) }))} />
            : id === 'ahead' ? <AheadAsk s={c.s} mine={c.mine.includes(id)} label={done} onDone={(a) => onWrite((x) => ({ ...x, s: writeAhead(x.s, a), mine: mark(x) }))} />
              : undefined;
  const reads = !q.choices && !body ? readBack(c, id, t) : undefined;
  return <Sheet title={q.question} onClose={onClose} testid="in-place" fact={id}><div ref={top}>
    {body ? <div class="mt-2">{body}</div>
      : q.choices ? <div role="group" aria-label={q.question} class="mt-3 flex flex-wrap gap-2">
        {q.choices.map((ch) => <button key={ch.value} type="button" aria-pressed={q.value === ch.value}
          class={`min-h-11 rounded-full border px-4 text-base ${q.value === ch.value ? 'border-ink bg-ink text-canvas' : 'border-line text-ink hover:bg-ink/6'}`}
          onClick={() => save(ch.value)}>{ch.label}</button>)}
      </div>
        : <form class="mt-3" onSubmit={(e) => { e.preventDefault(); save(t); }}>
          <div class="flex items-center gap-2">
            {q.unit === '₹' && <span class="text-lg text-ink-muted">₹</span>}
            <input ref={box} id={`fact-${id}`} inputMode={keypad(q.unit, 'decimal')} aria-label={q.question} aria-invalid={!!bad} value={t}
              class="figure min-h-14 w-full min-w-0 flex-1 rounded-xl border border-edge bg-surface px-4 text-2xl text-ink"
              onInput={(e) => { setT((e.currentTarget as HTMLInputElement).value); setBad(undefined); }} />
            {q.unit && q.unit !== '₹' && <span class="text-base text-ink-muted">{q.unit}</span>}
            <button type="submit" data-testid="in-place-done" class="inline-flex min-h-14 shrink-0 items-center rounded-full bg-ink px-6 font-semibold text-canvas">{done}</button>
          </div>
          {(bad || reads) && <p role={bad ? 'alert' : undefined} class={`mt-2 text-base ${bad ? 'text-bad' : 'text-ink-muted'}`}>{bad ?? reads}</p>}
          {q.hint && <p class="mt-2 text-sm text-ink-muted">{q.hint}</p>}
        </form>}
  </div></Sheet>;
}
