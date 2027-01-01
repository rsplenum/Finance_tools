import DATA from './data/sense.json';
import { parseAmount } from './parse';
import { REPO, underRepo } from './repo-rate';
import { SQFT_PER_SQM } from './units';
import { inr, lakhCrore } from './util';

/**
 * What a typed figure says at its box, as it is typed (EDGE2, ledger UX-49.2). Pure: the site only shows it.
 * `wrong`: the figure cannot be (a tenure of nil, half a floor), said in red. `check`: the figure is possible but
 * far from any likely case, said kindly with the likely slip; it never blocks. Never a figure changed or filled in
 * (rule 14): the slip is said, and the borrower types it.
 */
export type SenseKind =
  | 'amount' // any rupee figure; may be a loss, so a minus is not wrong
  | 'big' // sales, a cost, a loan or a value: a few rupees is lakh left off
  | 'positive' // a rupee figure that cannot be nil or below (a loan asked)
  | 'rate' // an interest rate, % a year
  | 'loanRate' // a bank loan's rate, % a year: asked about once under RBI's repo rate
  | 'growth' // a rise or fall, % a year
  | 'share' // a part of a whole, 0 to 100%
  | 'months' // a tenure in months
  | 'years' // a tenure in years
  | 'holiday' // months before the first instalment
  | 'count' // a whole number of things
  | 'sqft'; // a built-up area in sq ft

export interface Sense { level: 'wrong' | 'check'; text: string }

const D = DATA as unknown as {
  most: { value: number }; smallBig: { value: number }; rate: { usual: [number, number] }; monthRate: { below: number };
  growth: { most: number }; tenureMonths: { most: number; few: number }; tenureYears: { most: number }; holiday: { most: number };
  areaSqft: { least: number; most: number }; share: { most: number };
};
export const SENSE = D;

const n2 = (x: number) => String(+x.toFixed(2));
const wrong = (text: string): Sense => ({ level: 'wrong', text });
const check = (text: string): Sense => ({ level: 'check', text });

/** A whole number read from the box's text, or a decimal said as one (counts are never rounded silently). */
function wholeOf(v: number, what: string): Sense | undefined {
  if (v < 0) return wrong(`${what} cannot be below zero.`);
  if (!Number.isInteger(v)) return wrong(`${what} is a whole number: type ${Math.floor(v)} or ${Math.ceil(v)}.`);
  return undefined;
}

/** The likely slip of a dropped decimal point: the first of v/10, v/100, v/1000 inside [lo, hi). */
const dropped = (v: number, lo: number, hi: number) => [10, 100, 1000].map((k) => v / k).find((x) => x >= lo && x < hi);

/**
 * What to say of `text` typed in a box of this kind; undefined when there is nothing to say (blank, not a figure,
 * or a likely case). A text the box cannot read is the box's own business (its misread line, site/src/words.ts), never said here.
 */
export function senseOf(kind: SenseKind, text: string): Sense | undefined {
  const t = text.trim();
  if (!t) return undefined;
  // A tenure typed with its unit ("7 years", "84 months") is checked as the figure it comes to in the box's own unit;
  // whether the box reads the words is its own business (its misread line).
  const unit = /^(\d+(?:\.\d+)?)\s*(years?|yrs?|months?|mths?|mos?)$/.exec(t.toLowerCase());
  const tenure = kind === 'months' || kind === 'years' || kind === 'holiday';
  const money = kind === 'amount' || kind === 'big' || kind === 'positive';
  const v = unit && tenure ? Number(unit[1]) * (/^y/.test(unit[2]) ? (kind === 'years' ? 1 : 12) : kind === 'years' ? 1 / 12 : 1) : parseAmount(t, money);
  if (v === undefined || !Number.isFinite(v)) return undefined;

  if (money) {
    if (Math.abs(v) >= D.most.value) return check(`${lakhCrore(v)} is past ₹10 lakh crore: check the zeros.`);
    if (kind === 'positive' && v <= 0) return wrong(v === 0 ? 'The loan amount cannot be zero: type the amount applied for.' : 'This cannot be below zero.');
    if (kind !== 'amount' && v < 0) return wrong('This cannot be below zero.');
    if (kind !== 'amount' && v > 0 && v < D.smallBig.value)
      return check(`₹${n2(v)} is very small for this. If you meant ${n2(v)} lakh, type ${n2(v)} L; for crore, ${n2(v)} Cr.`);
    return undefined;
  }
  switch (kind) {
    case 'loanRate':
      return senseOf('rate', text) ?? (v < REPO.pct ? check(underRepo('Interest rate', v).text) : undefined);
    case 'rate': {
      const [lo, hi] = D.rate.usual;
      if (v < 0) return wrong('A rate cannot be below zero.');
      if (v === 0) return check('A rate of zero means a loan with no interest. If that is right, leave it; if not, type the rate.');
      if (v >= hi) {
        const s = dropped(v, lo, hi);
        return check(`${n2(v)}% per year is far above any bank's rate.${s !== undefined ? ` If you meant ${n2(s)}%, type ${n2(s)}.` : ' Check the figure.'}`);
      }
      if (v < 0.5) return check(`${n2(v)}% per year is very low. If you meant ${n2(v * 100)}%, type ${n2(v * 100)}.`);
      if (v < D.monthRate.below) return check(`${n2(v)}% per year is very low. If that is the rate per month, the year's rate is ${n2(v * 12)}%: type ${n2(v * 12)}.`);
      return undefined;
    }
    case 'growth':
      if (v <= -100) return wrong('A fall of 100% or more leaves nothing: type a smaller fall.');
      if (v > D.growth.most) return check(`A rise of ${n2(v)}% per year more than doubles every year. Check it is a percentage, not the figure itself.`);
      return undefined;
    case 'share':
      if (v < 0) return wrong('This cannot be below zero.');
      if (v > D.share.most) return wrong(`A part cannot be more than the whole: type a figure up to ${D.share.most}.`);
      return undefined;
    case 'months': {
      const w = wholeOf(v, 'A tenure in months');
      if (w) return w;
      if (v === 0) return wrong('The tenure cannot be zero: type the tenure in months.');
      if (v > D.tenureMonths.most) return check(`${v} months is ${n2(v / 12)} years, longer than loans run. Check the figure.`);
      if (v < D.tenureMonths.few) return check(`${v} months is under a year. If you meant ${v} years, type ${v * 12}.`);
      return undefined;
    }
    case 'years':
      if (v < 0) return wrong('A tenure cannot be below zero.');
      if (v === 0) return wrong('The tenure cannot be zero: type the tenure in years.');
      if (v > D.tenureYears.most) return check(`${n2(v)} years is longer than loans run. If you meant ${n2(v)} months, type ${n2(v / 12)}.`);
      return undefined;
    case 'holiday': {
      const w = wholeOf(v, 'A moratorium in months');
      if (w) return w;
      if (v > D.holiday.most) return check(`With a moratorium of ${v} months, the first instalment falls in month ${v + 1}, ${v % 12 ? `after ${Math.floor(v / 12)} years and ${v % 12} month${v % 12 === 1 ? '' : 's'}` : `after ${v / 12} years`}. If you meant ${v} days, type ${Math.max(1, Math.round(v / 30))}.`);
      return undefined;
    }
    case 'count':
      return wholeOf(v, 'This');
    case 'sqft':
      if (v <= 0) return wrong('An area must be more than zero.');
      if (v < D.areaSqft.least) return check(`${n2(v)} sq ft is smaller than one room. If you meant ${n2(v)} sq m, that is ${inr(v * SQFT_PER_SQM)} sq ft: choose sq m.`);
      if (v > D.areaSqft.most) return check(`${inr(v)} sq ft is a large building, not a home. Check the zeros.`);
      return undefined;
  }
  return undefined;
}

