/**
 * The proving ground's world (SIM21, D-TECH-132, docs/rows/SIM.md section 11): one whole fictional business from a seed,
 * and each tool's own inputs read from it, so every tool is asked about the same business. Every business here is made
 * up by the seeded generator: none is, or is drawn from, a real one (CLAUDE.md 15, 19). The facts and their ends are in
 * engine/data/prove/space.json, the kinds in engine/data/prove/kinds.json. Pure — no DOM.
 */
import SPACE from '../data/prove/space.json';
import KINDS from '../data/prove/kinds.json';
import { seeded } from '../sim/seed';
import type { ReportInput } from '../report';
import type { Definition, ProjectionYear, Target } from '../dscr';
import { fyOf, type LoanTerms, type RunningTerms } from '../loan';
import { round2 } from '../util';
import type { CmaInput, Figures } from '../cma';
import type { ProjInput } from '../projections';
import type { EligInput } from '../eligibility';

export type FactId = 'cost' | 'plantPct' | 'loanPct' | 'loans' | 'ratePct' | 'holiday' | 'instalments' | 'salesTimes' | 'marginPct' | 'fixedPct'
  | 'growthPct' | 'monthsToStart' | 'stockDays' | 'debtorDays' | 'creditorDays' | 'wcPct' | 'runningPct' | 'startMonth' | 'ownerAge';
export type Level = 'least' | 'usual' | 'most' | 'beyond';
export const LEVELS: Level[] = ['least', 'usual', 'most', 'beyond'];
export type Who = 'proprietor' | 'firm' | 'company';
interface Fact { id: FactId; label: string; least: number; usual: number; most: number; beyond: number; common: number[]; valid?: number[]; log?: boolean; whole?: boolean }
export const FACTS = SPACE.facts as Fact[];
export const KIND_LIST = KINDS.kinds as { id: string; label: string; who: Who[]; facts: Partial<Record<FactId, number[]>> }[];
export const TARGET: Target = { average: SPACE.target.average, minimum: SPACE.target.minimum };

/** One generated business: who runs it, how its loan is repaid, and each fact of engine/data/prove/space.json. */
export interface World {
  seed: number; kind?: string; who: Who; year: number;
  style: 'emi' | 'equal-principal'; holidayInterest: 'paid' | 'added';
  eligLoan: 'home' | 'mortgage' | 'vehicle' | 'personal';
  facts: Record<FactId, number>;
}

const usual = () => Object.fromEntries(FACTS.map((f) => [f.id, f.usual])) as Record<FactId, number>;
/** The usual business: every fact at its usual figure. */
export const usualWorld = (seed = 0): World => ({ seed, who: 'company', year: 2026, style: 'emi', holidayInterest: 'paid', eligLoan: 'home', facts: usual() });

/** A business from a seed: of a kind when asked (or by chance), each fact inside its common range, or at an end by chance
 * (`endShare`); `at` puts every fact at one end. */
export function worldOf(seed: number, o: { kind?: string; at?: Level } = {}): World {
  const c = seeded((seed + 1) * 2654435761);
  const kind = o.kind ? KIND_LIST.find((k) => k.id === o.kind) : c.next() < 0.6 ? c.pick(KIND_LIST) : undefined;
  const facts = usual();
  for (const f of FACTS) {
    const end = c.next(), which = c.next(), r = c.next();
    if (o.at) { facts[f.id] = f[o.at]; continue; }
    if (end < SPACE.endShare) { facts[f.id] = which < 0.4 ? f.least : which < 0.8 ? f.most : f.beyond; continue; }
    const [lo, hi] = kind?.facts[f.id] ?? f.common;
    const v = f.log && lo > 0 ? Math.exp(Math.log(lo) + r * (Math.log(hi) - Math.log(lo))) : lo + r * (hi - lo);
    facts[f.id] = f.whole ? Math.round(v) : round2(v);
  }
  return {
    seed, ...(kind ? { kind: kind.id } : {}), who: kind ? c.pick(kind.who) : c.pick(['proprietor', 'firm', 'company'] as const), year: 2026 + c.int(0, 2),
    style: c.pick(['emi', 'equal-principal'] as const), holidayInterest: c.next() < 0.4 ? 'added' : 'paid',
    eligLoan: c.pick(['home', 'mortgage', 'vehicle', 'personal'] as const), facts,
  };
}

/** The ends (way 1): every two facts at every pair of their ends, the rest usual, so each pair of ends meets once. */
export function endsWorlds(): World[] {
  const out: World[] = [usualWorld(0)];
  for (let i = 0; i < FACTS.length; i++) for (let j = i + 1; j < FACTS.length; j++) for (const a of LEVELS) for (const b of LEVELS) {
    if (a === 'usual' && b === 'usual') continue;
    const w = usualWorld(out.length);
    w.facts[FACTS[i].id] = FACTS[i][a]; w.facts[FACTS[j].id] = FACTS[j][b];
    // The ends meet under each way of repaying and each kind of borrower in turn.
    w.who = (['company', 'proprietor', 'firm'] as const)[out.length % 3];
    w.style = out.length % 2 ? 'equal-principal' : 'emi'; w.holidayInterest = out.length % 4 < 2 ? 'paid' : 'added';
    out.push(w);
  }
  return out;
}
const ENDS = endsWorlds();
export const ENDS_COUNT = ENDS.length;
/** The n-th business of a run: the ends first, then businesses by chance. */
export const worldAt = (n: number): World => (n < ENDS.length ? ENDS[n] : worldOf(n));

/** The facts set past an end, where a tool should refuse in plain words. */
export function beyondOf(w: World): FactId[] {
  return FACTS.filter((f) => { const [lo, hi] = f.valid ?? [Math.min(f.least, f.most), Math.max(f.least, f.most)]; return w.facts[f.id] < lo || w.facts[f.id] > hi; }).map((f) => f.id);
}
/** How many facts sit away from the usual: the least case is the one with the fewest. */
export const apart = (w: World) => FACTS.filter((f) => w.facts[f.id] !== f.usual).length;
/** The business with one fact changed. */
export const withFact = (w: World, id: FactId, v: number): World => ({ ...w, facts: { ...w.facts, [id]: v } });

const fyLabel = (y: number) => fyOf(y, 4);
const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;

/** The rupee figures every tool's inputs are read from. */
export function moneyOf(w: World) {
  const f = w.facts, cost = f.cost;
  const machinery = Math.round(cost * f.plantPct / 100), rest = cost - machinery;
  const building = Math.round(rest * 0.7), furniture = Math.round(rest * 0.2), preliminary = rest - building - furniture;
  const loan = Math.round(cost * f.loanPct / 100), sales = Math.round(cost * f.salesTimes);
  const variable = Math.round(sales * (100 - f.marginPct) / 100), fixed = Math.round(sales * f.fixedPct / 100);
  const wcLimit = Math.round(sales * f.wcPct / 100), running = Math.round(cost * f.runningPct / 100);
  const depreciation = Math.round(machinery * 0.1), wcInterest = Math.round(wcLimit * 0.11);
  return { cost, machinery, building, furniture, preliminary, loan, sales, variable, fixed, wcLimit, running, depreciation, wcInterest };
}

export interface Inputs {
  report: ReportInput;
  dscr: { proj: ProjectionYear[]; loan: LoanTerms; def: Definition; target: Target };
  books: Figures; cma: CmaInput; estSales: number; proj: ProjInput; elig: EligInput;
}
export const DEF: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };

/** Each tool's own inputs, read from the one business. */
export function inputsOf(w: World): Inputs {
  const f = w.facts, m = moneyOf(w);
  const terms: LoanTerms = {
    amount: m.loan, ratePct: f.ratePct, disbursed: ym(w.year, f.startMonth), moratoriumMonths: f.holiday, instalments: f.instalments, frequency: 'monthly', style: w.style,
    ...(f.holiday && w.holidayInterest === 'added' ? { holidayInterest: 'added' as const } : {}),
  };
  const running: RunningTerms[] = m.running > 0
    ? [{ amount: m.running, ratePct: 11, start: ym(w.year - 2, 4), tenureMonths: 84, holidayMonths: 0, frequency: 'monthly', style: 'emi' }] : [];
  // The report is asked the tenure door to door (D-POL-87): the same loan, its moratorium inside.
  const { instalments, ...drawnTerms } = terms;
  const report: ReportInput = {
    taxBy: w.who, cost: { building: m.building, machinery: m.machinery, furniture: m.furniture, preliminary: m.preliminary }, loan: { ...drawnTerms, tenureMonths: f.holiday + instalments },
    salesBy: 'typed', sales: m.sales, salesGrowthPct: f.growthPct, monthsToStart: f.monthsToStart, variablePct: 100 - f.marginPct, fixedCosts: m.fixed, fixedGrowthPct: 5,
    days: { stock: f.stockDays, debtors: f.debtorDays, creditors: f.creditorDays }, wcLimit: m.wcLimit, wcRatePct: 11,
    ...(running.length ? { running } : {}),
    // DRAW (D-POL-52): every proprietor is asked; the world's owners take none, so the kept cases keep their figures.
    ...(w.who === 'proprietor' ? { drawingsMonth: 0 } : {}),
  };
  // The DSCR page's typed years: the financial years from the loan's first to its last instalment's.
  const first = f.startMonth >= 4 ? w.year : w.year - 1, months = Math.max(0, f.holiday) + Math.max(0, f.instalments);
  const count = Math.min(90, Math.max(1, Math.ceil((((f.startMonth + 8) % 12) + months + 1) / 12)));
  const n = Math.max(1, Math.round(f.loans)), part = Math.floor(m.loan / n);
  const loan: LoanTerms = { ...terms, amount: m.loan - part * (n - 1) };
  const beside = Array.from({ length: n - 1 }, () => ({ ...terms, amount: part }));
  if (beside.length || running.length) loan.alongside = { ...(beside.length ? { loans: beside } : {}), ...(running.length ? { running } : {}) };
  const proj: ProjectionYear[] = Array.from({ length: count }, (_, i) => {
    const g = Math.pow(1 + f.growthPct / 100, i);
    return { fy: fyLabel(first + i), pbdit: Math.round(m.sales * g * f.marginPct / 100 - m.fixed * Math.pow(1.05, i)) + 0, assetIncome: 0, depreciation: m.depreciation, nonCash: 0,
      interestOther: m.wcInterest, leaseRentals: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxBy: w.who };
  });
  // The books of the year before, balanced: the capital takes up what the assets need, the cash what the funds leave over.
  const materials = Math.round(m.variable * 0.8), termLoans = m.loan + m.running, employees = Math.round(m.fixed * 0.6);
  const b = {
    sales: m.sales, otherIncome: 0, materials, otherDirect: m.variable - materials, employees, sga: m.fixed - employees, depreciation: m.depreciation, wcInterest: m.wcInterest,
    tlInterest: Math.round(termLoans * f.ratePct / 100) + 0, tax: 0, drawings: 0, capital: 0, reserves: 0, promoterLoans: 0, termLoans,
    tlDue12: Math.min(termLoans, Math.round(termLoans / Math.max(1, f.instalments / 12))), bankWc: m.wcLimit, creditors: Math.round(materials * f.creditorDays / 365), otherCl: 0,
    netBlock: m.machinery + m.building, nonCurrent: 0, stock: Math.round(materials * f.stockDays / 365), debtors: Math.round(m.sales * f.debtorDays / 365), cash: 0, otherCa: 0,
  } as Figures;
  const pbt = b.sales - b.materials - b.otherDirect - b.employees - b.sga - b.depreciation - b.wcInterest - b.tlInterest;
  b.tax = pbt > 0 ? Math.round(pbt * 0.25) : 0;
  const funds = b.termLoans + b.bankWc + b.creditors, assets = b.netBlock + b.stock + b.debtors;
  if (funds >= assets) b.cash = funds - assets; else b.capital = assets - funds;
  const cma: CmaInput = { startYear: w.year, existingLimit: 0, figures: { a3: b }, taxBy: w.who };
  const estSales = Math.round(m.sales * (1 + f.growthPct / 100));
  const proj2: ProjInput = { startYear: w.year, audited: true, past: { last: b }, growthPct: f.growthPct, borrower: w.who };
  const elig: EligInput = {
    loan: w.eligLoan, purpose: 'ready', forWhom: 'own', letting: false, asset: { value: m.cost, marginPct: 20 },
    applicants: [{ age: f.ownerAge, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: pbt, depreciation: m.depreciation, all3: true }], itr: { tax: 0 } }],
    running: 0, ratePct: f.ratePct, wanted: m.loan, today: SPACE.today,
  } as EligInput;
  return { report, dscr: { proj, loan, def: DEF, target: TARGET }, books: b, cma, estSales, proj: proj2, elig };
}
