/**
 * The estimate's assumptions, drawn (NEW4, row 3; the plan by the rules, points 5 and 6): every room the engine prices is
 * drawn once, on its floor, at its own sides, none over another and all inside the drawing; the doors, windows and
 * electrical points drawn and counted are the engine's, and a room moved changes none of them; and every assumption lands
 * in exactly one panel or tile, so the drawings lose none of what the list said.
 */
import { describe, expect, it } from 'vitest';
import { PARTS, architect, pointsOf, type ArchitectEstimate } from '../engine/architect';
import { EMPTY_PLAN, planPreview, type PlanState } from '../site/src/estimate/plan-model';
import { inputOf } from '../site/src/estimate/plan-state';
import { ESTIMATE_EXAMPLE } from '../site/src/estimate/home-case';
import { NARROW, WIDE, finishOf, floorNames, outline, placed, planDrawing, type Drawing, type DrawnView } from '../site/src/estimate/drawing';
import { HOUSE_4BHK, HOUSE_G3, HOUSE_G4 } from '../site/src/estimate/examples';
import { textWidth } from '../site/src/doc/face';
import { check, layoutOf, moved, openingsAt } from '../engine/layout';
import RULES from '../engine/data/architect.json';

const CASES: Record<string, PlanState> = {
  'a 3BHK flat with every extra': { ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'pune', area: '850', bhk: '3', level: 3, extras: ['pooja', 'study', 'utility', 'store'] },
  'a 1RK flat': { ...EMPTY_PLAN, kind: 'interiors', home: 'flat', city: 'mumbai', area: '300', bhk: '1RK', level: 1 },
  'a 5BHK house': { ...EMPTY_PLAN, kind: 'renovate', home: 'house', city: 'delhi', area: '3200', bhk: '5', level: 5, extras: ['pooja', 'study', 'utility', 'store'] },
  'a new house of four floors': { ...EMPTY_PLAN, kind: 'build', floors: 4, city: 'bengaluru', area: '4000', bhk: '4', level: 3 },
  'a new house of five floors, with its lift': { ...EMPTY_PLAN, kind: 'build', floors: 5, city: 'delhi', area: '3500', bhk: '4', level: 3 },
  'a new house on a sewer and its own plot': { ...EMPTY_PLAN, kind: 'build', floors: 1, city: 'bengaluru', area: '900', bhk: '2', level: 3, sewer: true, plot: { l: '60', b: '40' } },
  'a new house larger than its plot': { ...EMPTY_PLAN, kind: 'build', floors: 1, city: 'pune', area: '1500', bhk: '3', level: 3, plot: { l: '15', b: '12' } },
  'two floors added': { ...EMPTY_PLAN, kind: 'extend', floors: 2, city: 'lucknow', area: '1800', bhk: '3', level: 3 },
  'a flat in metres, in a city with no figure': { ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'Shillong', area: '90', unit: 'sqm', bhk: '2', level: 2 },
  ...Object.fromEntries(PARTS.map((p) => [`the ${p.label.toLowerCase()} alone`, { ...EMPTY_PLAN, kind: 'renovate', part: p.id, home: 'flat', city: 'pune', area: '1200', bhk: '3', level: 3 } as PlanState])),
};

function viewOf(s: PlanState) {
  const p = planPreview(s);
  if (!p.view?.drawn) throw new Error(`no estimate: ${JSON.stringify(p)}`);
  return p.view as typeof p.view & { drawn: NonNullable<typeof p.view.drawn> };
}
/** The engine's own estimate, its rooms and openings, as a second reading of what the drawings count. */
const engineOf = (s: PlanState) => architect(inputOf(s)) as ArchitectEstimate;
/** The rooms a part prices, by their kinds; all of them for the whole home. */
const mineOf = (s: PlanState, e: ArchitectEstimate) => {
  const kinds = s.part ? PARTS.find((p) => p.id === s.part)?.rooms ?? null : null;
  return new Set(e.rooms.filter((r) => !kinds || kinds.includes(r.kind)).map((r) => r.id));
};

const EPS = 1e-6;
/** The rooms drawn: the plan's filled rectangles, a priced room in its colour, the rest of the home faint. */
const roomsOf = (d: Drawing) => d.marks.filter((m): m is Extract<typeof m, { t: 'rect' }> => m.t === 'rect' && (m.c.startsWith('room-') || m.c === 'old'));
/** Each point a mark reaches: a rectangle's corners, a dot's edge, a path's absolute points, a text's run at its anchor. */
function reach(d: Drawing): [number, number, string][] {
  const out: [number, number, string][] = [];
  for (const m of d.marks) {
    if (m.t === 'rect') out.push([m.x, m.y, 'rect'], [m.x + m.w, m.y + m.h, 'rect']);
    else if (m.t === 'circle') out.push([m.x - m.r, m.y - m.r, 'dot'], [m.x + m.r, m.y + m.r, 'dot']);
    else if (m.t === 'text') {
      const w = m.text.length * 0.56 * m.s * (m.b ? 1.06 : 1), x0 = m.a === 'middle' ? m.x - w / 2 : m.a === 'end' ? m.x - w : m.x;
      out.push([x0, m.y - 0.8 * m.s, `text "${m.text}"`], [x0 + w, m.y + 0.25 * m.s, `text "${m.text}"`]);
    } else {
      for (const [, c, args] of m.d.matchAll(/([MLAZmlaz])([^MLAZmlaz]*)/g)) {
        const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
        if (c === 'M' || c === 'L') for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1], `path ${c}`]);
        if (c === 'A') out.push([n[5], n[6], 'path A']);
      }
    }
  }
  return out;
}
/** Each floor of the plan, laid out by the rules and drawn for a phone's column and a wide screen's. */
function floorsOf(d: DrawnView) {
  const l = layoutOf(d.plan.home), on = new Set(d.plan.on), bad = check(l, d.plan.home);
  return Array.from({ length: l.floors }, (_, f) => ({ f, narrow: planDrawing(l, d.plan.home, on, d.plan.ft, NARROW, f, bad), wide: planDrawing(l, d.plan.home, on, d.plan.ft, WIDE, f, bad, 620) }));
}
const outside = (d: Drawing) => reach(d).filter(([x, y]) => x < -EPS || y < -EPS || x > d.w + EPS || y > d.h + EPS);

describe('the drawings of what the estimate assumes', () => {
  for (const [name, s] of Object.entries(CASES)) {
    describe(name, () => {
      const v = viewOf(s), d: DrawnView = v.drawn, e = engineOf(s);

      it('draws every room once, on its floor, at the sides the engine prices, none over another', () => {
        const fs = floorsOf(d), stair = s.kind === 'build' || s.kind === 'extend' ? 1 : 0, lift = e.house && e.house.lift > 0 ? 1 : 0;
        for (const k of ['narrow', 'wide'] as const) {
          // An open terrace is drawn as the roof it is, in parts: one room, its parts' area its priced area (D-UX-396).
          const terrace = (id: string | undefined) => !!id?.startsWith('terrace-');
          for (const x of fs) for (const t of new Set(roomsOf(x[k]).filter((r) => terrace(r.id)).map((r) => r.id))) {
            const r = e.rooms.find((q) => q.id === t) as (typeof e.rooms)[number], a = roomsOf(x[k]).filter((q) => q.id === t).reduce((u, q) => u + q.w * q.h, 0);
            expect(Math.abs(a / (r.l * r.b) - 1), t).toBeLessThan(0.05);
          }
          const all = fs.flatMap((x) => roomsOf(x[k]).filter((r, i, a) => !terrace(r.id) || a.findIndex((q) => q.id === r.id) === i));
          expect(all.length).toBe(e.rooms.length + (stair + lift) * fs.length);
          // The lift's well is no room to tap: its box has no id, so it counts once here.
          expect(new Set(all.map((r) => r.id)).size).toBe(e.rooms.length + stair + lift);
          for (const x of fs) {
            const rs = roomsOf(x[k]);
            for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
              const a = rs[i], b = rs[j];
              const over = a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;
              expect(over, `${a.id} and ${b.id} overlap`).toBe(false);
            }
          }
          // Each room's sides, either way round, at the engine's own figures.
          const sides = all.filter((r) => r.id !== 'stair' && r.id !== undefined && !terrace(r.id)).map((r) => [r.w, r.h].sort((p, q) => p - q).map((x) => +x.toFixed(4)).join('×')).sort();
          const want = e.rooms.filter((r) => !terrace(r.id)).map((r) => [r.l, r.b].sort((p, q) => p - q).map((x) => +x.toFixed(4)).join('×')).sort();
          expect(sides).toEqual(want);
        }
        expect(floorNames(layoutOf(d.plan.home)).length).toBe(fs.length > 1 ? fs.length : 0);
      });

      it('keeps every mark inside its drawing', () => {
        const plans = floorsOf(d).flatMap((x) => [[`plan narrow, floor ${x.f}`, x.narrow], [`plan wide, floor ${x.f}`, x.wide]] as const);
        for (const [what, dr] of [...plans, ['section', d.section], ['plot', d.plot]] as const) {
          if (!dr) continue;
          expect(outside(dr), what).toEqual([]);
          expect(dr.w * dr.px, `${what} is wider than its column`).toBeLessThanOrEqual((what.startsWith('plan wide') ? WIDE : NARROW) + 1);
        }
      });

      it('counts the doors, windows and points the estimate prices, and a room moved changes none of them', () => {
        const mine = mineOf(s, e), p = d.plan, fs = floorsOf(d);
        expect(p.rooms).toBe(mine.size);
        const dots = (dr: Drawing) => dr.marks.filter((m) => m.t === 'circle' && m.c === 'dot').length;
        expect(fs.reduce((t, x) => t + dots(x.narrow), 0)).toBe(p.points);
        expect(fs.reduce((t, x) => t + dots(x.wide), 0)).toBe(p.points);
        expect(p.points).toBe(e.rooms.filter((r) => mine.has(r.id)).reduce((t, r) => t + pointsOf(r), 0));
        expect(p.doors).toBe(e.openings.filter((o) => mine.has(o.room) && o.door).length);
        expect(p.windows).toBe(e.openings.filter((o) => mine.has(o.room) && !o.door).length);
        // Each opening of the whole home drawn: a window as a pane in its wall, a door as its leaf.
        expect(fs.reduce((t, x) => t + x.narrow.marks.filter((m) => m.t === 'rect' && m.c === 'win').length, 0)).toBe(e.openings.filter((o) => !o.door).length);
        // The kitchen (or the first room) dragged far off: the drawing moves, the counts and the estimate stay.
        const l = layoutOf(p.home), id = (l.spots.find((x) => x.id === 'kitchen') ?? l.spots[0]).id, m = moved(l, id, 0, 0, false);
        const after = planDrawing(m, p.home, new Set(p.on), p.ft, NARROW, l.spots.find((x) => x.id === id)?.floor ?? 0, check(m, p.home));
        expect(roomsOf(after).find((r) => r.id === id)?.c, 'the moved room breaks a rule, tinted').toBe('room-bad');
        expect(viewOf(s).drawn.plan).toEqual(p);
        expect(viewOf(s).total).toBe(v.total);
      });

      it('cuts a flat through a lived-in room, the kind the Code’s least height is for', () => {
        if (e.house) return;
        const lived = e.rooms.filter((r) => ['living', 'bedroom', 'study'].includes(r.kind)).map((r) => r.name.toLowerCase());
        expect(lived.some((n) => d.section.label.startsWith(`A cut through the ${n}:`)), d.section.label).toBe(true);
      });

      it('puts every assumption in exactly one panel or tile', () => {
        const whats = v.assumed.map((a) => a.what), at = placed(whats, !!d.plot);
        expect([...at.plan, ...at.height, ...at.plot, ...at.tiles].sort()).toEqual([...whats].sort());
        expect(at.plan).toContain('Rooms');
        if (d.plot) expect(at.plot).toContain('The plot');
      });
    });
  }

  it('marks a house larger than its plot, and draws it whole', () => {
    const d = viewOf(CASES['a new house larger than its plot']).drawn;
    expect(d.plot?.marks.some((m) => m.t === 'text' && m.c === 'warn')).toBe(true);
    expect(viewOf(CASES['a new house on a sewer and its own plot']).drawn.plot?.marks.some((m) => m.t === 'text' && m.c === 'warn')).toBe(false);
  });

  it('writes the heights and the plot in the page’s unit', () => {
    expect(viewOf(CASES['a 3BHK flat with every extra']).drawn.words.height).toMatch(/^Ceiling [\d.]+ ft$/);
    expect(viewOf(CASES['a flat in metres, in a city with no figure']).drawn.words.height).toMatch(/^Ceiling \d\.\d\d m$/);
    expect(viewOf(CASES['a new house of four floors']).drawn.words.height).toMatch(/ ft floor to floor$/);
    expect(viewOf(CASES['a new house on a sewer and its own plot']).drawn.words.plot).toMatch(/^\d+ × \d+ ft, [\d,]+ sq ft$/);
    expect(viewOf(CASES['two floors added']).drawn.plot).toBeUndefined();
  });

  it('shows a city among the others only when the rates have a figure for it', () => {
    expect(viewOf(CASES['a flat in metres, in a city with no figure']).drawn.city).toBeNull();
    const c = viewOf(CASES['a 1RK flat']).drawn.city;
    expect(c?.cities.filter((x) => x.on).length).toBe(1);
  });
});

/** Rahul (27-11-2026): colours that lift the plan, done tastefully, and a plain mode; a flat in a block drawn as one. */
describe('the plan in colour, and a flat in its building', () => {
  it('reads each floor finish the estimate prices as tiles to scale, boards, stone or plain', () => {
    expect(finishOf('Large vitrified slabs, 800 × 1600 mm')).toEqual({ t: 'tile', a: 0.8, b: 1.6 });
    expect(finishOf('Anti-skid ceramic tiles, 300 × 300 mm')).toEqual({ t: 'tile', a: 0.3, b: 0.3 });
    expect(finishOf('Laminate wood flooring')).toEqual({ t: 'board' });
    expect(finishOf('Vinyl planks (LVT)')).toEqual({ t: 'board' });
    expect(finishOf('Italian marble (Statuario)')).toEqual({ t: 'stone' });
    expect(finishOf('Kota stone, anti-skid')).toEqual({ t: 'stone' });
    expect(finishOf('Carpet tiles')).toEqual({ t: 'plain' });
  });
  it('gives each room the finish of its own floor line', () => {
    const s = CASES['a 3BHK flat with every extra'], v = viewOf(s).drawn, e = engineOf(s);
    const lines = e.lines.filter((x) => x.room && /^floor/.test(x.family));
    expect(lines.length).toBeGreaterThan(0);
    for (const x of lines) expect(v.plan.finish[x.room as string], x.room as string).toEqual(finishOf(x.entryName));
    for (const id of Object.keys(v.plan.finish)) expect(e.rooms.some((r) => r.id === id), id).toBe(true);
  });
  it('marks the way in at the foot of the page: a flat’s building lobby, a house’s road, an arrow named Entrance (D-UX-396)', () => {
    for (const [name, word] of [['a 3BHK flat with every extra', 'Lobby'], ['a new house of four floors', 'Road']] as const) {
      const fs = floorsOf(viewOf(CASES[name]).drawn), d = fs[0].narrow, rooms = roomsOf(d);
      const band = d.marks.find((m): m is Extract<typeof m, { t: 'rect' }> => m.t === 'rect' && m.c === 'pave');
      expect(band, name).toBeDefined();
      expect(d.marks.filter((m) => m.t === 'text' && (m.text === 'Lobby' || m.text === 'Road')).map((m) => (m as { text: string }).text), name).toEqual([word]);
      expect(d.marks.some((m) => m.t === 'text' && m.text === 'Entrance'), name).toBe(true);
      // The band runs below every room: the way in is from the reader's side.
      const foot = Math.max(...rooms.map((r) => r.y + r.h));
      expect((band as { y: number; h: number }).y + (band as { h: number }).h, name).toBeGreaterThan(foot);
      expect(d.label, name).toContain('Entrance');
      // Only the ground floor is entered.
      for (const x of fs.slice(1)) expect(x.narrow.marks.some((m) => m.t === 'text' && m.text === 'Entrance'), `${name}, floor ${x.f}`).toBe(false);
    }
  });
  it('draws a five-floor house\'s lift on every floor, 1.9 × 1.7 m beside the stair, named and crossed, and its well in the cut from the pit to the overhead; a lower house has none (EST-G4)', () => {
    const v = viewOf(CASES['a new house of five floors, with its lift']).drawn, fs = floorsOf(v), W = RULES.house.lift;
    expect(fs.length).toBe(5);
    expect(floorNames(layoutOf(v.plan.home))).toEqual(['Ground floor', 'First floor', 'Second floor', 'Third floor', 'Fourth floor']);
    for (const x of fs) for (const k of ['narrow', 'wide'] as const) {
      const d = x[k], wells = d.marks.filter((m): m is Extract<typeof m, { t: 'rect' }> => m.t === 'rect' && m.c === 'room-lift');
      expect(wells.length, `floor ${x.f}`).toBe(1);
      expect(wells[0].id).toBeUndefined();
      expect([wells[0].w, wells[0].h].map((n) => n.toFixed(2)).sort()).toEqual([W.d, W.w].map((n) => n.toFixed(2)).sort());
      expect(d.marks.filter((m) => m.t === 'text' && m.text === 'Lift').length, `floor ${x.f}`).toBe(1);
      expect(d.label).toContain('; the stair and the lift');
    }
    expect([W.w, W.d, W.pit, W.overhead]).toEqual([1.9, 1.7, 1.35, 4.2]);
    const cut = v.section, shaft = cut.marks.filter((m): m is Extract<typeof m, { t: 'rect' }> => m.t === 'rect' && m.c === 'shaft');
    expect(shaft.length).toBe(1);
    // By hand: four floors of 3.05 m up to the top floor's level, the 4.2 m overhead above it and the 1.35 m pit below the ground: 17.75 m.
    expect([shaft[0].w, shaft[0].h].map((n) => +n.toFixed(4))).toEqual([1.9, 17.75]);
    expect(cut.marks.some((m) => m.t === 'text' && m.text === 'Lift')).toBe(true);
    expect(cut.label).toContain('stair and lift cabin on the terrace');
    const four = viewOf(CASES['a new house of four floors']).drawn;
    // The Structure tile's steel is the figure the estimate counts: the tall house's from five floors, the rule of thumb below.
    expect(v.thumb?.find((x) => x.what === 'steel')?.n).toBe(RULES.house.tall.steel);
    expect(four.thumb?.find((x) => x.what === 'steel')?.n).toBe(RULES.house.thumb.steel);
    expect(RULES.house.tall.steel).toBe(5.25);
    for (const x of floorsOf(four)) expect(x.narrow.marks.some((m) => (m.t === 'rect' && m.c === 'room-lift') || (m.t === 'text' && m.text === 'Lift'))).toBe(false);
    expect(four.section.marks.some((m) => m.t === 'rect' && m.c === 'shaft')).toBe(false);
    expect(four.section.label).not.toMatch(/lift/i);
  });

  it('dashes the edge of the floor below under each upper floor of a house, and only there', () => {
    for (const name of Object.keys(CASES)) {
      const v = viewOf(CASES[name]).drawn, l = layoutOf(v.plan.home);
      for (const { f, narrow: d } of floorsOf(v)) {
        const want = f > 0 && l.spots.some((s) => s.floor === f - 1);
        expect(d.below, `${name}, floor ${f}`).toBe(want);
        expect(d.marks.some((m) => m.t === 'path' && m.c === 'below'), `${name}, floor ${f}`).toBe(want);
        expect(d.label.includes('floor below'), `${name}, floor ${f}`).toBe(want);
      }
    }
    // Two rooms side by side: the edge goes round both, never along the wall they share.
    const edge = outline([{ x: 0, y: 0, w: 2, h: 1 }, { x: 2, y: 0, w: 1, h: 1 }], 0, 0);
    expect(edge).not.toMatch(/M2 0V1/);
    expect(edge.match(/M/g)?.length).toBe(6);
  });
  it('draws a duct for each bathroom that vents to the building’s shaft, and only a flat’s', () => {
    for (const name of Object.keys(CASES)) {
      const v = viewOf(CASES[name]).drawn, l = layoutOf(v.plan.home);
      const want = openingsAt(l, v.plan.home).filter((p) => p.onto === 'shaft' && p.floor === 0).length;
      const d = floorsOf(v)[0].narrow;
      expect(d.shafts, name).toBe(want);
      expect(d.marks.filter((m) => m.t === 'rect' && m.c === 'shaft').length, name).toBe(want);
      if (!v.plan.home.flat) expect(want, name).toBe(0);
    }
  });
});

// MODE1c (ledger UX-39.7): a note about a figure outside the usual rules carries its own drawing, as typed and beside it at
// the same scale with the usual figure, every figure the engine's. The extreme case is Rahul's walk: 5 floors, no lift, a
// 3.5 m ceiling, 7 kg of steel a sq ft, on a 20 × 15 ft plot.
describe('a note outside the rules, drawn (MODE1c)', () => {
  const extreme: PlanState = { ...EMPTY_PLAN, kind: 'build', floors: 5, city: 'pune', area: '3000', bhk: '3', level: 3, lift: false, height: '3.5', steel: '7', plot: { l: '20', b: '15' } };
  const mis = viewOf(extreme).misfits;
  const at = (f: string) => mis.find((m) => m.field === f)!;
  const texts = (d: Drawing) => d.marks.flatMap((m) => (m.t === 'text' ? [m.text] : []));

  it('draws each of the four notes, a pair at one scale where there is a usual figure', () => {
    expect(mis.map((m) => m.field).sort()).toEqual(['height', 'lift', 'plot', 'steel']);
    for (const m of mis) {
      expect(m.drawn, m.field).toBeTruthy();
      const d = m.drawn!;
      if (m.field === 'steel') expect(d.usual).toBeUndefined();
      else expect(d.usual!.px, m.field).toBe(d.typed.px);
      for (const x of [d.typed, d.usual].filter((y): y is Drawing => !!y)) {
        expect(x.w * x.px, m.field).toBeLessThanOrEqual(NARROW + 0.5);
        for (const k of x.marks) if (k.t === 'rect') {
          expect(k.x, m.field).toBeGreaterThanOrEqual(-1e-6);
          expect(k.x + k.w, m.field).toBeLessThanOrEqual(x.w + 1e-6);
          expect(k.y + k.h, m.field).toBeLessThanOrEqual(x.h + 1e-6);
        }
      }
    }
  });

  it('puts the stair at its riser against 190 mm (second computation: 3.65 m a floor over 18 risers)', () => {
    const riser = Math.round((3.5 + 0.15) / 18 * 1000); // floor to floor = ceiling + slab; two flights of nine risers
    expect(riser).toBe(203);
    const t = texts(at('height').drawn!.typed);
    expect(t.some((s) => s.includes(`${riser} mm`))).toBe(true);
    expect(t.some((s) => s.includes(`${RULES.house.stair.riserMax * 1000} mm`))).toBe(true);
  });

  it('cuts the house with its total height and a dashed line at the lift height', () => {
    const d = at('lift').drawn!;
    expect(d.typed.marks.some((m) => m.t === 'path' && m.c === 'dash')).toBe(true);
    expect(texts(d.typed).some((s) => s.startsWith(`${RULES.house.lift.atM} m: a lift`))).toBe(true);
    // second computation: five floors of 3.65 m = 18.25 m, past 15 m
    expect(texts(d.typed).some((s) => s.includes('18.25'))).toBe(true);
  });

  it('marks the steel typed against the band for its floors', () => {
    const t = texts(at('steel').drawn!.typed);
    expect(t.some((s) => s.startsWith('7 kg entered'))).toBe(true);
    expect(t.some((s) => s.startsWith('5.25 kg'))).toBe(true); // the engine's usual for a house of five floors
  });
});

describe('the plan on a screen (UX-137.3, .4; UX-138.3)', () => {
  // At a glance draws 380 wide and at most 380 tall; the full drawing, a phone's column and a wide screen's.
  const SIZES = [[NARROW + 50, 380], [NARROW, Infinity], [WIDE, 620]] as const;
  // The layout is a search of seconds on a tall house: each home is laid out once.
  const laid = new Map<PlanState, { p: DrawnView['plan']; l: ReturnType<typeof layoutOf>; on: Set<string>; bad: ReturnType<typeof check> }>();
  const lay = (s: PlanState) => {
    if (!laid.has(s)) { const p = viewOf(s).drawn.plan, l = layoutOf(p.home); laid.set(s, { p, l, on: new Set(p.on), bad: check(l, p.home) }); }
    return laid.get(s)!;
  };
  const both = (s: PlanState, f = 0, [w, tall]: readonly [number, number] = SIZES[0]) => {
    const { p, l, on, bad } = lay(s);
    return { paper: planDrawing(l, p.home, on, p.ft, w, f, bad, tall), screen: planDrawing(l, p.home, on, p.ft, w, f, bad, tall, true) };
  };
  const dots = (d: Drawing) => d.marks.flatMap((m) => (m.t === 'circle' && m.c === 'dot' ? [m] : []));
  // Measured off a screenshot at three times the size: "Bath 2" 3.1 and "9 × 5 ft" 3.4 times their type's size.
  const wide = (s: string) => s.replace(/ /g, '').length * 0.55 + (s.split(' ').length - 1) * 0.25;
  /** The points that touch a name's letters, three quarters of their size tall, by the point's own radius. */
  const covered = (d: Drawing) => dots(d).filter((m) => d.marks.some((t) => t.t === 'text' && t.a !== 'start' && Math.abs(m.x - t.x) < (wide(t.text) / 2) * t.s + m.r && m.y - m.r < t.y && m.y + m.r > t.y - 0.75 * t.s));
  it('leaves no electrical point under a name on the sample flat, on a phone or a desktop', () => {
    expect(covered(both(ESTIMATE_EXAMPLE).paper).length, 'the fault itself, before the points move').toBeGreaterThan(0);
    for (const z of SIZES) expect(covered(both(ESTIMATE_EXAMPLE, 0, z).screen), String(z)).toEqual([]);
  });
  /** The least clear space between a point's edge and a room's letters, in CSS pixels, by the type's own letter widths (UX-138.3). */
  const space = (d: Drawing) => dots(d).flatMap((m) => d.marks.flatMap((t) => {
    if (t.t !== 'text' || t.a !== 'middle') return [];
    const half = (textWidth(t.text, t.b ? 'B' : 'R', 100) / 200) * t.s;
    return [{ of: t.text, px: (Math.hypot(Math.max(0, Math.abs(m.x - t.x) - half), Math.max(0, t.y - 0.73 * t.s - m.y, m.y - t.y)) - m.r) * d.px }];
  }));
  it('keeps every electrical point clear of the room names and sizes on every floor of the taller houses', () => {
    let before = 0, read = 0;
    for (const [name, s] of Object.entries({ 'two floors': HOUSE_4BHK, 'four floors': HOUSE_G3, 'five floors': HOUSE_G4, flat: ESTIMATE_EXAMPLE }))
      for (let f = 0; f < ((s.kind === 'build' && s.floors) || 1); f++) for (const z of SIZES) {
        const { paper, screen } = both(s, f, z);
        before += space(paper).filter((x) => x.px < 2).length; read += space(screen).length;
        expect(dots(screen).length).toBe(dots(paper).length);
        expect(space(screen).filter((x) => x.px < 2), `${name}, floor ${f}, ${z}`).toEqual([]);
      }
    expect(before, 'the fault itself, before the points move').toBeGreaterThan(0);
    expect(read).toBeGreaterThan(1000);
  });
  it('moves points, never adds or drops one, and keeps each inside the picture', () => {
    for (const [name, s] of Object.entries(CASES).slice(0, 5)) {
      const { paper, screen } = both(s);
      expect(dots(screen).length, name).toBe(dots(paper).length);
      expect(covered(screen).length, name).toBeLessThanOrEqual(covered(paper).length);
      for (const m of dots(screen)) { expect(m.x, name).toBeGreaterThan(0); expect(m.x, name).toBeLessThan(screen.w); expect(m.y, name).toBeGreaterThan(screen.top); expect(m.y, name).toBeLessThan(screen.h); }
    }
  });
  it('starts the picture at the rooms on a screen only; a paper keeps its frame', () => {
    const { paper, screen } = both(ESTIMATE_EXAMPLE);
    expect(paper.top).toBe(0);
    expect(screen.top).toBeGreaterThan(0);
    for (const m of screen.marks) if (m.t === 'text' || m.t === 'circle' || m.t === 'rect') expect(m.y).toBeGreaterThanOrEqual(screen.top);
  });
});
