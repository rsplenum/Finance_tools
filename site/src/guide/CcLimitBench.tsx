/**
 * The cash credit workbench (/cma/cc-limit/, RuleWorkbench.astro): Kiran Steel Furniture's projection year in two boxes,
 * the sales and the net working capital, with the current assets and the other current liabilities under one closed More
 * options; beside them the limit by the turnover method and by the second method, each drawn to one scale with its margin
 * and any shortfall, all from engine/guide-schemes.ts `ccLimit`. A row of the table under it sets all four; the address
 * carries any change, and the button carries the sales into the CMA's first question (site/src/cma/carry.ts).
 */
import { useState } from 'preact/hooks';
import { ccLimit, CC_RULES } from '../../../engine/guide-schemes';
import { inr } from '../../../engine/util';
import { MoreOptions } from '../fields';
import { cmaHref } from '../cma/carry';
import type { Calc } from './report-guides';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Headline, Sum, Go, useSnap, useQuery } from './workbench';

type C = Extract<Calc, { kind: 'cclimit' }>;
interface S { sales: string; nwc: string; ca: string; ocl: string }
const KEYS = ['sales', 'nwc', 'ca', 'ocl'] as const;
const T = CC_RULES.turnover, M = CC_RULES.second;
const whole = (n: number) => rs(Math.round(n));
const HATCH = 'repeating-linear-gradient(135deg,transparent 0 5px,color-mix(in srgb,var(--color-bad) 35%,transparent) 5px 6px)';

/** One method to scale: what it starts from (the need or the gap), split into what the bank lends and the owner's part;
 * inside the owner's part, the net working capital and, hatched, what it falls short of the margin. */
function MethodBar({ title, base, limit, own, nwc, short, scale, note }: { title: string; base: number; limit: number; own: number; nwc: number; short: number; scale: number; note?: string }) {
  const w = (n: number) => `${(Math.max(0, n) / scale) * 100}%`, hatched = Math.min(short, own), covered = own - hatched;
  return (
    <figure class="mt-5">
      <figcaption class="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span class="font-medium text-ink">{title}</span>
        <span class="text-ink-muted tabular-nums">{note ?? whole(base)}</span>
      </figcaption>
      <div class={`mt-2 flex h-6 overflow-hidden rounded-full border border-line ${note ? 'opacity-50' : ''}`} aria-hidden="true">
        <div class="h-full bg-accent/15" style={{ width: w(limit) }} />
        <div class="h-full border-l-2 border-canvas bg-marigold/30" style={{ width: w(covered) }} />
        {hatched > 0 && <div class="h-full border-l border-bad bg-bad-tint" style={{ width: w(hatched), backgroundImage: HATCH }} />}
      </div>
      <p class="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums">
        <span><span class="text-ink-muted">Bank finance </span><span class="font-medium text-ink">{whole(limit)}</span></span>
        <span><span class="text-ink-muted">Margin money </span><span class="font-medium text-ink">{whole(own)}</span></span>
        {short > 0 && <span class="font-medium text-bad">{whole(short)} short of the margin</span>}
        {short <= 0 && nwc > 0 && <span class="text-ink-muted">covered by net working capital</span>}
      </p>
    </figure>
  );
}

export default function CcLimitBench({ calc: c, who, rows, go }: { calc: C; who: string; rows: { key: string; set: Record<string, number | string> }[]; go: { cta: string } }) {
  const start: S = { sales: inr(c.sales), nwc: inr(c.nwc), ca: inr(c.currentAssets), ocl: inr(c.otherCl) };
  const [s, setS] = useState<S>(start);
  const put = (k: keyof S) => (v: string) => setS((o) => ({ ...o, [k]: v }));
  const changed = KEYS.some((k) => s[k] !== start[k]);

  const sales = read(s.sales), nwc = read(s.nwc), ca = read(s.ca), ocl = read(s.ocl);
  const missing = [sales === undefined && 'the sales next year', nwc === undefined && 'the net working capital', ca === undefined && 'the current assets', ocl === undefined && 'the other current liabilities'].filter(Boolean) as string[];
  const l = missing.length ? undefined : ccLimit(sales!, nwc!, ca!, ocl!);

  const of = (set: Record<string, number | string>): S => ({ sales: inr(Number(set.sales)), nwc: inr(Number(set.nwc)), ca: inr(Number(set.ca)), ocl: inr(Number(set.ocl)) });
  const on = rows.find((r) => { const x = of(r.set); return KEYS.every((k) => x[k] === s[k]); })?.key;
  useSnap(on, (set) => setS(of(set)));
  const query = changed ? new URLSearchParams(KEYS.map((k) => [k, s[k].replace(/,/g, '')])).toString() : '';
  useQuery(query, (q) => setS((o) => {
    const n = { ...o };
    for (const k of KEYS) { const v = q.get(k); if (v !== null && read(v) !== undefined) n[k] = inr(read(v)!); }
    return n;
  }));

  const t = l?.turnover, m = l?.second, above = !!l?.aboveLine;
  const lead = above ? m : t, leadMargin = above ? M.marginPct : T.marginPct;
  const scale = l ? Math.max(t!.need, m!.gap, 1) : 1;
  const taken = (x: { margin: number; nwc: number }) => (x.margin >= x.nwc ? `margin ${whole(x.margin)}` : `net working capital ${whole(x.nwc)}`);
  return (
    <Bench>
      <Controls who={who} changed={changed} reset={() => setS(start)}>
        <Typed id="cc-sales" label="Sales next year" value={s.sales} set={put('sales')} bad={sales === undefined} hint="The year the limit is set on." />
        <Typed id="cc-nwc" label="Net working capital" value={s.nwc} set={put('nwc')} bad={nwc === undefined}
          hint="Current assets less all current liabilities, bank borrowing included. Below nil, type it with a minus." />
        <MoreOptions what="current assets and liabilities, for the second method" class="mt-2">
          <Typed id="cc-ca" label="Current assets" value={s.ca} set={put('ca')} bad={ca === undefined} hint="Stock, debtors, cash and other current assets." />
          <Typed id="cc-ocl" label="Current liabilities other than bank borrowing" value={s.ocl} set={put('ocl')} bad={ocl === undefined}
            hint="Creditors, other dues and the term loan due in the next 12 months." />
        </MoreOptions>
      </Controls>

      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type an amount such as 12 L, 1.2 Cr or 12,00,000.</p>
          : !l || !t || !m || !lead ? <p class="text-ink">Not calculated: the net working capital is more than the current assets, or the sales or current assets are nil. Check those figures.</p> : <>
          <Headline label={above ? 'Cash credit limit by the second method' : 'Cash credit limit by the turnover method'} value={whole(lead.limit)}
            tone={lead.short > 0 ? 'bad' : 'good'}
            badge={lead.short > 0 ? `Net working capital ${whole(lead.short)} short of the ${leadMargin}% margin` : `Net working capital covers the ${leadMargin}% margin`} />
          <MethodBar title={`Turnover method: ${T.needPct}% of sales`} base={t.need} limit={t.limit} own={t.need - t.limit} nwc={t.nwc} short={t.short} scale={scale}
            note={above ? `Not used: the limit is above ${whole(T.maxLimit)}` : undefined} />
          <MethodBar title="Second method: the working capital gap" base={m.gap} limit={m.limit} own={Math.max(0, m.gap) - m.limit} nwc={m.nwc} short={m.short} scale={scale} />
          {above
            ? <Sum name="Limit" op="−" terms={[`gap ${whole(m.gap)}`, taken(m)]} result={whole(m.limit)} />
            : <Sum name="Limit" op="−" terms={[`need ${whole(t.need)}`, taken(t)]} result={whole(t.limit)} />}
          <Go href={changed ? cmaHref(sales) : cmaHref()} cta={changed ? 'Open the CMA data with these sales' : go.cta} />
          {changed && <p class="mt-2 text-sm text-ink-muted">The CMA takes your sales; the other figures come from the books it asks for.</p>}
        </>}
      </div>
    </Bench>
  );
}
