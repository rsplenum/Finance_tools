#!/usr/bin/env node
/**
 * The shortcomings report (FIND1, D-TECH-133): one command runs the made-up businesses through every tool (the proving
 * ground, scripts/prove.mjs) and a robot through every page (scripts/journeys.mjs), then the examiner's list
 * (`engine/prove/find.ts`) reads both and writes docs/FINDINGS.md: one ranked list under what we ask, what we work out
 * and what we show, each finding with a case to repeat it. docs/findings.json keeps each engine finding's case.
 *
 *   npm run find                          20,000 businesses and 13 journeys a tool, way and width (208); builds the site first
 *   npm run find -- 100000 n=3            more businesses, fewer journeys
 *   npm run find -- engine | pages        one side only (the other side's last list is not kept)
 *   npm run find -- again F1a2b           an engine finding's case through the tools again, and what it shows now
 *
 * docs/PROVE.md is left to `npm run prove` (its own, longer run). Exit 0 whatever is found: the list is the product, not a gate.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2), dir = join(tmpdir(), `find-${process.pid}`);
const run = (cmd, argv, env = {}, quiet = false) => new Promise((done) => {
  const p = spawn(cmd, argv, { env: { ...process.env, ...env }, stdio: ['ignore', quiet ? 'ignore' : 'inherit', 'inherit'] });
  p.on('exit', (code) => done(code ?? 1));
});

if (args[0] === 'again') {
  const id = args[1];
  if (!id) { console.error('npm run find -- again <id>; the ids are in docs/FINDINGS.md'); process.exit(2); }
  const out = join(tmpdir(), `find-again-${process.pid}.txt`);
  const code = await run('npx', ['vitest', 'run', 'tests/prove/find.run.test.ts'], { FIND_AGAIN: id, FIND_OUT: out }, true);
  if (existsSync(out)) { process.stdout.write(readFileSync(out, 'utf8')); rmSync(out, { force: true }); }
  process.exit(code);
}

const n = Number(args.find((a) => /^\d+$/.test(a)) ?? 20000), each = args.find((a) => /^n=\d+$/.test(a)) ?? 'n=13';
const engine = !args.includes('pages'), pages = !args.includes('engine');
rmSync(dir, { recursive: true, force: true }); mkdirSync(join(dir, 'prove'), { recursive: true });
const t = Date.now(), date = new Date().toISOString().slice(0, 10);
if (engine) {
  console.log(`The engine: ${n.toLocaleString('en-IN')} businesses through the five tools ...`);
  const code = await run('node', ['scripts/prove.mjs', String(n)], { PROVE_DIR: join(dir, 'prove'), PROVE_OUT: join(dir, 'prove', 'PROVE.md') });
  if (code !== 0) { console.error('the proving ground stopped; no list written'); process.exit(code); }
}
if (pages) {
  console.log('The pages: building the site, then the journeys ...');
  if ((await run('npm', ['run', 'build'], {}, true)) !== 0) { console.error('the site did not build; no list written'); process.exit(1); }
  // The journeys exit 1 on any finding: that is their answer, not a failure here. Only a missing journeys.json is.
  await run('node', ['scripts/journeys.mjs', each], { JOURNEYS_OUT: join(dir, 'journeys') }, true);
  if (!existsSync(join(dir, 'journeys', 'journeys.json'))) { console.error('the journeys wrote nothing; no list written'); process.exit(1); }
}
const code = await run('npx', ['vitest', 'run', 'tests/prove/find.run.test.ts'], {
  FIND_STUDY: engine ? join(dir, 'prove', 'study.json') : '', FIND_JOURNEYS: pages ? join(dir, 'journeys', 'journeys.json') : '',
  FIND_DATE: date, FIND_ENGINE: engine ? `${n.toLocaleString('en-IN')} made-up businesses through the report, the DSCR, the CMA, the projections and the eligibility` : 'the engine was not run this time',
  FIND_PAGES: pages ? `the journeys (${each.slice(2)} a tool, way and width) through the DSCR, the report, the estimate and the CMA at 390 and 1440 px` : 'the pages were not walked this time',
}, true);
if (code !== 0) { console.error('the list was not written'); process.exit(code); }
writeFileSync(join(dir, 'done'), '');
console.log(`docs/FINDINGS.md written in ${Math.round((Date.now() - t) / 60000)} min${pages ? `; the pages' pictures are in ${join(dir, 'journeys')}` : ''}.`);
process.stdout.write(readFileSync('docs/FINDINGS.md', 'utf8').split('## What we ask')[0].split('## The ten to mend first')[1] ?? '');
