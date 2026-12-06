#!/usr/bin/env node
/**
 * ChatGPT's cases through the engine (CASES1, UX-20.19). The work is in tests/cases/cases.run.test.ts; this starts it.
 *
 *   npm run cases                     every .json under cases/in, a sheet each under cases/out (and cases/out/README.md)
 *   npm run cases -- cases/in/batch1  one folder or another
 *   npm run cases -- prompt           write cases/PROMPT.md again from the engine's own declarations
 *
 * Exit 0 whatever the cases find: the sheets are the product, not a gate.
 */
import { spawn } from 'node:child_process';

const args = process.argv.slice(2), prompt = args[0] === 'prompt';
const env = prompt ? { CASES_PROMPT: '1' } : { CASES_IN: args[0] ?? 'cases/in', CASES_OUT: args[1] ?? 'cases/out' };
const p = spawn('npx', ['vitest', 'run', 'tests/cases/cases.run.test.ts'], { env: { ...process.env, ...env }, stdio: ['ignore', 'ignore', 'inherit'] });
p.on('exit', (code) => {
  console.log(code ? 'The run stopped: see above.' : prompt ? 'Written: cases/PROMPT.md' : `Written: ${env.CASES_OUT}/ (one sheet per file, README.md the index)`);
  process.exit(code ?? 1);
});
