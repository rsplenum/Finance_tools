import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';

// DUP1: JSON.parse keeps only the last of two equal keys, so a second "crompton-fans" in engine/data/sources.json
// silently took the place of the first and every citation moved with it. This reads each data file's own text and
// fails on a key that appears twice in one object, anywhere in it.
const filesOf = (dir: string): string[] => readdirSync(dir).flatMap((f: string): string[] => {
  const p = `${dir}/${f}`;
  return statSync(p).isDirectory() ? filesOf(p) : p.endsWith('.json') ? [p] : [];
});

/** Every key that appears twice in one object, with its path ("sources.crompton-fans"); [] when none. Strict JSON only. */
function duplicateKeys(text: string): string[] {
  let i = 0;
  const found: string[] = [];
  const space = () => { while (i < text.length && ' \t\n\r'.includes(text[i])) i++; };
  const fail = (what: string): never => { throw new Error(`${what} at character ${i}`); };
  const str = (): string => {
    if (text[i] !== '"') fail('a string expected');
    let s = ''; i++;
    while (text[i] !== '"') {
      if (i >= text.length) fail('an unclosed string');
      if (text[i] === '\\') { s += text.slice(i, i + 2); i += 2; } else s += text[i++];
    }
    i++;
    return s;
  };
  const value = (path: string): void => {
    space();
    if (text[i] === '{') {
      i++; space();
      const seen = new Set<string>();
      if (text[i] === '}') { i++; return; }
      for (;;) {
        space();
        const k = str();
        const at = path ? `${path}.${k}` : k;
        if (seen.has(k)) found.push(at);
        seen.add(k);
        space(); if (text[i++] !== ':') fail('a colon expected');
        value(at);
        space();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === '}') { i++; return; }
        fail('a comma or } expected');
      }
    }
    if (text[i] === '[') {
      i++; space();
      if (text[i] === ']') { i++; return; }
      for (let n = 0; ; n++) {
        value(`${path}[${n}]`);
        space();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === ']') { i++; return; }
        fail('a comma or ] expected');
      }
    }
    if (text[i] === '"') { str(); return; }
    const m = /^(-?\d[\d.eE+-]*|true|false|null)/.exec(text.slice(i, i + 40));
    if (!m) fail('a value expected');
    i += m![0].length;
  };
  value('');
  space();
  if (i < text.length) fail('text after the end');
  return found;
}

describe('no key twice in one object', () => {
  it('finds a key given twice, at any depth, and passes keys repeated in different objects', () => {
    expect(duplicateKeys('{"a":1,"b":{"x":1,"y":[{"k":1,"k":2}]},"a":3}')).toEqual(['b.y[0].k', 'a']);
    expect(duplicateKeys('{"a":{"k":1},"b":{"k":1},"c":["k","k"],"d":"\\"k\\""}')).toEqual([]);
  });

  const files = ['engine/data', 'site/src', 'docs', 'tests/prove', 'tests/fixtures'].flatMap(filesOf);
  it('every JSON file of the data, the site, the docs and the tests', () => {
    expect(files.filter((f) => f.startsWith('engine/data/')).length).toBeGreaterThan(50);
    expect(files.flatMap((f) => duplicateKeys(readFileSync(f, 'utf8')).map((k) => `${f}: ${k}`))).toEqual([]);
  });
});
