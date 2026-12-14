// Builds a design review's mockup.html (published as an artifact; not committed): its mockup.src.html with the site's
// two fonts (base64) and its data.json inlined. The node port of the two build.py that sat in docs/design-reviews/
// 2026-10-27-loop1 and 2026-10-29-or11b (TS1, D-TECH-120), one script for both, its output byte for byte theirs:
// the text read as Python's read_text did (strict UTF-8, \r\n and \r to \n), the placeholders replaced in the same
// order, and data.json re-written as json.dumps(json.loads(...), separators=(',', ':')) writes it (pyJson below).
//   node scripts/mockup-build.mjs docs/design-reviews/2026-10-27-loop1
// Run `npx jiti <dir>/data.ts` first: it writes data.json from the engine.
//   --self-test  pyJson against json.dumps's rules, run by `npm run verify`.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONTS = path.join(ROOT, 'site/public/fonts');
/** Figtree left the site in TYPE1; the old mockups keep it from the copy beside the type comparison. */
const OLD_FONTS = path.join(ROOT, 'docs/design-reference/typography/fonts');

/** Python's Path.read_text(): strict UTF-8 (a bad byte throws, a BOM stays), universal newlines. */
const readText = (file) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(readFileSync(file)).replace(/\r\n?/g, '\n');

/** Python's repr of a float: the shortest digits that read back (as JS's), in exponent form when the decimal point
 *  sits at or below -4 or above 16 (repr(1e-05) is '1e-05', repr(1e16) '1e+16'), else with '.0' when whole. */
export function pyFloat(x) {
  if (Number.isNaN(x)) return 'NaN';
  if (!Number.isFinite(x)) return x > 0 ? 'Infinity' : '-Infinity';
  if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0';
  const [mant, exp] = Math.abs(x).toExponential().split('e');
  const digits = mant.replace('.', '');
  const point = Number(exp) + 1;
  const sign = x < 0 ? '-' : '';
  if (point <= -4 || point > 16) {
    const e = point - 1;
    return `${sign}${digits[0]}${digits.length > 1 ? `.${digits.slice(1)}` : ''}e${e < 0 ? '-' : '+'}${String(Math.abs(e)).padStart(2, '0')}`;
  }
  if (point <= 0) return `${sign}0.${'0'.repeat(-point)}${digits}`;
  if (point < digits.length) return `${sign}${digits.slice(0, point)}.${digits.slice(point)}`;
  return `${sign}${digits}${'0'.repeat(point - digits.length)}.0`;
}

const SHORT = { '"': '\\"', '\\': '\\\\', '\n': '\\n', '\r': '\\r', '\t': '\\t', '\b': '\\b', '\f': '\\f' };
/** json.dumps's string with ensure_ascii: every code unit outside space..~ as \uxxxx (a character beyond the BMP as
 *  its surrogate pair), the seven short escapes, nothing else escaped ('/' stays). */
export const pyStr = (s) => `"${s.replace(/[^ -~]|["\\]/g, (c) => SHORT[c] ?? `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)}"`;

const TOKEN = /\s*(?:("(?:[^"\\\u0000-\u001f]|\\.)*")|(-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)|(true|false|null|NaN|-?Infinity)|([{}[\],:]))/y;
/** json.dumps(json.loads(text), separators=(',', ':')): the same tree in the same order, re-written token by token,
 *  an integer as Python's int (so -0 is 0), a number with a point or an exponent as Python's float. A key twice in
 *  one object throws: Python keeps the last value at the first key's place, and no writer here makes one. */
export function pyJson(text) {
  JSON.parse(text); // the same grammar json.loads keeps (it also reads NaN and Infinity, which JSON.stringify never writes)
  const keys = [];
  let out = '', at = 0, expectKey = false;
  for (;;) {
    TOKEN.lastIndex = at;
    const m = TOKEN.exec(text);
    if (!m) break;
    at = TOKEN.lastIndex;
    const [, str, num, lit, punct] = m;
    if (str !== undefined) {
      const value = JSON.parse(str);
      if (expectKey) {
        if (keys.at(-1).has(value)) throw new Error(`key ${str} twice in one object`);
        keys.at(-1).add(value);
        expectKey = false;
      }
      out += pyStr(value);
    } else if (num !== undefined) out += /[.eE]/.test(num) ? pyFloat(Number(num)) : BigInt(num).toString();
    else if (lit !== undefined) out += lit;
    else {
      if (punct === '{') { keys.push(new Set()); expectKey = true; }
      else if (punct === '}') { keys.pop(); expectKey = false; }
      else if (punct === ',') expectKey = keys.length > 0 && isObject(text, at);
      out += punct;
    }
  }
  if (text.slice(at).trim()) throw new Error(`not read: ${text.slice(at, at + 20)}`);
  return out;
}

/** After a ',' at `at`: is the next token a key (a string followed by ':')? */
function isObject(text, at) {
  TOKEN.lastIndex = at;
  const m = TOKEN.exec(text);
  if (!m?.[1]) return false;
  TOKEN.lastIndex = m.index + m[0].length;
  return TOKEN.exec(text)?.[4] === ':';
}

/** The page: placeholders replaced in build.py's order, each everywhere it stands, the text taken as it is. */
export function build(dir) {
  const b64 = (name, dir = FONTS) => readFileSync(path.join(dir, name)).toString('base64');
  let html = readText(path.join(dir, 'mockup.src.html'));
  html = html.split('__FIGTREE__').join(b64('figtree-latin.woff2', OLD_FONTS)).split('__ANEK__').join(b64('anek-latin.woff2'));
  html = html.split('__DATA__').join(pyJson(readText(path.join(dir, 'data.json'))));
  return html;
}

function selfTest() {
  // Each right-hand side is what json.dumps(json.loads(left), separators=(',', ':')) writes, by its documented rules.
  const cases = [
    ['{ "a" : [ 1 , 2 ] ,"b":{}}', '{"a":[1,2],"b":{}}'],
    ['[1e-7,0.00001,0.0001,0.1,12.5,1e21,1e16,1e15,5E3,1.5e+300,-2.5e-8]', '[1e-07,1e-05,0.0001,0.1,12.5,1e+21,1e+16,1000000000000000.0,5000.0,1.5e+300,-2.5e-08]'],
    ['[-0,-0.0,0.0,0,100000000000000000000,-7]', '[0,-0.0,0.0,0,100000000000000000000,-7]'],
    ['["é€😀\u007f~ ","\\n\\t\\r\\b\\f\\"\\\\\\/","\\u0001\\u001f","\\ud800"]', '["\\u00e9\\u20ac\\ud83d\\ude00\\u007f~ ","\\n\\t\\r\\b\\f\\"\\\\/","\\u0001\\u001f","\\ud800"]'],
    ['{"1":true,"b":false,"c":null,"d":[{"x":"y"},"x"]}', '{"1":true,"b":false,"c":null,"d":[{"x":"y"},"x"]}'],
    ['[0.30000000000000004,123456.789,1.7976931348623157e308,5e-324]', '[0.30000000000000004,123456.789,1.7976931348623157e+308,5e-324]'],
  ];
  const bad = cases.filter(([a, want]) => pyJson(a) !== want);
  for (const [a, want] of bad) console.log(`FAIL ${a}\n  got  ${pyJson(a)}\n  want ${want}`);
  let twice = false;
  try { pyJson('{"a":1,"b":{"a":2},"a":3}'); } catch { twice = true; }
  if (!twice) console.log('FAIL a key twice in one object should throw');
  let nested = true;
  try { pyJson('{"a":[1,"a"],"b":{"a":{"a":1}},"c":["a","b"]}'); } catch { nested = false; }
  if (!nested) console.log('FAIL a key met again in another object, or a string in a list, is not a key twice');
  const n = cases.length + 2, ok = n - bad.length - (twice ? 0 : 1) - (nested ? 0 : 1);
  console.log(`mockup build: ${ok} of ${n} cases`);
  process.exit(ok === n ? 0 : 1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (process.argv.includes('--self-test')) selfTest();
  else {
    const dir = process.argv[2];
    if (!dir) throw new Error('Usage: node scripts/mockup-build.mjs <design review folder>');
    const html = build(path.resolve(dir));
    writeFileSync(path.join(path.resolve(dir), 'mockup.html'), html);
    console.log(Math.floor([...html].length / 1024), 'KB');
  }
}
