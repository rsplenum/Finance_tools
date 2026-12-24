/**
 * The eligibility page (ELIG3, the prototype of EL-7 ported; ELIG1 and ELIG2 before it): one question at a time, as the
 * engine's map asks them (`questions`), each answer folded into one block of answers where a tap on its line changes it in
 * place; beside it (below on a phone) the answer as it grows: the largest loan and what holds it, the room tier by tier,
 * each way to repay, the rate moved, what counts and for how long, what we assumed. Every figure is the engine's
 * (`engine/eligibility.ts`), worked twice (`eligibility-check.ts`); the page words them and adds nothing. It opens empty.
 */
import { rangeFill } from '../../range';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { rs } from '../../../../engine/util';
import { inScale, scaleOf } from '../../money';
import { castWithTotal } from '../../../../engine/cast';
import { IN_RUPEES, whole } from '../../money';
import { todayIso } from '../../../../engine/review';
import { ELIG_DATA, NO_RETIRE, RENT_NIL, TAKE_HOME, PENSION_KEEP, PENSION_LOAN, PENSION_TAX, RUNNING_END, TIERS, LRD_SHARE, RETIRE_SHARE, OLD_PENSION, LAST_PAY, askedPlans, atRate, eligibility, fyLabel, loanRule, questions, waysFor, wayRows, type CountedLine, type EligInput, type Eligibility, type Question,  type WayFact, type WayId } from '../../../../engine/eligibility';
import { checkAtRate, checkedEligibility } from '../../../../engine/eligibility-check';
import { Resume } from '../../worked/Resume';
import { AssumedList, BUTTON, LINK, LINK_BUTTON, SourceNote, afterDraw, useHeld, useStart, yearsIn, type AssumedRow } from '../../fields';
import { Downloads } from '../../Downloads';
import { withCover, type CoverState, type View } from '../../eligibility/Report';
import type { Trade } from '../../doc/cover-art';
import { ExampleLink, ExampleScope, caseIn, useExample, type ExampleLibrary } from '../../LoadExample';
import { Headline, chars } from '../../worked/answer/Headline';
import { Outline } from '../../worked/Outline';
import { ModeSwitch } from '../../worked/ModeSwitch';
import { StartRow } from '../../worked/StartRow';
import { card } from '../../tool-cards';
import { ClientBand, useClientFor } from '../../clients/ForClient';
import type { Client } from '../../clients/client';
import { stopAt } from '../../eligibility/Wizard';
import { Walk, canvasStops as stopsOf } from './Walk';
import type { SheetFindings, SheetKpi, SheetVerdict } from '../../worked/LiveSheet';
import { AmountBars } from '../../worked/Example';
import { eligMendOf, type EligPlan } from '../../../../engine/mend-elig';
import { TUNE as SLIDE, affordTop, emisInAll, loanTop, rateOf, spreadEmis, yearsTop } from '../../../../engine/tune-elig';
import { EligCheck, MEND_E } from '../../eligibility/Mend';
import { D, applicantsOf,  flowOf, key,  pctWords, proAsk, shown } from '../../eligibility/ask';
import { eligibilityDoc } from '../../eligibility/document';
import { fromLink, walkFrom } from '../../../../engine/home-sliders';
import { PaperShell, type CoverSays } from '../../ui/paper-shell';
import { KEYS, useKeepDraft, useKeepValue } from './kept';
import type { Choice, Slide, Tuning } from './Tune';
import { leftIn, secId } from '../../eligibility/Sheet';
import { AskedPlansTable, WayList, WayPicture, emiWords, mapLine, rowName } from '../../eligibility/Ways';
import { PLAN_NAME, missingShown, NO_INCOME_LINE, nothingLine, ELIG_STUCK, PER, booksYear, commuteNote, futureNote, tierTurn, itrNote, profitNote, rentNote, W, WAY_HOW, WAY_NAME, lineWhy, loanName, noRoomLine, noTenureLine, pct, span,  working, endsLine, bulletNotes, repayPlan } from '../../eligibility/words';
import { Stop, TellUs } from '../../worked/Stop';
import { STOP } from '../../worked/stop-words';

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
    incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 200000, deductions: 30000, hasVariable: false, hasBonus: false }] }], anyRunning: false, letting: false, asset: { value: 8000000, marginPct: 20 }, ratePct: 8.5 }),
  pension: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: false, applicants: [{ dob: '1970-05-15', retireAge: 60,
    incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 150000, deductions: 30000, hasVariable: false, hasBonus: false }, { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pay', amount: 100000, commute: true, commutePct: 40 }, { kind: 'future', amount: 20000000 }] }],
  anyRunning: false, home: 'own-live', letting: true, letValue: 20000000, asset: { value: 20000000, marginPct: 20 }, ratePct: 8.5 }),
  books: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: false, applicants: [{ dob: '1986-06-15',
    incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0 }], itr: { tax: 0 } }], anyRunning: true,
  loans: [{ emi: 21248, ends: '2029-04', pays: 'all', inBooks: true, amount: 1000000, balance: 545324, opened: '2024-04' }], letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5 }),
  lease: () => ({ loan: 'lrd', today: TODAY, applicants: [], lease: { rent: 500000, taxes: 600000, monthsLeft: 120 }, asset: { value: 600000000, marginPct: 40 }, ratePct: 9.5 }),
  nce: () => ({ loan: 'nce', today: TODAY, applicants: [], noCost: { price: 60000, months: 6, card: true, fee: 199 }, ratePct: 15 }),
};
/** The cases to pick from (UX-8.5): home loans first, by who borrows; then the other loans. Figures as SAMPLES types them. */
const CASES: ExampleLibrary = [
  { id: 'tiers', group: 'Home loans', name: 'two applicants, a home of ₹5 crore', line: 'Two applicants of 50 and 60 buying a home of ₹5 crore: the loan in tiers as the elder retires', hints: {} },
  { id: 'salaried', group: 'Home loans', name: 'a salaried buyer', line: 'A salaried buyer of a resale flat of ₹80 lakh', hints: {} },
  { id: 'pension', group: 'Home loans', name: 'a government employee near retirement', line: 'A government employee near retirement, with a pension to come, buying a home of ₹2 crore', hints: {} },
  { id: 'books', group: 'Home loans', name: 'a business with a running loan', line: 'A business owner with a loan running, buying a home of ₹5 crore', hints: {} },
  { id: 'lease', group: 'Other loans', name: 'a lease rental', line: 'A loan against the rent of a let property of ₹60 crore', hints: {} },
  { id: 'nce', group: 'Other loans', name: 'a no-cost EMI', line: 'A no-cost EMI on a ₹60,000 purchase over 6 months: what it really costs', hints: {} },
];
/** A case as loaded: each optional question it leaves blank taken as skipped, so the flow ends where the case does. */
function caseOf(id: string): S {
  const I = SAMPLES[id]();
  const skipped = questions(I as EligInput).flatMap((s) => s.questions).filter((q) => q.optional && !q.answered).map(key);
  return { I, skipped };
}

const WAYS = [['simple', 'Simple'], ['pro', 'Expert']] as const;
const PENSION_TAX_WHY = PENSION_TAX.why;
/** The pension's tax rate assumed (Rahul, 03-12-2026: "say right then and there that we are assuming x rate"): the engine's rate on the first pension whose rate is not typed. */
const taxWords = (e: Eligibility) => { const p = e.lines.find((l) => l.pension && l.pension.taxPct === undefined)?.pension; return p ? `${pctWords(p.ratePct)}%, the slabs` : undefined; };
const NEED: Record<WayFact, string> = { stepPct: 'Give the rise a year', downPct: 'Give the fall a year', balloonPct: 'Give the share paid at the end', lump: 'Give the sum you will have' };
const OUT: Record<NonNullable<CountedLine['out']>, string> = {
  taxes: 'Give the municipal taxes for it to count', home: 'Choose whether you own the home you live in', notHome: 'You do not live in a home you own',
  build: 'Give the month of possession', deductions: 'Give the deductions', itr: 'Give the income tax for the year, below', all3: 'Choose whether you received this income in each of the last three years', not3: 'Not in each of the last three years: it does not count',
  profit: 'The profit it is added back to counts nothing', cash: 'Cash income never counts', retire: 'Give the retirement age', commute: 'Choose whether part of the pension is commuted', pensionBy: 'Choose how the pension figure is given',
  ticks: 'Tick both boxes on the income, if they are true of it', unticked: 'Not ticked both (documents prove it; it came in each of the last 3 years): it does not count', interestPaid: 'Give the interest paid on money borrowed',
  upkeep: 'Give the maintenance paid on the property',
};
// EL-29 (Rahul, 08-12-2026: proportions, spacing and panels from one system, Vercel's, in our own fonts and colours): a block
// of the answer is titled at 20/28 px and set off by one hairline and 32 px above and below, never a box in a box.
const H3 = 'font-display text-xl leading-7 font-semibold text-ink text-balance';
const SEC = 'mt-8 border-t border-line pt-8';
const sign = (n: number, f: (n: number) => string) => `${n >= 0 ? '+' : '−'}${f(Math.abs(n))}`;

/** What is paid a month, period by period, each EMI a bar to one scale (EL-22, Rahul: "Find another intuitive to display
 * this barrage of text"): the engine's EMIs and months as they are; the bar's length only draws the EMI. */
function EmiSteps({ steps }: { steps: { emi: number; months: number }[] }) {
  const top = Math.max(...steps.map((s) => s.emi));
  return <table data-testid="elig-emi-steps" class="mt-4 w-full text-sm">
    <thead><tr class="text-ink-muted"><th scope="col" class="pb-1 text-left font-normal">EMI a month</th><th scope="col" class="w-full"><span class="sr-only">Drawn to one scale</span></th><th scope="col" class="pb-1 text-right font-normal">For</th></tr></thead>
    <tbody>{steps.map((s, k) => <tr key={k}>
      <td class="py-1 pr-3 text-right font-semibold num text-ink">{rs(s.emi)}</td>
      <td class="w-full py-1" aria-hidden="true"><span class="block h-1.5 rounded-full bg-ink/40" style={{ width: `${Math.max(2, (s.emi / top) * 100)}%` }} /></td>
      <td class="whitespace-nowrap py-1 pl-3 text-right text-ink-muted">{span(s.months)}</td>
    </tr>)}</tbody>
  </table>;
}

/** EL-28 points 2 and 3 (Rahul, 08-12-2026: "include the calculation of FOIR or ask for how much the bank wants to reserve
 * for take home pay"): the first month an EMI falls, from the income counted to what is left, each figure the engine's;
 * the take-home said with its rule, the FOIR it comes to, and the box to give the lender's own. */
function MonthWalk({ e, loan, onTakeHome }: { e: Eligibility; loan?: string; onTakeHome?: () => void }) {
  const s = e.split!;
  const kept = s.keepBy === 'own' ? 'As you set it'
    : s.keepBy === 'pct' ? `${TAKE_HOME.pct}% of the income counted, under ${rs(TAKE_HOME.upToYear)} a year`
    : s.keepBy === 'most' ? `The most kept, over ${rs(TAKE_HOME.upToYear)} a year`
    : s.keepBy === 'pension' ? PENSION_KEEP.shown : 'The rent’s share the EMI may not take';
  const rows: [string, number, string, string?][] = [
    ['In-hand income', s.income, 'bg-ink/10'],
    [loan === 'lrd' ? 'Less the rent kept back' : 'Less your take-home', s.keep, 'bg-ink/25', kept],
    ...(s.running > 0 ? [['Less existing EMIs', s.running, 'bg-ink/45'] as [string, number, string]] : []),
    ['Less the new EMI', s.emi, 'bg-marigold'],
    ['Left over', s.left, 'bg-transparent border border-edge'],
  ];
  return <section data-testid="elig-month" class={SEC} aria-labelledby="elig-month-h">
    <h3 id="elig-month-h" class={H3}>Your monthly income after this loan</h3>
    <dl class="mt-3 grid max-w-md grid-cols-[1fr_auto] gap-x-6 text-sm">
      {rows.map(([t, n, tone, note], k) => <div key={t} class={`col-span-2 grid grid-cols-subgrid py-1.5 ${k ? 'border-t border-line' : ''}`}>
        <dt class="text-ink"><span aria-hidden="true" class={`mr-2 inline-block size-2.5 rounded-sm align-middle ${tone}`} />{t}{note && <span class="block pl-[1.125rem] text-ink-muted text-pretty">{note}</span>}</dt>
        <dd class={`text-right num ${k === 0 ? 'font-semibold text-ink' : 'text-ink'}`}>{k && k < rows.length - 1 ? '− ' : ''}{rs(n)}</dd></div>)}
    </dl>
    {e.foir !== undefined && <p data-testid="elig-foir" class="mt-3 max-w-prose text-ink text-pretty">FOIR <b class="font-semibold num">{pct(e.foir, 2)}</b>: the EMIs, running and new, take this share of the income counted.</p>}
    {e.foir !== undefined && onTakeHome && <button type="button" data-testid="elig-take-home" class={`mt-3 ${LINK_BUTTON}`} onClick={onTakeHome}>Change the take-home</button>}
  </section>;
}

/** Under the limits' bars, wherever they stand. */
const LIMITS_UNIT = 'Each is one limit on the loan. The lowest sets the maximum loan.';

/** What a kept value must look like to be read back; anything else is dropped and the page opens blank. */
const isDraft = (d: unknown): boolean => { try { const t = (d as { draft?: unknown }).draft; return t === '' || (typeof t === 'string' && Array.isArray((JSON.parse(t) as S).I.applicants)); } catch { return false; } };
const isMarks = (m: unknown): boolean => !!m && typeof m === 'object' && !Array.isArray(m) && Object.values(m as object).every((v) => typeof v === 'string');
const isCover = (c: unknown): boolean => !!c && typeof c === 'object' && !!(c as CoverState).details && typeof (c as CoverState).details === 'object';
const NO_COVER: CoverState = { details: {} };

export function EligibilityPreview() {
  const start = useMemo(() => (): S => blank(), []);
  const START = useMemo(() => JSON.stringify(start()), []);
  const [own, setOwn] = useState<S>(start);
  // Kept as one string: the input's shape grows with each answer, so the kept draft is the whole state written out.
  const kept = useMemo(() => ({ draft: JSON.stringify(own) === START ? '' : JSON.stringify(own) }), [own]);
  // Kept answers wait on the Carry on card (MODE2): the walk opens on its first question until the reader picks them up.
  const held = useHeld();
  // Two ways to ask, one walk (ELIG20): the same steps, the same rail, the same answer; Expert adds on each step the boxes
  // that hold a lender's rule or our assumption (`proAsk`). Both write the same case, so a switch moves no figure.
  const [pro, setPro] = useKeepValue<boolean>(KEYS.way, false, (v) => typeof v === 'boolean');
  // In Simple, a box Expert adds still shows once it holds the borrower's figure, or once opened from the answer.
  const [reveal, setReveal] = useState<string[]>([]);
  useKeepDraft(KEYS.draft, kept, (d) => setOwn(d.draft ? (JSON.parse(d.draft) as S) : start()), { draft: '' }, isDraft, held);
  // "Changed at the check" on the sheet: what a box read before a plan was used, kept across a reload with the borrower's
  // own case (MEND1d); the example's marks are its own, gone as it opens or closes.
  const [keptWas, setKeptWas] = useState<Record<string, string>>({}), [exWas, setExWas] = useState<Record<string, string>>({});
  useKeepDraft(KEYS.marks, keptWas, setKeptWas, {}, isMarks, held);
  const [rate, setRate] = useState<number>();
  // The step in hand; none kept means the first with a box left (the first of all on an empty page, the answer on a full case).
  const [stop, setStop] = useState<string>(), [ret, setRet] = useState<string>();
  // KIT1: the step opened from the answer, drawn in the pop-up over it.
  const [pop, setPop] = useState<{ id: string }>();
  // The report's page in view; the tuning (the case as it stood when it opened, the ready way picked, and what its
  // sliders may reach, all read from the engine then); and whether the reader carried on with a loan that misses.
  const [page, setPage] = useState<View>('glance');
  const [tune, setTune] = useState<{ base: S; way?: string; top: number; longest: number; rate?: number; afford?: number; room: number; emis: number }>();
  const [carried, setCarried] = useState(false);
  const view = () => { setRate(undefined); setStop(undefined); setRet(undefined); setTune(undefined); setCarried(false); setPage('glance'); };
  const x = useExample(own, setOwn, { make: (id) => caseOf(id || 'tiers'), snap: () => null, restore: view, enter: view, blank: (k) => JSON.stringify(k) === START, home: view });
  const s = x.s, set = x.set;
  const c = useStart('elig', own, setOwn, start, () => { view(); setKeptWas({}); }, { ex: x });
  // For a client, as the live tool: a proprietor’s latest year from the card as the business income; for a firm’s partner
  // or a company’s director, their own income from it, never the firm’s or the company’s profit.
  const cf = useClientFor<S>('eligibility', own, setOwn,
    () => import('../../clients/map-eligibility').then((m) => Object.assign((cl: Client, k: S, who?: string) => ({ ...k, I: m.toEligibility(cl, k.I, who) }),
      { gave: (cl: Client, k: S, who?: string) => m.gaveWay(cl, k.I, who) })), start, undefined, held);
  useEffect(() => setExWas({}), [x.on]);
  const today = useMemo(() => todayIso(), []);

  // ELIG22 (D-UX-449): Simple asks by its own rules (`input.simple`); a retirement age left blank counts income to 75, the
  // stated assumption `noRetire`, unless the case says otherwise.
  const inputOf = (I: In) => ({ ...I, today: I.today ?? today, simple: !pro, applicants: I.applicants.map((a) => (a.noRetire === undefined ? { ...a, noRetire: true } : a)) }) as EligInput;
  // One run for every change, a slider's move included: the engine's checked run, as the live tool's.
  const input = useMemo(() => inputOf(s.I), [s.I, today, pro]);
  const settled = input;
  const steps = useMemo(() => questions(input), [input]);
  const sure = useMemo(() => { try { return checkedEligibility(settled); } catch { return undefined; } }, [settled]);
  const e = sure;
  // The answers read from a copy: a question's reading may lay out the place its answer goes.
  const look = useMemo(() => structuredClone(input), [input]);
  const def = (q: Question) => D(q, look, input.today!);
  // MEND1c: the check that makes it work, when the loan wanted misses a limit; each plan is the engine run again.
  const mend = useMemo(() => (sure ? eligMendOf(settled, sure) : undefined), [settled, sure]);
  const was = x.on ? exWas : keptWas, setWas = x.on ? setExWas : setKeptWas;
  const F = flowOf(steps, [], undefined);
  const many = applicantsOf(input), loan = loanName(input.loan);
  const untouched = JSON.stringify(own) === START;
  const shows = (q: Question) => pro || !proAsk(q, input) || q.answered || reveal.includes(key(q));
  const assumed = (q: Question) => proAsk(q, input);
  const stops = useMemo(() => stopsOf(steps, input, many, shows), [steps, input, many, pro, reveal]);
  /** The stop that asks a box, in either way; opening one Simple leaves out reveals it there. */
  const stopOf = (q: Question) => { if (!shows(q)) setReveal((r) => [...r, key(q)]); return stopsOf(steps, input, many).find((z) => z.qs.includes(q) || z.also?.includes(q)); };
  const cur = stopAt(stops, stop, untouched && !x.on), back = ret ? stops.find((z) => z.id === ret) : undefined;
  /** A step opened: from the rail or the answer, the step left is kept to come back to; Continue, Back and Done drop it. */
  const goTo = (id: string, k?: string, keep = false) => {
    setPop(undefined);
    const to = stops.findIndex((z) => z.id === id), from = stops.indexOf(cur);
    setRet(keep && to < from ? (ret ?? cur.id) : undefined);
    setStop(id);
    if (k) afterDraw(() => { const c = document.querySelector<HTMLElement>(`[data-cell="${CSS.escape(k)}"]`); c?.scrollIntoView({ block: 'center' }); c?.querySelector<HTMLElement>('input, select, button')?.focus({ preventScroll: true }); });
  };
  // What is typed keeps the reader on the step it was typed in, whatever it opens or closes after it.
  const stay = () => { if (stop === undefined) setStop(cur.id); };

  /** One box's answer, kept as it is typed; undefined clears it. */
  const put = (q: Question, v: unknown) => { stay(); set((p) => { const I = structuredClone(p.I) as EligInput; D(q, I, input.today!).set(v); return { I, skipped: [] }; }); };
  /** A change to the lists: an applicant, an income, a running loan or a lump sum added, removed or ticked. */
  const edit = (fn: (I: EligInput) => void) => { stay(); set((p) => { const I = structuredClone(p.I) as EligInput; fn(I); return { I, skipped: [] }; }); };
  /** A link in the answer opens its box on the sheet: in view, with the focus. */
  /** KIT1 (UX-20.7): from the answer a step opens in the one pop-up over it, its box in focus; the reader never leaves the answer. */
  // Not afterDraw: the pop's own open takes the focus to its close button first, which afterDraw would give way to.
  const popTo = (id: string, k?: string) => { setPop({ id }); if (k) requestAnimationFrame(() => { const c = document.querySelector<HTMLElement>(`[data-testid="walk-pop"] [data-cell="${CSS.escape(k)}"]`); c?.scrollIntoView({ block: 'center' }); c?.querySelector<HTMLElement>('input, select, button')?.focus({ preventScroll: true }); }); };
  const openRow = (k: string) => { const q = F.all.find((z) => key(z) === k), st = q && stopOf(q); if (st) return cur.kind === 'answer' ? popTo(st.id, k) : goTo(st.id, k, true); afterDraw(() => { const c = document.querySelector<HTMLElement>(`[data-cell="${CSS.escape(k)}"]`); c?.scrollIntoView({ block: 'center' }); c?.querySelector<HTMLElement>('input, select, button')?.focus({ preventScroll: true }); }); };
  // The same figures in a link to this page (the sliders' button opened elsewhere, or in a new tab): read once on opening,
  // then taken off the address so a reload keeps what is typed after.
  useEffect(() => {
    if (typeof location === 'undefined') return;
    const got = fromLink(location.search), I = got && walkFrom(got.x, got.dob, today);
    if (!I) return;
    setOwn({ I: I as In, skipped: [] }); view();
    history.replaceState(history.state, '', location.pathname + location.hash);
  }, []);
  /** A way picked from the answer (ELIG8, EL-14 point 2): it becomes the answer in place; the focus stays on the list. */
  const pickWay = (r: { pick: number | WayId }) => edit((I) => { I.repay = r.pick; });
  /** A plan from the check, used: its box changes in place and the rail marks it with what it read before. */
  const markPlan = (p: EligPlan) => {
    const id = p.id === 'way' ? 'repay' : p.id === 'longer' ? 'years' : 'wanted';
    const q = F.all.find((z) => z.id === id);
    if (q) { const k = key(q), d = def(q); setWas((w) => (k in w ? w : { ...w, [k]: shown(d, d.get()) })); }
  };
  const applyPlan = (I: In, p: EligPlan) => { if (p.id === 'way') I.repay = p.way; else if (p.id === 'longer') I.years = p.years; else I.wanted = p.amount; };
  const usePlan = (p: EligPlan) => { markPlan(p); edit((I) => applyPlan(I, p)); };
  const openQ = (id: string) => { const q = F.all.find((z) => z.id === id); if (q) openRow(key(q)); };


  // The answer.
  const main = e?.main ? e.ways[e.main] : undefined;
  // GLANCE2 (ledger UX-61.2): once the case is whole, the largest loan, what limits it and what stops the loan wanted are
  // written under the line in At a glance; the centre keeps the ways to change it.
  const inSheet = !!(e?.check.ok && main && !e.dscr && input.loan !== 'nce' && !e.provisional);
  const r0 = input.ratePct, r = rate !== undefined && r0 !== undefined && Math.abs(rate - r0) <= 3.0001 ? rate : r0;
  const at = e && main && r !== undefined ? atRate(input, e, r) : undefined;
  const atOk = !!(at && e && checkAtRate(input, e, at).ok);
  // The loan asked, its plans judged, and the one that what matters most picks (Rahul, 08-12-2026: the answer follows it).
  const plans = e ? askedPlans(e, input.matters) : undefined;
  const pick = plans && plans.plans.length > 1 && input.matters && input.matters !== 'loan' ? plans.pick : undefined;
  // A box the sheet still asks for and the engine's list does not name (an applicant with no income yet): the answer
  // stands so far, marked, with the way to that box (CLAUDE.md 14, D-UX-358).
  const open = leftIn({ steps }), prov = !!e && (e.provisional || open > 0);
  const firstOpen = steps.flatMap((st) => st.questions.filter((q) => !q.answered && !q.optional).map((q) => ({ st, q })))[0];
  const goOpen = () => { if (!firstOpen) return; const st = stopOf(firstOpen.q); if (st) return cur.kind === 'answer' ? popTo(st.id, key(firstOpen.q)) : goTo(st.id, key(firstOpen.q), true); afterDraw(() => {
    const c = document.querySelector<HTMLElement>(`[data-cell="${CSS.escape(key(firstOpen.q))}"]`) ?? document.getElementById(secId(firstOpen.st));
    c?.scrollIntoView({ block: c.dataset.cell ? 'center' : 'start' });
    (c?.querySelector<HTMLElement>(c.dataset.cell ? 'input, select, button' : '[data-testid="sheet-add-income"], input, select') ?? c)?.focus({ preventScroll: true });
  }); };
  const bar = !e ? '' : input.loan === 'nce' ? (e.noCost ? `No-cost EMI ${rs(e.noCost.emi)} a month` : '')
    : pick && main ? `The ${rs(e.wanted!.amount)} you want: first EMI ${rs(pick.first)}`
    : main ? `${prov ? 'So far, the' : 'The'} largest ${loan} ${rs(main.largest)}` : '';
  const chips = (e?.missing.length ?? 0) > 0 && <ul data-testid="elig-missing" class="mt-3 flex flex-wrap gap-2">
    {e!.missing.map((m) => <li key={m} class="rounded-full border border-edge bg-field px-3 py-1 text-sm text-ink">{missingShown(m, input.loan)}</li>)}</ul>;

  // The engine stopped with no question left open (EDGE1, UX-49.1): said where the loan would show, with the box most
  // likely to settle it, never "Keep going" or "Still to give:" with nothing after it.
  const stuck = (testid: string) => <Stop testid={testid} q="Loan eligibility" blocked={ELIG_STUCK} contact={false}
    fixes={firstOpen ? [{ label: STOP.change('the next answer'), go: (ev) => { ev.preventDefault(); goOpen(); } }] : [{ label: STOP.change('the new loan'), go: (ev) => { ev.preventDefault(); setStop('newLoan'); } }]} />;
  const drawAnswer = () => {
    if (!input.loan) return <div data-testid="elig-empty"><p class="text-sm text-ink-muted">The answer</p>
      <p class="mt-2 font-display text-xl text-ink text-balance">Pick a loan: the answer appears here as you type.</p>
      <Outline shape="limit" says="The maximum loan and what limits it, the surplus for the EMI tier by tier, and each repayment option." /></div>;
    if (!e) return firstOpen ? <p class="text-ink-muted">Keep going: the answer shows once there is enough.</p> : stuck('elig-stop');
    // EL-28 point 1: never a dead end. The check failing is ours, not the borrower's: said so, with what they can do now.
    if (!e.check.ok) return <div data-testid="elig-withheld"><p class="text-sm text-ink-muted">The answer</p>
      <p class="mt-2 font-display text-xl text-ink text-balance">We calculate every figure twice, and this time the two did not agree.</p>
      <p class="mt-2 max-w-prose text-pretty text-ink-muted">So no loan figure is shown rather than a wrong one. Your answers are all kept. Check the tenure and the rate in “The new loan”: a common mistake is entering months as years.</p>
      <button type="button" class={`mt-4 ${BUTTON}`} onClick={() => setStop('newLoan')}>Check the new loan</button></div>;
    if (e.dscr) return <div data-testid="elig-dscr"><p class="text-sm text-ink-muted">A business’s loan</p>
      <p class="mt-2 font-display text-xl text-ink text-balance">A loan for a business is sized by what the business earns against what it repays: its DSCR.</p>
      <a href="/dscr/" class={`mt-3 ${LINK}`}>Calculate the DSCR</a></div>;
    if (input.loan === 'nce') return noCost(e);
    if (!main && !chips && !e.noRoom && !e.noTenure && !e.nothingCounts && !e.noIncome) return stuck('elig-stop');
    if (!main) return <div data-testid="elig-notyet">
      <p class="text-sm text-ink-muted">The answer</p>
      <p data-testid={e.noRoom ? 'elig-noroom' : e.noTenure ? 'elig-notenure' : e.nothingCounts ? 'elig-nothing' : e.noIncome ? 'elig-noincome' : undefined} class="mt-2 text-ink text-pretty">
        {e.noRoom ? noRoomLine(e, 'page') : e.noTenure ? noTenureLine(e) : e.nothingCounts ? nothingLine(e, 'page') : e.noIncome ? NO_INCOME_LINE : 'It shows once an income, its details and the rate are entered. Still needed:'}</p>
      {chips}
    </div>;
    // What counts is drawn over the loan's own months (EL-29): an income lasting past the last EMI counts every month, never "to month 311" of a 300-month loan.
    const cap = e.cap, N = Math.max(main.months, 1);
    const rows = wayRows(e), mainRow = rows.find((x) => x.main);
    const limits = [
      { key: 'income', label: 'Loan your income supports', n: e.limit === 'property' ? e.carries ?? main.largest : main.largest, main: e.limit !== 'property', testid: 'elig-limit-income' },
      ...(cap ? [{ key: 'cap', label: `Limit from the property: ${cap.sets === 'rbi' ? `RBI’s ${cap.rbi!.pct}% of ${rs(cap.cost)}` : `${100 - cap.marginPct}% of ${rs(cap.cost)}`}`, n: cap.amount, main: e.limit === 'property', testid: 'elig-limit-cap' }] : []),
      ...(e.wanted ? [{ key: 'wanted', label: 'Loan required', n: e.wanted.amount, testid: 'elig-limit-wanted' }] : []),
    ].map((b) => ({ ...b, text: rs(b.n) }));
    const ways = waysFor(input.loan).filter((id) => e.ways[id] || e.needs[id]);
    const asks = (id: string) => F.all.some((q) => q.id === id);
    const other = e.wanted && !e.wanted.fits ? rows.find((x) => !x.main && x.way.largest >= e.wanted!.amount) : undefined;
    const needs = ways.filter((id) => !e.ways[id] && e.needs[id]);
    // With the check in view, its plans are the way, the tenure and the smaller loan: the gap keeps only what they do not say.
    const gap = !e.wanted || e.wanted.fits ? [] : [
      ...(other && !mend ? [{ id: 'way', label: `${rowName(other)}: ${rs(other.way.largest)}`, go: () => pickWay(other) }] : []),
      ...(!mend && e.horizon?.sets === 'asked' && asks('years') ? [{ id: 'years', label: 'A longer tenure', go: () => openQ('years') }] : []),
      ...(many < 4 && asks('joint') ? [{ id: 'joint', label: 'Another applicant’s income', go: () => openQ('joint') }] : []),
      ...(input.anyRunning && asks('anyRunning') ? [{ id: 'running', label: 'A running loan closed first', go: () => openQ('anyRunning') }] : []),
      ...(!mend && asks('wanted') ? [{ id: 'wanted', label: 'A smaller loan in mind', go: () => openQ('wanted') }] : []),
    ];
    const assumed: AssumedRow[] = e.assumed.map((id) => id === 'retireShare'
      ? { id, what: 'Repaid at retirement', value: `${e.ways.retire?.retire?.sharePct ?? RETIRE_SHARE.value}% of the balance`, reason: 'The share a lender asks from the retirement benefits; the EMI is then reset on the rest.', own: 'Lender practice, not a regulation.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('retirePct'); } }
      : id === 'lastPay'
      ? { id, what: 'The pension', value: `${OLD_PENSION.sharePct}% of today’s basic + DA`, reason: 'No pay or DA rise to retirement, so the loan figure is conservative.', why: LAST_PAY.why, own: 'Our rule: what is known today.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); const q = F.all.find((z) => z.id === 'amount' && z.kind === 'oldPension'); if (q) openRow(key(q)); } }
      : id === 'runningEnd'
      ? { id, what: 'A running loan’s end, not given', value: RUNNING_END.brief, reason: 'Its EMI comes off the surplus every month, so the loan figure is conservative; the tiers as it ends are not available.', why: RUNNING_END.why, own: 'Our rule.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); const q = F.all.find((z) => z.id === 'loanEnds' && !z.answered); if (q) openRow(key(q)); } }
      : id === 'pensionTax'
      ? { id, what: 'The tax on the pension', value: taxWords(e) ?? 'taxed alone, new regime', reason: input.loan === 'pension' ? 'As salary, less the standard deduction, at an individual’s slabs, as the only income taxed.' : 'As salary, less the standard deduction, at an individual’s slabs, as the only income taxed: future rent counts at 60%, which allows for its own tax.', why: PENSION_TAX_WHY, own: 'Our rule.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); const q = F.all.find((z) => z.id === 'pensionTaxPct') ?? F.all.find((z) => z.id === 'commute'); if (q) openRow(key(q)); } }
      : id === 'pensionKeep'
      ? { id, what: 'Household expenses', value: `${rs(e.pension?.keep ?? 0)} a month`, reason: PENSION_KEEP.shown, why: PENSION_LOAN.keep, own: 'Rahul’s rule for the pension loan (D-POL-55).', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('takeHome'); } }
      : id === 'rentNil'
      ? { id, what: 'A rent’s taxes or maintenance, left blank', value: RENT_NIL.brief, reason: 'The rent then counts in full; type them if there are any.', why: RENT_NIL.why, own: 'Our rule.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); const q = F.all.find((z) => (z.id === 'taxes' || z.id === 'upkeep') && !z.answered); if (q) openRow(key(q)); } }
      : id === 'lrdShare'
      ? { id, what: 'The EMI’s share of the rent', value: `${e.lease!.sharePct}% of the net rent`, reason: 'The usual share when the lender has not set its own.', why: LRD_SHARE.why, own: 'Lender practice, not a regulation.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('leaseShare'); } }
      : id === 'noRetire'
      ? { id, what: 'Retirement age, left blank', value: NO_RETIRE.shown, reason: 'A salary then counts as long as any other income.', why: NO_RETIRE.why, own: 'Our rule.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('retireAge'); } }
      : { id, what: 'The year of the profit', value: fyLabel(e.profitYear!), reason: 'A running loan’s interest is added back for the last financial year ended.', own: 'Our assumption, until you choose another year.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('profitYear'); } });
    // A way in steps, each step one EMI (tiers, or part repaid at retirement: the ways `emiWords` reads step by step):
    // drawn as bars (EL-22); any other way says its first and last EMI.
    const stepped = main.tiers.length > 1 && (!!main.retire || main.id === 'tiered' || main.id === 'ends');
    return <>
      {/* In the DSCR's headline type (UX-19.4): what it is, muted, then the loan as the large word. */}
      {pick ? <>
        <Headline level={3} answered q={<>{prov && <span data-testid="elig-provisional" class="mr-2 rounded-full bg-warn-tint px-2 py-0.5 text-[0.8em] font-medium text-warn">Provisional</span>}The {loan} you want, {input.matters === 'interest' ? 'at the least interest' : 'at the lowest first EMI'}</>}>
          <b data-fig data-testid="elig-asked" class="num" style={chars(rs(e.wanted!.amount))}>{rs(e.wanted!.amount)}</b></Headline>
        {/* EL-22 (Rahul: "this barrage of text"): what is paid, period by period, as bars; then two facts, each named. */}
        <EmiSteps steps={pick.tiers ? pick.tiers.map((t) => ({ emi: t.emi, months: t.to - t.from + 1 })) : [{ emi: pick.first, months: pick.months }]} />
        <dl data-testid="elig-asked-line" class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt class="text-ink-muted">Interest rate</dt><dd class="text-right num text-ink">{input.ratePct}%</dd>
          <dt class="text-ink-muted">Total interest</dt><dd class="text-right num text-ink">{rs(pick.interest)}</dd>
        </dl>
        {pick.most && <p data-testid="elig-asked-most" class="mt-1 text-right text-sm font-medium text-warn">This plan costs the most interest.</p>}
        {/* COPY2 (P0-05): where the property caps the loan, the capped figure is the property's, and the income's own is said beside it. */}
        <p class="mt-3 text-sm text-ink-muted">{e.limit === 'property'
          ? <>The property allows up to <b data-testid="elig-largest" class="font-semibold num text-ink">{rs(main.largest)}</b>; your income supports up to <span class="num">{rs(e.carries ?? main.largest)}</span>.</>
          : <>Your income supports up to <b data-testid="elig-largest" class="font-semibold num text-ink">{rs(main.largest)}</b>.</>}</p>
      </> : inSheet ? null : <Headline level={3} answered q={<>{prov && <span data-testid="elig-provisional" class="mr-2 rounded-full bg-warn-tint px-2 py-0.5 text-[0.8em] font-medium text-warn">Provisional</span>}Maximum {loan}</>}>
        <b data-fig data-testid="elig-largest" class="num" style={chars(rs(main.largest))}>{rs(main.largest)}</b></Headline>}
      {/* EL-28 point 15: one line under the figure; the steps are drawn once, under "How you repay it". */}
      {!pick && !inSheet && <p data-testid="elig-largest-line" class="mt-3 text-ink-muted text-pretty">
        {(() => { const at = `at ${input.ratePct}% interest`, hold = e.hold ? `, repaid after ${span(e.hold)} to possession` : '';
          return stepped ? `First EMI ${rs(main.tiers[0].first)} a month ${at}, over ${span(main.instalments)}${hold}; ${main.retire ? 'it changes at retirement, once part of the loan is repaid' : tierTurn(main)}.`
            : main.first === main.last ? `An EMI of ${rs(main.first)} a month ${at}, for ${span(main.instalments)}${hold}.` : `An EMI of ${rs(main.first)} a month at first and ${rs(main.last)} at the end, ${at}, over ${span(main.instalments)}${hold}.`; })()}</p>}
      {e.provisional && <><p class="mt-3 text-sm text-ink-muted">It leaves out:</p>{chips}</>}
      {open > 0 && <p class="mt-3 text-sm text-ink-muted">So far: <button type="button" data-testid="elig-open" class={LINK} onClick={goOpen}>{open === 1 ? '1 box' : `${open} boxes`} still to fill</button></p>}

      {!inSheet && <><div class="mt-8"><AmountBars short unit={LIMITS_UNIT} rows={limits} /></div>
      <p data-testid="elig-say" class="mt-4 text-ink text-pretty">
        {e.limit === 'property' ? 'The limit is the property: your income alone would support more.' : cap ? 'The limit is your income: the property would allow more.' : 'The limit is your income.'}
        {e.wanted && (e.wanted.fits ? (pick ? ` The ${rs(e.wanted.amount)} you want fits.` : ` The ${rs(e.wanted.amount)} you want fits, at an EMI of ${rs(e.wanted.emi)}.`)
          : ` The ${rs(e.wanted.amount)} you want needs an EMI of ${rs(e.wanted.emi)}: ${rs(e.wanted.incomeNeeded)} a month of income counted, ${rs(e.wanted.more)} more than now.${e.wanted.overCap ? ' It is over the property’s limit too.' : ''}`)}
</p></>}
      {/* Short of the loan wanted, the ways forward beside it (RC-2): another way that carries it, then the questions
          whose answers can close the gap, each opening its card. */}
      {(() => {
        const ask = gap.length > 0 && <div data-testid="elig-gap" class="mt-6">
          <p class="text-sm font-medium text-ink">{mend ? 'Or change your case' : `What could support the ${rs(e.wanted!.amount)}`}</p>
          <ul class="mt-2 flex flex-wrap gap-2">{gap.map((g) => <li key={g.id}><button type="button" data-testid={`elig-gap-${g.id}`} class={BUTTON} onClick={g.go}>{g.label}</button></li>)}</ul>
        </div>;
        return mend ? <section data-testid="elig-fix" class="mt-8" aria-labelledby="elig-fix-h"><h3 id="elig-fix-h" class={H3}>{MEND_E.title}</h3>
          <EligCheck m={mend} wanted={e.wanted!.amount} loan={input.loan} onUse={usePlan} rest={ask} /></section> : ask;
      })()}
      {/* The loan wanted in the tiers, the schedule's presets (UX-22.10): the lowest first EMI and the least interest. */}
      {plans && plans.plans.length > 1 && <AskedPlansTable amount={e.wanted!.amount} plans={plans.plans} pick={plans.pick} matters={input.matters} onMatters={(m) => edit((I) => { I.matters = m; })} h3={H3} />}


      {e.split && <MonthWalk e={e} loan={input.loan} onTakeHome={asks('takeHome') ? () => openQ('takeHome') : undefined} />}

      {/* A with B's cost line (ELIG8, EL-14): one list, a tap makes the way the answer; the headline, the picture and the
          paper follow. Then D, the map, where there are three ways or more. */}

      {/* C (ELIG8, EL-14): the answer's way drawn large, what it pays a month against the room, and against one EMI. */}
      <section class={SEC} aria-labelledby="elig-room-h">
        <h3 id="elig-room-h" tabIndex={-1} class={H3}>{pick ? 'Repayment of the maximum loan' : 'Repayment of this loan'}<span class="font-sans text-base font-normal text-ink-muted"> · {mainRow ? rowName(mainRow) : WAY_NAME[main.id]}</span></h3>
        {main.retire && <p data-testid="elig-retire-line" class="mt-1 text-sm text-ink text-pretty">At retirement, month {main.retire.month}, {rs(main.retire.balance)} is left. Repaid then: {rs(main.retire.prepaid)}{main.retire.lump > 0 ? ` = ${rs(main.retire.fromBenefits)} from the retirement benefits + ${rs(main.retire.lump)}, the commuted pension’s lump sum` : ' from the retirement benefits'}{input.benefits ? (main.retire.byBenefits ? ', all they allow' : '') : ', so check they cover it'}; then {rs(main.tiers[1].first)} a month from the pension.</p>}
        {bulletNotes(main, e).map((t) => <p key={t} data-testid="elig-bullets-note" class="mt-1 text-sm text-bad text-pretty">{t}.</p>)}
        <div class="mt-4">{mainRow && <WayPicture r={mainRow} rows={rows} plan={repayPlan(main, e, many, 'page')} />}</div>
      </section>
      {(rows.length > 1 || needs.length > 0) && <section class={SEC} aria-labelledby="elig-ways-h">
        <h3 id="elig-ways-h" class={H3}>Repayment options</h3>
        <p class="mt-1 text-sm text-ink-muted text-pretty">Tap one to make it the answer{input.repay === undefined && e.counts ? `; till then, tiers when they add ${TIERS.mainFromPct}% or more` : ''}.</p>
        {rows.length > 1 && <WayList rows={rows} onPick={pickWay} note={(x) => (x.id === 'ends' && e.ends ? endsLine(e) : undefined)} />}
        {needs.length > 0 && <ul class="mt-3 grid gap-2 sm:grid-cols-2">{needs.map((id) => { const need = e.needs[id]; return <li key={id} data-way={id}><button type="button" data-testid="elig-way-need" onClick={() => need && openQ(need)}
          class="h-full w-full rounded-card border border-dashed border-line bg-field px-4 py-3 text-left hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">
          <span class="block font-medium text-ink">{WAY_NAME[id]}</span>
          <span class="mt-1 block text-sm text-ink-muted text-pretty">{WAY_HOW[id]}.</span>
          <span class="mt-2 block text-sm font-medium text-link"><span aria-hidden="true">+ </span>{need ? NEED[need] : ''}</span></button></li>; })}</ul>}
        {/* The loan against its interest was drawn three ways, bars, cards and a scatter (UX-32 §4, POL4): the list above
            draws each way; its one line of what to weigh stays, the scatter goes. */}
        {rows.length > 2 && <p data-testid="elig-map-line" class="mt-3 text-sm text-ink text-pretty">{mapLine(rows)}</p>}
      </section>}

      {r0 !== undefined && r !== undefined && <section data-testid="elig-rate-card" class={SEC} aria-labelledby="elig-rate-h">
        <h3 id="elig-rate-h" class={H3}>Maximum {loan} if the rate moves</h3>
        <div class="mt-3 flex items-baseline justify-between gap-3">
          <label for="elig-rate" class="text-ink">Rate of interest</label>
          <output for="elig-rate" data-testid="elig-rate-value" class="text-lg font-semibold num text-ink">{r.toFixed(2)}%</output>
        </div>
        <input id="elig-rate" data-testid="elig-rate" type="range" min={Math.max(0, r0 - 3)} max={r0 + 3} step="0.05" value={r} style={rangeFill(r, Math.max(0, r0 - 3), r0 + 3)}
          aria-valuetext={`${r.toFixed(2)}% a year${r === r0 ? ', the rate given' : ''}`} onInput={(ev) => setRate(Math.round(Number(ev.currentTarget.value) * 100) / 100)}
          class="mt-2 h-11 w-full cursor-pointer accent-[var(--ink)] [--range:var(--ink)]" />
        <p aria-hidden="true" class="flex justify-between text-sm text-ink-muted num"><span>{Math.max(0, r0 - 3).toFixed(2)}%</span><span>{r0.toFixed(2)}% given</span><span>{(r0 + 3).toFixed(2)}%</span></p>
        <div data-testid="elig-rate-out" aria-live="polite" class="mt-4">
          {!at ? <p class="text-ink-muted">No loan at this rate.</p>
            : !atOk ? <><p data-testid="elig-rate-withheld" class="text-bad">Not shown: the two independent calculations do not agree at this rate.</p><TellUs class="mt-1 text-sm text-ink" /></>
            : <>
              {/* At the rate given the figure is the answer's, said once above (UX-32 §4, POL4): the card names it and
                  shows a figure of its own once the rate moves. */}
              {r === r0 ? <p data-testid="elig-rate-given" class="text-ink-muted text-pretty">Move the rate to see the maximum loan change.</p> : <>
              <p class="text-sm text-ink-muted">Maximum {loan} at {r.toFixed(2)}%</p>
              <p class="mt-1 flex flex-wrap items-baseline gap-x-3"><span data-testid="elig-rate-largest" class="text-[2rem] leading-none font-semibold num text-ink">{rs(at.largest)}</span>
                <span data-testid="elig-rate-change" class="font-medium num text-ink-muted">{sign(at.change, rs)}</span></p>
              {at.limit === 'property' && <p class="mt-1 text-sm text-ink-muted">The property is the limit.</p>}
              {/* At the rate given, its EMI and interest are the answer's, said above (EL-29): shown only once the rate moves. */}
              <dl class="mt-4 grid grid-cols-2 gap-x-4 text-sm">
                <div><dt class="text-ink-muted">EMI</dt><dd data-testid="elig-rate-emi" class="font-medium num text-ink">{at.at.ways[at.way] ? emiWords(at.at.ways[at.way]!) : rs(at.first)}</dd></div>
                <div><dt class="text-ink-muted">Total interest</dt><dd data-testid="elig-rate-interest" class="font-medium num text-ink">{inScale(at.interest, scaleOf(main.largest))}{r !== r0 && <span class="block font-normal text-ink-muted">{sign(at.interestChange, (n) => inScale(n, scaleOf(n)))}</span>}</dd></div>
              </dl></>}
            </>}
        </div>
      </section>}

        {e.loans?.some((l) => l.interest) && <p data-testid="elig-loans-note" class="mt-8 max-w-prose text-sm text-ink-muted text-pretty">
          {e.loans.filter((l) => l.interest).map((l) => `Running loan ${l.k + 1}: ${rs(Math.round(l.interest!.added))} of interest in ${fyLabel(l.interest!.fyEnd)} added back to the profit; its EMI of ${rs(l.counted)} comes off the room for ${l.monthsLeft} more months.`).join(' ')}</p>}

      {assumed.length > 0 && <section class={SEC} aria-labelledby="elig-assumed-h">
        <h3 id="elig-assumed-h" class={H3}>What we assumed</h3>
        <AssumedList class="mt-2" rows={assumed} row="elig-assumed-" tapValue />
      </section>}
    </>;
  };
  const answer = drawAnswer();

  function noCost(e: Eligibility) {
    const n = e.noCost;
    if (!n || n.cost === undefined) return <div data-testid="elig-nce"><p class="text-sm text-ink-muted">No-cost EMI</p>
      <p class="mt-2 font-display text-xl text-ink text-balance">{n ? `${rs(n.emi)} a month for ${n.months} months. Its real cost shows once the rest is in.` : 'It shows once the price and the months are in.'}</p>{chips}</div>;
    const tot = n.price + n.cost;
    return <div data-testid="elig-nce">
      <p class="text-sm text-ink-muted">No-cost EMI</p>
      <p data-testid="elig-nce-emi" class="mt-1 text-figure leading-none text-ink num">{rs(n.emi)}<span class="text-base text-ink-muted"> a month</span></p>
      <p class="mt-3 text-ink-muted">For {n.months} months · it costs you <b class="font-medium text-ink">{rs(n.cost)}</b> more than the price</p>
      <p class="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
        <span>Price {rs(n.price)}</span>
        {n.card && <span>GST on the interest {rs(n.gst)}</span>}
        <span>Fee {rs(n.fee)}</span></p>
      <p class="mt-4 text-ink text-pretty">Loan = price {rs(n.price)} − {rs(n.discount)} the seller takes off to pay the lender’s interest = {rs(n.loan)}. {n.card ? `On a credit card, GST of ${n.gstPct}% falls on each month’s interest.` : 'Not on a card: no GST on the interest.'} With the fee, it costs {pct(n.ratePct!, 2)} a year.</p>
      {n.rows && <><h3 class={`mt-8 ${H3}`}>Each month</h3>
        {(() => {
          // Whole rupees, the unit once in the head, and a ruled total (POL3): each column cast (engine/cast.ts), so the months add to it.
          const rows = n.rows!, i = castWithTotal(rows.map((x) => x.interest)), g = castWithTotal(rows.map((x) => x.gst)), pd = castWithTotal(rows.map((x) => x.paid));
          const td = 'py-1.5 text-right num';
          return <table data-testid="elig-nce-rows" class="mt-2 w-full text-sm"><caption class="pb-1 text-right text-xs text-ink-muted">{IN_RUPEES}</caption><thead><tr class="text-left text-ink-muted"><th class="py-1 font-normal">Month</th><th class="py-1 text-right font-normal">Interest</th><th class="py-1 text-right font-normal">GST</th><th class="py-1 text-right font-normal">Paid</th></tr></thead>
            <tbody>{rows.map((x, k) => <tr key={x.k} class="border-t border-line"><td class="py-1.5">{x.k}</td><td class={td}>{whole(i.parts[k])}</td><td class={td}>{whole(g.parts[k])}</td><td class={td}>{whole(pd.parts[k])}</td></tr>)}</tbody>
            <tfoot><tr data-testid="elig-nce-total" class="border-t-2 border-ink font-semibold text-ink"><th scope="row" class="py-1.5 text-left">Total</th><td class={td}>{whole(i.total)}</td><td class={td}>{whole(g.total)}</td><td class={td}>{whole(pd.total)}</td></tr></tfoot></table>;
        })()}</>}
    </div>;
  }

  const ready = !!(e?.check.ok && (main || (input.loan === 'nce' && e.noCost?.cost !== undefined)));
  const eligDocument = useMemo(() => (ready && e ? eligibilityDoc(input, e, input.today!) : undefined), [ready, e, input]);
  // The report with its cover (ELIG23 point 20): the cover's words are the loan's own, its drawing the one tapped. Kept
  // under the preview's own key, never the live tool's.
  const [cover, putCover] = useKeepValue<CoverState>(KEYS.cover, NO_COVER, isCover);
  // The drawing's trade: a building for a loan on property, a vehicle for a vehicle loan, else the plain one.
  const trade: Trade | undefined = input.loan === 'vehicle' ? 'auto' : input.loan === 'home' || input.loan === 'mortgage' || input.loan === 'property' ? 'building' : undefined;
  const coverMeta = { kicker: 'Loan eligibility', title: loanRule(input.loan ?? 'home').label, sub: many > 1 ? `${many} applicants` : undefined,
    facts: [['Rate', input.ratePct !== undefined ? `${input.ratePct}%` : ''], ['Tenure', input.years !== undefined ? `${input.years} yrs` : '']] as [string, string][] };
  const word = (t?: string) => t?.trim() || undefined;
  // What the drawn cover says: the reader's own words, and the loan as the engine has it.
  const says: CoverSays = { title: W.kind, name: word(cover.details.name), addr: word(cover.details.address), bank: word(cover.details.bank),
    by: word(cover.details.by) && `Prepared by ${word(cover.details.by)}`, loan: e && main ? `${rs(e.wanted ? e.wanted.amount : main.largest)} ${loan}` : undefined, trade };
  const withIt = (d: NonNullable<typeof eligDocument>) => withCover(d, cover, trade ?? 'general', coverMeta);
  const report = ready && main && e && eligDocument ? {
    doc: withIt(eligDocument), c: cover, put: putCover, view: page, onView: setPage, says,
    // The files are production's own, made from the checked run alone.
    downloads: <div class="tw"><Downloads pre="elig" cards doc={(t) => { const d = sure ? eligibilityDoc(settled, sure, t) : undefined; return d && withIt(d); }} name={(k) => `${loan.replace(/\s+/g, '-')}-eligibility.${k}`} /></div>,
  } : undefined;
  const answerPane = <>
    {/* One card with a hairline from 640 px, its 32 px inside; on a phone the answer is the page itself, every pixel of the column its own (EL-29). */}
    <section id="elig-answer" data-testid="elig-answer" class="tw scroll-mt-24 sm:rounded-panel sm:border sm:border-line sm:bg-field sm:p-8">
      <h2 id="elig-answer-head" tabIndex={-1} class="sr-only">The answer</h2>
      {/* RC-6: only the answer's one line is spoken as it changes, never the whole section on each keystroke. */}
      <p data-testid="elig-spoken" aria-live="polite" class="sr-only">{bar}</p>
      {answer}
    </section>
  </>;
  // The figure the case so far supports, for the rail: the engine's, marked while a box is left.
  const figure = !e?.check.ok ? undefined : input.loan === 'nce' ? (e.noCost ? { label: 'No-cost EMI', text: `${rs(e.noCost.emi)} a month`, prov } : undefined)
    : main ? { label: `Maximum ${loan}${prov ? ' so far' : ''}`, text: rs(main.largest), prov } : undefined;
  const eligKpis: SheetKpi[] = [
    { id: 'loan-type', label: 'Loan', value: input.loan ? loanRule(input.loan).label : undefined },
    { id: 'rate', label: 'Rate', value: input.ratePct !== undefined ? `${input.ratePct}%` : undefined },
    { id: 'years', label: 'Tenure', value: input.years !== undefined ? `${input.years} yrs` : undefined },
    { id: 'wanted', label: 'Wanted', value: input.wanted !== undefined ? rs(input.wanted) : undefined },
  ];
  // WS2: the rail ends with the eligibility's pages, the download's own.
  const eligPaper = ready && eligDocument ? { doc: eligDocument, what: 'the eligibility', head: "The eligibility's pages", tid: 'elig-sheet-pages' } : undefined;
  const eligVerdict: SheetVerdict | undefined = ready && e && main && inSheet ? (() => {
    const cap = e.cap, w = e.wanted, sets = e.limit === 'property' ? 'The property sets the limit' : 'Your income sets the limit';
    const first = main.tiers.length > 1 ? `First EMI ${rs(main.tiers[0].first)} a month` : `An EMI of ${rs(main.first)} a month`;
    return {
      ask: `Maximum ${loan}`, word: !w ? sets : w.fits ? 'The loan you want fits' : 'Less than you want',
      tone: !w || w.fits ? 'good' : 'bad',
      most: { label: `${first}, at ${input.ratePct}% over ${span(main.instalments)}`, value: rs(main.largest) },
      ...(w ? { asked: `You want ${rs(w.amount)}` } : {}),
      ...(w && !w.fits ? { stops: [
        `The ${rs(w.amount)} you want needs an EMI of ${rs(w.emi)}: ${rs(w.incomeNeeded)} a month of income counted, ${rs(w.more)} more than now`,
        ...(w.overCap ? ['It is over the property’s limit too'] : []),
      ] } : w ? { note: `At an EMI of ${rs(w.emi)}. ${sets}${cap ? (e.limit === 'property' ? ': your income alone would support more' : ': the property would allow more') : ''}.` } : {}),
      testid: 'elig-verdict',
    };
  })() : undefined;
  const eligLimits = eligVerdict && e && main ? [
    { key: 'income', label: 'Loan your income supports', n: e.limit === 'property' ? e.carries ?? main.largest : main.largest, main: e.limit !== 'property' },
    ...(e.cap ? [{ key: 'cap', label: `Limit from the property: ${e.cap.sets === 'rbi' ? `RBI’s ${e.cap.rbi!.pct}% of ${rs(e.cap.cost)}` : `${100 - e.cap.marginPct}% of ${rs(e.cap.cost)}`}`, n: e.cap.amount, main: e.limit === 'property' }] : []),
    ...(e.wanted ? [{ key: 'wanted', label: 'Loan required', n: e.wanted.amount }] : []),
  ].map((b) => ({ ...b, text: rs(b.n), testid: `elig-sheet-limit-${b.key}` })) : [];
  const eligFindings: SheetFindings | undefined = ready && e ? {
    ...(eligVerdict ? { verdict: eligVerdict, glance: <AmountBars short unit={LIMITS_UNIT} rows={eligLimits} /> } : {}),
    kpis: input.loan === 'nce' && e.noCost ? [
      { id: 'emi', label: 'EMI a month', value: rs(e.noCost.emi), tone: 'good' },
      { id: 'total-int', label: 'Effective cost', value: rs(e.noCost.cost) },
      { id: 'months', label: 'Months', value: String(input.noCost?.months ?? '') },
    ] : main ? [
      ...(eligVerdict ? [] : [{ id: 'largest', label: 'Maximum loan', value: rs(main.largest), tone: 'good' as const },
        { id: 'emi', label: main.tiers.length > 1 ? 'First EMI' : 'Monthly EMI', value: rs(main.first) }]),
      { id: 'counted', label: 'In-hand income', value: e.counted !== undefined ? rs(e.counted) : undefined },
      { id: 'room', label: 'Surplus for EMI', value: e.room !== undefined ? rs(e.room) : undefined },
    ] : [],
    // UXR1 B8: the paper is shown once, in the preview at the end (opening on its At a glance), never again in the rail.
  } : undefined;
  // The tuning (the design's "Make it fit" and "Set it yourself"), every figure the engine's: the ready ways are the
  // engine's own plans for the case as it stood when the tuning opened; each slider writes one answer of the case.
  const based = useMemo(() => { if (!tune) return undefined; try { const i = inputOf(tune.base.I), b = checkedEligibility(i); return { e: b, mend: eligMendOf(i, b) }; } catch { return undefined; } }, [tune?.base, pro, today]);
  const startTune = () => {
    if (!sure || !main) return;
    let months = 0;
    try { months = checkedEligibility({ ...settled, years: undefined, repay: undefined }).longest ?? 0; } catch { /* the loan's own longest stands */ }
    const emis = emisInAll((s.I.loans ?? []).map((l) => l.emi));
    setTune({ base: s, top: loanTop(s.I.wanted, main.largest), longest: yearsTop(months, loanRule(input.loan ?? 'home').maxYears),
      rate: input.ratePct ?? sure.rate?.pct, afford: s.I.afford, room: sure.room ?? 0, emis });
    setCarried(false);
  };
  const tuning: Tuning = (() => {
    const short = !tune && !carried && eligVerdict?.tone === 'bad', fits = !!main && (!e?.wanted || e.wanted.fits);
    const off: Tuning = { on: false, short, start: startTune, done: () => undefined, undo: () => undefined, fits, changed: false, title: '', ways: [], slides: [], word: eligVerdict?.word };
    if (!tune) return off;
    const B = tune.base, now = (fn: (I: In) => void) => { const I = structuredClone(s.I); fn(I); return I; };
    const slide = (id: string, label: string, value: number, min: number, max: number, step: number, text: string, write: (I: In, v: number) => void, fill?: number): Slide =>
      ({ id, label, value, min, max, step, text, fill, move: (v) => { stay(); setTune((t) => t && { ...t, way: undefined }); set({ I: now((I) => write(I, v)), skipped: [] }); } });
    const wanted = input.wanted ?? main?.largest ?? 0, years = input.years ?? tune.longest, r1 = input.ratePct ?? tune.rate, paid = emisInAll((input.loans ?? []).map((l) => l.emi));
    const slides: Slide[] = [
      slide('wanted', 'Loan in mind', wanted, SLIDE.loanStep, tune.top, SLIDE.loanStep, rs(wanted), (I, v) => { I.wanted = v; }, main?.largest ?? 0),
      ...(tune.longest > 1 ? [slide('years', 'Tenure', years, 1, tune.longest, 1, `${years} ${years === 1 ? 'year' : 'years'}`, (I, v) => { I.years = v; })] : []),
      ...(r1 !== undefined && tune.rate !== undefined ? [slide('rate', 'Rate of interest', r1, Math.max(0, tune.rate - SLIDE.rateReach), tune.rate + SLIDE.rateReach, SLIDE.rateStep, `${r1.toFixed(2)}% a year`, (I, v) => { I.ratePct = rateOf(v); })] : []),
      ...(tune.afford ? [slide('afford', 'EMI you can afford', input.afford ?? tune.afford, SLIDE.emiStep, affordTop(tune.afford, tune.room), SLIDE.emiStep, rs(input.afford ?? tune.afford), (I, v) => { I.afford = v; })] : []),
      // The EMIs paid now, all moved together, the split the engine’s (`spreadEmis`).
      ...(tune.emis > 0 ? [slide('emis', 'EMIs paid now', paid, 0, tune.emis, SLIDE.emiStep, rs(paid), (I, v) => {
        const parts = spreadEmis((B.I.loans ?? []).map((l) => l.emi), v);
        I.loans = (I.loans ?? []).map((l, k) => (parts[k] === undefined ? l : { ...l, emi: parts[k] }));
      })] : []),
    ];
    const planTitle = (p: EligPlan) => (p.id === 'way' && p.way ? MEND_E.title_.way(p.way) : MEND_E.title_[p.id as 'longer' | 'smaller']);
    const be = based?.e, bm = be?.main ? be.ways[be.main] : undefined, missed = !!be?.wanted && !be.wanted.fits;
    const pickPlan = (p: EligPlan) => { markPlan(p); stay(); const I = structuredClone(B.I); applyPlan(I, p); set({ I, skipped: [] }); setTune((t) => t && { ...t, way: p.id }); };
    const ways: Choice[] = missed ? [
      ...(based?.mend?.plans ?? []).map((p) => ({ id: p.id, title: planTitle(p), sub: [`${MEND_E.head.loan} ${rs(p.amount)}`, `${MEND_E.head.each} ${rs(p.first)}`, `${MEND_E.head.over} ${span(p.months)}`].join(' · '), on: tune.way === p.id, go: () => pickPlan(p) })),
      ...(B.I.applicants.length < 4 && input.loan !== 'pension' ? [{ id: 'more', title: 'Add applicant', sub: 'Applying with someone lets their income count too.', on: false, go: () => {
        const w = s.I.applicants.length + 1; edit((I) => { I.joint = true; while (I.applicants.length < w) I.applicants.push({ incomes: [], noRetire: true }); }); setTune(undefined); goTo(`p${w}`); } }] : []),
    ] : be?.wanted && bm && bm.largest > be.wanted.amount ? [{ id: 'most', title: `Borrow the most, ${rs(bm.largest)}`, sub: `${MEND_E.head.each} ${rs(bm.first)}`, on: tune.way === 'most',
      go: () => { stay(); const I = structuredClone(B.I); I.wanted = bm.largest; set({ I, skipped: [] }); setTune((t) => t && { ...t, way: 'most' }); } }] : [];
    return { ...off, on: true, short: false, title: missed ? 'Ways to make it fit' : 'Other options', ways, slides, changed: JSON.stringify(s.I) !== JSON.stringify(B.I), held: !!sure && !sure.check.ok,
      done: () => { setTune(undefined); setCarried(true); setPage('glance'); }, undo: () => { set(B); setTune((t) => t && { ...t, way: undefined }); } };
  })();
  // Away from the report the tuning closes: it belongs to the case as it stood there.
  useEffect(() => { if (cur.kind !== 'answer' && (tune || carried)) { setTune(undefined); setCarried(false); } }, [cur.kind]);

  const mode = <ModeSwitch ways={WAYS} at={pro ? 'pro' : 'simple'} onPick={(m) => setPro(m === 'pro')} />;
  return <PaperShell tier="a"><ExampleScope c={caseIn(CASES, x.id)} on={x.on}>
    {/* One walk in both ways (ELIG18, D-UX-428; ELIG20): steps of one topic each, the case so far in view, the answer the last step. */}
    <Walk p={{ steps, input, e, many, today: input.today!, def, put, edit, was, assumed }} stops={stops} cur={cur} untouched={untouched && !x.on} back={back} figure={figure} kind={W.kind}
      onGo={goTo} pop={pop} onPop={(id) => (id ? popTo(id) : setPop(undefined))}
      sheetTitle={input.loan ? loanRule(input.loan).label : undefined}
      sheetSub={many > 1 ? `${many} applicants` : undefined}
      sheetKpis={eligKpis}
      findings={eligFindings} paper={eligPaper}
      title={<h1 id="walk-title"><span data-testid="tool-search" class="search">{card('eligibility').search}</span>{' '}<span>{W.title}</span></h1>}
      top={<span class="tw" style={{ display: 'contents' }}><StartRow c={c} offExample={() => x.clear()} example={<>
        <ExampleLink lib={CASES} onLoad={x.load} row />
        <button type="button" data-testid="elig-falls-short" class="row-pill" aria-pressed={x.on && x.id === 'tiers'} onClick={() => x.load('tiers')}>Example over the limit</button></>} client={cf} /></span>}
      modes={<div class="tw">{mode}</div>}
      above={!x.on && (cf.client || cf.lost || held.on) && <div class="tw"><ClientBand f={cf} />{held.on && <Resume held={held} class="" />}</div>}
      answer={answerPane} report={report} tuning={tuning} />
  </ExampleScope></PaperShell>;
}
