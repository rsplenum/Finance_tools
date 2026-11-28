/**
 * How far Forms I to VI are filled (CMA4, step 4), for the meter under the status: Form I's limit, and for Forms II and
 * III each year's boxes as typed, pencilled, not understood or empty, with the engine's check of a year whose balance
 * sheet is whole but does not balance. Forms IV to VI are the engine's own, worked once I to III are whole. Counts of
 * boxes only, never a figure (CLAUDE.md 12); what is understood, which years are given and what does not balance are
 * the engine's (`headOk`, `yearsGiven`, `gapOf`). Pure, no DOM.
 */
import { HEADS, headOk, yearsGiven, yearNeeds, yearName, type HeadId, type YearId, type YearKind } from '../../../engine/cma';
import { gapOf } from '../../../engine/cma-gap';
import { columnsOf, inputOf, type CmaState } from './model';

export type FormId = 'II' | 'III';
export interface MeterYear {
  id: YearId; fy: string; kind: YearKind;
  /** False for an audited year left wholly empty before the first one given: the engine leaves it out, so it asks nothing. */
  given: boolean;
  typed: number; pencil: number; bad: number; empty: number; total: number;
  /** The engine's words when the year's boxes are all in and something is not right in them (it does not balance). */
  check?: string;
  /** The box to go to: the first not understood, else the first empty, else (for a check) the year's first box. */
  to?: string;
}
export interface MeterForm { id: FormId; title: string; years: MeterYear[]; filled: number; total: number; bad: number; pencil: number; checks: number }
export interface Meter { limit: { done: boolean; bad: boolean; to: string }; forms: MeterForm[] }

const box = (y: YearId, h: HeadId) => `fld-cma-${y}-${h}`;
const TITLE: Record<FormId, string> = { II: 'profit and loss', III: 'balance sheet' };

/** `pencil`: which boxes hold the engine's pencilled estimate (Simple's way in), still the borrower's to change. */
export function meterOf(s: CmaState, pencil?: (y: YearId, h: HeadId) => boolean): Meter {
  const x = inputOf(s), given = new Set(yearsGiven(x)), cols = columnsOf(s.startYear);
  const lim = s.existingLimit.trim(), limOk = x.existingLimit !== undefined && x.existingLimit >= 0;
  const forms = (['II', 'III'] as const).map((form): MeterForm => {
    const heads = HEADS.filter((h) => h.form === form);
    const years = cols.map((c): MeterYear => {
      const f = x.figures[c.id] ?? {}, on = given.has(c.id);
      const y: MeterYear = { id: c.id, fy: c.fy, kind: c.kind, given: on, typed: 0, pencil: 0, bad: 0, empty: 0, total: on ? heads.length : 0 };
      if (!on) return y;
      let firstBad: string | undefined, firstEmpty: string | undefined;
      for (const h of heads) {
        const v = f[h.id];
        if (v === undefined) { y.empty++; firstEmpty ??= box(c.id, h.id); }
        else if (!headOk(h, v)) { y.bad++; firstBad ??= box(c.id, h.id); }
        else if (pencil?.(c.id, h.id)) y.pencil++;
        else y.typed++;
      }
      if (form === 'III' && !y.bad && !y.empty) {
        // The balance sheet's own check once its boxes are in; the engine's words for the rest once the whole year is.
        const whole = HEADS.every((h) => headOk(h, f[h.id]));
        const said = whole ? yearNeeds(yearName(c.fy, c.kind), f, s.quasi)[0] : undefined;
        if (gapOf(f)) y.check = 'does not balance';
        else if (said) y.check = said.slice(said.indexOf(': ') + 2);
      }
      y.to = firstBad ?? firstEmpty ?? (y.check ? box(c.id, heads[0].id) : undefined);
      return y;
    });
    const sum = (k: 'typed' | 'pencil' | 'bad' | 'total') => years.reduce((a, y) => a + y[k], 0);
    return { id: form, title: TITLE[form], years, filled: sum('typed') + sum('pencil'), total: sum('total'), bad: sum('bad'), pencil: sum('pencil'), checks: years.filter((y) => y.check).length };
  });
  return { limit: { done: limOk, bad: !!lim && !limOk, to: 'fld-cma-existing' }, forms };
}

/** Whether anything is still open on the meter: the status's "questions left" and the meter's rows say the same. */
export const meterOpen = (m: Meter) => !m.limit.done || m.forms.some((f) => f.filled < f.total || f.bad || f.checks);
