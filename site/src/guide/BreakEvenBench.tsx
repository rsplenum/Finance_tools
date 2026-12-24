/**
 * The break-even workbench (/break-even/, RuleWorkbench.astro): Patil Namkeen's first full year in five boxes, the sales,
 * the variable cost's share, the fixed costs paid out, depreciation and the price; and beside them the break-even sales,
 * the cash break-even and the units a month, all from engine/break-even.ts. A row of the table under it sets the variable
 * cost; the address carries any change.
 */
import { useState } from 'preact/hooks';
import { breakEven } from '../../../engine/guide-schemes';
import { inr } from '../../../engine/util';
import type { Calc } from './report-guides';
import { read, num, rs } from './calc-parts';
import { Bench, Controls, Slider, Typed, Headline, Figures, Sum, SplitBar, Go, useSnap, useQuery } from './workbench';

type C = Extract<Calc, { kind: 'breakeven' }>;
interface S { sales: string; vc: number; cash: string; dep: string; price: string }
const pct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
const KEYS = ['sales', 'vc', 'cash', 'dep', 'price'] as const;

export default function BreakEvenBench({ calc: c, who, go }: { calc: C; who: string; go: { href: string; cta: string } }) {
  const nonCash = c.nonCash ?? 0;
  const start: S = { sales: inr(c.sales), vc: c.variablePct, cash: inr(c.fixed - nonCash), dep: inr(nonCash), price: inr(c.price) };
  const [s, setS] = useState<S>(start);
  const put = (k: keyof S) => (v: string | number) => setS((o) => ({ ...o, [k]: v }));
  const changed = KEYS.some((k) => s[k] !== start[k]);

  const sales = read(s.sales), cash = read(s.cash), dep = read(s.dep), price = read(s.price);
  const missing = [sales === undefined && 'the sales in a year', cash === undefined && 'the fixed costs paid in cash', dep === undefined && 'the depreciation', price === undefined && `the price of one ${c.unit}`].filter(Boolean) as string[];
  const b = missing.length ? undefined : breakEven({ sales: sales!, contribution: (sales! * (100 - s.vc)) / 100, fixed: cash! + dep!, cashFixed: cash!, price: price! });

  // The table's rows set the variable cost on the example's other figures; the row is marked while those stand.
  const onCase = s.sales === start.sales && s.cash === start.cash && s.dep === start.dep && s.price === start.price;
  useSnap(onCase ? String(s.vc) : undefined, (set) => setS({ sales: inr(Number(set.sales)), vc: Number(set.variablePct), cash: inr(Number(set.cash)), dep: inr(Number(set.nonCash)), price: inr(Number(set.price)) }));
  const query = changed ? new URLSearchParams(KEYS.map((k) => [k, String(s[k]).replace(/,/g, '')])).toString() : '';
  useQuery(query, (q) => setS((o) => {
    const n = { ...o };
    for (const k of KEYS) { const v = q.get(k); if (v === null) continue; if (k === 'vc') { const p = num(v); if (p !== undefined && p > 0 && p < 100) n.vc = p; } else if (read(v) !== undefined) n[k] = inr(read(v)!); }
    return n;
  }));

  const units = b?.units !== undefined ? Math.round(b.units / 12) : undefined;
  return (
    <Bench>
      <Controls who={who} changed={changed} reset={() => setS(start)}>
        <Typed id="be-sales" label="Sales in a year" value={s.sales} set={put('sales')} bad={sales === undefined} />
        <Slider id="be-vc" label="Variable costs" shown={`${s.vc}% of sales`} spoken={`${s.vc} percent of sales`} value={s.vc} min={30} max={95} set={(n) => put('vc')(Math.round(n))}
          hint="Raw material, packing and power: the costs that rise with each sale." />
        <Typed id="be-cash" label="Fixed costs paid in cash" value={s.cash} set={put('cash')} bad={cash === undefined} hint="Rent, wages and interest for the year." />
        <Typed id="be-dep" label="Depreciation" value={s.dep} set={put('dep')} bad={dep === undefined} hint="A non-cash cost: the machines were paid for when they were bought." />
        <Typed id="be-price" label={`Price of one ${c.unit}`} value={s.price} set={put('price')} bad={price === undefined} />
      </Controls>

      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type an amount such as 12 L, 1.2 Cr or 12,00,000.</p>
          : !b ? <p class="text-ink">Not calculated: every figure must be above nil. Check the variable costs ({s.vc}%) and the fixed costs.</p> : <>
          <Headline label="Break-even sales" value={rs(Math.round(b.bepSales))} tone={b.safety >= 0 ? 'good' : 'bad'}
            badge={b.safety >= 0 ? `Breaks even at ${pct(b.bepPct)} of sales` : 'Sales fall short of break-even'} />
          <SplitBar sales={sales!} bep={b.bepSales} bepText={`Break-even ${rs(Math.round(b.bepSales))} of ${rs(Math.round(sales!))} sales`}
            safeText={`Margin of safety ${pct(b.safetyPct)}`} shortText={`Short by ${rs(Math.round(-b.safety))}`} />
          <Figures items={[
            ['Cash break-even', `${pct(b.cashBepPct)} of sales`],
            [`Break-even quantity a month`, units === undefined ? 'Not set' : `${inr(units)} ${c.many}`],
            ['Contribution margin', pct(b.pvPct)],
          ]} />
          <Sum name="Break-even sales" op="÷" terms={[`fixed costs ${rs(Math.round(cash! + dep!))}`, `contribution margin ${pct(b.pvPct)}`]} result={rs(Math.round(b.bepSales))} />
          <Go href={go.href} cta={go.cta} />
        </>}
      </div>
    </Bench>
  );
}
