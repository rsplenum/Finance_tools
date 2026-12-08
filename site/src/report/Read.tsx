/**
 * Read and confirm (WRITE1, D-DOC-24, docs/REPORT-REVIEW.md §2): each chapter of words as it will print, made by the factory
 * from the owners' answers (engine/report-compose.ts), with what it still lacks named in place and a box for each fact only
 * the owners know, opened where it is read. One tap says the chapter is right; a change to its words asks again, a figure
 * alone does not (read.ts). Nothing here is required (rule 17): a chapter not confirmed prints a line saying so, and a
 * fact not given is listed in the report as still to be written. Every word shown is the factory's; none is written here.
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
function ChapterRead(p: { ch: Chapter; s: ReportState; given: StoryPart; state: Shown; example: boolean; set: Set; onConfirm: () => void }) {
  const { ch, s, given, state, example } = p;
  const asks = asksOf(ch.id as ReadId, tradeCases(s), activityOf(s) === 'service'), all = [...asks.here, ...asks.more];
  const gaps = [...gapsOf(asks.here, s.story, given), ...storyNeeds((ch.missing ?? []).filter((m) => !coveredBy(m, all)))];
  return <section id={`rep-read-ch${ch.no}`} tabIndex={-1} data-testid={`rep-read-${ch.id}`} aria-labelledby={`rep-read-ch${ch.no}-h`} class="outline-none">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 id={`rep-read-ch${ch.no}-h`} tabIndex={-1} class="font-semibold text-ink outline-none"><span class="mr-2 text-ink-muted">{ch.no}</span>{' '}{chapterTitle(ch)}</h3>
      <span data-testid="rep-read-badge" class={`${STATE} ${state === 'done' ? 'text-ink' : 'text-ink-muted'}`}>
        {state === 'done' && <Tick />}{example ? 'The example’s' : state === 'done' ? 'Confirmed' : state === 'lapsed' ? 'Changed: to confirm again' : 'To confirm'}</span>
    </div>
    <div class="paper mt-3 space-y-4 rounded-sm p-4 text-sm sm:p-6">
      {ch.blocks.length ? <Blocks blocks={ch.blocks} marked={false} topFirst={false} /> : <p>Nothing to print yet: add what is asked below.</p>}
    </div>
    {gaps.length > 0 && <div data-testid="rep-read-gaps" class="mt-3">
      <p class="text-sm font-medium text-ink">Still to add</p>
      <ul class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{gaps.map((g) => <li key={g}>{g}</li>)}</ul>
    </div>}
    {!example && <>
      {asks.here.length > 0 && <ul class="mt-3 divide-y divide-line border-y border-line">{asks.here.map((a) => <AskRow key={a.path} a={a} st={s.story} given={given} set={p.set} />)}</ul>}
      {asks.more.length > 0 && <details class="mt-3">
        <summary class={MORE}><MoreName what={asks.more.map((a) => a.label.toLowerCase()).filter((x, i, xs) => xs.indexOf(x) === i).join(', ')} /></summary>
        <ul class="divide-y divide-line">{asks.more.map((a) => <AskRow key={a.path} a={a} st={s.story} given={given} set={p.set} />)}</ul>
      </details>}
      {state === 'done'
        ? <p class={`mt-3 ${HINT}`}>Confirmed as it reads. A change to its words asks you again.</p>
        : <div class="mt-4">
            {state === 'lapsed' && <p data-testid="rep-read-lapsed" class={`mb-2 ${HINT}`}>Its words have changed since you confirmed it: read it again.</p>}
            <button type="button" data-testid="rep-read-confirm" class={FILLED} onClick={p.onConfirm}>This chapter is right<span class="sr-only">: chapter {ch.no}</span></button>
            {gaps.length > 0 && <p class={HINT}>What is still to add stays listed in the report, as still to be written.</p>}
          </div>}
    </>}
  </section>;
}

export function Read({ s, p, update }: { s: ReportState; p: ReportPreview; update: Update }) {
  const c = treeOf(s, p);
  if (!c) return <p data-testid="rep-read-wait" class={`mt-4 ${HINT}`}>The chapters show here, as they will print, once the figures are worked out: answer the questions in the steps before this one first.</p>;
  const example = isExample(s), skip = readSkip(todayIso()), given = storyFrom(s.story);
  // Only the chapters the level chosen prints (TIERS): Basic's paper has no unit, timeline or cases to confirm.
  const chapters = c.chapters.filter((ch) => isRead(ch.id) && printedAt(s)(ch));
  const stateOf = (ch: Chapter): Shown => (example || s.read?.[ch.id] === fingerprint(ch, skip) ? 'done' : s.read?.[ch.id] ? 'lapsed' : 'open');
  const left = chapters.filter((ch) => stateOf(ch) !== 'done');
  const set: Set = (path, v) => update((x) => ({ ...x, story: setAt(x.story, path, v) }));
  const confirm = (ch: Chapter) => {
    // Worked on the state as it then is, so words typed and left just before the tap are the ones confirmed.
    update((x) => {
      const now = treeOf(x, preview(x))?.chapters.find((h) => h.id === ch.id);
      return now ? { ...x, read: { ...x.read, [ch.id]: fingerprint(now, readSkip(todayIso())) } } : x;
    });
    const at = chapters.indexOf(ch), next = left.find((h) => chapters.indexOf(h) > at) ?? left.find((h) => h !== ch);
    afterDraw(() => document.getElementById(next ? `rep-read-ch${next.no}-h` : 'rep-read-state')?.focus());
  };
  return <div data-testid="rep-read" class="mt-4">
    <p id="rep-read-state" tabIndex={-1} data-testid="rep-read-state" class={`${STATE} outline-none`}>
      {example ? 'The example’s chapters, as they print. Yours show here once you start your own.'
        : left.length ? `${left.length} of ${chapters.length} chapters to read and confirm` : <><Tick />Every chapter read and confirmed</>}</p>
    <div class="mt-6 space-y-10">
      {chapters.map((ch) => <ChapterRead key={ch.id} ch={ch} s={s} given={given} state={stateOf(ch)} example={example} set={set} onConfirm={() => confirm(ch)} />)}
    </div>
  </div>;
}
