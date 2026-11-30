/**
 * Scenarios, as each tool keeps them (SUBS4; docs/rows/SUBS1.md feature 5): a name and a few levers over the answers as
 * typed, text as the user typed it, so they ride in the draft, the project and its versions with the rest. Absent or blank,
 * a lever keeps the case as typed. The tools read them through the engine's parse (`engine/parse.ts`) and work them through
 * their own engine; nothing here is a figure.
 */
import { parseAmount } from '../../../engine/parse';
import { SCENARIOS_MOST } from '../../../engine/scenario';
import { idIn, withoutId } from '../ids';

export { SCENARIOS_MOST };

export interface ScenarioText {
  id: string;
  name: string;
  /** The loan asked, in rupees ("40 L" reads). */
  amount?: string;
  /** The loan's rate, % a year. */
  ratePct?: string;
  /** The whole tenure in months, the holiday inside it. */
  tenure?: string;
  /** The DSCR: profit before interest, depreciation and tax, % higher; a minus for lower. */
  profitPct?: string;
  /** The project report: sales and costs, % higher; a minus for lower. */
  salesPct?: string;
  costsPct?: string;
}
export type LeverKey = Exclude<keyof ScenarioText, 'id' | 'name'>;

/** A lever's figure: undefined while blank; NaN when it cannot be read, so it is asked again. A typed minus sign (−) and a
 * plus sign read as the user means them; a % at the end is dropped. */
export function numberOfScenario(t?: string, units = false): number | undefined {
  const x = t?.trim().replace(/^\+/, '').replace(/^[−–]/, '-').replace(/%\s*$/, '');
  if (!x) return undefined;
  return parseAmount(x, units) ?? NaN;
}

/** A lever's text as the tool's own field takes it (O19's review, 30-11-2026: a rate of 0.0000001 went in as "1e-7", which
 * the field cannot read): as typed, a plus and a % at the end dropped, a typed minus sign read as one. */
export const leverText = (sc: ScenarioText, k: LeverKey) => (sc[k] ?? '').trim().replace(/^\+/, '').replace(/^[−–]/, '-').replace(/%\s*$/, '').trim();

/** A figure in plain digits, never e-notation ("0.0000001", not "1e-7"): a rate or months as the card shows them. */
export const plainNumber = (n: number) => n.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 });

/** The levers that may go down as well as up: a minus asks for the full keyboard, the number pad having none. */
export const SIGNED_LEVERS: readonly LeverKey[] = ['profitPct', 'salesPct', 'costsPct'];

/** The rate and the whole tenure a scenario takes, as the DSCR's own boxes take them (`RANGE` in dscr/worked.ts reads these):
 * 0.01% to 40% a year, 3 months to 30 years. A scenario never works what the page refuses (O19's review, 30-11-2026: a rate
 * of 70% or 700 months threw in the schedule, and 0.0000001% was withheld by the engine's check). */
export const RATE_RANGE = [0.01, 40] as const;
export const TENURE_RANGE = [3, 360] as const;
/** The loan a scenario takes, as the DSCR's amount box takes it (`MOST` in dscr/worked.ts reads this): ₹1 to ₹10,000 Cr
 * (O20's review, 30-11-2026: a lakh crore was worked though the page refuses it). */
export const AMOUNT_RANGE = [1, 1e11] as const;

/** A lever as every tool reads it: undefined while blank, so it keeps the case as typed; NaN when it cannot be read (no
 * figure, a loan outside the page's own, a rate or a tenure outside the page's own, part months, a share down by all of it or more). */
export function leverOf(sc: ScenarioText, k: LeverKey): number | undefined {
  if (!(sc[k] ?? '').trim()) return undefined;
  const n = numberOfScenario(sc[k], k === 'amount') ?? NaN;
  const ok = Number.isFinite(n) && (k !== 'amount' || (n >= AMOUNT_RANGE[0] && n <= AMOUNT_RANGE[1])) && (k !== 'ratePct' || (n >= RATE_RANGE[0] && n <= RATE_RANGE[1]))
    && (k !== 'tenure' || (Number.isInteger(n) && n >= TENURE_RANGE[0] && n <= TENURE_RANGE[1])) && (!SIGNED_LEVERS.includes(k) || n > -100);
  return ok ? n : NaN;
}

/** What to type when a lever cannot be read, in plain words (O17's walk, 30-11-2026): under its box, on its card after its
 * label ("Rate: type a rate from 0.01 to 40, as 11") and named on its line of the bars. */
export const LEVER_FIX: Record<LeverKey, string> = {
  amount: `type an amount up to ${(AMOUNT_RANGE[1] / 1e7).toLocaleString('en-IN')} Cr, as 40 L or 40,00,000`,
  ratePct: `type a rate from ${RATE_RANGE[0]} to ${RATE_RANGE[1]}, as 11`,
  tenure: `type whole months from ${TENURE_RANGE[0]} to ${TENURE_RANGE[1]}, as 84`,
  profitPct: 'type a % above −100, as 10 or −10',
  salesPct: 'type a % above −100, as 10 or −10',
  costsPct: 'type a % above −100, as 10 or −10',
};
/** What to type when a lever is not a number at all. */
const NOT_A_NUMBER: Record<LeverKey, string> = {
  amount: 'type the amount as a number, as 40 L or 40,00,000', ratePct: 'type the rate as a number, as 11', tenure: 'type the months as a number, as 84',
  profitPct: 'type the % as a number, as 10 or −10', salesPct: 'type the % as a number, as 10 or −10', costsPct: 'type the % as a number, as 10 or −10',
};
/** What to type when a lever cannot be read, for the reason it cannot (O20's review of d7c1cd9): an amount below ₹1 is
 * told the least, never the most ("0.0000001 L" was told "up to 10,000 Cr"); a tenure is told the most months the page
 * can project when that is under the range's top (`most`: a loan drawn after April runs into a 31st year at 360). */
export function leverFix(sc: ScenarioText, k: LeverKey, most?: number): string {
  const n = numberOfScenario(sc[k], k === 'amount');
  // Not a number at all ("abc"): said so, never told a range (O21's walk of 3765fd9, W6).
  if (n !== undefined && Number.isNaN(n)) return NOT_A_NUMBER[k];
  if (k === 'amount' && n !== undefined && n < AMOUNT_RANGE[0]) return `type an amount of at least ₹${AMOUNT_RANGE[0]}, as 40 L or 40,00,000`;
  if (k === 'tenure' && most !== undefined && most < TENURE_RANGE[1]) return `type whole months from ${TENURE_RANGE[0]} to ${most}, as 84`;
  return LEVER_FIX[k];
}
/** What to type when a lever reads but the tool's engine cannot work the case with it while it can without (O19's review,
 * 30-11-2026: costs 60% higher put the materials past the sales, and the plan was blamed): the lever is marked as one that
 * cannot be read, never the answers as typed. */
export const LEVER_REFUSED: Record<LeverKey, string> = {
  amount: 'type a smaller amount: the case cannot be worked with this one',
  ratePct: 'type a lower rate: the case cannot be worked at this one',
  tenure: 'type another tenure, as 84: the loan cannot be repaid over this one',
  profitPct: 'type a smaller change: the case cannot be worked with this one',
  salesPct: 'type a smaller change, as −10: the plan cannot be worked with this one',
  costsPct: 'type a smaller rise, as 10: at this one materials and other variable costs reach the sales',
};
/** A lever that cannot be read, and what to type instead. */
export interface LeverBad { key: LeverKey; said: string }

/** A share moved, as the card says it: +10%, −5%; as worked, never rounded to none (O20's walk, 30-11-2026: 0.0000001
 * read "+0%"). */
export const signedPct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${plainNumber(Math.abs(n))}%`;
/** A loan as the card says it: to the rupee, or to the paisa when it has paise (O20's walk: 18.0000001 L read
 * "₹18,00,000 → ₹18,00,000"). */
export const loanText = (n: number) => { const p = Number.isInteger(n) ? 0 : 2; return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: p, maximumFractionDigits: p })}`; };
/** A ratio's whole part grouped the Indian way once it runs past 999 (O21's walk of 3765fd9, W5: a ₹1 loan read
 * "1494904.92"): 14,94,904.92. Shared by every tool's ratio text. */
export const groupRatio = (t: string) => t.replace(/^(-?)(\d{4,})/, (_, s: string, d: string) => `${s}${Number(d).toLocaleString('en-IN')}`);
/** A ratio as the scenarios say it, with a true minus (O20's walk: "-14.42"). */
export const minus = (t: string) => t.replace(/^-/, '−');

/** The levers set in a scenario, in the order the tool asks them. */
export const leversSet = (sc: ScenarioText, keys: readonly LeverKey[]) => keys.filter((k) => (sc[k] ?? '').trim());

/** A new scenario's id, unused among `list`, and its name: "Scenario 2" for the second. */
export function newScenario(list: ScenarioText[]): ScenarioText {
  let n = list.length + 1;
  while (list.some((x) => x.id === `sc${n}`)) n++;
  return { id: `sc${n}`, name: `Scenario ${list.length + 1}` };
}

/** The list with `sc` in place of the one of its id, or added at the end while there is room. */
export function putScenario(list: ScenarioText[] | undefined, sc: ScenarioText): ScenarioText[] {
  const l = list ?? [];
  if (l.some((x) => x.id === sc.id)) return l.map((x) => (x.id === sc.id ? sc : x));
  return l.length < SCENARIOS_MOST ? [...l, sc] : l;
}

/** The most letters a scenario's name takes: room for words, never a card's width of one word (O17's walk, 30-11-2026). */
export const NAME_MOST = 40;

/** A scenario's name as the page shows it: as typed, or its place ("Scenario 2") while blank or while it holds an ID
 * number (IDS1, D-BIZ-39 point 7: the box refuses one, and the card and the ladder never show it). */
export const scenarioName = (sc: ScenarioText, i: number) => (sc.name.trim() && !idIn(sc.name) ? sc.name.trim() : `Scenario ${i + 1}`);

/** A name as it is kept on Done: without any ID number, label and all, so none rides in the draft or the project; the
 * name it had, or its place, when nothing is left. */
export const nameKept = (typed: string, was: ScenarioText, i: number) => withoutId(typed).trim().slice(0, NAME_MOST).trim() || scenarioName(was, i);

export const dropScenario = (list: ScenarioText[] | undefined, id: string) => (list ?? []).filter((x) => x.id !== id);

/** What a scenario changed, in words: the lever, the case as typed and the scenario's; or a figure the tool worked again
 * from it (the report's working-capital limit, worked out from the sales and costs). */
export interface ScenarioChange { key: LeverKey | 'wcLimit'; label: string; was: string; now: string }
/** One scenario as the engine reads it, in words; the case as typed is one too, with no changes. */
export interface ScenarioView {
  id: string; name: string; changes: ScenarioChange[];
  /** The lowest year's DSCR (`n` the engine's, for the bar) and the average, against the benchmark. */
  lowest?: { n: number; text: string; fy?: string };
  /** The average the verdict judges: with a last part year, the lower of the average with it and without it (D-POL-25),
   * and `without` the part year when it is the one left out (O20's walk, 30-11-2026: the ladder said "average 1.59 …
   * misses: average", the test being on the average without 2031-32). */
  average?: string; without?: string;
  /** Meets every benchmark the tool reads; and what it misses, in a few words, when it does not. */
  meets?: boolean; misses?: string;
  /** The DSCR's own benchmarks (its lowest year and its average), where the tool reads others beside them: the project
   * report's assets to loan, its cover and its ratios (O20's walk: a scenario missing only assets to loan read "falls short
   * of the benchmark", a red ✗ beside a DSCR of 2.09 against 1.25). */
  dscrMeets?: boolean;
  /** The lowest year against its own benchmark, the line the ladder draws: its figure and bar go red with ✕ only when this
   * misses (O20's review of d7c1cd9: Loan 14 L missed only the average, yet its lowest year, 1.28 against 1.25, was red). */
  lowMeets?: boolean;
  /** The loan's instalment and its interest over the loan. */
  instalment?: string; interest?: string;
  /** The levers that cannot be read as typed, each with what to type instead: marked under its box, on its card and on
   * its line of the bars, and Done waits for them. */
  bad?: LeverBad[];
  /** What the tool still needs before it reads, beyond a lever: from the case as typed. */
  needs: string[];
}
export interface ScenariosView {
  typed: ScenarioView; rows: ScenarioView[];
  /** The benchmark for the lowest year the bars stand against, and its words. */
  level?: number; levelText?: string;
  /** The levers this tool offers, in the order it asks them, with their labels and the hint under each box. */
  levers: { key: LeverKey; label: string; hint: string; unit?: string; now?: string }[];
}
