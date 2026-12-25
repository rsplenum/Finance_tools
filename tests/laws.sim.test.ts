/**
 * The laws over every tool (LAW1, docs/LAWS-DRAFT.md): random fictional cases through the DSCR, the project report, the
 * CMA's years ahead and the cash-credit projections, each tool's figures read into the shared tests of engine/laws.ts.
 * Must end with no breach. A breach names its rule by the draft's id, so it points at the law, not at the tool.
 */
import { describe, it, expect } from 'vitest';
import { planStatement, type Definition, type Plan, type ProjectionYear } from '../engine/dscr';
import { runningLoanTerms, schedule, type LoanTerms, type RunningTerms } from '../engine/loan';
import { ASSUMPTIONS as REPORT_ASSUMPTIONS, projectReport, type Report, type ReportInput } from '../engine/report';
import { aheadRules, projectAhead, pbtOf as cmaPbt, type Ahead } from '../engine/cma-ahead';
import type { CmaInput, Figures } from '../engine/cma';
import { project, type Projection } from '../engine/projections';
import { BORROWERS, borrowerOf, setOffLosses, type Dues, type Partners } from '../engine/tax';
import {
  addedCashLaw, addedInterestLaw, balanceLaw, cashLaw, dscrCashLaw, dscrLaw, duesLaw, reportCashLaw, financeLaw, partnersLaw, profitLaw, scheduleLaw, setOffLaw, taxFunctionLaw, taxLaw, type Breach,
} from '../engine/laws';
import { P_LAST, Q_BEFORE, Q_LAST } from './proj-cases';

function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The years each tool added some partners’ pay or interest back in, so the T13 law is seen to bite. */
const COUNT = { n: 0, cma: 0, proj: 0, dues: 0 };
const SEEDS = [11, 12, 13, 14];
const tools = (rnd: () => number) => ({
  pick: <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)],
  int: (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1)),
});
const fyLabel = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
const month = (y: number, m: number) => `${y + Math.floor((m - 1) / 12)}-${String(((m - 1) % 12) + 1).padStart(2, '0')}`;
/** T13: a firm's partners' pay and interest, in some cases, at a rate within or above the limit; any other borrower too, so
 * the law sees nothing added back for them. */
function partnersOf(rnd: () => number, size: number): Partners | undefined {
  if (rnd() < 0.4) return undefined;
  const { pick } = tools(rnd);
  return { pay: Math.round(size * rnd() * 0.3), interest: Math.round(size * rnd() * 0.05), ratePct: pick([0, 9, 12, 15, 18]) || undefined };
}
/** T6: dues unpaid at the return's date in some cases, for one of the years given and paid in a later one or after them.
 * Drawn from a stream of their own (`random(seed * 1000 + n)`), so the seeds' other cases keep their figures. */
function duesOf(rnd: () => number, size: number, fys: string[]): Dues | undefined {
  if (rnd() < 0.5 || !fys.length) return undefined;
  const { pick, int } = tools(rnd), i = int(0, fys.length - 1);
  return { amount: Math.max(1, Math.round(size * rnd() * 0.1)), owed: fys[i], paid: pick([...fys.slice(i + 1), 'later']) };
}
const tag = (where: string, bs: Breach[]) => bs.map((b) => `${where}: ${b.rule}${b.fy ? ` ${b.fy}` : ''}: ${b.text}`);

/** The profit taxed each year after the losses set off: the plan's ledger, or the profit itself when no loss arose. */
function taxedOf(plan: Plan) {
  return plan.profit.map((p, i) => ({ fy: p.fy, tax: p.tax, taxable: plan.losses ? plan.losses[i].taxable : Math.max(0, p.taxProfit) }));
}
/** Every law a DSCR plan must obey; `opening`, added interest from before the years still to be deducted. */
function planBreaches(where: string, plan: Plan, by: ProjectionYear, whole: boolean, opening = 0, amount?: number): string[] {
  const b = borrowerOf(by.taxBy), flat = by.taxPct;
  const out: Breach[] = [
    ...profitLaw(plan.profit),
    ...taxLaw(taxedOf(plan), b ?? (flat !== undefined ? { flat } : undefined)),
    ...addedInterestLaw([{ fy: 'before', added: opening, released: 0 }, ...plan.profit.map((p) => ({ fy: p.fy, added: p.interestAdded, released: p.released }))], whole),
    ...setOffLaw(plan.profit.map((p) => ({ fy: p.fy, pbt: p.taxProfit, depreciation: p.depreciation })), plan.losses ?? setOffLosses(plan.profit.map((p) => ({ fy: p.fy, pbt: p.taxProfit, depreciation: p.depreciation }))), by.lossesBefore),
    ...dscrLaw(plan.statement.rows, plan.statement.average),
    // D4: interest added in a year is in the cash available and out of that year's debt service.
    ...addedCashLaw(plan.profit.map((p, i) => ({ fy: p.fy, added: p.interestAdded, interestInService: plan.years[i].interestTL ?? 0, interestCharged: p.interestTL }))),
    // D5: cash available less debt service is the profit after tax and the non-cash lines less the principal.
    ...dscrCashLaw(plan.statement.rows.map((r, i) => { const y = plan.years[i]; return { fy: r.fy, available: r.available, service: r.service, pat: y.pat ?? 0, depreciation: y.depreciation ?? 0,
      nonCash: y.nonCash ?? 0, added: y.interestAdded ?? 0, drawings: -(y.drawings ?? 0), principal: y.principalTL ?? 0, emis: y.existingEmis ?? 0 }; })),
    // T6: the dues back in the year they are for and off in the year paid, as a running balance.
    ...duesLaw(plan.profit.map((p) => (COUNT.dues += p.duesAdded ? 1 : 0, { fy: p.fy, added: p.duesAdded ?? 0 })), by.dues),
    ...partnersLaw(plan.profit.map((p) => (COUNT.n += (p.partnersAdded ?? 0) > 0 ? 1 : 0, { fy: p.fy, profit: p.pbt + p.interestAdded - p.released + (p.duesAdded ?? 0), partners: by.partners, firm: by.taxBy === 'firm', added: p.partnersAdded ?? 0 }))),
  ];
  if (amount !== undefined) out.push(...scheduleLaw(plan.schedule, amount, whole));
  return tag(where, out);
}

function dscrCase(rnd: () => number) {
  const { pick, int } = tools(rnd);
  const first = int(2025, 2029), years = int(3, 10), hol = int(0, 18);
  const most = years * 12 - hol - 1;
  const loan: LoanTerms = {
    amount: int(5, 400) * 100000, ratePct: pick([8.5, 10, 12.25, 15]), disbursed: `${first}-04`, moratoriumMonths: hol,
    instalments: int(Math.min(12, most), most), frequency: 'monthly', style: pick(['emi', 'equal-principal'] as const),
    holidayInterest: hol && rnd() < 0.6 ? 'added' : 'paid',
  };
  // A loan already running in some cases, drawn before the years, its holiday's interest added in some.
  let running: RunningTerms | undefined;
  if (rnd() < 0.5) {
    const back = int(1, 30);
    running = { amount: int(2, 100) * 100000, ratePct: pick([9, 11, 13]), start: month(first - 3, 4 + 36 - back), tenureMonths: int(back + 6, back + years * 12 - 1),
      holidayMonths: rnd() < 0.5 ? int(1, Math.min(12, back + 5)) : 0, frequency: 'monthly', style: pick(['emi', 'equal-principal'] as const), holidayInterest: rnd() < 0.6 ? 'added' : 'paid' };
  }
  const taxBy = rnd() < 0.7 ? pick(BORROWERS.map((b) => b.id)) : undefined, flat = pick([0, 25.17, 31.2]);
  const size = loan.amount, partners = partnersOf(rnd, size);
  const proj: ProjectionYear[] = Array.from({ length: years }, (_, i) => ({
    fy: fyLabel(first + i), pbdit: Math.round(size * (rnd() * 0.7 - 0.1)), assetIncome: 0, depreciation: Math.round(size * rnd() * 0.1),
    nonCash: 0, interestOther: Math.round(size * rnd() * 0.03), leaseRentals: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0,
    ...(taxBy ? { taxBy } : { taxPct: flat }), ...(partners ? { partners } : {}),
  }));
  if (rnd() < 0.3) proj[0].lossesBefore = { business: [{ fy: fyLabel(first - int(1, 9)), amount: int(1, 50) * 100000 }], depreciation: int(0, 20) * 100000 };
  const def: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
  return { loan: running ? { ...loan, alongside: { running: [running] } } : loan, own: loan, running, proj, def };
}

describe('the laws over the DSCR (T1, T2, T3, T6, T13, T14, T15, T17, L1, L2, D2, D3, D4, D5)', () => {
  for (const seed of SEEDS) it(`seed ${seed}`, () => {
    const rnd = random(seed), bad: string[] = [];
    let ran = 0;
    for (let n = 0; n < 150; n++) {
      const c = dscrCase(rnd), dues = duesOf(random(seed * 1000 + n), c.own.amount, c.proj.map((y) => y.fy));
      if (dues) c.proj = c.proj.map((y) => ({ ...y, dues }));
      const plan = planStatement(c.proj, c.loan, c.def);
      if (!('profit' in plan)) continue;
      ran++;
      const last = c.proj[c.proj.length - 1].fy, own = schedule(c.own);
      const run = c.running ? schedule(runningLoanTerms(c.running)) : [];
      const whole = own[own.length - 1].fy <= last && (!run.length || run[run.length - 1].fy <= last);
      // The running loan's interest added before the years is repaid, and deducted, inside them.
      const opening = run.filter((d) => d.fy < c.proj[0].fy).reduce((t, d) => t + (d.added ?? 0) - (d.released ?? 0), 0);
      bad.push(...planBreaches(`case ${n}`, plan, c.proj[0], whole, opening, c.loan.alongside ? undefined : c.own.amount));
      if (!c.loan.alongside) bad.push(...tag(`case ${n} schedule`, scheduleLaw(own, c.own.amount)));
    }
    expect(ran).toBeGreaterThan(100);
    expect(COUNT.n).toBeGreaterThan(0);
    expect(COUNT.dues).toBeGreaterThan(0);
    expect(bad.slice(0, 10)).toEqual([]);
  });
});

function reportCase(rnd: () => number): ReportInput {
  const { pick, int } = tools(rnd);
  const building = int(0, 40) * 100000, machinery = int(5, 80) * 100000, prelim = int(0, 5) * 50000;
  const hol = int(0, 12), start = int(0, 9), emis = int(24, 84);
  return {
    taxBy: pick(BORROWERS.map((b) => b.id)) as ReportInput['taxBy'], cost: { building, machinery, furniture: int(0, 5) * 100000, preliminary: prelim },
    loan: { amount: Math.round((building + machinery) * (0.5 + rnd() * 0.25)), ratePct: pick([9, 10.5, 12]), disbursed: `202${int(6, 8)}-${String(int(1, 12)).padStart(2, '0')}`,
      moratoriumMonths: hol, tenureMonths: hol + emis, frequency: 'monthly', style: pick(['emi', 'equal-principal'] as const), ...(hol && rnd() < 0.5 ? { holidayInterest: 'added' as const } : {}) },
    salesBy: 'typed', sales: int(30, 400) * 100000, salesGrowthPct: int(0, 15), monthsToStart: start, variablePct: int(45, 85), fixedCosts: int(3, 40) * 100000, fixedGrowthPct: int(0, 8),
    days: { stock: int(0, 60), debtors: int(0, 60), creditors: int(0, 45) }, wcLimit: int(0, 20) * 100000, wcRatePct: pick([10, 11.5]),
    ...(() => { const p = partnersOf(rnd, machinery); return p ? { partners: p } : {}; })(),
  };
}
/** A proprietor's drawings (DRAW, D-POL-52), asked of every proprietor: none, or up to ₹60,000 a month. Drawn after the
 * case's other facts, so the seeds' earlier cases keep their figures. */
const withDrawings = (rnd: () => number, x: ReportInput): ReportInput => (x.taxBy === 'proprietor' ? { ...x, drawingsMonth: tools(rnd).int(0, 6) * 10000 } : x);

describe('the laws over the project report (T6, P1, P2, D4, D5, X1 and the DSCR\'s)', () => {
  for (const seed of SEEDS) it(`seed ${seed}`, () => {
    const rnd = random(seed * 7), bad: string[] = [];
    let ran = 0, bit = 0;
    for (let n = 0; n < 80; n++) {
      const x0 = withDrawings(rnd, reportCase(rnd)), d0 = Number(x0.loan.disbursed!.slice(0, 4)) - (Number(x0.loan.disbursed!.slice(5)) < 4 ? 1 : 0);
      const dues = duesOf(random(seed * 1000 + n), x0.loan.amount!, [0, 1, 2, 3, 4].map((i) => fyLabel(d0 + i)));
      const x = dues ? { ...x0, dues } : x0, r = projectReport(x);
      if (!('years' in r)) continue;
      ran++;
      const rep = r as Report, w = `report ${n}`;
      bit += rep.years.filter((y) => y.duesAdded).length;
      bad.push(...planBreaches(w, rep.plan, rep.planInput.proj[0], true));
      bad.push(...tag(w, balanceLaw(rep.years.map((y) => ({ fy: y.fy, assets: y.assets, liabilities: y.liabilities })))));
      const f = rep.finance;
      bad.push(...tag(w, financeLaw({ total: f.total, promoter: f.promoter, parts: [f.termLoan, f.interestAdded, f.earnings, f.subsidy, f.unsecured, f.promoter] }, rep.projectCost)));
      bad.push(...tag(w, cashLaw(rep.years.map((y) => ({ fy: y.fy, opening: y.flow.opening, closing: y.flow.closing, sources: y.flow.sources, uses: y.flow.uses })))));
      // D5: the report's change in cash is the DSCR's cash left after debt service, less the rise in working capital, with
      // the funds brought in (the loan drawn in cash: its added interest is in the cash available, D4) and the assets bought; the running loans' principal is in the debt service, outside the cash flow.
      bad.push(...tag(w, reportCashLaw(rep.years.map((y) => ({ fy: y.fy, cashLeft: y.available - y.service, net: y.flow.net,
        workingCapital: y.flow.stock + y.flow.debtors - y.flow.creditors - y.flow.wcLoan, fundsIn: y.flow.capital + y.flow.subsidy + y.flow.unsecured + y.flow.termLoan - y.interestAdded,
        assetsBought: y.flow.fixedAssets + y.flow.preliminarySpent, outside: y.principalRunning })))));
      // X1: the report's year is the plan's year: the same tax and profit after tax.
      rep.years.forEach((y, i) => { if (Math.abs(y.tax - rep.plan.profit[i].tax) > 0.01) bad.push(`${w}: X1 ${y.fy}: report tax ${y.tax}, plan ${rep.plan.profit[i].tax}`); });
    }
    expect(ran).toBeGreaterThan(40);
    expect(bit).toBeGreaterThan(0);
    expect(bad.slice(0, 10)).toEqual([]);
  });
});

/** A balanced audited year, in rupees: the cash is what balances it, the capital raised when the cash would be below nil. */
function cmaYear(rnd: () => number): Figures {
  const { int } = tools(rnd);
  const L = 100000, sales = int(50, 2000) * L, f = {
    sales, otherIncome: Math.round(sales * 0.01 * int(0, 3)), materials: Math.round(sales * (0.4 + rnd() * 0.3)), otherDirect: Math.round(sales * 0.05),
    employees: Math.round(sales * 0.06), sga: Math.round(sales * 0.05), depreciation: Math.round(sales * 0.02), wcInterest: Math.round(sales * 0.01),
    tlInterest: Math.round(sales * 0.008), tax: 0, drawings: 0, capital: Math.round(sales * 0.1), reserves: Math.round(sales * 0.05), promoterLoans: Math.round(sales * 0.03),
    termLoans: Math.round(sales * 0.1), tlDue12: Math.round(sales * 0.02), bankWc: Math.round(sales * 0.15), creditors: Math.round(sales * 0.1), otherCl: Math.round(sales * 0.02),
    netBlock: Math.round(sales * 0.15), nonCurrent: Math.round(sales * 0.01), stock: Math.round(sales * 0.12), debtors: Math.round(sales * 0.12), cash: 0, otherCa: Math.round(sales * 0.03),
  } as Figures;
  const pbt = cmaPbt(f);
  f.tax = pbt > 0 ? Math.round(pbt * (0.2 + rnd() * 0.15)) : 0;
  f.drawings = pbt - f.tax > 0 ? Math.round((pbt - f.tax) * rnd() * 0.5) : 0;
  const liab = f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl;
  const asset = f.netBlock + f.nonCurrent + f.stock + f.debtors + f.otherCa;
  if (liab >= asset) f.cash = liab - asset; else f.capital += asset - liab;
  return f;
}

describe('the laws over the CMA\'s years ahead (T1, T6, X3, T13, T14, P1)', () => {
  for (const seed of SEEDS) it(`seed ${seed}`, () => {
    const rnd = random(seed * 13), { pick, int } = tools(rnd), bad: string[] = [];
    let ran = 0, bit = 0;
    for (let n = 0; n < 60; n++) {
      const taxBy = rnd() < 0.7 ? pick(BORROWERS.map((b) => b.id)) : undefined;
      const a3 = cmaYear(rnd), partners = partnersOf(rnd, a3.sales * 0.1);
      const dues = duesOf(random(seed * 1000 + n), a3.sales * 0.1, ['2025-26', '2026-27', '2027-28']);
      const x: CmaInput = { startYear: 2026, existingLimit: 0, figures: { a3 }, ...(taxBy ? { taxBy } : {}), ...(partners ? { partners } : {}), ...(dues ? { dues } : {}) };
      const a = projectAhead(x, Math.round((x.figures.a3 as Figures).sales * (0.6 + rnd() * 0.9)));
      if (!('figures' in a)) continue;
      ran++;
      const ah = a as Ahead, w = `cma ${n}`, ids = Object.keys(ah.figures) as (keyof Ahead['figures'])[];
      const fys: Record<string, string> = { est: '2026-27', proj: '2027-28' };
      COUNT.cma += Object.values(ah.partners ?? {}).filter((v) => (v as number) > 0).length;
      const input = ids.map((id) => { const f = ah.figures[id] as Figures; return { fy: id, pbt: cmaPbt(f) + (ah.dues?.[id] ?? 0) + (ah.partners?.[id] ?? 0), depreciation: f.depreciation, other: f.otherIncome }; });
      bad.push(...tag(w, partnersLaw(ids.map((id) => ({ fy: fys[id] ?? id, profit: cmaPbt(ah.figures[id] as Figures) + (ah.dues?.[id] ?? 0), partners, firm: taxBy === 'firm', added: ah.partners?.[id] ?? 0 })))));
      bit += Object.values(ah.dues ?? {}).filter((v) => v).length;
      bad.push(...tag(w, duesLaw(ids.map((id) => ({ fy: fys[id] ?? id, added: ah.dues?.[id] ?? 0 })), dues)));
      const set = ah.losses ?? setOffLosses(input);
      const by = borrowerOf(taxBy);
      bad.push(...tag(w, taxLaw(ids.map((id, i) => ({ fy: id, tax: (ah.figures[id] as Figures).tax, taxable: set[i].taxable })), by)));
      bad.push(...tag(w, setOffLaw(input, set)));
      bad.push(...tag(w, balanceLaw(ids.map((id) => { const f = ah.figures[id] as Figures; return { fy: id, assets: f.netBlock + f.nonCurrent + f.stock + f.debtors + f.cash + f.otherCa, liabilities: f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl }; }))));
    }
    expect(ran).toBeGreaterThan(30);
    expect(COUNT.cma).toBeGreaterThan(0);
    expect(bit).toBeGreaterThan(0);
    expect(bad.slice(0, 10)).toEqual([]);
  });
});

describe('the laws over the projections (T1, T6, X3, T13, T14, P1)', () => {
  for (const seed of SEEDS) it(`seed ${seed}`, () => {
    const rnd = random(seed * 17), { pick, int } = tools(rnd), bad: string[] = [];
    let ran = 0, bit = 0;
    for (let n = 0; n < 40; n++) {
      const borrower = rnd() < 0.4 ? 'firm' : pick(BORROWERS.map((b) => b.id)), g = int(-20, 25);
      const scale = (f: Record<string, number>, k: number) => {
        const g = Object.fromEntries(Object.entries(f).map(([h, v]) => [h, Math.round(v * k)])) as Figures;
        // The rounding to the rupee is taken up in the cash, so the scaled books still balance.
        g.cash += g.capital + g.reserves + g.promoterLoans + g.termLoans + g.bankWc + g.creditors + g.otherCl - (g.netBlock + g.nonCurrent + g.stock + g.debtors + g.cash + g.otherCa);
        return g;
      };
      const k = 0.2 + rnd() * 20, audited = rnd() < 0.5, partners = partnersOf(rnd, P_LAST.sales * k * 0.05), dues = duesOf(random(seed * 1000 + n), P_LAST.sales * k * 0.05, ['2025-26', '2026-27', '2027-28', '2028-29', '2029-30']), more = { ...(partners ? { partners } : {}), ...(dues ? { dues } : {}) };
      const p = project(audited ? { startYear: 2026, audited: true, past: { last: scale(P_LAST, k) }, growthPct: g, borrower, ...more }
        : { startYear: 2026, audited: false, past: { before: scale(Q_BEFORE, k), last: scale(Q_LAST, k) }, growthPct: g, borrower, ...more });
      if (!('years' in p)) continue;
      ran++;
      const pr = p as Projection, w = `projection ${n}`, ahead = pr.years.filter((y) => y.kind !== 'audited' && y.kind !== 'unaudited');
      const taxable = (fy: string, pbt: number) => pr.losses?.find((s) => s.fy === fy)?.taxable ?? Math.max(0, pbt + (pr.dues?.[fy] ?? 0) + (pr.partners?.[fy] ?? 0));
      COUNT.proj += Object.values(pr.partners ?? {}).filter((v) => v > 0).length;
      bad.push(...tag(w, partnersLaw(ahead.map((y) => ({ fy: y.fy, profit: y.pbt + (pr.dues?.[y.fy] ?? 0), partners, firm: borrower === 'firm', added: pr.partners?.[y.fy] ?? 0 })))));
      bit += Object.values(pr.dues ?? {}).filter((v) => v).length;
      bad.push(...tag(w, duesLaw(ahead.map((y) => ({ fy: y.fy, added: pr.dues?.[y.fy] ?? 0 })), dues)));
      bad.push(...tag(w, taxLaw(ahead.map((y) => ({ fy: y.fy, tax: y.f.tax, taxable: taxable(y.fy, y.pbt) })), borrowerOf(borrower))));
      bad.push(...tag(w, balanceLaw(pr.years.map((y) => ({ fy: y.fy, assets: y.assets, liabilities: y.liabilities })))));
    }
    expect(ran).toBeGreaterThan(20);
    expect(COUNT.proj).toBeGreaterThan(0);
    expect(bit).toBeGreaterThan(0);
    expect(bad.slice(0, 10)).toEqual([]);
  });
});

describe('the tax function itself (T1, T10 to T12)', () => {
  const L = 100000, grid = [0, 1, 4 * L, 8 * L, 12 * L - 1, 12 * L, 12 * L + 1, 1210000, 1250000, 13 * L, 24 * L, 50 * L, 50 * L + 1, 51 * L, 100 * L, 100 * L + 1, 101 * L, 200 * L, 200 * L + 1, 205 * L, 500 * L, 500 * L + 1, 510 * L, 1000 * L, 1000 * L + 1, 1010 * L, 5000 * L];
  for (const b of BORROWERS) it(b.label, () => expect(taxFunctionLaw(b, grid)).toEqual([]));
});

// T6, T13 (LAW1): every tool that taxes a profit says the one assumption on the profit the tax sees.
describe('the taxable profit is said by every tool (T6, T13)', () => {
  it('on the report and the CMA’s years ahead', () => {
    expect(REPORT_ASSUMPTIONS.some((a) => a.id === 'taxedAsBooked')).toBe(true);
    expect(aheadRules().some((a) => a.id === 'taxedAsBooked')).toBe(true);
    expect(aheadRules({ taxBy: 'company' }).some((a) => a.id === 'taxedAsBooked')).toBe(true);
  });
});
