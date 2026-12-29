/**
 * The report's answers so far (UX1b for the report; `docs/DESIGN.md`, "The three moments", 2): what the borrower typed or
 * picked, grouped by the step it was asked in, each row a way back to its box. Under the step in hand on the still screen,
 * as the DSCR, estimate, CMA and eligibility show theirs. Only what was given shows: nothing here is worked out or assumed.
 */
import { parseMonth } from '../../../engine/parse';
import { monthText } from '../dscr/model';
import type { AnswerGroup } from '../Fold';
import { HEADS } from '../../../engine/report';
import { ruledOut } from './choices';
import { stepOfBox } from './steps';
import { employeesOf, guarantorOf, offersOf, offersText, otherName, otherText, paperLabel, papersOffered, quotesOf } from './offers';
import { rateText, tenureText, AREA_CHOICES, ACTIVITY_CHOICES, BORROWER_CHOICES, KIND_CHOICES, PURPOSE_CHOICES, activityOf, costLabel, factsOf, CATEGORY_CHOICES, REPAYMENT_CHOICES, SCHEME_CHOICES, WC_CHOICES, wcByOf, fixedMonthText, lineWord, tidyAmount, tidyPlain, type ReportState } from './model';

type Row = AnswerGroup['rows'][number];
const rupees = (t: string | undefined) => (t?.trim() ? `₹${tidyAmount(t.trim())}` : undefined);
const plain = (t: string | undefined, unit = '') => (t?.trim() ? `${t.trim()}${unit}` : undefined);
/** A typed rate, share or count of months, read back to two decimals at most (UX-77.1). */
const figure = (t: string | undefined, unit = '') => (t?.trim() ? `${tidyPlain(t)}${unit}` : undefined);
const picked = <T extends string>(list: { value: T; label: string }[], v: T | undefined) => (v ? list.find((o) => o.value === v)?.label : undefined);
const row = (label: string, value: string | undefined, id: string): Row | undefined => (value ? [label, value, id] : undefined);
const kept = (rows: (Row | undefined)[]) => rows.filter((r): r is Row => !!r);

/** The rows each step holds, by the step's id (steps.ts, by the box each answer is typed in); a step with nothing given has none. */
export function answerRows(s: ReportState): Record<string, Row[]> {
  const out: Record<string, Row[]> = {};
  for (const r of Object.values(rowsOf(s)).flat()) (out[stepOfBox(r[2] ?? '', s)] ??= []).push(r);
  return out;
}

function rowsOf(s: ReportState): Record<string, Row[]> {
  const f = factsOf(s), l = s.loan, fixed = fixedMonthText(s);
  // Worked out for them until they choose otherwise: read back once the cost it belongs to has been begun.
  const wcBy = s.wcBy ?? (s.wcLimit.trim() || Object.values(s.cost).some((c) => c.trim()) ? wcByOf(s) : undefined);
  const sales = s.salesBy === 'typed' ? kept([row('Sales in a full first year', rupees(s.sales), 'fld-sales'), row('Annual sales growth', figure(s.salesGrowth, '%'), 'fld-salesGrowth')])
    : kept([
      ...(s.salesBy === 'expansion' ? [row('Existing sales in a full first year', rupees(s.sales), 'fld-sales')] : []),
      ...s.products.flatMap((p, k) => [
        row(p.name.trim() || `${lineWord(s)} ${k + 1}`, p.units.trim() && p.price.trim() ? `${tidyPlain(p.units, true)} per month at ₹${tidyAmount(p.price.trim())}` : p.units.trim() ? `${tidyPlain(p.units, true)} per month` : rupees(p.price), `fld-product-${k}-${p.units.trim() ? 'units' : 'price'}`),
      ]),
    ]);
  return {
    business: kept([
      row('Borrower', picked(BORROWER_CHOICES, s.borrower), `fld-borrower-${s.borrower}`),
      row('Purpose of the report', picked(PURPOSE_CHOICES, s.purpose), `fld-purpose-${s.purpose}`), row('Type of business', picked(KIND_CHOICES, s.kind), `fld-kind-${s.kind}`),
      row('Business name', plain(f.name), 'fld-rep-name'), row('Activity', plain(f.activity), 'fld-rep-activity'), row('Address', plain(f.address), 'fld-rep-address'),
    ]),
    // In the words of the kind of business; a head its choices rule out (a trader's machinery) is not read back (REPORT9).
    cost: kept(HEADS.filter((h) => !(h.id === 'machinery' && ruledOut(s).has('machinery'))).map((h) => row(costLabel(s, h), rupees(s.cost[h.id]), `fld-cost-${h.id}`))
      .concat(ruledOut(s).has('machinery') ? [] : [row('Commercial vehicles', rupees(s.vehicles ?? ''), 'fld-vehicles'),
        row('Quotations', quotesOf(s).length ? String(quotesOf(s).length) : undefined, 'fld-quotes')])),
    loan: kept([
      row('Scheme', s.scheme === 'other' && otherName(s) ? otherName(s) : s.scheme ? picked(SCHEME_CHOICES, s.scheme) : undefined, `fld-scheme-${s.scheme}`),
      ...(s.scheme === 'pmegp' ? [row('Category', picked(CATEGORY_CHOICES, s.category), `fld-category-${s.category}`), row('Location', picked(AREA_CHOICES, s.area), `fld-area-${s.area}`),
        row('Activity', picked(ACTIVITY_CHOICES, activityOf(s)), `fld-activity-${activityOf(s)}`)] : []),
      ...(s.scheme === 'pmfme' ? [row('District', [s.district?.trim(), s.state].filter(Boolean).join(', ') || undefined, s.state ? 'fld-odop-state' : 'fld-district'), row('ODOP product', s.odopProduct?.trim() || undefined, s.state ? 'fld-odop-state' : 'fld-odop-product')] : []),
      row('Term loan', rupees(l.amount), 'fld-tl-amount'),
      ...(ruledOut(s).has('subsidy') ? [] : [row('Capital subsidy', rupees(s.scheme === 'other' ? otherText(s) : s.subsidy), 'fld-subsidy')]), row('Unsecured loans', rupees(s.unsecured), 'fld-unsecured'),
      row('Interest rate', l.ratePct.trim() ? figure(l.ratePct, '% p.a.') : l.amount.trim() ? `${rateText(s)}% p.a., suggested` : undefined, 'fld-tl-rate'),
      row('Moratorium', figure(l.moratoriumMonths, ' months'), 'fld-tl-moratorium'),
      row('Total loan tenure (including moratorium)', figure(tenureText(s), ' months'), 'fld-tenure'),
      row('Repayment method', picked(REPAYMENT_CHOICES, l.repayment), `fld-tl-repayment-${l.repayment}`),
      ...(l.draws?.length && !ruledOut(s).has('holidayInterest') ? [row('Disbursement of the loan', `In ${l.draws.length + 1} stages`, 'fld-draws')] : []),
      ...(s.scheme === 'mudra' ? [] : [row('Collateral security', offersText(s), 'fld-security'),
        ...(offersOf(s).includes('property') ? [row('Value of property', rupees(s.collateral), 'fld-collateral')] : []),
        ...papersOffered(s).map((k) => row(paperLabel(k), rupees(s.paperValues?.[k] ?? ''), `fld-paper-${k}`)),
        ...(guarantorOf(s) ? [row('Guarantor', plain(s.guarantor ?? ''), 'fld-guarantor')] : [])]),
      row('Working capital', picked(WC_CHOICES, wcBy), `fld-wcBy-${wcBy}`), row('Limit applied for', rupees(s.wcLimit), 'fld-wcLimit'),
    ]),
    sales: kept([
      ...sales,
      row('Sales start', s.sellFrom?.trim() ? (parseMonth(s.sellFrom) ? monthText(parseMonth(s.sellFrom) as string) : s.sellFrom.trim()) : undefined, 'fld-sellFrom'),
      row('Variable costs', figure(s.variablePct, '% of sales'), 'fld-variablePct'),
      row('Fixed costs', fixed.trim() ? `${rupees(fixed)} per month` : undefined, 'fld-fixedMonth'),
      row('Number of employees', employeesOf(s) === undefined ? undefined : String(employeesOf(s)), 'fld-employees'),
      ...(s.borrower === 'proprietor' ? [row('Monthly drawings', rupees(s.drawings ?? ''), 'fld-drawings')] : []),
    ]),
    // The cover, asked with the write-up (POL7).
    words: kept([
      row('Lender', plain(f.lender), 'fld-rep-lender'), row('Prepared by', plain(f.preparedBy), 'fld-rep-preparedBy'),
    ]),
  };
}

/** The groups under the step in hand: every other step with an answer, the newest step first, named by `names`. */
export function answersSoFar(s: ReportState, names: Record<string, string>, here: string): AnswerGroup[] {
  const rows = answerRows(s);
  return Object.keys(names).filter((id) => id !== here && rows[id]?.length).map((id) => ({ title: names[id], rows: rows[id] })).reverse();
}
