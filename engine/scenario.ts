/**
 * Scenarios (SUBS4; docs/rows/SUBS1.md feature 5, Rahul's "scenario modelling"): the case as typed, worked again with a
 * few of its answers changed, up to four side by side. A scenario is levers over the answers, never a copy of them: change
 * the case and every scenario moves with it. Each tool works its scenarios through its own engine, exactly as a borrower
 * retyping those answers would: the loan's amount, rate and whole tenure go in through the tool's own loan fields; the
 * DSCR's profit and the report's sales and costs move here and in engine/what-if.ts (`moved`), and the report's
 * working-capital limit, when the plan works it out, is worked again from the moved sales and costs, as retyping them
 * would (a typed limit stays as typed; What if keeps the limit, a stress on the plan as asked). The tests work each lever
 * a second way, from the case retyped by hand (tests/scenario.test.ts).
 */
import type { ProjectionYear } from './dscr';

/** At most four side by side (SUBS1 feature 5: "up to four side by side"): a product's shape, not a rule of money. */
export const SCENARIOS_MOST = 4;

/** A scenario's levers, each absent while it keeps the case as typed. */
export interface ScenarioLevers {
  /** The loan asked, in rupees. */
  amount?: number;
  /** The loan's rate, % a year. */
  ratePct?: number;
  /** The whole tenure in months, the holiday inside it. */
  tenureMonths?: number;
  /** The DSCR: profit before interest, depreciation and tax, the new asset's own included, % higher (or lower, negative). */
  profitPct?: number;
  /** The project report: sales and costs, % higher (or lower), as its What if moves them. */
  salesPct?: number;
  costsPct?: number;
}

/** The projections with every year's profit before interest, depreciation and tax moved by `pct`% of its size, up or
 * down (negative), the new asset's income with it. Lower is worse in every year: a loss moves by its own size too, so
 * 10% lower makes a loss of ₹1,00,000 one of ₹1,10,000, never ₹90,000 (a loss times 0.9 would read kinder). Nothing else
 * moves: the tax, the interest and the debt service are worked again from it. */
export function profitMoved(proj: ProjectionYear[], pct: number): ProjectionYear[] {
  if (!pct) return proj;
  const by = (v: number) => v + (Math.abs(v) * pct) / 100;
  return proj.map((p) => ({
    ...p,
    ...(p.pbdit !== undefined ? { pbdit: by(p.pbdit) } : {}),
    ...(p.assetIncome !== undefined ? { assetIncome: by(p.assetIncome) } : {}),
  }));
}
