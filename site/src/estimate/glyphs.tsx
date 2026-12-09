/**
 * The tier boxes' pictures (Rahul, 09-12-2026, on the estimate's page: "Give the boxes better more contextual and informative
 * graphics, the solid blocks looks bad"). Lines and light washes, never a solid block (walk-and-space, repeat 8).
 *
 * How much work: a room seen from the front, drawn from the sections the tier takes in (the engine's `on`): the kitchen's
 * cabinets, the wardrobe, the window, the false ceiling, the sofa, the TV. What the tier adds to the one before it is in
 * ink, what it keeps from before is faint, so a row of tiers reads as the room filling up.
 *
 * How good: the floor the level's run lays in the main room (the engine's item), drawn to one scale: its tiles or slabs at
 * their size, a stone's veins, a wooden floor's boards. Bigger tiles, then marble, read as the step up.
 */
import { finishOf } from './finish';

type Part = { d: string; wash?: boolean; dot?: boolean };
/** Each section's part of the room, in a 64 × 44 box: floor at y 40, ceiling at y 6. */
const PARTS: Record<string, Part[]> = {
  structure: [{ d: 'M1 3.5H63V6H1Z', wash: true }, { d: 'M1 6H3V40H1ZM61 6H63V40H61Z', wash: true }],
  exterior: [{ d: 'M0.5 3V40.5M63.5 3V40.5' }],
  walls: [{ d: 'M3 6H61V40H3Z', wash: true }],
  flooring: [{ d: 'M3 42.5H61M9 40V42.5M15 40V42.5M21 40V42.5M27 40V42.5M33 40V42.5M39 40V42.5M45 40V42.5M51 40V42.5M57 40V42.5' }],
  ceiling: [{ d: 'M3 8.5H17V9.5H47V8.5H61' }, { d: 'M24 10.4h0.01M40 10.4h0.01', dot: true }],
  electrical: [{ d: 'M55.5 6V9.5' }, { d: 'M55.5 11h0.01', dot: true }, { d: 'M35 28.5h2v2.5h-2Z' }],
  decor: [{ d: 'M26 25.5H31V29.5H26Z' }],
  kitchen: [{ d: 'M4 31H19V40H4ZM11.5 31V40M3.5 31H19.5' }, { d: 'M4 12H19V18H4ZM11.5 12V18' }],
  wardrobes: [{ d: 'M50 14H60V40H50ZM55 14V40M53.8 27V29M56.2 27V29' }],
  doors: [{ d: 'M23 12H33V23H23ZM28 12V23M23 17.5H33' }],
  furnishings: [{ d: 'M22 11Q20.8 14 22 17T22 23T22 26M34 11Q35.2 14 34 17T34 23T34 26' }],
  appliances: [{ d: 'M37 9.8H48V12.6H37ZM38 11.9H47' }],
  electronics: [{ d: 'M37 16.5H48V23H37ZM42.5 23V24.5' }],
  furniture: [{ d: 'M24 32H45V36.5H24ZM22.5 34.5H24V40H22.5ZM45 34.5H46.5V40H45ZM24 36.5H45V38.5H24' }],
  bathrooms: [{ d: 'M8 24.5h6l-1 2.5h-4Z' }, { d: 'M11 22.5V24.5' }],
  plumbing: [{ d: 'M7 40V35.5H9' }],
  gas: [{ d: 'M16 27.5H18.5V31H16Z' }],
  water: [{ d: 'M57 1.2H62V3.5H57Z', wash: true }],
  lift: [{ d: 'M3.5 6H7V40H3.5Z' }],
};
/** The order they are drawn in: washes first, the room's things over them. */
const ORDER = ['walls', 'structure', 'exterior', 'water', 'flooring', 'ceiling', 'lift', 'doors', 'furnishings', 'decor', 'kitchen', 'gas', 'plumbing', 'bathrooms', 'appliances', 'electronics', 'wardrobes', 'furniture', 'electrical'];

/** A tier's room: its sections drawn, those it adds in ink, those it keeps faint. */
export function TierGlyph({ on, adds, current }: { on: string[]; adds: string[]; current: boolean }) {
  const has = new Set(on), fresh = new Set(adds);
  return <svg aria-hidden="true" viewBox="0 0 64 44" class="mx-auto block h-11 w-16 overflow-visible">
    {/* The bare room: floor and walls in a hairline, always there. */}
    <path d="M3 6V40H61V6" fill="none" stroke="var(--color-ink-muted)" stroke-opacity="0.45" stroke-width="0.8" vector-effect="non-scaling-stroke" />
    {ORDER.filter((id) => has.has(id)).flatMap((id) => PARTS[id].map((p, i) => {
      const ink = fresh.has(id) ? 'var(--color-ink)' : 'var(--color-ink-muted)', faint = !fresh.has(id);
      if (p.wash) return <path key={`${id}-${i}`} d={p.d} fill="var(--color-ink)" fill-opacity={id === 'walls' ? (faint ? 0.04 : 0.08) : faint ? 0.08 : 0.16}
        stroke={id === 'walls' ? 'none' : ink} stroke-opacity={faint ? 0.5 : 1} stroke-width="0.8" vector-effect="non-scaling-stroke" />;
      if (p.dot) return <path key={`${id}-${i}`} d={p.d} stroke={ink} stroke-opacity={faint ? 0.55 : 1} stroke-width="2.4" stroke-linecap="round" fill="none" />;
      return <path key={`${id}-${i}`} d={p.d} fill={faint ? 'none' : 'var(--color-ink)'} fill-opacity={faint ? 0 : current ? 0.07 : 0.05}
        stroke={ink} stroke-opacity={faint ? 0.55 : 1} stroke-width={faint ? 0.8 : 1.1} stroke-linejoin="round" vector-effect="non-scaling-stroke" />;
    }))}
  </svg>;
}

/** A level's floor, a 2.4 × 1.65 m patch at one scale: its tiles or slabs at their size, a stone's veins, a wooden floor's boards. */
export function FloorGlyph({ name, current }: { name: string | null; current: boolean }) {
  const f = finishOf(name ?? ''), W = 64, H = 44, px = W / 2.4;
  const line = { fill: 'none', stroke: current ? 'var(--color-ink)' : 'var(--color-ink-muted)', 'stroke-opacity': current ? 0.8 : 0.6, 'stroke-width': 0.8, 'vector-effect': 'non-scaling-stroke' } as const;
  const joints: string[] = [];
  if (f.t === 'tile') {
    // Laid with the long side across, rows offset by half where the tile is long.
    const a = Math.max(f.a, f.b) * px, b = Math.min(f.a, f.b) * px, half = a > b * 1.4;
    for (let y = b; y < H; y += b) joints.push(`M0 ${+y.toFixed(2)}H${W}`);
    for (let r = 0, y = 0; y < H; r++, y += b) for (let x = (half && r % 2 ? a / 2 : a); x < W; x += a) joints.push(`M${+x.toFixed(2)} ${+y.toFixed(2)}V${+Math.min(H, y + b).toFixed(2)}`);
  } else if (f.t === 'board') {
    const b = 0.2 * px, a = 1.2 * px;
    for (let r = 0, y = 0; y < H; r++, y += b) { if (y > 0) joints.push(`M0 ${+y.toFixed(2)}H${W}`); for (let x = (r % 3) * a / 3 + a / 3; x < W; x += a) joints.push(`M${+x.toFixed(2)} ${+y.toFixed(2)}V${+Math.min(H, y + b).toFixed(2)}`); }
  } else if (f.t === 'stone') {
    // Slabs of 1.2 × 0.8 m with a vein across each pair; an Italian stone's veins run bolder.
    const a = 1.2 * px, b = 0.8 * px, bold = /italian|statuario|calacatta/i.test(name ?? '');
    for (let y = b; y < H; y += b) joints.push(`M0 ${+y.toFixed(2)}H${W}`);
    for (let x = a; x < W; x += a) joints.push(`M${+x.toFixed(2)} 0V${H}`);
    return <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} class="mx-auto block h-11 w-16">
      <rect width={W} height={H} fill="var(--color-ink)" fill-opacity={current ? 0.06 : 0.035} />
      <path d={joints.join('')} {...line} stroke-opacity={0.35} />
      <path d="M-2 30C10 24 16 34 28 26S46 12 66 16M8 44C14 38 22 40 30 33S44 30 52 22M34 0C36 8 30 12 34 20" {...line} stroke-width={bold ? 1.3 : 0.8} />
      {bold && <path d="M20 0C22 6 18 10 22 16S30 20 28 30M48 44C46 38 52 34 50 28" {...line} stroke-opacity={0.45} />}
    </svg>;
  }
  return <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} class="mx-auto block h-11 w-16">
    <rect width={W} height={H} fill="var(--color-ink)" fill-opacity={current ? 0.06 : 0.035} />
    <path d={joints.join('')} {...line} />
  </svg>;
}
