/**
 * One book step (FLOW3, the step demo's ledger), shared by the CMA and the projections: its heads down the side and a box
 * for each year shown, the year said once over its column; on a phone each head over its boxes. The engine's subtotals
 * close the step that completes them (gross profit after the costs, net profit after interest and tax, what it owes and
 * owns, what it has), and the last says whether the two sides balance, compared, never made to balance. A box the engine
 * refuses says why under it. No figure is made here: the subtotals are the engine's (`subtotalsOf`, rule 12).
 */
import type { ComponentChildren } from 'preact';
import { CellInput } from '../fields';
import { type HeadId, type Subtotals } from '../../../engine/cma';
import { rupees as rs } from '../money';
import { headsOf, type BookStop } from './heads';
import { HEADS, tidyAmount } from './model';
import { cellSaid } from './cell-said';
import { F } from './front-words';

export interface LedgerYear { id: string; fy: string }

export function BookLedger({ step, years, value, onCell, totals, wrong, pre, tid, latest, foot, children }: {
  step: BookStop; years: LedgerYear[];
  value: (y: string, h: HeadId) => string; onCell: (y: string, h: HeadId, t: string) => void;
  totals: (y: string) => Subtotals & { blocked?: string };
  /** Why the engine refuses a box, if it does. */
  wrong?: (y: string, h: HeadId) => 'below' | 'unread' | undefined;
  /** The boxes' id start (`fld-cma`, `fld-proj`) and the test ids' (`cma`, `proj`); the latest year's balance line keeps the bare test id. */
  pre: string; tid: string; latest: string;
  foot?: ComponentChildren; children?: ComponentChildren;
}) {
  const n = years.length;
  // The label sits beside its boxes only when the ledger's own width leaves it room (a container query, not the window's:
  // between the step bar and the rail the column is narrow on a wide screen too); else it stands over them, as on a phone.
  const W = n === 1 ? { cols: 'grid-cols-1 @md:grid-cols-[minmax(0,1fr)_10rem]', one: '@md:col-span-1', gap: 'hidden @md:block' }
    : n === 2 ? { cols: 'grid-cols-2 @min-[34rem]:grid-cols-[minmax(0,1fr)_repeat(2,9rem)]', one: '@min-[34rem]:col-span-1', gap: 'hidden @min-[34rem]:block' }
    : { cols: 'grid-cols-3 @min-[39rem]:grid-cols-[minmax(0,1fr)_repeat(3,8.5rem)]', one: '@min-[39rem]:col-span-1', gap: 'hidden @min-[39rem]:block' };
  const row = `grid items-start gap-x-2 gap-y-1 ${W.cols}`;
  const t = Object.fromEntries(years.map((y) => [y.id, totals(y.id)])) as Record<string, Subtotals & { blocked?: string }>;
  const sub = (label: string, pick: (y: string) => number | undefined, testid?: string) => <div data-testid={testid} class={`${row} mt-2 rounded-control bg-ink/4 px-2 py-2 text-base font-semibold text-ink`}>
    <span class={`col-span-full ${W.one}`}>{label}</span>{years.map((y) => { const v = pick(y.id);
      return <span key={y.id} data-testid={testid && `${testid}-${y.id}`} class="num text-right">{v === undefined ? '—' : rs(v)}</span>; })}</div>;
  return <div data-testid={`${tid}-ledger-${step}`} class="@container mt-6 max-w-[40rem]">
    <div aria-hidden="true" class={`${row} border-b border-line pb-2`}>
      <span class={W.gap} />{years.map((y) => <span key={y.id} class="text-right text-sm font-medium text-ink-muted">{F.fyHead(y.fy)}</span>)}
    </div>
    {headsOf(step).map((h) => { const head = HEADS.find((x) => x.id === h)!, hint = 'hint' in head ? head.hint : undefined;
      return <div key={h} class={`${row} border-b border-line py-3`}>
        <label for={`${pre}-${years[n - 1]?.id}-${h}`} class={`col-span-full self-center text-base text-ink ${W.one}`}>{head.label}
          {hint && <span class="block text-sm text-ink-muted">{hint}</span>}</label>
        {years.map((y) => { const why = wrong?.(y.id, h);
          return <div key={y.id}><CellInput id={`${pre}-${y.id}-${h}`} name={`${head.label}, ${y.fy}`} value={value(y.id, h)} onCommit={(v) => onCell(y.id, h, v)}
            tidy={tidyAmount} said={cellSaid} decimal invalid={!!why} wrong={why === 'below' ? F.whyBelow : undefined} /></div>; })}
      </div>; })}
    {step === 'b-cost' && sub(F.grossProfit, (y) => t[y].grossProfit)}
    {step === 'b-int' && sub(F.netProfit, (y) => t[y].netProfit, `${tid}-books-np`)}
    {step === 'b-trade' && sub(F.liabilitiesTotal, (y) => t[y].liabilities)}
    {step === 'b-current' && <>{sub(F.assetsTotal, (y) => t[y].assets)}
      <ul class="mt-3 space-y-1">{years.map((y) => { const d = t[y.id].differs, left = HEADS.filter((h) => !value(y.id, h.id)?.trim()).length;
        return <li key={y.id} id={`${tid}-books-balance-${y.id}`} data-testid={y.id === latest ? `${tid}-books-balance` : `${tid}-books-balance-${y.id}`} role="status" tabIndex={-1}
          class={`text-base font-medium outline-none ${d === undefined ? 'text-ink-muted' : !d ? 'text-ink' : 'text-bad'}`}>
          {n > 1 && <span class="font-semibold">{F.fyHead(y.fy)}: </span>}
          {d === undefined ? F.sidesWait(left) : !d ? F.balances(rs(t[y.id].assets as number)) : F.differs(rs(Math.abs(d)), d > 0)}
          {t[y.id].blocked && <span class="block text-sm text-bad">{t[y.id].blocked}</span>}</li>; })}</ul></>}
    {children}
    {foot}
  </div>;
}
