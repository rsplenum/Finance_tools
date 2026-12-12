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
export const EXAMPLE_MARK = 'Worked example: fictional';
/** Faint across every PDF page. */
export const EXAMPLE_WATERMARK = 'WORKED EXAMPLE';
/** The line each part of a marked paper opens with. */
export const EXAMPLE_LINE = `${EXAMPLE_MARK}. Every figure is from a made-up case, to show what the paper looks like: it is not a paper to hand to a lender.`;

/** A tool's worked example as the page names it: the case, a line under the link, and the hint under each filled figure. */
export interface ExampleCase {
  /** The case's id in its tool's library (UX-8.5): what `load(id)` and the picker's cards carry. */
  id?: string;
  /** The heading it sits under in the picker ("A running business", "Flats"): cases in groups (UX-8.5). */
  group?: string;
  /** "Meera Foods": the band reads "Worked example: Meera Foods (fictional)". */
  name: string;
  /** Under the link: "Meera Foods, a fictional food unit". */
  line: string;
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
  const clear = () => {
    const b = before.current;
    before.current = undefined;
    setEx(undefined);
    if (spec.home && spec.blank?.(own)) spec.home();
    else if (b) spec.restore(b.v);
    focus.current = 'link'; setTurn((n) => n + 1);
  };
  // After the page's own focus on a new screen (its heading, at commit), so the band or the link is where focus lands.
  useEffect(() => {
    const f = focus.current;
    if (!f) return;
    focus.current = undefined;
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(f === 'band' ? '[data-example-band][tabindex="-1"], [data-example-band] [tabindex="-1"]' : '[data-testid="example-load"]');
      el?.focus({ preventScroll: f === 'band' });
    });
  }, [turn]);
  return { on, id: ex?.id, s: on ? ex!.s : own, set, load, clear, before: before.current?.v };
}

/** A tool's library as the picker shows it: each case's id, and the group it sits under, in order (UX-8.5). */
export type ExampleLibrary = (ExampleCase & { id: string })[];

/** A tool's cases (each `{ case, make }`, in its examples.ts) as the picker shows them. */
export const libraryOf = (xs: { case: ExampleCase }[]): ExampleLibrary => xs.map((x, i) => ({ ...x.case, id: x.case.id ?? String(i) }));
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
    {groups.map(([g, cs]) => <section key={g} aria-label={g || 'Worked examples'}>
      {g && <h3 class="caps text-ink-muted">{g}</h3>}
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
export function ExampleLink({ c, lib, onLoad, onClear, class: cls = 'mt-8', row }: {
  c?: ExampleCase; lib?: ExampleLibrary; onLoad: (id?: string) => void; onClear?: () => void; class?: string;
  /** In the mode row beside the pill (UX-40): morphs in place between "Worked example" and the active pill: its name (a tap picks another, with a library) and Clear. */
  row?: boolean;
}) {
  const active = useExampleOn();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (active) setOpen(false); }, [active?.id]);
  const many = !!lib && lib.length > 1, one = c ?? lib?.[0];
  const line = many ? `${lib!.length} fictional cases, each worked out in full: pick one to see what goes in and what comes out` : one?.line;

  if (row) {
    return (
      <div
        data-testid={active ? 'example-band' : 'example-link'}
        data-example-band={active ? '' : undefined}
        tabIndex={active ? -1 : undefined}
        role={active ? 'region' : undefined}
        aria-label={active ? `Worked example: ${active.name} (fictional)` : undefined}
        class={`ex-pill outline-none ${active ? 'is-on' : ''}`}
      >
        <button
          type="button"
          data-testid={active ? 'example-active' : 'example-load'}
          title={active ? (many ? `${active.name} (fictional) — tap to switch example` : `${active.name} (fictional)`) : undefined}
          aria-label={active ? `Worked example: ${active.name} (fictional)` : 'Worked example'}
          aria-expanded={many ? open : undefined}
          aria-controls={many ? (active ? 'example-others' : 'example-cases') : undefined}
          aria-describedby={active ? undefined : 'example-line'}
          class={`ex-pill-label ${active ? 'is-yellow' : ''}`}
          onClick={() => {
            if (active) {
              if (many) setOpen(!open);
            } else {
              if (many) setOpen(!open);
              else onLoad(one?.id);
            }
          }}
        >
          Worked example
        </button>
        <span class="ex-pill-clear-slot" aria-hidden={!active}>
          <span class="ex-pill-clear-inner">
            <button
              type="button"
              data-testid="example-clear"
              tabIndex={active ? 0 : -1}
              class="ex-pill-clear"
              onClick={() => onClear?.()}
            >
              Clear
            </button>
          </span>
        </span>
        {!active && <p id="example-line" class="sr-only">{line}</p>}
        {many && open && (
          <Sheet title="Worked examples" testid="example-sheet" onClose={() => setOpen(false)}>
            <ExampleList
              id={active ? 'example-others' : 'example-cases'}
              lib={lib!}
              at={active?.id}
              onPick={(id) => { setOpen(false); onLoad(id); }}
            />
          </Sheet>
        )}
      </div>
    );
  }

  return <div data-testid="example-link" class={cls}>
    <button type="button" data-testid="example-load" class="inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12"
      aria-expanded={many ? open : undefined} aria-controls={many ? 'example-cases' : undefined}
      onClick={() => (many ? setOpen(!open) : onLoad(one?.id))}>Worked example</button>
    <p class="text-sm text-pretty text-ink-muted">{line}</p>
    {many && open && <Sheet title="Worked examples" testid="example-sheet" onClose={() => setOpen(false)}>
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

export function ExampleBand({ onClear, lib, onLoad }: { onClear: () => void; lib?: ExampleLibrary; onLoad?: (id: string) => void }) {
  const c = useExampleOn();
  const [open, setOpen] = useState(false);
  // A new case closes the list it was picked from.
  useEffect(() => setOpen(false), [c?.id]);
  if (!c) return null;
  const many = !!lib && lib.length > 1 && !!onLoad;
  return <div data-testid="example-top">
    <Band testid="example-band" label="Worked example">
      <p tabIndex={-1} class="text-base font-semibold outline-none focus-visible:underline">Worked example: {c.name} (fictional)</p>
      <span class="flex flex-wrap items-center gap-x-4">
        {many && <button type="button" data-testid="example-another" class={BAND_BUTTON} aria-expanded={open} aria-controls="example-others"
          onClick={() => setOpen(!open)}>Load another</button>}
        <button type="button" data-testid="example-clear" class={BAND_BUTTON} onClick={onClear}>Clear and start my own</button>
      </span>
    </Band>
    {many && open && <Sheet title="Worked examples" testid="example-sheet" onClose={() => setOpen(false)}>
      <ExampleList id="example-others" lib={lib!} at={c.id} onPick={(id) => { setOpen(false); onLoad!(id); }} /></Sheet>}
  </div>;
}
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
export function markExample(d: Doc): Doc {
  const line: Block = { kind: 'text', text: EXAMPLE_LINE };
  return {
    ...d, mark: d.mark ? `${EXAMPLE_MARK} · ${d.mark}` : EXAMPLE_MARK, watermark: EXAMPLE_WATERMARK,
    parts: d.parts.map((p) => {
      const i = p.blocks[0]?.kind === 'cover' ? 1 : 0;
      return { ...p, blocks: [...p.blocks.slice(0, i), line, ...p.blocks.slice(i)] };
    }),
  };
}

/** A file made while the example is loaded starts its name so. */
export const exampleFile = (name: string) => `Worked example - ${name}`;
