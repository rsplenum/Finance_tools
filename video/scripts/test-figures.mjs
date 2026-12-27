/** `npm test`: the film's one set of figures adds up, a wrong one is refused, and no act types a rupee figure of its own. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { rupees, unreconciled } from '../src/reconcile.ts';

const SRC = fileURLToPath(new URL('../src/', import.meta.url)), kiran = JSON.parse(readFileSync(`${SRC}kiran.json`, 'utf8'));
test('outlay = term loan + promoter contribution, and every other sum holds', () => {
  assert.equal(rupees(kiran.outlay), rupees(kiran.loan) + rupees(kiran.own));
  assert.deepEqual(unreconciled(kiran), []);
});
test('a contribution that is 60,000 out is refused', () => {
  const bad = unreconciled({ ...kiran, own: '₹14,62,238' });
  assert.ok(bad.some((x) => x.startsWith('outlay = term loan + promoter contribution')), bad.join('; '));
});
test('no act types a figure in rupees: each reads src/kiran.ts', () => {
  const files = readdirSync(SRC, { recursive: true }).filter((f) => /\.tsx?$/.test(f));
  const typed = files.flatMap((f) => (readFileSync(`${SRC}${f}`, 'utf8').replace(/rgba?\([^)]*\)/g, '').match(/₹\s?[1-9][\d,]*|\b\d{1,2}(,\d{2})+,\d{3}\b/g) ?? []).map((x) => `${f}: ${x}`));
  assert.deepEqual(typed, []);
  const past = files.filter((f) => f !== 'kiran.ts' && /from '[^']*kiran\.json'/.test(readFileSync(`${SRC}${f}`, 'utf8')));
  assert.deepEqual(past, []);
});
