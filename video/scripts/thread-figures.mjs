/* Writes src/thread/figures.json from the engine, and first works each figure the film shows a second way, from the case's own inputs. */
import { execFileSync } from 'node:child_process'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { buildSync } from 'esbuild';
const out = join(mkdtempSync(join(tmpdir(), 'thread-')), 'f.mjs'); buildSync({ entryPoints: [new URL('thread-figures.ts', import.meta.url).pathname], bundle: true, platform: 'node', format: 'esm', outfile: out, loader: { '.json': 'json' }, resolveExtensions: ['.ts', '.tsx', '.mjs', '.js', '.json'], logLevel: 'error' });
const f = JSON.parse(execFileSync('node', [out], { maxBuffer: 1e8 })), bad = []; let n = 0;
const same = (what, a, b, slack = 1) => { n++; if (!(Math.abs(a - b) <= slack)) bad.push(`${what}: the engine ${a}, the second way ${b}`); };
const loan = 1400000, i = 0.0936 / 12, wait = 3; // the case: 9.36% a year, three months before the first EMI
for (const c of [f.before, f.after]) {
  const k = c.tenure - wait, emi = loan * i * (1 + i) ** k / ((1 + i) ** k - 1); same(`${c.tenure} EMI`, c.emi, emi);
  let owe = loan, interest = loan * i * wait; for (let m = 0; m < k; m++) { const t = owe * i; interest += t; owe -= emi - t; } same(`${c.tenure} loan ends`, owe, 0); same(`${c.tenure} interest`, c.interest, interest);
  same(`${c.tenure} interest before sales`, c.cost.interest, loan * i * wait); same(`${c.tenure} cost`, c.cost.total, c.cost.building + c.cost.machinery + c.cost.interest + c.cost.fee + c.cost.margin); same(`${c.tenure} means`, c.loan + c.promoter, c.cost.total, 0);
  let left = loan; c.years.forEach((y, j) => { const full = (2000 * 280 + 1400 * 360) * 12, due = Math.min(12, k - 12 * j); let tl = 0; for (let m = 0; m < due; m++) { const t = left * i; tl += t; left -= emi - t; }
    same(`${c.tenure} ${y.fy} sales`, y.sales, full * y.utilisation / 100); same(`${y.fy} loan interest`, y.tlInterest, tl); const pbt = y.sales * 0.38 - y.fixed - y.depreciation - y.preliminary - tl - y.wcInterest - y.fee; same(`${c.tenure} ${y.fy} profit`, y.pat, pbt - y.tax, 2);
    same(`${c.tenure} ${y.fy} money for the loan`, y.available, y.pat + y.depreciation + y.preliminary + tl - 25000 * 12, 3); same(`${c.tenure} ${y.fy} due`, y.service, emi * due, 2); same(`${y.fy} DSCR`, y.dscr, y.available / y.service, 0.001); same(`${c.tenure} ${y.fy} balance sheet`, y.assets, y.owed, 0); });
  same(`${c.tenure} cash, first year`, c.years[0].cash, c.years[0].available - c.years[0].service, 1); c.emis = Math.floor(c.years[0].available / c.emi); delete c.raw; delete c.last;
}
if (f.before.emis !== 10 || f.after.emis !== 24 || f.before.years[0].cash !== -113812 || !/^Misses 3 of 8/.test(f.before.missed) || f.after.missed || f.before.ways.length !== 5) bad.push('the story no longer fits the case');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
writeFileSync(new URL('../src/thread/figures.json', import.meta.url), JSON.stringify(f, null, 1) + '\n'); console.log(`${n} figures agree both ways; figures.json written`);
