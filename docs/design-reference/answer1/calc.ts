/**
 * Glue only: the Simple path's facts in, the page's own figures out. Every amount, ratio, month and break point is read
 * from the repo's engine (`engine/`) or the DSCR page's pure model (`site/src/dscr/model.ts`, `worked.ts`,
 * `site/src/worked/schedule.ts`); nothing is worked out here. A figure no function gives is left out.
 */
import { NO_LENDER, amountOf, loanInput, preview, reachItems, targetOf, withInstalments, type Line, type Preview, type State } from '../../../site/src/dscr/model';
import { NEW_BUSINESS, PLAN_WALK, blankCase, previewOf, readingOf, writeFact, writeLoans, writeRepayment, writeYears, type Case, type FactId } from '../../../site/src/dscr/worked';
import { amortization } from '../../../engine/dscr';
import { inr, lakhCrore, rs } from '../../../engine/util';

/** The site's own formatters (engine/util.ts): Indian grouping, rupees, and lakh or crore for headings. */
export const fmt = { inr, rs, lakhCrore };

export interface Facts { borrower: string; profit: number; growthPct: number; amount: number; ratePct: number; years: number; disbursed: string; /** This year's sales, rupees: only for the bank's two tests. */ sales?: number;
  /** The loan repaid in this many monthly instalments, in place of `years` × 12 (the page's "Repay in 48 months"). */ instalments?: number }
export interface SheetMonth { ym: string; month: string; instalment?: number; principal: number; interest: number; paid: number; closing: number }
export interface SheetYear { fy: string; part?: string; pbdit: number; interest: number; pbt: number; tax: number; pat: number; cash: number; principal: number; service: number; dscr: number; closing: number; months: SheetMonth[] }
export interface Sheet {
  /** `wait`: the page's fourth state, while a fact is missing or the engine refuses; `needs` then holds its words. */
  state: 'carries' | 'short' | 'cannot' | 'wait';
  asked: number; most?: number;
  limitedBy?: string;
  average?: number; averageWithout?: { value: number; fy: string }; minimum?: { dscr: number; fy: string };
  benchmark: { average: number; minimum: number };
  emi?: number; instalments?: number; totalInterest?: number;
  years: SheetYear[];
  total?: { pbdit: number; interest: number; pbt: number; tax: number; pat: number; cash: number; principal: number; service: number; dscr: number };
  shortest?: { instalments: number; minimum?: number };
  room?: {
    headroom?: { fy: string; amount: number };
    profitFall?: { fy: string; amount: number; pct?: number };
    /** The lowest year is short: the profit must rise by this much to reach the benchmark (the engine's `way: 'rise'`). */
    profitRise?: { fy: string; amount: number; pct?: number };
    rateRise?: { points: number };
    /** No rate within the engine's search reaches the benchmark: the page's own words, as "over 30.00 points". */
    rateBeyond?: string;
  };
  marks?: { first: string; half: string; last: string };
  /** "If things go worse": the bank's two tests (`stressTests`), each read against the floor of 1.00 as the page does
   * (`meets` is the page's `below` turned round: the lowest year is 1.00 or more); they never change the answer. */
  stress?: { label: string; minimum?: number; fy?: string; average?: number; meets?: boolean }[];
  /** The page's own words (`readingOf`, worked.ts): `verdict` the whole sentence (the page's `reading-text`); `hero` the
   * same answer as the page draws it (Answer in Case.tsx: who and lead on one line, the figure large, the tail under it);
   * `note` the cash line under the answer; `banker` the DSCR said in a banker's words. */
  words?: { verdict: string; note?: string; banker?: string; hero?: { who: string; lead: string; figure: string; tail?: string } };
  needs?: string[];
}

/** The state as the Simple walk writes it (`exampleLoaded` in worked.ts): the front door's assumptions, then each fact. */
export function caseOf(f: Facts): Case {
  let s: State = blankCase(f.disbursed).s;
  const typed: [FactId, string][] = [
    ['borrower', f.borrower], ['fy', NEW_BUSINESS], ['profit', String(f.profit)], ['growth', String(f.growthPct)],
    ['interest', ''], ['depreciation', ''], ['amount', String(f.amount)], ['rate', String(f.ratePct)],
  ];
  for (const [id, t] of typed) s = writeFact(s, id, t);
  s = writeLoans(s, []);
  s = writeYears(s, { years: String(f.years), holiday: '0' });
  s = writeRepayment(s, { disbursed: f.disbursed, repayment: 'emi' });
  // A tenure in months, written as the page's "Repay in N months" does (`onFewest` in Worked.tsx): `withInstalments`.
  if (f.instalments !== undefined) s = { ...s, loan: withInstalments(s.loan, String(f.instalments)) };
  // This year's sales, written as the page's own field does (`LenderPart` in Calculator.tsx): they grow as the profit does.
  if (f.sales !== undefined) s = { ...s, lender: { ...(s.lender ?? NO_LENDER), sales: [String(f.sales)] } };
  return { s, mine: [...PLAN_WALK] };
}

type LineKey = 'pbdit' | 'interest' | 'pbt' | 'tax' | 'pat' | 'cash' | 'principal' | 'service' | 'dscr';
/** The statement's lines by the page's own ids; three have none and are found by the page's own labels. */
const FIND: Record<LineKey, (l: Line) => boolean> = {
  pbdit: (l) => l.id === 'pbdit', pbt: (l) => l.id === 'pbt', tax: (l) => l.id === 'tax', cash: (l) => l.id === 'available',
  service: (l) => l.id === 'service', dscr: (l) => l.id === 'dscr',
  interest: (l) => l.label === 'Less: interest on the new term loan',
  pat: (l) => l.label === 'Profit after tax',
  principal: (l) => l.label === 'Instalments on the new term loan (principal)',
};
const KEYS = Object.keys(FIND) as LineKey[];

function table(p: Preview, needs: string[]): Pick<Sheet, 'years' | 'total'> {
  const st = p.statement;
  if (!st) return { years: [] };
  const lines = Object.fromEntries(KEYS.map((k) => [k, st.lines.find(FIND[k])])) as Record<LineKey, Line | undefined>;
  const lost = KEYS.filter((k) => !lines[k]?.n);
  if (lost.length) { needs.push(`Statement line not found: ${lost.join(', ')}`); return { years: [] }; }
  const sch = new Map((p.schedule?.years ?? []).map((y) => [y.fy, y]));
  const years = st.years.map((fy, i) => {
    const y = sch.get(fy), part = p.partYears?.[fy];
    return {
      fy, ...(part ? { part } : {}),
      ...Object.fromEntries(KEYS.map((k) => [k, lines[k]!.n![i]])),
      ...(y ? { closing: y.n.closing } : {}),
      months: (y?.months ?? []).map((m) => ({
        ym: m.ym, month: m.month, ...(m.instalment ? { instalment: m.instalment } : {}),
        principal: m.n.principal, interest: m.n.interest, paid: m.n.paid, closing: m.n.closing,
      })),
    } as SheetYear;
  });
  const whole = KEYS.every((k) => lines[k]!.total);
  return { years, ...(whole ? { total: Object.fromEntries(KEYS.map((k) => [k, lines[k]!.total!.n])) as NonNullable<Sheet['total']> } : {}) };
}

export function work(f: Facts): Sheet {
  const c = caseOf(f), { s } = c, p = previewOf(s), r = readingOf(c, p), t = targetOf(s);
  const needs = [...p.needs, ...(p.blocked ? [p.blocked] : [])];
  const out: Sheet = { state: r.state, asked: amountOf(s.loan.amount) as number, benchmark: { average: t.average as number, minimum: t.minimum as number }, years: [] };

  const h = r.hero;
  out.words = { verdict: r.text, ...(h?.cash ? { note: h.cash.text } : {}), ...(r.banker ? { banker: r.banker } : {}),
    ...(h ? { hero: { who: h.who, lead: h.lead, figure: h.figure, ...(h.tail ? { tail: h.tail } : {}) } } : {}) };

  // The most the figures carry: the one amount the page's answer shows (`readingOf`), and what sets it (`maxLoanAmount`).
  const most = r.hero?.most ?? p.one?.amount ?? p.largest?.most;
  if (most !== undefined) out.most = most;
  if (p.largest?.limit) out.limitedBy = p.largest.limit;

  // Average, the average without the last part year, and the lowest year: the engine's statement, as the verdict holds it.
  const rows = p.verdict?.rows ?? [], avg = rows.find((x) => x.id === 'average'), low = rows.find((x) => x.id === 'minimum');
  const all = p.reach?.averages.find((a) => a.id === 'all'), last = p.reach?.averages.find((a) => a.id === 'last');
  if (avg) out.average = avg.value; else if (all) out.average = all.n;
  if (avg?.without) out.averageWithout = { value: avg.without.value, fy: avg.without.fy };
  else if (last?.fy) out.averageWithout = { value: last.n, fy: last.fy };
  if (low?.fy) out.minimum = { dscr: low.value, fy: low.fy };
  else if (p.reach?.breaks) out.minimum = { dscr: p.reach.breaks.n.dscr, fy: p.reach.breaks.fy };

  // The loan: the EMI from the engine's amortization, the count and the whole interest from the page's schedule.
  const am = amortization(loanInput(s));
  if ('level' in am) out.emi = am.level;
  if (p.schedule) {
    out.instalments = p.schedule.count;
    out.totalInterest = p.schedule.n.interest;
    const m = (k: string) => p.schedule!.marks.find((x) => x.kind === k)?.month;
    const first = m('first'), half = m('half'), end = m('last');
    if (first && half && end) out.marks = { first, half, last: end };
  }

  Object.assign(out, table(p, needs));

  // The shortest repayment that works (`shortestRepayment`), and the lowest year it gives: the page's own second reading.
  const few = p.fewest?.fewest;
  if (few !== undefined) {
    // The page reads it with the whole preview (`at` in Worked.tsx); the light one stops after the same statement and verdict.
    const q = preview({ ...s, loan: withInstalments(s.loan, String(few)) }, { light: true });
    const least = q.blocked || q.needs.length ? undefined : q.verdict?.rows?.find((x) => x.id === 'minimum')?.value;
    out.shortest = { instalments: few, ...(least !== undefined ? { minimum: least } : {}) };
  }

  // Room to spare in the lowest year (`breakPoints`).
  const b = p.reach?.breaks;
  if (b) {
    const move = b.n.pbdit !== undefined ? { fy: b.fy, amount: b.n.pbdit, ...(b.n.pbditPct !== undefined ? { pct: b.n.pbditPct } : {}) } : undefined;
    out.room = {
      headroom: { fy: b.fy, amount: b.n.headroom },
      ...(move && b.pbdit?.way === 'fall' ? { profitFall: move } : {}),
      ...(move && b.pbdit?.way === 'rise' ? { profitRise: move } : {}),
      ...(b.n.rate !== undefined ? { rateRise: { points: b.n.rate } } : {}),
      ...(b.rate && 'beyond' in b.rate ? { rateBeyond: reachItems(b).find((x) => x.id === 'rate')?.value } : {}),
    };
  }
  // The bank's two tests, only when sales are given; what they still need or refuse is said in `needs`.
  if (f.sales !== undefined && p.lender) {
    const v = p.lender;
    if (v.stress.length) out.stress = v.stress.map((l) => ({ label: l.label, minimum: l.n.lowest, fy: l.lowestYear, average: l.n.average, meets: !l.below }));
    needs.push(...v.needs, ...(v.blocked ? [v.blocked] : []));
  }
  if (needs.length) out.needs = needs;
  return out;
}
