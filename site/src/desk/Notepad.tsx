/**
 * The credit officer's notepad (REPORT37-W4, PR-23, PR-31): the desk's right pane on every tool, one page in view at a time and
 * never a long scroll. Case notes (every answer, changed where it stands, the officer's queries under the line they
 * question), At a glance (the PDF's page 2, from the tool's own document), Assumptions, then the document itself, page for page
 * as the PDF prints it (doc/Sheets.tsx), with every chapter's bookmark in one row under it. A page turns by a tab, a bookmark, a swipe or a sideways
 * scroll; the new page is opaque and slides over the old, so two never show through each other. On a phone the same pane
 * opens over the whole screen from the officer's bar. A tool leaves out the pages it has no use for (`DeskConfig.pages`).
 * Nothing here works out a figure (rule 12).
 */
import { createContext, type ComponentChildren } from 'preact';
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { PartSheet, SheetPage } from '../doc/Sheets';
import { still } from '../still';
import type { SheetFinPair, SheetKpi } from '../worked/LiveSheet';
import { glancePart, markAt } from './pages';
import type { Edit, Lit, NoteBlank, NoteLine, NotePart, OfficerAdapter, OfficerAsked, PadMark, PadTab } from './contract';
import { CoverPage } from './Cover';

const SAY = {
  notepad: "Officer's notepad", pages: 'Pages of the notepad', chapters: 'Chapters of the report', prev: 'Previous page', next: 'Next page', close: 'Close the notepad',
  noAnswers: 'Your answers appear here as you give them, and you can change them at any time.',
  empty: (on: boolean) => (on ? 'Hide empty fields' : 'Show empty fields'), answered: (n: number, of: number) => `${n}/${of} answered`, consistent: 'Consistent', stuck: 'No figure yet',
  queries: (n: number) => `${n} ${n === 1 ? 'query' : 'queries'}`, wait: (n: number) => `This page fills once ${n === 1 ? '1 more answer is' : `${n} more answers are`} in.`, toNext: 'Go to the next question',
  preview: 'Previewing changes', previewNotes: 'Showing your entered figures · checks reflect the trial', noPage: 'No figures yet for this page.', soFar: 'Known so far', alsoAssumed: 'Also assumed', tapMore: 'Tap a row to see where its value comes from. Some rows can also be changed.', cost: 'Cost of project', finance: 'Means of finance',
};

/** The query a tap on Review asked for, while it is lit. */
const LitId = createContext<string | undefined>(undefined), LIT_MS = 2400;
/** The officer's query under the line it questions: the figures as an equation, then what they would ask. */
function Asked({ q, onChange }: { q: OfficerAsked; onChange?: () => void }) {
  const lit = useContext(LitId) === q.id;
  return <div class="pad-ask" data-tone={q.tone} data-ask={q.id} data-lit={lit || undefined} tabIndex={-1} data-testid={`pad-ask-${q.id}`}>
    {q.eq && <p class="pad-ask-eq">{q.eq}</p>}
    <p>{q.says} {q.question}</p>
    {q.fixes?.map((x) => <button key={x.label} type="button" class="pad-ask-fix mr-2" onClick={x.go}>{x.label}</button>)}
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

function CaseNotes({ parts, answered, of, queries, stuck, step, lit, onLit, leave, first }: Pick<NotepadProps, 'lit' | 'onLit'> & Pick<OfficerAdapter, 'first'> & { parts: NotePart[]; answered: number; of: number; queries: number; stuck?: string; step: string; leave: (go: () => void) => void }) {
  const [editing, edit] = useState<string | null>(null), [empty, setEmpty] = useState(false);
  const shown = parts.filter((p) => p.lines.length || p.loose.length || (empty && p.blanks.length)), box = useRef<HTMLDivElement>(null);
  // The part the question in hand belongs to is brought into view inside the page, never the window.
  const here = parts.find((p) => p.steps.includes(step))?.id;
  useEffect(() => {
    const el = here && box.current?.querySelector<HTMLElement>(`[data-part-id="${here}"]`), page = el && el.closest<HTMLElement>('.pad-page');
    if (!el || !page || editing) return;
    const top = el.getBoundingClientRect().top - page.getBoundingClientRect().top;
    if (top < 0 || top > page.clientHeight - 80) page.scrollTo({ top: page.scrollTop + top - 40 });
  }, [here]);
  // Come by Review, the query it named is brought under the page's head, takes the focus once the notepad is open, and is lit a moment.
  useEffect(() => {
    const el = lit && box.current?.querySelector<HTMLElement>(`[data-ask="${CSS.escape(lit.id)}"]`), page = el && el.closest<HTMLElement>('.pad-page');
    if (!lit || !el || !page) return;
    const row = el.parentElement?.matches('li') ? el.parentElement : el, top = row.getBoundingClientRect().top - page.getBoundingClientRect().top;
    page.scrollTo({ top: page.scrollTop + top - Math.max(16, (page.clientHeight - row.offsetHeight) / 3) });
    const f = requestAnimationFrame(() => el.focus({ preventScroll: true })), t = setTimeout(() => onLit?.(lit.n), LIT_MS);
    return () => { cancelAnimationFrame(f); clearTimeout(t); onLit?.(lit.n); };
  }, [lit?.n]);
  return <LitId.Provider value={lit?.id}><div ref={box} data-testid="pad-notes">
    <div class="pad-top">
      <p data-testid="pad-count" data-stop={answered < of || stuck ? '' : undefined}><strong class="num">{SAY.answered(answered, of)}</strong>{answered > 0 && <> · <span data-tone={queries || stuck ? 'ask' : 'good'}>{queries ? SAY.queries(queries) : stuck ? SAY.stuck : SAY.consistent}</span></>}</p>
      {(answered > 0 || !first) && <button type="button" class="pad-quiet-button" aria-pressed={empty} data-testid="pad-empty" onClick={() => setEmpty(!empty)}>{SAY.empty(empty)}</button>}
    </div>
    {!shown.length && (answered === 0 && first ? first(leave) : <p class="pad-lead">{SAY.noAnswers}</p>)}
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
  </div></LitId.Provider>;
}

/** Before the figures are ready: what is known already, and one way to the next question. Never a table of dashes. */
function Waiting({ left, stuck, kpis, sides, under, onNext }: { under?: ComponentChildren; left: number; stuck?: string; kpis: SheetKpi[]; sides?: SheetFinPair; onNext: () => void }) {
  const known = kpis.filter((k) => k.value);
  const table = (title: string, rows: SheetFinPair['leftRows'], total: { label: string; amount: string }, note?: ComponentChildren) => rows.length > 0 && <div>
    <h3 class="pad-head"><span>{title}</span></h3>
    <ul class="pad-rows">{rows.map((r) => <li key={r.key}><p class="pad-row pad-added"><span class="pad-what">{r.label}</span><span class="pad-value">{r.amount}</span></p></li>)}
      {total.amount !== '—' && <li><p class="pad-row pad-total"><span class="pad-what">{total.label}</span><span class="pad-value">{total.amount}</span></p></li>}</ul>
    {note}
  </div>;
  return <div data-testid="pad-waiting">
    <p class="pad-lead">{left > 0 ? SAY.wait(left) : stuck ?? SAY.noPage}</p>
    {left > 0 && <button type="button" class="pad-go" onClick={onNext}>{SAY.toNext}</button>}
    {known.length > 0 && <><h3 class="pad-head"><span>{SAY.soFar}</span></h3>
      <dl class="pad-known">{known.map((k) => <div key={k.id}><dt>{k.label}</dt><dd>{k.value}</dd></div>)}</dl></>}
    {sides && <div class="pad-sides">{table(sides.leftTitle, sides.leftRows, sides.leftTotal)}{table(sides.rightTitle, sides.rightRows, sides.rightTotal, under)}</div>}
  </div>;
}

/** At the right of an assumption that opens, turned down while it is open; drawn, so it adds no word to the row. */
const OPENS = <svg class="pad-opens" aria-hidden="true" viewBox="0 0 12 12" width="12" height="12"><path d="M4.25 2.25 8 6l-3.75 3.75" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>;

function Assumed({ lines, rows, editLine, editRow, leave }: NonNullable<OfficerAdapter['assumed']> & { leave: (go: () => void) => void }) {
  const [editing, edit] = useState<string | null>(null), held = new Set(lines.map((l) => l.box).filter(Boolean));
  const rest = rows.filter((a) => !a.to || !held.has(a.to));
  const row = (key: string, what: string, value: string, basis: string | undefined, inline: Edit | undefined, go?: () => void, more?: ComponentChildren) => <li key={key} data-editing={editing === key || undefined}>
    {inline || go || more ? <button type="button" class="pad-row pad-wide" aria-expanded={inline || more ? editing === key : undefined} onClick={() => (inline || more ? edit(editing === key ? null : key) : go && leave(go))}>
      <span class="pad-what">{what}</span><span class="pad-value">{value}</span>{basis && <span class="pad-sub">{basis}</span>}{OPENS}</button>
      : <p class="pad-row pad-wide pad-added"><span class="pad-what">{what}</span><span class="pad-value">{value}</span>{basis && <span class="pad-sub">{basis}</span>}</p>}
    {editing === key && more && <div class="pad-more" data-testid={`more-${key}`}>{more}{!inline && go && <button type="button" class="pad-ask-fix" onClick={() => leave(go)}>Change</button>}</div>}
    {editing === key && inline && <div class="ls-inline-edit" data-testid={`inline-${key}`}>{inline(() => edit(null))}</div>}
  </li>;
  return <div data-testid="pad-assumed">
    {rest.some((a) => a.more) && <p class="pad-cue">{SAY.tapMore}</p>}
    {lines.length > 0 && <ul class="pad-rows">{lines.map((l, i) => row(`line-${i}`, l.what, l.value, l.basis === 'Assumed' ? undefined : l.basis, l.box ? editLine(l.box) : undefined))}</ul>}
    {rest.length > 0 && <>{lines.length > 0 && <h3 class="pad-head"><span>{SAY.alsoAssumed}</span></h3>}
      <ul class="pad-rows">{rest.map((a) => row(a.id, a.what, a.shown, a.brief, editRow(a), a.go ? () => a.go!(new Event('click')) : undefined, a.more))}</ul></>}
  </div>;
}

export interface NotepadProps {
  /** The pages this tool keeps, and the one in view. */
  tabs: { id: PadTab; name: string }[]; tab: PadTab; onTab: (t: PadTab) => void;
  /** The document's page in view, as the PDF numbers it: 'p3', or 'p3#<part>' at a part of it. */
  page: string; onPage: (id: string) => void;
  /** Open over the screen, on a phone. */
  open: boolean; onClose: () => void; head: ComponentChildren;
  /** The query Review went to, lit until `onLit` puts it out. */
  lit?: Lit; onLit?: (n: number) => void;
  /** The step in hand, and how many of the answers are in. */
  step: string; answered: number; of: number;
  /** The case as the tool's officer reads it. */
  officer: OfficerAdapter;
}

const SWIPE = 48, WHEEL = 60;
/** Whether a sideways move belongs to a table with room of its own to scroll, or to the page. */
const scrolls = (from: EventTarget | null, page: HTMLElement) => { for (let el = from as HTMLElement | null; el && el !== page; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };

export function Notepad(p: NotepadProps) {
  const { gate, parts, queries, left, stuck, known, assumed, paper, cover } = p.officer, doc = paper?.doc, report = paper?.report, marks = paper?.marks ?? [], ids = p.tabs.map((t) => t.id);
  const seq = [...ids.filter((t) => t !== 'report').map((t) => t as string), ...(gate || !ids.includes('report') ? [] : report ? report.sheets.map((x) => `r:p${x.n}`) : ['r:'])];
  const [asked, spot] = p.page.split('#');
  const reportAt = () => (seq.includes(`r:${asked}`) ? `r:${asked}` : seq.find((x) => x.startsWith('r:')) ?? 'r:');
  const at = p.tab === 'report' ? reportAt() : p.tab, here = seq.indexOf(at);
  const root = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null), ghost = useRef<HTMLDivElement>(null), rail = useRef<HTMLOListElement>(null);
  const turn = useRef<{ dir: 1 | -1; from: number }>();
  const go = useCallback((id: string, from = 0, part?: string) => {
    const to = seq.indexOf(id), page_ = part ? `${id.slice(2)}#${part}` : id.slice(2);
    if (to === here && id.startsWith('r:')) { p.onPage(page_); return; }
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
    if (id.startsWith('r:')) { p.onTab('report'); p.onPage(page_); } else p.onTab(id as PadTab);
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
  // A way in that opens part-way down its page is brought to the top of the view.
  useLayoutEffect(() => {
    const box = page.current, to = spot && p.tab === 'report' ? box?.querySelector<HTMLElement>(spot === 'contents' ? '.sh-contents' : `[data-part-at="${CSS.escape(spot)}"]`) : undefined;
    if (box && spot) box.scrollTop = to ? box.scrollTop + to.getBoundingClientRect().top - box.getBoundingClientRect().top - 12 : 0;
  }, [at, spot]);
  // The chapter in view is brought to the middle of its row; at the front pages the row goes back to its start.
  useEffect(() => { const box = rail.current; if (!box) return; const el = box.querySelector<HTMLElement>('[aria-current]');
    box.scrollTo({ left: el ? el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2 : 0, behavior: !still() ? 'smooth' : 'auto' }); }, [at, spot, marks.length]);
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
  }, [marks.length > 0, gate]);

  // A drawing the reader drags things on (`data-own-drag`) keeps the swipe for itself.
  // A swipe turns the page and the page follows the finger; a mouse drags the report's pages, whose words are not for typing in.
  const drag = useRef<{ id: number; x: number; y: number; on: boolean }>();
  const step = (n: 1 | -1, from = 0) => { const to = seq[here + n]; if (to) go(to, from); };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && (e.button !== 0 || p.tab !== 'report' || (e.target as HTMLElement).closest('button, a, input, select, textarea, label'))) return;
    if ((e.target as HTMLElement).closest('input, select, textarea, [data-own-drag]') || (page.current && scrolls(e.target, page.current))) return;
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
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || (e.target as HTMLElement).closest('[data-own-drag]') || (page.current && scrolls(e.target, page.current))) return;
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

  const now = p.tab === 'report' && at !== 'r:' ? report?.sheets.find((x) => `r:p${x.n}` === at) : undefined, mark = now && markAt(marks, now.n, spot);
  const glance = p.tab === 'glance' && doc ? paper?.glance ?? glancePart(doc) : undefined, front = marks.filter((x) => x.front), rest = marks.filter((x) => !x.front);
  // A limit the loan passes is said beside the means of finance, so At a glance and the case notes read the same (UX-97.1).
  const limits = queries.flatMap((q) => (q.glance ? [q.glance] : [])), under = limits.length > 0 && limits.map((t) => <p key={t} class="pad-under" data-testid="pad-under">{t}</p>);
  // While the sliders hold changes, At a glance shows them; the document's own page stays the case as it is, as its files do.
  const turnPage = (n: number, part?: string) => go(`r:p${n}`, 0, part);
  const trying = p.officer.preview && (p.tab === 'glance' || p.tab === 'notes'), shown = p.tab === 'glance' ? p.officer.preview?.glance ?? glance : glance;
  const glancePage = shown && doc ? <div class="pad-glance"><PartSheet doc={{ ...doc, parts: [shown] }} part={shown.name} testid="pad-glance" under={under} /></div> : undefined;
  const waiting = <Waiting left={left} stuck={stuck} kpis={known.kpis} sides={known.sides} under={under} onNext={() => leave(p.officer.toNext)} />;
  const body = p.tab === 'notes' ? <CaseNotes parts={parts} answered={p.answered} of={p.of} queries={queries.length} stuck={stuck} step={p.step} lit={p.lit} onLit={p.onLit} leave={leave} first={p.officer.first} />
    : p.tab === 'glance' ? (p.officer.live && p.officer.figures ? p.officer.live(leave) : glancePage ?? waiting)
    : p.tab === 'assumed' && assumed ? <Assumed {...assumed} leave={leave} />
    : !now || !doc || !report ? waiting
    : now.n === 1 && cover && marks[0]?.mark === 'Cover' ? <CoverPage doc={doc} report={report} cover={cover.picked} guess={cover.guess} details={cover.details} onCover={cover.onPick} onGo={turnPage} />
    : <SheetPage r={report} n={now.n} onGo={turnPage} testid={now.locked ? 'pad-locked' : 'pad-part'} />;
  const onKeys = (e: KeyboardEvent) => { const i = p.tabs.findIndex((t) => t.id === p.tab), to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1, t = p.tabs[to];
    if (t && shutTab(t.id)) return;
    if (!t) return; e.preventDefault(); turnTo(t.id); root.current?.querySelector<HTMLElement>(`#pad-tab-${t.id}`)?.focus(); };
  const shutTab = (t: PadTab) => !!gate && t === 'report';
  const turnTo = (t: PadTab) => shutTab(t) ? undefined : go(t === 'report' ? reportAt() : t);
  const chip = (x: PadMark) => <li key={x.id}><button type="button" aria-current={x === mark ? 'page' : undefined} data-locked={!x.open || undefined} title={x.name} aria-label={x.chip ? `${x.chip}, ${x.name}` : x.mark === x.name || x.mark === 'Glance' ? x.name : `${x.mark}, ${x.name}`} onClick={() => turnPage(x.page, x.id)}>
    {x.chip ?? x.mark}</button></li>;
  const turnKey = (n: 1 | -1, says: string, d: string) => <button type="button" class="pad-arrow" aria-label={says} disabled={!seq[here + n] || !seq[here + n].startsWith('r:')} onClick={() => step(n)}>
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg></button>;
  return <div ref={root} class="pad" data-testid="pad" data-open={p.open || undefined} data-tab={p.tab} {...(p.open ? { role: 'dialog', 'aria-modal': true } : { role: 'region' })} aria-label={SAY.notepad}>
    {p.head}
    <div role="tablist" aria-label={SAY.pages} class="pad-tabs" onKeyDown={onKeys}>{p.tabs.map((t) => <button key={t.id} type="button" role="tab" id={`pad-tab-${t.id}`} data-testid={`pad-tab-${t.id}`} aria-selected={t.id === p.tab} aria-controls="pad-page"
      aria-disabled={shutTab(t.id) || undefined} aria-describedby={shutTab(t.id) ? 'pad-gate' : undefined}
      tabIndex={t.id === p.tab ? 0 : -1} onClick={() => turnTo(t.id)}>{t.name}</button>)}</div>
    {(gate || trying) && <div class="pad-gate">{gate && <p id="pad-gate" data-testid="pad-gate">{gate}</p>}{trying && <p data-testid="pad-preview" role="status" class="pad-preview">{p.tab === 'notes' ? SAY.previewNotes : SAY.preview}</p>}</div>}
    <div ref={view} class="pad-view" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <div ref={ghost} class="pad-ghost" aria-hidden="true" inert />
      <div key={at} ref={page} id="pad-page" role="tabpanel" aria-labelledby={`pad-tab-${p.tab}`} tabIndex={0} class="pad-page" data-page={at} data-kind={now && (now.n === 1 && marks[0]?.mark === 'Cover' ? 'cover' : now.locked ? 'locked' : 'part')}>{body}</div>
    </div>
    {/* The files stay on the page whichever tab is open, so a payment under way is never lost with a turned page. */}
    <div class="pad-foot" hidden={p.tab !== 'report' || !marks.length || !!gate}>
      <nav aria-label={SAY.chapters} class="pad-marks">{turnKey(-1, SAY.prev, 'M10 3.5 5.5 8l4.5 4.5')}
        <ol class="pad-front">{front.map(chip)}</ol>
        {rest.length > 0 && <ol ref={rail} class="pad-chapters">{rest.map(chip)}</ol>}
        {turnKey(1, SAY.next, 'M6 3.5 10.5 8 6 12.5')}</nav>
      {paper?.files}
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
  // Pinned or at rest: set on the bar itself, so a scroll re-draws nothing (UX-138.4).
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (inPad) return;
    const look = () => { const b = bar.current; if (b) b.toggleAttribute('data-stuck', scrollY > 0 && b.offsetHeight > 0 && b.getBoundingClientRect().top <= parseFloat(getComputedStyle(b).top) + 0.5); };
    look();
    addEventListener('scroll', look, { passive: true }); addEventListener('resize', look);
    return () => { removeEventListener('scroll', look); removeEventListener('resize', look); };
  }, [inPad]);
  return <div ref={bar} class={inPad ? 'officer-bar officer-bar-in' : 'officer-bar'} data-tone={alert ? tone : undefined}>
    <button type="button" data-testid={inPad ? 'officer-close' : 'officer-bar'} data-pad-close={inPad || undefined} aria-expanded={open} aria-haspopup="dialog"
      onPointerDown={(e) => { y0.current = e.clientY; done.current = false; }}
      onPointerMove={(e) => { if (y0.current === undefined || done.current) return; const d = e.clientY - y0.current; if (inPad ? d < -22 : d > 22) { done.current = true; y0.current = undefined; act(); } }}
      onPointerUp={() => { y0.current = undefined; }} onPointerCancel={() => { y0.current = undefined; }}
      onClick={() => { if (done.current) { done.current = false; return; } act(); }}>
      {thumb}
      <span class="officer-says" aria-live={inPad ? undefined : 'polite'}>{alert ? <><svg class="officer-mark" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2 14.5 13.5h-13z M8 6.5v3.2 M8 11.6v.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" /></svg><span>{alert.replace(/(₹[\d.,]+) (?=L\b|Cr\b|lakh|crore)/g, '$1\u00a0')}</span></> : <span>{status}</span>}</span>
      <span class="officer-pull">{alert && !inPad ? <span>Review</span> : <span class="sr-only">{inPad ? SAY.close : 'Open the notepad'}</span>}
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={inPad ? 'M3.5 10 8 5.5l4.5 4.5' : 'M3.5 6 8 10.5 12.5 6'} fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
    </button>
  </div>;
}
