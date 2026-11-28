/**
 * CMA4: the drawing power a stock statement gives, under the calculator's More options (rule 17: never on the default
 * path). Five boxes and an optional sixth; what is still needed as links to its box; then what may be drawn on today's
 * limit, each security drawn to one scale with its margin. Every figure is the engine's (dp.ts, engine/drawing-power.ts).
 */
import { goTo, TextField } from '../fields';
import { tidyAmount } from './model';
import { BLANK_DP, DP_BOXES, dpView, type DpBar, type DpText } from './dp';

const FILL: Record<DpBar['parts'][number]['key'], string> = {
  unpaid: 'bg-ink/12', margin: 'bg-marigold/70', kept: 'bg-ink', idle: 'border border-dashed border-ink/45',
};
const NAME: Record<DpBar['parts'][number]['key'], string> = {
  kept: 'Counts', margin: 'The margin', unpaid: 'Owed to suppliers', idle: 'Not supported by the statement',
};

export function DrawingPower({ t, set, limit }: { t: DpText; set: (f: (x: DpText) => DpText) => void; limit: string }) {
  const v = dpView(t, limit), r = v.result;
  const at = (n: number) => `${((Math.max(0, n) / (r?.top ?? 1)) * 100).toFixed(2)}%`;
  const shown = r ? [...new Set(r.bars.flatMap((b) => b.parts.filter((p) => p.n > 0).map((p) => p.key)))] : [];
  return <section id="cma-dp" aria-labelledby="cma-dp-h" data-testid="cma-dp" class="mt-8 border-t border-line pt-6">
    <h3 id="cma-dp-h" class="text-title text-ink">Drawing power, from your stock statement</h3>
    <p class="mt-1 max-w-prose text-sm text-ink-muted">What you may draw on your limit this month: the stock you have paid for and your recent debtors, each less the margin your sanction letter sets.</p>
    <div class="mt-4 grid max-w-xl gap-4 sm:grid-cols-2">
      {DP_BOXES.map((b) => { const bad = v.bad.includes(b.id);
        return <TextField key={b.id} id={`fld-cma-dp-${b.id}`} label={b.label} hint={b.hint} unit={b.unit} inputMode="decimal" value={t[b.id]}
          tidy={b.unit === '₹' ? tidyAmount : undefined} invalid={bad}
          said={bad ? (b.unit === '%' ? 'Type a margin from 0 to 100: 25 for 25%.' : 'Not understood. Type 40,00,000 or 40 L.') : undefined}
          onCommit={(x) => set((d) => ({ ...d, [b.id]: b.unit === '%' ? x.replace(/%/g, '').trim() : x }))} />; })}
    </div>
    {v.needs.length > 0 && <p data-testid="cma-dp-needs" class="mt-4 max-w-prose text-sm text-ink-muted">
      <span class="font-medium text-warn">{v.needs.length} still needed</span>{r ? ' to see what you may draw' : ' for the drawing power'}:{' '}
      {v.needs.map((n, i) => <span key={n.id}>{i ? ', ' : ''}<a href={`#${n.id === 'limit' ? 'fld-cma-existing' : `fld-cma-dp-${n.id}`}`}
        onClick={goTo(n.id === 'limit' ? 'fld-cma-existing' : `fld-cma-dp-${n.id}`)} class="text-link underline underline-offset-4">{n.label.toLowerCase()}</a></span>)}.</p>}
    {v.blocked && <p data-testid="cma-dp-blocked" class="mt-4 text-sm text-bad">{v.blocked}</p>}
    {r && <figure data-testid="cma-dp-result" class="m-0 mt-6 max-w-xl">
      <p data-testid="cma-dp-headline" class="figure text-xl font-semibold text-ink">{r.headline}</p>
      <p data-testid="cma-dp-sub" class="mt-1 max-w-prose text-sm text-ink-muted">{r.sub}</p>
      <p aria-hidden="true" class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
        {shown.map((k) => <span key={k} class="inline-flex items-center gap-1.5"><span class={`inline-block size-2.5 rounded-sm ${FILL[k]}`} />{NAME[k]}</span>)}
        {r.bars.some((b) => b.tick) && <span class="inline-flex items-center gap-1.5"><span class="inline-block h-3 w-0.5 bg-warn" />Drawn today</span>}
      </p>
      <ol class="mt-3 space-y-5">
        {r.bars.map((b) => { let from = 0;
          return <li key={b.key} data-testid={`cma-dp-${b.key}`}>
            <p class="flex items-baseline justify-between gap-3"><span class="text-ink">{b.label}</span><span data-testid={`cma-dp-${b.key}-whole`} class="figure whitespace-nowrap text-base text-ink-muted">{b.text}</span></p>
            <div aria-hidden="true" class="relative mt-1 h-3 rounded-full bg-ink/6">
              {b.parts.map((p) => { const left = from; from += p.n;
                return p.n > 0 && <div key={p.key} class={`absolute inset-y-0 rounded-sm ${FILL[p.key]}`} style={{ left: at(left), width: at(p.n) }} />; })}
              {b.tick && <div class={`absolute -inset-y-1 w-0.5 ${b.tick.over ? 'bg-bad' : 'bg-warn'}`} style={{ left: at(b.tick.n) }} />}
            </div>
            <p data-testid={`cma-dp-${b.key}-under`} class="mt-1 text-sm tabular-nums text-ink-muted">{b.under}</p>
          </li>; })}
      </ol>
      {r.drawn && <p data-testid="cma-dp-drawn" class={`mt-4 max-w-prose text-sm ${r.dp.over ? 'font-medium text-bad' : 'text-ink'}`}>{r.drawn}</p>}
      {r.beyond && <p data-testid="cma-dp-beyond" class="mt-2 max-w-prose text-sm text-warn">{r.beyond}</p>}
      <p class="mt-3 max-w-prose text-sm text-ink-muted">Your bank may count stock and debtors in its own way: the margins, the age of debts, and whether what you owe suppliers comes off the stock or off the drawing power. Your sanction letter says which.</p>
    </figure>}
    {JSON.stringify(t) !== JSON.stringify(BLANK_DP) && <button type="button" data-testid="cma-dp-clear" class="mt-4 inline-flex min-h-11 items-center text-sm text-link underline underline-offset-4" onClick={() => set(() => BLANK_DP)}>Clear the stock statement</button>}
  </section>;
}
