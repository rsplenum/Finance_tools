/**
 * The CMA page, one form in heads (MODE4c, ledger UX-24; the DSCR's shape, `dscr/Worked.tsx`): where the figures are,
 * the audited books, the sales expected next year, the limit today, and the answer. One head is open at a time under the
 * rail; Back and Next walk them, and a chip or a link anywhere opens the head that holds its box. Simple shows the
 * must-answer boxes only, every other one filled with the engine's value; Professional shows every box under the same
 * heads (the three audited years under the books, the estimate and the projection under the sales, the lender's facts
 * under the limit) and works out the same figures. No audited books yet: the figures, the sales and the answer. The years
 * ahead follow the latest audited year's own shape in pencil (`engine/cma-ahead.ts`). Every figure is the engine's
 * (rule 12); the heads only sort the engine's needs (`heads.ts`).
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStepPop } from '../worked/Sheet';
import { type HeadId, type YearId } from '../../../engine/cma';
import { withoutGst } from '../../../engine/gst';
import { BUTTON, LINK_BUTTON, CellInput, FILLED, HINT, TextField, afterDraw, goTo, keptDraft, useHeld, useKept } from '../fields';
import { Resume } from '../worked/Resume';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { useProWay } from '../worked/ProFields';
import { FlowMark, type Flow } from '../worked/Flow';
import { AmountBars } from '../worked/Example';
import { Fold, MAIN, QUIET, Reading } from '../worked/parts';
import { headInView } from '../worked/Rail';
import { Total, type ReviewChapter, type ReviewLine } from '../worked/Review';
import { InlineChoice, InlineText } from '../worked/InlineEdit';
import { ModuleShell } from '../worked/ModuleShell';
import type { SheetFindings, SheetKpi } from '../worked/LiveSheet';
import { cmaDoc } from './document';
import { PaperPart } from '../Paper';
import { isoDate } from '../download';
import { MoreLine, countMore, keepPlace } from '../worked/Assumed';
import { cellBad, existingProblem, CaseBox, CmaHow, CollateralBox, Download, ExistingBox, Grid, IntangiblesBox, Lead, QuasiBox, Result, TaxByBox, YearBox, type Was } from './Cma';
import { ReadStatement } from './Read';
import { Empties, GO } from '../worked/go';
import { FULL, gapWords, gapsOf, type Gap } from './gaps';
import { fitted, rulesFor, type CmaWay } from './choices';
import { first, isPencil, MOST, pencilCount, salesText, withAhead, type Pencil } from './ahead';
import { applyCmaPlan, levelsOf, undoCmaPlan, type CmaChange, type CmaLevers } from './levers';
import { BOOK_IDS, BOOK_STEPS, cellInto, doneOf, headsOf, isBook, keptWay, leftOf, moreOf, openAt, salesInto, stopsOf, waitsOn, type BookStop, type Left, type Stop } from './heads';
import { ExampleLink, ExampleScope, type ExampleCase } from '../LoadExample';
import { HEADS, amountOf, columnsOf, emptyState, exampleState, preview, startYearOf, subtotals, tidyAmount, type CmaState } from './model';
import { ClientBand, ClientLink, useClientFor } from '../clients/ForClient';
import { booksOfCma, lowerFirst } from '../clients/books';
import { F } from './front-words';
import { MEASURE } from '../worked/Desk';
void MEASURE;
import { SHARED } from '../words';
import { rupees as rs } from '../money';

// What the sales box says back (the DSCR's class, dscr/worked.ts): not understood, below what it takes, or past the bound.
const saySales = (t: string) => { const n = amountOf(t);
  return n === undefined ? F.salesBad : n <= 0 ? F.salesNil : n > MOST ? F.tooLarge : undefined; };
/** A rate as typed, "18" or "18%": the number, or undefined when it is not one. */
const rateOf = (t: string) => { const m = /^\s*(\d+(?:\.\d+)?)\s*%?\s*$/.exec(t); return m ? Number(m[1]) : undefined; };
/** An amount typed another way ("1.2 Cr"), said back in rupees; nothing when it reads as typed. */
const readBack = (t: string) => { const n = amountOf(t); return n !== undefined && t.replace(/[\s,₹]/g, '') !== String(n) ? `Reads as ${rs(n)}` : undefined; };

type Way = CmaWay;
type Both = { s: CmaState; pencil: Pencil };
const LATEST = 'a3' as const;
const LAST = 'check' as const;
const BOOKS: YearId[] = ['a1', 'a2', 'a3'], AHEAD: YearId[] = ['est', 'proj'];
const NEXT = FILLED.replace('sm:min-h-0', '');
const WAYS = [['simple', F.simple], ['pro', F.pro]] as const;
const isBlank = (s: CmaState, way: Way | '') => !way && JSON.stringify(s) === JSON.stringify(emptyState(s.startYear));

/** Case K, the fictional business every CMA test works (tests/cma.test.ts), as the page loads it (POL7, UX-32 §6). */
const CMA_CASE: ExampleCase = { id: 'k', name: F.example.name, line: F.example.line, hints: {} };

/**
 * The CMA, or its worked example (EXAMPLE1, POL7): the example is a page of its own, never kept on the device, with the
 * band's "Clear and start my own" back to the reader's page. The link shows only while that page is blank, so nothing
 * typed is ever set aside for it.
 */
export function CmaPage() {
  const [ex, setEx] = useState({ on: false, n: 0 });
  return <ExampleScope c={CMA_CASE} on={ex.on}>
    <CmaOne key={ex.n} example={ex.on} onLoad={() => setEx((x) => ({ on: true, n: x.n + 1 }))} onClear={() => setEx((x) => ({ on: false, n: x.n + 1 }))} />
  </ExampleScope>;
}

function CmaOne({ example, onLoad, onClear }: { example: boolean; onLoad: () => void; onClear: () => void }) {
  const blank = () => emptyState(startYearOf(new Date()));
  // The books and the pencil the page wrote in them are one state, so the pencil is always worked from the latest books.
  const [both, setBoth] = useState<Both>(() => ({ s: example ? exampleState(blank()) : blank(), pencil: {} }));
  const { s, pencil } = both;
  const [way, setWay] = useState<Way | ''>(() => (example ? keptWay('', exampleState(blank())) : ''));
  const [past, setPast] = useState<Both[]>([]);
  const [cleared, setCleared] = useState<Both & { way: Way | '' }>();
  const [gstParts, setGstParts] = useState<string[]>();
  const [head, setHead] = useState<Stop>(example ? LAST : 'figures');
  // KIT1 (UX-20.7): from the answer, a head opens in the one sheet over it; the reader never leaves the answer.
  const pop = useStepPop(F.heads as Record<string, string>);
  // A sales figure typed that the engine cannot read: kept in its box with what is wrong, never written.
  const [salesBad, setSalesBad] = useState<{ t: string; problem: string }>();
  // How many audited years the book steps show (FLOW3): the latest, and each earlier one added; a year with a figure always shows.
  const [years, setYears] = useState(1);
  // The year last removed, with what it held, so its own Undo puts back that year whatever was typed since.
  const [removed, setRemoved] = useState<{ fy: string; y: YearId; fig: CmaState['figures'][YearId]; intan: string }>();
  // The year each narrow grid shows, a card a year (UXR6): the books' and the years ahead's.
  const [yearB, setYearB] = useState<YearId>(LATEST), [yearA, setYearA] = useState<YearId>('est');
  // "Use this plan" (MV4): the fields it wrote, each marked with what it was, until undone or kept.
  const [used, setUsed] = useState<CmaChange[]>([]);
  const setPencil = (p: Pencil) => setBoth((b) => (p === b.pencil ? b : { ...b, pencil: p }));
  const latest = useRef(both); latest.current = both;
  // Every change the borrower makes is one step Undo takes back, Professional's too; the pencil the page writes is not.
  const setS = (f: CmaState | ((x: CmaState) => CmaState)) => {
    const prev = latest.current, n = typeof f === 'function' ? f(prev.s) : f;
    if (n === prev.s) return;
    latest.current = { ...prev, s: n };
    setPast((x) => [...x.slice(-19), prev]);
    setCleared(undefined); // UX-38.3: after Start over, one Undo, never two
    setBoth((b) => (n === b.s ? b : { ...b, s: n }));
  };
  const setKept = (n: CmaState) => setBoth((b) => (n === b.s ? b : { ...b, s: n }));
  // The three kept drafts wait on one Carry on card (MODE2): picked up together, or removed together.
  const held = useHeld(), keptCma = held.value<CmaState>('cma');
  useKept('cma', s, setKept, blank(), undefined, held, example);
  useKept('cma-pencil', pencil, setPencil, {}, undefined, held, example);
  useKept('cma-way', way, setWay, '', undefined, held, example);
  const [pro, setProWay] = useProWay('cma');
  // For a client (SUBS2): its name, its tax and its audited years from the card, under the same Undo; the books typed here go back on a tap.
  const cf = useClientFor<CmaState>('cma', s, setS, () => import('../clients/map-cma').then((m) => m.toCma), blank, booksOfCma, held);
  const update = (f: (s: CmaState) => CmaState) => setS(f);
  // The years ahead follow the books: refilled whenever a figure they rest on moves, never over a figure typed. The write
  // is worked again from the state as it lands, so a figure typed between this render and the write is kept (ink wins).
  const placed = useMemo(() => withAhead(s, pencil), [s, pencil]);
  useEffect(() => {
    if (placed.s === s && placed.pencil === pencil) return;
    setBoth((b) => {
      const r = b.s === s && b.pencil === pencil ? placed : withAhead(b.s, b.pencil);
      return r.s === b.s && r.pencil === b.pencil ? b : { s: r.s, pencil: r.pencil };
    });
  }, [placed]);

  // FLOW1: everything reads the state as the first choice leaves it (`choices.ts`): with no audited books, figures typed
  // or carried from books before are never counted. The saved state keeps them, so choosing back restores them.
  const fit = useMemo(() => fitted(s, way, pencil), [s, way, pencil]);
  const shown = useMemo(() => (fit === s ? placed : withAhead(fit, {})), [fit, placed]);
  const ink = fit === s ? pencil : {};
  const books = !!shown.ahead;
  // The reading by the books never rests on the limit today (only its "today" bar does), so it shows as soon as the books
  // are whole; the engine is run with today's limit as 0 only to reach it, and that bar is left out. The check, the forms
  // and the files read the state as it is.
  const noToday = books && !fit.existingLimit.trim();
  const p = useMemo(() => preview(noToday ? { ...fit, existingLimit: '0' } : fit), [fit, noToday]);
  const pAll = useMemo(() => (noToday ? preview(fit) : p), [fit, noToday, p]);
  const lv = pAll.view && !pAll.blocked ? levelsOf(fit) : undefined;
  const lefts = leftOf({ fit, way, pro, whole: books, ahead: shown.needs, needs: pAll.needs, waits: waitsOn(lv), });
  const stops = stopsOf(way);
  const all: Left[] = stops.flatMap((x) => lefts[x]), total = all.length;
  const one = books ? undefined : first(fit, ink);
  const whole = total === 0 && (!!pAll.view || (way === 'none' && !!one));
  const pencilShown = AHEAD.some((y) => HEADS.some((h) => isPencil(s, pencil, y, h.id)));
  const pen = (y: YearId, h: HeadId) => isPencil(s, pencil, y, h);
  const root = useRef<HTMLDivElement>(null);

  // The plan from the answer (MV4): one change, undone in one step, each box it wrote saying what it was.
  const yearOf = (id: string) => columnsOf(s.startYear).find((c) => id.startsWith(`fld-cma-${c.id}-`))?.id;
  const showYear = (y?: YearId) => { if (!y) return; if (BOOKS.includes(y)) setYearB(y); else setYearA(y); };
  const use = (l: CmaLevers) => { const a = applyCmaPlan(s, l); setS(a.s); setUsed(a.changes); showYear(a.changes.map((c) => yearOf(c.field)).find(Boolean)); };
  const undoPlan = () => { setS((x) => undoCmaPlan(x, used)); setUsed([]); };
  const was: Was = (field) => { const c = used.find((u) => u.field === field); return c ? `Changed by the plan; it was ${c.was || 'empty'}.` : undefined; };

  // The heads: one open at a time, the others drawn and hidden, so a link or a missing answer can open its head.
  const flip = (id: Stop) => {
    root.current?.querySelectorAll<HTMLElement>('[data-step]').forEach((el) => { el.hidden = el.dataset.step !== id; });
    setHead(id); setRemoved(undefined);
  };
  const into = (el: Element) => { const at = el.closest<HTMLElement>('[data-step]'); if (!at?.hidden) return; if (head === LAST) pop.open(at.dataset.step!, el.id || undefined); else flip(at.dataset.step as Stop); };
  const goHead = (id: Stop) => { flip(id); afterDraw(() => headInView(root.current, id, id === LAST)); };
  const linked = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    const to = a && document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (to) into(to);
  };
  // The view turned in place (UX-24.5): what is in sight stays where it is.
  const toWay = (on: boolean) => keepPlace(root.current, () => setProWay(on));
  // To a box: its head opened and the box in hand; a box only Professional shows turns Professional on first.
  const toBox = (to?: string) => {
    if (!to) { if (!pro) toWay(true); return; }
    const find = () => document.getElementById(to);
    const reachIt = (el: HTMLElement) => { into(el); afterDraw(() => goTo(el.id)(new Event('click'))); };
    const el = find();
    if (el) { reachIt(el); return; }
    if (!pro) setProWay(true);
    let n = 0;
    const look = () => { const x = find(); if (x) reachIt(x); else if (++n < 30) requestAnimationFrame(look); };
    requestAnimationFrame(look);
  };

  // A draft kept on this device opens where it was left (smooth-flow 1: nothing fills itself, the answers are the
  // borrower's own): on the first head with something left, or on the answer when nothing is. Only a draft found on
  // opening: with none, the first answer typed here (the way, say) leaves the reader on the head they are on.
  const woke = useRef(example);
  useEffect(() => {
    // While kept answers wait on their card nothing opens; Carry on brings them in and this opens their head (MODE2).
    if (woke.current || held.on) return;
    if (past.length || (isBlank(s, way) && keptDraft('cma', blank()) === undefined && keptDraft('cma-way', '') === undefined)) { woke.current = true; return; }
    if (isBlank(s, way)) return;
    // A draft the old Professional page kept with its books typed and no way chosen comes back as typed; then it opens.
    const w = keptWay(way, s);
    if (w !== way) { setWay(w); return; }
    woke.current = true;
    flip(openAt(stops, lefts));
  }, [s, way, past.length, held.on]);
  // A book figure typed with no way chosen yet (Continue anyway past the first question) makes the way "typed", so its
  // boxes are checked, read back on the rail and counted, never left unchecked.
  useEffect(() => { if (!way && woke.current) { const w = keptWay('', s); if (w) setWay(w); } }, [s, way]);

  const startOver = () => {
    setCleared({ ...latest.current, way }); setPast([]); setBoth({ s: blank(), pencil: {} }); setWay(''); setGstParts(undefined);
    setUsed([]); setSalesBad(undefined); flip('figures');
  };
  const undo = () => { const last = past[past.length - 1]; if (!last) return; setPast(past.slice(0, -1)); setBoth(last); setSalesBad(undefined); };
  const pickWay = (w: Way) => { setWay(w); if ((w === 'none' && (isBook(head) || head === 'limit')) || (w !== 'read' && head === 'statement')) flip('figures'); };

  // Where the reader stands, for the rules every tool shares (worked/Flow.tsx).
  const flow: Flow = { tool: 'cma', at: whole ? 'answer' : 'form', way: pro ? 'pro' : 'simple', left: total };
  const fy = columnsOf(s.startYear).find((c) => c.id === LATEST)?.fy ?? '';
  const today = startYearOf(new Date());
  const more = (id: Stop) => moreOf(id, fit, { way, today, pencil: pencilCount(fit, ink) });

  // Each head's boxes: Simple's must-answer ones, and Professional's beside them.
  const setSales = (t: string, parts?: string[]) => {
    const problem = t.trim() ? saySales(t) : undefined;
    if (problem) { setSalesBad({ t, problem }); return; }
    setSalesBad(undefined); setGstParts(parts);
    update((x) => salesInto(x, t));
  };
  const salesNow = salesText(fit), salesPen = isPencil(s, pencil, 'proj', 'sales');
  const gaps = way === 'read' || way === 'type' ? gapsOf(fit) : undefined;
  // The audited years the book steps show, the oldest first: the latest, those added, and any year holding a figure; all three in Professional.
  const AUD: YearId[] = ['a3', 'a2', 'a1'];
  const deepest = Math.max(1, ...AUD.map((y, k) => (HEADS.some((h) => s.figures[y][h.id]?.trim()) || s.intangibles[y].trim() ? k + 1 : 0)));
  const nYears = pro ? 3 : Math.min(3, Math.max(years, deepest));
  const shownYears = AUD.slice(0, nYears).reverse();
  const fyOf = (y: YearId) => columnsOf(s.startYear).find((c) => c.id === y)?.fy ?? '';
  const addYear = () => setYears(nYears + 1);
  // Remove takes the earliest year shown off every book step, its figures with it, under the page's one Undo.
  const removeYear = () => { const y = AUD[nYears - 1]; setRemoved({ fy: fyOf(y), y, fig: s.figures[y], intan: s.intangibles[y] ?? '' });
    setS((x) => ({ ...x, figures: { ...x.figures, [y]: Object.fromEntries(HEADS.map((h) => [h.id, ''])) as CmaState['figures'][YearId] },
    intangibles: { ...x.intangibles, [y]: '' } })); setYears(nYears - 1); };
  const putBack = () => { const r = removed; if (!r) return; setS((x) => ({ ...x, figures: { ...x.figures, [r.y]: r.fig }, intangibles: { ...x.intangibles, [r.y]: r.intan } }));
    setYears(AUD.indexOf(r.y) + 1); setRemoved(undefined); };
  const intangiblesAsked = pAll.needs.some((n) => /intangible/.test(n));
  const rules = rulesFor(way, shown.ahead);
  const grids = (years: YearId[], year: YearId, pick: (y: YearId) => void, sfx = '') => <div class="mt-6" {...{ onreveal: (e: Event) => showYear(yearOf((e.target as HTMLElement).id)) }}>
    <Grid form="II" title="Profit and loss (Form II)" s={s} update={update} was={was} year={year} pick={pick} pencil={pen} years={years} sfx={sfx} />
    <Grid form="III" title="Balance sheet (Form III)" s={s} update={update} was={was} year={year} pick={pick} pencil={pen} years={years} sfx={sfx} />
    <div class="mt-6"><IntangiblesBox s={s} update={update} years={years} /></div>
  </div>;

  const body: Record<Exclude<Stop, 'check'>, () => preact.ComponentChildren> = {
    figures: () => <>
      <div class="mt-4"><WayCards way={way} onPick={pickWay} /></div>
      {pro && <div class="mt-8 grid gap-6"><YearBox s={s} update={update} /><TaxByBox s={s} update={update} was={was} /></div>}
    </>,
    statement: () => <div class="mt-2"><ReadStatement s={s} update={update} title={F.readTitle} /></div>,
    ...(Object.fromEntries(BOOK_IDS.map((b) => [b, () => <BookLedger s={s} update={update} step={b} years={shownYears} fyOf={fyOf} gaps={gaps}
      foot={!pro && <div class="mt-4 -ml-1 flex flex-wrap items-center gap-2">
        {nYears < 3 && <button type="button" data-testid="cma-add-year" class={QUIET} onClick={addYear}>{F.addYear(fyOf(AUD[nYears]))}</button>}
        {nYears > 1 && <button type="button" data-testid="cma-remove-year" class={LINK_BUTTON} onClick={removeYear}>{F.removeYear(fyOf(AUD[nYears - 1]))}</button>}
        {removed && <p role="status" class="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">{F.removed(removed.fy)}
          <button type="button" data-testid="cma-remove-undo" class={LINK_BUTTON} onClick={putBack}>{F.undo}</button></p>}
      </div>}>
      {b === 'b-fixed' && (pro || intangiblesAsked) && <div class="mt-6"><IntangiblesBox s={s} update={update} years={shownYears} /></div>}
    </BookLedger>])) as Record<BookStop, () => preact.ComponentChildren>),
    sales: () => <>
      {pro && way !== 'none' ? grids(AHEAD, yearA, setYearA, '-ahead') : <>
        <div class="mt-4 max-w-sm">
          <TextField id="fld-cma-proj-sales" label={F.salesLabel} unit="₹" inputMode="decimal" value={salesBad?.t ?? salesNow} tidy={tidyAmount}
            hint={salesPen ? F.salesFromBooks(`₹${salesNow}`) : F.salesAskHint} said={salesBad?.problem ?? (salesNow && !salesPen ? readBack(salesNow) : undefined)} invalid={!!salesBad}
            onCommit={(t) => setSales(t)} />
        </div>
        <GstParts given={gstParts} onUse={(total, parts) => setSales(total, parts)} />
        <div class="mt-6"><SalesHelp s={fit} fy={fy} /></div>
      </>}
      {books && rules.length > 0 && !pro && <div data-testid="cma-front-assumed" class="mt-8"><Fold id="cma-assumed-ahead" title={F.assumedTitle} sub={F.aheadSub}>
        <dl class="text-base">{rules.map((r) => <div key={r.id} class="grid gap-x-4 border-b border-line py-2 sm:grid-cols-[14rem_1fr]">
          <dt class="font-medium text-ink">{r.what}</dt><dd class="text-ink">{r.shown}<span class="block text-sm text-ink-muted">{r.why}</span></dd></div>)}</dl>
      </Fold></div>}
    </>,
    limit: () => <>
      <ExistingBox s={s} update={update} onNone={() => update((x) => ({ ...x, existingLimit: '0' }))} />
      {pro && <div class="mt-8 grid gap-6"><CaseBox s={s} update={update} /><QuasiBox s={s} update={update} was={was} /><CollateralBox s={s} update={update} was={was} /></div>}
    </>,
  };
  const whyOf = (id: Stop) => id === 'figures' ? F.wayHint : id === 'statement' ? F.statementWhy
    : isBook(id) ? (way === 'read' ? F.bookWhy.read : F.bookWhy[BOOK_STEPS.find((b) => b.id === id)!.part]) : undefined;
  const section = (id: Exclude<Stop, 'check'>) => pop.place(id, <section key={id} data-step={id} hidden={head !== id && pop.at !== id} aria-labelledby={`step-${id}-h`} class="@container max-w-3xl">
    <h2 id={`step-${id}-h`} tabIndex={-1} class={pop.at === id ? 'sr-only' : 'text-lg font-semibold text-ink outline-none new:text-title new:font-medium'}>{F.heads[id]}</h2>
    {whyOf(id) && <p class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{whyOf(id)}</p>}
    <MoreLine pre={`cma-${id}`} more={more(id)} pro={pro} onTurn={() => toWay(!pro)} />
    {body[id]()}
  </section>);

  // The answer's page: the reading first (by the books, else a first figure from the sales alone), then the check against
  // a lender's levels with what is left, how the gap is met, Forms I to VI, what is assumed and the files.
  const v = p.view, last = v?.limits.find((l) => l.key === 'limit');
  const lastFy = v?.years.at(-1)?.replace(/ \(.*$/, '') ?? '';
  const above = v?.aboveNeed, penN = pencilCount(fit, ink);
  const gapsLeft = way !== 'none' && !(books && v && last) ? gaps : undefined;
  const said = gapsLeft?.length ? gapWords(gapsLeft, (h) => lowerFirst(FULL[h]), F.nFigures) : undefined;
  const off = books ? p.needs[0] : shown.needs?.[0];
  const leaves = way === 'none' ? F.firstLeavesNone : !gapsLeft ? F.firstLeaves : said ? F.firstGaps(said.years, said.what) : off ? F.firstOff(off) : F.firstLeaves;
  const reading_ = v && last && books
    ? <Reading q={F.asked} state={above ? 'wait' : last.n > 0 ? 'carries' : 'cannot'} pencil={penN > 0}
      text={above ? (last.n > 0 ? F.readingAbove(last.text, lastFy, above) : F.readingAboveNil(lastFy, above)) : last.n > 0 ? F.reading(last.text, lastFy) : F.readingNil(lastFy)} banker={F.banker}>
      {penN > 0 && <p data-testid="cma-pencil" class={`${HINT} mt-3`}>{F.pencil(penN)}</p>}
      {above && <p data-testid="cma-above" class={`${HINT} mt-1`}>{F.above}</p>}
      <div class="mt-6 max-w-xl"><AmountBars short unit={F.sampleNote} rows={v.limits.filter((l) => !(noToday && l.key === 'today')).map((l) => ({ ...l, testid: `cma-front-${l.key}`, ...(l.key === 'limit' && last.n > 0 ? { said: true } : {}) }))} /></div>
    </Reading>
    : one ? <Reading q={F.asked} state="wait" pencil text={one.aboveLine ? F.firstAbove(rs(one.limit), rs(one.need)) : F.firstReading(rs(one.limit))} banker={F.firstBanker(rs(one.need), rs(one.margin))}>
      <p data-testid="cma-first-leaves" class={`${HINT} mt-3`}>{leaves}</p>
      {one.aboveLine && <p data-testid="cma-above" class={`${HINT} mt-1`}>{F.above}</p>}
      <div class="mt-6 max-w-xl"><AmountBars short unit={F.sampleNote} rows={[
        { key: 'need', label: 'Working capital needed, 25% of sales', n: one.need, text: rs(one.need) },
        { key: 'margin', label: 'Yours, 5% of sales', n: one.margin, text: rs(one.margin) },
        { key: 'limit', label: 'The bank’s, the rest', n: one.limit, text: rs(one.limit), main: true, said: true },
      ]} /></div>
    </Reading>
    : <p data-testid="reading-wait" role="status" class="text-lg text-ink-muted">{F.waitSales}</p>;
  const toBooks = (w: Way) => { setWay(w); const to = w === 'read' ? 'statement' : 'b-in'; if (head === LAST) pop.open(to); else { flip(to); afterDraw(() => headInView(root.current, to)); } };
  const answerPage = <section key={LAST} data-step={LAST} hidden={head !== LAST} aria-labelledby={`step-${LAST}-h`} class="ans-page">
    <h2 id={`step-${LAST}-h`} tabIndex={-1} class="sr-only">{F.heads.check}</h2>
    <div class={MEASURE}>
    <div class="max-w-3xl" aria-live="polite">{reading_}</div>
    {way === 'none' ? <div data-testid="cma-books-next" class="mt-8 max-w-3xl rounded-card border border-line bg-field p-6">
      <h3 class="text-sub font-semibold text-ink">{F.books}</h3>
      <p class="mt-1 text-base text-ink-muted text-pretty">{F.booksLine}</p>
      <div class="mt-3 -ml-3 flex flex-wrap gap-1">
        <button type="button" data-testid="cma-to-read" class={QUIET} onClick={() => toBooks('read')}>{F.toRead}</button>
        <button type="button" data-testid="cma-to-type" class={QUIET} onClick={() => toBooks('type')}>{F.toType}</button>
      </div>
    </div> : <>
      <div class="mt-10"><Result s={fit} p={pAll} update={update} use={use} used={used} undo={undoPlan} keep={() => setUsed([])} left={all} go={toBox}
        said={v && last && books ? (noToday ? ['limit'] : ['limit', 'today']) : []} /></div>
      {pAll.view && <div class="mt-10 max-w-3xl"><Lead v={pAll.view} /></div>}
    </>}
    <div class="mt-10 max-w-3xl"><CmaHow way={way} go={toBox} /></div>
    {way !== 'none' && head === LAST && <div class="max-w-3xl"><Download s={fit} p={pAll} update={update} way={way} ahead={pencilShown && (shown.ahead ?? true)} /></div>}
    </div>
  </section>;

  const at = Math.max(0, stops.indexOf(head)), prev = stops[at - 1], ahead = stops[at + 1];
  // Continue (FLOW3; walk-and-space, repeat 2): the step's empty boxes named first, one tap to each; a second press carries on.
  const [push, setPush] = useState(0), [warned, setWarned] = useState<Stop>();
  const pageEmpty = () => lefts[head].filter((l): l is Left & { to: string } => !!l.to && !!root.current?.querySelector(`[data-step="${head}"] #${CSS.escape(l.to)}`)).map((l) => ({ label: l.what, to: l.to }));
  const empties = warned === head ? pageEmpty() : [];
  useEffect(() => {
    if (!push || head === LAST) return;
    const bad = !!root.current?.querySelector(`[data-step="${head}"] [aria-invalid="true"]`);
    if ((pageEmpty().length || bad) && warned !== head) { setWarned(head); return; }
    setWarned(undefined);
    if (ahead) goHead(ahead);
  }, [push]);
  // REVIEW2: each head a chapter of the data review, its answers as given in the borrower's own words and figures; a figure
  // the engine cannot read on its line as typed with its fix (D-UX-438); under the sales, the first figure from the sales
  // alone, marked with what it leaves out (D-UX-358); at the check, the limits by the books. Nothing worked out here (rule 12).
  // A tap opens its head, or from the answer the head in the one sheet over it (`useStepPop`), as the page's own links do.
  const openHead = (id: Exclude<Stop, 'check'>) => (head === LAST ? pop.open(id) : goHead(id));
  const linesOf = (id: Stop): ReviewLine[] => {
    if (id === 'figures') return way ? [{ key: 'way', label: F.shorts.figures, text: F.ways.find((w) => w.value === way)?.title ?? '', go: () => openHead('figures'),
      inline: (done) => <InlineChoice label={F.shorts.figures} value={way} options={F.ways.map((w) => ({ value: w.value, label: w.title }))} onPick={(w) => setWay(w as Way)} done={done} /> }] : [];
    if (isBook(id)) return way === 'read' || way === 'type' ? [
      ...headsOf(id).flatMap((h): ReviewLine[] => { const v = s.figures[LATEST][h].trim(), label = HEADS.find((x) => x.id === h)!.label;
        return v ? [{ key: h, label, text: cellBad(v) ? v : `₹${v}`, go: () => toBox(`fld-cma-${LATEST}-${h}`),
          inline: (done) => <InlineText label={`${label}, ${fy}`} unit="₹" inputMode="decimal" value={v} onCommit={(t) => setS((x) => cellInto(x, LATEST, h, t.trim() ? tidyAmount(t) : ''))} done={done} />,
          ...(cellBad(v) ? { limit: F.cellsOff([label]) } : {}) }] : []; }),
      ...(id === 'b-in' ? shownYears.filter((y) => y !== LATEST).flatMap((y) => { const n = HEADS.filter((h) => s.figures[y][h.id].trim()).length;
        return n ? [{ key: y, label: fyOf(y), text: F.typedN(n), go: () => openHead('b-in') }] : []; }) : []),
    ] : [];
    if (id === 'sales') {
      const inline = (done: () => void) => <InlineText label={F.salesLabel} unit="₹" inputMode="decimal" value={salesNow} onCommit={(t) => setS((x) => ({ ...x, projectedSales: t }))} done={done} />;
      return salesBad ? [{ key: 'sales', label: F.salesLabel, text: salesBad.t, limit: salesBad.problem, go: () => toBox('fld-cma-proj-sales'), inline }]
        : salesNow.trim() && !salesPen ? [{ key: 'sales', label: F.salesLabel, text: `₹${salesNow.trim()}`, go: () => toBox('fld-cma-proj-sales'), inline }] : [];
    }
    if (id === 'limit') { const t = fit.existingLimit.trim(), off = existingProblem(t);
      return t ? [{ key: 'existing', label: F.limitToday, text: off ? t : t === '0' ? F.ask.none : `₹${t}`, go: () => toBox('fld-cma-existing'),
        inline: (done) => <InlineText label={F.limitToday} unit="₹" inputMode="decimal" value={fit.existingLimit} onCommit={(v) => setS((x) => ({ ...x, existingLimit: v }))} done={done} />,
        ...(off ? { limit: off } : {}) }] : []; }
    return [];
  };
  const byBooks = v && last && books;
  const sumsOf = (id: Stop) => {
    if (id === 'sales' && one) return <>
      <Total label={F.review.need} value={rs(one.need)} quiet /><Total label={F.review.margin} value={rs(one.margin)} quiet />
      <Total label={F.review.bank} value={rs(one.limit)} note={one.aboveLine ? `${F.firstAbove(rs(one.limit), rs(one.need))}. ${F.above}` : leaves} testid="cma-review-first" /></>;
    if (id === LAST && byBooks) return <>{v.limits.filter((l) => !(noToday && l.key === 'today')).map((l) => <Total key={l.key} label={l.label} value={l.text} quiet={l.key !== 'limit'} testid={l.key === 'limit' ? 'cma-review-limit' : undefined}
      note={l.key !== 'limit' ? undefined : above ? `${last.n > 0 ? F.readingAbove(last.text, lastFy, above) : F.readingAboveNil(lastFy, above)}. ${F.above}` : penN > 0 ? F.pencil(penN) : undefined} />)}</>;
    return undefined;
  };
  const chapters: ReviewChapter[] = stops.map((id) => id === LAST
    ? { id, name: F.shorts[id], left: 0, done: whole, lines: [], stop: true, sums: sumsOf(id), ...(byBooks ? (above ? {} : { key: last.text }) : one && !one.aboveLine ? { key: rs(one.limit) } : {}) }
    : { id, name: F.shorts[id], left: lefts[id].length, done: doneOf(id, lefts, { fit, way, whole: books }), lines: linesOf(id), sums: sumsOf(id) });
  const cmaDocument = useMemo(() => (head === LAST && whole && way !== 'none' ? cmaDoc(fit, pAll, isoDate(new Date()), pencilShown && (shown.ahead ?? true), way) : undefined), [head, whole, fit, pAll, pencilShown, shown.ahead, way]);
  const cmaLv = useMemo(() => (head === LAST && pAll.view && !pAll.blocked ? levelsOf(fit) : undefined), [head, fit, pAll.view, pAll.blocked]);
  const cmaMissesCount = cmaLv?.checks?.filter((c) => c.verdict === 'misses').length ?? 0;
  const cmaKpis: SheetKpi[] = [
    { id: 'proj-sales', label: 'Projected sales', value: salesNow.trim() && !salesBad ? `₹${salesNow.trim()}` : undefined },
    { id: 'last-sales', label: 'Last year sales', value: s.figures[LATEST].sales.trim() ? `₹${s.figures[LATEST].sales.trim()}` : undefined },
    { id: 'limit', label: 'Existing limit', value: s.existingLimit.trim() ? `₹${s.existingLimit.trim()}` : undefined },
  ];
  const cmaFindings: SheetFindings | undefined = head === LAST && pAll.view ? {
    kpis: [
      { id: 'cc-limit', label: 'Assessed limit', value: last?.text, tone: 'good' },
      { id: 'verdict', label: 'Benchmarks', value: cmaMissesCount ? `${cmaMissesCount} short` : 'All met', tone: cmaMissesCount ? 'bad' : 'good' },
      { id: 'growth', label: 'Way', value: way === 'none' ? 'Estimate' : 'Audited books' },
    ],
    glance: cmaDocument ? <PaperPart doc={cmaDocument} part="Summary" testid="cma-glance" /> : undefined,
  } : undefined;

  return <div ref={root} data-testid="report" data-across data-mode={pro ? 'pro' : 'simple'} class="pb-6" onClickCapture={linked} {...{ onreveal: (e: Event) => into(e.target as Element) }}>
    <FlowMark f={flow} />{pop.sheet}
    <ModuleShell
      wide={head === LAST}
      steps={stops.map((id, idx) => ({ id, name: F.shorts[id], done: !!chapters[idx]?.done }))}
      at={at}
      onGo={(i) => stops[i] && goHead(stops[i])}
      barLabel="Steps of the CMA data"
      barTid={(id) => `cma-bar-${id}`}
      sheet={{
        chapters,
        title: fit.doc.name,
        untitled: F.review.untitled,
        subtitle: way ? (way === 'none' ? 'New / no audited books' : 'Audited financial statements') : undefined,
        label: F.form.rail,
        tid: (id) => `cma-head-${id}`,
        counted: true,
        left: total,
        leftTid: 'cma-left',
        sheet: F.review.sheet,
        endWord: F.review.end,
        all: head === LAST,
        kpis: cmaKpis,
        findings: cmaFindings,
      }}
      head={<>
    <ModeRow actions={<>
      {(example || (!held.on && !cf.client && isBlank(s, way) && !past.length && !cleared)) && <ExampleLink c={CMA_CASE} onLoad={onLoad} onClear={onClear} row />}
      {past.length > 0 && <button type="button" data-testid="undo" class={LINK_BUTTON} onClick={undo}>{F.undo}</button>}
      {!example && !isBlank(s, way) && <button type="button" data-testid="pl-clear" class={LINK_BUTTON} onClick={startOver}>{F.over}</button>}
      {cleared && <p role="status" class="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">{F.overDone}
        <button type="button" data-testid="pl-clear-undo" class={LINK_BUTTON} onClick={() => { setBoth({ s: cleared.s, pencil: cleared.pencil }); setWay(cleared.way); setCleared(undefined); }}>{F.undo}</button></p>}
      {!cf.client && cf.clients?.length ? <div class="text-sm"><ClientLink f={cf} /></div> : null}
    </>}><ModeSwitch ways={WAYS} at={pro ? 'pro' : 'simple'} label={F.modes} extraCount={countMore(more(head))} onPick={(m) => toWay(m === 'pro')} /></ModeRow>
    <h1 id="cma-title" tabIndex={-1} class="sr-only outline-none">{F.question}</h1>
    {!example && (
      <Resume held={held} lines={keptCma && [keptCma.doc.name, keptCma.existingLimit.trim() ? `Limit today ₹${keptCma.existingLimit}` : undefined]} class="mt-4" />
    )}
    <ClientBand f={cf} />
    </>}>
    <div class="mt-6">{stops.filter((x): x is Exclude<Stop, 'check'> => x !== LAST).map(section)}{answerPage}</div>
    {head !== LAST && <div class="no-print mt-10 max-w-[40rem]">
      <Empties list={empties} onGo={toBox} testid="cma-empty" />
      <div class="flex flex-wrap items-center gap-2">
        {ahead === LAST ? <button type="button" data-testid="cma-next" class={NEXT} onClick={() => goHead(LAST)}>{F.form.see}</button>
          : ahead && <button type="button" data-testid="cma-next" class={NEXT} onClick={() => setPush((n) => n + 1)}>{warned === head ? GO.anyway : GO.next}</button>}
        {prev && <button type="button" data-testid="cma-back" class={BUTTON} onClick={() => { setWarned(undefined); goHead(prev); }}>{F.form.back}</button>}
      </div>
    </div>}
    {head === LAST && prev && <div class="no-print mt-10"><button type="button" data-testid="cma-back" class={BUTTON} onClick={() => goHead(prev)}>{F.form.back}</button></div>}
    </ModuleShell>
  </div>;
}

/** The sales with GST and the rate, the engine taking the GST out (C-1, point 1): the rate is the borrower's, never assumed. */
function GstParts({ given, onUse }: { given?: string[]; onUse: (total: string, parts: string[]) => void }) {
  const [vals, setVals] = useState<string[]>(given ?? ['', '']), [tried, setTried] = useState(false);
  const sum = gstSum(vals);
  const go = () => { setTried(true); if (sum.text && !sum.problem) onUse(sum.text, vals); };
  return <details data-testid="cma-gst" class="ans-fold mt-3" open={!!given?.length}>
    <summary>{F.gstOpen}</summary>
    <div class="mt-3 grid max-w-sm gap-3">
      {F.gstItems.map((label, i) => <TextField key={label} id={`fld-cma-gst-${i}`} label={label} unit={i ? '%' : '₹'} inputMode="decimal" value={vals[i] ?? ''}
        hint={F.gstUnder[i]} said={tried && sum.at === i ? sum.problem : undefined} invalid={tried && sum.at === i}
        onCommit={(t) => setVals((v) => { const n = [...v]; n[i] = t; return n; })} />)}
      <p class="flex items-baseline justify-between gap-3 text-base font-semibold text-ink"><span>= {F.gstTotal}</span>
        <output data-testid="cma-gst-total" aria-live="polite" class="num">{sum.total ?? '—'}</output></p>
      {tried && sum.problem && sum.at === undefined && <p role="alert" class="text-sm text-bad">{sum.problem}</p>}
      <div><button type="button" data-testid="cma-gst-use" class={MAIN} onClick={go}>{F.form.useTotal}</button></div>
    </div>
  </details>;
}
const gstSum = (parts: string[]): { text?: string; total?: string; problem?: string; at?: number } => {
  const total = amountOf(parts[0] ?? ''), rate = rateOf(parts[1] ?? '');
  if (total === undefined || total <= 0) return { problem: F.salesBad, at: 0 };
  if (rate === undefined) return { problem: F.gstRateBad, at: 1 };
  const r = withoutGst(total, rate);
  if ('needs' in r) return { problem: r.needs[0], at: rate < 0 || rate > 100 ? 1 : 0 };
  if ('blocked' in r) return { problem: r.blocked };
  if (r.sales > MOST) return { problem: F.tooLarge, at: 0 };
  return { text: tidyAmount(String(r.sales)), total: rs(r.sales) };
};

/** Under the sales box: last year's sales from the books, and what "without GST" means, drawn as one invoice. */
function SalesHelp({ s, fy }: { s: CmaState; fy: string }) {
  const last = amountOf(s.figures[LATEST].sales);
  return <div class="space-y-6">
    {last !== undefined && last > 0 && <p data-testid="cma-last-sales" class="text-base text-ink">{F.lastSales(fy, rs(last))}</p>}
    <figure data-testid="cma-gst-help" class="m-0 rounded-card border border-line bg-field px-4 py-3">
      <figcaption class="font-heading text-base font-semibold text-ink">{F.gstHelpTitle}</figcaption>
      <div aria-hidden="true" class="mt-3 flex h-9 overflow-hidden rounded-control text-sm font-semibold">
        <span class="flex items-center bg-ink px-3 text-canvas" style={{ width: `${(100 / 118) * 100}%` }}>{F.gstSale} ₹1,00,000</span>
        <span class="flex flex-1 items-center justify-center bg-ink/12 text-ink">{F.gstTax}</span>
      </div>
      <p class="mt-3 text-base text-ink text-pretty">{F.gstHelp}</p>
      <p class="mt-1 text-sm text-ink-muted text-pretty">{F.gstWhere}</p>
    </figure>
  </div>;
}

/** The three ways in, each one card: what it needs and what the borrower gets (C-1, point 3). */
function WayCards({ way, onPick }: { way: Way | ''; onPick: (w: Way) => void }) {
  return <div role="radiogroup" aria-labelledby="step-figures-h" class="grid gap-3">
    {F.ways.map((w) => <button key={w.value} id={`fld-cma-way-${w.value}`} type="button" role="radio" aria-checked={way === w.value} data-testid={`cma-way-${w.value}`}
      onClick={() => onPick(w.value)}
      class={`flex min-h-16 w-full items-start gap-4 rounded-card border px-4 py-3 text-left ${way === w.value ? 'border-ink bg-ink text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`}>
      <WayMark way={w.value} />
      <span><span class="block text-lg font-semibold">{w.title}</span><span class={`block text-base ${way === w.value ? 'text-canvas/85' : 'text-ink-muted'}`}>{w.line}</span></span>
    </button>)}
  </div>;
}

/** A mark for each way: a page read, boxes typed, a seedling. */
function WayMark({ way }: { way: Way }) {
  return <svg aria-hidden="true" viewBox="0 0 32 32" class="mt-1 size-8 shrink-0" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
    {way === 'read' ? <><path d="M8 4h11l6 6v18H8z" /><path d="M19 4v6h6" /><path d="M12 16h9M12 20h9M12 24h6" /></>
      : way === 'type' ? <><rect x="4" y="7" width="24" height="18" rx="2" /><path d="M9 13h4M9 19h4M17 13h6M17 19h6" /></>
      : <><path d="M16 28V15" /><path d="M16 17c0-5 4-8 9-8 0 5-4 8-9 8z" /><path d="M16 21c0-4-3-7-8-7 0 4 3 7 8 7z" /></>}
  </svg>;
}

/**
 * One book step (FLOW3, the step demo's ledger): its heads down the side and a box for each audited year shown, the year
 * said once over its column; on a phone each head over its boxes. The engine's subtotals close the step that completes
 * them (gross profit after the costs, net profit after interest and tax, what it owes and owns, what it has), and the last
 * says whether the two sides balance, compared, never made to balance. A box the engine refuses says why under it.
 */
function BookLedger({ s, update, step, years, fyOf, gaps, foot, children }: { s: CmaState; update: (f: (x: CmaState) => CmaState) => void; step: BookStop; years: YearId[];
  fyOf: (y: YearId) => string; gaps?: Gap[]; foot?: preact.ComponentChildren; children?: preact.ComponentChildren }) {
  const n = years.length;
  // The label sits beside its boxes only when the ledger's own width leaves it room (a container query, not the window's:
  // between the step bar and the rail the column is narrow on a wide screen too); else it stands over them, as on a phone.
  const W = n === 1 ? { cols: 'grid-cols-1 @md:grid-cols-[minmax(0,1fr)_10rem]', one: '@md:col-span-1', gap: 'hidden @md:block' }
    : n === 2 ? { cols: 'grid-cols-2 @min-[34rem]:grid-cols-[minmax(0,1fr)_repeat(2,9rem)]', one: '@min-[34rem]:col-span-1', gap: 'hidden @min-[34rem]:block' }
    : { cols: 'grid-cols-3 @min-[39rem]:grid-cols-[minmax(0,1fr)_repeat(3,8.5rem)]', one: '@min-[39rem]:col-span-1', gap: 'hidden @min-[39rem]:block' };
  const cols = W.cols;
  const row = `grid items-start gap-x-2 gap-y-1 ${cols}`;
  const whyAt = (y: YearId, h: HeadId) => gaps?.find((g) => g.year === y)?.why[h];
  const t = Object.fromEntries(years.map((y) => [y, subtotals(s, y)])) as Record<YearId, ReturnType<typeof subtotals>>;
  const sub = (label: string, pick: (y: YearId) => number | undefined, testid?: string) => <div data-testid={testid} class={`${row} mt-2 rounded-control bg-ink/4 px-2 py-2 text-base font-semibold text-ink`}>
    <span class={`col-span-full ${W.one}`}>{label}</span>{years.map((y) => { const v = pick(y);
      return <span key={y} data-testid={testid && `${testid}-${y}`} class="num text-right">{v === undefined ? '—' : rs(v)}</span>; })}</div>;
  return <div data-testid={`cma-ledger-${step}`} class="@container mt-6 max-w-[40rem]">
    <div aria-hidden="true" class={`${row} border-b border-line pb-2`}>
      <span class={W.gap} />{years.map((y) => <span key={y} class="text-right text-sm font-medium text-ink-muted">{F.fyHead(fyOf(y))}</span>)}
    </div>
    {headsOf(step).map((h) => { const head = HEADS.find((x) => x.id === h)!, hint = 'hint' in head ? head.hint : undefined;
      return <div key={h} class={`${row} border-b border-line py-3`}>
        <label for={`fld-cma-${years[n - 1]}-${h}`} class={`col-span-full self-center text-base text-ink ${W.one}`}>{head.label}
          {hint && <span class="block text-sm text-ink-muted">{hint}</span>}</label>
        {years.map((y) => { const why = whyAt(y, h);
          return <div key={y}><CellInput id={`fld-cma-${y}-${h}`} name={`${head.label}, ${fyOf(y)}`} value={s.figures[y][h]} onCommit={(v) => update((x) => cellInto(x, y, h, v))}
            tidy={tidyAmount} decimal invalid={!!why} wrong={why === 'below' ? F.whyBelow : F.whyUnread} /></div>; })}
      </div>; })}
    {step === 'b-cost' && sub(F.grossProfit, (y) => t[y].grossProfit)}
    {step === 'b-int' && sub(F.netProfit, (y) => t[y].netProfit, 'cma-books-np')}
    {step === 'b-trade' && sub(F.liabilitiesTotal, (y) => t[y].liabilities)}
    {step === 'b-current' && <>{sub(F.assetsTotal, (y) => t[y].assets)}
      <ul class="mt-3 space-y-1">{years.map((y) => { const d = t[y].differs, left = HEADS.filter((h) => !s.figures[y][h.id]?.trim()).length;
        return <li key={y} id={`cma-books-balance-${y}`} data-testid={y === LATEST ? 'cma-books-balance' : `cma-books-balance-${y}`} role="status" tabIndex={-1}
          class={`text-base font-medium outline-none ${d === undefined ? 'text-ink-muted' : !d ? 'text-ink' : 'text-bad'}`}>
          {n > 1 && <span class="font-semibold">{F.fyHead(fyOf(y))}: </span>}
          {d === undefined ? F.sidesWait(left) : !d ? F.balances(rs(t[y].assets as number)) : F.differs(rs(Math.abs(d)), d > 0)}
          {t[y].blocked && <span class="block text-sm text-bad">{t[y].blocked}</span>}</li>; })}</ul></>}
    {children}
    {foot}
  </div>;
}
