/**
 * Linked fields on the project report (MODE3c, ledger UX-39 as a class, D-UX-435; the DSCR's are `dscr-links.ts`, the
 * estimate's `estimate-links.ts`): which of a case's loan terms follow which answers, and when a term the borrower typed
 * no longer fits after another answer changed. Pure comparisons against the dated rules (`data/report.json` PMEGP's
 * repayment, `data/ratios.json` term); the page shows each misfit on the loan step, with the values that fit and one tap
 * that puts a fitting value in, and lists them on Your report. A misfit is a note, never enforced (UX-39.6): the report is
 * worked from the terms as they stand. Nothing here works out a figure of the report.
 *
 * The map: the month drawn and the first sale set the holiday; the scheme sets the repayment's band; the holiday and the
 * repayment together meet the longest a lender commonly allows. A holiday left blank follows the first sale by itself, so
 * nothing is flagged; a flag rises only where the borrower's own figure stays behind: a holiday typed that ends before the
 * first sale, a PMEGP repayment outside 3 to 7 years, a loan longer in all than the longest.
 */
import { PMEGP_REPAYMENT } from './repayment';
import RATIOS from './data/ratios.json';

/** A term that follows others. */
export type ReportLinkField = 'holiday' | 'years' | 'term';

/** For each answer, the terms that follow it. */
export const REPORT_LINKS: Record<'drawn' | 'sellFrom' | 'scheme' | 'holiday' | 'years', ReportLinkField[]> = {
  drawn: ['holiday'],
  sellFrom: ['holiday'],
  scheme: ['years'],
  holiday: ['term'],
  years: ['years', 'term'],
};

/** What the links read of a case, in months: the holiday (typed or as it follows the first sale), the months from the
 * drawing to the first sale, the repayment after the holiday; whether the holiday is the borrower's own, and the scheme. */
export interface ReportLinkCase {
  holidayMonths?: number;
  /** True when the holiday was typed; a holiday left blank follows the first sale and is never flagged against it. */
  holidayTyped?: boolean;
  toStartMonths?: number;
  /** Months between instalments: 1 monthly, 3 quarterly (engine/loan.ts PERIOD_MONTHS). */
  monthsEach?: number;
  repaymentMonths?: number;
  pmegp?: boolean;
  /** The month the loan is drawn (2026-07), to name the month a sooner first sale falls in. */
  drawn?: string;
}

/** A term that no longer fits the rest of the case: what, why, the values that fit and the one tap that fixes it. */
export interface ReportMisfit {
  field: ReportLinkField;
  what: string;
  why: string;
  fits: { low: number; high?: number; unit: 'months' | 'years' };
  /** The fix: a holiday of so many months, or a repayment of so many years after it; none when no repayment fits. */
  take?: { holiday: number } | { years: number };
  takeText?: string;
  /** A second cure (PROVE1): the first sale moved to the month of the first instalment, so many months after the drawing. */
  alt?: { take: { toStart: number }; takeText: string };
}

const monthsText = (n: number) => `${n} month${n === 1 ? '' : 's'}`;
const yearsText = (n: number) => `${n} year${n === 1 ? '' : 's'}`;
/** Months as years, to two places at most, as the years box shows them. */
const asYears = (m: number) => +(m / 12).toFixed(2);
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The month so many months after one written like 2026-07, in words: January 2027. */
const monthAfterWords = (ym: string, n: number) => { const k = +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1 + n; return `${MONTH_NAMES[k % 12]} ${Math.floor(k / 12)}`; };

/** The terms the borrower set that no longer fit the case, in the order the walk asks them. Empty for a case with none. */
export function reportMisfits(c: ReportLinkCase): ReportMisfit[] {
  const out: ReportMisfit[] = [];
  const h = c.holidayMonths, t = c.toStartMonths, r = c.repaymentMonths;

  // The holiday, typed, ending before the first sale: an instalment would fall in a month with no sales. The first
  // instalment falls `h + e - 1` months after the drawing (engine/loan.ts: the holiday, then a period of instalments), the
  // first sale `t` months after it. The fix leaves the holiday to follow the first sale, as a holiday left blank does.
  const e = c.monthsEach ?? 1;
  const holidayOff = !!c.holidayTyped && h !== undefined && t !== undefined && t > 0 && h + e - 1 < t;
  if (holidayOff) {
    // Never more than the loan has: a short loan can be repaid whole before the first sale (MODE3c review).
    const all = r !== undefined ? Math.ceil(r / e) : Infinity, before = Math.min(Math.ceil((t - (h + e - 1)) / e), all);
    out.push({
      field: 'holiday', what: 'Moratorium',
      why: `A moratorium of ${monthsText(h)} ends before your first sale, ${monthsText(t)} after the first disbursement: ${before === 1 ? 'an instalment falls' : before === all ? `all ${before} instalments fall` : `${before} instalments fall`} before any sales.`,
      fits: { low: Math.max(0, t - e + 1), unit: 'months' }, take: { holiday: t }, takeText: `Use ${monthsText(t)}, up to your first sale`,
      // The other cure (PROVE1): the first sale by the month the first instalment falls in, the holiday kept as typed.
      alt: { take: { toStart: h + e - 1 }, takeText: c.drawn && /^\d{4}-(0[1-9]|1[0-2])$/.test(c.drawn) ? `Or start selling in ${monthAfterWords(c.drawn, h + e - 1)}, with the first instalment` : `Or start sales ${monthsText(h + e - 1)} after the first disbursement` },
    });
  }

  // PMEGP repays over 3 to 7 years after the holiday (`report.json` schemes.pmegp.repayment).
  if (c.pmegp && r !== undefined) {
    const least = PMEGP_REPAYMENT.leastYears, most = PMEGP_REPAYMENT.mostYears;
    if (r < least * 12 || r > most * 12) {
      const to = r < least * 12 ? least : most;
      out.push({
        field: 'years', what: 'Repayment',
        why: `PMEGP repays over ${least} to ${most} years after the moratorium; ${yearsText(asYears(r))} is ${r < least * 12 ? 'shorter' : 'longer'}.`,
        fits: { low: least, high: most, unit: 'years' }, take: { years: to }, takeText: `Use ${yearsText(to)}`,
      });
    }
  }

  // The holiday and the repayment together, against the longest lenders commonly allow a small business (`ratios.json` term).
  const longest = RATIOS.term.longestMonths;
  if (h !== undefined && r !== undefined && h + r > longest) {
    // The years that fit are worked from the holiday that fits, so taking both lands within the longest (MODE3c review).
    const room = Math.floor((longest - (holidayOff ? (t as number) : h)) / 12), band = c.pmegp ? Math.min(room, PMEGP_REPAYMENT.mostYears) : room;
    const fits = c.pmegp ? band >= PMEGP_REPAYMENT.leastYears : band >= 1;
    out.push({
      field: 'term', what: 'Loan tenure',
      why: `A moratorium of ${monthsText(h)} and ${yearsText(asYears(r))} of instalments run ${monthsText(h + r)}, past the ${longest} lenders commonly allow a small business.`,
      fits: { low: c.pmegp ? PMEGP_REPAYMENT.leastYears : 1, high: Math.max(band, 0), unit: 'years' },
      ...(fits ? { take: { years: band }, takeText: `Repay over ${yearsText(band)}` } : {}),
    });
  }
  return out;
}
