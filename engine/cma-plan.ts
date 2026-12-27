/**
 * Make it viable on the CMA (D-UX-52, MV4, D-UX-56): the lender's levels (D-UX-51), a fresh or enhanced loan's or a
 * renewal's as the borrower says, read against the estimate's and the projection's figures, each ratio in its worse year,
 * with the rupees a missed one needs (as engine/ratios.ts does for the project report); then the levers, each alone (the
 * board) and together (the plan), in D-UX-52's order:
 * - the promoters' loans kept in the business till the bank is repaid, counted as the owners' funds (money already in);
 * - capital the promoters bring by the estimate's year end, cutting the bank's working-capital borrowing (past nil, it is
 *   cash), up to the most they can bring in all (one optional figure; without it the plan assumes none);
 * - sales higher in the projection: materials and other direct costs in step, stock, debtors and creditors at the same
 *   days, tax at the projection's own rate on the profit left after any loss the estimate carries in (TAX1), the bank's
 *   borrowing taking up the difference (past nil, cash);
 * - the lender's: every term loan's remaining repayment over more months, equal instalments assumed, what remains at most
 *   the longest term (180 months): less falls due within 12 months, and what is not repaid in the projection stays as
 *   loan, the bank's borrowing less by as much;
 * - the collateral last, which moves only the security cover.
 * CONV3b (D-POL-73): each year’s interest on the bank’s borrowing and on the term loans moves with its average
 * borrowing at the year’s own rate, so more sales cost the interest on what the bank lends for them, and capital or a
 * longer repayment change it as they change what is borrowed; the profit, the tax and the borrowing are worked again till
 * they agree, and checked once more (`leverCheck`). Each change is written into the typed figures (`withCmaLevers`), every balance sheet
 * still balancing, and the whole CMA (engine/cma.ts, with its second computation) runs again at every trial. A step never
 * trades a level already met for another. Pure, no DOM.
 */
import { leastWhole } from './util';
import DATA from './data/ratios.json';
import { cma, fyLabels, type Cma, type CmaInput, type CmaYear, type Figures, type YearId } from './cma';
import { booksTaxShare, pbtOf } from './cma-ahead';
import { borrowerOf, duesAddBack, partnersAddBack, setOffLosses, taxOn, TOP_RATE } from './tax';
import { checkHead, levelFor, type Case, type Levels, type RatioCheck, type RatioId, type Shortfall } from './ratios';
import { lossesNeedsOf, type Blocked, type Needs } from './dscr';

const RATIOS = DATA.ratios;
const EPS = 1e-9;
const isCma = (r: Cma | Needs | Blocked): r is Cma => !('needs' in r) && !('blocked' in r);
/** The years ahead, a lender reads the levels against: the CMA's estimate and projection, or PROJ1's four (engine/projections.ts). */
type YearsRead = { years: CmaYear<string, string>[] };
const ahead = (r: YearsRead) => r.years.filter((y) => y.kind === 'estimate' || y.kind === 'projection');
export const levelOf = (id: RatioId, c: Case, lv?: Levels) => levelFor(id, c, lv);

export interface CmaDiagnosis { checks: RatioCheck[]; misses: RatioId[] }

/** Worked twice: `a` from the ratio's parts, `b` by another route; withheld when they differ by more than a paisa. */
const twice = (a: number, b: number | undefined, of: Shortfall) => (b === undefined || Math.abs(a - b) <= 0.01 ? { short: { amount: a, of } } : {});

/** The rupees a missed ratio needs in its worse year `y` (for the average DSCR, over both years), the rest as it is. */
function shortfall(id: RatioId, level: number, ys: CmaYear<string, string>[], y: CmaYear<string, string> | undefined) {
  if (id === 'dscrAverage') {
    const used = ys.filter((k) => k.dscr !== undefined), service = used.reduce((s, k) => s + (k.service as number), 0);
    return twice(level * service - used.reduce((s, k) => s + k.available, 0), used.reduce((s, k) => s + level * (k.service as number) - k.available, 0), 'cash');
  }
  if (!y) return {};
  switch (id) {
    case 'dscrLowest': return twice(level * (y.service as number) - y.available, y.dscr === undefined ? undefined : (level - y.dscr) * (y.service as number), 'cash');
    case 'interestCover': return twice(level * y.interest - y.pbit, y.interestCover === undefined ? undefined : (level - y.interestCover) * y.interest, 'profit');
    case 'currentRatio': return twice(level * y.currentLiabilities - y.currentAssets, y.currentRatio === undefined ? undefined : (level - y.currentRatio) * y.currentLiabilities, 'currentAssets');
    // On the tangible net worth (RATIOS fix 1), which the CMA reads as its net worth (cma.json `tnw`). Tangible net worth
    // at or below nil has no ratio: the second route reads the outside liabilities off the balance sheet's total.
    case 'tolTnw': return twice(y.outside / level - y.books.tangibleWorth, (y.assets - y.netWorth) / level - y.books.tangibleWorth, 'netWorth');
    case 'debtEquity': return twice(y.termLiabilities / level - y.books.tangibleWorth, y.debtEquity === undefined ? undefined : y.books.tangibleWorth * (y.debtEquity / level - 1), 'netWorth');
    case 'facr': return twice(level * y.f.termLoans - y.f.netBlock, y.facr === undefined ? undefined : (level - y.facr) * y.f.termLoans, 'fixedAssets');
    case 'securityCover': return twice(level * y.secured - y.security, y.securityCover === undefined ? undefined : (level - y.securityCover) * y.secured, 'security');
  }
  return {};
}

type Read = 'currentRatio' | 'tolTnw' | 'debtEquity' | 'interestCover' | 'facr' | 'securityCover';
const NA: Partial<Record<RatioId, string>> = {
  dscrAverage: 'No term loan falls due in these years', dscrLowest: 'No term loan falls due in these years',
  interestCover: 'No interest to pay in these years', facr: 'No term loan in these years', securityCover: 'Nothing borrowed to secure',
};

/** Each ratio against its level `c` (or the user's, `lv`, BEN1) in its worse year of the estimate and the projection. */
export function cmaDiagnose(r: YearsRead, x: Pick<CmaInput, 'collateral'>, c: Case, lv?: Levels): CmaDiagnosis {
  const ys = ahead(r), checks: RatioCheck[] = [];
  const push = (k: RatioCheck) => checks.push(k.meets === false ? { ...k, ...shortfall(k.id, k.level, ys, ys.find((y) => y.fy === k.fy)) } : k);
  const meets = (v: number, level: number, at: 'least' | 'most') => (at === 'least' ? v >= level - EPS : v <= level + EPS);
  for (const d of RATIOS) {
    const id = d.id as RatioId, base: RatioCheck = checkHead(id, c, lv), { at, level } = base;
    if (id === 'dscrAverage' || id === 'dscrLowest') {
      const used = ys.filter((y) => y.dscr !== undefined);
      if (!used.length) { push({ ...base, na: NA[id] }); continue; }
      if (id === 'dscrAverage') {
        const v = used.reduce((s, y) => s + y.available, 0) / used.reduce((s, y) => s + (y.service as number), 0);
        push({ ...base, worst: v, meets: meets(v, level, at) });
      } else {
        const w = used.reduce((a, y) => ((y.dscr as number) < (a.dscr as number) ? y : a));
        push({ ...base, worst: w.dscr, fy: w.fy, meets: meets(w.dscr as number, level, at) });
      }
      continue;
    }
    if (id === 'tolTnw' || id === 'debtEquity') {
      const sunk = ys.find((y) => y.books.tangibleWorth <= 0);
      if (sunk) { push({ ...base, fy: sunk.fy, meets: false, why: `tangible net worth is at or below nil in ${sunk.fy}` }); continue; }
    }
    if (id === 'securityCover' && x.collateral === undefined) {
      // No collateral typed (as the report, D-UX-93): the business's own assets may meet the level alone, read once; short of
      // it, the cover waits for the collateral's value. cmaCollateralNeeded() is its second computation (0 when it meets).
      const own = ys.filter((y) => y.securityCover !== undefined && Number.isFinite(y.securityCover));
      const w = own.length ? own.reduce((a, y) => ((y.securityCover as number) < (a.securityCover as number) ? y : a)) : undefined;
      push(w && meets(w.securityCover as number, level, at) ? { ...base, worst: w.securityCover, fy: w.fy, meets: true, own: true } : base);
      continue;
    }
    let w: CmaYear<string, string> | undefined;
    for (const y of ys) {
      const v = y[id as Read];
      if (v !== undefined && Number.isFinite(v) && (!w || (at === 'least' ? v < (w[id as Read] as number) : v > (w[id as Read] as number)))) w = y;
    }
    push(w ? { ...base, worst: w[id as Read], fy: w.fy, meets: meets(w[id as Read] as number, level, at) } : { ...base, ...(NA[id] ? { na: NA[id] } : {}) });
  }
  return { checks, misses: checks.filter((k) => k.meets === false).map((k) => k.id) };
}

/** The collateral's market value, to the rupee, whose realisable sale value brings the security cover to its level in both
 * years (0 if none is needed): in closed form, then checked by the CMA itself with it, and a rupee less missing. */
export function cmaCollateralNeeded(r: Cma, x: CmaInput, c: Case, lv?: Levels): number | undefined {
  const level = levelOf('securityCover', c, lv), pct = DATA.collateral.rsvPct, rsvNow = ((x.collateral ?? 0) * pct) / 100;
  const need = Math.max(0, ...ahead(r).filter((y) => y.secured > EPS).map((y) => level * y.secured - (y.security - rsvNow)));
  if (need <= EPS) return 0;
  const mv = Math.ceil((need * 100) / pct - 1e-6);
  const cover = (m: number) => {
    const t = cma({ ...x, collateral: m });
    return isCma(t) ? Math.min(...ahead(t).filter((y) => y.securityCover !== undefined).map((y) => y.securityCover as number)) : NaN;
  };
  for (const m of [mv, mv + 1]) if (cover(m) >= level - EPS && !(cover(m - 1) >= level - EPS)) return m;
  return undefined;
}

// ---- The levers ----

export const CMA_LEVER_IDS = ['quasi', 'capital', 'sales', 'months', 'collateral'] as const;
export type CmaLeverId = (typeof CMA_LEVER_IDS)[number];
/** Each lever as a change from the typed figures, 0 being as typed: the promoters' loans counted as the owners' funds (1);
 * rupees of capital brought in; sales higher in the projection, in tenths of a per cent; months more on every term loan's
 * remaining repayment; rupees more collateral at market value. */
export type CmaLevers = Record<CmaLeverId, number>;
export const CMA_AS_TYPED: CmaLevers = { quasi: 0, capital: 0, sales: 0, months: 0, collateral: 0 };
export const GRID = 1000;
const MAX_TENTHS = 99 * GRID;
const up = (v: number) => Math.ceil(v - 1e-6), down = (v: number) => Math.floor(v + 1e-6);

/** A gap in a balance sheet: more to fund raises the bank's working-capital borrowing; less lowers it, past nil the cash. */
export function fund(f: Figures, gap: number) {
  if (gap >= 0) { f.bankWc += gap; return; }
  const cut = Math.min(-gap, f.bankWc);
  f.bankWc -= cut;
  f.cash += -gap - cut;
}
/** The months the term loans have left at a year's end, equal instalments assumed: 12 × outstanding ÷ what falls due. */
const monthsLeft = (f: Figures) => (f.tlDue12 > 0 ? (12 * f.termLoans) / f.tlDue12 : undefined);
/** The months every term loan's repayment may still grow: what remains from the estimate's end, at most the longest. */
export function monthsRoom(x: CmaInput): number {
  const e = monthsLeft(x.figures.est as Figures), p = monthsLeft(x.figures.proj as Figures);
  if (e === undefined && p === undefined) return 0;
  return Math.max(0, Math.floor(DATA.term.longestMonths - Math.max(e ?? 0, p === undefined ? 0 : p + 12) + 1e-6));
}

/** The CMA's inputs with the levers written into the estimate's and the projection's figures, each balance sheet still
 * balancing; sales, costs, stock and debtors rounded up and creditors down to the rupee, so the figures a plan writes into
 * the page are those it was worked on, and never kinder. CONV3b (D-POL-73): each year's interest on the bank's borrowing
 * and on the term loans moves with that year's average borrowing (`interestAt`), so more sales that the bank funds cost
 * more interest, and capital that repays it, less. More interest is less profit and so more to borrow: the figures are
 * worked again with each year's new interest until the interest they need is the interest they carry (`settled`), and the
 * settled figures are checked once more by `leverCheck`. */
export function withCmaLevers(x: CmaInput, l: CmaLevers): CmaInput {
  const E = x.figures.est as Figures | undefined, P = x.figures.proj as Figures | undefined;
  if (!E || !P) return x;
  let paid: Paid = { e: { wc: E.wcInterest, tl: E.tlInterest }, p: { wc: P.wcInterest, tl: P.tlInterest } };
  let made = moved(x, l, paid, E, P);
  for (let n = 0; n < SETTLE_MOST; n++) {
    const want = interestAt(x, made.e, made.p);
    if (samePaid(want, paid)) break;
    paid = want;
    made = moved(x, l, paid, E, P);
  }
  return {
    ...x, figures: { ...x.figures, est: made.e, proj: made.p },
    ...(l.quasi ? { quasiEquity: true } : {}), ...(l.collateral ? { collateral: (x.collateral ?? 0) + l.collateral } : {}),
  };
}

/** Each plan year's interest, on the bank's borrowing (`wc`) and on the term loans (`tl`). */
export interface Paid { e: { wc: number; tl: number }; p: { wc: number; tl: number } }
export const SETTLE_MOST = 60;
export const samePaid = (a: Paid, b: Paid) => a.e.wc === b.e.wc && a.e.tl === b.e.tl && a.p.wc === b.p.wc && a.p.tl === b.p.tl;
const BALANCE = { wc: 'bankWc', tl: 'termLoans' } as const, INTEREST = { wc: 'wcInterest', tl: 'tlInterest' } as const;
type Kind = keyof typeof BALANCE;
const YEAR_IDS: YearId[] = ['a1', 'a2', 'a3', 'est', 'proj'];
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** A year's average borrowing of one kind: the year before's end and its own, halved; its own end alone when no year before
 * is typed. `end` overrides the year's own end, `start` the year before's (the plan's figures). */
function averageOf(x: CmaInput, id: YearId, k: Kind, end?: number, start?: number): number | undefined {
  const i = YEAR_IDS.indexOf(id), own = end ?? x.figures[id]?.[BALANCE[k]], before = start ?? (i > 0 ? x.figures[YEAR_IDS[i - 1]]?.[BALANCE[k]] : undefined);
  if (!num(own)) return undefined;
  return num(before) ? (before + own) / 2 : own;
}
/** A year's own rate of interest: its interest over its average borrowing, when both are above nil. */
function ownRate(x: CmaInput, id: YearId, k: Kind): number | undefined {
  const avg = averageOf(x, id, k), paid = x.figures[id]?.[INTEREST[k]];
  return avg !== undefined && avg > 0 && num(paid) && paid > 0 ? paid / avg : undefined;
}
/** The rate a plan year's interest moves at: its own; with no borrowing or no interest typed in it, the nearest year's
 * that has one (the other plan year, then the audited years, latest first); none when no year of the books gives one, and
 * that interest is then held as typed and said (`cmaInterestHeld`). */
export function planRate(x: CmaInput, id: 'est' | 'proj', k: Kind): number | undefined {
  const order: YearId[] = id === 'est' ? ['est', 'a3', 'a2', 'a1', 'proj'] : ['proj', 'est', 'a3', 'a2', 'a1'];
  for (const y of order) { const r = ownRate(x, y, k); if (r !== undefined) return r; }
  return undefined;
}
/** The interest each plan year needs on the plan's figures `e` and `p`: the typed interest, and the year's rate on what
 * its average borrowing moved by, rounded up to the rupee (never kinder). The estimate starts from the audited year's end,
 * which no lever moves; the projection from the estimate's end as the plan leaves it. */
export function interestAt(x: CmaInput, e: Figures, p: Figures): Paid {
  const E = x.figures.est as Figures, P = x.figures.proj as Figures;
  const one = (id: 'est' | 'proj', k: Kind, now: Figures, was: Figures, start?: number, startWas?: number) => {
    const typed = was[INTEREST[k]], rate = planRate(x, id, k);
    const avg = averageOf(x, id, k, now[BALANCE[k]], start), avgWas = averageOf(x, id, k, was[BALANCE[k]], startWas);
    if (rate === undefined || avg === undefined || avgWas === undefined || Math.abs(avg - avgWas) < EPS) return typed;
    return Math.max(0, up(typed + rate * (avg - avgWas)));
  };
  return {
    e: { wc: one('est', 'wc', e, E), tl: one('est', 'tl', e, E) },
    p: { wc: one('proj', 'wc', p, P, e.bankWc, E.bankWc), tl: one('proj', 'tl', p, P, e.termLoans, E.termLoans) },
  };
}
/** Which interest the plan holds as typed, since no year of the books gives its rate: said beside the plan. */
export function cmaInterestHeld(x: CmaInput): Kind[] {
  return (['wc', 'tl'] as const).filter((k) => planRate(x, 'est', k) === undefined && planRate(x, 'proj', k) === undefined);
}

/** Each plan year's tax on its new profit before tax, by the year's own rule: who runs the business known, by the one tax
 * function on top of the year's own tax (X3, LAW1); else at the year's own rate on the profit left after any loss set off
 * (TAX1), never above the law's highest (TOP_RATE), or with no profit left the latest audited year's share
 * (`booksTaxShare`), so a plan is never kinder than the law. A year whose profit and set-off are as typed keeps its tax. */
export function retax(x: CmaInput, E: Figures, P: Figures, pbtE: number, pbtP: number): [number, number] {
  const fys = fyLabels(Number.isFinite(x.startYear) ? x.startYear : 2000);
  // T13 (LAW1b): a firm's partners' pay and interest beyond the Act's limits are added back before the tax, each year by its
  // own Act; more profit raises the pay allowed, so the add-back is worked again at the new profit (`partnersAddBack`).
  // T6 (LAW1c): the unpaid dues first, as the partners' book profit is worked after them; they do not move with profit.
  const seen = (fy: string, n: number) => { const d = n + duesAddBack(fy, x.dues); return d + partnersAddBack(fy, d, x.partners, x.taxBy); };
  // TAX1 (D-POL-28): the estimate's loss carried into the projection is set off before tax, so more profit takes the same
  // loss, never a larger share of it. Its business part takes only the business profit, never other income (TAX1b). The
  // losses the latest return carries in come first (TAX1's leftover), once each has its year.
  const before = x.lossesBefore && !lossesNeedsOf(x.lossesBefore, fys.est).length ? x.lossesBefore : {};
  const sets = (pe: number, pp: number) => setOffLosses([{ fy: fys.est, pbt: seen(fys.est, pe), depreciation: E.depreciation, other: E.otherIncome },
    { fy: fys.proj, pbt: seen(fys.proj, pp), depreciation: P.depreciation, other: P.otherIncome }], before);
  const was = [pbtOf(E), pbtOf(P)], now = [pbtE, pbtP], s1 = sets(was[0], was[1]), s2 = sets(pbtE, pbtP), by = borrowerOf(x.taxBy);
  const one = (i: 0 | 1, T: number, fy: string) => {
    const set = s1[i].setOff, set2 = s2[i].setOff;
    if (Math.abs(now[i] - was[i]) < EPS && Math.abs(set - set2) < EPS) return T;
    const base = seen(fy, was[i]) - set, base2 = seen(fy, now[i]) - set2;
    // A typed tax on the whole profit, the loss not set off, reads as a rate above any the law has: the rate is then the
    // law's highest (TOP_RATE), so the plan stays never kinder than the law and the tax never runs past the profit.
    const own = (T * base2) / base;
    return by ? Math.max(0, up(T + taxOn(Math.max(0, base2), by) - taxOn(Math.max(0, base), by)))
      : base > 0 ? Math.max(0, up(set > 0 ? Math.min(own, TOP_RATE * base2) : own))
      : Math.max(T, up(booksTaxShare(x) * Math.max(0, base2)));
  };
  return [one(0, E.tax, fys.est), one(1, P.tax, fys.proj)];
}

/** The levers written into fresh copies of the estimate's and the projection's figures, each year's interest as `paid`:
 * the profit after tax each change leaves goes to the reserves (the estimate's carried into the projection's), and what the
 * balance sheet then lacks is the bank's borrowing (past nil, cash). */
function moved(x: CmaInput, l: CmaLevers, paid: Paid, E: Figures, P: Figures): { e: Figures; p: Figures } {
  const e = { ...E }, p = { ...P };
  let gapE = 0, gapP = 0;
  if (l.sales && P.sales > 0) {
    const sales = up(P.sales * (1 + l.sales / GRID)), g = sales / P.sales;
    const materials = up(P.materials * g), otherDirect = up(P.otherDirect * g);
    const cos = P.materials + P.otherDirect + P.depreciation, cos2 = materials + otherDirect + P.depreciation;
    const stock = cos > 0 ? up((P.stock * cos2) / cos) : P.stock, debtors = up(P.debtors * g), creditors = down(P.creditors * g);
    Object.assign(p, { sales, materials, otherDirect, stock, debtors, creditors });
    gapP += stock - P.stock + (debtors - P.debtors) - (creditors - P.creditors);
  }
  if (l.months) {
    const nE = monthsLeft(E), nP = monthsLeft(P);
    if (nE !== undefined) {
      const due = Math.min(E.tlDue12, up((12 * E.termLoans) / (nE + l.months))), kept = E.tlDue12 - due;
      e.tlDue12 = due;
      p.termLoans += kept;
      gapP -= kept;
    }
    if (nP !== undefined) p.tlDue12 = Math.min(p.termLoans, up((12 * p.termLoans) / (nP + l.months)));
  }
  if (l.capital) { e.capital += l.capital; p.capital += l.capital; gapE -= l.capital; gapP -= l.capital; }
  Object.assign(e, { wcInterest: paid.e.wc, tlInterest: paid.e.tl });
  Object.assign(p, { wcInterest: paid.p.wc, tlInterest: paid.p.tl });
  const [taxE, taxP] = retax(x, E, P, pbtOf(e), pbtOf(p));
  const moreE = pbtOf(e) - taxE - (pbtOf(E) - E.tax), moreP = pbtOf(p) - taxP - (pbtOf(P) - P.tax);
  Object.assign(e, { tax: taxE, reserves: E.reserves + moreE });
  Object.assign(p, { tax: taxP, reserves: P.reserves + moreE + moreP });
  fund(e, gapE - moreE);
  fund(p, gapP - moreE - moreP);
  return { e, p };
}

/** The second computation of the settled levers (CONV3b): from the figures `y` returns alone, each year's interest is the
 * typed interest less the year's rate on its typed average borrowing, plus that rate on the new average, within the rupee
 * it is rounded up by; and each year's reserves have moved by just the profit after tax it moved by, the estimate's carried
 * into the projection's. False when either fails, and the trial is then not taken. */
export function leverCheck(x: CmaInput, y: CmaInput): boolean {
  const E = x.figures.est as Figures | undefined, P = x.figures.proj as Figures | undefined;
  const e = y.figures.est as Figures | undefined, p = y.figures.proj as Figures | undefined;
  if (!E || !P || !e || !p) return E === e && P === p;
  const a3 = x.figures.a3, mid = (start: number | undefined, end: number) => (num(start) ? start / 2 + end / 2 : end);
  const years = [['est', e, E, a3?.bankWc, a3?.bankWc, a3?.termLoans, a3?.termLoans], ['proj', p, P, e.bankWc, E.bankWc, e.termLoans, E.termLoans]] as const;
  for (const [id, now, was, wcNow, wcWas, tlNow, tlWas] of years) {
    for (const k of ['wc', 'tl'] as const) {
      const rate = planRate(x, id, k), typed = was[INTEREST[k]], got = now[INTEREST[k]];
      const [sNow, sWas] = k === 'wc' ? [wcNow, wcWas] : [tlNow, tlWas];
      const want = rate === undefined ? typed : Math.max(0, rate * mid(sNow, now[BALANCE[k]]) + (typed - rate * mid(sWas, was[BALANCE[k]])));
      if (!(got >= want - 0.01 && got <= want + 1.01)) return false;
    }
  }
  const np = (f: Figures) => pbtOf(f) - f.tax;
  return Math.abs(e.reserves - E.reserves - (np(e) - np(E))) <= 0.01 && Math.abs(p.reserves - P.reserves - (np(e) - np(E)) - (np(p) - np(P))) <= 0.01;
}

/** A run of the CMA: the levels it misses and meets, or nothing when it cannot be worked. */
interface Run { x: CmaInput; r: Cma; d: CmaDiagnosis; met: Set<RatioId> }
const runOf = (x: CmaInput, c: Case, lv?: Levels, base?: CmaInput): Run | undefined => {
  const r = cma(x);
  if (!isCma(r)) return undefined;
  if (base && !leverCheck(base, x)) return undefined;
  const d = cmaDiagnose(r, x, c, lv);
  return { x, r, d, met: new Set(d.checks.filter((k) => k.meets).map((k) => k.id)) };
};
/** The levels missed apart from the security cover, which the collateral meets last; and those met. */
const open = (u: Run) => u.d.misses.filter((id) => id !== 'securityCover');
const keptOf = (u: Run) => [...u.met].filter((id) => id !== 'securityCover');
const meetsAll = (t: RatioId[]) => (u: Run | undefined) => !!u && t.every((id) => u.met.has(id));


/** Higher sales: the least on the 0.1% grid that meets the most of the levels missed, keeping every level met. Sales can
 * lower the current ratio (the bank funds the larger stock and debtors), so the reach is read at doubling steps and the
 * best step's levels are the target. Undefined when none helps. */
function salesStep(at: (k: number) => Run | undefined, missed: RatioId[], kept: RatioId[]): { k: number; u: Run } | undefined {
  const steps: number[] = [];
  for (let k = 1; k < MAX_TENTHS; k *= 2) steps.push(k);
  steps.push(MAX_TENTHS);
  let best: { k: number; prev: number; target: RatioId[] } | undefined;
  for (const [i, k] of steps.entries()) {
    const u = at(k);
    if (!u || !kept.every((id) => u.met.has(id))) continue;
    const fixed = missed.filter((id) => u.met.has(id));
    if (fixed.length && (!best || fixed.length > best.target.length - kept.length)) best = { k, prev: i ? steps[i - 1] : 0, target: [...kept, ...fixed] };
  }
  if (!best) return undefined;
  const ok = meetsAll(best.target), k = leastWhole(best.prev, best.k, (n) => ok(at(n)));
  const u = at(k);
  return u && ok(u) ? { k, u } : undefined;
}

/** A longer repayment: the fewest months more, within the room, that meet the most of the levels missed without losing a
 * level met (a longer loan leaves more outstanding, so the fixed-asset cover and debt-equity can fall). */
function monthsStep(at: (m: number) => Run | undefined, room: number, missed: RatioId[], kept: RatioId[]): { m: number; u: Run } | undefined {
  let best: { m: number; u: Run; n: number } | undefined;
  for (let m = 1; m <= room; m++) {
    const u = at(m);
    if (!u || !kept.every((id) => u.met.has(id))) continue;
    const n = missed.filter((id) => u.met.has(id)).length;
    if (n && (!best || n > best.n)) best = { m, u, n };
  }
  return best && { m: best.m, u: best.u };
}

/** The longer repayment in whole years (D-POL-24): the fewest of 12, 24, 36 … months more, within the room, that meets
 * every level the fewest months meet; the fewest beside it. None when no whole year does, or the fewest is one. */
function wholeMonths(at: (m: number) => Run | undefined, room: number, m: { m: number; u: Run }): { m: number; u: Run } | undefined {
  for (let y = Math.ceil(m.m / 12) * 12; y <= room; y += 12) {
    if (y === m.m) return undefined;
    const u = at(y);
    if (u && [...m.u.met].every((id) => u.met.has(id))) return { m: y, u };
  }
  return undefined;
}

// ---- Each lever alone: the board ----

export interface CmaOutcome { fixes: RatioId[]; still: RatioId[] }
export interface CmaViability {
  diagnosis: CmaDiagnosis; meets: boolean;
  quasi?: CmaOutcome & { loans: number }; quasiNone?: string;
  capital?: CmaOutcome & { needed: number }; capitalNone?: string;
  /** Sales in the projection: the least higher (`tenths` > 0), or, when every level meets, how far they can fall (< 0). */
  sales?: CmaOutcome & { tenths: number; fy: string; now: number; needed: number }; salesNone?: string;
  /** The months more in whole years where one meets what the fewest do; `least`, the fewest months beside it. */
  months?: CmaOutcome & { needed: number; dueNow: number; due: number; room: number; least?: { needed: number; due: number } }; monthsNone?: string;
  /** The collateral's market value that brings the security cover to its level, and the value typed, if any. */
  collateral?: { now?: number; needed: number };
}

export function cmaViable(x: CmaInput, c: Case, lv?: Levels): CmaViability | Needs | Blocked {
  const base = cma(x);
  if (!isCma(base)) return base;
  const u0 = runOf(x, c, lv) as Run, missed = u0.d.misses, kept = keptOf(u0), d = u0.d;
  const out: CmaViability = { diagnosis: d, meets: !missed.length };
  const outcome = (u: Run): CmaOutcome => ({ fixes: missed.filter((id) => u.met.has(id)), still: u.d.misses });
  const lever = (l: Partial<CmaLevers>) => runOf(withCmaLevers(x, { ...CMA_AS_TYPED, ...l }), c, lv, x);
  const none = (what: string) => `${what} alone does not meet any missed benchmark.`;
  const P = x.figures.proj as Figures, E = x.figures.est as Figures;

  const sc = d.checks.find((k) => k.id === 'securityCover');
  if (sc?.meets !== true) {
    const n = cmaCollateralNeeded(base, x, c, lv);
    if (n !== undefined) out.collateral = { ...(x.collateral !== undefined ? { now: x.collateral } : {}), needed: n };
  }

  // Sales: as typed and meeting every level, how far they can fall with every level still met (a margin of safety).
  if (!missed.length) {
    if (!(P.sales > 0)) return out;
    const ok = (k: number) => meetsAll(kept)(lever({ sales: k }));
    // Doubling down from nil till a fall misses (at most 99.9%), then halving between the last that meets and the first
    // that misses: the lowest that still meets every level.
    const floor = -(GRID - 1);
    let hi = 0, lo = -1;
    while (lo > floor && ok(lo)) { hi = lo; lo = Math.max(floor, lo * 2); }
    const k = ok(lo) ? lo : leastWhole(lo, hi, ok);
    const u = lever({ sales: k }) as Run;
    out.sales = { tenths: k, fy: (base.years.at(-1) as CmaYear).fy, now: P.sales, needed: (u.x.figures.proj as Figures).sales, ...outcome(u) };
    return out;
  }

  if (!x.quasiEquity && (E.promoterLoans > 0 || P.promoterLoans > 0)) {
    const u = lever({ quasi: 1 });
    if (u && missed.some((id) => u.met.has(id))) out.quasi = { loans: P.promoterLoans, ...outcome(u) };
    else out.quasiNone = none('Counting the promoters’ loans as the owners’ funds');
  }

  // Capital: every ratio rises with it or stays, so the least to the rupee that meets what the most could reach.
  const far = lever({ capital: 1e11 }), target = far ? [...far.met] : [];
  if (!missed.some((id) => target.includes(id))) out.capitalNone = none('Capital introduced');
  else {
    const ok = (n: number) => meetsAll(target)(lever({ capital: n }));
    let hi = 1;
    while (!ok(hi) && hi < 1e11) hi *= 2;
    const n = leastWhole(0, Math.min(hi, 1e11), ok), u = lever({ capital: n }) as Run;
    out.capital = { needed: n, ...outcome(u) };
  }

  if (!(P.sales > 0)) out.salesNone = 'No sales are typed for the projection.';
  else {
    const s = salesStep((k) => lever({ sales: k }), missed, kept);
    if (!s) out.salesNone = none('Higher sales in the projection');
    else out.sales = { tenths: s.k, fy: (base.years.at(-1) as CmaYear).fy, now: P.sales, needed: (s.u.x.figures.proj as Figures).sales, ...outcome(s.u) };
  }

  const room = monthsRoom(x), longest = DATA.term.longestMonths;
  if (monthsLeft(E) === undefined && monthsLeft(P) === undefined) out.monthsNone = 'No term loan falls due within 12 months to spread.';
  else if (room < 1) out.monthsNone = `The term loans’ remaining tenure is already ${longest} months or more.`;
  else {
    const m = monthsStep((n) => lever({ months: n }), room, missed, kept);
    if (!m) out.monthsNone = `A longer tenure within ${longest} months does not meet any missed benchmark without losing one already met.`;
    else {
      const due = (u: Run) => (u.x.figures.est as Figures).tlDue12, w = wholeMonths((n) => lever({ months: n }), room, m);
      out.months = w ? { needed: w.m, dueNow: E.tlDue12, due: due(w.u), room, ...outcome(w.u), least: { needed: m.m, due: due(m.u) } }
        : { needed: m.m, dueNow: E.tlDue12, due: due(m.u), room, ...outcome(m.u) };
    }
  }
  return out;
}

// ---- The levers together: the plan ----

/** The ratios capital moves on the balance sheet. It moves the DSCR and the interest cover too, through the interest the
 * bank’s borrowing it repays no longer costs (CONV3b), but by little: the plan takes all of it only for these. */
const CAPITAL_MOVES: RatioId[] = ['currentRatio', 'tolTnw', 'debtEquity'];

export interface CmaPlan {
  levers: CmaLevers;
  /** The levers the plan takes to their limit. */
  atLimit: CmaLeverId[];
  /** True when every ratio that can be read meets its level with the plan; `still`, those that miss. */
  works: boolean; still: RatioId[];
  cma: Cma; diagnosis: CmaDiagnosis;
  limits: { promotersMost?: number; monthsRoom: number };
  /** When the plan's months were taken to whole years (D-POL-24): the fewest months that meet the same. */
  least?: { months: number };
}
export interface CmaPlanInput {
  /** The most the promoters can bring in all, if the borrower gives it. */
  promotersMost?: number;
  /** Levers the borrower has set: kept as they are, the rest worked around them. */
  held?: Partial<CmaLevers>;
  /** The benchmarks the user changed (BEN1), over the case's defaults. */
  levels?: Levels;
}

export function makeCmaPlan(x: CmaInput, c: Case, o: CmaPlanInput = {}): CmaPlan | Needs | Blocked {
  const base = cma(x);
  if (!isCma(base)) return base;
  const held = o.held ?? {}, most = o.promotersMost, free = (id: CmaLeverId) => held[id] === undefined;
  const E = x.figures.est as Figures, P = x.figures.proj as Figures, room = monthsRoom(x);
  const l: CmaLevers = { ...CMA_AS_TYPED, ...held }, atLimit: CmaLeverId[] = [];
  let fewest: CmaPlan['least'];
  const at = (k: Partial<CmaLevers>) => runOf(withCmaLevers(x, { ...l, ...k }), c, o.levels, x);
  let cur = at({});
  if (!cur) return { blocked: 'The levers as set leave no figures.' };

  // The promoters' loans already in, counted as their funds, when debt-equity or TOL/TNW misses.
  if (free('quasi') && !x.quasiEquity && (E.promoterLoans > 0 || P.promoterLoans > 0) && open(cur).some((id) => id === 'tolTnw' || id === 'debtEquity')) {
    const u = at({ quasi: 1 });
    if (u && keptOf(cur).every((id) => u.met.has(id))) { l.quasi = 1; cur = u; }
  }
  // Capital, within the promoters' most: the least that meets what the most can reach; all of it while a ratio capital
  // moves still misses, since that leaves less for the later steps.
  if (free('capital') && most !== undefined && most >= 1 && open(cur).length) {
    const far = at({ capital: Math.floor(most) }), kept = keptOf(cur), was = open(cur);
    const t = far ? [...kept, ...was.filter((id) => far.met.has(id))] : [];
    if (far && t.length > kept.length) {
      const ok = meetsAll(t), n = leastWhole(0, Math.floor(most), (v) => ok(at({ capital: v })));
      const u = at({ capital: n }) as Run;
      const moved = open(far).some((id) => CAPITAL_MOVES.includes(id));
      l.capital = moved ? Math.floor(most) : n; cur = moved ? far : u;
      if (moved) atLimit.push('capital');
    }
  }
  if (free('sales') && P.sales > 0 && open(cur).length) {
    const s = salesStep((k) => at({ sales: k }), open(cur), keptOf(cur));
    if (s) { l.sales = s.k; cur = s.u; }
  }
  if (free('months') && room >= 1 && open(cur).length) {
    const m = monthsStep((n) => at({ months: n }), room, open(cur), keptOf(cur));
    const w = m && wholeMonths((n) => at({ months: n }), room, m), t = w ?? m;
    if (t) { l.months = t.m; cur = t.u; if (t.m === room) atLimit.push('months'); }
    if (w && m) fewest = { months: m.m };
  }
  if (free('collateral') && cur.d.checks.find((k) => k.id === 'securityCover')?.meets !== true) {
    const n = cmaCollateralNeeded(cur.r, cur.x, c, o.levels), had = x.collateral ?? 0;
    if (n !== undefined && n > had) { l.collateral = n - had; cur = at({}) as Run; }
  }
  return {
    levers: l, atLimit, works: !cur.d.misses.length, still: cur.d.misses, cma: cur.r, diagnosis: cur.d,
    limits: { ...(most !== undefined ? { promotersMost: most } : {}), monthsRoom: room }, ...(fewest ? { least: fewest } : {}),
  };
}
