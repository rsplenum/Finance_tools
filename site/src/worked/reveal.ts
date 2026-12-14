import { still } from '../still';

/**
 * WS1 (UX-53.1, Rahul's workspace spec, 14-12-2026): a fold opened in the middle column lands where it can be read. Before,
 * "Fine-tune it yourself" opened below the fold, its sliders under the bottom bar, and nothing moved. Now, once a closed
 * fold's summary is tapped and what it holds is drawn, if the summary sits above the header's room or what it opened runs
 * under the bottom bar, the page brings the summary to the top of the room below the header (the page's scroll padding).
 * It looks twice, two frames on and again once a fold that draws its content on opening (Fine-tune's sliders) has drawn it,
 * and moves at most once. The focus stays on the summary; nothing moves when the fold already reads in place, when it closes,
 * or when the tap was not a summary's.
 */
export function landOpened(e: Event) {
  const summary = (e.target as Element | null)?.closest?.('summary');
  const fold = summary?.parentElement;
  if (!summary || !(fold instanceof HTMLDetailsElement) || fold.open || !summary.closest('[data-desk-main]')) return;
  let moved = false;
  const look = () => {
    if (moved || !fold.open) return;
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const bar = document.querySelector('.builder-bar')?.getBoundingClientRect();
    const floor = innerHeight - (bar && bar.top < innerHeight ? innerHeight - bar.top : 0) - 16;
    const top = summary.getBoundingClientRect().top, end = Math.min(fold.getBoundingClientRect().bottom, top + innerHeight * 0.5);
    if (top >= pad - 1 && end <= floor) return;
    moved = true;
    summary.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' });
  };
  requestAnimationFrame(() => requestAnimationFrame(look));
  setTimeout(look, 220);
}
