/**
 * T6 (LAW1c): sums due to the government, a bank or the staff (GST, PF, a bonus, a bank's interest) unpaid at the return's
 * date are deducted only in the year paid (s.43B of the 1961 Act; engine/data/tax.json). One sum, the year it is for and the
 * year it is paid, the same three answers under More options in the DSCR, the project report, the CMA and the projections,
 * read by one parser into the engine's `Dues` and added back by the one shared `duesAddBack` (engine/tax.ts). Left blank, the
 * stated assumption `taxedAsBooked` stands (engine/data/defaults.json), so the default path's count never moves (rule 17).
 */
import { parseAmount } from '../../engine/parse';
import { DUES_LATER } from '../../engine/tax';
import { inr } from '../../engine/util';
import { duesWrong, type DuesText } from './dues-in';
import { SelectField, TextField } from './fields';
import { misread, SHARED } from './words';

const tidy = (t: string) => { const n = parseAmount(t); return n === undefined ? t : inr(n, Number.isInteger(n) ? 0 : 2); };

/** The three answers. `years` are the years the dues may be for (the books' year may lead them); the year paid offers the
 * later ones and "after these years". `id` prefixes each box (`${id}-amount`, `${id}-owed`, `${id}-paid`). */
export function DuesBoxes(p: { id: string; value?: DuesText; years: string[]; onChange: (set: (t: DuesText) => DuesText) => void; class?: string; /** Blank counts as nil and says so in the box (the project report's Expert). */ nil?: boolean }) {
  const v = p.value ?? {}, bad = duesWrong(v);
  const later = p.years.filter((fy) => !v.owed || fy > v.owed);
  const paidBad = !!v.owed && !!v.paid && v.paid !== DUES_LATER && v.paid <= v.owed;
  return <fieldset data-testid={p.id} class={p.class ?? 'mt-6'}>
    <legend class="font-medium text-ink">{SHARED.dues}</legend>
    <p class="mt-1 text-sm text-ink-muted">{SHARED.duesHint}</p>
    <div class="mt-2 grid gap-x-4 sm:grid-cols-3">
      <TextField id={`${p.id}-amount`} label={SHARED.duesAmount} unit="₹" inputMode="decimal" value={v.amount ?? ''} tidy={tidy} {...(p.nil ? { pro: true, byDefault: '0', keepBlank: true } : {})}
        invalid={bad} said={bad ? misread.amount('the amount unpaid', '2,00,000 or 2 L') : undefined} onCommit={(amount) => p.onChange((x) => ({ ...x, amount }))} />
      <SelectField id={`${p.id}-owed`} label={SHARED.duesOwed} value={v.owed ?? ''} placeholder="Choose"
        options={p.years.map((fy) => ({ value: fy, label: fy }))} onChange={(owed) => p.onChange((x) => ({ ...x, owed }))} />
      <SelectField id={`${p.id}-paid`} label={SHARED.duesPaid} value={v.paid ?? ''} placeholder="Choose" invalid={paidBad}
        options={[...later.map((fy) => ({ value: fy, label: fy })), { value: DUES_LATER, label: SHARED.duesLater }]}
        onChange={(paid) => p.onChange((x) => ({ ...x, paid }))} />
    </div>
  </fieldset>;
}
