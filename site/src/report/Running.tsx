/**
 * An expansion's loans already running (O3): none, or a card each by its terms, the DSCR's own cards (LoansAsk). Never
 * read as none while unanswered (CLAUDE.md 14). A yearly figure kept from before is named, never converted.
 */
import { useState } from 'preact/hooks';
import { LoansAsk } from '../dscr/LoanAsk';
import type { LoanCard } from '../dscr/worked';
import { QUIET } from '../worked/parts';

const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

export function RunningLoans({ running, kept, onDone }: { running?: LoanCard[]; kept?: string; onDone: (cards: LoanCard[]) => void }) {
  const [open, setOpen] = useState(running === undefined);
  const asking = open || running === undefined;
  return <section id="fld-running" tabIndex={-1} data-testid="rep-running" aria-labelledby="fld-running-h" class="mt-4 grid gap-3 @md:col-span-2">
    <h3 id="fld-running-h" class="text-base font-semibold text-ink">Existing loans</h3>
    {asking ? <>
      <p class="text-sm text-ink-muted">Each term loan the business is repaying today, on its own terms: its interest is charged to profit before tax, and its instalments count in the DSCR until it ends.
        {kept?.trim() ? ` You gave ₹${kept} per year of instalments before; give each loan here instead.` : ''}</p>
      <LoansAsk cards={running ?? []} now={thisMonth()} label="Keep these loans" onDone={(cards) => { setOpen(false); onDone(cards); }} />
    </> : <p data-testid="rep-running-read" class="flex flex-wrap items-center gap-x-2 text-ink">
      {(running as LoanCard[]).length ? `${(running as LoanCard[]).length === 1 ? 'One loan' : `${(running as LoanCard[]).length} loans`} already running, by ${(running as LoanCard[]).length === 1 ? 'its' : 'their'} terms` : 'None'}
      <button type="button" data-testid="rep-running-change" class={QUIET} onClick={() => setOpen(true)}>Change</button>
    </p>}
  </section>;
}
