/** The eligibility's words and pictures from the engine's answer, shared by the screen and the report. */
import { periodText, rs } from '../kit/format';
import type { StripSpec } from '../kit/strip';
import { wayLabel, type EligPlan, type EligResult, type MonthStrip } from './case';

/** A month, drawn as a walk: the income, then each part of it in turn on the same rupee scale, the notch at the income.
 * Where the loan asked needs more than the month holds, the part past the income is hatched red with the engine's short. */
export function monthSpec(m: MonthStrip): StripSpec {
  let at = 0;
  const lanes: StripSpec['lanes'] = [{ segs: [{ kind: 'cash', from: 0, to: m.income }], text: `Income a month ${rs(m.income)}` }];
  for (const p of m.parts) {
    if (p.amount <= 0 && p.key !== 'emi') continue;
    const from = at, to = at + p.amount; at = to;
    const over = m.short && p.key === 'emi' && to > m.income;
    lanes.push({
      segs: over ? [{ kind: 'emi', from, to: m.income }, { kind: 'over', from: m.income, to }] : [{ kind: p.key, from, to }],
      text: `${p.label} ${rs(p.amount)}`,
      ...(over && m.short ? { right: { text: `Over by ${rs(m.short)} a month`, tone: 'red' as const } } : {}),
    });
  }
  return { lanes, notch: { at: m.income, label: 'Income' } };
}

export const limitText = (r: EligResult) =>
  r.limit === 'property' ? "The share of the home's cost a lender may lend sets this limit, not your income." : 'Your income sets this limit.';

export function wantedText(r: EligResult): string | undefined {
  if (!r.wanted) return undefined;
  const short = r.strips.find((s) => s.key === 'wanted')?.short;
  return r.wanted.fits ? `The ${rs(r.wanted.amount)} you asked for fits.` : `The ${rs(r.wanted.amount)} you asked for is ${short ? `${rs(short)} a month ` : ''}more than your income carries.`;
}

/** A plan in a line: what changes, then its EMI and period. */
export function planText(p: EligPlan): { head: string; line: string } {
  const line = `EMI ${rs(p.first)} a month over ${periodText(p.months)}. Interest over the loan ${rs(p.interest)}.`;
  if (p.id === 'smaller') return { head: `Borrow ${rs(p.amount)}${p.own > 0 ? ` and pay ${rs(p.own)} more yourself` : ''}`, line };
  if (p.id === 'longer') return { head: `Repay over ${periodText(p.months)}`, line };
  return { head: `Repay another way: ${wayLabel(p.way)}`, line };
}
