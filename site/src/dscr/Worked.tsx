/**
 * The DSCR (NEW1, finished in NEW1b from Rahul's review of 12-11-2026): what DSCR is in a few words, then the eight
 * questions one a screen (so a phone's keyboard never hides the box), then the report: the reading in one sentence, the
 * figures a lender reads first, the DSCR by year against the level, the cash against the repayments, the ways that work
 * when it falls short, the answers as one sentence of tappable figures and the paper. Undo and Start over sit on top of
 * the report. Closed below: the working; Professional mode, which lists what we assumed and holds every setting; the
 * paper. Figures: the engine only, by way of `worked.ts` and `model.ts`.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { isoDate } from '../download';
import { SHARED, beyond, plain } from '../words';
import { Folded, focusBox, goTo, keepYears, keypad, Tick } from '../fields';
import { Ask, type AskQuestion, type Still } from '../worked/Ask';
import { Taking } from '../worked/Still';
import { useWorkedKept, over } from '../worked/kept';
import { YearChart, type YearRow } from '../worked/YearChart';
import { Fold, MAIN, openFold, QUIET, Reading } from '../worked/parts';
import { Answer, CaseCard, Rupee } from './Case';
import { Sheet } from '../worked/Sheet';
import { Scenarios } from '../worked/Scenarios';
import type { ScenarioText } from '../worked/scenarios';
import { changedInPlace, DownloadSection, InPlace, LenderLines, needLinks, PastTable, Professionals, Schedule, StatementTable, type Update } from './Calculator';
import DEFAULTS_FILE from '../../../engine/data/defaults.json';
import { inr } from '../../../engine/util';
import { ASSUMED_SET, BORROWER_CHOICES, frontDoor, scenariosOf, latestChoices, reachItems, statusText, withInstalments, type AssumedLine, type Preview, type State, type TargetRow } from './model';
import {
  applyOption, barsOf, pastBarsOf, blankCase, cardsOf, changedFacts, unanswered, unansweredNeeds, withoutExample, FACTS, factProblem, factsOf, factText,
  AUDITED_WALK, askedBy, GIVES, interestProblem, markOf, money, NEW_BUSINESS, NONE_FACTS, optionsFor, previewOf, profitParts, readingOf, walkOf, withMine, writeAhead, writeBooks,
  writeFact, writeLoans, writeRepayment, writeSizing, writeYears,
  type Case, type FactId, type OptionCard,
} from './worked';
import { amountOf, runOf, yearsOf } from './model';
import { AskHelp } from './AskHelp';
import { AheadAsk, BooksAsk, LoansAsk, RepayAsk, SizeAsk, YearsAsk } from './LoanAsk';
import { Limits, Room } from './Pictures';
import { N, W } from './words';
import { ExampleBand, ExampleLink, ExampleScope, caseIn, entryOf, libraryOf, useExample } from '../LoadExample';
import { DSCR_EXAMPLES } from './examples';

/** The cases to load (UX-8.5): Asha Traders first, then each kind of loan and borrower (examples.ts). */
const LIB = libraryOf(DSCR_EXAMPLES);
import { ClientBand, ClientLink, useClientFor } from '../clients/ForClient';
import { flagged } from '../account/local';
import { Ways, type WayPart } from '../MakeItWork';
import { ModeSwitch } from '../worked/ModeSwitch';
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
  const [past, setPast] = useState<Case[]>([]), last = useRef(0);
  const [used, setUsed] = useState<{ title: string }>();
  const [cleared, setCleared] = useState<Case>();
  const [open, setOpen] = useState<FactId>();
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
  const begin = (m: Mode) => { setResume(false); if (m === 'pro') { if (!c.mine.length) setC(empty()); toPro(); setView({ at: 'report' }); } else { setMode(m); ask(0, 'intro'); } };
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
  const use = (o: OptionCard, least?: boolean) => { changed.current = true; remember(c); setUsed({ title: least && o.least ? `${o.title}, ${o.least.term}` : o.title }); setC(applyOption(c, least && o.least ? o.least : o)); };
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
  const flow: Flow = { tool: 'dscr', at: view.at === 'intro' ? 'door' : view.at === 'ask' ? (view.single ? 'edit' : 'ask') : mode === 'pro' ? 'form' : 'answer', way: view.at === 'ask' ? 'simple' : mode,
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
      mode={{ ways: WAYS, at: 'simple', label: N.mode.label, onPick: (m) => { if (m === 'pro') { toPro(); setView({ at: 'report' }); } } }}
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
  const levels = (p.marks ?? []).map((m) => ({
    key: m.fy, label: m.fy, n: m.n, text: m.dscr, below: m.counted && !m.meets, note: !m.counted ? N.years.part : undefined,
    spoken: `${m.fy}: DSCR ${m.dscr}${m.counted && !m.meets ? `, ${N.years.below} ${target.minimum}` : ''}`,
  }));
  // A year is named only when it falls below the benchmark (the owner, 22-11-2026: "only the year which fails to cover").
  const lowFails = p.verdict?.rows?.some((x) => x.id === 'minimum' && !x.ok) === true;
  // The year by year only once every fact is in (Rahul, 21-11-2026, point 1: "it is of course not correct until all
  // information is obtained from the user"): in Simple, never while a question is unanswered; in Professional, where every figure is in sight, on the form's last step.
  // Waiting means a figure cannot be worked out yet; a missing target alone leaves the figures right and the verdict open.
  const waiting = r.state === 'wait' && !p.blocked && !p.average, whole = !waiting && !p.blocked && (pro || !pencil);
  const proLast = proAt.i >= proAt.n - 1;
  // One picture of the years (point 5): each year's cash and dues on one scale with its DSCR at the row's end.
  const markOfYear = new Map((p.marks ?? []).map((m) => [m.fy, m]));
  // The past years first, in the same bars (DSCR7, point 3): each marked pro forma with its actual beside; then the years
  // ahead, marked projected once past years stand above them.
  const pastRows: YearRow[] = pastBarsOf(p).map((b) => {
    const below = b.meets === false, note = [W.yearKind.proForma, b.actual && `${W.yearKind.actual} ${b.actual}`].filter(Boolean).join(' · ');
    return { key: `past-${b.fy}`, label: b.fy, cash: b.cash, due: b.service, cashText: b.cashText, dueText: b.serviceText, ratio: b.ratio, below,
      note: b.actual ? `(${b.actual})` : undefined, group: W.yearGroup.past,
      spoken: `${b.fy}, ${note}: ${N.chart.cash} ₹${b.cashText} lakh, ${N.chart.service} ₹${b.serviceText} lakh, DSCR ${b.ratio}${below ? `, ${N.years.below} ${target.minimum}` : ''}` };
  });
  const run = runOf(c.s, yearsOf(c.s));
  const years: YearRow[] = [...pastRows, ...barsOf(p).map((b) => {
    const m = markOfYear.get(b.fy), below = !!m && m.counted && !m.meets;
    return { key: b.fy, label: b.fy, cash: b.cash, due: b.service, cashText: b.cashText, dueText: b.serviceText, ratio: m?.dscr, below, part: !!b.part,
      note: b.part || undefined, ...(pastRows.length ? { group: W.yearGroup.ahead } : {}),
      spoken: `${b.fy}${pastRows.length ? `, ${W.yearKind.projected}` : ''}${b.part ? `, ${b.part}` : ''}: ${N.chart.cash} ₹${b.cashText} lakh, ${N.chart.service} ₹${b.serviceText} lakh${m ? `, DSCR ${m.dscr}` : ''}${below ? `, ${N.years.below} ${target.minimum}` : ''}` };
  })];
  const barsShown = whole && years.length > 0, partLine = years.some((y) => y.part) ? N.years.partLine : undefined;
  // Every figure changes where it is shown (point 10): a tap opens its question under the sentence; the answer moves as you go.
  // On the audited walk a base figure opens the books, the growth the year ahead (REV7): they are never asked alone there.
  const tap = (id: string) => { const q = askedBy(c.s, id as FactId); setOpen((o) => (o === q ? undefined : q)); };
  const setFact = (write: (x: Case) => Case) => { remember(c); setC(write); setUsed(undefined); setOpen(undefined); };
  const editor = open && <InlineFact key={open} c={c} id={open} now={now} onWrite={setFact} onClose={() => setOpen(undefined)} />;
  // The answer drawn (point 2): who, a few words, the one figure large and its bar; the sentence stays for a screen reader.
  const told = r.hero ? <div data-testid="reading" data-answer tabIndex={-1} data-state={r.state} data-pencil={pencil ? '' : undefined}>
    <p data-testid="reading-text" role="status" class="sr-only">{r.text}</p>
    <Answer hero={r.hero} open={open} onTap={tap} bar={!(p.one && p.one.limits.length > 1)} />
  </div> : <Reading text={r.text} state={r.state} pencil={pencil} />;
  const next = pencil ? { kind: 'ask', label: N.report.yours, go: () => ask(Math.max(0, walkOf(c.s).findIndex((id) => !c.mine.includes(id))), 'report') }
    : { kind: 'paper', label: N.report.paper, go: () => openFold('paper') };

  // If things go worse: the bank's own tests, right after the years (point 8, 22-11-2026), never part of the verdict.
  const lenderShown = (head: 'h2' | 'h3') => p.lender && <section aria-label={W.worse} class={head === 'h2' ? 'mt-14 sm:mt-20' : 'mt-8'}>
    <LenderLines v={p.lender} edit={{ s: c.s, update }} head={head} level={Number.isFinite(levelN) ? { n: levelN, text: target.minimum } : undefined} />
  </section>;
  // Scenarios (SUBS4): the loan taken other ways beside the case as typed, right after the bank's tests, in both modes.
  const scenariosShown = (head: 'h2' | 'h3') => <Scenarios list={c.s.scenarios ?? []} view={scView} head={head} onChange={(l) => change((x) => ({ ...x, scenarios: l }))} />;
  // The answer, the same in both modes: the reading, the figures a lender reads first and the two pictures.
  const answerShown = waiting ? <Needs c={c} p={p} go={toNeed} /> : <>
    {r.state === 'wait' && !p.blocked ? <Needs c={c} p={p} go={toNeed} /> : told}
    <Tiles p={p} c={c} />
    <Limits p={p} onAmount={(n) => change((x) => ({ ...x, loan: { ...x.loan, amount: inr(n) } }))} />
    {proLast && barsShown && <div class="mt-6"><h3 class="text-base font-semibold text-ink">{N.years.title}</h3><div class="mt-3"><YearChart level={levelN} levelText={target.minimum} names={N.chart.names} belowLine={N.years.belowLine(levels.filter((r) => r.below).length, levels.length, target.minimum)} partLine={partLine} rows={years} /></div></div>}
    {proLast && !waiting && !p.blocked && <Reach p={p} head="h3" />}
    {proLast && !waiting && !p.blocked && lenderShown('h3')}
    {proLast && !waiting && !p.blocked && scenariosShown('h3')}
  </>;
  // Room to move: with the ways that work when it falls short; under the next step, for the borrower's own figures, when it carries.
  const room = <Room p={p} longer={options.some((o) => o.id === 'longer')}
    at={(n) => { const q = previewOf({ ...c.s, loan: withInstalments(c.s.loan, String(n)) }); return q.blocked ? undefined : { lowest: q.lowest, meets: q.verdict?.meets === true }; }}
    onAmount={(n) => change((x) => ({ ...x, loan: { ...x.loan, amount: inr(n) } }))}
    onFewest={(n) => change((x) => ({ ...x, loan: withInstalments(x.loan, String(n)) }))} />;
  // What to do next: the ways that work when it falls short, then the one next step.
  const nextStep = (facts: boolean) => <>
    {options.length > 0 && <Options options={options} onUse={use} />}
    {options.length === 0 && (r.state === 'short' || r.state === 'cannot') && <p class="mb-4 text-base text-ink-muted">{N.options.none}</p>}
    {(r.state === 'short' || r.state === 'cannot') && room}
    {used && <p role="status" data-testid="used" class="mb-4 flex flex-wrap items-center gap-x-2 text-base text-ink">{N.options.used(used.title)}
      <button type="button" data-testid="undo" class={QUIET} onClick={undo}>{N.options.undo}</button></p>}
    {facts && <CaseCard c={c} open={open} onTap={tap} />}
    {/* The way to the report only once the figures stand (FLOW2, ledger UX-9.2: "Get the report" stood over an empty form). */}
    {(next.kind !== 'paper' || may.report(flow)) && <div class="mt-5"><button type="button" data-testid="next" data-next={next.kind} data-flow-report={next.kind === 'paper' ? '' : undefined} class={MAIN} onClick={next.go}>{next.label}</button></div>}
    {r.state === 'carries' && (own || pro) && <div class="mt-10">{room}</div>}
  </>;

  return <ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}><div data-testid="report" data-mode={mode} data-example={ex.on || undefined} class="pb-6">
    <FlowMark f={flow} />
    {ex.on ? <ExampleBand key="example" onClear={ex.clear} lib={LIB} onLoad={ex.load} /> : <ClientBand key="client" f={cf} />}
    <div key="top" class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <h1 id="dscr-title" ref={heading} tabIndex={-1} class="font-heading text-base font-semibold text-ink outline-none">{N.title}</h1>
      <ModeSwitch ways={WAYS} at={mode} label={N.mode.label} onPick={(m) => (m === 'pro' ? toPro() : toSimple())} />
    </div>
    <nav key="nav" aria-label="Your answers" class="mt-1 -ml-3 flex flex-wrap items-center">
      {own && !pro && <button type="button" data-testid="change-answers" class={QUIET} onClick={() => ask(0, 'report')}>{N.report.change}</button>}
      {past.length > 0 && <button type="button" data-testid="report-undo" class={QUIET} onClick={undo}>{N.report.undo}</button>}
      {ex.on ? null : own ? <button type="button" data-testid="clear" class={QUIET} onClick={startOver}>{N.report.over}</button>
        : <button type="button" data-testid="back-start" class={QUIET} onClick={() => setView({ at: 'intro' })}>{N.ask.back}</button>}
    </nav>
    {mark && <p key="mark" data-testid="mark" class="mt-2 text-base text-ink-muted"><span class="mr-1.5 inline-flex items-center rounded-full bg-warn-tint px-2 py-0.5 text-sm font-semibold text-warn">{N.provisional}</span>{' '}{mark}</p>}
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
          {p.assumed.length > 0 && may.working(flow) && <details data-testid="why-all" data-flow-working class="mt-8">
            <summary class="inline-flex min-h-11 cursor-pointer items-center text-base font-medium text-link underline underline-offset-4">{N.pro.whyAll} ({p.assumed.length})</summary>
            <Assumed p={p} onChange={toPro} edit={{ s: c.s, update }} />
          </details>}
        </section>
        <div id="pro-result" data-under-bar class="mt-12 scroll-mt-14 [--under-gap:1rem] lg:sticky lg:mt-0 lg:max-h-[calc(100svh-var(--bar-h,4.25rem)-2rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
          {answerShown}
          <div class="mt-6 flex flex-col">{nextStep(false)}</div>
        </div>
      </div>
      // Simple (DSCR-D): two bands. On the page, the reading and the two figures a lender reads first, large, beside the next
      // step; then a band of the ink desk (dark mode only, UX-6.2), year by year, the page's twin of page 1 of the paper; then what we filled in.
      : <div key="simple" class="mt-6 sm:mt-10">
        <div class="lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-x-16">
          <div>
            {waiting ? <Needs c={c} p={p} go={toNeed} /> : <>
              {told}
              <Figures p={p} c={c} />
              <Limits p={p} onAmount={(n) => change((x) => ({ ...x, loan: { ...x.loan, amount: inr(n) } }))} />
            </>}
          </div>
          <section id="front-door" aria-label="Your answers" class="mt-10 flex flex-col lg:mt-1">{nextStep(true)}</section>
        </div>
        {barsShown && <section data-testid="years-band" aria-labelledby="years-title" class="band-desk mt-14 py-12 sm:mt-20 sm:py-16">
          <h2 id="years-title" data-settle data-whole class="text-section text-ink">{N.years.band}</h2>
          {run && <p data-testid="years-run" class="mt-3 max-w-3xl text-base text-ink-muted">{W.start.run(run.past[0] ?? run.drawn, run.drawn, run.repay, run.holiday)}</p>}
          {pastRows.length > 0 && <p class="mt-2 max-w-3xl text-sm text-ink-muted">{W.kindLead}</p>}
          {p.past?.reconcile && <p data-testid="years-reconcile" class="mt-2 max-w-3xl text-sm text-ink">{p.past.reconcile}</p>}
          <div class="mt-8 max-w-3xl sm:mt-10"><YearChart level={levelN} levelText={target.minimum} names={N.chart.names} belowLine={N.years.belowLine(levels.filter((r) => r.below).length, levels.length, target.minimum)} partLine={partLine} rows={years} /></div>
        </section>}
        {whole && <Reach p={p} head="h2" />}
        {whole && lenderShown('h2')}
        {whole && scenariosShown('h2')}
        {may.working(flow) && <div data-flow-working><Filled p={p} onChange={toPro} edit={{ s: c.s, update }} /></div>}
      </div>}

    {editor}
    {/* How it adds up and the report wait for the figures (FLOW2, ledger UX-9.4): before them, one line saying what comes. */}
    {!may.working(flow) ? <Folded key="folds-wait" id="download" title={N.folds.paper}><span data-testid="doc-wait">{SHARED.wait}</span></Folded> : <div key="folds" data-flow-working class="mt-12">
      <Fold id="working" title={N.folds.working}><Working s={c.s} p={p} toPro={toPro} /></Fold>
      <Fold id="paper" title={N.folds.paper} class="border-b">
        <DownloadSection s={c.s} p={p} update={update} asked={unansweredNeeds(c)} bare />
      </Fold>
    </div>}
  </div></ExampleScope>;
}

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

/** The figures a lender reads first, each against the level they look for: the engine's own words and figures; each a
 * "—" until every figure is understood (UX8, D-UX-106). */
/**
 * How far from the benchmark (DSCR8 C1; D-12 points 3, 4, 35): the paper's page 1 strip, on the page in both modes. The
 * lowest year's headroom in rupees and how far PBDIT, the rate and the tax rate may move before it reaches the benchmark,
 * one at a time, and after a holiday what is repaid against what was drawn. Every figure the engine's, already in words
 * (`p.reach`, `breaksView`); the words the paper's (`W.reach`, `breakFigures` in document.ts).
 */
function Reach({ p, head }: { p: Preview; head: 'h2' | 'h3' }) {
  const b = p.reach?.breaks, l = p.reach?.loan, R = W.reach;
  if (p.blocked || (!b && !l)) return null;
  const items = b ? reachItems(b) : [];
  const H = head;
  return <section data-testid="dscr-reach" aria-label={R.title} class={head === 'h2' ? 'mt-14 sm:mt-20' : 'mt-8'}>
    <H class={head === 'h2' ? 'text-section text-ink' : 'font-semibold text-ink'}>{b ? R.title : R.loanLabel}</H>
    {items.length > 0 && <dl class={`${head === 'h2' ? `mt-6 ${items.length > 4 ? 'sm:grid-cols-3 lg:grid-cols-5 lg:max-w-5xl' : 'sm:grid-cols-4'}` : 'mt-3'} grid max-w-3xl grid-cols-2 gap-2`}>
      {items.map((x, i) => <div key={x.id} data-testid={`reach-${x.id}`} class={`rounded-card bg-surface px-3.5 py-3${items.length % 2 && i === items.length - 1 ? (head === 'h2' ? ' col-span-2 sm:col-span-1' : ' col-span-2') : ''}`}>
        <dt class="text-sm text-ink-muted">{keepYears(x.label)}</dt>
        <dd><span class={`block text-xl leading-tight font-semibold tabular-nums ${x.bad ? 'text-bad' : 'text-ink'}`}>{x.value}</span>
          <span class="text-sm text-ink-muted">{keepYears(x.note)}</span></dd></div>)}
    </dl>}
    {l && <p data-testid="reach-loan" class={`mt-3 max-w-xl text-base text-ink`}>{b && <span class="font-medium">{R.loanLabel}: </span>}{keepYears(R.loan(l.drawn, l.repay, l.added))}</p>}
  </section>;
}

export function Tiles({ p, c }: { p: Preview; c: Case }) {
  if (p.blocked) return null;
  const t = c.s.target, emi = /^EMI (.+) a month$/.exec(p.loanLine?.instalment ?? '');
  const fails = !!p.lowestYear && p.verdict?.rows?.some((x) => x.id === 'minimum' && !x.ok) === true;
  // The average the verdict is judged on, said under the whole one as Simple's Figures say it (D-POL-25; O22's walk of 7ad23e5).
  const w = p.verdict?.rows?.find((x) => x.id === 'average')?.without;
  const tile = 'rounded-card bg-surface px-3.5 py-3';
  return <dl data-testid="tiles" class="mt-5 grid grid-cols-2 gap-2">
    <div class={tile}><dt class="text-sm text-ink-muted">{N.tiles.average}</dt>
      <dd><span data-testid="dscr-average" class="block text-[1.75rem] leading-tight font-semibold text-ink tabular-nums">{p.average ?? '—'}</span>
        {t.average.trim() && <span class="text-sm text-ink-muted">{N.tiles.against(t.average)}</span>}
        {w && <span data-testid="dscr-average-without" class="block text-sm text-ink-muted"><span class="sr-only">; </span>{keepYears(N.tiles.without(w.text, w.fy))}</span>}</dd></div>
    <div class={tile}><dt class="text-sm text-ink-muted">{N.tiles.lowest}</dt>
      <dd><span data-testid="dscr-lowest" class="block text-[1.75rem] leading-tight font-semibold text-ink tabular-nums">{p.lowest ?? '—'}</span>
        <span class="text-sm text-ink-muted">{fails && <span data-testid="dscr-lowest-year" class="whitespace-nowrap">{N.tiles.inYear(p.lowestYear!)}</span>}
          {t.minimum.trim() && <>{fails ? ' · ' : ''}{N.tiles.against(t.minimum)}</>}</span></dd></div>
    {c.s.source === 'plan' && <>
      <div class={tile}><dt class="text-sm text-ink-muted">{emi ? N.tiles.emi : 'Each instalment'}</dt>
        <dd data-testid="dscr-instalment" class={`font-semibold text-ink tabular-nums ${emi || !p.loanLine ? 'text-xl' : 'text-base'}`}>{emi ? emi[1] : p.loanLine?.instalment ?? '—'}</dd></div>
      <div class={tile}><dt class="text-sm text-ink-muted">{N.tiles.interest}</dt>
        <dd data-testid="dscr-total-interest" class="text-xl font-semibold text-ink tabular-nums">{p.loanLine?.totalInterest ?? '—'}</dd></div>
    </>}
  </dl>;
}

/** Simple mode's answer (DSCR-D): the two figures a lender reads first, large, each against the level banks look for, and
 * a marigold tick drawn under one the engine says clears its level (`verdict.rows`, `ok`); the instalment and the interest
 * in a line under them. Each a "—" until every figure is understood (UX8, D-UX-106); each drops into place whole and at full strength (D-UX-295). */
function Figures({ p, c }: { p: Preview; c: Case }) {
  if (p.blocked) return null;
  const t = c.s.target, emi = /^EMI (.+) a month$/.exec(p.loanLine?.instalment ?? '');
  const ok = (id: TargetRow['id']) => p.verdict?.rows?.some((r) => r.id === id && r.ok) === true;
  const fails = !!p.lowestYear && p.verdict?.rows?.some((x) => x.id === 'minimum' && !x.ok) === true;
  const w = p.verdict?.rows?.find((x) => x.id === 'average')?.without;
  const big = (id: string, text: string | undefined, met: boolean) => <span class="relative mt-1 inline-block pb-3">
    <span data-testid={id} class="figure block text-hero text-ink">{text ?? '—'}</span>
    {met && text && <span data-tick aria-hidden="true" class="absolute inset-x-0 bottom-0 h-1.5 origin-left rounded-full bg-marigold" />}
  </span>;
  const small = 'border-t border-line pt-4';
  return <dl data-testid="tiles" class="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-x-12">
    <div data-settle data-whole style={{ '--i': 0 }}><dt class="text-base text-ink-muted">{N.tiles.average}</dt>
      <dd>{big('dscr-average', p.average, ok('average'))}
        {t.average.trim() && <span class="mt-1 block text-base text-ink-muted">{N.tiles.against(t.average)}</span>}
        {w && <span data-testid="dscr-average-without" class="mt-1 block text-sm text-ink-muted"><span class="sr-only">; </span>{keepYears(N.tiles.without(w.text, w.fy))}</span>}</dd></div>
    <div data-settle data-whole style={{ '--i': 1 }}><dt class="text-base text-ink-muted">{N.tiles.lowest}</dt>
      <dd>{big('dscr-lowest', p.lowest, ok('minimum'))}
        <span class="mt-1 block text-base text-ink-muted">{fails && <span data-testid="dscr-lowest-year" class="whitespace-nowrap">{N.tiles.inYear(p.lowestYear!)}</span>}
          {t.minimum.trim() && <>{fails ? ' · ' : ''}<span class="whitespace-nowrap">{N.tiles.against(t.minimum)}</span></>}</span></dd></div>
    {c.s.source === 'plan' && <>
      <div class={small}><dt class="text-sm text-ink-muted">{emi ? N.tiles.emi : 'Each instalment'}</dt>
        <dd data-testid="dscr-instalment" class={`figure mt-1 break-words text-ink ${emi || !p.loanLine ? 'text-xl sm:text-2xl' : 'text-base'}`}>{emi ? emi[1] : p.loanLine?.instalment ?? '—'}</dd></div>
      <div class={small}><dt class="text-sm text-ink-muted">{N.tiles.interest}</dt>
        <dd data-testid="dscr-total-interest" class="figure mt-1 text-xl break-words text-ink sm:text-2xl">{p.loanLine?.totalInterest ?? '—'}</dd></div>
    </>}
  </dl>;
}

/** The test ids of a way's card on the DSCR, as the site check reads them. */
const OPTION_TID = (part: WayPart, id: string) =>
  ({ card: `option-${id}`, use: `use-${id}`, least: `least-${id}`, 'use-least': `use-${id}-least` } as Partial<Record<WayPart, string>>)[part];

/** The engine's whole options that work (D-UX-346), on Make it work's card (TWIN2): was → becomes, each used in one tap,
 * the fewest whole years with the shortest that works beside them (D-POL-24). */
function Options({ options, onUse }: { options: OptionCard[]; onUse: (o: OptionCard, least?: boolean) => void }) {
  const ways = options.map((o) => ({ id: o.id, title: o.title, rows: o.rows, ...(o.more ? { notes: [o.more] } : {}),
    ...(o.least ? { least: { line: o.least.line, use: N.options.useLeast(o.least.term) } } : {}), o }));
  return <div data-testid="options" class="mb-6">
    <h2 class="font-heading text-xl font-semibold text-ink">{N.options.title}</h2>
    <p class="mt-1 text-base text-ink-muted">{N.options.lead}</p>
    <Ways class="mt-3" h="h3" ways={ways} tid={OPTION_TID} use={N.options.use} onUse={(w) => onUse(w.o)} onLeast={(w) => onUse(w.o, true)} />
  </div>;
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

function Working({ s, p, toPro }: { s: State; p: Preview; toPro: (where?: string) => void }) {
  return <div>
    <p data-testid="dscr-status" data-result={p.blocked ? 'blocked' : p.needs.length ? 'provisional' : 'ready'} class="mb-1 text-base text-ink">{statusText(p)}</p>
    {p.needs.length > 0 && <ul data-testid="dscr-needs" aria-label={N.todo.label} class="mb-3 flex flex-wrap gap-2">{needLinks(s, p).map((l) => <li key={l.full} title={l.full} class={`${EMPTY} text-sm`}>{l.text}</li>)}</ul>}
    {p.blocked && <p data-testid="dscr-blocked" role="alert" class="text-bad">{p.blocked}</p>}
    <StatementTable st={p.statement} parts={p.partYears} past={p.past} />
    <PastTable p={p} />
    {p.beforeStart && <p data-testid="dscr-before-start" class="mt-2 text-sm text-ink-muted">{p.beforeStart}</p>}
    {p.notCounted && <p data-testid="dscr-not-counted" class="mt-2 text-sm text-ink-muted">{p.notCounted}</p>}
    {p.notes.length > 0 && <ul data-testid="dscr-notes" class="mt-2 space-y-0.5 text-sm text-warn">{p.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    {p.schedule && <Schedule sch={p.schedule} />}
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
function Filled({ p, onChange, edit }: { p: Preview; onChange: (where?: string) => void; edit: { s: State; update: Update } }) {
  if (!p.assumed.length) return null;
  return <section data-testid="filled" aria-labelledby="filled-title" class="mt-8">
    <h2 id="filled-title" class="font-heading text-lg font-semibold text-ink">{N.filled.title}</h2>
    <p class="mt-1 text-base text-ink-muted">{N.filled.lead(p.assumed.length)}</p>
    <div class="mt-5"><Assumed p={p} onChange={onChange} edit={edit} /></div>
    <button type="button" data-testid="to-pro" onClick={() => onChange()} class={QUIET}>{N.filled.change}</button>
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
