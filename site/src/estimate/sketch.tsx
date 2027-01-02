/**
 * A drawing's marks as SVG in the page's tokens, light and dark alike: the one renderer for the estimate's drawings. It
 * imports types alone, so a part on the page's first script (the notes on figures outside the usual rules, PlanEstimate.tsx)
 * can draw what the engine worked out without pulling the engine into the first load (GOTCHAS, the working loads late).
 */
import type { Drawing, Mark, Paint } from './drawing';

const PALE = new Set(['passage', 'balcony', 'stair', 'lift']);
/** The rooms with a colour of their own in Colour, the same as their share of the cost in the estimate's chart. */
const HUED = new Set(['living', 'bedroom', 'kitchen', 'bath', 'pooja', 'study', 'utility', 'store']);

/**
 * A mark's paint as SVG attributes, in the page's tokens: light and dark alike. In Colour (`hue`) each room takes a light
 * tint of its kind's colour, at 0.2: the muted sides on the deepest (the pooja room's, the study's) keep 5.2:1 in light
 * and 9:1 in dark; the passage, balcony and stair stay pale.
 */
export function paint(c: Paint, px: number, hue = false): Record<string, string | number> {
  const stroke = (color: string, w: number, more: Record<string, string | number> = {}) => ({ fill: 'none', stroke: color, 'stroke-width': w, 'vector-effect': 'non-scaling-stroke', ...more });
  // Rahul liked the plan in greys (27-11-2026): each room in the ink's tone, the passage, balcony and stair paler, a room
  // a rule is broken for tinted red; the ink turns light in dark mode, so the rooms stay seen there. The red at 0.24: at
  // 0.12 a broken room read darker than the rest in dark mode, not redder, and the muted sides on it keep 4.5:1 in light.
  if (c.startsWith('room-')) {
    const k = c.slice(5);
    if (k === 'bad') return { fill: 'var(--color-bad)', 'fill-opacity': 0.24 };
    if (hue && HUED.has(k)) return { fill: `var(--share-${k})`, 'fill-opacity': 0.2 };
    return { fill: PALE.has(k) ? 'var(--share-passage)' : 'var(--color-ink)', 'fill-opacity': 0.18 };
  }
  switch (c) {
    case 'wall': return stroke('var(--color-ink)', 2.25, { 'stroke-linecap': 'square' });
    case 'line': return stroke('var(--color-ink-muted)', 1);
    case 'faint': return stroke('var(--color-ink-muted)', 0.9);
    case 'dash': return stroke('var(--color-bad)', 1.25, { 'stroke-dasharray': `${5 / px} ${3 / px}` });
    case 'bad': return stroke('var(--color-bad)', 1.5, { 'stroke-dasharray': `${5 / px} ${3 / px}` });
    case 'below': return stroke('var(--color-ink-muted)', 1.25, { 'stroke-dasharray': `${6 / px} ${4 / px}` });
    case 'earth': return stroke('var(--color-ink-muted)', 0.9);
    case 'win': case 'shaft': return { fill: 'var(--color-surface)', stroke: 'var(--color-ink)', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' };
    case 'dot': return { fill: 'var(--color-ink)' };
    case 'entry': return { fill: 'var(--color-ink)' };
    case 'slab': return { fill: 'var(--color-ink)', 'fill-opacity': 0.6 };
    case 'water': return { fill: 'var(--color-link)', 'fill-opacity': 0.16, stroke: 'var(--color-link)', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' };
    case 'person': return { fill: 'var(--color-ink-muted)', 'fill-opacity': 0.5 };
    case 'old': return { fill: 'var(--color-ink)', 'fill-opacity': 0.05 };
    case 'muted': return { fill: 'var(--color-ink-muted)' };
    case 'text': return { fill: 'var(--color-ink)' };
    case 'warn': return { fill: 'var(--color-bad)' };
    default: return {};
  }
}

export function mark(m: Mark, i: number, px: number, hatch: string) {
  if (m.t === 'rect') return m.c === 'pave'
    ? <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} fill={`url(#${hatch})`} />
    : <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} {...paint(m.c, px)} />;
  if (m.t === 'path') return <path key={i} d={m.d} {...paint(m.c, px)} />;
  if (m.t === 'circle') return <circle key={i} cx={m.x} cy={m.y} r={m.r} {...paint(m.c, px)} />;
  // A halo in the page's colour keeps a label readable where a door's swing or a point crosses it.
  return <text key={i} x={m.x} y={m.y} font-size={m.s} text-anchor={m.a ?? 'start'} font-weight={m.b ? 600 : 400} {...paint(m.c, px)}
    stroke="var(--color-surface)" stroke-width={3} stroke-linejoin="round" paint-order="stroke" vector-effect="non-scaling-stroke">{m.text}</text>;
}

/** A drawing at its own scale, never larger: its text was set for it. */
export function Sketch({ d, id, class: cls }: { d: Drawing; id: string; class?: string }) {
  const hatch = `${id}-pave`, step = 0.45;
  return <svg data-testid={id} viewBox={`0 ${+(d.top ?? 0).toFixed(3)} ${+d.w.toFixed(3)} ${+(d.h - (d.top ?? 0)).toFixed(3)}`} role="img" aria-label={d.label}
    class={`mx-auto h-auto w-full ${cls ?? 'block'}`} style={{ maxWidth: `${Math.round(d.w * d.px)}px` }}>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={step} height={step} patternTransform="rotate(45)">
      <path d={`M0 0L0 ${step}`} stroke="var(--color-ink-muted)" stroke-opacity="0.35" stroke-width={1 / d.px} /></pattern></defs>
    {d.marks.map((m, i) => mark(m, i, d.px, hatch))}
  </svg>;
}

