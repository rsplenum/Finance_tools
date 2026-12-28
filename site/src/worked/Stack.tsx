/**
 * The report as a stack (STACK1): the paper's own pages, as the PDF prints them (doc/Sheets.tsx), piled as paper with a
 * tab for each chapter and the downloads beside (the caller's `children`). The free pages are open; a page behind
 * payment is a locked card with its number.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createContext, type ComponentChildren } from 'preact';
import type { Doc } from '../doc/doc';
import { Sheets } from '../doc/Sheets';
import { reportOf, type Report } from '../doc/sheets';
import { still } from '../still';
import { useExampleOn } from '../LoadExample';
import { BUTTON } from '../fields';
import { Peek } from './Sheet';

/**
 * The downloads beside the pile say here whether they wait for a payment (UX-79.2): the line under the pile asks for one
 * only while they do, never on a free tool, an example, or a document already paid for.
 */
export const Paywall = createContext<((shut: boolean) => void) | undefined>(undefined);
export const STACK_SAYS = {
  /** The pages the pile shows, by their tabs' names: said from the tabs, so the line and the tabs never differ (UX-83.3d). */
  shows: (names: string[]) => `Showing ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? 'the first page'}.`,
  pay: 'Pay and download to open the full report.',
  open: 'Download the PDF, Excel or Word for the full report.',
};

/** A chapter's tab: its name and the page of the PDF it opens on. */
export interface Chapter { name: string; page: number; locked: boolean }
/** The tabs, one a page that a part begins on: the contents' own words, or the part's name in a paper with no contents. */
export function chaptersOf(r: Report): Chapter[] {
  return r.sheets.filter((s) => s.parts.length > 0).map((s) => {
    const part = s.parts[0].name, e = r.entries.find((x) => x.part === part), glance = /at a glance/i.test(part);
    return { name: glance ? 'At a glance' : e ? `${e.no ? `${e.no}. ` : ''}${e.words}` : part, page: s.n, locked: !!s.locked };
  });
}

const SEEN = 'stack-seen';
const seen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return true; } };
const see = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* a convenience */ } };

const FAN = [0, -1.4, 1.1];
const rest = (d: number) => `translate(${Math.min(d, 8) * 0.55}%, ${Math.min(d, 8) * 0.5}%) rotate(${FAN[d] ?? 0}deg)`;

const EMPTY: Doc = { title: '', header: '', footer: '', creator: '', parts: [] };
export function Stack({ doc: now, tid, children }: { doc?: Doc; tid: string; /** The downloads, beside the pile. */ children?: ComponentChildren }) {
  // The caller builds the paper on every draw; it is laid out again only when a word of it changed.
  const said = JSON.stringify(now), doc = useMemo(() => now ?? EMPTY, [said]), r = useMemo(() => reportOf(doc, false), [doc]), chapters = useMemo(() => chaptersOf(r), [r]), [shut, setShut] = useState<boolean>();
  // UXR1 D21: the pile opens on At a glance, the first page with something on it, never on the mostly blank cover.
  const [pick, setPick] = useState(() => Math.max(0, chapters.findIndex((c) => c.name === 'At a glance')));
  const chapter = chapters[Math.min(pick, Math.max(0, chapters.length - 1))];
  const top = (chapter?.page ?? 1) - 1;
  const pile = useRef<HTMLDivElement>(null), tabs = useRef<HTMLDivElement>(null), was = useRef<number>();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sheets = () => Array.from(pile.current?.querySelectorAll<HTMLElement>(':scope > .sheets > .sheet') ?? []);
  const depth = (n: number, i: number) => (i === top ? 0 : i < top ? i + 1 : i);

  useLayoutEffect(() => {
    const all = sheets(), n = all.length, from = was.current;
    all.forEach((el, i) => {
      const d = depth(n, i), to = rest(d);
      const old = el.style.transform;
      el.style.transform = to; el.style.zIndex = String(n - d);
      el.toggleAttribute('data-top', d === 0);
      if (from === undefined || from === top || still() || !old || old === to) return;
      if (d === 0) el.animate([{ transform: old, zIndex: el.dataset.z ?? '1' }, { transform: 'translate(62%, -3%) rotate(4deg)', zIndex: el.dataset.z ?? '1', offset: 0.45 },
        { transform: 'translate(62%, -3%) rotate(4deg)', zIndex: String(n), offset: 0.46 }, { transform: to, zIndex: String(n) }], { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)' });
      else el.animate([{ transform: old }, { transform: to }], { duration: 420, delay: 80, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' });
    });
    all.forEach((el, i) => { el.dataset.z = String(n - depth(n, i)); });
    was.current = top;
  }, [top, doc]);

  const exOnRef = useRef(false);
  exOnRef.current = !!useExampleOn();

  useEffect(() => {
    const root = pile.current;
    if (!root || seen() || still() || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect(); if (!exOnRef.current) see();
      const all = sheets(), n = all.length, lift = root.getBoundingClientRect().bottom + 40;
      const runs: Animation[] = [];
      all.map((el, i) => [el, depth(n, i)] as const).sort((a, b) => b[1] - a[1]).forEach(([el, d], k) => {
        const to = el.style.transform, tilt = (k % 2 ? 1 : -1) * (6 + (k % 3) * 2);
        runs.push(el.animate([{ transform: `translate(-18%, ${-lift}px) rotate(${tilt}deg)` }, { transform: `translate(-6%, -9%) rotate(${tilt / 3}deg)`, offset: 0.72 }, { transform: to }],
          { duration: d === 0 ? 900 : 680, delay: k * 170, easing: 'cubic-bezier(.25,.6,.25,1)', fill: 'backwards' }));
      });
      const last = (all.length - 1) * 170 + 700;
      tabs.current?.querySelectorAll<HTMLElement>('[data-tab]').forEach((t, k) =>
        runs.push(t.animate([{ transform: 'translateX(-105%)' }, { transform: 'none' }], { duration: 420, delay: last + k * 55, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })));
      const end = () => { runs.forEach((a) => a.finish()); off(); };
      const evs = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
      const off = () => evs.forEach((e) => removeEventListener(e, end, true));
      evs.forEach((e) => addEventListener(e, end, { capture: true, passive: true }));
      Promise.all(runs.map((a) => a.finished)).then(off, off);
    }, { threshold: 0.5 });
    io.observe(root);
    return () => io.disconnect();
  }, []);

  const read = () => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
    requestAnimationFrame(() => {
      const box = dialogRef.current?.querySelector<HTMLElement>('[data-paper-scroll]'), el = box?.querySelector<HTMLElement>(`[data-page="${top + 1}"]`);
      if (box && el) box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 12 });
    });
  };

  if (!chapter) return null;
  return <div data-testid={tid} class="stack-wrap">
    <div class="stack-side">
    <div class="stack">
      <div ref={pile} class="stack-pile" aria-hidden="true" onClick={() => { if (!chapter.locked) read(); }}>
        <Sheets doc={doc} label="" small preview />
      </div>
      <div ref={tabs} class="stack-tabs" role="group" aria-label="Preview pages">
        {chapters.map((c, i) => <button key={c.page} type="button" data-tab data-testid={`${tid}-tab`} aria-pressed={i === pick} title={c.name}
          class="stack-tab" onClick={() => setPick(i)}>
          <span class="stack-tab-name">{c.name}</span>
        </button>)}
      </div>
    </div>
    <div class="stack-say">
      <p data-testid={`${tid}-at`} class="text-sm text-ink"><span class="font-medium">{chapter.name}</span><span class="text-ink-muted">, page {chapter.page} of {r.total}</span></p>
      {chapter.locked ? <p data-testid={`${tid}-locked`} class="text-sm text-ink-muted">Opens with the download</p>
        : <button type="button" data-testid={`${tid}-read`} class={`mt-1 ${BUTTON}`} onClick={read}>Read this page</button>}
      <p data-testid={`${tid}-says`} class="mt-2 text-xs text-ink-muted text-pretty">{STACK_SAYS.shows(chapters.filter((c) => !c.locked).map((c) => c.name))}{shut === undefined ? '' : ` ${shut ? STACK_SAYS.pay : STACK_SAYS.open}`}</p>
    </div>
    </div>
    {children && <div class="stack-files"><Paywall.Provider value={setShut}>{children}</Paywall.Provider></div>}
    <Peek dialogRef={dialogRef} tid={`${tid}-peek`} title="Report preview" paper={<Sheets doc={doc} label="Report preview" preview />} />
  </div>;
}
