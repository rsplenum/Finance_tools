/** What the eligibility paper reads of a case beside its two engine results (engine/elig-paper.ts), as `officerDoc` asks for it: the proof, the stresses, the methods and the schedule, each on the loan the case would be sanctioned at. */
import { FUTURE_RENT, RBI_LTV, TAKE_HOME, type EligInput, type Eligibility } from '../engine/eligibility';
import { eligRead, eligibleRead } from '../engine/elig-officer';
import { assessedLoan, eligClosures, eligMethods, eligProof, eligSchedule, eligStresses, soughtIncome } from '../engine/elig-paper';

export function paperReads(i: EligInput, e: Eligibility) {
  const r = eligRead(i, e);
  if (!r) return undefined;
  const proof = eligProof(i, e, r), loan = assessedLoan(r, proof);
  return { r, best: eligibleRead(i, r), proof, loan, stress: eligStresses(i, r, loan), methods: eligMethods(i, loan), paid: eligSchedule(i, loan), closed: eligClosures(i, r), sought: soughtIncome(i, e), rules: [TAKE_HOME, FUTURE_RENT, RBI_LTV.bands] };
}
/** Every number in it, however deep. */
export function numbersIn(x: unknown, out: number[] = [], seen = new Set<unknown>()): number[] {
  if (typeof x === 'number') out.push(Math.abs(x));
  else if (x && typeof x === 'object' && !seen.has(x)) { seen.add(x); for (const v of Object.values(x)) numbersIn(v, out, seen); }
  return out;
}
