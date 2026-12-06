/**
 * CASES1 (UX-20.19): the cases' runner, prompt and sheet, held in the usual test run. The samples' two worked figures are
 * worked again here a second way, apart from the engine (CLAUDE.md 15):
 *   - schedule: ₹10,00,000 at 10% over 120 months: EMI = P·r(1+r)^n ÷ ((1+r)^n − 1) = 13,215.07, a lender's ₹13,216.
 *   - eligibility (tests/eligibility.test.ts, ELIG9): room ₹36,000 a month; 36,000 × a(120) at 10% = 27,24,161.88, down to
 *     the thousand ₹27,24,000; its EMI 27,24,000 ÷ a(120) = 35,997.9, up to the rupee ₹35,998.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { casesIn, runCase, TOOL_IDS, type Case } from '../../engine/cases/run';
import { declsOf, promptOf, unknownFields, SPECS } from '../../engine/cases/prompt';
import { namesIn } from '../../engine/cases/declarations';
import { sheetOf } from '../../engine/cases/sheet';
import { SAMPLES, sampleAnswers, sourcesFor } from './sources';

const ROOT = process.cwd(), sources = sourcesFor(ROOT);
const samples = casesIn(JSON.parse(readFileSync(join(ROOT, SAMPLES), 'utf8')));
const unknown = (tool: keyof typeof SPECS, input: unknown) => unknownFields(declsOf(tool, sources), SPECS[tool].root, input);
const a = (n: number, r: number) => (1 - (1 + r) ** -n) / r;

describe('CASES1: cases from outside', () => {
  it('the two worked samples, a second way', () => {
    const r = 10 / 1200;
    expect(Math.ceil(1000000 / a(120, r))).toBe(13216);
    const loan = Math.floor((36000 * a(120, r)) / 1000) * 1000;
    expect([loan, Math.ceil(loan / a(120, r))]).toEqual([2724000, 35998]);
    expect((samples[0].expect!.readings as Record<string, number>).loan).toBe(loan);
    expect((samples[1].expect!.readings as Record<string, number>).first).toBe(13216);
  });

  it('every tool has a sample; each runs, knows every field, breaks nothing, and the worked ones match', () => {
    expect(TOOL_IDS.every((t) => samples.some((c) => c.tool === t))).toBe(true);
    for (const c of samples) {
      const ans = runCase(c, { unknown });
      expect([c.id, ans.verdict, ans.problems]).toEqual([c.id, c.expect ? 'matches' : 'asks', []]);
      expect(ans.readings.length, c.id).toBeGreaterThan(3);
    }
  });

  it('a field the engine does not know is caught, nested or not; a mapped type takes its source\'s fields', () => {
    const elig = samples.find((c) => c.tool === 'eligibility')!.input as { applicants: { incomes: object[] }[] };
    const odd = { ...elig, salaryGrowth: 5, applicants: [{ ...elig.applicants[0], incomes: [{ ...elig.applicants[0].incomes[0], bonusPct: 10 }] }] };
    expect(unknown('eligibility', odd).sort()).toEqual(['input.applicants[0].incomes[0].bonusPct', 'input.salaryGrowth']);
    const report = samples.find((c) => c.tool === 'report')!.input as { loan: object };
    expect(unknown('report', report)).toEqual([]);
    expect(unknown('report', { ...report, loan: { ...report.loan, emi: 1 } })).toEqual(['input.loan.emi']);
    const bad = runCase({ ...samples[1], input: { ...(samples[1].input as object), emi: 13216 } }, { unknown });
    expect([bad.verdict, bad.problems]).toEqual(['bad', ['input.emi: not a field the engine knows, so it would be ignored']]);
  });

  it('a differing figure, an unknown tool and an engine that stops are each said', () => {
    const differs = runCase({ ...samples[1], expect: { readings: { first: 13200 } } });
    expect([differs.verdict, differs.checks[0].note]).toEqual(['differs', 'off by 16']);
    expect(runCase({ ...samples[1], tool: 'loan' } as unknown as Case).verdict).toBe('bad');
    expect(runCase({ ...samples[1], input: { kind: 'emi', amount: 'ten lakh' } }).verdict).not.toBe('matches');
  });

  it('the prompt names every type it uses and is fresh (npm run cases -- prompt)', () => {
    for (const t of TOOL_IDS) {
      const decls = declsOf(t, sources), known = new Set(decls.map((d) => d.name));
      expect(decls[0]?.name, t).toBe(SPECS[t].root);
      const loose = decls.flatMap((d) => namesIn(d.text).filter((n) => !known.has(n)).map((n) => `${d.name} → ${n}`));
      expect(loose, t).toEqual([]);
      expect(decls.some((d) => /typeof [A-Z]/.test(d.text)), `${t}: a type read from a data file, unwritten`).toBe(false);
    }
    const prompt = promptOf(sources, sampleAnswers(ROOT, sources));
    expect(prompt, 'the engine\'s own comments may say undefined').not.toMatch(/NaN|\[object/);
    expect(readFileSync(join(ROOT, 'cases/PROMPT.md'), 'utf8'), 'cases/PROMPT.md is stale: npm run cases -- prompt').toBe(prompt);
  });

  it('the sheet holds each case, its verdict and the reviewer\'s ask', () => {
    const sheet = sheetOf('samples.json', samples.map((c) => runCase(c)), '2026-12-06');
    for (const c of samples) expect(sheet).toContain(`id="case-${c.id}"`);
    expect(sheet).toContain('For the reviewer');
    expect(sheet).not.toMatch(/undefined|NaN|\[object/);
  });
});
