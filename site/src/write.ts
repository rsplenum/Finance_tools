/**
 * Words that type themselves, as antigravity.google types them (HOME3, measured 26-11-2026 on their site with Playwright
 * and on Rahul's recording, docs/rows/HOME3.md): only a page's lead line is typed, never its section titles, body or
 * figures. On home that is the hero headline, the one statement sentence and the closing heading; on a tool, the page's
 * own heading (ToolHead). Each is marked `data-type` in the markup; nothing else on any page moves. "Do not overdo"
 * (Rahul, 26-11-2026): restraint is the point.
 *
 * The pace is theirs: a line types in about two seconds whatever its length, at an even pace (no ease), so a short
 * heading goes letter by letter (about 20 a second) and a long sentence quicker (about 50); a first screen's line waits
 * 0.3 s after the page shows; the caret leads, then blinks twice and goes (theirs blinks on; ours rests by 5 s, WCAG 2.2.2).
 *
 * The flicker it had (caught frame by frame at 390 px, HOME3): a heading in view as the page loaded painted whole for
 * about 90 ms (five frames) before the script held its letters back, then vanished and typed; and on a quick scroll a
 * heading could paint whole for a frame before it was held. Now global.css holds a `data-type` line's ink back from the
 * first paint (only where the browser can type it and motion is on: the `js` mark), and the script hands it over to the
 * highlight in the same frame, so it never shows whole before it types.
 *
 * It never touches the words: they stay in the page whole, for a screen reader, a search and Preact; only their ink is held
 * back through the CSS Custom Highlight API (`::highlight(unwritten)`). Focus inside, or printing, shows it at once;
 * under reduced motion the `js` mark is left out and nothing is held or typed.
 */
const PICK = '[data-type]';
/** Their pace: a line takes about 2 s (51 letters in 2.2 s, 105 in 2.1 s), never under 0.6 s, at an even pace. */
export const pace = (letters: number) => Math.round(Math.min(2100, Math.max(600, letters * 42)));
/** The pause before a first screen's line types, and between one line and the next. */
export const PAUSE = 300;

interface Pen { el: HTMLElement; texts: Text[]; total: number; dur: number; start: number; done: boolean }

export function write() {
  const reg = (CSS as unknown as { highlights?: Map<string, unknown> }).highlights;
  const Hl = (globalThis as unknown as { Highlight?: new (...r: Range[]) => Set<Range> }).Highlight;
  // No highlights: global.css held nothing back either (its @supports), so every line simply stands.
  if (!reg || !Hl) return;
  const unwritten = new Hl();
  reg.set('unwritten', unwritten);
  const pens = new Map<Element, Pen>(), held = new Map<Pen, Range>(), carets = new Map<Pen, HTMLElement>();
  const born = performance.now();
  let busyUntil = 0, frame = 0;

  const textsOf = (el: Element) => {
    const out: Text[] = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if ((n as Text).data.length) out.push(n as Text);
    return out;
  };
  /** The place `k` letters in: the text node and offset. */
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
  /** Hand the line from global.css's hold to the script's, in one frame: the highlight first, then the mark. */
  const own = (el: HTMLElement) => { el.dataset.typing = ''; };
  const release = (p: Pen) => {
    p.done = true;
    const h = held.get(p);
    if (h) unwritten.delete(h);
    held.delete(p);
    own(p.el);
    const c = carets.get(p);
    if (c) { c.classList.add('caret-rest'); setTimeout(() => c.remove(), 1300); carets.delete(p); }
  };
  const hold = (p: Pen, k: number) => {
    const old = held.get(p);
    const r = span(p, k, p.total);
    if (r) { unwritten.add(r); held.set(p, r); }
    if (old) unwritten.delete(old);
    if (!r) { release(p); return; }
    own(p.el);
    if (k === 0) return;
    // The caret stands just after the last letter typed; after a space it waits at the word before, so it never jumps
    // to the start of the next line early.
    let j = k;
    while (j > 1 && /\s/.test(span(p, j - 1, j)?.toString() ?? '')) j--;
    const spot = [...(span(p, j - 1, j)?.getClientRects() ?? [])].at(-1);
    if (!spot?.height) return;
    let c = carets.get(p);
    if (!c) { c = document.createElement('span'); c.className = 'caret'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); carets.set(p, c); }
    c.style.cssText = `left:${spot.right + scrollX + 1}px;top:${spot.top + scrollY + spot.height * 0.1}px;height:${spot.height * 0.8}px;color:${getComputedStyle(p.el).color}`;
  };
  const tick = (now: number) => {
    frame = 0;
    let more = false;
    for (const p of pens.values()) {
      if (p.done || p.start < 0) continue;
      if (now < p.start) { more = true; continue; }
      const q = Math.min(1, (now - p.start) / p.dur);
      if (q >= 1) release(p); else { hold(p, Math.floor(p.total * q)); more = true; }
    }
    if (more) frame = requestAnimationFrame(tick);
  };
  const run = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const make = (el: HTMLElement): Pen | undefined => {
    const texts = textsOf(el), total = texts.reduce((n, t) => n + t.data.length, 0);
    if (total < 2 || !el.offsetWidth) return undefined;
    return { el, texts, total, dur: pace(total), start: -1, done: false };
  };
  // Near: the script takes the hold over just before the line shows. In view: typed, one line after another.
  const near = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      near.unobserve(e.target);
      const el = e.target as HTMLElement, p = make(el);
      if (!p) { own(el); continue; }
      pens.set(el, p); hold(p, 0);
      seen.observe(el);
    }
  }, { rootMargin: '0px 0px 50% 0px' });
  const seen = new IntersectionObserver((es) => {
    const now = performance.now();
    for (const e of es) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      const p = pens.get(e.target);
      if (!p || p.done) continue;
      p.start = Math.max(now, born + PAUSE, busyUntil + PAUSE);
      busyUntil = p.start + p.dur;
      run();
    }
  }, { threshold: 0.5 });

  const watch = (root: ParentNode) => {
    const found = root instanceof Element && root.matches(PICK) ? [root, ...root.querySelectorAll(PICK)] : [...root.querySelectorAll(PICK)];
    for (const el of found as HTMLElement[]) {
      if (pens.has(el) || el.dataset.typing !== undefined || el.dataset.written !== undefined) continue;
      el.dataset.written = '';
      near.observe(el);
    }
  };
  watch(document);
  let queued = false;
  new MutationObserver((ms) => {
    if (queued || !ms.some((m) => m.addedNodes.length)) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; watch(document); });
  }).observe(document.body, { childList: true, subtree: true });
  const all = () => { for (const p of pens.values()) if (!p.done) release(p); for (const el of document.querySelectorAll<HTMLElement>(PICK)) own(el); };
  document.addEventListener('focusin', (e) => { for (const p of pens.values()) if (!p.done && p.el.contains(e.target as Node)) release(p); });
  addEventListener('beforeprint', all);
}
