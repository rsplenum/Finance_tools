/**
 * PR-03, Smart Enter: one press of Enter in a box keeps what was typed and moves on. A box that must be filled and is empty,
 * or one that cannot be read, holds the reader there; else the next empty box takes the focus; with none left, the next step.
 * A key held down does nothing more. Boxes in the sheet over the page keep the sheet's own Enter.
 */
/** What the keyboard also stops at: a list not yet chosen from, a choice, a tick. */
const PICKS = 'select:not([disabled]), input[type="radio"]:not([disabled]), input[type="checkbox"]:not([disabled])';
const BOXES = 'input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not([disabled])';
/** Seen on the page: a box under a closed fold still has its place in Chrome, so its size alone does not say. */
const shown = (el: HTMLElement) => el.getClientRects().length > 0 && (el.checkVisibility?.() ?? true);
export type EnterTo = { hold: string } | { to: HTMLElement } | { next: true };

/** Where one Enter in `el` goes. `needed` are the ids of the step's boxes the report cannot do without and does not have. */
export function enterTo(el: HTMLInputElement, step: HTMLElement, needed: string[]): EnterTo {
  if (el.getAttribute('aria-invalid') === 'true' || (!el.value.trim() && needed.includes(el.id))) return { hold: el.id };
  // A choice just made: another choice still open comes first, as no box says it is missing.
  const open = needed.map((id) => document.getElementById(id)).find((x) => x && !x.matches(BOXES));
  const pick = el.matches(PICKS);
  if (pick && open?.contains(el)) return { to: el };
  if (pick && open) { const r = open.matches('input, select') ? open : open.querySelector<HTMLElement>('input, select'); if (r) return { to: r }; }
  const all = [...step.querySelectorAll<HTMLInputElement>(BOXES)].filter(shown), after = all.filter((x) => el.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING), empty = (x: HTMLInputElement) => !x.value.trim();
  // After this box first; then a needed one passed over earlier. An optional box left blank behind is not gone back to.
  const to = after.find(empty) ?? all.find((x) => x !== el && !after.includes(x) && empty(x) && needed.includes(x.id));
  return to ? { to } : { next: true };
}
/** Where a step come to by Continue or Enter takes the focus (UX-96.12): the first box to type in; a choice still open over it
 * comes first, as it decides the boxes; a step of choices alone, its first open one. */
export function firstBox(step: HTMLElement): HTMLElement | undefined {
  const box = [...step.querySelectorAll<HTMLElement>(BOXES)].find(shown), open = firstOpen(step);
  return box && !(open?.matches(PICKS) && open.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING) ? box : open;
}
/** The first question of a step still open, else its first box: a list, a choice and a set of ticks count as open until one is picked. */
function firstOpen(step: HTMLElement): HTMLElement | undefined {
  const all = [...step.querySelectorAll<HTMLInputElement>(`${BOXES}, ${PICKS}`)].filter(shown);
  // One tick by itself is an extra, never a question left open.
  const ticked = (c: HTMLInputElement) => { const g = c.closest('fieldset')?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? []; return g.length < 2 || [...g].some((x) => x.checked); };
  const picked = (r: HTMLInputElement) => !!step.querySelector(`input[name="${CSS.escape(r.name)}"]:checked`);
  return all.find((x) => (x.type === 'radio' ? !picked(x) : x.type === 'checkbox' ? !ticked(x) : !x.value.trim())) ?? all.find((x) => (x.type !== 'radio' && x.type !== 'checkbox') || x.checked);
}
/** The box Enter was pressed in, when Smart Enter is to act on it: a box or a choice of a step, never a list, a note or the sheet. */
export function enterBox(e: KeyboardEvent): HTMLInputElement | undefined {
  const el = e.target as HTMLElement;
  if (e.key !== 'Enter' || e.isComposing || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return undefined;
  // A list with nothing chosen keeps the browser's own Enter.
  return el.matches?.(`${BOXES}, ${PICKS}`) && !(el.matches('select') && !el.value) && el.closest('[data-step]') && !el.closest('dialog') ? (el as HTMLInputElement) : undefined;
}
