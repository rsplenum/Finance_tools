/** The DSCR's words and pictures from the engine's answer, shared by the screen and the report. */
import { benchText, ratioText, rs } from '../kit/format';
import type { StripSpec } from '../kit/strip';
import type { DscrResult, StripModel } from './case';

/** A strip: the cash for the loans against the loan payments, the benchmark's notch, and the cash short in red. */
export function specOf(s: StripModel): StripSpec {
  return {
    lanes: [
      { segs: [{ kind: 'cash', from: 0, to: s.available }, ...(s.short ? [{ kind: 'spill' as const, from: s.available, to: s.available + s.short }] : [])],
        text: `Cash for the loans ${rs(s.available)}`, ...(s.short ? { right: { text: `Short ${rs(s.short)}`, tone: 'red' as const } } : {}) },
      { segs: [{ kind: 'pay', from: 0, to: s.service }, { kind: 'cushion', from: s.service, to: s.service * s.target }], text: `Loan payments ${rs(s.service)}` },
    ],
    // The notch's place is drawn from the benchmark; it is never printed as rupees.
    notch: { at: s.service * s.target, label: `${benchText(s.target)} × payments` },
  };
}

export const stripHead = (s: StripModel) => `${s.key === 'lowest' ? 'Lowest year' : 'All years'}: ${ratioText(s.dscr, s.target)}`;
export const stripSub = (s: StripModel) => `${s.title.replace(/^Lowest year, /, '').replace(/^All years but /, 'Without ')} · benchmark ${benchText(s.target)}`;
export const wordOf = (s: StripModel) => (s.meets ? 'Meets' : 'Short');

export function verdictText(r: DscrResult): string {
  const low = r.strips.find((s) => s.key === 'lowest'), all = r.strips.find((s) => s.key === 'all');
  switch (r.verdict) {
    case 'meets': return 'Meets both benchmarks';
    case 'lowest': return `Short of the ${benchText(low?.target ?? 0)} benchmark in FY ${r.statement.minimum?.fy}`;
    case 'average': return `Short of the ${benchText(all?.target ?? 0)} benchmark on the average`;
    case 'both': return 'Short of both benchmarks';
    default: return `No cash to pay the loans from in FY ${r.dryYear}`;
  }
}
export const DSCR_SAYS = "DSCR: how many times the year's cash covers its loan payments";
