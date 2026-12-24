/**
 * The page's beacon (site/src/events.ts), the two things UX-84 fixed in it (Rahul, 24-12-2026).
 * UX-84.0: a tab open for more than a day states a day, since the Worker refuses a longer time and the whole batch with it.
 * UX-84.1 (ORDERS1): no page sends "checkout" or "paid"; the Worker counts them from the order (worker/test/orders.test.ts).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sinceOpen } from '../site/src/events';
import { DAY, SENT_STEPS, check } from '../worker/src/event-shape';

describe('the time since the page opened', () => {
  it('is whole milliseconds, never negative and never more than the day the Worker takes', () => {
    expect(sinceOpen(-5)).toBe(0);
    expect(sinceOpen(4200.4)).toBe(4200);
    expect(sinceOpen(DAY)).toBe(DAY);
    // A phone's tab left open for three weeks: 21 days is 1,814,400,000 ms, said as one day, 86,400,000 ms.
    expect(sinceOpen(21 * 86_400_000)).toBe(86_400_000);
    const sent = { v: 1, page: '/dscr/', from: '', w: 'phone', visit: '0a1b2c3d', ev: [{ e: 'tap', f: 'download', t: sinceOpen(21 * 86_400_000) }] };
    expect(check(sent).ok).toBe(true);
    expect(check({ ...sent, ev: [{ e: 'tap', f: 'download', t: 21 * 86_400_000 }] }).ok).toBe(false);
  });
});

describe('a paid document’s steps a page may send', () => {
  it('are the preview and the download alone, and the payment code sends no event at all', () => {
    expect([...SENT_STEPS]).toEqual(['preview', 'download']);
    const gate = readFileSync('site/src/Downloads.tsx', 'utf8');
    // The one sender takes only a step a page may send (the type refuses another), and is called for those two.
    expect(gate).toContain(`const step = (s: SentStep) => { if (tool && !example) track('paper', paperName(s, tool)); };`);
    expect([...gate.matchAll(/\bstep\('(\w+)'\)/g)].map((m) => m[1]).sort()).toEqual(['download', 'preview']);
    expect(readFileSync('site/src/pay.ts', 'utf8')).not.toMatch(/\btrack\(|from '\.\/events'/);
  });
});
