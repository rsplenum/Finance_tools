/**
 * The report as a stack (STACK1, REVIEW.md "The plan" 5, D-UX-436): its real pages piled as paper, the front ones fanned
 * a little, a tab out of the pile's edge for each chapter, the downloads beside (the caller's `children`). A tab brings its
 * chapter's page to the top; a tap on the top page opens it to read. The first time it comes into view on a device the
 * pages gather into the pile from the page above, the cover landing last and the tabs sliding out from under it: about
 * three seconds, ended by any tap, key or scroll, and still after the first time and under reduced motion.
 * It words and works out nothing: the pages are the document's own (Paper.tsx), the page numbers the PDF's (`pages`).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Doc } from '../doc/doc';
import { Paper, sheetOfPart, still } from '../Paper';
import { BUTTON } from '../fields';

/** A chapter's tab: its name, the short form a narrow tab holds, the sheet it opens and its first page in the PDF. */
export interface Chapter { name: string; short: string; part: string; sheet: number; page?: number }

/** The chapters a stack's tabs name, in the paper's order: the cover, its contents, then each section. A section that
 * shares its sheet with the one before and has no number (the declaration after the annex) gets no tab of its own. */
export function chaptersOf(doc: Doc, pages: [string, number][]): Chapter[] {
  const at = sheetOfPart(doc), out: Chapter[] = [], page = new Map(pages);
  const first = doc.parts[0];
  if (first) {
    out.push({ name: 'Cover', short: 'Cover', part: first.name, sheet: 0, page: 1 });
    if (at.has(`${first.name} 2`)) out.push({ name: 'Contents', short: 'Contents', part: `${first.name} 2`, sheet: at.get(`${first.name} 2`)!, page: 2 });
  }
  for (const p of doc.parts) {
    if (!p.section || p === first) continue;
    const m = /^(\d+)\.\s*(.*)$/.exec(p.section), sheet = at.get(p.name) ?? 0;
    if (!m && out.some((c) => c.sheet === sheet)) continue;
    const name = m ? m[2] : p.section.split('.')[0];
    out.push({ name: m ? `${m[1]}. ${name}` : name, short: m ? m[1] : name, part: p.name, sheet, page: page.get(p.section) });
  }
  return out;
}

const SEEN = 'stack-seen';
const seen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return true; } };
const see = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* a convenience */ } };

/** Where a sheet rests at a depth in the pile: each one under the top a little lower and to the right, so its edge shows;
 * the two under the top turned a touch, as hands leave a report on a desk. */
const FAN = [0, -1.4, 1.1];
const rest = (d: number) => `translate(${Math.min(d, 8) * 0.55}%, ${Math.min(d, 8) * 0.5}%) rotate(${FAN[d] ?? 0}deg)`;

export function Stack({ doc, pages, only, total, onRead, tid, children }: {
  doc: Doc; pages: [string, number][];
  /** While the report is locked, the sheets shown; the rest are blank pages that open with the download (Paper `only`). */
  only?: number;
  /** The PDF's page count, said under the pile. */
  total?: number;
  /** Opens the paper at a part, to read it whole. */
  onRead: (part: string) => void;
  tid: string;
  /** The downloads, beside the pile. */
  children?: ComponentChildren;
}) {
  const chapters = useMemo(() => chaptersOf(doc, pages), [doc, pages]);
  const [pick, setPick] = useState(0);
  const chapter = chapters[Math.min(pick, chapters.length - 1)];
  const top = chapter?.sheet ?? 0;
  const pile = useRef<HTMLDivElement>(null), tabs = useRef<HTMLDivElement>(null), was = useRef<number>();
  const sheets = () => Array.from(pile.current?.querySelectorAll<HTMLElement>(':scope > .sheets > .sheet') ?? []);
  // The depth of each sheet: the top one first, the rest in the paper's order beneath it.
  const depth = (n: number, i: number) => (i === top ? 0 : i < top ? i + 1 : i);
  useLayoutEffect(() => {
    const all = sheets(), n = all.length, from = was.current;
    all.forEach((el, i) => {
      const d = depth(n, i), to = rest(d);
      const old = el.style.transform;
      el.style.transform = to; el.style.zIndex = String(n - d);
      el.toggleAttribute('data-top', d === 0);
      if (from === undefined || from === top || still() || !old || old === to) return;
      // The page asked for slides out to the right of the pile and is laid on top at the peak of the move (film-craft 4).
      if (d === 0) el.animate([{ transform: old, zIndex: el.dataset.z ?? '1' }, { transform: 'translate(62%, -3%) rotate(4deg)', zIndex: el.dataset.z ?? '1', offset: 0.45 },
        { transform: 'translate(62%, -3%) rotate(4deg)', zIndex: String(n), offset: 0.46 }, { transform: to, zIndex: String(n) }], { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)' });
      else el.animate([{ transform: old }, { transform: to }], { duration: 420, delay: 80, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' });
    });
    all.forEach((el, i) => { el.dataset.z = String(n - depth(n, i)); });
    // A chapter that flows on under another on its sheet (the basis under the cost) is brought to the page's top edge.
    const inner = all[top]?.querySelector<HTMLElement>('.sheet-in'), at = inner?.querySelector<HTMLElement>(`[data-part="${CSS.escape(chapter?.part ?? '')}"]`);
    // Its depth in the page, summed up the offset parents to the page (offsets leave out the shift already on it).
    let y = 0, e: HTMLElement | null = at && at.previousElementSibling ? at : null;
    while (e && inner && e !== inner && inner.contains(e)) { y += e.offsetTop; e = e.offsetParent as HTMLElement | null; }
    if (inner && e && e !== inner) y -= inner.offsetTop;
    if (inner) inner.style.setProperty('--shift', y ? `${-(y - inner.clientWidth * 0.06)}px` : '0px');
    was.current = top;
  }, [top, doc, chapter?.part]);

  // The gathering, once a device, as the pile comes half into view.
  useEffect(() => {
    const root = pile.current;
    if (!root || seen() || still() || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect(); see();
      const all = sheets(), n = all.length, lift = root.getBoundingClientRect().bottom + 40;
      const runs: Animation[] = [];
      // From above, where the pages were read, the deepest first: each arcs in from the left, turning, and settles.
      all.map((el, i) => [el, depth(n, i)] as const).sort((a, b) => b[1] - a[1]).forEach(([el, d], k) => {
        const to = el.style.transform, tilt = (k % 2 ? 1 : -1) * (6 + (k % 3) * 2);
        runs.push(el.animate([{ transform: `translate(-18%, ${-lift}px) rotate(${tilt}deg)` }, { transform: `translate(-6%, -9%) rotate(${tilt / 3}deg)`, offset: 0.72 }, { transform: to }],
          { duration: d === 0 ? 900 : 680, delay: k * 170, easing: 'cubic-bezier(.25,.6,.25,1)', fill: 'backwards' }));
      });
      const last = (all.length - 1) * 170 + 700;
      tabs.current?.querySelectorAll<HTMLElement>('[data-tab]').forEach((t, k) =>
        runs.push(t.animate([{ transform: 'translateX(-105%)' }, { transform: 'none' }], { duration: 420, delay: last + k * 55, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })));
      // Any tap, key or scroll ends it: the pile as it rests.
      const end = () => { runs.forEach((a) => a.finish()); off(); };
      const evs = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
      const off = () => evs.forEach((e) => removeEventListener(e, end, true));
      evs.forEach((e) => addEventListener(e, end, { capture: true, passive: true }));
      Promise.all(runs.map((a) => a.finished)).then(off, off);
    }, { threshold: 0.5 });
    io.observe(root);
    return () => io.disconnect();
  }, []);

  if (!chapter) return null;
  const locked = only !== undefined && chapter.sheet >= only;
  return <div data-testid={tid} class="stack-wrap">
    <div class="stack-side">
    <div class="stack">
      {/* The pile is a picture of the pages: the tabs and the line under it say the same in words, and Read opens it. */}
      <div ref={pile} class="stack-pile" aria-hidden="true" onClick={() => { if (!locked) onRead(chapter.part); }}>
        <Paper doc={doc} pages={pages} label="" bare only={only} />
      </div>
      <div ref={tabs} class="stack-tabs" role="group" aria-label="Chapters">
        {chapters.map((c, i) => <button key={c.part} type="button" data-tab data-testid={`${tid}-tab`} aria-pressed={i === pick} title={c.name}
          class="stack-tab" onClick={() => setPick(i)}>
          <span class="stack-tab-short" aria-hidden="true">{c.short}</span><span class="stack-tab-name">{c.name}</span>
        </button>)}
      </div>
    </div>
    <div class="stack-say">
      <p data-testid={`${tid}-at`} class="text-sm text-ink"><span class="font-medium">{chapter.name}</span>{chapter.page ? <span class="text-ink-muted">, page {chapter.page}{total ? ` of ${total}` : ''}</span> : null}</p>
      {locked ? <p data-testid={`${tid}-locked`} class="text-sm text-ink-muted">Opens with the download</p>
        : <button type="button" data-testid={`${tid}-read`} class={`mt-1 ${BUTTON}`} onClick={() => onRead(chapter.part)}>Read this page</button>}
    </div>
    </div>
    {children && <div class="stack-files">{children}</div>}
  </div>;
}
