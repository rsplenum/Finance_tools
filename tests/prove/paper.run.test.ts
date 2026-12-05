/**
 * `npm run paper -- <case> [--pack]` (SIM22, docs/READER.md): one business's paper as text, run through vitest (the
 * engine's own way of loading its data) by `scripts/paper.mjs`. Skipped unless PAPER_CASE is set, so `npm test` passes by.
 *
 * Cases: `moradabad` (the borrower's download as the site writes it today, with the page's suggestions under it),
 * `moradabad-before-sim1p` (the same, kept from the engine as it stood at commit 1c1644a), `seed:<n>` (a generated
 * business of the proving ground, the engine's own paper). Without `--pack`, the examiner's questions follow the paper;
 * with it, the paper alone follows the reader's brief: no hint of where to look.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { beforeSaleOf } from '../../site/src/report/model';
import { projectReport, type Report } from '../../engine/report';
import { paperOf, paperText, type Paper } from '../../engine/prove/paper';
import { ask } from '../../engine/prove/questions';
import { inputsOf, worldAt } from '../../engine/prove/world';
import { MORADABAD_FACTS, moradabadState, sitePaper } from './site-paper';

const CASE = process.env.PAPER_CASE ?? '', OUT = process.env.PAPER_OUT ?? '', PACK = process.env.PAPER_PACK === '1';
export const CASES = ['moradabad', 'moradabad-before-sim1p', 'seed:<n>'];

/** The paper of a case, its text as a reader gets it. */
export function casePaper(c: string): Paper {
  if (c === 'moradabad') {
    const p = sitePaper(moradabadState(), 'Moradabad', MORADABAD_FACTS);
    if ('refused' in p) throw new Error(`moradabad: ${p.refused}`);
    return p;
  }
  if (c === 'moradabad-before-sim1p') return JSON.parse(readFileSync('tests/prove/papers/moradabad-before-sim1p.json', 'utf8')) as Paper;
  const m = /^seed:(\d+)$/.exec(c);
  if (!m) throw new Error(`no case "${c}"; the cases: ${CASES.join(', ')}`);
  const w = worldAt(Number(m[1])), x = inputsOf(w).report, r = projectReport(x);
  if (!r || typeof r !== 'object' || 'needs' in r || 'blocked' in r) throw new Error(`seed ${m[1]}: the report did not answer: ${JSON.stringify((r as { needs?: unknown; blocked?: unknown }).needs ?? (r as { blocked?: unknown }).blocked).slice(0, 300)}`);
  const rep = r as Report, p = paperOf(x, rep, { name: `seed ${m[1]}`, deep: true, lines: Object.values(beforeSaleOf(rep)) as string[] });
  return { ...p, text: paperText(p) };
}

/** The reader's brief, as `docs/READER.md` holds it between its two markers. */
export function brief(): string {
  const md = readFileSync('docs/READER.md', 'utf8'), m = /<!-- brief -->\n([\s\S]*?)\n<!-- \/brief -->/.exec(md);
  if (!m) throw new Error('docs/READER.md: the brief\'s markers are missing');
  return m[1].replace(/^```text\n|\n```$/g, '').trim();
}

describe.skipIf(!CASE)('npm run paper', () => {
  it(`writes the paper of ${CASE}`, () => {
    const p = casePaper(CASE);
    const qs = ask(p), text = PACK
      ? `${brief()}\n\n==== The paper ====\n\n${p.text.trim()}\n`
      : `${p.text.trim()}\n\n==== The examiner's questions (${qs.length}) ====\n${qs.map((q) => `${q.n}. ${q.title}${q.year ? ` (${q.year})` : ''}\n   ${q.what}`).join('\n') || 'None raised.'}\n`;
    expect(text.length).toBeGreaterThan(0);
    if (OUT) writeFileSync(OUT, text);
  });
});
