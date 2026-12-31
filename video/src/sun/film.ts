import { Engine } from './engine';
import { addPage, load } from './kit';
import { files, gate, hard, name, open, questions, seven, type Shot, wall, well, zero } from './sets';

export const FPS = 30, FRAMES = 1948, PAGES = ['pdf-glance', 'pdf-dscr', 'pdf-projections', 'doc-cma', 'pdf-cashflow', 'pdf-schedule', 'word-glance'];
/** The cut: each set and the second it takes over. Sets are built when first asked for. */
export async function start(canvas: HTMLCanvasElement, w: number, h: number, url: (n: string) => string, shadow = 2048) {
  await load(url, PAGES); let N: ReturnType<typeof name>; const named = () => (N ??= name());
  const cut: [number, () => Shot][] = [[0, () => named().open], [2.567, gate], [5.5, seven], [16.0, questions], [20.633, hard], [26.9, wall], [47.7, well], [50.2, zero], [51.967, () => files(addPage)], [56.633, open], [60.5, () => named().close]], made = new Map<number, Shot>();
  const eng = new Engine(canvas, w, h, shadow);
  return (t: number, passes: number) => { const i = cut.findLastIndex(([a]) => t >= a - 1e-4), shot = made.get(i) ?? cut[i][1](); made.set(i, shot); eng.frame(t, passes, FPS, shot); };
}
