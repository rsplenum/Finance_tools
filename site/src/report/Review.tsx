/**
 * The data review on the project report (REVIEW1, `docs/design-reference/review-11/REVIEW.md`, "The plan", point 1): the
 * case so far is the report itself, set as each answer lands. The frame is the shared one (`worked/Review.tsx`, REVIEW2);
 * this file hands it the report's chapters: each answer as typed, with the hard limit it breaks (D-UX-438, `limits.ts`) or
 * the band it is past (RANGE1), Yours in Professional over an assumption, Changed at the check (MEND1); the sums under them
 * the engine's (`engine/report-review.ts`, each worked twice), marked with what they leave out (D-UX-358), and once the
 * report is worked, its own cost and means of finance; every assumption in its chapter. Test ids: `rep-head-<id>`,
 * `rep-left` (and `-bar`, `-sheet`). Nothing here works out a figure (rule 12).
 */
import type { ComponentChildren } from 'preact';
import { inr } from '../../../engine/util';
import { HEADS } from '../../../engine/report';
import { reviewSums, type ReviewSums } from '../../../engine/report-review';
import { DataReview, Stack, Total, type ReviewChapter, type ReviewLine } from '../worked/Review';
import type { Assumption } from './CheckPage';
import type { BandAsk } from './limits';
import { stepOfBox, type Step, type StepId } from './steps';
import { inputOf, type ReportPreview, type ReportState, type ViewTable } from './model';

type Row = [string, string, string?, string?];
const rs = (n: number) => `₹${inr(n)}`;
const SAY = {
  noName: 'The business’s name, not given yet',
  soFar: 'Total so far', costLeaves: 'Before the margin for working capital and the interest before sales, which the report adds.',
  projectCost: 'Total cost of the project', finance: 'Means of finance', rest: 'You bring in the rest',
  loanShare: (p: number) => `The loan is ${p.toFixed(0)}% of the cost so far.`, salesYear: 'Sales in a full year', aYear: 'a year',
  per100: 'Of each ₹100 of sales', moves: 'costs that move with sales', left: 'left for fixed costs, the loan and profit',
  fixed: 'Fixed costs', aMonth: 'a month', wcGap: 'The gap the days leave', wcTurn: 'By the turnover method', wc: 'The limit, the lower of the two',
  sure: (b: BandAsk) => `${b.eq}: you said it is right.`, source: (b: BandAsk) => `Source: ${b.source.what}.`, sheet: 'Your report so far', end: 'Your report',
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


export function Review(p: ReviewProps) {
  const sums = reviewSums(inputOf(p.s));
  const view = p.p.view && !p.p.blocked ? p.p.view : undefined;
  const chapters: ReviewChapter[] = p.steps.map((st) => {
    const lines = linesOf(p, st.id), salesShown = st.id === 'sales' && !!sums.sales;
    return { id: st.id, name: st.name, left: p.done(st.id) ? 0 : p.left[st.id] ?? 0, done: p.done(st.id), key: keyOf(st.id, lines, sums, view),
      lines: lines.map((l) => { const sold = salesShown ? sums.sales!.lines.find((x) => l.key.startsWith('fld-product-') && x.name === l.label) : undefined;
        return sold ? { ...l, sub: l.text, value: rs(sold.year) } : l; }),
      sums: sumsOf(st.id, sums, view, salesShown),
      assumed: p.assumed.filter((a) => chapterOf(a, p.s) === st.id).map((a) => ({ id: a.id, what: a.what, shown: a.brief ?? a.shown, ...(a.go ? { go: a.go } : {}) })) };
  });
  return <DataReview chapters={chapters} at={p.at} onGo={p.onGo} title={p.s.doc.name} untitled={SAY.noName} label="Steps of the report"
    tid={(id) => `rep-head-${id}`} counted left={p.total} leftTid="rep-left" sheet={SAY.sheet} end={SAY.end} all={p.end} />;
}

/** The chapter a row of "What we assumed" sits in: the step of the box that changes it, else the report's own. */
const ASSUMED_STEP: Record<string, StepId> = { wcUsed: 'wc', drawings: 'costs', drawingsFlat: 'costs', proprietorTax: 'who', taxedAsBooked: 'who' };
function chapterOf(a: Assumption, s: ReportState): StepId {
  return a.to ? stepOfBox(a.to, s) : ASSUMED_STEP[a.id] ?? 'check';
}

/** A chapter's lines: its answers as typed, each with the limit it breaks and whether it is the reader's own over an assumption. */
function linesOf(p: ReviewProps, id: StepId): ReviewLine[] {
  const rows = p.rows[id] ?? [];
  const out: ReviewLine[] = rows.map(([label, text, box], k) => {
    const key = box ?? `${id}-${k}`;
    const product = box && /^fld-product-(\d+)-/.exec(box);
    const limit = box ? p.limits.get(box) ?? (product ? p.limits.get(`fld-product-${product[1]}-units`) ?? p.limits.get(`fld-product-${product[1]}-price`) : undefined) : undefined;
    const was = box ? p.changed?.get(box) : undefined;
    const band = box ? p.bands?.get(box) : undefined;
    return { key, label, text, limit, ...(band && !limit ? { note: noteOf(band) } : {}), yours: p.pro && !!box && p.assumedBoxes.has(box), ...(was !== undefined ? { was } : {}), go: () => { if (box) p.toRow(box); } };
  });
  // A limit on a box with no line read back (the days, the use of the capacity, the growths): said in its chapter all the same.
  const keys = new Set(out.map((l) => l.key));
  for (const [box, text] of p.limits) {
    if (keys.has(box) || stepOfBox(box, p.s) !== id || /^fld-product-/.test(box) && out.some((l) => l.key.startsWith(box.replace(/-(units|price)$/, '')))) continue;
    out.push({ key: box, label: labelOfBox(box), text: '', limit: text, go: () => p.toRow(box) });
  }
  // A band past on a box with no line read back (the use, the growths, the margin): said in its chapter all the same.
  for (const [box, band] of p.bands ?? []) {
    if (keys.has(box) || out.some((l) => l.key === box) || stepOfBox(box, p.s) !== id) continue;
    out.push({ key: box, label: labelOfBox(box), text: '', note: noteOf(band), go: () => p.toRow(box) });
  }
  return out;
}
/** RANGE1: a figure past its usual band, with its source; once confirmed, a quiet word. */
const noteOf = (b: BandAsk) => ({ text: b.confirmed ? SAY.sure(b) : `${b.text} ${SAY.source(b)}`, quiet: !!b.confirmed, testid: 'review-band' });
const BOX_NAME: Record<string, string> = {
  'fld-days-stock': 'Days of stock', 'fld-days-debtors': 'Days buyers take to pay', 'fld-days-creditors': 'Days you take to pay', 'fld-utilisation': 'Use of the capacity',
  'fld-salesGrowth': 'Sales: growth a year', 'fld-priceGrowth': 'The price: growth a year', 'fld-fixedGrowth': 'Fixed costs: growth a year', 'fld-wcRate': 'Working capital’s rate', 'fld-variablePct': 'The margin the costs leave',
  'fld-cashAtStart': 'Your own money kept', 'fld-tl-amount': 'Term loan', 'fld-tl-rate': 'Interest rate', 'fld-tl-moratorium': 'Holiday', 'fld-years': 'Repayment after it',
};
const labelOfBox = (box: string) => BOX_NAME[box] ?? 'This figure';

/** The one figure a folded chapter shows on its line: the engine's sum where there is one, else the first answer as typed. */
function keyOf(id: StepId, lines: ReviewLine[], sums: ReviewSums, view?: { tables: ViewTable[] }): string | undefined {
  if (id === 'cost') { const t = totalOf(view, 'cost'); if (t !== undefined) return rs(t); if (sums.cost) return rs(sums.cost.total); }
  if (id === 'sales' && sums.sales) return `${rs(sums.sales.year)} ${SAY.aYear}`;
  if (id === 'wc' && sums.wc) return rs(sums.wc.limit);
  return lines.find((l) => l.text)?.text;
}
const totalOf = (view: { tables: ViewTable[] } | undefined, id: string) => view?.tables.find((t) => t.id === id)?.rows.find((r) => r.kind === 'total')?.n?.[0];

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

