/**
 * The gross to net DSCR calculator (/dscr/gross-and-net/, Gate 2): a year's operating profit and instalments, and the four
 * things a lender takes off, each typed in rupees and each with a switch. Beside them the DSCR after every step, as bars
 * against the level, so the drop from gross to net shows where it falls. Every figure is engine/cover.ts's `coverSteps`.
 */
import { useState } from 'preact/hooks';
import { CLAIMS, coverSteps, type Claim } from '../../../engine/cover';
import { inr } from '../../../engine/util';
import { ratio } from '../worked/Mend';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Pills, Headline, Figures, Go, useSnap, useQuery } from './workbench';
import { RatioBar } from './bars';

export interface NetStart { pbdit: number; other: number; service: number; tax: number; drawings: number; runningMonth: number }
interface S { pbdit: string; service: string; other: string; tax: string; drawings: string; runningMonth: string; on: Claim[] }
const KEYS = ['pbdit', 'service', 'other', 'tax', 'drawings', 'runningMonth'] as const;
const PILL: Record<Claim, string> = { other: 'Other income', tax: 'Income tax', drawings: 'Drawings', running: 'Existing EMIs' };
const STEP: Record<Claim | 'gross', string> = { gross: 'Gross DSCR', other: 'Without other income', tax: 'After income tax', drawings: 'After drawings', running: 'With existing EMIs' };
const whole = (n: number) => rs(Math.round(n));
const onOf = (t: string) => CLAIMS.filter((c) => t.split('-').includes(c));

export default function NetBench({ start: c, who, rows, level, go }: { start: NetStart; who: string; rows: { key: string; set: Record<string, number | string> }[]; level: number; go: { href: string; cta: string } }) {
  const of = (x: Record<string, number | string>): S => ({ ...(Object.fromEntries(KEYS.map((k) => [k, inr(Number(x[k]))])) as Omit<S, 'on'>), on: onOf(String(x.on)) });
  const start = of({ ...c, on: CLAIMS.join('-') });
  const [s, setS] = useState<S>(start);
  const put = (k: (typeof KEYS)[number]) => (v: string) => setS((o) => ({ ...o, [k]: v }));
  const same = (a: S, b: S) => KEYS.every((k) => a[k] === b[k]) && a.on.join() === b.on.join();
  const changed = !same(s, start);

  const v = Object.fromEntries(KEYS.map((k) => [k, read(s[k])])) as Record<(typeof KEYS)[number], number | undefined>;
  const missing = [v.pbdit === undefined && 'the operating profit', v.service === undefined && 'this loan’s instalments', v.other === undefined && 'the other income',
    v.tax === undefined && 'the income tax', v.drawings === undefined && 'the drawings', v.runningMonth === undefined && 'the existing EMIs'].filter(Boolean) as string[];
  const steps = missing.length ? undefined : coverSteps({ pbdit: v.pbdit!, other: v.other!, service: v.service!, tax: v.tax!, drawings: v.drawings!, running: v.runningMonth! * 12 }, s.on);
  const gross = steps?.[0], net = steps?.[steps.length - 1];

  const on = rows.find((r) => same(of(r.set), s))?.key;
  useSnap(on, (set) => setS(of(set)));
  const query = changed ? new URLSearchParams([...KEYS.map((k) => [k, s[k].replace(/,/g, '')]), ['on', s.on.join('-') || 'none']]).toString() : '';
  useQuery(query, (q) => setS((o) => {
    const n = { ...o };
    for (const k of KEYS) { const t = q.get(k); if (t !== null && read(t) !== undefined) n[k] = inr(read(t)!); }
    const t = q.get('on');
    if (t !== null) n.on = onOf(t);
    return n;
  }));

  const scale = steps ? Math.max(...steps.map((x) => x.dscr), level) * 1.08 : 1;
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={() => setS(start)}>
        <Typed id="nt-pbdit" label="Operating profit in the year" value={s.pbdit} set={put('pbdit')} bad={v.pbdit === undefined} hint="From the business’s own operations, before depreciation, interest and tax." />
        <Typed id="nt-service" label="This loan’s instalments in the year" value={s.service} set={put('service')} bad={v.service === undefined} hint="Interest and principal together." />
        <Pills label="Deducted in net DSCR" hint="Tap one to leave it out." items={CLAIMS.map((k) => ({ label: PILL[k], on: s.on.includes(k) }))}
          toggle={(i) => setS((o) => ({ ...o, on: CLAIMS.filter((k, j) => (j === i ? !o.on.includes(k) : o.on.includes(k))) }))} />
        <Typed id="nt-other" label="Non-operating income in the year" value={s.other} set={put('other')} bad={v.other === undefined} hint="Interest on deposits, rent, or the sale of an old machine." />
        <Typed id="nt-tax" label="Income tax for the year" value={s.tax} set={put('tax')} bad={v.tax === undefined} />
        <Typed id="nt-draw" label="Partners’ drawings in the year" value={s.drawings} set={put('drawings')} bad={v.drawings === undefined} />
        <Typed id="nt-run" label="Existing term-loan EMIs per month" value={s.runningMonth} set={put('runningMonth')} bad={v.runningMonth === undefined} />
      </Controls>

      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type an amount such as 6 L or 6,00,000, or 0 for none.</p>
          : !steps || !gross || !net ? <p class="text-ink">Not calculated: this loan’s instalments must be above nil, and no other amount can be below nil. Check those figures.</p> : <>
          <Headline label="Net DSCR" value={ratio(net.dscr, level)} tone={net.dscr >= level ? 'good' : 'bad'}
            badge={net.dscr >= level ? `At or above ${level.toFixed(2)}` : net.dscr < 1 ? 'Cash does not cover the instalments' : `Below the ${level.toFixed(2)} banks commonly ask for`} />
          <figure class="mt-6 space-y-3">
            <figcaption class="flex items-center gap-2 text-sm text-ink-muted"><span class="h-4 border-l-2 border-dashed border-ink/60" aria-hidden="true" />The dashed line is {level.toFixed(2)}, the minimum banks commonly ask for in any year.</figcaption>
            {steps.map((x) => <RatioBar key={x.id} name={STEP[x.id]} said={x.id === 'gross' ? undefined : `${x.id === 'running' ? '+' : '−'} ${whole(x.moves)}`} shown={ratio(x.dscr, level)} value={x.dscr} level={level} scale={scale} />)}
          </figure>
          <Figures items={[['Gross DSCR', ratio(gross.dscr, level)], ['Net cash available', whole(net.cash)], ['Instalments due', whole(net.service)]]} />
          <Go href={go.href} cta={go.cta} />
        </>}
      </div>
    </Bench>
  );
}
