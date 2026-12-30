/**
 * The loan against property guide's calculator (SEO2c), the page's own case filled
 * in, every figure open to change. Each figure is the eligibility's, by its own rules and its second check
 * (engine/eligibility-check.ts, through engine/guide-more.ts); this island reads the boxes and prints what comes back.
 */
import { useState } from 'preact/hooks';
import { propertyLoan, type LoanFit } from '../../../engine/guide-more';
import { inr } from '../../../engine/util';
import type { Calc } from './report-guides';
import { Box, Out, Shell, rs, read, num } from './calc-parts';

const years = (m: number) => `${Math.floor(m / 12)} years${m % 12 ? ` ${m % 12} months` : ''}`;
const NONE = 'These figures give no loan. Type amounts as 85,000 or 1.2 L, and the ages, rate and margin as numbers. The income must be more than the existing EMIs.';

function Result({ f, what }: { f?: LoanFit; what: string }) {
  if (!f) return <p class="text-ink">{NONE}</p>;
  return (<>
    <Out items={[['Maximum loan', rs(f.largest), true], ['EMI', rs(f.emi)], ['Tenure', years(f.months)]]} />
    <p class="mt-4 text-sm text-ink-muted">{f.limit === 'property' ? `The income supports a loan of ${rs(f.carries)}, but a bank can lend at most ${rs(f.cap)} against the ${what}, so the loan is ${rs(f.largest)}.` : `A bank can lend up to ${rs(f.cap)} against the ${what}, but the income supports only ${rs(f.largest)}, so that is the loan.`}</p>
  </>);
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
      <Box id="running" label="Existing EMIs per month" value={v[3]} set={set(3)} bad={run === undefined} />
      <Box id="age" label="Age" value={v[4]} set={set(4)} bad={age === undefined} unit="years" />
      <Box id="rate" label="Interest rate p.a." value={v[5]} set={set(5)} bad={rate === undefined} unit="%" />
      <Box id="years" label="Tenure" value={v[6]} set={set(6)} bad={yrs === undefined} unit="years" />
      <Box id="value" label="Property’s value" value={v[7]} set={set(7)} bad={val === undefined} />
      <Box id="margin" label="Bank’s margin" value={v[8]} set={set(8)} bad={m === undefined} unit="%" />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5"><Result f={f} what="property" /></div>
  </Shell>);
}

export default function EligCalc({ calc, who }: { calc: Extract<Calc, { kind: 'elig-lap' }>; who: string }) {
  return <Property c={calc} who={who} />;
}
