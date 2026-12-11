/**
 * The data review (REVIEW1, `docs/design-reference/review-11/REVIEW.md`, "The plan", point 1): on the project report the case
 * so far is the report itself, set as each answer lands. One white sheet with a hairline: the business's name as its title
 * (a blank ruled line until given), one count of what is left, then the report's chapters in order. The chapter in hand is
 * open; a done one folds to one line with its key figure; one not yet reached is a faint ruled line, so the empty report
 * shows its shape. Each answer is a line of the chapter, as typed, the one button that changes it (change in place); the
 * sums under them are the engine's (`engine/report-review.ts`, each worked twice), marked with what they leave out
 * (D-UX-358), and once the report is worked, its own cost and means of finance. A hard limit broken (D-UX-438) is flagged on
 * its line with its fix, as it is under the box it is typed in. Every assumption sits in its chapter marked Assumed; in
 * Professional a line typed over one reads Yours. The line just filled takes one marigold sweep (none under reduced motion).
 *
 * The contract it keeps from the rail it replaces (`worked/CaseRail.tsx`): `data-case-rail`, `data-case-entry`,
 * `data-case-left`, `rep-left`; `nav[data-steps]` with a head button `rep-head-<id>` a step and its count `rep-head-<id>-left`;
 * on a phone the slim bar `[data-case-bar]` (`rep-left-bar`) that opens the same chapters in the one sheet (`rep-left-sheet`),
 * whose heads are `case-list-head`. Nothing here works out a figure (rule 12): it draws the engine's sums and lays out words.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { inr } from '../../../engine/util';
import { HEADS } from '../../../engine/report';
import { reviewSums, type ReviewSums } from '../../../engine/report-review';
import { PRO_TAG, useFitsScreen } from '../fields';
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import { Sheet } from '../worked/Sheet';
import type { Assumption } from './CheckPage';
import type { BandAsk } from './limits';
import { stepOfBox, type Step, type StepId } from './steps';
import { inputOf, type ReportPreview, type ReportState, type ViewTable } from './model';

type Row = [string, string, string?, string?];
const rs = (n: number) => `₹${inr(n)}`;
const SAY = {
  tap: 'Tap a line to change it.', of: (i: number, n: number) => `Step ${i} of ${n}`, noName: 'The business’s name, not given yet',
  soFar: 'Total so far', costLeaves: 'Before the margin for working capital and the interest before sales, which the report adds.',
  projectCost: 'Total cost of the project', finance: 'Means of finance', rest: 'You bring in the rest',
  loanShare: (p: number) => `The loan is ${p.toFixed(0)}% of the cost so far.`, salesYear: 'Sales in a full year', aYear: 'a year',
  per100: 'Of each ₹100 of sales', moves: 'costs that move with sales', left: 'left for fixed costs, the loan and profit',
  fixed: 'Fixed costs', aMonth: 'a month', wcGap: 'The gap the days leave', wcTurn: 'By the turnover method', wc: 'The limit, the lower of the two',
  sure: (b: BandAsk) => `You said ${b.typed}% is right; the usual is ${b.usual[0]} to ${b.usual[1]}%.`, source: (b: BandAsk) => `Source: ${b.source.what}.`,
  assumed: PRO_TAG.assumed, yours: PRO_TAG.mine, changed: 'Changed at the check', was: (w: string) => `It was ${w || 'none'}.`, sheet: 'Your report so far', end: 'Your report',
};

export interface ReviewProps {
  s: ReportState; p: ReportPreview; pro: boolean;
  steps: Step[]; at: number; left: Record<StepId, number>; total: number;
  /** Whether a step's answers are in, as the page judges it. */
  done: (id: StepId) => boolean;
  rows: Record<string, Row[]>; toRow: (box: string) => void; onGo: (i: number) => void;
  assumed: Assumption[];
  /** The hard limits broken, by box (`limits.ts`). */
  limits: Map<string, string>;
  /** RANGE1: the figures past a usual band, by box (`limits.ts`), asked or confirmed. */
  bands?: Map<string, BandAsk>;
  /** The boxes an assumption stands in for: a line typed in one reads Yours in Professional. */
  assumedBoxes: Set<string>;
  /** On "Your report": every chapter open. */
  end: boolean;
  /** The boxes a way used at the check changed (MEND1), each with the figure it was before. */
  changed?: Map<string, string>;
}

interface Line { key: string; label: string; text: string; sub?: string; limit?: string; band?: BandAsk; yours?: boolean; was?: string; go: () => void }

export function Review(p: ReviewProps) {
  const [open, setOpen] = useState(false);
  const [ref, fits] = useFitsScreen<HTMLDivElement>();
  const sums = reviewSums(inputOf(p.s));
  const view = p.p.view && !p.p.blocked ? p.p.view : undefined;
  const n = p.steps.length, count = p.total ? questionsLeft(p.total) : ALL_ANSWERED;
  const fresh = useFresh(p.rows);
  // The sheet closes on a wider screen, where the review stands beside the step.
  useEffect(() => {
    const m = matchMedia('(min-width: 64rem)'), shut = () => { if (m.matches) setOpen(false); };
    m.addEventListener('change', shut);
    return () => m.removeEventListener('change', shut);
  }, []);
  const close = (then?: () => void) => { setOpen(false); if (then) requestAnimationFrame(() => then()); };
  const title = p.s.doc.name.trim();
  // "Assumed" is said once, on the first open chapter that holds one; the rest keep its dot and rule (docs/DESIGN.md, "Say it once").
  const chapters = (sheet: boolean) => { let said = false; return p.steps.map((st, i) => {
    const here = i === p.at, done = !here && p.done(st.id), lines = linesOf(p, st.id, sheet ? (g) => close(g) : (g) => g());
    const shown = sheet ? lines.length > 0 || here : here || p.end;
    const key = keyOf(st.id, lines, sums, view);
    const left = p.done(st.id) ? 0 : p.left[st.id] ?? 0;
    const assumed = shown ? p.assumed.filter((a) => chapterOf(a, p.s) === st.id) : [];
    const tagged = assumed.length > 0 && !said;
    if (assumed.length) said = true;
    const head = <button type="button" class="review-head" data-testid={sheet ? 'case-list-head' : `rep-head-${st.id}`} aria-current={here ? 'step' : undefined}
      onClick={() => (sheet ? close(() => p.onGo(i)) : p.onGo(i))}>
      <span class="sr-only">Step {i + 1}: </span>
      <span aria-hidden="true" class="review-num">{done ? '✓' : i + 1}</span>
      <span class="review-name">{st.name}{done && <span class="sr-only">, done</span>}</span>
      {!shown && (key ? <span class="review-key">{key}</span> : !done && <span aria-hidden="true" class="review-rule" />)}
      {left > 0 && <span data-testid={sheet ? undefined : `rep-head-${st.id}-left`} class="review-left"><span class="sr-only">, </span><span aria-hidden="true">{left}</span><span class="sr-only"> left</span></span>}
    </button>;
    return <li key={st.id} data-state={here ? 'now' : done ? 'done' : lines.length ? 'some' : 'none'}>
      {head}
      {shown ? <Chapter id={st.id} lines={lines} sums={sums} view={view} fresh={fresh} assumed={assumed} tagged={tagged} />
        // Folded: the lines stay for a reader to find, out of sight until the chapter opens.
        : lines.length > 0 && <div hidden>{lines.map((l) => <button key={l.key} type="button" data-case-entry data-k={l.key} title={`${l.label}: ${l.text}`} onClick={l.go}>{l.label}: {l.text}</button>)}</div>}
    </li>;
  }); };
  const cur = p.steps[p.at];
  return <div ref={ref} data-case-rail data-case-panel data-under-bar class={`review max-lg:contents [--under-gap:1.5rem] ${fits ? 'lg:sticky' : ''}`}>
    <header class="max-lg:sr-only">
      <h2 class="review-title">{title || <><span aria-hidden="true" class="review-blank" /><span class="sr-only">{SAY.noName}</span></>}</h2>
      <p class="mt-2 text-sm text-ink-muted text-pretty"><span class="num">{SAY.of(p.at + 1, n)}</span>, <span data-case-left data-testid="rep-left" aria-live="polite" class={p.total ? 'font-medium text-warn' : 'font-medium text-ink'}>{count.toLowerCase()}</span>. {SAY.tap}</p>
    </header>
    {/* On a phone: the step and the count left, under the site's bar on every step; a tap opens the report so far. */}
    <div data-case-pin data-under-bar class="sticky z-10 [--under-gap:0px] -mx-4 mt-4 bg-canvas px-4 py-1.5 sm:mx-0 sm:px-0 lg:hidden">
      <button type="button" data-case-bar data-testid="rep-left-bar" aria-haspopup="dialog" onClick={() => setOpen(true)}
        class="flex min-h-11 w-full items-center justify-between gap-3 rounded-control border border-edge bg-field px-3 py-1 text-left hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">
        <span class="min-w-0"><span class="block text-xs text-ink-muted num">{SAY.of(p.at + 1, n)}</span><span class="block truncate text-sm font-semibold text-ink">{cur?.name}</span></span>
        <span class="flex shrink-0 items-center gap-2 text-sm text-ink">
          {p.total > 0 ? <span data-case-left class="rounded-full bg-warn-tint px-2 py-0.5 text-xs font-medium num text-warn">{p.total} left</span> : <span data-case-left>{SAY.end}</span>}
          <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4 text-ink-muted" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 6l4 4 4-4" /></svg></span>
      </button>
    </div>
    <nav aria-label="Steps of the report" data-steps class="review-steps max-lg:hidden"><ol>{chapters(false)}</ol></nav>
    {open && <Sheet title={SAY.sheet} testid="rep-left-sheet" onClose={() => close()}>
      <div data-case-rail class="review review-in-sheet">
        {title && <p class="review-title">{title}</p>}
        <p class="mt-1 text-sm text-ink-muted text-pretty"><span class="num">{SAY.of(p.at + 1, n)}</span>, <span data-case-left class={p.total ? 'text-warn' : ''}>{count.toLowerCase()}</span>. {SAY.tap}</p>
        <ol class="review-steps mt-3">{chapters(true)}</ol>
      </div>
    </Sheet>}
  </div>;
}

/** The chapter a row of "What we assumed" sits in: the step of the box that changes it, else the report's own. */
const ASSUMED_STEP: Record<string, StepId> = { wcUsed: 'wc', drawings: 'costs', drawingsFlat: 'costs', proprietorTax: 'who', taxedAsBooked: 'who' };
function chapterOf(a: Assumption, s: ReportState): StepId {
  return a.to ? stepOfBox(a.to, s) : ASSUMED_STEP[a.id] ?? 'check';
}

/** A chapter's lines: its answers as typed, each with the limit it breaks and whether it is the reader's own over an assumption. */
function linesOf(p: ReviewProps, id: StepId, run: (go: () => void) => void): Line[] {
  const rows = p.rows[id] ?? [];
  const out: Line[] = rows.map(([label, text, box], k) => {
    const key = box ?? `${id}-${k}`;
    const product = box && /^fld-product-(\d+)-/.exec(box);
    const limit = box ? p.limits.get(box) ?? (product ? p.limits.get(`fld-product-${product[1]}-units`) ?? p.limits.get(`fld-product-${product[1]}-price`) : undefined) : undefined;
    const was = box ? p.changed?.get(box) : undefined;
    const band = box ? p.bands?.get(box) : undefined;
    return { key, label, text, limit, ...(band ? { band } : {}), yours: p.pro && !!box && p.assumedBoxes.has(box), ...(was !== undefined ? { was } : {}), go: () => run(() => { if (box) p.toRow(box); }) };
  });
  // A limit on a box with no line read back (the days, the use of the capacity, the growths): said in its chapter all the same.
  const keys = new Set(out.map((l) => l.key));
  for (const [box, text] of p.limits) {
    if (keys.has(box) || stepOfBox(box, p.s) !== id || /^fld-product-/.test(box) && out.some((l) => l.key.startsWith(box.replace(/-(units|price)$/, '')))) continue;
    out.push({ key: box, label: labelOfBox(box), text: '', limit: text, go: () => run(() => p.toRow(box)) });
  }
  // A band past on a box with no line read back (the use, the growths, the margin): said in its chapter all the same.
  for (const [box, band] of p.bands ?? []) {
    if (keys.has(box) || out.some((l) => l.key === box) || stepOfBox(box, p.s) !== id) continue;
    out.push({ key: box, label: labelOfBox(box), text: '', band, go: () => run(() => p.toRow(box)) });
  }
  return out;
}
const BOX_NAME: Record<string, string> = {
  'fld-days-stock': 'Days of stock', 'fld-days-debtors': 'Days buyers take to pay', 'fld-days-creditors': 'Days you take to pay', 'fld-utilisation': 'Use of the capacity',
  'fld-salesGrowth': 'Sales: growth a year', 'fld-priceGrowth': 'The price: growth a year', 'fld-fixedGrowth': 'Fixed costs: growth a year', 'fld-wcRate': 'Working capital’s rate', 'fld-variablePct': 'The margin the costs leave',
  'fld-cashAtStart': 'Your own money kept', 'fld-tl-amount': 'Term loan', 'fld-tl-rate': 'Interest rate', 'fld-tl-moratorium': 'Holiday', 'fld-years': 'Repayment after it',
};
const labelOfBox = (box: string) => BOX_NAME[box] ?? 'This figure';

/** The one figure a folded chapter shows on its line: the engine's sum where there is one, else the first answer as typed. */
function keyOf(id: StepId, lines: Line[], sums: ReviewSums, view?: { tables: ViewTable[] }): string | undefined {
  if (id === 'cost') { const t = totalOf(view, 'cost'); if (t !== undefined) return rs(t); if (sums.cost) return rs(sums.cost.total); }
  if (id === 'sales' && sums.sales) return `${rs(sums.sales.year)} ${SAY.aYear}`;
  if (id === 'wc' && sums.wc) return rs(sums.wc.limit);
  return lines.find((l) => l.text)?.text;
}
const totalOf = (view: { tables: ViewTable[] } | undefined, id: string) => view?.tables.find((t) => t.id === id)?.rows.find((r) => r.kind === 'total')?.n?.[0];

function Chapter({ id, lines, sums, view, fresh, assumed, tagged }: { id: StepId; lines: Line[]; sums: ReviewSums; view?: { tables: ViewTable[] }; fresh?: string; assumed: Assumption[]; tagged: boolean }) {
  const sales = id === 'sales' && sums.sales ? sums.sales : undefined;
  const sold = (l: Line) => sales?.lines.find((x) => l.key.startsWith('fld-product-') && (x.name === l.label));
  return <div class="review-body">
    {lines.length > 0 ? <ul class="review-lines">{lines.map((l) => {
      const s = sold(l);
      return <li key={l.key}>
        <button type="button" data-case-entry data-k={l.key} title={`${l.label}: ${l.text || l.limit}`} onClick={l.go} aria-invalid={l.limit ? true : undefined}
          class={`review-line${l.limit ? ' is-off' : ''}${fresh === l.key ? ' review-fresh' : ''}`}>
          <span class="review-label">{l.label}{s && <span class="review-sub">{l.text}</span>}{l.yours && <span class="review-tag is-yours">{SAY.yours}</span>}
            {l.was !== undefined && <span data-testid="review-changed" class="review-sub review-changed" title={SAY.was(l.was)}>{SAY.changed}<span class="sr-only">. {SAY.was(l.was)}</span></span>}</span>
          <span class="review-val">{s ? rs(s.year) : l.text}</span>
          {l.limit ? <span class="review-fix">{l.limit}</span>
            : l.band && <span data-testid="review-band" class={`review-fix${l.band.confirmed ? ' is-note' : ''}`}>{l.band.confirmed ? SAY.sure(l.band) : `${l.band.text} ${SAY.source(l.band)}`}</span>}
        </button>
      </li>;
    })}</ul> : <Ruled />}
    {sumsOf(id, sums, view, !!sales)}
    {assumed.length > 0 && <div class="review-assumed">
      <p class="review-tag">{tagged ? SAY.assumed : <span class="sr-only">{SAY.assumed}</span>}</p>
      <ul>{assumed.map((a) => <li key={a.id}>{a.go ? <button type="button" class="review-line is-assumed" onClick={a.go}><span class="review-label">{a.what}</span><span class="review-val">{a.brief ?? a.shown}</span></button>
        : <p class="review-line is-assumed"><span class="review-label">{a.what}</span><span class="review-val">{a.brief ?? a.shown}</span></p>}</li>)}</ul>
    </div>}
  </div>;
}

/** An empty chapter shows its shape: three faint rules where its lines will stand. */
const Ruled = () => <div aria-hidden="true" class="review-ruled"><span /><span /><span /></div>;

/** The chapter's sums: the engine's, set as a report sets them (a total under its rule, a bar of light washes). */
function sumsOf(id: StepId, sums: ReviewSums, view: { tables: ViewTable[] } | undefined, salesShown: boolean): ComponentChildren {
  if (id === 'cost') {
    const t = view?.tables.find((x) => x.id === 'cost');
    if (t) {
      // The lines the report adds to what was typed (the margin, the interest before sales), then its total.
      const typed = new Set(HEADS.map((h) => h.label));
      const added = t.rows.filter((r) => r.kind !== 'total' && !typed.has(r.label));
      const total = t.rows.find((r) => r.kind === 'total');
      return <>{added.map((r) => <Total key={r.label} label={r.label} value={r.values[0] ? `₹${r.values[0]}` : ''} quiet />)}
        {total && <Total label={SAY.projectCost} value={`₹${total.values[0]}`} />}</>;
    }
    return sums.cost && <Total label={SAY.soFar} value={rs(sums.cost.total)} note={SAY.costLeaves} />;
  }
  if (id === 'loan') {
    const t = view?.tables.find((x) => x.id === 'finance');
    if (t) {
      const parts = t.rows.slice(0, t.rows.findIndex((r) => r.kind === 'total')).filter((r) => (r.n?.[0] ?? 0) > 0);
      return <Stack title={SAY.finance} parts={parts.map((r) => ({ label: r.label.replace(/:.*$/, ''), n: r.n?.[0] as number, text: `₹${r.values[0]}` }))} />;
    }
    if (!sums.funds) return null;
    return <>{sums.cost && <Stack title={SAY.finance} of={sums.cost.total} parts={sums.funds.lines.map((l) => ({ label: l.label, n: l.amount, text: rs(l.amount) }))} rest={SAY.rest} />}
      {sums.funds.loanSharePct !== undefined && <p class="review-note">{SAY.loanShare(sums.funds.loanSharePct)}</p>}</>;
  }
  if (id === 'wc' && sums.wc) return <><Total label={SAY.wcGap} value={rs(sums.wc.need)} quiet /><Total label={SAY.wcTurn} value={rs(sums.wc.turnover)} quiet /><Total label={SAY.wc} value={rs(sums.wc.limit)} /></>;
  if (id === 'sales' && salesShown && sums.sales) return <Total label={SAY.salesYear} value={rs(sums.sales.year)} />;
  if (id === 'costs' && sums.costs) {
    const c = sums.costs;
    return <>{c.variablePct !== undefined && c.leftPer100 !== undefined && <div class="review-chart">
      <p class="review-note">{SAY.per100}</p>
      <div aria-hidden="true" class="review-bar"><span class="is-wash" style={{ width: `${c.variablePct}%` }} /><span style={{ width: `${c.leftPer100}%` }} /></div>
      <p class="review-legend"><span><b class="num">₹{c.variablePct}</b> {SAY.moves}</span><span><b class="num">₹{c.leftPer100}</b> {SAY.left}</span></p>
    </div>}
    {c.fixedYear !== undefined && c.fixedMonth !== undefined && <Total label={SAY.fixed} value={`${rs(c.fixedYear)} ${SAY.aYear}`} note={`${rs(c.fixedMonth)} ${SAY.aMonth}`} quiet />}</>;
  }
  return null;
}

/** A total under the accountant's rule. */
const Total = ({ label, value, note, quiet }: { label: string; value: string; note?: string; quiet?: boolean }) =>
  <div class={`review-total${quiet ? ' is-quiet' : ''}`}><span class="review-label">{label}</span><span class="review-val num">{value}</span>{note && <span class="review-fix is-note">{note}</span>}</div>;

/** The means of finance as one bar of light washes against the cost: each part to scale, what is left of the cost unfilled. */
function Stack({ title, parts, of, rest }: { title: string; parts: { label: string; n: number; text: string }[]; of?: number; rest?: string }) {
  const whole = Math.max(of ?? 0, parts.reduce((t, x) => t + x.n, 0));
  if (!(whole > 0)) return null;
  return <div class="review-chart">
    <p class="review-note">{title}</p>
    <div aria-hidden="true" class="review-bar">{parts.map((x, k) => <span key={x.label} class={`is-part-${k % 3}`} style={{ width: `${(x.n / whole) * 100}%` }} />)}</div>
    <ul class="review-legend">{parts.map((x, k) => <li key={x.label}><i aria-hidden="true" class={`is-part-${k % 3}`} />{x.label} <b class="num">{x.text}</b></li>)}
      {rest && of !== undefined && of > parts.reduce((t, x) => t + x.n, 0) && <li><i aria-hidden="true" />{rest}</li>}</ul>
  </div>;
}

/** The line just filled: the one whose words changed since the last answer, marked until the next (never on opening). */
function useFresh(rows: Record<string, Row[]>): string | undefined {
  const seen = useRef<Map<string, string>>(), [fresh, setFresh] = useState<string>();
  const now = new Map(Object.values(rows).flat().map(([, t, box], k) => [box ?? `#${k}`, t] as [string, string]));
  const sig = [...now].map(([k, t]) => `${k}=${t}`).join('|');
  useEffect(() => {
    const was = seen.current;
    seen.current = now;
    if (!was) return;
    const changed = [...now].find(([k, t]) => was.get(k) !== t);
    if (changed) setFresh(changed[0]);
  }, [sig]);
  return fresh;
}
