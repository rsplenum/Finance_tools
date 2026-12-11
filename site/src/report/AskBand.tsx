/**
 * RANGE1 (D-UX-438): a figure past the usual band for this kind of business, asked once under its box. The band and the
 * question are the engine's (`engine/report-bands.ts`); the source is one tap away; "Yes, it's right" keeps the figure and
 * the ask goes quiet. Never a block: the step carries on whether or not it is answered.
 */
import { LINK_BUTTON } from '../fields';
import type { BandAsk } from './limits';

export function AskBand({ b, onYes }: { b: BandAsk; onYes: () => void }) {
  return <span class="band-ask">
    {b.text}{' '}
    <a class="text-link underline underline-offset-4" href={b.source.where} target="_blank" rel="noopener">{b.source.what}</a>
    <span class="mt-1 flex"><button type="button" data-testid={`${b.box}-sure`} class={LINK_BUTTON} onClick={onYes}>Yes, it’s right</button></span>
  </span>;
}
