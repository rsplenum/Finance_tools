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

/** On every page of the PDF and the Word copy, and on every sheet of the Excel copy, while the example is loaded. */
export const EXAMPLE_MARK = 'Worked example: fictional';
/** Faint across every PDF page. */
export const EXAMPLE_WATERMARK = 'WORKED EXAMPLE';
/** The line each part of a marked paper opens with. */
export const EXAMPLE_LINE = `${EXAMPLE_MARK}. Every figure is from a made-up case, to show what the paper looks like: it is not a paper to hand to a lender.`;

/** A tool's worked example as the page names it: the case, a line under the link, and the hint under each filled figure. */
export interface ExampleCase {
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
  make: () => S; snap: () => V; restore: (v: V) => void; enter?: () => void;
  /** The tool's first screen (UX-8.4, Rahul 04-12-2026: cleared, "it should take you back to the first screen … not stay on
   * the last screen with empty boxes"): Clear goes there when the reader's own case is `blank`, and back to where they were
   * only when they have answers of their own to return to. */
  blank?: (own: S) => boolean; home?: () => void;
}) {
  const [ex, setEx] = useState<S | undefined>(undefined);
  const before = useRef<{ v: V }>();
  const focus = useRef<'band' | 'link'>();
  const on = ex !== undefined;
  const set: Set<S> = (x) => {
    if (!on) return setOwn(x);
    setEx((p) => (typeof x === 'function' ? (x as (p: S) => S)(p as S) : x));
  };
  const load = () => { before.current = { v: spec.snap() }; setEx(spec.make()); spec.enter?.(); focus.current = 'band'; };
  const clear = () => {
    const b = before.current;
    before.current = undefined;
    setEx(undefined);
    if (spec.home && spec.blank?.(own)) spec.home();
    else if (b) spec.restore(b.v);
    focus.current = 'link';
  };
  // After the page's own focus on a new screen (its heading, at commit), so the band or the link is where focus lands.
  useEffect(() => {
    const f = focus.current;
    if (!f) return;
    focus.current = undefined;
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(f === 'band' ? '[data-example-band] [tabindex="-1"]' : '[data-testid="example-load"]');
      el?.focus({ preventScroll: f === 'band' });
    });
  }, [on]);
  return { on, s: on ? (ex as S) : own, set, load, clear, before: before.current?.v };
}

/** Near the start of an empty tool: the one quiet link, and the case it loads in one line under it. */
export function ExampleLink({ c, onLoad, class: cls = 'mt-8' }: { c: ExampleCase; onLoad: () => void; class?: string }) {
  return <div data-testid="example-link" class={cls}>
    <button type="button" data-testid="example-load" class="inline-flex min-h-11 items-center text-base font-medium text-link underline underline-offset-4 hover:text-ink"
      onClick={onLoad}>Load a worked example</button>
    <p class="text-sm text-ink-muted">{c.line}</p>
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
    class={`mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-card border px-4 py-2 text-ink shadow-sm ${tone === 'warn' ? 'border-warn/40 bg-warn-tint' : 'border-line bg-surface'}`}>
    {children}
  </div>;
}

export function ExampleBand({ onClear }: { onClear: () => void }) {
  const c = useExampleOn();
  if (!c) return null;
  return <Band testid="example-band" label="Worked example">
    <p tabIndex={-1} class="text-base font-semibold outline-none focus-visible:underline">Worked example: {c.name} (fictional)</p>
    <button type="button" data-testid="example-clear" class={BAND_BUTTON} onClick={onClear}>Clear and start my own</button>
  </Band>;
}
/** A band's one button. */
export const BAND_BUTTON = 'inline-flex min-h-11 items-center rounded-full px-3 -mr-3 text-base font-medium text-link underline underline-offset-4 hover:bg-ink/6';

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
