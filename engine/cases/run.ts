/**
 * Outside cases through the engine (CASES1, UX-20.19, Rahul 06-12-2026): ChatGPT writes cases in one JSON shape per tool,
 * each with its own hand working and the figures it expects; this runs each through the tool's engine and its second
 * computation, and sets the engine's readings beside the case's. A difference is a question for both reviewers, never a
 * verdict on either side (CLAUDE.md 15: ChatGPT's figures are leads to check, never shown to users). Pure: no file, no
 * clock but the one handed in.
 */
import { eligibility, type EligInput, type Eligibility } from '../eligibility';
import { checkEligibility } from '../eligibility-check';
import { repaymentSchedule, tierLargest, compared, type Plan as SchedulePlan, type Schedule } from '../schedule';
import { checkSchedule } from '../schedule-check';
import { planStatement, maxLoanAmount, pastStatement, PRESETS, type Definition, type ProjectionYear, type Target, type PastYear, type Plan as DscrPlan } from '../dscr';
import type { LoanTerms } from '../loan';
import { projectReport, type Report, type ReportInput } from '../report';
import { cma, type Cma, type CmaInput, type Figures } from '../cma';
import { projectAhead } from '../cma-ahead';
import { project, type ProjInput, type Projection } from '../projections';
import { architect, type ArchitectInput, type ArchitectEstimate } from '../architect';
import { round2 } from '../util';

export type ToolId = 'eligibility' | 'schedule' | 'dscr' | 'report' | 'cma' | 'projections' | 'estimate';
export const TOOL_IDS: ToolId[] = ['eligibility', 'schedule', 'dscr', 'report', 'cma', 'projections', 'estimate'];

/** What a case expects, from ChatGPT's own working. A figure is matched within `within` (else the default below). */
export type Expected = number | string | boolean | { value: number; within: number };
export interface Expect {
  /** answer: figures shown; needs: the tool asks for more (names what); refused: the tool withholds or finds no answer. */
  outcome?: 'answer' | 'needs' | 'refused';
  /** By the reading's id (each tool's list in cases/PROMPT.md), e.g. "loan": 2450000. */
  readings?: Record<string, Expected>;
  /** Words the tool's list of what it needs should hold (any case), e.g. "rate". */
  needs?: string[];
  /** The case's own working by hand, step by step: what a reviewer checks the engine against. */
  working?: string;
}
export interface Case { tool: ToolId; id: string; title: string; aim?: string; input: unknown; expect?: Expect }

export type Outcome = 'answer' | 'needs' | 'refused' | 'error';
export interface Reading { id: string; words: string; value: number | string }
export interface Check { id: string; words: string; expected: Expected; got?: number | string; ok: boolean; note?: string }
/** matches: every expectation met; differs: a figure or outcome differs (a question for both); breaks: the engine stops,
 * shows a broken figure or its two computations disagree; asks: no expectation given, the engine's answer only; bad: the
 * case cannot run as written (unknown tool, no input, a field the engine does not know). */
export type Verdict = 'matches' | 'differs' | 'breaks' | 'asks' | 'bad';
export interface Answer {
  case: Case; verdict: Verdict; outcome?: Outcome; readings: Reading[]; checks: Check[];
  /** What the tool asks for, withholds with, or stops with. */
  said: string[];
  /** The second computation's word, the broken figures found, the fields the engine does not know. */
  problems: string[]; ms?: number;
  /** The engine's whole answer, for a reviewer who wants every figure (trimmed of long tables). */
  full?: unknown;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const r2 = round2;
/** Ratios to 0.005; money to ₹1 or 0.01%, whichever is more: an EMI off by ₹13 is an error, and a case that rounds
 * otherwise (a loan down to the thousand) gives its own margin. */
export const withinOf = (b: number) => (Math.abs(b) < 10 ? 0.005 : Math.max(1, Math.abs(b) * 0.0001));

type Run = { outcome: Outcome; said: string[]; problems: string[]; readings: Reading[]; full?: unknown };
const asked = (r: unknown): Run | undefined => {
  const q = r as { needs?: unknown; blocked?: unknown; none?: unknown };
  if (q && q.needs !== undefined) return { outcome: 'needs', said: (Array.isArray(q.needs) ? q.needs : Object.keys(q.needs as object)).map(String), problems: [], readings: [] };
  if (q && q.blocked !== undefined) return { outcome: 'refused', said: [String(q.blocked)], problems: /disagree|do not agree/i.test(String(q.blocked)) ? [`the two computations disagree: ${q.blocked}`] : [], readings: [] };
  if (q && q.none !== undefined) return { outcome: 'refused', said: [String(q.none)], problems: [], readings: [] };
  return undefined;
};
const rd = (out: Reading[], id: string, words: string, v: unknown) => { if (isNum(v)) out.push({ id, words, value: r2(v) }); else if (typeof v === 'string' && v) out.push({ id, words, value: v }); };

// ---- each tool: run its engine, read its answer ----

function runEligibility(x: EligInput): Run {
  const e: Eligibility = eligibility(x), c = checkEligibility(x, e), out: Reading[] = [];
  const main = e.main ? e.ways[e.main] : undefined;
  rd(out, 'way', 'The way the answer leads with', e.main);
  rd(out, 'loan', 'The largest loan, the way it leads with (₹)', main?.largest);
  rd(out, 'firstEmi', 'Its first instalment per month (₹)', main?.first);
  rd(out, 'lastEmi', 'Its last instalment per month (₹)', main?.last);
  rd(out, 'instalments', 'Its instalments', main?.instalments);
  rd(out, 'interest', 'All interest over the loan (₹)', main?.interest);
  rd(out, 'emiLoan', 'The largest loan on one EMI (₹)', e.ways.emi?.largest);
  rd(out, 'emi', 'That one EMI per month (₹)', e.ways.emi?.first);
  rd(out, 'counted', 'Income counted per month, first month (₹)', e.counted);
  rd(out, 'keep', 'What the applicants keep per month (₹)', e.keep);
  rd(out, 'running', 'Running EMIs per month (₹)', e.running);
  rd(out, 'room', 'Surplus for the new EMI per month (₹)', e.room);
  rd(out, 'longest', 'The longest tenure possible (months)', e.longest);
  // ELIG21 (ChatGPT's batches 1 and 2): every assumption behind the answer on the sheet, so a reviewer can trace it: the
  // tenure asked, the one used and what set it; a pension loan's gross pension, its tax and the take-home; each income line
  // as counted, or why it counts nothing.
  rd(out, 'tenureAsked', 'The tenure asked (months; none: the longest is taken)', e.horizon?.asked);
  rd(out, 'tenure', 'The tenure the loan may run (months)', e.horizon?.months);
  rd(out, 'tenureSetBy', 'What sets it (asked, loan, exit, lease)', e.horizon?.sets);
  rd(out, 'pensionGross', 'Pension loan: the gross pension per month (₹)', e.pension?.gross);
  rd(out, 'pensionTax', 'Pension loan: its tax per month (₹)', e.pension?.tax);
  rd(out, 'pensionTaxPct', 'Pension loan: its tax, % of the pension', e.pension?.ratePct);
  rd(out, 'pensionTaxBy', 'Pension loan: the tax by (typed, slabs)', e.pension ? (e.pension.taxPct !== undefined ? 'typed' : 'slabs') : undefined);
  rd(out, 'pensionKeep', 'Pension loan: minimum monthly take-home (₹)', e.pension?.keep);
  e.lines.forEach((l, k) => { rd(out, `line${k + 1}`, `Line ${k + 1}, ${l.label}: counted per month (₹)`, l.counted); rd(out, `line${k + 1}.out`, `Line ${k + 1}: why it counts nothing`, l.out); });
  rd(out, 'assumed', 'Stated assumptions used', e.assumed.join(', '));
  rd(out, 'cap', 'The asset\'s limit on the loan (₹)', e.cap?.amount);
  rd(out, 'wantedEmi', 'The EMI of the loan wanted (₹)', e.wanted?.emi);
  for (const [k, w] of Object.entries(e.ways)) if (w && k !== e.main && k !== 'emi') rd(out, `loan.${k}`, `The largest loan, ${k} (₹)`, w.largest);
  const missing = e.missing.map(String);
  const nothing = e.noIncome || e.nothingCounts || e.noRoom || e.noTenure;
  const outcome: Outcome = missing.length ? 'needs' : !main || nothing ? 'refused' : 'answer';
  const said = [...missing.map((m) => `needs: ${m}`), ...(e.noIncome ? ['no income to count'] : []), ...(e.nothingCounts ? ['no income a bank counts'] : []), ...(e.noRoom ? ['no surplus for an EMI'] : []), ...(e.noTenure ? ['no tenure left'] : []), ...e.assumed.map((a) => `assumed: ${a}`)];
  return { outcome, said, problems: c.ok ? [] : c.notes.map((n) => `the second computation: ${n}`), readings: out, full: { ...e, ways: Object.fromEntries(Object.entries(e.ways).map(([k, w]) => [k, w && { ...w, schedule: undefined }])), byCount: undefined } };
}

function runSchedule(p: SchedulePlan): Run {
  let plan = p;
  const out: Reading[] = [];
  if (p.amount === undefined && p.kind === 'tiered') {
    const t = tierLargest(p);
    if ('needs' in t) return { outcome: 'needs', said: t.needs.map(String), problems: [], readings: [] };
    rd(out, 'largest', 'The largest loan the tiers repay (₹)', t.amount);
    plan = t.plan;
  }
  const s = repaymentSchedule(plan);
  const a = asked(s);
  if (a) return { ...a, readings: out };
  const sc = s as Schedule, problems = checkSchedule(plan, sc).map((n) => `the second computation: ${n}`), vs = compared(plan, sc);
  rd(out, 'first', 'The first instalment (₹)', sc.first);
  rd(out, 'last', 'The last instalment (₹)', sc.last);
  rd(out, 'largestInstalment', 'The largest instalment (₹)', sc.largest);
  rd(out, 'interest', 'All interest (₹)', sc.interest);
  rd(out, 'paid', 'All paid (₹)', sc.paid);
  rd(out, 'count', 'Instalments paid', sc.count);
  rd(out, 'base', 'The balance when the moratorium ends (₹)', sc.base);
  rd(out, 'added', 'Interest added during the moratorium (₹)', sc.added);
  rd(out, 'prepaid', 'Lump sums paid (₹)', sc.prepaid);
  rd(out, 'interestOnEmi', 'All interest on one EMI instead (₹)', vs.emi?.interest);
  rd(out, 'prepaySaves', 'Interest the lump sums save (₹)', vs.prepaySaves);
  sc.tiers?.forEach((t, i) => rd(out, `tier${i + 1}`, `Tier ${i + 1}'s instalment (₹)`, (t as { instalment?: number }).instalment));
  sc.years.forEach((y) => rd(out, `closing.${y.year}`, `The balance at the end of ${y.year} (₹)`, y.closing));
  return { outcome: 'answer', said: [], problems, readings: out, full: { ...sc, rows: sc.rows.slice(0, 24), rowsShown: Math.min(24, sc.rows.length) } };
}

export interface DscrCase { proj: ProjectionYear[]; loan: LoanTerms; def?: Definition | string; target?: Target; start?: string; past?: PastYear[] }
const defOf = (d?: Definition | string): Definition | undefined =>
  d === undefined ? (PRESETS[0].choice as Definition) : typeof d === 'string' ? (PRESETS.find((p) => p.id === d)?.choice as Definition | undefined) : d;

function runDscr(x: DscrCase): Run {
  const def = defOf(x.def);
  if (!def) return { outcome: 'error', said: [], problems: [`def: no method called "${String(x.def)}"`], readings: [] };
  const out: Reading[] = [], said: string[] = [], problems: string[] = [];
  if (x.past?.length) {
    const ps = pastStatement(x.past, def, x.proj?.[0]?.fy);
    const a = asked(ps);
    if (a) { said.push(...a.said.map((s) => `the audited years: ${s}`)); problems.push(...a.problems); }
    else if ('statement' in ps) { rd(out, 'pastAverage', 'The audited years\' average DSCR', ps.statement.average); for (const r of ps.statement.rows) rd(out, `past.${r.fy}`, `DSCR of ${r.fy}, audited`, r.dscr); }
  }
  const p = planStatement(x.proj, x.loan, def, x.start);
  const a = asked(p);
  if (a) return { ...a, said: [...said, ...a.said], problems: [...problems, ...a.problems], readings: out };
  const plan = p as DscrPlan, s = plan.statement;
  rd(out, 'average', 'The average DSCR', s.average);
  rd(out, 'lowest', 'The lowest DSCR', s.minimum?.dscr);
  rd(out, 'lowestYear', 'The year of the lowest', s.minimum?.fy);
  rd(out, 'available', 'Cash available, all years (₹)', s.total?.available);
  rd(out, 'service', 'Debt service, all years (₹)', s.total?.service);
  for (const r of s.rows) rd(out, `dscr.${r.fy}`, `DSCR of ${r.fy}`, r.counted ? r.dscr : undefined);
  for (const pr of plan.profit) { rd(out, `tax.${pr.fy}`, `Tax of ${pr.fy} (₹)`, pr.tax); rd(out, `interestNew.${pr.fy}`, `The new loan's interest in ${pr.fy} (₹)`, pr.interestNew); }
  if (x.target) {
    const m = maxLoanAmount(x.proj, x.loan, def, x.target, x.start), b = asked(m);
    if (b) said.push(...b.said.map((t) => `the largest loan: ${t}`));
    else if ('amount' in m) rd(out, 'largestLoan', 'The largest loan that meets the benchmark (₹)', m.amount);
  }
  return { outcome: 'answer', said: [...said, ...s.notes], problems, readings: out, full: { statement: s, profit: plan.profit, split: plan.split } };
}

function runReport(x: ReportInput): Run {
  const r = projectReport(x), a = asked(r);
  if (a) return a;
  const rep = r as Report, out: Reading[] = [];
  rd(out, 'projectCost', 'The project cost (₹)', rep.projectCost);
  rd(out, 'fixedAssets', 'Fixed assets (₹)', rep.fixedAssets);
  rd(out, 'marginMoney', 'Margin for working capital (₹)', rep.marginMoney);
  rd(out, 'termLoan', 'The term loan (₹)', rep.finance.termLoan);
  rd(out, 'promoter', 'The promoters\' money (₹)', rep.finance.promoter);
  rd(out, 'promoterPct', 'The promoters\' share (%)', rep.finance.promoterPct);
  rd(out, 'subsidy', 'Subsidy (₹)', rep.finance.subsidy);
  rd(out, 'wcLimit', 'The working-capital limit (₹)', rep.wcLimit);
  rd(out, 'average', 'The average DSCR', rep.average);
  rd(out, 'lowest', 'The lowest DSCR', rep.lowest?.dscr);
  rd(out, 'lowestYear', 'The year of the lowest', rep.lowest?.fy);
  rd(out, 'firstInstalment', 'The first instalment (₹)', rep.firstInstalment);
  rd(out, 'loanInterest', 'All interest on the term loan (₹)', rep.loanInterest);
  rd(out, 'interestBeforeStart', 'Interest before the first sale (₹)', rep.interestBeforeStart);
  for (const y of rep.years) {
    const z = y as unknown as Record<string, unknown>;
    rd(out, `sales.${y.fy}`, `Sales of ${y.fy} (₹)`, z.sales);
    rd(out, `pat.${y.fy}`, `Profit after tax of ${y.fy} (₹)`, z.pat);
    rd(out, `dscr.${y.fy}`, `DSCR of ${y.fy}`, z.dscr);
  }
  return { outcome: 'answer', said: [], problems: [], readings: out, full: { ...rep, plan: undefined, planInput: undefined, debt: { ...rep.debt, months: undefined } } };
}

export type CmaCase = CmaInput & { estSales?: number };
function runCma(x: CmaCase): Run {
  const said: string[] = [];
  let input: CmaInput = x;
  const typedAhead = !!(x.figures?.est || x.figures?.proj);
  if (!typedAhead) {
    const ahead = projectAhead(x, x.estSales), a = asked(ahead);
    if (a) return { ...a, said: a.said.map((s) => `the years ahead: ${s}`) };
    if ('figures' in ahead) { input = { ...x, figures: { ...x.figures, ...ahead.figures } }; said.push('the estimate and projection years worked by the engine from the audited years'); }
  }
  const c = cma(input), a = asked(c);
  if (a) return { ...a, said: [...said, ...a.said] };
  const m = c as Cma, out: Reading[] = [];
  rd(out, 'limit', 'The working-capital limit, turnover method (₹)', m.limit);
  rd(out, 'proposed', 'The limit proposed (₹)', m.proposed);
  rd(out, 'over', 'Proposed above the limit (₹)', m.over);
  for (const y of m.years) {
    rd(out, `sales.${y.id}`, `Sales, ${y.fy} (₹)`, (y.f as Figures).sales);
    rd(out, `netProfit.${y.id}`, `Net profit, ${y.fy} (₹)`, y.netProfit);
    rd(out, `currentRatio.${y.id}`, `Current ratio, ${y.fy}`, y.currentRatio);
    rd(out, `tolTnw.${y.id}`, `TOL/TNW, ${y.fy}`, y.tolTnw);
    rd(out, `dscr.${y.id}`, `DSCR, ${y.fy}`, y.dscr);
  }
  return { outcome: 'answer', said: [...said, ...m.flags.map((f) => f.text)], problems: [], readings: out, full: m };
}

function runProjections(x: ProjInput): Run {
  const p = project(x), a = asked(p);
  if (a) return a;
  const q = p as Projection, out: Reading[] = [];
  rd(out, 'limit', 'The working-capital limit (₹)', q.limit);
  rd(out, 'limitFy', 'The year the limit is for', q.limitFy);
  rd(out, 'growthPct', 'Sales growth per year (%)', q.growthPct);
  for (const y of q.years) {
    rd(out, `sales.${y.id}`, `Sales, ${y.fy} (₹)`, (y.f as Figures).sales);
    rd(out, `netProfit.${y.id}`, `Net profit, ${y.fy} (₹)`, y.netProfit);
    rd(out, `currentRatio.${y.id}`, `Current ratio, ${y.fy}`, y.currentRatio);
    rd(out, `dscr.${y.id}`, `DSCR, ${y.fy}`, y.dscr);
  }
  for (const [k, v] of Object.entries(q.gap)) rd(out, `gap.${k}`, `Funding gap still open, ${k} (₹)`, v);
  return { outcome: 'answer', said: q.flags.map((f) => f.text), problems: [], readings: out, full: { ...q, case: undefined } };
}

function runEstimate(x: ArchitectInput): Run {
  const e = architect(x), a = asked(e);
  if (a) return a;
  const est = e as ArchitectEstimate, out: Reading[] = [];
  rd(out, 'total', 'The estimate, all in (₹)', est.total);
  rd(out, 'perSqft', 'A square foot (₹)', est.perSqft);
  rd(out, 'carpetSqft', 'Carpet area (sq ft)', est.carpetSqft);
  rd(out, 'builtSqm', 'Built-up area (sq m)', est.house?.builtSqm);
  for (const s of est.sections) if (s.on) rd(out, `section.${s.id}`, `${s.name} (₹)`, s.amount);
  return { outcome: 'answer', said: est.flags.map((f) => f.text), problems: [], readings: out, full: { total: est.total, sections: est.sections, stages: est.stages, assumptions: est.assumptions.map((s) => `${s.what}: ${s.shown}`), flags: est.flags } };
}

const RUN: Record<ToolId, (x: never) => Run> = {
  eligibility: runEligibility, schedule: runSchedule, dscr: runDscr, report: runReport, cma: runCma, projections: runProjections, estimate: runEstimate,
};

/** Every figure and sentence of an answer looked at: none may be NaN, endless, or a sentence holding one. */
function broken(v: unknown, path: string, out: string[], depth = 0): void {
  if (out.length > 5 || depth > 8) return;
  if (typeof v === 'number') { if (Number.isNaN(v)) out.push(`not a number at ${path}`); else if (!Number.isFinite(v) && !/month|\bm\b/.test(path)) out.push(`endless at ${path}`); }
  else if (typeof v === 'string') { if (/NaN|undefined|\[object/.test(v)) out.push(`a sentence holding "${/NaN|undefined|\[object/.exec(v)![0]}" at ${path}`); }
  else if (Array.isArray(v)) v.slice(0, 120).forEach((c) => broken(c, `${path}[]`, out, depth + 1));
  else if (v && typeof v === 'object') for (const [k, c] of Object.entries(v)) broken(c, path ? `${path}.${k}` : k, out, depth + 1);
}

/** The case's fields the engine does not know, by the tool's declared fields (handed in: `fieldsOf` in prompt.ts). */
export type Fields = (tool: ToolId, input: unknown) => string[];

/** One case through its tool. `now` is a clock in ms, handed in; `unknown` names the fields the engine would ignore. */
export function runCase(c: Case, o: { now?: () => number; unknown?: Fields } = {}): Answer {
  const base = { case: c, readings: [] as Reading[], checks: [] as Check[], said: [] as string[], problems: [] as string[] };
  if (!c || typeof c !== 'object') return { ...base, case: { tool: 'eligibility', id: '?', title: 'not a case', input: undefined }, verdict: 'bad', problems: ['not a JSON object'] };
  if (!TOOL_IDS.includes(c.tool)) return { ...base, verdict: 'bad', problems: [`tool: "${String(c.tool)}" is none of ${TOOL_IDS.join(', ')}`] };
  if (!c.input || typeof c.input !== 'object') return { ...base, verdict: 'bad', problems: ['input: missing'] };
  const strange = o.unknown?.(c.tool, c.input) ?? [];
  if (strange.length) return { ...base, verdict: 'bad', problems: strange.map((f) => `${f}: not a field the engine knows, so it would be ignored`) };
  const t0 = o.now?.();
  let run: Run;
  try { run = RUN[c.tool](c.input as never); }
  catch (e) { run = { outcome: 'error', said: [], problems: [`the engine stops with an error: ${(e as Error)?.message ?? String(e)}`], readings: [] }; }
  const ms = t0 !== undefined && o.now ? Math.round(o.now() - t0) : undefined;
  const problems = [...run.problems];
  if (run.full !== undefined) broken(run.full, '', problems);
  if (ms !== undefined && ms > 5000) problems.push(`slow: ${ms} ms (the page aims under 1,500)`);
  const checks = checksOf(c.expect, run);
  const verdict: Verdict = run.outcome === 'error' || problems.length ? 'breaks' : !c.expect || (!c.expect.outcome && !c.expect.readings && !c.expect.needs) ? 'asks' : checks.every((k) => k.ok) ? 'matches' : 'differs';
  return { case: c, verdict, outcome: run.outcome, readings: run.readings, checks, said: run.said, problems, ms, full: run.full };
}

function checksOf(x: Expect | undefined, run: Run): Check[] {
  if (!x) return [];
  const out: Check[] = [];
  if (x.outcome) out.push({ id: 'outcome', words: 'What the tool does', expected: x.outcome, got: run.outcome, ok: x.outcome === run.outcome });
  for (const n of x.needs ?? []) {
    const hit = run.said.find((s) => s.toLowerCase().includes(n.toLowerCase()));
    out.push({ id: 'needs', words: 'It asks for', expected: n, got: hit ?? '(not asked)', ok: !!hit });
  }
  for (const [id, want] of Object.entries(x.readings ?? {})) {
    const got = run.readings.find((r) => r.id === id);
    const words = got?.words ?? id;
    if (!got) { out.push({ id, words, expected: want, ok: false, note: 'the engine gives no such reading for this case' }); continue; }
    if (typeof want === 'object' && want !== null) { const ok = isNum(got.value) && Math.abs(got.value - want.value) <= want.within; out.push({ id, words, expected: want, got: got.value, ok, ...(ok ? {} : { note: `off by ${r2((got.value as number) - want.value)}` }) }); continue; }
    if (typeof want === 'number') {
      const ok = isNum(got.value) && Math.abs(got.value - want) <= withinOf(want);
      out.push({ id, words, expected: want, got: got.value, ok, ...(ok || !isNum(got.value) ? {} : { note: `off by ${r2(got.value - want)}` }) });
      continue;
    }
    out.push({ id, words, expected: want, got: got.value, ok: String(got.value) === String(want) });
  }
  return out;
}

/** A file's cases: one case, a list, or `{ "cases": [...] }`. */
export function casesIn(json: unknown): Case[] {
  if (Array.isArray(json)) return json as Case[];
  if (json && typeof json === 'object' && Array.isArray((json as { cases?: unknown }).cases)) return (json as { cases: Case[] }).cases;
  return [json as Case];
}

/**
 * The cases in a reply pasted from ChatGPT (API1): the JSON alone, or wrapped in a ```json fence, or with a line of prose
 * before and after it. Tries the fenced blocks first, then the text from its first `{` or `[` to its last `}` or `]`.
 * Throws a plain sentence when no JSON reads, so the page can say what to paste.
 */
export function casesFromText(text: string): Case[] {
  const t = text.trim();
  if (!t) throw new Error('Nothing pasted yet.');
  const tries = [t, ...[...t.matchAll(/```(?:json)?\s*\n([\s\S]*?)```/g)].map((m) => m[1])];
  const from = t.search(/[[{]/), to = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (from >= 0 && to > from) tries.push(t.slice(from, to + 1));
  let first: Error | undefined;
  for (const s of tries) {
    try { return casesIn(JSON.parse(s)); } catch (e) { first ??= e as Error; }
  }
  throw new Error(`The text does not read as JSON (${first?.message ?? 'no JSON found'}). Paste ChatGPT's file as it gave it, from its first { to its last }.`);
}
