/**
 * Linked assumptions (UX-39.3, D-UX-435): which of a house's fields follow which, and when a figure a professional
 * typed over an assumption no longer makes sense after another answer changed. Pure figures from the rules in
 * `data/architect.json`; the page shows each misfit on the field it is about, with the values that fit and one tap
 * that puts a fitting value in. Nothing here computes a cost: the estimate is worked out again from the new answers.
 *
 * Rahul's example: one floor to three flags the structure (the steel a sq ft), the stair (through the ceiling height)
 * and the lift. With the assumptions left as they are, they follow the floors by themselves, so nothing is flagged
 * and `followed` says what moved; a flag rises only where the professional's own figure stays behind.
 */
import { FLOORS, houseOf, R, steelFor } from './architect-rules';
import { round2 } from './util';
import type { ArchitectEstimate, ArchitectInput, Assumption } from './architect';

/** A field that follows others. */
export type LinkField = 'lift' | 'steel' | 'height' | 'plot';

/** For each answer, the fields that follow it: a change to the answer may leave a typed figure in them out of line. */
export const LINKS: Record<'floors' | 'heightM' | 'area', LinkField[]> = {
  floors: ['lift', 'steel', 'plot'],
  heightM: ['height', 'lift'],
  area: ['plot'],
};

/** A typed figure that no longer fits the rest of the case: what, why, the values that fit and the one tap that fixes it. */
export interface Misfit {
  field: LinkField;
  /** What it is about, in the page's words. */
  what: string;
  /** Why it no longer fits, in one sentence. */
  why: string;
  /** The values that fit (either end may be open). */
  fits: { low?: number; high?: number; unit: string };
  /** The answers that fix it; `undefined` puts the assumption back. */
  take: Partial<Pick<ArchitectInput, 'lift' | 'steel' | 'heightM' | 'floors'>> & { plot?: undefined };
  /** The fix's button, in a few words. */
  takeText: string;
}

const EPS = 1e-9;

/** The steel a sq ft that fits a house of so many floors: the band the rules give (`house.tall.bands`). */
export function steelBand(floors: number): { low: number; high: number } {
  const band = R.house.tall.bands.find((b) => b.upTo === undefined || floors <= b.upTo) ?? R.house.tall.bands[R.house.tall.bands.length - 1];
  return { low: band.low, high: band.high };
}

/** The highest ceiling whose stair keeps its risers within the Code's limit, to the centimetre below. */
export function maxCeiling(): number {
  const st = R.house.stair;
  return Math.floor((st.riserMax * 2 * (st.treads + 1) - R.house.slab.m) * 100 + EPS) / 100;
}

/** The fewest floors, above `from` and up to the walk's last choice, whose outline fits an own plot; null if none. */
function floorsThatFit(builtSqm: number, from: number, H: number, plot: { l: number; b: number }): number | null {
  const top = FLOORS[FLOORS.length - 1].n;
  for (let n = from + 1; n <= top; n++) if (houseOf(builtSqm, n, H, plot).plot.fits) return n;
  return null;
}

const m2 = (x: number) => String(round2(x));

/** The fields a professional typed that no longer fit the case, in the order the walk asks them. Empty for a case with none. */
export function misfits(input: ArchitectInput, e: ArchitectEstimate): Misfit[] {
  const h = e.house;
  if (!h) return [];
  const out: Misfit[] = [];

  // The ceiling height, through the stair: each floor's rise over the rule's steps.
  const top = maxCeiling(), low = R.height.min;
  if (input.heightM !== undefined) {
    if (input.heightM > top + EPS) {
      const riser = Math.round((h.floorToFloor / (2 * (R.house.stair.treads + 1))) * 1000);
      out.push({ field: 'height', what: 'Ceiling height', why: `At ${m2(input.heightM)} m the stairs' risers come to ${riser} mm, above the Code's ${Math.round(R.house.stair.riserMax * 1000)} mm for a house; up to ${m2(top)} m fits.`, fits: { low, high: top, unit: 'm' }, take: { heightM: top }, takeText: `Take ${m2(top)} m` });
    } else if (input.heightM < low - EPS) {
      out.push({ field: 'height', what: 'Ceiling height', why: `${m2(input.heightM)} m is below the Code's ${m2(low)} m for a room to live in; ${m2(low)} to ${m2(top)} m fits.`, fits: { low, high: top, unit: 'm' }, take: { heightM: low }, takeText: `Take ${m2(low)} m` });
    }
  }

  // The lift: turned off where the house is as tall as the bye-laws ask a lift for.
  if (!h.added && input.lift === false) {
    const tall = h.floors * h.floorToFloor;
    if (tall >= R.house.lift.atM - EPS) out.push({ field: 'lift', what: 'Lift', why: `${h.floors} floors of ${m2(h.floorToFloor)} m stand ${m2(tall)} m tall; the bye-laws ask for a lift from ${R.house.lift.atM} m.`, fits: { low: 1, high: 1, unit: 'lift' }, take: { lift: true }, takeText: 'Put the lift in' });
  }

  // The steel: a typed figure outside the band for this many floors.
  if (input.steel !== undefined && !h.added) {
    const band = steelBand(h.floors);
    if (input.steel < band.low - EPS || input.steel > band.high + EPS) {
      const ruled = steelFor(h.floors), fix = ruled >= band.low - EPS && ruled <= band.high + EPS ? ruled : input.steel < band.low ? band.low : band.high;
      out.push({ field: 'steel', what: 'Steel', why: `${input.steel} kg a sq ft is ${input.steel < band.low ? 'below' : 'above'} the ${band.low}–${band.high} kg that fits ${h.floors === 1 ? 'one floor' : `${h.floors} floors`}.`, fits: { low: band.low, high: band.high, unit: 'kg a sq ft' }, take: { steel: fix }, takeText: `Take ${fix} kg` });
    }
  }

  // The plot: an own plot the house's outline no longer fits in.
  if (h.plot.own && !h.plot.fits) {
    const n = floorsThatFit(h.builtSqm, h.floors, e.heightM, { l: h.plot.l, b: h.plot.b });
    out.push({
      field: 'plot', what: 'The plot',
      why: `Each floor is ${m2(h.l)} × ${m2(h.b)} m, more than the plot's ${m2(h.plot.l)} × ${m2(h.plot.b)} m${n ? `; on ${n} floors it fits` : ''}.`,
      fits: { low: Math.max(h.l, h.b), unit: 'm' },
      take: n ? { floors: n } : { plot: undefined },
      takeText: n ? `Make it ${n} floors` : 'Take the usual plot',
    });
  }
  return out;
}

/** The assumptions that moved with a change, by name: what each said before and after (absent when it came or went). */
export function followed(before: Assumption[], after: Assumption[]): { what: string; from?: string; to?: string }[] {
  const was = new Map(before.map((a) => [a.what, a.brief])), now = new Map(after.map((a) => [a.what, a.brief]));
  const out: { what: string; from?: string; to?: string }[] = [];
  for (const [what, to] of now) if (was.get(what) !== to) out.push({ what, from: was.get(what), to });
  for (const [what, from] of was) if (!now.has(what)) out.push({ what, from });
  return out;
}
