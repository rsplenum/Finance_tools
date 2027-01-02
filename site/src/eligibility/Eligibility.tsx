/**
 * The eligibility on the credit officer's desk (docs/DESK-ROLLOUT.md, DESK-ELIG): the questions the engine's map asks
 * (`questions`), a step of one topic each, with the officer's notepad beside them (below on a phone) and the arrangements
 * on the last. The shell, the notepad, the cockpit and the pages are the shared desk's (`site/src/desk/`); this page holds
 * the case and hands them what they need. Every figure is the engine's (`engine/eligibility.ts`), worked twice
 * (`eligibility-check.ts`). It opens empty.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { eligRead, eligStands, type Bridge } from '../../../engine/elig-officer';
import { viability } from '../desk/gate';
import { questions, loanRule, type EligInput, type Question } from '../../../engine/eligibility';
import { checkedEligibility } from '../../../engine/eligibility-check';
import { fromLink, walkFrom, type HomeSliderIn } from '../../../engine/home-sliders';
import { todayIso } from '../../../engine/review';
import { rs } from '../../../engine/util';
import { ExampleLink, ExampleScope, LOAN_SAMPLE, caseIn, useExample, type ExampleLibrary } from '../LoadExample';
import { ClientBand, useClientFor } from '../clients/ForClient';
import type { Client } from '../clients/client';
import { DeskFoot, HintsTick, OfficerAsks, hintsOn, reportPages, useDesk } from '../desk';
import type { Moved } from '../desk/Cockpit';
import type { Trade } from '../doc/cover-art';
import { BUTTON, LINK_BUTTON, RequiredBox, STEP_HEAD, TOOL_TITLE, ToolTitle, afterDraw, useHeld, useKept, useKeptMarks, useStart } from '../fields';
import { still } from '../still';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { ModuleShell } from '../worked/ModuleShell';
import { useProWay } from '../worked/ProFields';
import { Resume } from '../worked/Resume';
import { StartRow } from '../worked/StartRow';
import { Answer } from './Answer';
import { StepBody } from './Boxes';
import { Cockpit, type EligTrial } from './Cockpit';
import { D, applicantsOf, flowOf, key, proAsk, shown } from './ask';
import { assumedOf, rulesOf } from './assumed';
import { CoverDetails, EligFiles, assumedRows, caseNotes, eligDoc, inlineFor, stopAt, useEligCover, usePadDoc } from './desk';
import { eligGlance, mostWord } from './glance';
import { eligAsks, eligNotes } from './officer-notes';
import { LAST, boxOf, canvasStops, leftAt, openIn, whyOf } from './steps';
import { W, loanName, whyNone } from './words';

/** While the case fails a benchmark, in the words of the three desks. */
const GATE = { shut: 'The statement opens once the loan meets every benchmark.', meets: 'These changes meet the benchmarks. Use them to open the statement.' };

type In = Omit<EligInput, 'today'> & { today?: string };
interface S { I: In; skipped: string[] }
const blank = (): S => ({ I: { applicants: [] }, skipped: [] });

/** The worked cases (fictional, model-worked; ELIG2's trial cases), on the date they were worked. */
const TODAY = '2026-11-28';
const SAMPLES: Record<string, () => In> = {
  tiers: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: true, applicants: [
    { dob: '1976-11-01', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0 }], itr: { tax: 0 } },
    { dob: '1966-11-01', incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 900000, depreciation: 0 }], itr: { tax: 0 } }],
  anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5, wanted: 20000000, stepPct: 5 }),
  salaried: () => ({ loan: 'home', purpose: 'resale', today: TODAY, joint: false, applicants: [{ dob: '1991-05-10', retireAge: 60,
    incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 200000, deductions: 30000, hasVariable: false, hasBonus: false }], itr: { tax: 240000, other: 120000 } }], anyRunning: false, letting: false, asset: { value: 8000000, marginPct: 20 }, ratePct: 8.5 }),
  pension: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: false, applicants: [{ dob: '1970-05-15', retireAge: 60,
    incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 150000, deductions: 30000, hasVariable: false, hasBonus: false }, { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pay', amount: 100000, commute: true, commutePct: 40 }, { kind: 'future', amount: 20000000 }], itr: { tax: 240000, other: 120000 } }],
  anyRunning: false, home: 'own-live', letting: true, letValue: 20000000, asset: { value: 20000000, marginPct: 20 }, ratePct: 8.5 }),
  books: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: false, applicants: [{ dob: '1986-06-15',
    incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0 }], itr: { tax: 0 } }], anyRunning: true,
  loans: [{ emi: 21248, ends: '2029-04', pays: 'all', inBooks: true, amount: 1000000, balance: 545324, opened: '2024-04' }], letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5 }),
  // Short of the home it wants by more than the buyer has: income, own money and a car loan all in play.
  gap: () => ({ loan: 'home', purpose: 'resale', today: TODAY, joint: false, applicants: [{ dob: '1982-05-10', retireAge: 60, itr: { tax: 0, other: 0 }, incomes: [{ kind: 'salary', amount: 90000, hasVariable: false, hasBonus: false }] }], anyRunning: true,
  loans: [{ type: 'Vehicle', emi: 18000, ends: '2030-06', who: 1, pays: 'all', balance: 600000 }], letting: false, asset: { value: 6000000, marginPct: 20 }, own: 1200000, charges: 420000, ratePct: 8.5 }),
  lease: () => ({ loan: 'lrd', today: TODAY, applicants: [], lease: { rent: 500000, taxes: 600000, monthsLeft: 120 }, asset: { value: 600000000, marginPct: 40 }, ratePct: 9.5 }),
  nce: () => ({ loan: 'nce', today: TODAY, applicants: [], noCost: { price: 60000, months: 6, card: true, fee: 199 }, ratePct: 15 }),
};
/** The cases to pick from (UX-8.5): home loans first, by who borrows; then the other loans. Figures as SAMPLES types them. */
const CASES: ExampleLibrary = [
  { id: 'tiers', group: 'Home loans', name: 'two applicants, a home of ₹5 crore', line: 'Two applicants of 50 and 60 buying a home of ₹5 crore: the loan in tiers as the elder retires', hints: {} },
  { id: 'salaried', group: 'Home loans', name: 'a salaried buyer', line: 'A salaried buyer of a resale flat of ₹80 lakh', hints: {} },
  { id: 'gap', group: 'Home loans', name: 'a home short of funds', line: 'A salaried buyer with a car loan who cannot borrow enough for a ₹60 lakh home', hints: {} },
  { id: 'pension', group: 'Home loans', name: 'a government employee near retirement', line: 'A government employee near retirement, with a pension to come, buying a home of ₹2 crore', hints: {} },
  { id: 'books', group: 'Home loans', name: 'a business with a running loan', line: 'A business owner with a loan running, buying a home of ₹5 crore', hints: {} },
  { id: 'lease', group: 'Other loans', name: 'a lease rental', line: 'A loan against the rent of a let property of ₹60 crore', hints: {} },
  { id: 'nce', group: 'Other loans', name: 'a no-cost EMI', line: 'A no-cost EMI on a ₹60,000 purchase over 6 months: what it really costs', hints: {} },
].map((c) => ({ ...c, about: LOAN_SAMPLE }));
/** A case as loaded: each optional question it leaves blank taken as skipped, so the flow ends where the case does. */
function caseOf(id: string): S {
  const I = SAMPLES[id]();
  const skipped = questions(I as EligInput).flatMap((s) => s.questions).filter((q) => q.optional && !q.answered).map(key);
  return { I, skipped };
}

const WAYS = [['simple', 'Simple'], ['pro', 'Expert']] as const;

/** An answer page's start (SEO15, D-BIZ-69): the facts its address carries and the stated assumptions it takes, as answers
 * already given. The walk opens at the first step with a box left; Reset comes back to these facts; the draft is kept under
 * the page's own name, so the eligibility page's draft never lands on it, nor it on that one. `title` stands in for the
 * tool's own heading, as a second-level heading under the page's own (a string: an island's props are sent as data). */
/** `lead`: one line under the title, the promise an answer page makes as it hands over to the walk. SLIDE2: `back`, the id
 * of the page's calculator, for the way back to it; `filled`, the line in place of `lead` once its figures are carried in. */
export interface Given { I: In; keep: string; title: string; lead?: string; back?: string; filled?: string }
/** The home loan sliders' figures handed to the walk on the same page (SLIDE2): the event's detail. */
export interface SliderFill { x: HomeSliderIn; dob?: string }

const DESK = { pre: 'elig', answer: LAST };
/** The notepad's pages. A no-cost EMI and a business sized by its DSCR have no statement, so no page of it stands empty. */
const PAGES = { all: ['notes', 'glance', 'assumed', 'report'], bare: ['notes', 'assumed'] } as const;
const HEAD = 'step-';

export function EligibilityTool({ given }: { given?: Given } = {}) {
  const start = useMemo(() => (): S => (given ? { I: structuredClone(given.I), skipped: [] } : blank()), []);
  const START = useMemo(() => JSON.stringify(start()), []), store = given ? `eligibility-${given.keep}` : 'eligibility';
  const [own, setOwn] = useState<S>(start);
  // Kept as one string: the input's shape grows with each answer, so the kept draft is the whole state written out.
  const kept = useMemo(() => ({ draft: JSON.stringify(own) === START ? '' : JSON.stringify(own) }), [own]);
  // Kept answers wait on the Carry on card (MODE2): the walk opens on its first question until the reader picks them up.
  const held = useHeld();
  // Two ways to ask, one walk (ELIG20, D-UX-440): Expert adds on each step the boxes that hold a lender's rule or our
  // assumption (`proAsk`). Both write the same case, so a switch loses nothing and moves no figure.
  const [pro, setPro] = useProWay('eligibility'), [explain, setExplain] = useState(false), hints = hintsOn(pro, explain);
  // In Simple, a box Expert adds still shows once it holds a figure, or once opened from the notepad.
  const [reveal, setReveal] = useState<string[]>([]);
  // A case brought in whole (a draft, an example, a client, the sliders) opens at its first step with a box left.
  const [opened, setOpened] = useState(0), [used, setUsed] = useState<Moved[]>([]);
  const view = () => { setUsed([]); setOpened((n) => n + 1); };
  useKept(store, kept, (d) => { setOwn(d.draft ? (JSON.parse(d.draft) as S) : start()); view(); }, { draft: '' }, undefined, held);
  // What a box read before an arrangement was used, kept across a reload with the borrower's own case (MEND1d); the
  // example's marks are its own, gone as it opens or closes.
  const [keptWas, setKeptWas] = useKeptMarks<Record<string, string>>(store, {}, held), [exWas, setExWas] = useState<Record<string, string>>({});
  const x = useExample(own, setOwn, { make: (id) => caseOf(id || 'tiers'), snap: () => null, restore: view, enter: view, blank: (k) => JSON.stringify(k) === START, home: view });
  const s = x.s, set = x.set;
  const c = useStart('elig', own, setOwn, start, () => { view(); setKeptWas({}); }, { ex: x });
  useEffect(() => setExWas({}), [x.on]);
  // For a client (SUBS2): a proprietor's latest year from the card as the business income; for a firm's partner or a
  // company's director, their own income from it (SUBS2b), never the firm's or the company's profit.
  const cf = useClientFor<S>('eligibility', own, setOwn,
    () => import('../clients/map-eligibility').then((m) => Object.assign((cl: Client, x: S, who?: string) => ({ ...x, I: m.toEligibility(cl, x.I, who) }),
      { gave: (cl: Client, x: S, who?: string) => m.gaveWay(cl, x.I, who) })), start, undefined, held);
  const today = useMemo(() => todayIso(), []);

  // ELIG22 (D-UX-449): Simple asks by its own rules (`input.simple`); a retirement age left blank counts income to 75, the
  // stated assumption `noRetire`, unless the case says otherwise.
  const input = useMemo(() => ({ ...s.I, today: s.I.today ?? today, simple: !pro, applicants: s.I.applicants.map((a) => (a.noRetire === undefined ? { ...a, noRetire: true } : a)) }) as EligInput, [s.I, today, pro]);
  const steps = useMemo(() => questions(input), [input]);
  const e = useMemo(() => { try { return checkedEligibility(input); } catch { return undefined; } }, [input]);
  // The answers read from a copy: a question's reading may lay out the place its answer goes.
  const look = useMemo(() => structuredClone(input), [input]);
  const def = (q: Question) => D(q, look, input.today!);
  const was = x.on ? exWas : keptWas, setWas = x.on ? setExWas : setKeptWas;
  const all = useMemo(() => flowOf(steps, [], undefined).all, [steps]);
  const many = applicantsOf(input), loan = loanName(input.loan), untouched = JSON.stringify(own) === START;
  const shows = (q: Question) => pro || !proAsk(q, input) || q.answered || reveal.includes(key(q));
  const stops = useMemo(() => canvasStops(steps, input, many, shows), [steps, input, many, pro, reveal]), everyStop = useMemo(() => canvasStops(steps, input, many), [steps, input, many]);
  const entry = () => stopAt(stops, undefined, untouched && !x.on && !given).id;

  const bare = input.loan === 'nce' || !!e?.dscr;
  const desk: ReturnType<typeof useDesk<string>> = useDesk<string>({ ...DESK, pages: PAGES[bare ? 'bare' : 'all'], steps: stops.map((z) => z.id), start: entry() }, {
    next: () => stops[stops.findIndex((z) => z.id === desk.step) + 1]?.id,
    empty: () => openIn(cur).map((q) => ({ label: def(q).short, to: boxOf(q) })),
  });
  // An answer can rule out the step in hand (a loan of another kind): the walk is then at the first with a box left.
  const cur = stops.find((z) => z.id === desk.step) ?? stopAt(stops, desk.step, false), at = stops.indexOf(cur), last = cur.id === LAST;
  useEffect(() => { if (cur.id !== desk.step) desk.flip(cur.id); }, [cur.id, desk.step]);
  useEffect(() => { if (opened) desk.go(entry()); }, [opened]);

  /** One box's answer, kept as it is typed; undefined clears it. */
  const put = (q: Question, v: unknown) => edit((I) => D(q, I, input.today!).set(v));
  /** A change to the lists: an applicant, an income, a running loan or a lump sum added, removed or ticked. */
  function edit(fn: (I: EligInput) => void) { setUsed([]); set((p) => { const I = structuredClone(p.I) as EligInput; fn(I); return { I, skipped: [] }; }); }
  /** A question's own box, on its step, with the focus; one Simple leaves out is revealed there. */
  const openQ = (q: Question) => {
    if (!shows(q)) setReveal((r) => [...r, key(q)]);
    const to = everyStop.find((z) => z.qs.some((k) => key(k) === key(q))); if (!to) return;
    desk.go(to.id);
    afterDraw(() => { const el = document.getElementById(boxOf(q)), box = el?.matches('input, select, textarea, button') ? el : el?.querySelector<HTMLElement>('input, select, textarea, button'); (box ?? el)?.scrollIntoView({ block: 'center' }); box?.focus({ preventScroll: true }); });
  };
  /** A way to cover the shortfall typed on its row: a bonus or another income is an income of its own, an add-back goes beside the profit it belongs to. */
  const addBridge = (b: Bridge, amount: number) => edit((I) => {
    const m = I.applicants[(b.who ?? 1) - 1]; if (!m) return;
    if (b.id === 'depreciation') { const l = m.incomes.find((x) => x.kind === 'business'); if (l) l.depreciation = amount; }
    else if (b.id === 'plInterest') m.plInterest = amount;
    else m.incomes.push({ kind: b.id === 'bonus' ? 'bonus' : 'other', amount });
  });
  /** One that needs its own step: the question it stands for, else the applicant's incomes. */
  const openBridge = (b: Bridge) => { const w = b.who ?? 1, of = (q: Question) => b.who === undefined || (q.who ?? 1) === w;
    const q = all.find((z) => z.id === (b.id === 'bonus' ? 'hasBonus' : b.id === 'other' ? 'streams' : b.field) && of(z)) ?? all.find((z) => z.id === 'streams' && of(z)); if (q) openQ(q); };
  const openRow = (k: string) => { const q = all.find((z) => key(z) === k); if (q) openQ(q); };
  // SLIDE2 (Rahul, 18-12-2026: "the segue to loan eligibility should have the relevant data already filled in"): the
  // sliders on the same page hand their figures over as they send the reader here; laid over what the walk holds, so a
  // second trip keeps what was typed here, and the walk opens at its first step with a box left.
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    if (!given) return;
    const go = (ev: Event) => {
      const { x: fig, dob } = (ev as CustomEvent<SliderFill>).detail, I = walkFrom(fig, dob, today, own.I);
      if (!I) return;
      setOwn({ I: I as In, skipped: [] }); view(); setFilled(true);
    };
    window.addEventListener('elig-fill', go);
    return () => window.removeEventListener('elig-fill', go);
  });
  // The same figures in a link to this page (the sliders' button opened elsewhere, or in a new tab): read once on opening,
  // then taken off the address so a reload keeps what is typed after.
  useEffect(() => {
    if (given || typeof location === 'undefined') return;
    const got = fromLink(location.search), I = got && walkFrom(got.x, got.dob, today);
    if (!I) return;
    setOwn({ I: I as In, skipped: [] }); view();
    history.replaceState(history.state, '', location.pathname + location.hash);
  }, []);
  // A link can open a worked case (`?example=gap`), as the DSCR's and the report's do.
  useEffect(() => { const id = given ? null : new URLSearchParams(location.search).get('example'); if (id && CASES.some((k) => k.id === id)) x.load(id); }, []);
  /** Back to the page's calculator, its figures as they were left. */
  const toCalc = () => { const el = given?.back ? document.getElementById(given.back) : null; if (!el) return; el.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); el.focus({ preventScroll: true }); };
  // An answer page's read-back (SEO15): a tap on a fact above the tool opens its box here, as a tap on the rail does.
  useEffect(() => {
    if (!given) return;
    const go = (ev: Event) => openRow((ev as CustomEvent<string>).detail);
    window.addEventListener('elig-open', go);
    return () => window.removeEventListener('elig-open', go);
  });

  // The case as the officer reads it. It stands once every box is in and the engine's two workings agree.
  const main = e?.main ? e.ways[e.main] : undefined, open = stops.reduce((n, z) => n + leftAt(z), 0), first = stops.flatMap(openIn)[0];
  const read = useMemo(() => { try { return e?.check.ok ? eligRead(input, e) : undefined; } catch { return undefined; } }, [input, e]), whole = !!(e && read && open === 0);
  const asks = useMemo(() => (whole && e ? eligAsks(everyStop, input, e) : []), [whole, everyStop, input, e]), asksIn = useMemo(() => eligNotes(asks), [asks]);
  const [trial, setTrial] = useState<EligTrial>();
  const live = useMemo(() => (trial ? eligAsks(everyStop, trial.i, trial.e) : asks), [trial, asks, everyStop]);

  const p = { input, e, many, today: input.today!, def, put, edit };
  const boxes = useMemo(() => new Map(all.map((q) => [boxOf(q), q])), [all]);
  const assumed = useMemo(() => (e ? assumedOf(input, e, all) : []), [input, e, all]), rules = useMemo(() => (e?.check.ok ? rulesOf(input, e, all) : []), [input, e, all]);
  const parts = caseNotes({ stops, p, was, asks: live, go: openQ });

  // The document, made a moment after the answers rest: the same one the files carry and the Report page shows.
  const ready = !!(e?.check.ok && (main || (input.loan === 'nce' && e.noCost?.cost !== undefined)));
  const [cover, putCover] = useEligCover();
  const trade: Trade = input.loan === 'vehicle' ? 'car' : input.loan === 'home' || input.loan === 'mortgage' || input.loan === 'property' || input.loan === 'lrd' ? 'home' : 'money', art = cover.style && { style: cover.style, trade };
  const make = (today: string) => (ready && e ? eligDoc(input, e, today, cover, trade) : undefined);
  const made = usePadDoc(() => (ready && e ? eligDoc(input, e, today, { details: cover.details }, trade) : undefined), [input, e, cover.details, today], art, { ready, example: x.on, wait: last ? 120 : 600 });
  const laid = useMemo(() => (made ? reportPages(made.doc, true) : undefined), [made]);
  // A drawn cover takes the page the contents stood on, so their way in goes as it is picked, before the pages are laid out again.
  const drawn = !!art, pages = useMemo(() => laid && { ...laid, marks: drawn ? laid.marks.filter((x) => x.id !== 'contents') : laid.marks }, [laid, drawn]);
  // Page 2 of the paper whole, every chart in the paper's order: the ceilings, the income and how the purchase is funded.
  const glance = useMemo(() => (made && e ? eligGlance(input, e) : undefined), [made]);
  const tryGlance = useMemo(() => (trial ? eligGlance(trial.i, trial.e) : undefined), [trial]);

  // While the loan or the purchase fails a benchmark, the page keeps to why and what mends it, as the three desks (UX-96.1, UX-104.4).
  const { gated } = viability({ stands: !!read && eligStands(read), figures: whole, bought: false });

  const kpis = [
    { id: 'loan-type', label: 'Loan', value: input.loan ? loanRule(input.loan).label : undefined },
    { id: 'rate', label: 'Rate', value: input.ratePct !== undefined ? `${input.ratePct}%` : undefined },
    { id: 'years', label: 'Tenure', value: input.years !== undefined ? `${input.years} yrs` : undefined },
    { id: 'wanted', label: 'Wanted', value: input.wanted !== undefined ? rs(input.wanted) : undefined },
  ];
  const figure = !e?.check.ok ? undefined : input.loan === 'nce' ? (e.noCost ? `No-cost EMI ${rs(e.noCost.emi)} per month` : undefined) : main ? `${open || e.provisional ? 'So far, m' : 'M'}aximum ${loan} ${rs(main.largest)}` : undefined;
  const pane = desk.pane({
    queries: live, parts, left: open, figures: ready, stuck: whyNone(input, e), gate: gated ? (trial?.ok ? GATE.meets : GATE.shut) : undefined,
    ...(figure ? { verdict: figure } : {}), ...(trial ? { preview: { ...(tryGlance ? { glance: tryGlance } : {}) } } : {}),
    toNext: () => { if (first) openQ(first); else desk.go(LAST); },
    known: { kpis },
    assumed: { lines: rules, rows: assumedRows(assumed.map((a) => ({ ...a, to: '', ...(a.q ? { go: (ev: Event) => { ev.preventDefault(); openQ(a.q!); } } : {}) }))),
      editLine: (box) => { const q = box ? boxes.get(box) : undefined; return q && inlineFor(q, p); }, editRow: (a) => { const q = assumed.find((z) => z.id === a.id)?.q; return q && inlineFor(q, p); } },
    ...(made && pages ? { paper: { doc: made.doc, ...pages, ...(glance ? { glance } : {}), files: <EligFiles doc={make} name={`${loan.replace(/\s+/g, '-')}-eligibility`} total={made.pages.total} /> } } : {}),
    cover: { picked: art, guess: trade, details: <CoverDetails c={cover} put={putCover} />, onPick: (v) => putCover((k) => ({ ...k, style: v?.style })) },
  });

  /** An arrangement used: written onto the answers as typed, each box it moved marked with what it read before. */
  const use = (next: EligInput, changes: Moved[]) => {
    const before = new Map(all.map((q) => { const d = def(q); return [key(q), shown(d, d.get())]; }));
    const after = { ...next, today: input.today, simple: input.simple } as EligInput, now = structuredClone(after), marks: Record<string, string> = {};
    for (const q of questions(after).flatMap((z) => z.questions)) { const k = key(q), old = before.get(k), d = D(q, now, input.today!); if (old && shown(d, d.get()) !== old) marks[k] = old; }
    setWas((w) => ({ ...marks, ...w })); set(() => ({ I: next, skipped: [] })); setUsed(changes);
  };

  return <ExampleScope c={caseIn(CASES, x.id)} on={x.on}>
    <div ref={desk.root} data-testid="eligibility" data-across data-example={x.on || undefined} class="sm:pb-6" onKeyDown={desk.onEnter}>
      {!x.on && <ClientBand f={cf} />}
      <ModuleShell wide={last} at={at} barLabel="Steps of the eligibility" barTid={(id) => `elig-bar-${id}`}
        steps={stops.map((z) => ({ id: z.id, name: z.title, full: z.title, done: z.id !== LAST && leftAt(z) === 0 && z.qs.some((q) => q.answered) }))}
        onGo={(i) => desk.go(stops[i].id)}
        sheet={{ chapters: [], title: input.loan ? loanRule(input.loan).label : undefined, untitled: 'Loan eligibility', subtitle: many > 1 ? `${many} applicants` : undefined, label: 'Your answers', tid: (id) => `elig-head-${id}`, left: open, leftTid: 'elig-left', sheet: 'Your answers', endWord: 'Answer', counted: true, all: last }}
        phoneBar={pane.phoneBar} rail={pane.rail}
        head={<>
          {given ? <><div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2"><h2 id="walk-title" class={TOOL_TITLE}>{given.title}</h2>{given.back && <button type="button" data-testid="walk-to-calc" class={`${LINK_BUTTON} flex-none`} onClick={toCalc}>Back to the calculator</button>}</div>
            {(filled && given.filled ? given.filled : given.lead) && <p data-testid="walk-lead" class="-mt-1 mb-4 max-w-[36rem] text-lead text-ink-muted text-pretty">{filled && given.filled ? given.filled : given.lead}</p>}</>
            : <ToolTitle tool="eligibility" title={W.title} />}
          <ModeRow actions={<StartRow c={c} example={given ? undefined : <ExampleLink lib={CASES} onLoad={x.load} row />} client={cf} offExample={() => x.clear()} />}><ModeSwitch ways={WAYS} at={pro ? 'pro' : 'simple'} onPick={(m) => setPro(m === 'pro')} /></ModeRow>
          {!x.on && <Resume held={held} />}
        </>}>
        <RequiredBox.Provider value={desk.needed}>
          <div class="mt-3 sm:mt-6 lg:mt-8">
            {stops.filter((z) => z.id !== LAST).map((z) => { const why = whyOf(z, input), h = `${HEAD}${z.id}-h`; return <section key={z.id} data-step={z.id} hidden={cur.id !== z.id} aria-labelledby={h} class={`@container ${z.kind === 'grid' ? 'max-w-[52rem]' : 'max-w-[40rem]'}`}>
              <h2 id={h} tabIndex={-1} class={STEP_HEAD}>{z.ask}</h2>
              {z.why && <p class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{z.why}</p>}
              {pro && why && <HintsTick id={`elig-explain-${z.id}`} on={explain} set={setExplain} />}
              {hints && why && <p data-testid={`elig-says-${z.id}`} class="mt-2 max-w-prose text-sm text-ink-muted text-pretty">{why}</p>}
              <div class="mt-5"><StepBody p={p} s={z} onGo={(id) => afterDraw(() => desk.go(id))} /></div>
              <OfficerAsks pre="elig" list={asksIn[z.id]} />
            </section>; })}
            <section key={LAST} data-step={LAST} hidden={!last} data-answered={last && whole ? '' : undefined} aria-labelledby={`${HEAD}${LAST}-h`} class="ans-page">
              <h2 id={`${HEAD}${LAST}-h`} tabIndex={-1} class={read && whole ? STEP_HEAD : 'sr-only'}>{read && whole ? <>{mostWord(read)} <span data-testid="elig-most" class="num whitespace-nowrap">{rs(read.eligible)}</span></> : 'Loan eligibility'}</h2>
              {/* RC-6: only the answer's one line is spoken as it changes, never the whole section on each keystroke. */}
              <p data-testid="elig-spoken" aria-live="polite" class="sr-only">{last ? figure : ''}</p>
              {last && <div id="elig-answer" data-testid="elig-answer" class="max-w-[52rem] scroll-mt-24">
                {whole && e && read && <Cockpit own={s.I as EligInput} i={input} e={e} r={read} put={use} used={used} onTrial={setTrial} asks={{ n: live.length, onReview: () => desk.review() }} onBalance={(k, v) => edit((I) => { const l = I.loans?.[k]; if (!l) return; if (v === undefined) delete l.balance; else l.balance = v; })}
                  onAdd={input.simple ? addBridge : undefined} onOpen={openBridge} />}
                {!gated && <Answer input={input} e={e} many={many} all={all} whole={whole} open={open} first={first} openQ={openQ} goTerms={() => desk.go(stops.some((z) => z.id === 'newLoan') ? 'newLoan' : stops[0].id)} edit={edit} />}
              </div>}
            </section>
          </div>
          <DeskFoot pre="elig" desk={desk} next={stops[at + 1]?.id} back={stops[at - 1]?.id}>
            {last && made && !gated && <button type="button" data-testid="elig-peek" data-flow-report="" class={BUTTON} onClick={() => desk.openReport()}>See the report</button>}
          </DeskFoot>
        </RequiredBox.Provider>
      </ModuleShell>
    </div>
  </ExampleScope>;
}
