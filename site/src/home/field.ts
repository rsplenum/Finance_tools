/**
 * Homepage ambient canvas background: kept intentionally clean and quiet so editorial typography,
 * inline tactile artifacts, and live engine cards read with crisp contrast at any zoom level.
 */
export function field() {
  for (const c of document.querySelectorAll('canvas[data-field]')) c.remove();
}
