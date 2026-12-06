/**
 * ChatGPT's cases through the engine (`npm run cases`, scripts/cases.mjs; the GitHub Action .github/workflows/cases.yml):
 * reads every `.json` under CASES_IN, runs each case, writes one Markdown sheet per file under CASES_OUT and an index; or,
 * with CASES_PROMPT, writes cases/PROMPT.md from the engine's own declarations. Skipped in the usual test run.
 */
import { describe, it, expect } from 'vitest';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { casesIn, runCase, type Answer } from '../../engine/cases/run';
import { declsOf, promptOf, unknownFields, SPECS } from '../../engine/cases/prompt';
import { indexOf, sheetOf } from '../../engine/cases/sheet';
import { sourcesFor, sampleAnswers } from './sources';

const E = process.env, ROOT = process.cwd();
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : n.endsWith('.json') ? [p] : []; });

describe.skipIf(!E.CASES_IN && !E.CASES_PROMPT)('cases from outside', () => {
  it.skipIf(!E.CASES_PROMPT)('the prompt', () => {
    const sources = sourcesFor(ROOT);
    writeFileSync(join(ROOT, 'cases/PROMPT.md'), promptOf(sources, sampleAnswers(ROOT, sources)));
  });
  it.skipIf(!E.CASES_IN)('every file', () => {
    const sources = sourcesFor(ROOT), at = E.CASES_AT || new Date().toISOString().slice(0, 10);
    const inDir = join(ROOT, E.CASES_IN as string), outDir = join(ROOT, E.CASES_OUT || 'cases/out');
    const decls = Object.fromEntries(Object.keys(SPECS).map((t) => [t, declsOf(t as never, sources)]));
    const unknown = (tool: keyof typeof SPECS, input: unknown) => unknownFields(decls[tool], SPECS[tool].root, input);
    const files: { file: string; sheet: string; answers: Answer[] }[] = [];
    for (const p of walk(inDir).sort()) {
      const file = relative(inDir, p);
      let answers: Answer[];
      try { answers = casesIn(JSON.parse(readFileSync(p, 'utf8'))).map((c) => runCase(c, { now: () => performance.now(), unknown })); }
      catch (e) { answers = [{ case: { tool: 'eligibility', id: file, title: 'the file does not read as JSON', input: undefined }, verdict: 'bad', readings: [], checks: [], said: [], problems: [(e as Error).message] }]; }
      const sheet = file.replace(/\.json$/, '.md'), out = join(outDir, sheet);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, sheetOf(file, answers, at));
      files.push({ file, sheet, answers });
    }
    writeFileSync(join(outDir, 'README.md'), indexOf(files, at));
    if (E.CASES_SUMMARY) writeFileSync(E.CASES_SUMMARY, indexOf(files.map((f) => ({ ...f, sheet: `${E.CASES_LINK ?? ''}${f.sheet}` })), at));
    expect(files.length).toBeGreaterThan(0);
  }, 300_000);
});
