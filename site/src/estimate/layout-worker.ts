/**
 * Lays out the rooms off the page's thread (NEW4, point 5): a five-bedroom flat with every extra takes over a second in
 * engine/layout.ts, and the page must answer while it works. The plan (Drawn.tsx) asks with the home and its key and
 * keeps only the answer to its latest question.
 */
import { layoutOf, type Home } from '../../../engine/layout';

const scope = globalThis as unknown as { onmessage: ((e: MessageEvent<{ key: string; home: Home }>) => void) | null; postMessage: (m: unknown) => void };
scope.onmessage = (e) => scope.postMessage({ key: e.data.key, l: layoutOf(e.data.home) });
