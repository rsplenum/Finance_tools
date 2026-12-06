/** The engine's source texts and the sample cases, read from disk for the cases' prompt and runner (CASES1). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { casesIn, runCase, TOOL_IDS, type Answer, type ToolId } from '../../engine/cases/run';
import { SPECS } from '../../engine/cases/prompt';

export const SAMPLES = 'cases/in/samples.json';

export function sourcesFor(root: string): Record<string, string> {
  const files = [...new Set(Object.values(SPECS).flatMap((s) => s.files))];
  return Object.fromEntries(files.map((f) => [f, readFileSync(join(root, f), 'utf8')]));
}

/** Each tool's first sample case, as run. */
export function sampleAnswers(root: string, _sources: Record<string, string>): Record<ToolId, Answer> {
  const cases = casesIn(JSON.parse(readFileSync(join(root, SAMPLES), 'utf8')));
  return Object.fromEntries(TOOL_IDS.map((t) => { const c = cases.find((k) => k.tool === t); return [t, c && runCase(c)]; })) as Record<ToolId, Answer>;
}
