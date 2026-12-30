/**
 * The projected balance sheet's workbench (/projections/balance-sheet-for-bank-loan/, RuleWorkbench.astro, row B1-6): sales
 * growth on the default path; stock days, debtor days and capital brought in under one closed More options, each blank by
 * a stated rule. Beside them the three projected years as pairs of columns, what the business owes beside what it holds,
 * always the same height, with any funding gap hatched on the side that is short; the balance sheet itself, line by line;
 * and the last year's cash worked from the year's money. Every figure is engine/balance-sheet.ts's on the guide's case
 * (bs-projected.ts). A row of the table sets the growth; the address carries any change, and the button opens the
 * projections' worked example with the same growth and levers (site/src/projections/carry.ts).
 */
import { useState } from 'preact/hooks';
import { balanceSheet, type BalanceSheet, type BsYear } from '../../../engine/balance-sheet';
import { inr } from '../../../engine/util';
import { MoreOptions } from '../fields';
import { bsHref } from '../projections/carry';
import type { Calc, Term } from './report-guides';
import { read, num } from './calc-parts';
import { Bench, Controls, Slider, Typed, Headline, Sum, Go, useSnap, useQuery } from './workbench';
import { BS_CASE, cashWords, growthWords } from './bs-projected';

const EST_SALES = `₹${inr(BS_CASE.estSales!)}`;

type C = Extract<Calc, { kind: 'projbs' }>;
interface S { growth: string; stockDays: string; debtorDays: string; capitalIn: string }
const KEYS = ['growth', 'stockDays', 'debtorDays', 'capitalIn'] as const;
const LEVERS = ['stockDays', 'debtorDays', 'capitalIn'] as const;
const rs = (n: number) => `${Math.round(n) < 0 ? '−' : ''}₹${inr(Math.abs(Math.round(n)))}`;
const SHORT = 'repeating-linear-gradient(135deg,transparent 0 5px,color-mix(in srgb,var(--color-bad) 45%,transparent) 5px 6px)';

/** The parts of each side, in the order they stack from the floor up, with their wash (walk-and-space 8). */
const OWES = [
  { k: 'owner', name: 'Capital and reserves', wash: 'bg-ink/12' },
  { k: 'termLoans', name: 'Term loan', wash: 'bg-accent/15' },
  { k: 'bankWc', name: 'Bank borrowing', wash: 'bg-accent/30' },
  { k: 'suppliers', name: 'Creditors and other liabilities', wash: 'bg-ink/5' },
] as const;
const OWNS = [
  { k: 'fixed', name: 'Fixed assets', wash: 'bg-ink/12' },
  { k: 'stock', name: 'Stock', wash: 'bg-marigold/15' },
  { k: 'debtors', name: 'Debtors', wash: 'bg-marigold/30' },
  { k: 'otherCa', name: 'Other current assets', wash: 'bg-ink/5' },
] as const;

/** One column: its parts stacked from the floor, each as tall as its share of the scale `end`. */
function Column({ parts, end, top }: { parts: { wash: string; n: number; style?: Record<string, string> }[]; end: number; top: string }) {
  return (
    <div class="flex h-full w-full flex-col-reverse overflow-hidden rounded-t-md border border-line" aria-hidden="true">
      {parts.map((p, i) => p.n > 0 && <div key={i} class={`${p.wash} ${i ? 'border-b border-canvas' : ''}`} style={{ height: `${(p.n / end) * 100}%`, ...p.style }} />)}
      <div class={`flex-1 ${top}`} />
    </div>
  );
}

/** The three years, each a pair: what the business owes beside what it holds, on one scale. Cash rides on top of what it
 * holds; below nil, what it holds stands taller than what it owes and the difference, hatched, is the money still short. */
function Sides({ years }: { years: BsYear[] }) {
  const end = Math.max(...years.map((y) => y.groups.owns.held + Math.max(0, y.owns.cash)), 1);
  const said = years.map((y) => `${y.fy}: total ${rs(y.owns.total)}${y.gap ? `, funding gap ${rs(y.gap)}` : ''}`).join('; ');
  return (
    <figure class="mt-6">
      <figcaption class="sr-only">Liabilities and assets, year by year. {said}.</figcaption>
      <div class="grid grid-cols-3 gap-4 sm:gap-6">
        {years.map((y) => (
          <div key={y.id} class="min-w-0">
            <div class="grid h-44 grid-cols-2 items-end gap-1 sm:h-52">
              <Column end={end} top="" parts={[...OWES.map((p) => ({ wash: p.wash, n: y.groups.owes[p.k] })),
                { wash: '', n: y.gap, style: { backgroundImage: SHORT } }]} />
              <Column end={end} top="" parts={[...OWNS.map((p) => ({ wash: p.wash, n: y.groups.owns[p.k] })),
                { wash: 'bg-marigold/70', n: Math.max(0, y.owns.cash) }]} />
            </div>
            <div class="grid grid-cols-2 gap-1 border-t border-ink/40 pt-1 text-center text-xs text-ink-muted" aria-hidden="true"><span>Owes</span><span>Holds</span></div>
            <p class="mt-1 text-center text-sm font-medium text-ink tabular-nums">{y.fy}</p>
            <p class={`text-center text-xs tabular-nums ${y.gap ? 'font-medium text-bad' : 'text-ink-muted'}`}>{y.gap ? `Short ${rs(y.gap)}` : rs(y.owns.total)}</p>
          </div>
        ))}
      </div>
      <div class="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2" aria-hidden="true">
        <ul class="space-y-1">
          {OWES.map((p) => <li key={p.k} class="flex items-center gap-2"><span class={`h-3 w-3 rounded-sm border border-line ${p.wash}`} /><span class="text-ink-muted">{p.name}</span></li>)}
          {years.some((y) => y.gap > 0) && <li class="flex items-center gap-2"><span class="h-3 w-3 rounded-sm border border-line" style={{ backgroundImage: SHORT }} /><span class="text-ink-muted">Funding gap</span></li>}
        </ul>
        <ul class="space-y-1">
          {OWNS.map((p) => <li key={p.k} class="flex items-center gap-2"><span class={`h-3 w-3 rounded-sm border border-line ${p.wash}`} /><span class="text-ink-muted">{p.name}</span></li>)}
          <li class="flex items-center gap-2"><span class="h-3 w-3 rounded-sm border border-line bg-marigold/70" /><span class="text-ink-muted">Cash</span></li>
        </ul>
      </div>
    </figure>
  );
}

/** The balance sheet, line by line, a column a year: the label column stays in view as the figures scroll on a phone. */
function Lines({ b }: { b: BalanceSheet }) {
  const ys = b.years;
  const line = (label: string, get: (y: BsYear) => string, total = false) => (
    <tr class={total ? 'border-t border-line font-semibold' : ''}>
      <th scope="row" class={`bg-canvas sm:sticky sm:left-0 py-1.5 pr-1 sm:pr-2 text-left ${total ? 'font-semibold' : 'font-normal'}`}>{label}</th>
      {ys.map((y) => <td key={y.id} class={`py-1.5 pl-1 sm:pl-3 text-right tabular-nums ${/^Short/.test(get(y)) ? 'sm:whitespace-nowrap' : 'whitespace-nowrap'}`}>{get(y)}</td>)}
    </tr>
  );
  const group = (label: string) => <tr><th scope="rowgroup" colSpan={ys.length + 1} class="bg-canvas sm:sticky sm:left-0 pt-4 pb-1 text-left font-semibold text-ink">{label}</th></tr>;
  return (
    <div class="mt-8 border-t border-line pt-5">
      <p id="bs-lines" class="text-sm text-ink-muted">The projected balance sheet at each year’s end, in rupees</p>
      <div role="region" aria-labelledby="bs-lines" tabindex={0} class="overflow-x-auto">
        <table aria-labelledby="bs-lines" class="w-full text-[0.78rem] text-ink sm:text-sm">
          <thead><tr><td class="bg-canvas sm:sticky sm:left-0" />{ys.map((y) => <th key={y.id} scope="col" class="pt-2 pl-1 sm:pl-3 text-right font-medium whitespace-nowrap">{y.fy}</th>)}</tr></thead>
          <tbody>
            {group('Liabilities')}
            {line('Capital', (y) => inr(y.owes.capital))}
            {line('Reserves and surplus', (y) => inr(y.owes.reserves))}
            {line('Unsecured loans', (y) => inr(y.owes.promoterLoans))}
            {line('Term loan', (y) => inr(y.owes.termLoans))}
            {line('Bank borrowing', (y) => inr(y.owes.bankWc))}
            {line('Creditors', (y) => inr(y.owes.creditors))}
            {line('Other current liabilities', (y) => inr(y.owes.otherCl))}
            {line('Total liabilities', (y) => inr(y.owes.total), true)}
            {group('Assets')}
            {line('Fixed assets', (y) => inr(y.owns.netBlock))}
            {line('Investments and other non-current assets', (y) => inr(y.owns.nonCurrent))}
            {line('Stock', (y) => inr(y.owns.stock))}
            {line('Debtors', (y) => inr(y.owns.debtors))}
            {line('Other current assets', (y) => inr(y.owns.otherCa))}
            {line('Cash', (y) => (y.gap ? `−${inr(y.gap)}` : inr(y.owns.cash)))}
            {line('Total assets', (y) => inr(y.owns.total), true)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** A year's cash from the year before, through its money in and out: the engine's bridge, laid out as a ledger. */
function bridgeTerms(y: BsYear, from: string): Term[] {
  const r = y.bridge, t: Term[] = [
    { label: `Cash at the end of ${from}`, value: rs(r.opening) },
    { label: 'Profit after tax', value: rs(r.profit) },
    { label: 'Depreciation, no cash spent', value: rs(r.depreciation) },
    { label: 'Drawings', value: rs(r.drawings), op: '−' },
  ];
  if (r.capitalIn) t.push({ label: 'Capital brought in', value: rs(r.capitalIn) });
  if (Math.round(r.trade)) t.push({ label: r.trade < 0 ? 'Decrease in working capital' : 'Increase in working capital', value: rs(Math.abs(r.trade)), op: r.trade < 0 ? '+' : '−' });
  if (Math.round(r.repaid)) t.push({ label: 'Term loan repaid', value: rs(r.repaid), op: '−' });
  if (Math.round(r.bank)) t.push({ label: r.bank < 0 ? 'Cash credit repaid' : 'Increase in cash credit', value: rs(Math.abs(r.bank)), op: r.bank < 0 ? '−' : '+' });
  return t;
}

export default function BsBench({ calc: c, who, rows, go, open }: { /** Figures to open on in place of the page’s own (the copy deck). */ open?: Partial<S>; calc: C; who: string; rows: { key: string; set: Record<string, number | string> }[]; go: { cta: string } }) {
  const start: S = { growth: String(c.growthPct), stockDays: '', debtorDays: '', capitalIn: '' };
  const [s, setS] = useState<S>({ ...start, ...open });
  const put = (k: keyof S) => (v: string) => setS((o) => ({ ...o, [k]: v }));
  const changed = KEYS.some((k) => s[k] !== start[k]);

  const growth = num(s.growth) ?? c.growthPct;
  const blank = (k: keyof S) => s[k].trim() === '';
  const sd = num(s.stockDays), dd = num(s.debtorDays), cap = read(s.capitalIn);
  const bad = { stockDays: !blank('stockDays') && (sd === undefined || sd < 0 || sd > 999), debtorDays: !blank('debtorDays') && (dd === undefined || dd < 0 || dd > 999), capitalIn: !blank('capitalIn') && (cap === undefined || cap < 0) };
  const anyBad = bad.stockDays || bad.debtorDays || bad.capitalIn;
  const levers = { ...(blank('stockDays') || bad.stockDays ? {} : { stockDays: sd }), ...(blank('debtorDays') || bad.debtorDays ? {} : { debtorDays: dd }), ...(blank('capitalIn') || bad.capitalIn ? {} : { capitalIn: cap }) };
  const r = balanceSheet({ ...BS_CASE, growthPct: growth, ...levers });
  const b = 'years' in r ? r : undefined;

  const of = (set: Record<string, number | string>): S => ({ growth: String(set.growth), stockDays: '', debtorDays: '', capitalIn: '' });
  const on = rows.find((x) => { const y = of(x.set); return KEYS.every((k) => y[k] === s[k]); })?.key;
  useSnap(on, (set) => setS(of(set)));
  const query = changed ? new URLSearchParams(KEYS.filter((k) => !blank(k)).map((k) => [k, s[k].replace(/,/g, '')])).toString() : '';
  useQuery(query, (q) => setS((o) => {
    const n = { ...o }, g = num(q.get('growth') ?? '');
    if (g !== undefined && g >= -20 && g <= 40) n.growth = String(Math.round(g));
    for (const k of ['stockDays', 'debtorDays'] as const) { const v = num(q.get(k) ?? ''); if (v !== undefined && v >= 0 && v <= 999) n[k] = String(v); }
    const m = read(q.get('capitalIn') ?? ''); if (m !== undefined && m >= 0) n.capitalIn = inr(m);
    return n;
  }));

  const first = b?.years.find((y) => y.gap > 0), z = b?.years[b.years.length - 1];
  const shown = first ?? z;
  return (
    <Bench>
      <Controls who={who} changed={changed} reset={() => setS(start)}>
        <Slider id="bs-growth" label="Sales growth" shown={`${growthWords(growth)} per year`} spoken={`${growth} per cent per year`} value={growth} min={-20} max={40} step={1}
          set={(n) => put('growth')(String(n))} hint={`Sales grow by this rate each year after 2026-27, from the ${EST_SALES} expected for 2026-27.`} />
        <MoreOptions what="stock days, debtor days and capital brought in" class="mt-2">
          <Typed id="bs-stock" label="Stock days" unit="days" value={s.stockDays} set={put('stockDays')} bad={bad.stockDays} blank
            hint="Days of the cost of sales held as stock in the years ahead. Blank: stock grows with sales, so its days stay as in 2025-26." />
          <Typed id="bs-debtors" label="Debtor days" unit="days" value={s.debtorDays} set={put('debtorDays')} bad={bad.debtorDays} blank
            hint="Days of sales customers take to pay in the years ahead. Blank: debtors grow with sales, so their days stay as in 2025-26." />
          <Typed id="bs-capital" label="Capital brought in" value={s.capitalIn} set={put('capitalIn')} bad={bad.capitalIn} blank
            hint="Brought in by the owner in 2026-27. Blank: none." />
        </MoreOptions>
      </Controls>

      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {anyBad && <p class="mb-4 text-sm text-ink">A figure under More options is not a number: type days as a whole number such as 60, and capital as 5 L or 5,00,000. The years below leave it out.</p>}
        {!b || !shown ? <p class="text-ink">{'blocked' in r ? r.blocked : 'needs' in r ? `Still needed: ${r.needs.join(', ')}.` : ''}</p> : <>
          {first
            ? <Headline label={`Funding gap in ${first.fy}`} value={rs(first.gap)} badge="Cash falls below nil" tone="bad" />
            : <Headline label={`Cash at the end of ${shown.fy}`} value={rs(shown.owns.cash)} badge="Both sides agree in every year" tone="good" />}
          <Sides years={b.years} />
          <Sum name={`Cash at the end of ${shown.fy}`} op="+" terms={bridgeTerms(shown, b.years[b.years.indexOf(shown) - 1]?.fy ?? b.opening.fy)} result={first ? `−${rs(first.gap)}` : cashWords(shown)} />
          {first && <p class="mt-3 max-w-prose text-sm text-ink-muted">The bank lends only up to its limit, so the rest must come from the owner: capital brought in, lower drawings, or fewer stock or debtor days.</p>}
          <Lines b={b} />
          <Go href={bsHref(changed ? { growth, ...levers } : {})} cta={changed ? 'Open the projections with these figures' : go.cta} />
        </>}
      </div>
    </Bench>
  );
}
