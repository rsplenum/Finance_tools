/**
 * Words a borrower understands (Rahul, 30-12-2026, UX-114: "The language used in review is still very much AI slop …
 * Fix the root cause not just this instance"). Three checks:
 * 1. each phrase Rahul corrected is caught, and the plain sentence in its place passes;
 * 2. no string of the source holds one, in whatever case it would show (`plainViolations`, also in `npm run slop`);
 * 3. the eligibility's finished sentences, with their figures in, hold none and end as sentences. A phrase put together from
 *    two pieces of code ("size the " + "EMI") shows only there. `npm run notes` prints them to be read.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain ES module with no types
import { plainHits } from '../scripts/plain-words.mjs';
// @ts-expect-error a plain ES module with no types
import { SOURCE, plainViolations } from '../scripts/slop.mjs';
import { NOTE_CASES, finished } from './read/notes';

/** The words Rahul read on 30-12-2026 or before, and the words that took their place. */
const PAIRS: [string, string][] = [
  ['Lenders take the running EMIs off the limit before they size the new one.', 'Banks deduct your running EMIs before they decide the new EMI.'],
  ['Banks size the EMI on the lowest income.', 'Banks set the EMI on the lowest income.'],
  ['The loan is sized on net pay.', 'The loan is decided on net pay.'],
  ['A younger co-applicant can carry the EMIs after that.', 'A younger co-applicant can service the EMIs after that.'],
  ['The income carries ₹48 lakh.', 'The income supports ₹48 lakh.'],
  ['One of the incomes stops before the loan ends.', 'Banks count your salary only up to retirement at age 60.'],
  ['The running EMIs come off first.', 'The running EMIs are deducted first.'],
  ['This leaves no room for a new EMI.', 'Nothing is left for a new EMI.'],
  ['Closing it frees its EMI.', 'After you close it, its EMI is no longer deducted.'],
  ['Rent of ₹40,000 a month', 'Rent of ₹40,000 per month'],
  ['Closing it adds nothing.', 'Closing it does not increase your loan.'],
  ['The EMI burden is high.', 'All your EMIs together are high.'],
  ['A bank who reads the second method strictly', 'A bank that reads the second method strictly'],
  ['A letter from each of the banks of the promoters’ loans', 'A letter from the lenders of the promoters’ loans'],
  ['Each row kept per year', 'Each row kept for one year'],
  ['30 per month a person', '30 per person per month'],
  ['The EMIs join the instalments due', 'The EMIs are added to the instalments due'],
  ['Your take-home comes out of the income after that.', 'Your minimum take-home pay is then deducted from your total income.'],
  ['The existing EMI comes out of the same share.', 'The existing EMI is counted within the same limit.'],
  ['A bank gives the rest to EMIs.', 'A bank allows the rest for EMIs.'],
  ['A bank may work the limit by the second method.', 'A bank may work out the limit by the second method.'],
];

describe('the phrases Rahul corrected', () => {
  it.each(PAIRS)('%s', (bad, plain) => { expect(plainHits(bad).length).toBeGreaterThan(0); expect(plainHits(plain)).toEqual([]); });
  it('plain uses of the same words pass', () => {
    for (const s of ['the size of the loan', 'a room for guests', 'Cash credit limit of ₹20 lakh', 'carry it to the project report', 'Take 5% off the menu price for the discount', 'once a year', 'a year before the loan ends', 'an oversized loan document']) expect(plainHits(s), s).toEqual([]);
  });
  it('no string of the source holds one', () => {
    const files = spawnSync('git', ['ls-files'], { encoding: 'utf8' }).stdout.split('\n').filter((f) => SOURCE.test(f)).map((file) => ({ file, text: readFileSync(file, 'utf8') }));
    expect(files.length).toBeGreaterThan(300);
    expect(plainViolations(files)).toEqual([]);
    expect(plainViolations([{ file: 'engine/x.ts', text: 'export const a = (n) => `Lenders set ${n} for you`;' }])).toHaveLength(1);
  }, 60_000);
});

describe('the eligibility’s finished sentences, their figures in', () => {
  const said = finished();
  it('every case says something', () => { expect(Object.keys(said)).toEqual(Object.keys(NOTE_CASES)); expect(Object.values(said).flat().length).toBeGreaterThan(100); });
  it('none holds a corrected phrase, a blank or a broken figure', () => {
    for (const [name, lines] of Object.entries(said)) for (const l of lines) {
      expect(plainHits(l), `${name}: ${l}`).toEqual([]);
      expect(l, name).not.toMatch(/undefined|NaN|\bnull\b|\[object|  | ,|\.\.|₹ |₹0\.?0*(?= lakh)/);
    }
  });
});
