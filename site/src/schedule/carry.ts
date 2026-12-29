/**
 * The repayment schedule's carried loan (AIO1, after site/src/report/carry.ts): the term loan guide's button opens the
 * schedule on its sample with the reader's loan, rate, tenure and moratorium in place. The address carries plain digits;
 * anything that does not read as its kind, or a moratorium that leaves no instalment, is dropped.
 */
import { inr } from '../../../engine/util';
import type { Facts } from './model';

const ID = 'repay-example';
export interface CarriedLoan { amount: number; rate: number; tenure: number; holiday: number; treat: 'paid' | 'added'; /** One lump sum paid with instalment `at` (AIO3). */ prepay?: { at: number; amount: number; then: 'sooner' | 'smaller' } }
export const scheduleHref = (x: CarriedLoan) =>
  `/repayment-schedule/?${new URLSearchParams({ example: ID, amount: String(Math.round(x.amount)), rate: String(x.rate), tenure: String(x.tenure), holiday: String(x.holiday), ...(x.holiday ? { holidayInterest: x.treat } : {}), ...(x.prepay ? { prepayAt: String(x.prepay.at), prepay: String(Math.round(x.prepay.amount)), then: x.prepay.then } : {}) })}`;

/** The figures an address carries, as the schedule keeps them; undefined when it names no sample to open. */
export function carriedOf(search: string): Partial<Facts> | undefined {
  const q = new URLSearchParams(search);
  if (q.get('example') !== ID) return undefined;
  const at = (k: string, re: RegExp) => { const v = q.get(k); return v !== null && re.test(v) ? Number(v) : undefined; };
  const amount = at('amount', /^\d{1,12}$/), rate = at('rate', /^\d{1,2}(\.\d{1,2})?$/), tenure = at('tenure', /^\d{1,3}$/), holiday = at('holiday', /^\d{1,2}$/), treat = q.get('holidayInterest');
  const when = at('prepayAt', /^\d{1,3}$/), lump = at('prepay', /^\d{1,12}$/), then = q.get('then');
  return {
    ...(amount ? { amount: inr(amount) } : {}), ...(rate ? { rate: String(rate) } : {}),
    ...(tenure && tenure > (holiday ?? 0) ? { tenure: String(tenure), ...(holiday !== undefined ? { holiday: String(holiday) } : {}) } : {}),
    ...(when && lump && tenure && when < tenure && (then === 'sooner' || then === 'smaller') ? { prepay: [{ at: String(when), amount: inr(lump), then }] } : {}),
    ...(treat === 'paid' || treat === 'added' ? { holidayInterest: treat } : {}),
  };
}
