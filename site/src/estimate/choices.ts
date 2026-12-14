/**
 * FLOW1 (Rahul, 28-11-2026): "Every initial choice the user makes should dictate what down the line choices he should be
 * served with. Initial choices should eliminate irrelevant choices for the selected scenario."
 *
 * The estimate's choice map, in the DSCR's pattern (`site/src/dscr/choices.ts`): each early choice (the kind of work, one
 * part of it, flat or house, the floors) and every later question, room, option, stated assumption, flag and paper line
 * it rules out. The page hides what `ruledOut` names; the engine's input, the model and the papers read `fitted`, so a
 * figure typed before the choice changed is neither counted nor printed. The state keeps it, so choosing back brings it
 * back. The engine gates its own assumptions and flags by the part (engine/architect.ts, `assumptions` and `flags`); the
 * map names them so `tests/flow-estimate.test.ts` walks them all. Type-only import: plan-state imports this file.
 */
import { R, builds } from '../../../engine/architect-rules';
import type { Part, RoomKind } from '../../../engine/architect';
import type { PlanState } from './plan-state';

/** The things a choice can rule out, by name. */
export type EstimateItem =
  /** The other rooms of the home: their size words, sizes typed and own levels; they would size the part's rooms. */
  | 'rooms:others'
  /** A pooja room, a study, a utility or a store room added: each would take a share of the carpet area. */
  | 'extras'
  /** The balcony taken out or put back. */
  | 'balcony'
  /** The bathrooms, their number and which bedroom each is attached to. */
  | 'baths'
  /** How the carpet area is shared among the whole home's rooms: the rail's line of shares (GFX1: no bar on the page). */
  | 'shares'
  /** The Bathrooms assumption: the number of bathrooms. */
  | 'assumed:bathrooms'
  /** The Electrical points assumption. */
  | 'assumed:points'
  /** The whole home's rooms in the Rooms and Doors and windows assumptions, the below-Code checks and the typed-sizes note. */
  | 'assumed:home'
  /** A new house's plot and the city's sewer; a commercial building's plot (EST10b). */
  | 'plot'
  /** The city's sewer alone: a commercial building keeps its plot (EST10b). */
  | 'sewer'
  /** A house's floors, or the floors being added. */
  | 'floors'
  /** Flat or house: a new house or an extension is a house. */
  | 'home';

export interface ChoiceRule {
  /** The early question, by its field (`site/src/estimate/PlanEstimate.tsx`, `fld-…`). */
  choice: string;
  /** The answer, in the page's words. */
  when: string;
  holds: (s: PlanState) => boolean;
  rulesOut: { id: EstimateItem; what: string }[];
}

const partOf = (s: PlanState): Part | undefined => (s.kind === 'renovate' ? s.part : undefined);
/** A part with rooms of its own: the kitchen or the bathrooms (painting reaches every room). */
const roomed = (s: PlanState) => { const p = partOf(s); return !!p && !!R.parts[p].rooms; };

export const ESTIMATE_CHOICES: ChoiceRule[] = [
  {
    choice: 'fld-work', when: 'The kitchen or the bathrooms on their own', holds: roomed,
    rulesOut: [
      { id: 'rooms:others', what: 'The other rooms’ sizes, size words and own levels' },
      { id: 'extras', what: 'A pooja room, study, utility or store room added' },
      { id: 'balcony', what: 'The balcony taken out' },
      { id: 'shares', what: 'How the whole home’s carpet area is shared' },
      { id: 'assumed:home', what: 'The whole home’s rooms, doors and windows in the assumptions, and its rooms in the checks' },
    ],
  },
  {
    choice: 'fld-work', when: 'The kitchen on its own', holds: (s) => partOf(s) === 'kitchen',
    rulesOut: [
      { id: 'baths', what: 'The bathrooms, their number and attachment' },
      { id: 'assumed:bathrooms', what: 'The number of bathrooms, in the assumptions' },
    ],
  },
  {
    choice: 'fld-work', when: 'The painting on its own', holds: (s) => partOf(s) === 'paint',
    rulesOut: [{ id: 'assumed:points', what: 'The electrical points, in the assumptions: painting does not reach the wiring' }],
  },
  {
    choice: 'fld-work', when: 'A renovation, an extension, interiors or a factory shed', holds: (s) => !!s.kind && s.kind !== 'build' && s.kind !== 'commercial',
    rulesOut: [{ id: 'plot', what: 'The plot and the city’s sewer' }],
  },
  {
    choice: 'fld-work', when: 'A commercial building', holds: (s) => s.kind === 'commercial',
    rulesOut: [{ id: 'sewer', what: 'The city’s sewer: its own plot stays' }],
  },
  {
    choice: 'fld-work', when: 'A renovation, or one part of it', holds: (s) => !!s.kind && !builds(s.kind),
    rulesOut: [{ id: 'floors', what: 'The floors' }],
  },
  {
    choice: 'fld-work', when: 'A new house, an extension, a factory shed or a commercial building', holds: (s) => builds(s.kind) || s.kind === 'factory' || s.kind === 'commercial',
    rulesOut: [{ id: 'home', what: 'Flat or house' }],
  },
];

/** What the case's early choices rule out. */
export const ruledOut = (s: PlanState): Set<EstimateItem> =>
  new Set(ESTIMATE_CHOICES.filter((c) => c.holds(s)).flatMap((c) => c.rulesOut.map((r) => r.id)));

/** A room's kind from its id: `bedroom-2` → bedroom, `bath-1` → bath, `kitchen`, `pooja`. */
const kindOfId = (id: string) => id.replace(/-\d+$/, '') as RoomKind;
/** A record kept to the rooms of the given kinds; the same object when nothing goes. */
function only<T>(rec: Record<string, T>, kinds: RoomKind[]): Record<string, T> {
  const keys = Object.keys(rec), keep = keys.filter((k) => kinds.includes(kindOfId(k)));
  return keep.length === keys.length ? rec : Object.fromEntries(keep.map((k) => [k, rec[k]]));
}
const PLOT_BLANK = { l: '', b: '' };

/**
 * The case as the engine, the model and the papers read it: what the early choices rule out taken away. The same object
 * when nothing is ruled out or nothing ruled out was typed; idempotent; never saved.
 */
export function fitted(s: PlanState): PlanState {
  const out = ruledOut(s);
  if (!out.size) return s;
  const x: PlanState = { ...s };
  let changed = false;
  const set = <K extends keyof PlanState>(k: K, v: PlanState[K]) => { if (x[k] !== v) { x[k] = v; changed = true; } };
  const drop = (k: 'baths' | 'balcony' | 'extras' | 'floors' | 'home') => { if (k in x) { delete x[k]; changed = true; } };
  if (out.has('rooms:others')) {
    const kinds = R.parts[partOf(s) as Part].rooms as RoomKind[];
    set('roomWords', only(s.roomWords, kinds)); set('rooms', only(s.rooms, kinds)); set('roomLevels', only(s.roomLevels, kinds));
  }
  if (out.has('extras')) drop('extras');
  if (out.has('balcony')) drop('balcony');
  if (out.has('baths')) drop('baths');
  if (out.has('plot')) { if (s.plot.l || s.plot.b) set('plot', PLOT_BLANK); set('sewer', false); }
  if (out.has('sewer')) set('sewer', false);
  if (out.has('floors')) drop('floors');
  if (out.has('home')) drop('home');
  return changed ? x : s;
}
