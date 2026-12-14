/**
 * T13 (LAW1b; Rahul, 29-11-2026: "ask them"): a firm's partners' pay and interest, the same three boxes under More options
 * in the DSCR, the project report, the projections and the CMA, read by one parser into the engine's `Partners`. The part
 * beyond the Act's limits for each year is added back before the tax by the one shared `partnersAddBack` (engine/tax.ts).
 * Left blank, the stated assumption `taxedAsBooked` stands (engine/data/defaults.json). Shown only for a firm, so the
 * default path's count never moves (rule 17).
 */
import { parseAmount } from '../../engine/parse';
import { inr } from '../../engine/util';
import { amount, LIMIT_PCT, rate, wrong, type PartnersText } from './partners-in';
import { TextField } from './fields';
import { misread, SHARED } from './words';

const tidy = (t: string) => { const n = parseAmount(t); return n === undefined ? t : inr(n, Number.isInteger(n) ? 0 : 2); };

/** The three boxes: pay and interest in rupees a year, and the rate the deed pays the interest at. `id` prefixes each box's
 * id (`${id}-pay`, `${id}-interest`, `${id}-rate`), so each tool's needs and its sheet reach them. */
export function PartnersBoxes(p: { id: string; value?: PartnersText; onChange: (set: (t: PartnersText) => PartnersText) => void; class?: string }) {
  const v = p.value ?? {};
  const said = (t: string | undefined, read: (t?: string) => number | undefined, line: string) => (wrong(t, read) ? line : undefined);
  return <fieldset data-testid={`${p.id}`} class={p.class ?? 'mt-6'}>
    <legend class="font-medium text-ink">{SHARED.partners}</legend>
    <p class="mt-1 text-sm text-ink-muted">{SHARED.partnersHint(LIMIT_PCT)}</p>
    <div class="mt-2 grid gap-x-4 sm:grid-cols-3">
      <TextField id={`${p.id}-pay`} label={SHARED.partnersPay} unit="₹" inputMode="decimal" value={v.pay ?? ''} tidy={tidy}
        invalid={wrong(v.pay, amount)} said={said(v.pay, amount, misread.amount('the partners’ pay', '9,00,000 or 9 L'))} onCommit={(pay) => p.onChange((x) => ({ ...x, pay }))} />
      <TextField id={`${p.id}-interest`} label={SHARED.partnersInterest} unit="₹" inputMode="decimal" value={v.interest ?? ''} tidy={tidy}
        invalid={wrong(v.interest, amount)} said={said(v.interest, amount, misread.amount('the partners’ interest', '1,50,000 or 1.5 L'))} onCommit={(interest) => p.onChange((x) => ({ ...x, interest }))} />
      <TextField id={`${p.id}-rate`} label={SHARED.partnersRate} unit="%" inputMode="decimal" value={v.rate ?? ''} hint={SHARED.partnersRateHint(LIMIT_PCT)}
        invalid={wrong(v.rate, rate)} said={said(v.rate, rate, misread.percent('the interest rate', '12'))} onCommit={(r) => p.onChange((x) => ({ ...x, rate: r }))} />
    </div>
  </fieldset>;
}
