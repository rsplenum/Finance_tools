/**
 * The keypad a box opens (RC-1, docs/twins.json "keypad"): an amount is typed "25 L" or "1.2 Cr", which the decimal pad
 * cannot type, so every ₹ box opens the full keyboard; a rate or a count keeps its pad. And no box on the decimal pad
 * asks, in its hint or its placeholder, for what the pad lacks (a letter, a comma, a minus), read from the source.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { keypad } from '../site/src/fields';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : /\.tsx$/.test(f) ? [join(d, f)] : []));

describe('the keypad', () => {
  it('an amount opens the full keyboard; any other figure its own pad', () => {
    expect(keypad('₹', 'decimal')).toBe('text');
    expect(keypad('%', 'decimal')).toBe('decimal');
    expect(keypad(undefined, 'numeric')).toBe('numeric');
  });

  it('a box set to the decimal pad by hand asks only what the pad types', () => {
    const wrong: string[] = [];
    for (const f of files('site/src')) {
      for (const line of readFileSync(f, 'utf8').split('\n')) {
        if (!/inputMode="decimal"/.test(line) || /unit="₹"/.test(line)) continue;
        const asked = [...line.matchAll(/(?:hint|placeholder)="([^"]*)"/g)].map((m) => m[1]);
        for (const a of asked) if (/\d,\d|\b(L|Cr|lakh|crore)\b|[−-]\d/.test(a)) wrong.push(`${f}: ${a}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
