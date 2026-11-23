/**
 * Words that write themselves (D-8 point 2, after antigravity.google as Rahul filmed it on 23-11-2026: "it's not dash, it's
 * very subtle"). As a heading comes into view it is typed out behind a thin caret, the last few letters still settling in
 * a lighter ink, and the line under it follows; the caret blinks twice and goes. Every page in the new look runs it
 * (look.ts), so it reaches every tool, step, result and paper preview, those a page adds later too.
 *
 * It never touches the page's text: the words stay in the page whole, for a screen reader, a search and Preact, which owns
 * most of them; only their ink is held back through the CSS Custom Highlight API (`::highlight(unwritten)` in global.css).
 * Where the browser has no highlights, nothing is held back. A heading writes in under a second, a line in a little more,
 * so nothing moves for long (WCAG 2.2.2); under reduced motion look.ts does not call this. Focus inside, or printing,
 * shows everything at once. It carries no figure.
 */
const PICK = 'main h1, main h2, main h3, main [data-write]';
const SKIP = '[data-nowrite], nav, footer, svg, button, label, summary, dialog, [aria-hidden="true"], .sr-only, input, select, textarea';
const FRESH = 7;

interface Pen { el: HTMLElement; texts: Text[]; total: number; dur: number; start: number; done: boolean }

export function write() {
  const reg = (CSS as unknown as { highlights?: Map<string, unknown> }).highlights;
  const Hl = (globalThis as unknown as { Highlight?: new (...r: Range[]) => Set<Range> }).Highlight;
  if (!reg || !Hl) return;
  const unwritten = new Hl(), fresh = new Hl();
  reg.set('unwritten', unwritten); reg.set('fresh', fresh);
  const pens = new Map<Element, Pen>(), held = new Map<Pen, Range>(), tails = new Map<Pen, Range>(), carets = new Map<Pen, HTMLElement>();
  let busyUntil = 0, frame = 0;

  const textsOf = (el: Element) => {
    const out: Text[] = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if ((n as Text).data.length && !n.parentElement?.closest(SKIP)) out.push(n as Text);
    return out;
  };
  /** The place `k` letters in: the text node and offset, live, since Preact may have changed the words since. */
  const at = (p: Pen, k: number): [Text, number] | undefined => {
    for (const t of p.texts) {
      if (!t.isConnected) continue;
      if (k <= t.data.length) return [t, k];
      k -= t.data.length;
    }
    const last = p.texts.filter((t) => t.isConnected).at(-1);
    return last ? [last, last.data.length] : undefined;
  };
  const span = (p: Pen, a: number, b: number) => {
    const s = at(p, a), e = at(p, b);
    if (!s || !e) return undefined;
    const r = document.createRange();
    try { r.setStart(s[0], s[1]); r.setEnd(e[0], e[1]); } catch { return undefined; }
    return r;
  };
  const release = (p: Pen) => {
    p.done = true;
    const h = held.get(p), t = tails.get(p);
    if (h) unwritten.delete(h); if (t) fresh.delete(t);
    held.delete(p); tails.delete(p);
    const c = carets.get(p);
    if (c) { c.classList.add('caret-rest'); setTimeout(() => c.remove(), 1300); carets.delete(p); }
  };
  const hold = (p: Pen, k: number) => {
    const old = held.get(p), oldT = tails.get(p);
    if (old) unwritten.delete(old); if (oldT) fresh.delete(oldT);
    const r = span(p, k, p.total), t = span(p, Math.max(0, k - FRESH), k);
    if (r) { unwritten.add(r); held.set(p, r); }
    if (t && k > 0) { fresh.add(t); tails.set(p, t); }
    // The caret stands just after the last letter written.
    let c = carets.get(p);
    // After a space it waits at the word before, so it never jumps to the start of the next line early.
    let j = k;
    while (j > 1 && /\s/.test(span(p, j - 1, j)?.toString() ?? '')) j--;
    const spot = j > 0 ? [...(span(p, j - 1, j)?.getClientRects() ?? [])].at(-1) : undefined;
    if (spot && spot.height) {
      if (!c) { c = document.createElement('span'); c.className = 'caret'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); carets.set(p, c); }
      c.style.cssText = `left:${spot.right + scrollX + 1}px;top:${spot.top + scrollY + spot.height * 0.1}px;height:${spot.height * 0.8}px;color:${getComputedStyle(p.el).color}`;
    }
  };
  const tick = (now: number) => {
    frame = 0;
    let more = false;
    for (const p of pens.values()) {
      if (p.done || p.start < 0) continue;
      if (now < p.start) { more = true; continue; }
      const q = Math.min(1, (now - p.start) / p.dur), k = Math.round(p.total * (1 - (1 - q) ** 1.6));
      if (q >= 1) release(p); else { hold(p, k); more = true; }
    }
    if (more) frame = requestAnimationFrame(tick);
  };
  const run = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const make = (el: HTMLElement): Pen | undefined => {
    const texts = textsOf(el), total = texts.reduce((n, t) => n + t.data.length, 0);
    if (total < 2 || !el.offsetWidth) return undefined;
    const heading = /^H[1-3]$/.test(el.tagName);
    return { el, texts, total, dur: Math.min(heading ? 900 : 1100, Math.max(heading ? 320 : 420, total * (heading ? 26 : 7))), start: -1, done: false };
  };
  // Near: held back just before it shows, so it never flashes whole first. In view: written, one after another down the page.
  const near = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      near.unobserve(e.target);
      const p = make(e.target as HTMLElement);
      if (!p) continue;
      pens.set(e.target, p); hold(p, 0);
      seen.observe(e.target);
    }
  }, { rootMargin: '0px 0px 25% 0px' });
  const seen = new IntersectionObserver((es) => {
    const now = performance.now();
    for (const e of es) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      const p = pens.get(e.target);
      if (!p || p.done) continue;
      p.start = Math.min(Math.max(now, busyUntil - 120), now + 900);
      busyUntil = p.start + p.dur;
      run();
    }
  }, { threshold: 0.35 });

  const lead = (h: Element) => { const n = h.nextElementSibling; return n?.tagName === 'P' && (n.textContent ?? '').length < 320 ? n : undefined; };
  const watch = (root: ParentNode) => {
    const found = root instanceof Element && root.matches(PICK) ? [root, ...root.querySelectorAll(PICK)] : [...root.querySelectorAll(PICK)];
    for (const el of found) {
      for (const x of [el, /^H[12]$/.test(el.tagName) ? lead(el) : undefined]) {
        if (!x || pens.has(x) || x.closest(SKIP) || (x as HTMLElement).dataset.written !== undefined) continue;
        (x as HTMLElement).dataset.written = '';
        near.observe(x);
      }
    }
  };
  watch(document);
  let queued = false;
  new MutationObserver((ms) => {
    if (queued || !ms.some((m) => m.addedNodes.length)) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; watch(document); });
  }).observe(document.body, { childList: true, subtree: true });
  const all = () => { for (const p of pens.values()) if (!p.done) release(p); };
  document.addEventListener('focusin', (e) => { for (const p of pens.values()) if (!p.done && p.el.contains(e.target as Node)) release(p); });
  addEventListener('beforeprint', all);
}
