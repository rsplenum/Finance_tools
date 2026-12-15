/**
 * The worked examples' rooms, laid out ahead (Rahul, 15-12-2026: "It takes a while to load the building plan on the example
 * final page, it should be instantaneous"). engine/layout.ts takes up to five seconds on a large house, so each example's
 * layout is worked out once, kept in example-plans.json under a short hash of its home, and found here at once; any
 * other home is laid out as before, and kept for the visit so a return to it is instant too. tests/example-plans.test.ts
 * lays every example out again and fails if the kept one differs (EXAMPLE_PLANS_TAKE=1 writes it afresh).
 */
import type { Layout } from '../../../engine/layout';
import KEPT from './example-plans.json';

/** A 53-bit hash of a home's key (cyrb53): short enough to keep, wide enough never to meet another home. */
export function homeHash(key: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

const visit = new Map<string, Layout>();
/** The layout already known for a home's key: an example's, or one laid out earlier in this visit. */
export function knownLayout(key: string): Layout | undefined {
  return visit.get(key) ?? (KEPT as unknown as Record<string, Layout>)[homeHash(key)];
}
/** Keep a layout worked out in this visit. */
export function keepLayout(key: string, l: Layout) { visit.set(key, l); }
