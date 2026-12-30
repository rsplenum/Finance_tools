/**
 * The ISCR and DSCR calculator (/dscr/iscr/, Gate 2): one year in four boxes, the operating profit, depreciation, interest
 * and principal, with the tax rate under one closed More options. Beside them both ratios with their level, and the
 * year's cash drawn on one scale over what each ratio asks it to cover, so a heavy principal shows where it bites. Every
 * figure is engine/cover.ts's `yearCover`. A row of the table under it moves the principal alone.
 */
import { useState } from 'preact/hooks';
import { yearCover } from '../../../engine/cover';
import { inr } from '../../../engine/util';
import { MoreOptions } from '../fields';
import { ratio } from '../worked/Mend';
import { read, num, rs } from './calc-parts';
import { Bench, Controls, Typed, Headline, Figures, Go, useSnap, useQuery } from './workbench';
import { AmountBar } from './bars';

interface S { pbdit: string; dep: string; int: string; prin: string; tax: string }
const KEYS = ['pbdit', 'dep', 'int', 'prin', 'tax'] as const;
const whole = (n: number) => rs(Math.round(n));
export interface IscrStart { pbdit: number; depreciation: number; interest: number; principal: number }

export default function IscrBench({ start: c, who, rows, norm, level, tax: assumed, go }: {
  start: IscrStart; who: string; rows: { key: string; set: Record<string, number | string> }[];
  norm: { from: number; to: number }; level: number; tax: { pct: number; reason: string }; go: { href: string; cta: string };
}) {
  const of = (x: Record<string, number | string>): S => ({ pbdit: inr(Number(x.pbdit)), dep: inr(Number(x.depreciation)), int: inr(Number(x.interest)), prin: inr(Number(x.principal)), tax: String(assumed.pct) });
  const start = of({ ...c });
  const [s, setS] = useState<S>(start);
  const put = (k: keyof S) => (v: string) => setS((o) => ({ ...o, [k]: v }));
  const changed = KEYS.some((k) => s[k] !== start[k]);

  const pbdit = read(s.pbdit), dep = read(s.dep), int = read(s.int), prin = read(s.prin), tax = num(s.tax);
  const missing = [pbdit === undefined && 'the operating profit', dep === undefined && 'the depreciation', int === undefined && 'the interest',
    prin === undefined && 'the principal', tax === undefined && 'the tax rate'].filter(Boolean) as string[];
  const y = missing.length ? undefined : yearCover({ pbdit: pbdit!, depreciation: dep!, interest: int!, principal: prin!, taxPct: tax! });

  const on = rows.find((r) => { const x = of(r.set); return KEYS.every((k) => x[k] === s[k]); })?.key;
  useSnap(on, (set) => setS(of(set)));
  const query = changed ? new URLSearchParams(KEYS.map((k) => [k, s[k].replace(/,/g, '')])).toString() : '';
  useQuery(query, (q) => setS((o) => {
    const n = { ...o };
    for (const k of KEYS) { const v = q.get(k); if (v === null) continue; if (k === 'tax') { if (num(v) !== undefined) n.tax = String(num(v)); } else if (read(v) !== undefined) n[k] = inr(read(v)!); }
    return n;
  }));

  const from = norm.from.toFixed(1), to = norm.to.toFixed(1);
  const i = y?.iscr, d = y?.dscr;
  const scale = y ? Math.max(pbdit!, y.cash, y.service, 1) : 1, left = y ? y.cash - y.service : 0;
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={() => setS(start)}>
        <Typed id="is-pbdit" label="Annual operating profit (PBDIT)" value={s.pbdit} set={put('pbdit')} bad={pbdit === undefined} hint="Profit before depreciation, interest and tax." />
        <Typed id="is-dep" label="Depreciation" value={s.dep} set={put('dep')} bad={dep === undefined} />
        <Typed id="is-int" label="Annual interest" value={s.int} set={put('int')} bad={int === undefined} hint="On every loan of the business." />
        <Typed id="is-prin" label="Annual principal repayment" value={s.prin} set={put('prin')} bad={prin === undefined} hint="The principal repaid in the year, without the interest. Type 0 in an interest-only year." />
        <MoreOptions what="the tax rate" class="-mt-px">
          <Typed id="is-tax" label="Income tax rate" unit="%" value={s.tax} set={put('tax')} bad={tax === undefined} hint={`${assumed.pct}% is assumed: a firm’s tax of 30% and the 4% cess on it. Type your own rate if it differs.`} />
        </MoreOptions>
      </Controls>

      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type an amount such as 12 L, 1.2 Cr or 12,00,000.</p>
          : !y ? <p class="text-ink">Not calculated: no amount can be below nil and the tax rate must be under 100%. Check those figures.</p> : <>
          <div class="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <Headline label="ISCR" value={i === undefined ? 'No interest' : ratio(i, norm.from)} tone={i === undefined ? 'plain' : i >= norm.from ? 'good' : 'bad'}
              badge={i === undefined ? 'No interest this year' : i < norm.from ? `Below the usual ${from} to ${to}` : i <= norm.to ? `Within the usual ${from} to ${to}` : `Above the usual ${from} to ${to}`} />
            <Headline label="DSCR" value={d === undefined ? 'Nothing due' : ratio(d, level)} tone={d === undefined ? 'plain' : d >= level ? 'good' : 'bad'}
              badge={d === undefined ? 'No instalment this year' : d >= level ? `At or above ${level.toFixed(2)}` : d < 1 ? 'Cash does not cover the instalments' : `Below the ${level.toFixed(2)} banks commonly ask for`} />
          </div>
          <figure class="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <figcaption class="sr-only">The year’s cash compared with what ISCR and DSCR each cover</figcaption>
            <div class="space-y-3">
              <AmountBar name="Operating profit" parts={[{ name: 'Operating profit', value: pbdit!, wash: 'cash' }]} scale={scale} />
              <AmountBar name="Interest" parts={[{ name: 'Interest', value: int!, wash: 'interest' }]} scale={scale} />
            </div>
            <div class="space-y-3">
              <AmountBar name="Cash after tax" parts={[{ name: 'Cash after tax', value: y.cash, wash: 'cash' }]} scale={scale} />
              <AmountBar name="Interest and principal" parts={[{ name: 'Interest', value: int!, wash: 'interest' }, { name: 'Principal', value: prin!, wash: 'principal' }]} scale={scale} />
            </div>
          </figure>
          <Figures items={[['ISCR on EBIT', y.iscrEbit === undefined ? 'No interest' : ratio(y.iscrEbit, norm.from)], ['Income tax', whole(y.tax)], [left >= 0 ? 'Cash left after instalments' : 'Shortfall for instalments', whole(Math.abs(left))]]} />
          <Go href={go.href} cta={go.cta} />
        </>}
      </div>
    </Bench>
  );
}
