/**
 * DSCR8f: a term loan drawn in stages inside its holiday (DSCR8c Q5, A8), one shared part for the DSCR and the project
 * report: each later draw its month and share in %, the first draw what the later ones leave. The engine reads the draws
 * (`draws` in engine/loan.ts) and says what it still needs; this part only asks.
 */
import { useRef } from 'preact/hooks';
import { releaseAmount, releaseShare } from '../../engine/loan';
import { parseAmount, parseMonth } from '../../engine/parse';
import { inr } from '../../engine/util';
import { BUTTON, Choice, HINT, TextField } from './fields';
import { misread } from './words';

export interface DrawText { month: string; pct: string; /** What the bank waits for before it pays this part (PR-12), for the paper. */ stage?: string }

export const DRAW_WORDS = {
  draws: 'How the bank releases the loan', once: 'Single lump-sum', onceHint: 'The whole loan in the first month.',
  stages: 'Released in stages', stagesHint: 'In parts, as the work is completed.',
  rest: (left?: string) => left ? `First release: the rest of the loan, ${left}.` : 'First release: the loan less the later releases.',
  part: (n: number) => `Release ${n}`, month: 'Month', monthHint: 'Within the moratorium.', pct: 'Share of the loan (%)', either: 'Amount (% or ₹)', eitherHint: '40 for 40%, or 20 L.',
  stage: 'Milestone', stageHint: 'Like “Machinery delivered”.',
  add: 'Add a release', remove: 'Remove the last release',
};

/** The share typed: 40 or 40%; with the loan known, a rupee amount too (20 L), as its share of that loan. */
const pctOf = (t: string, loan?: number) => {
  if (!t.trim()) return undefined;
  const pct = /%\s*$/.test(t), n = parseAmount(t.replace(/%\s*$/, ''), !pct && loan !== undefined);
  return n !== undefined && !pct && n > 100 && loan ? releaseShare(n, loan) : n;
};
const notUnderstood = (text: string, read: (t: string) => unknown, line: string) => (text.trim() && read(text) === undefined ? line : undefined);
const two = (n: number) => `${+n.toFixed(2)}%`, rs = (n: number) => `₹${inr(Math.round(n), 0)}`;

/** The draws typed, as the engine takes them; a month or share not understood stays unread, and the engine asks for it. */
export const drawsOf = (draws?: DrawText[], loan?: number) => (draws?.length ? draws.map((d) => ({ month: parseMonth(d.month) ?? '', pct: pctOf(d.pct, loan) ?? NaN })) : undefined);

/** The releases when the loan itself changes: one typed in rupees keeps its share of the loan, in rupees; a share stands. */
export const drawsAt = (draws: DrawText[] | undefined, was?: number, now?: number) => draws?.map((d) => {
  const n = /%\s*$/.test(d.pct) ? undefined : parseAmount(d.pct);
  return n !== undefined && n > 100 && was && now ? { ...d, pct: inr(Math.round(releaseAmount(releaseShare(n, was), now)), 0) } : d;
});

/** `loan`: the loan's amount, so a release may be given in rupees and says both; `stage`: asks the milestone the paper prints. */
export function LoanDraws({ draws = [], onChange, class: cls = 'mt-4', loan, stage }: { draws?: DrawText[]; onChange: (d: DrawText[] | undefined) => void; class?: string; loan?: number; stage?: boolean }) {
  const D = DRAW_WORDS, setDraw = (i: number, k: keyof DrawText) => (v: string) => onChange(draws.map((d, j) => (j === i ? { ...d, [k]: v } : d)));
  // Back to one sum and to stages again, the stages typed are still there.
  const kept = useRef<DrawText[]>(), read = (t: string) => pctOf(t, loan);
  const shares = draws.map((d) => read(d.pct)), later = shares.reduce<number>((a, b) => a + (b ?? 0), 0), left = shares.length && shares.every((x) => x !== undefined) && later < 100 ? 100 - later : undefined;
  return <div id="fld-draws" data-testid="draws" class={cls}>
    <Choice name="fld-draws-by" legend={D.draws} value={draws.length ? 'stages' : 'once'} columns
      options={[{ value: 'once', label: D.once, hint: D.onceHint }, { value: 'stages', label: D.stages, hint: D.stagesHint }]}
      onChange={(v) => { if (v === 'once') { kept.current = draws; onChange(undefined); } else if (!draws.length) onChange(kept.current?.length ? kept.current : [{ month: '', pct: '' }]); }} />
    {draws.length > 0 && <>
      <p data-testid="draws-rest" class={`mt-3 ${HINT}`}>{D.rest(left === undefined ? undefined : `${two(left)}${loan ? `, ${rs(releaseAmount(left, loan))}` : ''}`)}</p>
      {draws.map((d, i) => { const share = shares[i], typed = Number(d.pct.replace(/[%\s]/g, '')) === share; return <fieldset key={i} class="mt-4 border-t border-line pt-3">
        <legend class="sr-only">{D.part(i + 2)}</legend>
        <p aria-hidden="true" class="text-sm font-medium text-ink">{D.part(i + 2)}</p>
        <div class={`mt-2 grid gap-4 ${stage ? 'grid-cols-2 @2xl:grid-cols-[1fr_1fr_1.4fr]' : 'grid-cols-2'}`}>
          <TextField id={`fld-draw-month-${i + 1}`} type="month" label={D.month} hint={D.monthHint} value={d.month}
            onCommit={setDraw(i, 'month')} said={notUnderstood(d.month, parseMonth, misread.month('the month of this release', '08-2027 or Aug 2027'))} />
          <TextField id={`fld-draw-pct-${i + 1}`} label={loan ? D.either : D.pct} unit={loan ? undefined : '%'} inputMode={loan ? 'text' : 'decimal'} value={d.pct}
            hint={loan ? (share === undefined ? D.eitherHint : typed ? rs(releaseAmount(share, loan)) : `${two(share)} of the loan`) : undefined}
            onCommit={setDraw(i, 'pct')} said={notUnderstood(d.pct, read, misread.percent('this release’s share of the loan', '40'))} />
          {stage && <TextField class="col-span-2 @2xl:col-span-1" id={`fld-draw-stage-${i + 1}`} label={D.stage} hint={d.stage?.trim() ? undefined : D.stageHint} value={d.stage ?? ''} onCommit={setDraw(i, 'stage')} />}
        </div>
      </fieldset>; })}
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" data-testid="add-draw" class={BUTTON} onClick={() => onChange([...draws, { month: '', pct: '' }])}>{D.add}</button>
        {draws.length > 1 && <button type="button" data-testid="remove-draw" class={BUTTON} onClick={() => onChange(draws.slice(0, -1))}>{D.remove}</button>}
      </div>
    </>}
  </div>;
}
