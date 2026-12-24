/**
 * Financial projections for a cash-credit renewal (PROJ1, Rahul 27-11-2026). Three questions on the default path: whether
 * last year's books are audited (one year typed) or not yet (two), this year's sales expected (optional), and one growth
 * rate; the books themselves typed in a grid of the CMA's heads, or read from the statement (D-UX-44), or brought from the
 * CMA. Then this year's estimate and three projected years from one engine (engine/projections.ts), every ratio against
 * its benchmark in its worst year ahead, the limit by the turnover method for the first projected year, and where a
 * benchmark misses, each change that meets it alone, for the borrower to pick (D-POL-26). The statements a CA lays out sit
 * behind one visible link; the papers download as PDF, Word and Excel. Every figure is the engine's (rule 12).
 */
import { PartnersBoxes } from '../Partners';
import { DuesBoxes } from '../Dues';
import { duesYears } from '../dues-in';
import { CompanyRegime } from '../CompanyRegime';
import { MoreLine, ProSlot, countMore, keepPlace, moreOf, type More } from '../worked/Assumed';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { StartRow } from '../worked/StartRow';
import { useProWay } from '../worked/ProFields';
import { Resume } from '../worked/Resume';
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  AnswerBar, autofill, BUTTON, Choice, Counter, Folded, HINT, How, Ledger, LINK, LINK_BUTTON, Section, STATE, TextField, Tick,
  Verdict, afterDraw, answerRule, focusBox, goTo, keptDraft, keepDraft, reach, useHeld, useKept, useKeptMarks, useStart,
} from '../fields';
import { Downloads } from '../Downloads';
import { ExampleLink, ExampleScope, caseIn, exampleFile, markExample, useExample, type ExampleCase, type ExampleLibrary } from '../LoadExample';
import { isoDate } from '../download';
import { Stack, previewStackDoc } from '../worked/Stack';
import { boxSaid } from '../ids';
import { AmountBars } from '../worked/Example';
import { RatioYears } from '../worked/RatioYears';
import { figureOf, misread, SHARED } from '../words';
import { workWords } from '../verdict';
import { BORROWERS } from '../../../engine/tax';
import { HEADS, type HeadId } from '../../../engine/cma';
import { projYears, type PastId } from '../../../engine/projections';
import { LEVER_ORDER, type LeverId } from '../../../engine/projections-fix';
import { ProjTune } from './Tune';
import { carriedCaseOf, carriedOf, type CarriedCase } from './carry';
import { PROJ_LOCK_IDS, projPlansLeft, type ProjLockId } from '../../../engine/mend-proj';
import { Locks, MendHead } from '../worked/Mend';
import { Plans, type Plan } from '../worked/answer/parts';
import { emptyState as cmaBlank, startYearOf, type CmaState } from '../cma/model';
import { ReadStatement } from '../cma/Read';
import { Funding } from '../cma/Cma';
import { docNeeds, docStatus, fileName, projDoc } from './document';
import {
  amountOf, asksTermLoans, rulesFor, blankLevers, leverTyped, booksFromCma, booksTotals, cmaFrom, emptyState, exampleState, shortState, pastColumns, preview, statusText, tidyAmount,
  type ProjFacts, type ProjMendView, type ProjPlanView, type ProjPreview, type ProjState,
} from './model';
import { P } from './words';
import { ClientBand, useClientFor } from '../clients/ForClient';
import { booksOfProjections } from '../clients/books';
import { ruledOut } from './choices';
import { Total, type ReviewChapter, type ReviewLine } from '../worked/Review';
import { InlineBool, InlineChoice, InlineText } from '../worked/InlineEdit';
import { ModuleShell } from '../worked/ModuleShell';
import type { SheetFindings, SheetKpi, SheetRatioRow, SheetVerdict } from '../worked/LiveSheet';
import { head as wordHead } from '../worked/answer/Headline';
import { Empties, GO } from '../worked/go';
import { BookLedger } from '../cma/BookLedger';
import { BOOK_IDS, BOOK_STEPS, bookOf, isBook, type BookStop } from '../cma/heads';
import { F } from '../cma/front-words';
import { FILLED, STEP_HEAD, ToolTitle } from '../fields';
import { Stop as EngineStop } from '../worked/Stop';

type Update = (f: (s: ProjState) => ProjState) => void;
const GROUP = 'pt-2 font-heading text-base font-semibold text-ink';
/** A box Professional shows (MODE2): the page turns to Professional, then the box takes the focus once it is drawn. */
let toPro: (() => void) | undefined;
const WAYS = [['simple', 'Simple'], ['pro', 'Expert']] as const;
const toMore = (id: string) => (e: Event) => { e.preventDefault(); toPro?.();
  let n = 0;
  const look = () => { const el = document.getElementById(id); if (el) focusBox(el.querySelector<HTMLElement>('input:checked, input') ?? el); else if (++n < 30) requestAnimationFrame(look); };
  look(); };
const bad = (t: string) => !!t.trim() && amountOf(t) === undefined;
/** What to type, said under the box and on its line in the review (REVIEW3). */
const NAMED = { estSales: 'the sales expected this year', growth: 'the growth', tlRate: 'the term loan rate', wcRate: 'the cash-credit rate',
  tlEmi: 'the monthly instalment', intangibles: 'the intangible assets', existing: 'the existing limit', collateral: 'the collateral value' };
const FIX = { amount: (what: string) => misread.amount(what, '2,75,00,000 or 2.75 Cr'), pct: (what: string) => misread.percent(what, '10'),
  cells: (heads: string[]) => misread.amount(heads.join(', ').toLowerCase(), '2,75,00,000 or 2.75 Cr') };
const badPct = (t: string) => !!t.trim() && !/^\s*-?\d+(\.\d+)?\s*%?\s*$/.test(t);
const CHIP = 'inline-flex min-h-9 items-center rounded-full border border-dashed border-edge px-3.5 text-sm text-ink';

const PROJ_CASE: ExampleCase = { id: 'meera-steels', ...P.examples.works, hints: {} };
const LIB: ExampleLibrary = [PROJ_CASE as ExampleCase & { id: string }, { id: 'kaveri', ...P.examples.short, hints: {} }];

/** The walk's steps (FLOW3, the step demo's projections): the books' kind, who runs it, how the books come, the CMA's eight
 * book steps (none when the CMA's books came whole), the years ahead, Expert's two, and the answer. */
const FRONT = ['books', 'who', 'way'] as const;
const ALL: string[] = [...FRONT, ...BOOK_IDS, 'growth', 'proj-loans', 'proj-business', 'result'];
const PRO_STEPS = ['proj-loans', 'proj-business'] as const;
const NEXT = FILLED.replace('sm:min-h-0', '');
/** Any book figure typed, in any year asked. */
const typedAny = (s: ProjState) => pastColumns(s).some((c) => HEADS.some((h) => s.books[c.id][h.id].trim()));
/** How the books are given: as chosen, else typed once a figure is (a case kept, a client's books, the example). */
const wayOf = (s: ProjState): NonNullable<ProjState['way']> | '' => s.way ?? (typedAny(s) ? 'type' : '');
const labelOf = (h: HeadId) => HEADS.find((x) => x.id === h)!.label;
/** The books' boxes still blank or not understood, step by step, heads down and years across as the ledger has them. */
function bookLefts(s: ProjState): { step: BookStop; what: string; to: string }[] {
  if (!s.audited) return [];
  const cols = pastColumns(s);
  return BOOK_STEPS.flatMap((b) => b.heads.flatMap((h) => cols.filter((c) => !s.books[c.id][h].trim() || bad(s.books[c.id][h]))
    .map((c) => ({ step: b.id as BookStop, what: `${cols.length > 1 ? `${c.fy}: ` : ''}${labelOf(h)}`, to: `fld-proj-${c.id}-${h}` }))));
}
const nameOf = (id: string) => (id === 'result' ? P.result : isBook(id) ? F.shorts[id] : P.walk.shorts[id]);

export function ProjectionsPage() {
  const blank = () => emptyState(startYearOf(new Date()));
  const [own, setOwn] = useState<ProjState>(blank);
  // Kept answers wait on the Carry on card (MODE2); the page opens blank until the reader picks them up.
  const held = useHeld(), kept = held.value<ProjState>('projections');
  useKept('projections', own, setOwn, blank(), undefined, held);
  const [step, setStep] = useState<string>('books');
  // Row B1-6: the balance-sheet guide's growth and levers, put on the worked example as it loads (once, then dropped).
  const carried = useRef<CarriedCase>();
  const ex = useExample<ProjState, string>(own, setOwn, {
    make: (id) => {
      if (id === 'kaveri') return shortState();
      const x = exampleState(startYearOf(new Date())), c = carried.current;
      carried.current = undefined;
      return !c ? x : { ...x, growth: c.growth ?? x.growth, levers: { ...x.levers, ...(c.stockDays ? { stockDays: c.stockDays } : {}), ...(c.debtorDays ? { debtorDays: c.debtorDays } : {}), ...(c.capitalIn ? { capitalIn: c.capitalIn } : {}) } };
    },
    snap: () => step,
    restore: (st) => setStep(st),
    enter: () => setStep('result'),
    blank: (x) => JSON.stringify(x) === JSON.stringify(blank()),
    home: () => setStep('books'),
  });
  const s = ex.s, setS = ex.set;
  // The levers' values before a plan was used ("Changed at the check" on the rail), kept across a reload (MEND1d); a mark
  // goes with its lever, whichever way the lever is cleared (Undo, Undo all, Reset).
  const [marks, setMarks] = useKeptMarks<Partial<Record<LeverId, string>>>('projections', {}, held);
  useEffect(() => { const gone = (Object.keys(marks) as LeverId[]).filter((id) => !s.levers[id]?.trim());
    if (gone.length) setMarks((m) => Object.fromEntries(Object.entries(m).filter(([id]) => !gone.includes(id as LeverId)))); }, [s.levers, marks]);
  // One form, two views (MODE2, ledger UX-24): Simple walks the books and the years ahead; Professional adds the year, the
  // rates, the instalment and the business's extras, what the page took filled and tagged.
  const [pro, setPro] = useProWay('projections'), root = useRef<HTMLDivElement>(null);
  const toWay = (on: boolean) => keepPlace(root.current, () => setPro(on));
  const turn = () => toWay(!pro);
  toPro = () => setPro(true);
  const update: Update = (f) => setS(f);
  const p = useMemo(() => preview(s), [s]);
  const c = useStart('proj', own, setOwn, blank, undefined, { ex });
  // For a client (SUBS2): its name, who runs it and its last two years' books from the card; the books typed here go back on a tap.
  const cf = useClientFor<ProjState>('projections', own, setOwn, () => import('../clients/map-projections').then((m) => m.toProjections), blank, booksOfProjections, held);
  // The CMA typed in this tab: its latest audited years come over when the reader picks them at "How will you give the
  // books?", never by themselves (smooth-flow 1). Read after the page wakes, so the page served and the page woken draw
  // alike (GOTCHAS, hydration).
  const [cma, setCma] = useState<CmaState>();
  useEffect(() => setCma(keptDraft('cma', cmaBlank(0))), []);
  // Row 6a: the working-capital guide's figures (this year's sales and the three days, site/src/projections/carry.ts) go
  // in once, on a blank page with no draft kept on this device; a kept draft waits on its Carry on card (smooth-flow 1).
  useEffect(() => {
    // Row B1-6: the balance-sheet guide opens the worked example, with the reader's growth and levers on it.
    const k = carriedCaseOf(location.search);
    if (k) { carried.current = k; ex.load(k.example); return; }
    const c = carriedOf(location.search);
    if (!Object.keys(c).length || kept !== undefined || keptDraft('projections', blank()) !== undefined) return;
    setS((x) => ({ ...x, estSales: c.sales ?? x.estSales,
      levers: { ...x.levers, ...(c.stockDays ? { stockDays: c.stockDays } : {}), ...(c.debtorDays ? { debtorDays: c.debtorDays } : {}), ...(c.creditorDays ? { creditorDays: c.creditorDays } : {}) } }));
  }, []);
  const fromCma = cma ? booksFromCma(cma) : undefined;
  const way = wayOf(s);
  // The books typed here are kept aside while the CMA's are in, and come back when the reader picks another way; picking
  // the CMA again never pulls its books over fixes made since (review MUST, FLOW3).
  const ownBooks = useRef<ProjState['books']>();
  const pickWay = (w: NonNullable<ProjState['way']>) => update((x) => {
    if (w === wayOf(x)) return x;
    if (w === 'cma' && fromCma) {
      ownBooks.current = x.books;
      return { ...x, way: w, books: fromCma, audited: x.audited || (Object.values(fromCma.before).some((t) => t.trim()) ? 'no' : 'yes'), existingLimit: x.existingLimit || cma?.existingLimit || '' };
    }
    // Nothing typed before: the CMA's figures stay, to be changed as typed.
    const kept = ownBooks.current, back = x.way === 'cma' && kept && Object.values(kept).some((y) => Object.values(y).some((v) => v.trim())) ? kept : undefined;
    ownBooks.current = undefined;
    return back ? { ...x, way: w, books: back } : { ...x, way: w };
  });
  const fy = projYears(s.startYear), v = p.view, today = startYearOf(new Date()), tl = asksTermLoans(s);
  const mine = (t: string | undefined) => (t?.trim() ? 'yours' : 'assumed') as 'yours' | 'assumed';
  const opt = (on: boolean) => (on ? 'yours' : 'optional') as 'yours' | 'optional';
  const more = {
    books: moreOf([s.startYear !== today ? 'yours' : 'assumed']),
    loans: moreOf([tl ? mine(s.tlRate) : undefined, mine(s.wcRate), tl ? mine(s.tlEmi) : undefined]),
    business: moreOf([opt(Object.values(s.intangibles).some((t) => t?.trim())), s.borrower === 'firm' ? opt(Object.values(s.partners ?? {}).some((t) => String(t ?? '').trim())) : undefined,
      opt(Object.values(s.dues ?? {}).some((t) => String(t ?? '').trim())),
      opt(!!s.existingLimit.trim()), opt(s.quasi), opt(!!s.collateral.trim()), opt(s.limitCase === 'fresh')]),
  };
  // What each step still needs (FLOW3): the books' boxes one by one, else the engine's needs at the box that answers them.
  const books = bookLefts(s);
  const needLefts = p.needs.map((n) => ({ what: n, to: needGo(n, s, books[0]?.to).to })).filter((l) => !books.some((b) => b.to === l.to));
  const leftsOf = (id: string): { what: string; to: string }[] => [
    ...(id === 'way' && !way ? [{ what: P.walk.heads.way, to: 'fld-proj-way' }] : []),
    ...books.filter((b) => b.step === id), ...needLefts.filter((l) => headOf(l.to) === id)];
  // The walk: a book step once its books are to be typed or checked; the CMA's books skip all eight unless a box is left.
  const order = [...FRONT, ...BOOK_IDS.filter((b) => way !== 'cma' || leftsOf(b).length), 'growth', ...(pro ? PRO_STEPS : []), 'result'] as string[];
  // The rail: the walk, and in Simple a step of Expert's only while a box of it is still needed.
  const railIds = ALL.filter((id) => (id !== 'result' && order.includes(id)) || ((PRO_STEPS as readonly string[]).includes(id) && leftsOf(id).length));
  const ready = !!v && !p.blocked;
  const goStep = (id: string) => {
    setStep(id); setWarned(undefined);
    afterDraw(() => {
      const el = document.querySelector<HTMLElement>(`[data-step="${id}"]`);
      if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
      const h = el?.querySelector<HTMLElement>('h2, [tabindex="-1"]');
      h?.focus({ preventScroll: true });
    });
  };
  const box = (id: string) => () => {
    const to = headOf(id);
    setStep(to); setWarned(undefined);
    const now = document.getElementById(id);
    if (!now) setPro(true);
    afterDraw(() => goTo(id)(new Event('go')), now ? 1 : 2);
  };
  const setCell = (y: PastId, h: HeadId, t: string) => update((x) => ({ ...x, books: { ...x.books, [y]: { ...x.books[y], [h]: t } } }));
  const lineInline = (key: string): ((done: () => void) => ComponentChildren) | undefined => {
    if (key === 'year') return (done) => <InlineChoice label={P.year} value={String(s.startYear)} options={[today - 1, today, today + 1].map((y) => ({ value: String(y), label: projYears(y).est }))} onPick={(y) => update((x) => ({ ...x, startYear: Number(y) }))} done={done} />;
    if (key === 'audited') return (done) => <InlineChoice label={P.auditedQ} value={s.audited || undefined} options={P.audited.map((o) => ({ value: o.value, label: o.label }))} onPick={(audited) => update((x) => ({ ...x, audited: audited as ProjState['audited'] }))} done={done} />;
    if (key === 'borrower') return (done) => <InlineChoice label={P.borrower} value={s.borrower || undefined} options={BORROWERS.map((b) => ({ value: b.id, label: b.label }))} onPick={(borrower) => update((x) => ({ ...x, borrower: borrower as ProjState['borrower'] }))} done={done} />;
    if (key === 'way') return (done) => <InlineChoice label={P.walk.shorts.way} value={way || undefined} options={P.walk.ways.filter((w) => w.value !== 'cma' || fromCma || way === 'cma').map((w) => ({ value: w.value, label: w.label }))} onPick={(w) => pickWay(w as NonNullable<ProjState['way']>)} done={done} />;
    const cell = /^cell-(last|before)-(\w+)$/.exec(key);
    if (cell) { const pid = cell[1] as PastId, h = cell[2] as HeadId;
      return (done) => <InlineText label={labelOf(h)} unit="₹" inputMode="decimal" value={s.books[pid][h]} onCommit={(t) => setCell(pid, h, t)} done={done} />; }
    if (key.startsWith('books-')) {
      const pid = key.slice('books-'.length) as PastId;
      return (done) => <InlineText label={`${P.salesShort} (${pid})`} unit="₹" inputMode="decimal" value={s.books[pid].sales} onCommit={(t) => setCell(pid, 'sales', t)} done={done} />;
    }
    if (key === 'est') return (done) => <InlineText box="fld-proj-est" label={P.estShort} unit="₹" inputMode="decimal" value={s.estSales} onCommit={(estSales) => update((x) => ({ ...x, estSales }))} done={done} />;
    if (key === 'growth') return (done) => <InlineText box="fld-proj-growth" label={P.growthQ} unit="%" inputMode="decimal" value={s.growth} onCommit={(growth) => update((x) => ({ ...x, growth: growth.replace(/%/g, '').trim() }))} done={done} />;
    if (key === 'tlRate') return (done) => <InlineText box="fld-proj-tlRate" label={P.tlRate} unit="%" inputMode="decimal" value={s.tlRate} onCommit={(tlRate) => update((x) => ({ ...x, tlRate: tlRate.replace(/%/g, '').trim() }))} done={done} />;
    if (key === 'wcRate') return (done) => <InlineText box="fld-proj-wcRate" label={P.wcRate} unit="%" inputMode="decimal" value={s.wcRate} onCommit={(wcRate) => update((x) => ({ ...x, wcRate: wcRate.replace(/%/g, '').trim() }))} done={done} />;
    if (key === 'tlEmi') return (done) => <InlineText label={P.tlEmiShort} unit="₹" inputMode="decimal" value={s.tlEmi} onCommit={(tlEmi) => update((x) => ({ ...x, tlEmi }))} done={done} />;
    if (key.startsWith('intangibles-')) {
      const pid = key.slice('intangibles-'.length) as PastId;
      return (done) => <InlineText label={P.intangiblesShort(pid)} unit="₹" inputMode="decimal" value={s.intangibles[pid]} onCommit={(t) => update((x) => ({ ...x, intangibles: { ...x.intangibles, [pid]: t } }))} done={done} />;
    }
    if (key === 'existing') return (done) => <InlineText label={P.existingShort} unit="₹" inputMode="decimal" value={s.existingLimit} onCommit={(existingLimit) => update((x) => ({ ...x, existingLimit }))} done={done} />;
    if (key === 'quasi') return (done) => <InlineBool label={P.quasiShort} checked={s.quasi} onChange={(quasi) => update((x) => ({ ...x, quasi }))} done={done} />;
    if (key === 'collateral') return (done) => <InlineText label={P.collateralShort} unit="₹" inputMode="decimal" value={s.collateral} onCommit={(collateral) => update((x) => ({ ...x, collateral }))} done={done} />;
    if (key === 'fresh') return (done) => <InlineBool label={P.freshShort} checked={s.limitCase === 'fresh'} onChange={(on) => update((x) => ({ ...x, limitCase: on ? 'fresh' : '' }))} done={done} />;
    return undefined;
  };
  // REVIEW3 and FLOW3: the case beside the walk, a chapter a step with its answers as typed, each a tap to its own box, the
  // engine's sums under them, and the answer its last stop.
  const said = caseOf(s, box, today, marks, way);
  const chapters: ReviewChapter[] = [...railIds.map((id) => { const left = leftsOf(id).length, lines = said[id] ?? [];
    const sumData = sumsOf(id, s, v, toMore);
    return {
      id,
      name: nameOf(id),
      left,
      lines: lines.map((l) => { const inl = lineInline(l.key); return inl ? { ...l, inline: inl } : l; }),
      done: !left && lines.length > 0,
      ...(sumData.sums ? { sums: sumData.sums } : {}),
      ...(sumData.assumed ? { assumed: sumData.assumed.map((a) => { const inl = lineInline(a.id); return inl ? { ...a, inline: inl } : a; }) } : {}),
    };
  }),
    { id: 'result', name: P.result, left: 0, done: ready, lines: [], stop: true, key: ready ? v.limit.text : undefined,
      sums: ready && <>{v.limits.map((l) => <Total key={l.key} label={l.label} value={l.text} quiet={!l.main} testid={l.main ? 'proj-review-limit' : undefined} />)}
        <p class="review-note mt-2">{v.verdict}</p></> }];
  const steps = [...railIds, 'result'];
  const at = Math.max(0, steps.indexOf(step));

  const projKpis: SheetKpi[] = [
    { id: 'last', label: 'Last year’s sales', value: s.books.last.sales.trim() ? `₹${tidyAmount(s.books.last.sales)}` : undefined },
    { id: 'est', label: 'This year est.', value: s.estSales.trim() ? `₹${tidyAmount(s.estSales)}` : undefined },
    { id: 'growth', label: 'Growth', value: s.growth.trim() ? `${s.growth.replace(/%/g, '').trim()}%` : undefined },
    { id: 'limit', label: 'Existing limit', value: s.existingLimit.trim() ? `₹${tidyAmount(s.existingLimit)}` : undefined },
  ];
  // WS2: the rail ends with the projections' pages, the download's own.
  const projAtEnd = step === 'result' && ready && !!v;
  const projPaper = useMemo(() => (projAtEnd ? projDoc(s, p, isoDate(new Date())) : undefined), [projAtEnd, s, p]);
  // GLANCE2 (ledger UX-61.2): the verdict, the limit, what stops it and the ratios against their levels are written under
  // the line in At a glance; the centre keeps Make it work and the ways to fine-tune.
  const projVerdict: SheetVerdict | undefined = step === 'result' && ready && v ? (() => {
    const waiting = v.checks.filter((k) => k.verdict === 'wait').length, work = workWords(v.misses, waiting, v.cashRunsOut);
    const plan = v.limits.find((l) => l.key === 'proposed'), short = v.misses > 0 || v.gap.length > 0 || !!v.cashRunsOut;
    const gap = v.gap.length ? [`${P.gapTitle}: ${v.gap.map((g) => `${g.text} in ${g.fy}`).join('; ')}`] : [];
    return { ask: P.asked, word: wordHead(work), tone: work.startsWith('Does not') ? 'bad' : waiting || v.gap.length ? 'warn' : 'good',
      most: { label: P.limitLabel(v.limit.fy), value: v.limit.text }, ...(plan ? { asked: `${plan.label}: ${plan.text}` } : {}),
      ...(short ? { stops: [v.verdict, ...gap] } : { note: v.verdict }), ...(v.aboveNeed && !short ? { note: `${v.verdict} ${P.above(v.aboveNeed)}` } : {}),
      testid: 'proj-verdict' } as SheetVerdict;
  })() : undefined;
  const benchOf = (level: string) => level.startsWith('≥') ? `(${level.slice(1).trim()}+)` : level.startsWith('≤') ? `(${level.slice(1).trim()} max)` : `(${level})`;
  const projRatios: SheetRatioRow[] = projVerdict && v ? v.checks.map((k) => k.verdict === 'na'
    ? { id: k.id, label: k.label, value: '—', figure: '—', meta: k.na ?? P.notCounted, bench: benchOf(k.level) }
    : { id: k.id, label: k.label, value: `${k.worst} ${benchOf(k.level)}`, figure: k.worst, meta: k.fy ? `in ${k.fy}` : '', bench: benchOf(k.level), alert: k.verdict === 'misses' }) : [];
  const projFindings: SheetFindings | undefined = step === 'result' && ready && v ? {
    ...(projVerdict ? { verdict: projVerdict, ratios: projRatios, ratiosTitle: 'Key ratios' } : {}),
    kpis: [
      { id: 'est-sales', label: 'Growth ahead', value: v.growth.ahead },
      { id: 'fresh', label: 'Case type', value: s.limitCase === 'fresh' ? 'Fresh' : 'Renewal' },
    ],
    // UXR1 B8: the paper is shown once, in the preview at the end (opening on its At a glance), never again in the rail.
  } : undefined;

  // Back and Continue (FLOW3; walk-and-space, repeat 2): the step's empty boxes named first, one tap to each; a second press
  // carries on. Back keeps every answer. From a step off the walk (a Professional step opened from the rail), the nearest.
  const pos = ALL.indexOf(step);
  const nextId = order.find((id) => ALL.indexOf(id) > pos), prevId = [...order].reverse().find((id) => ALL.indexOf(id) < pos);
  const [push, setPush] = useState(0), [warned, setWarned] = useState<string>();
  const pageEmpty = () => leftsOf(step).filter((l) => !!root.current?.querySelector(`[data-step="${step}"] #${CSS.escape(l.to)}`)).map((l) => ({ label: l.what, to: l.to }));
  const empties = warned === step ? pageEmpty() : [];
  useEffect(() => {
    if (!push || step === 'result') return;
    const wrong = !!root.current?.querySelector(`[data-step="${step}"] [aria-invalid="true"]`);
    if ((pageEmpty().length || wrong) && warned !== step) { setWarned(step); return; }
    if (nextId) goStep(nextId);
  }, [push]);

  const ways = P.walk.ways.filter((w) => w.value !== 'cma' || fromCma || way === 'cma');
  const cols = pastColumns(s);
  const why = (id: string) => (isBook(id) ? P.walk.bookWhy(s.audited !== 'no', BOOK_STEPS.find((b) => b.id === id)!.part, way === 'read')
    : id === 'who' ? P.borrowerHint : P.walk.why[id]);
  const section = (id: string, body: ComponentChildren, m?: More) => <section key={id} data-step={id} hidden={step !== id} aria-labelledby={`step-${id}-h`} class="@container max-w-3xl">
    <h2 id={`step-${id}-h`} tabIndex={-1} class={STEP_HEAD}>{isBook(id) ? F.heads[id] : P.walk.heads[id]}</h2>
    {why(id) && <p class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{why(id)}</p>}
    {m && <MoreLine pre={`head-${id}`} more={m} pro={pro} onTurn={turn} />}
    {body}
  </section>;

  return <ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}><div ref={root} data-mode={pro ? 'pro' : 'simple'} data-step-now={step}>
    <ModuleShell
      wide={step === 'result'}
      steps={steps.map((id, idx) => ({ id, name: nameOf(id), done: !!chapters[idx]?.done }))}
      at={at}
      onGo={(i) => { const id = steps[i]; if (id) goStep(id); }}
      barLabel="Steps of the projections"
      barTid={(id) => `proj-bar-${id}`}
      sheet={{
        chapters,
        title: s.doc.name,
        untitled: P.untitled,
        titleInline: (done) => <InlineText label={P.name} value={s.doc.name} onCommit={(name) => update((x) => ({ ...x, doc: { ...x.doc, name } }))} done={done} />,
        subtitle: `${fy.est} to ${fy.p3}${s.borrower ? ` · ${BORROWERS.find((b) => b.id === s.borrower)?.label ?? s.borrower}` : ''}`,
        label: P.rail,
        tid: (id) => `proj-head-${id}`,
        counted: true,
        left: p.needs.length,
        leftTid: 'proj-left',
        sheet: P.sheet,
        endWord: P.end,
        all: step === 'result',
        kpis: projKpis,
        findings: projFindings,
        paper: projPaper && { doc: projPaper, what: 'the projections', head: 'Pages of the projections', tid: 'proj-sheet-pages' },
      }}
      head={<>
      <ToolTitle tool="projections" />
      <ModeRow actions={<StartRow c={c} example={<ExampleLink lib={LIB} onLoad={ex.load} row />} client={cf} offExample={() => ex.clear()} />}><ModeSwitch ways={WAYS} at={pro ? 'pro' : 'simple'} extraCount={step === 'books' ? countMore(more.books) : step === 'proj-loans' ? countMore(more.loans) : step === 'proj-business' ? countMore(more.business) : 0} onPick={(m) => toWay(m === 'pro')} /></ModeRow>
      <Resume held={held} lines={kept && [kept.doc?.name, kept.estSales.trim() ? `${P.estSales(projYears(kept.startYear).est)}: ₹${kept.estSales}` : undefined]} />
      <ClientBand f={cf} />
      </>}
    >
      <div class="mt-6">
      {section('books', <>
        {pro && <div class="mt-4"><ProSlot id="fld-proj-year" mine={s.startYear !== today} reason={P.yearToday} onBack={() => update((x) => ({ ...x, startYear: today }))}>
          <Choice name="fld-proj-year" legend={P.year} value={String(s.startYear)} onChange={(y) => update((x) => ({ ...x, startYear: Number(y) }))}
            options={[today - 1, today, today + 1].map((y) => ({ value: String(y), label: projYears(y).est, hint: y === today ? P.yearToday : P.yearOther(projYears(y).last) }))} />
        </ProSlot></div>}
        <Choice name="fld-proj-audited" legend={P.auditedQ} quiet={!pro} options={P.audited.map((o) => ({ ...o }))} value={s.audited || undefined} columns
          onChange={(audited) => update((x) => ({ ...x, audited }))} />
      </>, more.books)}
      {section('who', <Choice name="fld-proj-borrower" legend={P.borrower} quiet options={BORROWERS.map((b) => ({ value: b.id, label: b.label }))} value={s.borrower || undefined} columns
        onChange={(borrower) => update((x) => ({ ...x, borrower }))} />)}
      {section('way', <>
        <Choice name="fld-proj-way" legend={P.walk.heads.way} quiet options={ways.map((w) => ({ value: w.value, label: w.label, hint: w.hint }))} value={way || undefined}
          onChange={(w) => pickWay(w as NonNullable<ProjState['way']>)} />
        {way === 'cma' && <p role="status" data-testid="proj-from-cma-done" class={`${HINT} mt-3`}>{P.fromCmaDone}</p>}
        {/* Read, as on the CMA's statement step (Read.tsx): the figures land in the book steps after it, each to be checked. */}
        {way === 'read' && <div class="mt-6"><ReadStatement s={cmaFrom(s)} title={P.readTitle} asks update={(f) => update((x) => { const b = booksFromCma(f(cmaFrom(x)));
          // FLOW1: a year before that is not asked keeps what was typed there, so answering back brings it back.
          return b ? { ...x, books: ruledOut(x).has('before') ? { ...b, before: x.books.before } : b } : x; })} /></div>}
      </>)}
      {BOOK_STEPS.map((b) => section(b.id, <BookLedger step={b.id} years={cols.map((c) => ({ id: c.id, fy: c.fy }))} pre="fld-proj" tid="proj" latest="last"
        value={(y, h) => s.books[y as PastId][h]} onCell={(y, h, t) => setCell(y as PastId, h, t)} totals={(y) => booksTotals(s, y as PastId)}
        wrong={(y, h) => (bad(s.books[y as PastId][h]) ? 'unread' : undefined)} />))}
      {section('growth', <div class="mt-4 grid max-w-xl gap-4 sm:grid-cols-2">
        <TextField id="fld-proj-est" label={P.estSales(fy.est)} hint={P.estHint} unit="₹" inputMode="decimal" value={s.estSales} tidy={tidyAmount}
          invalid={bad(s.estSales)} said={bad(s.estSales) ? FIX.amount(NAMED.estSales) : undefined} onCommit={(estSales) => update((x) => ({ ...x, estSales }))} />
        <TextField id="fld-proj-growth" label={P.growthQ} hint={P.growthHint} unit="%" inputMode="decimal" value={s.growth}
          invalid={badPct(s.growth)} said={badPct(s.growth) ? FIX.pct(NAMED.growth) : undefined} onCommit={(growth) => update((x) => ({ ...x, growth: growth.replace(/%/g, '').trim() }))} />
      </div>)}
      {section('proj-loans', <>
        {/* The term loans' rate and instalment only once the books show a loan owed (Rahul, 28-11-2026: a choice rules out
            what does not apply; model.ts `asksTermLoans`). Blank, each is read from the books. */}
        {pro && <div class="mt-4 max-w-xl space-y-6">
          {tl && <ProSlot id="fld-proj-tlRate" mine={!!s.tlRate.trim()} reason={v?.rates.tl} onBack={() => update((x) => ({ ...x, tlRate: '' }))}>
            <TextField id="fld-proj-tlRate" label={P.tlRate} hint={P.rateHint} unit="%" inputMode="decimal" value={s.tlRate}
              invalid={badPct(s.tlRate)} said={badPct(s.tlRate) ? FIX.pct(NAMED.tlRate) : undefined} onCommit={(tlRate) => update((x) => ({ ...x, tlRate: tlRate.replace(/%/g, '').trim() }))} />
          </ProSlot>}
          <ProSlot id="fld-proj-wcRate" mine={!!s.wcRate.trim()} reason={v?.rates.wc} onBack={() => update((x) => ({ ...x, wcRate: '' }))}>
            <TextField id="fld-proj-wcRate" label={P.wcRate} hint={P.rateHint} unit="%" inputMode="decimal" value={s.wcRate}
              invalid={badPct(s.wcRate)} said={badPct(s.wcRate) ? FIX.pct(NAMED.wcRate) : undefined} onCommit={(wcRate) => update((x) => ({ ...x, wcRate: wcRate.replace(/%/g, '').trim() }))} />
          </ProSlot>
          {tl && <ProSlot id="fld-proj-tlEmi" mine={!!s.tlEmi.trim()} reason={v?.loans} onBack={() => update((x) => ({ ...x, tlEmi: '' }))}>
            <TextField id="fld-proj-tlEmi" label={P.tlEmi} hint={P.tlEmiHint} unit="₹" inputMode="decimal" value={s.tlEmi} tidy={tidyAmount}
            invalid={bad(s.tlEmi)} said={bad(s.tlEmi) ? FIX.amount(NAMED.tlEmi) : undefined} onCommit={(tlEmi) => update((x) => ({ ...x, tlEmi }))} />
          </ProSlot>}
        </div>}
      </>, more.loans)}
      {section('proj-business', <>
        {pro && <div class="mt-4 space-y-5">
          <div class="grid max-w-xl gap-4 sm:grid-cols-2">{cols.map((c) =>
            <TextField key={c.id} id={`fld-proj-intangibles-${c.id}`} label={P.intangibles(c.name)} hint={P.intangiblesHint} unit="₹" inputMode="decimal" value={s.intangibles[c.id]} tidy={tidyAmount}
              invalid={bad(s.intangibles[c.id])} said={bad(s.intangibles[c.id]) ? FIX.amount(NAMED.intangibles) : undefined} onCommit={(t) => update((x) => ({ ...x, intangibles: { ...x.intangibles, [c.id]: t } }))} />)}</div>
          {/* T13 (LAW1b): a firm’s partners, only once the business is said to be a firm. */}
          {/* DSCR8f: a company's regular rate; the concessional one is taken and said otherwise. */}
          <CompanyRegime id="fld-proj-regime" class="max-w-xl" company={s.borrower === 'company'} value={s.companyRegime} onChange={(companyRegime) => update((x) => ({ ...x, companyRegime }))} />
          {s.borrower === 'firm' && <PartnersBoxes id="fld-proj-partners" class="max-w-xl" value={s.partners} onChange={(f) => update((x) => ({ ...x, partners: f(x.partners ?? {}) }))} />}
          {/* T6 (LAW1c): dues unpaid at the return's date, for every borrower: last year's paid in the years ahead. */}
          <DuesBoxes id="fld-proj-dues" class="max-w-xl" years={duesYears([fy.est, fy.p1, fy.p2, fy.p3])} value={s.dues} onChange={(f) => update((x) => ({ ...x, dues: f(x.dues ?? {}) }))} />
          <div class="max-w-sm"><TextField id="fld-proj-existing" label={P.existing} unit="₹" inputMode="decimal" value={s.existingLimit} tidy={tidyAmount}
            invalid={bad(s.existingLimit)} said={bad(s.existingLimit) ? FIX.amount(NAMED.existing) : undefined} onCommit={(existingLimit) => update((x) => ({ ...x, existingLimit }))} /></div>
          <label class="flex items-start gap-2 text-ink">
            <input id="fld-proj-quasi" type="checkbox" class="mt-1" checked={s.quasi} onChange={(e) => { const quasi = (e.currentTarget as HTMLInputElement).checked; update((x) => ({ ...x, quasi })); }} />
            <span>{P.quasi}<span class="block text-sm text-ink-muted">{P.quasiHint}</span></span>
          </label>
          <div class="max-w-sm"><TextField id="fld-proj-collateral" label={P.collateral} unit="₹" inputMode="decimal" value={s.collateral} tidy={tidyAmount}
            invalid={bad(s.collateral)} said={bad(s.collateral) ? FIX.amount(NAMED.collateral) : undefined} onCommit={(collateral) => update((x) => ({ ...x, collateral }))} /></div>
          <label class="flex items-start gap-2 text-ink">
            <input id="fld-proj-fresh" type="checkbox" class="mt-1" checked={s.limitCase === 'fresh'} onChange={(e) => { const on = (e.currentTarget as HTMLInputElement).checked; update((x) => ({ ...x, limitCase: on ? 'fresh' : '' })); }} />
            <span>{P.fresh}<span class="block text-sm text-ink-muted">{P.freshHint}</span></span>
          </label>
        </div>}
      </>, more.business)}
      {step !== 'result' && <div class="no-print mt-10 max-w-[40rem]">
        <Empties list={empties} onGo={(to) => box(to)()} testid="proj-empty" />
        <div class="flex flex-wrap items-center gap-2">
          {nextId === 'result' ? <button type="button" data-testid="proj-next" class={NEXT} onClick={() => goStep('result')}>{P.walk.see}</button>
            : nextId && <button type="button" data-testid="proj-next" class={NEXT} onClick={() => setPush((n) => n + 1)}>{warned === step ? GO.anyway : GO.next}</button>}
          {prevId && <button type="button" data-testid="proj-back" class={BUTTON} onClick={() => goStep(prevId)}>{GO.back}</button>}
        </div>
      </div>}
    </div>
    <div data-step="result" hidden={step !== 'result'}>
    <Result s={s} p={p} update={update} mark={(id, was) => setMarks((m) => ({ ...m, [id]: was }))} first={books[0]?.to} inSheet={!!projVerdict} />
    <div class="min-w-0 max-w-[56rem]">
      {v && <>
        <RatioYears rows={v.ratios} id="proj-ratio-years" testid="proj-ratio-years" title={P.ratiosTitle} lede={P.ratiosLede} />
        <Funding years={v.funding} pct={v.marginPct} />
      </>}
      <How><p>{SHARED.twice}</p><Ledger inside id="assumed" testid="proj-assumed" rows={rulesFor(s, p.p).map((r) => ({ id: r.id, what: r.what, why: r.shown, reason: r.reason,
        ...(r.id === 'year' ? { shown: `${fy.est}, ${s.startYear === today ? 'from today’s date' : 'as you chose'}`, to: 'fld-proj-year', go: toMore('fld-proj-year') } : { shown: r.brief }) }))} /></How>
      <Download s={s} p={p} update={update} />
      {v && <section data-testid="proj-to-cma" class="mt-10 rounded-card border border-line p-6">
        <h2 class="text-sub font-semibold text-ink">{P.toCma}</h2>
        <p class="mt-1 text-base text-ink-muted text-pretty">{P.toCmaLine}</p>
        <a href="/cma/" data-testid="proj-make-cma" class={`${LINK} mt-2`} onClick={() => { keepDraft('cma', cmaFrom(s, p.p), cmaBlank(0)); keepDraft('cma-way', 'type'); }}>{P.toCma}</a>
      </section>}
    </div>
    {prevId && <div class="no-print mt-10 flex flex-wrap items-center gap-2">
      <button type="button" data-testid="proj-back" class={BUTTON} onClick={() => goStep(prevId)}>{GO.back}</button>
    </div>}
    </div>
    <AnswerBar desk to="result" testid="proj-answer-bar" text={v ? `${P.limitLabel(v.limit.fy)}: ${v.limit.text}. ${v.verdict}` : statusText(p)} />
    </ModuleShell>
  </div></ExampleScope>;
}

/** The step a box sits under, by its id (`needGo`'s `to`): a book's box under its book step. */
const headOf = (id: string): string => {
  const cell = /^fld-proj-(?:last|before)-(\w+)$/.exec(id);
  if (cell && HEADS.some((h) => h.id === cell[1])) return bookOf(cell[1] as HeadId);
  return /^fld-proj-borrower/.test(id) ? 'who' : /^fld-proj-way/.test(id) ? 'way' : /^fld-proj-(growth|est)$/.test(id) ? 'growth'
    : /^fld-proj-(tlRate|wcRate|tlEmi)$/.test(id) ? 'proj-loans' : /^fld-proj-(partners|dues|intangibles|existing|quasi|collateral|fresh)/.test(id) ? 'proj-business' : 'books';
};
/** Every answer given, read back as typed under its step (RAIL1); `box(id)` is the way to its box. */
function caseOf(s: ProjState, box: (id: string) => () => void, today: number, marks: Partial<Record<LeverId, string>>, way: string): Record<string, ReviewLine[]> {
  const e = (key: string, label: string, text: string | false | undefined, id = `fld-proj-${key}`, limit?: string): ReviewLine[] => (text ? [{ key, label, text, go: box(id), ...(limit ? { limit } : {}) }] : []);
  // A figure typed wrong and kept in its box (REVIEW3): flagged on its line with the fix its box says.
  const amt = (t: string | undefined, what: string) => (bad(t ?? '') ? FIX.amount(what) : undefined), pct = (t: string, what: string) => (badPct(t) ? FIX.pct(what) : undefined);
  // A figure the engine cannot read is read back as typed, never dressed as rupees or a rate (REVIEW3).
  const rs = (t: string | undefined) => !!t?.trim() && (bad(t) ? t.trim() : `₹${t.trim()}`), pc = (t: string) => !!t.trim() && (badPct(t) ? t.trim() : `${t.trim()}%`);
  const years = pastColumns(s), two = years.length > 1;
  // A book step reads back last year's figures, head by head; the year before, when asked, in one line under the sales.
  const book = Object.fromEntries(BOOK_STEPS.map((b) => [b.id, [
    ...b.heads.flatMap((h) => e(`cell-last-${h}`, two ? `${labelOf(h)}, ${years.find((c) => c.id === 'last')!.fy}` : labelOf(h), rs(s.books.last[h]), `fld-proj-last-${h}`, amt(s.books.last[h], figureOf(labelOf(h))))),
    ...(b.id === 'b-in' && two ? (() => { const row = s.books.before, n = HEADS.filter((h) => row[h.id].trim()).length, c = years.find((x) => x.id === 'before')!;
      const wrong = HEADS.filter((h) => bad(row[h.id]));
      return e('books-before', c.fy, !!n && (row.sales.trim() ? `${P.salesShort} ${rs(row.sales)}` : P.typedN(n)), `fld-proj-before-${wrong[0]?.id ?? 'sales'}`,
        wrong.length ? FIX.cells(wrong.map((h) => h.label)) : undefined); })() : []),
  ]]));
  return {
    books: [...e('year', P.year, s.startYear !== today && projYears(s.startYear).est),
      ...e('audited', P.booksShort, !!s.audited && P.audited.find((o) => o.value === s.audited)?.label)],
    who: e('borrower', P.borrowerShort, !!s.borrower && BORROWERS.find((b) => b.id === s.borrower)?.label),
    way: e('way', P.walk.shorts.way, !!way && P.walk.ways.find((w) => w.value === way)?.label),
    ...book,
    growth: [...e('est', P.estShort, rs(s.estSales), undefined, amt(s.estSales, NAMED.estSales)), ...e('growth', P.growthQ, pc(s.growth), undefined, pct(s.growth, NAMED.growth))],
    'proj-loans': [...e('tlRate', P.tlRate, pc(s.tlRate), undefined, pct(s.tlRate, NAMED.tlRate)), ...e('wcRate', P.wcRate, pc(s.wcRate), undefined, pct(s.wcRate, NAMED.wcRate)),
      ...e('tlEmi', P.tlEmiShort, rs(s.tlEmi), undefined, amt(s.tlEmi, NAMED.tlEmi))],
    'proj-business': [...years.flatMap((c) => e(`intangibles-${c.id}`, P.intangiblesShort(c.fy), rs(s.intangibles[c.id]), undefined, amt(s.intangibles[c.id], NAMED.intangibles))),
      ...e('existing', P.existingShort, rs(s.existingLimit), undefined, amt(s.existingLimit, NAMED.existing)), ...e('quasi', P.quasiShort, s.quasi && P.yes),
      ...e('collateral', P.collateralShort, rs(s.collateral), undefined, amt(s.collateral, NAMED.collateral)), ...e('fresh', P.freshShort, s.limitCase === 'fresh' && P.yes),
      // The plans used at the check, each marked with what it was (MEND1d), a tap to the changes in use.
      ...LEVER_ORDER.filter((id) => s.levers[id].trim()).map((id) => ({ key: `lever-${id}`, label: P.mend.rail[id], text: leverTyped(id, s.levers[id].trim()), go: box('proj-used'),
        ...(marks[id] !== undefined ? { was: marks[id] } : {}) }))],
  };
}

/** A chapter's sums and assumptions, the engine's figures as the view says them (rule 12): each year's net profit under the
 * profit and loss account's last step, what the business owns and whether the two sides agree under the balance sheet's,
 * this year's growth from the estimate, and the rates and repayment the page took where none was typed. */
function sumsOf(id: string, s: ProjState, v: ProjPreview['view'], more: (id: string) => (e: Event) => void): Pick<ReviewChapter, 'sums' | 'assumed'> {
  if (id === 'b-int' || id === 'b-current') {
    const k = id === 'b-int' ? 'netProfit' : 'assets', label = id === 'b-int' ? P.netProfit : P.assets;
    const rows = pastColumns(s).map((c) => ({ c, x: booksTotals(s, c.id) })).filter(({ x }) => x[k] !== undefined);
    return rows.length ? { sums: <>{rows.map(({ c, x }) => <Total key={c.id} quiet label={`${label}, ${c.fy}`} value={`${Number(x[k]) < 0 ? '−' : ''}₹${tidyAmount(String(Math.abs(Number(x[k]))))}`}
      note={k === 'assets' && x.differs ? P.differsShort(`₹${tidyAmount(String(Math.abs(x.differs)))}`) : undefined} />)}</> } : {};
  }
  if (!v) return {};
  if (id === 'growth') return s.estSales.trim() && !bad(s.estSales) ? { sums: <Total quiet label={P.growthThis} value={v.growth.est} /> } : {};
  if (id === 'proj-loans') return { assumed: [
    ...(asksTermLoans(s) && !s.tlRate.trim() ? [{ id: 'tlRate', what: P.tlRate, shown: v.rates.tl, go: more('fld-proj-tlRate') }] : []),
    ...(!s.wcRate.trim() ? [{ id: 'wcRate', what: P.wcRate, shown: v.rates.wc, go: more('fld-proj-wcRate') }] : []),
    ...(asksTermLoans(s) && !s.tlEmi.trim() ? [{ id: 'tlEmi', what: P.tlEmiShort, shown: v.repaid, go: more('fld-proj-tlEmi') }] : []),
  ] };
  return {};
}

/** Where the first thing still needed is answered: the books' choice, who runs the business, the growth, a box under More
 * options, or the books themselves (`first`, the first box of them left; else how they are given). */
function needGo(n: string, s: ProjState, first?: string): { to: string; onClick?: (e: Event) => void } {
  if (n.startsWith('Whether')) return { to: 'fld-proj-audited' };
  if (n.startsWith('Type of borrower')) return { to: 'fld-proj-borrower' };
  // A figure typed and kept that the engine cannot read goes to its own box, never to the books (REVIEW3).
  if (/growth rate/.test(n)) return { to: 'fld-proj-growth' };
  if (n.startsWith('This year’s')) return { to: 'fld-proj-est' };
  if (n.startsWith('How the term loans')) return { to: 'fld-proj-last-tlDue12' };
  if (n.startsWith('Last year’s sales')) return { to: 'fld-proj-last-sales' };
  const more = n.startsWith('Interest rate on term loans') ? 'fld-proj-tlRate' : n.startsWith('The cash-credit rate') ? 'fld-proj-wcRate'
    : n.startsWith('The dues unpaid') ? 'fld-proj-dues-amount' : n.startsWith('The year the unpaid dues are for') ? 'fld-proj-dues-owed' : n.startsWith('The year the unpaid dues are paid') ? 'fld-proj-dues-paid'
    : n.startsWith('The partners’') ? 'fld-proj-partners-pay' : n.startsWith('The interest to partners') ? 'fld-proj-partners-interest' : n.startsWith('The rate of interest to partners') ? 'fld-proj-partners-rate'
    : /instalment/.test(n) ? 'fld-proj-tlEmi' : n.startsWith('The intangible') ? 'fld-proj-intangibles-last' : n.startsWith('Existing working-capital limit') ? 'fld-proj-existing'
    : n.startsWith('The collateral') ? 'fld-proj-collateral' : /^The (current financial )?year/.test(n) ? 'fld-proj-year' : undefined;
  return more ? { to: more, onClick: toMore(more) } : { to: first ?? (s.way || s.audited ? 'fld-proj-last-sales' : 'fld-proj-way') };
}

/** The check that makes it work (MEND1d; the DSCR's, the report's and the eligibility's carried): the count, the cause
 * drawn when it is a year's DSCR, the cause in a line, the locks and the plans least change first, each the whole projection
 * run again (engine/mend-proj.ts); the levers not enough alone said after. The locks hold for this view. */
function ProjCheck({ m, cannot, onUse }: { m: ProjMendView; cannot: string[]; onUse: (o: ProjPlanView) => void }) {
  const [locks, setLocks] = useState<ProjLockId[]>([]);
  const left = projPlansLeft(m.plans, locks), cell = (text: string, changed: boolean) => ({ text, changed });
  const rows: Plan[] = left.map((o) => ({ id: o.id, title: o.title, loan: cell(o.now, false), own: cell(o.becomes, true), over: cell(o.limit, o.limitMoves),
    each: cell(o.lowest ?? '–', o.lowest !== undefined), extra: '', ...(o.bars ? { bars: o.bars, level: m.head.level } : {}) }));
  return <>
    <MendHead v={m.head} id="proj" part="" />
    {m.plans.length > 0 && <Locks id="proj" words={P.mend.locks} on={locks} set={(l) => setLocks(PROJ_LOCK_IDS.filter((x) => l.includes(x)))} />}
    {rows.length > 0 && <p class="mt-4 text-sm text-ink-muted">{P.mend.plans(rows.length, m.what)}</p>}
    <Plans plans={rows} use={P.use} head={P.mend.table} onUse={(id) => { const o = left.find((x) => x.id === id); if (o) onUse(o); }} />
    {m.plans.length > 0 && !rows.length && <p data-testid="proj-mend-none" class="mt-4 text-sm text-ink">{P.mend.none}</p>}
    {cannot.length > 0 && <p data-testid="proj-cannot" class={`${HINT} mt-3`}>{P.cannot(cannot.join(', ').toLowerCase())}</p>}
  </>;
}

/** The answer: the verdict, what is still needed, the limit against the borrowing and today's, and "Make it work". */
function Result({ s, p, update, mark, first, inSheet = false }: { s: ProjState; p: ProjPreview; update: Update; mark: (id: LeverId, was: string) => void; first?: string;
  /** GLANCE2: the verdict, the limit and the ratios are in At a glance under the line; the centre keeps the fixes. */
  inSheet?: boolean }) {
  const v = p.view;
  const setLever = (id: LeverId, value: string) => update((x) => ({ ...x, levers: { ...x.levers, [id]: value } }));
  const ready = !!v && !p.blocked;
  // Under the questions (REVIEW3), the data review beside it holding the case.
  return <div class="min-w-0 lg:col-start-1 lg:row-start-3"><section id="result" aria-labelledby="result-h" class="mt-16 scroll-mt-24">
    <h2 id="result-h" tabIndex={-1} class="sr-only">{P.result}</h2>
    {(!inSheet || p.needs.length > 0) && <div class="paper shadow-paper rounded-card p-4 sm:p-6">
      {ready && v && !inSheet && <Verdict q={P.asked} id={v.misses || v.gap.length ? 'proj-misses' : 'proj-verdict'} work={workWords(v.misses, v.checks.filter((k) => k.verdict === 'wait').length, v.cashRunsOut)}
        rule={answerRule(!p.needs.length)} text={v.verdict} second />}
      {/* FIND3 (D-UX-358): figures that leave something out show with it, still needed, under the verdict. */}
      {!p.blocked && (!ready || p.needs.length > 0) && <Counter id="proj-status" result={p.blocked ? 'blocked' : p.needs.length ? 'provisional' : 'ready'} text={p.needs.length ? 'Still needed' : statusText(p)} rule answer
        go={p.needs.length ? { ...needGo(p.needs[0], s, first), what: p.needs[0] } : undefined}>
        {p.needs.length > 0 && <ul data-testid="proj-needs" aria-label="Still needed" class="mt-2 flex flex-wrap gap-2">
          {p.needs.slice(0, 8).map((n) => <li key={n} class={CHIP}>{n}</li>)}{p.needs.length > 8 && <li class={CHIP}>and {p.needs.length - 8} more</li>}</ul>}
      </Counter>}
      {p.blocked && <EngineStop testid="proj-stop" q={P.asked} blocked={p.blocked} fixes={[]} />}
      {inSheet ? null : ready && v ? <div class="ans-fit mt-4">
        <p class="text-sm text-ink-muted">{P.limitLabel(v.limit.fy)}</p>
        {/* As large as the column lets it stand on one line (MEASURE1: the side is 20rem at 1024 px), as the answers' figures (Headline.tsx). */}
        <p data-testid="proj-limit" class="figure text-figure whitespace-nowrap text-ink" style={{ fontSize: `min(var(--text-figure), ${(100 / (v.limit.text.length * 0.6)).toFixed(2)}cqi)` }}>{v.limit.text}</p>
        {v.aboveNeed && <p data-testid="proj-above" class={HINT}>{P.above(v.aboveNeed)}</p>}
        {v.limits.length > 1 && <div class="mt-4"><AmountBars short unit="" rows={v.limits.map((l) => ({ ...l, testid: `proj-bar-${l.key}` }))} /></div>}
        {/* The words every row shares said once, in a header the rows line up under (FLOW1, as the DSCR's schedule); a
            screen reader hears each row whole. A benchmark with nothing to read in this case says so, never a figure. */}
        <div role="presentation" aria-hidden="true" class="mt-6 flex items-end justify-between gap-3 border-b border-line pb-1.5 text-xs font-medium text-ink-muted">
          <span>{P.checksHead[0]}</span><span class="text-right">{P.checksHead[1]}</span></div>
        <ul data-testid="proj-checks" aria-label="Every benchmark, in its worst year ahead" class="divide-y divide-line border-b border-line text-sm">
          {v.checks.map((k) => <li key={k.id} data-testid={`proj-check-${k.id}`} class="flex min-h-11 items-center justify-between gap-3 py-1.5">
            <span class="text-ink">{k.label}<span class="block text-ink-muted">{k.na ?? <><span class="sr-only">{P.checksSay.level} </span>{k.level}</>}</span></span>
            {k.verdict === 'na' ? <span class="shrink-0 text-right text-xs font-medium text-ink-muted">{P.notCounted}</span>
            : <span class={`shrink-0 text-right font-semibold num ${k.near ? 'text-warn' : k.verdict === 'misses' ? 'text-bad' : 'text-ink'}`}>{k.worst}
              <span class="block text-xs font-medium">{k.fy && <><span class="sr-only">{P.checksSay.fy} </span>{k.fy}{k.verdict === 'meets' ? '' : ' · '}</>}{k.verdict === 'meets' ? <span class="sr-only">Meets</span> : k.verdict === 'misses' ? (k.near ? 'Near' : 'Falls short') : 'Not read yet'}</span></span>}
          </li>)}
        </ul>
        {v.gap.length > 0 && <div data-testid="proj-gap" class="mt-6">
          <p class="font-medium text-ink">{P.gapTitle}</p>
          <p class="text-sm text-ink-muted">{P.gapLede}</p>
          <ul class="mt-1 divide-y divide-line border-y border-line text-sm">{v.gap.map((g) => <li key={g.fy} data-testid={`proj-gap-${g.fy}`} class="flex min-h-11 items-center justify-between gap-3 py-1.5">
            <span class="text-ink">{g.fy}</span>{' '}<span class="font-semibold num text-bad">{g.text}</span>{' '}</li>)}</ul>
        </div>}
        <p class="mt-3"><a href="#download" onClick={goTo('download')} data-testid="proj-to-download" class="inline-flex min-h-11 items-center font-medium text-link">Go to the download</a></p>
      </div> : !p.blocked && <p data-testid="proj-wait" class={`${HINT} mt-4`}>{P.wait}</p>}
    </div>}
    {ready && v && (v.mend || v.collateral) && <section data-testid="proj-fixes" id="proj-fix" aria-labelledby="proj-fix-h" class="mt-4 rounded-card border border-line bg-field p-4 sm:p-6">
      <h3 id="proj-fix-h" class="text-sub font-semibold text-ink">{P.mend.title}</h3>
      {v.mend && <ProjCheck m={v.mend} cannot={v.cannot} onUse={(o) => { mark(o.id, o.now); setLever(o.id, o.value); }} />}
      {v.collateral && <p data-testid="proj-collateral" class="mt-3 text-base text-ink">{v.collateral}</p>}
    </section>}
    {ready && <div class="mt-4"><ProjTune s={s} use={(cs) => { for (const c of cs) mark(c.id, c.was); update((x) => ({ ...x, levers: { ...x.levers, ...Object.fromEntries(cs.map((c) => [c.id, c.value])) } })); }} /></div>}
    {v && v.used.length > 0 && <div data-testid="proj-used" id="proj-used" tabIndex={-1} role="status" class="mt-3 border-l-2 border-ink py-1 pl-4">
      <p class="font-medium text-ink">{P.usedTitle}</p>
      <ul class="mt-1 space-y-1">{v.used.map((u) => <li key={u.id} class="flex flex-wrap items-center justify-between gap-2 text-sm text-ink num">{u.text}
        <button type="button" data-testid={`proj-undo-${u.id}`} class={BUTTON} onClick={() => setLever(u.id, '')}>{P.undo}</button></li>)}</ul>
      {v.used.length > 1 && <button type="button" data-testid="proj-undo-all" class={`${LINK_BUTTON} mt-1`} onClick={() => update((x) => ({ ...x, levers: blankLevers() }))}>{P.undo} all</button>}
    </div>}
  </section></div>;
}

const DOC_BOXES: [string, keyof ProjFacts][] = [['The business’s name', 'name'], ['The lender', 'lender'], ['Prepared by', 'preparedBy']];
function Download({ s, p, update }: { s: ProjState; p: ProjPreview; update: Update }) {
  const f = s.doc, set = (patch: Partial<ProjFacts>) => update((x) => ({ ...x, doc: { ...x.doc, ...patch } }));
  const own = docNeeds(f), ready = !!p.view && !p.blocked;
  const field = (id: keyof ProjFacts, label: string, hint?: string) =>
    <TextField id={`fld-proj-${id}`} autoComplete={autofill(id)} label={label} hint={hint} value={f[id]} said={boxSaid(f[id])} invalid={!!boxSaid(f[id])} onCommit={(t) => set({ [id]: t })} />;
  if (!ready) return <Folded id="download" title={P.download}><span data-testid="proj-doc-wait">{p.blocked ? 'No document while the two independent calculations do not agree.' : P.docWait}</span></Folded>;
  return <Section id="download" title={P.download}>
    <p class={`mt-2 ${HINT}`}>{SHARED.files}</p>
    <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{field('name', P.name)}{field('lender', P.lender, SHARED.lender)}{field('preparedBy', P.preparedBy, SHARED.preparedBy)}</div>
    <div class="mt-6">
      <p data-testid="proj-doc-status" class={`${STATE} ${own.length ? 'text-warn' : 'text-ink'}`}>{!own.length && <Tick />}{docStatus(s, p)}</p>
      {own.length > 0 && <ul data-testid="proj-doc-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{own.map((n) => {
        const to = `fld-proj-${DOC_BOXES.find(([w]) => n.startsWith(w))?.[1] ?? 'name'}`;
        return <li key={n}><a href={`#${to}`} onClick={goTo(to)} class="inline-flex min-h-6 items-center text-link">{n}</a></li>; })}</ul>}
      <Stack
        doc={previewStackDoc(projDoc(s, p, isoDate(new Date())), {
          kicker: 'Financial projections',
          title: f.name?.trim() || 'Projected Financial Statements',
          facts: [
            ['Business', f.name ?? ''],
            ['Lender', f.lender ?? ''],
            ['Prepared by', f.preparedBy ?? ''],
          ],
        })}
        pages={[]}
        only={3}
        tid="proj-stack"
      >
        <Downloads pre="proj" cards doc={(today) => projDoc(s, p, today)} name={(kind) => fileName(s, p, kind)} />
      </Stack>
    </div>
  </Section>;
}
