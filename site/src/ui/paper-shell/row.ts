/**
 * A row that runs wider than its place (the chapters under the paper, the bookmarks on a phone): a finger swipes it as
 * any scrolling row; this lets a mouse drag it the same way, and marks the row while more of it lies to the right.
 */
export function dragRow(el: HTMLElement): () => void {
  let from = 0, left = 0, id = -1, moved = false;
  const more = () => { el.toggleAttribute('data-more', el.scrollLeft + el.clientWidth < el.scrollWidth - 2); };
  const down = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.button) return; id = e.pointerId; from = e.clientX; left = el.scrollLeft; moved = false; };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return; const dx = e.clientX - from;
    if (!moved && Math.abs(dx) > 5) { moved = true; el.setPointerCapture(id); el.toggleAttribute('data-drag', true); }
    if (moved) el.scrollLeft = left - dx;
  };
  const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; el.toggleAttribute('data-drag', false); };
  // A drag ends on a button: that is the end of a swipe, never a tap.
  const click = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('click', click, true); el.addEventListener('scroll', more, { passive: true }); addEventListener('resize', more); more();
  return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    el.removeEventListener('click', click, true); el.removeEventListener('scroll', more); removeEventListener('resize', more); };
}
/** Bring a row's pressed button into the row's view, moving the row alone and never the page. */
export function showPressed(el: HTMLElement | null, smooth = true) {
  const on = el?.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current]'); if (!el || !on) return;
  const a = on.offsetLeft - el.offsetLeft, lo = a - 24, hi = a + on.offsetWidth + 24 - el.clientWidth;
  if (el.scrollLeft > lo) el.scrollTo({ left: Math.max(0, lo), behavior: smooth ? 'smooth' : 'auto' }); else if (el.scrollLeft < hi) el.scrollTo({ left: hi, behavior: smooth ? 'smooth' : 'auto' });
}
