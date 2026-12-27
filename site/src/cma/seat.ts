/**
 * An arrangement on the CMA's cockpit (DESK-CMA): where each slider stands over the figures as typed. A stance, a pinned
 * version and a slider all become one, so the ratios, the cushion and "Use these changes" read one thing. Nothing here
 * works out a figure: the engine writes an arrangement into the two years ahead (engine/cma-seat.ts), and this only turns
 * its figures into the answers' own text and back.
 */
import { seatRead, withSeat, type CmaSeat, type SeatId } from '../../../engine/cma-seat';
import { inputOf, type CmaState } from './model';
import { writeCma, type CmaChange } from './levers';

/** A pinned arrangement: where every slider stands, as a figure of its own, so it reads the same after the plan moves. */
export interface CmaVersion { id: string; name: string; seat: CmaSeat }
export const PLANNED: CmaSeat = {};

/** The arrangement less every slider left where the plan already is. */
export function trim(s: CmaState, seat: CmaSeat): CmaSeat {
  const at = seatRead(inputOf(s)) as CmaSeat, out: CmaSeat = {};
  for (const [k, v] of Object.entries(seat) as [keyof CmaSeat, number | boolean | undefined][]) {
    if (v === undefined || (k === 'quasi' ? v === s.quasi : Math.abs((v as number) - ((at[k] as number | undefined) ?? 0)) < 1e-9)) continue;
    (out as Record<string, unknown>)[k] = v;
  }
  return out;
}
/** What the reader sets and what follows from it, apart (Rahul, UX-98.3): the figures under the sliders lead, in the order a
 * lender weighs them; every other line of the statements they move is an effect. */
export const LEVER_KEYS = ['proj.bankWc', 'quasi', 'proj.drawings', 'case'] as const;
export const effectsOf = (changes: CmaChange[]) => changes.filter((c) => !(LEVER_KEYS as readonly string[]).includes(c.key));
export const sameSeat = (a: CmaSeat, b: CmaSeat) => (['quasi', ...IDS] as const).every((k) => (a[k] ?? null) === (b[k] ?? null));
export const IDS: SeatId[] = ['limit', 'capital', 'capitalNext', 'stockDays', 'debtorDays', 'creditorDays', 'growth', 'margin', 'drawings', 'months'];

/** The arrangement written into the answers, and each figure it moved, for the undo. */
export function applyCmaSeat(s: CmaState, seat: CmaSeat): { s: CmaState; changes: CmaChange[] } {
  return writeCma(s, withSeat(inputOf(s), seat).input, seat.quasi === undefined ? {} : { quasi: seat.quasi });
}
