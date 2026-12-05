#!/usr/bin/env node
// One business's paper as text (SIM22, docs/READER.md): npm run paper -- <case> [--pack]
// Cases: moradabad, moradabad-before-sim1p, seed:<n>. Prints the paper with the examiner's questions under it; with --pack,
// writes docs/packs/<case>.txt: the reader's brief, then the paper alone, to paste into an outside AI.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2), pack = args.includes('--pack'), c = args.find((a) => !a.startsWith('--'));
if (!c) { console.error('npm run paper -- <case> [--pack]; the cases: moradabad, moradabad-before-sim1p, seed:<n>'); process.exit(2); }
const out = pack ? join('docs', 'packs', `${c.replace(/[^a-z0-9-]+/gi, '-')}.txt`) : join(tmpdir(), `paper-${process.pid}.txt`);
if (pack) mkdirSync(join('docs', 'packs'), { recursive: true });
const code = await new Promise((done) => {
  const p = spawn('npx', ['vitest', 'run', 'tests/prove/paper.run.test.ts'], { env: { ...process.env, PAPER_CASE: c, PAPER_OUT: out, PAPER_PACK: pack ? '1' : '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  p.on('exit', (k) => done(k ?? 1));
});
if (code !== 0) { console.error(`the paper of ${c} was not written`); process.exit(code); }
if (pack) console.log(`${out} written: paste it whole into an outside AI, then take its questions through the three gates (docs/READER.md).`);
else { process.stdout.write(readFileSync(out, 'utf8')); rmSync(out, { force: true }); }
