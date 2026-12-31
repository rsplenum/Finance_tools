/** The Indian credit language standard (docs/copy/indian-credit-language-reference.md, section 5), held by a check: each
 * rule on a sentence it must stop and on the plain words it must pass; the source, the deck and the skills with no fault;
 * and every callout a tool can raise, with its figures in, saying the rule, the reader's figures and what to do. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bankHits, hygiene, sourceHygiene } from '../scripts/copy-hygiene.mjs';
import { calloutGaps, circularHits, committeeHits, namedLoanCode, namedLoanHits, unitHits } from '../scripts/copy-rules.mjs';
import { partsOf } from '../scripts/copy-deck.mjs';
import { cases } from './read/cases';

it('is the same script in the shared plugin', () => { expect(readFileSync('plugins/finished-copy/scripts/copy-rules.mjs', 'utf8')).toBe(readFileSync('scripts/copy-rules.mjs', 'utf8')); });

describe('per month and per year', () => {
  it.each(['Expected rent a month is counted at ₹40,000.', '₹66,667 a month', 'Bonus averaged at 50% a year.', 'EMI a month', '₹1,042 a year is tax', ' a month', 'The pension, a month, before tax'])('stops: %s', (s) => { expect(unitHits(s).length).toBeGreaterThan(0); });
  it.each(['₹40,000 per month', '₹10,956/mo', 'once a year', 'within a month of sanction', 'A year’s profit pays it', 'Choose a year', 'Sales in a month', 'No new order booked a month before the season', 'into such a year', 'Collected a month later'])('passes: %s', (s) => { expect(unitHits(s)).toEqual([]); });
});
describe('a loan is named by its kind', () => {
  it.each(['Loan 1: ₹10,956/mo', 'Close Loan 2 first'])('stops: %s', (s) => { expect(namedLoanHits(s)).toHaveLength(1); });
  it.each(['Personal loan 1 (₹10,956/mo)', 'Term Loan 2', 'Loan 14 lakh', 'Existing loan 1', 'Loan 90.86% of the cost'])('passes: %s', (s) => { expect(namedLoanHits(s)).toEqual([]); });
  it('stops a template that would print one', () => { expect(namedLoanCode('`Loan ${i + 1}: `')).toHaveLength(1); expect(namedLoanCode('`Existing loan ${i + 1}: `')).toEqual([]); expect(namedLoanCode('`Loan ${rs(n)}`')).toEqual([]); });
});
describe('circular English, and banks named', () => {
  it.each(['Upon obtention of the requisite margin', 'as per extant guidelines', '₹5,000 per mensem', 'The permissible quantum', 'Your DTI is 50%', 'an equity injection'])('stops: %s', (s) => { expect(circularHits(s).length).toBeGreaterThan(0); });
  it.each(['The bank keeps a 20% margin', 'Your FOIR is 50%', 'an extent of 2 acres'])('passes: %s', (s) => { expect(circularHits(s)).toEqual([]); });
  it('stops a sanctioning committee’s acronym and passes the industry’s own', () => {
    expect(committeeHits('Approved by the XLCC')).toHaveLength(1); expect(committeeHits('To the ZOCAC')).toHaveLength(1);
    expect(committeeHits('DSCR, FOIR, CGTMSE, CMA, TOL/TNW')).toEqual([]);
  });
  it('passes RBI, NBFC and the public schemes', () => { expect(bankHits('RBI, an NBFC, PMEGP, CGTMSE, MUDRA and SIDBI')).toEqual([]); });
  it('reads a source file, and leaves the words already spoken in a film', () => {
    expect(sourceHygiene([{ file: 'site/src/x.ts', text: 'const a = "Rent of ₹20,000 a month";' }])).toHaveLength(1);
    expect(sourceHygiene([{ file: 'site/src/films/x.ts', text: 'const a = "Rent of ₹20,000 a month";' }])).toEqual([]);
  });
});

describe('the rule, the reader’s figures, the action', () => {
  it('names the part that is missing', () => {
    expect(calloutGaps('Closing cash is negative.')).toHaveLength(3);
    expect(calloutGaps('The tenure is 22 years, not 30. The loan is ₹14.28 lakh smaller.').join()).toMatch(/rule.*action/);
    expect(calloutGaps('Because your loan must end by retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹14.28 lakh. Adding a younger earning co-applicant can extend the tenure.')).toEqual([]);
  });
  // Every note an officer engine can raise, its question included; the deck's own test proves each one is among the cases.
  const kinds = new Set(['cma-officer', 'dscr-officer', 'elig-officer', 'officer'].flatMap((f) => [...readFileSync(`engine/${f}.ts`, 'utf8').matchAll(/(?:add\(|out\.push\(|[?:] )\{ id: '([\w-]+)', field: /g)].map((m) => m[1])));
  const said = Object.entries(cases() as Record<string, Record<string, string[]>>).flatMap(([part, all]) => Object.values(all).map((lines) => ({ part, lines: lines.map((l) => ({ id: partsOf(l).id as string, text: l.replace(/^\[[^\]]+\] /, '') })) })));
  it('stands in every note the tools raise', () => {
    const notes = said.flatMap(({ part, lines }) => lines.filter((l) => kinds.has(l.id) && part !== 'eligibility-paper' && part !== 'projections').map((l) => ({ ...l, part })));
    expect(new Set(notes.map((n) => n.id)).size).toBeGreaterThan(25);
    expect([...new Set(notes.flatMap((n) => calloutGaps(n.text).map((g) => `${n.part}, ${n.id}: no ${g}: ${n.text}`)))]).toEqual([]);
  });
  it('stands in the eligibility shortfall read with the ways to cover it, and each way says why it works', () => {
    const short = said.filter((c) => c.lines.some((l) => l.id === 'short'));
    expect(short.length).toBeGreaterThan(3);
    for (const { lines } of short) expect(calloutGaps(lines.filter((l) => l.id === 'short' || l.id === 'bridge').map((l) => l.text).join('. ')), lines.find((l) => l.id === 'short')!.text).toEqual([]);
    expect([...new Set(said.flatMap((c) => c.lines.filter((l) => l.id === 'bridge')).filter((l) => calloutGaps(l.text).some((g) => g.startsWith('the rule'))).map((l) => l.text))]).toEqual([]);
  });
});

it('no fault in the source, the deck or the skills (`npm run hygiene` reads the built site too)', () => { expect(hygiene(undefined, { built: false }).hits).toEqual([]); }, 30000);
