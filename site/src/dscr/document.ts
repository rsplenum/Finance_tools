/**
 * The DSCR statement as a document to download, one document written three times (site/src/doc/): a PDF for the lender,
 * an Excel copy for the accountant and a Word copy to edit (WORKED-PAGE §5, D-DOC-18 on trial). The PDF and the Word copy:
 * page 1 at a glance (who asks and for what; the benchmarks tested and the answer against each, PAPER1f point 2; each
 * year's DSCR against them; how much debt it can service, and the contents); 1 the whole working, signed; 2 the sensitivity analysis when the lenders' tests have figures
 * (D1b); Annex 1 the basis; Annex 2 the repayment schedule. The Excel copy has the same parts as its sheets, every figure
 * a number as the engine gave it, never a formula that works one out (D-DOC-40). Built from the page's state and preview only, reusing
 * the statement and schedule views of model.ts: every figure is the engine's, none computed here.
 * While anything is missing the document says provisional and lists it; its own facts are asked beside the download, once.
 */
import { briefed } from '../doc/brief';
import { issued, preparedLine } from '../doc/voice';
import { monthsOnPaper, scheduleChart } from '../worked/schedule';
import DSCR from '../../../engine/data/dscr.json';
import { LENDER } from '../../../engine/lender';
import { COMPONENTS, OPTIONS, PLAN_AVAILABLE, PLAN_SERVICE, componentsOf, targetNeeds, type Component, type Definition } from '../../../engine/dscr';
import { parseMonth } from '../../../engine/parse';
import { levelFor } from '../../../engine/ratios';
import { lossesMethod } from '../../../engine/tax';
import { paperLine, type Block, type Cell, type Chart, type Doc, type Figure, type KeyFigure, type Limits, type Part, type Row, type Table, type Test } from '../doc/doc';
import { forDocument, PROOFS_NOTE, HOLIDAY_BAND, INSTALMENTS_BAND } from '../doc/doc';
import { onPaper, textNeed } from '../ids';
import { SITE_NAME } from '../site';
import { DSCR_TITLES } from '../doc/headings';
import { yearsInLakh } from '../doc/lakh';
import {
  ASSUMED_SET, BORROWER_CHOICES, GROUP_TITLES, amountOf, definitionOf, runningTermsOf, loanRead, modeOf, monthText, numberOf, presetOf, rowsOf, runningLoan, statusText,
  drawingsOfState, targetOf, tenureText, tidyAmount, yearsOf, runOf, estimateFy, growthAt, growthOf, setOf, pctText, reachItems,
  type DocFacts, type IscrView, type LoanText, type RunningTermsText, type LenderView, type OptionKey, type Preview, type ReachView, type RowDef, type RowMode, type ScheduleView, type State, type StatementView, type Years,
} from './model';
import { rupees } from '../money';
import { barsOf, barsScale, pastBarsOf } from './worked';
import { chartHead, chartPer } from '../money';
import { testedOf, glanceFigures, glanceSide, glanceTests, glanceYears } from './glance';
import { N, W } from './words';
import type { CaseRow, CaseView } from './case-view';
import { rs } from '../../../engine/util';
import { dscrDocuments } from '../../../engine/dscr-documents';

/** What the document needs that the page does not ask: the borrower's name and the lender, in letters the PDF prints. */
export function docNeeds(f: DocFacts): string[] {
  const needs: string[] = [];
  // Each in letters the PDF prints and with no PAN, GSTIN, Udyam or Aadhaar number in it (ids.ts, D-BIZ-39 point 7).
  const ask = (t: string | undefined, what: string, wanted = true) => { const n = textNeed(t ?? '', what, wanted); if (n) needs.push(n); };
  ask(f.borrower, "The borrower's name");
  ask(f.lender, 'The bank');
  ask(f.preparedBy, 'Prepared by', false);
  ask(f.activity, "The business's work", false);
  ask(f.address, 'The address', false);
  ask(f.purpose, "The loan's purpose", false);
  return needs;
}

/**
 * Everything the document still needs: the page's own needs, then the document's. Not the lender's target: the document
 * does not show it (the owner, 02-10-2026), so its figures are complete without one.
 */
export function allNeeds(s: State, p: Preview): string[] {
  const target = new Set(targetNeeds(targetOf(s)));
  return [...p.needs.filter((n) => !target.has(n)), ...docNeeds(s.doc)];
}

/** "All questions answered", "2 questions left" counting the document's own facts, or, when only those are missing, that
 * the figures are complete (CMA review finding 14, UX5); for beside the download buttons. */
export const docStatus = (s: State, p: Preview) => {
  const all = allNeeds(s, p), own = docNeeds(s.doc).length;
  return !p.blocked && own && all.length === own ? forDocument(own) : statusText({ ...p, needs: all, assumed: [] });
};

/** The file's name: the borrower's, and "(provisional)" while anything is missing. */
export function fileName(s: State, p: Preview, ext: 'pdf' | 'xlsx' | 'docx'): string {
  const name = s.doc.borrower.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return `DSCR statement${name ? ` - ${name}` : ''}${allNeeds(s, p).length ? ' (provisional)' : ''}.${ext}`;
}

const dmy = (iso: string) => iso.split('-').reverse().join('-');
const lower = (t: string) => (/^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));

/** A cell showing the view's words, with the engine's figure beside them for the Excel copy. */
function cell(text: string, value: number | undefined, kind: Figure['kind']): Cell {
  if (value === undefined || !Number.isFinite(value)) return { text };
  return { text, figure: { value, kind, decimals: (text.split('.')[1] ?? '').length } };
}

/** The statement as the page shows it: the years across, the working down, and its Total column (StatementView). */
function statementTable(st: StatementView, parts: Record<string, string> = {}): Table {
  const kind = (l: { kind?: string }) => (l.kind === 'ratio' ? 'ratio' : 'amount');
  const sub = (fy: string, i: number) => [st.counted[i] ? '' : 'not counted', parts[fy] ?? ''].filter(Boolean).join('; ');
  return {
    columns: [{ label: 'Rupees' }, ...st.years.map((fy, i) => (sub(fy, i) ? { label: fy, sub: sub(fy, i) } : { label: fy })),
      ...(st.total ? [{ label: 'Total', ...(st.total.sub ? { sub: st.total.sub } : {}) }] : [])],
    freeze: 1,
    // REP4: where the profit is worked out above, the cash available's first line ("Profit after tax", the same figures
    // as the line over its head) is not said again: its Add lines follow on from that total. Split into column groups,
    // the paper said it four times on a page.
    rows: st.lines.filter((l, i, all) => !(i > 1 && all[i - 1].kind === 'head' && all[i - 2].label === l.label && all[i - 2].values.join() === l.values.join())).map((l) => (l.kind === 'head'
      ? { kind: 'head', cells: [{ text: l.label }] }
      : { ...(l.kind && l.kind !== 'memo' ? { kind: l.kind } : {}), cells: [{ text: l.label }, ...l.values.map((v, i) => cell(v, l.n?.[i], kind(l))),
        ...(st.total ? [l.total ? cell(l.total.text, l.total.n, kind(l)) : { text: '' }] : [])] })),
  };
}

const REPAID = { emi: 'Equated monthly instalments (EMI)', monthly: 'Equal monthly instalments of principal', stepped: 'Stepped monthly instalments, rising each year', quarterly: 'Equal quarterly instalments of principal' } as const;
/** The same, as the line under the title ends: "repayable in 96 equated monthly instalments". */
const REPAYABLE = { emi: 'equated monthly instalments', monthly: 'monthly instalments of equal principal', stepped: 'stepped monthly instalments', quarterly: 'quarterly instalments of equal principal' } as const;

const holidayWords = (m: number, how?: 'paid' | 'added' | 'lump') => `${m} month${m === 1 ? '' : 's'}, interest ${how === 'added' ? 'capitalised' : how === 'lump' ? 'paid in a lump sum at its end' : 'serviced monthly'}`;

/** One new term loan's terms as entered, two to a line. */
function termsFacts(l: LoanText): [string, string][][] {
  const rate = numberOf(l.ratePct), month = parseMonth(l.disbursed), m = numberOf(l.moratoriumMonths), k = numberOf(l.instalments), t = numberOf(tenureText(l));
  return [
    [['Loan amount', amountOf(l.amount) === undefined ? 'Still needed' : `₹${tidyAmount(l.amount)}`], ['Rate of interest', rate === undefined ? 'Still needed' : `${rate}% per year`]],
    [['First disbursement', month ? monthText(month) : 'Still needed'], ['Moratorium', m === undefined ? 'Still needed' : m ? holidayWords(m, l.holidayInterest) : 'None']],
    [['Mode of repayment', l.repayment ? REPAID[l.repayment] : 'Still needed'], ['Instalments', k === undefined ? 'Still needed' : `${k}${l.repayment ? ` ${l.repayment === 'quarterly' ? 'quarterly' : 'monthly'}` : ''}`]],
    // DSCR8c (A7, A8): what the loan buys and its later draws, only when given; else the stated assumptions say them.
    ...(l.purpose === 'new-asset' ? [[['Purpose', 'An asset put to use after the moratorium']] as [string, string][]] : []),
    ...(l.draws?.length ? [[['Disbursement in stages', l.draws.map((x) => `${x.pct}% in ${parseMonth(x.month) ? monthText(parseMonth(x.month) as string) : 'a month still needed'}`).join(', ') + '; the balance at first disbursement']] as [string, string][]] : []),
    // The whole tenure, as a sanction letter gives it, the holiday inside it (DSCR row C, point 6).
    ...(t === undefined ? [] : [[['Total tenure', `${t} months${m ? `, including the ${m}-month moratorium` : ''}`]] as [string, string][]]),
  ];
}

/** The loan as entered, and as the engine reads it back (when the instalments fall, and what each is): two to a line;
 * then each further new term loan (DSCR row A). */
function loanFacts(s: State, p: Preview, y: Years): [string, string][][] {
  const lines = termsFacts(s.loan), read = loanRead(y);
  if (read) lines.push([['Repayment period', read]]);
  if (p.schedule) lines.push([['Instalment', p.schedule.level]]);
  (s.newLoans ?? []).forEach((l, i) => lines.push(...termsFacts(l).map((pair) => pair.map(([k, v]) => [`New term loan ${i + 2}: ${k.toLowerCase()}`, v] as [string, string]))));
  return lines;
}

/** A loan already running by its terms, in words (DSCR row A). */
function runningTermsWords(t: RunningTermsText): string {
  const fig = amountOf(t.figure), rate = numberOf(t.ratePct), start = parseMonth(t.start), ten = numberOf(t.tenure), hol = numberOf(t.holiday);
  const what = !t.by ? 'amount or balance awaited' : fig === undefined ? `${t.by === 'balance' ? 'balance' : 'amount'} awaited`
    : t.by === 'balance' ? `outstanding ₹${tidyAmount(t.figure)} at the start of ${t.asOf ? monthText(t.asOf) : 'this month'}` : `₹${tidyAmount(t.figure)} as disbursed`;
  const repaid = t.repayment ? { emi: 'equated monthly instalments', monthly: 'equal monthly instalments of principal', quarterly: 'equal quarterly instalments of principal' }[t.repayment] : 'mode of repayment awaited';
  return [what, rate === undefined ? 'rate awaited' : `${rate}% per year`, start ? `first disbursed ${monthText(start)}` : 'month of disbursement awaited',
    ten === undefined ? 'tenure awaited' : `tenure ${ten} months`, hol === undefined ? 'moratorium awaited' : hol ? holidayWords(hol, t.holidayInterest) + ' during the moratorium' : 'no moratorium', repaid].join(', ');
}

/** The average and the lowest year, in a strip under the working. The verdict, the largest loan, the fewest instalments and the lender's target stay on the page. */
function keyFigures(s: State, def: Definition, p: Preview): KeyFigure[] {
  if (p.average === undefined) return [];
  const l = levelsOf(s);
  return [
    { label: testedOf(p) ? 'Average DSCR, all years' : 'Average DSCR', value: p.average, level: l.average.text, note: lower(choiceLabel(def, 'average')) },
    { label: 'Minimum DSCR', value: p.lowest ?? '', level: l.lowest.text, note: `in ${p.lowestYear}` },
  ];
}

/** The benchmarks tested (D-DOC-18, D-DOC-20, PAPER1f): the one typed on the page, else the usual one (engine/data/ratios.json). */
function levelsOf(s: State) {
  const t = targetOf(s), level = (typed: number | undefined, id: 'dscrAverage' | 'dscrLowest') => {
    const own = typed !== undefined && Number.isFinite(typed), n = own ? typed : levelFor(id, 'fresh');
    return { n, own, figure: n.toFixed(2), text: `${own ? 'Benchmark' : 'Usual level'} ${n.toFixed(2)}` };
  };
  return { average: level(t.average, 'dscrAverage'), lowest: level(t.minimum, 'dscrLowest') };
}

/**
 * The years in one picture (Rahul, 22-11-2026, point 5), as the page draws them: each year's cash and what is due on one
 * scale, its DSCR at the row's end and, with a benchmark, where the cash must reach marked. Each counted year below its
 * benchmark is marked, as the page marks it (`marks`); none when all is well (Rahul: no "tightest" year).
 */
function coverOf(s: State, p: Preview, level?: number, levelText?: string, past = pastBarsOf(p)): Chart | undefined {
  const st = p.statement, line = st?.lines.find((l) => l.id === 'dscr'), bars = barsOf(p);
  if (!st || !bars.length) return undefined;
  const below = (fy: string) => p.marks?.some((m) => m.fy === fy && m.counted && !m.meets) === true;
  // UX-43.10: the amounts in lakh or crore as the bars write them (`barsOf`), one unit for the chart said once in its head.
  const sc = barsScale(p);
  return {
    kind: 'cover', title: 'Cash available for debt service, debt service and DSCR, year-wise', unit: chartHead(sc), scale: chartPer(sc), decimals: sc.places,
    names: ['Cash available', 'Debt service'], tightName: 'below the benchmark',
    ...(level !== undefined && Number.isFinite(level) && levelText ? { level, levelName: `Cash needed for ${levelText}` } : {}),
    // The audited years first, each pro forma with its actual beside (DSCR7, points 1 and 3, as the page draws them).
    rows: [...past.map((b) => ({ label: b.fy, values: [b.cash, b.service] as [number, number], texts: [b.cashText, b.serviceText] as [string, string],
      ...(b.meets === false ? { tight: true } : {}), ...(b.actual ? { note: b.actual } : {}), group: W.yearGroup.pastPaper, ratio: b.ratio })),
    ...bars.map((b) => {
      const i = st.years.indexOf(b.fy), ratio = i >= 0 ? line?.values[i] : undefined, note = b.part ?? (!b.counted ? 'not counted' : undefined);
      return { label: b.fy, values: [b.cash, b.service] as [number, number], texts: [b.cashText, b.serviceText] as [string, string],
        ...(below(b.fy) ? { tight: true } : {}), ...(note ? { note } : {}), ...(ratio && line?.n?.[i] !== undefined ? { ratio } : {}), ...(b.part ? { part: true } : {}), ...(b.counted ? {} : { out: true }),
        ...(past.length ? { group: W.yearGroup.ahead } : {}) };
    })],
  };
}

/** The audited years with the proposed loan's debt service added (DSCR7), drawn beside their table: the glance draws the
 * years ahead alone (one home for each). */
function proFormaChart(s: State, p: Preview): Block[] {
  const l = levelsOf(s).lowest, c = pastBarsOf(p).length ? coverOf(s, p, l.n, l.figure) : undefined, rows = c?.kind === 'cover' ? c.rows.filter((r) => r.group === W.yearGroup.pastPaper) : [];
  return c?.kind === 'cover' && rows.length ? [{ kind: 'chart', chart: { ...c, title: W.glance.proForma, rows: rows.map(({ group: _, note, ...r }) => ({ ...r, ...(note ? { note: W.glance.actual(note) } : {}) })) } }] : [];
}

// A miss by less than the near share of its benchmark reads "Near" (D-POL-66).
const answer = (ok: boolean, near?: boolean) => (ok ? 'Meets' : near ? 'Near' : 'Falls short');

/**
 * How far from the benchmark (DSCR8 B1; D-12 points 3, 4, 5): the lowest year's headroom in rupees and the break points
 * in one strip; the averages without the part years ride in the average's tile (`benchmarkTests`); every figure the engine's (`reach`).
 */
function reachBlocks(p: Preview): Block[] {
  const b = p.reach?.breaks;
  if (!b) return [];
  // "20.00 points", as the stress table says it: the long form is wider than half the page and stood each figure on its own line.
  const f = breakFigures(b) as Extract<Block, { kind: 'figures' }>;
  return [{ ...f, items: f.items.map((i) => ({ ...i, value: i.value.replace('percentage points', 'points') })) }];
}

/** The lowest year's break points as a strip of figures, in the reach words: the DSCR's paper and the project report's
 *  section 6 alike (DSCR8d). Every figure is the engine's, already in words (`breaksView`). */
export function breakFigures(b: NonNullable<ReachView['breaks']>): Block {
  return { kind: 'figures', items: reachItems(b).map(({ label, value, note }): KeyFigure => ({ label, value, note })) };
}

/**
 * Page 1's first answer (PAPER1f, Rahul's point 2): the two benchmarks tested, the user's own test of how much debt the
 * business can service, each with the figure and whether it meets it, as the engine says (`verdict.rows`).
 */
function benchmarkTests(def: Definition, p: Preview): Test[] | undefined {
  const v = p.verdict;
  if (!v?.rows?.length) return undefined;
  return v.rows.map((r) => {
    const w = r.without && r.without.value < r.value ? r.without : undefined; // The average is shown on the footing its benchmark is read on (UX-99.8).
    return {
    label: r.id === 'minimum' ? 'Minimum DSCR' : 'Average DSCR',
    sub: r.id === 'minimum' ? `year of lowest DSCR, ${r.fy}` : w ? W.glance.without(w.fy, r.text) : lower(choiceLabel(def, 'average')),
    value: w?.text ?? r.text, n: w?.value ?? r.value, target: `≥ ${r.targetText}`, targetN: r.target, ok: r.ok, word: answer(r.ok, r.near),
    };
  });
}

/**
 * How much debt it can service (PAPER1f; the page's `Limits`, the owner 22-11-2026): the largest loan each limit allows
 * on one scale, the one that sets it marked, the amount applied for across them; then, while the audited years are
 * tested, each audited year's DSCR with this loan's EMI against its benchmark. Every amount is the engine's.
 */
function debtBlocks(p: Preview): Block[] {
  const o = p.one, v = p.sizing, P = N.pic.limits;
  if (!o || !o.limits.length || p.blocked) return [];
  const limits: Limits = {
    title: 'Maximum eligible loan', unit: 'Maximum eligible loan, ₹', figureName: 'Maximum eligible loan', setsName: P.sets,
    rows: o.limits.map((l) => ({ label: P.by[l.by](v?.ltv ?? ''), value: l.amount, text: l.text, ...(l.by === o.by ? { sets: true } : {}) })),
    ...(o.asked !== undefined ? { marker: { value: o.asked, text: P.asked(rs(o.asked)) } } : {}),
  };
  const out: Block[] = [{ kind: 'limits', limits }];
  if (v?.atAsked?.length && o.asked !== undefined) out.push({ kind: 'tests', title: P.years(rs(o.asked)), figureName: 'DSCR', targetName: 'Benchmark',
    items: v.atAsked.map((y) => ({ label: y.fy, value: y.dscr, target: `≥ ${v.minimum}`, ok: y.meets, word: answer(y.meets, y.near) })) });
  return out;
}

const choiceLabel = (def: Definition, k: OptionKey) => (OPTIONS[k].choices as Record<string, { label: string }>)[def[k] as string].label;
// The holiday's unpaid interest in the words its statement uses (W.owed: added, or owed and paid in one sum).
const sum = (cs: Component[], owed: keyof typeof W.owed = 'added') => cs.map((c) => lower(c === 'interestAdded' ? W.owed[owed].part : COMPONENTS[c])).join(' + ');

/**
 * Where a method comes from, for the lender: the data file's source without this site's own notes on how far it was
 * checked, or where its research is kept (the page shows those; the owner, 02-10-2026).
 */
export const sourceForLender = (t: string) => t
  .replace(/; docs\/[\w./-]+/g, '')
  .replace(/; not a regulation, and not checked against a primary source\.?$/, '')
  .replace(/\.? Read through summaries;[^.]*\.?$/, '');

/** The method in plain words, from the data file (engine/data/dscr.json), with its source. */
function methodBlocks(s: State, p: Preview, def: Definition): Block[] {
  const preset = presetOf(s.method);
  // Interest added to a loan is added back when the statement has it (PLAN_AVAILABLE, D-POL-29); existing EMIs are debt
  // service in full when it has them (PLAN_SERVICE).
  const available = [...componentsOf(def).available, ...(p.statement?.lines.some((l) => l.id === 'added') ? PLAN_AVAILABLE : [])];
  const service = [...componentsOf(def).service, ...(p.statement?.lines.some((l) => l.id === 'emis') ? PLAN_SERVICE : [])];
  const out: Block[] = [
    { kind: 'text', text: preset ? `${preset.label}.` : 'Chosen for this bank, one choice at a time.' },
    { kind: 'list', items: [
      DSCR.formula,
      `Cash available (A) = ${sum(available, p.statement?.owed)}.`,
      `Debt service (B) = ${sum(service)}.`,
      `Years counted: ${lower(choiceLabel(def, 'years'))}.`,
      `Average DSCR: ${lower(choiceLabel(def, 'average'))}.`,
      // A loss carried forward (TAX1, D-POL-28): the tax is on what the set-off leaves, by the Acts the years fall under.
      ...(p.statement?.lines.some((l) => l.id === 'lossCarried') ? [lossesMethod(p.statement.years)] : []),
    ] },
  ];
  if (preset) out.push({ kind: 'text', text: `Source: ${sourceForLender(preset.source)}. Dated ${dmy(preset.date)}.`, small: true });
  return out;
}

/** Which assumption (engine/data/defaults.json) answers a line of figures while it holds. */
const ASSUMPTION_OF: Record<string, string> = {
  pbdit: 'margin', assetIncome: 'asset', depreciation: 'depreciation', interestOther: 'interest', otherLoans: 'otherLoans', nonCash: 'nonCash', leaseRentals: 'nonCash', taxPct: 'tax',
};

/** A figure as typed, read back: ₹1,50,000, or 25%. */
function typed(t: string | undefined, percent?: boolean): string {
  const text = t?.trim() ?? '';
  if (!text) return 'still needed';
  const n = percent ? numberOf(text) : amountOf(text);
  return n === undefined ? `"${text}" (${percent ? 'not read as a percentage' : 'not read as a figure'})` : percent ? `${n}%` : `₹${tidyAmount(text)}`;
}

/** The growth an estimate implies (REV7), in words: the engine's rate and the estimate it came from. */
function estimateWords(s: State): string {
  const g = growthOf(s), fy = estimateFy(s);
  if (g.pct === undefined) return g.blocked ? 'not shown, as its two workings do not agree' : `still needed (${(g.needs ?? []).join('; ')})`;
  return `${pctText(g.pct)}, the rate ${fy ? `the ${fy} ` : ''}estimate of ₹${tidyAmount(s.ahead?.estimate ?? '')} implies over the audited year`;
}

/** How a line was given, in words. */
function howGiven(s: State, r: RowDef, mode: RowMode | undefined, years: string[]): string {
  const set = setOf(s);
  if (r.key === 'pbdit' && set) return W.paper.set(rupees(set.profit), years[0], pctText(set.pct));
  const cells = s.cells[r.key] ?? [], first = typed(cells[0], r.percent), rateText = s.rates[r.key]?.trim() ?? '';
  const rate = r.key === 'pbdit' && s.ahead?.by === 'estimate' ? estimateWords(s)
    : rateText ? (numberOf(rateText) === undefined ? `"${rateText}" (not read as a percentage)` : `${numberOf(rateText)}%`) : 'a rate still needed';
  switch (mode) {
    case 'same': return `${first} every year`;
    case 'grow': return r.key === 'pbdit' ? W.paper.grows(first, years[0], rate) : `${first} in ${years[0]}, then growing ${rate} per year`;
    case 'fall': return `${first} in ${years[0]}, then falling ${rate} per year (written-down value)`;
    case 'sales': {
      // Grows with sales (DSCR row C, point 5): at the profit line's sales growth.
      const grows = (s.modes.pbdit ?? 'grow') === 'grow', at = growthAt(s), pct = at === undefined ? undefined : +at.toFixed(2);
      return `${first} in ${years[0]}, then growing with sales, ${!grows ? 'taken as flat' : pct === undefined ? 'a sales growth still needed' : `${pct}% per year`}`;
    }
    case 'years': return years.map((fy, i) => `${fy}: ${typed(cells[i], r.percent)}`).join('; ');
    case 'none': return 'None';
    case 'emi': return emisGiven(s);
    case 'terms': return runningTermsOf(s).map((t, i, all) => `${all.length > 1 ? `Existing loan ${i + 1}: ` : ''}${runningTermsWords(t)}`).join('; ');
    case 'from': {
      const from = parseMonth(s.asset.from);
      return `${typed(s.asset.yearly)} per year from ${from ? monthText(from) : s.asset.from.trim() ? `"${s.asset.from.trim()}" (not read as a month)` : 'a month still needed'}`;
    }
    case 'borrower': {
      const b = BORROWER_CHOICES.find((x) => x.id === s.borrower);
      return b ? `${b.tax}, as applicable to a ${lower(b.label)}` : 'Constitution of the borrower: awaited';
    }
    default: return 'Still needed';
  }
}

/** Loans already running, as typed: each EMI a month, and when it ends; then which EMIs these are, by who the borrower is. */
function emisGiven(s: State): string {
  const loans = s.running.map((t) => {
    const l = runningLoan(t), last = l.last && /^\d{4}-\d{2}$/.test(l.last) ? `, the last in ${monthText(l.last)}` : l.last ? `, the last in "${l.last}" (not read as a month)` : ', running on';
    return `${typed(t.emi)} per month${last}`;
  });
  const counts = BORROWER_CHOICES.find((b) => b.id === s.borrower)?.emis;
  return `EMIs of ${loans.join('; ')}${counts ? `. ${counts}` : ''}`;
}

/** Whether a row of the projection is given, in any way but None (the row's own mode). */
const rowGiven = (s: State, key: string) => { const r = rowsOf(s).find((x) => x.key === key), m = r && modeOf(s, r); return !!m && m !== 'none'; };

/** The figures as entered, each once. The page's assumptions are not listed (the owner, D-DOC-03), so a line they leave at None is left out. */
function enteredPairs(s: State, p: Preview, y: Years): [string, string][] {
  const held = new Set(p.assumed.map((a) => a.id)), pairs: [string, string][] = [], done = new Set<string>();
  const wc = rowGiven(s, 'interestOther');
  if (s.source === 'own') pairs.push(['Years', y.years.length > 1 ? `${y.years[0]} to ${y.years[y.years.length - 1]}` : y.years[0]]);
  const who = BORROWER_CHOICES.find((b) => b.id === s.borrower);
  if (s.source === 'plan' && who) pairs.push(['The borrower', who.label]);
  if (s.source === 'plan' && p.lossesNo) pairs.push([W.losses.paper[0], W.losses.paper[1]]);
  for (const r of rowsOf(s)) {
    const mode = modeOf(s, r), assumed = held.has(ASSUMPTION_OF[r.modeKey] ?? '');
    // In a block of rows answered together, only the rows its answer uses; by each loan's terms, the block once.
    const group = r.modeKey === 'otherLoans' ? W.paper.running : GROUP_TITLES[r.modeKey] ?? r.label;
    if (mode === 'terms' && !done.has(r.modeKey)) { pairs.push([group, howGiven(s, r, mode, y.years)]); done.add(r.modeKey); continue; }
    if (mode && mode !== 'none' && r.only && !r.only.includes(mode)) continue;
    if (assumed && mode === 'none') continue;
    if (mode === 'none') {
      if (!done.has(r.modeKey)) pairs.push([group, r.modeKey === 'otherLoans' ? W.paper.noRunning(wc) : 'None']);
      done.add(r.modeKey);
      continue;
    }
    pairs.push([mode === 'emi' ? group : r.label, howGiven(s, r, mode, y.years)]);
  }
  // DSCR8 B3 (D-12 point 36): no audited year entered is said, never left for the lender to find.
  const books = (s.past?.count ?? 0) > 0 && Object.values(s.past?.cells ?? {}).some((c) => c?.some((t) => t?.trim()));
  const audited = Object.values(s.lender?.audited ?? {}).some((t) => t?.trim());
  if (s.source === 'plan' && !s.newBusiness && !books && !audited) pairs.push([...W.paper.audited]);
  return pairs;
}

/** The repayment schedule (ScheduleView), the last chapter: by year, then month by month. The loan and its instalment are in chapter 1. */
function schedulePart(sch: ScheduleView, k: number, added?: Preview['added']): Part {
  const money = (text: string, value: number) => cell(text, value, 'amount');
  const table = (t: Table): Block => ({ kind: 'table', table: t }), title = `${k}. ${DSCR_TITLES.schedule}`;
  return {
    name: 'Repayment schedule', section: title,
    blocks: [
      { kind: 'title', text: title, small: true },
      { kind: 'chart', chart: scheduleChart(sch) },
      { kind: 'text', text: added
        ? `In whole rupees. Each closing balance is the previous year’s, plus the moratorium interest ${added.lump ? 'accrued' : 'capitalised'} in the year (the table below), less the principal shown; ratios are computed on the exact figures.`
        : 'In whole rupees. Each closing balance is the previous year’s less the principal shown; ratios are computed on the exact figures.', small: true },
      { kind: 'heading', text: 'Year-wise' },
      table({
        columns: [{ label: 'Year' }, { label: 'Interest' }, { label: 'Principal' }, { label: 'Closing balance' }],
        rows: sch.years.map((y) => ({ cells: [{ text: y.fy }, money(y.interest, y.n.interest), money(y.principal, y.n.principal), money(y.closing, y.n.closing)] })),
      }),
      // DSCR8 B5 (D-12 points 17, 38): the holiday's added interest as its own part of the loan, followed to its repayment.
      // CAST3: a holiday paid in one sum at its end owes its interest until then, so each balance in the holiday holds it;
      // its own table, in its own words (owed and paid, never added to the loan), lets the balances be cast as printed.
      ...(added?.lump ? [
        { kind: 'heading', text: 'Interest accrued during the moratorium' } as Block,
        { kind: 'text', text: `${added.months}: the interest of each month accrues and bears no interest. It is paid in a lump sum in the last month of the moratorium and is allowed as a deduction in that year.`, small: true } as Block,
        table({
          columns: [{ label: 'Year' }, { label: 'Accrued in the year' }, { label: 'Paid in a lump sum' }, { label: 'Outstanding at year end' }],
          rows: added.rows.map((y) => ({ cells: [{ text: y.fy }, money(y.added, y.n.added), money(y.released, y.n.released), money(y.owed, y.n.owed)] })),
        }),
      ] : added ? [
        { kind: 'heading', text: 'Interest capitalised during the moratorium' } as Block,
        { kind: 'text', text: `${added.months}: the interest of each month is capitalised and none is serviced. The instalments repay it first, earliest first; it is allowed as a deduction only on repayment.`, small: true } as Block,
        table({
          columns: [{ label: 'Year' }, { label: 'Capitalised in the year' }, { label: 'Repaid in the year' }, { label: 'Outstanding at year end' }],
          rows: added.rows.map((y) => ({ cells: [{ text: y.fy }, money(y.added, y.n.added), money(y.released, y.n.released), money(y.owed, y.n.owed)] })),
        }),
      ] : []),
      { kind: 'heading', text: 'Month-wise' },
      ...monthsOnPaper(sch),
      { kind: 'table', again: true, table: {
        size: 'small',
        columns: ['Month', 'Instalment', 'Opening balance', 'Interest', 'Principal', 'Paid', 'Closing balance'].map((label) => ({ label })),
        rows: sch.years.flatMap((y) => [
          { kind: 'head' as const, cells: [{ text: y.fy }] },
          // Say it once (REP1), as the project report does: the holiday named in a band over its months, never on each;
          // instalments named where they start, so a quarter's unpaid months still read apart from the holiday.
          ...y.months.flatMap((m, i): Row[] => [
            ...(m.holiday && !y.months[i - 1]?.holiday ? [{ kind: 'head' as const, cells: [{ text: HOLIDAY_BAND }] }] : []),
            ...(!m.holiday && i > 0 && y.months[i - 1].holiday ? [{ kind: 'head' as const, cells: [{ text: INSTALMENTS_BAND }] }] : []),
            { cells: [
            { text: m.month }, m.instalment ? cell(String(m.instalment), m.instalment, 'count') : { text: '' },
            money(m.opening, m.n.opening), money(m.interest, m.n.interest), money(m.principal, m.n.principal), money(m.paid, m.n.paid), money(m.closing, m.n.closing),
          ] },
          ]),
        ]),
      } },
    ],
  };
}

// ---- The sensitivity analysis (D1b): the lenders' tests of D-UX-47 as the page shows them ----

const STATEMENT_PART = 'DSCR statement', SENSITIVITY = 'Sensitivity';
/** The chapters, each named as the question a lender asks of it (DSCR-D, SPEC4); the numbers follow the parts present. */
const REPAY_TITLE = `1. ${DSCR_TITLES.repay}`, SENSITIVITY_TITLE = '2. Sensitivity analysis';
/** An amount as the view words it, without its "₹" (the table says rupees), a minus kept before it, and the engine's figure. */
const money = (text: string, value: number): Cell => ({ text: text.replace(/^(−?)₹ ?/, '$1'), figure: { value, kind: 'amount', decimals: 0 } });
const ratio = (text: string, value: number | undefined): Cell => (value === undefined || !Number.isFinite(value) ? { text }
  : { text, figure: { value, kind: 'ratio', decimals: (text.split('.')[1] ?? '').length } });

/** Whether the lenders' tests have a figure to show: a stress line, promoters' loans repaid, the cash check or the audited year. */
const hasFigures = (v: LenderView) => v.stress.length > 0 || v.rate.length > 0 || !!v.all || !!v.iscr || 'line' in v.promoters || (!!v.cash && 'rows' in v.cash) || (!!v.audited && 'rows' in v.audited);

/** The page after page 1: each test as the page shows it, by line; our own tests, never the verdict (D-UX-47). */
function sensitivityPart(v: LenderView, years: string[], p: Preview): Part {
  const shocks = p.stack?.shocks ?? [];
  // DSCR8 B7: the rate raised and the DSCR over all borrowings in the same table as the lender's stresses.
  const lines = [...v.stress, ...v.rate, ...shocks, ...(v.all ? [v.all] : []), ...('line' in v.promoters ? [v.promoters.line] : [])];
  // A part year every line leaves out of its average is said once, in the lead, never on each row.
  const left = new Set(lines.map((l) => l.without?.fy)), one = left.size === 1 ? [...left][0] : undefined;
  const blocks: Block[] = [
    { kind: 'title', text: SENSITIVITY_TITLE, small: true },
    { kind: 'text', text: `The DSCR of chapter 1 under stressed assumptions.${one ? ` Averages exclude ${one}, the last part year.` : ''}`, small: true },
  ];
  blocks.push(...reachBlocks(p));
  if (v.blocked) blocks.push({ kind: 'box', title: 'Not shown', items: [v.blocked] });
  if (lines.length) {
    const below = lines.filter((l) => l.below).map((l) => l.label);
    blocks.push({ kind: 'heading', text: 'DSCR under stress' }, { kind: 'table', table: {
      columns: [{ label: 'Stress case' }, { label: 'Average DSCR' }, { label: 'Minimum DSCR' }, { label: 'Year' }],
      rows: lines.map((l) => ({ cells: [{ text: l.label }, l.without ? one ? ratio(l.without.average, l.n.without) : { text: `${l.without.average} without ${l.without.fy}` } : ratio(l.average, l.n.average), ratio(l.lowest, l.n.lowest), { text: l.lowestYear }] })),
    } });
    if (below.length) blocks.push({ kind: 'text', text: `In the year of lowest DSCR, cash available does not cover the debt service: ${below.join('; ')}.` });
  }
  const notes = [
    ...(v.stress.length ? LENDER.stress.map((x) => `${x.label}: ${x.how}.`) : []),
    ...(v.rate.length ? [`${v.rate.map((x) => x.label).join(', ')}: ${LENDER.rate.how}.`] : []),
    ...(shocks.length ? [`${shocks.map((x) => x.label).join(', ')}: ${W.stack.shockHow}.`] : []),
    ...(v.all ? [`${v.all.label}: ${LENDER.all.how}.`] : []),
    ...(v.ask ? [`The DSCR with the ${LENDER.stress.map((c) => c.label.toLowerCase()).join(' and with ')} needs this year's sales.`] : []),
    // An assumption is never on a paper (Rahul, 14-12-2026, D-DOC-36), so the promoters' loans as assumed are not said here.
    ...(v.notStressed ? [`${v.notStressed}.`] : []),
    ...(lines.length ? [`${LENDER.floor.why}.`] : []),
  ];
  if (notes.length) blocks.push({ kind: 'list', items: notes, small: true });
  if (v.needs.length) blocks.push({ kind: 'box', title: 'Still needed for these tests', items: v.needs });
  const across = (counted: boolean[]): Table['columns'] => [{ label: 'Rupees' }, ...years.map((fy, i) => (counted[i] ? { label: fy } : { label: fy, sub: 'not counted' }))];

  if ('line' in v.promoters) {
    const y = v.promoters.years;
    blocks.push({ kind: 'heading', text: 'Promoters’ loans repaid, year-wise' }, { kind: 'table', table: { columns: across(y.map((r) => r.counted)), rows: [
      { cells: [{ text: 'Cash available (A)' }, ...y.map((r) => money(r.available, r.n.available))] },
      { cells: [{ text: "Promoters' loans repaid" }, ...y.map((r) => money(r.repaid, r.n.repaid))] },
      { kind: 'total', cells: [{ text: "Debt service with them (B + promoters' loans)" }, ...y.map((r) => money(r.service, r.n.service))] },
      { kind: 'ratio', cells: [{ text: 'DSCR (A ÷ B)' }, ...y.map((r) => ratio(r.dscr, r.n.dscr))] },
    ] } });
  }
  const c = v.cash;
  if (c && 'rows' in c) blocks.push({ kind: 'heading', text: 'Cash after working capital and replacement capex' }, { kind: 'text', text: c.text },
    ...(v.wcWorked ? [{ kind: 'text', text: v.wcWorked } as const] : []),
    { kind: 'table', table: { columns: across(c.rows.map(() => true)), rows: [
      { cells: [{ text: 'Cash available (A)' }, ...c.rows.map((r) => money(r.available, r.n.available))] },
      { cells: [{ text: 'Less: increase in working capital' }, ...c.rows.map((r) => money(r.wc, r.n.wc))] },
      { cells: [{ text: 'Less: replacement capital expenditure' }, ...c.rows.map((r) => money(r.capex, r.n.capex))] },
      { cells: [{ text: 'Less: debt service (B)' }, ...c.rows.map((r) => money(r.service, r.n.service))] },
      { kind: 'total', cells: [{ text: 'Net cash after debt service' }, ...c.rows.map((r) => money(r.left, r.n.left))] },
      { kind: 'ratio', cells: [{ text: 'Cover: (A less working capital and capex) ÷ B' }, ...c.rows.map((r) => ratio(r.cover, r.n.cover))] },
    ] } });
  else if (c) blocks.push({ kind: 'box', title: 'The cash check still needs', items: c.needs });
  const a = v.audited;
  if (a && 'rows' in a) {
    const pct = (r: { id: string }) => r.id === 'margin';
    const fig = (text: string, n: number | undefined, r: { id: string }) => (n === undefined ? { text } : pct(r) ? ratio(text, n) : money(text.replace(/ \(.*\)$/, ''), n));
    blocks.push({ kind: 'heading', text: 'The last audited year beside the first year of figures' }, { kind: 'table', table: {
      columns: [{ label: 'Rupees' }, { label: a.fy, sub: 'audited' }, ...(a.nextFy ? [{ label: a.nextFy, sub: 'projected' }] : [])],
      rows: a.rows.map((r) => ({ ...(r.id === 'pbt' || r.id === 'accrual' ? { kind: 'total' as const } : {}),
        cells: [{ text: r.label }, fig(r.audited, r.n, r), ...(a.nextFy ? [r.next === undefined ? { text: '' } : fig(r.next, r.nNext, r)] : [])] })),
    } });
    const growth = a.rows.find((r) => r.id === 'sales')?.next?.match(/\(([^)]*)\)$/)?.[1];
    const said = [...(growth ? [`Sales growth into ${a.nextFy}: ${growth}.`] : []), ...a.flags.map((f) => `${f}.`)];
    if (said.length) blocks.push({ kind: 'list', items: said, small: true });
  }
  else if (a) blocks.push({ kind: 'box', title: 'The last audited year still needs', items: a.needs });
  if (v.iscr) blocks.push(...iscrBlocks(v.iscr));
  return { name: SENSITIVITY, section: SENSITIVITY_TITLE, blocks };
}

/** ISCR (Rahul, 14-12-2026): interest alone against the cash before it, year by year; a figure without a verdict. One
 *  copy for the DSCR's paper and the project report's (ISCR2): the engine's figures, already in words. `said`: false
 *  where the paper has already given the average and the lowest (the report's download, under At a glance). */
export function iscrBlocks(ic: IscrView, said = true): Block[] {
  return [{ kind: 'heading', text: `${ic.label}, year by year` },
    ...(said ? [{ kind: 'text', text: `Average ${ic.average}; lowest ${ic.lowest}, in ${ic.lowestYear}. ${LENDER.iscr.level}.` } as Block] : []),
    { kind: 'table', table: { columns: [{ label: 'Rupees' }, ...ic.years.map((r) => ({ label: r.fy }))], rows: [
      { cells: [{ text: 'Cash before interest (A)' }, ...ic.years.map((r, i) => money(r.cash, ic.n.years[i].cash))] },
      { cells: [{ text: 'Interest charged (B)' }, ...ic.years.map((r, i) => money(r.interest, ic.n.years[i].interest))] },
      { kind: 'ratio', cells: [{ text: 'ISCR (A ÷ B)' }, ...ic.years.map((r, i) => ratio(r.iscr, ic.n.years[i].iscr))] },
    ] } },
    { kind: 'list', items: [`${ic.label}: ${LENDER.iscr.how}.`], small: true }];
}

/** The basis, a chapter of its own: the figures entered, each once, and how DSCR is worked out. */
function basisPart(s: State, p: Preview, def: Definition, y: Years, k: number): Part {
  const entered = enteredPairs(s, p, y), title = `${k}. ${DSCR_TITLES.basis}`;
  return {
    name: 'Basis', section: title,
    blocks: [
      { kind: 'title', text: title, small: true },
      ...(entered.length ? [{ kind: 'heading', text: s.source === 'plan' ? 'Particulars furnished by the borrower' : 'Particulars furnished' } as Block, { kind: 'pairs', pairs: entered } as Block] : []),
      { kind: 'heading', text: 'Basis of DSCR computation' },
      ...methodBlocks(s, p, def),
      ...takenBlocks(s, p, def, p.schedule ? k + 1 : undefined),
    ],
  };
}

/** A reason as a lender reads it: no site file, no row code, no decision's number; shared with the project report's paper.
 *  A bracket that holds a site file, a row code or a decision's number goes whole, before anything is cut (audit P0-09: cut
 *  first, "(Row CONV3, 13-12-2026; docs/…)" lost its closing bracket and printed half). */
export const forLender = (t: string) => sourceForLender(t.replace(/\s*\([^()]*(?:docs\/|\.json|\.md|\b[Rr]ow [A-Z]|D-[A-Z]+-\d)[^()]*\)/g, '').split(/; docs\//)[0]).replace(/\.$/, '');
/** An assumption's reason on paper: its own paper wording where the page's speaks to the user (COPY3), else the page's, made fit. */
export const paperWhy = (a: { why: string; paper?: string }) => paperLine(a.paper ?? forLender(a.why));

/**
 * DSCR8 B4 (D-12): every choice that moves a figure, printed whole with its reason and its source, so the CA and the lender
 * need not ask; it sets aside D-DOC-03 for these. The assumptions from engine/data/defaults.json, as on the page; then what
 * the working takes as given (dscr.json `basis`), each line only where it applies. No figure is worked here: the rate
 * in effect is the engine's (`p.reach.loan`). DSCR8e (D-12 points 15, 16, 18, 22, 23, 40): the accounting framework, who
 * the borrower is and whose identifiers they are, the PBDIT and the depreciation as the borrower's own, the working-capital
 * limit's build left to a CMA, and the five schedules of a full appraisal with where each is (`schedule`: its chapter).
 */
function takenBlocks(s: State, p: Preview, def: Definition, schedule?: number): Block[] {
  const B = DSCR.basis, I = B.items, line = (what: string, text: string, source?: string) => `${what}: ${text}.${source ? ` Source: ${source}.` : ''}`;
  const plan = s.source === 'plan', held = new Set(p.assumed.map((a) => a.id)), lines: string[] = [line(I.books.what, I.books.text)];
  lines.push(line(I.framework.what, `${I.framework.text}. ${I.framework.cash}`));
  if (plan) {
    lines.push(line(I.borrower.what, BORROWER_CHOICES.some((b) => b.id === s.borrower) ? I.borrower.given : I.borrower.none));
    lines.push(line(I.pbdit.what, I.pbdit.text));
    if (rowGiven(s, 'depreciation')) lines.push(line(I.depreciation.what, `${I.depreciation.text}${p.reach?.breaks?.depreciation ? `; ${I.depreciation.reach}` : ''}`));
  }
  if (plan) {
    const by = s.modes.taxPct === 'borrower' ? BORROWER_CHOICES.find((b) => b.id === s.borrower) : undefined;
    lines.push(line(I.tax.what, I.tax.text, I.tax.source));
    if (by) lines.push(line(I.taxTyped.what, `${by.who}: ${by.tax}`));
    else if (!held.has('tax') && !held.has('proprietorTax') && !held.has('companyTax') && s.cells.taxPct?.some((t) => t.trim())) lines.push(line(I.taxTyped.what, I.taxTyped.text));
  }
  const h = p.reach?.loan;
  if (h) {
    lines.push(line(I.holiday.what, `${I.holiday.text}: ${h.effective} per year in effect at ${typed(s.loan.ratePct, true)}`, I.holiday.source));
    lines.push(line('Interest added, for tax', DSCR.release.text.replace(/\.$/, ''), forLender(DSCR.release.source)));
  }
  if (p.lender?.all) lines.push(line(I.wc.what, I.wc.text));
  if (plan && rowGiven(s, 'interestOther')) lines.push(line(I.wcBuild.what, I.wcBuild.text));
  lines.push(def.average === 'mean' ? line(I.averageMean.what, I.averageMean.text) : line(I.average.what, I.average.text));
  if (!held.has('target') && (s.target.average.trim() || s.target.minimum.trim())) lines.push(line(I.levels.what, I.levels.text));
  if (plan) lines.push(line(I.leaves.what, I.leaves.text));
  const assumed = p.assumed.map((a) => `${a.what}: ${paperLine(a.shown)}. ${paperWhy(a)}.`);
  return [
    ...(assumed.length ? [{ kind: 'heading', text: `Assumed until changed, as set on ${ASSUMED_SET}` } as Block, { kind: 'list', items: assumed } as Block] : []),
    { kind: 'heading', text: B.title }, { kind: 'list', items: lines },
    // The five schedules of a full appraisal are the Excel copy's alone (`again`): the issued statement says what it
    // holds, never what another paper would (UX-77.4a).
    { kind: 'heading', text: B.schedules.title, again: true },
    { kind: 'table', again: true, table: { columns: B.schedules.columns.map((label, i) => ({ label, wrap: i ? 56 : 44 })), rows: B.schedules.rows.map(([what, where]) => ({
      cells: [{ text: what }, { text: where === '{schedule}' ? (schedule ? B.schedules.schedule.replace('{k}', String(schedule)) : B.schedules.noSchedule) : where }],
    })) } },
  ];
}

/**
 * The document, or undefined while there is no statement to show (the page says why). `today` is the date it is made
 * on, as 2026-09-30.
 */
/**
 * Your case on paper (FLOW2, UX-33): the facts the statement rests on, a table a head, each fact as taken and whose it is,
 * from the same rows the page's stop draws (`caseOf`, one source for both). The audited years a column a year and the
 * loans running a row a loan, as typed. No figure is worked out here: each is typed. An assumed fact stays on the page,
 * never on the paper (Rahul, 14-12-2026, D-DOC-36), so its rows and its reasons are left out.
 */
export function casePart(v: CaseView): Part {
  // A fact still needed says so where its value would be.
  const Y = N.yourCase, value = (r: CaseRow) => r.whose === 'needed' ? Y.paper.needed : r.value;
  const blocks: Block[] = [
    { kind: 'title', text: Y.paper.title, small: true },
    { kind: 'text', text: `${Y.paper.lead}${v.count.needed ? ` ${v.count.needed} ${Y.whoseLong.needed}.` : ''}` },
  ];
  // The tables line up, so their heads are said once (REP1): each section's name heads its first column, As taken the
  // first table's values.
  for (const [k, sec] of v.sections.entries()) {
    // A loan not sized on the audited years says nothing of them here: the row is the page's (UX-77.4b).
    const rows = sec.rows.filter((r) => r.whose !== 'assumed' && !(r.key === 'sizing' && r.value === N.facts.notSized));
    if (!rows.length) continue;
    blocks.push({ kind: 'table', table: { size: 'small', key: 0.28,
      columns: [{ label: sec.title, wrap: 28 }, { label: k ? '' : Y.paper.value, wrap: 44 }],
      rows: rows.map((r) => ({ cells: [{ text: r.label }, { text: value(r) }] })) } });
    for (const r of rows) if (r.grid) blocks.push({ kind: 'table', table: { size: 'small',
      columns: [{ label: r.grid.by === 'year' ? Y.yearHead : r.grid.head }, ...r.grid.cols.map((label) => ({ label }))],
      rows: r.grid.rows.map((x) => ({ cells: [{ text: x.label }, ...x.cells.map((text) => ({ text }))] })) } });
  }
  return { name: Y.paper.title, section: Y.paper.title, blocks };
}

/** `cased`: the case as the page's Your case lists it; when given, the paper opens with it (FLOW2), then the findings. */
/** The proposed and the existing term loans year by year (DESK-DSCR): what falls due on each, what each leaves outstanding,
 * and the DSCR on the proposed loan alone beside the DSCR on them all. Printed only where another term loan runs. */
function debtTable(p: Preview): Block[] {
  const d = p.stack?.debts;
  if (!d) return [];
  const D = W.stack.table, y = d.years, t = d.total, blank = { text: '' }, owed = y.every((r) => r.n.owed !== undefined);
  const row = (label: string, pick: (r: (typeof y)[number]) => Cell, total: Cell, kind?: Row['kind']): Row => ({ ...(kind ? { kind } : {}), cells: [{ text: label }, ...y.map(pick), ...(t ? [total] : [])] });
  return [{ kind: 'heading', text: D.title }, { kind: 'table', table: {
    columns: [{ label: 'Rupees' }, ...y.map((r) => (r.counted ? { label: r.fy } : { label: r.fy, sub: 'not counted' })), ...(t ? [{ label: 'Total' }] : [])],
    rows: [
      { kind: 'head', cells: [{ text: D.service }] },
      row(D.proposed, (r) => money(r.proposed, r.n.proposed), t ? money(t.proposed, t.n.proposed) : blank),
      row(D.existing, (r) => money(r.existing, r.n.existing), t ? money(t.existing, t.n.existing) : blank),
      row(D.due, (r) => money(r.service, r.n.service), t ? money(t.service, t.n.service) : blank, 'total'),
      ...(owed ? [
        { kind: 'head', cells: [{ text: D.balance }] } as Row,
        row(D.proposed, (r) => money(r.owedNew, r.n.owedNew), blank),
        row(D.existing, (r) => money(r.owedOld ?? '', r.n.owedOld!), blank),
        row(D.owed, (r) => money(r.owed ?? '', r.n.owed!), blank, 'total'),
      ] : []),
      { kind: 'head', cells: [{ text: 'DSCR' }] },
      row(D.alone, (r) => ratio(r.alone, r.n.alone), blank),
      row(D.both, (r) => ratio(r.dscr, r.n.dscr), blank),
    ],
  } }];
}

/** The last chapter: the papers the lender's appraisal asks for, by what the case holds, then the place to sign (DSCR8 B6). */
function papersPart(s: State, p: Preview, borrower: string, k: number): Part {
  const years = p.statement?.years ?? [], plan = s.source === 'plan', title = `${k}. ${DSCR_TITLES.papers}`, drawings = drawingsOfState(s);
  const docs = dscrDocuments({ first: years[0], last: years[years.length - 1], borrower: s.borrower, existing: !!p.stack?.alone, workingCapital: !!p.lender?.all,
    newAsset: plan && s.loan.purpose === 'new-asset', ownFigures: !plan, ...(drawings ? { drawings } : {}) });
  return { name: 'Documents to submit', section: title, flow: true, ends: true, blocks: [
    { kind: 'title', text: title, small: true },
    { kind: 'table', table: { columns: [{ label: 'Document', wrap: 40 }, { label: 'Purpose', wrap: 40 }],
      rows: docs.groups.flatMap((g): Row[] => [{ kind: 'head', cells: [{ text: g.title }] }, ...g.rows.map((r) => ({ cells: [{ text: r.what }, { text: r.why }] }))]) } },
    { kind: 'signature', lines: [W.paper.sign, `For ${borrower || 'the borrower'}`, '', 'Authorised signatory', 'Date:', 'Place:'] },
  ] };
}

function statementDocWhole(s: State, p: Preview, today: string, cased?: CaseView): Doc | undefined {
  const st = p.statement, def = definitionOf(s) as Definition | undefined;
  if (!st || p.blocked || !def) return undefined;
  const f = s.doc, needs = allNeeds(s, p), y = yearsOf(s), years = st.years;
  const borrower = onPaper(f.borrower), by = onPaper(f.preparedBy);
  const ok = (x?: string) => onPaper(x).replace(/\s+/g, ' ');
  const lender = p.lender && hasFigures(p.lender) ? p.lender : undefined;
  const reach = p.reach?.loan, plan = s.source === 'plan', asked = loanAsked(s), l = levelsOf(s);
  const key = keyFigures(s, def, p), tests = benchmarkTests(def, p), kpis = glanceFigures(p, l);

  // Page 1, the cover (DESK-DSCR, the CMA's front): who asks, of whom, for what, the figures that decide it, and the
  // contents at its foot. What the business does and why it borrows are the borrower's own words; no GSTIN is ever asked (D-BIZ-39).
  const lead = plan ? { label: 'Term loan sought', value: amountOf(s.loan.amount) === undefined ? '' : `₹${tidyAmount(s.loan.amount)}` } : undefined;
  const terms = asked?.replace(/^₹[\d,]+ at /, ''); // the amount said once, in the figure above it
  const meta: [string, string][] = [...(asked ? [[lead?.value ? W.glance.terms : 'Term loan sought', lead?.value && terms ? terms : asked] as [string, string]] : []), ...(ok(f.purpose) ? [['Purpose', ok(f.purpose)] as [string, string]] : []),
    ...(ok(f.activity) ? [['Business', ok(f.activity)] as [string, string]] : []), ...(ok(f.address) ? [['Address', ok(f.address)] as [string, string]] : []),
    ...(by ? [['Prepared by', by] as [string, string]] : []), ['Prepared on', dmy(today)]];
  const cover: Block[] = [
    { kind: 'cover', kicker: 'DSCR statement', title: borrower || 'DSCR statement', sub: `Debt service coverage ratio (DSCR), ${years.length > 1 ? `${years[0]} to ${years[years.length - 1]}` : years[0]}${p.past?.statement ? `, after ${p.past.years.length} past year${p.past.years.length > 1 ? 's' : ''} from the books` : ''}`,
      lines: [`Bank: ${onPaper(f.lender) || 'Awaited'}`], facts: [],
      figures: [...(lead?.value ? [lead] : []), ...kpis.slice(0, 2).map(({ label, value }) => ({ label, value }))], meta,
      ...(needs.length ? { mark: { title: `Provisional: ${needs.length} still needed`, text: 'The particulars awaited are listed at the head of DSCR at a glance.' } } : {}),
      contents: 'Contents', notes: [] },
    { kind: 'contents', title: 'Contents', again: true },
  ];

  // Page 2, DSCR at a glance: the same blocks the notepad and a trial on the cockpit show (glance.ts, `glancePart`).
  const glance: Block[] = [
    { kind: 'title', text: W.glance.title, small: true },
    ...(needs.length ? [{ kind: 'box', title: `Provisional: ${needs.length} still needed`, items: needs } as Block] : []),
    ...(kpis.length ? [{ kind: 'figures', items: kpis } as Block] : []),
    ...glanceSide(p),
    ...(terms ? [{ kind: 'facts', lines: [[[W.glance.terms, terms]]] } as Block] : []),
    ...(reach ? [{ kind: 'facts', lines: [[[W.reach.loanLabel, W.reach.loan(reach.drawn, reach.repay, reach.added)]]] } as Block] : []),
    ...glanceTests(p, tests ?? []),
    ...glanceYears(p, l),
  ];
  // DSCR8 C3 (D-12 points 6, 25): cash available is not free cash; the line closes the computation it speaks of.
  const cash = p.cashLine ? `${p.cashLine.text}${p.cashLine.checked && lender ? ` ${W.cashLine.paper}` : ''}` : '';

  // 1. The whole working as the page shows it, every line, each loan's part of the debt service, and the answer under it.
  const blocks: Block[] = [
    { kind: 'title', text: REPAY_TITLE, small: true },
  ];
  if (plan) blocks.push({ kind: 'heading', text: 'Terms of the term loan' }, { kind: 'facts', lines: loanFacts(s, p, y) });
  // DSCR row B: the past years from the books, their own table and figures, before the projected years.
  const past = p.past?.statement ? p.past : undefined;
  if (past?.statement) {
    blocks.push({ kind: 'heading', text: 'Past years, from the books' }, { kind: 'table', table: statementTable(past.statement, past.parts) });
    const pf = past.proForma, run = runOf(s, yearsOf(s));
    const said = [run && W.start.run(run.past[0] ?? run.drawn, run.drawn, run.repay, run.holiday), past.line,
      pf && W.proForma.line(pf.yearly, pf.interest, pf.principal, pf.average, pf.lowest, pf.lowestYear, pf.averageActual), past.reconcile,
      past.split, past.notCounted, ...past.notes].filter((x): x is string => !!x);
    if (said.length) blocks.push({ kind: 'list', items: said, small: true });
    blocks.push(...proFormaChart(s, p), { kind: 'heading', text: 'Projected years' });
  }
  blocks.push({ kind: 'table', table: statementTable(st) });
  blocks.push(...debtTable(p));
  const notes = [p.beforeStart, p.notCounted, ...p.notes].filter((x): x is string => !!x);
  if (notes.length) blocks.push({ kind: 'list', items: notes, small: true });
  if (key.length) blocks.push({ kind: 'figures', items: key.map(({ level: _, ...k }) => k) });
  blocks.push(...debtBlocks(p));
  if (cash) blocks.push({ kind: 'text', text: cash, small: true });
  if (!lender) blocks.push(...reachBlocks(p));

  return {
    title: `DSCR statement${borrower ? `, ${borrower}` : ''}`,
    header: `DSCR statement${borrower ? ` · ${borrower}` : ''}`,
    ...(needs.length ? { mark: 'Provisional' } : {}),
    footer: preparedLine(today),
    workbookNote: `Each cell holds the exact figure, shown in whole rupees. ${PROOFS_NOTE}`,
    ...(by || borrower ? { author: by || borrower } : {}),
    creator: SITE_NAME,
    compact: true,
    parts: [
      { name: 'Cover', blocks: cover },
      { name: W.glance.title, section: W.glance.title, onePage: true, blocks: glance },
      ...(cased ? [casePart(cased)] : []),
      { name: STATEMENT_PART, section: REPAY_TITLE, blocks },
      ...(lender ? [{ ...sensitivityPart(lender, years, p), flow: true }] : []),
      { ...basisPart(s, p, def, y, lender ? 3 : 2), flow: true },
      ...(p.schedule ? [{ ...schedulePart(p.schedule, lender ? 4 : 3, p.added), flow: true }] : []),
      papersPart(s, p, borrower, (lender ? 4 : 3) + (p.schedule ? 1 : 0)),
    ],
  };
}

/** The loan asked for, in one line: "₹50,00,000 at 10.5% a year, 84 EMIs every month"; undefined for own figures. */
function loanAsked(s: State): string | undefined {
  if (s.source !== 'plan') return undefined;
  const l = s.loan, amount = amountOf(l.amount), rate = numberOf(l.ratePct), k = numberOf(l.instalments);
  if (amount === undefined) return undefined;
  return [`₹${tidyAmount(l.amount)}`, rate === undefined ? '' : ` at ${rate}% per year`,
    k === undefined || !l.repayment ? '' : `, repayable in ${k} ${REPAYABLE[l.repayment]}`].join('');
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const statementDoc = issued(briefed((...a: Parameters<typeof statementDocWhole>) => { const d = statementDocWhole(...a); return d && yearsInLakh(d); }));
