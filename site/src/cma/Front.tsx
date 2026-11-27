/**
 * NEW3: the CMA page from one fact, then from the audited statement (docs/WORKED-PAGE.md §7, docs/PATTERNS.md). It opens
 * empty (EMPTY1): one question, the sales expected next year, and from it the first limit, marked with what it leaves out.
 * Then the audited statement, read and confirmed figure by figure with its page and line (Read.tsx); the years ahead
 * follow the latest audited year's own shape in pencil (`engine/cma-ahead.ts`); the whole CMA, Forms I to VI and the files
 * sit under the page's one More options, "For professionals". Every figure is the engine's (rule 12).
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { inr } from '../../../engine/util';
import { AHEAD } from '../../../engine/cma-ahead';
import { TURNOVER } from '../../../engine/cma';
import { HINT, MoreOptions, Section, TextField, useKept } from '../fields';
import { AmountBars } from '../worked/Example';
import { Reading, QUIET } from '../worked/parts';
import { CmaCalculator } from './Cma';
import { ReadStatement } from './Read';
import { first, isPencil, MOST, pencilCount, salesText, withAhead, type Pencil } from './ahead';
import { amountOf, emptyState, preview, startYearOf, tidyAmount, type CmaState } from './model';
import { F } from './front-words';

const rs = (n: number) => `₹${inr(n)}`;
// What each box says back (the DSCR's class, dscr/worked.ts): not understood, below what it takes, or past the bound.
const saySales = (t: string) => { if (!t.trim()) return undefined; const n = amountOf(t);
  return n === undefined ? F.salesBad : n <= 0 ? F.salesNil : n > MOST ? F.tooLarge : undefined; };
const sayToday = (t: string) => { if (!t.trim()) return undefined; const n = amountOf(t);
  return n === undefined ? F.todayBad : n < 0 ? F.todayNegative : n > MOST ? F.tooLarge : undefined; };
type Update = (f: (s: CmaState) => CmaState) => void;

export function CmaPage() {
  const blank = () => emptyState(startYearOf(new Date()));
  // The books and the pencil the page wrote in them are one state, so the pencil is always worked from the latest books.
  const [both, setBoth] = useState<{ s: CmaState; pencil: Pencil }>(() => ({ s: blank(), pencil: {} }));
  const { s, pencil } = both;
  const setS = (f: CmaState | ((x: CmaState) => CmaState)) => setBoth((b) => { const n = typeof f === 'function' ? f(b.s) : f; return n === b.s ? b : { ...b, s: n }; });
  const setPencil = (p: Pencil) => setBoth((b) => (p === b.pencil ? b : { ...b, pencil: p }));
  useKept('cma', s, setS, blank());
  useKept('cma-pencil', pencil, setPencil, {});
  const update: Update = (f) => setS(f);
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

  const books = !!placed.ahead;
  // The limit by the books never rests on the limit today (only the "today" row does), so the reading shows as soon as
  // the books are whole; the engine is run with today's limit as 0 only to reach it, and the "today" row is left out.
  const noToday = books && !s.existingLimit.trim();
  const one = first(s, pencil), p = useMemo(() => preview(noToday ? { ...s, existingLimit: '0' } : s), [s, noToday]), v = p.view;
  const left = pencilCount(s, pencil), last = v?.limits.find((l) => l.key === 'limit');
  const salesPencil = isPencil(s, pencil, 'proj', 'sales');
  const fy = v?.years.at(-1)?.replace(/ \(.*$/, '') ?? '';
  // Above ₹5 crore of limit the turnover method is not the lender's: the figure is the method's, the reading provisional.
  const above = !!last && last.n > TURNOVER.maxLimit, salesSaid = saySales(salesText(s)), todaySaid = sayToday(s.existingLimit);

  return <div data-testid="cma-front">
    <h2 class="sr-only">{F.question}</h2>
    <section id="door" aria-label={F.question} class="max-w-md">
      <TextField id="fld-cma-sales" label={F.salesLabel} hint={salesPencil ? F.salesPencil : F.salesHint} unit="₹" inputMode="decimal"
        value={salesText(s)} tidy={tidyAmount} invalid={!!salesSaid} said={salesSaid}
        onCommit={(t) => update((x) => ({ ...x, figures: { ...x.figures, proj: { ...x.figures.proj, sales: t } } }))} />
    </section>

    {/* The reading: from the one fact first, then from the books once the CMA is whole. */}
    <div class="mt-10" aria-live="polite">
      {v && last ? <Reading state={above ? 'wait' : last.n > 0 ? 'carries' : 'cannot'} pencil={left > 0}
        text={above ? F.readingAbove(last.text, fy) : last.n > 0 ? F.reading(last.text, fy) : F.readingNil(fy)} banker={F.banker}>
        {left > 0 && <p data-testid="cma-pencil" class={`${HINT} mt-3`}>{F.pencil(left)}</p>}
        {above && <p data-testid="cma-above" class={`${HINT} mt-1`}>{F.above}</p>}
        <div class="mt-6 max-w-xl"><AmountBars unit={F.sampleNote} rows={v.limits.filter((l) => !(noToday && l.key === 'today')).map((l) => ({ ...l, testid: `cma-front-${l.key}` }))} /></div>
      </Reading>
      : one && <Reading state="wait" pencil text={one.aboveMethod ? F.firstAbove(rs(one.limit)) : F.firstReading(rs(one.limit))} banker={F.firstBanker(rs(one.need), rs(one.margin))}>
        <p data-testid="cma-first-leaves" class={`${HINT} mt-3`}>{F.firstLeaves}</p>
        {one.aboveMethod && <p data-testid="cma-above" class={`${HINT} mt-1`}>{F.above}</p>}
        <div class="mt-6 max-w-xl"><AmountBars unit={F.sampleNote} rows={[
          { key: 'need', label: 'Working capital needed, 25% of sales', n: one.need, text: rs(one.need) },
          { key: 'margin', label: 'Yours, 5% of sales', n: one.margin, text: rs(one.margin) },
          { key: 'limit', label: 'The bank’s, the rest', n: one.limit, text: rs(one.limit), main: true },
        ]} /></div>
      </Reading>}
    </div>

    {/* The next step: the books. Shown once there is a first figure, or straight away to whoever starts from them. */}
    <ReadStatement s={s} update={update} title={F.statement} />
    <a href="#more-options" class={`${QUIET} mt-2 -ml-3`} data-testid="cma-to-grid"
      onClick={() => { const d = document.getElementById('more-options'); if (d instanceof HTMLDetailsElement) d.open = true; }}>{F.orType}</a>

    {books && <section class="mt-10 max-w-md" aria-label={F.todayLabel}>
      <TextField id="fld-cma-today" label={F.todayLabel} hint={F.todayHint} unit="₹" inputMode="decimal" value={s.existingLimit}
        tidy={tidyAmount} invalid={!!todaySaid} said={todaySaid}
        onCommit={(existingLimit) => update((x) => ({ ...x, existingLimit }))} />
    </section>}

    {books && (p.needs.length > 0 || noToday) && <div data-testid="cma-front-needs"><Section id="cma-needs" title={F.needsTitle}>
      <ul class="mt-2 list-disc pl-5 text-sm text-ink">{[...(noToday ? [F.todayNeed] : []), ...p.needs].map((n) => <li key={n}>{n}</li>)}</ul>
    </Section></div>}

    {v && v.flags.length > 0 && <div data-testid="cma-front-flags"><Section id="cma-flags" title={F.flagsTitle}>
      <ul class="mt-2 list-disc pl-5 text-sm text-ink">{v.flags.map((f) => <li key={f}>{f}</li>)}</ul>
    </Section></div>}

    {books && <div data-testid="cma-front-assumed"><Section id="cma-assumed-ahead" title={F.assumedTitle}>
      <dl class="mt-2 text-sm">{AHEAD.rules.map((r) => <div key={r.id} class="grid gap-x-4 border-b border-line py-2 sm:grid-cols-[14rem_1fr]">
        <dt class="font-medium text-ink">{r.what}</dt><dd class="text-ink">{r.shown}<span class="block text-ink-muted">{r.why}</span></dd></div>)}</dl>
    </Section></div>}

    <MoreOptions what={F.more}>
      <CmaCalculator s={s} setS={setS} inside pencil={(y, h) => isPencil(s, pencil, y, h)} />
    </MoreOptions>
  </div>;
}
