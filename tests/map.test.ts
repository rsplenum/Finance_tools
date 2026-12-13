/**
 * The map's figures are the engine's (MAP1, rule 12). `docs/twins.json`'s `figures` holds each worked case's figures as
 * the engine gives them today, and `npm run twins` lists every file quoting each one (`docs/MAP.md`). Here each figure
 * is worked again by the engine, from the case's own inputs, never typed: when the engine moves one, this test fails
 * and names every file that quotes it, so the change reaches them all before any check runs on a page.
 *   npm run map:take   takes the engine's new figures into the map (the old one kept as `was`); `npm run twins` then
 *                      fails on each typed copy still holding the old figure, until each is changed.
 * A figure is added in two places: its row in `docs/twins.json` and its line in WORK below.
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import FX from './fixtures/solve-part-year.json';
import { CASE_A, TARGETS } from './fixtures/case-a';
import { door } from '../site/src/dscr/home-case';
import { preview, type TargetRow } from '../site/src/dscr/model';
import { exampleCase, optionsFor, previewOf } from '../site/src/dscr/worked';
import { CMA_FIX, ESTIMATE_CASE, ESTIMATE_FIXED, REPORT_FIX, STORY_FIX, estimateTotal } from '../site/src/home/story';
import { planPreview } from '../site/src/estimate/plan-model';
import { solve, type Solved } from '../engine/solve';
import type { ReportInput } from '../engine/report';
import { answerOf, blank } from '../site/src/schedule/model';
// @ts-expect-error plain JavaScript, no types
import { figuresOf, MAP, ROOT } from '../scripts/figures.mjs';
// @ts-expect-error plain JavaScript, no types
import { figureQuotes } from '../scripts/twins.mjs';

const caseS = door('60'), pS = previewOf(caseS);
const longer = () => optionsFor(caseS, pS).find((o) => o.id === 'longer')!;
const row = (rows: { label: string; now: string; was?: string }[], label: string) => rows.find((r) => r.label === label)!.now;
const amount = (t: string) => Number(t.replace(/[^\d.]/g, ''));
const eight = () => previewOf(door('96'));
const target = (id: TargetRow['id']) => eight().verdict!.rows!.find((r) => r.id === id)!;
const caseR = (kind: 'emi' | 'equal-principal') => {
  const a = answerOf({ ...blank(), amount: '10 L', rate: '12', tenure: '18', holiday: '6', holidayInterest: 'added', every: '1', kind });
  if ('needs' in a) throw new Error(a.needs.join());
  return a;
};
const sampleMetals = () => (solve(FX.input as ReportInput) as Solved).plans.find((p) => p.id === 'borrowLess')!.moves.find((m) => m.id === 'loan')!.to;

/** Each figure on the map, worked by the engine from its case. */
const WORK: Record<string, () => number> = {
  'case-s.carries': () => pS.largest?.amount ?? NaN,
  'case-s.cut': () => 1200000 - (pS.largest?.amount ?? NaN),
  'case-s.emi': () => amount(longer().rows.find((r) => r.label === 'Each instalment')!.was!.split(' a month')[0]),
  'case-s.interest': () => amount(longer().rows.find((r) => r.label === 'Interest over the loan')!.was!),
  'case-s.average': () => pS.verdict!.rows!.find((r) => r.id === 'average')!.value,
  'case-s.lowest': () => pS.verdict!.rows!.find((r) => r.id === 'minimum')!.value,
  'case-s.longer': () => longer().terms.instalments as number,
  'case-s.longer-carries': () => eight().largest?.amount ?? NaN,
  'case-s.longer-emi': () => amount(row(longer().rows, 'Each instalment').split(' a month')[0]),
  'case-s.longer-interest': () => amount(row(longer().rows, 'Interest over the loan')),
  'case-s.longer-average': () => target('average').value,
  'case-s.longer-without': () => target('average').without!.value,
  'case-s.longer-lowest': () => target('minimum').value,
  'case-s.least': () => longer().least!.terms.instalments as number,
  'case-s.least-emi': () => amount(/at ₹([\d,.]+) a month/.exec(longer().least!.line)![1]),
  'case-s.least-saved': () => amount(/₹([\d,]+) less interest/.exec(longer().least!.line)![1]),
  'case-s.story-more': () => Number(/\+(\d+) instalments/.exec(STORY_FIX.move)![1]),
  'case-a.largest': () => preview({ ...CASE_A, target: TARGETS }).largest?.amount ?? NaN,
  // Case R (FILM6): worked again in Python, each month's interest to the rupee: holiday 61,520 (10,000 + 10,100 + 10,201
  // + 10,303 + 10,406 + 10,510); EMI 10,61,520 × 0.01 / (1 − 1.01^−12) = 94,314.37, up to 94,315, the last 94,312;
  // interest 61,520 + 70,257 = 1,31,777. Equal principal 88,460 a month: first 88,460 + 10,615 = 99,075, last 88,460 + 885
  // = 89,345; interest 61,520 + 68,999 (10,615 + 9,731 + … + 885) = 1,30,519, so 1,258 less than the EMI.
  'case-r.added': () => caseR('emi').s.added,
  'case-r.emi': () => caseR('emi').s.first,
  'case-r.emi-last': () => caseR('emi').s.last,
  'case-r.interest': () => caseR('emi').s.interest,
  'case-r.ep-first': () => caseR('equal-principal').s.first,
  'case-r.ep-last': () => caseR('equal-principal').s.last,
  'case-r.ep-less': () => amount(/₹([\d,]+) less interest/.exec(caseR('equal-principal').vsEmi!.text)![1]),
  'example.carries': () => previewOf(exampleCase('2026-11').s).largest?.most ?? NaN,
  'sample-metals.loan': sampleMetals,
  'home-report.sales': () => amount(REPORT_FIX.sales),
  'home-estimate.total': () => Math.round(estimateTotal(ESTIMATE_CASE).n),
  // FILM3. By hand from the second computation (engine/architect-check.ts, in tests/home-story.test.ts): 12,47,185 over
  // 1,000 sq ft is 1,247.185, so 1,247 a sq ft; 12,47,185 − 12,00,000 = 47,185 over the story's budget.
  'home-estimate.sqft': () => Math.round(planPreview(ESTIMATE_CASE).view!.n.perSqft),
  'home-estimate.fixed': () => Math.round(estimateTotal(ESTIMATE_FIXED).n),
  'home-cma.capital': () => CMA_FIX.n,
};

interface Fig { id: string; name: string; caseName: string; value: number; as: string }
const FIGS: Fig[] = figuresOf();
const same = (f: Fig, v: number) => (f.as === 'ratio' ? v.toFixed(2) === f.value.toFixed(2) : f.as === 'paise' ? Math.abs(v - f.value) < 0.005 : v === f.value);
const said = (f: Fig, v: number) => (f.as === 'ratio' ? v.toFixed(2) : f.as === 'paise' ? v.toFixed(2) : String(v));

describe("the map's figures are the engine's", () => {
  it('every figure on the map has its work here, and every work its figure', () => {
    expect(FIGS.map((f) => f.id).sort()).toEqual(Object.keys(WORK).sort());
  });

  const moved: { f: Fig; now: number }[] = [];
  for (const f of FIGS) {
    it(`${f.caseName}: ${f.name}`, () => {
      const now = WORK[f.id]?.();
      expect(Number.isFinite(now), `${f.id}: the engine gives no figure`).toBe(true);
      if (same(f, now!)) return;
      moved.push({ f, now: now! });
      if (process.env.MAP_TAKE) return;
      const where = figureQuotes(f).map((q: { file: string; kind: string; lines: number[] }) => `${q.file} (${q.kind}, line ${q.lines.join(', ')})`);
      expect.fail(`${f.id}: the engine now gives ${said(f, now!)}, the map says ${said(f, f.value)}. Quoted in: ${where.join('; ') || 'no file'}. `
        + 'Run npm run map:take to take the engine\'s figure, then change each typed copy (npm run twins names them).');
    });
  }

  it('npm run map:take writes the moved figures into the map, each old one kept as was', () => {
    if (!process.env.MAP_TAKE || !moved.length) return;
    const file = `${ROOT}/${MAP}`;
    let text = fs.readFileSync(file, 'utf8');
    for (const { f, now } of moved) {
      const at = new RegExp(`^(.*"id": "${f.id.replace('.', '\\.')}".*)$`, 'm'), line = at.exec(text)?.[1];
      expect(line, `${f.id}: its row must sit on one line in ${MAP}`).toBeTruthy();
      const was = [f.value, ...(JSON.parse(`{${/"was": (\[[^\]]*\])/.exec(line!)?.[0] ?? '"was": []'}}`).was as number[])].filter((x, i, a) => x && a.indexOf(x) === i && x !== now);
      const next = line!.replace(/"value": [-\d.]+/, `"value": ${said(f, now)}`).replace(/, "was": \[[^\]]*\]/, '').replace(/ \}(,?)$/, `, "was": [${was.join(', ')}] }$1`);
      // A row spread over lines (as twins.json is written) holds its value on another line: say so, never pass having taken nothing.
      expect(next, `${f.id}: its row in ${MAP} spreads over lines, so its value was not taken; set it there by hand`).not.toBe(line);
      text = text.replace(line!, next);
    }
    fs.writeFileSync(file, text);
  });
});
