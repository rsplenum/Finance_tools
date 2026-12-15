/** A picture of rupees on the screen: the SVG drawn from `stripRects`, revealed once (clip-path) when it first shows. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { stripRects, type StripSpec, type SegKind } from './strip';

const FILL: Record<SegKind, string> = {
  cash: 'var(--cash)', spill: 'url(#hatch)', pay: 'var(--pay)', cushion: 'var(--cushion)', keep: 'var(--keep)', running: 'var(--running)', emi: 'var(--emi)', left: 'var(--left)', over: 'url(#hatch)',
};

/** Width the SVG lays out at: the container's, read once mounted and on resize. */
function useWidth(): [preact.RefObject<HTMLDivElement>, number] {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.round(el.getBoundingClientRect().width)));
    ro.observe(el); setW(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export function Strip({ spec, all, label, reveal }: { spec: StripSpec; all: StripSpec[]; label: string; reveal: boolean }) {
  const [ref, width] = useWidth();
  // The wipe plays once; its classes go when it ends, so nothing (a re-layout, a print, a capture) can play it again.
  const [played, setPlayed] = useState(!reveal);
  useEffect(() => { if (!played && width) { const t = setTimeout(() => setPlayed(true), 900); return () => clearTimeout(t); } }, [width, played]);
  const on = reveal && !played;
  const idx = all.indexOf(spec), r = width ? stripRects(all, width)[idx] : undefined;
  return (
    <div ref={ref}>
      {r && (
        <svg viewBox={`0 0 ${width} ${r.height + 26}`} width={width} height={r.height + 26} role="img" aria-label={label}>
          <defs>
            <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="var(--red-wash)" /><rect width="2.5" height="6" fill="var(--red)" />
            </pattern>
          </defs>
          <g class={on ? 'reveal' : undefined}>
            {r.lanes.map((l) => l.rects.map((x) => (
              <rect x={x.x} y={l.y} width={x.w} height={22} rx={3} fill={FILL[x.kind]} stroke={x.kind === 'cushion' ? 'var(--edge)' : x.kind === 'spill' || x.kind === 'over' ? 'var(--red)' : 'none'} stroke-width={x.kind === 'cushion' || x.kind === 'spill' || x.kind === 'over' ? 1.5 : 0} stroke-dasharray={x.kind === 'cushion' ? '4 3' : undefined} />
            )))}
            {r.notch && <line x1={r.notch.x} x2={r.notch.x} y1={r.notch.y0} y2={r.notch.y1} stroke="var(--ink)" stroke-width={2} />}
          </g>
          <g class={on ? 'reveal-label' : undefined} font-size="14">
            {r.lanes.map((l) => (
              <>
                <text x={0} y={l.textY} fill="var(--ink)">{l.text}</text>
                {l.right && <text x={l.right.x} y={l.textY} text-anchor="end" fill={l.right.tone === 'red' ? 'var(--red)' : 'var(--ink)'} font-weight="700">{l.right.text}</text>}
              </>
            ))}
            {r.notch && <text x={Math.min(Math.max(r.notch.x, 0), width)} y={r.height + 22} text-anchor={r.notch.x > width - 90 ? 'end' : r.notch.x < 90 ? 'start' : 'middle'} fill="var(--ink)">{r.notch.label}</text>}
          </g>
        </svg>
      )}
    </div>
  );
}
