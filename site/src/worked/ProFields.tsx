/**
 * The Professional fields of a question (MODE1; Rahul, ledger UX-20.4: "switching to Professional causes more fields to
 * appear, with a different accent ... filled with our assumptions based on the data collected from the user till that
 * point. The user has the option to let our assumptions stay or change them"). One part for every tool: the tool hands in
 * the fields its own model lists for the question in hand, each with the value the engine assumed and the tool's own
 * control to change it; nothing is worked out here. A field changed stays listed, marked as the reader's, in both ways:
 * Simple only hides the panel, never the answers in it.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { focusBox, Tick } from '../fields';
import { QUIET } from './parts';

/** One Professional field: what it is, how it stands, and how it is changed. */
export interface ProField {
  id: string;
  what: string;
  /** As it stands: the assumption in a few words, or the reader's own figure. */
  shown: string;
  /** Why it was assumed, in one short sentence. */
  reason?: string;
  /** The reader set it; it is no longer an assumption. */
  mine?: boolean;
  /** The tool's own control for it, drawn under the field when it is opened. */
  edit?: () => ComponentChildren;
  /** Put the assumption back as it was, while that can still be done. */
  back?: () => void;
  /** Where it is changed when it has no control here: the tool's all-fields page, at its box. */
  go?: () => void;
}

export const PRO_WORDS = {
  head: 'Professional',
  lead: (n: number) => (n === 1 ? 'One more field, filled from your answers so far. Leave it, or change it.' : `${n} more fields, filled from your answers so far. Leave them, or change any.`),
  carried: 'From your last answers',
  none: 'No extra fields on this question.',
  assumed: 'Assumed', mine: 'Yours', change: 'Change', done: 'Done', back: 'Put it back',
  all: 'All fields on one page',
};

/**
 * Where each field shows. A field sits on its own question; one that an earlier answer brought in after the reader had
 * passed its question shows once, on the question in hand, so nothing we fill goes unseen. `book` is the tool's own
 * record (a ref's Map: field id to the question it was first shown on).
 */
export function proFieldsAt<T extends { id: string }>(book: Map<string, number>, all: T[], home: (id: string) => number, i: number): { own: T[]; carried: T[] } {
  const own: T[] = [], carried: T[] = [];
  for (const f of all) {
    const h = home(f.id);
    if (h === i) { book.set(f.id, i); own.push(f); continue; }
    if (h > i) continue;
    const at = book.get(f.id);
    if (at === undefined) { book.set(f.id, i); carried.push(f); } else if (at === i) carried.push(f);
  }
  return { own, carried };
}
/** Professional switched on at question `i`: the fields of the questions already passed count as shown there. */
export function proFieldsOn<T extends { id: string }>(book: Map<string, number>, all: T[], home: (id: string) => number, i: number) {
  for (const f of all) { const h = home(f.id); if (h < i && !book.has(f.id)) book.set(f.id, h); }
}

/**
 * The way in use, kept on the device beside the tool's answers (ledger UX-20.4b), so Professional stays on from one
 * question to the next and from one visit to the next. Read after the page wakes: the server draws Simple.
 */
export function useProWay(tool: string): [boolean, (on: boolean) => void] {
  const [on, set] = useState(false), key = `way:${tool}`;
  useEffect(() => { try { if (localStorage.getItem(key) === 'pro') set(true); } catch { /* the way is a convenience */ } }, []);
  return [on, (v) => { set(v); try { if (v) localStorage.setItem(key, 'pro'); else localStorage.removeItem(key); } catch { /* as above */ } }];
}
/** A field's id from its name, for a tool whose assumptions carry none. */
export const proId = (what: string) => what.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function Field({ f, pre, open, onOpen, onClose }: { f: ProField; pre: string; open: boolean; onOpen: () => void; onClose: () => void }) {
  const W = PRO_WORDS, box = useRef<HTMLDivElement>(null), head = useRef<HTMLButtonElement>(null);
  // The field's control takes the focus as it is drawn; on a touch screen its box waits for a tap (focusBox).
  useLayoutEffect(() => {
    if (!open) return;
    focusBox(box.current?.querySelector<HTMLElement>('input:not([type=radio]), input:checked, select, textarea, input'), { preventScroll: true });
    box.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [open]);
  const tap = () => { if (f.edit) (open ? onClose : onOpen)(); else f.go?.(); };
  const inside = <>
    <span class="pro-what">{f.what}</span>
    {/* Only the exception says whose it is (UX-34.2): a box typed over, Yours; an assumed one is the rule here, said once
        in the head's line above the boxes, its reason under it. */}
    {f.mine ? <span class="pro-tag" data-mine><Tick />{W.mine}</span> : <span class="sr-only">{W.assumed}</span>}
    <span class="pro-value">{f.shown}</span>
  </>;
  return <li data-testid={`${pre}-${f.id}`} data-mine={f.mine || undefined} class="pro-field">
    {/* A field with no box of its own here stands as read: what is assumed, and why. */}
    {f.edit || f.go ? <button ref={head} type="button" data-testid={`${pre}-${f.id}-open`} class="pro-box" aria-expanded={f.edit ? open : undefined} onClick={tap}>
      {/* The box is the button, its edge the cue: no Change on every box (EL-7 point 2). */}
      {inside}
    </button> : <div class="pro-box" data-still>{inside}</div>}
    {f.reason && !f.mine && !open && <p data-testid={`${pre}-${f.id}-reason`} class="pro-reason">{f.reason}</p>}
    {open && f.edit && <div ref={box} data-testid={`${pre}-${f.id}-edit`} role="group" aria-label={`${W.change}: ${f.what}`} class="pro-edit">
      {f.edit()}
      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" data-testid={`${pre}-${f.id}-done`} class="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-base font-semibold text-canvas hover:bg-ink/85"
          onClick={() => { onClose(); head.current?.focus(); }}>{W.done}</button>
        {f.mine && f.back && <button type="button" data-testid={`${pre}-${f.id}-back`} class={QUIET} onClick={f.back}>{W.back}</button>}
      </div>
    </div>}
  </li>;
}

export function ProFields({ fields, carried = [], pre = 'pro', onOpen, all, none = PRO_WORDS.none }: {
  fields: ProField[];
  /** Fields an earlier answer brought in, shown once here. */
  carried?: ProField[];
  pre?: string;
  /** What to say when the question has no field yet, where the tool's own reason is truer than "none". */
  none?: string;
  /** A field opened: the tool may note how things stood, to put them back. */
  onOpen?: (id: string) => void;
  /** The tool's all-fields page, one quiet link under the fields. */
  all?: () => void;
}) {
  const W = PRO_WORDS, [open, setOpen] = useState<string>();
  const n = fields.length + carried.length;
  const list = (fs: ProField[]) => <ul class="pro-list">{fs.map((f) => <Field key={f.id} f={f} pre={pre} open={open === f.id}
    onOpen={() => { onOpen?.(f.id); setOpen(f.id); }} onClose={() => setOpen(undefined)} />)}</ul>;
  return <section data-testid={`${pre}-fields`} data-pro-fields aria-labelledby={`${pre}-fields-head`} class="pro-fields">
    <h2 id={`${pre}-fields-head`} class="pro-head">{W.head}</h2>
    <p data-testid={`${pre}-fields-lead`} class="pro-lead">{n ? W.lead(n) : none}</p>
    {fields.length > 0 && list(fields)}
    {carried.length > 0 && <><h3 class="pro-sub">{W.carried}</h3>{list(carried)}</>}
    {all && <button type="button" data-testid="ask-form" class={`${QUIET} -ml-3 mt-2`} onClick={all}>{W.all}</button>}
  </section>;
}
