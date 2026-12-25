/**
 * The live project report's own parts on the Desk (PAPER1): what a step says beside its questions, what the answer says
 * under its verdict, why a report misses, and the saved clients. Every sentence and figure is the model's or the
 * engine's, read as the live tool reads it; nothing is worked out here.
 */
import { useEffect, useState } from 'preact/hooks';
import { ClientBand, ClientButton, useClientFor } from '../../clients/ForClient';
import { BUTTON, HINT } from '../../fields';
import { AmountBars } from '../../worked/Example';
import { overdueNote, todayIso } from '../../../../engine/review';
import { sureLower, type Marked } from '../../../../engine/sure';
import { ruledOut } from '../../report/choices';
import { MendHead } from '../../report/Mend';
import { MisfitNote } from '../../report/Misfits';
import { PeriodStrip } from '../../report/Report';
import { CGFMU, KIND_CHOICES, MUDRA, PURPOSE_CHOICES, SECURITY_CHOICES, PMEGP, PMFME, REPORT_REVIEW_BY, aboveGapView, besideLine, carryView, mendOf, mudraLine, periodLine, periodParts, preview, reportMisfitsOf,
  tidyAmount, wcByOf, workedBars, workedLine, type ReportPreview, type ReportState } from '../../report/model';
import { W } from '../../report/words';

type Update = (f: (s: ReportState) => ReportState) => void;

/** What takes a run of the report is worked once the figures rest, and shown only on the figures it was worked on. */
function useRested<T>(s: ReportState, on: boolean, make: (s: ReportState) => T): T | undefined {
  const [got, setGot] = useState<{ s: ReportState; v: T }>();
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => { try { setGot({ s, v: make(s) }); } catch { /* the step stands without it */ } }, 220);
    return () => clearTimeout(t);
  }, [s, on]);
  return on && got?.s === s ? got.v : undefined;
}

/** Beside a step's questions, by the boxes on screen: the scheme's rules, the loan's period against the lender's limits, the working-capital limit drawn. */
export function StepNotes({ keys, s, update }: { keys: string[]; s: ReportState; update: Update }) {
  const on = (...ks: string[]) => ks.some((k) => keys.includes(k));
  const loan = on('amount', 'years', 'holiday'), wc = on('wcby', 'wclimit', 'standing'), hybrid = on('security', 'collateral') && s.security === 'hybrid';
  const period = loan ? periodLine(s) : undefined, parts = loan ? periodParts(s) : undefined, misfits = loan ? reportMisfitsOf(s) : [];
  const by = wc ? wcByOf(s) : undefined, bars = wc ? workedBars(s) : undefined, worked = wc ? workedLine(s) : undefined, beside = wc ? besideLine(s) : undefined;
  const p = useRested(s, wc || hybrid, preview);
  const gap = wc && p?.aboveGap ? aboveGapView(p.aboveGap) : undefined;
  const said = bars && (worked ?? `${bars.unit} ${bars.rows.map((b) => `${b.label}: ${b.text}`).join('; ')}.`);
  const mudra = s.scheme === 'mudra' && on('scheme', 'tarun', 'amount');
  // What each choice means, said once under the choices: the one picked in ink, the rest quiet.
  const meant = on('purpose') ? { at: s.purpose as string, of: PURPOSE_CHOICES } : on('kind') ? { at: s.kind as string, of: KIND_CHOICES } : on('security') ? { at: s.security as string, of: SECURITY_CHOICES } : undefined;
  const hints = meant?.of.filter((c): c is { value: never; label: string; hint: string } => !!c.hint) ?? [];
  const any = hints.length || (on('scheme') && ruledOut(s).has('scheme:pmegp')) || on('pmegpok', 'pmfmeok') || mudra || (period && parts) || misfits.length || bars || worked || gap || (hybrid && p?.hybrid);
  if (!any) return null;
  return <div class="tw notes">
    {hints.length > 0 && <dl data-testid="rep-choice-hints" class="hints text-sm">{hints.map((c) => <div key={c.label} class={c.value === meant?.at ? 'text-ink' : 'text-ink-muted'}>
      <dt class="font-medium">{c.label}</dt><dd>{c.hint}</dd>
    </div>)}</dl>}
    {on('scheme') && ruledOut(s).has('scheme:pmegp') && <p data-testid="rep-no-pmegp" class={HINT}>{W.noPmegp}</p>}
    {on('pmegpok') && <p data-testid="rep-pmegp-rules" class={HINT}>Margin money is calculated under the scheme's 2023 guidelines: {sureLower(PMEGP as Marked)}. {overdueNote(REPORT_REVIEW_BY, todayIso())}</p>}
    {on('pmfmeok') && <p data-testid="rep-pmfme-notice" class="text-ink">{PMFME.notice}</p>}
    {mudra && <div data-testid="rep-mudra">
      <p class={HINT}>Mudra lends up to ₹{tidyAmount(String(MUDRA.mostInAll))} for the term loan and the working-capital limit together. Each bank sets its own rate. Levels: {MUDRA.levels.map((v) => `${v.label} up to ₹${tidyAmount(String(v.upTo))}`).join(', ')}.</p>
      <p data-testid="rep-mudra-level" class="mt-2 font-medium text-ink">{mudraLine(s)}</p>
      <p data-testid="rep-mudra-collateral" class={`mt-2 ${HINT}`}>No collateral needed up to ₹{tidyAmount(String(MUDRA.collateralFreeUpTo))}: {CGFMU.label.split(',')[0]} guarantees the loan for a fee of {CGFMU.ratePct}% a year. The projections count this fee as a finance cost. Apply on <a class="text-link underline underline-offset-4" href={MUDRA.apply.url} target="_blank" rel="noopener noreferrer">{MUDRA.apply.label}</a>.</p>
    </div>}
    {period && parts && <PeriodStrip parts={parts} checks={period.checks.filter((c) => c.within || !misfits.some((m) => m.field === (c.by === 'pmegp' ? 'years' : 'term')))} />}
    {misfits.map((m) => <MisfitNote key={m.field} m={m} update={update} />)}
    {hybrid && p?.hybrid && <p data-testid="rep-hybrid" aria-live="polite" class="text-sm text-ink">{p.hybrid}</p>}
    {bars && by === 'worked' ? <div data-testid="rep-worked" class="max-w-md">
      <p class="sr-only">{said}</p>
      <div aria-hidden="true"><AmountBars short unit={bars.unit} rows={bars.rows} /></div>
    </div> : worked && <p data-testid="rep-worked" class="text-ink">{worked}</p>}
    {beside && bars && <div data-testid="rep-beside" class="mt-4 max-w-md">
      <p class="sr-only">{beside}</p>
      <div aria-hidden="true"><AmountBars short unit={bars.unit} rows={bars.rows} />
        <p class="mt-2 text-ink">Your working-capital limit: ₹{tidyAmount(s.wcLimit)}.</p></div>
    </div>}
    {gap && <div data-testid="rep-above-gap-flag" class="mt-4 max-w-md">
      <AmountBars short unit={gap.unit} rows={gap.rows} />
      <p data-testid="rep-above-gap-line" class="mt-2 text-ink">{gap.line}</p>
    </div>}
  </div>;
}

/** Under the verdict: what the scheme and the guarantee add, a loss or a cash shortfall, interest before sales start, the security, and each flag. */
export function EndNotes({ s, p, update }: { s: ReportState; p: ReportPreview; update: Update }) {
  const v = !p.blocked ? p.view : undefined;
  const scheme = v?.key.filter((k) => k.note && !k.check && !/\(IRR\)$/.test(k.label)) ?? [];
  const cover = p.checks?.find((c) => c.id === 'securityCover');
  const cv = useRested(s, !!v, carryView);
  const lines: [string, string | undefined][] = [['rep-loses', p.loses], ['rep-short', p.short], ['rep-idc-ready', p.ready],
    ['rep-before-sale', reportMisfitsOf(s).some((m) => m.field === 'holiday') ? undefined : p.beforeSale], ['rep-collateral-note', cover && cover.verdict !== 'meets' ? p.collateralNote : undefined]];
  const shown = lines.filter((l): l is [string, string] => !!l[1]);
  if (!v || (!scheme.length && !shown.length && !p.flags.length && !cv?.addInterest)) return null;
  return <div class="tw notes">
    {scheme.length > 0 && <dl data-testid="rep-scheme" class="space-y-2 text-sm">{scheme.map((k) => <div key={k.label}>
      <dt class="text-ink-muted">{k.label}</dt>
      <dd class="font-medium num text-ink">{k.value}</dd>
      <dd class={HINT}>{k.note}</dd>
    </div>)}</dl>}
    {shown.map(([id, t]) => <p key={id} data-testid={id} class="text-sm text-ink">{t}</p>)}
    {cv?.addInterest && <p data-testid="rep-carry-add-interest" class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span class="text-sm text-ink">{cv.addInterest.text}</span><span class="text-sm text-ink-muted">{cv.addInterest.reach}</span>
      <button type="button" data-testid="rep-carry-use-interest" class={`ml-auto ${BUTTON}`} onClick={() => update((x) => ({ ...x, loan: { ...x.loan, holidayInterest: 'added' } }))}>{W.use}</button></p>}
    {p.flags.length > 0 && <ul data-testid="rep-flags" class="list-disc space-y-0.5 pl-5 text-sm text-warn">{p.flags.map((n) => <li key={n}>{n}</li>)}</ul>}
  </div>;
}

/** Why the report misses, on the DSCR's own chart, over the ways to make it work. */
export function Cause({ s }: { s: ReportState }) {
  const mend = useRested(s, true, mendOf);
  return mend ? <div class="tw"><MendHead v={mend} /></div> : null;
}

/** Saved clients (SUBS2), as on the live tool: the button once signed in with clients kept, and the line that says whose answers these are. */
export function Clients({ s, set, blank, off }: { s: ReportState; set: Update; blank: () => ReportState; off?: () => void }) {
  const cf = useClientFor<ReportState>('report', s, set, () => import('../../clients/map-report').then((m) => m.toReport), blank);
  if (!cf.clients?.length && !cf.client && !cf.lost) return null;
  return <div class="tw clients"><ClientButton f={cf} before={off} /><ClientBand f={cf} /></div>;
}
