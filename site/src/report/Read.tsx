/**
 * Read and confirm (WRITE1, D-DOC-24, docs/REPORT-REVIEW.md §2): each chapter of words as it will print, made by the factory
 * from the owners' answers (engine/report-compose.ts), with what it still lacks named in place and a box for each fact only
 * the owners know, opened under a chapter's title. One accept for the whole write-up (UX-42.3); a change to a chapter's
 * words asks again for that chapter, a figure alone does not (read.ts). Nothing here is required (rule 17): a fact not
 * given is listed in the report as still to be written. Every word shown is the factory's; none is written here.
 */
import { useState } from 'preact/hooks';
import type { Chapter } from '../../../engine/report-compose';
import { todayIso } from '../../../engine/review';
import { afterDraw, BUTTON, FILLED, HINT, INPUT, LABEL, LINK_BUTTON, MORE, MoreName, SelectField, STATE, Tick, fine } from '../fields';
import { Blocks } from './SpecimenCopy';
import { activityOf, preview, type ReportPreview, type ReportState, type StoryText } from './model';
import { isExample, printedAt, readSkip, storyNeeds, tradeCases, treeOf } from './document';
import { asksOf, blankOf, chapterTitle, coveredBy, fingerprint, gapsOf, getAt, heldOf, isRead, setAt, storyFrom, whyNot, type Ask, type ReadId, type StoryPart } from './read';

type Update = (f: (s: ReportState) => ReportState) => void;
type Set = (path: string, v: unknown) => void;
const idOf = (path: string) => `fld-rep-story-${path.replace(/\./g, '-')}`;
const focusIn = (sel: string) => afterDraw(() => {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) return;
  if (fine()) el.focus(); else el.scrollIntoView({ block: 'center' });
});

/** A box of words that keeps what is typed to itself and hands it on when left, with why it cannot print as it is. */
function Box(p: { id: string; label: string; hint?: string; value: string; long?: boolean; onCommit: (t: string) => void }) {
  const [text, setText] = useState<string>();
  const shown = text ?? p.value, why = whyNot(shown), described = [p.hint && `${p.id}-hint`, why && `${p.id}-why`].filter(Boolean).join(' ') || undefined;
  const props = {
    id: p.id, value: shown, maxLength: p.long ? 600 : 200, 'aria-describedby': described, 'aria-invalid': why ? true : undefined,
    onInput: (e: Event) => setText((e.currentTarget as HTMLInputElement).value),
    onBlur: (e: Event) => { const t = (e.currentTarget as HTMLInputElement).value; setText(undefined); if (t !== p.value) p.onCommit(t); },
    class: `${INPUT} mt-1 ${why ? 'border-bad' : 'border-edge'}`,
  };
  return <div class="mt-3">
    <label for={p.id} class={LABEL}>{p.label}</label>
    {p.hint && <p id={`${p.id}-hint`} class={HINT}>{p.hint}</p>}
    {p.long ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
    {why && <p id={`${p.id}-why`} aria-live="polite" class="mt-1 text-sm text-bad">{why}</p>}
  </div>;
}

/** A list the owners keep: one card a record, each with its boxes and a way to take it out, and one to add another. */
function ListEdit({ a, st, set }: { a: Extract<Ask, { kind: 'list' }>; st: StoryText | undefined; set: Set }) {
  const rows = (Array.isArray(getAt(st, a.path)) ? getAt(st, a.path) : []) as unknown[], base = idOf(a.path);
  const cell = (r: unknown, k: string) => String((a.tuple ? (r as string[])[Number(k)] : (r as Record<string, string>)[k]) ?? '');
  const put = (i: number, k: string, v: string) => set(a.path, rows.map((r, j) => (j !== i ? r : a.tuple
    ? (r as string[]).map((x, n) => (n === Number(k) ? v : x)) : { ...(r as Record<string, string>), [k]: v })));
  const add = () => { set(a.path, [...rows, blankOf(a)]); focusIn(`#${base}-${rows.length}-${a.fields[0].k}`); };
  const drop = (i: number) => { set(a.path, rows.filter((_, j) => j !== i)); focusIn(`#${base}-add`); };
  const one = a.one.replace(/^an? /, '');
  return <div>
    {rows.map((r, i) => <fieldset key={i} class="mt-3 min-w-0 rounded-card border border-line p-3">
      <legend class="px-1 text-sm font-medium text-ink">{`${one[0].toUpperCase()}${one.slice(1)} ${i + 1}`}</legend>
      {a.fields.map((f) => f.choices
        ? <SelectField key={f.k} id={`${base}-${i}-${f.k}`} class="mt-3" label={f.label} value={cell(r, f.k)} options={f.choices} placeholder="Choose"
            onChange={(v) => put(i, f.k, v)} />
        : <Box key={f.k} id={`${base}-${i}-${f.k}`} label={f.label} hint={f.hint} long={f.long} value={cell(r, f.k)} onCommit={(v) => put(i, f.k, v)} />)}
      <button type="button" class={`mt-2 ${LINK_BUTTON}`} onClick={() => drop(i)}>Take out<span class="sr-only">: {one} {i + 1}</span></button>
    </fieldset>)}
    <button type="button" id={`${base}-add`} class={`mt-3 ${BUTTON}`} onClick={add}>Add {a.one}</button>
  </div>;
}

/** One fact the chapter is made of: its name, what it holds, and its boxes opened in place. */
function AskRow({ a, st, given, set }: { a: Ask; st: StoryText | undefined; given: StoryPart; set: Set }) {
  const [edit, setEdit] = useState(false);
  const held = heldOf(a, given, st), empty = /^(None|Not written) yet$/.test(held), id = idOf(a.path);
  const toggle = () => {
    setEdit(!edit);
    if (!edit) focusIn(`#${id}-edit :is(input, textarea, select, button)`);
  };
  // The row is the button (REP1: "Change" stood on every fact of a chapter); what it does is said to a screen reader, the
  // chevron turns as it opens, and Done shows once, under the one being written.
  return <li class="py-3">
    <button type="button" id={`${id}-row`} data-testid={`read-ask-${id}`} class="group flex min-h-6 w-full cursor-pointer items-baseline justify-between gap-x-3 text-left" aria-expanded={edit} aria-controls={`${id}-edit`} onClick={toggle}>
      <span class="min-w-0 text-ink"><span class="font-medium underline decoration-line underline-offset-4 group-hover:decoration-current">{a.label}</span><span class="text-sm text-ink-muted"> · {held}</span>
        <span class="sr-only">: {edit ? 'close' : empty ? (a.kind === 'text' ? 'write' : 'add') : 'change'}</span></span>
      <span aria-hidden="true" class="shrink-0 text-ink-muted transition-transform group-aria-expanded:rotate-90 motion-reduce:transition-none">›</span>
    </button>
    {edit && <div id={`${id}-edit`}>
      {a.kind === 'text'
        ? <Box id={id} label={a.label} hint={a.hint} long value={String(getAt(st, a.path) ?? '')} onCommit={(v) => set(a.path, v)} />
        : <ListEdit a={a} st={st} set={set} />}
      <button type="button" class={`mt-2 ${LINK_BUTTON}`} onClick={() => { setEdit(false); document.getElementById(`${id}-row`)?.focus(); }}>Done<span class="sr-only">: {a.label}</span></button>
    </div>}
  </li>;
}

type Shown = 'done' | 'lapsed' | 'open';
/**
 * One chapter as it prints (UX-42.3: "give one detailed write-up and ask the user to either amend it or accept it"): its
 * title is the one way in to amend it, its facts opened in place under the words; no tick or button a chapter. Only a
 * chapter changed since the write-up was accepted carries a mark, the exception and never the rule.
 */
function ChapterRead(p: { ch: Chapter; s: ReportState; given: StoryPart; state: Shown; example: boolean; set: Set }) {
  const { ch, s, given, state, example } = p;
  const [open, setOpen] = useState(false);
  const asks = asksOf(ch.id as ReadId, tradeCases(s), activityOf(s) === 'service'), all = [...asks.here, ...asks.more];
  const gaps = [...gapsOf(asks.here, s.story, given), ...storyNeeds((ch.missing ?? []).filter((m) => !coveredBy(m, all)))];
  const editId = `rep-read-ch${ch.no}-edit`, title = <><span class="mr-2 text-ink-muted">{ch.no}</span>{' '}{chapterTitle(ch)}</>;
  const toggle = () => { setOpen(!open); if (!open) focusIn(`#${editId} :is(button, input, textarea, select)`); };
  return <section id={`rep-read-ch${ch.no}`} tabIndex={-1} data-testid={`rep-read-${ch.id}`} aria-labelledby={`rep-read-ch${ch.no}-h`} class="outline-none">
    <h3 id={`rep-read-ch${ch.no}-h`} tabIndex={-1} class="font-semibold text-ink outline-none">
      {example || !all.length ? title
        : <button type="button" data-testid="rep-read-amend" class="group flex min-h-11 w-full cursor-pointer items-baseline justify-between gap-x-3 text-left" aria-expanded={open} aria-controls={editId} onClick={toggle}>
            <span class="min-w-0">{title}<span class="sr-only">: {open ? 'close' : 'amend'}</span></span>
            <span aria-hidden="true" class="shrink-0 font-normal text-ink-muted transition-transform group-aria-expanded:rotate-90 motion-reduce:transition-none">›</span>
          </button>}
    </h3>
    {state === 'lapsed' && <p data-testid="rep-read-lapsed" class={`${STATE} text-ink-muted`}>Changed since you accepted</p>}
    <div class="paper mt-2 space-y-4 rounded-sm p-4 text-sm sm:p-6">
      {ch.blocks.length ? <Blocks blocks={ch.blocks} marked={false} topFirst={false} /> : <p>Nothing to print yet: add what is asked under its title.</p>}
    </div>
    {gaps.length > 0 && <div data-testid="rep-read-gaps" class="mt-3">
      <p class="text-sm font-medium text-ink">Still to add</p>
      <ul class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{gaps.map((g) => <li key={g}>{g}</li>)}</ul>
    </div>}
    {!example && open && <div id={editId}>
      {asks.here.length > 0 && <ul class="mt-3 divide-y divide-line border-y border-line">{asks.here.map((a) => <AskRow key={a.path} a={a} st={s.story} given={given} set={p.set} />)}</ul>}
      {asks.more.length > 0 && <details class="mt-3">
        <summary class={MORE}><MoreName what={asks.more.map((a) => a.label.toLowerCase()).filter((x, i, xs) => xs.indexOf(x) === i).join(', ')} /></summary>
        <ul class="divide-y divide-line">{asks.more.map((a) => <AskRow key={a.path} a={a} st={s.story} given={given} set={p.set} />)}</ul>
      </details>}
      <button type="button" class={`mt-3 ${LINK_BUTTON}`} onClick={() => { setOpen(false); document.getElementById(`rep-read-ch${ch.no}-h`)?.focus(); }}>Done<span class="sr-only">: chapter {ch.no}</span></button>
    </div>}
  </section>;
}

export function Read({ s, p, update }: { s: ReportState; p: ReportPreview; update: Update }) {
  const c = treeOf(s, p);
  if (!c) return <p data-testid="rep-read-wait" class={`mt-4 ${HINT}`}>The write-up shows here, as it will print, once the figures are worked out: answer the questions in the steps before this one first.</p>;
  const example = isExample(s), skip = readSkip(todayIso()), given = storyFrom(s.story);
  // Only the chapters the level chosen prints (TIERS): Basic's paper has no unit, timeline or cases to confirm.
  const chapters = c.chapters.filter((ch) => isRead(ch.id) && printedAt(s)(ch));
  const stateOf = (ch: Chapter): Shown => (example || s.read?.[ch.id] === fingerprint(ch, skip) ? 'done' : s.read?.[ch.id] ? 'lapsed' : 'open');
  const left = chapters.filter((ch) => stateOf(ch) !== 'done'), changed = left.filter((ch) => stateOf(ch) === 'lapsed');
  const set: Set = (path, v) => update((x) => ({ ...x, story: setAt(x.story, path, v) }));
  // One accept for the whole write-up, worked on the state as it then is, so words typed and left just before the tap
  // are the ones accepted. Each chapter keeps its own fingerprint, so a later change asks again for that one alone.
  const accept = () => {
    update((x) => {
      const now = treeOf(x, preview(x))?.chapters.filter((h) => isRead(h.id) && printedAt(x)(h)) ?? [];
      return { ...x, read: { ...x.read, ...Object.fromEntries(now.map((h) => [h.id, fingerprint(h, readSkip(todayIso()))])) } };
    });
    afterDraw(() => document.getElementById('rep-read-state')?.focus());
  };
  return <div data-testid="rep-read" class="mt-4">
    <p id="rep-read-state" tabIndex={-1} data-testid="rep-read-state" class={`${STATE} outline-none`}>
      {example ? 'The example’s write-up, as it prints. Yours shows here once you start your own.'
        : !left.length ? <><Tick />Accepted as it reads</>
        : changed.length && changed.length < chapters.length ? `${changed.length === 1 ? '1 chapter' : `${changed.length} chapters`} changed since you accepted`
        : 'Read it through. Tap a chapter’s title to amend it.'}</p>
    <div class="mt-6 space-y-10">
      {chapters.map((ch) => <ChapterRead key={ch.id} ch={ch} s={s} given={given} state={stateOf(ch)} example={example} set={set} />)}
    </div>
    {!example && left.length > 0 && <div class="mt-8">
      <button type="button" data-testid="rep-read-confirm" class={FILLED} onClick={accept}>Accept the write-up</button>
    </div>}
  </div>;
}
