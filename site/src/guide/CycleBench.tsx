/**
 * The cash cycle workbench (/cma/working-capital/, RuleWorkbench.astro, row 6a): the year's sales, the cost of sales and
 * the three days on the default path; growth, the sanctioned limit and the debtors past the lender's age limit under one
 * closed More options. Beside them the cycle drawn on one day axis (stock then debtors above, suppliers' credit below, the
 * stretch the business funds itself between), the cash tied up from the three balances, the extra cash growth needs, and
 * drawing power against the limit: every figure engine/cash-cycle.ts's. A row of the table under it sets the case; the
 * address carries any change, and the button carries the sales and the three days into the projections (carry.ts).
 */
import { useState } from 'preact/hooks';
import { cashCycle, cycleGrowth, drawingPower, DP_RULES } from '../../../engine/cash-cycle';
import { inr } from '../../../engine/util';
import { MoreOptions } from '../fields';
import { projHref } from '../projections/carry';
import type { Calc } from './report-guides';
import { read, num, rs } from './calc-parts';
import { Bench, Controls, Typed, Headline, Sum, Go, useSnap, useQuery } from './workbench';
import { dayWords } from './wc-cycle';

type C = Extract<Calc, { kind: 'cycle' }>;
interface S { sales: string; cost: string; stock: string; debtors: string; creditors: string; growth: string; limit: string; old: string }
const KEYS = ['sales', 'cost', 'stock', 'debtors', 'creditors', 'growth', 'limit', 'old'] as const;
const MONEY = new Set<keyof S>(['sales', 'limit', 'old']);
const whole = (n: number) => rs(Math.round(n));
const AGE = DP_RULES.debtorAgeDays;
const OWN = 'repeating-linear-gradient(135deg,transparent 0 5px,color-mix(in srgb,var(--color-ink) 18%,transparent) 5px 6px)';

/** One lane of the timeline: its name and its days beside it, and a bar from day `from` for `len` days on a scale of `end` days.
 * The bar carries no words, so a short one is never cut off. */
function Lane({ name, days, from, len, end, look, style }: { name: string; days: string; from: number; len: number; end: number; look: string; style?: Record<string, string> }) {
  return (
    <div class="grid gap-x-4 gap-y-1 sm:grid-cols-[14rem_minmax(0,1fr)] sm:items-center">
      <p class="flex justify-between gap-3 text-sm"><span class="text-ink-muted">{name}</span><span class="whitespace-nowrap font-medium text-ink tabular-nums">{days}</span></p>
      <div class="relative h-5" aria-hidden="true">
        {len > 0 && <div class={`absolute inset-y-0 rounded-md border ${look}`} style={{ left: `${(from / end) * 100}%`, width: `${(len / end) * 100}%`, ...style }} />}
      </div>
    </div>
  );
}

/** The cycle on one day axis: what the business waits for, what its suppliers carry, and what is left to fund. */
function Timeline({ stock, debtors, creditors, tiedUp }: { stock: number; debtors: number; creditors: number; /** Rupees still locked though the days are covered. */ tiedUp: boolean }) {
  const out = stock + debtors, end = Math.max(out, creditors, 1), own = out - creditors;
  const said = own > 0
    ? `Stock waits ${dayWords(stock)} and customers take ${dayWords(debtors)} to pay; suppliers wait ${dayWords(creditors)}. The business funds the other ${dayWords(own)} itself.`
    : `Stock waits ${dayWords(stock)} and customers take ${dayWords(debtors)} to pay; suppliers wait ${dayWords(creditors)}, as long as the whole cycle or longer.`;
  return (
    <figure class="mt-6 space-y-2">
      <figcaption class="sr-only">{said}</figcaption>
      <Lane name="Stock waits" days={dayWords(stock)} from={0} len={stock} end={end} look="border-marigold/60 bg-marigold/20" />
      <Lane name="Customers pay after" days={dayWords(debtors)} from={stock} len={debtors} end={end} look="border-accent/50 bg-accent/15" />
      <Lane name="Suppliers wait" days={dayWords(creditors)} from={0} len={creditors} end={end} look="border-line bg-ink/6" />
      {own > 0
        ? <Lane name="The business funds" days={dayWords(own)} from={creditors} len={own} end={end} look="border-ink/40" style={{ backgroundImage: OWN }} />
        : <div class="text-sm sm:pl-[15rem]">
          <p class="text-ink">Suppliers cover the whole cycle.</p>
          {tiedUp && <p class="mt-1 max-w-prose text-ink-muted">Even so, some cash stays tied up. Customers owe the selling price, profit included. Suppliers are owed only what the goods cost. The profit part of what customers owe has no supplier behind it, so the business funds it.</p>}
        </div>}
      <div class="flex justify-between text-xs text-ink-muted tabular-nums sm:ml-[15rem]" aria-hidden="true">
        <span>Day 0</span><span>Day {Math.round(end)}</span>
      </div>
    </figure>
  );
}

/** Drawing power against the limit, thin: the limit the track, drawing power the wash, a mark where the limit stops it. */
function DrawBar({ power, limit }: { power: number; limit: number }) {
  const end = Math.max(power, limit, 1), at = (n: number) => `${(n / end) * 100}%`;
  return (
    <div class="relative mt-2 h-3 rounded-full border border-line" style={{ width: at(limit) }} aria-hidden="true">
      <div class="absolute inset-y-0 left-0 rounded-full bg-accent/25" style={{ width: power >= limit ? '100%' : `${(power / limit) * 100}%` }} />
    </div>
  );
}

export default function CycleBench({ calc: c, who, rows, go }: { calc: C; who: string; rows: { key: string; set: Record<string, number | string> }[]; go: { cta: string } }) {
  const start: S = { sales: inr(c.sales), cost: String(c.costPct), stock: String(c.stockDays), debtors: String(c.debtorDays), creditors: String(c.creditorDays),
    growth: String(c.growthPct), limit: inr(c.limit), old: inr(c.oldDebtors) };
  const [s, setS] = useState<S>(start);
  const put = (k: keyof S) => (v: string) => setS((o) => ({ ...o, [k]: v }));
  const changed = KEYS.some((k) => s[k] !== start[k]);

  const sales = read(s.sales), cost = num(s.cost), sd = num(s.stock), dd = num(s.debtors), cd = num(s.creditors);
  const growth = num(s.growth), limit = read(s.limit), old = read(s.old);
  const missing = [sales === undefined && 'the sales in a year', cost === undefined && 'the cost of sales', sd === undefined && 'the stock days',
    dd === undefined && 'the debtor days', cd === undefined && 'the creditor days'].filter(Boolean) as string[];
  const x = missing.length ? undefined : { sales: sales!, costPct: cost!, stockDays: sd!, debtorDays: dd!, creditorDays: cd! };
  const cy = x && cashCycle(x);
  const g = x && cy && growth !== undefined && growth > 0 ? cycleGrowth(x, growth) : undefined;
  const dpNeeds = [limit === undefined && 'the sanctioned limit', old === undefined && `the debtors past ${AGE} days`].filter(Boolean) as string[];
  const dp = cy && !dpNeeds.length ? drawingPower({ stock: cy.stock, creditors: cy.creditors, debtors: cy.debtors, oldDebtors: old!, limit: limit! }) : undefined;

  const of = (set: Record<string, number | string>): S => ({ ...s, sales: inr(Number(set.sales)), cost: String(set.costPct), stock: String(set.stockDays), debtors: String(set.debtorDays),
    creditors: String(set.creditorDays), limit: inr(Number(set.limit)), old: inr(Number(set.oldDebtors)) });
  const on = rows.find((r) => { const y = of(r.set); return KEYS.every((k) => y[k] === s[k]); })?.key;
  useSnap(on, (set) => setS(of(set)));
  const query = changed ? new URLSearchParams(KEYS.map((k) => [k, s[k].replace(/,/g, '')])).toString() : '';
  useQuery(query, (q) => setS((o) => {
    const n = { ...o };
    for (const k of KEYS) {
      const v = q.get(k);
      if (v === null) continue;
      if (MONEY.has(k)) { if (read(v) !== undefined) n[k] = inr(read(v)!); } else if (num(v) !== undefined) n[k] = String(num(v));
    }
    return n;
  }));

  const frees = !!cy && cy.tied < 0;
  return (
    <Bench>
      <Controls who={who} changed={changed} reset={() => setS(start)}>
        <Typed id="cy-sales" label="Sales in a year" value={s.sales} set={put('sales')} bad={sales === undefined} />
        <Typed id="cy-cost" label="Cost of sales" unit="% of sales" value={s.cost} set={put('cost')} bad={cost === undefined}
          hint="What the goods sold cost the business: purchases and making, without its profit." />
        <Typed id="cy-stock" label="Stock days" unit="days" value={s.stock} set={put('stock')} bad={sd === undefined} hint="How long stock waits before it sells." />
        <Typed id="cy-debtors" label="Debtor days" unit="days" value={s.debtors} set={put('debtors')} bad={dd === undefined} hint="How long customers take to pay. Nil for a business paid in cash." />
        <Typed id="cy-creditors" label="Creditor days" unit="days" value={s.creditors} set={put('creditors')} bad={cd === undefined} hint="How long the business takes to pay its suppliers, counted on the cost of sales." />
        <MoreOptions what="growth, and drawing power against the limit" class="mt-2">
          <Typed id="cy-growth" label="Growth in sales" unit="%" value={s.growth} set={put('growth')} hint="Leave blank to skip the extra cash that growth needs." />
          <Typed id="cy-limit" label="Sanctioned cash credit limit" value={s.limit} set={put('limit')} bad={limit === undefined} />
          <Typed id="cy-old" label={`Debtors past ${AGE} days`} value={s.old} set={put('old')} bad={old === undefined} hint="Bills unpaid longer than this; the lender leaves them out of drawing power. Type 0 for none." />
        </MoreOptions>
      </Controls>

      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type the sales as 2.4 Cr or 2,40,00,000, the cost as a share of sales such as 80, and each count of days such as 45.</p>
          : !cy ? <p class="text-ink">Not worked out: the sales must be above nil, the cost of sales at most 100% and each count of days nil or more. Check those figures.</p> : <>
          <Headline label={frees ? 'Cash freed by supplier credit' : 'Cash tied up in trade'} value={whole(Math.abs(cy.tied))} tone="plain"
            badge={cy.days < 0 ? `Customers pay ${dayWords(-cy.days)} before suppliers are paid` : `${dayWords(cy.days)} cash cycle`} />
          <Timeline stock={x!.stockDays} debtors={x!.debtorDays} creditors={x!.creditorDays} tiedUp={cy.tied > 0} />
          {frees
            ? <Sum name="Cash freed" op="−" terms={[{ label: 'Creditors', value: whole(cy.creditors) }, { label: 'Stock', value: whole(cy.stock) }, { label: 'Debtors', value: whole(cy.debtors) }]} result={whole(-cy.tied)} />
            : <Sum name="Cash tied up" op="+" terms={[{ label: 'Stock', value: whole(cy.stock) }, { label: 'Debtors', value: whole(cy.debtors) }, { label: 'Creditors', value: whole(cy.creditors), op: '−' }]} result={whole(cy.tied)} />}
          {g && (frees
            ? <Sum name="Extra cash freed" op="−" terms={[{ label: `Freed at sales of ${whole(g.sales)}`, value: whole(-g.at.tied) }, { label: 'Freed now', value: whole(-cy.tied) }]} result={whole(-g.extra)} />
            : <Sum name="Extra cash needed" op="−" terms={[{ label: `Tied up at sales of ${whole(g.sales)}`, value: whole(g.at.tied) }, { label: 'Tied up now', value: whole(cy.tied) }]} result={whole(g.extra)} />)}

          <div class="mt-6 border-t border-line pt-5">
            {dpNeeds.length ? <p class="text-sm text-ink">Drawing power needs {dpNeeds.join(' and ')}, under More options.</p>
              : !dp ? <p class="text-sm text-ink">Drawing power not worked out: the debtors past {AGE} days are more than all the debtors ({whole(cy.debtors)}). Check that figure.</p> : <>
              <p class="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                <span><span class="text-ink-muted">Drawing power </span><span data-fig class="font-semibold text-ink tabular-nums">{whole(dp.power)}</span></span>
                <span class="text-ink-muted tabular-nums">Limit {whole(dp.limit)}</span>
              </p>
              <DrawBar power={dp.power} limit={dp.limit} />
              <p class="mt-2 text-sm text-ink">
                The business can draw <strong class="tabular-nums">{whole(dp.canDraw)}</strong>
                {dp.binds === 'power' ? <span class="text-ink-muted"> this month; {whole(dp.belowLimit)} of the limit waits for more stock paid for and more debtors within {AGE} days.</span>
                  : <span class="text-ink-muted"> this month: the limit sets it.</span>}
              </p>
            </>}
          </div>

          <Go href={projHref(x!)} cta={changed ? 'Open the projections with these figures' : go.cta} />
          <p class="mt-2 text-sm text-ink-muted">The projections take the sales and the three days; there, creditor days are counted on purchases of materials.</p>
        </>}
      </div>
    </Bench>
  );
}
