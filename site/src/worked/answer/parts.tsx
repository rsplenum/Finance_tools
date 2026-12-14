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
import { keepYears, LINK_BUTTON, yearsIn } from '../../fields';
import { DscrBars, barsSaid } from '../Mend';
import type { Bar } from '../../../../engine/mend';
import { land } from '../../land';
import { levelShare } from '../level-scale';
import { Fig as Figure, chars } from './Headline';

type State = 'carries' | 'short' | 'cannot' | 'wait';

/** A question and its answer, the block's heading. The first is the page's answer: its one word set large. */
export function Asked(p: {
  id: string; q: string; word?: string; a?: ComponentChildren; first?: boolean; state?: State; testid?: string;
  /** Under the heading, for a screen reader alone: the answer as one plain sentence, said again when it changes. */
  spoken?: string; pencil?: boolean; children?: ComponentChildren; class?: string;
  /** The answer's figure on the ladder's top rung (POL2): 'word' when the word is the figure (the schedule's EMI), 'sentence'
   * to mark the first rupee figure in the sentence (`Fig`); the words stay as handed in. */
  fig?: 'word' | 'sentence';
}) {
  const bad = p.state === 'short' || p.state === 'cannot';
  return <section data-testid={p.testid ?? p.id} data-ask={p.first ? 'first' : ''} data-state={p.state} aria-labelledby={`${p.id}-h`} tabIndex={-1} class={`ans ${p.class ?? ''}`}
    {...(p.first ? { 'data-answer': true, 'data-pencil': p.pencil ? '' : undefined, 'data-answered': p.state === 'wait' ? undefined : '' } : {})}>
    <h2 id={`${p.id}-h`} class="ans-qa">
      <span class="ans-q">{p.q}</span>{' '}
      <span class="ans-a">{p.word && (p.fig === 'word' ? <b data-fig style={chars(p.word)}>{p.word}</b> : <b class={bad ? 'text-bad' : undefined}>{p.word}</b>)}{p.word && p.a ? ' ' : ''}{p.a && (p.fig === 'sentence' && typeof p.a === 'string' ? <Figure text={p.a} /> : yearsIn(p.a))}</span>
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
    land(el);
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
/** How many years in a row from `i` share its group. */
const spanOf = (rows: YearRow[], i: number) => { let k = i; while (k + 1 < rows.length && rows[k + 1].group === rows[i].group) k++; return k - i + 1; };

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
        {/* "Pro forma" and "Projected" once each, a bracket over their own years (FLOW1 point 4; Rahul, 06-12-2026: the long
            label ran over the next group's). The short word here; the caption under the chart says the rest. */}
        {r.group && r.group !== p.rows[i - 1]?.group && <span aria-hidden="true" data-testid="yeargroup" class="ans-group"
          data-one={spanOf(p.rows, i) === 1 || undefined} style={{ '--span': spanOf(p.rows, i) }}>{r.group.split(':')[0]}</span>}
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
      <dt class="contents"><span aria-hidden="true" class={`ans-sw ans-sw-${r.kind}`} /><span>{r.label}</span></dt>
      <dd class={`ans-fig ${r.bad ? 'text-bad' : ''}`}>{r.value ?? ''}</dd>
    </div>)}</dl>
  </div>;
}

/** A few figures that belong beside the picture, a quiet line each: the name, then the engine's figure. */
export function Facts(p: { title: string; rows: { id: string; label: string; value: string }[]; tid?: (id: string) => string }) {
  return <div data-testid="facts" class="ans-key ans-key-2">
    <p id="facts-t" class="ans-key-t">{p.title}</p>
    <dl aria-labelledby="facts-t" class="contents">{p.rows.map((r) => <div key={r.id} class="contents">
      <dt>{r.label}</dt>
      <dd data-testid={p.tid?.(r.id) ?? r.id} class="ans-fig">{keepYears(r.value)}</dd>
    </div>)}</dl>
  </div>;
}

/** The lender's tests as rows: what is tested, what lenders look for, yours, and No in words where a test fails, never colour
 * alone. A met test says its Yes to a screen reader only: "Yes" on every row said what the verdict above says once
 * (UX-32 §4, POL4), so only a miss is marked. */
export function Tests(p: {
  caption: string; head: { what: string; bench: string; yours: string; passes: string }; yes: string; no: string;
  rows: { id: string; label: string; bench?: string; yours: string; ok?: boolean }[]; tid?: (id: string) => string | undefined;
  /** The table's own test id, when a page shows a second one (the DSCR's interest cover). */
  testid?: string;
}) {
  if (!p.rows.length) return null;
  // No benchmark set: the ratios alone, with no column to hold them against and no verdict.
  const judged = p.rows.some((r) => r.ok !== undefined);
  return <table data-testid={p.testid ?? 'tests'} class="ans-tests">
    <caption>{p.caption}</caption>
    <thead><tr><th scope="col">{p.head.what}</th>{judged && <th scope="col">{p.head.bench}</th>}<th scope="col">{p.head.yours}</th>{judged && <th scope="col"><span class="sr-only">{p.head.passes}</span></th>}</tr></thead>
    <tbody>{p.rows.map((r) => <tr key={r.id} data-testid={`test-${r.id}`} data-ok={r.ok === undefined ? undefined : r.ok ? 'yes' : 'no'}>
      <th scope="row">{keepYears(r.label)}</th>
      {judged && <td class="ans-fig">{r.bench}</td>}
      <td data-testid={p.tid?.(r.id)} class={`ans-fig ${r.ok === false ? 'text-bad' : ''}`}>{r.yours}</td>
      {judged && <td class={`ans-yn ${r.ok === false ? 'text-bad' : ''}`}>{r.ok ? <span class="sr-only">{p.yes}</span> : p.no}</td>}
    </tr>)}</tbody>
  </table>;
}

/** A fix in use, said where the answer is: what is in use now, what was asked, and the one way back. */
export function Using(p: { text: string; back: string; onBack: () => void }) {
  return <p role="status" data-testid="used" class="ans-using"><span>{p.text}</span>
    <button type="button" data-testid="undo" class={LINK_BUTTON} onClick={p.onBack}>{p.back}</button></p>;
}

/**
 * The ready plans as a table (POL3, UX-32 §5): a row a plan, its figures in columns under one head, a figure the plan
 * leaves as typed muted so the change stands out, what it costs in interest against the loan as typed, and one button.
 * The shortest that works sits under its plan. Below 40rem each row is a card, each figure under its column's name.
 */
export interface PlanCell { text: string; changed: boolean }
export interface Plan { id: string; title: string; loan: PlanCell; own: PlanCell; over: PlanCell; each: PlanCell; extra: string; more?: string; least?: { line: string; use: string }; note?: string;
  /** The plan's own DSCR by year against `level` (MEND1b): a small copy of the check's chart under its name. */
  bars?: Bar[]; level?: number }
export interface PlanHead { plan: string; loan: string; own: string; over: string; each: string; extra: string; caption: string }
export function Plans(p: { plans: Plan[]; use: string; head: PlanHead; onUse: (id: string, least?: boolean) => void }) {
  if (!p.plans.length) return null;
  const extra = p.plans.some((o) => o.extra), cols = extra ? 7 : 6;
  const fig = (c: PlanCell, label: string) => <td data-label={label} data-same={c.changed ? undefined : ''} class="ans-fig">{keepYears(c.text)}</td>;
  return <div class="ans-plans-box"><table data-testid="options" class="ans-plans">
    <caption class="sr-only">{p.head.caption}</caption>
    <thead><tr><th scope="col">{p.head.plan}</th><th scope="col">{p.head.loan}</th><th scope="col">{p.head.own}</th><th scope="col">{p.head.over}</th>
      <th scope="col">{p.head.each}</th>{extra && <th scope="col">{p.head.extra}</th>}<th scope="col"><span class="sr-only">{p.use}</span></th></tr></thead>
    {p.plans.map((o) => <tbody key={o.id}>
      <tr data-testid={`option-${o.id}`}>
        <th scope="row">{o.title}{o.bars?.length && o.level !== undefined ? <div class="ans-plan-bars" data-testid={`bars-${o.id}`}><DscrBars small bars={o.bars} level={o.level} label={barsSaid(o.bars, o.level)} /></div> : null}</th>
        {fig(o.loan, p.head.loan)}{fig(o.own, p.head.own)}{fig(o.over, p.head.over)}{fig(o.each, p.head.each)}
        {extra && <td data-label={p.head.extra} class="ans-fig" title={o.more}>{o.extra || '–'}</td>}
        <td class="ans-plan-use"><button type="button" data-testid={`use-${o.id}`} data-quiet={p.plans.length > 1 || undefined} class="ans-btn" onClick={() => p.onUse(o.id)}>{p.use}<span class="sr-only">: {o.title}</span></button></td>
      </tr>
      {o.note && <tr class="ans-plan-least"><td colSpan={cols} data-testid={`note-${o.id}`}>{o.note}</td></tr>}
      {o.least && <tr class="ans-plan-least"><td colSpan={cols}><span data-testid={`least-${o.id}`}>{keepYears(o.least.line)}</span><br />
        <button type="button" data-testid={`use-${o.id}-least`} class={`${LINK_BUTTON} mt-2`} onClick={() => p.onUse(o.id, true)}>{o.least.use}</button></td></tr>}
    </tbody>)}
  </table></div>;
}

/**
 * One of the borrower's own figures, on its row: the figure on its rule, typed or picked where it stands
 * (Rahul, 05-12-2026: "raise it"; D-UX-416), or tapped to open the tool's one sheet when its question is more than a box. Under it, what the tool's story says of it.
 */
export interface FactRow {
  id: string; label: string; as: 'type' | 'pick' | 'tap'; text: string; kind?: string;
  value?: string; unit?: string; keys?: 'decimal' | 'numeric' | 'text'; choices?: { value: string; label: string }[];
  note?: ComponentChildren; bad?: boolean;
}
interface RowsProps {
  rows: FactRow[]; label: string;
  /** Takes what was typed or picked; hands back what is wrong with it, or nothing once it is written. */
  onSet: (id: string, text: string) => string | undefined; onTap: (id: string) => void;
}
function Row({ r, p }: { r: FactRow; p: RowsProps }) {
  // What is being typed, until it is taken; then the row shows the tool's own text of it again.
  const [t, setT] = useState<string>(), [bad, setBad] = useState<string>();
  const id = `row-${r.id}`, box = `fact-${r.id}`, shown = t ?? r.value ?? '';
  const take = () => {
    if (t === undefined || t.trim() === (r.value ?? '').trim()) { setT(undefined); setBad(undefined); return; }
    const problem = p.onSet(r.id, t);
    if (problem) setBad(problem); else { setT(undefined); setBad(undefined); }
  };
  return <div data-testid={id} data-as={r.as}>
    {r.as === 'tap' ? <span id={`${id}-l`} class="ans-lab-t">{r.label}</span> : <label for={box}>{r.label}</label>}
    <span class="ans-val">
      {r.as === 'type' && <>{r.unit === '₹' && '₹ '}<input id={box} data-fact={r.id} type="text" inputMode={r.keys} autocomplete="off" value={shown}
        aria-invalid={bad ? 'true' : undefined} aria-describedby={`${id}-n`}
        onInput={(e) => { setT((e.currentTarget as HTMLInputElement).value); setBad(undefined); }} onBlur={take}
        onKeyDown={(e) => { if (e.key === 'Enter') take(); else if (e.key === 'Escape') { setT(undefined); setBad(undefined); } }} />{r.unit && r.unit !== '₹' ? ` ${r.unit}` : ''}</>}
      {r.as === 'pick' && <select id={box} data-fact={r.id} value={r.value} aria-describedby={`${id}-n`} onChange={(e) => p.onSet(r.id, (e.currentTarget as HTMLSelectElement).value)}>
        {r.choices?.map((ch) => <option key={ch.value} value={ch.value}>{ch.label}</option>)}</select>}
      {r.as === 'tap' && <button type="button" data-fact={r.id} data-kind={r.kind} aria-labelledby={`${id}-l ${id}-v`} onClick={() => p.onTap(r.id)}><span id={`${id}-v`}>{keepYears(r.text)}</span></button>}
    </span>
    <p id={`${id}-n`} role={bad ? 'alert' : undefined} data-bad={bad || r.bad ? '' : undefined} class="ans-row-note">{bad ?? r.note}</p>
  </div>;
}
/** The borrower's own figures, a row each, each changed where it stands; the answer above follows. */
export function Rows(p: RowsProps) {
  return <div data-testid="rows" role="group" aria-label={p.label} class="ans-facts">{p.rows.map((r) => <Row key={r.id} r={r} p={p} />)}</div>;
}

/** The paper, shown as paper: the statement the lender reads, as it is, on a sheet, under its own title. */
export function Paper(p: { title: string; sub?: string; children: ComponentChildren }) {
  return <div data-testid="paper-sheet" role="group" aria-labelledby="paper-sheet-t" class="ans-sheet">
    <h3 id="paper-sheet-t" class="ans-sheet-t">{p.title}</h3>
    {p.sub && <p data-testid="paper-sub" class="ans-sub">{keepYears(p.sub)}</p>}
    {p.children}
  </div>;
}

/** The statement on a narrow sheet: a row a year and the few columns a lender reads first, in one stated unit. */
export function Tall(p: {
  unit: string; tight?: boolean; cols: { id: string; head: string; small?: string }[]; all: string;
  rows: { fy: string; part?: boolean; counted?: boolean; cells: string[]; ratio: string; low?: boolean; bad?: boolean }[];
  total?: { cells: string[]; ratio: string; bad?: boolean };
}) {
  return <table data-testid="statement-tall" data-tight={p.tight || undefined} class="st st-tall ans-tall-only">
    <thead><tr><th scope="col">{p.unit}</th>{p.cols.map((c) => <th key={c.id} scope="col">{c.head}{c.small && <small>{c.small}</small>}</th>)}</tr></thead>
    <tbody>
      {p.rows.map((y) => <tr key={y.fy} data-kind={y.counted === false ? 'memo' : undefined}><th scope="row">{y.fy}{y.part ? '*' : ''}</th>
        {y.cells.map((v, i) => <td key={i}>{v}</td>)}<td data-low={y.low || undefined} data-bad={y.bad || undefined}>{y.ratio}</td></tr>)}
      {p.total && <tr data-tot=""><th scope="row">{p.all}</th>{p.total.cells.map((v, i) => <td key={i}>{v}</td>)}<td data-bad={p.total.bad || undefined}>{p.total.ratio}</td></tr>}
    </tbody>
  </table>;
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
    if (!el || typeof IntersectionObserver === 'undefined') { setOn(false); seen.current = false; return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) seen.current = true; setOn(seen.current && !e.isIntersecting && e.boundingClientRect.top < 0); });
    io.observe(el);
    return () => { io.disconnect(); setOn(false); seen.current = false; };
  }, [p.watch]);
  return <div data-testid="answer-pin" data-on={on || undefined} data-state={p.state} data-under-bar aria-hidden="true" class="ans-pin">
    <p><b class={p.state === 'short' || p.state === 'cannot' ? 'text-bad' : undefined}>{p.word}</b> {keepYears(p.a)}</p>
  </div>;
}

/**
 * The case as one sentence (UX-19.5, Demo B, Rahul's pick of 06-12-2026: "less text hidden under text"): the borrower's
 * own figures in the words that join them, each figure typed, picked or tapped where it stands (D-UX-416), on the ink
 * desk. What the tool's story says of a figure goes under the sentence, a short line each, never under every figure.
 */
export interface CaseFact extends FactRow { before?: string; after?: string }
function Fig({ r, p }: { r: CaseFact; p: { onSet: (id: string, text: string) => string | undefined; onTap: (id: string) => void } }) {
  const [t, setT] = useState<string>(), [bad, setBad] = useState<string>();
  const box = `fact-${r.id}`, shown = t ?? r.value ?? '';
  const take = () => {
    if (t === undefined || t.trim() === (r.value ?? '').trim()) { setT(undefined); setBad(undefined); return; }
    const problem = p.onSet(r.id, t);
    if (problem) setBad(problem); else { setT(undefined); setBad(undefined); }
  };
  if (r.as === 'type') return <span class="ans-fig-in">{r.unit === '₹' && '₹'}<input id={box} data-fact={r.id} type="text" inputMode={r.keys} autocomplete="off" value={shown}
    aria-label={r.label} aria-invalid={bad ? 'true' : undefined} aria-describedby={bad ? `${box}-bad` : undefined} style={{ width: `${Math.max(2, shown.length) + 0.4}ch` }}
    onInput={(e) => { setT((e.currentTarget as HTMLInputElement).value); setBad(undefined); }} onBlur={take}
    onKeyDown={(e) => { if (e.key === 'Enter') take(); else if (e.key === 'Escape') { setT(undefined); setBad(undefined); } }} />{r.unit && r.unit !== '₹' && r.unit !== 'years' ? r.unit : ''}
    {bad && <span id={`${box}-bad`} role="alert" class="ans-case-bad">{bad}</span>}</span>;
  if (r.as === 'pick') return <span class="ans-fig-in ans-fig-pick"><select id={box} data-fact={r.id} value={r.value} aria-label={r.label} onChange={(e) => p.onSet(r.id, (e.currentTarget as HTMLSelectElement).value)}>
    {r.choices?.map((ch) => <option key={ch.value} value={ch.value}>{ch.label}</option>)}</select></span>;
  return <button type="button" data-fact={r.id} data-kind={r.kind} class="ans-fig-tap" aria-label={`${r.label}: ${r.text}`} onClick={() => p.onTap(r.id)}>{keepYears(r.text)}</button>;
}
export function CaseLine(p: {
  title: string; label: string; facts: CaseFact[]; children?: ComponentChildren;
  onSet: (id: string, text: string) => string | undefined; onTap: (id: string) => void;
}) {
  return <div data-testid="case" class="ans-case">
    <p class="ans-case-k">{p.title}</p>
    <p data-testid="rows" role="group" aria-label={p.label} class="ans-case-s">{p.facts.map((r, i) => <span key={r.id} data-testid={`row-${r.id}`} data-as={r.as}>
      {i === 0 ? (r.before ?? '').replace(/^[\s,;.]+/, '') : r.before}<Fig r={r} p={p} />{r.after}</span>)}</p>
    {p.children}
  </div>;
}

/**
 * One year weighed (Demo B): the cash for the loan and what the loan takes as two bars on one scale, the lender's
 * benchmark a mark across both (benchmark × what it takes), the room past the mark a solid marigold band, or the gap short of it hatched red (the hatch means short only, POL6).
 * The scale is every year's, so a year tapped below changes the picture and never the scale.
 */
export function Weigh(p: { row: YearRow; top: number; level?: number; title: string; cash: { label: string; value: string }; due: { label: string; value: string };
  gap?: { label: string; value: string; short: boolean }; mark?: string }) {
  const f = (n: number) => `${(Math.min(1, Math.max(0, n) / p.top) * 100).toFixed(2)}%`, r = p.row;
  const need = p.level !== undefined && Number.isFinite(p.level) && r.due > 0 ? p.level * r.due : undefined;
  return <figure data-testid="weigh" class="ans-weigh" data-bad={r.below || undefined}>
    <figcaption class="ans-weigh-t">{keepYears(p.title)}</figcaption>
    <div class="ans-weigh-box" aria-hidden="true">
      <div class="ans-lane"><span>{p.cash.label}</span><i class="ans-bar ans-bar-cash" style={{ width: f(r.cash) }}>
        {need !== undefined && r.cash > need && <i class="ans-bar-room" style={{ left: `${(need / r.cash * 100).toFixed(2)}%` }} />}</i>
        {need !== undefined && r.cash < need && <i class="ans-bar-gap" style={{ left: f(r.cash), width: `calc(${f(need)} - ${f(r.cash)})` }} />}</div>
      <div class="ans-lane"><span>{p.due.label}</span><i class="ans-bar ans-bar-due" style={{ width: f(r.due) }} /></div>
      {need !== undefined && <i class="ans-weigh-mark" style={{ left: f(need) }} />}
    </div>
    <dl data-testid="years-key" class="ans-weigh-key">
      <div><dt><span aria-hidden="true" class="ans-sw ans-sw-cash" />{p.cash.label}</dt><dd class="ans-fig">{p.cash.value}</dd></div>
      <div><dt><span aria-hidden="true" class="ans-sw ans-sw-due" />{p.due.label}</dt><dd class="ans-fig">{p.due.value}</dd></div>
      {p.gap ? <div><dt><span aria-hidden="true" class={`ans-sw ans-sw-${p.gap.short ? 'gap' : 'room'}`} />{p.gap.label}</dt><dd class={`ans-fig ${p.gap.short ? 'text-bad' : ''}`}>{p.gap.value}</dd></div>
        : p.mark ? <div><dt><span aria-hidden="true" class="ans-sw ans-sw-mark" />{p.mark}</dt><dd /></div> : null}
    </dl>
  </figure>;
}

/**
 * Every year as a thin bar (YRS1, Rahul 14-12-2026): its height the engine's ratio on the shared scale (levelShare: the
 * benchmark a dashed line at a fixed height, a shortfall straight from 0, room above it eased so 1.47 and 23 both read),
 * a bar below the line in red, pro forma years lighter, the year under each bar. Figures only where they answer
 * something: the lowest year's and the year tapped, which is weighed above. No boxes, no group labels: a pro forma year
 * says what it is to a screen reader and in its title. One stop on the keyboard; the arrows, Home and End move the year.
 * Nothing worked out here but each bar's place on the scale.
 */
export function YearBars(p: { rows: YearRow[]; low?: string; at: string; level?: number; levelText?: string; label: string; onPick: (key: string) => void }) {
  const box = useRef<HTMLOListElement>(null);
  const lv = p.level !== undefined && Number.isFinite(p.level) && p.level > 0 ? p.level : undefined;
  const n = (r: YearRow) => (r.ratio ? Number(r.ratio.replace(/[^\d.-]/g, '')) : NaN);
  const ns = p.rows.map(n).filter(Number.isFinite);
  const top = Math.max(1e-9, ...ns);
  const sc = lv !== undefined ? levelShare(lv, ns) : undefined;
  const share = (x: number) => (sc ? sc.share(x) : Math.max(0, x) / top);
  const go = (i: number) => {
    const r = p.rows[Math.max(0, Math.min(p.rows.length - 1, i))];
    p.onPick(r.key);
    requestAnimationFrame(() => box.current?.querySelector<HTMLButtonElement>(`[data-key="${r.key}"]`)?.focus());
  };
  const onKey = (e: KeyboardEvent, i: number) => {
    const to = ({ ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: p.rows.length - 1 } as Record<string, number>)[e.key];
    if (to !== undefined) { e.preventDefault(); go(to); }
  };
  // Where the years run past the column (many years on a phone), the edge with more fades, and the year in hand is kept in view.
  const more = () => { const ol = box.current; if (!ol) return; const l = ol.scrollLeft > 2, r = ol.scrollLeft + ol.clientWidth < ol.scrollWidth - 2;
    ol.dataset.more = l && r ? 'both' : l ? 'left' : r ? 'right' : ''; };
  useEffect(() => {
    const ol = box.current, b = ol?.querySelector<HTMLElement>(`[data-key="${p.at}"]`);
    if (ol && b && ol.scrollWidth > ol.clientWidth) ol.scrollLeft = b.offsetLeft - (ol.clientWidth - b.offsetWidth) / 2;
    more();
  }, [p.at, p.rows.length]);
  return <div class="ans-ybars" data-level={sc ? '' : undefined} style={sc ? { '--lv': sc.line.toFixed(4) } : undefined}>
    {sc && <span aria-hidden="true" class="ans-ybars-lv figure">{p.levelText?.trim() || String(lv)}</span>}
    <ol ref={box} data-testid="years-chart" aria-label={p.label} onScroll={more} style={{ '--n': p.rows.length }}>
      {p.rows.map((r, i) => {
        const x = n(r), on = r.key === p.at, low = r.label === p.low && !r.key.startsWith('past-');
        return <li key={r.key} data-testid={`yearbar-${r.key}`} data-low={low || undefined} data-bad={r.below || undefined}
          data-part={r.part || undefined} data-past={r.key.startsWith('past-') || undefined}>
          <button type="button" data-key={r.key} aria-pressed={on} tabIndex={on ? 0 : -1} title={r.spoken}
            onClick={() => p.onPick(r.key)} onKeyDown={(e) => onKey(e, i)}>
            <span class="sr-only">{r.spoken}</span>
            <span aria-hidden="true" class="ans-ybars-n figure">{(on || low) && r.ratio ? r.ratio : ''}</span>
            <span aria-hidden="true" class="ans-ybars-track">
              {Number.isFinite(x) && <i style={{ height: `${(Math.min(1, share(x)) * 100).toFixed(2)}%` }} data-cut={sc?.broken(x) || undefined} />}
            </span>
            <span aria-hidden="true" class="ans-ybars-fy">{brief(r.label)}</span>
          </button>
        </li>;
      })}
    </ol>
  </div>;
}

/** How far it holds, as one figure set large and the line that says what it is (Demo B's tile). */
export function Tile(p: { big: string; line: string; testid?: string }) {
  return <p data-testid={p.testid ?? 'tile'} class="ans-tile"><b class="figure">{p.big}</b><span>{keepYears(p.line)}</span></p>;
}
