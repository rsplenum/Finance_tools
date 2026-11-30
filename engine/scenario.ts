/**
 * Scenarios (SUBS4; docs/rows/SUBS1.md feature 5, Rahul's "scenario modelling"): the case as typed, worked again with a
 * few of its answers changed, up to four side by side. A scenario is levers over the answers, never a copy of them: change
 * the case and every scenario moves with it. Each tool works its scenarios through its own engine, exactly as a borrower
 * retyping those answers would: the loan's amount, rate and whole tenure go in through the tool's own loan fields; the
 * DSCR's profit and the report's sales and costs move here and in engine/what-if.ts (`moved`). The tests work each lever a
 * second way, from the case retyped by hand (tests/scenario.test.ts).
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

/** The projections with every year's profit before interest, depreciation and tax `pct`% higher (lower when negative),
 * the new asset's income with it. Nothing else moves: the tax, the interest and the debt service are worked again from it. */
export function profitMoved(proj: ProjectionYear[], pct: number): ProjectionYear[] {
  if (!pct) return proj;
  const f = 1 + pct / 100;
  return proj.map((p) => ({
    ...p,
    ...(p.pbdit !== undefined ? { pbdit: p.pbdit * f } : {}),
    ...(p.assetIncome !== undefined ? { assetIncome: p.assetIncome * f } : {}),
  }));
}
