/**
 * The answer pages' sliders and FOIR table (SEO16, Rahul 18-12-2026, review points 3 and 6): an in-hand salary, a
 * retirement age, a tenure, a rate, a FOIR (the share of the salary a bank lets all EMIs take) and other EMIs give the
 * largest loan and its EMI. Every figure is worked two ways and withheld (undefined) when they disagree:
 *   route one, the closed form: the room (salary × FOIR − other EMIs) as the EMI of an annuity, the principal rounded
 *     down to the thousand as the eligibility engine rounds (`ROUND_TO`);
 *   route two, month by month: the largest thousand whose balance, run at the room a month for the tenure, is cleared.
 * The salary a loan needs at a FOIR: the loan's EMI (to the rupee, as `emi`) plus other EMIs, over the FOIR, up to the
 * rupee; checked by the room it leaves, which covers the EMI, while a rupee less does not. Pure, no DOM.
 */
import DATA from './data/eligibility.json';
import { ROUND_TO } from './eligibility';
import { emi, leastWhole, principalFromEmi } from './util';

/** The FOIR levels the pages show, and the slider's range (`engine/data/eligibility.json` `foirShown`). */
export const FOIR_SHOWN = DATA.foirShown as { what: string; levels: number[]; range: { min: number; max: number }; why: string; source: string; date: string };

export interface SliderIn { monthly: number; retireAge: number; years: number; ratePct: number; foirPct: number; otherEmi: number }
export interface SliderOut {
  /** What the FOIR leaves for the new EMI a month, after other EMIs; nil or less means no new loan. */
  room: number;
  /** The largest loan, to the thousand below, and its EMI (to the rupee above), over `months`. */
  loan: number; emi: number; months: number;
  /** The latest age to start the tenure and still finish it by retirement. */
  startBy: number;
}

/** Route two: whether a payment a month clears a loan over n months at the rate, the balance run month by month. */
const clears = (loan: number, pay: number, ratePct: number, n: number) => {
  const r = ratePct / 1200;
  let b = loan;
  for (let k = 0; k < n; k++) b = b * (1 + r) - pay;
  return b <= 1e-6 * Math.max(1, loan);
};

/** The sliders' answer; undefined for a case out of range or when the two routes disagree. */
export function sliderAnswer(x: SliderIn): SliderOut | undefined {
  const { monthly, retireAge, years, ratePct, foirPct, otherEmi } = x;
  if (![monthly, retireAge, years, ratePct, foirPct, otherEmi].every(Number.isFinite)) return undefined;
  if (!(monthly > 0) || !(years > 0) || !(ratePct >= 0) || !(foirPct > 0 && foirPct <= 100) || otherEmi < 0) return undefined;
  const months = Math.round(years * 12), room = (monthly * foirPct) / 100 - otherEmi, startBy = retireAge - years;
  if (room <= 0) return { room, loan: 0, emi: 0, months, startBy };
  // Route one: the closed form, rounded down to the thousand (a hair against the float's error at an exact thousand).
  const one = Math.floor(principalFromEmi(room, ratePct, months) / ROUND_TO + 1e-9) * ROUND_TO;
  // Route two: the most thousands whose balance the room clears month by month.
  const top = Math.ceil((room * months) / ROUND_TO) + 1;
  const two = clears(top * ROUND_TO, room, ratePct, months) ? undefined : (leastWhole(0, top, (k) => !clears(k * ROUND_TO, room, ratePct, months)) - 1) * ROUND_TO;
  if (two === undefined || one !== two) return undefined;
  return { room, loan: one, emi: emi(one, ratePct, months), months, startBy };
}

/** The least whole-rupee salary a month whose room at `foirPct` covers a loan's EMI and the other EMIs. */
export function salaryAt(loan: number, foirPct: number, ratePct: number, months: number, otherEmi = 0): number | undefined {
  if (!(loan > 0) || !(foirPct > 0) || !(months > 0) || otherEmi < 0) return undefined;
  const E = emi(loan, ratePct, months) + otherEmi, s = Math.ceil((E * 100) / foirPct - 1e-9);
  // The check: the room at s covers E, and a rupee less does not.
  if ((s * foirPct) / 100 < E - 1e-9 || ((s - 1) * foirPct) / 100 >= E - 1e-9) return undefined;
  return s;
}

export interface FoirRow { foirPct: number; loan: number; emi: number; salaryFor?: number }

/** The loan on a salary at each FOIR the pages show (with the salary a given loan needs at it, when one is given). */
export function foirTable(base: Omit<SliderIn, 'foirPct'>, forLoan?: number): FoirRow[] | undefined {
  const rows: FoirRow[] = [];
  for (const foirPct of FOIR_SHOWN.levels) {
    const a = sliderAnswer({ ...base, foirPct });
    if (!a) return undefined;
    const salaryFor = forLoan ? salaryAt(forLoan, foirPct, base.ratePct, a.months, base.otherEmi) : undefined;
    if (forLoan && salaryFor === undefined) return undefined;
    rows.push({ foirPct, loan: a.loan, emi: a.emi, ...(salaryFor ? { salaryFor } : {}) });
  }
  return rows;
}
