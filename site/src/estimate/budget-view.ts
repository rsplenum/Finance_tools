/**
 * Fit my budget on screen (NEW4): the engine's whole options (engine/budget.ts) in words, each as was → becomes. Loaded
 * with the estimate's working, as the sheet opens. Nothing is worked out here but the words.
 */
import { fitBudget, type BudgetOption } from '../../../engine/budget';
import { parseAmount } from '../../../engine/parse';
import { lakhCrore } from '../../../engine/util';
import { inputOf, LEVEL_NAMES, type PlanState } from './plan-state';
import { E } from './worked-words';

export interface WayView { way: BudgetOption['way']; title: string; why: string; was: string; becomes: string; left: string; apply: (s: PlanState) => PlanState }
export interface BudgetView { fits: boolean; line: string; ways: WayView[] }

const money = (n: number) => lakhCrore(n, { places: 1, about: false });
const listed = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The budget as typed, in rupees; undefined when it does not read as a positive amount. */
export function budgetOf(t: string): number | undefined {
  const n = parseAmount(t);
  return n !== undefined && Number.isFinite(n) && n > 0 ? n : undefined;
}

/** The ways the estimate fits the budget typed, or why there are none; undefined while the estimate cannot be worked out. */
export function budgetView(s: PlanState, t: string): BudgetView | undefined {
  const b = budgetOf(t);
  if (b === undefined) return undefined;
  const f = fitBudget(inputOf(s), b);
  if (!('options' in f)) return undefined;
  const ways = f.options.map((o): WayView => {
    const lvl = o.level ? LEVEL_NAMES[o.level - 1] : '';
    const [title, why] = o.way === 'level' ? [E.way.level(lvl), E.way.levelWhy]
      : o.way === 'finishes' ? [E.way.finishes(lvl), E.way.finishesWhy]
        : o.way === 'up' ? [E.way.up(lvl), s.kind === 'renovate' && s.part ? E.way.partUpWhy[s.part] : E.way.kindUpWhy[s.kind ?? ''] ?? E.way.upWhy]
          : [E.way.later(listed((o.out ?? []).map((x) => x.name.toLowerCase()))), E.way.laterWhy];
    return {
      way: o.way, title, why, was: money(o.was), becomes: money(o.becomes), left: money(o.left),
      // The option's own input, said back in the page's state: the level, each section's level, and the sections off.
      apply: (x) => o.way === 'later'
        ? { ...x, sections: { ...x.sections, ...Object.fromEntries((o.out ?? []).map((q) => [q.id, false])) }, change: undefined }
        : o.way === 'finishes'
          ? { ...x, sliders: { ...(o.input.sliders as PlanState['sliders']) }, items: {}, brands: {}, roomLevels: {}, change: undefined }
          : { ...x, level: o.level, sliders: {}, items: {}, brands: {}, roomLevels: {}, change: undefined },
    };
  });
  return { fits: f.fits, line: f.fits ? E.fits(money(f.left)) : ways.length ? E.overBy(money(f.over)) : s.kind === 'renovate' && s.part ? E.partNone[s.part] : E.kindNone[s.kind ?? ''] ?? E.none, ways };
}
