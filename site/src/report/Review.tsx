/**
 * The data review on the project report (REVIEW1, `docs/design-reference/review-11/REVIEW.md`, "The plan", point 1): the
 * case so far is the report itself, set as each answer lands. The frame is the shared one (`worked/Review.tsx`, REVIEW2);
 * this file hands it the report's chapters: each answer as typed, with the hard limit it breaks (D-UX-438, `limits.ts`) or
 * the band it is past (RANGE1), Yours in Expert over an assumption, Changed at the check (MEND1); the sums under them
 * the engine's (`engine/report-review.ts`, each worked twice), marked with what they leave out (D-UX-358), and once the
 * report is worked, its own cost and means of finance; every assumption in its chapter. Test ids: `rep-head-<id>`,
 * `rep-left` (and `-bar`, `-sheet`). Nothing here works out a figure (rule 12).
 */
import type { ComponentChildren } from 'preact';
import { inr } from '../../../engine/util';
import { HEADS } from '../../../engine/report';
import { reviewSums, type ReviewSums } from '../../../engine/report-review';
import { Stack, Total, type ReviewLine } from '../worked/Review';
import { LiveSheet, type LiveSheetProps, type SheetFinPair, type SheetFinRow, type SheetFindings, type SheetKpi, type SheetRatioRow, type SheetSection } from '../worked/LiveSheet';
import { otherOf } from './offers';
import type { BandAsk } from './limits';
import type { OfficerAsked } from './officer-notes';
import { ruledOut } from './choices';
import { stepOfBox, type Step, type StepId } from './steps';
import { costLabel, inputOf, type ReportPreview, type ReportState, type ViewTable } from './model';
import { glanceKpis, glanceReturns, ratioParts, type GlanceKpi } from './glance';

type Row = [string, string, string?, string?];
const rs = (n: number) => `₹${inr(n)}`;
const SAY = {
  noName: 'Your case',
  soFar: 'Total so far', costLeaves: 'The report adds working capital and the interest due before the first sale.', costLeavesIdc: 'The report adds the interest due before the first sale.',
  projectCost: 'Total cost of project', finance: 'Means of finance', rest: 'Your contribution: the balance',
  loanShare: (p: number) => `The loan is ${p.toFixed(0)}% of the cost so far.`, salesYear: 'Sales in a full year', aYear: 'a year',
  per100: 'Of each ₹100 of sales', left: 'left for fixed costs, the loan and profit',
  fixed: 'Fixed costs', aMonth: 'a month', wcNeed: 'Working-capital requirement, a full first year', wcLimit: 'Not in the cost of project: working-capital limit (cash credit)', exposure: 'Total credit exposure: term loan and working-capital limit',
  sure: (b: BandAsk) => `${b.eq}: you said it is right.`, source: (b: BandAsk) => `Source: ${b.source.what}.`, sheet: 'Your report so far', end: 'Your report',
};

/** One thing the report assumes until changed (D-UX-32): what, its value in a few words, the whole of it, why in one
 * sentence (the data file's `reason`) and why in full. Shown in the notepad's assumptions. */
export interface Assumption { id: string; what: string; brief?: string; shown: string; reason?: string; why: string; to?: string; go?: (e: Event) => void }
export interface ReviewProps {
  s: ReportState; p: ReportPreview; pro: boolean;
  steps: Step[]; at: number; left: Record<StepId, number>; total: number;
  /** Whether a step's answers are in, as the page judges it. */
  done: (id: StepId) => boolean;
  rows: Record<string, Row[]>; toRow: (box: string) => void; onGo: (i: number) => void;
  /** Inline in-situ editor builders for right-panel rows, benchmarks & assumptions. */
  inlineFor?: (box: string) => ((done: () => void) => ComponentChildren) | undefined;
  inlineAssumedFor?: (a: Assumption) => ((done: () => void) => ComponentChildren) | undefined;
  benchInlineFor?: (id: string) => ((done: () => void) => ComponentChildren) | undefined;
  preparedText?: string;
  assumed: Assumption[];
  /** The hard limits broken, by box (`limits.ts`). */
  limits: Map<string, string>;
  /** RANGE1: the figures past a usual band, by box (`limits.ts`), asked or confirmed. */
  bands?: Map<string, BandAsk>;
  /** The boxes an assumption stands in for: a line typed in one reads Yours in Expert. */
  assumedBoxes: Set<string>;
  /** On "Your report": every chapter open. */
  end: boolean;
  /** The boxes a way used at the check changed (MEND1), each with the figure it was before. */
  changed?: Map<string, string>;
}


export interface ReportReviewExtras {
  /** PR-22: the first full year loses money before the loan, or leaves too little for it, said while the case is asked. */
  alert?: string; alertBad?: boolean; alertBrief?: string;
  verdict?: { head: string; work: string; text: string; tone: 'good' | 'warn' | 'bad' };
  glance?: ComponentChildren;
}

export function buildReportSheet(p: ReviewProps & ReportReviewExtras): Omit<LiveSheetProps, 'at' | 'onGo' | 'hidePhoneBar'> {
  const sums = reviewSums(inputOf(p.s));
  const view = p.p.view && !p.p.blocked ? p.p.view : undefined;

  const costNum = totalOf(view, 'cost') ?? sums.cost?.total;
  const promotersLine = view?.tables.find((t) => t.id === 'finance')?.rows.find((r) => r.label.startsWith('Promoters'));
  const ownNum = promotersLine?.n?.[0] ?? (sums.cost && sums.funds ? Math.max(0, sums.cost.total - sums.funds.lines.reduce((a, b) => a + b.amount, 0)) : undefined);
  const loanLine = sums.funds?.lines[0]?.amount ?? view?.tables.find((t) => t.id === 'finance')?.rows.find((r) => r.label.startsWith('Term loan'))?.n?.[0];

  // Build unified Side-by-Side Cost of Project | Means of Finance table (matching attached A4 demo)
  const costTable = view?.tables.find((t) => t.id === 'cost');
  const finTable = view?.tables.find((t) => t.id === 'finance');
  const costHeadKeyFor = (label: string) => {
    const h = HEADS.find((x) => x.label === label || label.toLowerCase().includes(x.id));
    return h ? `fld-cost-${h.id}` : undefined;
  };
  const finKeyFor = (label: string) => {
    if (label.startsWith('Term loan')) return 'fld-tl-amount';
    if (label.includes('subsidy')) return 'fld-subsidy';
    if (label.includes('Unsecured')) return 'fld-unsecured';
    return undefined;
  };

  let sideTables: SheetFinPair | undefined;
  const leftRows: SheetFinRow[] = [];
  const rightRows: SheetFinRow[] = [];
  if (costTable && finTable) {
    for (const r of costTable.rows) {
      if (r.kind === 'total') continue;
      const boxKey = costHeadKeyFor(r.label);
      const inline = boxKey ? p.inlineFor?.(boxKey) : undefined;
      leftRows.push({
        key: boxKey ?? `cost-${r.label}`,
        label: r.label,
        amount: r.values[0] ? `₹${r.values[0]}` : '—',
        ...(inline ? { inline } : {}),
      });
    }
    // A line under the total (what the promoters' contribution holds, the cash kept) is a memo beside the sum, set muted.
    const finEnd = finTable.rows.findIndex((r) => r.kind === 'total');
    for (const [k, r] of finTable.rows.entries()) {
      if (r.kind === 'total') continue;
      const boxKey = finKeyFor(r.label);
      const inline = boxKey ? p.inlineFor?.(boxKey) : undefined;
      rightRows.push({
        key: boxKey ?? `fin-${r.label}`,
        label: r.label,
        amount: r.values[0] ? `₹${r.values[0]}` : '—',
        ...(finEnd >= 0 && k > finEnd ? { memo: true } : {}),
        ...(inline ? { inline } : {}),
      });
    }
    const costTot = costTable.rows.find((r) => r.kind === 'total')?.values[0];
    const finTot = finTable.rows.find((r) => r.kind === 'total')?.values[0];
    if (leftRows.length || rightRows.length) {
      sideTables = {
        leftTitle: 'Cost of project',
        leftRows,
        leftTotal: { label: 'Total cost of project', amount: costTot ? `₹${costTot}` : rs(costNum ?? 0) },
        rightTitle: 'Means of finance',
        rightRows,
        rightTotal: { label: 'Total means of finance', amount: finTot ? `₹${finTot}` : rs(costNum ?? 0) },
      };
    }
  } else if ((sums.cost && sums.cost.total > 0) || (sums.funds && sums.funds.lines.length > 0)) {
    for (const h of HEADS) {
      const n = Number(String(p.s.cost[h.id] ?? '').replace(/[^0-9.]/g, ''));
      if (!p.s.cost[h.id]?.trim()) continue;
      const boxKey = `fld-cost-${h.id}`;
      const inline = p.inlineFor?.(boxKey);
      leftRows.push({
        key: boxKey,
        label: h.label,
        amount: Number.isFinite(n) && n > 0 ? `₹${inr(n)}` : p.s.cost[h.id],
        ...(inline ? { inline } : {}),
      });
    }
    // PR-06: the working capital, a part of the cost as soon as its facts are in.
    for (const l of sums.cost?.lines ?? []) if (l.id === 'margin' || l.id === 'wc') leftRows.push({ key: 'cost-wc', label: l.label, amount: rs(l.amount) });
    if (ownNum !== undefined && sums.cost) {
      const pct = sums.cost.total > 0 ? ((ownNum / sums.cost.total) * 100).toFixed(0) : '0';
      rightRows.push({ key: 'promoters', label: `Promoters’ contribution (${pct}%)`, amount: rs(ownNum) });
    }
    for (const l of sums.funds?.lines ?? []) {
      const boxKey = finKeyFor(l.label);
      const inline = boxKey ? p.inlineFor?.(boxKey) : undefined;
      rightRows.push({ key: boxKey ?? l.label, label: l.label, amount: rs(l.amount), ...(inline ? { inline } : {}) });
    }
    if (sums.exposure) {
      if (!sums.wcAsk?.composite) rightRows.push({ key: 'fin-wc', label: SAY.wcLimit, amount: rs(sums.exposure.wcLimit), memo: true });
      rightRows.push({ key: 'fin-exposure', label: SAY.exposure, amount: rs(sums.exposure.total), memo: true });
    }
    if (leftRows.length || rightRows.length) {
      sideTables = {
        leftTitle: 'Cost of the project',
        leftRows,
        leftTotal: { label: SAY.soFar, amount: sums.cost ? rs(sums.cost.total) : '—' },
        rightTitle: 'Means of finance',
        rightRows,
        rightTotal: { label: 'Total funds', amount: sums.cost ? rs(sums.cost.total) : rs(loanLine ?? 0) },
      };
    }
  }

  // Filter rows already shown in sideTables so Ops & Terms never repeats cost heads or loan/subsidy/unsecured lines
  const tabledKeys = new Set([...leftRows, ...rightRows].map((r) => r.key));
  // A head's figure is said once (UX-46.5): not beside its head when the head's own total or one of the five figures says it.
  const glance = glanceKpis(p.s, p.p), said = new Set(glance.map((k) => k.value).filter(Boolean));
  const chapters: SheetSection[] = p.steps.map((st) => {
    const lines = linesOf(p, st.id), salesShown = st.id === 'sales' && !!sums.sales;
    const showsSums = !sideTables || (st.id !== 'cost' && st.id !== 'loan');
    const key = keyOf(st.id, lines, sums, view), keySaid = !!key && (said.has(key) || (showsSums && ((st.id === 'cost' && !!sums.cost) || (st.id === 'sales' && !!sums.sales))));
    const filteredLines = sideTables
      ? lines.filter((l) => !tabledKeys.has(l.key))
      : lines;
    return {
      id: st.id,
      name: st.name,
      left: p.done(st.id) ? 0 : p.left[st.id] ?? 0,
      done: p.done(st.id),
      key: keySaid ? undefined : key,
      lines: filteredLines.map((l) => {
        const sold = salesShown ? sums.sales!.lines.find((x) => l.key.startsWith('fld-product-') && x.name === l.label) : undefined;
        const inline = p.inlineFor?.(l.key);
        const base = sold ? { ...l, sub: l.text, value: rs(sold.year) } : l;
        return inline ? { ...base, inline } : base;
      }),
      // The requirement behind the cost's working-capital line, which the table beside it does not hold (PR-06).
      sums: st.id === 'cost' && sums.wcAsk && sums.wcAsk.need > 0.5 ? <>{showsSums && sumsOf(st.id, sums, view, salesShown)}<Total label={SAY.wcNeed} value={rs(sums.wcAsk.need)} quiet /></>
        : showsSums ? sumsOf(st.id, sums, view, salesShown) : undefined,
      assumed: p.assumed.filter((a) => chapterOf(a, p.s) === st.id).map((a) => {
        const inline = p.inlineAssumedFor?.(a);
        return { id: a.id, what: a.what, shown: a.brief ?? a.shown, ...(a.go ? { go: a.go } : {}), ...(inline ? { inline } : {}) };
      }),
    };
  });

  // REV46: the five figures from the one At a glance (glance.ts), the paper's first page reading the same.
  const inlineOf: Record<GlanceKpi['id'], ((done: () => void) => ComponentChildren) | undefined> = {
    cost: p.inlineFor?.('fld-cost-machinery') ?? p.inlineFor?.('fld-cost-building') ?? p.inlineFor?.('fld-cost-land'),
    loan: p.inlineFor?.('fld-tl-amount'),
    own: p.inlineFor?.('fld-cashAtStart') ?? p.inlineFor?.('fld-unsecured'),
    wc: p.inlineFor?.('fld-wcLimit') ?? p.inlineFor?.('fld-wcBy-worked'),
    sales: p.inlineFor?.('fld-sales') ?? p.inlineFor?.('fld-product-0-units'),
  };
  const kpis: SheetKpi[] = glance.map((k) => ({ ...k, inline: inlineOf[k.id] }));

  // Key ratios (REV47): each lender's ratio as its figure, then its year and benchmark; the returns stand at the top, never here.
  const ratioRows: SheetRatioRow[] = (p.p.checks ?? []).map((c) => {
    const inline = p.benchInlineFor?.(c.id), part = ratioParts(c);
    return { id: c.id, label: c.label, value: `${c.worst} ${part.bench}`.trim(), figure: part.figure, meta: part.meta, bench: part.bench,
      alert: c.verdict === 'misses', ...(inline ? { inline } : {}) };
  });
  // ISCR2 (D-POL-75): the interest service cover beside the DSCR, its lowest year leading as the DSCR's rows do; lenders
  // set their own level, so no benchmark and no alert.
  const ic = p.p.readings?.iscr;
  if (ic && ratioRows.length) ratioRows.push({ id: 'iscr', label: ic.label, value: `${ic.lowest} in ${ic.lowestYear}; ${ic.average} on average`,
    figure: ic.lowest, meta: `in ${ic.lowestYear}; ${ic.average} on average`, bench: '(no set level)' });
  const returns = glanceReturns(p.p);

  let findings: SheetFindings | undefined;
  if (view && (p.end || ratioRows.length > 0)) {
    findings = {
      ratios: ratioRows,
      ratiosTitle: 'Key ratios',
    };
  }

  const yearsSpan = view?.years?.length ? `${view.years[0]} to ${view.years[view.years.length - 1]}` : undefined;
  const subParts = [p.s.borrower ? p.s.borrower : undefined, p.s.doc.activity || undefined, p.s.scheme === 'other' ? otherOf(p.s)?.short : p.s.scheme ? p.s.scheme.toUpperCase() : undefined, yearsSpan].filter(Boolean);

  return {
    chapters,
    title: p.s.doc.name,
    untitled: SAY.noName,
    titleInline: p.inlineFor?.('fld-rep-name'),
    subtitle: subParts.length ? subParts.join(' · ') : undefined,
    subtitleInline: p.inlineFor?.('fld-rep-activity'),
    section: 'Operations & facility',
    preparedText: p.preparedText,
    ...(p.alert ? { alert: p.alert, alertBad: p.alertBad, ...(p.alertBrief ? { alertBrief: p.alertBrief } : {}) } : {}),
    label: 'Steps of the report',
    tid: (id) => `rep-head-${id}`,
    counted: true,
    left: p.total,
    leftTid: 'rep-left',
    sheet: SAY.sheet,
    endWord: SAY.end,
    all: p.end || ratioRows.length > 0,
    kpis,
    ...(returns ? { returns } : {}),
    sideTables,
    findings,
  };
}

export function Review(p: ReviewProps & ReportReviewExtras) {
  const sheet = buildReportSheet(p);
  return <LiveSheet {...sheet} at={p.at} onGo={p.onGo} />;
}

/** The chapter a row of "What we assumed" sits in: the step of the box that changes it, else the report's own. */
const ASSUMED_STEP: Record<string, StepId> = { wcUsed: 'cost', drawings: 'costs', drawingsFlat: 'costs', proprietorTax: 'who', companyTax: 'who', taxedAsBooked: 'who' };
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
  'fld-days-stock': 'Days of stock', 'fld-days-debtors': 'Days of debtors', 'fld-days-creditors': 'Days of creditors', 'fld-utilisation': 'Capacity utilisation',
  'fld-salesGrowth': 'Sales growth a year', 'fld-priceGrowth': 'Price growth a year', 'fld-fixedGrowth': 'Fixed costs growth a year', 'fld-fixedYears': 'Fixed costs by year', 'fld-wcRate': 'Interest rate on the limit', 'fld-variablePct': 'Margin after variable costs',
  'fld-cashAtStart': 'Additional cash buffer', 'fld-bankMargin': 'Bank’s required margin', 'fld-tl-amount': 'Term loan', 'fld-tl-rate': 'Interest rate', 'fld-tl-moratorium': 'Moratorium', 'fld-tenure': 'Total loan tenure',
};
const labelOfBox = (box: string) => BOX_NAME[box] ?? 'This figure';

/** The one figure a folded chapter shows on its line: the engine's sum where there is one, else the first answer as typed. */
function keyOf(id: StepId, lines: ReviewLine[], sums: ReviewSums, view?: { tables: ViewTable[] }): string | undefined {
  if (id === 'cost') { const t = totalOf(view, 'cost'); if (t !== undefined) return rs(t); if (sums.cost) return rs(sums.cost.total); }
  if (id === 'sales' && sums.sales) return `${rs(sums.sales.year)} ${SAY.aYear}`;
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
    return sums.cost && <Total label={SAY.soFar} value={rs(sums.cost.total)} note={sums.wcAsk ? SAY.costLeavesIdc : SAY.costLeaves} />;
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
  if (id === 'sales' && salesShown && sums.sales) return <Total label={SAY.salesYear} value={rs(sums.sales.year)} />;
  if (id === 'costs' && sums.costs) {
    const c = sums.costs;
    return <>{c.variablePct !== undefined && c.leftPer100 !== undefined && <div class="review-chart">
      {/* GFX1: a bar of 68 and 32 under "68% of sales" said the same twice; the one new fact, what is left, stays in words. */}
      <p class="review-note">{SAY.per100}: <b class="num">₹{c.leftPer100}</b> {SAY.left}</p>
    </div>}
    {c.fixedYear !== undefined && c.fixedMonth !== undefined && <Total label={SAY.fixed} value={`${rs(c.fixedYear)} ${SAY.aYear}`} quiet />}</>;
  }
  return null;
}


/** REPORT37-W4: the case notes on the officer's notepad, five short parts and not a head a step: every answer given, each
 * changed where it stands; the officer's queries under the line they question; the fields left blank by name alone. */
export interface NoteLine extends ReviewLine { inline?: (done: () => void) => ComponentChildren; asks: OfficerAsked[] }
export interface NoteBlank { key: string; label: string; wanted: boolean; inline?: (done: () => void) => ComponentChildren; go: () => void }
export interface NotePart { id: string; name: string; steps: StepId[]; left: number; lines: NoteLine[]; blanks: NoteBlank[]; added: { label: string; value: string }[]; total?: { label: string; value: string }; loose: OfficerAsked[] }
const NOTE_PARTS: { id: string; name: string; steps: StepId[] }[] = [
  { id: 'who', name: 'The business', steps: ['project', 'kind', 'who'] },
  { id: 'cost', name: 'Cost of project', steps: ['cost'] },
  { id: 'loan', name: 'Loan and security', steps: ['scheme', 'pmegp', 'pmfme', 'loan', 'security'] },
  { id: 'sales', name: 'Sales', steps: ['sales'] },
  { id: 'costs', name: 'Running costs', steps: ['costs'] },
];
/** The fields a case may leave blank, each in the part its step belongs to; a head the choices rule out is never offered. */
const MAY_ADD: [string, string, ReportItemKey?][] = [
  ['fld-rep-name', 'Business name'], ['fld-rep-activity', 'Activity'], ['fld-rep-address', 'Address'], ['fld-rep-lender', 'Lender'], ['fld-rep-preparedBy', 'Prepared by'],
  ['fld-subsidy', 'Capital subsidy', 'subsidy'], ['fld-unsecured', 'Unsecured loans'], ['fld-collateral', 'Value of property'], ['fld-cashAtStart', 'Additional cash buffer'], ['fld-fixedYears', 'Fixed costs by year'],
];
type ReportItemKey = Parameters<ReturnType<typeof ruledOut>['has']>[0];
export function buildCaseNotes(p: ReviewProps, asks: OfficerAsked[], wanted: { label: string; to: string }[]): NotePart[] {
  const sums = reviewSums(inputOf(p.s)), view = p.p.view && !p.p.blocked ? p.p.view : undefined, out = ruledOut(p.s);
  const has = new Set(p.steps.map((st) => st.id));
  const cost = view?.tables.find((t) => t.id === 'cost'), typed = new Set(HEADS.flatMap((h) => [h.label, costLabel(p.s, h)]));
  return NOTE_PARTS.map((part): NotePart => {
    const steps = part.steps.filter((id) => has.has(id));
    const rows = steps.flatMap((id) => linesOf(p, id)), keys = new Set(rows.map((l) => l.key));
    const lines = rows.map((l): NoteLine => { const own = asks.filter((q) => q.box === l.key), inline = p.inlineFor?.(l.key);
      // The officer's query says a figure past its band and asks for it: never the band's own words as well.
      return { ...l, ...(own.length ? { note: undefined } : {}), asks: own, ...(inline ? { inline } : {}) }; });
    const blank = (key: string, label: string, must: boolean): NoteBlank => { const inline = p.inlineFor?.(key); return { key, label, wanted: must, go: () => p.toRow(key), ...(inline ? { inline } : {}) }; };
    const blanks = [...wanted.filter((w) => steps.includes(stepOfBox(w.to, p.s)) && !keys.has(w.to)).map((w) => blank(w.to, w.label, true)),
      ...(part.id === 'cost' ? HEADS.filter((h) => !p.s.cost[h.id].trim() && !(h.id === 'machinery' && out.has('machinery'))).map((h) => blank(`fld-cost-${h.id}`, costLabel(p.s, h), false)) : []),
      ...MAY_ADD.filter(([key, , item]) => !keys.has(key) && steps.includes(stepOfBox(key, p.s)) && !(item && out.has(item))).map(([key, label]) => blank(key, label, false))]
      .filter((b, i, all) => all.findIndex((x) => x.key === b.key) === i);
    const total = part.id === 'cost' ? (cost ? { label: SAY.projectCost, value: rs(totalOf(view, 'cost') ?? 0) } : sums.cost ? { label: SAY.soFar, value: rs(sums.cost.total) } : undefined)
      : part.id === 'sales' && sums.sales ? { label: SAY.salesYear, value: rs(sums.sales.year) }
        : part.id === 'costs' && sums.costs?.fixedYear !== undefined ? { label: 'Fixed costs in a full year', value: rs(sums.costs.fixedYear) } : undefined;
    const added = part.id === 'cost' && cost ? cost.rows.filter((r) => r.kind !== 'total' && !typed.has(r.label) && r.values[0]).map((r) => ({ label: r.label, value: `₹${r.values[0]}` })) : [];
    return { ...part, steps, left: steps.reduce((n, id) => n + (p.done(id) ? 0 : p.left[id] ?? 0), 0), lines, blanks, added, ...(total ? { total } : {}),
      loose: asks.filter((q) => steps.includes(q.step) && !keys.has(q.box)) };
  }).filter((x) => x.steps.length > 0);
}
