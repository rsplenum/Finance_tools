/**
 * What the estimate assumes, drawn (NEW4, Rahul 27-11-2026: "you have dimensions, you can communicate through sketches of
 * room by use of graphics"): the rooms as a plan, the height as a cut through the home, a new house on its plot, and a small
 * picture for each of the rest, all in one block: the plan across the top, the rest in columns under it, hairlines between
 * (Rahul, 27-11-2026: "the dispersed islands of information"). No tap for reasons and sources here: Rahul asked them gone
 * from the drawings ("Remove the why and the sources link"); they stay in "How this is worked out". Simple's "What we
 * assumed" and Expert's "What the estimate assumes" alike. The marks are drawing.ts's, every figure in them the engine's.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { LINK_BUTTON, type AssumedRow } from '../fields';
import { inr } from '../../../engine/util';
import { still } from '../still';
import { keepLayout, knownLayout } from './example-plans';
import { LAYOUT, check, layoutOf, moved, stepped, swapped, turned, type Home, type Layout, type Rect } from '../../../engine/layout';
import { Sketch, mark, paint } from './sketch';
import type { ShedDrawn } from './shed-drawing';
import type { BlockDrawn } from './block-drawing';
import { NARROW, WIDE, floorNames, planDrawing, sidesText, type DrawnView, type Finish, type Mark, type Paint, type PlanDrawing, type RoomsPlan } from './drawing';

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
  average: '× 1 is the average labour cost of these cities. Labour costs less in a city below × 1, and more in a city above it.',
  each: 'For each sq ft built',
};

export { Sketch };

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

/** A column that takes the height left and never gives up its own content's: the full screen scrolls only when that is taller. */
const FILL = 'flex shrink-0 grow flex-col';

/** A drawing's part of the block: its title, what it shows in a line, the drawing, a note under it. `fill`: as tall as what holds it, the drawing taking the room left. */
function Panel(p: { testid: string; title: string; facts?: string; act?: ComponentChildren; note?: string; children: ComponentChildren; class?: string; fill?: boolean }) {
  return <section data-testid={p.testid} aria-labelledby={`${p.testid}-h`} class={`min-w-0 ${p.fill ? FILL : ''} ${p.class ?? ''}`}>
    <div class="flex flex-wrap items-baseline justify-between gap-x-3">
      <h3 id={`${p.testid}-h`} class="font-heading text-base font-semibold text-ink">{p.title}</h3>{p.act}
    </div>
    {p.facts && <p data-testid={`${p.testid}-facts`} class="text-sm text-ink">{p.facts}</p>}
    <div class={`mt-3 ${p.fill ? FILL : ''}`}>{p.children}</div>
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

/**
 * The city's factor on labour against the other cities the rates have a figure for, cheapest first, this city's in ink.
 * The figures alone (GFX1, Rahul 14-12-2026: a bar each from the average said the factor beside it again, more slowly).
 */
function CityFactors({ c }: { c: NonNullable<DrawnView['city']> }) {
  return <div class="max-w-56">
    <ul class="divide-y divide-line text-xs">
      {[...c.cities].sort((a, b) => a.factor - b.factor).map((x) => <li key={x.name} class={`flex items-baseline justify-between gap-3 py-0.5 ${x.on ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
        <span class="truncate">{x.name}</span><span class="num">× {x.factor.toFixed(3)}</span>
      </li>)}
    </ul>
    <p class="mt-1 text-xs text-ink-muted">{D.average}</p>
  </div>;
}

/** A new house's stages for its loan, each its share of the total, a row each (GFX1: no bar of the shares named beside it). */
function StageList({ st }: { st: NonNullable<DrawnView['stages']> }) {
  return <ol class="max-w-72 divide-y divide-line text-xs text-ink">
    {st.map((x, i) => <li key={x.name + i} class="flex items-baseline justify-between gap-3 py-0.5">
      <span class="min-w-0">{x.name}</span><span class="num text-ink-muted">{inr(x.share * 100, 1)}%</span></li>)}
  </ol>;
}

// ---- The plan the user can move (NEW4, Rahul's points 5 and 6) ----

const B = {
  laying: 'Laying out the rooms…',
  hint: 'Press and hold a room, then drag it onto another room to swap.',
  keys: 'Or press Tab to select a room: arrow keys move it (hold Shift for larger steps), and R rotates it.',
  here: (n: number) => `Drop it here: ${n === 0 ? 'every planning rule holds.' : n === 1 ? 'a rule is broken.' : `${n} rules are broken.`}`,
  trade: (name: string, n: number) => `Drop it to swap with ${name}: ${n === 0 ? 'every planning rule holds.' : n === 1 ? 'a rule is broken.' : `${n} rules are broken.`}`,
  swap: (name: string) => `Swap ${name} with…`, swapping: (name: string) => `Now tap the room to swap ${name} with.`, cancel: 'Cancel',
  holds: 'Every planning rule holds.',
  cannot: (n: number) => (n === 1 ? 'One rule could not be kept with these rooms:' : `${n} rules could not be kept with these rooms:`),
  broken: (n: number) => (n === 1 ? 'This layout breaks a rule:' : `This layout breaks ${n} rules:`),
  turn: (name: string) => `Turn ${name}`, back: 'Put the rooms back', floors: 'Floor', movable: 'movable room',
  look: 'How the plan is drawn', colour: 'Colour', plain: 'Plain', shaft: 'Ventilator to the building’s shaft', below: 'The edge of the floor below',
};

export type Laid = { key: string; home: Home; l: Layout };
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
function useLaid(home: Home | undefined): { laid: Laid | null; key: string } {
  const key = useMemo(() => (home ? JSON.stringify(home) : ''), [home]);
  // A home laid out before (a worked example's, kept ahead, or one met earlier this visit) shows at once.
  const [laid, setLaid] = useState<Laid | null>(() => { const l = home && knownLayout(key); return l ? { key, home, l } : null; });
  const lane = useRef<{ w: Worker | null; busy: boolean }>({ w: null, busy: false });
  useEffect(() => () => lane.current.w?.terminate(), []);
  useEffect(() => {
    if (!home || laid?.key === key) return;
    const known = knownLayout(key);
    if (known) { setLaid({ key, home, l: known }); return; }
    let live = true;
    const here = () => { const l = layoutOf(home); keepLayout(key, l); if (live) setLaid({ key, home, l }); };
    const t = setTimeout(() => {
      const x = lane.current;
      if (x.busy) { x.w?.terminate(); x.w = null; }
      x.w ??= startWorker();
      if (!x.w) { here(); return; }
      x.busy = true;
      x.w.onmessage = (e: MessageEvent<{ key: string; l: Layout }>) => { x.busy = false; keepLayout(e.data.key, e.data.l); if (live && e.data.key === key) setLaid({ key, home, l: e.data.l }); };
      x.w.onerror = (e) => { e.preventDefault(); x.busy = false; x.w?.terminate(); x.w = null; noWorker = true; here(); };
      x.w.postMessage({ key, home });
    }, laid ? 150 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [key]);
  return { laid, key };
}

/**
 * The plan as the reader has it: the rooms laid out, the moves made on them and the floor in view. Held by the tool, not by
 * the drawing, so the notepad's page, the full screen and the document all show one plan, and turning a page loses no move.
 */
export interface PlanHeld { laid: Laid | null; moves: { key: string; l: Layout } | null; setMoves: (m: { key: string; l: Layout } | null) => void; floor: number; setFloor: (n: number) => void;
  /** As it stands, moves and all: none while the rooms are being laid out again. */
  now: Laid | null }
export function usePlan(home: Home | undefined): PlanHeld {
  const { laid, key } = useLaid(home);
  const [moves, setMoves] = useState<PlanHeld['moves']>(null), [floor, setFloor] = useState(0);
  const now = useMemo(() => (home && laid?.key === key ? { ...laid, l: moves?.key === key ? moves.l : laid.l } : null), [laid, key, moves]);
  return { laid: home ? laid : null, moves, setMoves, floor, setFloor, now };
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
/** The plan beside the questions, as tall as the notepad has room for under its tabs and over its foot, so the way in and the
 * scale show without a scroll; never so small that a room's name cannot be read. `--over-plan` is what stands above it; each
 * rule the laid-out rooms could not keep takes a line under it. */
const tall = (rules: number) => `calc(max(27rem, 100dvh - 19.5rem - var(--over-plan, 0rem)) - ${Math.min(rules, 4) * 1.5}rem)`;
/** The full screen's plan: the height its words leave, so what a swap broke is read under it with no scroll (UX-138.1); on a
 * phone held sideways, or under a very long list, it keeps a size that can be read and the screen scrolls. */
const ROOMY = 'grow basis-0 min-h-56 [@media(max-height:30rem)]:min-h-[70dvh]';

function PlanBoard({ plan, t, full = false, held }: { plan: RoomsPlan; t: string; full?: boolean; held: PlanHeld }) {
  const { laid, moves, setMoves, floor, setFloor } = held;
  const [sel, setSel] = useState<string | null>(null);
  const [hue, setHue] = useState(lookKept);
  const [lift, setLift] = useState<Lift | null>(null);
  const [swapFor, setSwapFor] = useState<string | null>(null);
  // A move or a tap says something under the plan: the count brings it into view.
  const [says, setSaid] = useState(0), foot = useRef<HTMLDivElement | null>(null);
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
  useEffect(() => {
    // The rules and the actions under them stand whole in the page or the full screen that scrolls them (UX-138.1).
    const end = foot.current, page = end?.closest('dialog, .pad-page');
    if (!says || !end || !page) return;
    const box = page.getBoundingClientRect(), me = end.getBoundingClientRect(), by = Math.min(me.bottom + 16 - box.bottom, me.top - box.top - 8);
    if (by > 0) page.scrollBy({ top: by, behavior: still() ? 'auto' : 'smooth' });
  }, [says]);
  if (!laid) return <p data-testid={`${t}-plan-laying`} aria-busy="true" class="flex min-h-48 items-center justify-center text-sm text-ink-muted">{B.laying}</p>;

  const home = laid.home, mine = moves?.key === laid.key ? moves.l : null, l = mine ?? laid.l, bad = check(l, home);
  // The rules the rooms as laid out could not keep: the plan's size follows these alone, so it holds still through a swap.
  const kept = mine ? check(laid.l, home).length : bad.length;
  const names = floorNames(l), f = Math.min(floor, l.floors - 1), hint = `${t}-plan-hint`;
  const rooms = new Map(home.rooms.map((r) => [r.id, r]));
  const nameOf = (id: string) => (id === 'stair' ? 'Stair' : id === 'lift' ? 'Lift' : (rooms.get(id)?.name ?? id).replace(/\s*\(.*\)$/, ''));
  const put = (next: Layout) => { setMoves({ key: laid.key, l: next }); setSaid((n) => n + 1); };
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
    setSaid((n) => n + 1);
  };
  const onCancel = () => { if (press.current?.up) setLift(null); end(); };
  const onKey = (e: KeyboardEvent, id: string) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // the browser's own: Ctrl+R reloads, Alt and an arrow goes back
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
    return <svg data-testid={id} data-plan viewBox={`0 ${+d.top.toFixed(3)} ${+d.w.toFixed(3)} ${+(d.h - d.top).toFixed(3)}`} role="group" aria-label={d.label}
      class={`mx-auto h-auto w-full touch-manipulation select-none overflow-visible [-webkit-touch-callout:none] ${full ? ROOMY : ''} ${cls}`} style={full ? undefined : { maxWidth: `${Math.round(d.w * d.px)}px`, ...(d === wide ? { maxHeight: tall(kept) } : {}) }}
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
  const narrow = planDrawing(l, home, on, plan.ft, NARROW, f, bad, Infinity, true), wide = planDrawing(l, home, on, plan.ft, WIDE, f, bad, 620, true);
  const pick = sel && rectOf(l, sel) && (sel === 'stair' || l.spots.find((s) => s.id === sel)?.floor === f) ? sel : null;
  const link = LINK_BUTTON;
  const chip = (on: boolean) => `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm ${on ? 'border-ink bg-ink text-surface' : 'border-line text-ink'}`;
  // While a room is lifted the line under the plan says what dropping it there does; while one waits to swap, what to tap.
  const said = lift ? (lift.over ? B.trade(theName(nameOf(lift.over)), lift.n) : B.here(lift.n)) : swapFor ? B.swapping(theName(nameOf(swapFor))) : <>{B.hint}<span data-testid={`${t}-plan-keys`} class="hidden [@media(hover:hover)_and_(pointer:fine)]:inline"> {B.keys}</span></>;
  // A drag here moves a room: the notepad's own swipe leaves it alone (`data-own-drag`).
  return <div ref={wrap} data-own-drag aria-busy={!held.now} class={`${full ? FILL : ''} ${!held.now ? 'opacity-60 transition-opacity' : ''}`}>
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
    <div ref={foot}>
    <div role="status" data-testid={`${t}-plan-rules`} class="mt-2 text-sm text-ink">
      {bad.length === 0
        ? <p class="flex items-start gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="mt-0.5 size-4 shrink-0"><path d="M3 8.5l3 3 7-7" fill="none" stroke="var(--color-good)" stroke-width="2" /></svg>{B.holds}</p>
        : <>
          <p class="flex items-start gap-1.5 font-medium"><svg aria-hidden="true" viewBox="0 0 16 16" class="mt-0.5 size-4 shrink-0"><path d="M8 1.5L15 14H1z" fill="var(--color-bad)" /><path d="M8 6v4M8 11.5v1" stroke="var(--color-surface)" stroke-width="1.6" /></svg>{mine ? B.broken(bad.length) : B.cannot(bad.length)}</p>
          {/* The bullet is drawn, under the triangle and over the key's own point: a list's own marker hung in the margin (UX-138.2). */}
          <ul class="mt-1 space-y-0.5">{bad.map((b) => <li key={b.text} class="flex items-start gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="mt-0.5 size-4 shrink-0"><circle cx="8" cy="8" r="2.6" fill="var(--color-bad)" /></svg><span class="min-w-0">{b.text}</span></li>)}</ul>
        </>}
    </div>
    {(pick || mine || swapFor) && <div class="mt-2 flex flex-wrap gap-2">
      {pick && !swapFor && <button type="button" data-testid={`${t}-plan-turn`} onClick={() => put(turned(l, pick))} class={link}>{B.turn(theName(nameOf(pick)))}</button>}
      {pick && pick !== 'stair' && !swapFor && <button type="button" data-testid={`${t}-plan-swap`} onClick={() => setSwapFor(pick)} class={link}>{B.swap(theName(nameOf(pick)))}</button>}
      {swapFor && <button type="button" data-testid={`${t}-plan-swap-cancel`} onClick={() => setSwapFor(null)} class={link}>{B.cancel}</button>}
      {mine && <button type="button" data-testid={`${t}-plan-back`} onClick={() => { setMoves(null); setSel(null); setSwapFor(null); }} class={link}>{B.back}</button>}
    </div>}
    </div>
  </div>;
}

/** The lifted room's place: moved by (dx, dy) metres and drawn a little larger about its middle, as a card picked up. */
function lifted(r: Rect, dx: number, dy: number, o: { ox: number; oy: number }): string {
  const cx = r.x + o.ox + r.w / 2, cy = r.y + o.oy + r.h / 2;
  return `translate(${+(cx + dx).toFixed(4)} ${+(cy + dy).toFixed(4)}) scale(1.04) translate(${+(-cx).toFixed(4)} ${+(-cy).toFixed(4)})`;
}

/**
 * What an assumption comes from, where it has a shape (Rahul, 27-11-2026: "you have dimensions"): a city among its peers, a
 * house's stages for its loan, a structure's materials for each sq ft. Shown under its row in the assumptions.
 */
export function assumedPicture(v: DrawnView, what: string): ComponentChildren {
  return what === 'City' && v.city ? <CityFactors c={v.city} />
    : what === 'Stages' && v.stages ? <StageList st={v.stages} />
      : what === 'Structure' && v.thumb ? <div><p class="text-xs text-ink-muted">{D.each}</p>
        <ul class="mt-1 grid max-w-72 grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-ink">{v.thumb.map((x) => <li key={x.what}><span class="num font-medium">{x.n}</span> {x.unit && `${x.unit} `}{x.what}</li>)}</ul></div>
        : undefined;
}

/**
 * The home drawn, on the notepad's At a glance (DESK-EST): the plan across the top, then the height and the plot side by side
 * where the page is wide enough. The other assumptions are rows on their own page of the notepad. `act` puts a box's Change
 * beside a part's title. The plan opens full screen (Rahul: "a full-screen plan on a phone") in the browser's top layer, so
 * the notepad's own frame never holds or cuts it; turned sideways it shows its floors side by side.
 */
export function Drawn(p: { v: DrawnView; rows: AssumedRow[]; testid: string; part?: string; act?: Partial<Record<'height' | 'plot', ComponentChildren>>; held: PlanHeld }) {
  const { v, rows, testid: t } = p, one = (what: string) => rows.find((r) => r.what === what)?.value;
  const house = one('The house') ?? one('The new floors');
  const [full, setFull] = useState(false);
  const opener = useRef<HTMLButtonElement>(null), box = useRef<HTMLDialogElement>(null);
  // Straight after the render, not after the next frame: Escape and the focus work from the first moment.
  useLayoutEffect(() => {
    if (!full) return;
    const root = document.documentElement, was = root.style.overflow;
    root.style.overflow = 'hidden';
    if (!box.current?.open) box.current?.showModal();
    return () => { root.style.overflow = was; opener.current?.focus(); };
  }, [full]);
  const join = (xs: (string | undefined | false)[]) => xs.filter(Boolean).join(' · ');
  const item = 'break-inside-avoid pt-5', note = p.part ? `${D.partNote(p.part)} ${D.planNote}` : D.planNote;
  const plan = (act: ComponentChildren) => <Panel testid={`${t}-plan`} title={D.rooms} class="@container" fill={full} act={act} facts={one('Rooms')} note={note}>
    <PlanBoard plan={v.plan} t={t} full={full} held={p.held} />
    <Key v={v} testid={`${t}-key`} />
  </Panel>;
  return <div data-drawn data-testid={t} class="@container min-w-0">
    {full
      // Escape is the dialog's own: kept from the notepad, which would close with it on a phone.
      ? <dialog ref={box} data-own-drag aria-labelledby={`${t}-plan-h`} onKeyDown={(e) => { if (e.key === 'Escape') e.stopPropagation(); }} onClose={() => setFull(false)}
        class="m-0 h-dvh max-h-none w-screen max-w-none flex-col overflow-auto border-0 bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-ink open:flex sm:p-4">
        {plan(<button type="button" data-testid={`${t}-plan-close`} onClick={() => box.current?.close()} class={LINK_BUTTON}>{D.close}</button>)}</dialog>
      : plan(<button type="button" ref={opener} data-testid={`${t}-plan-full`} onClick={() => setFull(true)} class={LINK_BUTTON}>{D.full}</button>)}
    <div class="@lg:columns-2 @lg:gap-6">
      <Panel testid={`${t}-height`} title={D.height} act={p.act?.height} note={D.heightNote(!!house)} class={item} facts={join([house, v.words.height])}>
        <Sketch d={v.section} id={`${t}-section`} />
      </Panel>
      {v.plot && <Panel testid={`${t}-plot`} title={D.plot} act={p.act?.plot} note={D.plotNote} facts={join([v.words.plot, one('Outside works')])} class={item}>
        <Sketch d={v.plot} id={`${t}-plot-sketch`} />
      </Panel>}
    </div>
  </div>;
}

/** What a drawing block's two panels are called and how each is drawn. */
export interface DrawnWords { plan: string; cut: string; planNote: string; cutNote: string }
const SD: DrawnWords = {
  plan: 'The shed from above', cut: 'A cut across the shed',
  planNote: 'To scale from above, the road at the bottom. Frames across, a column at each side of every span, ridges dashed.',
  cutNote: 'Drawn to scale through a frame.',
};
/** A commercial building's two drawings (EST10b). */
export const BD: DrawnWords = {
  plan: 'The ground floor from above', cut: 'A cut through the building',
  planNote: 'To scale from above, the road at the bottom. A column at every point of the grid, the stairs and lifts at the back.',
  cutNote: 'Drawn to scale across the building, from the terrace down to its foundation.',
};
/**
 * A factory shed drawn (EST9b), as a home's Drawn: the shed from above across the top, the cut under it; each the phone's
 * drawing on a narrow column and the wide screen's on a wide one, the engine's facts in a line over each.
 */
export function ShedDrawnBlock({ v, testid: t, words: SD_ = SD }: { v: ShedDrawn | BlockDrawn; testid: string; words?: DrawnWords }) {
  const SD = SD_;
  return <div data-drawn data-testid={t} class="@container min-w-0">
    <Panel testid={`${t}-plan`} title={SD.plan} facts={v.facts.plan} note={SD.planNote}>
      <Sketch d={v.plan} id={`${t}-plan-narrow`} class="block @lg:hidden" />
      <Sketch d={v.planWide} id={`${t}-plan-wide`} class="hidden @lg:block" />
    </Panel>
    <Panel testid={`${t}-cut`} title={SD.cut} facts={v.facts.cut} note={SD.cutNote} class="pt-5">
      <Sketch d={v.cut} id={`${t}-cut-narrow`} class="block @lg:hidden" />
      <Sketch d={v.cutWide} id={`${t}-cut-wide`} class="hidden @lg:block" />
    </Panel>
  </div>;
}
