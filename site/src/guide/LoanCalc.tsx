/**
 * The three-ways guide's calculator (SEO2c): the page's own case filled in, every figure open
 * to change. Each figure is the repayment schedule's, worked again by the closed forms in engine/guide-more.ts; this
 * island reads the boxes and prints what comes back.
 */
import { useState } from 'preact/hooks';
import { threeWays } from '../../../engine/guide-more';
import { inr } from '../../../engine/util';
import type { Calc } from './report-guides';
import { Box, Out, Shell, rs, read, num } from './calc-parts';

function Ways({ c, who }: { c: Extract<Calc, { kind: 'ways' }>; who: string }) {
  const seed = [inr(c.amount), String(c.ratePct), String(c.years), String(c.flatPct)];
  const [a, setA] = useState(seed[0]), [r, setR] = useState(seed[1]), [y, setY] = useState(seed[2]), [f, setF] = useState(seed[3]);
  const vals = [a, r, y, f], changed = vals.some((x, i) => x !== seed[i]);
  const an = read(a), rn = num(r), yn = num(y), fn = num(f);
  const w = an === undefined || rn === undefined || yn === undefined || fn === undefined ? undefined : threeWays(an, rn, yn, c.start, fn);
  return (<Shell head="Compare the three methods" who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <Box id="amount" label="Loan" value={a} set={setA} bad={an === undefined} />
      <Box id="years" label="Tenure" value={y} set={setY} bad={yn === undefined} unit="years" />
      <Box id="rate" label="Rate on the reducing balance" value={r} set={setR} bad={rn === undefined} unit="%" />
      <Box id="flat" label="Flat rate" value={f} set={setF} bad={fn === undefined} unit="%" />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!w ? <p class="text-ink">Type the loan as 12 L or 12,00,000, the rates as 10 and 5.5, and the tenure in years.</p> : (
        <Out items={[['EMI', rs(w.emi.emi), true], ['Equal principal', `${rs(w.principal.first)} to ${rs(w.principal.last)}`], ['Flat-rate EMI', rs(w.flat.emi)],
          ['Interest, one EMI', rs(w.emi.interest)], ['Interest, equal principal', rs(w.principal.interest)], ['Flat rate’s reducing-balance equivalent', `${w.flat.onBalancePct.toFixed(2)}%`]]} />
      )}
    </div>
  </Shell>);
}

export default function LoanCalc({ calc, who }: { calc: Extract<Calc, { kind: 'ways' }>; who: string }) {
  return <Ways c={calc} who={who} />;
}
