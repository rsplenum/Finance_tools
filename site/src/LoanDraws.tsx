/**
 * DSCR8f: a term loan drawn in stages inside its holiday (DSCR8c Q5, A8), one shared part for the DSCR and the project
 * report: each later draw its month and share in %, the first draw what the later ones leave. The engine reads the draws
 * (`draws` in engine/loan.ts) and says what it still needs; this part only asks.
 */
import { parseAmount, parseMonth } from '../../engine/parse';
import { BUTTON, HINT, TextField } from './fields';
import { misread } from './words';

export interface DrawText { month: string; pct: string }

export const DRAW_WORDS = {
  draws: 'Disbursed in stages',
  once: 'Taken as disbursed in full in the first month. Add a later disbursement if it comes in stages.',
  rest: 'The first disbursement is the balance after the later ones.',
  month: (n: number) => `Month of disbursement ${n}`, monthHint: 'Within the moratorium, like 2026-08.', pct: 'Share of the loan, %',
  add: 'Add a later disbursement', remove: 'Remove the last disbursement',
};

const pctOf = (t: string) => (t.trim() ? parseAmount(t.replace(/%\s*$/, ''), false) : undefined);
const notUnderstood = (text: string, read: (t: string) => unknown, line: string) => (text.trim() && read(text) === undefined ? line : undefined);

/** The draws typed, as the engine takes them; a month or share not understood stays unread, and the engine asks for it. */
export const drawsOf = (draws?: DrawText[]) => (draws?.length ? draws.map((d) => ({ month: parseMonth(d.month) ?? '', pct: pctOf(d.pct) ?? NaN })) : undefined);

export function LoanDraws({ draws = [], onChange, class: cls = 'mt-4' }: { draws?: DrawText[]; onChange: (d: DrawText[] | undefined) => void; class?: string }) {
  const D = DRAW_WORDS, setDraw = (i: number, k: keyof DrawText) => (v: string) => onChange(draws.map((d, j) => (j === i ? { ...d, [k]: v } : d)));
  return <fieldset id="fld-draws" data-testid="draws" class={cls}>
    <legend class="text-sm font-medium text-ink">{D.draws}</legend>
    <p class={`mt-1 ${HINT}`}>{draws.length ? D.rest : D.once}</p>
    {draws.map((d, i) => <div key={i} class="mt-3 grid items-end gap-3 sm:grid-cols-2">
      <TextField id={`fld-draw-month-${i + 1}`} type="month" label={D.month(i + 2)} hint={D.monthHint} value={d.month}
        onCommit={setDraw(i, 'month')} said={notUnderstood(d.month, parseMonth, misread.month('the month of this disbursement', '2026-08 or Aug 2026'))} />
      <TextField id={`fld-draw-pct-${i + 1}`} label={D.pct} unit="%" inputMode="decimal" value={d.pct}
        onCommit={setDraw(i, 'pct')} said={notUnderstood(d.pct, pctOf, misread.percent('this disbursement’s share of the loan', '40'))} />
    </div>)}
    <div class="mt-3 flex flex-wrap gap-2">
      <button type="button" data-testid="add-draw" class={BUTTON} onClick={() => onChange([...draws, { month: '', pct: '' }])}>{D.add}</button>
      {draws.length > 0 && <button type="button" data-testid="remove-draw" class={BUTTON} onClick={() => onChange(draws.length > 1 ? draws.slice(0, -1) : undefined)}>{D.remove}</button>}
    </div>
  </fieldset>;
}
