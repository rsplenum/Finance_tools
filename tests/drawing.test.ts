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
import { NARROW, WIDE, floorNames, placed, planDrawing, type Drawing, type DrawnView } from '../site/src/estimate/drawing';
import { check, layoutOf, moved } from '../engine/layout';

const CASES: Record<string, PlanState> = {
  'a 3BHK flat with every extra': { ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'pune', area: '850', bhk: '3', level: 3, extras: ['pooja', 'study', 'utility', 'store'] },
  'a 1RK flat': { ...EMPTY_PLAN, kind: 'interiors', home: 'flat', city: 'mumbai', area: '300', bhk: '1RK', level: 1 },
  'a 5BHK house': { ...EMPTY_PLAN, kind: 'renovate', home: 'house', city: 'delhi', area: '3200', bhk: '5', level: 5, extras: ['pooja', 'study', 'utility', 'store'] },
  'a new house of four floors': { ...EMPTY_PLAN, kind: 'build', floors: 4, city: 'bengaluru', area: '4000', bhk: '4', level: 3 },
  'a new house on a sewer and its own plot': { ...EMPTY_PLAN, kind: 'build', floors: 1, city: 'bengaluru', area: '900', bhk: '2', level: 3, sewer: true, plot: { l: '60', b: '40' } },
  'a new house larger than its plot': { ...EMPTY_PLAN, kind: 'build', floors: 1, city: 'pune', area: '1500', bhk: '3', level: 3, plot: { l: '15', b: '12' } },
  'two floors added': { ...EMPTY_PLAN, kind: 'extend', floors: 2, city: 'lucknow', area: '1800', bhk: '3', level: 3 },
  'a flat in metres, in a city with no figure': { ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'Shillong', area: '90', unit: 'sqm', bhk: '2', level: 2 },
  ...Object.fromEntries(PARTS.map((p) => [`the ${p.label.toLowerCase()} alone`, { ...EMPTY_PLAN, kind: 'renovate', part: p.id, home: 'flat', city: 'pune', area: '1200', bhk: '3', level: 3 } as PlanState])),
};

function viewOf(s: PlanState) {
  const p = planPreview(s);
  if (!p.view) throw new Error(`no estimate: ${JSON.stringify(p)}`);
  return p.view;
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
        const fs = floorsOf(d), stair = s.kind === 'build' || s.kind === 'extend' ? 1 : 0;
        for (const k of ['narrow', 'wide'] as const) {
          const all = fs.flatMap((x) => roomsOf(x[k]));
          expect(all.length).toBe(e.rooms.length + stair * fs.length);
          expect(new Set(all.map((r) => r.id)).size).toBe(e.rooms.length + stair);
          for (const x of fs) {
            const rs = roomsOf(x[k]);
            for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
              const a = rs[i], b = rs[j];
              const over = a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;
              expect(over, `${a.id} and ${b.id} overlap`).toBe(false);
            }
          }
          // Each room's sides, either way round, at the engine's own figures.
          const sides = all.filter((r) => r.id !== 'stair').map((r) => [r.w, r.h].sort((p, q) => p - q).map((x) => +x.toFixed(4)).join('×')).sort();
          const want = e.rooms.map((r) => [r.l, r.b].sort((p, q) => p - q).map((x) => +x.toFixed(4)).join('×')).sort();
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
