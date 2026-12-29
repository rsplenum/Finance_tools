/**
 * The break-even calculator (AIO3, /break-even/): one business by its unit, and the three levels of output it passes on the
 * way up: cash costs covered, depreciation covered, loan instalments covered. The capacity line shows today's output against
 * them. Every figure is engine/break-even.ts's `threeBreakEvens`.
 */
import { threeBreakEvens } from '../../../engine/break-even';
import { inr } from '../../../engine/util';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Go } from './workbench';
import { useBench, type Case, type SnapRow } from './use-bench';

type K = 'price' | 'by' | 'variable' | 'margin' | 'sold' | 'capacity' | 'fixed' | 'depreciation' | 'instalments';
const KINDS = { price: 'amount', by: ['cost', 'margin'], variable: 'amount', margin: { min: 1, max: 95 }, sold: 'amount', capacity: 'amount', fixed: 'amount', depreciation: 'amount', instalments: 'amount' } as const;
const TYPED = ['price', 'variable', 'sold', 'capacity', 'fixed', 'depreciation', 'instalments'] as const;
const SAID = { price: 'the selling price', variable: 'the variable cost', sold: 'the units sold', capacity: 'the full capacity', fixed: 'the fixed cash costs', depreciation: 'the depreciation', instalments: 'the loan instalments' } as const;
const pct = (n: number) => `${n.toFixed(2)}%`;
const whole = (n: number) => rs(Math.round(n));

export default function ThreeBreakEvenBench({ start, who, rows, units, cta }: { start: Case<K>; who: string; rows: SnapRow[]; units: Record<string, string>; cta: string }) {
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows);
  const v = Object.fromEntries(TYPED.map((k) => [k, read(s[k])])) as Record<(typeof TYPED)[number], number | undefined>;
  const byMargin = s.by === 'margin', variable = byMargin ? (v.price === undefined ? undefined : v.price * (1 - Number(s.margin) / 100)) : v.variable;
  const missing = TYPED.filter((k) => (k === 'variable' ? !byMargin && v[k] === undefined : ['price', 'sold', 'capacity'].includes(k) ? !v[k] : v[k] === undefined)).map((k) => SAID[k]);
  const a = missing.length || variable === undefined ? undefined : threeBreakEvens({ price: v.price!, variable, sold: v.sold!, capacity: v.capacity!, fixedMonth: v.fixed!, depreciation: v.depreciation!, instalments: v.instalments! });
  // The unit's own name while the figures are one of the page's businesses; plain units once they are the reader's.
  const row = rows.find((r) => Object.entries(r.set).every(([k, x]) => (k === 'by' ? s.by === x : read(s[k as K]) === Number(x)))), many = units[row?.key ?? ''] ?? 'units';
  const levels = a ? [
    { id: 'cash', name: 'Cash break-even', l: a.cash },
    { id: 'accounting', name: 'Accounting break-even', l: a.accounting },
    { id: 'loan', name: 'Break-even with loan EMIs', l: a.loan }] : [];
  const top = a ? Math.max(100, a.soldPct, ...levels.map((x) => x.l.capacityPct)) : 100, over = a && a.loan.capacityPct > 100;
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Typed id="be-price" label="Selling price per unit" value={s.price} set={put('price')} bad={!v.price} />
        <Choice id="be-by" label="Cost entered as" value={s.by as 'cost' | 'margin'} items={[['cost', 'Cost per unit'], ['margin', 'Gross margin']]} set={put('by')} />
        {byMargin ? <Slider id="be-margin" label="Gross margin" shown={`${s.margin}% of the price`} spoken={`${s.margin}% of the price`} value={Number(s.margin)} min={1} max={95} set={(n) => put('margin')(Math.round(n))} />
          : <Typed id="be-variable" label="Variable cost per unit" value={s.variable} set={put('variable')} bad={v.variable === undefined} hint="Material, packing, piece wages and freight." />}
        <Typed id="be-sold" label="Monthly units sold" unit="units" value={s.sold} set={put('sold')} bad={!v.sold} />
        <Typed id="be-capacity" label="Full capacity per month" unit="units" value={s.capacity} set={put('capacity')} bad={!v.capacity} hint="Units the business can make or serve." />
        <Typed id="be-fixed" label="Monthly fixed cash costs" value={s.fixed} set={put('fixed')} bad={v.fixed === undefined} hint="Rent, salaries, electricity and other overheads." />
        <Typed id="be-dep" label="Annual depreciation" value={s.depreciation} set={put('depreciation')} bad={v.depreciation === undefined} />
        <Typed id="be-emi" label="Annual loan instalments" value={s.instalments} set={put('instalments')} bad={v.instalments === undefined} hint="Principal and interest; 0 with no loan." />
      </Controls>
      <div aria-live="polite" class="min-w-0">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type a figure such as 1.15 L or 1,15,000.</p>
          : !a ? <p class="text-ink">No break-even: the variable cost must be below the selling price, or each sale adds to the loss.</p> : <>
            <Headline label="Break-even with loan EMIs, % of capacity" value={pct(a.loan.capacityPct)} tone={a.loan.safetyPct >= 0 ? 'good' : 'bad'}
              badge={over ? 'More than full capacity' : a.loan.safetyPct >= 0 ? 'Sales cover the loan' : 'Sales do not cover the loan'} />
            <CapacityLine top={top} sold={a.soldPct} levels={levels.map((x) => ({ id: x.id, name: x.name, at: x.l.capacityPct }))} />
            <div class="mt-7 w-fit max-w-full overflow-x-auto rounded-card border border-line" tabindex={0} role="region" aria-label="The three break-evens">
              <table class="text-sm tabular-nums">
                <caption class="sr-only">Units, sales and margin of safety at each break-even</caption>
                <thead><tr class="border-b border-line text-ink-muted">{['Break-even', many === 'units' ? 'Monthly units sold' : `Monthly units sold (${many})`, 'Annual sales (₹)', 'Margin of safety (%)'].map((h, i) => <th key={i} scope="col" class={`px-2 py-2 align-bottom font-normal first:pl-3 last:pr-3 sm:px-4 ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
                <tbody>{levels.map((x) => <tr key={x.id} class="text-ink"><th scope="row" class="px-2 py-1.5 pl-3 text-left font-normal sm:px-4">{x.id === 'cash' ? 'Cash' : x.id === 'accounting' ? 'Accounting' : 'With loan EMIs'}</th>
                  {[inr(Math.ceil(x.l.unitsMonth - 1e-9)), inr(Math.round(x.l.sales)), x.l.safetyPct.toFixed(2)].map((t, i) => <td key={i} class={`whitespace-nowrap px-2 py-1.5 text-right last:pr-3 sm:px-4 ${i === 2 && x.l.safetyPct < 0 ? 'text-bad' : ''}`}>{t}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <p class="mt-4 text-sm text-ink">Each unit leaves a contribution of {whole(a.unit)}, {pct(a.pvPct)} of the price. {a.left >= 0
              ? `At today’s sales, ${whole(a.left)} per year is left after the loan instalments, before tax and drawings.`
              : `At today’s sales, the cash is ${whole(-a.left)} per year short of the loan instalments, before tax and drawings.`}</p>
            <Go href="/project-report/" cta={cta} />
          </>}
      </div>
    </Bench>
  );
}

/** Output from nil to full capacity: the three levels as marks on one line, today's sales as the filled wash. */
function CapacityLine({ top, sold, levels }: { top: number; sold: number; levels: { id: string; name: string; at: number }[] }) {
  const at = (n: number) => `${Math.min(100, (n / top) * 100)}%`, need = levels[2].at, short = sold < need;
  return (
    <figure class="mt-7 max-w-xl">
      <figcaption class="flex items-baseline justify-between gap-4 text-sm"><span class="text-ink">Capacity sold</span><span class={`font-semibold tabular-nums ${short ? 'text-bad' : 'text-ink'}`}>{pct(sold)}</span></figcaption>
      <div class="relative mt-1.5 h-9 rounded-md border border-line" aria-hidden="true">
        <div class={`absolute inset-y-0 left-0 rounded-l-md border-r ${short ? 'border-bad/60 bg-bad-tint' : 'border-ink/25 bg-good-tint'}`} style={{ width: at(sold) }} />
        {levels.map((l, i) => <div key={l.id} class={`absolute -inset-y-1 border-l-2 ${i === 2 ? 'border-ink' : 'border-dashed border-ink/50'}`} style={{ left: at(l.at) }} />)}
      </div>
      <ul class="mt-3 space-y-1 text-sm tabular-nums">
        {levels.map((l, i) => (
          <li key={l.id} class="flex items-baseline justify-between gap-4"><span class="inline-flex items-center gap-2 text-ink-muted"><span class={`h-3.5 border-l-2 ${i === 2 ? 'border-ink' : 'border-dashed border-ink/50'}`} aria-hidden="true" />{l.name}</span><span class="text-ink">{pct(l.at)}</span></li>
        ))}
      </ul>
    </figure>
  );
}
