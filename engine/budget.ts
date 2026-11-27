/**
 * Fit my budget (NEW4, docs/WORKED-PAGE.md §7: "fit my budget" as whole options from an engine function). Given the
 * estimate's input and a budget in rupees, the whole ways the work fits it, each one change the borrower takes in one
 * tap and undoes in one tap; never levers to combine (D-UX-346). Every figure is the estimate's own: each option's input
 * is run through `architect`, which works each estimate twice (rule 12, rule 15).
 *
 * The ways, in order:
 * - `level`: the whole work as one package at the highest level the budget reaches (the own choices set aside);
 * - `finishes`: what is built in kept at the chosen level (the sections with no slider: structure, civil works,
 *   waterproofing, plumbing, water), every finish one level or more lower, the highest that fits;
 * - `later`: the chosen level kept, the fewest of the things a budget may leave for later (`later` in architect.json:
 *   appliances, smart controls, furniture, soft furnishings) left out, the least left out when two counts tie.
 * When the estimate is within the budget: `up`, the highest level above the chosen one the budget also reaches, if any.
 */
import { architect, type ArchitectEstimate, type ArchitectInput, type Level } from './architect';
import { R } from './architect-rules';
import type { Blocked, Needs } from './dscr';

export type BudgetWay = 'level' | 'finishes' | 'later' | 'up';
export interface BudgetOption {
  way: BudgetWay;
  /** The estimate's input with the option taken: what the page sets to apply it. */
  input: ArchitectInput;
  /** The total before and with the option, and what is left of the budget with it (never below 0). */
  was: number; becomes: number; left: number;
  /** `level`, `up`: the package level; `finishes`: the finishes' level. */
  level?: Level;
  /** `later`: the sections left out, by id and name, with the amount each took. */
  out?: { id: string; name: string; amount: number }[];
}
export interface BudgetFit {
  budget: number; total: number;
  /** The estimate is within the budget, and by how much. */
  fits: boolean; left: number; over: number;
  options: BudgetOption[];
}

const LEVELS: Level[] = [1, 2, 3, 4, 5];
const run = (input: ArchitectInput): ArchitectEstimate | Needs | Blocked => architect(input);
const packageAt = (input: ArchitectInput, level: Level): ArchitectInput => ({ ...input, level, sliders: {}, items: {}, roomLevels: {} });

/** The ways the estimate fits a budget, or what it needs first. A budget must be a positive amount of rupees. */
export function fitBudget(input: ArchitectInput, budget: number): BudgetFit | Needs | Blocked {
  if (!Number.isFinite(budget) || budget <= 0) return { needs: ['budget'] };
  const now = run(input);
  if (!('total' in now)) return now;
  const level = now.level, total = now.total, fits = total <= budget;
  const of = (way: BudgetWay, i: ArchitectInput, e: ArchitectEstimate, extra: Partial<BudgetOption> = {}): BudgetOption =>
    ({ way, input: i, was: total, becomes: e.total, left: Math.max(0, budget - e.total), ...extra });
  const options: BudgetOption[] = [];

  if (fits) {
    // The highest package above the chosen level that the budget also reaches.
    for (const l of LEVELS.filter((x) => x > level).reverse()) {
      const i = packageAt(input, l), e = run(i);
      if (!('total' in e)) return e;
      if (e.total <= budget) { options.push(of('up', i, e, { level: l })); break; }
    }
    return { budget, total, fits, left: budget - total, over: 0, options };
  }

  // 1. One package, the highest level below the chosen one within the budget.
  for (const l of LEVELS.filter((x) => x < level).reverse()) {
    const i = packageAt(input, l), e = run(i);
    if (!('total' in e)) return e;
    if (e.total <= budget) { options.push(of('level', i, e, { level: l })); break; }
  }

  // 2. What is built in kept, the finishes (every section with a slider that is on) at a lower level.
  const finishes = now.sections.filter((s) => s.on && s.slider && s.amount > 0).map((s) => s.id);
  if (finishes.length) {
    for (const l of LEVELS.filter((x) => x < level).reverse()) {
      const i: ArchitectInput = { ...input, sliders: Object.fromEntries(finishes.map((id) => [id, l])), items: {}, roomLevels: {} };
      const e = run(i);
      if (!('total' in e)) return e;
      if (e.total <= budget) {
        // Only when it differs from the one package: else it is the same option said twice.
        const same = options.some((o) => o.becomes === e.total);
        if (!same) options.push(of('finishes', i, e, { level: l }));
        break;
      }
    }
  }

  // 3. The chosen level kept, the fewest things that can wait left out.
  const later = now.sections.filter((s) => s.on && s.amount > 0 && R.later.ids.includes(s.id));
  let best: typeof later | undefined;
  for (let mask = 1; mask < 1 << later.length; mask++) {
    const set = later.filter((_, k) => mask & (1 << k));
    const saved = set.reduce((a, s) => a + s.amount, 0);
    if (total - saved > budget) continue;
    const cost = (x: typeof later) => [x.length, x.reduce((a, s) => a + s.amount, 0)];
    if (!best) { best = set; continue; }
    const [n, a] = cost(set), [bn, ba] = cost(best);
    if (n < bn || (n === bn && a < ba)) best = set;
  }
  if (best) {
    const i: ArchitectInput = { ...input, sections: { ...(input.sections ?? {}), ...Object.fromEntries(best.map((s) => [s.id, false])) } };
    const e = run(i);
    if (!('total' in e)) return e;
    // The estimate run again with them off is the figure; the sum above only chose them.
    if (e.total <= budget) options.push(of('later', i, e, { out: best.map((s) => ({ id: s.id, name: s.name, amount: s.amount })) }));
  }

  options.sort((a, b) => b.becomes - a.becomes);
  return { budget, total, fits, left: 0, over: total - budget, options };
}
