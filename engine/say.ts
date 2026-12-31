/**
 * Sentences that more than one tool says, each written once (UX-116). The CMA and the DSCR both told a borrower that
 * the year's cash was too small; each had typed the sentence by hand, and the CMA's left out the amount the benchmark
 * asks for, so the reader could not see where the shortfall came from.
 *
 * A function here is given facts, never a worked result: it works out what is needed and what is short, and says both.
 * So the sentence cannot name a difference without the two amounts it is the difference of.
 */
export interface Falls {
  /** "In 2027-28", "Over all the years of the loan". */
  when: string;
  has: number; due: number; times: number;
  /** What is paid with it, after a figure: "pay ₹12 lakh of interest", "repay ₹4.7 lakh". */
  pay: (due: string) => string;
  /** What the benchmark multiplies, where "that" would be unclear: "the interest". */
  of?: string;
  /** A figure in the tool's own form, and the short rounded up where the tool prints whole rupees. */
  show: (n: number) => string; up?: (n: number) => number; level?: string;
}
export function fallsShort({ when, has, due, times, pay, of = 'the repayments due', show, up = (n) => n, level = String(times) }: Falls): string {
  const needs = times * due, what = pay(show(due));
  const rule = `The benchmark asks for cash of ${level} times ${of}${times > 1 ? ', which leaves a cushion for a bad year' : ', so that every instalment can be paid'}.`;
  return `${rule} ${has < 0 ? `${when} the business is ${show(-has)} short of cash even before it can ${what}.` : `${when} the business has ${/^₹0(\.0+)?$/.test(show(has)) ? 'no cash' : show(has)} to ${what}.`} ${times === 1 ? 'So' : `${level} times that is ${show(needs)}, so`} it is ${show(up(needs - has))} short.`;
}
