/**
 * The plan laid out as an Indian home is planned (NEW4, Rahul's points 5 and 6): every room the estimate prices sits once,
 * at the sides it is priced at, inside one outline; the rules in `engine/data/layout.json` hold for every home from a
 * 1RK to a 5BHK, flats and houses of up to five floors (a house of five with its lift beside the stair, EST-G4); windows sit only on outside walls and doors only on the wall their
 * room shares with the room they open into, read here from the rectangles themselves, apart from the rule checker; and a
 * room moved by the user says in plain words which rule it breaks, its sides (so its price) kept. A flat opens off its
 * building's lobby and may vent a bathroom to the building's shaft; a house's upper floors stand over the floor below.
 */
import { describe, expect, it } from 'vitest';
import { PARTS, architect, type ArchitectEstimate } from '../engine/architect';
import { EMPTY_PLAN, type PlanState } from '../site/src/estimate/plan-model';
import { inputOf } from '../site/src/estimate/plan-state';
import { LAYOUT, check, landingOf, layoutOf, moved, openingsAt, partsOf, stepped, swapped, turned, type Home, type Layout, type Rect, type Spot } from '../engine/layout';
import SOURCES from '../engine/data/sources.json';
import RULES from '../engine/data/architect.json';

const base = { ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'pune', level: 3 } as PlanState;
const CASES: Record<string, PlanState> = {
  'a 1RK flat': { ...base, area: '300', bhk: '1RK' },
  'a 1BHK flat': { ...base, area: '450', bhk: '1' },
  'a 2BHK flat': { ...base, area: '750', bhk: '2' },
  'a 3BHK flat with every extra': { ...base, area: '850', bhk: '3', extras: ['pooja', 'study', 'utility', 'store'] },
  'a 3BHK house, renovated': { ...base, home: 'house', area: '1500', bhk: '3' },
  'a 4BHK flat': { ...base, area: '1600', bhk: '4' },
  'a 5BHK flat': { ...base, area: '2400', bhk: '5' },
  'a 5BHK flat with every extra': { ...base, area: '3200', bhk: '5', extras: ['pooja', 'study', 'utility', 'store'] },
  'a new 1RK house': { ...base, kind: 'build', floors: 1, area: '400', bhk: '1RK' },
  'a new 2BHK house of one floor': { ...base, kind: 'build', floors: 1, area: '900', bhk: '2' },
  'a new 3BHK house of two floors': { ...base, kind: 'build', floors: 2, area: '2000', bhk: '3' },
  'a new 5BHK house of three floors, every extra': { ...base, kind: 'build', floors: 3, area: '4500', bhk: '5', extras: ['pooja', 'study', 'utility', 'store'] },
  'a new 4BHK house of four floors': { ...base, kind: 'build', floors: 4, area: '4000', bhk: '4' },
  'a new 5BHK house of four floors': { ...base, kind: 'build', floors: 4, area: '4800', bhk: '5' },
  'a new 4BHK house of five floors': { ...base, kind: 'build', floors: 5, area: '3500', bhk: '4' },
  'a new 5BHK house of five floors, every extra': { ...base, kind: 'build', floors: 5, area: '4500', bhk: '5', extras: ['pooja', 'study', 'utility', 'store'] },
  'a new 2BHK house of two floors': { ...base, kind: 'build', floors: 2, area: '1500', bhk: '2' },
  'a new 4BHK house of three floors, every extra': { ...base, kind: 'build', floors: 3, area: '3600', bhk: '4', extras: ['pooja', 'study', 'utility', 'store'] },
  'a new house larger than its plot': { ...base, kind: 'build', floors: 1, area: '1500', bhk: '3', plot: { l: '15', b: '12' } },
  'two floors added': { ...base, kind: 'extend', floors: 2, area: '1800', bhk: '3' },
  'one floor added': { ...base, kind: 'extend', floors: 1, area: '900', bhk: '2' },
  ...Object.fromEntries(PARTS.map((p) => [`the ${p.label.toLowerCase()} alone`, { ...base, part: p.id, area: '1200', bhk: '3' } as PlanState])),
};
/**
 * The programmes the sketch cannot lay out whole, each saying so in plain words rather than hiding it (noted for Rahul in
 * docs/rows/NEW4-review.md): on one floor of a flat, every extra and four or five bedrooms' shared bathrooms need more
 * doors than one passage has wall; and houses whose floors, each of the same area (D-UX-396), the sketch cannot stack
 * room over room: a bedroom or a bathroom stands past the floor below, which a designer settles by shifting walls.
 */
const KNOWN: Record<string, number> = {
  'a 3BHK flat with every extra': 1, 'a 5BHK flat with every extra': 3,
  'a new 2BHK house of two floors': 1, 'a new 4BHK house of three floors, every extra': 1,
  'a new 5BHK house of three floors, every extra': 2, 'a new 4BHK house of four floors': 1, 'a new 5BHK house of four floors': 2,
  'two floors added': 1,
};

const homeOf = (s: PlanState): Home => {
  const e = architect(inputOf(s)) as ArchitectEstimate;
  return { rooms: e.rooms, openings: e.openings, house: e.house ? { floors: e.house.floors, added: e.house.added, ...(e.house.lift > 0 ? { lift: true } : {}) } : null, flat: e.property === 'flat' };
};
/** The cantilever a room upstairs may reach past the walls below, and the sliver past it that is a drawing's rounding. */
const REACH = LAYOUT.figures.overhang.value, SLIVER = 0.05;
/**
 * The area of r farther than `REACH` past every rectangle in `below`, counted on a 5 cm grid: a second way to the
 * engine's exact cut, so a slip in either shows.
 */
function pastBelow(r: Rect, below: Rect[]): number {
  const g = 0.05;
  let n = 0;
  for (let x = r.x + g / 2; x < r.x + r.w; x += g) for (let y = r.y + g / 2; y < r.y + r.h; y += g)
    if (!below.some((b) => x > b.x - REACH && x < b.x + b.w + REACH && y > b.y - REACH && y < b.y + b.h + REACH)) n++;
  return n * g * g;
}
const T = 1e-3;
const over = (a: Rect, b: Rect) => a.x < b.x + b.w - T && b.x < a.x + a.w - T && a.y < b.y + b.h - T && b.y < a.y + a.h - T;
/** How much of the stretch [lo, hi] on the line (horizontal at y = at, or vertical at x = at) runs along an edge of r. */
function onEdge(r: Rect, horiz: boolean, at: number, lo: number, hi: number): number {
  const edges = horiz ? [r.y, r.y + r.h] : [r.x, r.x + r.w];
  if (!edges.some((e) => Math.abs(e - at) < T)) return 0;
  const [p, q] = horiz ? [r.x, r.x + r.w] : [r.y, r.y + r.h];
  return Math.max(0, Math.min(hi, q) - Math.max(lo, p));
}
const rectsOn = (l: Layout, f: number): (Rect & { id: string })[] => [...l.spots.filter((s) => s.floor === f).flatMap((s) => partsOf(s).map((r) => ({ ...r, id: s.id }))), ...(l.stair ? [{ ...l.stair, id: 'stair' }] : []), ...(l.lift ? [{ ...l.lift, id: 'lift' }] : [])];

describe('the plan, laid out as an Indian home is planned', () => {
  for (const [name, s] of Object.entries(CASES)) {
    describe(name, () => {
      const home = homeOf(s), l = layoutOf(home), floors = home.house?.floors ?? 1;

      it('places every room once, on one floor, at the sides the estimate prices', () => {
        expect(l.spots.map((p) => p.id).sort()).toEqual(home.rooms.map((r) => r.id).sort());
        for (const r of home.rooms) {
          const p = l.spots.find((x) => x.id === r.id) as Spot;
          // An open terrace is the roof of the floor below left open: its area, not its sides, is the one priced (D-UX-396).
          if (p.parts) expect(Math.abs(p.parts.reduce((t, x) => t + x.w * x.h, 0) / (r.l * r.b) - 1), r.id).toBeLessThan(0.05);
          else expect([p.w, p.h].map((v) => v.toFixed(4)).sort()).toEqual([r.l, r.b].map((v) => v.toFixed(4)).sort());
          expect(p.floor).toBeGreaterThanOrEqual(0);
          expect(p.floor).toBeLessThan(floors);
        }
        expect(!!l.stair).toBe(!!home.house);
        expect(l.floors).toBe(floors);
      });

      it('keeps every room inside the frame and none over another, the stair on every floor', () => {
        for (let f = 0; f < floors; f++) {
          const rs = rectsOn(l, f);
          for (const r of rs) {
            expect(r.x).toBeGreaterThanOrEqual(-T);
            expect(r.y).toBeGreaterThanOrEqual(-T);
            expect(r.x + r.w).toBeLessThanOrEqual(l.frame.w + T);
            expect(r.y + r.h).toBeLessThanOrEqual(l.frame.h + T);
          }
          for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) expect(over(rs[i], rs[j]), `${rs[i].id} over ${rs[j].id}`).toBe(false);
        }
      });

      it('breaks no rule of the lived-in order', () => {
        const b = check(l, home);
        if (KNOWN[name]) {
          expect(b.length).toBeLessThanOrEqual(KNOWN[name]);
          for (const x of b) expect(x.text).toMatch(/^[A-Z][^{}]+\.$/);
        } else expect(b.map((x) => x.text)).toEqual([]);
      });

      it('puts windows only on outside walls, and each door on the wall it shares with the room it opens into', () => {
        const ps = openingsAt(l, home), kinds = new Map(home.rooms.map((r) => [r.id, r.kind]));
        expect(ps.length).toBe(home.openings.length);
        for (const p of ps.filter((x) => x.ok)) {
          // A flat's bathroom with no outside wall vents to the building's shaft; only a flat's bathroom does.
          if (p.onto === 'shaft') { expect(home.flat && kinds.get(p.o.room), p.o.room).toBe('bath'); expect(p.o.door).toBe(false); continue; }
          const lo = p.a, hi = p.a + p.o.w, { horiz, at } = p.wall;
          const me = l.spots.find((x) => x.id === p.o.room) as Spot, rs = rectsOn(l, p.floor).filter((r) => r.id !== me.id);
          expect(onEdge(me, horiz, at, lo, hi), `${p.o.room}'s ${p.o.type} lies on its own wall`).toBeCloseTo(hi - lo, 3);
          // A new house's front door opens from the passage onto its sit-out, a door between two rooms (D-UX-396).
          if (!p.o.door || (p.o.type === 'main' && !l.added && !p.o.other)) {
            // Nothing on the far side but the open air (or, for a window, the open balcony); a flat's front door opens onto its lobby.
            const block = rs.filter((r) => !(r.id !== 'stair' && kinds.get(r.id) === 'balcony' && !p.o.door)).find((r) => onEdge(r, horiz, at, lo, hi) > T);
            expect(block?.id, `${p.o.room}'s ${p.o.type} is on an outside wall`).toBeUndefined();
            // A flat's front door is on the lobby's line, and no window looks onto the lobby.
            if (l.lobby !== null) expect(horiz && Math.abs(at - l.lobby) < T, `${p.o.room}'s ${p.o.type} ${p.o.door ? 'on' : 'off'} the lobby`).toBe(p.o.type === 'main');
          } else {
            // New floors on a house are entered from the stair: their front door opens off its landing.
            const to = p.onto === 'landing' ? [landingOf(l.stair as NonNullable<Layout['stair']>)] : partsOf(l.spots.find((x) => x.id === p.onto) as Spot);
            expect(to[0], `${p.o.room}'s door opens onto a room`).toBeDefined();
            expect(Math.max(...to.map((r) => onEdge(r, horiz, at, lo, hi))), `${p.o.room}'s door opens onto ${p.onto}`).toBeCloseTo(hi - lo, 3);
          }
        }
      });

      if (!l.added) it('is entered from the foot of the page: the road side of a house, a flat\'s lobby (D-UX-396)', () => {
        const m = openingsAt(l, home).find((p) => p.o.type === 'main');
        expect(m?.ok).toBe(true);
        const S = m?.o.other ? l.spots.find((x) => x.id === m.o.other) : undefined;
        if (S) {
          // A new house's sit-out meets the road along its bottom wall, open over most of it: no room of the ground floor
          // stands below it, counted on a 5 cm grid.
          let open = 0;
          for (let x = S.x + 0.025; x < S.x + S.w; x += 0.05) if (!rectsOn(l, 0).some((r) => r.id !== S.id && r.x < x && r.x + r.w > x && r.y >= S.y + S.h - T)) open += 0.05;
          expect(open / S.w, 'the sit-out is open to the road').toBeGreaterThanOrEqual(LAYOUT.figures.openSide.value - 0.01);
        } else {
          // The front door is on a wall along x with its room above it, so it opens downward, toward the reader.
          expect([m?.wall.horiz, m?.wall.inside]).toEqual([true, -1]);
        }
      });

      if (home.house && !home.house.added) it('puts the bedrooms of an upper floor off its passage or the stair’s landing, the shared rooms on the ground', () => {
        const kinds = new Map(home.rooms.map((r) => [r.id, r.kind]));
        for (const p of l.spots) if (['living', 'kitchen'].includes(kinds.get(p.id) as string) || p.id === 'passage') expect(p.floor, p.id).toBe(0);
        // A door the plan could not place is a broken rule, counted above.
        if (floors > 1) for (const p of openingsAt(l, home).filter((x) => x.ok && x.o.door && x.floor > 0 && x.o.type !== 'balcony')) {
          const r = home.rooms.find((x) => x.id === p.o.room);
          if (r?.of) continue; // a bathroom of its own bedroom opens inside it
          // A shared bathroom upstairs may open off the one bedroom on its floor without a bathroom of its own.
          const beds = l.spots.filter((b) => b.floor === p.floor && kinds.get(b.id) === 'bedroom' && !home.rooms.some((x) => x.of === b.id));
          const pass = l.spots.find((b) => b.floor === p.floor && kinds.get(b.id) === 'passage')?.id ?? 'landing';
          const may = ['landing', pass, ...(r?.kind === 'bath' && beds.length === 1 ? [beds[0].id] : [])];
          expect(may, `${p.o.room} upstairs opens onto ${p.onto}`).toContain(p.onto);
        }
      });

      if (home.house && !home.house.added && floors > 1 && !KNOWN[name]) it('stands each upper floor over the one below, at most a cantilever past it', () => {
        const kinds = new Map(home.rooms.map((r) => [r.id, r.kind]));
        // A balcony is cantilevered; an open terrace is not, and stands on the floor below.
        for (const p of l.spots.filter((x) => x.floor > 0 && !(kinds.get(x.id) === 'balcony' && !x.id.startsWith('terrace-')))) {
          const below = rectsOn(l, p.floor - 1);
          // An open terrace that bends round its passage is measured by its parts, not the box round them.
          expect(partsOf(p).reduce((t, r) => t + pastBelow(r, below), 0), `${p.id} on floor ${p.floor}`).toBeLessThanOrEqual(SLIVER + 0.02);
        }
      });

      if (home.flat) it('opens off the building’s lobby: the passage on its line, no room past it', () => {
        expect(l.lobby).not.toBeNull();
        const P = l.spots.find((x) => x.id === 'passage');
        // The lobby is below the plan, at the foot of the page, where the entrance is drawn (D-UX-396).
        if (P) expect(P.y + P.h).toBeCloseTo(l.lobby as number, 3);
        for (const p of l.spots) expect(p.y + p.h, p.id).toBeLessThanOrEqual((l.lobby as number) + T);
      });
      else it('stands free, with no lobby', () => expect(l.lobby).toBeNull());
    });
  }

  it('lays out the same home the same way each time', () => {
    const s = CASES['a 3BHK flat with every extra'];
    expect(JSON.stringify(layoutOf(homeOf(s)))).toBe(JSON.stringify(layoutOf(homeOf({ ...s }))));
  });
});

describe('a house of five floors has its lift beside the stair (EST-G4)', () => {
  const home = homeOf(CASES['a new 4BHK house of five floors']), l = layoutOf(home), W = RULES.house.lift;
  const mid = (r: Rect) => [r.x + r.w / 2, r.y + r.h / 2];

  it('one well of the Indian Standard\'s size for 6 persons, 1.9 × 1.7 m, on every floor, touching the stair on its landing\'s side and over no room', () => {
    const lift = l.lift as Rect, st = l.stair as Rect & { land: string };
    expect([lift.w, lift.h].map((v) => v.toFixed(2)).sort()).toEqual([W.d, W.w].map((v) => v.toFixed(2)).sort());
    expect([W.w, W.d, W.door]).toEqual([1.9, 1.7, 0.7]);
    expect(over(lift, st)).toBe(false);
    // The two share a wall at least a door wide: the lift's door opens beside the stair's landing.
    const shared = Math.max(onEdge(st, true, lift.y, lift.x, lift.x + lift.w), onEdge(st, true, lift.y + lift.h, lift.x, lift.x + lift.w), onEdge(st, false, lift.x, lift.y, lift.y + lift.h), onEdge(st, false, lift.x + lift.w, lift.y, lift.y + lift.h));
    const beside = ['n', 's'].includes(st.land) ? Math.abs(mid(lift)[0] - mid(st)[0]) > T : Math.abs(mid(lift)[1] - mid(st)[1]) > T;
    expect(shared >= W.door - T || beside).toBe(true);
    for (let f = 0; f < 5; f++) for (const s of l.spots.filter((x) => x.floor === f)) for (const r of partsOf(s)) expect(over(r, lift), `${s.id} over the lift`).toBe(false);
    expect(check(l, home).map((b) => b.text)).toEqual([]);
  });

  it('moves and turns with the stair, never alone; a house of four floors and floors added on a house have none', () => {
    const lift = l.lift as Rect, st = l.stair as Rect, m = moved(l, 'stair', st.x + 0.5, st.y, false);
    expect([(m.lift as Rect).x - lift.x, (m.lift as Rect).y - lift.y].map((v) => v.toFixed(3))).toEqual([((m.stair as Rect).x - st.x).toFixed(3), ((m.stair as Rect).y - st.y).toFixed(3)]);
    expect(JSON.stringify(moved(l, 'lift', 0, 0))).toBe(JSON.stringify(l));
    const t = turned(l, 'stair');
    expect([(t.lift as Rect).w, (t.lift as Rect).h].map((v) => v.toFixed(2)).sort()).toEqual([W.d, W.w].map((v) => v.toFixed(2)).sort());
    expect(over(t.lift as Rect, t.stair as Rect)).toBe(false);
    expect(layoutOf(homeOf(CASES['a new 4BHK house of four floors'])).lift ?? null).toBe(null);
    expect(layoutOf(homeOf(CASES['two floors added'])).lift ?? null).toBe(null);
  });
});

describe('a room moved by the user', () => {
  const home = homeOf(CASES['a 2BHK flat']), l = layoutOf(home);
  const at = (x: Layout, id: string) => x.spots.find((p) => p.id === id) as Spot;

  it('keeps its sides, snaps to the next wall within reach and stays in the frame', () => {
    const k = at(l, 'kitchen'), b = at(l, 'bedroom-1');
    const m = moved(l, 'kitchen', b.x + b.w + 0.2, k.y);
    expect([at(m, 'kitchen').w, at(m, 'kitchen').h]).toEqual([k.w, k.h]);
    expect(at(m, 'kitchen').x).toBeCloseTo(b.x + b.w, 3); // 0.2 m off a wall, within the 0.3 m snap
    const far = moved(l, 'kitchen', 1e3, -1e3);
    expect(at(far, 'kitchen').x + k.w).toBeLessThanOrEqual(l.frame.w + T);
    expect(at(far, 'kitchen').y).toBeGreaterThanOrEqual(0);
    expect(moved(l, 'kitchen', k.x + 1.37, k.y, false).spots.find((p) => p.id === 'kitchen')?.x).toBeCloseTo(k.x + 1.37, 3);
  });

  it('moves by an arrow key a step at a time, stopping at the next wall on its way', () => {
    const k = at(l, 'kitchen'), step = LAYOUT.figures.step.value;
    // In open space a step is the rule's step exactly, by hand: x + 0.1.
    const free = { ...l, frame: { x: 0, y: 0, w: 80, h: 80 }, spots: l.spots.map((p) => (p.id === 'kitchen' ? { ...p, x: 60, y: 60 } : p)) };
    expect(at(stepped(free, 'kitchen', step, 0), 'kitchen').x).toBeCloseTo(60.1, 6);
    expect(at(stepped(free, 'kitchen', 0, -LAYOUT.figures.bigStep.value), 'kitchen').y).toBeCloseTo(59.5, 6);
    // 0.04 m short of another room's wall, a 0.1 m step stops on the wall, not past it.
    const b = at(l, 'bedroom-1'), near: Layout = { ...free, spots: free.spots.map((p) => (p.id === 'kitchen' ? { ...p, x: b.x + b.w + 0.04, y: b.y } : p)) };
    const m = at(stepped(near, 'kitchen', -step, 0), 'kitchen');
    expect(m.x).toBeCloseTo(b.x + b.w, 3);
    expect([m.w, m.h]).toEqual([k.w, k.h]);
  });

  it('turns about its middle, its sides swapped and its floor area kept', () => {
    const k = at(l, 'living'), t = at(turned(l, 'living'), 'living');
    expect([t.w, t.h]).toEqual([k.h, k.w]);
    expect(Math.abs(t.x + t.w / 2 - (k.x + k.w / 2))).toBeLessThan(LAYOUT.figures.snap.value + T);
  });

  it('swaps with the room it is dropped on, each keeping its sides, the others where they were (NEW4 review, point 9)', () => {
    const sides = (r: Rect) => [r.w, r.h].sort((a, b) => a - b);
    const over = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    // Two rooms of the same size trade places exactly, by hand: (2, 3) and (9, 3) become (9, 3) and (2, 3).
    const twin: Layout = { ...l, frame: { x: 0, y: 0, w: 40, h: 40 }, spots: l.spots.map((p) => (p.id === 'bedroom-1' ? { ...p, x: 2, y: 3, w: 3.2, h: 3.6 } : p.id === 'bedroom-2' ? { ...p, x: 9, y: 3, w: 3.2, h: 3.6 } : { ...p, x: 30, y: 30 })) };
    const t = swapped(twin, 'bedroom-1', 'bedroom-2');
    expect([at(t, 'bedroom-1').x, at(t, 'bedroom-1').y, at(t, 'bedroom-2').x, at(t, 'bedroom-2').y]).toEqual([9, 3, 2, 3]);
    // Two of different sizes: the kitchen takes the bedroom's place and the bedroom the kitchen's, neither over the other.
    const k = at(l, 'kitchen'), b = at(l, 'bedroom-1'), s = swapped(l, 'kitchen', 'bedroom-1');
    const k2 = at(s, 'kitchen'), b2 = at(s, 'bedroom-1');
    expect(sides(k2)).toEqual(sides(k));
    expect(sides(b2)).toEqual(sides(b));
    expect(k2.x + k2.w / 2 > b.x && k2.x + k2.w / 2 < b.x + b.w && k2.y + k2.h / 2 > b.y && k2.y + k2.h / 2 < b.y + b.h).toBe(true);
    expect(over(k2, b2)).toBeLessThan(T);
    for (const p of s.spots) if (p.id !== 'kitchen' && p.id !== 'bedroom-1') expect(p, p.id).toEqual(at(l, p.id));
    expect(s.stair).toEqual(l.stair);
    // A room never swaps with itself, and one that is not on the plan swaps with none.
    expect(swapped(l, 'kitchen', 'kitchen')).toBe(l);
    expect(swapped(l, 'kitchen', 'stair')).toBe(l);
  });

  it('takes a bedroom’s own bathroom with it, the two as one block (review of 27-11-2026)', () => {
    const own = home.rooms.find((r) => r.kind === 'bath' && r.of)?.id as string, bed = home.rooms.find((r) => r.id !== own && r.kind === 'bedroom' && !home.rooms.some((x) => x.of === r.id))?.id as string;
    const mine = home.rooms.find((r) => r.id === own)?.of as string;
    expect([own, bed, mine].every(Boolean)).toBe(true);
    const s = swapped(l, mine, bed, home);
    // The bathroom moved by the bedroom's step, so they share the same wall as before.
    const d = (x: Layout, id: string) => [at(x, id).x - at(l, id).x, at(x, id).y - at(l, id).y];
    expect(d(s, own)[0]).toBeCloseTo(d(s, mine)[0], 3);
    expect(d(s, own)[1]).toBeCloseTo(d(s, mine)[1], 3);
    expect(Math.hypot(...d(s, mine))).toBeGreaterThan(0.5);
    for (const p of s.spots) if (![own, bed, mine].includes(p.id)) expect(p, p.id).toEqual(at(l, p.id));
  });

  it('says when it is moved past the flat’s front wall into the building’s lobby', () => {
    const L = at(l, 'living'), m = moved(l, 'living', L.x, l.frame.h, false);
    expect(at(m, 'living').y + L.h).toBeGreaterThan((l.lobby as number) + T);
    expect(check(m, home).filter((b) => b.rule === 'lobby').map((b) => b.rooms)).toEqual([['living']]);
  });

  it('says in plain words when it sits over another room or stands apart', () => {
    const L = at(l, 'living');
    const onto = check(moved(l, 'kitchen', L.x + 0.5, L.y + 0.5, false), home).map((b) => b.text);
    expect(onto).toContain('The kitchen sits over the living and dining.');
    const away = check(moved(l, 'kitchen', 0, 0, false), home).map((b) => b.text);
    if (!l.spots.some((p) => p.id !== 'kitchen' && p.x < at(l, 'kitchen').w + T && p.y < at(l, 'kitchen').h + T)) expect(away).toContain('The kitchen stands apart from the rest of the home.');
  });

  it('says when the kitchen has no outside wall, and when its door does not meet the living room', () => {
    // The kitchen boxed in: the living and dining on its left, a bedroom on its right, the passage above, the other bedroom below.
    const K = at(l, 'kitchen'), kw = Math.max(K.w, K.h), kh = Math.min(K.w, K.h), x0 = 20, y0 = 20;
    const side = (id: string, long: 'w' | 'h') => { const p = at(l, id), a = Math.max(p.w, p.h), b = Math.min(p.w, p.h); return long === 'w' ? { w: a, h: b } : { w: b, h: a }; };
    const box: Record<string, Rect> = {
      kitchen: { x: x0, y: y0, w: kw, h: kh },
      living: { ...side('living', 'h'), x: 0, y: 0 },
      'bedroom-1': { ...side('bedroom-1', 'h'), x: x0 + kw, y: y0 },
      passage: { ...side('passage', 'w'), x: x0, y: 0 },
      'bedroom-2': { ...side('bedroom-2', 'w'), x: x0, y: y0 + kh },
    };
    box.living.x = x0 - box.living.w; box.living.y = y0;
    box.passage.y = y0 - box.passage.h;
    for (const [id, r] of Object.entries(box)) if (id !== 'kitchen') expect(id === 'living' || id === 'bedroom-1' ? r.h : r.w, `${id} covers the kitchen's side`).toBeGreaterThanOrEqual((id === 'living' || id === 'bedroom-1' ? kh : kw) - T);
    const boxed: Layout = { ...l, frame: { x: 0, y: 0, w: 60, h: 60 }, spots: l.spots.map((p) => (box[p.id] ? { ...p, ...box[p.id] } : { ...p, x: 50, y: 50 })) };
    expect(check(boxed, home).map((b) => b.text)).toContain('The kitchen has no outside wall.');

    const L = at(l, 'living');
    const apart: Layout = { ...l, frame: { x: 0, y: 0, w: 60, h: 60 }, spots: l.spots.map((p) => (p.id === 'kitchen' ? { ...p, x: L.x + L.w + 30, y: L.y } : p)) };
    expect(check(apart, home).map((b) => b.text)).toContain('The kitchen’s door does not open into the living and dining.'.replace('’', "'"));
  });
});

describe('the doors of small homes and upper floors', () => {
  it('opens a 1RK’s kitchenette off the passage, or off its one room (a room and kitchen)', () => {
    for (const name of ['a 1RK flat', 'a new 1RK house']) {
      const home = homeOf(CASES[name]), l = layoutOf(home), room = home.rooms.find((r) => r.kind === 'bedroom');
      const k = openingsAt(l, home).find((p) => p.o.door && home.rooms.find((r) => r.id === p.o.room)?.kind === 'kitchen');
      expect(k?.ok, name).toBe(true);
      expect(['passage', room?.id], name).toContain(k?.onto);
    }
  });
  it('opens a shared bathroom upstairs off the landing or the one bedroom without its own', () => {
    const home = homeOf(CASES['a new 3BHK house of two floors']), l = layoutOf(home), kinds = new Map(home.rooms.map((r) => [r.id, r.kind]));
    const up = openingsAt(l, home).filter((p) => p.o.door && p.floor > 0 && kinds.get(p.o.room) === 'bath' && !home.rooms.find((r) => r.id === p.o.room)?.of);
    for (const p of up) expect(p.ok, p.o.room).toBe(true);
    expect(check(l, home)).toEqual([]);
  });
});

describe('the rules the plan is laid out by', () => {
  const ids = new Set(Object.keys((SOURCES as unknown as { sources: Record<string, unknown> }).sources));
  it('are dated, sourced and explained, each message plain', () => {
    expect(LAYOUT.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const r of [LAYOUT.order, ...LAYOUT.rules, ...Object.values(LAYOUT.figures)]) {
      expect(r.why.length).toBeGreaterThan(20);
      for (const s of r.src) expect(s === 'own' || ids.has(s), s).toBe(true);
    }
    for (const r of LAYOUT.rules) for (const [k, v] of Object.entries(r)) if (!['id', 'rule', 'src', 'why'].includes(k)) expect(v as string).toMatch(/^(\{Room\}|The |A )[^]*\.$/);
  });
});

/** NEW4 review, point 4: "It's 2bhk how can it have 8 rooms". The rooms said as a buyer counts them, never one number of rooms. */
describe('the rooms as a buyer counts them', () => {
  const brief = (s: PlanState) => (architect(inputOf(s)) as ArchitectEstimate).assumptions.find((a) => a.what === 'Rooms')?.brief;
  it.each([
    ['a 1RK flat', '1 room, kitchenette, 1 bathroom'],
    ['a 2BHK flat', '2 bedrooms, living and dining, kitchen, 2 bathrooms, balcony'],
    ['a 3BHK flat with every extra', '3 bedrooms, living and dining, kitchen, 3 bathrooms, pooja room, study, utility, store room, balcony'],
  ])('%s: %s', (name, want) => expect(brief(CASES[name])).toBe(want));
  it.each(Object.keys(CASES))('%s: never one number of rooms, the passage left to the reason', (name) => {
    const e = architect(inputOf(CASES[name])) as ArchitectEstimate, a = e.assumptions.find((x) => x.what === 'Rooms');
    expect(a?.brief).not.toMatch(/\d+ rooms\b|passage/i);
    // FLOW1: the kitchen or the bathrooms on their own are said of their own rooms only; the rest of the home is not theirs.
    expect(a?.reason).toMatch(e.part && e.part !== 'paint' ? /^(The kitchen|Each bathroom) at the middle of its reported size/ : /passage and foyer/);
  });
});
