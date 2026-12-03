/**
 * The answer bar's height on the page as `--builder-bar-h`, for what pins itself just above the bar (the report's sliders'
 * score, CHECK1; `global.css` pads the scroll by it). A ref on the bar itself, in the report and in `Steps`, so the bar is
 * measured whenever it is drawn: the report's Simple path draws it only after its one-question screens, and a measure
 * taken once when the first screen gave way found no bar, so the score pinned at the foot, under the bar (SIM0, Rahul's
 * point 4: "that benchmark palette is hidden behind another palette").
 */
let bar: HTMLElement | undefined, seen: ResizeObserver | undefined;

export function barHeight(el: HTMLElement | null): void {
  const html = typeof document === 'undefined' ? undefined : document.documentElement;
  if (!html) return;
  if (!el) {
    // A ref is called with null when its bar goes: clear only if no bar stands now (a new one may already have come).
    if (bar?.isConnected) return;
    seen?.disconnect(); seen = bar = undefined;
    html.style.removeProperty('--builder-bar-h');
    return;
  }
  if (el === bar) return;
  seen?.disconnect();
  bar = el;
  const set = () => { if (el.isConnected) html.style.setProperty('--builder-bar-h', `${el.offsetHeight}px`); };
  set();
  if (typeof ResizeObserver !== 'undefined') (seen = new ResizeObserver(set)).observe(el);
}
