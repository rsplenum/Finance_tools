import { describe, expect, it } from 'vitest';
import { answerRows, answersSoFar } from '../site/src/report/answers';
import { reportExample } from '../site/src/report/example';
import { EMPTY } from '../site/src/report/model';
import { stepsOf } from '../site/src/report/steps';

// UX1b for the project report: the answers so far under the step in hand, only what was given, each a way to its box.
const NAMES = Object.fromEntries(stepsOf(EMPTY).map((x) => [x.id, x.name]));

describe('the report’s answers so far', () => {
  it('shows nothing before an answer is given', () => {
    expect(answersSoFar({ ...EMPTY, mode: 'simple' }, NAMES, 'project')).toEqual([]);
  });
  it('groups the worked example by step, newest step first, leaving out the step in hand', () => {
    const g = answersSoFar(reportExample(new Date('2026-12-02')), NAMES, 'loan');
    expect(g.map((x) => x.title)).toEqual(['The write-up', 'Running costs', 'What you sell', 'Working capital', 'Security', 'The cost', 'Who borrows']);   // the cover's facts with the write-up (POL7)
    expect(g.flatMap((x) => x.rows).every(([, v, id]) => v.trim() !== '' && !!id)).toBe(true);
  });
  it('reads a typed amount back in rupees and a picked choice by its label', () => {
    const s = { ...EMPTY, mode: 'simple' as const, loan: { ...EMPTY.loan, amount: '1800000' }, wcBy: 'worked' as const };
    const rows = answerRows(s), loan = rows.loan;
    expect(loan).toContainEqual(['Term loan', '₹18,00,000', 'fld-tl-amount']);
    expect(rows.wc.find(([k]) => k === 'Working capital')?.[1]).toBe('Work it out for me');
  });
});
