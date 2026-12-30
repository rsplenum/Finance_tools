/**
 * The ways to cover a shortfall (ELIG-BOOST, Rahul, 30-12-2026: "surface all applicable ways to bridge a shortfall clearly
 * based on what the user actually entered"): a loan closed, a longer tenure or a co-applicant goes onto the sliders below on
 * a tap; a bonus, a depreciation or an interest not entered yet is typed in its own row. The engine works out each one
 * (`bridgesOf`); the page only draws them.
 */
import { useState } from 'preact/hooks';
import type { Bridge } from '../../../engine/elig-officer';
import { closedOf, maskOf, type EligSeat } from '../../../engine/elig-seat';
import { compactRs } from '../../../engine/util';
import { InlineText } from '../worked/InlineEdit';
import { parseAmount } from '../../../engine/parse';
import type { EligMoved } from './seat';

/** The rows whose figure is typed where they stand, and the words of the box. */
const BOX: Partial<Record<Bridge['id'], { label: string; hint: string }>> = {
  bonus: { label: 'Latest annual bonus', hint: 'As the salary slip or Form 16 shows it. Earlier years are optional and can be added later.' },
  depreciation: { label: 'Annual depreciation', hint: 'From the latest profit and loss account.' },
  plInterest: { label: 'Annual interest on these loans', hint: 'Only the interest already deducted in the profit and loss account, never the interest on a cash credit or overdraft.' },
  other: { label: 'Annual rent or other income', hint: 'As the latest ITR shows it.' },
};

export interface BridgesProps {
  short: number; list: Bridge[]; a: EligMoved; seat: EligSeat; set: (a: EligMoved) => void;
  /** Keeps a figure typed here as an answer. Absent where the case asks it on a step of its own. */
  onAdd?: (b: Bridge, amount: number) => void;
  onOpen: (b: Bridge) => void;
}
export function Bridges({ short, list, a, seat, set, onAdd, onOpen }: BridgesProps) {
  const [open, setOpen] = useState<string>();
  // The loan that adds the most stands for the loans: the checklist under the sliders compares every one.
  const loans = list.filter((b) => b.id === 'close'), rows = list.filter((b) => b.id !== 'close' || b === loans[0]);
  // A loan ticked adds to those ticked already; its row says only its own.
  const own = (b: Bridge) => (b.id === 'close' && b.k !== undefined ? b.k : undefined);
  const on = (b: Bridge) => { const k = own(b); return k !== undefined ? closedOf(seat.close).includes(k) : !!b.seat && Object.entries(b.seat).every(([id, v]) => a[id as keyof EligMoved] === v); };
  const tap = (b: Bridge, id: string) => {
    const k = own(b), was = on(b);
    if (k !== undefined) { const shut = closedOf(seat.close); return set({ ...a, close: maskOf(was ? shut.filter((x) => x !== k) : [...shut, k]) }); }
    if (b.seat) { const n = { ...a, ...b.seat }; if (was) for (const x of Object.keys(b.seat)) delete n[x as keyof EligMoved]; return set(n); }
    if (onAdd && BOX[b.id]) return setOpen(open === id ? undefined : id);
    onOpen(b);
  };
  return <section class="eb" data-testid="elig-bridges" aria-labelledby="elig-bridges-h">
    <h3 id="elig-bridges-h">Ways to cover the {compactRs(short)} shortfall</h3>
    <ul>{rows.map((b) => {
      const id = `${b.id}-${b.k ?? b.who ?? 0}`, box = onAdd && !b.seat ? BOX[b.id] : undefined, shown = open === id, picked = on(b);
      return <li key={id} data-on={picked || undefined}>
        <button type="button" data-testid={`elig-bridge-${id}`} {...(b.seat ? { 'aria-pressed': picked } : box ? { 'aria-expanded': shown } : {})} onClick={() => tap(b, id)}>
          <span class="eb-name">{b.name}{b.enough && <em>Covers it</em>}</span>
          <span class="eb-does">{b.does}.{b === loans[0] && loans.length > 1 && ' Compare your other loans in the checklist below.'}</span>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d={b.seat ? (picked ? 'M3 8.5 6.5 12 13 4.5' : 'M8 3v10M3 8h10') : box ? (shown ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4') : 'M6 4l4 4-4 4'} /></svg>
        </button>
        {box && shown && <div class="eb-box"><InlineText box="elig-bridge-box" label={box.label} hint={box.hint} unit="₹" inputMode="decimal" value="" placeholder="per year"
          onCommit={(raw) => { const n = parseAmount(raw); if (n !== undefined && n > 0) onAdd!(b, Math.round(n)); }} done={() => setOpen(undefined)} /></div>}
      </li>;
    })}</ul>
  </section>;
}
