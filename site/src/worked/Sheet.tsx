/**
 * One question at a time, in a sheet (Rahul's fifth review, 22-11-2026, point 4: the edit boxes "appear sometimes upside
 * some times downside sometimes hidden by keyboard … Why not do it like apple does it on iphone popups"). A modal dialog:
 * on a phone it rises from the bottom edge and rides on top of the keyboard (the visual viewport says how much of the
 * screen the keyboard takes); on a wider screen it sits in the middle. One open at a time, the page behind held still;
 * Escape, a tap outside, the close button or a pull down on the grip closes it.
 *
 * Rahul's seventh review (22-11-2026, b): on Android the sheet jumped above the screen and dropped back as the keyboard
 * rose, the browser's own slide adding to the sheet's lift. While a sheet is open the keyboard overlays the page
 * (`navigator.virtualKeyboard.overlaysContent`, where the browser has it), so nothing slides but the sheet, placed by
 * env(keyboard-inset-height) and eased once; where it has not (iPhone), the visual viewport still gives the lift (--kb),
 * eased the same way.
 */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Component, h, render, type ComponentChildren, type RefObject, type VNode } from 'preact';
import { BUTTON } from '../fields';

/** The VirtualKeyboard API (Chromium on Android); absent elsewhere. */
type Keyboard = { overlaysContent: boolean };

export function Sheet({ title, onClose, children, testid = 'sheet', fact }: { title: string; onClose: () => void; children: ComponentChildren; testid?: string; fact?: string }) {
  const d = useRef<HTMLDialogElement>(null), drag = useRef<{ y: number; dy: number }>();
  // Opened before the frame is drawn, and before the question inside takes the focus (its own layout effect runs after).
  useLayoutEffect(() => {
    const el = d.current;
    if (!el) return;
    if (!el.open) el.showModal?.();
    const root = document.documentElement, was = root.style.overflow;
    root.style.overflow = 'hidden';
    // The keyboard overlays the page while the sheet is open, so the browser does not slide the page under it as well.
    const vk = (navigator as Navigator & { virtualKeyboard?: Keyboard }).virtualKeyboard, overlaid = vk?.overlaysContent;
    if (vk) vk.overlaysContent = true;
    const vv = window.visualViewport;
    // The keyboard's height: what the visual viewport leaves of the layout viewport at the bottom.
    const fit = () => {
      if (!vv) return;
      const kb = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop));
      el.style.setProperty('--kb', `${kb}px`);
      el.style.setProperty('--room', `${Math.round(vv.height)}px`);
    };
    fit();
    vv?.addEventListener('resize', fit);
    vv?.addEventListener('scroll', fit);
    return () => {
      vv?.removeEventListener('resize', fit);
      vv?.removeEventListener('scroll', fit);
      root.style.overflow = was;
      if (vk) vk.overlaysContent = !!overlaid;
      if (el.open) el.close();
    };
  }, []);
  // A pull down on the grip: the sheet follows the finger and closes past a fifth of its height.
  const down = (e: PointerEvent) => { drag.current = { y: e.clientY, dy: 0 }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (!drag.current || !d.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    d.current.style.translate = `0 ${drag.current.dy}px`;
  };
  const up = () => {
    if (!drag.current || !d.current) return;
    const far = drag.current.dy > d.current.offsetHeight / 5;
    drag.current = undefined;
    d.current.style.translate = '';
    if (far) onClose();
  };
  return <dialog ref={d} data-testid={testid} data-fact={fact} aria-label={title} class="ask-sheet"
    onCancel={(e) => { e.preventDefault(); onClose(); }}
    onClick={(e) => { if (e.target === d.current) onClose(); }}>
    {/* The head stays at the top while the sheet scrolls under it, so × is always on screen (O19's walk, 30-11-2026). */}
    <div data-testid={`${testid}-head`} class="sheet-head pb-1">
      <div class="ask-sheet-grip" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><span /></div>
      <div class="flex items-start justify-between gap-3 px-5 sm:px-6">
        <h2 class="min-w-0 pt-1 text-sub font-semibold text-ink text-balance line-clamp-2 break-words" title={title}>{title}</h2>
        <button type="button" data-testid={`${testid}-close`} aria-label="Close" class="-mt-1 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-ink/6 text-ink-muted hover:bg-ink/10" onClick={onClose}>
          <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 4l8 8M12 4l-8 8" /></svg></button>
      </div>
    </div>
    <div class="px-5 pt-1 pb-5 sm:px-6 sm:pb-6">{children}</div>
  </dialog>;
}

/** Hands the tree's context on to what is drawn in the sheet (as preact/compat's portal does). */
function Carry(this: { getChildContext?: () => unknown }, p: { context: unknown; children?: ComponentChildren }) {
  this.getChildContext = () => p.context;
  return p.children as VNode;
}

/**
 * A section drawn into another element, its context carried. Not preact/compat's createPortal: importing compat turns every
 * input's onChange into onInput on the whole page (React's way), so a box's figure was taken, and marked wrong, at each key
 * instead of when left (KIT1: the DSCR's step order, dscr-21).
 */
class Into extends Component<{ to: HTMLElement; children: VNode }> {
  was?: HTMLElement;
  componentWillUnmount() { if (this.was) render(null, this.was); }
  // Drawn while rendering, as compat's portal is, so the boxes stand before any layout effect looks for one.
  render() {
    if (this.was && this.was !== this.props.to) render(null, this.was);
    this.was = this.props.to;
    render(h(Carry, { context: this.context }, this.props.children), this.props.to);
    return null;
  }
}

/**
 * A step opened from the answer (KIT1, Rahul's UX-20.7: "the edit should be presented in the popup or inline in the in-situ
 * place itself … once user is transported to some other place, no idea how to get back"). The step's own section is drawn
 * in the one sheet above, through a portal, so its boxes and their answers are the page's own and nothing is copied; the
 * answer stays where it was underneath. `place` wraps each step's section; `sheet` is the sheet, drawn once by the tool.
 */
export function useStepPop(names: Record<string, string>, done = 'Done') {
  const [at, setAt] = useState<{ id: string; box?: string }>(), [el, setEl] = useState<HTMLElement | null>(null);
  const close = () => { setAt(undefined); setEl(null); };
  const open = (id: string, box?: string) => setAt({ id, box });
  // The box asked for takes the focus once the step is in the sheet.
  useLayoutEffect(() => {
    if (!el || !at) return;
    const b = at.box ? el.querySelector<HTMLElement>(`#${CSS.escape(at.box)}`) : null;
    const t = b?.matches('input, select, textarea, button') ? b : (b ?? el).querySelector<HTMLElement>('input, select, textarea');
    t?.focus({ preventScroll: true });
    (b ?? t)?.scrollIntoView({ block: 'center' });
  }, [el, at]);
  const place = (id: string, section: VNode): VNode => (at?.id === id && el ? h(Into, { to: el, children: section }) as VNode : section);
  const sheet = at && <Sheet title={names[at.id] ?? ''} onClose={close} testid="step-pop">
    <div ref={setEl} data-pop={at.id} />
    <div class="mt-6"><button type="button" data-testid="step-pop-done" class="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-base font-semibold text-canvas hover:bg-ink/85" onClick={close}>{done}</button></div>
  </Sheet>;
  return { at: at?.id, open, close, place, sheet };
}

/**
 * The paper opened to read (TWIN-AG: the stack's preview and the project report's were one dialog written twice). A modal
 * with its title, the caller's own buttons, Larger and a close; the paper scrolls in its body ([data-paper-scroll], which the
 * caller scrolls to a part) and a tap on it brings it close where it was tapped, a second tap takes it back: the phone's way
 * to read a line. Without `paper`, the children sit in a plain body. Larger is let go when it closes. Test ids: `${tid}-sheet`,
 * `${tid}-size`, `${tid}-close`.
 */
export function Peek({ dialogRef, tid, title, paper, tools, close = 'Close', closeClass = BUTTON, onClose, children }: {
  dialogRef: RefObject<HTMLDialogElement>; tid: string; title: string;
  /** The paper to read; when absent, the children in a plain body and no Larger. */
  paper?: ComponentChildren;
  /** Buttons before Larger. */
  tools?: ComponentChildren;
  close?: string; closeClass?: string; onClose?: () => void; children?: ComponentChildren;
}) {
  const [large, setLarge] = useState(false);
  const zoom = (e: MouseEvent) => {
    const inner = e.currentTarget as HTMLElement, box = inner.parentElement!, sheet = inner.getBoundingClientRect(), at = box.getBoundingClientRect();
    const fx = (e.clientX - sheet.left) / sheet.width, fy = (e.clientY - sheet.top) / sheet.height, x = e.clientX - at.left, y = e.clientY - at.top;
    setLarge(!large);
    requestAnimationFrame(() => { const r = inner.getBoundingClientRect(); box.scrollTo({ left: Math.max(0, fx * r.width - x + 12), top: Math.max(0, fy * r.height - y + 12) }); });
  };
  return <dialog ref={dialogRef} data-testid={`${tid}-sheet`} aria-labelledby={`${tid}-h`} class="peek" onClose={() => { setLarge(false); onClose?.(); }}>
    <div class="peek-head">
      <h2 id={`${tid}-h`} class="mr-auto font-medium text-ink">{title}</h2>
      {tools}
      {paper && <button type="button" data-testid={`${tid}-size`} class={BUTTON} aria-pressed={large} onClick={() => setLarge(!large)}>Larger</button>}
      <button type="button" data-testid={`${tid}-close`} class={closeClass} onClick={() => dialogRef.current?.close()}>{close}</button>
    </div>
    {paper
      // The paper scrolls: a keyboard reaches it to scroll it (WCAG 2.1.1; WS2).
      ? <div data-paper-scroll class="peek-body" tabIndex={0} role="region" aria-labelledby={`${tid}-h`}><div class={`peek-paper${large ? ' peek-large' : ''}`} onClick={zoom}>{paper}</div></div>
      : <div class="peek-body">{children}</div>}
  </dialog>;
}
