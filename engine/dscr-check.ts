/**
 * Independent second computation of every DSCR figure (CLAUDE.md). Written apart from loan.ts and dscr.ts on purpose:
 * balances in closed form instead of a running balance, the financial year from Date arithmetic, cash available from
 * profit before interest, depreciation and tax, and the DSCR options as explicit formulas instead of the data file's lists.
 * dscr.ts shows no figure unless both computations agree.
 */
import TAX from './data/tax.json';
import DSCR from './data/dscr.json';
import { keptBy } from './util';
import { stepOf, type LoanTerms, type RunningTerms, type YearDebt } from './loan';
import type { Definition, PastYear, ProjectionYear, YearFigures } from './dscr';
import type { Borrower, Dues, LossesBefore, Partners } from './tax';

export interface CheckRow { fy: string; available: number; service: number; counted: boolean; dscr?: number; pbt?: number; released?: number; tax?: number; interestRunning?: number; principalRunning?: number; taxable?: number; carried?: number; lapsed?: number }
/** `total`: the years counted added up, a loop of its own (the Total column, dscr.ts). */
export interface CheckResult { rows: CheckRow[]; average?: number; minimum?: { dscr: number; fy: string }; total?: { available: number; service: number; pbt: number; tax: number }; without?: { fy: string; average: number }; withoutFirst?: { fy: string; average: number }; withoutBoth?: { fy: string; average: number } }

/** The month `k` months after 'YYYY-MM' by Date arithmetic, apart from loan.ts's count of months: its 'YYYY-MM' and its
 * financial year. Kept once made (PROVE4): a search works the check some hundreds of times over the same months. */
const NAMED = new Map<string, { month: string; fy: string }[]>();
function named(ym: string, k: number): { month: string; fy: string } {
  let list = NAMED.get(ym);
  if (!list) { if (NAMED.size > 5000) NAMED.clear(); NAMED.set(ym, list = []); }
  let n = list[k];
  if (!n) {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + k, 1));
    const start = d.getUTCMonth() < 3 ? d.getUTCFullYear() - 1 : d.getUTCFullYear();
    n = list[k] = { month: d.toISOString().slice(0, 7), fy: `${start}-${String(start + 1).slice(-2)}` };
  }
  return n;
}
const fyLabel = (ym: string, k: number): string => named(ym, k).fy;

/** Σ q^y for y from a to b, in closed form. */
const geo = (q: number, a: number, b: number) => (b < a ? 0 : Math.abs(q - 1) < 1e-15 ? b - a + 1 : (Math.pow(q, a) - Math.pow(q, b + 1)) / (1 - q));

/** A stepped loan in closed form: 12 instalments a year, each year's `s` times the year before's. The balance after j
 * instalments is the value then of the instalments still to come (the engine runs the balance forward instead): what is
 * left of this year's, then the later full years as one geometric sum, then the last year's, discounted at the rate. */
function steppedForm(t: LoanTerms, r: number) {
  const n = t.instalments, years = Math.ceil(n / 12), g = stepOf(t), s = 1 + g, v = 1 / (1 + r), last = n - 12 * (years - 1);
  const a = (count: number) => (r === 0 ? count : (1 - Math.pow(v, count)) / r);
  /** The value after j instalments of the rest, at a first instalment of 1. */
  const rest = (j: number) => {
    const y0 = Math.floor(j / 12), here = Math.min(12, n - 12 * y0) - (j - 12 * y0);
    let pv = Math.pow(s, y0) * a(here);
    if (y0 + 1 <= years - 2) pv += a(12) * Math.pow(v, -j) * geo(s * Math.pow(v, 12), y0 + 1, years - 2);
    if (y0 + 1 <= years - 1) pv += Math.pow(s, years - 1) * Math.pow(v, 12 * (years - 1) - j) * a(last);
    return pv;
  };
  const first = t.amount / rest(0);
  // The step's own limits, read here apart from loan.ts: at most the data's, the last year's instalment at most the
  // multiple of the first year's, and the first instalment at least its month's interest. Broken, the instalment is no figure.
  const ok = g >= 0 && g <= DSCR.stepped.stepPct / 100 + 1e-12 && Math.pow(s, years - 1) <= DSCR.stepped.lastToFirstMost + 1e-12 && first >= t.amount * r - 1e-9;
  return { first: ok ? first : NaN, balance: (j: number) => first * rest(j) };
}

/** The loan in closed form: the EMI (or a stepped loan's first instalment), instalments paid before month k starts, and
 * the balance after j instalments. */
function closedForm(t: LoanTerms) {
  const r = t.ratePct / 1200, p = t.frequency === 'quarterly' ? 3 : 1, n = t.instalments, m = t.moratoriumMonths;
  // The holiday's interest added (D-POL-13): the balance when it ends is the loan grown at the rate for its months, and
  // the instalments are worked on that; paid, the loan itself.
  // Drawn in stages (DSCR8c, A8): each draw a_j joins as month k_j starts (from 0) and bears interest from then; drawn whole,
  // one draw at 0. Added, each grows at the rate to the holiday's end; paid or owed to its end (`lump`), the loan itself.
  const later = (t.draws ?? []).map((d) => {
    const [a, b] = [t.disbursed, d.month].map((x) => Number(x.slice(0, 4)) * 12 + Number(x.slice(5, 7)));
    return { k: b - a, a: (t.amount * d.pct) / 100 };
  });
  const draws = [{ k: 0, a: t.amount - later.reduce((x, d) => x + d.a, 0) }, ...later];
  const added = t.holidayInterest === 'added' && m > 0, lump = t.holidayInterest === 'lump' && m > 0;
  const A = added ? draws.reduce((x, d) => x + d.a * Math.pow(1 + r, m - d.k), 0) : t.amount;
  const stepped = t.style === 'stepped' ? steppedForm({ ...t, amount: A }, r) : undefined;
  const emi = stepped ? stepped.first : t.style !== 'emi' ? 0 : r === 0 ? A / n : (A * r) / (1 - Math.pow(1 + r, -n));
  const paidBefore = (k: number) => Math.min(n, Math.max(0, Math.floor((k - m) / p)));
  const balance = (j: number): number => {
    if (j >= n) return 0;
    if (stepped) return stepped.balance(j);
    if (t.style === 'equal-principal') return (A * (n - j)) / n;
    if (r === 0) return A - emi * j;
    // The value of the instalments still to come (PROVE2): the loan grown less the instalments grown subtracts two figures
    // (1 + r)^j times the loan, 42,000 times it at 36% over 360 months, and lost the late balances' last digits.
    return (emi * -Math.expm1((j - n) * Math.log1p(r))) / r;
  };
  /** The balance bearing interest in month k, its draws in: in the holiday each draw so far, grown for its months when
   * added; after it, the balance after the instalments paid. */
  const bear = (k: number) => (k < m ? draws.filter((d) => d.k <= k).reduce((x, d) => x + d.a * (added ? Math.pow(1 + r, k - d.k) : 1), 0) : balance(paidBefore(k)));
  /** Interest owed to the holiday's end as month k starts (`lump`): r × each draw × its months so far, never compounded. */
  const owed = (k: number) => (lump && k < m ? r * draws.reduce((x, d) => x + d.a * Math.max(0, k - d.k), 0) : 0);
  /** The balance as month k starts: what bears interest and what is owed. */
  const at = (k: number) => bear(k) + owed(k);
  /** The balance as month k ends: the next month's opening, less a draw that joins as it starts. */
  const close = (k: number) => at(k + 1) - (k + 1 < m ? draws.filter((d) => d.k === k + 1).reduce((x, d) => x + d.a, 0) : 0);
  /** The interest of month k added to the balance or owed, not paid. */
  const addedIn = (k: number) => ((added || lump) && k < m ? r * bear(k) : 0);
  /** The holiday's interest paid in one sum in its last month (`lump`). */
  const lumpIn = (k: number) => (lump && k === m - 1 ? owed(k) + r * bear(k) : 0);
  return { r, n, months: m + n * p, emi, A, paidBefore, balance, at, bear, close, addedIn, lumpIn };
}

/** The holiday's interest not paid as it fell, in closed form: added, the balance at its end less the loan; owed to its
 * end (`lump`), r × each draw × its months in the holiday; and the balance the instalments are worked on. */
export function holidayCheck(t: LoanTerms): { added: number; base: number } {
  const c = closedForm(t), m = t.moratoriumMonths;
  if (t.holidayInterest === 'added' && m > 0) return { added: c.A - t.amount, base: c.A };
  return { added: t.holidayInterest === 'lump' && m > 0 ? c.lumpIn(m - 1) : 0, base: t.amount };
}

/** The level instalment in closed form: the EMI, a stepped loan's first instalment, or the balance after the holiday ÷
 * the number of instalments. */
export const levelCheck = (t: LoanTerms) => { const c = closedForm(t); return t.style === 'equal-principal' ? c.A / t.instalments : c.emi; };

export interface MonthCheck { month: string; opening: number; interest: number; principal: number; paid: number; closing: number; added: number }

/** Every month from the closed-form balances, the month named by Date arithmetic. */
export const monthsCheck = keptBy((t: LoanTerms): MonthCheck[] => {
  const { r, months, at, bear, close, addedIn, lumpIn } = closedForm(t);
  return Array.from({ length: months }, (_, k) => {
    const opening = at(k), closing = close(k), added = addedIn(k), interest = r * bear(k);
    // Paid in the month: the fall in the balance plus the month's interest, less any of it added to the balance. A
    // holiday month repays nothing, by the terms, but the lump at its end; worked as a difference, an added holiday's
    // would leave rounding behind.
    const principal = k < t.moratoriumMonths ? lumpIn(k) : opening - closing + added;
    return { month: named(t.disbursed, k).month, opening, interest, principal, paid: principal + interest - added, closing, added };
  });
});

export const scheduleCheck = keptBy((t: LoanTerms): YearDebt[] => {
  const { r, months, at, bear, close, addedIn, lumpIn } = closedForm(t);
  const out: YearDebt[] = [];
  let opening = t.amount, added = 0, lumpY = 0;
  for (let k = 0; k < months; k++) {
    const fy = fyLabel(t.disbursed, k);
    let row = out[out.length - 1];
    if (!row || row.fy !== fy) {
      // A year's principal is counted from the first month after the holiday: the holiday repays nothing, by the terms,
      // and an added holiday's balance, worked as a difference, would leave rounding behind as principal.
      opening = at(Math.max(k, t.moratoriumMonths)); added = 0; lumpY = 0;
      out.push(row = { fy, interest: 0, principal: 0, closing: at(k) });
    }
    row.interest += r * bear(k);
    added += addedIn(k);
    row.closing = close(k);
    // Principal repaid in the year: the fall in the balance after the holiday, and a lump paid at its end.
    lumpY += lumpIn(k);
    row.principal = (k >= t.moratoriumMonths ? opening - row.closing : 0) + lumpY;
    if (added > 0) row.added = added;
  }
  return out;
});

function summarise(rows: CheckRow[], def: Definition, part?: string, first?: string): CheckResult {
  const used = rows.filter((x) => x.counted);
  if (!used.length) return { rows };
  const total = { available: 0, service: 0, pbt: 0, tax: 0 };
  for (const x of used) { total.available += x.available; total.service += x.service; total.pbt += x.pbt ?? 0; total.tax += x.tax ?? 0; }
  const average = def.average === 'totals' ? total.available / total.service : used.reduce((s, x) => s + (x.dscr as number), 0) / used.length;
  let minimum = { dscr: used[0].dscr as number, fy: used[0].fy };
  for (const x of used) if ((x.dscr as number) < minimum.dscr) minimum = { dscr: x.dscr as number, fy: x.fy };
  // The averages without a part year (D-POL-25; DSCR8 A5 for the first), a second way: the whole average's sums less
  // the years left out.
  const end = used[used.length - 1], start = used[0];
  const less = (out: CheckRow[]) => (def.average === 'totals'
    ? (total.available - out.reduce((s, x) => s + x.available, 0)) / (total.service - out.reduce((s, x) => s + x.service, 0))
    // The mean of the ratios kept is summed afresh: taking a part year's ratio from the sum loses the rest to rounding when
    // that ratio is huge (a year of a rupee's service).
    : used.filter((x) => !out.includes(x)).reduce((s, x) => s + (x.dscr as number), 0) / (used.length - out.length));
  const last = part && DSCR.lastPartYear.rule === 'both' && end.fy === part && used.length > 1;
  const head = first && start.fy === first && used.length > 1;
  return {
    rows, average, minimum, total,
    ...(last ? { without: { fy: part, average: less([end]) } } : {}),
    ...(head ? { withoutFirst: { fy: first, average: less([start]) } } : {}),
    ...(last && head && used.length > 2 ? { withoutBoth: { fy: `${first} and ${part}`, average: less([start, end]) } } : {}),
  };
}

const row = (fy: string, available: number, service: number, principal: number, def: Definition): CheckRow => ({
  fy, available, service,
  counted: def.years === 'repayment' ? principal > 0 : service > 0,
  dscr: service > 0 ? available / service : undefined,
});

/** From the year's own figures (statement mode). */
export function statementCheck(years: YearFigures[], def: Definition): CheckResult {
  return summarise(years.map((y) => {
    const tl = y.interestTL ?? 0, other = y.interestOther ?? 0, principal = y.principalTL ?? 0;
    const interest = def.interest === 'none' ? 0 : def.interest === 'term-loans' ? tl : tl + other;
    const lease = def.leases === 'yes' ? y.leaseRentals ?? 0 : 0;
    const available = (y.pat ?? 0) + (y.depreciation ?? 0) + (y.nonCash ?? 0) + interest + lease;
    return row(y.fy, available, principal + interest + lease, principal, def);
  }), def);
}

/**
 * A loan already running as loan terms, a second way (DSCR row A): the instalments are the months after the holiday in
 * whole periods, counted by Date arithmetic; given its balance this month in place of the amount, the amount is that
 * balance ÷ the closed-form balance then of a loan of 1 on the same terms.
 */
export function runningCheck(loans: RunningTerms[]): LoanTerms[] {
  return loans.map((r) => {
    const p = r.frequency === 'quarterly' ? 3 : 1;
    const t: LoanTerms = {
      amount: 1, ratePct: r.ratePct, disbursed: r.start, moratoriumMonths: r.holidayMonths, instalments: Math.round((r.tenureMonths - r.holidayMonths) / p),
      frequency: r.frequency, style: r.style, ...(r.holidayInterest ? { holidayInterest: r.holidayInterest } : {}),
    };
    if (r.amount !== undefined) return { ...t, amount: r.amount };
    const k = Math.round((Date.parse(`${r.asOf}-01T00:00:00Z`) - Date.parse(`${r.start}-01T00:00:00Z`)) / (86400000 * 30.436875));
    const c = closedForm(t), unit = k <= 0 ? 1 : k >= c.months ? 0 : c.at(k);
    return { ...t, amount: (r.balance as number) / unit };
  });
}

/**
 * The interest before a new asset is first put to use, a second way (DSCR8c, A7, T4): from the closed-form balances of the
 * holiday's months, the part paid in each year and the depreciation on all of it in closed form, C·d·h in the year of use
 * (h a half when the month of use is November to March) and C·(1 − d·h)·d·(1 − d)^(j − 1) in the j-th year after.
 */
export function beforeUseCheck(loans: LoanTerms[], proj: ProjectionYear[]): { paid: (fy: string) => number; dep: (fy: string) => number; never: boolean[] } {
  const first = proj[0]?.fy ?? '', paid = new Map<string, number>(), dep = new Map<string, number>(), d = DSCR.beforeUse.depreciationPct / 100;
  const never = loans.map((t) => t.purpose === 'new-asset' && t.moratoriumMonths > 0);
  loans.forEach((t, i) => {
    if (!never[i]) return;
    const c = closedForm(t), m = t.moratoriumMonths, by = new Map<string, { interest: number; added: number }>();
    for (let k = 0; k < m; k++) {
      const fy = fyLabel(t.disbursed, k), x = by.get(fy) ?? { interest: 0, added: 0 };
      if (fy >= first) by.set(fy, { interest: x.interest + c.r * c.bear(k), added: x.added + c.addedIn(k) });
    }
    let C = 0;
    by.forEach((x, fy) => {
      const y = i === 0 ? proj.find((p) => p.fy === fy) : undefined, a = y?.addedFromCost ?? 0;
      const own = Math.max(0, x.interest - x.added - ((y?.interestFromCost ?? 0) - a));
      paid.set(fy, (paid.get(fy) ?? 0) + own);
      C += own + Math.max(0, x.added - a);
    });
    const month = ((Number(t.disbursed.slice(5, 7)) - 1 + m) % 12) + 1, h = month >= 11 || month <= 3 ? 0.5 : 1, from = fyLabel(t.disbursed, m);
    proj.filter((y) => y.fy >= from).forEach((y, j) => dep.set(y.fy, (dep.get(y.fy) ?? 0) + (j === 0 ? C * d * h : C * (1 - d * h) * d * Math.pow(1 - d, j - 1))));
  });
  return { paid: (fy) => paid.get(fy) ?? 0, dep: (fy) => dep.get(fy) ?? 0, never };
}

/**
 * From projections and loan terms (planning mode): cash available = PBDIT and the new asset's income − tax − interest not
 * added back (+ leases); existing EMIs are debt service in full, and a year paying them has instalments. Every new term
 * loan and every loan already running by its terms is a schedule of its own, all added up by year.
 */
export function planCheck(proj: ProjectionYear[], loan: LoanTerms, def: Definition, given?: LossesBefore): CheckResult {
  // Losses carried in ride on the years themselves (TAX1), so every caller (the lenders' stresses too) takes the same.
  const before: LossesBefore = given ?? proj.find((y) => y.lossesBefore)?.lossesBefore ?? {};
  const yearOf = (ts: LoanTerms[]) => {
    const by = new Map<string, { interest: number; principal: number; added: number }>();
    for (const t of ts) for (const d of scheduleCheck(t)) {
      const x = by.get(d.fy) ?? { interest: 0, principal: 0, added: 0 };
      by.set(d.fy, { interest: x.interest + d.interest, principal: x.principal + d.principal, added: x.added + (d.added ?? 0) });
    }
    return (fy: string) => by.get(fy) ?? { interest: 0, principal: 0, added: 0 };
  };
  const loans = [{ ...loan, alongside: undefined }, ...(loan.alongside?.loans ?? [])], running = runningCheck(loan.alongside?.running ?? []);
  const fresh = yearOf(loans), old = yearOf(running);
  const pbtOf = (y: ProjectionYear) => {
    const p = y as Required<ProjectionYear>, d = fresh(y.fy), o = old(y.fy);
    return p.pbdit + p.assetIncome - p.depreciation - p.nonCash - (d.interest - (y.interestFromCost ?? 0) + o.interest + p.otherLoansInterest) - p.interestOther;
  };
  // The added interest deducted as repaid, earliest first (D-POL-29), a second way: with every holiday month before the
  // first instalment, the added interest repaid by the end of a year is the principal repaid to date, at most all that was
  // added; less the part that went into the project's cost (N: added before the first year, and the own loan's
  // `addedFromCost`), repaid first and never deducted, so a year deducts the rise in min(max(P − N, 0), A − N).
  const first = proj[0]?.fy ?? '', fromCost = proj.reduce((t, y) => t + (y.addedFromCost ?? 0), 0);
  const release = new Map<string, number>(), use = beforeUseCheck(loans, proj);
  [...loans.map((t, i) => ({ t, own: i === 0, isNew: true, i })), ...running.map((t) => ({ t, own: false, isNew: false, i: -1 }))].forEach(({ t, own, isNew, i }) => {
    const rows = scheduleCheck(t), A = rows.reduce((x, d) => x + (d.added ?? 0), 0);
    // A new asset's loan: all its added interest goes to the asset's cost, never deducted as repaid.
    const N = isNew && use.never[i] ? A : isNew ? rows.reduce((x, d) => x + (d.fy < first ? d.added ?? 0 : 0), 0) + (own ? fromCost : 0) : 0;
    let P = 0, was = 0;
    for (const d of rows) {
      P += d.principal;
      const now = Math.min(Math.max(P - N, 0), A - N);
      release.set(d.fy, (release.get(d.fy) ?? 0) + now - was);
      was = now;
    }
  });
  const addedOf = (y: ProjectionYear) => fresh(y.fy).added - (y.addedFromCost ?? 0) + old(y.fy).added;
  const set = lossesCheck(proj.map((y) => {
    const booked = pbtOf(y) + addedOf(y) - (release.get(y.fy) ?? 0);
    // The tax's own depreciation where the projection gives one apart from the books' (SIM1p): the books' back, the tax's off.
    const books = (y as Required<ProjectionYear>).depreciation, tax = y.taxDepreciation === undefined ? books : y.taxDepreciation;
    // T6 (LAW1c): the dues a second way, as the change in the dues unpaid at each year's end (`duesCheck`).
    const seen = booked + duesCheck(y.fy, proj.find((x) => x.dues)?.dues);
    return { fy: y.fy, pbt: seen + partnersCheck(y.fy, seen, y.partners, y.taxBy) + use.paid(y.fy) - use.dep(y.fy) + books - tax, depreciation: tax + use.dep(y.fy),
      other: y.nonBusiness === undefined ? 0 : y.nonBusiness };
  }), before);
  return summarise(proj.map((y, i) => {
    const p = y as Required<ProjectionYear>, d = fresh(y.fy), o = old(y.fy);
    const fromCost = y.interestFromCost === undefined ? 0 : y.interestFromCost, addedFromCost = y.addedFromCost === undefined ? 0 : y.addedFromCost;
    const interestRunning = o.interest + p.otherLoansInterest, principalRunning = o.principal + p.otherLoansPrincipal;
    const tl = d.interest - fromCost + interestRunning, principal = d.principal + principalRunning;
    // The interest charged in the year but added to a loan: never paid, so never cash out nor debt service.
    const paidTl = tl - (d.added - addedFromCost) - o.added;
    const earned = p.pbdit + p.assetIncome;
    const profitBeforeTax = earned - p.depreciation - p.nonCash - tl - p.interestOther;
    const schedule = [...TAX.borrowers, ...TAX.companyRegular.rates].find((b) => b.id === y.taxBy) as Borrower | undefined;
    const { taxable, carried, lapsed } = set[i];
    // CONV4: the stated rate is a firm's, its surcharge above Rs. 1 crore by the firm's own bands (taxCheck, below).
    const tax = y.taxBy === undefined ? (y.taxAssumed ? taxCheck(taxable, firmAt(p.taxPct)) : taxable * p.taxPct / 100) : schedule ? taxCheck(taxable, schedule) : NaN;
    const lease = def.leases === 'yes' ? y.leaseRentals ?? 0 : 0;
    const available = earned - tax
      - (def.interest === 'all-borrowings' ? 0 : p.interestOther)
      - (def.interest === 'none' ? paidTl : 0)
      + lease
      // DRAW (D-POL-54): a proprietor's drawings, out of cash after tax, never a cost.
      - (y.drawings === undefined ? 0 : y.drawings);
    const interest = def.interest === 'none' ? 0 : def.interest === 'term-loans' ? paidTl : paidTl + p.interestOther;
    // The new loans' tenure (A10, D-POL-30), a second way: from their closed-form schedules, the years they repay in, or
    // under the years with any debt service, the years they repay in or are paid interest in.
    const r = row(y.fy, available, principal + interest + lease + p.existingEmis, principal + p.existingEmis, def);
    const theirs = d.principal > 0 || (def.years !== 'repayment' && d.interest - d.added - fromCost > 0);
    return {
      ...r, counted: r.counted && theirs, pbt: profitBeforeTax, released: release.get(y.fy) ?? 0, tax,
      interestRunning: interestRunning - o.added, principalRunning, taxable, carried, lapsed,
    };
  }), def, partYearCheck(loans, running, proj), firstPartCheck(loans, running, proj));
}

/**
 * The losses a second way (TAX1, D-POL-28), without a list of losses: the business losses as one line of amounts in the
 * order they arose, and a pointer to how much of it is gone (set off or lapsed, both from the oldest), so what is left is
 * the amounts that arose less the pointer; a loss lapses by moving the pointer past every amount older than the limit.
 * The unabsorbed depreciation in closed form: with C the running sum of the profit left after the business losses less
 * the depreciation unabsorbed (from minus what was brought in), the income taxed in a year is the rise in C's running
 * maximum (from nil), and what is carried is that maximum less C. The business losses take only the profit less any other
 * income in it; the depreciation takes what is left of all of it.
 */
export function lossesCheck(years: { fy: string; pbt: number; depreciation: number; other?: number }[], before: LossesBefore = {}): { taxable: number; carried: number; lapsed: number }[] {
  if (before.notCounted) return years.map((y) => ({ taxable: y.pbt > 0 ? y.pbt : 0, carried: 0, lapsed: 0 }));
  const L = TAX.losses.businessYears, at = (fy: string) => parseInt(fy, 10), first = years.length ? at(years[0].fy) : 0;
  const arose: { year: number; amount: number }[] = (before.business ?? [])
    .map((b) => ({ year: at(b.fy), amount: b.amount })).filter((b) => b.amount > 0 && b.year + L >= first).sort((a, b) => a.year - b.year);
  const upTo = (year: number) => arose.reduce((t, b) => t + (b.year <= year ? b.amount : 0), 0);
  let gone = 0, C = -Math.max(0, before.depreciation ?? 0), M = 0;
  return years.map((y) => {
    const n = at(y.fy), from = gone;
    gone = Math.max(gone, upTo(n - L - 1));
    // The business losses take only the business's part of the profit, the rest is other income (s. 72(1), s. 112(1)).
    const business = Math.min(upTo(n - 1) - gone, Math.max(0, y.pbt - (y.other && y.other > 0 ? y.other : 0)));
    gone += business;
    const lossAll = Math.max(0, -y.pbt), lossBusiness = Math.max(0, lossAll - Math.max(0, y.depreciation));
    if (lossBusiness > 0) arose.push({ year: n, amount: lossBusiness });
    gone = Math.max(gone, upTo(n - L));
    C += Math.max(0, y.pbt) - business - (lossAll - lossBusiness);
    const M0 = M;
    M = Math.max(M, C);
    // Whatever the pointer passed this year and was not set off lapsed.
    return { taxable: M - M0, carried: upTo(n) - gone + (M - C), lapsed: gone - from - business };
  });
}

/**
 * The year the loans' last instalments fall in when it is a part year, a second way (D-POL-25): each loan's last
 * instalment month by Date arithmetic, its instalments in that year in closed form (the months since April ÷ the period,
 * plus one, at most all of them); a part year when every loan paying there pays fewer than a year's and no existing EMIs
 * or other loans' principal fall in it.
 */
function partYearCheck(fresh: LoanTerms[], running: LoanTerms[], proj: ProjectionYear[]): string | undefined {
  const ends = [...fresh, ...running].map((t) => {
    const p = t.frequency === 'quarterly' ? 3 : 1, k = t.moratoriumMonths + t.instalments * p - 1;
    const [y, m] = t.disbursed.split('-').map(Number), month = new Date(Date.UTC(y, m - 1 + k, 1)).getUTCMonth() + 1;
    return { fy: fyLabel(t.disbursed, k), n: Math.min(t.instalments, Math.floor(((month + 8) % 12) / p) + 1), full: 12 / p };
  });
  // The last year of the new loans' tenure (A10): the latest of the new loans' last instalments.
  const fy = ends.slice(0, fresh.length).reduce((a, x) => (x.fy > a ? x.fy : a), ''), y = proj.find((x) => x.fy === fy);
  if (!y || (y.existingEmis ?? 0) !== 0 || (y.otherLoansPrincipal ?? 0) !== 0) return undefined;
  return ends.filter((x) => x.fy === fy).every((x) => x.n < x.full) ? fy : undefined;
}

/**
 * The first part year a second way (DSCR8 A5), in closed form: each new loan's first instalment's month and year, and how
 * many of its instalments fall from that month to March (at most all of them); a part year when every new loan paying in
 * the earliest such year pays fewer than a year's there, no loan already running repays principal then, and no existing
 * EMIs or other loans' principal fall in it.
 */
function firstPartCheck(loans: LoanTerms[], running: LoanTerms[], proj: ProjectionYear[]): string | undefined {
  const starts = loans.map((t) => {
    const p = t.frequency === 'quarterly' ? 3 : 1, k = t.moratoriumMonths + p - 1;
    const [y, m] = t.disbursed.split('-').map(Number), month = new Date(Date.UTC(y, m - 1 + k, 1)).getUTCMonth() + 1;
    const toMarch = ((15 - month) % 12) + 1;
    return { fy: fyLabel(t.disbursed, k), n: Math.min(t.instalments, Math.floor((toMarch - 1) / p) + 1), full: 12 / p };
  });
  const fy = starts.reduce((a, x) => (!a || x.fy < a ? x.fy : a), ''), y = proj.find((x) => x.fy === fy);
  if (!y || (y.existingEmis ?? 0) !== 0 || (y.otherLoansPrincipal ?? 0) !== 0) return undefined;
  if (running.some((t) => scheduleCheck(t).some((d) => d.fy === fy && d.principal > 0))) return undefined;
  return starts.filter((x) => x.fy === fy).every((x) => x.n < x.full) ? fy : undefined;
}

/**
 * The tax a second way: the slab rates as the sum of each slab's share of the income; the rebate, then the marginal
 * relief on the surcharge, taken off as amounts; the surcharge rate as that of the last threshold passed.
 */
/**
 * T6 (LAW1c), a second way from the engine's `duesAddBack`: the dues still unpaid at a year's end (the sum, from the year
 * they are for until the year they are paid), and the year's add-back as that balance less the year before's. Nil until the
 * sum, both years and their order are given.
 */
export function duesCheck(fy: string, d: Dues | undefined): number {
  if (!d || !(d.amount > 0 && d.amount < Infinity) || !d.owed || !d.paid) return 0;
  const later = d.paid === 'later';
  if (!later && !(d.owed < d.paid)) return 0;
  const unpaidAt = (y: string) => (y >= d.owed! && (later || y < d.paid!) ? d.amount : 0);
  const prev = `${Number(fy.slice(0, 4)) - 1}-${String(Number(fy.slice(0, 4)) % 100).padStart(2, '0')}`;
  return unpaidAt(fy) - unpaidAt(prev);
}
/**
 * A firm's partners added back for the tax (T13, LAW1b), a second way from engine/data/tax.json: the capital the interest
 * is paid on (the interest over its rate), the interest that capital allows at the Act's rate, the rest above; and the pay
 * allowed as the higher of the floor and the lesser of the first share on the whole book profit and the first part's share
 * plus the rest's share above it (the same line, as the shares fall), never by the engine's own route.
 */
export function partnersCheck(fy: string, profit: number, p: Partners | undefined, by?: string): number {
  // A figure not understood is left out here as there; the needs ask it again.
  const ok = (x?: number) => (x !== undefined && x === x && x > -Infinity && x < Infinity && x > 0 ? x : 0);
  if (by !== 'firm' || !p || !(ok(p.pay) > 0 || ok(p.interest) > 0)) return 0;
  const rule = TAX.partners.acts.find((a) => a.from <= fy && fy <= (a.to ?? '9999'));
  if (!rule) return 0;
  const interest = ok(p.interest), pay = ok(p.pay), rate = ok(p.ratePct);
  const capital = rate > 0 ? (interest * 100) / rate : 0;
  const above = rate > rule.interestPct ? interest - (capital * rule.interestPct) / 100 : 0;
  const bp = profit + pay + above, q = rule.pay;
  const allowed = Math.max(q.floor, Math.min((bp * q.firstPct) / 100, (q.first * q.firstPct) / 100 + ((bp - q.first) * q.restPct) / 100));
  return above + (pay > allowed ? pay - allowed : 0);
}

/** CONV4, again from tax.json: the firm's bands with its rate before cess taken as the stated rate ÷ (1 + cess). */
function firmAt(pct: number): Borrower {
  const f = TAX.borrowers.find((x) => x.id === 'firm') as unknown as Borrower;
  return { ...f, slabs: [[0, (pct * 100) / (100 + f.cess)]] };
}
export function taxCheck(income: number, b: Borrower): number {
  if (income <= 0) return 0;
  const slab = (x: number) => b.slabs.reduce((t, [from, pct], k) => {
    const to = k + 1 < b.slabs.length ? b.slabs[k + 1][0] : Infinity;
    return t + (Math.max(0, Math.min(x, to) - from) * pct) / 100;
  }, 0);
  const rebate = (x: number, t: number) => (!b.rebate ? 0
    : x <= b.rebate.incomeUpTo ? Math.min(t, b.rebate.max) : Math.max(0, t - (x - b.rebate.incomeUpTo)));
  const incomeTax = (x: number) => slab(x) - rebate(x, slab(x));
  const rateAt = (x: number) => b.surcharge.filter(([from]) => x > from).reduce((_, [, pct]) => pct, 0);
  let due = incomeTax(income) * (1 + rateAt(income) / 100);
  const passed = b.surcharge.filter(([from]) => income > from).pop();
  if (passed) {
    const [from] = passed, limit = incomeTax(from) * (1 + rateAt(from) / 100) + (income - from);
    due -= Math.max(0, due - limit);
  }
  return due * (1 + b.cess / 100);
}

/** Month number of 'YYYY-MM' counted from year 0, by Date arithmetic. */
const monthNo = (ym: string) => {
  const d = new Date(`${ym}-01T00:00:00Z`);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
};
/** Months of financial year `fy` from its April to 'YYYY-MM', both counted, within 0 to 12. */
const monthsTo = (fy: string, ym: string) => Math.min(12, Math.max(0, monthNo(ym) - monthNo(`${fy.slice(0, 4)}-04`) + 1));

/** Existing EMIs by year in closed form: each EMI × the months of the year up to its last EMI (all 12 when it runs on). */
export function emisCheck(loans: { emi: number; last?: string }[], years: string[]): number[] {
  return years.map((fy) => loans.reduce((t, l) => t + l.emi * (l.last === undefined ? 12 : monthsTo(fy, l.last)), 0));
}

/** A yearly figure from the month it starts, in closed form: × the months of each year from that month on, ÷ 12. */
export function fromMonthCheck(yearly: number, start: string, years: string[]): number[] {
  return years.map((fy) => (yearly * (12 - monthsTo(fy, monthOfBefore(start)))) / 12);
}
/** The month before 'YYYY-MM', by Date arithmetic. */
const monthOfBefore = (ym: string) => {
  const d = new Date(`${ym}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 7);
};

/** A yearly series in closed form: first × (1 ± rate)^k, the rate read the other way round from project.ts. */
export function seriesCheck(kind: 'same' | 'grow' | 'fall', first: number, pct: number, count: number): number[] {
  const factor = kind === 'same' ? 1 : kind === 'grow' ? (100 + pct) / 100 : (100 - pct) / 100;
  return Array.from({ length: count }, (_, k) => first * factor ** k);
}

/**
 * Past years from the books (DSCR row B), a second way: cash available from profit before interest, depreciation and tax
 * (profit before tax with depreciation, other non-cash charges and the whole finance cost put back), less the tax and the
 * interest the method does not add back. The term-loan part of an unsplit finance cost is the whole of it, read here from
 * the rule's own words, not from dscr.ts.
 */
export function pastCheck(past: PastYear[], def: Definition): CheckResult {
  return summarise(past.map((p) => {
    // The finance cost and its term loans' part, read the other way round from engine/dscr.ts `pastInterest`: the working
    // capital's part first (given, or the rest of the finance cost, or none when the split is not given).
    const wc = typeof p.interestOther === 'number' ? p.interestOther : typeof p.interestTL === 'number' ? (p.financeCost as number) - p.interestTL : 0;
    const finance = typeof p.financeCost === 'number' ? p.financeCost : (p.interestTL as number) + wc;
    const nonCash = p.nonCash ?? 0, lease = def.leases === 'yes' ? (p.leaseRentals as number) : 0;
    const pbdit = (p.pbt as number) + (p.depreciation as number) + nonCash + finance;
    const termPart = finance - wc;
    const notAdded = def.interest === 'all-borrowings' ? 0 : def.interest === 'term-loans' ? finance - termPart : finance;
    const added = finance - notAdded, principal = p.principalTL as number;
    const r = row(p.fy, pbdit - (p.tax as number) - notAdded + lease, principal + added + lease, principal, def);
    return { ...r, pbt: p.pbt, tax: p.tax };
  }), def);
}
