/**
 * The answer as question blocks (ANSWER2a, D-UX-415): the parts every tool's answer is set down with. A block is a
 * question and its answer as one heading, then the one form that reads fastest for it: a sentence, a picture of the
 * years, the lender's tests as rows, the paper as a sheet. Each thing is said once.
 *
 * These parts decide nothing: every sentence, figure, pass or fail and its order is handed in from the tool's story
 * (the DSCR's: `dscr/answer.ts`). Nothing is worked here but each bar's place on the scale.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { YearRow } from '../YearChart';
import { keepYears, yearsIn } from '../../fields';

type State = 'carries' | 'short' | 'cannot' | 'wait';

/** A question and its answer, the block's heading. The first is the page's answer: its one word set large. */
export function Asked(p: {
  id: string; q: string; word?: string; a?: ComponentChildren; first?: boolean; state?: State; testid?: string;
  /** Under the heading, for a screen reader alone: the answer as one plain sentence, said again when it changes. */
  spoken?: string; pencil?: boolean; children?: ComponentChildren; class?: string;
}) {
  const bad = p.state === 'short' || p.state === 'cannot';
  return <section data-testid={p.testid ?? p.id} data-ask={p.first ? 'first' : ''} data-state={p.state} aria-labelledby={`${p.id}-h`} tabIndex={-1} class={`ans ${p.class ?? ''}`}
    {...(p.first ? { 'data-answer': true, 'data-pencil': p.pencil ? '' : undefined } : {})}>
    <h2 id={`${p.id}-h`} class="ans-qa">
      <span class="ans-q">{p.q}</span>{' '}
      <span class="ans-a">{p.word && <b class={bad ? 'text-bad' : undefined}>{p.word}</b>}{p.word && p.a ? ' ' : ''}{p.a && yearsIn(p.a)}</span>
    </h2>
    {p.spoken !== undefined && <p data-testid={`${p.testid ?? p.id}-text`} role="status" class="sr-only">{p.spoken}</p>}
    {p.children}
  </section>;
}

/** Brings a block into view and gives it the focus: the answer after a fix, the paper from the next step. */
export function toBlock(id: string) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = document.getElementById(`${id}-h`)?.closest<HTMLElement>('section');
    if (!el) return;
    el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.focus({ preventScroll: true });
  }));
}

const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
/** "2027-28" in a narrow column is "27-28": the same year, never a different label. */
const brief = (fy: string) => fy.replace(/^\d\d(\d\d-\d\d)$/, '$1');
/** Columns in a row: as many rows as keep each year wide enough to read, the years shared evenly between them. */
const perRow = (n: number, cap: number) => Math.ceil(n / Math.ceil(n / cap));

/**
 * The years as one picture: a column a year on one rupee scale. The cash for the loan is the open box, what the loan
 * takes the solid one inside it, the benchmark a line across (benchmark × what the loan takes); a red hatch only where
 * the cash stops short of the line. Under each column, the year's ratio and the year. Past ten years the columns wrap
 * into rows on a phone, so labels never touch; the scale stays one.
 */
export function Columns(p: { rows: YearRow[]; low?: string; level?: number; label: string }) {
  const lv = p.level !== undefined && Number.isFinite(p.level) ? p.level : undefined;
  const top = Math.max(1, ...p.rows.map((r) => Math.max(r.cash, r.due, lv !== undefined ? lv * r.due : 0))) * 1.04;
  const f = (n: number) => Math.min(1, Math.max(0, n) / top), n = p.rows.length;
  return <div class="ans-years-box"><ol data-testid="years-chart" aria-label={p.label} data-many={n > 6 || undefined}
    class="ans-years" style={{ '--per': perRow(n, 10), '--wide': perRow(n, 16) }}>
    {p.rows.map((r, i) => {
      const need = lv !== undefined && r.due > 0 ? lv * r.due : undefined, gap = need !== undefined && r.below ? Math.max(0, f(need) - f(r.cash)) : 0;
      return <li key={r.key} data-testid={`yearbar-${r.key}`} aria-label={r.spoken} title={r.spoken}
        data-low={r.label === p.low && !r.key.startsWith('past-') || undefined} data-bad={r.below || undefined} data-part={r.part || undefined} data-past={r.key.startsWith('past-') || undefined}>
        {/* "Pro forma" and "Projected" once each, over the first of their years (FLOW1 point 4); the spoken label keeps them. */}
        {r.group && r.group !== p.rows[i - 1]?.group && <span aria-hidden="true" data-testid="yeargroup" class="ans-group">{r.group}</span>}
        <div aria-hidden="true" class="ans-plot">
          <i class="ans-cash" style={{ height: pct(f(r.cash)) }} />
          <i class="ans-due" style={{ height: pct(f(r.due)) }} />
          {gap > 0 && <i class="ans-gap" style={{ bottom: pct(f(r.cash)), height: pct(gap) }} />}
          {need !== undefined && <i class="ans-mark" style={{ bottom: pct(f(need)) }} />}
        </div>
        <div aria-hidden="true" class="ans-lab">
          <span class="figure ans-n">{r.below && <span class="sr-only">below </span>}{r.ratio ?? '–'}</span>
          <span class="ans-fy">{n > 6 ? brief(r.label) : r.label}</span>
        </div>
      </li>;
    })}
  </ol></div>;
}

/** The picture's key, said with the lowest year's own figures: each swatch names itself once, with its amount. */
export function Key(p: { title: string; rows: { kind: 'cash' | 'due' | 'mark' | 'gap'; label: string; value?: string; bad?: boolean }[] }) {
  return <div data-testid="years-key" class="ans-key">
    <p id="years-key-t" class="ans-key-t">{keepYears(p.title)}</p>
    <dl aria-labelledby="years-key-t" class="contents">{p.rows.map((r) => <div key={r.kind} class="contents">
      <dt class="flex items-center gap-2"><span aria-hidden="true" class={`ans-sw ans-sw-${r.kind}`} />{r.label}</dt>
      <dd class={`text-right tabular-nums ${r.bad ? 'font-semibold text-bad' : ''}`}>{r.value ?? ''}</dd>
    </div>)}</dl>
  </div>;
}

/** A few figures that belong beside the picture, a quiet line each: the name, then the engine's figure. */
export function Facts(p: { title: string; rows: { id: string; label: string; value: string }[]; tid?: (id: string) => string }) {
  return <div data-testid="facts" class="ans-key">
    <p id="facts-t" class="ans-key-t">{p.title}</p>
    <dl aria-labelledby="facts-t" class="contents">{p.rows.map((r) => <div key={r.id} class="contents">
      <dt>{r.label}</dt>
      <dd data-testid={p.tid?.(r.id) ?? r.id} class="text-right tabular-nums">{keepYears(r.value)}</dd>
    </div>)}</dl>
  </div>;
}

/** The lender's tests as rows: what is tested, what lenders look for, yours, and Yes or No in words, never colour alone. */
export function Tests(p: {
  caption: string; head: { what: string; bench: string; yours: string; passes: string }; yes: string; no: string;
  rows: { id: string; label: string; bench?: string; yours: string; ok?: boolean }[]; tid?: (id: string) => string | undefined;
}) {
  if (!p.rows.length) return null;
  // No benchmark set: the ratios alone, with no column to hold them against and no verdict.
  const judged = p.rows.some((r) => r.ok !== undefined);
  return <table data-testid="tests" class="ans-tests">
    <caption>{p.caption}</caption>
    <thead><tr><th scope="col">{p.head.what}</th>{judged && <th scope="col">{p.head.bench}</th>}<th scope="col">{p.head.yours}</th>{judged && <th scope="col">{p.head.passes}</th>}</tr></thead>
    <tbody>{p.rows.map((r) => <tr key={r.id} data-testid={`test-${r.id}`} data-ok={r.ok === undefined ? undefined : r.ok ? 'yes' : 'no'}>
      <th scope="row">{keepYears(r.label)}</th>
      {judged && <td class="tabular-nums">{r.bench}</td>}
      <td data-testid={p.tid?.(r.id)} class={`figure tabular-nums ${r.ok === false ? 'text-bad' : ''}`}>{r.yours}</td>
      {judged && <td class={`ans-yn ${r.ok === false ? 'text-bad' : ''}`}>{r.ok ? p.yes : p.no}</td>}
    </tr>)}</tbody>
  </table>;
}

/** The paper, shown as paper: the statement the lender reads, as it is, on a sheet. */
export function Paper(p: { title: string; children: ComponentChildren }) {
  return <div data-testid="paper-sheet" role="group" aria-label={p.title} class="ans-sheet">{p.children}</div>;
}

/**
 * The answer kept in sight (a phone, mostly): once the first block scrolls away, its one word and sentence ride under
 * the site's bar, so a figure changed lower down shows what it did to the answer. Not a second verdict: hidden from a
 * screen reader, whose status line already says the new answer.
 */
export function Pin(p: { watch: string; state: State; word: string; a: string }) {
  const [on, setOn] = useState(false), seen = useRef(false);
  useEffect(() => {
    const el = document.getElementById(p.watch);
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) seen.current = true; setOn(seen.current && !e.isIntersecting && e.boundingClientRect.top < 0); });
    io.observe(el);
    return () => io.disconnect();
  }, [p.watch]);
  return <div data-testid="answer-pin" data-on={on || undefined} data-state={p.state} data-under-bar aria-hidden="true" class="ans-pin">
    <p><b class={p.state === 'short' || p.state === 'cannot' ? 'text-bad' : undefined}>{p.word}</b> {keepYears(p.a)}</p>
  </div>;
}
