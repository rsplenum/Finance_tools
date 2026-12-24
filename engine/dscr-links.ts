/**
 * Linked fields on the DSCR (MODE2c, ledger UX-39 as a class, D-UX-435; the estimate's are `estimate-links.ts`): which of a
 * case's figures follow which answers, and when a figure the borrower set no longer fits after another answer changed.
 * Pure figures from the dated rules (`data/tax.json`, `data/ratios.json`); the page shows each misfit on the step it is
 * about, with the values that fit and one tap that puts a fitting value in. A misfit is a note, never enforced (UX-39.6):
 * the DSCR is worked from the figures as they stand. Nothing here computes the DSCR.
 *
 * The map: who borrows sets the tax; the tenure holds the holiday; the rate, the amount and the years set the EMI. An
 * assumption left as it is follows by itself (the tax by who borrows, the EMI by the schedule), so nothing is flagged; a
 * flag rises only where the borrower's own figure stays behind: a flat tax rate typed outside what that borrower pays, a
 * holiday that leaves less than a year of instalments.
 */
import { BORROWERS, COMPANY_REGULAR, borrowerOf, type Borrower } from './tax';
import RATIOS from './data/ratios.json';
import TAX from './data/tax.json';
import { round2 } from './util';

/** A field that follows others. */
export type DscrLinkField = 'tax' | 'holiday' | 'emi';

/** For each answer, the fields that follow it. */
export const DSCR_LINKS: Record<'borrower' | 'years' | 'rate' | 'amount', DscrLinkField[]> = {
  borrower: ['tax'],
  years: ['holiday', 'emi'],
  rate: ['emi'],
  amount: ['emi'],
};

/** What the links read of a case: who borrows, the flat rates typed over the tax (when the borrower's own), the loan's months. */
export interface LinkCase {
  /** Who borrows, as `data/tax.json` names them (proprietor, firm, company). */
  borrower?: string;
  /** A company's regular regime, when given (company-25, company-30). */
  regime?: string;
  /** The tax rates typed in place of the borrower's own tax, per cent (one, or one a year). */
  taxTyped?: number[];
  /** The new loan's whole tenure and the holiday inside it, in months. */
  tenureMonths?: number;
  holidayMonths?: number;
}

/** A figure that no longer fits the rest of the case: what, why, the values that fit and the one tap that fixes it. */
export interface DscrMisfit {
  field: Exclude<DscrLinkField, 'emi'>;
  what: string;
  why: string;
  fits: { low: number; high: number; unit: string };
  /** The fix: the tax by who borrows, or a holiday of so many months. */
  take: { tax: 'borrower' } | { holiday: number };
  takeText: string;
}

const EPS = 1e-9;
/** The share of a profit a borrower pays at its lowest and its highest, surcharge and cess in, per cent. */
const pctOf = (slab: number, surcharge: number, cess: number) => slab * (1 + surcharge / 100) * (1 + cess / 100);
function bandOfOne(b: Borrower): { low: number; high: number } {
  const from0 = b.surcharge.find(([from]) => from === 0)?.[1] ?? 0, top = b.surcharge.length ? b.surcharge[b.surcharge.length - 1][1] : 0;
  return { low: pctOf(b.slabs[0][1], from0, b.cess), high: pctOf(b.slabs[b.slabs.length - 1][1], top, b.cess) };
}

/**
 * The tax rates that fit a borrower (`data/tax.json`): from the first slab's rate with any surcharge charged from the
 * first rupee, to the top slab's with the top surcharge, both with the cess. A company with no regime given may be on
 * any of the three, so its band runs from the lowest to the highest of them. A proprietor may be on the old regime, outside
 * section 202, whose top is the law's highest (`tax.json` `highest`, 42.744%), so the band runs up to it.
 */
export function taxBand(borrower: string, regime?: string): { low: number; high: number; label: string } | undefined {
  const own = borrowerOf(regime && borrower === 'company' ? regime : borrower);
  if (!own) return undefined;
  if (borrower === 'company' && !regime) {
    const all = [own, ...COMPANY_REGULAR].map(bandOfOne);
    return { low: Math.min(...all.map((x) => x.low)), high: Math.max(...all.map((x) => x.high)), label: own.label };
  }
  const band = bandOfOne(own), label = BORROWERS.find((b) => b.id === borrower)?.label ?? own.label;
  if (borrower === 'proprietor') {
    const h = TAX.highest;
    return { low: band.low, high: Math.max(band.high, pctOf(h.slab, h.surcharge, h.cess)), label };
  }
  return { ...band, label };
}

const pctText = (n: number) => `${String(round2(n))}%`;
/** "Partnership firm or LLP" in a sentence: its first letter small, the rest as named. */
const inLine = (label: string) => label.charAt(0).toLowerCase() + label.slice(1);
const monthsText = (n: number) => `${n} month${n === 1 ? '' : 's'}`;

/** The figures a borrower set that no longer fit the case, in the order the walk asks them. Empty for a case with none. */
export function dscrMisfits(c: LinkCase): DscrMisfit[] {
  const out: DscrMisfit[] = [];

  // The tax: a flat rate typed that lies outside what this borrower pays.
  const band = c.borrower ? taxBand(c.borrower, c.regime) : undefined;
  if (band && c.taxTyped?.length) {
    const off = c.taxTyped.find((r) => r < band.low - EPS || r > band.high + EPS);
    if (off !== undefined) {
      const range = band.low === band.high ? pctText(band.low) : `${pctText(band.low)} to ${pctText(band.high)}`;
      out.push({
        field: 'tax', what: 'Tax rate',
        why: `${pctText(off)} is ${off < band.low ? 'below' : 'above'} what a ${inLine(band.label)} pays: ${range}, including surcharge and cess.`,
        fits: { low: round2(band.low), high: round2(band.high), unit: '%' }, take: { tax: 'borrower' }, takeText: `Tax it as a ${inLine(band.label)}`,
      });
    }
  }

  // The holiday, inside the tenure: what is left after it must be at least a year of instalments (`ratios.json` term).
  const t = c.tenureMonths, h = c.holidayMonths, least = RATIOS.term.shortestMonths;
  if (t !== undefined && h !== undefined && h > 0 && t - h < least) {
    const most = Math.max(0, t - least);
    out.push({
      field: 'holiday', what: 'Moratorium',
      why: `A moratorium of ${monthsText(h)} in ${monthsText(t)} leaves ${t - h > 0 ? monthsText(t - h) : 'no months'} to repay; a DSCR tests whole years of instalments, so up to ${monthsText(most)} fits.`,
      fits: { low: 0, high: most, unit: 'months' }, take: { holiday: most }, takeText: most ? `Use ${monthsText(most)}` : 'No moratorium',
    });
  }
  return out;
}
