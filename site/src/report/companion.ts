/**
 * The companion beside the questions (NEW2, docs/WORKED-PAGE.md §7, docs/REPORT-GRADE.md §6): what the report reads so
 * far, its one picture, its outline with what each section still needs, and whether its pages are open. Nothing is
 * worked out here: the picture's rows are the engine's own DSCR table (model.ts), the reading is the engine's carry line
 * and checks, and the outline only counts the needs the engine and the document already list (rule 12).
 */
import type { BarRow } from '../worked/Bars';
import type { CarryView, ReportPreview, ReportState } from './model';
import { factsOf } from './model';
import { docNeeds, PARTS } from './document';
import { wordsNeeds } from './words';
import { STEP_IDS, type StepId } from './steps';
import { chartFigure, chartHead, chartScale, rupees } from '../money';

/** The steps a report is made in, by id: the outline sends each section to the step that fills it. */
export type StepKey = StepId;


/**
 * The picture (one chart, docs/WORKED-PAGE.md §4 part 3): the cash a year has for the loan (A) against what is due on it
 * (B), from the DSCR table the engine fills. Only a year below the usual level for the lowest DSCR (`level`) is marked:
 * a year that meets it is not called the tightest (Rahul's review of NEW2, point 6). A year with nothing due says so.
 */
export function chartRows(p: ReportPreview, level?: number): BarRow[] {
  const t = p.view?.tables.find((x) => x.id === 'dscr');
  if (!t || p.blocked) return [];
  const row = (label: string) => t.rows.find((r) => r.label === label);
  const a = row('Cash available (A)'), b = row('Debt service (B)'), d = row('DSCR (A ÷ B)');
  if (!a?.n || !b?.n || !d?.n) return [];
  const years = t.columns.filter((c) => c !== 'Total');
  // UX-43.10: in lakh or crore by the largest year's figure, the unit once in the chart's head (`chartUnit`).
  const s = chartScale(years.flatMap((_, i) => [a.n![i], b.n![i]])), inLakh = (n: number) => chartFigure(n, s);
  return years.flatMap((fy, i) => {
    const cash = a.n![i], due = b.n![i];
    if (cash === undefined || due === undefined) return [];
    const x = d.n![i], tight = level !== undefined && due > 0 && x !== undefined && Number.isFinite(x) && x < level, note = due ? undefined : 'nothing due';
    return [{
      key: fy, label: fy, a: cash, b: due, aText: inLakh(cash), bText: inLakh(due), ...(tight ? { tight } : {}), ...(note ? { note } : {}),
      spoken: `${fy}: cash available ${rupees(cash)}, repayments due ${rupees(due)}${tight ? `, below the benchmark ${level}` : ''}${note ? `, ${note}` : ''}`,
    }];
  });
}

/** The chart's unit, said once in its head (UX-43.10): the rows' own scale. */
export const chartUnit = (rows: BarRow[]) => chartHead(chartScale(rows.flatMap((r) => [r.a, r.b])));

/** The reading at the side's head: the loan carried, then the lowest and the average DSCR beside the usual level. */
export interface Reading { line?: string; figures: { label: string; value: string; level: string; ok: boolean }[]; wait?: string;
  /** PR-22: the first full year loses money before the loan, or leaves too little for it: said before the figures stand. */
  flag?: { text: string; bad: boolean } }
export function readingOf(p: ReportPreview, cv: CarryView | undefined): Reading {
  if (p.blocked) return { figures: [], wait: 'No figures while the two independent calculations do not agree.' };
  const flag = p.operating ? { flag: { text: p.operating.line, bad: p.operating.state === 'deficit' } } : {};
  if (!p.view) {
    // No count here: the rail over the steps holds the one count of what is left (UX-32 §4, POL4).
    return { ...flag, figures: [], wait: p.needs.length ? 'The figures show once the questions are answered.' : 'The figures show as you answer.' };
  }
  const pick = (id: string, label: string) => {
    const c = p.checks?.find((x) => x.id === id);
    return c?.value ? [{ label: c.part ? `${label} without ${c.part}` : label, value: c.value, level: c.level, ok: c.verdict !== 'misses' }] : [];
  };
  return { ...flag, line: cv?.bar, figures: [...pick('dscrLowest', 'Lowest DSCR'), ...pick('dscrAverage', 'Average DSCR')] };
}

/** A section of the report as the outline lists it: its name, the step that fills it, and what it still needs. */
export interface OutlineItem { part: string; title: string; step: StepKey; state: 'ready' | 'open' | 'optional'; here: boolean; text: string;
  /** Its words are said once over the list, as more than three rows share them (REP1, docs/DESIGN.md "Say it once"). */
  together?: boolean }

/**
 * The outline (REPORT-GRADE §6): each section of the paper, sent to the step that fills it. `left` is what each step
 * still needs (the page's own count on the progress line); `ok` is the figures checked and confirmed. A section still
 * open names the step that fills it, never a count: the rail holds the one count (UX-32 §4, POL4); the sections the
 * figures make wait on them together, said once over the list (`waits`), so their rows stay blank.
 */
export function outlineOf(s: ReportState, p: ReportPreview, left: Record<StepKey, number>, ok: boolean, step: StepKey): OutlineItem[] {
  const figures = !!p.view && !p.blocked, w = s.words, before = STEP_IDS.filter((k) => k !== 'check').reduce((n, k) => n + (left[k] ?? 0), 0);
  const money = (left.scheme ?? 0) + (left.pmegp ?? 0) + (left.pmfme ?? 0) + left.loan + (left.security ?? 0);
  const own = docNeeds(factsOf(s), w).length - wordsNeeds(w).length;
  const figured = (_n: number) => (p.blocked ? 'Waits on the figures to agree' : !figures ? '' : 'Ready');
  const inStep = (step: string, n: number) => (n ? `In ${step}` : 'Ready');
  const items: Omit<OutlineItem, 'state' | 'here'>[] = [
    { part: PARTS.cover, title: 'Cover', step: 'check', text: inStep('Your report', own) },
    { part: PARTS.glance, title: 'Project at a glance', step: 'check', text: figured(before) },
    // The chapters of words, drafted from the answers and read on the report (UX-43.13): nothing to accept.
    { part: PARTS.business, title: 'Promoter and enterprise', step: 'check', text: figured(before) },
    { part: PARTS.cost, title: 'Cost and means of finance', step: 'cost', text: left.cost ? inStep('Cost', 1) : inStep('Loan', money) },
    { part: PARTS.basis, title: 'Basis of projections', step: 'sales', text: left.sales ? inStep('Sales', 1) : inStep('Costs', left.costs ?? 0) },
    { part: PARTS.statements, title: 'Financial statements', step: 'check', text: figured(before) },
    { part: PARTS.ratios, title: 'DSCR and ratios', step: 'check', text: figured(before) },
    { part: PARTS.repayment, title: 'Repayment schedule', step: 'loan', text: figured(before) },
  ];
  // "You are here" once: at the first section the step in hand fills; on the report, its glance, where the page opens.
  const at = step === 'check' ? items.findIndex((x) => x.part === PARTS.glance) : items.findIndex((x) => x.step === step);
  const n = (t: string) => items.filter((x) => x.text === t).length;
  return items.map((x, i) => ({ ...x, here: i === at, state: x.text === 'Ready' ? 'ready' : x.text.endsWith('(optional)') ? 'optional' : 'open',
    ...(x.text && x.text !== 'Ready' && n(x.text) > 3 ? { together: true } : {}) }));
}

/** The words more than three sections share ("Check the figures"), said once over the outline; their rows carry the mark. */
export const togetherOf = (items: OutlineItem[]) => items.find((x) => x.together)?.text;
