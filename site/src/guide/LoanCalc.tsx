/**
 * The prepayment guide's calculator and the three-ways guide's (SEO2c): the page's own case filled in, every figure open
 * to change. Each figure is the repayment schedule's, worked again by the closed forms in engine/guide-more.ts; this
 * island reads the boxes and prints what comes back.
 */
import { useState } from 'preact/hooks';
import { prepayment, threeWays } from '../../../engine/guide-more';
import { inr } from '../../../engine/util';
import type { Calc } from './report-guides';
import { Box, Out, Shell, rs, read, num } from './calc-parts';

function Prepay({ c, who }: { c: Extract<Calc, { kind: 'prepay' }>; who: string }) {
  const seed = [inr(c.amount), String(c.ratePct), String(c.years), inr(c.lump), String(c.at)];
  const [a, setA] = useState(seed[0]), [r, setR] = useState(seed[1]), [y, setY] = useState(seed[2]), [l, setL] = useState(seed[3]), [k, setK] = useState(seed[4]);
  const vals = [a, r, y, l, k], changed = vals.some((x, i) => x !== seed[i]);
  const an = read(a), rn = num(r), yn = num(y), ln = read(l), kn = num(k);
  const p = an === undefined || rn === undefined || yn === undefined || ln === undefined || kn === undefined ? undefined : prepayment(an, rn, yn, c.start, kn, ln);
  return (<Shell head="Calculate the prepayment" who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-3">
      <Box id="amount" label="Loan" value={a} set={setA} bad={an === undefined} />
      <Box id="rate" label="Rate a year" value={r} set={setR} bad={rn === undefined} unit="%" />
      <Box id="years" label="Tenure" value={y} set={setY} bad={yn === undefined} unit="years" />
      <Box id="lump" label="Prepaid" value={l} set={setL} bad={ln === undefined} />
      <Box id="at" label="Prepaid with instalment" value={k} set={setK} bad={kn === undefined} unit="no." />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!p ? <p class="text-ink">Type the loan and the prepayment as 40 L or 5,00,000, the rate as 8.5, the tenure in years, and the instalment the prepayment goes with as a number below the last; the prepayment must be less than the balance then.</p> : (<>
        <Out items={[['Interest saved, shorter tenure', rs(p.sooner.saves), true], ['Instalments saved', String(p.sooner.fewer)], ['EMI now', rs(p.emi)]]} />
        <div class="mt-4"><Out items={[['Interest saved, lower EMI', rs(p.smaller.saves), true], ['New EMI, same tenure', rs(p.smaller.emi)], ['Balance before the prepayment', rs(p.balance)]]} /></div>
      </>)}
    </div>
  </Shell>);
}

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

export default function LoanCalc({ calc, who }: { calc: Extract<Calc, { kind: 'prepay' | 'ways' }>; who: string }) {
  return calc.kind === 'prepay' ? <Prepay c={calc} who={who} /> : <Ways c={calc} who={who} />;
}
