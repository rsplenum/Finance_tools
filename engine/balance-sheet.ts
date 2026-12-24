/**
 * The projected balance sheet, read from a projection (row B1-6, /projections/balance-sheet-for-bank-loan/): each year
 * ahead's two sides, line by line and in the few groups a picture draws, and the cash bridge that carries the cash from
 * the year before (engine/projections.ts fills the years; this reads them, adds nothing of its own to them).
 *
 * The rule the page teaches: no balancing figure. Cash is what the year's money in and out leaves, so the bridge gives the
 * closing cash a second way, from the funds flow; the two sides are added again from their lines and held to the CMA's own
 * totals (engine/cma.ts `analyse`). Any disagreement returns no figures. Cash below nil is a funding gap, said as one,
 * never borrowed in to make it nil. Pure, no DOM.
 */
import { project, AHEAD_IDS, type AheadId, type ProjInput, type Projection } from './projections';
import type { Figures } from './cma';
import type { Blocked, Needs } from './dscr';

/** What the business owes: to its owner, its lenders and its suppliers. */
export interface Owes { capital: number; reserves: number; promoterLoans: number; termLoans: number; bankWc: number; creditors: number; otherCl: number; total: number }
/** What it holds. Cash may be below nil: a funding gap. */
export interface Owns { netBlock: number; nonCurrent: number; stock: number; debtors: number; otherCa: number; cash: number; total: number }
/** The picture's groups: each side in a few parts that add to its total (cash apart, as it may be below nil). */
export interface Groups {
  owes: { owner: number; termLoans: number; bankWc: number; suppliers: number };
  /** `held`: everything but cash, which `owns.cash` adds or, below nil, takes away. */
  owns: { fixed: number; stock: number; debtors: number; otherCa: number; held: number };
}
/** The year's cash from the year before, through its money in and out (the funds flow). Signed as it moves the cash. */
export interface Bridge {
  opening: number;
  /** Profit after tax. */
  profit: number;
  /** Depreciation, a cost that took no cash. */
  depreciation: number;
  drawings: number;
  /** Capital the owner brought in. */
  capitalIn: number;
  /** More stock, debtors and other current assets, less more creditors and other current liabilities: cash locked in trade (negative: freed). */
  trade: number;
  /** Term-loan principal repaid. */
  repaid: number;
  /** More bank borrowing (negative: less). */
  bank: number;
  /** Fixed assets bought: none in these projections, kept so the bridge is whole. */
  bought: number;
  closing: number;
}
export interface BsYear {
  id: AheadId; fy: string;
  /** The year's sales, for the table beside the sides. */
  sales: number;
  owes: Owes; owns: Owns; groups: Groups; bridge: Bridge;
  /** Assets less liabilities, from the lines: nil in every year that is returned. */
  difference: number;
  /** Money still to find at the year's end: cash below nil, as a positive figure; 0 when none. */
  gap: number;
}
export interface BalanceSheet { years: BsYear[]; projection: Projection; /** The year before the first shown: its closing sides. */ opening: { fy: string; owes: Owes; owns: Owns } }

const owesOf = (f: Figures): Owes => ({ capital: f.capital, reserves: f.reserves, promoterLoans: f.promoterLoans, termLoans: f.termLoans, bankWc: f.bankWc, creditors: f.creditors, otherCl: f.otherCl,
  total: f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl });
const ownsOf = (f: Figures): Owns => ({ netBlock: f.netBlock, nonCurrent: f.nonCurrent, stock: f.stock, debtors: f.debtors, otherCa: f.otherCa, cash: f.cash,
  total: f.netBlock + f.nonCurrent + f.stock + f.debtors + f.otherCa + f.cash });

/** A projection's years ahead read as balance sheets: the estimate is the opening, the three projected years are shown. */
export function balanceSheetOf(p: Projection): BalanceSheet | Blocked {
  const at = (id: AheadId) => p.years.find((y) => y.id === id);
  const est = at('est');
  if (!est) return { blocked: 'The current financial year is missing from the projection, so no balance sheet is shown.' };
  const years: BsYear[] = [];
  let b = est.f;
  for (const id of AHEAD_IDS.slice(1)) {
    const y = at(id);
    if (!y) return { blocked: 'A projected year is missing, so no balance sheet is shown.' };
    const f = y.f, owes = owesOf(f), owns = ownsOf(f);
    const bridge0 = {
      opening: b.cash, profit: y.netProfit, depreciation: f.depreciation, drawings: f.drawings, capitalIn: f.capital - b.capital,
      trade: (f.stock - b.stock) + (f.debtors - b.debtors) + (f.otherCa - b.otherCa) - (f.creditors - b.creditors) - (f.otherCl - b.otherCl),
      repaid: b.termLoans - f.termLoans, bank: f.bankWc - b.bankWc, bought: f.netBlock + f.depreciation - b.netBlock,
    };
    // The cash a second way: from the year before through the money in and out, never from the balance sheet.
    const closing = bridge0.opening + bridge0.profit + bridge0.depreciation - bridge0.drawings + bridge0.capitalIn - bridge0.trade - bridge0.repaid + bridge0.bank - bridge0.bought;
    const difference = owns.total - owes.total;
    if (Math.abs(closing - f.cash) > 0.5 || Math.abs(difference) > 0.5 || Math.abs(owns.total - y.assets) > 0.5 || Math.abs(owes.total - y.liabilities) > 0.5)
      return { blocked: `The two independent calculations do not agree on ${y.fy}’s balance sheet, so no figures are shown.` };
    // Promoters' loans and other non-current assets are held as last year's, so no cash moves through them; say so if not.
    if (f.promoterLoans !== b.promoterLoans || f.nonCurrent !== b.nonCurrent)
      return { blocked: `${y.fy}’s balance sheet moves a line the year’s cash flow does not account for, so no figures are shown.` };
    const held = owns.netBlock + owns.nonCurrent + owns.stock + owns.debtors + owns.otherCa;
    years.push({
      id, fy: y.fy, sales: f.sales, owes, owns, difference, gap: Math.max(0, -f.cash), bridge: { ...bridge0, closing },
      groups: {
        owes: { owner: owes.capital + owes.reserves + owes.promoterLoans, termLoans: owes.termLoans, bankWc: owes.bankWc, suppliers: owes.creditors + owes.otherCl },
        owns: { fixed: owns.netBlock + owns.nonCurrent, stock: owns.stock, debtors: owns.debtors, otherCa: owns.otherCa, held },
      },
    });
    b = f;
  }
  return { years, projection: p, opening: { fy: est.fy, owes: owesOf(est.f), owns: ownsOf(est.f) } };
}

/** The projection and its balance sheets in one call, as the guide's workbench runs them. */
export function balanceSheet(x: ProjInput): BalanceSheet | Needs | Blocked {
  const p = project(x);
  if ('needs' in p || 'blocked' in p) return p;
  return balanceSheetOf(p);
}
