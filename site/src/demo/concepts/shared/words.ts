/** The engine's answer said in sentences, shared by the three concepts' screens and the report, so screen and paper
 * say the same thing. Each sentence only places figures the engine gave (engine.ts FIGURES); none is worked out here. */
import { benchText, periodText, ratioText, rs } from './format';
import { TARGET, type Facts, type Result } from './engine';

/** The loan in one line: "₹25,00,000 at 11% over 5 years". */
export const loanLine = (f: Facts, months?: number) =>
  `${rs(f.amount)} at ${f.rate}% over ${periodText(months ?? Math.round((f.years ?? 0) * 12))}`;

/** The headline: whether the business can repay, in a few words. */
export function headline(r: Result): string {
  if (r.dryYear) return `No cash left for the loan in FY ${r.dryYear}`;
  if (r.meetsLowest && r.meetsAverage) return 'The business can repay this loan';
  return 'The business falls short on this loan';
}

/** The findings as short paragraphs: the weakest year, the average, and what would fit. */
export function findings(r: Result, f: Facts): string[] {
  const out: string[] = [];
  const lo = TARGET.minimum as number, av = TARGET.average as number;
  if (r.dryYear) out.push(`In FY ${r.dryYear} the business has no cash left after tax and take-home to pay any loan.`);
  if (r.lowest) {
    const covers = `In its weakest year, FY ${r.lowest.fy}, it has ${rs(r.lowest.available)} of cash for ${rs(r.lowest.service)} of loan payments, so it covers them ${ratioText(r.lowest.dscr, lo)} times.`;
    out.push(r.meetsLowest ? `${covers} Lenders look for ${benchText(lo)}, and it clears that.` : `${covers} Lenders look for ${benchText(lo)}, so it falls ${rs(r.shortLowest)} short that year.`);
  }
  if (r.average !== undefined) {
    out.push(r.meetsAverage
      ? `Across the loan's years it covers them ${ratioText(r.average, av)} times on average, above the ${benchText(av)} lenders look for.`
      : `Across the loan's years it covers them ${ratioText(r.average, av)} times on average against the ${benchText(av)} lenders look for: ${rs(r.shortAverage)} short in all.`);
  }
  if (!(r.meetsLowest && r.meetsAverage)) {
    const fit: string[] = [];
    if (r.fitAmount !== undefined) fit.push(`borrow up to ${rs(r.fitAmount)} over ${periodText(r.loan.instalments)}`);
    if (r.fitMonths !== undefined) fit.push(`repay ${rs(f.amount)} over ${periodText(r.fitMonths)}`);
    if (fit.length) out.push(`On the same rate it could ${fit.join(', or ')}.`);
  }
  return out;
}

/** The EMI line: "EMI ₹54,356 a month, December 2026 to November 2031". */
export const emiLine = (r: Result, month: (ym: string) => string) => `EMI ${rs(r.emi)} a month, ${month(r.first)} to ${month(r.last)}`;
