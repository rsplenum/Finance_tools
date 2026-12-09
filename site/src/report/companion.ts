/**
 * The companion beside the questions (NEW2, docs/WORKED-PAGE.md §7, docs/REPORT-GRADE.md §6): what the report reads so
 * far, its one picture, its outline with what each section still needs, and whether its pages are open. Nothing is
 * worked out here: the picture's rows are the engine's own DSCR table (model.ts), the reading is the engine's carry line
 * and checks, and the outline only counts the needs the engine and the document already list (rule 12).
 */
import type { BarRow } from '../worked/Bars';
import type { CarryView, ReportPreview, ReportState } from './model';
import { docNeeds, PARTS, readNeeds } from './document';
import { wordsNeeds } from './words';
import { STEP_IDS, type StepId } from './steps';

/** The steps a report is made in, by id: the outline sends each section to the step that fills it. */
export type StepKey = StepId;

const inLakh = (n: number) => (n / 1e5).toFixed(2);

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
  return years.flatMap((fy, i) => {
    const cash = a.n![i], due = b.n![i];
    if (cash === undefined || due === undefined) return [];
    const x = d.n![i], tight = level !== undefined && due > 0 && x !== undefined && Number.isFinite(x) && x < level, note = due ? undefined : 'nothing due';
    return [{
      key: fy, label: fy, a: cash, b: due, aText: inLakh(cash), bText: inLakh(due), ...(tight ? { tight } : {}), ...(note ? { note } : {}),
      spoken: `${fy}: cash for the loan ₹${inLakh(cash)} lakh, due ₹${inLakh(due)} lakh${tight ? `, below the benchmark ${level}` : ''}${note ? `, ${note}` : ''}`,
    }];
  });
}

/** The reading at the side's head: the loan carried, then the lowest and the average DSCR beside the usual level. */
export interface Reading { line?: string; figures: { label: string; value: string; level: string; ok: boolean }[]; wait?: string }
export function readingOf(p: ReportPreview, cv: CarryView | undefined): Reading {
  if (p.blocked) return { figures: [], wait: 'No figures while the two computations disagree.' };
  if (!p.view) {
    // No count here: the rail over the steps holds the one count of what is left (UX-32 §4, POL4).
    return { figures: [], wait: p.needs.length ? 'The figures show once the questions are answered.' : 'The figures show as you answer.' };
  }
  const pick = (id: string, label: string) => {
    const c = p.checks?.find((x) => x.id === id);
    return c?.value ? [{ label: c.part ? `${label} without ${c.part}` : label, value: c.value, level: c.level, ok: c.verdict !== 'misses' }] : [];
  };
  return { line: cv?.bar, figures: [...pick('dscrLowest', 'Lowest DSCR'), ...pick('dscrAverage', 'Average DSCR')] };
}

/** A section of the report as the outline lists it: its name, the step that fills it, and what it still needs. */
export interface OutlineItem { part: string; title: string; step: StepKey; state: 'ready' | 'open' | 'optional'; here: boolean; text: string;
  /** Its words are said once over the list, as more than three rows share them (REP1, docs/DESIGN.md "Say it once"). */
  together?: boolean }
const many = (n: number, one: string, more: string) => (n === 1 ? `1 ${one}` : `${n} ${more}`);

/**
 * The outline (REPORT-GRADE §6): each section of the paper, sent to the step that fills it. `left` is what each step
 * still needs (the page's own count on the progress line); `ok` is the figures checked and confirmed. A section still
 * open names the step that fills it, never a count: the rail holds the one count (UX-32 §4, POL4); the sections the
 * figures make wait on them together, said once over the list (`waits`), so their rows stay blank.
 */
export function outlineOf(s: ReportState, p: ReportPreview, left: Record<StepKey, number>, ok: boolean, step: StepKey): OutlineItem[] {
  const figures = !!p.view && !p.blocked, w = s.words, before = STEP_IDS.filter((k) => k !== 'words' && k !== 'check').reduce((n, k) => n + (left[k] ?? 0), 0);
  const money = (left.scheme ?? 0) + (left.pmegp ?? 0) + left.loan + (left.security ?? 0) + (left.wc ?? 0);
  const own = docNeeds(s.doc, w).length - wordsNeeds(w).length;
  const figured = (_n: number) => (p.blocked ? 'Waits on the figures to agree' : !figures ? '' : ok ? 'Ready' : 'Check the figures');
  const inStep = (step: string, n: number) => (n ? `In ${step}` : 'Ready');
  const items: Omit<OutlineItem, 'state' | 'here'>[] = [
    { part: PARTS.cover, title: 'Cover', step: 'words', text: inStep('Write-up', own) },
    { part: PARTS.glance, title: 'At a glance', step: 'check', text: figured(before) },
    // The chapters of words, read and confirmed (WRITE1), then the optional words, once the figures make the chapters.
    { part: PARTS.business, title: 'The business', step: 'words', text: !figures ? figured(before) : readNeeds(s, p).length ? many(readNeeds(s, p).length, 'chapter to confirm', 'chapters to confirm')
      : wordsNeeds(w).length ? 'Words to finish' : 'Ready' },
    { part: PARTS.cost, title: 'Cost and finance', step: 'cost', text: left.cost ? inStep('Cost', 1) : inStep('Loan', money) },
    { part: PARTS.basis, title: 'Basis of the figures', step: 'sales', text: left.sales ? inStep('Sales', 1) : inStep('Costs', left.costs ?? 0) },
    { part: PARTS.statements, title: 'Statements', step: 'check', text: figured(before) },
    { part: PARTS.ratios, title: 'DSCR and ratios', step: 'check', text: figured(before) },
    { part: PARTS.repayment, title: 'Repayment', step: 'loan', text: figured(before) },
  ];
  // "You are here" once: at the first section the step in hand fills.
  const at = items.findIndex((x) => x.step === step);
  const n = (t: string) => items.filter((x) => x.text === t).length;
  return items.map((x, i) => ({ ...x, here: i === at, state: x.text === 'Ready' ? 'ready' : x.text.endsWith('if you like') ? 'optional' : 'open',
    ...(x.text && x.text !== 'Ready' && n(x.text) > 3 ? { together: true } : {}) }));
}

/** The words more than three sections share ("Check the figures"), said once over the outline; their rows carry the mark. */
export const togetherOf = (items: OutlineItem[]) => items.find((x) => x.together)?.text;
