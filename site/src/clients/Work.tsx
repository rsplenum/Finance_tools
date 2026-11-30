/**
 * A client's work (SUBS3): each tool's answers kept under the client as a project, a row each: the tool, its name and its
 * versions as dots on a line, newest right. Open, rename, copy or delete a project; tap a version for its date, to open its
 * answers again (the versions made stay as they were) or to compare it with another: the facts its paper changed, old to
 * new, and its key figures as two bars each (the shared `AmountBars`), as each paper printed them (`doc/digest.ts`). Nothing is
 * worked out here (CLAUDE.md 12): a bar draws a number the engine put on the paper.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BUTTON, HINT, INPUT, LINK_BUTTON } from '../fields';
import { compareDigests } from '../doc/digest';
import { AmountBars } from '../worked/Example';
import type { ToolId } from './books';
import { projectNameProblem } from './client';
import { toolName } from './ForClient';
import { listPapers, type PaperRecord, type ProjectRecord } from './store';

const dayOf = (iso: string) => { const d = new Date(iso); return Number.isNaN(+d) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };

export interface WorkActs {
  href: (tool: ToolId) => string;
  rename: (p: ProjectRecord, name: string) => void;
  copy: (p: ProjectRecord) => void;
  remove: (p: ProjectRecord) => void;
}

export function Work({ client, projects, acts }: { client: string; projects: ProjectRecord[]; acts: WorkActs }) {
  const [at, setAt] = useState<{ pid: string; v: number }>();
  const [naming, setNaming] = useState<{ pid: string; name: string; tried: boolean }>();
  const [sure, setSure] = useState<string>();
  useEffect(() => { setAt(undefined); setNaming(undefined); setSure(undefined); }, [client]);
  if (!projects.length) return <p class={HINT}>Nothing kept yet. What you type for this client in a tool below is kept here, and each paper you download adds a version.</p>;
  const link = (p: ProjectRecord, v?: number) => `${acts.href(p.body.tool)}?for=${encodeURIComponent(client)}&project=${encodeURIComponent(p.id)}${v ? `&v=${v}` : ''}`;
  return <ul data-testid="client-work" class="mt-3 divide-y divide-line border-t border-line">
    {projects.map((p) => {
      const versions = p.body.record?.versions ?? [], open = at?.pid === p.id ? at.v : undefined;
      const bad = naming?.pid === p.id && naming.tried ? projectNameProblem(naming.name) : undefined;
      return <li key={p.id} data-testid="client-project-row" class="py-4">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p class="min-w-0 [overflow-wrap:anywhere]"><span class="text-sm text-ink-muted">{toolName(p.body.tool)} · </span><span class="font-medium text-ink">{p.body.name}</span></p>
          <p class="text-sm text-ink-muted">Changed {dayOf(p.updated)}</p>
        </div>
        {versions.length ? <Line p={p} open={open} pick={(v) => setAt(open === v ? undefined : { pid: p.id, v })} />
          : <p class={HINT}>No paper yet: each paper you download from it adds a version here.</p>}
        {naming?.pid === p.id ? <form noValidate class="mt-3 flex flex-wrap items-start gap-x-3 gap-y-2" onSubmit={(e) => {
          e.preventDefault();
          if (projectNameProblem(naming.name)) { setNaming({ ...naming, tried: true }); return; }
          acts.rename(p, naming.name.trim()); setNaming(undefined);
        }}>
          <label class="min-w-0 grow basis-56"><span class="sr-only">Its name</span>
            <input data-testid="project-name" class={INPUT} value={naming.name} maxLength={120} aria-invalid={bad ? true : undefined} aria-describedby={bad ? `pn-${p.id}` : undefined}
              onInput={(e) => setNaming({ ...naming, name: (e.currentTarget as HTMLInputElement).value })} /></label>
          <button type="submit" data-testid="project-name-keep" class={BUTTON}>Keep the name</button>
          <button type="button" class={LINK_BUTTON} onClick={() => setNaming(undefined)}>Cancel</button>
          {bad && <p id={`pn-${p.id}`} class="basis-full text-sm text-bad">{bad}</p>}
        </form>
          : sure === p.id ? <p class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink">
            <span class="[overflow-wrap:anywhere]">Delete {p.body.name}{versions.length ? ` and its ${versions.length === 1 ? 'version' : `${versions.length} versions`}` : ''}?</span>
            <button type="button" data-testid="project-delete-yes" class={BUTTON} onClick={() => { setSure(undefined); acts.remove(p); }}>Delete</button>
            <button type="button" class={LINK_BUTTON} onClick={() => setSure(undefined)}>Keep it</button></p>
          : <p class="mt-2 flex flex-wrap items-center gap-x-5 text-sm">
            <a data-testid="project-open" class={LINK_BUTTON} href={link(p)}>Open<span class="sr-only"> {p.body.name}</span></a>
            <button type="button" data-testid="project-rename" class={LINK_BUTTON} onClick={() => { setSure(undefined); setNaming({ pid: p.id, name: p.body.name, tried: false }); }}>Rename</button>
            <button type="button" data-testid="project-copy" class={LINK_BUTTON} onClick={() => acts.copy(p)}>Copy</button>
            <button type="button" data-testid="project-delete" class={LINK_BUTTON} onClick={() => { setNaming(undefined); setSure(p.id); }}>Delete</button>
          </p>}
        {open !== undefined && <Version p={p} v={open} href={(v) => link(p, v)} />}
      </li>;
    })}
  </ul>;
}

/** The versions as dots on a line, oldest left, newest right (scrolled into view); the one open is ringed. */
function Line({ p, open, pick }: { p: ProjectRecord; open?: number; pick: (v: number) => void }) {
  const vs = p.body.record?.versions ?? [], box = useRef<HTMLDivElement>(null), last = vs[vs.length - 1];
  // Newest in view, also when the card was hidden as it mounted (a phone shows the list first) or its width changes.
  useLayoutEffect(() => {
    const b = box.current; if (!b) return;
    const end = () => { b.scrollLeft = b.scrollWidth; };
    end();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(end); ro.observe(b);
    return () => ro.disconnect();
  }, [vs.length]);
  return <div class="mt-3">
    <div ref={box} class="overflow-x-auto pb-1">
      <ol aria-label={`${p.body.name}: its versions, oldest first`} class="relative flex w-max min-w-full items-center">
        <span aria-hidden="true" class="absolute inset-x-3 top-1/2 h-px -translate-y-1/2 bg-line" />
        {vs.map((x, i) => <li key={x.v} class="relative">
          <button type="button" data-testid="project-version" aria-pressed={open === x.v} onClick={() => pick(x.v)}
            aria-label={`Version ${x.v}, ${dayOf(x.date)}`} class="grid size-11 place-items-center rounded-full sm:size-8">
            <span aria-hidden="true" class={`block rounded-full ${open === x.v ? 'size-3.5 bg-link ring-4 ring-link/25' : i === vs.length - 1 ? 'size-3 bg-ink' : 'size-2.5 bg-ink/45'}`} />
          </button>
        </li>)}
      </ol>
    </div>
    <p class="text-sm text-ink-muted">{vs.length === 1 ? 'One version' : `${vs.length} versions`}, the last of {dayOf(last.date)}{open === undefined ? '. Tap one to open or compare it.' : '.'}</p>
  </div>;
}

/** One version: its date and number, its answers to open again, and a compare with another version. */
function Version({ p, v, href }: { p: ProjectRecord; v: number; href: (v: number) => string }) {
  const vs = p.body.record?.versions ?? [], x = vs.find((y) => y.v === v);
  const [other, setOther] = useState(v > 1 ? v - 1 : vs.find((y) => y.v !== v)?.v);
  const [papers, setPapers] = useState<PaperRecord[]>();
  useEffect(() => { setOther(v > 1 ? v - 1 : vs.find((y) => y.v !== v)?.v); }, [v]);
  useEffect(() => { let live = true; listPapers(p.id).then((ps) => live && setPapers(ps)).catch(() => live && setPapers([])); return () => { live = false; }; }, [p.id, p.updated]);
  if (!x) return null;
  const [a, b] = other === undefined ? [v, v] : [Math.min(v, other), Math.max(v, other)];
  return <div data-testid="project-version-open" class="mt-3 rounded-card bg-surface p-4">
    <p class="text-ink [overflow-wrap:anywhere]"><span class="font-medium">Version {v}</span> of {dayOf(x.date)}, <span class="whitespace-nowrap">No. {p.body.record?.no}</span></p>
    <div class="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
      <a data-testid="project-version-answers" class={BUTTON} href={href(v)}>Open its answers</a>
      {vs.length > 1 && <label class="flex items-center gap-2 text-sm text-ink">Compare with
        <select data-testid="project-compare-with" class="min-h-11 rounded-control border bg-field px-2 text-base text-ink" value={other}
          onChange={(e) => setOther(Number((e.currentTarget as HTMLSelectElement).value))}>
          {vs.filter((y) => y.v !== v).map((y) => <option key={y.v} value={y.v}>Version {y.v}, {dayOf(y.date)}</option>)}
        </select></label>}
    </div>
    <p class={HINT}>Its answers open in {toolName(p.body.tool)} for you to change; the versions made stay as they were.</p>
    {other !== undefined && papers && <Compare a={a} b={b} pa={papers.find((y) => y.body.v === a)} pb={papers.find((y) => y.body.v === b)} />}
  </div>;
}

/**
 * Two versions: what their papers say differently, old to new, and each key figure as two bars on one scale from nought;
 * a figure below nought on either paper as words, since bars from nought would draw every loss as the same sliver.
 */
function Compare({ a, b, pa, pb }: { a: number; b: number; pa?: PaperRecord; pb?: PaperRecord }) {
  if (!pa?.body.said || !pb?.body.said) return <p class="mt-4 text-sm text-ink-muted">This device did not keep {!pa?.body.said ? `version ${a}` : `version ${b}`}'s paper in short, so the two cannot be set side by side here.</p>;
  const c = compareDigests(pa.body.said, pb.body.said), figs = c.figures.filter((f) => f.was?.text !== f.now?.text);
  return <section data-testid="project-compare" aria-label={`Version ${a} against version ${b}`} class="mt-4 border-t border-line pt-4">
    <h4 class="font-medium text-ink">Version {a} to version {b}</h4>
    {c.same && <p class="mt-1 text-sm text-ink">The facts and the key figures are the same on both papers.</p>}
    {c.facts.length > 0 && <>
      <h5 class="mt-3 text-sm font-medium text-ink">Answers changed</h5>
      <ul data-testid="compare-answers" class="mt-1 space-y-2">
        {c.facts.map((f) => <li key={f.label} class="grid gap-x-3 text-sm sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
          <span class="text-ink-muted [overflow-wrap:anywhere]">{f.label}</span>
          <Moved was={f.was} now={f.now} />
        </li>)}
      </ul>
    </>}
    {figs.length > 0 && <>
      <h5 class="mt-4 text-sm font-medium text-ink">Key figures</h5>
      <ul data-testid="compare-figures" class="mt-2 space-y-4">{figs.map((f) => <li key={f.label}>
        <p class="text-sm text-ink [overflow-wrap:anywhere]">{f.label}</p>
        {f.was?.n !== undefined && f.now?.n !== undefined && f.was.n >= 0 && f.now.n >= 0
          ? <div class="mt-1"><AmountBars unit="" rows={[{ key: 'was', label: `Version ${a}`, n: f.was.n, text: f.was.text }, { key: 'now', label: `Version ${b}`, n: f.now.n, text: f.now.text, main: true }]} /></div>
          : <p class="mt-1 text-sm"><Moved was={f.was?.text} now={f.now?.text} /></p>}
      </li>)}</ul>
    </>}
    {!c.same && <p class={HINT}>As each paper printed them. Figures that did not move are left out.</p>}
  </section>;
}

/** What a paper said, struck through, and what the other says now. */
const Moved = ({ was, now }: { was?: string; now?: string }) => <span class="[overflow-wrap:anywhere]">
  <span class="text-ink-muted line-through decoration-ink-muted/60">{was ?? 'not on it'}</span>
  <span aria-hidden="true" class="mx-1.5 text-ink-muted">→</span><span class="sr-only"> now </span><span class="font-medium text-ink">{now ?? 'not on it'}</span>
</span>;
