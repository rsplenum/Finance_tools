/**
 * The home loan a salary supports beside RBI's ceiling on the home (AIO3, /eligibility/by-salary/): the income's limit at a
 * FOIR, or at the stated rule for living costs (`keepOf`) when no FOIR is given; the property's limit at RBI's loan-to-value
 * bands; the lower of the two. The amounts are `homeSliderAnswer`'s, itself worked two ways; the room left for the new EMI is
 * checked here against the plain subtraction. Pure, no DOM.
 */
import { homeSliderAnswer, type HomeSliderIn } from './home-sliders';
import { keepOf } from './eligibility';

export interface SalaryHomeIn { net: number; co: number; running: number; ratePct: number; years: number; value: number; /** A lender's FOIR; the stated living-costs rule when absent. */ foirPct?: number }
export interface SalaryHome {
  income: number; keep: number; /** What the income leaves for the new EMI a month; nil or below means no loan. */ room: number;
  foirPct: number; bySalary: number; byRbi: number; /** RBI's band for the loan (%). */ rbiPct: number;
  loan: number; emi: number; interest: number; /** All EMIs, the new one with the running ones, as a share of income (%). */ usedPct: number;
  /** The buyer's own money towards the price, before stamp duty and registration. */ own: number;
  sets: 'salary' | 'property' | 'none'; /** The case as the full calculator's link reads it. */ link: HomeSliderIn;
}

export function salaryHome(x: SalaryHomeIn): SalaryHome | undefined {
  const income = x.net + x.co;
  if (!Object.values(x).every((v) => v === undefined || Number.isFinite(v)) || !(x.net >= 0) || !(x.co >= 0) || !(income > 0)) return undefined;
  const keep = x.foirPct === undefined ? keepOf(income) : income * (1 - x.foirPct / 100), foirPct = x.foirPct ?? ((income - keep) / income) * 100;
  const link: HomeSliderIn = { monthly: income, years: x.years, ratePct: x.ratePct, foirPct, otherEmi: x.running, value: x.value, down: 0 };
  const a = homeSliderAnswer(link);
  if (!a) return undefined;
  const room = income - keep - x.running;
  if (a.loan > 0 && a.sets === 'salary' && a.emi > room + 1) return undefined;
  return { income, keep, room, foirPct, bySalary: a.bySalary, byRbi: a.byRbi, rbiPct: a.rbiPct, loan: a.loan, emi: a.emi, interest: a.interest,
    usedPct: ((a.emi + x.running) * 100) / income, own: x.value - a.loan, sets: a.loan <= 0 ? 'none' : a.bySalary <= a.byRbi ? 'salary' : 'property', link: { ...link, down: x.value - a.loan } };
}
