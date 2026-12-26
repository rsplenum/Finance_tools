/**
 * The project report's linked fields on the page (MODE3c, D-UX-435; the DSCR's `dscr/Misfits.tsx` the pattern): a loan term
 * the borrower typed that a later answer left behind (a holiday ending before the first sale, a repayment outside its
 * band or past the longest), said on the loan step with one tap that puts a fitting term in, and
 * all of them together on Your report with one tap for all. Never enforced: the report uses them as typed.
 */
import type { ReportMisfit } from '../../../engine/report-links';
import { LINK_BUTTON } from '../fields';
import { takeReportMisfit, takeReportMisfitAlt, type ReportState } from './model';

type Update = (f: (s: ReportState) => ReportState) => void;

/** One misfit, under the terms it belongs to: why it no longer fits, and the tap that fixes it. */
export function MisfitNote({ m, update }: { m: ReportMisfit; update: Update }) {
  return <div role="status" data-testid={`rep-misfit-${m.field}`} class="mt-4 max-w-prose border-l-2 border-warn pl-3 text-sm">
    <p class="font-medium text-ink">{m.what}</p>
    <p class="mt-1 text-pretty text-ink-muted">{m.why}</p>
    <div class="mt-2 flex flex-wrap gap-2">
    {m.take && <button type="button" data-testid={`rep-misfit-${m.field}-take`} class={LINK_BUTTON} onClick={() => update((s) => takeReportMisfit(s, m))}>{m.takeText}</button>}
    {m.alt && <button type="button" data-testid={`rep-misfit-${m.field}-alt`} class={LINK_BUTTON} onClick={() => update((s) => takeReportMisfitAlt(s, m))}>{m.alt.takeText}</button>}
    </div>
  </div>;
}

/** Every misfit on Your report, in both ways, with one tap to take every fix. */
export function Misfits({ ms, update }: { ms: ReportMisfit[]; update: Update }) {
  if (!ms.length) return null;
  const n = ms.length, taking = ms.filter((m) => m.take);
  return <div data-testid="rep-misfits" class="mt-8 max-w-[44rem]">
    <h3 class="text-base font-semibold text-ink">{n === 1 ? 'One of your loan terms no longer fits the rest' : `${n} of your loan terms no longer fit the rest`}</h3>
    <p class="mt-1 text-sm text-ink-muted">The report uses them as entered. Take the fitting term if you wish.</p>
    {ms.map((m) => <MisfitNote key={m.field} m={m} update={update} />)}
    {taking.length > 1 && <button type="button" data-testid="rep-misfits-all" class={`mt-4 ${LINK_BUTTON}`} onClick={() => update((s) => taking.reduce(takeReportMisfit, s))}>Take all {taking.length}</button>}
  </div>;
}
