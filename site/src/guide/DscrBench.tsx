/**
 * The DSCR guides' workbench (DSCR-WB; the eight pages of pages/dscr/[guide].astro, Rahul's "Archetype 2"): the page's own
 * worked case run whole through the DSCR engine on each change, four of the DSCR's own answers on the left (the loan, its
 * rate, its years, the profit; the growth under More options) and on the right the verdict, four figures two by two, the
 * lowest year as a fraction and the way into the DSCR statement, which opens on this very case with these very figures
 * (site/src/dscr/carry.ts). Under the two, each year's cash against what is due. The Excel guide's years are typed whole,
 * so its bench changes one year's four figures and re-works all three. Every figure is the engine's (dscr-bench.ts).
 */
import { useMemo, useState } from 'preact/hooks';
import { overOfGuide, dscrQuery, readDscr, dscrHref, profitIsPlan, type DscrGuideId, type DscrOver } from '../dscr/carry';
import { benchView, typedView, LEVEL, LEVEL_TEXT, TYPED_KEYS, type BenchResult, type Equation, type TypedKey } from './dscr-bench';
import type { TypedYear } from '../../../engine/guide';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import { YearChart } from '../worked/YearChart';
import { MoreOptions } from '../fields';
import { Bench, Controls, Slider, Typed, Choice, Go, useSnap, useQuery } from './workbench';

const NAMES = { cash: 'Cash for the loan', due: 'Loan due', mark: (t: string) => `Cash needed for a DSCR of ${t}`, unit: 'Each year of the loan, in rupees' };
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
      <YearChart rows={r.years} level={LEVEL} levelText={LEVEL_TEXT} names={NAMES} belowLine={r.belowLine} partLine={r.partLine} testid="bench-years" />
    </div>
  );
}

function CaseBench({ id, who, cta, profitLabel }: { id: DscrGuideId; who: string; cta: string; profitLabel: string }) {
  const start = useMemo(() => overOfGuide(id), [id]);
  const [o, setO] = useState<DscrOver>(start);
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
          <Typed id="db-rate" label="Interest rate" value={o.rate} set={put('rate')} unit="% a year" bad={rate(o.rate) === undefined} />
          <Slider id="db-years" label="Years to repay" shown={`${years} ${years === 1 ? 'year' : 'years'}`} spoken={`${years} years`} value={years} min={1} max={20} set={(n) => put('years')(String(Math.round(n)))} />
          <Typed id="db-profit" label={profitLabel} value={o.profit} set={put('profit')} bad={money(o.profit) === undefined}
            hint={plan ? 'The first year’s, from the plan.' : 'From the latest audited accounts.'} />
          <MoreOptions what="how fast the profit grows" class="mt-2">
            <Typed id="db-growth" label="Profit grows" value={o.growth} set={put('growth')} unit="% a year" bad={rate(o.growth) === undefined} hint="Each year after the first." />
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

const LABELS: Record<TypedKey, string> = { pat: 'Profit after tax', depreciation: 'Depreciation', interest: 'Interest on the term loan', principal: 'Principal repaid' };
type YearText = Record<TypedKey, string>;
const textOf = (y: TypedYear): YearText => ({ pat: inr(y.pat), depreciation: inr(y.depreciation), interest: inr(y.interest), principal: inr(y.principal) });
/** The address's key for one figure of one year (pat1 is the first year's profit after tax). */
const qkey = (k: TypedKey, i: number) => `${k}${i + 1}`;

function TypedBench({ typed, who, cta, fy }: { typed: TypedYear[]; who: string; cta: string; fy: string }) {
  const start = useMemo(() => typed.map(textOf), [typed]);
  const [t, setT] = useState<YearText[]>(start);
  const [at, setAt] = useState(fy);
  const i = Math.max(0, typed.findIndex((y) => y.fy === at));
  const put = (k: TypedKey) => (v: string) => setT((x) => x.map((y, j) => (j === i ? { ...y, [k]: v } : y)));
  const nums = t.map((y, j) => ({ fy: typed[j].fy, pat: money(y.pat), depreciation: money(y.depreciation), interest: money(y.interest), principal: money(y.principal) }));
  const bad = nums.findIndex((y) => TYPED_KEYS.some((k) => y[k] === undefined));
  const q = new URLSearchParams();
  t.forEach((y, j) => TYPED_KEYS.forEach((k) => { const n = money(y[k]); if (n !== undefined && n !== money(start[j][k])) q.set(qkey(k, j), String(n)); }));
  if (at !== fy) q.set('year', at);
  const query = q.toString(), changed = t.some((y, j) => TYPED_KEYS.some((k) => y[k].trim() !== start[j][k].trim()));
  const r = useMemo(() => (bad >= 0 ? { need: `Type the four figures for ${typed[bad].fy}.` } : typedView(nums as TypedYear[], at)), [JSON.stringify(t), at]);
  useSnap(at, (set) => typeof set.year === 'string' && setAt(set.year));
  useQuery(query, (s) => {
    setT((x) => x.map((y, j) => Object.fromEntries(TYPED_KEYS.map((k) => { const v = s.get(qkey(k, j)), n = v === null ? undefined : money(v); return [k, n === undefined ? y[k] : inr(n)]; })) as YearText));
    const y = s.get('year'); if (y && typed.some((x) => x.fy === y)) setAt(y);
  });
  return (
    <>
      <Bench>
        <Controls who={who} changed={changed} reset={() => { setT(start); setAt(fy); }}>
          <Choice id="db-year" label="Year" value={at} set={setAt} items={typed.map((y) => [y.fy, y.fy] as [string, string])} />
          {TYPED_KEYS.map((k) => <Typed key={`${at}-${k}`} id={`db-${k}`} label={LABELS[k]} value={t[i][k]} set={put(k)} bad={money(t[i][k]) === undefined} />)}
        </Controls>
        <div aria-live="polite" class="min-w-0">
          <Answer r={r} href="/dscr/" cta={cta} lowest={false} />
        </div>
      </Bench>
      <Years r={r} />
    </>
  );
}

export default function DscrBench(p: { id: DscrGuideId | 'excel'; who: string; cta: string; profitLabel?: string; typed?: TypedYear[]; fy?: string }) {
  return p.id === 'excel' ? <TypedBench typed={p.typed!} who={p.who} cta={p.cta} fy={p.fy!} /> : <CaseBench id={p.id} who={p.who} cta={p.cta} profitLabel={p.profitLabel ?? 'Profit before tax'} />;
}
