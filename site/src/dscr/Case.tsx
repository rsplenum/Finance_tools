/**
 * The answer and the case it answers, drawn (Rahul's fifth review, 22-11-2026):
 * - `Answer` (point 2): who, a few words, then the one figure large, and a bar under it, the most the business carries
 *   against the amount asked. No sentence of underlined chips.
 * The case itself is the answer's own rows now (`Rows` in worked/answer/parts.tsx, UX-14): each figure on its rule, tapped to change.
 * Figures: the engine's only (`readingOf`); the bar's widths are the engine's two amounts to scale.
 */
import type { FactId, Hero } from './worked';
import { W } from './words';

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
    // Clear of what stays on top: the site's header (the example's band stays at the top of the page, E-3 point 1).
    const over = (document.querySelector<HTMLElement>('[data-header]')?.getBoundingClientRect().height ?? 0) + 12;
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
    <button type="button" onClick={go} class="inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12">{cash.checked ? W.cashLine.see : W.cashLine.page}</button>
  </p>;
}

/** A value as the case card shows it: the borrower's own in ink; one not yet given or an assumption's marked as such. */
