/**
 * The answer and the case it answers, drawn (Rahul's fifth review, 22-11-2026):
 * - `Answer` (point 2): who, a few words, then the one figure large, and a bar under it, the most the business carries
 *   against the amount asked. No sentence of underlined chips.
 * - `CaseCard` (point 4): the case as three cards (the business, what it already repays, the new loan) in place of a
 *   sentence of figures, the new loan with its timeline drawn. Every figure is a button that opens its question in a sheet.
 * Figures: the engine's only (`readingOf`, `factsOf`, `yearsOf`); the bar's widths are the engine's two amounts to scale.
 */
import type { ComponentChildren } from 'preact';
import { monthShort, yearsOf } from './model';
import { factsOf, type Case, type FactId, type Hero } from './worked';
import { N, W } from './words';
import { ExampleHint, useExampleOn } from '../LoadExample';

/** The rupee sign set small and high beside a large figure, as a figure is set in print. */
export function Rupee({ text }: { text: string }) {
  const m = /^(-?)₹(.*)$/.exec(text);
  if (!m) return <>{text}</>;
  return <>{m[1]}<span class="mr-[0.06em] align-[0.3em] text-[0.5em] font-sans font-medium">₹</span>{m[2]}</>;
}

export function Answer({ hero, open, onTap, bar = true }: { hero: Hero; open?: FactId; onTap: (id: FactId) => void; bar?: boolean }) {
  const top = Math.max(hero.most ?? 0, hero.asked) * 1.04 || 1, x = (n: number) => `${Math.min(100, (n / top) * 100)}%`;
  const short = hero.most !== undefined && hero.most < hero.asked;
  const btn = (id: FactId) => `cursor-pointer rounded-md underline decoration-1 decoration-dotted underline-offset-[0.2em] hover:bg-ink/6 ${open === id ? 'bg-ink/10' : ''}`;
  // The answer as it first lands: a moment's glow round it, then still (ANIM1, D-UX-388; global.css, data-land).
  return <div data-testid="hero" data-land data-short={short ? '' : undefined}>
    <p class="text-lg text-ink-muted sm:text-xl">
      <button type="button" data-said="borrower" aria-expanded={open === 'borrower'} class={`${btn('borrower')} text-ink`} onClick={() => onTap('borrower')}>{hero.who}</button>{' '}{hero.lead}
    </p>
    <p data-testid="hero-figure" class="figure mt-1 text-[3.25rem] leading-[1.02] text-ink sm:text-[4.5rem]"><Rupee text={hero.figure} /></p>
    {bar && hero.most !== undefined && <div data-settle data-grow class="mt-5" aria-hidden="true">
      <div class="relative h-3 rounded-full bg-ink/6">
        {/* The amount asked, solid; what the business carries beyond it, lighter; or what it cannot reach, hatched. */}
        <span data-bar class={`absolute inset-y-0 left-0 rounded-full ${short ? 'bg-bad/70' : 'bg-ink'}`} style={{ width: x(short ? hero.most : hero.asked) }} />
        {!short && <span data-bar class="absolute inset-y-0 rounded-r-full bg-ink/25" style={{ left: x(hero.asked), width: `calc(${x(hero.most)} - ${x(hero.asked)})`, '--i': 1 }} />}
        {short && <span class="absolute inset-y-0 rounded-r-full bg-[repeating-linear-gradient(135deg,var(--color-bad)_0_2px,transparent_2px_6px)] opacity-50" style={{ left: x(hero.most), width: `calc(${x(hero.asked)} - ${x(hero.most)})` }} />}
        <span class="absolute -inset-y-1.5 w-[3px] -translate-x-1/2 rounded-full bg-marigold" style={{ left: x(hero.asked) }} />
      </div>
    </div>}
    <p class="mt-3 flex flex-wrap items-baseline gap-x-2 text-base text-ink-muted">
      {hero.most !== undefined && bar && <span aria-hidden="true" class="inline-block h-3 w-[3px] translate-y-0.5 rounded-full bg-marigold" />}
      <span>{hero.tail?.replace(/(₹[\d.,]+ (lakh|crore)|₹[\d,]+)/, '\u0000$1\u0000').split('\u0000').map((t, i) => (i === 1
        ? <button key={i} type="button" data-said="amount" aria-expanded={open === 'amount'} class={`${btn('amount')} font-semibold text-ink`} onClick={() => onTap('amount')}>{t}</button>
        : t))}</span>
    </p>
    {hero.cash && <CashLine cash={hero.cash} />}
  </div>;
}

/**
 * The cash check named under the answer (DSCR8 C3, D-12 points 6 and 25): the DSCR's cash is the profit's, before stock and
 * debtors grow and worn machines are replaced. Its finding when the check is made, else that point; the button goes to the
 * check under "If things go worse", and opens its questions there when none is typed. Words and finding are the model's.
 */
function CashLine({ cash }: { cash: NonNullable<Hero['cash']> }) {
  const go = () => {
    const at = document.querySelector('[data-testid="lender-cash"]') ?? document.querySelector('[data-testid="dscr-lender"]');
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Clear of what stays on top: the site's header and, while an example is loaded, its band under it (the page's
    // scroll padding allows for the header alone).
    const band = document.querySelector<HTMLElement>('[data-example-band]');
    const over = (document.querySelector<HTMLElement>('[data-header]')?.getBoundingClientRect().height ?? 0) + (band ? band.offsetHeight + 16 : 12);
    if (at) scrollTo({ top: at.getBoundingClientRect().top + scrollY - over, behavior: still ? 'auto' : 'smooth' });
    const open = !cash.checked && document.querySelector<HTMLButtonElement>('[data-testid="lender-change"][aria-expanded="false"]');
    if (open) {
      open.click();
      // The questions open on sales, which the check needs first, its box in focus (LenderHere); the cash check's own row
      // opens under it once drawn.
      const row = () => document.querySelector('[data-testid="lender-here"] [data-testid$="check-cash"]');
      const draw = (n: number) => requestAnimationFrame(() => { const d = row(); if (d) d.setAttribute('open', ''); else if (n) draw(n - 1); });
      draw(4);
    }
  };
  return <p data-testid="hero-cash" data-checked={cash.checked ? '' : undefined} class="mt-3 flex max-w-xl flex-wrap items-baseline gap-x-3 border-t border-line pt-2 text-base text-ink-muted">
    <span class={cash.short ? 'text-bad' : ''}>{cash.text}</span>
    <button type="button" onClick={go} class="inline-flex min-h-11 items-center font-medium text-link underline underline-offset-4">{cash.checked ? W.cashLine.see : W.cashLine.page}</button>
  </p>;
}

/** A value as the case card shows it: the borrower's own in ink; one not yet given or an assumption's marked as such. */
const KIND: Record<string, string> = {
  ink: 'text-ink',
  open: 'text-ink underline decoration-dashed decoration-1 decoration-ink-muted underline-offset-[0.25em]',
  assumed: 'text-ink-muted underline decoration-dotted decoration-1 underline-offset-[0.25em]',
};
const monthN = (ym?: string) => (ym && /^\d{4}-\d{2}/.test(ym) ? Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 : undefined);

export function CaseCard({ c, open, onTap }: { c: Case; open?: FactId; onTap: (id: FactId) => void }) {
  const facts = factsOf(c), f = Object.fromEntries(facts.map((x) => [x.id, x])) as Partial<Record<FactId, (typeof facts)[number]>>;
  // A tile is named by what it shows, its label and value, then whose the value is (axe label-content-name-mismatch).
  const tap = (id: FactId, inner: preact.ComponentChildren, cls = '', label?: string) => {
    const x = f[id];
    if (!x) return null;
    return <button type="button" data-fact={id} data-kind={x.kind} aria-label={label ? undefined : x.spoken} aria-expanded={open === id}
      class={`group rounded-lg text-left transition-colors hover:bg-ink/6 focus-visible:bg-ink/6 ${open === id ? 'bg-ink/10' : ''} ${cls}`} onClick={() => onTap(id)}>{inner}{label && <span class="sr-only">, {N.kindSpoken[x.kind]}</span>}</button>;
  };
  const shown = (id: FactId, none?: string) => {
    const x = f[id]!, raw = /^no /i.test(x.text) ? none ?? N.card.none : x.text;
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };
  const val = (id: FactId, none?: string) => {
    const x = f[id];
    if (!x) return null;
    return <span class={KIND[x.kind] ?? 'text-ink'}>{shown(id, none)}</span>;
  };
  const tile = (id: FactId, label: string) => f[id] && hinted(id, tap(id, <>
    <span class="block text-sm leading-tight text-ink-muted">{label}</span>
    <span class="figure mt-1 block text-xl">{val(id)}</span>
  </>, 'flex min-w-0 flex-col justify-between px-2 py-2 -mx-2', label));
  // While the worked example is loaded (EXAMPLE1), a grey line under each figure says where it comes from and how to type it.
  const ex = !!useExampleOn();
  const hinted = (id: FactId, node: ComponentChildren) => (ex && node ? <div class="min-w-0">{node}<ExampleHint id={id} /></div> : node);
  const cardCls = 'rounded-card border border-line bg-surface/60 px-4 py-4 sm:px-5';
  const head = (t: string) => <h3 class="caps text-ink-muted">{t}</h3>;
  const profitIsFigure = /₹|\d/.test(f.profit?.text ?? '');

  // The new loan's timeline: drawn, the holiday, the first and last instalments (the engine's months).
  const y = c.s.source === 'plan' ? yearsOf(c.s) : undefined;
  const d0 = monthN(c.s.loan.disbursed), m1 = monthN(y?.firstInstalment), m2 = monthN(y?.lastInstalment);
  const line = d0 !== undefined && m1 !== undefined && m2 !== undefined && m2 >= m1 && m1 >= d0;
  const span = line ? m2 - d0 + 1 : 1, hol = line ? m1 - d0 : 0;
  const yearTicks = line ? Array.from({ length: Math.floor((m2 - d0) / 12) }, (_, i) => ((i + 1) * 12) / span) : [];

  return <section data-testid="facts" aria-label={N.card.label} class="grid gap-3">
    <div data-testid="case-business" class={cardCls}>
      <div class="flex items-center justify-between gap-3">{head(N.card.business)}
        {tap('borrower', <span class="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm font-medium">{val('borrower')}</span>, '-my-1 rounded-full')}</div>
      <ExampleHint id="borrower" />
      {hinted('profit', tap('profit', <>
        <span class={`block ${profitIsFigure ? 'figure text-[2.25rem] leading-tight' : 'text-lg font-semibold'}`}>{profitIsFigure && f.profit ? <span class={KIND[f.profit.kind]}><Rupee text={f.profit.text} /></span> : val('profit')}</span>
      </>, 'mt-1 -mx-2 px-2 py-1'))}
      <p class="text-base text-ink-muted">{profitIsFigure ? N.card.profitLine : ''}{f.fy && <>{profitIsFigure ? ' · ' : ''}{tap('fy', val('fy'), 'inline px-1 -mx-1')}</>}</p>
      <ExampleHint id="fy" />
      <div class={`mt-3 grid ${ex ? 'gap-y-2' : 'grid-cols-3'} gap-x-3 border-t border-line pt-2`}>
        {tile('growth', N.card.grows)}{tile('interest', N.card.wc)}{tile('depreciation', N.card.dep)}
      </div>
    </div>

    <div data-testid="case-running" class={`${cardCls} flex flex-wrap items-center justify-between gap-x-3`}>
      {head(N.card.running)}
      {tap('emis', <span class="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-base">{val('emis', N.facts.noLoans)}</span>, 'rounded-full -my-1')}
      <ExampleHint id="emis" class="mt-1 basis-full" />
    </div>

    <div data-testid="case-loan" class={cardCls}>
      {head(N.card.loan)}
      <div class={`mt-1 flex ${ex ? 'flex-col gap-y-2' : 'flex-wrap items-end justify-between'} gap-x-4`}>
        {hinted('amount', tap('amount', <span class="figure block text-[2.25rem] leading-tight">{f.amount && <span class={KIND[f.amount.kind]}><Rupee text={f.amount.text} /></span>}</span>, '-mx-2 px-2 py-1'))}
        <div class={`flex ${ex ? 'flex-col gap-y-2' : 'gap-x-5 pb-1.5'}`}>
          {tile('rate', N.card.rate)}
          {f.years && hinted('years', tap('years', <><span class="block text-sm text-ink-muted">{N.card.repaid}</span><span class="figure mt-0.5 block text-xl">{val('years')}</span></>, 'min-w-0 px-2 py-2 -mx-2', N.card.repaid))}
        </div>
      </div>
      {line && <div data-testid="case-timeline" class="mt-4" aria-hidden="true">
        <div class="relative h-2.5 overflow-hidden rounded-full bg-ink/6">
          {hol > 0 && <span class="absolute inset-y-0 left-0 bg-[repeating-linear-gradient(135deg,var(--color-ink-muted)_0_1.5px,transparent_1.5px_5px)] opacity-60" style={{ width: `${(hol / span) * 100}%` }} />}
          <span class="absolute inset-y-0 right-0 rounded-r-full bg-ink" style={{ left: `${(hol / span) * 100}%` }} />
          {yearTicks.map((t, i) => <span key={i} class="absolute inset-y-0 w-px bg-canvas/70" style={{ left: `${t * 100}%` }} />)}
        </div>
        <div class="mt-1.5 flex justify-between gap-2 text-sm text-ink-muted tabular-nums">
          <span>{N.card.drawn} {monthShort(c.s.loan.disbursed)}</span>
          <span class="text-right">{N.card.last} {monthShort(y!.lastInstalment!)}</span>
        </div>
      </div>}
      {hinted('repayment', tap('repayment', <span class="text-base text-ink">{val('repayment')}{hol > 0 && c.s.loan.repayment !== 'stepped' ? <span class="text-ink-muted"> · {c.s.loan.holidayInterest === 'added' ? N.card.added : c.s.loan.holidayInterest === 'lump' ? N.card.lump : N.card.paid}</span> : null}</span>, 'mt-2 -mx-2 block px-2 py-1.5'))}
      {f.sizing && tap('sizing', <span class="text-base">{val('sizing')}</span>, 'mt-1 -mx-2 block px-2 py-1.5')}
    </div>
    <p class="text-sm text-ink-muted">{N.card.tap}</p>
  </section>;
}
