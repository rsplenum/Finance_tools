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

/** The figure columns' widths in a closed-up table: each as wide as its head needs, and the room left after the label shared so that the tightest gap before a figure is as wide as it can be. `least` is each column's least width, `figures` its widest figure with the padding after it. */
export function evenWidths(room: number, label: number, least: number[], figures: number[]): number[] {
  const left = room - label, at = (gap: number) => least.map((w, i) => Math.max(w, figures[i] + gap)), sum = (w: number[]) => w.reduce((a, b) => a + b, 0);
  if (sum(least) >= left) return least;
  let lo = 0, hi = left;
  for (let k = 0; k < 24; k++) { const gap = (lo + hi) / 2; if (sum(at(gap)) <= left) lo = gap; else hi = gap; }
  return at(lo);
}

/** A table that fits only at its closest: the browser gives its spare room to the columns with the longest heads, which left 10,00,000 6 px from 3,42,857 (PMFME, Rahul 29-12-2026, UX-106). The label keeps its width, so its words wrap as before. */
function* even(table: HTMLElement, heads: HTMLElement[], room: number): Generator<undefined, void, undefined> {
  yield;
  const label = heads[0].getBoundingClientRect().width, text = document.createRange();
  const figures = heads.slice(1).map((_, i) => Math.max(0, ...[...table.querySelectorAll<HTMLElement>(`tbody > tr > :nth-child(${i + 2})`)].map((c) => {
    text.selectNodeContents(c);
    return text.getBoundingClientRect().width + parseFloat(getComputedStyle(c).paddingRight);
  })));
  yield;
  table.style.width = 'min-content';
  yield;
  const least = heads.slice(1).map((h) => h.getBoundingClientRect().width);
  yield;
  table.style.width = '';
  [label, ...evenWidths(room, label, least, figures)].forEach((w, i) => { heads[i].style.minWidth = `${Math.floor(w * 10) / 10}px`; });
}

/**
 * One table's measuring, in turns: each `yield` stands between changing the page and reading it. `fitAll` takes every table
 * through a turn before the next, so the browser lays the page out about ten times in all, not ten times a table: the
 * specimen's 108 tables froze a slow phone for 11 seconds when each was measured alone (UX-102).
 */
function* fit(box: HTMLElement, phone: boolean): Generator<undefined, void, undefined> {
  const table = box.querySelector('table'), heads = [...(table?.tHead?.rows[0]?.cells ?? [])] as HTMLElement[];
  if (!table || heads.length < 2) return;
  for (const h of heads) h.style.minWidth = '';
  delete box.dataset.wide;
  delete box.dataset.tight;
  // Named here, not by `:has()` in the style: that had every element a script added style the whole page again (UX-118.2).
  if (box.querySelector('.whole-label')) box.dataset.labelled = '';
  yield;
  const room = box.clientWidth, fits = () => table.offsetWidth <= room + 1;
  if (!room || fits()) return;
  yield;
  if (phone) {
    // Closed up a little, then a little more: a table of five short columns a few pixels too wide then shows whole. Last, at
    // 12 px, the six columns of a table by year (Rahul, UX-105: the DSCR stood past the edge at 390 px).
    for (const t of ['cells', 'snug', 'close']) {
      box.dataset.tight = t;
      yield;
      if (fits()) { if (t === 'close') yield* even(table, heads, room); return; }
      yield;
    }
    delete box.dataset.tight;
    box.style.setProperty('--label', `${labelWidth(room)}px`);
  }
  // Pinned from here on: what is measured is the table as it will scroll.
  box.dataset.wide = '';
  yield;
  const pinned = Math.max(1, heads.filter((h) => getComputedStyle(h).position === 'sticky').length);
  const measure = () => {
    const widths = heads.map((h) => h.getBoundingClientRect().width), pins = widths.slice(0, pinned), rest = widths.slice(pinned);
    const pin = pins.reduce((a, b) => a + Math.ceil(b), 0);
    // A column of words (`data-words` on its head) never sets the shares: it takes two of them, so its text keeps to a line or two.
    const figures = rest.filter((_, i) => heads[pinned + i].dataset.words === undefined);
    return { pins, pin, ...share(room - pin, Math.max(...(figures.length ? figures : rest)) - 0.25, rest.length) };
  };
  let m = measure();
  // Fewer than two columns beside the label: a roomy label (`.whole-label`) narrows first; if that is not enough, the cells'
  // padding does, and last, on a phone, the label itself gives up a line's worth of room, so two years still stand whole.
  // Text runs a few percent wider on another system, so a table that only just fits here needs it there.
  const steps = [...(!phone && box.querySelector('.whole-label') ? [''] : []), ...(heads.length - pinned > 1 ? ['cells', ...(phone ? ['snug', 'label'] : [])] : [])];
  for (const t of steps) {
    if (m.n >= 2) break;
    yield;
    if (t === 'label') box.style.setProperty('--label', `${Math.round(labelWidth(room) * 0.82)}px`);
    else box.dataset.tight = t;
    yield;
    m = measure();
  }
  yield;
  const { pins, pin, n, width } = m;
  // The few pixels the shares leave go to the label, so the last column shown ends exactly on the edge.
  const spare = Math.max(0, room - pin - n * width);
  heads.forEach((h, i) => { h.style.minWidth = `${i < pinned ? Math.ceil(pins[i]) + (i === pinned - 1 ? spare : 0) : h.dataset.words === undefined ? width : Math.min(2, n) * width}px`; });
  box.style.setProperty('--pin', `${pin + spare}px`);
  box.dataset.wide = String(n);
}

function fitAll(boxes: HTMLElement[]): void {
  const phone = matchMedia('(width < 40rem)').matches;
  let turns = boxes.map((b) => fit(b, phone));
  while (turns.length) turns = turns.filter((t) => !t.next().done);
}

export function wholeCols(root: ParentNode = document): void {
  const boxes = [...root.querySelectorAll<HTMLElement>('[data-whole-cols]')], seen = new Map<HTMLElement, number>();
  if (!boxes.length) return;
  const run = (of: HTMLElement[]) => {
    const now = of.map((b) => [b, b.clientWidth] as const).filter(([b, w]) => seen.get(b) !== w);
    for (const [b, w] of now) seen.set(b, w);
    if (now.length) fitAll(now.map(([b]) => b));
  };
  run(boxes);
  // Fonts that arrive after the measuring change every width, and the box does not resize: measure again (UX-105).
  document.fonts?.addEventListener('loadingdone', () => { seen.clear(); run(boxes); });
  if ('ResizeObserver' in window) {
    const watch = new ResizeObserver((all) => run(all.map((e) => e.target as HTMLElement)));
    for (const b of boxes) watch.observe(b);
  }
}
