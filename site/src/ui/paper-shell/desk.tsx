/**
 * The shell's root and what every tool on it shares (PAPER1): `PaperShell` is the desk a tool is drawn on, small
 * (`a`) or big (`b`); `Desk` is the class a tool's controller extends for its timers, its frame, the two questions a
 * layout asks (a phone? no motion?) and a repaint when the theme or the cover's lettering changes.
 */
import { Component, type ComponentChildren } from 'preact';
import { whenLettered } from './cover';
import './shell.css';

export const PHONE = '(max-width: 860px)';
export const isPhone = () => matchMedia(PHONE).matches;
export const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function PaperShell({ tier, class: cls, children }: { tier: 'a' | 'b'; class?: string; children: ComponentChildren }) {
  return <div class={`ps ps-${tier}${cls ? ` ${cls}` : ''}`} data-paper-shell={tier}>{children}</div>;
}

export abstract class Desk<P = object, S = object> extends Component<P, S> {
  protected timers: ReturnType<typeof setTimeout>[] = [];
  protected raf = 0;
  private watch: MutationObserver | null = null;
  private resized = () => this.relay();
  /** After `ms`: run `v`, or set it as state. */
  at(ms: number, v: (() => void) | Partial<S>) { this.timers.push(setTimeout(() => (typeof v === 'function' ? v() : this.setState(v as S)), ms)); }
  clear() { this.timers.forEach(clearTimeout); this.timers = []; cancelAnimationFrame(this.raf); }
  phone() { return isPhone(); }
  still() { return isStill(); }
  /** Draw what is drawn by hand again (the covers, a chart): the theme changed, the font came, the window resized. */
  protected relay() {}
  /** Call from componentDidMount. */
  protected watchDesk() {
    this.watch = new MutationObserver(() => this.relay());
    this.watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', this.resized);
    whenLettered(() => this.relay());
  }
  componentWillUnmount() { this.clear(); this.watch?.disconnect(); removeEventListener('resize', this.resized); }
}
