/**
 * The DSCR guides' workbench (DSCR-WB; the seven pages of pages/dscr/[guide].astro, Rahul's "Archetype 2"): the page's own
 * worked case run whole through the DSCR engine on each change, four of the DSCR's own answers on the left (the loan, its
 * rate, its years, the profit; the growth under More options) and on the right the verdict, four figures two by two, the
 * lowest year as a fraction and the way into the DSCR statement, which opens on this very case with these very figures
 * (site/src/dscr/carry.ts). Under the two, each year's cash against what is due. Every figure is the engine's (dscr-bench.ts).
 */
import { useMemo, useState } from 'preact/hooks';
import { overOfGuide, dscrQuery, readDscr, dscrHref, profitIsPlan, type DscrGuideId, type DscrOver } from '../dscr/carry';
import { benchView, LEVEL, LEVEL_TEXT, type BenchResult, type Equation } from './dscr-bench';
import { parseAmount } from '../../../engine/parse';
import { YearChart } from '../worked/YearChart';
import { MoreOptions } from '../fields';
import { Bench, Controls, Slider, Typed, Go, useSnap, useQuery } from './workbench';

const NAMES = { cash: 'Cash available', due: 'Debt service', mark: (t: string) => `Cash needed for a DSCR of ${t}`, unit: 'Each year of the loan, in rupees' };
const money = (v: string) => parseAmount(v);
const rate = (v: string) => { const n = Number(v.replace(/[%\s]/g, '')); return v.trim() !== '' && Number.isFinite(n) ? n : undefined; };

/** The lowest year as a fraction, as wide as its parts and no wider (walk-and-space 3). */
function Fraction({ eq, lowest }: { eq: Equation; lowest: boolean }) {
  return (
    <figure class="mt-6 w-fit max-w-full rounded-card border border-line px-5 py-4" role="math"
      aria-label={`${eq.name}: ₹${eq.topSum} divided by ₹${eq.bottomSum} equals ${eq.result}`}>
      <figcaption class="text-sm text-ink-muted">{eq.name}{lowest ? ', the lowest year' : ''}</figcaption>
      <div aria-hidden="true" class="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        <div class="min-w-0 tabular-nums">
          <p class="flex max-w-[30rem] flex-wrap gap-x-3 gap-y-0.5 text-sm text-ink-muted">{eq.top.map((f, i) => <span key={f.label}>{i ? '+ ' : ''}{f.label} <span class="text-ink">₹{f.value}</span></span>)}</p>
          <p class="mt-1 text-lg font-semibold text-ink">₹{eq.topSum}</p>
          <div class="my-1.5 h-px bg-ink" />
          <p class="text-lg font-semibold text-ink">₹{eq.bottomSum}</p>
          <p class="mt-1 flex max-w-[30rem] flex-wrap gap-x-3 gap-y-0.5 text-sm text-ink-muted">{eq.bottom.map((f, i) => <span key={f.label}>{i ? '+ ' : ''}{f.label} <span class="text-ink">₹{f.value}</span></span>)}</p>
        </div>
        <p class="text-[2rem] leading-none font-semibold text-ink tabular-nums"><span class="text-ink-muted">= </span><span data-fig>{eq.result}</span></p>
      </div>
    </figure>
  );
}

/** The answer: the verdict once, the four figures two by two, the fraction and the way on. */
function Answer({ r, href, cta, lowest = true }: { r: BenchResult; href: string; cta: string; lowest?: boolean }) {
  if ('need' in r) return <p class="rounded-card border border-line px-5 py-4 text-ink">{r.need}</p>;
  return (
    <>
      <p class={`inline-flex rounded-full px-3 py-1 text-sm font-medium ${r.tone === 'good' ? 'bg-good-tint text-good' : 'bg-bad-tint text-bad'}`}>{r.badge}</p>
      <p class="mt-2 text-sm text-ink-muted">{r.why}.</p>
      <dl class="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line">
        {r.cells.map((c) => (
          <div key={c.label} class="min-w-0 bg-surface px-4 py-3.5">
            <dt class="text-sm text-ink-muted">{c.label}</dt>
            <dd data-fig class="mt-1 text-[1.5rem] leading-tight font-semibold text-ink tabular-nums sm:text-[1.75rem]">{c.value}</dd>
          </div>
        ))}
      </dl>
      <Fraction eq={r.eq} lowest={lowest} />
      <Go href={href} cta={cta} />
    </>
  );
}

/** Each year's cash against what is due, under the two columns. */
function Years({ r }: { r: BenchResult }) {
  if ('need' in r || !r.years.length) return null;
  return (
    <div class="mt-10 max-w-3xl">
      <YearChart still rows={r.years} level={LEVEL} levelText={LEVEL_TEXT} names={NAMES} belowLine={r.belowLine} partLine={r.partLine} testid="bench-years" />
    </div>
  );
}

function CaseBench({ id, who, cta, profitLabel, open }: { open?: DscrOver; id: DscrGuideId; who: string; cta: string; profitLabel: string }) {
  const start = useMemo(() => overOfGuide(id), [id]);
  const [o, setO] = useState<DscrOver>({ ...start, ...open });
  const put = (k: keyof DscrOver) => (v: string) => setO((x) => ({ ...x, [k]: v }));
  const query = dscrQuery(start, o), changed = query !== '' || Object.keys(o).some((k) => o[k as keyof DscrOver].trim() !== start[k as keyof DscrOver].trim());
  const r = useMemo(() => benchView(id, o), [id, o.amount, o.rate, o.years, o.profit, o.growth]);
  useSnap(o.years, (set) => setO((x) => ({ ...x, ...Object.fromEntries(Object.entries(set).map(([k, v]) => [k, String(v)])) })));
  useQuery(query, (q) => setO((x) => readDscr(`?${q.toString()}`, x)));
  const years = Number(o.years), plan = profitIsPlan(id);
  return (
    <>
      <Bench>
        <Controls who={who} changed={changed} reset={() => setO(start)}>
          <Typed id="db-amount" label="Loan asked" value={o.amount} set={put('amount')} bad={!(money(o.amount)! > 0)} />
          <Typed id="db-rate" label="Interest rate" value={o.rate} set={put('rate')} unit="% p.a." bad={rate(o.rate) === undefined} />
          <Slider id="db-years" label="Loan tenure" shown={`${years} ${years === 1 ? 'year' : 'years'}`} spoken={`${years} years`} value={years} min={1} max={20} set={(n) => put('years')(String(Math.round(n)))} />
          <Typed id="db-profit" label={profitLabel} value={o.profit} set={put('profit')} bad={money(o.profit) === undefined}
            hint={plan ? 'The first year’s, from the plan.' : 'From the latest audited accounts.'} />
          <MoreOptions what="how fast the profit grows" class="-mt-px">
            <Typed id="db-growth" label="Profit grows" value={o.growth} set={put('growth')} unit="% p.a." bad={rate(o.growth) === undefined} hint="Each year after the first." />
          </MoreOptions>
        </Controls>
        <div aria-live="polite" class="min-w-0">
          <Answer r={r} href={dscrHref(id, query)} cta={cta} />
        </div>
      </Bench>
      <Years r={r} />
    </>
  );
}

export default function DscrBench(p: { id: DscrGuideId; who: string; cta: string; profitLabel?: string; /** Figures to open on in place of the page’s own (the copy deck). */ open?: DscrOver }) {
  return <CaseBench open={p.open} id={p.id} who={p.who} cta={p.cta} profitLabel={p.profitLabel ?? 'Profit before tax'} />;
}
