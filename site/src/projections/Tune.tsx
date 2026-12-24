/**
 * The projections' desk (REV43e, Rahul's UX-43d.2): the changes the check offers as upright sliders on the shared desk,
 * the score under them, every figure the engine's (desk.ts). From the figures as they stand; nothing changes until
 * "Use these changes", which puts each moved figure in its box, as a plan of the check does (with its undo).
 */
import { useMemo, useState } from 'preact/hooks';
import { BUTTON, FILLED, HINT } from '../fields';
import { Desk, DeskFold, Score, type DeskLever } from '../MakeItWork';
import type { LeverId } from '../../../engine/projections-fix';
import { projBoardOf, projDeskOf, projUseOf, type ProjLevers } from './desk';
import type { ProjState } from './model';

const NAME: Record<LeverId, string> = {
  capitalIn: 'Own capital', drawingsPct: 'Draw\u00adings', bankWc: 'Bank bor\u00adrow\u00ading', debtorDays: 'Debtor days', stockDays: 'Stock days', creditorDays: 'Cred\u00aditor days',
};
const HEAD: Record<LeverId, string> = {
  capitalIn: 'More capital brought in by the promoters this year', drawingsPct: 'A smaller share of each year’s profit drawn',
  bankWc: 'Less of the bank borrowing used', debtorDays: 'Debtors collected sooner', stockDays: 'Less stock held', creditorDays: 'Creditors paid later',
};
const DOWN = new Set<LeverId>(['drawingsPct', 'bankWc', 'debtorDays', 'stockDays']);

export function ProjTune({ s, use }: { s: ProjState; use: (changes: { id: LeverId; value: string; was: string }[]) => void }) {
  const base = useMemo(() => JSON.stringify(s), [s]);
  // The sliders stand on the figures they were moved on; a figure changed under them starts them again as typed.
  const [at, setAt] = useState<{ on: string; lv: ProjLevers }>();
  const [open, setOpen] = useState(false);
  const lv = at?.on === base ? at.lv : {};
  const d = useMemo(() => (open ? projDeskOf(s) : undefined), [open, base]);
  const b = useMemo(() => (d ? projBoardOf(d, lv) : undefined), [d, lv]);
  const levers: DeskLever[] = !d || !b ? [] : d.ids.map((id) => ({
    id, head: HEAD[id], short: NAME[id], m: b.moves[id] as NonNullable<typeof b.moves[typeof id]>, value: lv[id] ?? 0,
    set: (n: number) => setAt({ on: base, lv: { ...lv, [id]: n } }), down: DOWN.has(id), step: id === 'capitalIn' ? 10000 : 1 }));
  const moved = d ? projUseOf(d, lv) : [];
  return <DeskFold testid="proj-tune" title="Try your own changes" sub="Move capital, drawings, bank borrowing and days, and watch every benchmark." open={open} onToggle={setOpen}>
    {d && b && <>
      <p class={HINT}>Each slider moves one figure from where it stands, and the whole projection is recalculated. Nothing changes until you use them.</p>
      <Desk testid="proj-dock" pre="proj" head="Slide up for more, down for less." groups={[{ id: 'borrower', name: 'Yours to change', levers }]} />
      <Score pre="proj" checks={b.checks} line={b.line} ok={b.works} />
      {b.limit && <p data-testid="proj-plan-limit" class="mt-2 text-sm text-ink">The limit with these changes: <span class="font-semibold num">{b.limit}</span></p>}
      {b.steps.length > 0 && <ol data-testid="proj-plan-steps" class="mt-3 list-decimal space-y-0.5 pl-5 text-sm text-ink">{b.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
      <div class="mt-3 flex flex-wrap gap-2">
        {moved.length > 0 && <button type="button" data-testid="proj-plan-use" class={FILLED} onClick={() => { use(moved); setAt(undefined); setOpen(false); }}>Use these changes</button>}
        {moved.length > 0 && <button type="button" data-testid="proj-plan-back" class={BUTTON} onClick={() => setAt(undefined)}>Reset to your figures</button>}
      </div>
    </>}
    {open && !d && <p class={HINT}>The sliders need the books and the sales first.</p>}
  </DeskFold>;
}
