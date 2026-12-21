/**
 * The far end of a swipe on a table with a pinned first column (Rahul, 21-12-2026, PR #682): a table's right edge seldom
 * falls on a column's edge, so swiped all the way, a column rested half under the pin ("Project cost, leased" sliced beside
 * "Rooms" on a 390 px phone). A blank tail after the table, as wide as it takes, moves the far stop to the first column that
 * then fits whole beside the pin, the last column ending inside the view; every stop is a column's start (global.css,
 * `.pin-snap`). No tail when the table fits, or its end already lands on an edge. Measured again when the box resizes.
 */
export function pinTail(box: HTMLElement): void {
  const table = box.querySelector<HTMLTableElement>('table'), tail = box.querySelector<HTMLElement>('[data-pin-tail]');
  const heads = table ? [...table.querySelectorAll<HTMLElement>(':scope > thead > tr > th')] : [];
  if (!table || !tail || heads.length < 2) return;
  const pin = heads[0].offsetWidth, far = table.offsetWidth - box.clientWidth;
  let need = 0;
  if (far > 0.5) {
    const start = heads.slice(1).map((h) => h.offsetLeft - pin).find((s) => s >= far - 0.5);
    need = start === undefined ? 0 : Math.max(0, Math.ceil(start - far));
  }
  tail.style.width = `${need}px`;
}

export function pinTails(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('.pin-snap').forEach((box) => {
    pinTail(box);
    if (!('ResizeObserver' in window)) return;
    const o = new ResizeObserver(() => pinTail(box)), t = box.querySelector('table');
    o.observe(box); if (t) o.observe(t);
  });
}
