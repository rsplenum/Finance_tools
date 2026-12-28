/**
 * Whole columns, never a sliced figure (Rahul, 28-12-2026, UX-101.2). A reference table wider than its box used to end
 * wherever its edge fell, so a phone showed "43" of 43,50,000 and nothing said more followed. Each box marked
 * `data-whole-cols` is measured here: the pinned columns (the sticky ones, or the first) keep their width, and the rest
 * share what is left in equal shares, as many as hold the widest figure, so the box's edge always falls on a column's
 * edge, at rest and at every stop of a swipe (`data-wide` in global.css). A table that fits is left alone. The line above
 * it (Swipe.astro) shows only while columns lie past the edge. With no script the table scrolls as before.
 *
 * On a phone (Rahul, 28-12-2026, UX-102) a table first tries to fit whole, with its cells closed up: one that fits pins
 * nothing, so no figure can slide under a label. Only a statement that still runs past keeps its label in place, in a
 * column of 148 px (44% of the box at most, `--label`), which leaves two years whole beside it.
 */
/** The label's column on a phone: 148 px, and never more than 44% of the box (the smoke check fails it past 46%). */
export const labelWidth = (box: number): number => Math.min(148, Math.floor(box * 0.44));

/** How many columns show beside the pin, and their width: `room` px shared by columns whose widest needs `need` px. */
export function share(room: number, need: number, cols: number): { n: number; width: number } {
  const n = Math.min(cols, Math.max(1, Math.floor(room / Math.max(1, need))));
  return { n, width: Math.floor(room / n) };
}

/**
 * On a phone a cell of words wraps in a narrow column ("Lowest year and average"), and a figure with its share or its
 * second figure breaks between them, never inside one ("₹22,34,032" over "(52.8%)"). A figure alone stays on one line.
 */
export const cellFlow = (c: string) => (c.length <= 14 || !/\s/.test(c) ? 'whitespace-nowrap' : /\d{2}/.test(c) && !/[a-z]{3}\S*\s+\S*[a-z]{2}/i.test(c) ? 'sm:whitespace-nowrap' : 'min-w-24 sm:min-w-28');

function fit(box: HTMLElement): void {
  const table = box.querySelector('table'), heads = [...(table?.tHead?.rows[0]?.cells ?? [])] as HTMLElement[];
  if (!table || heads.length < 2 || !box.clientWidth) return;
  for (const h of heads) h.style.minWidth = '';
  delete box.dataset.wide;
  delete box.dataset.tight;
  const fits = () => table.offsetWidth <= box.clientWidth + 1;
  if (fits()) return;
  const phone = matchMedia('(width < 40rem)').matches;
  if (phone) {
    // Closed up a little, then a little more: a table of five short columns a few pixels too wide then shows whole.
    for (const t of ['cells', 'snug']) { box.dataset.tight = t; if (fits()) return; }
    delete box.dataset.tight;
    box.style.setProperty('--label', `${labelWidth(box.clientWidth)}px`);
  }
  // Pinned from here on: what is measured is the table as it will scroll.
  box.dataset.wide = '';
  const pinned = Math.max(1, heads.filter((h) => getComputedStyle(h).position === 'sticky').length);
  const measure = () => {
    const widths = heads.map((h) => h.getBoundingClientRect().width), pins = widths.slice(0, pinned), rest = widths.slice(pinned);
    const pin = pins.reduce((a, b) => a + Math.ceil(b), 0);
    // A column of words (`data-words` on its head) never sets the shares: it takes two of them, so its text keeps to a line or two.
    const figures = rest.filter((_, i) => heads[pinned + i].dataset.words === undefined);
    return { pins, pin, ...share(box.clientWidth - pin, Math.max(...(figures.length ? figures : rest)) - 0.25, rest.length) };
  };
  let m = measure();
  // Fewer than two columns beside the label: a roomy label (`.whole-label`) narrows first; if that is not enough, the cells'
  // padding does. Text runs a few percent wider on another system, so a table that only just fits here needs it there.
  if (!phone && m.n < 2 && box.querySelector('.whole-label')) { box.dataset.tight = ''; m = measure(); }
  for (const t of ['cells', ...(phone ? ['snug', 'label'] : [])]) {
    if (m.n >= 2 || heads.length - pinned < 2) break;
    // The last step on a phone: the label itself gives up a line's worth of room, so two years still stand whole.
    if (t === 'label') box.style.setProperty('--label', `${Math.round(labelWidth(box.clientWidth) * 0.82)}px`);
    else box.dataset.tight = t;
    m = measure();
  }
  const { pins, pin, n, width } = m;
  // The few pixels the shares leave go to the label, so the last column shown ends exactly on the edge.
  const spare = Math.max(0, box.clientWidth - pin - n * width);
  heads.forEach((h, i) => { h.style.minWidth = `${i < pinned ? Math.ceil(pins[i]) + (i === pinned - 1 ? spare : 0) : h.dataset.words === undefined ? width : Math.min(2, n) * width}px`; });
  box.style.setProperty('--pin', `${pin + spare}px`);
  box.dataset.wide = String(n);
}

export function wholeCols(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-whole-cols]').forEach((box) => {
    let w = -1;
    const run = () => { if (box.clientWidth !== w) { w = box.clientWidth; fit(box); } };
    run();
    void document.fonts?.ready.then(() => { w = -1; run(); });
    if ('ResizeObserver' in window) new ResizeObserver(run).observe(box);
  });
}
