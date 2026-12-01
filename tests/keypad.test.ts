/**
 * The keypad a box opens (RC-1, docs/twins.json "keypad"): an amount is typed "25 L" or "1.2 Cr", which the decimal pad
 * cannot type, so every ₹ box opens the full keyboard; a rate or a count keeps its pad. And no box on the decimal pad
 * asks, in its hint or its placeholder, for what the pad lacks (a letter, a comma, a minus), read from the source.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { amountMask, dateMask, keypad } from '../site/src/fields';
import { parseAmount } from '../engine/parse';
import { parseDate, parseMonth } from '../engine/parse';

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

/** Types `keys` one at a time, as onInput sees them: each key added to the box's text, the mask run on it. */
const typed = (keys: string, form: 'date' | 'month') => [...keys].reduce((t, k) => (k === '⌫' ? dateMask(t.slice(0, -1), t, form) : dateMask(t + k, t, form)), '');

describe('a typed date on the number pad (EL-10)', () => {
  it('the dashes come as the digits do', () => {
    expect(typed('15', 'date')).toBe('15-');
    expect(typed('1508', 'date')).toBe('15-08-');
    expect(typed('15081985', 'date')).toBe('15-08-1985');
    expect(typed('150819851', 'date')).toBe('15-08-1985');
    expect(typed('042029', 'month')).toBe('04-2029');
    expect(parseDate(typed('15081985', 'date'))).toBe('1985-08-15');
    expect(parseMonth(typed('042029', 'month'))).toBe('2029-04');
  });
  it('a dash typed by hand is never doubled, and a lone digit before it is padded', () => {
    expect(typed('15-08-1985', 'date')).toBe('15-08-1985');
    expect(typed('1/8/1985', 'date')).toBe('01-08-1985');
    expect(typed('4-2029', 'month')).toBe('04-2029');
  });
  it('deleting goes back a key at a time, over the dash too', () => {
    expect(typed('15⌫', 'date')).toBe('15');
    expect(typed('15⌫⌫', 'date')).toBe('1');
    expect(typed('15083⌫', 'date')).toBe('15-08-');
    expect(typed('15083⌫⌫', 'date')).toBe('15-08');
    expect(typed('15083⌫⌫3', 'date')).toBe('15-08-3');
  });
  it('words and a date led by its year are left as typed', () => {
    expect(dateMask('Apr 2029', 'Apr 202', 'month')).toBe('Apr 2029');
    expect(dateMask('1985-08-15', '1985-08-1', 'date')).toBe('1985-08-15');
  });
});

describe('a rupee figure on the number pad (EL-10 point 3)', () => {
  const typed = (keys: string) => [...keys].reduce((t, k) => (k === '⌫' ? amountMask(t.slice(0, -1)) : amountMask(t + k)), '');
  it('the commas come the Indian way as the digits do, and the figure reads the same', () => {
    expect(typed('500')).toBe('500');
    expect(typed('5000')).toBe('5,000');
    expect(typed('2500000')).toBe('25,00,000');
    expect(typed('123456789')).toBe('12,34,56,789');
    expect(parseAmount(typed('2500000'))).toBe(2500000);
  });
  it('deleting regroups; a leading zero goes; anything else is left as typed', () => {
    expect(typed('2500000⌫')).toBe('2,50,000');
    expect(typed('05000')).toBe('5,000');
    expect(amountMask('25 L')).toBe('25 L');
    expect(amountMask('1250.5')).toBe('1250.5');
  });
});
