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

/** The levers set in a scenario, in the order the tool asks them. */
/** The levers that may go down as well as up: a minus asks for the full keyboard, the number pad having none. */
export const SIGNED_LEVERS: readonly LeverKey[] = ['profitPct', 'salesPct', 'costsPct'];

/** A share moved, as the card says it: +10%, −5%. */
export const signedPct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${+Math.abs(n).toFixed(2)}%`;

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

/** A scenario's name as the page shows it: as typed, or its place ("Scenario 2") while blank or while it holds an ID
 * number (IDS1, D-BIZ-39 point 7: the box refuses one, and the card and the ladder never show it). */
export const scenarioName = (sc: ScenarioText, i: number) => (sc.name.trim() && !idIn(sc.name) ? sc.name.trim() : `Scenario ${i + 1}`);

/** A name as it is kept on Done: without any ID number, label and all, so none rides in the draft or the project; the
 * name it had, or its place, when nothing is left. */
export const nameKept = (typed: string, was: ScenarioText, i: number) => withoutId(typed).trim() || scenarioName(was, i);

export const dropScenario = (list: ScenarioText[] | undefined, id: string) => (list ?? []).filter((x) => x.id !== id);

/** What a scenario changed, in words: the lever, the case as typed and the scenario's; or a figure the tool worked again
 * from it (the report's working-capital limit, worked out from the sales and costs). */
export interface ScenarioChange { key: LeverKey | 'wcLimit'; label: string; was: string; now: string }
/** One scenario as the engine reads it, in words; the case as typed is one too, with no changes. */
export interface ScenarioView {
  id: string; name: string; changes: ScenarioChange[];
  /** The lowest year's DSCR (`n` the engine's, for the bar) and the average, against the benchmark. */
  lowest?: { n: number; text: string; fy?: string };
  average?: string;
  /** Meets every benchmark the tool reads; and what it misses, in a few words, when it does not. */
  meets?: boolean; misses?: string;
  /** The loan's instalment and its interest over the loan. */
  instalment?: string; interest?: string;
  /** What must be typed again before it reads: a lever that cannot be read, or what the tool still needs. */
  needs: string[];
}
export interface ScenariosView {
  typed: ScenarioView; rows: ScenarioView[];
  /** The benchmark for the lowest year the bars stand against, and its words. */
  level?: number; levelText?: string;
  /** The levers this tool offers, in the order it asks them, with their labels and the hint under each box. */
  levers: { key: LeverKey; label: string; hint: string; unit?: string; now?: string }[];
}
