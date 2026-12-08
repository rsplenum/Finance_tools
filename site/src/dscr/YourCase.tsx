/**
 * Your case (FLOW2; Rahul, ledger UX-33, D-UX-426), the stop before the answer: every fact the answer rests on, in ruled
 * tables a head each, in the rail's order. Each row says whose it is, Yours, Assumed (with its reason in one short
 * sentence) or Needed, and opens the one sheet to change it there (smooth-flow 7). A count heads it, and a bar of the
 * three to scale says the same at a glance. The audited years are a column a year from 640 px and a card a year below
 * it; the loans running a row a loan. It prints on A4 whole: the rail, the bar and the buttons stay off the paper.
 * Nothing is worked out here (rule 12): the rows are `caseOf`'s, the page's words for what was typed or assumed.
 */
import { Fragment } from 'preact';
import type { CaseGrid, CaseRow, CaseView, Whose } from './case-view';
import { N } from './words';

const Y = N.yourCase;

function Tag({ whose }: { whose: Whose }) {
  return <span class="case-tag" data-whose={whose}>
    {whose === 'yours' && <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>}
    {Y.whose[whose]}
  </span>;
}

/** A row of several figures: a column a year (a card a year below 640 px), or a row a loan. */
function Grid({ g }: { g: CaseGrid }) {
  if (g.by === 'year') return <div class="case-grid">
    <table class="case-years">
      <caption class="sr-only">{g.head}</caption>
      <thead><tr><th scope="col">{Y.yearHead}</th>{g.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{g.rows.map((r) => <tr key={r.label}><th scope="row">{r.label}</th>{r.cells.map((v, i) => <td key={i} class="figure">{v}</td>)}</tr>)}</tbody>
    </table>
    <ul class="case-cards" aria-label={g.head}>
      {g.cols.map((c, i) => <li key={c} class="case-card">
        <p class="case-card-head">{c}</p>
        <dl>{g.rows.map((r) => <div key={r.label}><dt>{r.label}</dt><dd class="figure">{r.cells[i]}</dd></div>)}</dl>
      </li>)}
    </ul>
  </div>;
  return <div class="case-grid">
    <ul class="case-cards case-loans" aria-label={g.head}>
      {g.rows.map((r) => <li key={r.label} class="case-card">
        <p class="case-card-head">{r.label}</p>
        <dl>{g.cols.map((c, i) => <div key={c}><dt>{c}</dt><dd class="figure">{r.cells[i]}</dd></div>)}</dl>
      </li>)}
    </ul>
  </div>;
}

/** The three to scale: yours, assumed, needed, a segment each, the count beside it. */
function CountBar({ count }: { count: CaseView['count'] }) {
  const parts = (['yours', 'assumed', 'needed'] as const).filter((w) => count[w] > 0);
  return <div class="case-count">
    <div class="case-bar" aria-hidden="true">
      {parts.map((w) => <span key={w} data-whose={w} style={{ flexGrow: count[w] }} />)}
    </div>
    <p class="case-key">{(['yours', 'assumed', 'needed'] as const).map((w) =>
      <span key={w} data-whose={w} data-testid={`case-count-${w}`}><b class="figure">{count[w]}</b> {Y.whoseLong[w]}</span>)}</p>
  </div>;
}

export function YourCase({ view, onEdit, open }: {
  view: CaseView; onEdit: (r: CaseRow) => void;
  /** The row whose sheet is open: its button keeps the focus to come back to. */
  open?: string;
}) {
  const { count } = view;
  return <div data-testid="your-case" class="case">
    <header class="case-top">
      <h2 id="step-case-h" tabIndex={-1} class="text-title font-medium text-ink outline-none">
        {Y.title}<span class="sr-only">: </span>
        <span data-testid="case-count" class="case-total"> {Y.count(count.all)}</span>
      </h2>
      <p class="mt-2 max-w-prose text-base text-ink-muted text-pretty">{Y.lead}</p>
      <CountBar count={count} />
      <button type="button" data-testid="case-print" class="case-print no-print" onClick={() => print()}>
        <svg aria-hidden="true" viewBox="0 0 20 20" class="size-4"><path d="M5.5 7.5v-4h9v4M5.5 14.5h-2v-6a1 1 0 011-1h11a1 1 0 011 1v6h-2M6 11.5h8v5H6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" /></svg>
        {Y.print}</button>
    </header>
    {view.sections.map((sec) => <section key={sec.id} data-testid={`case-${sec.id}`} aria-labelledby={`case-${sec.id}-h`} class="case-sec">
      <h3 id={`case-${sec.id}-h`} class="case-h">{sec.title}</h3>
      <table class="case-table">
        <caption class="sr-only">{sec.title}</caption>
        <thead class="sr-only"><tr><th scope="col">{Y.paper.what}</th><th scope="col">{Y.paper.value}</th><th scope="col">{Y.paper.whose}</th></tr></thead>
        <tbody>{sec.rows.map((r) => <Fragment key={r.key}>
          <tr data-testid={`case-row-${r.key}`} data-whose={r.whose}>
            <th scope="row" class="case-what">{r.label}</th>
            {/* One cue for the list, never a Change on every row (EL-7 point 2, again here): the value is the button, and
                its tap area spans the row; a fact still needed shows its one chip, Add. */}
            <td class="case-value">
              <button type="button" data-testid={`case-edit-${r.key}`} data-open={open === r.key || undefined}
                class={r.whose === 'needed' ? 'case-add' : 'case-val'} onClick={() => onEdit(r)}>
                {r.whose === 'needed' ? Y.add : r.value}<span class="sr-only">{r.whose === 'needed' ? `: ${r.label}` : `. ${Y.change}: ${r.label}`}</span></button>
            </td>
            <td class="case-basis"><Tag whose={r.whose} />{r.reason && <span class="case-reason">{r.reason}</span>}</td>
          </tr>
          {r.grid && <tr key={`${r.key}-grid`} class="case-sub"><td colSpan={3}><p class="case-sub-h">{r.grid.head}</p><Grid g={r.grid} /></td></tr>}
        </Fragment>)}</tbody>
      </table>
    </section>)}
  </div>;
}
