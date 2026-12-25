/**
 * The proving ground's checks (SIM21, D-TECH-132, docs/rows/SIM.md section 11): one generated business put through
 * every tool, and what each tool did with it. A check here is a relation that must hold whatever the figures are, or a
 * second route to the same figure; it is never the engine's own answer judging itself, and it never says a figure is
 * right (CLAUDE.md 15 stays). Seven kinds of finding: breaks, disagrees, refuses, silent, jumps, odd, and the examiner's
 * questions (asks, SIM22: `engine/prove/questions.ts`, each a relation a person then judges). Pure — no DOM; the
 * clock, when one is wanted for "too slow", is handed in.
 */
import { projectReport, type Report, type ReportInput } from '../report';
import { planStatement, maxLoanAmount, shortfall, type Plan, type ProjectionYear } from '../dscr';
import { projectAhead, pbtOf as cmaPbt, type Ahead } from '../cma-ahead';
import { cma, type Cma, type Figures } from '../cma';
import { cmaViable } from '../cma-plan';
import { project, type Projection } from '../projections';
import { eligibility } from '../eligibility';
import { makeViable, type Viability } from '../viable';
import { carry, type Carry } from '../capacity';
import { diagnose } from '../ratios';
import { whatIfTable, lenderReadings } from '../what-if';
import { worthOf } from '../worth';
import { paperOf } from './paper';
import { ask } from './questions';
import { borrowerOf, setOffLosses } from '../tax';
import { LAKH } from '../util';
import { addedInterestLaw, balanceLaw, cashLaw, dscrLaw, financeLaw, profitLaw, scheduleLaw, setOffLaw, taxLaw, type Breach } from '../laws';
import { beyondOf, inputsOf, moneyOf, withFact, FACTS, TARGET, type Inputs, type World } from './world';
import type { Odd, OddId } from '../odd';
/** The proving ground's fact each odd answer speaks of (PROVE1). */
const ODD_FACT: Record<OddId, string> = { holiday: 'holiday', limit: 'wcPct' };

export type FindingKind = 'breaks' | 'disagrees' | 'refuses' | 'silent' | 'jumps' | 'asks' | 'odd';
export const KINDS: FindingKind[] = ['breaks', 'disagrees', 'refuses', 'silent', 'jumps', 'asks', 'odd'];
export type Tool = 'report' | 'dscr' | 'cma' | 'projections' | 'eligibility';
export const TOOLS: Tool[] = ['report', 'dscr', 'cma', 'projections', 'eligibility'];
/** `what`: a question's own words on this business, with its figures (the check is its title alone, so it counts as one). */
export interface Hit { kind: FindingKind; tool: Tool; check: string; what?: string }
export interface Mark { id: string; value: number }
export interface Seen { hits: Hit[]; reach: string[]; marks: Mark[] }
/** `deep`: the costly readings too (what would mend it, the largest loan, the what-if); `pairs`: the pairs that must
 * agree; `only`: one tool; `now` and `slowMs`: a clock and the time past which an answer is too slow; `say`: the
 * sentences the site's paper adds to a report (the first instalment before the first sale), handed in from the site. */
export interface Depth { deep?: boolean; pairs?: boolean; only?: Tool; now?: () => number; slowMs?: number; say?: (r: Report) => string[] }

/** A reason with its figures taken out, so the same reason counts as one. */
export const norm = (s: string) => String(s).replace(/₹\s?-?[\d,.]+(\s?(lakh|crore|L|Cr))?/g, '₹#').replace(/\d{4}-\d{2}/g, 'FY').replace(/-?\d[\d,]*(\.\d+)?/g, '#').slice(0, 150);
const answered = (r: unknown): boolean => !!r && typeof r === 'object' && !('needs' in r) && !('blocked' in r);
const SKIP = new Set(['input', 'report', 'planInput', 'x', 'months']);
const BAD_TEXT = /NaN|Infinity|undefined|₹\s?-|\[object/;

/** Every figure and sentence of an answer, looked at: none may be NaN, endless or minus nil, and no sentence may hold one. */
function scan(v: unknown, path: string, out: Set<string>, seen: WeakSet<object>, depth = 0): void {
  if (out.size > 6 || depth > 9) return;
  if (typeof v === 'number') {
    if (Number.isNaN(v)) out.add(`not a number at ${path}`);
    else if (!Number.isFinite(v)) out.add(`endless at ${path}`);
    else if (Object.is(v, -0)) out.add(`minus nil at ${path}`);
  } else if (typeof v === 'string') { if (BAD_TEXT.test(v)) out.add(`a sentence holding "${(BAD_TEXT.exec(v) as RegExpExecArray)[0].trim()}" at ${path}`); }
  else if (Array.isArray(v)) { for (let i = 0; i < v.length && i < 120; i++) scan(v[i], `${path}[]`, out, seen, depth + 1); }
  else if (v && typeof v === 'object') {
    if (seen.has(v)) return;
    seen.add(v);
    for (const [k, c] of Object.entries(v)) if (!SKIP.has(k)) scan(c, path ? `${path}.${/^\d{4}-\d{2}$/.test(k) ? 'FY' : k}` : k, out, seen, depth + 1);
  }
}

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

const wordsOf = (id: string) => (FACTS.find((f) => f.id === id)?.label ?? id).replace(/, (in|per) .*$/, '').toLowerCase();

export function examine(w: World, o: Depth = {}): Seen {
  const hits: Hit[] = [], reach: string[] = [], marks: Mark[] = [];
  const hit = (kind: FindingKind, tool: Tool, check: string, what?: string) => { if (!hits.some((h) => h.kind === kind && h.tool === tool && h.check === check)) hits.push({ kind, tool, check, ...(what ? { what } : {}) }); };
  const x = inputsOf(w), m = moneyOf(w), beyond = beyondOf(w);
  const on = (t: Tool) => !o.only || o.only === t;
  /** Runs one reading: a throw is a break, and so is an answer past the time allowed. */
  const run = <T>(tool: Tool, name: string, f: () => T): T | undefined => {
    const t0 = o.now?.();
    try {
      const r = f();
      if (t0 !== undefined && o.now && o.now() - t0 > (o.slowMs ?? 5000)) hit('breaks', tool, `${name}: too slow`);
      return r;
    } catch (e) { hit('breaks', tool, `${name}: stops with an error: ${norm((e as Error)?.message ?? String(e))}`); return undefined; }
  };
  /** An answer, a list of what is needed, or a refusal: tallied by its reason; an answer is looked through. */
  const outcome = <T>(tool: Tool, name: string, r: T | undefined): T | undefined => {
    if (r === undefined) return undefined;
    const q = r as { needs?: unknown; blocked?: unknown; none?: unknown };
    if (q.needs !== undefined) {
      const list = Array.isArray(q.needs) ? q.needs : Object.keys(q.needs as object);
      if (!list.length) hit('silent', tool, `${name}: asks for more and names nothing`);
      for (const n of list) { hit('refuses', tool, `${name} asks for: ${norm(String(n))}`); if (BAD_TEXT.test(String(n))) hit('breaks', tool, `${name}: an unclear reason`); }
      reach.push(`${name}: asks for more`);
      return undefined;
    }
    if (q.blocked !== undefined) {
      hit('refuses', tool, `${name} withholds: ${norm(String(q.blocked))}`);
      if (!String(q.blocked).trim() || BAD_TEXT.test(String(q.blocked))) hit('breaks', tool, `${name}: an unclear reason`);
      reach.push(`${name}: withholds`);
      return undefined;
    }
    const bad = new Set<string>();
    scan(r, '', bad, new WeakSet());
    for (const b of bad) hit('breaks', tool, `${name}: ${b}`);
    reach.push(`${name}: answers`);
    return r;
  };
  const laws = (tool: Tool, name: string, bs: Breach[]) => { for (const b of bs) hit('disagrees', tool, `${name}: law ${b.rule} (engine/laws.ts)`); };
  /** A business that cannot be, answered as if it could: the tool was silent where it should have spoken. */
  // A fact the tool said once beside its answer (PROVE1, engine/odd.ts) is spoken of, never silent.
  const cannotBe = (tool: Tool, name: string, facts: string[], odd: Odd[] = []) => { const said = odd.map((o) => ODD_FACT[o.id]); for (const f of beyond) if (facts.includes(f) && !said.includes(f)) hit('silent', tool, `${name} answers with this past any end we could think of, and says nothing of it: ${wordsOf(f)}`); };

  if (on('report')) reportChecks();
  if (on('dscr')) dscrChecks();
  if (on('cma')) cmaChecks();
  if (on('projections')) projectionChecks();
  if (on('eligibility')) eligibilityChecks();
  return { hits, reach, marks };

  function planLaws(tool: Tool, name: string, plan: Plan, by: ProjectionYear, amount?: number) {
    const taxed = plan.profit.map((p, i) => ({ fy: p.fy, tax: p.tax, taxable: plan.losses ? plan.losses[i].taxable : Math.max(0, p.taxProfit) }));
    const lossIn = plan.profit.map((p) => ({ fy: p.fy, pbt: p.taxProfit, depreciation: p.depreciation }));
    laws(tool, name, [
      ...profitLaw(plan.profit), ...taxLaw(taxed, borrowerOf(by.taxBy)),
      ...addedInterestLaw([{ fy: 'before', added: 0, released: 0 }, ...plan.profit.map((p) => ({ fy: p.fy, added: p.interestAdded, released: p.released }))], true),
      ...setOffLaw(lossIn, plan.losses ?? setOffLosses(lossIn), by.lossesBefore), ...dscrLaw(plan.statement.rows, plan.statement.average),
      ...(amount !== undefined ? scheduleLaw(plan.schedule, amount, true) : []),
    ]);
  }

  function reportChecks() {
    const T: Tool = 'report', rep = outcome(T, 'the report', run(T, 'the report', () => projectReport(x.report))) as Report | undefined;
    if (!rep) return;
    cannotBe(T, 'the report', ['cost', 'plantPct', 'ratePct', 'holiday', 'instalments', 'salesTimes', 'marginPct', 'startMonth', 'wcPct', 'stockDays', 'debtorDays', 'creditorDays'], rep.odd);
    if (m.loan <= 0) hit('silent', T, 'the report: answers a loan of no amount');
    run(T, 'the report\'s laws', () => {
      planLaws(T, 'the report', rep.plan, rep.planInput.proj[0]);
      const f = rep.finance;
      laws(T, 'the report', [
        ...balanceLaw(rep.years.map((y) => ({ fy: y.fy, assets: y.assets, liabilities: y.liabilities }))),
        ...financeLaw({ total: f.total, promoter: f.promoter, parts: [f.termLoan, f.interestAdded, f.earnings, f.subsidy, f.unsecured, f.wcLoan, f.promoter] }, rep.projectCost),
        ...cashLaw(rep.years.map((y) => ({ fy: y.fy, opening: y.flow.opening, closing: y.flow.closing, sources: y.flow.sources, uses: y.flow.uses }))),
      ]);
      // One tool against another: the report's year is the DSCR statement's year (X1 and D5).
      rep.years.forEach((y, i) => {
        const p = rep.plan.profit[i], r = rep.plan.statement.rows[i];
        if (!p || !r) { hit('disagrees', T, 'the report: its years and its DSCR statement\'s years differ in number'); return; }
        if (!near(y.tax, p.tax, 0.01)) hit('disagrees', T, 'the report: a year\'s tax differs from its DSCR statement\'s');
        if (!near(y.available, r.available, 0.01) || !near(y.service, r.service, 0.01)) hit('disagrees', T, 'the report: a year\'s cash or debt service differs from its DSCR statement\'s');
        if ((y.dscr === undefined) !== (r.dscr === undefined) || (y.dscr !== undefined && !near(y.dscr, r.dscr as number, 1e-9))) hit('disagrees', T, 'the report: a year\'s DSCR differs from its DSCR statement\'s');
        if (y.sales < 0) hit('breaks', T, 'the report: sales below nil');
        if (y.service < 0) hit('breaks', T, 'the report: debt service below nil');
        if (y.tax < 0) hit('breaks', T, 'the report: tax below nil');
      });
      if (f.promoter < 0 || f.termLoan < 0 || f.total < 0) hit('breaks', T, 'the report: a source of finance below nil');
      // The DSCR tool, given the report's own years and loan, must give the report's DSCR.
      const again = planStatement(rep.planInput.proj, rep.planInput.loan, rep.planInput.def, rep.planInput.start);
      if (!('statement' in again)) hit('disagrees', T, 'the report: the DSCR tool refuses the report\'s own years');
      else if ((again.statement.average === undefined) !== (rep.average === undefined) || (rep.average !== undefined && !near(again.statement.average as number, rep.average, 1e-9))) hit('disagrees', T, 'the report: the DSCR tool on its years gives another average');
    });
    if (rep.cashShort) reach.push('the report: cash runs short');
    if (rep.partFirst) reach.push('the report: a part first year');
    if (rep.average !== undefined) marks.push({ id: 'the report\'s average DSCR', value: rep.average });
    if (o.pairs) reportPairs(rep);
    const v = o.deep ? reportDeep(rep) : undefined;
    // The examiner's questions (SIM22): asked of the paper; the suggestions only where the costly readings ran.
    run(T, 'the examiner\'s questions', () => { for (const q of ask(paperOf(x.report, rep, { name: `seed ${w.seed}`, lines: o.say?.(rep) }, v))) hit('asks', T, `${q.n}. ${q.title}`, q.what); });
  }

  function reportPairs(rep: Report) {
    const T: Tool = 'report', other = (v: World) => { const r = run(T, 'the report, in a pair', () => projectReport(inputsOf(v).report)); return answered(r) ? (r as Report) : undefined; };
    const f = w.facts, which = w.seed % 5;
    if (which === 0 && w.who === 'company' && f.cost >= LAKH) {
      // Every rupee ten times: the ratios stay (a company: one rate of tax at every size below its surcharge).
      const big = other(withFact(w, 'cost', f.cost * 10));
      if (!big) hit('disagrees', T, 'pair, every rupee ten times: one is answered and the other refused');
      else if (big.years.some((y, i) => (y.dscr === undefined) !== (rep.years[i]?.dscr === undefined) || (y.dscr !== undefined && !near(y.dscr, rep.years[i].dscr as number, 0.02 + 0.02 * Math.abs(y.dscr))))) hit('disagrees', T, 'pair, every rupee ten times: a year\'s DSCR moves');
    } else if (which === 1) {
      // Every date a year later: the same figures.
      const later = other({ ...w, year: w.year + 1 });
      if (!later) hit('disagrees', T, 'pair, every date a year later: one is answered and the other refused');
      else if (later.years.length !== rep.years.length || later.years.some((y, i) => !near(y.pat, rep.years[i].pat, 1) || !near(y.cash, rep.years[i].cash, 1))) hit('disagrees', T, 'pair, every date a year later: the figures move');
    } else if (which === 2 && f.marginPct <= 100 && f.salesTimes > 0) {
      // A higher price, the costs in rupees the same: the profit before tax is never lower.
      const k = 1.1, up = other({ ...w, facts: { ...f, salesTimes: f.salesTimes * k, marginPct: 100 - (100 - f.marginPct) / k, fixedPct: f.fixedPct / k, wcPct: f.wcPct / k } });
      if (up && up.plan.profit.some((p, i) => p.pbt < rep.plan.profit[i]?.pbt - Math.max(2, m.sales * 1e-6))) hit('disagrees', T, 'pair, a higher price: a year\'s profit before tax is lower');
    } else if (which === 3) {
      // Buyers paying a month later: the cash is never higher by more than the money the promoters bring for it at the start.
      const late = other(withFact(w, 'debtorDays', f.debtorDays + 30));
      if (late && late.years.some((y, i) => y.cash > rep.years[i]?.cash + Math.max(0, late.finance.promoter - rep.finance.promoter) + 2)) hit('disagrees', T, 'pair, buyers paying later: a year\'s cash is higher');
    } else if (which === 4 && rep.lowest && m.loan > LAKH) {
      // A rupee more of loan: the lowest year barely moves.
      const more = other(withFact(w, 'loanPct', (m.loan + 1) / f.cost * 100));
      if (more?.lowest && Math.abs(more.lowest.dscr - rep.lowest.dscr) > 0.01 * Math.max(1, Math.abs(rep.lowest.dscr))) hit('jumps', T, 'the report: a rupee more of loan moves the lowest year\'s DSCR by more than a hundredth');
    }
  }

  function reportDeep(rep: Report): Viability | undefined {
    const T: Tool = 'report', xr: ReportInput = x.report;
    const v = outcome(T, 'what would mend it', run(T, 'what would mend it', () => makeViable(xr))) as Viability | undefined;
    const c = outcome(T, 'the largest loan carried', run(T, 'the largest loan carried', () => carry(xr))) as Carry | undefined;
    if (v) run(T, 'what would mend it, checked', () => {
      reach.push(v.meets ? 'the report: every level met' : 'the report: a level missed');
      for (const id of v.diagnosis.misses) reach.push(`the report misses: ${id}`);
      for (const l of ['sales', 'loan', 'wc', 'own', 'collateral', 'moratorium', 'instalments', 'costs', 'rate'] as const) if (v[l]) reach.push(`the report offers: ${l}`);
      if (v.meets !== (v.diagnosis.misses.length === 0)) hit('disagrees', T, 'what would mend it: "meets" and the list of misses differ');
      if (!v.meets && !v.sales && !v.loan && !v.wc && !v.own && !v.collateral && !v.moratorium && !v.instalments) hit('silent', T, 'what would mend it: a level is missed and no change is offered');
      if (v.loan) {
        if (v.loan.largest < 0 || v.loan.more < 0) hit('breaks', T, 'what would mend it: a smaller loan below nil');
        if (v.loan.largest > v.loan.now) hit('disagrees', T, 'what would mend it: the smaller loan is larger than the loan asked');
        // Put back: the report at the smaller loan must meet what the offer says it mends.
        const back = projectReport({ ...xr, loan: { ...xr.loan, amount: v.loan.largest } });
        if (!answered(back)) hit('disagrees', T, 'what would mend it: the smaller loan offered is refused by the report');
        else { const d = diagnose(back as Report, { ...xr, loan: { ...xr.loan, amount: v.loan.largest } }); if (v.loan.fixes.some((id) => d.misses.includes(id))) hit('disagrees', T, 'what would mend it: the smaller loan does not mend what it says'); }
      }
    });
    if (c) run(T, 'the largest loan carried, checked', () => {
      reach.push(`the largest loan: ${c.verdict}`, `the largest loan is stopped by: ${c.limitedBy.check}`);
      for (const k of c.closers) if (k.closes) reach.push(`the gap is closed by: ${k.id}`);
      if (c.carries < 0 || c.gap < 0) hit('breaks', T, 'the largest loan carried: below nil');
      if ((c.verdict === 'carries') !== (c.gap === 0)) hit('disagrees', T, 'the largest loan carried: the verdict and the gap differ');
      if (c.gap > 0 && !near(c.gap, c.asked - c.carries, 1)) hit('disagrees', T, 'the largest loan carried: the gap is not the loan asked less the loan carried');
      if (c.verdict === 'notAsItStands' && !c.nearest && !c.keepReady) hit('silent', T, 'the largest loan carried: "not as it stands" with nothing nearest');
      // Readings must agree (loan-cash-model, rule 10): a loan that is carried misses no DSCR level.
      if (v && c.verdict === 'carries' && v.diagnosis.misses.some((id) => id === 'dscrAverage' || id === 'dscrLowest')) hit('disagrees', T, 'the loan is carried, yet a DSCR level is missed');
      if (v && c.verdict !== 'carries' && c.limitedBy.check !== 'cash' && c.limitedBy.check !== 'cost' && !v.diagnosis.misses.some((id) => id === 'dscrAverage' || id === 'dscrLowest')) hit('disagrees', T, 'the loan is not carried for its DSCR, yet no DSCR level is missed');
      const k = c.closers.find((q) => q.closes && q.input);
      if (k?.input) { const b = carry(k.input); if (!('gap' in b) || b.gap > 0) hit('disagrees', T, `the gap's own fix (${k.id}), put back, does not close it`); }
      if (c.asked > 0) marks.push({ id: 'the largest loan carried, as a share of the loan asked', value: c.carries / c.asked });
    });
    const scanOnly = (name: string, f: () => unknown) => { const r = run(T, name, f); if (r && typeof r === 'object' && !('why' in r)) outcome(T, name, r); };
    scanOnly('the what-if table', () => whatIfTable(xr));
    scanOnly('the lender\'s readings', () => lenderReadings(rep));
    scanOnly('the project\'s worth', () => worthOf(rep, xr));
    return v;
  }

  function dscrChecks() {
    const T: Tool = 'dscr', d = x.dscr, single = !d.loan.alongside;
    const plan = outcome(T, 'the DSCR', run(T, 'the DSCR', () => planStatement(d.proj, d.loan, d.def))) as Plan | undefined;
    if (!plan) return;
    cannotBe(T, 'the DSCR', ['ratePct', 'holiday', 'instalments', 'startMonth'], plan.odd);
    if (m.loan <= 0) hit('silent', T, 'the DSCR: answers a loan of no amount');
    run(T, 'the DSCR\'s laws', () => {
      planLaws(T, 'the DSCR', plan, d.proj[0], single && d.proj.length < 90 ? d.loan.amount : undefined);
      for (const s of plan.schedule) if (s.interest < -0.005 || s.principal < -0.005 || s.closing < -0.005) hit('breaks', T, 'the DSCR: interest, principal or balance below nil in the schedule');
      // A second route: the interest over the whole loan by its closed form (no schedule), when the holiday's interest is paid.
      const f = w.facts;
      if (single && d.proj.length < 90 && !d.loan.holidayInterest && f.ratePct >= 0 && f.instalments >= 1 && f.holiday >= 0 && d.loan.amount > 0) {
        const A = d.loan.amount, i = f.ratePct / 1200, n = f.instalments, h = f.holiday;
        const whole = w.style === 'emi' ? (i > 0 ? n * (A * i / (1 - Math.pow(1 + i, -n))) - A : 0) + A * i * h : A * i * (h + (n + 1) / 2);
        const got = plan.schedule.reduce((s, y) => s + y.interest, 0);
        if (!near(got, whole, Math.max(1, n, whole * 1e-6))) hit('disagrees', T, 'the DSCR: the schedule\'s interest over the loan differs from the closed form');
      }
    });
    if (plan.statement.average !== undefined) marks.push({ id: 'the DSCR page\'s average DSCR', value: plan.statement.average });
    const meets = !shortfall(plan.statement, TARGET);
    reach.push(meets ? 'the DSCR: meets the target' : `the DSCR: misses by ${shortfall(plan.statement, TARGET)?.kind}`);
    if (o.pairs && d.loan.amount >= 2 && single) run(T, 'the DSCR\'s pairs', () => {
      // One loan cut into two equal loans, and the two in the other order: the same statement.
      const a = Math.floor(d.loan.amount / 2), one = { ...d.loan, amount: d.loan.amount - a }, two = { ...d.loan, amount: a };
      const cut = planStatement(d.proj, { ...one, alongside: { loans: [two] } }, d.def), turned = planStatement(d.proj, { ...two, alongside: { loans: [one] } }, d.def);
      const same = (p: unknown, q: Plan, tol: number) => answered(p) && 'statement' in (p as Plan) && (p as Plan).statement.rows.every((r, k) => near(r.service, q.statement.rows[k].service, tol) && near(r.available, q.statement.rows[k].available, tol));
      if (!same(cut, plan, Math.max(2, d.proj.length))) hit('disagrees', T, 'pair, one loan cut into two equal loans: the statement moves');
      if (answered(cut) && !same(turned, cut as Plan, 0.01)) hit('disagrees', T, 'pair, two loans in the other order: the statement moves');
    });
    if (!o.deep) return;
    const max = run(T, 'the largest loan', () => maxLoanAmount(d.proj, d.loan, d.def, d.target));
    if (!max) return;
    if ('none' in max) { reach.push('the DSCR: no loan meets the target'); if (meets && !/any amount/.test(String(max.none))) hit('disagrees', T, 'the loan asked meets the target, yet no loan is said to meet it'); if (!String(max.none).trim()) hit('silent', T, 'the largest loan: none, with no reason'); return; }
    const ans = outcome(T, 'the largest loan', max) as { amount: number; limitedBy: { kind: string } } | undefined;
    if (!ans) return;
    run(T, 'the largest loan, checked', () => {
      reach.push(`the DSCR's largest loan is stopped by: ${ans.limitedBy.kind}`);
      if (ans.amount < 0) hit('breaks', T, 'the largest loan: below nil');
      if (meets && ans.amount < d.loan.amount) hit('disagrees', T, 'the loan asked meets the target, yet the largest loan is smaller');
      if (!meets && ans.amount >= d.loan.amount && single) hit('disagrees', T, 'the loan asked misses the target, yet the largest loan is no smaller');
      const back = planStatement(d.proj, { ...d.loan, amount: ans.amount }, d.def);
      if (!('statement' in back) || shortfall(back.statement, TARGET)) hit('disagrees', T, 'the largest loan, put back, misses the target');
      // A rupee more of profit each year: the largest loan moves by rupees, not by lakhs.
      const up = maxLoanAmount(d.proj.map((p) => ({ ...p, pbdit: (p.pbdit ?? 0) + 1 })), d.loan, d.def, d.target);
      if ('amount' in up && Math.abs(up.amount - ans.amount) > 2000 + d.proj.length * 2 + ans.amount * 1e-6) hit('jumps', T, 'the largest loan: a rupee more of profit a year moves it by thousands');
      // Smaller by a few rupees is the law: a rupee more in a year the test leaves out (a holiday) uses up a rupee of
      // loss carried, so a counted year pays up to a rupee more tax. Past that, more profit never sizes a smaller loan.
      if ('amount' in up && up.amount < ans.amount - 1 - d.proj.length ** 2) hit('disagrees', T, 'the largest loan: more profit, a smaller loan');
      if (d.loan.amount > 0) marks.push({ id: 'the DSCR page\'s largest loan, as a share of the loan asked', value: ans.amount / d.loan.amount });
    });
  }

  function cmaChecks() {
    const T: Tool = 'cma';
    const ahead = outcome(T, 'the CMA\'s years ahead', run(T, 'the CMA\'s years ahead', () => projectAhead(x.cma, x.estSales))) as Ahead | undefined;
    if (!ahead) return;
    cannotBe(T, 'the CMA\'s years ahead', ['cost', 'salesTimes', 'marginPct']);
    const ids = Object.keys(ahead.figures) as (keyof Ahead['figures'])[];
    run(T, 'the CMA\'s laws', () => {
      const input = ids.map((id) => { const f = ahead.figures[id] as Figures; return { fy: id, pbt: cmaPbt(f) + (ahead.partners?.[id] ?? 0), depreciation: f.depreciation, other: f.otherIncome }; });
      const set = ahead.losses ?? setOffLosses(input);
      laws(T, 'the CMA\'s years ahead', [
        ...taxLaw(ids.map((id, i) => ({ fy: id, tax: (ahead.figures[id] as Figures).tax, taxable: set[i].taxable })), borrowerOf(w.who)), ...setOffLaw(input, set),
        ...balanceLaw(ids.map((id) => { const f = ahead.figures[id] as Figures; return { fy: id, assets: f.netBlock + f.nonCurrent + f.stock + f.debtors + f.cash + f.otherCa, liabilities: f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl }; })),
      ]);
      for (const id of ids) { const f = ahead.figures[id] as Figures; if (f.stock < 0 || f.debtors < 0 || f.creditors < 0 || f.bankWc < 0 || f.termLoans < 0 || f.tax < 0) hit('breaks', T, 'the CMA\'s years ahead: stock, debtors, creditors, borrowing or tax below nil'); }
    });
    const whole = { ...x.cma, figures: { ...x.cma.figures, ...ahead.figures } };
    const c = outcome(T, 'the CMA', run(T, 'the CMA', () => cma(whole))) as Cma | undefined;
    if (!c) return;
    run(T, 'the CMA, checked', () => {
      laws(T, 'the CMA', balanceLaw(c.years.map((y) => ({ fy: y.fy, assets: y.assets, liabilities: y.liabilities }))));
      if (c.limit < 0 || c.proposed < 0 || c.over < 0) hit('breaks', T, 'the CMA: a limit below nil');
      for (const f of c.flags) reach.push(`the CMA flags: ${f.id}`);
      if (m.sales > 0) marks.push({ id: 'the CMA\'s limit, as a share of the books\' sales', value: c.limit / m.sales });
    });
    if (o.deep) { const v = run(T, 'the CMA: what would mend it', () => cmaViable(whole, 'fresh')); if (v) outcome(T, 'the CMA: what would mend it', v); }
  }

  function projectionChecks() {
    const T: Tool = 'projections', p = outcome(T, 'the projections', run(T, 'the projections', () => project(x.proj))) as Projection | undefined;
    if (!p) return;
    cannotBe(T, 'the projections', ['cost', 'salesTimes', 'marginPct']);
    run(T, 'the projections\' laws', () => {
      const ahead = p.years.filter((y) => y.kind !== 'audited' && y.kind !== 'unaudited');
      const taxable = (fy: string, pbt: number) => p.losses?.find((s) => s.fy === fy)?.taxable ?? Math.max(0, pbt + (p.partners?.[fy] ?? 0));
      laws(T, 'the projections', [
        ...taxLaw(ahead.map((y) => ({ fy: y.fy, tax: y.f.tax, taxable: taxable(y.fy, y.pbt) })), borrowerOf(w.who)),
        ...balanceLaw(p.years.map((y) => ({ fy: y.fy, assets: y.assets, liabilities: y.liabilities }))),
      ]);
      for (const y of ahead) if (y.f.stock < 0 || y.f.debtors < 0 || y.f.creditors < 0 || y.f.bankWc < 0 || y.f.termLoans < 0 || y.f.tax < 0) hit('breaks', T, 'the projections: stock, debtors, creditors, borrowing or tax below nil');
      if (p.limit < 0) hit('breaks', T, 'the projections: a limit below nil');
      for (const f of p.flags) reach.push(`the projections flag: ${String(f.id).replace(/-(est|proj\d*|p\d)$/, '')}`);
    });
  }

  function eligibilityChecks() {
    const T: Tool = 'eligibility', e = run(T, 'the eligibility', () => eligibility(x.elig));
    if (!e) return;
    for (const mi of e.missing) { hit('refuses', T, `the eligibility waits for: ${mi}`); reach.push(`the eligibility waits for: ${mi}`); }
    const bad = new Set<string>();
    scan({ ...e, ways: Object.fromEntries(Object.entries(e.ways).map(([k, v]) => [k, { ...v, schedule: undefined, tiers: undefined }])), byCount: undefined }, '', bad, new WeakSet());
    for (const b of bad) hit('breaks', T, `the eligibility: ${b}`);
    const ways = Object.values(e.ways);
    for (const wy of ways) { reach.push(`the eligibility's way: ${wy.id}`); if (wy.largest < 0) hit('breaks', T, 'the eligibility: a largest loan below nil'); }
    if (e.noRoom) reach.push('the eligibility: no room'); if (e.noTenure) reach.push('the eligibility: no tenure');
    if (ways.length && beyond.includes('ownerAge')) hit('silent', T, 'the eligibility: answers with ownerAge past its end, and says nothing of it');
    if (ways.length && beyond.includes('ratePct')) hit('silent', T, 'the eligibility: answers with ratePct past its end, and says nothing of it');
    const main = e.main ? e.ways[e.main] : undefined;
    if (e.wanted && main && e.wanted.fits && e.wanted.amount > Math.max(...ways.map((q) => q.largest)) + 1) hit('disagrees', T, 'the eligibility: the loan wanted "fits", yet it is above every way\'s largest loan');
    if (!e.missing.length && !ways.length && !e.noRoom && !e.noTenure && !Object.keys(e).some((k) => /^no[A-Z]|none|why/.test(k) && (e as unknown as Record<string, unknown>)[k])) hit('silent', T, 'the eligibility: nothing is missing, and no loan and no reason is given');
    if (o.pairs && main) run(T, 'the eligibility\'s pair', () => {
      // Twice the income: the largest loan is never lower.
      const a = x.elig.applicants[0], more = eligibility({ ...x.elig, applicants: [{ ...a, incomes: a.incomes.map((l) => ({ ...l, amount: (l.amount ?? 0) * 2 })) }] });
      const m2 = more.main ? more.ways[more.main] : undefined;
      if (m2 && (a.incomes[0].amount ?? 0) > 0 && m2.largest < main.largest - 1) hit('disagrees', T, 'pair, twice the income: the largest loan is lower');
    });
    if (main && m.loan > 0) marks.push({ id: 'the eligibility\'s largest loan, as a share of the loan wanted', value: main.largest / m.loan });
  }
}
export type { Inputs };
