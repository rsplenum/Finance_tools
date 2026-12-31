/** UX-116: every sentence the tools say, finished with its figures, stands in docs/copy/deck.txt, and its own arithmetic
 * closes. A sentence changed without the deck fails here: `npm run deck` writes it, and the changed lines are read. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { closes, amountsOf, deckOf, faults, faultsIn, partsOf, shapeOf, sweep } from '../scripts/copy-deck.mjs';
import { calloutGaps } from '../scripts/copy-rules.mjs';
import { cases, options, swept, title } from './read/cases';

const said = cases(), bent = swept(), deck = deckOf(said, bent, title);

it('is the same script in the shared plugin', () => { expect(readFileSync('plugins/finished-copy/scripts/copy-deck.mjs', 'utf8')).toBe(readFileSync('scripts/copy-deck.mjs', 'utf8')); });
describe('the deck', () => {
  it('is the one committed: run `npm run deck` and read the changed lines aloud', () => { expect(deck).toBe(readFileSync('docs/copy/deck.txt', 'utf8')); });
  it('holds no sentence at fault, on the ordinary cases or the bent ones', () => { expect([...faultsIn(said, options), ...faultsIn(bent, options)].map((f) => `${f.part}, ${f.case}: ${f.fault}: ${f.line}`)).toEqual([]); });
  // Read from each engine's own union of ids: read from its calls, a note whose id is a variable (the holding days) was missed.
  const kinds = new Set(['cma-officer', 'dscr-officer', 'elig-officer', 'officer'].flatMap((f) => [...readFileSync(`engine/${f}.ts`, 'utf8').match(/export type \w*QueryId = ([^;]+);/)![1].matchAll(/'([\w-]+)'/g)].map((m) => m[1])));
  it('raises every note the officers can ask', () => {
    const ids = new Set(Object.values({ a: said, b: bent }).flatMap((all) => Object.values(all).flatMap((c) => Object.values(c).flat().map((l) => partsOf(l).id))));
    expect(kinds.size).toBeGreaterThan(40);
    expect([...kinds].filter((k) => !ids.has(k))).toEqual([]);
  });
  // The rule, its reason, the reader's figures, the action (docs/copy/indian-credit-language-reference.md, section 1), on the
  // bent cases too: a note that only a halved or tripled figure raises was read by nobody.
  it('gives the rule, the reason, the figures and the action in every note', () => {
    const notes = new Map<string, string>();
    for (const all of [said, bent]) for (const [part, each] of Object.entries(all)) if (part !== 'eligibility-paper' && part !== 'projections') for (const l of Object.values(each).flat()) {
      const id = partsOf(l).id as string, text = l.replace(/^\[[^\]]+\] /, ''), key = `${part} ${id}: ${shapeOf(l)}`;
      if (kinds.has(id) && !notes.has(key)) notes.set(key, `${part}, ${id}: ${text}`);
    }
    expect(notes.size).toBeGreaterThan(60);
    expect([...notes.values()].flatMap((n) => calloutGaps(n).map((g) => `no ${g}: ${n}`))).toEqual([]);
  });
});

describe('the checks, each on a sentence that shipped here and on its cure', () => {
  const bad: [string, string][] = [
    ['Your EMI is ₹27,000 in Month 1 and falls every month to ₹27,000 in the last month.', 'the same amount'],
    ['Banks count rent after deducting upkeep: ₹20,000 per month out of ₹20,000 per month.', 'the same amount'],
    ['Your income is enough for a loan of ₹64 lakh, not ₹64 lakh.', 'the same amount'],
    // The CMA's note until UX-116: the benchmark's own amount was left out, so ₹60,000 could not be traced.
    ['[iscr] In 2027-28 the business has ₹2 lakh to pay ₹1.6 lakh of interest, which is ₹60,000 short.', 'not both said'],
    ['[mpbf] The limit can come down to ₹0.', 'amount of nil'],
    ['[close] Close Personal loan 1. You need ₹0 to close it, so you gain ₹11.93 lakh.', 'amount of nil'],
    ['[fix] Hold 1 days of stock, not 80.3.', 'plural'], ['[cause] Cash available -₹5,31,464.', 'minus'], ['[plan] Stock 80 days → 40 days.', 'symbol'],
    ['[gap] The working capital gap is ₹-16,80,000.', 'before the currency'], ['[row] Buffalo 5: months 24 to 24 dry.', 'to itself'], ['[area] The house is 1500 sq ft.', 'no comma'],
    ['[a] Your EMI is undefined per month.', 'missing'], ['[a] The bank sets the EMI.  You pay it.', 'punctuation'], ['[a] The bank sets the EMI. The bank sets the EMI.', 'twice'],
  ];
  it.each(bad)('%s', (line, why) => { expect(faults(line, options).join('; ')).toContain(why); });
  it.each([
    'In 2027-28 the business has ₹2 lakh to pay ₹1.6 lakh of interest. The benchmark asks for 1.5 times the interest, ₹2.4 lakh, so it is ₹40,000 short.',
    'You need a loan of ₹65 lakh, but your eligible loan is ₹29.4 lakh, so it is ₹35.6 lakh short.', 'Hold 1 day of stock, not 80.3 days.', 'It is −₹5,31,464 in the first year.',
    'DSCR 1.01 < 1.25 ¦ In 2027-28 the business has ₹10,00,000 to repay ₹9,90,099.', 'Tier 1: months 1 to 24, then 101 days and 1.1 years.',
  ])('passes: %s', (line) => { expect(faults(line, options)).toEqual([]); });
  it('takes a rounded figure at the size of its last place', () => { const t = 'It has ₹4.94 lakh and needs ₹6.1 lakh, so it is ₹1.15 lakh short.'; expect(closes(t, amountsOf(t)[2])).toBe(true); });
  it('bends each number once, typed text included, and leaves the case itself alone', () => {
    const base = { a: 100, b: { c: '2,00,000' }, d: 'x' }, all = [...sweep(base, { by: [0, 3] })].map(([, c]) => [c.a, c.b.c]);
    expect(all).toEqual([[0, '2,00,000'], [300, '2,00,000'], [100, '0'], [100, '6,00,000']]); expect(base.a).toBe(100);
  });
  it('one kind, whatever its figures', () => { expect(shapeOf('[a] In 2027-28 it needs ₹4.2 lakh.')).toBe(shapeOf('[a] In 2026-27 it needs ₹12,34,567.')); });
});
