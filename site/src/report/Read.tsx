/**
 * The write-up to read (WRITE1, D-DOC-24; UX-43.13): each chapter of words as it will print, made by the factory from the
 * owners' answers (engine/report-compose.ts), a tap to read it whole and one to change its words. Nothing to accept
 * (UX-43.13: "it should just appear there for me to read"). Nothing here is required (rule 17): a fact not given is listed
 * in the report as still to be written. Every word shown is the factory's; none is written here.
 */
import { useState } from 'preact/hooks';
import type { Chapter } from '../../../engine/report-compose';
import { afterDraw, BUTTON, FILLED, HINT, INPUT, LABEL, LINK_BUTTON, MORE, MoreName, SelectField, Tick, fine } from '../fields';
import { Blocks } from './SpecimenCopy';
import { activityOf, type ReportPreview, type ReportState, type StoryText } from './model';
import { isExample, printedAt, storyNeeds, tradeCases, treeOf } from './document';
import { asksOf, blankOf, chapterTitle, coveredBy, gapsOf, getAt, heldOf, isRead, setAt, storyFrom, whyNot, type Ask, type ReadId, type StoryPart } from './read';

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

/** The plain words of a chapter's first paragraph, for its line under the title while closed. */
const firstWords = (ch: Chapter) => {
  const b = ch.blocks.find((x) => x.kind === 'para') as Extract<Chapter['blocks'][number], { kind: 'para' }> | undefined;
  return b ? b.spans.map((x) => (x.t === 'br' ? ' ' : x.s)).join('').replace(/\s+/g, ' ').trim() : '';
};

/**
 * One chapter as it prints (UX-43.13: "it should just appear there for me to read"): a row with its number, title and its
 * first words; a tap opens the whole chapter as paper, and under it the one way to change its words. Nothing to accept.
 */
function ChapterRead(p: { ch: Chapter; s: ReportState; given: StoryPart; example: boolean; set: Set }) {
  const { ch, s, given, example } = p;
  const [open, setOpen] = useState(true), [edit, setEdit] = useState(false);
  const asks = asksOf(ch.id as ReadId, tradeCases(s), activityOf(s) === 'service'), all = [...asks.here, ...asks.more];
  const gaps = [...gapsOf(asks.here, s.story, given), ...storyNeeds((ch.missing ?? []).filter((m) => !coveredBy(m, all)))];
  const bodyId = `rep-read-ch${ch.no}-body`, editId = `rep-read-ch${ch.no}-edit`, lede = firstWords(ch);
  const change = () => { setEdit(!edit); if (!edit) focusIn(`#${editId} :is(button, input, textarea, select)`); };
  return <li id={`rep-read-ch${ch.no}`} data-testid={`rep-read-${ch.id}`} class="py-1">
    <h3 id={`rep-read-ch${ch.no}-h`} class="text-base">
      <button type="button" data-testid="rep-read-open" class="group grid min-h-11 w-full cursor-pointer grid-cols-[2rem_1fr_auto] items-baseline gap-x-2 py-2 text-left" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
        <span class="text-sm num text-ink-muted">{ch.no}</span>
        <span class="min-w-0"><span class="font-semibold text-ink">{chapterTitle(ch)}</span>
          {!open && lede && <span class="mt-0.5 line-clamp-2 block text-sm font-normal text-ink-muted">{lede}</span>}</span>
        <span aria-hidden="true" class="shrink-0 text-ink-muted transition-transform group-aria-expanded:rotate-90 motion-reduce:transition-none">›</span>
      </button>
    </h3>
    {open && <div id={bodyId} class="pb-4 sm:pl-10">
      <div class="paper space-y-4 rounded-sm p-4 text-sm sm:p-6">
        {ch.blocks.length ? <Blocks blocks={ch.blocks} marked={false} topFirst={false} /> : <p>Nothing to print yet.</p>}
      </div>
      {gaps.length > 0 && <p data-testid="rep-read-gaps" class="mt-2 text-sm text-ink-muted">Not in it yet: {gaps.map((g) => g.replace(/\.$/, '').replace(/: (none|not written) yet$/, '').toLowerCase()).join('; ')}.</p>}
      {!example && all.length > 0 && <button type="button" data-testid="rep-read-amend" class={`mt-3 ${BUTTON}`} aria-expanded={edit} aria-controls={editId} onClick={change}>{edit ? 'Done' : 'Change its words'}</button>}
      {!example && edit && <div id={editId}>
        {asks.here.length > 0 && <ul class="mt-3 divide-y divide-line border-y border-line">{asks.here.map((a) => <AskRow key={a.path} a={a} st={s.story} given={given} set={p.set} />)}</ul>}
        {asks.more.length > 0 && <details class="mt-3">
          <summary class={MORE}><MoreName what={asks.more.map((a) => a.label.toLowerCase()).filter((x, i, xs) => xs.indexOf(x) === i).join(', ')} /></summary>
          <ul class="divide-y divide-line">{asks.more.map((a) => <AskRow key={a.path} a={a} st={s.story} given={given} set={p.set} />)}</ul>
        </details>}
      </div>}
    </div>}
  </li>;
}

/** The few lines only the owners can write, merged directly into "The write-up" so everything reads and amends together. */
const SHORT_ASKS = ['why.this', 'market', 'why.here', 'why.now'];

/**
 * The merged write-up to read, amend and approve: all chapters shown written in full, inline amend boxes for what only
 * the owners can give, per-chapter "Change its words" controls, and a single "Approve the write-up" confirmation.
 */
export function Read({ s, p, update }: { s: ReportState; p: ReportPreview; update: Update }) {
  const c = treeOf(s, p);
  if (!c) return <p data-testid="rep-read-wait" class={`mt-4 ${HINT}`}>The write-up shows here, as it will print, once the figures are worked out.</p>;
  const example = isExample(s), given = storyFrom(s.story);
  // Only the chapters the level chosen prints (TIERS): Basic's paper has no unit, timeline or cases.
  const chapters = c.chapters.filter((ch) => isRead(ch.id) && printedAt(s)(ch));
  const set: Set = (path, v) => update((x) => ({ ...x, story: setAt(x.story, path, v) }));
  const texts = chapters.flatMap((ch) => { const a = asksOf(ch.id as ReadId, tradeCases(s), activityOf(s) === 'service'); return [...a.here, ...a.more]; })
    .filter((a): a is Extract<Ask, { kind: 'text' }> => a.kind === 'text');
  const short = SHORT_ASKS.flatMap((path) => texts.filter((a) => a.path === path)).slice(0, 3);
  const approved = !!s.writeupApproved;
  return <div data-testid="rep-read" class="mt-3 space-y-6">
    {!example && short.length > 0 && (
      <div class="rounded-card border border-line bg-field p-4">
        <p class="text-sm font-medium text-ink">Quick amendments in your own words</p>
        <p class={HINT}>Edit any line below or amend individual chapters directly inside the write-up.</p>
        <div class="mt-2 grid gap-x-6 @2xl:grid-cols-2">
          {short.map((a) => <Box key={a.path} id={idOf(a.path)} label={a.label} hint={a.hint} value={String(getAt(s.story, a.path) ?? '')} onCommit={(v) => set(a.path, v)} />)}
        </div>
      </div>
    )}
    {/* Every chapter open, each with its own "Change its words": kept as Antigravity drew it (Rahul, 12-12-2026). */}
    <ol data-repeat-ok class="divide-y divide-line border-y border-line">
      {chapters.map((ch) => <ChapterRead key={ch.id} ch={ch} s={s} given={given} example={example} set={set} />)}
    </ol>
    <div data-testid="rep-writeup-approval" class="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-field px-4 py-3">
      {approved ? (
        <>
          <p class="flex items-center gap-2 text-sm font-medium text-ink">
            <Tick />
            <span>Write-up approved — now choose a cover, select the report type and download below.</span>
          </p>
          <button
            type="button"
            data-testid="rep-writeup-unapprove"
            class={LINK_BUTTON}
            onClick={() => update((x) => ({ ...x, writeupApproved: false }))}
          >
            Make further changes
          </button>
        </>
      ) : (
        <>
          <p class="text-sm text-ink-muted">Read through the write-up above, amend anything you like, then approve it to continue.</p>
          <button
            type="button"
            data-testid="rep-writeup-approve"
            class={FILLED}
            onClick={() => {
              update((x) => ({ ...x, writeupApproved: true }));
              afterDraw(() => {
                const next = document.getElementById('cover');
                next?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
              });
            }}
          >
            Approve the write-up
          </button>
        </>
      )}
    </div>
  </div>;
}
