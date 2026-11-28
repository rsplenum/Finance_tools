/**
 * FLOW1 (Rahul, 28-11-2026): "Initial choices should eliminate irrelevant choices for the selected scenario."
 *
 * The projections' choice map, in the DSCR's pattern (site/src/dscr/choices.ts): whether last year's books are audited
 * decides whether the year before's are asked. The page asks only `pastAsked` (engine/projections.ts); `fitted` takes the
 * year before away wherever the state leaves the page (the CMA it fills, `cmaFrom`), so a year typed before the answer
 * changed is never carried. The saved state keeps it, so answering back brings it back. Type-only imports from the model.
 */
import type { ProjState } from './model';

export type ProjItem =
  /** The year before last year's books: asked only while last year's are not audited yet. */
  'before';

export interface ProjChoiceRule {
  choice: 'audited';
  when: string;
  holds: (s: Pick<ProjState, 'audited'>) => boolean;
  rulesOut: { id: ProjItem; what: string }[];
}

export const PROJ_CHOICES: ProjChoiceRule[] = [
  {
    choice: 'audited', when: 'Last year’s books are audited', holds: (s) => s.audited === 'yes',
    rulesOut: [{ id: 'before', what: 'The year before’s books, asked, counted and carried to the CMA' }],
  },
];

export function ruledOut(s: Pick<ProjState, 'audited'>): Set<ProjItem> {
  const out = new Set<ProjItem>();
  for (const r of PROJ_CHOICES) if (r.holds(s)) for (const x of r.rulesOut) out.add(x.id);
  return out;
}

/** The state as the answer leaves it: the year before blank when it is not asked. The same object when nothing is
 * ruled out or nothing was typed there, and again on its own result. Never saved. */
export function fitted(s: ProjState): ProjState {
  if (!ruledOut(s).has('before')) return s;
  const b = s.books.before;
  if (!Object.values(b).some((t) => t.trim())) return s;
  return { ...s, books: { ...s.books, before: Object.fromEntries(Object.keys(b).map((k) => [k, ''])) as typeof b } };
}
