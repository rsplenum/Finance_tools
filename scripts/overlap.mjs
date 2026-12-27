/**
 * The report's tables, read as a reader's eye does (Rahul, 27-12-2026, ledger UX-99.3d): no two cells' words may touch, and no
 * word may leave its own cell, on any page of the notepad's Report. The smoke check runs it in CI at 390 px on the project
 * report, the CMA data and the DSCR; `scripts/desk-walk.mjs` runs it at both widths and in both themes.
 */

/** Read in the browser: every table in view, its cells' printed words against each other and against their own cell. */
export const collisions = (page, root = '#pad-page') => page.evaluate((sel) => {
  const out = [], words = (c) => { const r = document.createRange(); r.selectNodeContents(c); return [...r.getClientRects()].filter((b) => b.width > 0.5 && b.height > 0.5); };
  let tables = 0;
  for (const t of document.querySelectorAll(`${sel} table`)) {
    if (!t.getClientRects().length) continue;
    tables++;
    const name = t.getAttribute('aria-label') || t.caption?.innerText || t.innerText.replace(/\s+/g, ' ').slice(0, 40);
    const cells = [...t.querySelectorAll('th, td')].filter((c) => c.getClientRects().length && c.innerText.trim()).map((c) => ({ c, box: c.getBoundingClientRect(), lines: words(c) }));
    for (const { c, box, lines } of cells) if (lines.some((l) => l.right > box.right + 1 || l.left < box.left - 1)) out.push(`${name}: "${c.innerText.trim().slice(0, 30)}" leaves its cell`);
    for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
      const a = cells[i], b = cells[j];
      if (a.box.bottom < b.box.top - 40) break;
      if (a.lines.some((x) => b.lines.some((y) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3))) out.push(`${name}: "${a.c.innerText.trim().slice(0, 24)}" over "${b.c.innerText.trim().slice(0, 24)}"`);
    }
  }
  return { tables, out: out.slice(0, 6) };
}, root);

/** Every page of the open Report, a chip at a time: what collides, what is cut on the bar, and how many tables were read. */
export async function readReport(page) {
  const out = [], chips = page.locator('.pad-front button, .pad-marks button'), n = await chips.count(), seen = new Set();
  let tables = 0, pages = 0;
  const cut = await chips.evaluateAll((l) => l.filter((b) => b.scrollWidth > b.clientWidth + 1 || getComputedStyle(b).textOverflow === 'ellipsis' && b.scrollWidth > b.clientWidth).map((b) => b.innerText.trim()));
  const long = await chips.evaluateAll((l) => l.map((b) => b.innerText.trim()).filter((x) => x.length > 16));
  for (const c of cut) out.push(`the chip "${c}" is cut`);
  for (const c of long) out.push(`the chip "${c}" is too long for a phone`);
  for (let i = 0; i < n; i++) {
    const label = (await chips.nth(i).getAttribute('aria-label')) ?? await chips.nth(i).innerText();
    if (seen.has(label)) continue; seen.add(label);
    await chips.nth(i).evaluate((b) => b.click()); await page.waitForTimeout(120);
    const got = await collisions(page); tables += got.tables; pages++;
    for (const x of got.out) out.push(`${label}: ${x}`);
  }
  return { out, tables, pages };
}
