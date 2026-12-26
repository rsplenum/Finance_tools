/**
 * The report as a stack (STACK1): its preview pages piled as paper (Cover, Table of contents, At a glance),
 * the downloads beside (the caller's `children`). Detailed schedules and financial statements stay inside
 * the downloadable report rather than exposed inline on screen.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createContext, type ComponentChildren } from 'preact';
import { fenced, type Block, type Doc, type Part } from '../doc/doc';
import { Paper, freeSheets, sheetId, sheetOfPart, still, type Rest } from '../Paper';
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

/** A chapter's tab: its name, the short form a narrow tab holds, the sheet it opens and its first page in the PDF. */
export interface Chapter { name: string; short: string; part: string; sheet: number; page?: number }

/**
 * Normalizes any module's `Doc` for preview Stack display so every module shows:
 * 1) Cover page (`Cover`),
 * 2) Table of contents (`Contents`, listing all sections in the downloadable full report),
 * 3) At a glance (`doc.parts[0]`), followed by locked placeholder pages for the remaining chapters.
 */
export function previewStackDoc(
  doc: Doc | undefined,
  meta: { kicker: string; title?: string; sub?: string; facts?: [string, string][] },
): Doc {
  if (!doc) return { title: '', header: '', footer: '', creator: '', parts: [] };
  const hasCover = !!doc.parts[0]?.blocks.some((b) => b.kind === 'cover');
  if (hasCover) return doc;

  const restParts = doc.parts.map((pt, i): Part => ({
    ...pt,
    section: pt.section ?? `${i + 1}. ${pt.name}`,
  }));
  const coverBlock: Block = {
    kind: 'cover',
    kicker: meta.kicker,
    title: meta.title?.trim() || meta.kicker,
    ...(meta.sub ? { sub: meta.sub } : {}),
    lines: [],
    facts: (meta.facts ?? []).filter(([, v]) => Boolean(v)),
    ...(doc.mark ? { mark: { title: doc.mark, text: 'Draft preview — figures update live as you edit.' } } : {}),
  };
  const coverPart: Part = {
    name: 'Cover',
    blocks: [coverBlock, { kind: 'contents', title: 'Table of contents' }],
  };
  return {
    ...doc,
    parts: [coverPart, ...restParts],
  };
}

/** A paper's first page of findings, whatever its part is called: its narrow tab reads "At a glance". */
const LEAD = /at a glance|summary|estimate|schedule|eligibility/i;
/** A tab's name in the line under the pile. */
const said = (c: Chapter) => (c.short === 'Contents' ? 'Table of contents' : c.short === 'At a glance' || c.short === 'Cover' ? c.short : c.name);

/** The chapters a stack's tabs name, in the paper's order: Cover, Table of contents, At a glance, then sections. */
export function chaptersOf(doc: Doc, pages: [string, number][], previewLimit?: number): Chapter[] {
  const at = sheetOfPart(doc), out: Chapter[] = [], page = new Map(pages);
  const first = doc.parts[0];
  if (first) {
    out.push({ name: 'Cover', short: 'Cover', part: first.name, sheet: 0, page: 1 });
    // The cover's part runs on to a second sheet: the contents alone (a report), or the page itself with the contents
    // at its foot (the DSCR statement's At a glance). The tab says which (UX-83.3d): never "Contents" over a glance.
    // The contents print on the page before the first chapter's: at the cover's foot (page 1) or on a page of their own.
    const after1 = doc.parts.filter((p) => p !== first && p.section).map((p) => page.get(p.section as string)).find((n) => n !== undefined);
    const second = at.get(`${first.name} 2`), after = first.blocks.slice(first.blocks.findIndex((b) => b.kind === 'cover') + 1);
    if (second !== undefined) out.push(after.every((b) => b.kind === 'contents')
      ? { name: 'Table of contents', short: 'Contents', part: `${first.name} 2`, sheet: second, page: Math.max(1, (after1 ?? 3) - 1) }
      : { name: first.name, short: LEAD.test(first.name) ? 'At a glance' : first.name, part: `${first.name} 2`, sheet: second, page: 1 });
  }
  for (const p of doc.parts) {
    if (!p.section || p === first) continue;
    const m = /^(\d+)\.\s*(.*)$/.exec(p.section), sheet = at.get(p.name) ?? 0;
    if (previewLimit !== undefined && (sheet >= previewLimit || out.some((c) => c.sheet === sheet))) continue;
    if (!m && out.some((c) => c.sheet === sheet)) continue;
    const name = m ? m[2] : p.section.split('.')[0];
    const isGlance = LEAD.test(p.name);
    out.push({
      name: m ? `${m[1]}. ${name}` : name,
      short: isGlance ? 'At a glance' : m ? m[1] : name,
      part: p.name,
      sheet,
      page: page.get(p.section),
    });
  }
  return out;
}

const SEEN = 'stack-seen';
const seen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return true; } };
const see = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* a convenience */ } };

const FAN = [0, -1.4, 1.1];
const rest = (d: number) => `translate(${Math.min(d, 8) * 0.55}%, ${Math.min(d, 8) * 0.5}%) rotate(${FAN[d] ?? 0}deg)`;

export function Stack({ doc: whole, pages = [], only: asked, total, rest: more, onRead, tid, previewOnly = true, children }: {
  doc: Doc; pages?: [string, number][];
  /** Without `previewOnly`: the number of unlocked sheets. A preview counts its own (`freeSheets`). */
  only?: number;
  /** The PDF's page count, said under the pile. */
  total?: number;
  /** Where the download is another paper than the one piled: its contents and its pages (UX-93, Paper.tsx). */
  rest?: Rest;
  /** Opens the paper at a part, to read it whole. When omitted, opens a built-in preview dialog. */
  onRead?: (part: string) => void;
  tid: string;
  /** When true, exposes only Cover, Table of contents, and At a glance tabs (full statements stay in the download). */
  previewOnly?: boolean;
  /** The downloads, beside the pile. */
  children?: ComponentChildren;
}) {
  // UX-83.1: the pile shows what the free preview PDF holds, no more: the sheets of the paper's free parts, with the
  // first part behind payment on a sheet of its own, locked.
  const doc = useMemo(() => (previewOnly ? fenced(whole).doc : whole), [whole, previewOnly]);
  const only = previewOnly ? freeSheets(doc) : asked;
  const previewCap = previewOnly ? only : undefined;
  const [shut, setShut] = useState<boolean>();
  const chapters = useMemo(() => chaptersOf(doc, pages, previewCap), [doc, pages, previewCap]);
  // UXR1 D21: the pile opens on At a glance, the first page with something on it, never on the mostly blank cover.
  const [pick, setPick] = useState(() => Math.max(0, chapters.findIndex((c) => c.short === 'At a glance')));
  const chapter = chapters[Math.min(pick, Math.max(0, chapters.length - 1))];
  const top = chapter?.sheet ?? 0;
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
    const inner = all[top]?.querySelector<HTMLElement>('.sheet-in'), at = inner?.querySelector<HTMLElement>(`[data-part="${CSS.escape(chapter?.part ?? '')}"]`);
    let y = 0, e: HTMLElement | null = at && at.previousElementSibling ? at : null;
    while (e && inner && e !== inner && inner.contains(e)) { y += e.offsetTop; e = e.offsetParent as HTMLElement | null; }
    if (inner && e && e !== inner) y -= inner.offsetTop;
    if (inner) inner.style.setProperty('--shift', y ? `${-(y - inner.clientWidth * 0.06)}px` : '0px');
    was.current = top;
  }, [top, doc, chapter?.part]);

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

  const openPart = (part: string) => {
    if (onRead) { onRead(part); return; }
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
    requestAnimationFrame(() => {
      const box = dialogRef.current?.querySelector<HTMLElement>('[data-paper-scroll]');
      const el = dialogRef.current?.querySelector<HTMLElement>(`[data-part="${CSS.escape(part)}"]`);
      if (box && el) box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 12 });
    });
  };

  if (!chapter) return null;
  const locked = only !== undefined && chapter.sheet >= only;
  return <div data-testid={tid} class="stack-wrap">
    <div class="stack-side">
    <div class="stack">
      <div ref={pile} class="stack-pile" aria-hidden="true" onClick={() => { if (!locked) openPart(chapter.part); }}>
        <Paper doc={doc} pages={pages} label="" bare only={only} rest={more && { ...more, all: true }} />
      </div>
      <div ref={tabs} class="stack-tabs" role="group" aria-label="Preview pages">
        {chapters.map((c, i) => <button key={c.part} type="button" data-tab data-testid={`${tid}-tab`} aria-pressed={i === pick} title={c.name}
          class="stack-tab" onClick={() => setPick(i)}>
          <span class="stack-tab-short" aria-hidden="true">{c.short}</span><span class="stack-tab-name">{c.name}</span>
        </button>)}
      </div>
    </div>
    <div class="stack-say">
      <p data-testid={`${tid}-at`} class="text-sm text-ink"><span class="font-medium">{chapter.name}</span>{chapter.page ? <span class="text-ink-muted">, page {chapter.page}{total ? ` of ${total}` : ''}</span> : null}</p>
      {locked ? <p data-testid={`${tid}-locked`} class="text-sm text-ink-muted">Opens with the download</p>
        : <button type="button" data-testid={`${tid}-read`} class={`mt-1 ${BUTTON}`} onClick={() => openPart(chapter.part)}>Read this page</button>}
      <p data-testid={`${tid}-says`} class="mt-2 text-xs text-ink-muted text-pretty">{STACK_SAYS.shows(chapters.filter((c) => only === undefined || c.sheet < only).map(said))}{shut === undefined ? '' : ` ${shut ? STACK_SAYS.pay : STACK_SAYS.open}`}</p>
    </div>
    </div>
    {children && <div class="stack-files"><Paywall.Provider value={setShut}>{children}</Paywall.Provider></div>}
    {!onRead && (
      <Peek dialogRef={dialogRef} tid={`${tid}-peek`} title="Report preview" paper={<Paper doc={doc} pages={pages} label="Report preview" only={only} />} />
    )}
  </div>;
}
