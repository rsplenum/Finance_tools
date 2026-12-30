/**
 * The ways to cover a shortfall (ELIG-BOOST, Rahul, 30-12-2026: "surface all applicable ways to bridge a shortfall clearly
 * based on what the user actually entered"): a longer tenure or a co-applicant goes onto the sliders below on a tap; closing a
 * loan is offered in the checklist alone, so its row goes there (UX-115); the shortfall itself is said once, above these ways; a bonus, a depreciation or an interest not entered yet is typed in its own row. The engine works out each one
 * (`bridgesOf`); the page only draws them.
 */
import { useState } from 'preact/hooks';
import type { Bridge } from '../../../engine/elig-officer';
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

/** The two that only open the question they change stand side by side: what each does is in its name. */
const HALF: Partial<Record<Bridge['id'], string>> = { own: 'Use more savings', price: 'Choose a lower price' };
const icon = (d: string) => <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d={d} /></svg>;
/** To the checklist, on its first loan that can be ticked. */
const toList = () => { const l = document.getElementById('elig-closures'); l?.scrollIntoView({ block: 'center' }); l?.querySelector<HTMLElement>('input:not(:disabled)')?.focus({ preventScroll: true }); };

export interface BridgesProps {
  list: Bridge[]; a: EligMoved; set: (a: EligMoved) => void;
  /** Keeps a figure typed here as an answer. Absent where the case asks it on a step of its own. */
  onAdd?: (b: Bridge, amount: number) => void;
  onOpen: (b: Bridge) => void;
}
export function Bridges({ list, a, set, onAdd, onOpen }: BridgesProps) {
  const [open, setOpen] = useState<string>();
  const loans = list.filter((b) => b.id === 'close'), rows = list.filter((b) => b.id !== 'close');
  const on = (b: Bridge) => !!b.seat && Object.entries(b.seat).every(([id, v]) => a[id as keyof EligMoved] === v);
  const tap = (b: Bridge, id: string) => {
    const was = on(b);
    if (b.seat) { const n = { ...a, ...b.seat }; if (was) for (const x of Object.keys(b.seat)) delete n[x as keyof EligMoved]; return set(n); }
    if (onAdd && BOX[b.id]) return setOpen(open === id ? undefined : id);
    onOpen(b);
  };
  return <section class="eb" data-testid="elig-bridges" aria-labelledby="elig-bridges-h">
    <h3 id="elig-bridges-h">Ways to cover the shortfall</h3>
    <ul>{loans.length > 0 && <li><button type="button" data-testid="elig-bridge-close" onClick={toList}>
      <span class="eb-name">Close a running loan{loans.some((b) => b.enough) && <em>Can cover it</em>}</span>
      <span class="eb-does">Tick it in the checklist below.</span>{icon('M4 6l4 4 4-4')}</button></li>}
    {rows.map((b) => {
      const id = `${b.id}-${b.k ?? b.who ?? 0}`, box = onAdd && !b.seat ? BOX[b.id] : undefined, shown = open === id, picked = on(b);
      const half = HALF[b.id];
      return <li key={id} data-on={picked || undefined} data-half={half ? '' : undefined}>
        <button type="button" data-testid={`elig-bridge-${id}`} {...(b.seat ? { 'aria-pressed': picked } : box ? { 'aria-expanded': shown } : {})} onClick={() => tap(b, id)}>
          <span class="eb-name">{half ?? b.name}{b.enough && <em>Covers it</em>}</span>
          {!half && <span class="eb-does">{b.does}.</span>}
          {icon(b.seat ? (picked ? 'M3 8.5 6.5 12 13 4.5' : 'M8 3v10M3 8h10') : box ? (shown ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4') : 'M6 4l4 4-4 4')}
        </button>
        {box && shown && <div class="eb-box"><InlineText box="elig-bridge-box" label={box.label} hint={box.hint} unit="₹" inputMode="decimal" value="" placeholder="per year"
          onCommit={(raw) => { const n = parseAmount(raw); if (n !== undefined && n > 0) onAdd!(b, Math.round(n)); }} done={() => setOpen(undefined)} /></div>}
      </li>;
    })}</ul>
  </section>;
}
