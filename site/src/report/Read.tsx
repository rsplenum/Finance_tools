/**
 * The write-up to read (WRITE1, D-DOC-24; UX-43.13): each chapter of words as it will print, made by the factory from the
 * owners' answers (engine/report-compose.ts), a tap to read it whole; its words changed behind one closed fold. Nothing to
 * accept (UX-43.13). Nothing here is required (rule 17): a fact not given leaves its sentence out (REV46). Every word shown
 * is the factory's; none is written here.
 */
import { useState } from 'preact/hooks';
import type { Chapter } from '../../../engine/report-compose';
import { afterDraw, BUTTON, HINT, INPUT, LABEL, LINK_BUTTON, MORE, SelectField, fine } from '../fields';
import { Blocks } from './SpecimenCopy';
import { activityOf, type ReportPreview, type ReportState, type StoryText } from './model';
import { isExample, printedAt, tradeCases, treeOf } from './document';
import { asksOf, blankOf, chapterTitle, getAt, heldOf, isRead, setAt, storyFrom, whyNot, type Ask, type ReadId, type StoryPart } from './read';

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
 * One chapter as it prints (UX-43.13: "it should just appear there for me to read"; REV46): its title and first
 * words, closed; a tap opens the whole chapter as paper. Nothing to accept, nothing to fill in here.
 */
function ChapterRead({ ch }: { ch: Chapter }) {
  const [open, setOpen] = useState(false);
  const bodyId = `rep-read-ch${ch.no}-body`, lede = firstWords(ch);
  return <li id={`rep-read-ch${ch.no}`} data-testid={`rep-read-${ch.id}`} class="py-1">
    <h3 id={`rep-read-ch${ch.no}-h`} class="text-base">
      <button type="button" data-testid="rep-read-open" class="group grid min-h-11 w-full cursor-pointer grid-cols-[1fr_auto] items-baseline gap-x-2 py-2 text-left" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
        <span class="min-w-0"><span class="font-semibold text-ink">{chapterTitle(ch)}</span>
          {!open && lede && <span class="mt-0.5 line-clamp-2 block text-sm font-normal text-ink-muted">{lede}</span>}</span>
        <span aria-hidden="true" class="shrink-0 text-ink-muted transition-transform group-aria-expanded:rotate-90 motion-reduce:transition-none">›</span>
      </button>
    </h3>
    {open && <div id={bodyId} class="pb-4">
      <div class="paper space-y-4 rounded-sm p-4 text-sm sm:p-6">
        <Blocks blocks={ch.blocks} marked={false} topFirst={false} />
      </div>
    </div>}
  </li>;
}

/**
 * The write-up (REV46, UX-46): we write it, from the answers and the engine's figures; a fact not given leaves its sentence
 * out, and a chapter with nothing to say is not printed. The chapters show by their titles, a tap opening each; the words
 * are changed only behind one closed fold, grouped by chapter. No question for it on the default path, nothing to approve.
 */
export function Read({ s, p, update }: { s: ReportState; p: ReportPreview; update: Update }) {
  const c = treeOf(s, p);
  if (!c) return <p data-testid="rep-read-wait" class={`mt-4 ${HINT}`}>The write-up shows here, as it will print, once the figures are calculated.</p>;
  const example = isExample(s), given = storyFrom(s.story);
  // Only the chapters the level chosen prints (TIERS), and only those with something to say (UX-46.4).
  const printed = c.chapters.filter((ch) => isRead(ch.id) && printedAt(s)(ch));
  const chapters = printed.filter((ch) => ch.blocks.length > 0);
  const set: Set = (path, v) => update((x) => ({ ...x, story: setAt(x.story, path, v) }));
  const asked = printed
    .map((ch) => { const a = asksOf(ch.id as ReadId, tradeCases(s), activityOf(s) === 'service'); return { ch, asks: [...a.here, ...a.more] }; })
    .filter((x) => x.asks.length > 0);
  return <div data-testid="rep-read" class="mt-3 space-y-4">
    <ol class="divide-y divide-line border-y border-line">
      {chapters.map((ch) => <ChapterRead key={ch.id} ch={ch} />)}
    </ol>
    {!example && asked.length > 0 && <details data-testid="rep-read-change">
      {/* Rahul, 16-12-2026 (UX-63.7): "I don't understand what change the words do": the fold names what it holds. */}
      <summary class={MORE}>Add your own points to the chapters</summary>
      <p class={`mt-2 max-w-prose ${HINT}`}>Each chapter is written from your answers. Add facts only you know, such as the owners' earlier businesses or buyers who have agreed to buy, and they go into the chapter.</p>
      {asked.map(({ ch, asks }) => <section key={ch.id} aria-labelledby={`rep-read-change-${ch.no}`} class="mt-4">
        <h4 id={`rep-read-change-${ch.no}`} class="text-sm font-semibold text-ink">{chapterTitle(ch)}</h4>
        <ul class="mt-1 divide-y divide-line border-y border-line">{asks.map((a) => <AskRow key={a.path} a={a} st={s.story} given={given} set={set} />)}</ul>
      </section>)}
    </details>}
  </div>;
}
