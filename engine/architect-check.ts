/**
 * Independent second computation of the architect's estimate (CLAUDE.md), written apart from architect.ts on purpose:
 * the rooms from one scale factor on their sizes along their ranges (the top's part plus the bottom's, by the size word),
 * each room's share of the carpet area in closed form, each room's breadth before its length, walls as four sides,
 * a foot as 0.3048 m (dividing, where architect.ts multiplies), the library priced by walking it afresh (the middle of
 * a range as its low end plus half its width, the city's factor from the sums of the ranges), and the total added up
 * room by room before the sections. A new house's outline is drawn breadth first, its outer walls as the outline less the
 * rectangle inside them, cubic feet turned to cubic metres by multiplying by a foot cubed, and its sides added one by one.
 * A room's own size is put in after the plan, its breadth the shorter side; a room's own level is looked up before the
 * section's slider. The split into fixed works, movable items and appliances is added up row by row. A new house's plot
 * is drawn side by side, its stairs part by part (the landings as the well less the flights and their gap), its tanks
 * filled a step at a time, and its stages taken from the sections and the rows as this computation adds them up. The
 * extension's floors (E5b) are drawn the same way, the foundation's part of the structure's materials taken away by the
 * shares, the old roof inside the parapet taken up and its debris counted lot by lot, and the old terrace taken up as the
 * first stage. The user's bathrooms (R2) are put after the programme's other rooms with the range of its last bathroom, each door opening
 * into the bedroom named or the passage. The range by the choices at a level (L1) walks the library afresh for each line:
 * every item of the family (its own, or one a level names) that the family names at the line's level or that is usually at
 * it, of the same kind of unit as the item named, priced on the quantity in its own unit; the cheapest and the dearest
 * after sorting the amounts. A quotation's lines (E4b, `quoteAgain`) are matched by a score over the family's words, banded
 * by walking the library for every item at each level and pricing each at the ends of its ranges, units turned by their
 * sizes in metres and kilograms, and flagged by the shortfall or excess over the band in paise.
 * architect.ts shows no figure unless both agree.
 */
import RULES from './data/architect.json';
import { shedCheck } from './factory-check';
import { blockCheck } from './commercial-check';
import { ENTRIES, FAMILIES, LABOUR_ITEMS, type Entry, type ItemKind, type Unit } from './library';
import type { ArchitectInput, Level, Rules, RoomKind, WorkKind } from './architect';
import type { QuoteContext, QuoteLine, Where } from './quote';

export interface CheckLine { qty: number; rate: number; amount: number }
export interface ArchitectCheck {
  lines: Map<string, CheckLine>; sections: Map<string, number>; total: number; split: Record<ItemKind, number>;
  rooms: Map<string, { sqm: number; len: number; wide: number }>; roomsSqm: number; plannedSqm: number;
  /** A new house's stages by id; empty for other work. */
  stages: Map<string, number>;
  /** Each room's share of the carpet area, the passage's and the inside walls' (id walls), by id; not the balcony's (R1). */
  shares: Map<string, number>;
  /** The range by the choices at each line's level (L1), when asked for. */
  range?: { low: number; high: number; lines: number; of: number };
}

const Q = RULES as unknown as Rules;
const FOOT = 0.3048, SQ_FOOT = FOOT * FOOT;
// To the paisa, half up, an exact half kept from floating point.
const round2 = (x: number) => Math.round(x * 100 + 1e-6) / 100;

interface Space { id: string; kind: RoomKind; master: boolean; of: string | null; sqm: number; len: number; wide: number }
interface Hole { w: number; h: number; sill: number; door: boolean; owner: string; other: string | null; kind: string }

export function architectCheck(input: ArchitectInput, banded = false): ArchitectCheck {
  // A factory shed is worked apart, by its own route (engine/factory-check.ts), priced by this file's rates.
  if (input.kind === 'factory') return shedCheck(input, banded, checkRate);
  // A commercial building too (engine/commercial-check.ts), floor by floor.
  if (input.kind === 'commercial') return blockCheck(input, banded, checkRate);
  const kind = input.kind as WorkKind, level = input.level as number;
  const typed = input.areaUnit === 'sqm' ? (input.area as number) : (input.area as number) * SQ_FOOT;
  const H = input.heightM ?? Q.height.m;

  // A new house: the outline breadth first, the outer walls as the outline less the rectangle inside them, the stair wells.
  const thick = Q.openings.walls.external / 1000;
  let shell: { floors: number; built: number; foot: number; len: number; wide: number; storey: number; well: number; shaft: number; plotLen: number; plotWide: number; onTop: boolean } | null = null;
  let carpet = typed;
  if (kind === 'build' || kind === 'extend') {
    const floors = input.floors as number, foot = typed / floors;
    const wide = Math.sqrt(foot / Q.house.shape.aspect), len = foot / wide;
    const ring = len * wide - (len - thick * 2) * (wide - thick * 2);
    const well = Q.house.stair.l * Q.house.stair.w, m = Q.house.plot;
    // A new house of the rule's floors and up: a lift's well on every floor, depth by width, never on an extension's floors.
    // The professional's own lift, in or out, over the rule (UX-39.2), read here apart from the engine's.
    const shaft = kind === 'build' && (input.lift ?? floors >= Q.house.lift.from) ? Q.house.lift.d * Q.house.lift.w : 0;
    carpet = typed - floors * ring - floors * well - floors * shaft;
    // The plot side by side: the user's two sides sorted, or the outline's breadth and length with the margins added.
    const own = input.plot ? [input.plot.l, input.plot.b].sort((a, b) => a - b) : null;
    const plotWide = own ? own[0] : m.side + wide + m.side, plotLen = own ? own[1] : m.front + len + m.rear;
    shell = { floors, built: typed, foot, len, wide, storey: Q.house.slab.m + H, well, shaft, plotLen, plotWide, onTop: kind === 'extend' };
  }

  // The rooms: each one's size at its word along its range (Medium unless given), one scale factor on those sizes; the
  // breadth first, then the length.
  const prog = Q.programmes[input.bhk as keyof Rules['programmes']];
  const medium = Q.sizes.words.find((w) => w.id === 'medium') as { at: number };
  // The programme's rooms other than the bathrooms, then the bathrooms: the user's list (each the bedroom it opens into, or
  // null) or the programme's, the one marked attached opening into the main bedroom; each of the last bathroom's range.
  const counter: Record<string, number> = {};
  const others = prog.rooms.filter((r) => r.kind !== 'bath').map((r) => {
    counter[r.kind] = (counter[r.kind] ?? 0) + 1;
    return { kind: r.kind, master: !!r.master, of: null as string | null, range: r.range, id: r.kind === 'bedroom' ? `bedroom-${counter[r.kind]}` : r.kind };
  });
  const programmeBaths = prog.rooms.filter((r) => r.kind === 'bath'), mainBedroom = others.find((x) => x.master)?.id ?? null;
  const bathList = input.baths ?? programmeBaths.map((r) => (r.attached ? mainBedroom : null));
  const lastRange = programmeBaths[programmeBaths.length - 1].range;
  // Then the rooms the user added (R2b), in the list's order whatever order they came in, each its own id.
  const rank = (k: string) => Q.extras.findIndex((e) => e.kind === k);
  const added = [...(input.extras ?? [])].sort((a, b) => rank(a) - rank(b)).map((k) => {
    const e = Q.extras[rank(k)];
    return { kind: e.kind as RoomKind, master: false, of: null as string | null, range: e.range, id: e.kind as string };
  });
  const listed = [...others, ...bathList.map((of, i) => ({ kind: 'bath' as RoomKind, master: false, of, range: lastRange, id: `bath-${i + 1}` })), ...added].map((x) => {
    const w = Q.sizes.words.find((y) => y.id === input.roomWords?.[x.id]) ?? medium;
    return { ...x, size: x.range[1] * w.at + x.range[0] * (1 - w.at) };
  });
  const open = 1 - Q.shares.walls.value - Q.shares.passage.value;
  // Each room's floor (D-UX-396). Every way of putting each bedroom other than the main one (with the bathrooms that open
  // into it) and the study on a floor is counted through as a number in base `levels`, the first such room its leading
  // digit; the main bedroom and its bathrooms are on the floor above the entrance floor, the other rooms that are neither a
  // bedroom, a bathroom nor the study on the entrance floor. Then the common bathrooms in turn, from the entrance floor up,
  // one on each floor with a bedroom that has no bathroom of its own, any left over on the entrance floor. A way that leaves
  // a floor empty under one with rooms is passed over; of the rest, the one with the least sum over the floors of the
  // squared log of the floor's open area over its rooms' sizes (in sq ft), a floor left empty counting the rule's weight,
  // is kept, the first on a tie.
  const levels = shell ? shell.floors : 1, onFloor = new Map<string, number>(listed.map((x) => [x.id, 0]));
  if (levels > 1) {
    const openFt = ((carpet / levels) * open) / SQ_FOOT, weight = Q.house.floors.open;
    const bathsOf = (id: string) => listed.filter((x) => x.kind === 'bath' && x.of === id);
    const movers = listed.filter((x) => (x.kind === 'bedroom' && !x.master) || x.kind === 'study');
    const main = listed.find((x) => x.kind === 'bedroom' && x.master);
    let kept: Map<string, number> | null = null, least = Infinity;
    for (let code = 0; code < levels ** movers.length; code++) {
      const at = new Map<string, number>(listed.map((x) => [x.id, 0]));
      if (main) { at.set(main.id, 1); for (const b of bathsOf(main.id)) at.set(b.id, 1); }
      movers.forEach((x, k) => {
        const f = Math.floor(code / levels ** (movers.length - 1 - k)) % levels;
        at.set(x.id, f); for (const b of bathsOf(x.id)) at.set(b.id, f);
      });
      const spare = listed.filter((x) => x.kind === 'bath' && x.of === null);
      for (let f = 0; f < levels; f++) if (spare.length && listed.some((b) => b.kind === 'bedroom' && at.get(b.id) === f && !bathsOf(b.id).length)) at.set((spare.shift() as typeof listed[number]).id, f);
      for (const x of spare) at.set(x.id, 0);
      const sums: number[] = new Array(levels).fill(0);
      for (const x of listed) sums[at.get(x.id) as number] += x.size;
      let gap = false;
      for (let f = 1; f < levels; f++) if (sums[f] > 0 && sums[f - 1] === 0) gap = true;
      if (gap) continue;
      let c = 0;
      for (const t of sums) c += t > 0 ? Math.log(openFt / t) ** 2 : weight;
      if (c < least - 1e-12) { least = c; kept = at; }
    }
    for (const [id, f] of kept as Map<string, number>) onFloor.set(id, f);
  }
  // A floor's rooms take its open share in proportion to their sizes; an upper floor with none is an open terrace.
  const floorCarpet = carpet / levels, floorSizes = Array.from({ length: levels }, (_, f) => listed.filter((x) => onFloor.get(x.id) === f).reduce((t, x) => t + x.size, 0));
  const spaces: Space[] = [];
  const make = (id: string, k: RoomKind, sqm: number, master = false, of: string | null = null, f = 0) => {
    const wide = Math.sqrt(sqm / Q.aspect[k]);
    onFloor.set(id, f);
    spaces.push({ id, kind: k, master, of, sqm, len: sqm / wide, wide });
  };
  for (const x of listed) { const f = onFloor.get(x.id) as number; make(x.id, x.kind, x.size * ((floorCarpet * open) / floorSizes[f]), x.master, x.of, f); }
  const hallOf = (f: number) => (f ? `passage-${f}` : 'passage');
  for (let f = 0; f < levels; f++) {
    make(hallOf(f), 'passage', Q.shares.passage.value * floorCarpet, false, null, f);
    if (floorSizes[f] === 0) make(`terrace-${f}`, 'balcony', open * floorCarpet, false, null, f);
  }
  if (prog.balcony > 0 && input.balcony !== false) make('balcony', 'balcony', prog.balcony * SQ_FOOT);
  // Each room's share of the carpet area in closed form: a planned room its part of its floor's open share by its size,
  // over the floors; each floor's passage its rule over the floors, and an open terrace the open share over the floors; a
  // room of the user's own size, that size over the carpet area. The balcony or sit-out is outside the carpet area.
  const shares = new Map<string, number>(listed.map((x) => [x.id, (open * x.size) / floorSizes[onFloor.get(x.id) as number] / levels]));
  for (let f = 0; f < levels; f++) {
    shares.set(hallOf(f), Q.shares.passage.value / levels);
    if (floorSizes[f] === 0) shares.set(`terrace-${f}`, open / levels);
  }
  // A room's own size after the plan: the shorter side its breadth.
  for (const s of spaces) {
    const own = input.rooms?.[s.id];
    if (own) {
      s.wide = Math.min(own.b, own.l); s.len = Math.max(own.b, own.l); s.sqm = s.wide * s.len;
      if (shares.has(s.id)) shares.set(s.id, s.sqm / carpet);
    }
  }
  shares.set('walls', Q.shares.walls.value);
  const exists = (id: string) => spaces.some((s) => s.id === id);

  // Openings, listed by the room whose wall they are in.
  const holes: Hole[] = [];
  const size = (t: keyof Rules['openings']) => Q.openings[t] as { w: number; h: number; sill?: number };
  const put = (t: Exclude<keyof Rules['openings'], 'windowShare' | 'walls'>, owner: string, other: string | null) => {
    const s = size(t);
    holes.push({ w: s.w / 1000, h: s.h / 1000, sill: (s.sill ?? 0) / 1000, door: t !== 'window' && t !== 'kitchenWindow' && t !== 'ventilator', owner, other, kind: t });
  };
  const winArea = (size('window').w * size('window').h) / 1e6;
  // A new house's balcony is the sit-out at its front door, which opens onto it; elsewhere a balcony opens off the living room.
  const front = kind === 'build' && exists('balcony'), hall = (id: string) => hallOf(onFloor.get(id) ?? 0);
  for (const s of spaces) {
    const nWin = Math.max(1, Math.ceil((s.sqm / winArea) * Q.openings.windowShare.value - 1e-9));
    if (s.id === 'passage') put('main', s.id, front ? 'balcony' : null);
    if (s.id.startsWith('terrace-')) put('balcony', hall(s.id), s.id);
    if (s.kind === 'bedroom') { put('bedroom', s.id, hall(s.id)); for (let i = 0; i < nWin; i++) put('window', s.id, null); }
    if (s.kind === 'living') { for (let i = 0; i < nWin; i++) put('window', s.id, null); if (exists('balcony') && !front) put('balcony', s.id, 'balcony'); }
    if (s.kind === 'kitchen') { put('kitchen', s.id, exists('living') ? 'living' : 'passage'); put('kitchenWindow', s.id, null); }
    if (s.kind === 'bath') { put('bath', s.id, s.of ?? hall(s.id)); put('ventilator', s.id, null); }
    // The added rooms (R2b): a study's door to the passage and its windows; a pooja room's door to the living room (the
    // passage in a 1 RK); a utility's opening to the kitchen and a ventilator; a store's door to the passage.
    if (s.kind === 'study') { put('study', s.id, hall(s.id)); for (let i = 0; i < nWin; i++) put('window', s.id, null); }
    if (s.kind === 'pooja') put('pooja', s.id, exists('living') ? 'living' : 'passage');
    if (s.kind === 'utility') { put('utility', s.id, exists('kitchen') ? 'kitchen' : 'passage'); put('ventilator', s.id, null); }
    if (s.kind === 'store') put('store', s.id, hall(s.id));
  }

  // One part on its own (D-UX-276): looked up afresh, its kinds of room as a set, the whole home's families it keeps, and
  // a section shown only when some slot of those rooms or families that a renovation takes is in it.
  const job = kind === 'renovate' && typeof input.part === 'string' ? Q.parts[input.part] : undefined;
  const roomKinds = job && job.rooms ? new Set<string>(job.rooms) : null;
  const inJob = (s: Space) => roomKinds === null || roomKinds.has(s.kind);
  const keeps = (family: string) => !job || job.whole.indexOf(family) >= 0;
  const reaches = (sec: string) => {
    if (!job) return true;
    if (job.shown && job.shown.indexOf(sec) < 0) return false;
    for (const [k, slots] of Object.entries(Q.templates)) {
      if (k === 'flat' ? false : roomKinds !== null && !roomKinds.has(k)) continue;
      for (const t of slots) if (t.section === sec && (k !== 'flat' || keeps(t.family)) && (t.kinds === undefined || t.kinds.indexOf('renovate') >= 0)) return true;
    }
    return false;
  };
  // A section with floors (the lift) is a new house's of so many floors and up.
  const shown = (sec: string) => { const it = Q.sections.find((x) => x.id === sec), only = it?.kinds, from = it?.floors; return (only === undefined || only.includes(kind)) && (from === undefined || (shell !== null && (kind === 'build' && input.lift !== undefined ? input.lift : shell.floors >= from))) && reaches(sec); };
  // A section with no switch of its own takes the one it follows (the light fittings were Electrical’s until 08-12-2026).
  const switched = (sec: string) => { const by = Q.sections.find((x) => x.id === sec)?.follows; return input.sections?.[sec] ?? (by ? input.sections?.[by] : undefined); };
  const sectionOn = (sec: string) => shown(sec) && (switched(sec) ?? (job ? job.on : Q.kinds[kind].on).includes(sec));
  const sliding = (sec: string) => !!Q.sections.find((x) => x.id === sec)?.slider;
  const levelAt = (sec: string, s: Space | null = null) => {
    if (!sliding(sec)) return level;
    const own = s ? input.roomLevels?.[s.id] : undefined;
    return own ?? input.sliders?.[sec] ?? level;
  };
  const sides = (s: Space) => [s.len, s.wide, s.len, s.wide];
  const wallRun = (s: Space) => sides(s).reduce((a, b) => a + b, 0);
  const tile = (s: Space) => {
    if (!sectionOn('bathrooms')) return Math.min(H, Q.tileHeights.existing / 1000);
    const v = Q.tileHeights.mm[levelAt('bathrooms', s) - 1];
    return v === 'ceiling' ? H : Math.min(H, v / 1000);
  };
  const run = (s: Space) => s.wide + s.len - Q.kitchen.depth;
  const feature = (s: Space) => {
    if (!sectionOn('walls')) return 0;
    const lv = levelAt('walls', s);
    return s.kind === 'living' && lv >= Q.feature.living ? s.len * H : s.kind === 'bedroom' && s.master && lv >= Q.feature.master ? s.wide * H : 0;
  };
  // A pooja room's stone: its length (the longer wall) by the height, while the walls are done.
  const stone = (s: Space) => (s.kind === 'pooja' && sectionOn('walls') ? s.len * H : 0);
  const familyAt = (fam: string, lv: number) => { const f = FAMILIES.get(fam); return f ? (f.fixed ?? f.levels?.[lv - 1] ?? null) : null; };
  const cover = (s: Space, lv: number) => {
    const spec = Q.falseCeiling.byLevel[lv - 1];
    return spec.rooms.includes(s.kind) || (s.master && spec.rooms.includes('master')) ? spec.cover : 'none';
  };
  const wardrobeW = (s: Space) => Math.min((s.master ? Q.wardrobes.mainWidth : Q.wardrobes.otherWidth) / 1000, Math.max(0, s.len - Q.wardrobes.clearance / 1000));
  const small = Q.is1200.noDeduction, big = Q.is1200.oneFace;

  // A quantity in its base unit: square metres, metres or a count.
  const qty = (rule: string, s: Space | null, lv: number): number => {
    if (!s) {
      if (shell) {
        const hs = Q.house, st = hs.stair, builtFeet = (shell.built + shell.well + shell.shaft) / SQ_FOOT;
        const li = shell.len - thick * 2, bi = shell.wide - thick * 2, insideRun = [li, bi, li, bi].reduce((a, b) => a + b, 0);
        const wellRun = [st.w, st.l, st.w, st.l].reduce((a, b) => a + b, 0);
        const outsideRun = [shell.len, shell.wide, shell.len, shell.wide].reduce((a, b) => a + b, 0);
        const plotRun = [shell.plotLen, shell.plotWide, shell.plotLen, shell.plotWide].reduce((a, b) => a + b, 0) - hs.outside.gate.w;
        const water = hs.water, people = water.persons.by[input.bhk as keyof typeof water.persons.by], perDay = water.persons.lpcd * people;
        if (rule === 'built-up') return shell.built + shell.well + shell.shaft;
        if (rule === 'plinth') return shell.foot;
        if (rule.startsWith('struct:')) {
          const k = rule.replace('struct:', '') as keyof Rules['house']['thumb'];
          // An extension's floors on the house's columns: the foundation's part of the structure taken away, the check's way.
          const sh = hs.stages.shares, half = (b: [number, number]) => b[0] + (b[1] - b[0]) / 2;
          // Steel for a new house of the tall rule's floors and up is that rule's, the check's way: looked up here, apart from the engine's.
          // A steel typed over the rule (UX-39.2) is the professional's, for every floor alike.
          const each = k === 'steel' && input.steel !== undefined ? input.steel : k === 'steel' && !shell.onTop && shell.floors >= hs.tall.from ? hs.tall.steel : (hs.thumb[k] as number);
          const away = shell.onTop ? (builtFeet * each * half(sh.foundation)) / (half(sh.foundation) + half(sh.frame) + half(sh.walls)) : 0;
          const n = each * builtFeet - away;
          return k === 'sand' || k === 'aggregate' ? n * FOOT * FOOT * FOOT : n;
        }
        if (rule === 'old-terrace') return bi * li;
        if (rule === 'debris' && shell.onTop) { let lots = 0; while (lots * Q.debris.sqftPerLot < (bi * li) / SQ_FOOT - 1e-9) lots++; return lots; }
        if (rule === 'terrace') return li * bi + insideRun * hs.terraceUpturn.m;
        if (rule === 'exterior-walls') return outsideRun * shell.storey * shell.floors + outsideRun * hs.parapet.m + insideRun * hs.parapet.m + (shell.shaft > 0 ? wellRun + hs.lift.d + hs.lift.d : wellRun) * hs.cabin.h;
        if (rule === 'stair-railing') return shell.floors * (Math.hypot(st.going, shell.storey / 2) * 2 + st.gap);
        if (rule === 'stair-finish') {
          // Tread by tread and riser by riser; the landings as the well less the two flights and the gap between them.
          const tread = st.going / st.treads, riser = shell.storey / (2 * (st.treads + 1));
          const steps = 2 * st.treads * tread * st.flight + 2 * (st.treads + 1) * riser * st.flight;
          const landings = st.w * st.l - 2 * st.flight * st.going - st.gap * st.going;
          return (steps + landings) * shell.floors;
        }
        if (rule === 'stair-walls') return wellRun * shell.storey * shell.floors + wellRun * hs.cabin.h;
        if (rule === 'terrace-door') return 1;
        if (rule === 'compound-wall') return Math.max(0, plotRun);
        if (rule === 'compound-paint') return Math.max(0, plotRun) * hs.outside.wall + Math.max(0, plotRun) * hs.outside.wall;
        if (rule === 'gate') return hs.outside.gate.h * hs.outside.gate.w;
        if (rule === 'paving') return Math.max(0, shell.plotLen * shell.plotWide - shell.foot);
        if (rule === 'sump') { let v = 0; while (v < perDay * water.sump.days - 1e-9) v += water.sump.step; return v; }
        if (rule === 'tank') { const fit = water.tank.sizes.filter((x) => x >= perDay * water.tank.days - 1e-9); return fit.length ? Math.min(...fit) : Math.max(...water.tank.sizes); }
        if (rule === 'septic') return input.sewer ? 0 : water.septic.litres[input.bhk as keyof typeof water.septic.litres];
        if (rule === 'sewer') return input.sewer ? 1 : 0;
        if (rule === 'rwh') return 1;
      }
      if (rule === 'one') return 1;
      if (rule === 'carpet') return roomKinds === null ? carpet : spaces.reduce((a, x) => a + (inJob(x) ? x.sqm : 0), 0);
      if (rule === 'protect') return spaces.reduce((a, x) => a + (!inJob(x) || x.kind === 'bath' || x.kind === 'balcony' ? 0 : x.sqm), 0);
      if (rule === 'making-good') return spaces.reduce((a, x) => a + (!inJob(x) || x.kind === 'balcony' ? 0 : wallRun(x) * H), 0) * Q.makingGood.share;
      if (rule === 'debris') {
        const nb = sectionOn('bathrooms') && kind === 'renovate' ? spaces.filter((x) => x.kind === 'bath' && inJob(x)).length : 0;
        const takenUp = sectionOn('flooring') && kind === 'renovate' ? spaces.reduce((a, x) => a + (x.kind === 'bath' || !inJob(x) ? 0 : x.sqm), 0) / SQ_FOOT : 0;
        return nb + Math.ceil(takenUp / Q.debris.sqftPerLot - 1e-9);
      }
      throw new Error(rule);
    }
    const own = holes.filter((o) => o.owner === s.id);
    switch (rule) {
      case 'floor': return s.sqm;
      case 'floor-skirting': {
        const doorWidths = holes.filter((o) => o.door && (o.owner === s.id || o.other === s.id)).reduce((a, o) => a + o.w, 0);
        return s.sqm + Math.max(0, wallRun(s) - doorWidths) * Q.skirting.m;
      }
      case 'paint': {
        if (s.kind === 'balcony') return 0;
        const roof = s.kind === 'bath' && sectionOn('bathrooms') && familyAt('bath-ceiling', levelAt('bathrooms', s)) ? 0 : s.sqm;
        if (s.kind === 'bath') {
          const th = tile(s);
          const cut = own.filter((o) => o.w * o.h > small).reduce((a, o) => a + o.w * Math.max(0, o.sill + o.h - Math.max(o.sill, th)), 0);
          return Math.max(0, sides(s).reduce((a, x) => a + x * Math.max(0, H - th), 0) - cut) + roof;
        }
        let net = sides(s).reduce((a, x) => a + x * H, 0);
        for (const o of holes) {
          const a = o.w * o.h, thick = (o.other === null || o.other === 'balcony' || o.other.startsWith('terrace-') ? Q.openings.walls.external : Q.openings.walls.internal) / 1000;
          if (o.owner === s.id) { if (a > small) net -= a; if (a > big) net += thick * (o.h + o.h + o.w + (o.door ? 0 : o.w)); }
          if (o.other === s.id && a > big) net -= a;
        }
        if (s.kind === 'kitchen') net -= run(s) * Q.kitchen.dado;
        return Math.max(0, net - feature(s) - stone(s)) + roof;
      }
      case 'feature': return feature(s);
      case 'cladding': return stone(s);
      case 'false-ceiling': {
        const c = cover(s, lv);
        if (c === 'none') return 0;
        if (c === 'full') return s.sqm;
        const inner = Math.max(0, s.len - Q.falseCeiling.border * 2) * Math.max(0, s.wide - Q.falseCeiling.border * 2);
        return s.sqm - inner;
      }
      case 'cove': return cover(s, lv) === 'none' ? 0 : sides(s).reduce((a, x) => a + Math.max(0, x - Q.falseCeiling.coveInset * 2), 0);
      case 'bath-tiles': {
        const th = tile(s);
        const cut = own.filter((o) => o.w * o.h > small).reduce((a, o) => a + o.w * Math.max(0, Math.min(o.sill + o.h, th) - o.sill), 0);
        return Math.max(0, sides(s).reduce((a, x) => a + x * th, 0) - cut);
      }
      case 'dado': return run(s) * Q.kitchen.dado;
      case 'wp-bath': return s.sqm + wallRun(s) * Q.waterproofing.upturn + Q.waterproofing.showerWidth * (Q.waterproofing.showerHeight - Q.waterproofing.upturn);
      case 'wp-balcony': return s.sqm + wallRun(s) * Q.waterproofing.balconyUpturn;
      case 'counter-run': return run(s);
      case 'counter-top': return run(s) * Q.kitchen.depth;
      case 'wardrobe': return wardrobeW(s) * (lv >= Q.wardrobes.fullHeightFrom ? H : Q.wardrobes.height / 1000);
      case 'loft': return lv >= Q.wardrobes.fullHeightFrom ? 0 : wardrobeW(s) * (Q.wardrobes.loft / 1000);
      case 'windows': return own.filter((o) => o.kind === 'window' || o.kind === 'kitchenWindow').reduce((a, o) => a + o.w * o.h, 0);
      case 'window-count': return own.filter((o) => o.kind === 'window').length;
      case 'shower-screen': return Q.showerScreen.w * Q.showerScreen.h;
      case 'door': return own.filter((o) => o.kind === s.kind).length;
      case 'main-door': return own.filter((o) => o.kind === 'main').length;
      case 'one': return 1;
      case 'ac': return s.kind === 'living' ? (lv >= Q.ac.from ? 1 : 0) : s.kind !== 'bedroom' ? 0 : lv >= (s.master ? Q.ac.from : Q.ac.allBedroomsFrom) ? 1 : 0;
      case 'points': {
        const p = Q.points[s.kind] as Record<string, number>;
        let n = 0;
        for (const k of Object.keys(p)) if (k !== 'masterExtra') n += p[k];
        return n + (s.master ? p.masterExtra ?? 0 : 0);
      }
      case 'light-points': return (Q.points[s.kind] as Record<string, number>).lights ?? 0;
      case 'fan-points': return (Q.points[s.kind] as Record<string, number>).fans ?? 0;
      case 'exhaust-points': return (Q.points[s.kind] as Record<string, number>).exhaust ?? 0;
      case 'supply-points': case 'drain-points': {
        // The washing machine's points go with it to the utility, if there is one (R2b).
        const which = rule === 'supply-points' ? 'supply' : 'drain';
        const pts = (Q.plumbing as Record<string, { supply: number; drain: number }>)[s.kind]?.[which] ?? 0;
        const moved = s.kind === 'kitchen' && spaces.some((x) => x.kind === 'utility') ? Q.plumbing.washer[which] : 0;
        return pts - moved;
      }
      default: {
        const u = Q.wardrobes.units[rule.replace('unit:', '')];
        // The shoe rack stands by the main door only.
        return u && s.kind === u.room && lv >= u.from && (u.room !== 'passage' || own.some((o) => o.kind === 'main')) ? (u.w * u.h) / 1e6 : 0;
      }
    }
  };

  const priced = (id: string) => checkRate(id, input.city);

  const lines = new Map<string, CheckLine>(), bySpace = new Map<string, { section: string; amount: number; kind: ItemKind; takeUp: boolean }[]>();
  // An area or a length in a unit of its kind: square feet and feet by dividing; litres, counts and materials as they are.
  const unitKind = (u: Unit) => (u === 'sqft' || u === 'sqm' ? 'area' : u === 'rft' || u === 'm' ? 'length' : u);
  const inUnitOf = (base: number, u: Unit) => (u === 'sqft' ? base / SQ_FOOT : u === 'rft' ? base / FOOT : base);
  let low = 0, high = 0, offering = 0;
  // The items at a level for a family and a kind of unit, found once a run; and each rate once a run.
  const found = new Map<string, string[]>(), rates = new Map<string, number | null>();
  const rateFor = (x: string) => { if (!rates.has(x)) rates.set(x, priced(x)); return rates.get(x) as number | null; };
  const visit = (slot: Rules['templates']['flat'][number], s: Space | null) => {
    if (!sectionOn(slot.section)) return;
    if (slot.kinds && !slot.kinds.includes(kind)) return;
    if (slot.needs && !sectionOn(slot.needs)) return;
    const lv = Math.min(levelAt(slot.section, s), slot.maxLevel ?? 5);
    const key = [s ? s.id : 'flat', slot.family, slot.qty].join(':');
    const chosen = input.items?.[key];
    const id = chosen && ENTRIES.has(chosen) ? chosen : familyAt(slot.family, lv);
    if (!id) return;
    const base = qty(slot.qty, s, lv);
    if (!(base > 0)) return;
    const e = ENTRIES.get(id) as Entry;
    const rate = priced(id);
    if (rate === null) return;
    const q = round2(inUnitOf(base, e.unit));
    const amount = round2(q * rate);
    lines.set(key, { qty: q, rate, amount });
    if (banded) {
      // The choices at the level: an item of the user's own stands alone; else the family's items named here or usually here.
      const amounts: number[] = [];
      if (chosen && ENTRIES.has(chosen)) amounts.push(amount);
      else {
        const at = `${slot.family}:${lv}:${unitKind(e.unit)}`;
        if (!found.has(at)) {
          const f = FAMILIES.get(slot.family), names = new Set([f?.fixed, ...(f?.levels ?? [])]);
          found.set(at, [...ENTRIES.values()].filter((x) => (x.family === slot.family || names.has(x.id)) && (x.id === id || x.level === lv) && unitKind(x.unit) === unitKind(e.unit)).map((x) => x.id));
        }
        for (const x of found.get(at) as string[]) {
          const r = rateFor(x);
          if (r !== null) amounts.push(round2(round2(inUnitOf(base, (ENTRIES.get(x) as Entry).unit)) * r));
        }
      }
      amounts.sort((a, b) => a - b);
      low += amounts[0]; high += amounts[amounts.length - 1]; if (amounts.length > 1) offering++;
    }
    const where = s ? s.id : 'flat';
    bySpace.set(where, [...(bySpace.get(where) ?? []), { section: slot.section, amount, kind: FAMILIES.get(slot.family)?.kind ?? 'fixed', takeUp: slot.qty === 'old-terrace' || slot.qty === 'debris' }]);
  };
  for (const s of spaces) if (inJob(s)) for (const slot of Q.templates[s.kind]) visit(slot, s);
  for (const slot of Q.templates.flat) if (keeps(slot.family)) visit(slot, null);

  // Room by room first, then the sections and the split from the same rows, then the total from the rooms.
  const sections = new Map<string, number>(), split: Record<ItemKind, number> = { fixed: 0, movable: 0, appliance: 0 };
  let total = 0;
  for (const rows of bySpace.values()) {
    let roomTotal = 0;
    for (const row of rows) { roomTotal += row.amount; sections.set(row.section, (sections.get(row.section) ?? 0) + row.amount); split[row.kind] += row.amount; }
    total += roomTotal;
  }
  const rooms = new Map(spaces.map((s) => [s.id, { sqm: s.sqm, len: s.len, wide: s.wide }]));
  let roomsSqm = 0;
  for (const s of spaces) if (s.kind !== 'balcony' || s.id.startsWith('terrace-')) roomsSqm += s.wide * s.len;

  // A new house's stages: the structure by the published shares (each the low end plus half the width of its range, over
  // their sum), each floor's slab alike; the finishing as its own rows added up; the outside works and water; movable items.
  const stages = new Map<string, number>();
  if (shell) {
    const sh = Q.house.stages.shares, half = (b: [number, number]) => b[0] + (b[1] - b[0]) / 2;
    const whole = half(sh.foundation) + half(sh.frame) + half(sh.walls), structure = sections.get('structure') ?? 0;
    let finishing = 0, outside = 0, takenUp = 0;
    for (const rows of bySpace.values()) for (const row of rows) {
      if (row.section === 'outside' || row.section === 'water') outside += row.amount;
      else if (row.section === 'structure') { if (shell.onTop && row.takeUp) takenUp += row.amount; }
      else if (row.kind !== 'movable') finishing += row.amount;
    }
    const put = (id: string, x: number) => { if (Math.abs(x) >= 0.005) stages.set(id, x); };
    if (shell.onTop) {
      // An extension: the old terrace taken up first; no foundation, so the rest of the structure by the other two shares.
      const rest = structure - takenUp, two = half(sh.frame) + half(sh.walls);
      put('terrace', takenUp);
      for (let i = 1; i <= shell.floors; i++) put(`slab-${i}`, (rest * half(sh.frame)) / two / shell.floors);
      put('walls', (rest * half(sh.walls)) / two);
    } else {
      put('foundation', (structure * half(sh.foundation)) / whole);
      for (let i = 1; i <= shell.floors; i++) put(`slab-${i}`, (structure * half(sh.frame)) / whole / shell.floors);
      put('walls', (structure * half(sh.walls)) / whole);
    }
    put('finishing', finishing);
    put(shell.onTop ? 'water' : 'outside', outside);
    put('movable', split.movable);
  }
  return {
    lines, sections, total, split, rooms, roomsSqm, plannedSqm: carpet - carpet * Q.shares.walls.value, stages, shares,
    ...(banded ? { range: { low, high, lines: offering, of: lines.size } } : {}),
  };
}

/** The city's factor the check's way: the sum of its range against the average of every listed city's sum; 1 for a place not listed. */
function cityOf(id: string | undefined): number {
  const cityList = Q.cities.list, cityAt = cityList.find((c) => c.id === id);
  return cityAt ? ((cityAt.cost[0] + cityAt.cost[1]) * cityList.length) / cityList.reduce((s, c) => s + c.cost[0] + c.cost[1], 0) : 1;
}

/**
 * An item's rate for a city, priced afresh by walking the library (the middle of a range as its low end plus half its
 * width, labour before the material, GST added as a share of the material alone, never of its fixing labour): the second computation of every rate the
 * estimate and the item drawer show, and with `end` of each end of a quotation check's band. Null when the item, or a part of it, has no rate yet.
 */
export function checkRate(id: string, cityId: string | undefined, end?: 0 | 1): number | null {
  const city = cityOf(cityId);
  // A level's band (E4b) takes each range at its low (0) or high (1) end, labour's too, instead of its middle.
  const middle = (b: [number, number]) => (end === 0 ? b[0] : end === 1 ? b[1] : b[0] + (b[1] - b[0]) / 2);
  const unitsIn = (qtyIn: number, from: Unit, to: Unit) => (from === to ? qtyIn : from === 'sqm' && to === 'sqft' ? qtyIn / SQ_FOOT : from === 'sqft' && to === 'sqm' ? qtyIn * SQ_FOOT : NaN);
  // [the material, the labour that fixes it], kept apart so that GST falls on the material only.
  const rateOf = (id: string): [number, number] | null => {
    const e = ENTRIES.get(id) as Entry;
    let labour = 0;
    for (const f of e.fix ?? []) labour += f.n * middle((LABOUR_ITEMS.get(f.id) as { rate: [number, number] }).rate);
    labour *= city;
    let own: number;
    if (e.basis === 'set') {
      own = 0;
      for (const p of e.parts ?? []) { const r = rateOf(p.id); if (r === null) return null; own += r[0] * p.n; labour += r[1] * p.n; }
    } else {
      // A city's own charge as it is (byCity); any other rate times the city's factor.
      const mine = cityId ? e.byCity?.[cityId] : undefined, band = mine ?? e.rate;
      if (!band) return null;
      if (e.basis === 'installed') own = (e.pack ? middle(band) / unitsIn(e.pack.qty, e.pack.unit, e.unit) : middle(band)) * (mine ? 1 : city);
      else {
        const each = e.pack ? middle(band) / unitsIn(e.pack.qty, e.pack.unit, e.unit) : middle(band);
        own = e.basis === 'supply' ? each + each * (e.wastage ?? 0) : each;
      }
    }
    return [own, labour];
  };
  if (!ENTRIES.has(id)) return null;
  const r = rateOf(id);
  return r === null ? null : round2((ENTRIES.get(id)?.gst === 'extra' ? r[0] + (r[0] * Q.gst.pct) / 100 : r[0]) + r[1]);
}

export interface QuoteAgain { family: string | null; band: [number, number] | null; where: Where; off: number; flagged: boolean }
// Each typed unit's and library unit's kind and size, in metres, cubic metres or kilograms; a count is its own kind.
const SIZE: Record<string, [string, number]> = {
  sqft: ['area', FOOT * FOOT], sqm: ['area', 1], rft: ['length', FOOT], rmt: ['length', 1], m: ['length', 1], cum: ['volume', 1], cft: ['volume', FOOT * FOOT * FOOT],
  kg: ['mass', 1], MT: ['mass', 1000], nos: ['nos', 1], set: ['set', 1], LS: ['lot', 1], lot: ['lot', 1], bag: ['bag', 1], litre: ['litre', 1], TR: ['tr', 1], tr: ['tr', 1],
};
const singular = (w: string) => w.replace(/ies$/, 'y').replace(/(ch|sh|x|ss)es$/, '$1').replace(/([^s])s$/, '$1');
const wordSet = (t: string) => new Set((t.toLowerCase().replace(/\([^)]*\)/g, ' ').match(/[a-z]+/g) ?? [])
  .filter((w) => !['a', 'an', 'and', 'the', 'of', 'by', 'one', 'for', 'on', 'in', 'to', 'with', 'or', 'finish'].includes(w)).map(singular));

/** The quotation check's second computation (E4b): each line's family, its band in its own unit, where it sits and whether it is flagged. */
export function quoteAgain(lines: QuoteLine[], ctx: QuoteContext): QuoteAgain[] {
  const pct = Q.quote.farOut;
  const byWords = (t: string): string | null => {
    const have = wordSet(t), scores: [string, number][] = [];
    for (const f of FAMILIES.values()) {
      const ws = [...wordSet(f.name)], hit = ws.filter((w) => have.has(w)).length;
      if (hit) scores.push([f.id, (hit === ws.length ? 1000 : 0) + hit]);
    }
    scores.sort((a, b) => b[1] - a[1]);
    return scores.length && (scores.length === 1 || scores[0][1] > scores[1][1]) ? scores[0][0] : null;
  };
  return lines.map((q): QuoteAgain => {
    const family = q.from && FAMILIES.has(q.from.family) ? q.from.family : q.pick && FAMILIES.has(q.pick) ? q.pick : byWords(q.words);
    const empty = (where: Where): QuoteAgain => ({ family, band: null, where, off: 0, flagged: false });
    if (family === null) return empty('not-matched');
    if (q.rate === undefined) return empty('left-out');
    const fam = FAMILIES.get(family) as NonNullable<ReturnType<typeof FAMILIES.get>>, size = SIZE[q.unit];
    if (!size) return empty('other-unit');
    const levels: Level[] = q.from && FAMILIES.has(q.from.family) ? q.from.levels : ctx.families[family] ?? [ctx.level];
    const ids = new Set<string>();
    if (!levels.length && q.from) ids.add(q.from.entry);
    for (const lv of levels) {
      const named = fam.fixed ?? fam.levels?.[lv - 1] ?? null;
      for (const e of ENTRIES.values()) {
        const ofFamily = e.family === family || e.id === fam.fixed || (fam.levels ?? []).includes(e.id);
        if (e.id === named || (ofFamily && e.level === lv)) ids.add(e.id);
      }
    }
    const lows: number[] = [], highs: number[] = [];
    let priced = 0;
    for (const id of ids) {
      const lo = checkRate(id, ctx.city, 0), hi = checkRate(id, ctx.city, 1), own = SIZE[(ENTRIES.get(id) as Entry).unit];
      if (lo === null || hi === null) continue;
      priced++;
      if (own[0] !== size[0]) continue;
      lows.push((lo * size[1]) / own[1]); highs.push((hi * size[1]) / own[1]);
    }
    if (!lows.length) return empty(priced ? 'other-unit' : 'no-band');
    lows.sort((a, b) => a - b); highs.sort((a, b) => b - a);
    const band: [number, number] = [round2(lows[0]), round2(highs[0])];
    const paise = Math.round(q.rate * 100), lowP = Math.round(band[0] * 100), highP = Math.round(band[1] * 100);
    if (paise < lowP) return { family, band, where: 'below', off: ((lowP - paise) * 100) / lowP, flagged: lowP * (100 - pct) - paise * 100 > 0 };
    if (paise > highP) return { family, band, where: 'above', off: ((paise - highP) * 100) / highP, flagged: paise * 100 - highP * (100 + pct) > 0 };
    return { family, band, where: 'within', off: 0, flagged: false };
  });
}
