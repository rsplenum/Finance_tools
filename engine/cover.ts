/**
 * One year's cover (Gate 2, /dscr/iscr/ and /dscr/gross-and-net/, Rahul's brief of 28-12-2026). Pure, no DOM.
 *
 * `yearCover`: the interest cover (ISCR) and the debt cover (DSCR) of the same year, from the four figures a lender starts
 * with. ISCR is worked both ways lenders state it, the operating profit before depreciation (PBDIT) over the interest and
 * the operating profit after it (EBIT) over the interest. The DSCR takes tax first, on the profit after depreciation and
 * interest (never before interest), at the stated rate as a firm's (engine/tax.ts `assumedFirm`, its surcharge above ₹1 crore).
 *
 * `coverSteps`: the fall from a gross DSCR to a net one, a claim at a time: the income from outside the trade left out, the
 * year's tax and the owners' drawings taken off the cash, the EMIs of loans already running added to the debt service.
 *
 * Each figure is worked two ways and withheld (undefined) when they part. No interest means no ISCR, and no debt service
 * no DSCR: a ratio over nil is left out, never shown as 0.
 */
import { assumedFirm, taxOn } from './tax';

const ok = (...n: number[]) => n.every((x) => Number.isFinite(x) && x >= 0);
const same = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

export interface CoverIn { pbdit: number; depreciation: number; interest: number; principal: number; taxPct: number }
export interface YearCover {
  ebit: number;
  /** PBDIT ÷ interest and EBIT ÷ interest; left out in a year with no interest. */
  iscr?: number; iscrEbit?: number;
  /** Profit before tax, the tax on it and the profit after tax. */
  pbt: number; tax: number; pat: number;
  /** Profit after tax with the depreciation and the interest added back. */
  cash: number; service: number;
  /** Cash ÷ (interest + principal); left out in a year with no debt service. */
  dscr?: number;
}
export function yearCover(c: CoverIn): YearCover | undefined {
  if (!ok(c.depreciation, c.interest, c.principal, c.taxPct) || c.taxPct >= 100 || !Number.isFinite(c.pbdit)) return undefined;
  const ebit = c.pbdit - c.depreciation, pbt = ebit - c.interest, tax = taxOn(pbt, assumedFirm(c.taxPct)), pat = pbt - tax;
  const cash = pat + c.depreciation + c.interest, service = c.interest + c.principal;
  // The same cash the other way: the operating profit less the tax, since depreciation and interest go out and come back.
  if (!same(cash, c.pbdit - tax)) return undefined;
  return {
    ebit, pbt, tax, pat, cash, service,
    ...(c.interest > 0 ? { iscr: c.pbdit / c.interest, iscrEbit: ebit / c.interest } : {}),
    ...(service > 0 ? { dscr: cash / service } : {}),
  };
}

export type Claim = 'other' | 'tax' | 'drawings' | 'running';
export const CLAIMS: Claim[] = ['other', 'tax', 'drawings', 'running'];
export interface ClaimsIn {
  /** Operating profit before depreciation and interest, the trade's own. */
  pbdit: number;
  /** Income from outside the trade: interest on deposits, rent, a sale of an old machine. */
  other: number;
  /** The new loan's principal and interest due in the year. */
  service: number;
  tax: number; drawings: number;
  /** The year's EMIs on loans already running. */
  running: number;
}
export interface CoverStep { id: 'gross' | Claim; /** What this step moves, in rupees. */ moves: number; cash: number; service: number; dscr: number }
/** The gross DSCR, then the DSCR after each claim in `on`, in the order lenders take them; the last step is the net one. */
export function coverSteps(x: ClaimsIn, on: readonly Claim[] = CLAIMS): CoverStep[] | undefined {
  if (!ok(x.other, x.tax, x.drawings, x.running) || !Number.isFinite(x.pbdit) || !(x.service > 0)) return undefined;
  let cash = x.pbdit + x.other, service = x.service;
  const out: CoverStep[] = [{ id: 'gross', moves: cash, cash, service, dscr: cash / service }];
  for (const id of CLAIMS) {
    if (!on.includes(id)) continue;
    if (id === 'running') service += x.running; else cash -= x[id];
    out.push({ id, moves: x[id], cash, service, dscr: cash / service });
  }
  // Again from the ends: what stays of the income over what is due in all.
  const kept = x.pbdit + (on.includes('other') ? 0 : x.other), out2 = (on.includes('tax') ? x.tax : 0) + (on.includes('drawings') ? x.drawings : 0);
  const due = x.service + (on.includes('running') ? x.running : 0);
  return same(out[out.length - 1].dscr, (kept - out2) / due) ? out : undefined;
}
