/** `npm test`: the film's one set of figures adds up, a wrong one is refused, and no act types a rupee figure of its own; the DSCR film's case, worked again by hand. */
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

/** The DSCR film's case a second time, from what is typed alone: the loan month by month from December 2026, then each year's cash after a firm's 31.2% tax. */
const press = JSON.parse(readFileSync(`${SRC}dscr-case.json`, 'utf8'));
function byHand(months, { points = 0, off = 0, style = 'emi' } = {}) {
  const { loan, rate, growth, profit } = press.typed, r = (rate + points) / 1200, emi = (loan * r) / (1 - (1 + r) ** -months), rows = []; let owed = loan, interest = 0;
  for (let m = 0, y = 0, left = 4, int = 0, paid = 0; m < months; m++) {
    const i = owed * r, p = style === 'emi' ? emi - i : loan / months; int += i; interest += i; paid += i + p; owed -= p;
    if (--left === 0 || m === months - 1) { const before = (profit + 150000) * (1 + growth / 100) ** (y + 1) * (1 - off / 100); rows.push([before - 0.312 * (before - int - 150000), paid]); y++; left = 12; int = 0; paid = 0; }
  }
  return { rows, interest, low: Math.min(...rows.map(([a, s]) => a / s)) };
}
const near = (rows, hand) => rows.forEach((y, i) => y.forEach((v, k) => assert.ok(Math.abs(v - hand[i][k]) <= 1, `year ${i}: ${v} against ${hand[i][k]}`)));
test('the DSCR film: every month of tenure, both tests and two ways to repay agree with the hand working', () => {
  for (const t of press.tenures) { const h = byHand(t.months); near(t.rows, h.rows); assert.ok(Math.abs(t.low - h.low) < 1e-6); }
  for (const t of press.rates) near(t.rows, byHand(press.plan.tenure, { points: t.by }).rows); for (const t of press.profits) near(t.rows, byHand(press.plan.tenure, { off: t.by }).rows);
  for (const m of press.methods.filter((x) => x.style !== 'stepped')) { const h = byHand(press.plan.tenure, { style: m.style }); near(m.rows, h.rows); assert.ok(Math.abs(m.interest - h.interest) <= 1); assert.equal(m.meets, h.low >= press.target.minimum); }
  const over = (o) => { const [a, s] = byHand(press.plan.tenure, o).rows[1]; return Math.round(a - press.target.minimum * s); }, near2 = (v, hand) => assert.ok(Math.abs(v - hand) <= 1, `${v} against ${hand}`);
  near2(169882, over({})); near2(129562, over({ points: 2 })); near2(67482, over({ off: 10 })); // the cash to spare in the weakest year, as the storm counts it out
  const [cash, due] = byHand(press.typed.tenure).rows[1]; assert.ok(Math.abs(press.short - (press.target.minimum * due - cash)) <= 1);
});
