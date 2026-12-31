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
  it.each(['Upon obtention of the requisite margin', 'as per extant guidelines', '₹5,000 per mensem', 'The permissible quantum', 'Your DTI is 50%', 'an equity injection', '₹40,000 p.m.', 'EMI p.m.', 'a cash outlay of ₹5 lakh', 'Your income ratio is 50%', 'a graduated payment plan', 'the title check'])('stops: %s', (s) => { expect(circularHits(s).length).toBeGreaterThan(0); });
  it.each(['The bank keeps a 20% margin', 'Your FOIR is 50%', 'an extent of 2 acres', 'FOIR (fixed obligations to income ratio)', 'Extra payment every year', 'open until 5 p.m. today'])('passes: %s', (s) => { expect(circularHits(s)).toEqual([]); });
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
    expect(calloutGaps('Closing cash is negative.')).toHaveLength(4);
    expect(calloutGaps('The tenure is 22 years, not 30. The loan is ₹5.13 lakh smaller.').join()).toMatch(/rule.*reason.*action/);
    expect(calloutGaps('You must pay 40% yourself (the bank’s margin), so your loan is ₹36 lakh. Will you borrow less?')).toEqual(['the reason for the rule']);
    expect(calloutGaps('You must pay 40% yourself (the bank’s margin), so that the property still covers the loan if prices fall. Your loan is then ₹36 lakh. Will you borrow less?')).toEqual([]);
    expect(calloutGaps('Because your loan must end by retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹5.13 lakh. Adding a younger earning co-applicant can extend the tenure.')).toEqual([]);
  });
  // Every note the officers raise is held to its parts beside the deck, which already works the bent cases (tests/copy-deck.test.ts).
  const said = Object.entries(cases() as Record<string, Record<string, string[]>>).flatMap(([part, all]) => Object.values(all).map((lines) => ({ part, lines: lines.map((l) => ({ id: partsOf(l).id as string, text: l.replace(/^\[[^\]]+\] /, '') })) })));
  it('stands in the eligibility shortfall read with the ways to cover it, and each way says why it works', () => {
    const short = said.filter((c) => c.lines.some((l) => l.id === 'short'));
    expect(short.length).toBeGreaterThan(3);
    // Its reason is the limit that binds, which it names as a fact ("your income limits the loan, not the property"), so that is asked for in place of a "because".
    for (const { lines } of short) {
      const read = lines.find((l) => l.id === 'short')!.text;
      expect(calloutGaps(lines.filter((l) => l.id === 'short' || l.id === 'bridge').map((l) => l.text).join('. ')).filter((g) => !g.startsWith('the reason')), read).toEqual([]);
      expect(read).toMatch(/your income limits the loan, not the property|the bank lends no more than this against the property|your savings are/i);
    }
    expect([...new Set(said.flatMap((c) => c.lines.filter((l) => l.id === 'bridge')).filter((l) => !/\b(?:so|because)\b|, but /.test(l.text)).map((l) => l.text))]).toEqual([]);
  });
});

/** The pairs are what every later sentence is written from, so a wrong one teaches a wrong size. The first wording cut a loan
 * by 23% for 8 years less; at any home-loan rate it is about 8%. Worked here by the annuity formula, apart from the engine. */
describe('the standard’s own worked pairs', () => {
  const per = (years: number, pct = 8.45) => (1 - (1 + pct / 1200) ** (-12 * years)) / (pct / 1200), near = (a: number, b: number) => expect(Math.abs(a / b - 1), `${a} against ${b}`).toBeLessThan(0.01);
  it.each(['docs/copy/indian-credit-language-reference.md', '.claude/skills/plain-finance-copy/SKILL.md', 'plugins/finished-copy/skills/finished-copy/SKILL.md'])('%s', (file) => {
    const text = readFileSync(file, 'utf8');
    const cuts = [...text.matchAll(/\((\d+) years left instead of (\d+)\), your maximum eligible loan drops by ₹([\d.]+) lakh \(from ₹([\d.]+) lakh to ₹([\d.]+) lakh\)/g)].map((m) => m.slice(1).map(Number));
    expect(cuts.length).toBeGreaterThan(0);
    for (const [left, full, less, was, now] of cuts) { expect(was - now).toBeCloseTo(less, 2); near(now, (was * per(left)) / per(full)); }
    if (!file.endsWith('reference.md') && !file.includes('.claude')) return;
    expect(text).toMatch(/₹22,108 per month[^|]*₹25\.56 lakh/); near(25.56, (22108 * per(20)) / 1e5);
    expect(text).toMatch(/₹17\.35 lakh larger over 20 years/); near(17.35, (15000 * per(20)) / 1e5); expect(17.35 - 7).toBeCloseTo(10.35, 2);
    expect(text).toMatch(/₹2,40,000[^|]*₹10,000 per month/); expect((240000 * 0.5) / 12).toBe(10000); expect(Math.round(66667 * 0.6)).toBe(40000);
    // Equal principal: the same first instalment, ₹39,101, over the same 22 years, both ways.
    const i = 8.45 / 1200, n = 264, even = 39101 * per(22), flat = 39101 / (1 / n + i);
    near(13808, (flat / n) * (1 + i)); near(22.71e5, 39101 * n - even - (i * flat * (n + 1)) / 2); near(10.79e5, even - flat);
  });
});

it('no fault in the source, the deck or the skills (`npm run hygiene` reads the built site too)', () => { expect(hygiene(undefined, { built: false }).hits).toEqual([]); }, 30000);
