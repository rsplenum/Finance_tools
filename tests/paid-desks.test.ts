/**
 * The payment gate knows a tool by the `pre` its downloads carry (`TOOLS` in site/src/pay.ts; the DSCR's is empty, from
 * before the others). A wrong one opens the paper free and says nothing: the DSCR's move to the desk did that until the
 * payment walk caught it (DESK-DSCR). Each paid tool's download button is read here and must name its own price.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { priceFor, toolOf } from '../site/src/pay';
import { TOOL_OF } from '../site/src/record';

const SRC = 'site/src';
const pres = (dir: string) => readdirSync(`${SRC}/${dir}`).filter((f) => f.endsWith('.tsx'))
  .flatMap((f) => [...readFileSync(`${SRC}/${dir}/${f}`, 'utf8').matchAll(/<Downloads pre="([^"]*)"/g)].map((m) => m[1]));

describe('a paid tool’s downloads carry its own price', () => {
  it.each(['dscr', 'report', 'cma'])('%s', (tool) => {
    const found = pres(tool);
    expect(found.length).toBeGreaterThan(0);
    for (const pre of found) {
      expect(toolOf(pre)).toBe(tool);
      expect(TOOL_OF[pre]).toBe(tool);
      expect(priceFor(pre, tool === 'report' ? 'basic' : undefined)?.total ?? 0).toBeGreaterThan(0);
    }
  });
});

describe('a free tool’s downloads never ask for a payment', () => {
  it('eligibility', () => {
    const found = pres('eligibility');
    expect(found.length).toBeGreaterThan(0);
    for (const pre of found) {
      expect(TOOL_OF[pre]).toBe('eligibility');
      expect(toolOf(pre)).toBeUndefined();
      expect(priceFor(pre)).toBeUndefined();
    }
  });
});
