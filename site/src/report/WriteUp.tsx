/**
 * The write-up as it reads, changed where it stands (PR-29, PR-30; after WRITE1 and REV46). The engine writes each chapter
 * from the answers; a tap on a paragraph makes it a box in the same type, and leaving it saves. The figures in a rewritten
 * paragraph stay live (engine/report-own.ts). A tap on a list opens the facts it is made of. Each chapter is one low row and
 * opens where it stands, one at a time (UX-96.2). The owners' own chapters are the last rows and print before the
 * declaration. Nothing here is required (rule 17).
 */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Block, Span } from '../../../engine/report-compose';
import { editOf, filled, holds, ownBlocks, OWN_MOST, OWN_TEXT_MOST, OWN_TITLE_MOST, wordsIn, type OwnChapter } from '../../../engine/report-own';
import { afterDraw, fine, HINT, INPUT, LABEL, LINK_BUTTON, SelectField } from '../fields';
import { activityOf, type ReportPreview, type ReportState, type StoryText } from './model';
import { oursOf, printedAt, storyNow, tradeCases } from './document';
import { blankOf, getAt, heldOf, setAt, storyFrom, whyNot, type Ask } from './read';
import { canvasOf, readingOf, typedFigures, type CanvasChapter, type Item } from './writeup';
import './writeup.css';

type Update = (f: (s: ReportState) => ReportState) => void;
type Put = (path: string, v: unknown) => void;
const idOf = (path: string) => `fld-rep-story-${path.replace(/\./g, '-')}`;
/** A paragraph's box takes the caret at once: the tap asked for it. A list's first box takes it only where no keyboard rises over it. */
const focusIn = (sel: string) => afterDraw(() => { const el = document.querySelector<HTMLElement>(sel); if (el) { if (fine()) el.focus(); else el.scrollIntoView({ block: 'nearest' }); } });
/** Closed by its own button or a key: the focus goes to what was changed, and it stays in sight as the page draws up under it. */
const backTo = (...ids: string[]) => afterDraw(() => {
  const el = ids.map((id) => document.querySelector<HTMLElement>(`[data-testid="${CSS.escape(id)}"]`)).find(Boolean);
  if (el) { (el.matches('button') ? el : el.querySelector<HTMLElement>('.wu-key') ?? el).focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); }
});
const oneLine = (t: string) => t.replace(/\s+/g, ' ').trim();

/** Closes a box only after the finger that left it is up: the page must not move under a tap on something else. */
let down = false;
if (typeof window !== 'undefined') {
  addEventListener('pointerdown', () => { down = true; }, true);
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { down = false; }, true);
}
const settled = (f: () => void) => {
  if (!down) return f();
  const go = () => { removeEventListener('pointerup', go); removeEventListener('pointercancel', go); setTimeout(f, 0); };
  addEventListener('pointerup', go); addEventListener('pointercancel', go);
};

/** Where in a paragraph's text a tap fell, so the caret starts there. */
function caretAt(e: MouseEvent, el: HTMLElement): number | undefined {
  const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
  const at = d.caretPositionFromPoint?.(e.clientX, e.clientY), r = at ? undefined : d.caretRangeFromPoint?.(e.clientX, e.clientY);
  const node = at?.offsetNode ?? r?.startContainer, off = at?.offset ?? r?.startOffset;
  if (!node || off === undefined || !el.contains(node)) return undefined;
  const pre = document.createRange();
  pre.selectNodeContents(el); pre.setEnd(node, off);
  return pre.toString().length;
}

/** Words written in the page's own type: a box as tall as what it holds, saved a moment after typing stops and when left. */
function Prose({ id, label, value, hint, caret, most = 2000, big, onSave, onDone, children }: { id: string; label: string; value: string; hint?: string; caret?: number; most?: number; big?: boolean;
  onSave: (t: string) => void; onDone?: (byKey?: boolean) => void; children?: ComponentChildren }) {
  const [text, setText] = useState(value), [saved, setSaved] = useState(false), box = useRef<HTMLTextAreaElement>(null), wait = useRef<number>(), first = useRef(value), kept = useRef(value);
  const why = whyNot(oneLine(text));
  const grow = () => { const el = box.current; if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; } };
  useLayoutEffect(grow, [text]);
  useLayoutEffect(() => {
    const el = box.current;
    if (el && onDone) { el.focus({ preventScroll: true }); const n = Math.min(caret ?? el.value.length, el.value.length); el.setSelectionRange(n, n); }
    addEventListener('resize', grow);
    return () => { removeEventListener('resize', grow); clearTimeout(wait.current); };
  }, []);
  const save = (t: string) => { clearTimeout(wait.current); if (whyNot(oneLine(t)) || t === kept.current) return; kept.current = t; onSave(t); setSaved(true); };
  const said = [hint && `${id}-hint`, why && `${id}-why`].filter(Boolean).join(' ') || undefined;
  return <div class="wu-writing">
    <textarea ref={box} id={id} rows={1} class={`wu-box ${big ? 'wu-box-title' : ''}`} aria-label={label} aria-describedby={said} aria-invalid={why ? true : undefined} maxLength={most} value={text}
      onInput={(e) => { const t = e.currentTarget.value; setText(t); setSaved(false); clearTimeout(wait.current); wait.current = window.setTimeout(() => save(t), 900); }}
      onKeyDown={(e) => {
        if (big && e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); if (e.key === 'Escape') { setText(first.current); save(first.current); } onDone?.(true); }
      }}
      onBlur={(e) => { save(e.currentTarget.value); if (onDone && !whyNot(oneLine(e.currentTarget.value))) settled(onDone); }} />
    {why && <p id={`${id}-why`} aria-live="polite" class="mt-1 text-sm text-bad">{why}</p>}
    {(hint || children || onDone) && <div class="wu-foot">
      {hint && <p id={`${id}-hint`} class="wu-hint">{hint}</p>}
      {children}
      <span role="status" class="wu-saved">{saved && !why ? 'Saved' : ''}</span>
    </div>}
  </div>;
}

const Runs = ({ s }: { s: Span[] }) => <>{s.map((x) => (x.t === 'br' ? <br /> : x.t === 'fig' ? <span class="whitespace-nowrap tabular-nums">{x.s}</span> : x.s))}</>;
const has = (s?: Span[]) => !!s && s.some((x) => x.t !== 'br' && x.s.trim());
const flat = (s?: Span[]) => oneLine(wordsIn(s ?? []));

/** What a tap opens, with one button for the keyboard and the screen reader; its words show only while it has the focus. */
function Tap({ id, say, onOpen, children }: { id: string; say: string; onOpen: (caret?: number) => void; children: ComponentChildren }) {
  return <div class="wu-tap" data-testid={id} onClick={(e) => { const sel = getSelection(); if (sel && !sel.isCollapsed) return; onOpen(caretAt(e, (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-words]') ?? e.currentTarget as HTMLElement)); }}>
    {children}
    <button type="button" class="wu-key" onClick={(e) => { e.stopPropagation(); onOpen(); }}><span class="sr-only">{say}</span>
      <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M10.8 2.7 13.3 5.2 5.4 13.1 2.4 13.6 2.9 10.6Z" /></svg></button>
  </div>;
}

/* ---------- A paragraph ---------- */

function Para({ it, s, update, put }: { it: Extract<Item, { kind: 'para' }>; s: ReportState; update: Update; put: Put }) {
  const [open, setOpen] = useState<{ caret?: number; from?: string }>();
  const { block: b, key } = it, e = s.edits?.[key], r = readingOf(b, e), head = flat(b.head) || flat(b.title) || flat(b.kick), id = `wu-${key.replace(/[/.]/g, '-')}`;
  const drop = () => update((x) => { const { [key]: _, ...rest } = x.edits ?? {}; return { ...x, edits: Object.keys(rest).length ? rest : undefined }; });
  const save = (t: string) => {
    if (it.path) return put(it.path, t);
    if (oneLine(t) === flat(b.spans)) return e ? drop() : undefined;
    update((x) => ({ ...x, edits: { ...x.edits, [key]: editOf(t, b.spans) } }));
  };
  const mine = typeof e === 'object' && holds(e, b.spans) ? typedFigures(e) : [];
  const title = head && <h5 class="wu-sub">{head}</h5>;
  if (open) return <div>
    {title}
    <Prose id={id} label={head || `Paragraph: ${flat(b.spans).slice(0, 60)}`} value={open.from ?? r.text} caret={open.caret} onSave={save} onDone={(k) => { setOpen(undefined); if (k) backTo(`rep-write-p-${key}`); }}
      hint={mine.length ? `You typed ${mine.join(', ')}. ${mine.length === 1 ? 'That figure does' : 'Those figures do'} not change with your answers.` : undefined}>
      {r.mine && <button type="button" data-testid="rep-write-ours" class={LINK_BUTTON} onPointerDown={(x) => x.preventDefault()} onClick={() => { drop(); setOpen(undefined); backTo(`rep-write-p-${key}`); }}>Use the original</button>}
    </Prose>
  </div>;
  if (r.out) return <div class="wu-out"><p>{head || 'A paragraph'} is left out of the report.</p><button type="button" class={LINK_BUTTON} onClick={drop}>Put it back</button></div>;
  return <div>
    {title}
    <Tap id={`rep-write-p-${key}`} say={`Change: ${(head || r.text).slice(0, 80)}`} onOpen={(caret) => setOpen({ caret })}>
      <p data-words class="wu-p">{e && r.mine ? <Runs s={filled(e.now, b.spans)} /> : <Runs s={b.spans} />}</p>
    </Tap>
    {r.lapsed && <div class="wu-note" data-testid="rep-write-lapsed">
      <p>Your answers have changed since you edited this paragraph, so the report uses the original. Your version: “{r.lapsed}”</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <button type="button" class={LINK_BUTTON} onClick={() => setOpen({ from: r.lapsed })}>Use my words</button>
        <button type="button" class={LINK_BUTTON} onClick={drop}>Keep the original</button>
      </div>
    </div>}
  </div>;
}

/* ---------- The facts of a list ---------- */

function Box(p: { id: string; label: string; hint?: string; value: string; long?: boolean; onCommit: (t: string) => void }) {
  const [text, setText] = useState<string>();
  const shown = text ?? p.value, why = whyNot(shown), said = [p.hint && `${p.id}-hint`, why && `${p.id}-why`].filter(Boolean).join(' ') || undefined;
  const props = {
    id: p.id, value: shown, maxLength: p.long ? 600 : 200, 'aria-describedby': said, 'aria-invalid': why ? true : undefined,
    onInput: (e: Event) => setText((e.currentTarget as HTMLInputElement).value),
    onBlur: (e: Event) => { const t = (e.currentTarget as HTMLInputElement).value; if (whyNot(t)) return; setText(undefined); if (t !== p.value) p.onCommit(t); },
    class: `${INPUT} mt-1 ${why ? 'border-bad' : 'border-edge'}`,
  };
  return <div class="mt-3">
    <label for={p.id} class={LABEL}>{p.label}</label>
    {p.hint && <p id={`${p.id}-hint`} class={HINT}>{p.hint}</p>}
    {p.long ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
    {why && <p id={`${p.id}-why`} aria-live="polite" class="mt-1 text-sm text-bad">{why}</p>}
  </div>;
}

/** A list the owners keep: a record under a hairline, each with its boxes and a way to take it out; one to add another. */
function ListEdit({ a, st, put }: { a: Extract<Ask, { kind: 'list' }>; st: StoryText | undefined; put: Put }) {
  const rows = (Array.isArray(getAt(st, a.path)) ? getAt(st, a.path) : []) as unknown[], base = idOf(a.path), one = a.one.replace(/^an? /, '');
  const [gone, setGone] = useState<{ i: number; r: unknown }>();
  const cell = (r: unknown, k: string) => String((a.tuple ? (r as string[])[Number(k)] : (r as Record<string, string>)[k]) ?? '');
  const set = (i: number, k: string, v: string) => put(a.path, rows.map((r, j) => (j !== i ? r : a.tuple ? (r as string[]).map((x, n) => (n === Number(k) ? v : x)) : { ...(r as Record<string, string>), [k]: v })));
  const add = () => { setGone(undefined); put(a.path, [...rows, blankOf(a)]); focusIn(`#${base}-${rows.length}-${a.fields[0].k}`); };
  const drop = (i: number) => { setGone({ i, r: rows[i] }); put(a.path, rows.filter((_, j) => j !== i)); focusIn(`#${base}-undo`); };
  return <div>
    {rows.map((r, i) => <fieldset key={i} class="wu-rec">
      <legend class="sr-only">{`${one[0].toUpperCase()}${one.slice(1)} ${i + 1}`}</legend>
      <div class="wu-rec-in" data-two={a.fields.length === 2 ? '' : undefined}>
        {a.fields.map((f) => f.choices
          ? <SelectField key={f.k} id={`${base}-${i}-${f.k}`} class="mt-3" label={f.label} value={cell(r, f.k)} options={f.choices} placeholder="Choose" onChange={(v) => set(i, f.k, v)} />
          : <Box key={f.k} id={`${base}-${i}-${f.k}`} label={f.label} hint={i === 0 ? f.hint : undefined} long={f.long} value={cell(r, f.k)} onCommit={(v) => set(i, f.k, v)} />)}
      </div>
      <button type="button" class={`mt-3 ${LINK_BUTTON}`} onClick={() => drop(i)}>Delete<span class="sr-only"> {one} {i + 1}</span></button>
    </fieldset>)}
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button type="button" id={`${base}-add`} class={LINK_BUTTON} onClick={add}>Add {rows.length ? `another ${one}` : a.one}</button>
      {gone && <button type="button" id={`${base}-undo`} class={LINK_BUTTON} onClick={() => { put(a.path, [...rows.slice(0, gone.i), gone.r, ...rows.slice(gone.i)]); setGone(undefined); }}>Undo the delete</button>}
    </div>
  </div>;
}

function Editor({ asks, st, put, onDone }: { asks: Ask[]; st: StoryText | undefined; put: Put; onDone: () => void }) {
  return <div class="wu-edit" data-testid={`rep-write-edit-${asks[0].path}`}>
    {asks.map((a) => a.kind === 'text'
      ? <Box key={a.path} id={idOf(a.path)} label={a.label} hint={a.hint} long value={String(getAt(st, a.path) ?? '')} onCommit={(v) => put(a.path, v)} />
      : <div key={a.path}><p class="wu-sub">{a.label}</p><ListEdit a={a} st={st} put={put} /></div>)}
    <button type="button" class={`mt-3 ${LINK_BUTTON}`} data-testid="rep-write-done" onClick={onDone}>Done<span class="sr-only">: {asks[0].label}</span></button>
  </div>;
}

/** A list or picture of the paper read as text: two columns as a term and its words, more as a lead line with the rest named under it. */
function Rows({ b }: { b: Block }) {
  if (b.kind === 'para') return null;
  const title = has(b.title) && <h5 class="wu-sub"><Runs s={b.title as Span[]} /></h5>;
  if (b.kind === 'list') return <>{title}<ul class="wu-ul">{b.items.map((x) => <li><Runs s={x.spans} /></li>)}</ul></>;
  const pairs = b.kind === 'facts' ? b.rows : b.rows.filter((r) => r.cells.length === 2).map((r) => [r.cells[0], r.cells[1]] as [Span[], Span[]]);
  if (b.kind === 'facts' || pairs.length === b.rows.length) return <>{title}<dl class="wu-dl">{pairs.map(([k, v]) => <div><dt><Runs s={k} /></dt><dd><Runs s={v} /></dd></div>)}</dl></>;
  // More than two: the row's own name across the top, its cells under it, and what each column holds said once at the head.
  // A fifth column of words (what the owners would do) takes the row's whole width, named where it stands.
  const head = b.head as unknown as Span[][], n = Math.min(3, head.length - 1);
  const lead = (c: Span[]) => { const at = c.findIndex((x) => x.t === 'br'); return at < 0 ? <Runs s={c} /> : <><Runs s={c.slice(0, at)} /><small><Runs s={c.slice(at + 1)} /></small></>; };
  return <>{title}<div role="table" aria-label={flat(b.title) || flat(head[0]) || 'List'} class="wu-tb" style={{ '--n': n }}>
    <div role="row" class="wu-tr wu-thead"><span role="columnheader" class="sr-only">{flat(head[0]) || 'Name'}</span>{head.slice(1).map((c, i) => <span role="columnheader" class={i < n ? undefined : 'sr-only'}>{flat(c)}</span>)}</div>
    {b.rows.map((r) => <div role="row" class="wu-tr">
      <span role="rowheader" class="wu-lead">{lead(r.cells[0])}</span>
      {r.cells.slice(1).map((c, i) => <span role="cell" class={i < n ? undefined : 'wu-wide'}>{i >= n && has(c) && <b aria-hidden="true">{flat(head[i + 1])}: </b>}<Runs s={c} /></span>)}
    </div>)}
  </div></>;
}

/* ---------- A chapter ---------- */

/** One chapter's row: its number in the report, its name, a word only where it differs from the rest; its words under it once
 * opened. The row a tap opens stays where it was, though the chapter closing over it takes its height away. */
function Chapter({ id, testid, no, title, note, open, onTurn, children }: { id: string; testid: string; no?: string; title: string; note?: string; open: boolean; onTurn: () => void; children: ComponentChildren }) {
  const row = useRef<HTMLButtonElement>(null), was = useRef<number>();
  useLayoutEffect(() => { const el = row.current; if (el && was.current !== undefined) scrollBy({ top: el.getBoundingClientRect().top - was.current, behavior: 'instant' }); was.current = undefined; }, [open]);
  return <section class="wu-ch" data-testid={testid} data-open={open || undefined} aria-labelledby={`wu-h-${id}`}>
    <h4><button ref={row} type="button" class="wu-row" aria-expanded={open} aria-controls={`wu-b-${id}`} onClick={(e) => { was.current = e.currentTarget.getBoundingClientRect().top; onTurn(); }}>
      <span class="wu-no num" aria-hidden="true">{no}</span><span id={`wu-h-${id}`} class="wu-name">{title}</span>{note && <span class="wu-mark">{note}</span>}
      <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4" /></svg></button></h4>
    <div id={`wu-b-${id}`} class="wu-body" hidden={!open}>{open && children}</div>
  </section>;
}

function Chap({ ch, s, st, update, put, at, onTurn }: { ch: CanvasChapter; s: ReportState; st: StoryText | undefined; update: Update; put: Put; at: boolean; onTurn: () => void }) {
  const [open, setOpen] = useState<string>();
  const part = storyFrom(st), left = ch.add, now = left.find((a) => a.path === open);
  const shut = (a: Ask) => { setOpen(undefined); backTo(`rep-write-l-${a.path}`, `rep-write-add-${a.path}`, `rep-write-${ch.id}`); };
  const start = (key: string, asks: Ask[]) => {
    const a = asks[0], v = getAt(st, a.path);
    if (a.kind === 'list' && !(Array.isArray(v) && v.length)) put(a.path, [blankOf(a)]);
    setOpen(key);
    focusIn(a.kind === 'list' ? `#${idOf(a.path)}-0-${a.fields[0].k}` : `#${idOf(a.path)}`);
  };
  const edited = ch.items.some((it) => it.kind === 'para' && readingOf(it.block, s.edits?.[it.key]).mine);
  return <Chapter id={ch.id} testid={`rep-write-${ch.id}`} no={ch.no} title={ch.title} note={!ch.items.length ? 'Empty' : edited ? 'Edited' : undefined} open={at} onTurn={onTurn}>
    {!ch.items.length && !now && <p class="wu-hint">Not in the report until you add to it.</p>}
    {ch.items.map((it) => it.kind === 'para' ? <Para key={it.key} it={it} s={s} update={update} put={put} />
      : open === it.key ? <Editor key={it.key} asks={it.asks} st={st} put={put} onDone={() => shut(it.asks[0])} />
      : <Tap key={it.key} id={`rep-write-l-${it.asks[0].path}`} say={`Change: ${it.asks[0].label}`} onOpen={() => start(it.key, it.asks)}>{it.blocks.map((b) => <Rows b={b} />)}</Tap>)}
    {now && <Editor asks={[now]} st={st} put={put} onDone={() => shut(now)} />}
    {left.some((a) => a !== now) && <ul class="wu-adds" aria-label={`Add to ${ch.title}`}>
      {left.filter((a) => a !== now).map((a) => { const v = a.kind === 'text' ? oneLine(String(getAt(st, a.path) ?? '')) : undefined, held = v ?? heldOf(a, part, st), empty = !held || /^(None|Not written) yet$/.test(held);
        return <li><button type="button" data-testid={`rep-write-add-${a.path}`} class="wu-add" data-held={empty ? undefined : ''} onClick={() => start(a.path, [a])}>{empty ? `+ ${a.label}` : <><b>{a.label}</b><span>{held}</span></>}</button></li>; })}
    </ul>}
  </Chapter>;
}

/** A chapter of the owners' own: its name and its words, changed where they stand. */
function Own({ o, no, fresh, at, onTurn, onChange, onDelete }: { o: OwnChapter; no?: string; fresh: boolean; at: boolean; onTurn: () => void; onChange: (o: OwnChapter) => void; onDelete: () => void }) {
  const [open, setOpen] = useState<'title' | 'text' | undefined>(fresh ? 'title' : undefined);
  const id = `wu-own-${o.id}`, whole = !!o.title.trim() && !!o.text.trim(), blocks = ownBlocks(o.text);
  return <Chapter id={`own-${o.id}`} testid="rep-write-own" no={no} title={o.title || 'Your own chapter'} note={whole ? undefined : 'Not finished'} open={at} onTurn={onTurn}>
    {(open === 'title' || !o.title.trim())
      && <Prose key="t" id={`${id}-title`} big most={OWN_TITLE_MOST} label="The chapter’s name" value={o.title} onSave={(title) => onChange({ ...o, title: oneLine(title) })} onDone={(k) => { setOpen((x) => (x === 'title' ? undefined : x)); if (k) { if (o.text.trim()) backTo('rep-write-own-title'); else focusIn(`#${id}-text`); } }} hint={o.title.trim() ? undefined : 'Name the chapter, for example: Our earlier work'} />}
    {open === 'text' || !o.text.trim()
      ? <Prose key="b" id={`${id}-text`} most={OWN_TEXT_MOST} label="Chapter text" value={o.text} onSave={(text) => onChange({ ...o, text })} {...(open === 'text' ? { onDone: (k?: boolean) => { setOpen(undefined); if (k) backTo('rep-write-own-text'); } } : {})}
          hint="Leave a blank line between paragraphs. Start a line with a dash for a list." />
      : <Tap id="rep-write-own-text" say={`Edit the text of ${o.title || 'the chapter'}`} onOpen={() => setOpen('text')}><div class="wu-own">{blocks.map((b) => (b.kind === 'para' ? <>{has(b.title) && <h5 class="wu-sub"><Runs s={b.title as Span[]} /></h5>}<p class="wu-p"><Runs s={b.spans} /></p></> : <Rows b={b} />))}</div></Tap>}
    <div class="wu-ownfoot">
      <p class="wu-hint">{whole && no ? `Prints as Chapter ${no}, before the declaration.` : 'Add a name and text to include this chapter.'}</p>
      <div class="flex gap-2">
        {o.title.trim() && open !== 'title' && <button type="button" class={LINK_BUTTON} data-testid="rep-write-own-title" onClick={() => setOpen('title')}>Rename</button>}
        <button type="button" class={LINK_BUTTON} data-testid="rep-write-own-delete" onClick={onDelete}>Delete chapter</button>
      </div>
    </div>
  </Chapter>;
}

export function WriteUp({ s, p, update }: { s: ReportState; p: ReportPreview; update: Update }) {
  const [at, setAt0] = useState<string>(), turn = (id: string) => () => setAt0((x) => (x === id ? undefined : id)), [fresh, setFresh] = useState<string>(), [gone, setGone] = useState<{ i: number; o: OwnChapter }>();
  const c = oursOf(s, p);
  if (!c) return <p data-testid="rep-read-wait" class={`mt-4 ${HINT}`}>The write-up shows here once the figures are calculated.</p>;
  const st = storyNow(s), put: Put = (path, v) => update((x) => ({ ...x, story: setAt(storyNow(x), path, v) }));
  const chapters = canvasOf(c.chapters, printedAt(s), st, tradeCases(s), activityOf(s) === 'service'), own = s.own ?? [];
  const noOf = (o: OwnChapter) => c.chapters.find((ch) => ch.id === `own-${o.id}`)?.no;
  const setOwn = (f: (o: OwnChapter[]) => OwnChapter[]) => update((x) => { const next = f(x.own ?? []); return { ...x, own: next.length ? next : undefined }; });
  const add = () => { const id = Date.now().toString(36); setGone(undefined); setFresh(id); setAt0(`own-${id}`); setOwn((o) => [...o, { id, title: '', text: '' }]); };
  return <section class="wu" data-testid="rep-write" aria-labelledby="read-h">
    <h3 id="read-h" class="text-sub font-medium text-ink">Write-up</h3>
    <p class={HINT}>Open a chapter and tap any paragraph or list to change it. Your changes save as you type and go into every file.</p>
    <div class="paper wu-sheet">
      {chapters.map((ch) => <Chap key={ch.id} ch={ch} s={s} st={st} update={update} put={put} at={at === ch.id} onTurn={turn(ch.id)} />)}
      {own.map((o) => <Own key={o.id} o={o} no={noOf(o)} fresh={fresh === o.id} at={at === `own-${o.id}`} onTurn={turn(`own-${o.id}`)} onChange={(next) => setOwn((xs) => xs.map((x) => (x.id === o.id ? { ...x, ...next } : x)))}
        onDelete={() => { setGone({ i: own.indexOf(o), o }); setOwn((xs) => xs.filter((x) => x.id !== o.id)); focusIn('#wu-own-undo'); }} />)}
      <div class="wu-end">
        {own.length < OWN_MOST ? <button type="button" data-testid="rep-write-own-add" class="wu-add" onClick={add}>+ Add your own chapter</button> : <p class="wu-hint">You can add up to {OWN_MOST} chapters.</p>}
        {gone && <button type="button" id="wu-own-undo" class={LINK_BUTTON} onClick={() => { const { i, o } = gone; setOwn((xs) => [...xs.slice(0, i), o, ...xs.slice(i)]); setGone(undefined); }}>Undo the delete</button>}
      </div>
    </div>
  </section>;
}
