/**
 * A long table's heads, kept in view (Rahul, 28-12-2026, UX-103: mid-table, a phone no longer said which years the columns
 * were). A table that swipes sideways sits in a scroll box, and a sticky head inside one sticks to the box, never to the
 * page. So each `[data-pin-head]` wrapper gets a copy of its table's head, laid exactly over the real one and pinned under
 * the top bar (`data-under-bar`) for as long as the table is on screen; it moves sideways with the box, its first cell
 * holding still where the table's does. The copy is for the eye alone: the real head stays where a screen reader finds it.
 * With no script the table is as before. Run after `wholeCols()`, whose widths it copies, again whenever they change.
 */
interface Head { strip: HTMLElement; row: HTMLElement; box: HTMLElement; table: HTMLTableElement; cells: HTMLElement[] }

function dress(heads: Head[]): void {
  // Read every table first, then write: 40 tables measured one by one lay the page out 40 times.
  const read = heads.map((h) => ({
    h, height: h.table.tHead!.getBoundingClientRect().height, width: h.table.getBoundingClientRect().width, left: h.box.scrollLeft,
    cells: h.cells.map((c) => { const s = getComputedStyle(c); return { w: c.getBoundingClientRect().width, pad: s.padding, size: s.fontSize, line: s.lineHeight, align: s.textAlign, sticky: s.position === 'sticky' }; }),
  }));
  for (const { h, height, width, left, cells } of read) {
    h.strip.hidden = !height;
    h.strip.style.height = `${height}px`;
    h.strip.style.marginBottom = `${-height}px`;
    h.row.style.width = `${width}px`;
    cells.forEach((c, i) => {
      const to = h.row.children[i] as HTMLElement;
      Object.assign(to.style, { width: `${c.w}px`, padding: c.pad, fontSize: c.size, lineHeight: c.line, textAlign: c.align });
      to.toggleAttribute('data-held', c.sticky);
    });
    h.strip.scrollLeft = left;
  }
}

export function pinHeads(root: ParentNode = document): void {
  const heads: Head[] = [];
  for (const wrap of root.querySelectorAll<HTMLElement>('[data-pin-head]')) {
    const box = wrap.querySelector<HTMLElement>('[data-whole-cols]'), table = box?.querySelector('table'), cells = [...(table?.tHead?.rows[0]?.cells ?? [])];
    if (!box || !table || !cells.length) continue;
    const strip = document.createElement('div'), row = document.createElement('div');
    strip.className = 'head-strip';
    strip.setAttribute('aria-hidden', 'true');
    strip.dataset.underBar = '';
    for (const c of cells) { const to = document.createElement('div'); to.innerHTML = c.innerHTML; row.append(to); }
    strip.append(row);
    wrap.prepend(strip);
    box.addEventListener('scroll', () => { strip.scrollLeft = box.scrollLeft; }, { passive: true });
    heads.push({ strip, row, box, table, cells });
  }
  if (!heads.length) return;
  dress(heads);
  if (!('ResizeObserver' in window)) return;
  const of = new Map<Element, Head>(), watch = new ResizeObserver((all) => dress([...new Set(all.map((e) => of.get(e.target) as Head))]));
  for (const h of heads) for (const c of h.cells) { of.set(c, h); watch.observe(c); }
}
