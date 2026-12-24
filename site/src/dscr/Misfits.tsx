/**
 * The DSCR's linked fields on the page (MODE2c, D-UX-435; the estimate's `MisfitNote` and `Misfits` the pattern): a figure
 * the borrower set that a later answer left behind, said on the step it belongs to with one tap that puts a fitting figure
 * in, and all of them together on the answer page with one tap for all. Never enforced: the DSCR uses them as set.
 */
import type { DscrMisfit } from '../../../engine/dscr-links';
import { LINK_BUTTON } from '../fields';
import { takeMisfit, type State } from './model';
import type { StepId } from './steps';

type Update = (f: (s: State) => State) => void;

/** The step each linked field is asked on: the tax with who borrows, the holiday with the loan's terms (tenure and holiday together). */
export const MISFIT_STEP: Record<DscrMisfit['field'], StepId> = { tax: 'who', holiday: 'loan' };

/** One misfit, under the question it belongs to: why it no longer fits, and the tap that fixes it. */
export function MisfitNote({ m, update }: { m: DscrMisfit; update: Update }) {
  return <div role="status" data-testid={`dscr-misfit-${m.field}`} class="mt-4 max-w-prose border-l-2 border-warn pl-3 text-sm">
    <p class="font-medium text-ink">{m.what}</p>
    <p class="mt-1 text-pretty text-ink-muted">{m.why}</p>
    <button type="button" data-testid={`dscr-misfit-${m.field}-take`} class={`mt-2 ${LINK_BUTTON}`} onClick={() => update((s) => takeMisfit(s, m))}>{m.takeText}</button>
  </div>;
}

/** Every misfit on the answer page, in both ways, with one tap to take every fix. */
export function Misfits({ ms, update }: { ms: DscrMisfit[]; update: Update }) {
  if (!ms.length) return null;
  const n = ms.length;
  return <div data-testid="dscr-misfits" class="mt-8 max-w-[44rem]">
    <h3 class="text-base font-semibold text-ink">{n === 1 ? 'One of your figures no longer fits the rest' : `${n} of your figures no longer fit the rest`}</h3>
    <p class="mt-1 text-sm text-ink-muted">The DSCR uses them as you set them. Use the matching figure if you prefer.</p>
    {ms.map((m) => <MisfitNote key={m.field} m={m} update={update} />)}
    {n > 1 && <button type="button" data-testid="dscr-misfits-all" class={`mt-4 ${LINK_BUTTON}`} onClick={() => update((s) => ms.reduce(takeMisfit, s))}>Use all {n}</button>}
  </div>;
}
