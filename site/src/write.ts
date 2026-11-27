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
 *
 * Small text is written another way (HOME4, Rahul, 27-11-2026, note 2; measured on his recording of antigravity.google):
 * a line marked `data-sweep` is laid out whole and in place from the start, and shows left to right, one line of the
 * paragraph after another, under a soft edge some six letters wide, about 200 letters a second, with no caret. The words
 * are untouched here too: a mask over the paragraph, one layer to each line, shows what has been written, and once
 * written the mask goes, so at rest it is the page's own text at its own contrast. global.css holds it from the first
 * paint as it holds a typed line; focus inside or printing shows it at once.
 */
const PICK = '[data-type]', SWEEP = '[data-sweep]';
/** Their pace: a line takes about 2 s (51 letters in 2.2 s, 105 in 2.1 s), never under 0.6 s, at an even pace. */
export const pace = (letters: number) => Math.round(Math.min(2100, Math.max(600, letters * 42)));
/** The pause before a first screen's line types, and between one line and the next. */
export const PAUSE = 300;
/** Small text: about 200 letters a second (three lines of 50 in 0.7 s on their page), never under 0.35 s nor over 1.5 s. */
export const sweepPace = (letters: number) => Math.round(Math.min(1500, Math.max(350, letters * 5)));
/** A swept line follows the line before it this soon after a typed line, and overlaps the swept one before it by 40%. */
const SWEEP_GAP = 120, SWEEP_OVERLAP = 0.4;

interface Pen { el: HTMLElement; texts: Text[]; total: number; dur: number; start: number; done: boolean; sweep?: boolean }

/** A paragraph's lines, each as one box in the paragraph's own place (its border box), from the boxes its text makes. */
export function linesOf(el: Element) {
  const r = document.createRange();
  r.selectNodeContents(el);
  const box = el.getBoundingClientRect(), lines: { l: number; t: number; r: number; b: number }[] = [];
  for (const q of r.getClientRects()) {
    if (!q.width || !q.height) continue;
    const mid = (q.top + q.bottom) / 2, line = lines.find((x) => mid > x.t && mid < x.b);
    if (line) { line.l = Math.min(line.l, q.left); line.r = Math.max(line.r, q.right); line.t = Math.min(line.t, q.top); line.b = Math.max(line.b, q.bottom); }
    else lines.push({ l: q.left, t: q.top, r: q.right, b: q.bottom });
  }
  return lines.sort((a, b) => a.t - b.t).map((x) => ({ x: x.l - box.left, y: x.t - box.top, w: x.r - x.l, h: x.b - x.t }));
}

/** The mask that shows a paragraph written `q` of the way (0 to 1): the lines done whole, the one being written up to a soft edge. */
export function sweepMask(lines: ReturnType<typeof linesOf>, q: number, edge: number) {
  let d = q * lines.reduce((n, l) => n + l.w + edge, 0);
  const layers: string[] = [];
  for (const l of lines) {
    if (d <= 0) break;
    const pad = l.h * 0.2, at = `${(l.x - 3).toFixed(1)}px ${(l.y - pad).toFixed(1)}px / ${(l.w + 6).toFixed(1)}px ${(l.h + 2 * pad).toFixed(1)}px no-repeat`;
    layers.push(d >= l.w + edge ? `linear-gradient(#000, #000) ${at}` : `linear-gradient(90deg, #000 ${(d - edge + 3).toFixed(1)}px, transparent ${(d + 3).toFixed(1)}px) ${at}`);
    d -= l.w + edge;
  }
  return layers.length ? layers.join(', ') : 'linear-gradient(transparent, transparent)';
}

export function write() {
  const reg = (CSS as unknown as { highlights?: Map<string, unknown> }).highlights;
  const Hl = (globalThis as unknown as { Highlight?: new (...r: Range[]) => Set<Range> }).Highlight;
  // No highlights: global.css held no typed line back either (its @supports), so those simply stand; small text still sweeps.
  const types = Boolean(reg && Hl);
  const unwritten = types ? new Hl!() : new Set<Range>();
  if (types) reg!.set('unwritten', unwritten);
  const pick = types ? `${PICK}, ${SWEEP}` : SWEEP;
  const pens = new Map<Element, Pen>(), held = new Map<Pen, Range>(), carets = new Map<Pen, HTMLElement>();
  const born = performance.now();
  let frame = 0;
  /** The lines come into view and not yet done, in the order they came. */
  let queue: Pen[] = [];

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
  /** Hand the line from global.css's hold to the script's, in one frame: the highlight (or the mask) first, then the mark. */
  const own = (el: HTMLElement) => { if (el.matches(SWEEP)) el.dataset.sweeping = ''; else el.dataset.typing = ''; };
  const mask = (el: HTMLElement, m: string) => { el.style.setProperty('-webkit-mask', m); el.style.setProperty('mask', m); };
  const unmask = (el: HTMLElement) => { el.style.removeProperty('-webkit-mask'); el.style.removeProperty('mask'); };
  const sweepTo = (p: Pen, q: number) => {
    mask(p.el, sweepMask(linesOf(p.el), q, parseFloat(getComputedStyle(p.el).fontSize) * 3));
    own(p.el);
  };
  const release = (p: Pen) => {
    p.done = true;
    if (p.sweep) { own(p.el); unmask(p.el); p.el.dataset.swept = ''; return; }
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
      if (q >= 1) release(p);
      else { if (p.sweep) sweepTo(p, q); else hold(p, Math.floor(p.total * q)); more = true; }
    }
    if (more) frame = requestAnimationFrame(tick);
  };
  const run = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const make = (el: HTMLElement): Pen | undefined => {
    const texts = textsOf(el), total = texts.reduce((n, t) => n + t.data.length, 0);
    if (total < 2 || !el.offsetWidth) return undefined;
    if (el.matches(SWEEP)) {
      const letters = (el.textContent ?? '').replace(/\s+/g, ' ').trim().length;
      return { el, texts, total, dur: sweepPace(letters), start: -1, done: false, sweep: true };
    }
    return { el, texts, total, dur: pace(total), start: -1, done: false };
  };
  // Near: the script takes the hold over just before the line shows. In view: typed, one line after another.
  const near = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      near.unobserve(e.target);
      const el = e.target as HTMLElement, p = make(el);
      if (!p) { own(el); continue; }
      pens.set(el, p);
      if (p.sweep) sweepTo(p, 0); else hold(p, 0);
      seen.observe(el);
    }
  }, { rootMargin: '0px 0px 50% 0px' });
  // Each line waits for the one before it only while that one is still on screen: a line scrolled away unfinished is
  // shown whole, and those after it close up, so a fast scroller never meets a queue of held lines (HOME4).
  const plan = (now: number) => {
    queue = queue.filter((p) => !p.done);
    let busy = 0;
    for (const p of queue) {
      if (p.start < 0 || now < p.start) p.start = Math.max(now, born + PAUSE, busy ? busy + (p.sweep ? SWEEP_GAP : PAUSE) : 0);
      busy = p.start + p.dur * (p.sweep ? 1 - SWEEP_OVERLAP : 1);
    }
  };
  const seen = new IntersectionObserver((es) => {
    let changed = false;
    for (const e of es) {
      const p = pens.get(e.target);
      if (!p || p.done) { seen.unobserve(e.target); continue; }
      if (e.intersectionRatio >= 0.5 && p.start < 0) { queue.push(p); changed = true; }
      else if (!e.isIntersecting && p.start >= 0) { release(p); seen.unobserve(e.target); changed = true; }
    }
    if (changed) { plan(performance.now()); run(); }
  }, { threshold: [0, 0.5] });

  const watch = (root: ParentNode) => {
    const found = root instanceof Element && root.matches(pick) ? [root, ...root.querySelectorAll(pick)] : [...root.querySelectorAll(pick)];
    for (const el of found as HTMLElement[]) {
      if (pens.has(el) || el.dataset.typing !== undefined || el.dataset.sweeping !== undefined || el.dataset.written !== undefined) continue;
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
  const all = () => { for (const p of pens.values()) if (!p.done) release(p); for (const el of document.querySelectorAll<HTMLElement>(pick)) { own(el); unmask(el); } };
  document.addEventListener('focusin', (e) => { for (const p of pens.values()) if (!p.done && p.el.contains(e.target as Node)) release(p); });
  addEventListener('beforeprint', all);
}
