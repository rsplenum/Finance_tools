/**
 * What the estimate assumes, drawn (NEW4, Rahul 27-11-2026: "you have dimensions, you can communicate through sketches of
 * room by use of graphics"): the rooms as a plan, the height as a cut through the home, a new house on its plot, and a small
 * picture for each of the rest; each with one tap for its reasons and sources. Simple's "What we assumed" and
 * Professional's "What the estimate assumes" alike. The marks are drawing.ts's, every figure in them the engine's.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { SourceOf, type AssumedRow } from '../fields';
import { inr } from '../../../engine/util';
import { SOURCE } from '../../../engine/library';
import { LAYOUT, check, layoutOf, moved, stepped, turned, type Home, type Layout } from '../../../engine/layout';
import { NARROW, WIDE, floorNames, placed, planDrawing, sidesText, type Drawing, type DrawnView, type Finish, type Mark, type Paint, type PlanDrawing, type RoomsPlan } from './drawing';

const D = {
  rooms: 'The rooms', height: 'The height', plot: 'The plot',
  doors: (n: number) => `${n} door${n === 1 ? '' : 's'}`, windows: (n: number) => (n === 1 ? '1 window or vent' : `${n} windows and vents`),
  points: (n: number) => `${n} electrical point${n === 1 ? '' : 's'}`,
  planNote: 'Each room to one scale, at the size the estimate prices, laid out as Indian homes usually are. Moving a room never changes the price.',
  partNote: (what: string) => `${what} in colour, the rest of the home faint.`,
  heightNote: (house: boolean) => (house ? 'Drawn to scale; the tanks are symbols.' : 'Drawn to scale.'),
  plotNote: 'To scale from above, the front at the bottom.',
  why: 'Why, and the sources', hide: 'Hide',
  on: 'In', off: 'Left out',
  cheaper: '← cheaper', dearer: 'dearer →', average: 'Labour against the average of these cities, × 1 in the middle.',
  each: 'For each sq ft built',
};

const PALE = new Set(['passage', 'balcony', 'stair']);
/** The rooms with a colour of their own in Colour, the same as their share of the cost in the estimate's chart. */
const HUED = new Set(['living', 'bedroom', 'kitchen', 'bath', 'pooja', 'study', 'utility', 'store']);

/**
 * A mark's paint as SVG attributes, in the page's tokens: light and dark alike. In Colour (`hue`) each room takes a light
 * tint of its kind's colour, at 0.2: the muted sides on the deepest (the pooja room's, the study's) keep 5.2:1 in light
 * and 9:1 in dark; the passage, balcony and stair stay pale.
 */
function paint(c: Paint, px: number, hue = false): Record<string, string | number> {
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

function mark(m: Mark, i: number, px: number, hatch: string) {
  if (m.t === 'rect') return m.c === 'pave'
    ? <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} fill={`url(#${hatch})`} />
    : <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} {...paint(m.c, px)} />;
  if (m.t === 'path') return <path key={i} d={m.d} {...paint(m.c, px)} />;
  if (m.t === 'circle') return <circle key={i} cx={m.x} cy={m.y} r={m.r} {...paint(m.c, px)} />;
  // A halo in the page's colour keeps a label readable where a door's swing or a point crosses it.
  return <text key={i} x={m.x} y={m.y} font-size={m.s} text-anchor={m.a ?? 'start'} font-weight={m.b ? 600 : 400} {...paint(m.c, px)}
    stroke="var(--color-surface)" stroke-width={3} stroke-linejoin="round" paint-order="stroke" vector-effect="non-scaling-stroke">{m.text}</text>;
}

/**
 * A room's floor as a faint texture over its tint, laid from its corner along its longer side: its tiles or slabs to
 * scale, a wooden floor's boards, or a stone's veins. None where tiles would be drawn closer than 5 px apart.
 */
function floorOf(f: Finish | undefined, id: string, x: number, y: number, w: number, h: number, px: number) {
  if (!f || f.t === 'plain') return null;
  const along = w >= h, ink = { fill: 'none', stroke: 'var(--color-ink)', 'stroke-opacity': 0.16, 'stroke-width': 0.8 / px };
  const xy = (u: number, v: number) => (along ? `${+u.toFixed(3)} ${+v.toFixed(3)}` : `${+v.toFixed(3)} ${+u.toFixed(3)}`);
  const at = (pw: number, ph: number, d: string, o = ink) => <pattern id={id} patternUnits="userSpaceOnUse" x={x} y={y} width={along ? pw : ph} height={along ? ph : pw}><path d={d} {...o} /></pattern>;
  if (f.t === 'tile') {
    const L = Math.max(f.a, f.b), S = Math.min(f.a, f.b);
    return S * px < 5 ? null : at(L, S, `M${xy(0, 0)}L${xy(L, 0)}M${xy(0, 0)}L${xy(0, S)}`);
  }
  if (f.t === 'board') return at(1.2, 0.3, `M${xy(0, 0)}L${xy(1.2, 0)}M${xy(0, 0.15)}L${xy(1.2, 0.15)}M${xy(0, 0)}L${xy(0, 0.15)}M${xy(0.6, 0.15)}L${xy(0.6, 0.3)}`);
  return at(3, 3, `M${xy(-0.2, 0.6)}C${xy(0.6, 0.3)} ${xy(1.1, 1.2)} ${xy(1.9, 0.9)}S${xy(2.8, 0.4)} ${xy(3.2, 0.7)}M${xy(-0.2, 2.3)}C${xy(0.7, 1.9)} ${xy(1.5, 2.7)} ${xy(2.2, 2.1)}S${xy(2.9, 1.7)} ${xy(3.2, 1.9)}M${xy(1.2, 1.3)}C${xy(1.6, 1.5)} ${xy(1.9, 1.4)} ${xy(2.4, 1.7)}`,
    { ...ink, 'stroke-opacity': 0.2, 'stroke-width': 0.9 / px });
}

/** A drawing at its own scale, never larger: its text was set for it. */
export function Sketch({ d, id, class: cls }: { d: Drawing; id: string; class?: string }) {
  const hatch = `${id}-pave`, step = 0.45;
  return <svg data-testid={id} viewBox={`0 0 ${+d.w.toFixed(3)} ${+d.h.toFixed(3)}`} role="img" aria-label={d.label}
    class={`mx-auto h-auto w-full ${cls ?? 'block'}`} style={{ maxWidth: `${Math.round(d.w * d.px)}px` }}>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={step} height={step} patternTransform="rotate(45)">
      <path d={`M0 0L0 ${step}`} stroke="var(--color-ink-muted)" stroke-opacity="0.35" stroke-width={1 / d.px} /></pattern></defs>
    {d.marks.map((m, i) => mark(m, i, d.px, hatch))}
  </svg>;
}

/** One tap for a panel's reasons and sources: each assumption it draws, what it is and why, and where it is from. */
function WhyTap({ rows, testid }: { rows: AssumedRow[]; testid: string }) {
  const [open, setOpen] = useState(false), panel = `${testid}-panel`;
  if (!rows.length) return null;
  return <div class="mt-2 text-sm">
    <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)} data-testid={testid}
      class="inline-flex min-h-11 items-center text-link underline underline-offset-4">{open ? D.hide : D.why}<span class="sr-only">: {rows.filter((r) => r.value).map((r) => r.what).join(', ')}</span></button>
    <div id={panel} data-testid={panel} hidden={!open} class="space-y-3 border-l-2 border-line pl-3 text-ink-muted">
      {rows.map((r) => <div key={r.id} class="space-y-1">
        <p><span class="font-medium text-ink">{r.value ? `${r.what}: ${r.value}.` : r.what}</span>{r.reason && ` ${r.reason}`}</p>
        <SourceOf r={r} />
      </div>)}
    </div>
  </div>;
}

function Panel(p: { testid: string; title: string; facts?: string; act?: ComponentChildren; note?: string; rows: AssumedRow[]; children: ComponentChildren; class?: string }) {
  return <section data-testid={p.testid} aria-labelledby={`${p.testid}-h`} class={`min-w-0 rounded-card border border-line bg-surface p-3 sm:p-4 ${p.class ?? ''}`}>
    <div class="flex flex-wrap items-baseline justify-between gap-x-3">
      <h3 id={`${p.testid}-h`} class="font-heading text-base font-semibold text-ink">{p.title}</h3>{p.act}
    </div>
    {p.facts && <p data-testid={`${p.testid}-facts`} class="text-sm text-ink">{p.facts}</p>}
    <div class="mt-3">{p.children}</div>
    {p.note && <p class="mt-2 text-xs text-ink-muted">{p.note}</p>}
    <WhyTap rows={p.rows} testid={`${p.testid}-why`} />
  </section>;
}

/** The plan's key: a door's swing, a window in its wall, a point; each with the estimate's count. */
function Key({ v, testid }: { v: DrawnView; testid: string }) {
  return <ul data-testid={testid} class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
    <li class="flex items-center gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><path d="M2 14V3M2 14H13A11 11 0 0 0 2 3" fill="none" stroke="var(--color-ink-muted)" stroke-width="1.2" /></svg>{D.doors(v.plan.doors)}</li>
    <li class="flex items-center gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><path d="M0 8H16" stroke="var(--color-ink)" stroke-width="2" /><rect x="3" y="5.5" width="10" height="5" fill="var(--color-surface)" stroke="var(--color-ink)" /><path d="M3 8H13" stroke="var(--color-ink-muted)" /></svg>{D.windows(v.plan.windows)}</li>
    <li class="flex items-center gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><circle cx="8" cy="8" r="2.6" fill="var(--color-ink)" /></svg>{D.points(v.plan.points)}</li>
  </ul>;
}

/** The sections the work has, each in or left out. */
function SectionChips({ v }: { v: DrawnView }) {
  return <ul class="flex flex-wrap gap-1.5 text-xs">
    {v.sections.map((x) => <li key={x.name} class={`rounded-full border px-2 py-0.5 ${x.on ? 'border-ink/20 bg-ink/8 text-ink' : 'border-dashed border-line text-ink-muted line-through decoration-ink-muted/60'}`}>
      <span class="sr-only">{x.on ? D.on : D.off}: </span>{x.name}</li>)}
  </ul>;
}

/**
 * The city's factor on labour against the other cities the rates have a figure for, each a bar from their average: left
 * for cheaper, right for dearer, this city's in ink.
 */
function CityBars({ c }: { c: NonNullable<DrawnView['city']> }) {
  const most = Math.max(...c.cities.map((x) => Math.abs(x.factor - 1)), 0.01), w = (f: number) => (Math.abs(f - 1) / most) * 50;
  return <div>
    <div aria-hidden="true" class="mb-1 grid grid-cols-[5.5rem_1fr_3rem] gap-2 text-[11px] text-ink-muted"><span /><span class="flex justify-between"><span>{D.cheaper}</span><span>{D.dearer}</span></span><span /></div>
    <ul class="space-y-1 text-xs">
      {[...c.cities].sort((a, b) => a.factor - b.factor).map((x) => <li key={x.name} class="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-2">
        <span class={`truncate ${x.on ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{x.name}</span>
        <span aria-hidden="true" class="relative h-3">
          <span class="absolute inset-y-[-3px] left-1/2 w-px bg-ink-muted/50" />
          <span class={`absolute inset-y-0 rounded-sm ${x.on ? 'bg-ink' : 'bg-ink-muted/35'}`} style={x.factor < 1 ? { right: '50%', width: `${w(x.factor)}%` } : { left: '50%', width: `${w(x.factor)}%` }} />
        </span>
        <span class={`text-right tabular-nums ${x.on ? 'font-semibold text-ink' : 'text-ink-muted'}`}>× {x.factor.toFixed(3)}</span>
      </li>)}
    </ul>
    <p class="mt-1 text-[11px] text-ink-muted">{D.average}</p>
  </div>;
}

/** A new house's stages for its loan, each its share of the total, as one bar. */
function StageBar({ st }: { st: NonNullable<DrawnView['stages']> }) {
  const shades = ['bg-ink/75', 'bg-ink/55', 'bg-ink/40', 'bg-ink/28', 'bg-ink/18', 'bg-ink/12'];
  return <div>
    <div aria-hidden="true" class="flex h-3 gap-px overflow-hidden rounded-full">
      {st.map((x, i) => <span key={x.name + i} class={shades[Math.min(i, shades.length - 1)]} style={{ width: `${(x.share * 100).toFixed(2)}%` }} />)}
    </div>
    <ol class="mt-2 space-y-0.5 text-xs text-ink">
      {st.map((x, i) => <li key={x.name + i} class="flex items-center gap-1.5"><span aria-hidden="true" class={`size-2.5 shrink-0 rounded-sm ${shades[Math.min(i, shades.length - 1)]}`} />
        <span class="min-w-0 flex-1">{x.name}</span><span class="tabular-nums text-ink-muted">{inr(x.share * 100, 1)}%</span></li>)}
    </ol>
  </div>;
}

function Tile({ r, testid, children }: { r: AssumedRow; testid: string; children?: ComponentChildren }) {
  return <section data-testid={testid} class="min-w-0 rounded-card border border-line bg-surface p-3">
    <h3 class="text-sm font-medium text-ink-muted">{r.what}</h3>
    <p class="font-medium text-ink">{r.value}</p>
    {children && <div class="mt-2">{children}</div>}
    <WhyTap rows={[r]} testid={`${testid}-why`} />
  </section>;
}

// ---- The plan the user can move (NEW4, Rahul's points 5 and 6) ----

const B = {
  laying: 'Laying out the rooms…',
  hint: 'Drag a room to move it; on a phone, tap it first. Or Tab to a room: the arrow keys move it, Shift goes further, R turns it.',
  holds: 'Every planning rule holds.',
  cannot: (n: number) => (n === 1 ? 'One rule could not be kept with these rooms:' : `${n} rules could not be kept with these rooms:`),
  broken: (n: number) => (n === 1 ? 'This layout breaks a rule:' : `This layout breaks ${n} rules:`),
  turn: (name: string) => `Turn ${name}`, back: 'Put the rooms back', floors: 'Floor', movable: 'movable room',
  order: 'Where each room sits', laidBy: 'Then each move is checked by these rules.',
  look: 'How the plan is drawn', colour: 'Colour', plain: 'Plain', shaft: 'Ventilator to the building’s shaft', below: 'The edge of the floor below',
};

/** The plan's rules as the reasons under the plan: how the rooms are put in order, then each rule a move is checked by, each with its sources. */
const sourcesOf = (src: string[]) => src.filter((s) => s !== 'own').map((s) => ({ what: SOURCE[s]?.what ?? s, url: SOURCE[s]?.url }));
const RULE_ROWS: AssumedRow[] = [
  { id: 'layout-order', what: B.order, value: 'as a visitor meets them: the passage and foyer, the living and dining, the kitchen beside them, the bedrooms deeper in', reason: B.laidBy, why: LAYOUT.order.why, sources: sourcesOf(LAYOUT.order.src) },
  ...LAYOUT.rules.map((r): AssumedRow => ({ id: `layout-${r.id}`, what: r.rule, value: '', reason: '', why: r.why, sources: sourcesOf(r.src) })),
];

type Laid = { key: string; home: Home; l: Layout };
type Drag = { id: string; dx: number; dy: number; pid: number; from: Layout };
let noWorker = false;
/** A worker to lay out the rooms in; none where the browser cannot start one, and the page lays them out itself. */
function startWorker(): Worker | null {
  if (noWorker || typeof Worker === 'undefined') return null;
  try { return new Worker(new URL('./layout-worker.ts', import.meta.url), { type: 'module' }); } catch { noWorker = true; return null; }
}

/**
 * The home's layout, worked out off the page's thread (a large home takes a second), the latest asked only: a change of
 * rooms while one is being worked out stops it. Until the first comes, none; while a new one is worked out, the last.
 */
function useLaid(home: Home): { laid: Laid | null; key: string } {
  const key = useMemo(() => JSON.stringify(home), [home]);
  const [laid, setLaid] = useState<Laid | null>(null);
  const lane = useRef<{ w: Worker | null; busy: boolean }>({ w: null, busy: false });
  useEffect(() => () => lane.current.w?.terminate(), []);
  useEffect(() => {
    if (laid?.key === key) return;
    let live = true;
    const here = () => { if (live) setLaid({ key, home, l: layoutOf(home) }); };
    const t = setTimeout(() => {
      const x = lane.current;
      if (x.busy) { x.w?.terminate(); x.w = null; }
      x.w ??= startWorker();
      if (!x.w) { here(); return; }
      x.busy = true;
      x.w.onmessage = (e: MessageEvent<{ key: string; l: Layout }>) => { x.busy = false; if (live && e.data.key === key) setLaid({ key, home, l: e.data.l }); };
      x.w.onerror = (e) => { e.preventDefault(); x.busy = false; x.w?.terminate(); x.w = null; noWorker = true; here(); };
      x.w.postMessage({ key, home });
    }, laid ? 150 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [key]);
  return { laid, key };
}

const theName = (n: string) => (/\d/.test(n) ? n : `the ${n.toLowerCase()}`);
const rectOf = (l: Layout, id: string) => (id === 'stair' ? l.stair : l.spots.find((s) => s.id === id)) ?? null;
const STEP = LAYOUT.figures.step.value, BIG = LAYOUT.figures.bigStep.value;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * The rooms laid out by the usual rules of Indian homes (engine/layout.ts), each one movable: dragged with a mouse, tapped
 * then dragged on a phone, or moved with the arrow keys; the rules checked at every move and any broken said in plain
 * words. A move changes where a room sits, never its size, the counts in the key or the price (CLAUDE.md 12).
 */
function PlanBoard({ plan, t }: { plan: RoomsPlan; t: string }) {
  const { laid, key } = useLaid(plan.home);
  const [moves, setMoves] = useState<{ key: string; l: Layout } | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [floor, setFloor] = useState(0);
  // Colour or Plain, for this visit only (only the theme and a worked example are kept between visits).
  const [hue, setHue] = useState(true);
  const drag = useRef<Drag | null>(null);
  const on = useMemo(() => new Set(plan.on), [plan.on.join(',')]);
  if (!laid) return <p data-testid={`${t}-plan-laying`} aria-busy="true" class="flex min-h-48 items-center justify-center text-sm text-ink-muted">{B.laying}</p>;

  const home = laid.home, mine = moves?.key === laid.key ? moves.l : null, l = mine ?? laid.l, bad = check(l, home);
  const names = floorNames(l), f = Math.min(floor, l.floors - 1), hint = `${t}-plan-hint`;
  const rooms = new Map(home.rooms.map((r) => [r.id, r]));
  const nameOf = (id: string) => (id === 'stair' ? 'Stair' : (rooms.get(id)?.name ?? id).replace(/\s*\(.*\)$/, ''));
  const put = (next: Layout) => setMoves({ key: laid.key, l: next });
  const pointOf = (e: PointerEvent, d: PlanDrawing) => {
    const m = (e.currentTarget as SVGSVGElement).getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x - d.ox, y: p.y - d.oy };
  };
  const onDown = (e: PointerEvent, d: PlanDrawing) => {
    const el = e.target as SVGElement, id = el.getAttribute('data-id');
    if (!id) { setSel(null); return; }
    // On a phone a first tap picks the room, so a finger on the plan still scrolls the page; once picked, it drags.
    if (e.pointerType === 'touch' && sel !== id) { setSel(id); return; }
    const r = rectOf(l, id), p = pointOf(e, d);
    if (!r || !p) return;
    setSel(id);
    el.focus({ preventScroll: true });
    drag.current = { id, dx: p.x - r.x, dy: p.y - r.y, pid: e.pointerId, from: l };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: PointerEvent, d: PlanDrawing) => {
    const g = drag.current, p = g && g.pid === e.pointerId ? pointOf(e, d) : null;
    if (g && p) put(moved(g.from, g.id, p.x - g.dx, p.y - g.dy));
  };
  const onUp = (e: PointerEvent) => { if (drag.current?.pid === e.pointerId) drag.current = null; };
  const onKey = (e: KeyboardEvent, id: string) => {
    const a = ARROWS[e.key];
    if (a) { e.preventDefault(); const s = e.shiftKey ? BIG : STEP; put(stepped(l, id, a[0] * s, a[1] * s)); return; }
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); put(turned(l, id)); return; }
    if (e.key === 'Escape') { setSel(null); (e.target as SVGElement).blur(); }
  };

  const board = (d: PlanDrawing, id: string, cls: string) => {
    const ring = sel ? d.marks.find((m) => m.t === 'rect' && m.id === sel) : undefined, step = 0.45;
    return <svg data-testid={id} data-plan viewBox={`0 0 ${+d.w.toFixed(3)} ${+d.h.toFixed(3)}`} role="group" aria-label={d.label}
      class={`mx-auto h-auto w-full select-none ${cls}`} style={{ maxWidth: `${Math.round(d.w * d.px)}px` }}
      onPointerDown={(e) => onDown(e as unknown as PointerEvent, d)} onPointerMove={(e) => onMove(e as unknown as PointerEvent, d)}
      onPointerUp={(e) => onUp(e as unknown as PointerEvent)} onPointerCancel={(e) => onUp(e as unknown as PointerEvent)}>
      <defs><pattern id={`${id}-pave`} patternUnits="userSpaceOnUse" width={step} height={step} patternTransform="rotate(45)">
        <path d={`M0 0L0 ${step}`} stroke="var(--color-ink-muted)" stroke-opacity="0.3" stroke-width={1 / d.px} /></pattern>
        {hue && <pattern id={`${id}-bad`} patternUnits="userSpaceOnUse" width={0.5} height={0.5} patternTransform="rotate(-45)">
          <path d="M0 0L0 0.5" stroke="var(--color-bad)" stroke-opacity="0.45" stroke-width={1.25 / d.px} /></pattern>}
        {hue && d.marks.map((m) => (m.t === 'rect' && m.id && m.c.startsWith('room-') ? <g key={m.id}>{floorOf(plan.finish[m.id], `${id}-fl-${m.id}`, m.x, m.y, m.w, m.h, d.px)}</g> : null))}</defs>
      {d.marks.map((m, i) => {
        if (m.t === 'rect' && m.id) {
          // In Colour a room that breaks a rule keeps its own tint and floor, hatched and ringed in red over them: a red
          // fill alone read as one more room's colour beside the bedrooms' orange (the 5BHK walk, 27-11-2026).
          const rid = m.id, r = rooms.get(rid), broke = m.c === 'room-bad', c: Paint = hue && broke && r ? `room-${r.kind}` : m.c;
          const tex = hue && c.startsWith('room-') && c !== 'room-bad' && plan.finish[rid] && plan.finish[rid].t !== 'plain', in1 = 1.5 / d.px;
          return [tex && <rect key={`${rid}-fl`} x={m.x} y={m.y} width={m.w} height={m.h} fill={`url(#${id}-fl-${rid})`} pointer-events="none" />,
            <rect key={rid} x={m.x} y={m.y} width={m.w} height={m.h} {...paint(c, d.px, hue)} data-id={rid} data-testid={`${id}-${rid}`} data-broken={broke || undefined}
            tabIndex={0} role="button" aria-roledescription={B.movable} aria-label={r ? `${nameOf(rid)}, ${sidesText(r.l, r.b, plan.ft)}` : nameOf(rid)}
            aria-pressed={sel === rid} aria-describedby={hint} class="cursor-grab outline-none"
            style={sel === rid ? { touchAction: 'none' } : undefined}
            onFocus={() => setSel(rid)} onKeyDown={(e) => onKey(e as unknown as KeyboardEvent, rid)} />,
            hue && broke && <rect key={`${rid}-bad`} x={m.x + in1} y={m.y + in1} width={Math.max(0, m.w - 2 * in1)} height={Math.max(0, m.h - 2 * in1)}
              fill={`url(#${id}-bad)`} stroke="var(--color-bad)" stroke-width={2} vector-effect="non-scaling-stroke" pointer-events="none" />];
        }
        return <g key={`m${i}`} pointer-events="none">{mark(m, i, d.px, `${id}-pave`)}</g>;
      })}
      {ring && ring.t === 'rect' && <rect x={ring.x} y={ring.y} width={ring.w} height={ring.h} fill="none" stroke="var(--color-link)" stroke-width={3}
        vector-effect="non-scaling-stroke" pointer-events="none" data-testid={`${id}-picked`} />}
    </svg>;
  };
  const narrow = planDrawing(l, home, on, plan.ft, NARROW, f, bad), wide = planDrawing(l, home, on, plan.ft, WIDE, f, bad, 620);
  const pick = sel && rectOf(l, sel) && (sel === 'stair' || l.spots.find((s) => s.id === sel)?.floor === f) ? sel : null;
  const link = 'inline-flex min-h-11 items-center text-sm text-link underline underline-offset-4';
  const chip = (on: boolean) => `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm ${on ? 'border-ink bg-ink text-surface' : 'border-line text-ink'}`;
  return <div aria-busy={laid.key !== key} class={laid.key !== key ? 'opacity-60 transition-opacity' : undefined}>
    <div class="mb-2 flex flex-wrap items-center justify-between gap-1.5">
      {names.length > 0 ? <div role="group" aria-label={B.floors} class="flex flex-wrap gap-1.5">
        {names.map((n, i) => <button key={n + i} type="button" aria-pressed={f === i} data-testid={`${t}-plan-floor-${i}`} onClick={() => { setFloor(i); setSel(null); }}
          class={chip(f === i)}>{n}</button>)}
      </div> : <span />}
      <div role="group" aria-label={B.look} class="flex gap-1.5">
        <button type="button" aria-pressed={hue} data-testid={`${t}-plan-colour`} onClick={() => setHue(true)} class={chip(hue)}>
          <svg aria-hidden="true" viewBox="0 0 18 10" class="h-2.5 w-[18px]">{['living', 'bedroom', 'kitchen'].map((k, i) => <circle key={k} cx={4 + i * 5} cy={5} r={3.6} fill={`var(--share-${k})`} stroke="var(--color-surface)" stroke-width="1" />)}</svg>{B.colour}</button>
        <button type="button" aria-pressed={!hue} data-testid={`${t}-plan-plain`} onClick={() => setHue(false)} class={chip(!hue)}>{B.plain}</button>
      </div>
    </div>
    {board(narrow, `${t}-plan-narrow`, 'block @lg:hidden')}
    {board(wide, `${t}-plan-wide`, 'hidden @lg:block')}
    {narrow.shafts > 0 && <p data-testid={`${t}-plan-shaft`} class="mt-2 flex items-center gap-1.5 text-sm text-ink"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><rect x="3" y="3" width="10" height="10" fill="var(--color-surface)" stroke="var(--color-ink)" /><path d="M3 3L13 13M3 13L13 3" stroke="var(--color-ink-muted)" /></svg>{B.shaft}</p>}
    {narrow.below && <p data-testid={`${t}-plan-below`} class="mt-2 flex items-center gap-1.5 text-sm text-ink"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><path d="M1 8H15" stroke="var(--color-ink-muted)" stroke-width="1.5" stroke-dasharray="3 2" /></svg>{B.below}</p>}
    <p id={hint} class="mt-2 text-xs text-ink-muted">{B.hint}</p>
    <div role="status" data-testid={`${t}-plan-rules`} class="mt-2 text-sm text-ink">
      {bad.length === 0
        ? <p class="flex items-start gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="mt-0.5 size-4 shrink-0"><path d="M3 8.5l3 3 7-7" fill="none" stroke="var(--color-good)" stroke-width="2" /></svg>{B.holds}</p>
        : <>
          <p class="flex items-start gap-1.5 font-medium"><svg aria-hidden="true" viewBox="0 0 16 16" class="mt-0.5 size-4 shrink-0"><path d="M8 1.5L15 14H1z" fill="var(--color-bad)" /><path d="M8 6v4M8 11.5v1" stroke="var(--color-surface)" stroke-width="1.6" /></svg>{mine ? B.broken(bad.length) : B.cannot(bad.length)}</p>
          <ul class="mt-1 space-y-0.5 pl-5.5">{bad.map((b) => <li key={b.text} class="list-disc marker:text-bad">{b.text}</li>)}</ul>
        </>}
    </div>
    {(pick || mine) && <div class="flex flex-wrap gap-x-4">
      {pick && <button type="button" data-testid={`${t}-plan-turn`} onClick={() => put(turned(l, pick))} class={link}>{B.turn(theName(nameOf(pick)))}</button>}
      {mine && <button type="button" data-testid={`${t}-plan-back`} onClick={() => { setMoves(null); setSel(null); }} class={link}>{B.back}</button>}
    </div>}
  </div>;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The drawings and tiles. `rows` are the assumptions as the list had them; each lands in one panel or tile by what it is,
 * so none is lost. `act` puts a box's Change beside a panel's title and `extra` its fields under the drawing
 * (Professional's height, plot and sewer).
 */
export function Drawn(p: { v: DrawnView; rows: AssumedRow[]; testid: string; part?: string; act?: Partial<Record<'height' | 'plot', ComponentChildren>>; extra?: Partial<Record<'height' | 'plot', ComponentChildren>> }) {
  const { v, rows, testid: t } = p, by = (names: string[]) => rows.filter((r) => names.includes(r.what)), one = (what: string) => rows.find((r) => r.what === what);
  const at = placed(rows.map((r) => r.what), !!v.plot);
  const rooms = one('Rooms'), house = one('The house') ?? one('The new floors'), outside = one('Outside works');
  // On a wide screen the plan takes two columns and two rows; a short tile goes under the height, so the plan's side is
  // filled; the plot, tall, takes two rows beside the rest, three to a row.
  const under = v.plot ? 'Rates' : 'City';
  const rest = by(at.tiles).sort((a, b) => Number(b.what === under) - Number(a.what === under));
  const tile = (r: AssumedRow) => <Tile key={r.id} r={r} testid={`${t}-tile-${slug(r.what)}`}>{picture(r)}</Tile>;
  const join = (xs: (string | undefined | false)[]) => xs.filter(Boolean).join(' · ');
  const picture = (r: AssumedRow) => r.what === 'Sections' ? <SectionChips v={v} />
    : r.what === 'City' && v.city ? <CityBars c={v.city} />
      : r.what === 'Stages' && v.stages ? <StageBar st={v.stages} />
        : r.what === 'Structure' && v.thumb ? <div><p class="text-xs text-ink-muted">{D.each}</p>
          <ul class="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-sm text-ink">{v.thumb.map((x) => <li key={x.what}><span class="tabular-nums font-medium">{x.n}</span> {x.unit && `${x.unit} `}{x.what}</li>)}</ul></div>
          : null;
  return <div data-drawn data-testid={t} class="@container">
    <div class="grid gap-3 @lg:grid-cols-2 @lg:items-start @3xl:grid-cols-3">
      <Panel testid={`${t}-plan`} title={D.rooms} rows={[...by(at.plan), ...RULE_ROWS]} class="@lg:col-span-2 @3xl:row-span-2"
        facts={rooms?.value} note={p.part ? `${D.partNote(p.part)} ${D.planNote}` : D.planNote}>
        <PlanBoard plan={v.plan} t={t} />
        <Key v={v} testid={`${t}-key`} />
      </Panel>
      <Panel testid={`${t}-height`} title={D.height} rows={by(at.height)} act={p.act?.height} note={D.heightNote(!!house)}
        facts={join([house?.value, v.words.height])}>
        <Sketch d={v.section} id={`${t}-section`} />
        {p.extra?.height}
      </Panel>
      {rest.slice(0, 1).map(tile)}
      {v.plot && <Panel testid={`${t}-plot`} title={D.plot} rows={by(at.plot)} act={p.act?.plot} note={D.plotNote} facts={join([v.words.plot, outside?.value])} class="@3xl:row-span-2">
        <Sketch d={v.plot} id={`${t}-plot-sketch`} />
        {p.extra?.plot}
      </Panel>}
      {rest.slice(1).map(tile)}
    </div>
  </div>;
}
