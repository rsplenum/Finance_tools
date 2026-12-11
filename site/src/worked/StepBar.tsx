/**
 * The step bar (UX-43.4; Rahul, 10-12-2026: "a cool effect for a vertical menu selector ... a same bar in the left on
 * desktop and when user hovers over it and clicks it, it can take the user to that page"; the demo in
 * `docs/design-reference/ux43-demos/`, "The step bar"). The steps' index on the left of the step from 1280 px: every step
 * by name, a line down their left that bends toward the step under the pointer (or the keyboard's focus) and holds a bend
 * at the step in hand. A click opens that step, as the case rail's tap does. The case so far stays on the right
 * (D-UX-433): progress and answers are said there, so the bar says only where you are (Say it once).
 *
 * Below 1280 px it is not drawn: three columns would squeeze the questions, and the case rail on the right names every
 * step. Without motion wanted the bend moves at once. Nothing is worked out here; the tool hands in its steps.
 */
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';

export interface BarStep { id: string; name: string; full?: string }

/** The bend: how far it reaches (px), how wide it spreads (px), the line's resting x. */
const AMP = 9, SIG = 14, X0 = 6, W = 26;
const bump = (y: number, at: number, k: number) => k * Math.exp(-((y - at) ** 2) / (2 * SIG * SIG));

/** Its name for a screen reader, apart from the case rail's ("Steps of the DSCR"): two landmarks, two names. */
const LABEL = "Go to a step";

export function StepBar({ steps, at, onGo, label = LABEL, tid }: {
  steps: BarStep[]; at: number; onGo: (i: number) => void; label?: string;
  /** A step's test id, as the tool's checks know it. */
  tid: (id: string) => string;
}) {
  const list = useRef<HTMLOListElement>(null), svg = useRef<SVGSVGElement>(null);
  // The bend's state, eased toward its target each frame: the step in hand (`ay`) and the pointer (`hy`, `hA` its strength).
  const st = useRef({ ay: 0, hy: 0, hA: 0, ready: false }), tgt = useRef({ ay: 0, hy: 0, hA: 0 }), raf = useRef(0), centres = useRef<number[]>([]);

  const draw = () => {
    const ol = list.current, s = svg.current;
    if (!ol || !s) return;
    const H = ol.offsetHeight, { ay, hy, hA } = st.current;
    const pts: string[] = [];
    for (let y = 0; y <= H; y += 2) pts.push(`${(X0 + AMP * Math.max(bump(y, ay, 1), bump(y, hy, hA))).toFixed(2)},${y}`);
    const d = `M${pts.join(' L')}`;
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    s.style.height = `${H}px`;
    s.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
    s.querySelector('rect')?.setAttribute('y', String(ay - 18));
    // Each name leans a little with the line, so the bend reads as touching it.
    ol.querySelectorAll<HTMLElement>(':scope > li > button').forEach((b, i) => {
      const c = centres.current[i] ?? 0;
      b.style.setProperty('--lean', `${(5 * Math.max(bump(c, ay, 1), bump(c, hy, hA))).toFixed(2)}px`);
    });
  };
  const tick = () => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, k = still ? 1 : 0.2;
    let moving = false;
    for (const key of ['ay', 'hy', 'hA'] as const) {
      const dv = tgt.current[key] - st.current[key];
      if (Math.abs(dv) > 0.05) { st.current[key] += dv * k; moving = true; } else st.current[key] = tgt.current[key];
    }
    draw();
    raf.current = moving ? requestAnimationFrame(tick) : 0;
  };
  const go = () => { if (!raf.current) raf.current = requestAnimationFrame(tick); };
  const measure = () => {
    const ol = list.current;
    if (!ol) return;
    centres.current = [...ol.querySelectorAll<HTMLElement>(':scope > li > button')].map((b) => b.offsetTop + b.offsetHeight / 2);
    tgt.current.ay = centres.current[at] ?? 0;
    // The first draw puts the bend at the step in hand at once; a later step glides to it.
    if (!st.current.ready && ol.offsetHeight) { st.current.ay = tgt.current.ay; st.current.ready = true; }
    draw();
    go();
  };

  useLayoutEffect(measure, [at, steps.map((x) => x.full ?? x.name).join('|')]);
  useEffect(() => {
    const ol = list.current;
    if (!ol) return;
    const seen = new ResizeObserver(measure);
    seen.observe(ol);
    return () => { seen.disconnect(); cancelAnimationFrame(raf.current); raf.current = 0; };
  }, []);

  const hover = (y: number) => { if (tgt.current.hA === 0) st.current.hy = y; tgt.current.hy = y; tgt.current.hA = 1; go(); };
  const away = () => { tgt.current.hA = 0; go(); };

  return <nav aria-label={label} data-step-bar class="step-bar"
    onPointerMove={(e) => { const r = list.current?.getBoundingClientRect(); if (r) hover(Math.min(r.height, Math.max(0, e.clientY - r.top))); }}
    onPointerLeave={away}>
    <svg ref={svg} aria-hidden="true" class="step-bar-line" width={W}>
      <defs><clipPath id="step-bar-now"><rect x="0" y="0" width={W} height="36" /></clipPath></defs>
      <path class="step-bar-rest" fill="none" stroke-width="1.5" stroke-linecap="round" />
      <path class="step-bar-here" fill="none" stroke-width="2.5" stroke-linecap="round" clip-path="url(#step-bar-now)" />
    </svg>
    <ol ref={list}>
      {steps.map((s, i) => <li key={s.id}>
        <button type="button" data-testid={tid(s.id)} aria-current={i === at ? 'step' : undefined} onClick={() => onGo(i)}
          onFocus={() => hover(centres.current[i] ?? 0)} onBlur={away}>{s.full ?? s.name}</button>
      </li>)}
    </ol>
  </nav>;
}
