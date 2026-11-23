/**
 * A tool's example on its first screen (O1, O2; show-dont-tell step 2, "A first screen"): beside or under the words, a
 * picture of the answer the tool gives, drawn from the engine's reading of the tool's own fictional case, and one action
 * that opens that case worked out. The DSCR's and the project report's years, the estimate's five levels, the CMA's limit.
 * Its chart acts out the answer once as it comes into view, with the engine's own figures, and the soft glow under it
 * (`data-aura`) brightens as the last mark lands, then all stands still by 1.5 s (ANIM1, D-UX-388; global.css). It shows
 * only while nothing is typed (smooth-flow 2): once the borrower answers, their own figures take its place.
 */
import type { ComponentChildren } from 'preact';
import { QUIET } from './parts';

export function Example(p: { id: string; title: string; action: string; onSee: () => void; testid: string; kind?: string; class?: string; children: ComponentChildren }) {
  return <aside data-testid={`${p.id}-intro-example`} data-aura aria-labelledby={`${p.id}-example-title`} class={`rounded-panel border border-line bg-surface p-5 sm:p-6 ${p.class ?? ''}`}>
    <p class="caps text-ink-muted">{p.kind ?? 'An example'}</p>
    <h2 id={`${p.id}-example-title`} class="mt-1 font-heading text-lg font-semibold text-ink text-balance">{p.title}</h2>
    <div class="mt-4">{p.children}</div>
    <div class="mt-3 -ml-3"><button type="button" data-testid={p.testid} class={QUIET} onClick={p.onSee}>{p.action}</button></div>
  </aside>;
}

/** Amounts side by side on one scale (the CMA's limit against today's and the borrowing planned): one bar each, its figure
 *  at the end, the one that is the answer in ink. Nothing worked out here but each bar's share of the longest. In an
 *  example (`grow`) the bars grow once in view, the answer last (ANIM1); the figures stand whole from the start. */
export function AmountBars(p: { unit: string; grow?: boolean; rows: { key: string; label: string; n: number; text: string; main?: boolean; testid?: string }[] }) {
  const top = Math.max(1, ...p.rows.map((r) => r.n));
  const rest = p.rows.filter((r) => !r.main).length;
  let k = 0;
  const delay = (r: { main?: boolean }) => `${(r.main ? rest + 1 : k++) * 80}ms`;
  return <figure class="m-0" data-settle={p.grow || undefined} data-grow={p.grow || undefined} style={p.grow ? { '--t': '0.7s' } : undefined}>
    <ul class="space-y-3">
      {p.rows.map((r) => <li key={r.key}>
        <p class="flex items-baseline justify-between gap-3 text-sm"><span class={r.main ? 'font-semibold text-ink' : 'text-ink-muted'}>{r.label}</span>
          <span data-testid={r.testid} class={`figure whitespace-nowrap ${r.main ? 'text-xl text-ink' : 'text-base text-ink-muted'}`}>{r.text}</span></p>
        <div aria-hidden="true" class="mt-1 h-2.5 rounded-full bg-ink/6">
          <div data-bar={p.grow || undefined} class={`h-full rounded-full ${r.main ? 'bg-ink' : 'bg-ink/25'}`} style={{ width: `${Math.max(2, (r.n / top) * 100).toFixed(1)}%`, '--d': p.grow ? delay(r) : undefined }} />
        </div>
      </li>)}
    </ul>
    <figcaption class="mt-2 text-sm text-ink-muted">{p.unit}</figcaption>
  </figure>;
}
