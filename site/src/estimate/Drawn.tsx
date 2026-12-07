/**
 * What the estimate assumes, drawn (NEW4, Rahul 27-11-2026: "you have dimensions, you can communicate through sketches of
 * room by use of graphics"): the rooms as a plan, the height as a cut through the home, a new house on its plot, and a small
 * picture for each of the rest, all in one block: the plan across the top, the rest in columns under it, hairlines between
 * (Rahul, 27-11-2026: "the dispersed islands of information"). No tap for reasons and sources here: Rahul asked them gone
 * from the drawings ("Remove the why and the sources link"); they stay in "How this is worked out". Simple's "What we
 * assumed" and Professional's "What the estimate assumes" alike. The marks are drawing.ts's, every figure in them the engine's.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { AssumedRow } from '../fields';
import { inr } from '../../../engine/util';
import { LAYOUT, check, layoutOf, moved, stepped, swapped, turned, type Home, type Layout, type Rect } from '../../../engine/layout';
import { NARROW, WIDE, floorNames, placed, planDrawing, sidesText, type Drawing, type DrawnView, type Finish, type Mark, type Paint, type PlanDrawing, type RoomsPlan } from './drawing';

const D = {
  rooms: 'The rooms', height: 'The height', plot: 'The plot',
  doors: (n: number) => `${n} door${n === 1 ? '' : 's'}`, windows: (n: number) => (n === 1 ? '1 window or vent' : `${n} windows and vents`),
  points: (n: number) => `${n} electrical point${n === 1 ? '' : 's'}`,
  planNote: 'Each room to one scale, at the size the estimate prices, laid out as Indian homes usually are. Moving a room never changes the price.',
  partNote: (what: string) => `${what} in colour, the rest of the home faint.`,
  heightNote: (house: boolean) => (house ? 'Drawn to scale; the tanks are symbols.' : 'Drawn to scale.'),
  plotNote: 'To scale from above, the front at the bottom.',
  full: 'Full screen', close: 'Close',
  on: 'In', off: 'Left out',
  cheaper: '← cheaper', dearer: 'dearer →', average: 'Labour against the average of these cities, × 1 in the middle.',
  each: 'For each sq ft built',
};

const PALE = new Set(['passage', 'balcony', 'stair', 'lift']);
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

/** A drawing's part of the block: its title, what it shows in a line, the drawing, a note under it. */
function Panel(p: { testid: string; title: string; facts?: string; act?: ComponentChildren; note?: string; children: ComponentChildren; class?: string; full?: boolean }) {
  return <section data-testid={p.testid} aria-labelledby={`${p.testid}-h`} role={p.full ? 'dialog' : undefined} aria-modal={p.full ? true : undefined}
    class={`min-w-0 bg-surface p-3 sm:p-4 ${p.full ? 'fixed inset-0 z-50 overflow-auto' : ''} ${p.class ?? ''}`}>
    <div class="flex flex-wrap items-baseline justify-between gap-x-3">
      <h3 id={`${p.testid}-h`} class="font-heading text-base font-semibold text-ink">{p.title}</h3>{p.act}
    </div>
    {p.facts && <p data-testid={`${p.testid}-facts`} class="text-sm text-ink">{p.facts}</p>}
    <div class="mt-3">{p.children}</div>
    {p.note && <p class="mt-2 text-xs text-ink-muted">{p.note}</p>}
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

/** One more thing assumed, as a line of the block: what, its value, and its small picture under them. */
function Tile({ r, testid, children, class: cls }: { r: AssumedRow; testid: string; children?: ComponentChildren; class?: string }) {
  return <section data-testid={testid} class={`min-w-0 px-3 py-3 sm:px-4 ${cls ?? ''}`}>
    {/* Named as the panels beside it are, the value under its name in a smaller line (UX-19.4: a heading never smaller
        than the line it heads; it was 14 px over 16). */}
    <h3 class="font-heading text-base font-semibold text-ink">{r.what}</h3>
    <p class="text-sm text-ink">{r.value}</p>
    {children && <div class="mt-2">{children}</div>}
  </section>;
}

// ---- The plan the user can move (NEW4, Rahul's points 5 and 6) ----

const B = {
  laying: 'Laying out the rooms…',
  hint: 'Press and hold a room, then drag it; drop it on another room and the two swap. Or Tab to a room: the arrow keys move it, Shift goes further, R turns it.',
  here: (n: number) => `Drop it here: ${n === 0 ? 'every planning rule holds.' : n === 1 ? 'a rule is broken.' : `${n} rules are broken.`}`,
  trade: (name: string, n: number) => `Drop it to swap with ${name}: ${n === 0 ? 'every planning rule holds.' : n === 1 ? 'a rule is broken.' : `${n} rules are broken.`}`,
  swap: (name: string) => `Swap ${name} with…`, swapping: (name: string) => `Now tap the room to swap ${name} with.`, cancel: 'Cancel',
  holds: 'Every planning rule holds.',
  cannot: (n: number) => (n === 1 ? 'One rule could not be kept with these rooms:' : `${n} rules could not be kept with these rooms:`),
  broken: (n: number) => (n === 1 ? 'This layout breaks a rule:' : `This layout breaks ${n} rules:`),
  turn: (name: string) => `Turn ${name}`, back: 'Put the rooms back', floors: 'Floor', movable: 'movable room',
  look: 'How the plan is drawn', colour: 'Colour', plain: 'Plain', shaft: 'Ventilator to the building’s shaft', below: 'The edge of the floor below',
};

type Laid = { key: string; home: Home; l: Layout };
/** A press on a room: until it lifts, a tap or the start of a scroll; once lifted (`up`), where the finger has it. */
type Press = {
  id: string; el: SVGElement; pid: number; touch: boolean; sx: number; sy: number; cx: number; cy: number; svg: SVGSVGElement; d: PlanDrawing; board: string; f: number;
  from: Layout; was: number; home: Home; up: boolean; gx: number; gy: number; key: string; land: Layout; frame: number; timer: ReturnType<typeof setTimeout> | undefined;
};
/** A lifted room as the plan draws it: where it would land, the room it would swap with, and the rules broken there. */
type Lift = { board: string; id: string; land: Layout; over: string | null; n: number; dx: number; dy: number };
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

/** Colour or Plain, kept in this browser between visits (Rahul, 27-11-2026, NEW4 review point 8): only Plain is written, Colour being the default. */
const LOOK = 'plan-look';
const lookKept = () => { try { return localStorage.getItem(LOOK) !== 'plain'; } catch { return true; } };
const keepLook = (hue: boolean) => { try { if (hue) localStorage.removeItem(LOOK); else localStorage.setItem(LOOK, 'plain'); } catch { /* storage blocked: the look lasts this visit */ } };
/** A small tick on a phone that has one: as a room lifts, meets another to swap with, and lands. */
const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* none */ } };
/**
 * How long a finger rests on a room before it lifts, and how far it may stray meanwhile: a finger that moves first is
 * scrolling the page (the hold of a phone's home screen, shortened); a mouse lifts a room once it moves a few pixels.
 */
const HOLD = 180, SLOP = 8, NUDGE = 3;

/**
 * The rooms laid out by the usual rules of Indian homes (engine/layout.ts), each one movable (NEW4 review, point 9: "it
 * should be natural and intuitive"): pressed and held, a room lifts under the finger and follows it, the page still; a
 * dashed outline shows where it will land, against the next walls; dropped on another room, the two swap. A tap picks
 * a room for Turn or Swap with…, then a tap on another swaps them, so no move needs a drag; the arrow keys move it too.
 * The rules are checked where it would land and said in plain words when it lands. A move changes where a room sits,
 * never its size, the counts in the key or the price (CLAUDE.md 12).
 */
/** `full`: the plan on the whole screen, as large as the screen lets it be. */
function PlanBoard({ plan, t, full = false }: { plan: RoomsPlan; t: string; full?: boolean }) {
  const { laid, key } = useLaid(plan.home);
  const [moves, setMoves] = useState<{ key: string; l: Layout } | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [floor, setFloor] = useState(0);
  const [hue, setHue] = useState(lookKept);
  const [lift, setLift] = useState<Lift | null>(null);
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const press = useRef<Press | null>(null), liftG = useRef<SVGGElement | null>(null), wrap = useRef<HTMLDivElement | null>(null);
  const on = useMemo(() => new Set(plan.on), [plan.on.join(',')]);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    // A lifted room moves with the finger, not the page: the browser scrolls only while no touchmove is cancelled. A long
    // press brings no menu.
    const still = (e: TouchEvent) => { if (press.current?.up && e.cancelable) e.preventDefault(); };
    const menu = (e: Event) => { if (press.current) e.preventDefault(); };
    el.addEventListener('touchmove', still, { passive: false });
    el.addEventListener('contextmenu', menu);
    return () => { el.removeEventListener('touchmove', still); el.removeEventListener('contextmenu', menu); clearTimeout(press.current?.timer); };
  }, [!!laid]);
  if (!laid) return <p data-testid={`${t}-plan-laying`} aria-busy="true" class="flex min-h-48 items-center justify-center text-sm text-ink-muted">{B.laying}</p>;

  const home = laid.home, mine = moves?.key === laid.key ? moves.l : null, l = mine ?? laid.l, bad = check(l, home);
  const names = floorNames(l), f = Math.min(floor, l.floors - 1), hint = `${t}-plan-hint`;
  const rooms = new Map(home.rooms.map((r) => [r.id, r]));
  const nameOf = (id: string) => (id === 'stair' ? 'Stair' : id === 'lift' ? 'Lift' : (rooms.get(id)?.name ?? id).replace(/\s*\(.*\)$/, ''));
  const put = (next: Layout) => setMoves({ key: laid.key, l: next });
  const look = (h: boolean) => { setHue(h); keepLook(h); };
  const trade = (a: string, b: string) => { put(swapped(l, a, b, home)); setSwapFor(null); buzz(8); };
  const at = (p: Press, x: number, y: number) => {
    const m = p.svg.getScreenCTM();
    if (!m) return null;
    const q = new DOMPoint(x, y).matrixTransform(m.inverse());
    return { x: q.x - p.d.ox, y: q.y - p.d.oy };
  };
  const end = () => { const p = press.current; clearTimeout(p?.timer); if (p?.frame) cancelAnimationFrame(p.frame); press.current = null; };
  const up = (p: Press) => {
    const r = rectOf(p.from, p.id), q = at(p, p.sx, p.sy);
    if (!r || !q) { end(); return; }
    Object.assign(p, { up: true, gx: q.x - r.x, gy: q.y - r.y, land: p.from, key: `${r.x},${r.y}` });
    try { p.svg.setPointerCapture(p.pid); } catch { /* the pointer is gone */ }
    buzz(12);
    setSel(p.id);
    setLift({ board: p.board, id: p.id, land: p.from, over: null, n: p.was, dx: 0, dy: 0 });
  };
  // The lifted room follows the finger frame by frame, outside Preact; only where it would land re-draws the plan.
  const follow = (p: Press) => {
    p.frame = 0;
    const q = at(p, p.cx, p.cy), r = rectOf(p.from, p.id);
    if (!q || !r) return;
    const nx = q.x - p.gx, ny = q.y - p.gy, dx = nx - r.x, dy = ny - r.y;
    liftG.current?.setAttribute('transform', lifted(r, dx, dy, p.d));
    // Dropped with its middle over another room of its floor, the two swap; anywhere else it lands at the next walls.
    const mx = nx + r.w / 2, my = ny + r.h / 2;
    const over = p.id === 'stair' ? null : p.from.spots.find((s) => s.id !== p.id && s.floor === p.f && mx > s.x && mx < s.x + s.w && my > s.y && my < s.y + s.h)?.id ?? null;
    // Off any room it lands on the grid of the arrow keys' step, then against the next walls: the plan re-draws only as
    // that spot changes, and the room's own place (nothing moved) is no move.
    const to = over ? swapped(p.from, p.id, over, home) : moved(p.from, p.id, Math.round(nx / STEP) * STEP, Math.round(ny / STEP) * STEP);
    const me = rectOf(to, p.id) as Rect, still = !over && Math.abs(me.x - r.x) < 1e-3 && Math.abs(me.y - r.y) < 1e-3;
    const land = still ? p.from : to, k = over ? `swap ${over}` : `${me.x},${me.y}`;
    if (k === p.key) return;
    if (over && !p.key.startsWith(`swap ${over}`)) buzz(6);
    Object.assign(p, { key: k, land });
    setLift({ board: p.board, id: p.id, land, over, n: check(land, home).length, dx, dy });
  };
  const onDown = (e: PointerEvent, d: PlanDrawing, board: string) => {
    const el = e.target as SVGElement, id = el.getAttribute('data-id');
    if (!id) { setSel(null); setSwapFor(null); return; }
    if (e.button > 0 || press.current) return;
    const touch = e.pointerType === 'touch', svg = e.currentTarget as SVGSVGElement;
    const p: Press = { id, el, pid: e.pointerId, touch, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, svg, d, board, f, from: l, was: bad.length, home,
      up: false, gx: 0, gy: 0, key: '', land: l, frame: 0, timer: undefined };
    press.current = p;
    if (touch) p.timer = setTimeout(() => { if (press.current === p) up(p); }, HOLD);
  };
  const onMove = (e: PointerEvent) => {
    const p = press.current;
    if (!p || p.pid !== e.pointerId) return;
    p.cx = e.clientX; p.cy = e.clientY;
    if (!p.up) {
      const far = Math.hypot(p.cx - p.sx, p.cy - p.sy);
      // A finger that moves before the room lifts is scrolling the page: let it.
      if (p.touch) { if (far > SLOP) end(); return; }
      if (far <= NUDGE) return;
      up(p);
    }
    if (!p.frame) p.frame = requestAnimationFrame(() => follow(p));
  };
  const onUp = (e: PointerEvent) => {
    const p = press.current;
    if (!p || p.pid !== e.pointerId) return;
    end();
    // The room tapped or dropped takes the focus, so its keys and ring follow the pointer; a swipe never gets here.
    p.el.focus({ preventScroll: true });
    if (p.up) {
      setLift(null);
      if (p.land !== p.from) { put(p.land); setSwapFor(null); buzz(8); return; }
    }
    // A tap, or a hold put down where it was: the room waiting to swap trades with this one; else this one is picked.
    if (swapFor && swapFor !== p.id && p.id !== 'stair') { trade(swapFor, p.id); setSel(p.id); return; }
    setSel(p.id);
  };
  const onCancel = () => { if (press.current?.up) setLift(null); end(); };
  const onKey = (e: KeyboardEvent, id: string) => {
    const a = ARROWS[e.key];
    if (a) { e.preventDefault(); const s = e.shiftKey ? BIG : STEP; put(stepped(l, id, a[0] * s, a[1] * s)); return; }
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); put(turned(l, id)); return; }
    if (swapFor && swapFor !== id && id !== 'stair' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); trade(swapFor, id); return; }
    if (e.key === 'Escape') { if (press.current?.up) { onCancel(); return; } setSwapFor(null); setSel(null); (e.target as SVGElement).blur(); }
  };

  const board = (d: PlanDrawing, id: string, cls: string) => {
    const up = lift?.board === id ? lift : null, step = 0.45;
    const ring = sel && !up ? d.marks.find((m) => m.t === 'rect' && m.id === sel) : undefined;
    const me = up ? (d.marks.find((m) => m.t === 'rect' && m.id === up.id) as Extract<Mark, { t: 'rect' }> | undefined) : undefined;
    const inMe = (m: Mark) => !!me && m.t !== 'path' && m.x > me.x && m.x < me.x + me.w && m.y > me.y && m.y < me.y + me.h;
    const spotAt = (lay: Layout, rid: string) => { const r = rectOf(lay, rid); return r ? { x: r.x + d.ox, y: r.y + d.oy, w: r.w, h: r.h } : null; };
    const land = up && me ? spotAt(up.land, up.id) : null, them = up?.over ? spotAt(up.land, up.over) : null, them0 = up?.over ? spotAt(l, up.over) : null;
    const kind = (rid: string) => rooms.get(rid)?.kind ?? 'stair';
    const tint = (rid: string): Paint => (hue ? `room-${kind(rid)}` : (d.marks.find((m) => m.t === 'rect' && m.id === rid) as { c?: Paint } | undefined)?.c ?? 'room-living');
    const fits = up ? up.n <= (press.current?.was ?? bad.length) : true;
    return <svg data-testid={id} data-plan viewBox={`0 0 ${+d.w.toFixed(3)} ${+d.h.toFixed(3)}`} role="group" aria-label={d.label}
      class={`mx-auto h-auto w-full touch-manipulation select-none overflow-visible [-webkit-touch-callout:none] ${cls}`} style={full ? { maxHeight: '78dvh' } : { maxWidth: `${Math.round(d.w * d.px)}px` }}
      onPointerDown={(e) => onDown(e as unknown as PointerEvent, d, id)} onPointerMove={(e) => onMove(e as unknown as PointerEvent)}
      onPointerUp={(e) => onUp(e as unknown as PointerEvent)} onPointerCancel={onCancel}>
      <defs><pattern id={`${id}-pave`} patternUnits="userSpaceOnUse" width={step} height={step} patternTransform="rotate(45)">
        <path d={`M0 0L0 ${step}`} stroke="var(--color-ink-muted)" stroke-opacity="0.3" stroke-width={1 / d.px} /></pattern>
        {hue && <pattern id={`${id}-bad`} patternUnits="userSpaceOnUse" width={0.5} height={0.5} patternTransform="rotate(-45)">
          <path d="M0 0L0 0.5" stroke="var(--color-bad)" stroke-opacity="0.45" stroke-width={1.25 / d.px} /></pattern>}
        <filter id={`${id}-lift`} x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy={5 / d.px} stdDeviation={6 / d.px} flood-color="#000" flood-opacity="0.28" /></filter>
        {hue && d.marks.map((m) => (m.t === 'rect' && m.id && m.c.startsWith('room-') ? <g key={m.id}>{floorOf(plan.finish[m.id], `${id}-fl-${m.id}`, m.x, m.y, m.w, m.h, d.px)}</g> : null))}</defs>
      {d.marks.map((m, i) => {
        if (m.t === 'rect' && m.id) {
          // In Colour a room that breaks a rule keeps its own tint and floor, hatched and ringed in red over them: a red
          // fill alone read as one more room's colour beside the bedrooms' orange (the 5BHK walk, 27-11-2026).
          const rid = m.id, r = rooms.get(rid), broke = m.c === 'room-bad', c: Paint = hue && broke && r ? `room-${r.kind}` : m.c;
          const tex = hue && c.startsWith('room-') && c !== 'room-bad' && plan.finish[rid] && plan.finish[rid].t !== 'plain', in1 = 1.5 / d.px;
          // The lifted room's place is left as a dashed outline: the same element, so the finger keeps it.
          const gone = up?.id === rid;
          return [tex && !gone && <rect key={`${rid}-fl`} x={m.x} y={m.y} width={m.w} height={m.h} fill={`url(#${id}-fl-${rid})`} pointer-events="none" />,
            <rect key={rid} x={m.x} y={m.y} width={m.w} height={m.h} {...(gone ? { fill: 'var(--color-surface)', stroke: 'var(--color-ink-muted)', 'stroke-width': 1.25, 'stroke-dasharray': `${4 / d.px} ${3 / d.px}`, 'vector-effect': 'non-scaling-stroke' } : paint(c, d.px, hue))}
            data-id={rid} data-testid={`${id}-${rid}`} data-broken={broke || undefined}
            tabIndex={0} role="button" aria-roledescription={B.movable} aria-label={r ? `${nameOf(rid)}, ${sidesText(r.l, r.b, plan.ft)}` : nameOf(rid)}
            aria-pressed={sel === rid} aria-describedby={hint} class={up ? 'cursor-grabbing outline-none' : 'cursor-grab outline-none'}
            onFocus={() => setSel(rid)} onKeyDown={(e) => onKey(e as unknown as KeyboardEvent, rid)} />,
            hue && broke && !gone && <rect key={`${rid}-bad`} x={m.x + in1} y={m.y + in1} width={Math.max(0, m.w - 2 * in1)} height={Math.max(0, m.h - 2 * in1)}
              fill={`url(#${id}-bad)`} stroke="var(--color-bad)" stroke-width={2} vector-effect="non-scaling-stroke" pointer-events="none" />];
        }
        // The lifted room's words go with it; its points stay faint in the place it left.
        return <g key={`m${i}`} pointer-events="none" opacity={inMe(m) ? (m.t === 'text' ? 0 : 0.25) : undefined}>{mark(m, i, d.px, `${id}-pave`)}</g>;
      })}
      {ring && ring.t === 'rect' && <rect x={ring.x} y={ring.y} width={ring.w} height={ring.h} fill="none" stroke="var(--color-link)" stroke-width={3}
        vector-effect="non-scaling-stroke" pointer-events="none" data-focus-ring data-testid={`${id}-picked`} />}
      {them && them0 && up?.over && <g pointer-events="none" data-testid={`${id}-swap`}>
        <rect x={them0.x} y={them0.y} width={them0.w} height={them0.h} fill="none" stroke="var(--color-link)" stroke-width={3} vector-effect="non-scaling-stroke" />
        <rect x={them.x} y={them.y} width={them.w} height={them.h} {...paint(tint(up.over), d.px, hue)} />
        <rect x={them.x} y={them.y} width={them.w} height={them.h} fill="none" stroke="var(--color-link)" stroke-width={1.5} stroke-dasharray={`${4 / d.px} ${3 / d.px}`} vector-effect="non-scaling-stroke" />
        <text x={them.x + them.w / 2} y={them.y + them.h / 2 + 0.36 * (11 / d.px)} font-size={11 / d.px} text-anchor="middle" font-weight={600} fill="var(--color-ink)">{nameOf(up.over)}</text>
      </g>}
      {land && <rect data-testid={`${id}-land`} x={land.x} y={land.y} width={land.w} height={land.h} fill="none" stroke={fits ? 'var(--color-good)' : 'var(--color-bad)'} stroke-width={2.5}
        stroke-dasharray={`${6 / d.px} ${4 / d.px}`} vector-effect="non-scaling-stroke" pointer-events="none" />}
      {up && me && <g ref={liftG} data-testid={`${id}-lifted`} transform={lifted(me, up.dx, up.dy, { ox: 0, oy: 0 })} filter={`url(#${id}-lift)`} pointer-events="none">
        <rect x={me.x} y={me.y} width={me.w} height={me.h} fill="var(--color-surface)" />
        <rect x={me.x} y={me.y} width={me.w} height={me.h} {...paint(tint(up.id), d.px, hue)} />
        {hue && plan.finish[up.id] && plan.finish[up.id].t !== 'plain' && <rect x={me.x} y={me.y} width={me.w} height={me.h} fill={`url(#${id}-fl-${up.id})`} />}
        <rect x={me.x} y={me.y} width={me.w} height={me.h} fill="none" stroke="var(--color-ink)" stroke-width={2} vector-effect="non-scaling-stroke" />
        {d.marks.filter((m) => m.t === 'text' && inMe(m)).map((m, i) => mark(m, i, d.px, `${id}-pave`))}
      </g>}
    </svg>;
  };
  const narrow = planDrawing(l, home, on, plan.ft, NARROW, f, bad), wide = planDrawing(l, home, on, plan.ft, WIDE, f, bad, 620);
  const pick = sel && rectOf(l, sel) && (sel === 'stair' || l.spots.find((s) => s.id === sel)?.floor === f) ? sel : null;
  const link = 'inline-flex min-h-11 items-center text-sm text-link underline underline-offset-4';
  const chip = (on: boolean) => `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm ${on ? 'border-ink bg-ink text-surface' : 'border-line text-ink'}`;
  // While a room is lifted the line under the plan says what dropping it there does; while one waits to swap, what to tap.
  const said = lift ? (lift.over ? B.trade(theName(nameOf(lift.over)), lift.n) : B.here(lift.n)) : swapFor ? B.swapping(theName(nameOf(swapFor))) : B.hint;
  return <div ref={wrap} aria-busy={laid.key !== key} class={laid.key !== key ? 'opacity-60 transition-opacity' : undefined}>
    <div class="mb-2 flex flex-wrap items-center justify-between gap-1.5">
      {names.length > 0 ? <div role="group" aria-label={B.floors} class="flex flex-wrap gap-1.5">
        {names.map((n, i) => <button key={n + i} type="button" aria-pressed={f === i} data-testid={`${t}-plan-floor-${i}`} onClick={() => { setFloor(i); setSel(null); setSwapFor(null); }}
          class={chip(f === i)}>{n}</button>)}
      </div> : <span />}
      <div role="group" aria-label={B.look} class="flex gap-1.5">
        <button type="button" aria-pressed={hue} data-testid={`${t}-plan-colour`} onClick={() => look(true)} class={chip(hue)}>
          <svg aria-hidden="true" viewBox="0 0 18 10" class="h-2.5 w-[18px]">{['living', 'bedroom', 'kitchen'].map((k, i) => <circle key={k} cx={4 + i * 5} cy={5} r={3.6} fill={`var(--share-${k})`} stroke="var(--color-surface)" stroke-width="1" />)}</svg>{B.colour}</button>
        <button type="button" aria-pressed={!hue} data-testid={`${t}-plan-plain`} onClick={() => look(false)} class={chip(!hue)}>{B.plain}</button>
      </div>
    </div>
    {board(narrow, `${t}-plan-narrow`, 'block @lg:hidden')}
    {board(wide, `${t}-plan-wide`, 'hidden @lg:block')}
    {narrow.shafts > 0 && <p data-testid={`${t}-plan-shaft`} class="mt-2 flex items-center gap-1.5 text-sm text-ink"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><rect x="3" y="3" width="10" height="10" fill="var(--color-surface)" stroke="var(--color-ink)" /><path d="M3 3L13 13M3 13L13 3" stroke="var(--color-ink-muted)" /></svg>{B.shaft}</p>}
    {narrow.below && <p data-testid={`${t}-plan-below`} class="mt-2 flex items-center gap-1.5 text-sm text-ink"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><path d="M1 8H15" stroke="var(--color-ink-muted)" stroke-width="1.5" stroke-dasharray="3 2" /></svg>{B.below}</p>}
    <p id={hint} data-testid={`${t}-plan-hint`} class={`mt-2 ${lift || swapFor ? 'text-sm font-medium text-ink' : 'text-xs text-ink-muted'}`}>{said}</p>
    <div role="status" data-testid={`${t}-plan-rules`} class="mt-2 text-sm text-ink">
      {bad.length === 0
        ? <p class="flex items-start gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="mt-0.5 size-4 shrink-0"><path d="M3 8.5l3 3 7-7" fill="none" stroke="var(--color-good)" stroke-width="2" /></svg>{B.holds}</p>
        : <>
          <p class="flex items-start gap-1.5 font-medium"><svg aria-hidden="true" viewBox="0 0 16 16" class="mt-0.5 size-4 shrink-0"><path d="M8 1.5L15 14H1z" fill="var(--color-bad)" /><path d="M8 6v4M8 11.5v1" stroke="var(--color-surface)" stroke-width="1.6" /></svg>{mine ? B.broken(bad.length) : B.cannot(bad.length)}</p>
          <ul class="mt-1 space-y-0.5 pl-5.5">{bad.map((b) => <li key={b.text} class="list-disc marker:text-bad">{b.text}</li>)}</ul>
        </>}
    </div>
    {(pick || mine || swapFor) && <div class="flex flex-wrap gap-x-4">
      {pick && !swapFor && <button type="button" data-testid={`${t}-plan-turn`} onClick={() => put(turned(l, pick))} class={link}>{B.turn(theName(nameOf(pick)))}</button>}
      {pick && pick !== 'stair' && !swapFor && <button type="button" data-testid={`${t}-plan-swap`} onClick={() => setSwapFor(pick)} class={link}>{B.swap(theName(nameOf(pick)))}</button>}
      {swapFor && <button type="button" data-testid={`${t}-plan-swap-cancel`} onClick={() => setSwapFor(null)} class={link}>{B.cancel}</button>}
      {mine && <button type="button" data-testid={`${t}-plan-back`} onClick={() => { setMoves(null); setSel(null); setSwapFor(null); }} class={link}>{B.back}</button>}
    </div>}
  </div>;
}

/** The lifted room's place: moved by (dx, dy) metres and drawn a little larger about its middle, as a card picked up. */
function lifted(r: Rect, dx: number, dy: number, o: { ox: number; oy: number }): string {
  const cx = r.x + o.ox + r.w / 2, cy = r.y + o.oy + r.h / 2;
  return `translate(${+(cx + dx).toFixed(4)} ${+(cy + dy).toFixed(4)}) scale(1.04) translate(${+(-cx).toFixed(4)} ${+(-cy).toFixed(4)})`;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The drawings and tiles as one block (Rahul, 27-11-2026: "the dispersed islands of information with so much wasted space
 * in between"): the plan across the top, then the height, the plot and the rest in columns that fill from the top, a
 * hairline between each. `rows` are the assumptions as the list had them; each lands in one part by what it is, so none is
 * lost. `act` puts a box's Change beside a part's title and `extra` its fields under the drawing (Professional's height,
 * plot and sewer). The plan opens full screen (Rahul: "a full-screen plan on a phone"), turned sideways it shows its floors
 * side by side.
 */
export function Drawn(p: { v: DrawnView; rows: AssumedRow[]; testid: string; part?: string; act?: Partial<Record<'height' | 'plot', ComponentChildren>>; extra?: Partial<Record<'height' | 'plot', ComponentChildren>> }) {
  const { v, rows, testid: t } = p, by = (names: string[]) => rows.filter((r) => names.includes(r.what)), one = (what: string) => rows.find((r) => r.what === what);
  const at = placed(rows.map((r) => r.what), !!v.plot);
  const rooms = one('Rooms'), house = one('The house') ?? one('The new floors'), outside = one('Outside works');
  const [full, setFull] = useState(false);
  const opener = useRef<HTMLButtonElement>(null), closer = useRef<HTMLButtonElement>(null);
  // Straight after the render, not after the next frame: Escape and the focus work from the first moment.
  useLayoutEffect(() => {
    if (!full) return;
    const root = document.documentElement, was = root.style.overflow;
    root.style.overflow = 'hidden';
    closer.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); };
    addEventListener('keydown', esc);
    return () => { root.style.overflow = was; removeEventListener('keydown', esc); opener.current?.focus(); };
  }, [full]);
  const item = 'break-inside-avoid border-t border-line';
  const tile = (r: AssumedRow) => <Tile key={r.id} r={r} testid={`${t}-tile-${slug(r.what)}`} class={item}>{picture(r)}</Tile>;
  const join = (xs: (string | undefined | false)[]) => xs.filter(Boolean).join(' · ');
  const picture = (r: AssumedRow) => r.what === 'Sections' ? <SectionChips v={v} />
    : r.what === 'City' && v.city ? <CityBars c={v.city} />
      : r.what === 'Stages' && v.stages ? <StageBar st={v.stages} />
        : r.what === 'Structure' && v.thumb ? <div><p class="text-xs text-ink-muted">{D.each}</p>
          <ul class="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-sm text-ink">{v.thumb.map((x) => <li key={x.what}><span class="tabular-nums font-medium">{x.n}</span> {x.unit && `${x.unit} `}{x.what}</li>)}</ul></div>
          : null;
  const link = 'inline-flex min-h-11 items-center text-sm text-link underline underline-offset-4';
  return <div data-drawn data-testid={t} class="@container overflow-hidden rounded-card border border-line bg-surface">
    <Panel testid={`${t}-plan`} title={D.rooms} full={full} class="@container"
      act={full ? <button type="button" ref={closer} data-testid={`${t}-plan-close`} onClick={() => setFull(false)} class={link}>{D.close}</button>
        : <button type="button" ref={opener} data-testid={`${t}-plan-full`} onClick={() => setFull(true)} class={link}>{D.full}</button>}
      facts={rooms?.value} note={p.part ? `${D.partNote(p.part)} ${D.planNote}` : D.planNote}>
      <PlanBoard plan={v.plan} t={t} full={full} />
      <Key v={v} testid={`${t}-key`} />
    </Panel>
    <div class="@lg:columns-2 @lg:gap-0 @3xl:columns-3 [column-rule:1px_solid_var(--color-line)]">
      <Panel testid={`${t}-height`} title={D.height} act={p.act?.height} note={D.heightNote(!!house)} class={item}
        facts={join([house?.value, v.words.height])}>
        <Sketch d={v.section} id={`${t}-section`} />
        {p.extra?.height}
      </Panel>
      {v.plot && <Panel testid={`${t}-plot`} title={D.plot} act={p.act?.plot} note={D.plotNote} facts={join([v.words.plot, outside?.value])} class={item}>
        <Sketch d={v.plot} id={`${t}-plot-sketch`} />
        {p.extra?.plot}
      </Panel>}
      {by(at.tiles).map(tile)}
    </div>
  </div>;
}
