/**
 * One District One Product (ODOP1b): each district's product from the Ministry of Food Processing Industries' list of
 * 713 districts (`engine/data/odop.json`), the list PMFME backs first. Pure, no DOM. A district is found from any of
 * three starts: its state, its own name, or part of its product's name ("honey").
 */
import DATA from './data/odop.json';

export interface OdopDistrict { state: string; district: string; product: string }

/** The list's title, source and date, said beside every product it gives. */
export const ODOP_LIST = { title: DATA.title, source: DATA.source, date: DATA.date, read: DATA.read, sure: DATA.sure, note: DATA.note };

/** Every district on the list, in the list's order. */
export const ODOP_DISTRICTS: readonly OdopDistrict[] = DATA.states.flatMap((s) => s.districts.map((d) => ({ state: s.state, ...d })));

/** The states and UTs, in the list's order. */
export const ODOP_STATES: readonly string[] = DATA.states.map((s) => s.state);

const key = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** A state's districts, A to Z; none for a state not on the list. */
export function districtsOf(state: string): OdopDistrict[] {
  const k = key(state);
  return ODOP_DISTRICTS.filter((d) => key(d.state) === k).sort((a, b) => a.district.localeCompare(b.district));
}

/** The district's entry on the list, matched without regard to case or punctuation; undefined when it is not there. */
export function odopOf(state: string | undefined, district: string | undefined): OdopDistrict | undefined {
  if (!state?.trim() || !district?.trim()) return undefined;
  const s = key(state), d = key(district);
  return ODOP_DISTRICTS.find((x) => key(x.state) === s && key(x.district) === d);
}

/**
 * The districts whose product, own name or state holds every word typed ("honey", "mango pulp", "kerala"), each word
 * matched at a word's start, so "pea" finds pea based products and not "peanut" only by chance. Products first, then
 * districts, then states; within each, the list's order.
 */
export function findOdop(query: string): OdopDistrict[] {
  const words = key(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const has = (t: string) => { const w = ` ${key(t)}`; return words.every((q) => w.includes(` ${q}`)); };
  const rank = (d: OdopDistrict) => has(d.product) ? 0 : has(d.district) ? 1 : has(d.state) ? 2 : has(`${d.district} ${d.product} ${d.state}`) ? 3 : -1;
  return ODOP_DISTRICTS.map((d, i) => ({ d, i, r: rank(d) })).filter((x) => x.r >= 0).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.d);
}
