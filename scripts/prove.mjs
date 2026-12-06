#!/usr/bin/env node
// The proving ground's long run (SIM21, D-TECH-132): npm run prove [-- <businesses> [<first seed>]]
// Runs the businesses on every core through vitest (the engine's own way of loading its data), then writes docs/PROVE.md.
// A night's run gives a fresh first seed; the default is the fixed one, so the report is the same on every machine.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';

const n = Number(process.argv[2] ?? 100000), from = Number(process.argv[3] ?? 0);
const shards = Math.max(1, Math.min(8, cpus().length)), dir = process.env.PROVE_DIR ?? join(tmpdir(), `prove-${process.pid}`);
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const run = (env) => new Promise((done, fail) => {
  const p = spawn('npx', ['vitest', 'run', 'tests/prove/long.test.ts'], { env: { ...process.env, PROVE_N: String(n), PROVE_FROM: String(from), PROVE_SHARDS: String(shards), PROVE_DIR: dir, ...env }, stdio: ['ignore', 'ignore', 'inherit'] });
  p.on('exit', (code, signal) => (code === 0 ? done() : fail(new Error(`a shard stopped (${code ?? signal})`))));
});
const t = Date.now();
console.log(`${n.toLocaleString('en-IN')} businesses on ${shards} cores, from seed ${from} ...`);
await Promise.all(Array.from({ length: shards }, (_, i) => run({ PROVE_SHARD: String(i) })));
await run({ PROVE_MERGE: '1', PROVE_OUT: process.env.PROVE_OUT ?? 'docs/PROVE.md', PROVE_DATE: new Date().toISOString().slice(0, 10) });
console.log(`docs/PROVE.md written in ${Math.round((Date.now() - t) / 1000)} s; the study is in ${join(dir, 'study.json')}`);
