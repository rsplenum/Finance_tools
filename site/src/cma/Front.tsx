/**
 * The CMA page (NEW3, made two ways in by CMA2: Rahul's review C-1, points 2 to 5; D-UX-360). It opens empty (EMPTY1) on
 * what it answers and two ways in, as the estimate (`estimate/Worked.tsx`) and the DSCR. Simple asks a few questions one a
 * screen (`worked/Ask.tsx`): where the figures are (the audited statement read, last year typed, or no audited books
 * yet: three equal ways, none hidden), the books, the sales expected next year (with GST taken out by the engine when the
 * borrower's figure includes it, `engine/gst.ts`), and the limit today; then the reading, with what it leaves out.
 * Professional is the whole CMA on one page: every year, every figure, Forms I to VI and the files (`Cma.tsx`), on the
 * same answers. The years ahead follow the latest audited year's own shape in pencil (`engine/cma-ahead.ts`). Every
 * figure is the engine's (rule 12).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { inr } from '../../../engine/util';
import { yearName, type HeadId } from '../../../engine/cma';
import { withoutGst } from '../../../engine/gst';
import { CellInput, HINT, afterDraw, fine, useKept } from '../fields';
import { Ask, type AskParts, type AskQuestion, type Still } from '../worked/Ask';
import { Taking } from '../worked/Still';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { ProFields, proFieldsAt, proFieldsOn, useProWay, type ProField } from '../worked/ProFields';
import { FlowMark, type Flow } from '../worked/Flow';
import { AmountBars } from '../worked/Example';
import { FactLine, Fold, MAIN, QUIET, Reading, type FactShown } from '../worked/parts';
import { CmaCalculator } from './Cma';
import { ReadStatement, TypeOrNil } from './Read';
import { FULL, gapWords, gapsOf } from './gaps';
import { fitted, rulesFor, type CmaWay } from './choices';
import { first, isPencil, MOST, pencilCount, salesText, withAhead, type Pencil } from './ahead';
import { HEADS, amountOf, columnsOf, emptyState, preview, startYearOf, subtotals, tidyAmount, type CmaState } from './model';
import { ClientBand, ClientLink, useClientFor } from '../clients/ForClient';
import { booksOfCma, lowerFirst } from '../clients/books';
import { F } from './front-words';

const rs = (n: number) => `₹${inr(n)}`;
// What each box says back (the DSCR's class, dscr/worked.ts): not understood, below what it takes, or past the bound.
const saySales = (t: string) => { if (!t.trim()) return F.salesNil; const n = amountOf(t);
  return n === undefined ? F.salesBad : n <= 0 ? F.salesNil : n > MOST ? F.tooLarge : undefined; };
const sayToday = (t: string) => { if (!t.trim()) return undefined; const n = amountOf(t);
  return n === undefined ? F.todayBad : n < 0 ? F.todayNegative : n > MOST ? F.tooLarge : undefined; };
/** A rate as typed, "18" or "18%": the number, or undefined when it is not one. */
const rateOf = (t: string) => { const m = /^\s*(\d+(?:\.\d+)?)\s*%?\s*$/.exec(t); return m ? Number(m[1]) : undefined; };

type Way = CmaWay;
type Id = 'way' | 'books' | 'sales' | 'today';
type View = { at: 'intro' } | { at: 'ask'; i: number; single?: boolean } | { at: 'report' } | { at: 'pro' };
type Both = { s: CmaState; pencil: Pencil };
const LATEST = 'a3' as const;
const walkOf = (way?: Way): Id[] => (way === 'none' ? ['way', 'sales'] : ['way', 'books', 'sales', 'today']);
const typed = (s: CmaState) => HEADS.some((h) => s.figures[LATEST][h.id].trim());

export function CmaPage() {
  const blank = () => emptyState(startYearOf(new Date()));
  // The books and the pencil the page wrote in them are one state, so the pencil is always worked from the latest books.
  const [both, setBoth] = useState<Both>(() => ({ s: blank(), pencil: {} }));
  const { s, pencil } = both;
  const [way, setWay] = useState<Way | ''>('');
  const [view, setView] = useState<View>({ at: 'intro' });
  const [booksSaid, setBooksSaid] = useState(false);
  const [past, setPast] = useState<Both[]>([]);
  const [cleared, setCleared] = useState<Both & { way: Way | '' }>();
  const [gstParts, setGstParts] = useState<string[]>();
  const setPencil = (p: Pencil) => setBoth((b) => (p === b.pencil ? b : { ...b, pencil: p }));
  const latest = useRef(both); latest.current = both;
  // Every change the borrower makes is one step Undo takes back, Professional's too; the pencil the page writes is not.
  const setS = (f: CmaState | ((x: CmaState) => CmaState)) => {
    const prev = latest.current, n = typeof f === 'function' ? f(prev.s) : f;
    if (n === prev.s) return;
    latest.current = { ...prev, s: n };
    setPast((x) => [...x.slice(-19), prev]);
    setBoth((b) => (n === b.s ? b : { ...b, s: n }));
  };
  const setKept = (n: CmaState) => setBoth((b) => (n === b.s ? b : { ...b, s: n }));
  useKept('cma', s, setKept, blank());
  useKept('cma-pencil', pencil, setPencil, {});
  useKept('cma-way', way, setWay, '');
  // One walk for both ways (MODE1, ledger UX-20.4): Professional asks the same questions, each with what is assumed so far under it.
  const [proOn, setProOn] = useProWay('cma'), proBook = useRef(new Map<string, number>());
  // For a client (SUBS2): its name, its tax and its audited years from the card, under the same Undo; the books typed here go back on a tap.
  const cf = useClientFor<CmaState>('cma', s, setS, () => import('../clients/map-cma').then((m) => m.toCma), blank, booksOfCma);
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

  // FLOW1: the reading and the walk read the state as the first choice leaves it (`choices.ts`): with no audited books,
  // figures typed or carried from books before are never counted. The saved state keeps them, so choosing back restores them.
  const fit = useMemo(() => fitted(s, way, pencil), [s, way, pencil]);
  const shown = useMemo(() => (fit === s ? placed : withAhead(fit, {})), [fit, placed]);
  const ink = fit === s ? pencil : {};
  const books = !!shown.ahead;
  // The limit by the books never rests on the limit today (only the "today" row does), so the reading shows as soon as
  // the books are whole; the engine is run with today's limit as 0 only to reach it, and the "today" row is left out.
  const noToday = books && !fit.existingLimit.trim();
  const p = useMemo(() => preview(noToday ? { ...fit, existingLimit: '0' } : fit), [fit, noToday]);
  const walk = walkOf(way || undefined);
  const answered = (id: Id) => (id === 'way' ? !!way : id === 'books' ? typed(s) : id === 'sales' ? !!salesText(fit).trim() : !!s.existingLimit.trim());
  const gapOf = (w: Id[]) => w.findIndex((id) => !answered(id));

  // A draft kept for the tab: whole, it opens on its reading; partly answered, on the full page where every box shows.
  const woke = useRef(false);
  useEffect(() => {
    if (woke.current || view.at !== 'intro') return;
    if (JSON.stringify(s) !== JSON.stringify(blank())) { woke.current = true; setView({ at: (p.view && !p.needs.length) || (way && gapOf(walk) < 0) ? 'report' : 'pro' }); }
  }, [s, way]);

  // A new screen starts at its top, its heading taking the focus so a screen reader starts there too (as the estimate).
  const heading = useRef<HTMLHeadingElement>(null), firstDraw = useRef(true);
  useLayoutEffect(() => {
    if (firstDraw.current) { firstDraw.current = false; return; }
    scrollTo({ top: 0 });
    if (view.at !== 'ask') heading.current?.focus({ preventScroll: true });
  }, [view]);

  // Where the reader stands, for the flow's rules (`worked/Flow.tsx`, FLOW2).
  const flow: Flow = { tool: 'cma', at: view.at === 'intro' ? 'door' : view.at === 'ask' ? (view.single ? 'edit' : 'ask') : view.at === 'pro' ? 'form' : 'answer', way: view.at === 'pro' || (view.at === 'ask' && !view.single && proOn) ? 'pro' : 'simple',
    left: Math.max(p.needs.length, view.at === 'pro' ? 0 : walk.filter((x) => !answered(x)).length) };
  const WAYS = [['report', F.simple], ['pro', F.pro]] as const;
  const begin = (pro: boolean) => {
    setCleared(undefined);
    const gap = gapOf(walk);
    setView(gap < 0 ? { at: pro ? 'pro' : 'report' } : { at: 'ask', i: gap });
  };
  const startOver = () => { setCleared({ ...latest.current, way }); setPast([]); setBoth({ s: blank(), pencil: {} }); setWay(''); setGstParts(undefined); setView({ at: 'intro' }); };
  const undo = () => { const last = past[past.length - 1]; if (!last) return; setPast(past.slice(0, -1)); setBoth(last); };

  if (view.at === 'ask') {
    const id = walk[Math.min(view.i, walk.length - 1)];
    const back = () => (view.single ? setView({ at: 'report' }) : view.i === 0 ? setView({ at: 'intro' }) : setView({ at: 'ask', i: view.i - 1 }));
    const next = (w: Id[] = walk) => {
      if (view.single) { const gap = w.findIndex((x, k) => k > w.indexOf(id) && !answered(x)); setView(gap < 0 ? { at: 'report' } : { at: 'ask', i: gap, single: true }); return; }
      const at = w.indexOf(id);
      setView(at < w.length - 1 ? { at: 'ask', i: at + 1 } : { at: proOn ? 'pro' : 'report' });
    };
    const answer = (t: string, parts?: string[]) => {
      if (id === 'sales') { setGstParts(parts); update((x) => ({ ...x, figures: { ...x.figures, proj: { ...x.figures.proj, sales: tidyAmount(t) } } })); }
      if (id === 'today') update((x) => ({ ...x, existingLimit: t.trim() ? tidyAmount(t) : '0' }));
      next();
    };
    const fy = columnsOf(s.startYear).find((c) => c.id === LATEST)?.fy ?? '';
    const q = questionOf(id, s, pencil, way, fy);
    // The Professional fields (MODE1): the rules the year ahead is worked by, each shown once, where it first holds.
    const proAll: ProField[] = rulesFor(way, shown.ahead).map((r) => ({ id: r.id, what: r.what, shown: r.shown, reason: r.why }));
    const proRows = proOn && !view.single ? proFieldsAt(proBook.current, proAll, () => 0, view.i) : { own: [], carried: [] };
    // A year whose two sides differ waits on its screen: a lender takes no statement that does not balance (compared, never forced).
    const tb = id === 'books' ? subtotals(s, LATEST) : undefined;
    const off = !!tb?.differs;
    const body = id === 'way' ? (_: string) => <WayCards way={way} onPick={(w) => { setWay(w); const nw = walkOf(w);
        if (view.single) { const gap = nw.findIndex((x) => x !== 'way' && (x === 'books' ? !typed(s) : x === 'sales' ? !salesText(fitted(s, w, pencil)).trim() : x === 'today' && !s.existingLimit.trim())); setView(gap < 0 ? { at: 'report' } : { at: 'ask', i: gap, single: true }); }
        else setView({ at: 'ask', i: 1 }); }} />
      : id === 'books' ? (label: string) => <div>
        {way === 'read' ? <ReadStatement s={s} update={update} title={F.readTitle} asks /> : <div id="read"><BooksCard s={s} update={update} fy={fy} /></div>}
        <button type="button" data-testid="ask-next" class={`${MAIN} mt-6`} onClick={() => {
          if (off) {
            setBooksSaid(true); afterDraw(() => document.querySelector<HTMLElement>('[data-testid="cma-books-balance"]')?.focus()); return; }
          setBooksSaid(false); next(); }}>{label}</button>
        {booksSaid && off && <p data-testid="cma-books-fix" role="alert" class="mt-2 text-base font-medium text-bad">{F.booksFix}</p>}
      </div> : undefined;
    // The still screen (UX1b): the answers so far under the card, each a tap back to its question; beside them on a desktop,
    // the limit as the engine has it so far (by the books, else the first figure from sales alone), else what it waits on.
    const said: Record<Id, string | undefined> = {
      way: way ? F.ways.find((w) => w.value === way)?.title : undefined,
      books: typed(s) ? F.namedBooks : undefined,
      sales: amountOf(salesText(fit)) !== undefined ? rs(amountOf(salesText(fit))!) : undefined,
      today: s.existingLimit.trim() && amountOf(s.existingLimit) !== undefined ? rs(amountOf(s.existingLimit)!) : undefined,
    };
    const lim = books ? p.view?.limits.find((l) => l.key === 'limit') : undefined, one = lim ? undefined : first(fit, ink);
    const big = 'figure mt-2 block text-[2.75rem] leading-none text-ink';
    const still: Still = {
      names: walk.map((x) => F.named[x]),
      answers: walk.filter((x) => x !== id && said[x]).map((x) => ({ title: F.named[x], rows: [[F.named[x], said[x]!, x]] })),
      onRow: (x) => setView({ at: 'ask', i: walk.indexOf(x as Id) }),
      aside: <Taking pre="cma" head={F.taking} waits={lim || one ? undefined : F.takingWaits} needs={lim || one ? undefined : walk.filter((x) => !answered(x)).map((x) => ({ label: F.named[x], id: x }))}
        go={(x) => setView({ at: 'ask', i: walk.indexOf(x as Id) })}>
        {lim ? <p class="mt-1"><span class={big}>{lim.text}</span><span class="mt-3 block text-base text-ink-muted">{lim.label}</span></p>
          : one ? <p class="mt-1"><span class={big}>{rs(one.limit)}</span><span class="mt-3 block text-base text-ink-muted">{F.takingFirst}</span></p> : undefined}</Taking>,
      over: { label: F.over, go: startOver },
    };
    return <><FlowMark f={flow} /><Ask q={q} at={view.i + 1} of={walk.length} single={view.single} words={F.ask} onBack={back} still={still}
      mode={{ ways: WAYS, at: proOn ? 'pro' : 'report', label: F.modes, onPick: (at) => { if (at === 'pro') proFieldsOn(proBook.current, proAll, () => 0, view.i); setProOn(at === 'pro'); } }}
      pro={proOn && !view.single ? <ProFields key={id} pre="pro" fields={proRows.own} carried={proRows.carried} all={() => setView({ at: 'pro' })} /> : undefined}
      problem={(t) => (id === 'sales' ? saySales(t) : id === 'today' ? sayToday(t) : undefined)}
      reads={(t) => { const n = amountOf(t); return n !== undefined && t.replace(/[\s,₹]/g, '') !== String(n) ? rs(n) : undefined; }}
      parts={id === 'sales' ? GST_PARTS : undefined} body={body}
      help={id === 'sales' ? <SalesHelp s={s} fy={fy} /> : undefined}
      onAnswer={answer} /></>;
  }

  if (view.at === 'intro') {
    const card = 'flex min-h-12 w-full flex-col items-start rounded-card px-5 py-4 text-left';
    return <section data-testid="intro" aria-labelledby="cma-title" class="relative isolate pb-16 pt-6 sm:py-10"><FlowMark f={flow} />
      <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center lg:gap-x-16">
        <div class="flex min-h-[56svh] flex-col justify-center sm:min-h-0">
          <h1 id="cma-title" ref={heading} tabIndex={-1} class="max-w-[18ch] text-hero text-ink text-balance outline-none">{F.question}</h1>
          <p data-testid="intro-lead" class="mt-5 max-w-[34rem] text-lg text-ink-muted text-pretty sm:text-xl">{F.lead}</p>
          <p data-testid="kept-line" class="mt-2 max-w-prose text-sm text-pretty text-ink-muted">{F.kept}</p>
          <div role="group" aria-label="How to start" class="mt-9 grid max-w-[44rem] gap-3 sm:grid-cols-2">
            <button type="button" data-testid="start" class={`${card} bg-ink text-canvas hover:bg-ink/85`} onClick={() => { setProOn(false); begin(false); }}>
              <span class="text-lg font-semibold">{F.simple}</span><span class="mt-0.5 text-base">{F.simpleLine}</span></button>
            <button type="button" data-testid="start-pro" class={`${card} border border-line bg-surface text-ink hover:bg-ink/6`} onClick={() => { setProOn(true); begin(true); }}>
              <span class="text-lg font-semibold">{F.pro}</span><span class="mt-0.5 text-base text-ink-muted">{F.proLine}</span></button>
          </div>
          {cf.client || cf.lost ? <div class="mt-6"><ClientBand f={cf} /></div> : null}{!cf.client && cf.clients?.length ? <div class="mt-5 text-base"><ClientLink f={cf} /></div> : null}
          {cleared && <p role="status" class="mt-6 flex flex-wrap items-center gap-x-2 text-base text-ink-muted">{F.overDone}
            <button type="button" data-testid="pl-clear-undo" class={`${QUIET} -ml-1`} onClick={() => { setBoth({ s: cleared.s, pencil: cleared.pencil }); setWay(cleared.way); setCleared(undefined); setView({ at: 'pro' }); }}>{F.undo}</button></p>}
        </div>
        <div class="mt-10 lg:mt-0" aria-hidden="true"><CmaPicture s={s} /></div>
      </div>
    </section>;
  }

  const bar = <div>
    <FlowMark f={flow} /><ModeRow><ModeSwitch ways={WAYS} at={view.at === 'pro' ? 'pro' : 'report'} label={F.modes}
      onPick={(at) => { setProOn(at === 'pro'); if (at === 'report') begin(false); else setView({ at }); }} /></ModeRow>
    <h1 id="cma-title" ref={heading} tabIndex={-1} class="font-heading text-base font-semibold text-ink outline-none">{F.question}</h1>
  </div>;
  const nav = <nav aria-label={F.nav} class="mt-1 -ml-3 flex flex-wrap items-center">
    {past.length > 0 && <button type="button" data-testid="undo" class={QUIET} onClick={undo}>{F.undo}</button>}
    <button type="button" data-testid="pl-clear" class={QUIET} onClick={startOver}>{F.over}</button>
  </nav>;

  if (view.at === 'pro') {
    return <div data-testid="pro">{bar}{nav}<ClientBand f={cf} />{!cf.client && <div class="-mt-1 text-sm"><ClientLink f={cf} /></div>}
      <section id="more-options" aria-label={F.proLine} class="mt-6">
        <ReadStatement s={s} update={update} title={F.statement} />
        <div class="mt-6"><CmaCalculator s={s} setS={setS} inside way={way} ahead={placed.ahead} pencil={(y, h) => isPencil(s, pencil, y, h)} /></div>
      </section>
    </div>;
  }

  return <div data-testid="report">{bar}{nav}<ClientBand f={cf} />{!cf.client && <div class="-mt-1 text-sm"><ClientLink f={cf} /></div>}
    <Report s={fit} update={update} left={shown.needs ?? []} pencil={ink} p={p} noToday={noToday} books={books} way={way || 'none'} rules={rulesFor(way, shown.ahead)} gst={gstParts}
      ask={(id) => setView({ at: 'ask', i: Math.max(0, walk.indexOf(id as Id)), single: true })}
      toWay={(w) => { setWay(w); setView({ at: 'ask', i: 1 }); }} toPro={() => setView({ at: 'pro' })} />
  </div>;
}

/** The sales question, as the borrower would read it in the profit and loss account; the books' pencil in the box. */
function questionOf(id: Id, s: CmaState, pencil: Pencil, way: Way | '', fy: string): AskQuestion {
  switch (id) {
    case 'way': return { id, question: F.wayQ, hint: F.wayHint, value: '' };
    case 'books': return way === 'type' ? { id, question: F.typeQ(fy), hint: F.typeHint, value: '' } : { id, question: F.readQ, hint: F.readHint, value: '' };
    case 'sales': {
      const pen = isPencil(s, pencil, 'proj', 'sales');
      return { id, question: F.salesQ, hint: pen ? F.salesFromBooks(`₹${salesText(s)}`) : F.salesAskHint, value: salesText(s), unit: '₹', inputMode: 'decimal' };
    }
    case 'today': return { id, question: F.todayQ, hint: F.todayAskHint, value: s.existingLimit, unit: '₹', inputMode: 'decimal', none: true };
  }
}

/** The sales with GST and the rate, the engine taking the GST out (C-1, point 1): the rate is the borrower's, never assumed. */
const GST_PARTS: AskParts = {
  open: F.gstOpen, close: F.gstClose, items: F.gstItems, under: F.gstUnder, units: ['₹', '%'], signs: ['', 'at'], totalSign: '=', totalLabel: F.gstTotal,
  sum: (parts) => {
    const total = amountOf(parts[0] ?? ''), rate = rateOf(parts[1] ?? '');
    if (total === undefined || total <= 0) return { problem: F.salesBad, at: 0 };
    if (rate === undefined) return { problem: F.gstRateBad, at: 1 };
    const r = withoutGst(total, rate);
    if ('needs' in r) return { problem: r.needs[0], at: rate < 0 || rate > 100 ? 1 : 0 };
    if ('blocked' in r) return { problem: r.blocked };
    if (r.sales > MOST) return { problem: F.tooLarge, at: 0 };
    return { text: tidyAmount(String(r.sales)), total: rs(r.sales) };
  },
};

/** Under the sales question: last year's sales from the books, and what "without GST" means, drawn as one invoice. */
function SalesHelp({ s, fy }: { s: CmaState; fy: string }) {
  const last = amountOf(s.figures[LATEST].sales);
  return <div class="space-y-6">
    {last !== undefined && last > 0 && <p data-testid="cma-last-sales" class="text-base text-ink">{F.lastSales(fy, rs(last))}</p>}
    <figure data-testid="cma-gst-help" class="m-0 rounded-card bg-surface p-4">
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
  const box = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => { if (fine()) box.current?.focus({ preventScroll: true }); }, []);
  return <div role="radiogroup" aria-labelledby="ask-q" class="grid gap-3">
    {F.ways.map((w, i) => <button key={w.value} ref={i === 0 ? box : undefined} type="button" role="radio" aria-checked={way === w.value} data-testid={`cma-way-${w.value}`}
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

/** Last audited year typed on one card: the profit and loss, then both sides of the balance sheet, each with the engine's
 * subtotals as they come, and whether the sides balance (compared, never made to balance). */
function BooksCard({ s, update, fy }: { s: CmaState; update: (f: (x: CmaState) => CmaState) => void; fy: string }) {
  const t = subtotals(s, LATEST), wrap = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (fine()) wrap.current?.querySelector('input')?.focus({ preventScroll: true }); }, []);
  const set = (h: HeadId, v: string) => update((x) => ({ ...x, figures: { ...x.figures, [LATEST]: { ...x.figures[LATEST], [h]: v } } }));
  const rows = (ids: readonly (typeof HEADS)[number][]) => ids.map((h) => { const id = `fld-cma-${LATEST}-${h.id}`;
    return <div key={h.id} class="flex min-h-12 items-center gap-3 border-b border-line py-1">
      <label for={id} class="flex-1 text-base text-ink">{h.label}</label>
      <div class="w-40 shrink-0"><CellInput id={id} name={`${h.label}, ${fy}`} value={s.figures[LATEST][h.id]} onCommit={(v) => set(h.id as HeadId, v)} tidy={tidyAmount} decimal /></div>
    </div>; });
  const sub = (label: string, n?: number, testid?: string) => <div data-testid={testid} class="flex min-h-11 items-center justify-between gap-4 bg-ink/6 px-3 py-1 text-base font-semibold text-ink">
    <span>{label}</span><span class="tabular-nums">{n === undefined ? '—' : rs(n)}</span></div>;
  const ii = HEADS.filter((h) => h.form === 'II'), iii = HEADS.filter((h) => h.form === 'III');
  const owe = iii.slice(0, iii.findIndex((h) => h.id === 'netBlock')), own = iii.slice(owe.length);
  const d = t.differs;
  return <div ref={wrap} data-testid="cma-books" class="space-y-8">
    <section aria-labelledby="cma-books-pl"><h2 id="cma-books-pl" class="font-heading text-lg font-semibold text-ink">{F.pl}, {fy}</h2>
      <div class="mt-2">{rows(ii)}</div>{sub(F.grossProfit, t.grossProfit)}{sub(F.netProfit, t.netProfit, 'cma-books-np')}</section>
    <section aria-labelledby="cma-books-bs"><h2 id="cma-books-bs" class="font-heading text-lg font-semibold text-ink">{F.bs}, {fy}</h2>
      <h3 class="mt-3 text-base font-semibold text-ink-muted">{F.liabilities}</h3><div>{rows(owe)}</div>{sub(F.liabilities, t.liabilities)}
      <h3 class="mt-5 text-base font-semibold text-ink-muted">{F.assets}</h3><div>{rows(own)}</div>{sub(F.assets, t.assets)}
      <p data-testid="cma-books-balance" role="status" tabIndex={-1} class={`mt-3 text-base font-medium outline-none ${d === undefined ? 'text-ink-muted' : !d ? 'text-ink' : 'text-bad'}`}>
        {d === undefined ? F.sidesWait(HEADS.filter((h) => !s.figures[LATEST][h.id]?.trim()).length) : !d ? F.balances(rs(t.assets as number)) : F.differs(rs(Math.abs(d)), d > 0)}</p>
      {t.blocked && <p class="mt-1 text-sm text-bad">{t.blocked}</p>}
    </section>
  </div>;
}

/** The CMA at a glance: five years side by side (audited solid, the estimate dashed, the projection light) and the six
 * forms drawn from them (C-1, point 5: text and graphics together). */
function CmaPicture({ s }: { s: CmaState }) {
  const cols = columnsOf(s.startYear);
  const look = (k: string) => (k === 'audited' ? 'bg-ink text-canvas' : k === 'estimate' ? 'border-2 border-dashed border-ink text-ink' : 'bg-ink/12 text-ink');
  return <figure data-testid="cma-picture" class="m-0">
    <div class="grid grid-cols-5 gap-1.5">{cols.map((c) => <div key={c.id} class={`flex min-h-16 flex-col justify-end rounded-control p-1.5 sm:p-2 ${look(c.kind)}`}>
      {/* RC-4: five tiles at 390 px are too narrow for "2023-24" whole, so a phone shows "23-24"; a screen reader hears the year whole. */}
      <span aria-hidden="true" class="text-sm font-semibold tabular-nums sm:hidden">{c.fy.slice(2)}</span>
      <span class="sr-only text-sm font-semibold tabular-nums sm:not-sr-only">{c.fy}</span></div>)}</div>
    {/* FLOW1: each kind said once, under its run of years (the three audited share one word), never on every tile. */}
    <div class="mt-1 grid grid-cols-5 gap-1.5 text-xs text-ink-muted">{cols.filter((c, i) => i === 0 || cols[i - 1].kind !== c.kind).map((c) => {
      const n = cols.filter((x) => x.kind === c.kind).length;
      return <span key={c.kind} style={{ gridColumn: `span ${n} / span ${n}` }} class={n > 1 ? 'border-t border-line pt-0.5 text-center' : 'pt-0.5'}>{F.yearKinds[c.kind]}</span>; })}</div>
    <div aria-hidden="true" class="mx-auto my-2 h-5 w-px bg-line" />
    <ol class="grid grid-cols-2 gap-1.5 sm:grid-cols-3">{F.formNames.map((n, i) => <li key={n} class="rounded-control border border-line bg-surface p-2">
      <span class="block text-xs font-semibold text-ink-muted">Form {['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</span><span class="block text-sm text-ink">{n}</span></li>)}</ol>
  </figure>;
}

function Report({ s, update, left: why, pencil, p, noToday, books, way, rules, gst, ask, toWay, toPro }: {
  s: CmaState; update: (f: (s: CmaState) => CmaState) => void; left: string[]; pencil: Pencil; p: ReturnType<typeof preview>; noToday: boolean; books: boolean; way: Way; rules: ReturnType<typeof rulesFor>; gst?: string[];
  ask: (id: string) => void; toWay: (w: Way) => void; toPro: () => void;
}) {
  const v = p.view, one = first(s, pencil), left = pencilCount(s, pencil), last = v?.limits.find((l) => l.key === 'limit');
  const fy = v?.years.at(-1)?.replace(/ \(.*$/, '') ?? '';
  // CMA3: when the need is above ₹5 crore the turnover method is not the lender's, whatever the limit (nil included): the
  // figure is the method's, the reading provisional. The engine decides (Cma.aboveLine); the page never tests a figure.
  const above = v?.aboveNeed;
  const sales = amountOf(salesText(s)), today = amountOf(s.existingLimit);
  const facts: FactShown[] = [
    ...(sales !== undefined ? [{ id: 'sales', kind: isPencil(s, pencil, 'proj', 'sales') ? 'example' as const : 'ink' as const, text: rs(sales), before: 'Sales next year of ', after: gst?.length ? ' without GST (GST taken out)' : ' without GST', spoken: `Sales next year, ${rs(sales)}. Change` }] : []),
    { id: 'way', kind: 'ink', text: F.factWay[way], before: ', from ', spoken: `From ${F.factWay[way]}. Change` },
    ...(books && today !== undefined ? [{ id: 'today', kind: 'ink' as const, text: rs(today), before: ', and a limit today of ', spoken: `Limit today, ${rs(today)}. Change` }] : []),
  ];
  facts[facts.length - 1] = { ...facts[facts.length - 1], after: `${facts[facts.length - 1].after ?? ''}.` };
  // Before the limit by the books: what the books still lack, in every audited year holding figures (the engine works
  // the CMA only once each is whole), named and asked here, a box and a Nil each, up to six, so a statement read and
  // confirmed finishes on this page; else what the engine says it waits for (Orchestrator 22's walk of cb2725c).
  const gaps = way !== 'none' && !(books && v && last) ? gapsOf(s) : undefined;
  const said = gaps?.length ? gapWords(gaps, (h) => lowerFirst(FULL[h]), F.nFigures) : undefined;
  const asked = said && said.n <= 6 ? gaps : undefined;
  // A year asked in the card is not named again in the list beside it (said once).
  const inCard = (n: string) => !!asked?.some((g) => n.startsWith(`${yearName(g.fy, 'audited')}:`));
  const needs = books ? [...(noToday ? [F.todayNeed] : []), ...p.needs.filter((n) => !inCard(n))] : [];
  const off = books ? p.needs[0] : why[0];
  const leaves = way === 'none' ? F.firstLeavesNone : !gaps ? F.firstLeaves : said ? F.firstGaps(said.years, said.what) : off ? F.firstOff(off) : F.firstLeaves;
  return <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-x-16">
    <div class="mt-6" aria-live="polite">
      {v && last && books ? <Reading q={F.asked} state={above ? 'wait' : last.n > 0 ? 'carries' : 'cannot'} pencil={left > 0}
        text={above ? (last.n > 0 ? F.readingAbove(last.text, fy, above) : F.readingAboveNil(fy, above)) : last.n > 0 ? F.reading(last.text, fy) : F.readingNil(fy)} banker={F.banker}>
        {left > 0 && <p data-testid="cma-pencil" class={`${HINT} mt-3`}>{F.pencil(left)}</p>}
        {above && <p data-testid="cma-above" class={`${HINT} mt-1`}>{F.above}</p>}
        <div class="mt-6 max-w-xl lg:max-w-none"><AmountBars unit={F.sampleNote} rows={v.limits.filter((l) => !(noToday && l.key === 'today')).map((l) => ({ ...l, testid: `cma-front-${l.key}` }))} /></div>
      </Reading>
      : one ? <Reading q={F.asked} state="wait" pencil text={one.aboveLine ? F.firstAbove(rs(one.limit), rs(one.need)) : F.firstReading(rs(one.limit))} banker={F.firstBanker(rs(one.need), rs(one.margin))}>
        <p data-testid="cma-first-leaves" class={`${HINT} mt-3`}>{leaves}</p>
        {one.aboveLine && <p data-testid="cma-above" class={`${HINT} mt-1`}>{F.above}</p>}
        <div class="mt-6 max-w-xl lg:max-w-none"><AmountBars unit={F.sampleNote} rows={[
          { key: 'need', label: 'Working capital needed, 25% of sales', n: one.need, text: rs(one.need) },
          { key: 'margin', label: 'Yours, 5% of sales', n: one.margin, text: rs(one.margin) },
          { key: 'limit', label: 'The bank’s, the rest', n: one.limit, text: rs(one.limit), main: true },
        ]} /></div>
      </Reading>
      : <p data-testid="reading-wait" role="status" class="text-lg text-ink-muted">{F.waitSales}</p>}
    </div>
    <div class="mt-8 lg:mt-6">
      <FactLine facts={facts} label={F.facts} onTap={ask} />
      {needs.length > 0 && <div data-testid="cma-front-needs" class="mt-8">
        <h2 class="font-heading text-lg font-semibold text-ink">{F.stillTitle}</h2>
        <p class="text-sm text-ink-muted">{F.stillSub(needs.length)}</p>
        <ul class="mt-3 flex flex-wrap gap-2">{needs.slice(0, 6).map((n) => <li key={n} class="rounded-full bg-ink/6 px-3 py-1.5 text-sm text-ink">{n}</li>)}
          {needs.length > 6 && <li class="px-1 py-1.5 text-sm text-ink-muted">{F.andMore(needs.length - 6)}</li>}</ul>
        <button type="button" data-testid="cma-fill-pro" class={`${QUIET} -ml-3 mt-2`} onClick={toPro}>{F.fillIn}</button>
      </div>}
      {asked && <div data-testid="cma-books-gaps" class="mt-8 rounded-card bg-surface p-5">
        <h2 class="font-heading text-lg font-semibold text-ink">{F.gapsTitle(asked.length === 1 ? asked[0].fy : undefined)}</h2>
        <p class="mt-1 text-base text-ink-muted text-pretty">{F.gapsLine(way === 'read' && !asked.some((g) => Object.keys(g.why).length), said!.n)}</p>
        {asked.map((g) => <div key={g.year} data-testid={`cma-gaps-${g.year}`}>
          {asked.length > 1 && <h3 class="mt-4 text-sm font-semibold text-ink">{g.fy}</h3>}
          <ul class="mt-1 divide-y divide-line">{g.heads.map((h) => <TypeOrNil key={h} id={`cma-gap-${g.year}-${h}`} label={FULL[h]} fy={g.fy} value={s.figures[g.year][h]} why={g.why[h]}
            put={(t) => update((x) => ({ ...x, figures: { ...x.figures, [g.year]: { ...x.figures[g.year], [h]: t } } }))} />)}</ul>
        </div>)}
      </div>}
      {!books && !asked && <div data-testid="cma-books-next" class="mt-8 rounded-card bg-surface p-5">
        <h2 class="font-heading text-lg font-semibold text-ink">{F.books}</h2>
        <p class="mt-1 text-base text-ink-muted text-pretty">{F.booksLine}</p>
        <div class="mt-3 -ml-3 flex flex-wrap gap-1">
          <button type="button" data-testid="cma-to-read" class={QUIET} onClick={() => toWay('read')}>{F.toRead}</button>
          <button type="button" data-testid="cma-to-type" class={QUIET} onClick={() => toWay('type')}>{F.toType}</button>
        </div>
      </div>}
    </div>
    <div class="mt-10 lg:col-span-2">
      {v && v.flags.length > 0 && <section data-testid="cma-front-flags" id="cma-flags" aria-labelledby="cma-flags-h" class="mb-10 border-t border-line pt-6">
        <h2 id="cma-flags-h" class="font-heading text-xl font-semibold text-ink">{F.flagsTitle}</h2>
        <ul class="mt-2 list-disc pl-5 text-base text-ink">{v.flags.map((f) => <li key={f}>{f}</li>)}</ul>
      </section>}
      <section data-testid="cma-to-pro-card" aria-labelledby="cma-card-h" class="grid gap-6 rounded-card border border-line p-5 sm:p-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-center">
        <div><h2 id="cma-card-h" class="font-heading text-xl font-semibold text-ink">{F.cmaCard}</h2>
          <p class="mt-1 text-base text-ink-muted text-pretty">{F.cmaLine}</p>
          <button type="button" data-testid="to-pro" class={`${MAIN} mt-4`} onClick={toPro}>{F.cmaGo}</button></div>
        <div aria-hidden="true"><CmaPicture s={s} /></div>
      </section>
      {books && rules.length > 0 && <div data-testid="cma-front-assumed" class="mt-10"><Fold id="cma-assumed-ahead" title={F.assumedTitle} sub={F.aheadSub}>
        <dl class="text-base">{rules.map((r) => <div key={r.id} class="grid gap-x-4 border-b border-line py-2 sm:grid-cols-[14rem_1fr]">
          <dt class="font-medium text-ink">{r.what}</dt><dd class="text-ink">{r.shown}<span class="block text-sm text-ink-muted">{r.why}</span></dd></div>)}</dl>
      </Fold></div>}
    </div>
  </div>;
}
