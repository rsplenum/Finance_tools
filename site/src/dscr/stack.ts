/**
 * The debt read whole (DESK-DSCR): the proposed loan alone beside every term loan together, the average over the full
 * operating years beside the one that counts part years, and the profit's falls beside the rate's rises. Views only: the
 * words and the printed rupees, the engine's figures in `n` (engine/dscr-officer.ts).
 */
import OFFICER from '../../../engine/data/dscr-officer.json';
import type { DscrFigures } from '../../../engine/cast-dscr';
import { debtByYear, debtStack, fullYearsOf, runSeat } from '../../../engine/dscr-officer';
import type { Plan } from '../../../engine/dscr';
import type { DscrCase } from '../../../engine/dscr-plan';
import { inr } from '../../../engine/util';
import { lenderLine, ratioText, type LenderLine } from './model';
import { W } from './words';

/** A year of the two lots of loans: what each takes, what is owed at its end, and the year's DSCR on the proposed loan alone and on all. */
export interface DebtYearView {
  fy: string; counted: boolean; proposed: string; existing: string; service: string; owedNew: string; owedOld?: string; owed?: string; alone: string; dscr: string;
  n: { proposed: number; existing: number; service: number; owedNew: number; owedOld?: number; owed?: number; alone?: number; dscr?: number };
}
export interface DebtTableView { years: DebtYearView[]; total?: { proposed: string; existing: string; service: string; n: { proposed: number; existing: number; service: number } } }
export interface StackView {
  /** The average over the years that carry a whole year's instalments, and the part years it leaves out (none: the same average). */
  full?: { average: string; n: number; parts: string[] };
  /** The proposed loan as if no other term loan ran; only when one does. */
  alone?: LenderLine;
  debts?: DebtTableView;
  /** Every year's profit lower by the officer's falls. */
  shocks: LenderLine[];
}

const x2 = (n: number | undefined, level?: number) => (n === undefined ? '—' : ratioText(n, level).replace(/^-/, '−'));
/** `printed`: the statement's figures as chapter 1 prints them, so the same year's debt service reads the same to the rupee. */
export function stackView(c: DscrCase, plan: Plan, printed?: DscrFigures): StackView {
  const t = c.target, st = debtStack(c, plan), full = fullYearsOf(plan.statement, st.part), out: StackView = { shocks: [] };
  if (full.average !== undefined) out.full = { average: x2(full.average, t.average), n: full.average, parts: full.parts };
  const a = st.alone;
  if (a && a.average !== undefined && a.minimum) out.alone = lenderLine(W.stack.alone, { average: a.average, minimum: a.minimum, rows: a.rows });
  const d = debtByYear(c, plan, st);
  if (d) {
    // Whole rupees whose parts make the printed total: the existing loans' share is what the proposed loan's leaves.
    const cast = (p: number, all: number) => { const total = Math.round(all), one = Math.round(p); return { one, other: total - one, total }; };
    const news = (s?: { interestNew: number; principalNew: number }) => s && s.interestNew + s.principalNew, rows = printed?.statement.rows, split = printed?.split, sum = printed?.statement.total;
    out.debts = {
      years: d.rows.map((y) => {
        const s = cast(news(split?.find((x) => x.fy === y.fy)) ?? y.proposed.service, rows?.find((x) => x.fy === y.fy)?.service ?? y.total.service), o = y.total.owed === undefined ? undefined : cast(y.proposed.owed!, y.total.owed);
        return { fy: y.fy, counted: y.counted, proposed: inr(s.one), existing: inr(s.other), service: inr(s.total), owedNew: inr(Math.round(y.proposed.owed!)), ...(o ? { owedOld: inr(o.other), owed: inr(o.total) } : {}), alone: x2(y.alone, t.minimum), dscr: x2(y.dscr, t.minimum),
          n: { proposed: y.proposed.service, existing: y.existing.service, service: y.total.service, owedNew: y.proposed.owed!, ...(y.existing.owed !== undefined ? { owedOld: y.existing.owed, owed: y.total.owed! } : {}), ...(y.alone !== undefined ? { alone: y.alone } : {}), ...(y.dscr !== undefined ? { dscr: y.dscr } : {}) } };
      }),
      ...(d.total ? { total: (() => { const s = cast(news(printed?.splitTotal) ?? d.total!.proposed, sum?.service ?? d.total!.service); return { proposed: inr(s.one), existing: inr(s.other), service: inr(s.total), n: d.total! }; })() } : {}),
    };
  }
  out.shocks = OFFICER.stress.profit.flatMap((pct) => { const r = runSeat(c, {}, { profitPct: pct }); return (r && lenderLine(W.stack.shock(pct), r.statement)) ?? []; });
  return out;
}
