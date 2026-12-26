/**
 * The credit officer's notepad (REPORT37-W4, PR-23, PR-31): the report page's right pane, one page in view at a time and
 * never a long scroll. Case notes (every answer, changed where it stands, the officer's queries under the line they
 * question), At a glance (the PDF's page 2, from the report's own document), Assumptions, then the report itself, a page a
 * chapter with every chapter's bookmark in one row under it. A page turns by a tab, a bookmark, a swipe or a sideways
 * scroll; the new page is opaque and slides over the old, so two never show through each other. On a phone the same pane
 * opens over the whole screen from the officer's bar. Nothing here works out a figure (rule 12).
 */
import type { ComponentChildren } from 'preact';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { PaperPart } from '../Paper';
import type { Doc } from '../doc/doc';
import { still } from '../still';
import type { SheetFinPair, SheetKpi } from '../worked/LiveSheet';
import type { Assumption } from './Review';
import type { PaperPages } from './pages';
import { assumedLines, glancePart, isFront, PAD_TABS, type PadPage, type PadTab } from './notepad';
import type { OfficerAsked } from './officer-notes';
import type { NoteBlank, NoteLine, NotePart } from './Review';
import { CoverPage, type CoverPicked } from './Cover';
import type { Trade } from '../doc/cover-art';

type Edit = (done: () => void) => ComponentChildren;
const SAY = {
  notepad: "Officer's notepad", pages: 'Pages of the notepad', chapters: 'Chapters of the report', prev: 'Previous page', next: 'Next page', close: 'Close the notepad',
  noAnswers: 'Your answers appear here as you give them, and you can change them at any time.',
  empty: (on: boolean) => (on ? 'Hide empty fields' : 'Show empty fields'), answered: (n: number, of: number) => `${n}/${of} answered`, consistent: 'Consistent',
  queries: (n: number) => `${n} ${n === 1 ? 'query' : 'queries'}`, wait: (n: number) => `This page fills once ${n === 1 ? '1 more answer is' : `${n} more answers are`} in.`, toNext: 'Go to the next question',
  noPage: 'No figures yet for this page.', soFar: 'Known so far', alsoAssumed: 'Also assumed', cost: 'Cost of project', finance: 'Means of finance',
  opens: (page?: number) => (page ? `Page ${page} of the report. Shown in full in the download.` : 'Shown in full in the download.'), holds: 'In this chapter',
};

/** The officer's query under the line it questions: the figures as an equation, then what they would ask. */
function Asked({ q, onChange }: { q: OfficerAsked; onChange?: () => void }) {
  return <div class="pad-ask" data-tone={q.tone} data-testid={`pad-ask-${q.id}`}>
    <p class="pad-ask-eq">{q.eq}</p>
    <p>{q.says} {q.question}</p>
    {onChange && <button type="button" class="pad-ask-fix" onClick={onChange}>Change</button>}
  </div>;
}
function Line({ l, editing, edit, leave }: { l: NoteLine; editing: boolean; edit: (key: string | null) => void; leave: (go: () => void) => void }) {
  const open = () => (l.inline ? edit(editing ? null : l.key) : leave(l.go));
  return <li data-editing={editing || undefined}>
    <button type="button" class="pad-row" data-case-entry="" data-k={l.key} data-off={l.limit ? '' : undefined} aria-expanded={l.inline ? editing : undefined} onClick={open}>
      <span class="pad-what">{l.label}{l.yours && <span class="pad-quiet"> · Yours</span>}</span>
      <span class="pad-value">{l.value ?? l.text}</span>
      {l.sub && <span class="pad-sub">{l.sub}</span>}
      {l.limit && <span class="pad-warn">{l.limit}</span>}
      {l.note && !l.limit && <span class={l.note.quiet ? 'pad-sub' : 'pad-warn'} data-testid={l.note.testid}>{l.note.text}</span>}
      {l.was !== undefined && <span class="pad-sub" data-testid="case-changed">Changed from {l.was}</span>}
    </button>
    {editing && l.inline && <div class="ls-inline-edit" data-testid={`inline-${l.key}`}>{l.inline(() => edit(null))}</div>}
    {l.asks.map((q) => <Asked key={q.id} q={q} onChange={editing ? undefined : open} />)}
  </li>;
}
/** The fields left blank, by name alone: a tap opens the one tapped. */
function Blanks({ list, editing, edit, leave }: { list: NoteBlank[]; editing: string | null; edit: (key: string | null) => void; leave: (go: () => void) => void }) {
  const at = list.find((b) => b.key === editing);
  return <div class="pad-blanks">
    <ul>{list.map((b) => <li key={b.key}><button type="button" class="pad-blank" data-needed={b.wanted || undefined} aria-expanded={b.inline ? editing === b.key : undefined}
      onClick={() => (b.inline ? edit(editing === b.key ? null : b.key) : leave(b.go))}>{b.label}</button></li>)}</ul>
    {at?.inline && <div class="ls-inline-edit" data-testid={`inline-${at.key}`}>{at.inline(() => edit(null))}</div>}
  </div>;
}

function CaseNotes({ parts, answered, of, queries, step, leave }: { parts: NotePart[]; answered: number; of: number; queries: number; step: string; leave: (go: () => void) => void }) {
  const [editing, edit] = useState<string | null>(null), [empty, setEmpty] = useState(false);
  const shown = parts.filter((p) => p.lines.length || p.loose.length || (empty && p.blanks.length)), box = useRef<HTMLDivElement>(null);
  // The part the question in hand belongs to is brought into view inside the page, never the window.
  const here = parts.find((p) => (p.steps as string[]).includes(step))?.id;
  useEffect(() => {
    const el = here && box.current?.querySelector<HTMLElement>(`[data-part-id="${here}"]`), page = el && el.closest<HTMLElement>('.pad-page');
    if (!el || !page || editing) return;
    const top = el.getBoundingClientRect().top - page.getBoundingClientRect().top;
    if (top < 0 || top > page.clientHeight - 80) page.scrollTo({ top: page.scrollTop + top - 40 });
  }, [here]);
  return <div ref={box} data-testid="pad-notes">
    <div class="pad-top">
      <p data-testid="pad-count"><strong class="num">{SAY.answered(answered, of)}</strong>{answered > 0 && <> · <span data-tone={queries ? 'ask' : 'good'}>{queries ? SAY.queries(queries) : SAY.consistent}</span></>}</p>
      <button type="button" class="pad-quiet-button" aria-pressed={empty} data-testid="pad-empty" onClick={() => setEmpty(!empty)}>{SAY.empty(empty)}</button>
    </div>
    {!shown.length && <p class="pad-lead">{SAY.noAnswers}</p>}
    {shown.map((p) => <section key={p.id} data-part-id={p.id} class="pad-part" aria-labelledby={`pad-${p.id}-h`}>
      <h3 id={`pad-${p.id}-h`} class="pad-head"><span>{p.name}</span></h3>
      {(p.lines.length > 0 || p.added.length > 0 || p.total) && <ul class="pad-rows">
        {p.lines.map((l) => <Line key={l.key} l={l} editing={editing === l.key} edit={edit} leave={leave} />)}
        {p.added.map((a) => <li key={a.label}><p class="pad-row pad-added"><span class="pad-what">{a.label}</span><span class="pad-value">{a.value}</span></p></li>)}
        {p.total && <li><p class="pad-row pad-total"><span class="pad-what">{p.total.label}</span><span class="pad-value">{p.total.value}</span></p></li>}
      </ul>}
      {p.loose.map((q) => { const b = p.blanks.find((x) => x.key === q.box); return <Asked key={q.id} q={q} onChange={b ? () => { setEmpty(true); if (b.inline) edit(b.key); else leave(b.go); } : undefined} />; })}
      {empty && p.blanks.length > 0 && <Blanks list={p.blanks} editing={editing} edit={edit} leave={leave} />}
    </section>)}
  </div>;
}

/** Before the figures are ready: what is known already, and one way to the next question. Never a table of dashes. */
function Waiting({ left, stuck, kpis, sides, onNext }: { left: number; stuck?: string; kpis: SheetKpi[]; sides?: SheetFinPair; onNext: () => void }) {
  const known = kpis.filter((k) => k.value);
  const table = (title: string, rows: SheetFinPair['leftRows'], total: { label: string; amount: string }) => rows.length > 0 && <div>
    <h3 class="pad-head"><span>{title}</span></h3>
    <ul class="pad-rows">{rows.map((r) => <li key={r.key}><p class="pad-row pad-added"><span class="pad-what">{r.label}</span><span class="pad-value">{r.amount}</span></p></li>)}
      {total.amount !== '—' && <li><p class="pad-row pad-total"><span class="pad-what">{total.label}</span><span class="pad-value">{total.amount}</span></p></li>}</ul>
  </div>;
  return <div data-testid="pad-waiting">
    <p class="pad-lead">{left > 0 ? SAY.wait(left) : stuck ?? SAY.noPage}</p>
    {left > 0 && <button type="button" class="pad-go" onClick={onNext}>{SAY.toNext}</button>}
    {known.length > 0 && <><h3 class="pad-head"><span>{SAY.soFar}</span></h3>
      <dl class="pad-known">{known.map((k) => <div key={k.id}><dt>{k.label}</dt><dd>{k.value}</dd></div>)}</dl></>}
    {sides && <div class="pad-sides">{table(sides.leftTitle, sides.leftRows, sides.leftTotal)}{table(sides.rightTitle, sides.rightRows, sides.rightTotal)}</div>}
  </div>;
}

function Assumed({ doc, rows, inlineFor, inlineAssumedFor, leave }: { doc?: Doc; rows: Assumption[]; inlineFor: (box: string) => Edit | undefined; inlineAssumedFor: (a: Assumption) => Edit | undefined; leave: (go: () => void) => void }) {
  const [editing, edit] = useState<string | null>(null), lines = doc ? assumedLines(doc) : [], held = new Set(lines.map((l) => l.box).filter(Boolean));
  const rest = rows.filter((a) => !a.to || !held.has(a.to));
  const row = (key: string, what: string, value: string, basis: string | undefined, inline: Edit | undefined, go?: () => void) => <li key={key} data-editing={editing === key || undefined}>
    {inline || go ? <button type="button" class="pad-row pad-wide" aria-expanded={inline ? editing === key : undefined} onClick={() => (inline ? edit(editing === key ? null : key) : go && leave(go))}>
      <span class="pad-what">{what}</span><span class="pad-value">{value}</span>{basis && <span class="pad-sub">{basis}</span>}</button>
      : <p class="pad-row pad-wide pad-added"><span class="pad-what">{what}</span><span class="pad-value">{value}</span>{basis && <span class="pad-sub">{basis}</span>}</p>}
    {editing === key && inline && <div class="ls-inline-edit" data-testid={`inline-${key}`}>{inline(() => edit(null))}</div>}
  </li>;
  return <div data-testid="pad-assumed">
    {lines.length > 0 && <ul class="pad-rows">{lines.map((l, i) => row(`line-${i}`, l.what, l.value, l.basis === 'Assumed' ? undefined : l.basis, l.box ? inlineFor(l.box) : undefined))}</ul>}
    {rest.length > 0 && <>{lines.length > 0 && <h3 class="pad-head"><span>{SAY.alsoAssumed}</span></h3>}
      <ul class="pad-rows">{rest.map((a) => row(a.id, a.what, a.shown, a.brief, inlineAssumedFor(a), a.go ? () => a.go!(new Event('click')) : undefined))}</ul></>}
  </div>;
}

/** The report's own contents: each line a way to its page, with the page it has in the download. */
function Contents({ pages, counted, go }: { pages: PadPage[]; counted?: PaperPages; go: (id: string) => void }) {
  const at = new Map(counted?.sections ?? []);
  return <div class="pad-contents"><h3 class="pad-page-title">Contents</h3>
    <ol>{pages.filter((p) => p.kind === 'part').map((p) => { const n = at.get(p.title); return <li key={p.id}><button type="button" onClick={() => go(p.id)}>
      <span class="pad-mark num" aria-hidden="true">{p.mark === p.name || p.mark === 'Glance' ? '' : p.mark}</span><span>{p.name}</span>{n !== undefined && <><i aria-hidden="true" /><span class="num"><span class="sr-only">page </span>{n}</span></>}</button></li>; })}</ol>
  </div>;
}
/** A chapter behind payment: what it holds and where it is, never an empty page. */
function Locked({ page, n }: { page: PadPage; n?: number }) {
  return <div class="pad-locked" data-testid="pad-locked">
    {page.mark !== page.name && <p class="pad-locked-mark num" aria-hidden="true">{page.mark}</p>}
    <h3 class="pad-page-title">{page.name}</h3>
    {page.holds.length > 0 && <><p class="pad-quiet">{SAY.holds}</p><ul>{page.holds.map((h) => <li key={h}>{h}</li>)}</ul></>}
    <p class="pad-locked-says">{SAY.opens(n)}</p>
  </div>;
}

export interface NotepadProps {
  tab: PadTab; onTab: (t: PadTab) => void;
  /** The report's page in view, by its id. */
  page: string; onPage: (id: string) => void;
  /** Open over the screen, on a phone. */
  open: boolean; onClose: () => void; head: ComponentChildren;
  step: string; parts: NotePart[]; answered: number; of: number; queries: number;
  left: number; /** The engine's own reason when it gives no figures. */ stuck?: string; onNext: () => void; kpis: SheetKpi[]; sides?: SheetFinPair;
  assumed: Assumption[]; inlineFor: (box: string) => Edit | undefined; inlineAssumedFor: (a: Assumption) => Edit | undefined;
  /** The report's document, once its figures are ready, and its pages. */
  doc?: Doc; pages: PadPage[]; counted?: PaperPages;
  /** The drawing the owner picked for the cover, if any, the trade their words suggest, and what a tap on one does. */
  cover?: CoverPicked; trade: Trade; onCover: (c: CoverPicked | undefined) => void;
  /** The report type, the format and the one button. */
  files?: ComponentChildren;
  /** Said while the project does not stand yet: the report is out of reach until it does (UX-96.7). */
  gate?: string;
}

const SWIPE = 48, WHEEL = 60;
/** Whether a sideways move belongs to a table with room of its own to scroll, or to the page. */
const scrolls = (from: EventTarget | null, page: HTMLElement) => { for (let el = from as HTMLElement | null; el && el !== page; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };

export function Notepad(p: NotepadProps) {
  const seq = [...PAD_TABS.slice(0, 3).map((t) => t.id as string), ...(p.gate ? [] : p.pages.length ? p.pages.map((x) => `r:${x.id}`) : ['r:'])];
  const at = p.tab === 'report' ? (p.pages.some((x) => x.id === p.page) ? `r:${p.page}` : seq[3]) : p.tab, here = seq.indexOf(at);
  const root = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null), ghost = useRef<HTMLDivElement>(null), rail = useRef<HTMLOListElement>(null);
  const turn = useRef<{ dir: 1 | -1; from: number }>();
  const go = useCallback((id: string, from = 0) => {
    const to = seq.indexOf(id);
    if (to < 0 || to === here) return;
    // The page turned away stays where it was, opaque and out of reach, until the new one has covered it.
    const old = page.current, back = ghost.current;
    if (old && back && !still()) {
      const copy = old.cloneNode(true) as HTMLElement;
      copy.removeAttribute('id');
      copy.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
      copy.querySelectorAll('[data-testid]').forEach((x) => x.removeAttribute('data-testid'));
      const top = old.scrollTop;
      back.replaceChildren(copy);
      copy.style.transform = from ? `translateX(${from}px)` : '';
      copy.scrollTop = top;
    }
    turn.current = { dir: to > here ? 1 : -1, from };
    if (id.startsWith('r:')) { p.onTab('report'); p.onPage(id.slice(2)); } else p.onTab(id as PadTab);
  }, [here, seq.join('|')]);
  // The new page lands at its top; it slides in over the old one, which is taken away as it lands.
  useLayoutEffect(() => {
    const el = page.current, t = turn.current;
    if (!el) return;
    el.scrollTop = 0; el.style.transform = '';
    turn.current = undefined;
    const clear = () => ghost.current?.replaceChildren();
    if (!t || !!still() || !el.animate) { clear(); return; }
    const run = el.animate([{ transform: `translateX(calc(${t.dir * 100}% + ${t.from}px))` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.22, 0.8, 0.28, 1)' });
    run.onfinish = clear; run.oncancel = clear;
    return () => run.cancel();
  }, [at]);
  // The chapter in view is brought to the middle of its row; at the front pages the row goes back to its start.
  useEffect(() => { const box = rail.current; if (!box) return; const el = box.querySelector<HTMLElement>('[aria-current]');
    box.scrollTo({ left: el ? el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2 : 0, behavior: !still() ? 'smooth' : 'auto' }); }, [at, p.pages.length]);
  // A wheel turned over the row moves it sideways, and a mouse drags it, as a finger does.
  useEffect(() => {
    const box = rail.current;
    if (!box) return;
    let from: { x: number; left: number; far: boolean } | undefined;
    const room = () => box.scrollWidth > box.clientWidth + 1;
    const wheel = (e: WheelEvent) => { if (!room() || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; e.preventDefault(); box.scrollLeft += e.deltaY; };
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button === 0 && room()) from = { x: e.clientX, left: box.scrollLeft, far: false }; };
    const move = (e: PointerEvent) => { if (!from) return; const dx = e.clientX - from.x; if (Math.abs(dx) > 5) from.far = true; if (from.far) box.scrollLeft = from.left - dx; };
    const up = () => { const far = from?.far; from = undefined; if (!far) return;
      // The release that ends a drag is not a tap on the chapter under it.
      const stop = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
      box.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => box.removeEventListener('click', stop, { capture: true }), 60); };
    box.addEventListener('wheel', wheel, { passive: false }); box.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up);
    return () => { box.removeEventListener('wheel', wheel); box.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  }, [p.pages.length > 0, p.gate]);

  // A swipe turns the page and the page follows the finger; a mouse drags the report's pages, whose words are not for typing in.
  const drag = useRef<{ id: number; x: number; y: number; on: boolean }>();
  const step = (n: 1 | -1, from = 0) => { const to = seq[here + n]; if (to) go(to, from); };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && (e.button !== 0 || p.tab !== 'report' || (e.target as HTMLElement).closest('button, a, input, select, textarea, label'))) return;
    if ((e.target as HTMLElement).closest('input, select, textarea') || (page.current && scrolls(e.target, page.current))) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current, el = page.current;
    if (!d || !el || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; if (Math.abs(dx) < Math.abs(dy) * 1.5) { drag.current = undefined; return; } d.on = true; el.setPointerCapture?.(e.pointerId); }
    const end = !seq[here + (dx < 0 ? 1 : -1)];
    el.style.transform = !still() ? `translateX(${end ? dx / 4 : dx}px)` : '';
  };
  const onUp = (e: PointerEvent) => {
    const d = drag.current, el = page.current;
    drag.current = undefined;
    if (!d?.on || !el) return;
    const dx = e.clientX - d.x, n = dx < 0 ? 1 : -1;
    // The tap that ends a swipe is not a tap on the row under it.
    const stop = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
    view.current?.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => view.current?.removeEventListener('click', stop, { capture: true }), 60);
    if (e.type === 'pointerup' && Math.abs(dx) > SWIPE && seq[here + n]) { step(n, !still() ? dx : 0); return; }
    const was = el.style.transform; el.style.transform = '';
    if (!still() && was) el.animate?.([{ transform: was }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
  };
  // A trackpad's sideways scroll turns one page a push, however long the push runs on.
  const step0 = useRef(step); step0.current = step;
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    let sum = 0, held = false, idle = 0;
    const f = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || (page.current && scrolls(e.target, page.current))) return;
      e.preventDefault();
      clearTimeout(idle); idle = window.setTimeout(() => { sum = 0; held = false; }, 220);
      if (held) return;
      sum += e.deltaX;
      if (Math.abs(sum) > WHEEL) { held = true; step0.current(sum > 0 ? 1 : -1); }
    };
    el.addEventListener('wheel', f, { passive: false });
    return () => { el.removeEventListener('wheel', f); clearTimeout(idle); };
  }, []);

  // Open over a phone's screen: everything under it is out of reach, the page keeps its place, Escape closes it.
  const shut = useRef(p.onClose); shut.current = p.onClose;
  useEffect(() => {
    const el = root.current;
    if (!p.open || !el) return;
    const under: HTMLElement[] = [], html = document.documentElement, was = html.style.overflow, from = document.activeElement as HTMLElement | null;
    for (let x: HTMLElement | null = el; x && x !== document.body; x = x.parentElement) for (const y of x.parentElement?.children ?? []) if (y !== x && y instanceof HTMLElement && !y.inert && !/^(SCRIPT|STYLE|LINK)$/.test(y.tagName)) { y.inert = true; under.push(y); }
    html.style.overflow = 'hidden';
    el.querySelector<HTMLElement>('[data-pad-close]')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') shut.current(); };
    // Turned to its side or widened past the phone's layout, the pane is back in its column.
    const wide = matchMedia('(width >= 64rem)'), off = () => { if (wide.matches) shut.current(); };
    addEventListener('keydown', key); wide.addEventListener('change', off);
    return () => { under.forEach((y) => { y.inert = false; }); html.style.overflow = was; removeEventListener('keydown', key); wide.removeEventListener('change', off); from?.focus?.({ preventScroll: true }); };
  }, [p.open]);
  /** Leaves for a question on the page: the pane closes first on a phone. */
  const leave = (f: () => void) => { if (p.open) { p.onClose(); requestAnimationFrame(() => requestAnimationFrame(f)); } else f(); };

  const now = p.tab === 'report' ? p.pages.find((x) => `r:${x.id}` === at) : undefined, sections = new Map(p.counted?.sections ?? []);
  const glance = (p.tab === 'glance' || now?.mark === 'Glance') && p.doc ? glancePart(p.doc) : undefined, front = p.pages.filter(isFront), rest = p.pages.filter((x) => !isFront(x));
  // The glance is one page wherever it is read: At a glance and the report's own page are the same drawing.
  const glancePage = glance && p.doc ? <div class="pad-glance"><PaperPart doc={{ ...p.doc, header: '', parts: [glance] }} part={glance.name} testid="pad-glance" /></div> : undefined;
  const waiting = <Waiting left={p.left} stuck={p.stuck} kpis={p.kpis} sides={p.sides} onNext={() => leave(p.onNext)} />;
  const body = p.tab === 'notes' ? <CaseNotes parts={p.parts} answered={p.answered} of={p.of} queries={p.queries} step={p.step} leave={leave} />
    : p.tab === 'glance' ? (glancePage ?? waiting)
    : p.tab === 'assumed' ? <Assumed doc={p.doc} rows={p.assumed} inlineFor={p.inlineFor} inlineAssumedFor={p.inlineAssumedFor} leave={leave} />
    : !now || !p.doc ? waiting
    : now.kind === 'cover' ? <CoverPage doc={p.doc} part={now.part} cover={p.cover} guess={p.trade} onCover={p.onCover} />
    : now.kind === 'contents' ? <Contents pages={p.pages} counted={p.counted} go={(id) => go(`r:${id}`)} />
    : now.mark === 'Glance' && glancePage ? glancePage
    : now.open ? <PaperPart doc={{ ...p.doc, header: '', parts: [now.part] }} part={now.part.name} testid="pad-part" />
    : <Locked page={now} n={sections.get(now.title)} />;
  const onKeys = (e: KeyboardEvent) => { const i = PAD_TABS.findIndex((t) => t.id === p.tab), to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1, t = PAD_TABS[to];
    if (t && shutTab(t.id)) return;
    if (!t) return; e.preventDefault(); turnTo(t.id); root.current?.querySelector<HTMLElement>(`#pad-tab-${t.id}`)?.focus(); };
  const shutTab = (t: PadTab) => !!p.gate && t === 'report';
  const turnTo = (t: PadTab) => shutTab(t) ? undefined : go(t === 'report' ? (p.pages.some((x) => x.id === p.page) ? `r:${p.page}` : seq[3]) : t);
  const chip = (x: PadPage) => <li key={x.id}><button type="button" aria-current={`r:${x.id}` === at ? 'page' : undefined} data-locked={!x.open || undefined} title={x.name} aria-label={x.mark === x.name || x.mark === 'Glance' ? x.name : `${x.mark}, ${x.name}`} onClick={() => go(`r:${x.id}`)}>
    {x.mark}</button></li>;
  const turnKey = (n: 1 | -1, says: string, d: string) => <button type="button" class="pad-arrow" aria-label={says} disabled={!seq[here + n] || !seq[here + n].startsWith('r:')} onClick={() => step(n)}>
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg></button>;
  return <div ref={root} class="pad" data-testid="pad" data-open={p.open || undefined} data-tab={p.tab} {...(p.open ? { role: 'dialog', 'aria-modal': true } : { role: 'region' })} aria-label={SAY.notepad}>
    {p.head}
    <div role="tablist" aria-label={SAY.pages} class="pad-tabs" onKeyDown={onKeys}>{PAD_TABS.map((t) => <button key={t.id} type="button" role="tab" id={`pad-tab-${t.id}`} data-testid={`pad-tab-${t.id}`} aria-selected={t.id === p.tab} aria-controls="pad-page"
      aria-disabled={shutTab(t.id) || undefined} aria-describedby={shutTab(t.id) ? 'pad-gate' : undefined}
      tabIndex={t.id === p.tab ? 0 : -1} onClick={() => turnTo(t.id)}>{t.name}</button>)}</div>
    {p.gate && <p id="pad-gate" data-testid="pad-gate" class="pad-gate">{p.gate}</p>}
    <div ref={view} class="pad-view" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <div ref={ghost} class="pad-ghost" aria-hidden="true" inert />
      <div key={at} ref={page} id="pad-page" role="tabpanel" aria-labelledby={`pad-tab-${p.tab}`} tabIndex={0} class="pad-page" data-page={at} data-kind={now?.kind}>{body}</div>
    </div>
    {/* The files stay on the page whichever tab is open, so a payment under way is never lost with a turned page. */}
    <div class="pad-foot" hidden={p.tab !== 'report' || !p.pages.length || !!p.gate}>
      <nav aria-label={SAY.chapters} class="pad-marks">{turnKey(-1, SAY.prev, 'M10 3.5 5.5 8l4.5 4.5')}
        <ol class="pad-front">{front.map(chip)}</ol>
        {rest.length > 0 && <ol ref={rail} class="pad-chapters">{rest.map(chip)}</ol>}
        {turnKey(1, SAY.next, 'M6 3.5 10.5 8 6 12.5')}</nav>
      {p.files}
    </div>
  </div>;
}

/** A phone's one bar (REPORT37-W4): the officer's status in a line, amber or red with the first query when the figures do
 * not hold together; a tap or a pull down opens the notepad under it. */
export function OfficerBar({ status, alert, tone, thumb, open, onOpen, onClose, inPad }: { status: string; alert?: string; tone?: 'stop' | 'ask'; thumb?: ComponentChildren; open: boolean; onOpen: () => void; onClose: () => void;
  /** The same bar at the head of the open notepad, where it closes it. */
  inPad?: boolean }) {
  const y0 = useRef<number>(), done = useRef(false);
  const act = inPad ? onClose : onOpen;
  return <div class={inPad ? 'officer-bar officer-bar-in' : 'officer-bar'} data-tone={alert ? tone : undefined}>
    <button type="button" data-testid={inPad ? 'officer-close' : 'officer-bar'} data-pad-close={inPad || undefined} aria-expanded={open} aria-haspopup="dialog"
      onPointerDown={(e) => { y0.current = e.clientY; done.current = false; }}
      onPointerMove={(e) => { if (y0.current === undefined || done.current) return; const d = e.clientY - y0.current; if (inPad ? d < -22 : d > 22) { done.current = true; y0.current = undefined; act(); } }}
      onPointerUp={() => { y0.current = undefined; }} onPointerCancel={() => { y0.current = undefined; }}
      onClick={() => { if (done.current) { done.current = false; return; } act(); }}>
      {thumb}
      <span class="officer-says" aria-live={inPad ? undefined : 'polite'}>{alert ? <><svg class="officer-mark" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2 14.5 13.5h-13z M8 6.5v3.2 M8 11.6v.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" /></svg><span>{alert}</span></> : <span>{status}</span>}</span>
      <span class="officer-pull">{alert && !inPad ? <span>Review</span> : <span class="sr-only">{inPad ? SAY.close : 'Open the notepad'}</span>}
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={inPad ? 'M3.5 10 8 5.5l4.5 4.5' : 'M3.5 6 8 10.5 12.5 6'} fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
    </button>
  </div>;
}
