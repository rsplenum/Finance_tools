/**
 * Shared Gaussian bending-line geometry for both vertical step bookmarks (StepBar)
 * and the horizontal top tools navigation row, keeping the 1440x1080 video indicator
 * motion consistent in one place.
 */

export interface TrackItem {
  center: number;
  half: number;
}

export interface TrackState {
  aPos: number;
  aAmp: number;
  hPos: number;
  hAmp: number;
}

export interface TrackConfig {
  length: number;
  baseline: number;
  amp: number;
  direction: 1 | -1;
  sigma: number;
  activeHalf: number;
  minStep?: number;
}

const gauss = (d: number, sigma: number) => Math.exp(-(d * d) / (2 * sigma * sigma));

export function trackPaths(st: TrackState, cfg: TrackConfig): { d: string; clipStart: number; clipSpan: number } {
  const step = cfg.minStep ?? 3;
  const pts: string[] = [];
  for (let t = 0; t <= cfg.length; t += step) {
    const a = cfg.amp * st.aAmp * gauss(t - st.aPos, cfg.sigma);
    const h = cfg.amp * st.hAmp * gauss(t - st.hPos, cfg.sigma);
    const mag = Math.max(a, h);
    const v = cfg.baseline + cfg.direction * mag;
    pts.push(cfg.direction === 1 ? `${v.toFixed(2)},${t}` : `${t},${v.toFixed(2)}`);
  }
  if (pts.length) {
    const last = cfg.length;
    const a = cfg.amp * st.aAmp * gauss(last - st.aPos, cfg.sigma);
    const h = cfg.amp * st.hAmp * gauss(last - st.hPos, cfg.sigma);
    const v = cfg.baseline + cfg.direction * Math.max(a, h);
    pts.push(cfg.direction === 1 ? `${v.toFixed(2)},${last}` : `${last},${v.toFixed(2)}`);
  }
  const clipSpan = Math.max(24, cfg.activeHalf * 2 + cfg.sigma * 0.9);
  return {
    d: pts.length ? `M${pts.join(' L')}` : '',
    clipStart: st.aPos - clipSpan / 2,
    clipSpan,
  };
}

export function leanFor(center: number, st: TrackState, sigma: number): number {
  const a = st.aAmp * gauss(center - st.aPos, sigma);
  const h = st.hAmp * gauss(center - st.hPos, sigma);
  return Math.max(a, h);
}

export function prefersReducedMotion(): boolean {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
  catch { return true; }
}
