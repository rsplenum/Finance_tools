/**
 * "Load a worked example" (EXAMPLE1, Rahul, 28-11-2026: "so that a user can load a worked example and see for himself what
 * the product can do in terms of inputs it takes and output it gives"). Every tool opens empty (EMPTY1); one quiet link near
 * the start fills the real form with the tool's fictional, tested case and shows its output at once. The example is a state
 * of its own: the page reads and writes it while it is loaded, and the user's own case (empty, or the draft kept on this
 * device) is never touched, so the draft hooks, which see only the user's own case, never write while it is loaded. A band
 * stays at the top while it is loaded, with one button, "Clear and start my own", which puts the page back as it was.
 * Under each filled figure a grey line says where it comes from in the borrower's papers and how to type it. Every paper
 * made while it is loaded is marked "Worked example: fictional" on every page and sheet.
 */
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import type { Block, Doc } from './doc/doc';
import { Sheet } from './worked/Sheet';

/** On every page of the PDF and the Word copy, and on every sheet of the Excel copy, while the example is loaded. */
export const EXAMPLE_MARK = 'Worked example: sample';
/** Faint across every PDF page. */
export const EXAMPLE_WATERMARK = 'WORKED EXAMPLE';
/** The line each part of a marked paper opens with, naming what the tool's papers are about: a business on the business-loan
 * tools, and what the case is about elsewhere (UX-137.1: a flat's estimate said its figures were not an actual business's). */
export const exampleLine = (about = 'business') => `${EXAMPLE_MARK}. The figures do not relate to any actual ${about}.`;
export const EXAMPLE_LINE = exampleLine();
/** What the eligibility's and the repayment schedule's papers are about: a salaried borrower's loan as often as a firm's. */
export const LOAN_SAMPLE = 'borrower or loan';

/** A tool's worked example as the page names it: the case, a line under the link, and the hint under each filled figure. */
export interface ExampleCase {
  /** The case's id in its tool's library (UX-8.5): what `load(id)` and the picker's cards carry. */
  id?: string;
  /** The heading it sits under in the picker ("A running business", "Flats"): cases in groups (UX-8.5). */
  group?: string;
  /** "Meera Foods": the band reads "Worked example: Meera Foods (sample)". */
  name: string;
  /** Under the link: "Meera Foods, a fictional food unit". */
  line: string;
  /** What the tool's papers are about, for their sample line; a business where it says nothing (`exampleLine`). */
  about?: string;
  /** By the figure's id: where it comes from in the borrower's papers, and how to type it. */
  hints: Record<string, string>;
}

/** The example loaded, for the parts deep in the page (the hints, the downloads); undefined while the page is the user's. */
export const ExampleOn = createContext<ExampleCase | undefined>(undefined);
export const useExampleOn = () => useContext(ExampleOn);

type Set<S> = (x: S | ((p: S) => S)) => void;

/**
 * The page's state routed: `s` and `set` are the example's while it is loaded, the user's (`own`, `setOwn`) otherwise.
 * `snap` takes the page's view (its step, mode, undo) on load and `restore` puts it back on clear; `enter` sets the view the
 * example opens on. Focus goes to the band on load and back to the link on clear.
 */
export function useExample<S, V>(own: S, setOwn: Set<S>, spec: {
  /** The case by its id in the tool's library (UX-8.5); a tool with one case may ignore it. */
  make: (id: string) => S; snap: () => V; restore: (v: V) => void; enter?: () => void;
  /** The tool's first screen (UX-8.4, Rahul 04-12-2026: cleared, "it should take you back to the first screen … not stay on
   * the last screen with empty boxes"): Clear goes there when the reader's own case is `blank`, and back to where they were
   * only when they have answers of their own to return to. */
  blank?: (own: S) => boolean; home?: () => void;
}) {
  const [ex, setEx] = useState<{ id: string; s: S } | undefined>(undefined);
  const [turn, setTurn] = useState(0);
  const before = useRef<{ v: V }>();
  const focus = useRef<'band' | 'link'>();
  const on = ex !== undefined;
  const set: Set<S> = (x) => {
    if (!on) return setOwn(x);
    setEx((p) => p && { ...p, s: typeof x === 'function' ? (x as (p: S) => S)(p.s) : x });
  };
  // One example over another ("Load another", UX-8.5) keeps the reader's own view from before the first, so Clear still
  // goes back to it; only the example's own changes are dropped.
  const load = (id = '') => {
    if (!before.current) before.current = { v: spec.snap() };
    setEx({ id, s: spec.make(id) }); spec.enter?.(); focus.current = 'band'; setTurn((n) => n + 1);
  };
  // `home`: Reset (RESET1) empties the reader's own case too, so the page goes to its first screen; `quiet`: Reset puts the
  // focus on its own Undo, not on the Example button.
  const clear = (o: { home?: boolean; quiet?: boolean } = {}) => {
    const b = before.current;
    before.current = undefined;
    setEx(undefined);
    if (spec.home && (o.home || spec.blank?.(own))) spec.home();
    else if (b) spec.restore(b.v);
    if (!o.quiet) { focus.current = 'link'; setTurn((n) => n + 1); }
  };
  // What Reset takes while a sample is on, and how its Undo puts it back as it was: the case with the reader's changes to
  // it, the view, and the view to return to after it (RESET1).
  const peek = (): Peek<S, V> | undefined => ex && { id: ex.id, s: ex.s, v: spec.snap(), before: before.current };
  const back = (p: Peek<S, V>) => { before.current = p.before; setEx({ id: p.id, s: p.s }); spec.restore(p.v); };
  // After the page's own focus on a new screen (its heading, at commit), so the band or the link is where focus lands.
  useEffect(() => {
    const f = focus.current;
    if (!f) return;
    focus.current = undefined;
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(f === 'band' ? '[data-testid="example-active"], [data-example-band][tabindex="-1"], [data-example-band] [tabindex="-1"]' : '[data-testid="example-load"]');
      el?.focus({ preventScroll: f === 'band' });
    });
  }, [turn]);
  // The sample as the reader's own case (UX-137.5): its answers, as `f` leaves them, become theirs on the step they are on.
  const keep = (f: (s: S) => S) => { if (!ex) return; before.current = undefined; setOwn(f(ex.s)); setEx(undefined); };
  return { on, id: ex?.id, s: on ? ex!.s : own, set, load, clear, keep, peek, back, before: before.current?.v };
}
/** A sample on screen as Reset keeps it for its Undo (RESET1). */
export interface Peek<S, V> { id: string; s: S; v: V; before?: { v: V } }

/** A tool's library as the picker shows it: each case's id, and the group it sits under, in order (UX-8.5). */
export type ExampleLibrary = (ExampleCase & { id: string })[];

/** A tool's cases (each `{ case, make }`, in its examples.ts) as the picker shows them; `about`: what its papers are about, where that is not a business. */
export const libraryOf = (xs: { case: ExampleCase }[], about?: string): ExampleLibrary => xs.map((x, i) => ({ ...x.case, ...(about ? { about } : {}), id: x.case.id ?? String(i) }));
/** The entry a tool's cases hold by its id, or its first. */
export const entryOf = <T extends { case: ExampleCase }>(xs: T[], id?: string): T => xs.find((x) => x.case.id === id) ?? xs[0];

/** The case a library holds by its id, or its first. */
export const caseIn = (lib: ExampleLibrary, id?: string) => lib.find((c) => c.id === id) ?? lib[0];

/**
 * The cases to pick from (UX-8.5, Rahul 04-12-2026: "a plethora of worked out examples … better organization and more
 * options"): under each group's name, a card a case, its name and one line, a tap loading it. The case on screen is marked
 * and not a button. Shared by the link at the start and the band's "Load another".
 */
/** A card's line under its name: the case's line without the name it opens with, so the name is said once. */
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const after = (c: ExampleCase) => {
  const r = c.line.startsWith(`${c.name}, `) ? c.line.slice(c.name.length + 2) : c.line;
  return cap(r);
};

export function ExampleList({ lib, at, onPick, id }: { lib: ExampleLibrary; at?: string; onPick: (id: string) => void; id: string }) {
  const groups: [string, ExampleLibrary][] = [];
  for (const c of lib) {
    const g = c.group ?? '', row = groups.find((x) => x[0] === g);
    if (row) row[1].push(c); else groups.push([g, [c]]);
  }
  return <div id={id} data-testid="example-list" class="grid gap-6">
    {groups.map(([g, cs]) => <section key={g} aria-label={g || 'Examples'}>
      {g && <h3 class="kicker text-ink-muted">{g}</h3>}
      <ul class="mt-2 grid gap-2 sm:grid-cols-2" role="list">
        {cs.map((c) => <li key={c.id}>{c.id === at
          ? <div aria-current="true" class="h-full rounded-card border border-ink bg-field px-4 py-3">
            <span class="block font-medium text-ink">{cap(c.name)} <span class="text-sm font-normal text-ink-muted">· on screen</span></span>
            <span class="mt-0.5 block text-sm text-pretty text-ink-muted">{after(c)}</span></div>
          : <button type="button" data-testid={`example-pick-${c.id}`} onClick={() => onPick(c.id)}
            class="h-full w-full rounded-card border border-line bg-field px-4 py-3 text-left transition-colors hover:border-ink/40 hover:bg-ink/3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            <span class="block font-medium text-ink">{cap(c.name)}</span>
            <span class="mt-0.5 block text-sm text-pretty text-ink-muted">{after(c)}</span></button>}</li>)}
      </ul>
    </section>)}
  </div>;
}

/**
 * Near the start of an empty tool: one quiet link. With one case it loads that case at once, named in the line under it;
 * with a library it opens the cases to pick from in the one pop-up (KIT1, UX-20.8: the list opened below the screen and
 * pushed the side panel down), in view on every screen, with nothing behind it moving.
 */
export function ExampleLink({ c, lib, onLoad, class: cls = 'mt-8', row, off }: {
  c?: ExampleCase; lib?: ExampleLibrary; onLoad: (id?: string) => void; class?: string;
  /** Greyed, as Reset is on an empty form: where a sample would set the reader's own figures aside (the CMA's, a page of its own). */
  off?: boolean;
  /** In the mode row beside the pill (UX-40): "Example", yellow while a sample is on (a tap picks another, with a library); Reset beside it takes the sample off (UX-60). */
  row?: boolean;
}) {
  const active = useExampleOn();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (active) setOpen(false); }, [active?.id]);
  const many = !!lib && lib.length > 1, one = c ?? lib?.[0];
  const line = many ? `${lib!.length} sample cases, each calculated in full: pick one to see its inputs and results` : one?.line;

  if (row) {
    return <>
      <button
        type="button"
        data-testid={active ? 'example-active' : 'example-load'}
        data-example-band={active ? '' : undefined}
        aria-label={active ? `Example: ${active.name}${many ? '. Press to pick another.' : ''}` : 'Example'}
        aria-expanded={many ? open : undefined}
        aria-controls={many ? (active ? 'example-others' : 'example-cases') : undefined}
        aria-describedby={active ? undefined : 'example-line'}
        disabled={off && !active}
        title={active ? `${active.name} (sample)` : undefined}
        class={`${ROW_PILL} ${active ? 'is-yellow' : ''}`}
        onClick={() => { if (many) setOpen(!open); else if (!active) onLoad(one?.id); }}
      >Example</button>
      {!active && <span id="example-line" class="sr-only">{off ? 'Example is off while the form has answers. Press Reset first.' : line}</span>}
      {many && open && (
        <Sheet title="Examples" testid="example-sheet" onClose={() => setOpen(false)}>
          <ExampleList id={active ? 'example-others' : 'example-cases'} lib={lib!} at={active?.id} onPick={(id) => { setOpen(false); onLoad(id); }} />
        </Sheet>
      )}
    </>;
  }

  return <div data-testid="example-link" class={cls}>
    <button type="button" data-testid="example-load" class="inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12"
      aria-expanded={many ? open : undefined} aria-controls={many ? 'example-cases' : undefined}
      onClick={() => (many ? setOpen(!open) : onLoad(one?.id))}>Example</button>
    <p class="text-sm text-pretty text-ink-muted">{line}</p>
    {many && open && <Sheet title="Examples" testid="example-sheet" onClose={() => setOpen(false)}>
      <ExampleList id="example-cases" lib={lib!} onPick={(id) => { setOpen(false); onLoad(id); }} /></Sheet>}
  </div>;
}

/** On top while the example is loaded, under the site's header as the page scrolls: what is shown, and the way back. */
/**
 * A band at the top of the page while it is in a state the reader must not lose sight of: the worked example
 * (`ExampleBand`), or a client's case (SUBS2, `clients/ForClient.tsx`). It carries `data-example-band` either way, so what
 * keeps a figure clear of it (`dscr/Case.tsx`) sees both. It stays where it is, at the top, and never rides the scroll (E-3 point 1,
 * Rahul 01-12-2026: "the worked example bar moves with the scrolling and its just bad choice, it should stay someplace").
 */
export function Band({ testid, label, tone = 'warn', children }: { testid: string; label: string; tone?: 'warn' | 'plain'; children: ComponentChildren }) {
  return <div data-testid={testid} data-example-band role="region" aria-label={label} 
    class={`mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-card border px-4 py-2 lg:w-fit lg:max-w-full lg:justify-start lg:gap-x-10 text-ink shadow-sm ${tone === 'warn' ? 'border-warn/40 bg-warn-tint' : 'border-line bg-surface'}`}>
    {children}
  </div>;
}

/** A button in a tool's first row, beside Simple and Expert (UX-60): Example, Reset, Client, one size and one look, the
 * mode switch's height. `.row-pill` in global.css: the same soft pill, yellow for the sample on screen. */
export const ROW_PILL = 'row-pill';
/** A band's one button: the soft pill every action wears (Rahul's repeat 4, KIT1), never an underlined link. */
export const BAND_BUTTON = 'inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12';

/** Under a filled figure while the example is loaded: where it comes from and how to type it. Nothing otherwise. */
export function ExampleHint({ id, class: cls = 'mt-0.5' }: { id: string; class?: string }) {
  const c = useExampleOn(), t = c?.hints[id];
  return t ? <span data-testid="example-hint" data-hint={id} class={`${cls} block text-sm font-normal text-ink-muted`}>{t}</span> : null;
}

/** The example's context around a page's tree. */
export function ExampleScope({ c, on, children }: { c: ExampleCase; on: boolean; children: ComponentChildren }) {
  return <ExampleOn.Provider value={on ? c : undefined}>{children}</ExampleOn.Provider>;
}

/** A paper made while the example is loaded: the mark on every page and sheet, faint across the PDF, and a line atop each part. */
export function markExample(d: Doc, about?: string): Doc {
  const said = exampleLine(about), line: Block = { kind: 'text', text: said };
  return {
    ...d, mark: d.mark ? `${EXAMPLE_MARK} · ${d.mark}` : EXAMPLE_MARK, watermark: EXAMPLE_WATERMARK,
    // Said once in the PDF and the Word copy, on the first part; every sheet of the Excel copy carries it (`again`).
    parts: d.parts.map((p, k) => {
      const first = p.blocks[0], i = first?.kind === 'cover' ? 1 : 0;
      // A cover that carries its own notes (the project report's) says the line among them, so it never stands alone on the next page.
      if (first?.kind === 'cover' && first.notes) return { ...p, blocks: [{ ...first, notes: [...first.notes, said] }, { ...line, again: true as const }, ...p.blocks.slice(1)] };
      return { ...p, blocks: [...p.blocks.slice(0, i), k ? { ...line, again: true as const } : line, ...p.blocks.slice(i)] };
    }),
  };
}

/** A file made while the example is loaded starts its name so. */
export const exampleFile = (name: string) => `Worked example - ${name}`;
