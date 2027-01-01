/**
 * Vertical left-column journey bookmarks (1440x1080 video & StepBar UX-43.4),
 * powered by the shared Gaussian track geometry in `./track`.
 */
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { leanFor, trackPaths } from './track';
import { still } from '../still';

export interface BarStep {
  id: string;
  name: string;
  full?: string;
  done?: boolean;
}

const AMP = 9, SIG = 14, X0 = 6, W = 26;
const LABEL = 'Go to a step';

export function StepBar({ steps, at, onGo, label = LABEL, tid }: {
  steps: BarStep[];
  at: number;
  onGo: (i: number) => void;
  label?: string;
  tid: (id: string) => string;
}) {
  const list = useRef<HTMLOListElement>(null), svg = useRef<SVGSVGElement>(null);
  const st = useRef({ ay: 0, hy: 0, hA: 0, ready: false });
  const tgt = useRef({ ay: 0, hy: 0, hA: 0 });
  const raf = useRef(0);
  const centres = useRef<number[]>([]);

  const draw = () => {
    const ol = list.current, s = svg.current;
    if (!ol || !s) return;
    const H = ol.offsetHeight;
    if (!H) return;
    const { ay, hy, hA } = st.current;
    const state = { aPos: ay, aAmp: 1, hPos: hy, hAmp: hA };
    const { d, clipStart, clipSpan } = trackPaths(state, {
      length: H,
      baseline: X0,
      amp: AMP,
      direction: 1,
      sigma: SIG,
      activeHalf: 18,
      minStep: 2,
    });
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    s.style.height = `${H}px`;
    s.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
    const rect = s.querySelector('rect');
    if (rect) {
      rect.setAttribute('y', String(clipStart));
      rect.setAttribute('height', String(clipSpan));
    }
    ol.querySelectorAll<HTMLElement>(':scope > li > button').forEach((b, i) => {
      const c = centres.current[i] ?? 0;
      const lean = 5 * leanFor(c, state, SIG);
      b.style.setProperty('--lean', `${lean.toFixed(2)}px`);
    });
  };

  const tick = () => {
    const k = still() ? 1 : 0.22;
    let moving = false;
    for (const key of ['ay', 'hy', 'hA'] as const) {
      const dv = tgt.current[key] - st.current[key];
      if (Math.abs(dv) > 0.05) { st.current[key] += dv * k; moving = true; }
      else st.current[key] = tgt.current[key];
    }
    draw();
    raf.current = moving ? requestAnimationFrame(tick) : 0;
  };

  const go = () => {
    if (still()) {
      st.current.ay = tgt.current.ay;
      st.current.hy = tgt.current.hy;
      st.current.hA = tgt.current.hA;
      draw();
      return;
    }
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  };

  const measure = () => {
    const ol = list.current;
    if (!ol) return;
    centres.current = [...ol.querySelectorAll<HTMLElement>(':scope > li > button')].map((b) => b.offsetTop + b.offsetHeight / 2);
    tgt.current.ay = centres.current[at] ?? 0;
    if (!st.current.ready && ol.offsetHeight) {
      st.current.ay = tgt.current.ay;
      st.current.ready = true;
    }
    draw();
    go();
  };

  useLayoutEffect(measure, [at, steps.map((x) => x.full ?? x.name).join('|')]);
  // A row that scrolls sideways (a phone): the step on screen kept whole in view, 16 px clear of the row's edge, never moving
  // the page itself. Again whenever its pill or the row changes width: the page's own face arrives after the first draw and
  // widens every pill, which left the last one cut (UX-104.5).
  useEffect(() => {
    const ol = list.current, b = ol?.querySelectorAll<HTMLElement>(':scope > li > button')[at];
    if (!ol || !b) return;
    // A side with more steps past it fades, so a pill cut by the edge reads as a row to slide, never as a fault (UX-128).
    const edges = () => { const most = ol.scrollWidth - ol.clientWidth;
      ol.toggleAttribute('data-more-left', most > 1 && ol.scrollLeft > 1); ol.toggleAttribute('data-more-right', most > 1 && ol.scrollLeft < most - 1); };
    const show = () => {
      if (ol.scrollWidth <= ol.clientWidth) return edges();
      const row = ol.getBoundingClientRect(), pill = b.getBoundingClientRect();
      if (pill.right + 16 > row.right) ol.scrollLeft += pill.right + 16 - row.right;
      else if (pill.left - 16 < row.left) ol.scrollLeft -= row.left - pill.left + 16;
      edges();
    };
    show();
    ol.addEventListener('scroll', edges, { passive: true });
    const seen = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(show);
    ol.querySelectorAll(':scope > li').forEach((li) => seen?.observe(li));
    seen?.observe(ol);
    return () => { ol.removeEventListener('scroll', edges); seen?.disconnect(); };
  }, [at, steps.length]);
  useEffect(() => {
    const ol = list.current;
    if (!ol) return;
    const seen = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    seen?.observe(ol);
    return () => {
      seen?.disconnect();
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, []);

  const hover = (y: number) => {
    if (tgt.current.hA === 0) st.current.hy = y;
    tgt.current.hy = y;
    tgt.current.hA = 1;
    go();
  };
  const away = () => { tgt.current.hA = 0; go(); };

  return (
    <nav
      aria-label={label}
      data-step-bar
      data-under-bar
      class="step-bar"
      onPointerMove={(e) => {
        const r = list.current?.getBoundingClientRect();
        if (r) hover(Math.min(r.height, Math.max(0, e.clientY - r.top)));
      }}
      onPointerLeave={away}
    >
      <svg ref={svg} aria-hidden="true" class="step-bar-line" width={W}>
        <defs><clipPath id="step-bar-now"><rect x="0" y="0" width={W} height="36" /></clipPath></defs>
        <path class="step-bar-rest" fill="none" stroke-width="1.5" stroke-linecap="round" />
        <path class="step-bar-here" fill="none" stroke-width="2.5" stroke-linecap="round" clip-path="url(#step-bar-now)" />
      </svg>
      <ol ref={list}>
        {steps.map((s, i) => (
          <li key={s.id} data-done={s.done ? '' : undefined}>
            <button
              type="button"
              data-testid={tid(s.id)}
              aria-current={i === at ? 'step' : undefined}
              onClick={() => onGo(i)}
              onFocus={() => hover(centres.current[i] ?? 0)}
              onBlur={away}
            >
              <span>{s.full ?? s.name}</span>
              {s.done && i !== at && <span aria-hidden="true" class="step-bar-tick">✓</span>}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
