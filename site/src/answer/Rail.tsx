/** One vertical rail of a slider deck (the home loan's, and the eligibility's since ELIG-BOOST): a track the finger or mouse
 * drags, and the arrow keys, Page Up and Down, Home and End. A finger takes it only on the rail and its thumb, so the page
 * still scrolls past the deck (HLP1); while it moves, a pill over the thumb says its value (`on`), and its word sits under
 * the rail. The styles are `sliders.css`'s. It holds a place on a list of `max + 1`, never a figure. */
import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';

export interface RailProps {
  testid: string; letter: string; label: string; short: string;
  /** Its place, 0 to `max`, and the value there in words. */
  at: number; max: number; text: string;
  /** Which of the deck's rails it is, from 1: its colour, and the pill kept inside the deck at either end. */
  n: number; of: number; to: (at: number) => void;
  /** Touched, whether or not it moved. */
  touched?: () => void;
  on: boolean; held: boolean; grab: () => void; drop: () => void;
  /** What the pill says, where the word and its value would run past the deck. */
  pill?: string;
  /** Under its word: where it stands. */
  below?: ComponentChildren;
}

export function Rail({ testid, letter, label, short, at, max, text, n, of, to, touched, on, held, grab, drop, pill, below }: RailProps) {
  const track = useRef<HTMLSpanElement>(null), f = max ? at / max : 0;
  const go = (i: number, buzz = false) => {
    const next = Math.min(max, Math.max(0, i));
    touched?.();
    if (next === at) return;
    if (buzz && typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(4);
    to(next);
  };
  const fromY = (y: number) => { const r = track.current?.getBoundingClientRect(); if (r) go(Math.round(Math.min(1, Math.max(0, (r.bottom - y) / r.height)) * max), true); };
  const key = (e: KeyboardEvent) => {
    const big = Math.max(1, Math.round(max / 10));
    const next = ({ ArrowUp: at + 1, ArrowRight: at + 1, ArrowDown: at - 1, ArrowLeft: at - 1, PageUp: at + big, PageDown: at - big, Home: 0, End: max } as Record<string, number>)[e.key];
    if (next === undefined) return;
    e.preventDefault(); go(next);
  };
  const end = n === 1 ? ' is-first' : n === of ? ' is-last' : '';
  /** In the rail's top part the pill rides under the thumb, so it never covers the strip over the rails (HLP2). */
  const low = f > 0.85;
  return <div role="slider" tabIndex={0} aria-orientation="vertical" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={at} aria-valuetext={text}
    data-testid={testid} class={`ans-col${held ? ' is-held' : ''}`} style={{ '--c': `var(--s${n})` }} onKeyDown={key}
    onPointerDown={(e) => { const el = e.currentTarget as HTMLElement; if (e.pointerType !== 'mouse' && !(e.target as Element).closest('.ans-track')) return; e.preventDefault(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); grab(); fromY(e.clientY); }}
    onPointerMove={(e) => { if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) fromY(e.clientY); }}
    onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop}>
    <span ref={track} class="ans-track" aria-hidden="true">
      <span class="ans-fill" style={{ height: `${f * 100}%` }} />
      <span class="ans-thumb hs-thumb" style={{ bottom: `${f * 100}%` }}>{letter}</span>
      {on && <span class={`hs-pill${end}${low ? ' is-low' : ''}`} style={low ? { top: `${(1 - f) * 100}%` } : { bottom: `${f * 100}%` }}>{pill ?? `${short} · ${text}`}</span>}
    </span>
    <span class="hs-cap" aria-hidden="true">{short}</span>
    {below}
  </div>;
}
