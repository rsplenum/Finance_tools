/**
 * The average against the lowest year (AIO3, /dscr/average-or-lowest/): five years of cash and debt service, typed or taken
 * from one of four loan patterns, and the DSCR read three ways: total cash ÷ total debt service, the mean of the yearly
 * ratios a spreadsheet's =AVERAGE() gives, and the lowest year. Every figure is engine/dscr-years.ts's `dscrOver`.
 */
import { useState } from 'preact/hooks';
import { dscrOver } from '../../../engine/dscr-years';
import { inr } from '../../../engine/util';
import { ratio } from '../worked/Mend';
import { read, rs } from './calc-parts';
import { Bench, Controls, Choice, Headline, Figures, Go, inFull, useSnap, useQuery } from './workbench';
import { RatioBar } from './bars';

type Row = { key: string; name: string; set: Record<string, number | string> };
const YEARS = [1, 2, 3, 4, 5], KEYS = YEARS.flatMap((y) => [`c${y}`, `d${y}`]);
const whole = (n: number) => rs(Math.round(n));

export default function YearsBench({ rows, first, who, level, average, go }: { rows: Row[]; first: string; who: string; level: number; average: number; go: { href: string; cta: string } }) {
  const of = (x: Record<string, number | string>) => Object.fromEntries(KEYS.map((k) => [k, inr(Number(x[k]))])) as Record<string, string>;
  const start = of(rows.find((r) => r.key === first)!.set);
  const [s, setS] = useState(start), [typing, setTyping] = useState('');
  const same = (a: Record<string, string>, b: Record<string, string>) => KEYS.every((k) => read(a[k]) !== undefined && read(a[k]) === read(b[k]));
  const on = rows.find((r) => same(of(r.set), s))?.key, changed = !same(s, start);
  useSnap(on, (set) => setS((o) => ({ ...o, ...Object.fromEntries(KEYS.filter((k) => k in set).map((k) => [k, inr(Number(set[k]))])) })));
  useQuery(changed ? new URLSearchParams(KEYS.map((k) => [k, String(read(s[k]) ?? '')]).filter(([, v]) => v)).toString() : '', (q) => setS((o) => {
    const n = { ...o };
    for (const k of KEYS) { const t = q.get(k); if (t !== null && read(t) !== undefined) n[k] = inr(read(t)!); }
    return n;
  }));
  const missing = YEARS.flatMap((y) => [read(s[`c${y}`]) === undefined && `year ${y}’s cash available`, read(s[`d${y}`]) === undefined && `year ${y}’s debt service`]).filter(Boolean) as string[];
  const a = missing.length ? undefined : dscrOver(YEARS.map((y) => ({ cash: read(s[`c${y}`])!, due: read(s[`d${y}`])! })), level);
  const low = a ? a.at + 1 : 0, okAverage = a && a.average >= average, okLow = a && a.lowest >= level, scale = a ? Math.max(...a.years.map((x) => x ?? 0), average) * 1.08 : 1;
  const box = (k: string, label: string) => (
    <td class="px-1 py-1"><span class={`flex items-center rounded-control border bg-field focus-within:border-ink ${read(s[k]) === undefined ? 'border-bad' : 'border-edge'}`}>
      <input id={`yr-${k}`} data-calc-in={`yr-${k}`} aria-label={label} inputMode="decimal" aria-invalid={read(s[k]) === undefined || undefined} class="w-full min-w-0 bg-transparent px-2 py-2.5 text-right text-ink tabular-nums outline-none"
        value={typing === k ? s[k] : inFull(s[k])} onInput={(e) => { setTyping(k); const v = e.currentTarget.value; setS((o) => ({ ...o, [k]: v })); }} onBlur={() => setTyping('')} />
    </span></td>
  );
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={() => setS(start)}>
        <Choice id="yr-case" label="Loan pattern" value={on ?? ''} items={rows.map((r) => [r.key, r.name])} set={(k) => setS(of(rows.find((r) => r.key === k)!.set))} />
        <table class="mt-3 w-full table-fixed">
          <caption class="pb-1 text-left text-base font-medium text-ink">Yearly figures</caption>
          <thead><tr class="text-sm text-ink-muted"><th scope="col" class="w-10 py-1 text-left align-bottom font-normal">Year</th><th scope="col" class="px-1 py-1 text-right align-bottom font-normal">Cash available (₹)</th><th scope="col" class="px-1 py-1 text-right align-bottom font-normal">Debt service (₹)</th></tr></thead>
          <tbody>{YEARS.map((y) => <tr key={y}><th scope="row" class="text-left font-normal text-ink tabular-nums">{y}</th>{box(`c${y}`, `Year ${y} cash available in rupees`)}{box(`d${y}`, `Year ${y} debt service in rupees`)}</tr>)}</tbody>
        </table>
        <p class="mt-2 text-sm text-ink-muted">Cash available is profit after tax, with depreciation and term-loan interest added back. Debt service is principal and interest.</p>
      </Controls>
      <div aria-live="polite" class="min-w-0">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type an amount such as 21 L or 21,00,000, or 0 for none.</p>
          : !a ? <p class="text-ink">Not calculated: at least one year must have debt service, and no debt service can be below nil.</p> : <>
            <Headline label={`Lowest DSCR, year ${low}`} value={ratio(a.lowest, level)} tone={okLow ? 'good' : 'bad'}
              badge={okLow && okAverage ? 'Average and lowest both pass' : okAverage ? 'Average passes, lowest year does not' : okLow ? 'Lowest year passes, average does not' : 'Neither passes'} />
            <Figures items={[['Average DSCR', ratio(a.average, average)], ['Mean of yearly DSCRs', ratio(a.mean, average)], ['Total cash ÷ total debt service', `${whole(a.cash)} ÷ ${whole(a.due)}`]]} />
            {Math.abs(a.mean - a.average) >= 0.005 && <p class="mt-4 text-sm text-ink">A spreadsheet’s =AVERAGE() gives {ratio(a.mean, average)}, {Math.abs(a.mean - a.average).toFixed(2)} {a.mean > a.average ? 'above' : 'below'} the average on totals, because it gives a year with small instalments the same weight as a year with full ones.</p>}
            <figure class="mt-6 max-w-xl space-y-3">
              <figcaption class="flex items-center gap-2 text-sm text-ink-muted"><span class="h-4 border-l-2 border-dashed border-ink/60" aria-hidden="true" />The dashed line is {level.toFixed(2)}, the minimum banks commonly ask for in any year.</figcaption>
              {a.years.map((x, i) => (x === undefined ? <p key={i} class="text-sm text-ink-muted">Year {i + 1}: no debt service, not counted</p>
                : <RatioBar key={i} name={`Year ${i + 1}`} shown={ratio(x, level)} value={x} level={level} scale={scale} />))}
            </figure>
            <p class="mt-5 text-sm text-ink">{okLow ? `Year ${low} has the lowest DSCR, and its cash is still ${whole(a.spare)} more than a DSCR of ${level.toFixed(2)} needs.`
              : `To reach ${level.toFixed(2)}, year ${low} needs ${whole(a.moreCash)} more cash, or debt service ${a.cutPct.toFixed(1)}% lower.`}</p>
            <Go href={go.href} cta={go.cta} />
          </>}
      </div>
    </Bench>
  );
}
