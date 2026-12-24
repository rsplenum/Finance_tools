/**
 * The shortcomings report (FIND1): each finding under its head, ranked by how bad and how often, with a case to repeat
 * it; a refusal of a business no one could run is only counted. The figures here are counts, made up for the test.
 */
import { describe, it, expect } from 'vitest';
import { find, findReport, headOf, pageHeadOf, idOf, type Journeys } from '../../engine/prove/find';
import { usualWorld } from '../../engine/prove/world';
import type { Finding, Study } from '../../engine/prove/study';

const w = usualWorld(3);
const f = (kind: Finding['kind'], check: string, count: number, sensible = 0, what?: string): Finding => ({ kind, tool: 'report', check, seed: 3, least: w, count, sensible, fair: sensible ? w : undefined, deep: false, what });
const study: Study = { worlds: 1000, deep: 50, reach: {}, extremes: [], findings: [
  f('breaks', 'the report: tax below nil', 2),
  f('breaks', 'the CMA: a sentence holding "₹-" at flags[].text', 400),
  f('refuses', 'the report withholds: The two ways of working this out do not agree on FY, so no figures are shown.', 9, 9),
  f('refuses', 'the report asks for: Days of stock, # to #', 300, 0),
  f('refuses', 'the report asks for: Months from first disbursement to the start of sales: sales would start after the loan is repaid', 20, 12),
  f('silent', 'the report answers with this past any end we could think of, and says nothing of it: the repayment holiday', 5),
  f('asks', '4. As typed, as printed', 7, 0, 'the rate typed 10.5 is printed 10'),
  f('asks', '2. A part year carries its own months of each cost', 7),
] };
const journeys: Journeys = { journeys: 8, screens: 200, findings: [
  { rule: 'silent', tool: 'dscr', way: 'simple', at: 'ask', note: 'Next refused the answer and said nothing (rate)', met: 3, widths: [390], again: 'npm run journeys -- dscr simple 390 seed=2', step: 4, trail: ['door: simple', 'type "abc" in rate, Next'], shot: 'x.png' },
  { rule: 'wide', tool: 'cma', way: 'pro', at: 'form', note: 'wider than the screen by 12 px', met: 30, widths: [390], again: 'npm run journeys -- cma pro 390 seed=1', step: 9, trail: ['door: pro'], shot: 'y.png' },
] };

describe('the shortcomings report', () => {
  it('puts each finding under what we ask, work out or show', () => {
    expect(headOf(study.findings[0])?.head).toBe('processing');
    expect(headOf(study.findings[1])?.head).toBe('presentation');
    expect(headOf(study.findings[2])?.head).toBe('processing');
    expect(headOf(study.findings[3]), 'a refusal of a business no one could run is the tool doing its job').toBeUndefined();
    expect(headOf(study.findings[4])?.head).toBe('collection');
    expect(headOf(study.findings[5])?.head).toBe('collection');
    expect(headOf(study.findings[6])?.head).toBe('presentation');
    expect(headOf(study.findings[7])?.head).toBe('processing');
    expect(pageHeadOf(journeys.findings[0]).head).toBe('collection');
    expect(pageHeadOf(journeys.findings[1]).head).toBe('presentation');
  });
  it('ranks by how bad, then how often, and counts a turned-away business by its sensible cases', () => {
    const r = find({ study, journeys, open: [] });
    expect(r.list.length).toBe(9);
    expect(r.quietRefusals).toBe(1); expect(r.quietTimes).toBe(300);
    for (let i = 1; i < r.list.length; i++) expect(r.list[i - 1].score).toBeGreaterThanOrEqual(r.list[i].score);
    // 400 unreadable sentences (7 × (1 + log10 401) = 25.22) outrank 2 stops (10 × (1 + log10 3) = 14.77).
    expect(r.list[0].what).toMatch(/₹-/); expect(r.list[0].score).toBe(25.22);
    expect(r.list.find((s) => /tax below nil/.test(s.what))?.score).toBe(14.77);
    expect(r.list.find((s) => /after the loan is repaid/.test(s.what))?.met).toBe(12);
  });
  it('gives each finding a stable id and a way to repeat it', () => {
    const a = find({ study, journeys, open: [] }), b = find({ study, journeys, open: [] });
    expect(a.list.map((s) => s.id)).toEqual(b.list.map((s) => s.id));
    expect(new Set(a.list.map((s) => s.id)).size).toBe(a.list.length);
    expect(idOf('x')).toMatch(/^F[0-9a-f]{4}$/);
    for (const s of a.list) expect(s.again).toMatch(s.from === 'engine' ? /^npm run find -- again F[0-9a-f]{4}$/ : /^npm run journeys -- /);
  });
  it('names the row that will mend a finding, and keeps apart those judged right', () => {
    const r = find({ study, journeys, open: [
      { kind: 'breaks', tool: 'report', check: 'the report: tax below nil', row: 'FIX9', why: 'a loss year' },
      { kind: 'page:wide', tool: 'cma', check: 'pro form: wider than the screen…', row: 'right', why: 'a table that scrolls by itself' },
    ] });
    expect(r.list.find((s) => /tax below nil/.test(s.what))?.row).toBe('FIX9');
    expect(r.judged.map((s) => s.tool)).toEqual(['cma']);
    const md = findReport(r, '2026-12-06', { engine: 'e', pages: 'p' });
    expect(md).toMatch(/^# The shortcomings report/);
    for (const h of ['What we ask (collection)', 'What we work out (processing)', 'What we show (presentation)', 'The ten to mend first', 'Seen and judged right']) expect(md).toContain(`## ${h}`);
    expect(md).toContain('Row FIX9: a loss year');
    expect(md).toContain('06-12-2026');
  });
});
