/**
 * RANGE1 (D-UX-438): a figure past the usual band for this kind of business, asked once under its box. The inequality,
 * the band's words and the question are the engine's (`engine/report-bands.ts`); the source is one tap away; "Yes, it's
 * right" keeps the figure and the ask goes quiet. Never a block: the step carries on whether or not it is answered.
 *
 * The line above the words draws the same inequality to scale (show-dont-tell): a light wash for the usual band, a mark
 * for the figure typed. It places the engine's figures; it works none out (rule 12).
 */
import { LINK_BUTTON } from '../fields';
import type { BandAsk } from './limits';

/** Where a figure sits on the line, 0 to 100: the scale runs from nil to a little past the larger of band and figure. */
function scaleOf(b: BandAsk) {
  const top = Math.max(b.usual[1], b.typed, 1) * 1.15, at = (v: number) => Math.min(100, Math.max(0, (v / top) * 100));
  return { lo: at(b.usual[0]), hi: at(b.usual[1]), yours: at(b.typed) };
}

export function BandLine({ b }: { b: BandAsk }) {
  const s = scaleOf(b), wide = Math.max(s.hi - s.lo, 1.5);
  return <span aria-hidden="true" data-testid={`${b.box}-band-line`} class="band-line">
    <span class="band-line-track" />
    <span class="band-line-usual" style={{ left: `${s.lo}%`, width: `${wide}%` }} />
    <span class="band-line-yours" style={{ left: `${s.yours}%` }} />
  </span>;
}

export function AskBand({ b, onYes }: { b: BandAsk; onYes: () => void }) {
  return <span class="band-ask">
    <span class="block font-medium num text-ink">{b.eq}</span>
    <BandLine b={b} />
    <span class="block text-pretty">{b.says} {b.question}{' '}
      <a class="text-link underline underline-offset-4" href={b.source.where} target="_blank" rel="noopener">{b.source.what}</a></span>
    <span class="mt-1 flex"><button type="button" data-testid={`${b.box}-sure`} class={LINK_BUTTON} onClick={onYes}>Yes, it’s right</button></span>
  </span>;
}
