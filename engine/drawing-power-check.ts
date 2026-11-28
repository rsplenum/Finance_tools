/**
 * Independent second computation of the drawing power (CLAUDE.md 15), written apart from drawing-power.ts on purpose:
 * each part as what the lender keeps of it, (100 − margin)% of the security, never the security less a margin; the
 * creditors as what is left of the stock after them, or nothing; the cap as a choice between the limit and the power; the
 * balance drawn as one signed figure, what is left (above nothing) or over (below).
 */
export interface DpCheck { fromStock: number; fromDebtors: number; power: number; draw: number; left: number; beyondCut: number }

export function dpCheck(i: { stock: number; creditors: number; debtors: number; stockMarginPct: number; debtorMarginPct: number; limit: number; drawn?: number }): DpCheck {
  const kept = (x: number, marginPct: number) => (x * (100 - marginPct)) / 100;
  const paid = i.stock > i.creditors ? i.stock - i.creditors : 0;
  const fromStock = kept(paid, i.stockMarginPct), fromDebtors = kept(i.debtors, i.debtorMarginPct);
  const power = fromStock + fromDebtors, draw = power > i.limit ? i.limit : power;
  const short = i.creditors > i.stock ? kept(i.creditors - i.stock, i.debtorMarginPct) : 0;
  return { fromStock, fromDebtors, power, draw, left: i.drawn === undefined ? 0 : draw - i.drawn, beyondCut: short > fromDebtors ? fromDebtors : short };
}
