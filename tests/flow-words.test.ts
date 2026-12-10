/**
 * FLOW1 point 4 (Rahul, 28-11-2026): "the word balance in every line, the word repaid in every line … That is repetition
 * that can be avoided." A word every row repeats is said once, in a header the rows line up under; and TAX1's choice of
 * "No, tax each year on its own profit" is said on the paper wherever a year makes a loss, never left unsaid.
 * Figures: fictional case A (docs/GOLDEN-CASES.md) with case H's past years (tests/dscr-document.test.ts), worked by hand:
 * the new loan's fullest twelve months are 4 quarterly instalments of 1,00,000 principal, interest 3% a quarter on 12, 11,
 * 10 and 9 lakh = 1,26,000, so 5,26,000; FY 2023-24's pro forma is 11,40,000 ÷ (6,00,000 + 5,26,000) = 1.012, 1.01.
 */
import { describe, expect, it } from 'vitest';
import { docText } from '../site/src/doc/doc';
import { statementDoc } from '../site/src/dscr/document';
import { preview, type State } from '../site/src/dscr/model';
import { W } from '../site/src/dscr/words';
import { CASE_A } from './fixtures/case-a';

const TODAY = '2026-09-30';
const paper = (s: State) => docText(statementDoc(s, preview(s), TODAY)!);
const lines = (t: string) => t.split('\n');
const H: State = { ...CASE_A, past: { count: 3, cells: {
  pbt: ['8 L', '12 L', '10 L'], tax: ['2,00,000', '3,00,000', '2,60,000'], depreciation: ['3 L', '2.5 L', '2 L'],
  financeCost: ['9 L', '8 L', '6 L'], interestTL: ['1.5 L', '', '2 L'], principalTL: ['0', '5 L', '4 L'],
} } };

describe('a word every row repeats, said once (FLOW1 point 4)', () => {
  it('the DSCR paper names each kind of year once, above its first year; no row says it again', () => {
    const l = lines(paper(H)), past = l.indexOf(W.yearGroup.pastPaper), ahead = l.indexOf(W.yearGroup.ahead);
    expect(l.filter((x) => x === W.yearGroup.pastPaper)).toHaveLength(1);
    expect(past).toBeGreaterThan(-1);
    expect(ahead).toBe(past + 4);
    expect(l[past + 1]).toBe('2023-24 (1.90): 11.4 | 11.3 | DSCR 1.01'); // ₹ lakh to one place (UX-43.10): 11.40, 11.26
    for (const row of [...l.slice(past + 1, ahead), ...l.slice(ahead + 1, ahead + 5)]) expect(row).not.toMatch(/pro forma|projected/i);
  });
  it('with no past years there is no group to name: the projected years stand alone', () => {
    const t = paper(CASE_A);
    expect(lines(t)).not.toContain(W.yearGroup.ahead);
    expect(t).not.toContain(W.yearGroup.pastPaper);
  });
});

describe('TAX1: "No, tax each year on its own profit" is said where it matters (FLOW1)', () => {
  // The first year's profit before interest, depreciation and tax, 1,00,000, is below its depreciation, 1,50,000: a loss
  // before any interest.
  const LOSS: State = { ...CASE_A, cells: { ...CASE_A.cells, pbdit: ['1,00,000', '7,50,000', '8,00,000', '8,00,000'] } };
  const said = `${W.losses.paper[0]}: ${W.losses.paper[1]}`;
  it('said among the figures as entered when a year makes a loss and none is set off', () => {
    expect(paper({ ...LOSS, losses: { count: 'no' } })).toContain(said);
  });
  it('not said when the losses are set off, or when no year makes a loss', () => {
    expect(paper(LOSS)).not.toContain(said);
    expect(paper({ ...CASE_A, losses: { count: 'no' } })).not.toContain(said);
  });
});
