/**
 * The eligibility guides' calculator (SEO2c): a salary's home loan and a loan against property, the page's own case filled
 * in, every figure open to change. Each figure is the eligibility's, by its own rules and its second check
 * (engine/eligibility-check.ts, through engine/guide-more.ts); this island reads the boxes and prints what comes back.
 */
import { useState } from 'preact/hooks';
import { salaryLoan, propertyLoan, type LoanFit } from '../../../engine/guide-more';
import { inr } from '../../../engine/util';
import type { Calc } from './report-guides';
import { Box, Out, Shell, rs, read, num } from './calc-parts';

const years = (m: number) => `${Math.floor(m / 12)} years${m % 12 ? ` ${m % 12} months` : ''}`;
const NONE = 'These figures give no loan. Type amounts as 85,000 or 1.2 L, and the ages, rate and margin as numbers. The income must be more than the EMIs already running.';

function Result({ f, what }: { f?: LoanFit; what: string }) {
  if (!f) return <p class="text-ink">{NONE}</p>;
  return (<>
    <Out items={[['Maximum loan', rs(f.largest), true], ['EMI', rs(f.emi)], ['Tenure', years(f.months)]]} />
    <p class="mt-4 text-sm text-ink-muted">{f.limit === 'property' ? `The ${what}’s limit, ${rs(f.cap)}, sets the loan; the income would repay ${rs(f.carries)}.` : `The income sets the loan; the ${what}’s limit is ${rs(f.cap)}.`}</p>
  </>);
}

function Salary({ c, who }: { c: Extract<Calc, { kind: 'elig-salary' }>; who: string }) {
  const seed = [inr(c.gross), inr(c.deductions), inr(c.running), String(c.age), String(c.retireAge), String(c.ratePct), inr(c.value), String(c.marginPct)];
  const [v, setV] = useState(seed), set = (i: number) => (x: string) => setV(v.map((o, j) => (j === i ? x : o)));
  const changed = v.some((x, i) => x !== seed[i]);
  const g = read(v[0]), d = read(v[1]), run = read(v[2]), age = num(v[3]), ret = num(v[4]), rate = num(v[5]), val = read(v[6]), m = num(v[7]);
  const all = [g, d, run, age, ret, rate, val, m];
  const f = all.every((x) => x !== undefined) ? salaryLoan({ gross: g!, deductions: d!, running: run!, age: age!, retireAge: ret!, ratePct: rate!, value: val!, marginPct: m!, today: c.today }) : undefined;
  return (<Shell head="Calculate the loan on a salary" who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <Box id="gross" label="Gross salary a month" value={v[0]} set={set(0)} bad={g === undefined} />
      <Box id="deductions" label="Deductions on the salary slip" value={v[1]} set={set(1)} bad={d === undefined} />
      <Box id="running" label="EMIs running a month" value={v[2]} set={set(2)} bad={run === undefined} />
      <Box id="rate" label="Rate a year" value={v[5]} set={set(5)} bad={rate === undefined} unit="%" />
      <Box id="age" label="Age" value={v[3]} set={set(3)} bad={age === undefined} unit="years" />
      <Box id="retire" label="Retirement age" value={v[4]} set={set(4)} bad={ret === undefined} unit="years" />
      <Box id="value" label="Price of the home" value={v[6]} set={set(6)} bad={val === undefined} />
      <Box id="margin" label="Lender’s margin" value={v[7]} set={set(7)} bad={m === undefined} unit="%" />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5"><Result f={f} what="home" /></div>
  </Shell>);
}

function Property({ c, who }: { c: Extract<Calc, { kind: 'elig-lap' }>; who: string }) {
  const seed = [inr(c.profit), inr(c.depreciation), inr(c.tax), inr(c.running), String(c.age), String(c.ratePct), String(c.years), inr(c.value), String(c.marginPct)];
  const [v, setV] = useState(seed), set = (i: number) => (x: string) => setV(v.map((o, j) => (j === i ? x : o)));
  const changed = v.some((x, i) => x !== seed[i]);
  const p = read(v[0]), dep = read(v[1]), tax = read(v[2]), run = read(v[3]), age = num(v[4]), rate = num(v[5]), yrs = num(v[6]), val = read(v[7]), m = num(v[8]);
  const all = [p, dep, tax, run, age, rate, yrs, val, m];
  const f = all.every((x) => x !== undefined) ? propertyLoan({ profit: p!, depreciation: dep!, tax: tax!, running: run!, age: age!, ratePct: rate!, years: yrs!, value: val!, marginPct: m!, today: c.today }) : undefined;
  return (<Shell head="Calculate the loan against property" who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-3">
      <Box id="profit" label="Profit, last return" value={v[0]} set={set(0)} bad={p === undefined} />
      <Box id="depreciation" label="Depreciation" value={v[1]} set={set(1)} bad={dep === undefined} />
      <Box id="tax" label="Income tax" value={v[2]} set={set(2)} bad={tax === undefined} />
      <Box id="running" label="EMIs running a month" value={v[3]} set={set(3)} bad={run === undefined} />
      <Box id="age" label="Age" value={v[4]} set={set(4)} bad={age === undefined} unit="years" />
      <Box id="rate" label="Rate a year" value={v[5]} set={set(5)} bad={rate === undefined} unit="%" />
      <Box id="years" label="Tenure" value={v[6]} set={set(6)} bad={yrs === undefined} unit="years" />
      <Box id="value" label="Property’s value" value={v[7]} set={set(7)} bad={val === undefined} />
      <Box id="margin" label="Lender’s margin" value={v[8]} set={set(8)} bad={m === undefined} unit="%" />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5"><Result f={f} what="property" /></div>
  </Shell>);
}

export default function EligCalc({ calc, who }: { calc: Extract<Calc, { kind: 'elig-salary' | 'elig-lap' }>; who: string }) {
  return calc.kind === 'elig-salary' ? <Salary c={calc} who={who} /> : <Property c={calc} who={who} />;
}
