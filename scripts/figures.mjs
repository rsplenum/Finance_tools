/**
 * The worked cases' figures on the map (MAP1; Rahul, 26-11-2026: "Check what a change touches before making it, not by
 * failing checks"). `docs/twins.json`'s `figures` names each case's figures with the value the engine gives today
 * (`tests/map.test.ts` holds it to the engine, rule 12); this module says each value in every form a file may quote it
 * (`₹12.35 lakh`, `12.35lakh`, `12,34,567`, `1234567`, `75 instalments`, `6 years 3 months`, a ratio on the line of its
 * year), and reads a value by its id, so a script quotes the engine's figure instead of typing its own copy:
 *   import { say } from './figures.mjs';  say('case-s.carries', 'lakh')  →  the loan case S carries, in lakh
 * Plain Node, no engine: the engine is TypeScript and reaches a script only through the map's values.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MAP = 'docs/twins.json';

const maps = new Map();
const mapOf = (root = ROOT) => {
  if (!maps.has(root)) maps.set(root, JSON.parse(fs.readFileSync(path.join(root, MAP), 'utf8')));
  return maps.get(root);
};

/** Every figure on the map, each with its case's id and name. */
export function figuresOf(map = mapOf()) {
  return (map.figures?.cases ?? []).flatMap((c) => c.figures.map((f) => ({ ...f, case: c.id, caseName: c.name })));
}

/** A figure's row by its id; an unknown id throws, so a script never quotes a figure the map does not hold. */
export function figure(id, root = ROOT) {
  const f = figuresOf(mapOf(root)).find((x) => x.id === id);
  if (!f) throw new Error(`${MAP}: no figure "${id}"`);
  return f;
}

/** Indian grouping: 1234567 → '12,34,567'; with paise, 12345.67 → '12,345.67' (made-up figures, so this file quotes none). */
export function grouped(n, decimals = 0) {
  const [whole, frac] = Math.abs(n).toFixed(decimals).split('.');
  const last = whole.slice(-3), rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${n < 0 ? '-' : ''}${rest ? `${rest},${last}` : last}${frac ? `.${frac}` : ''}`;
}

/** Lakh to two places, as the pages say it: 1234567 → '12.35'. */
export const lakh = (n) => (n / 1e5).toFixed(2);
const crore = (n) => (n / 1e7).toFixed(2);
/** Months in years and months: 75 → '6 years 3 months'. */
export const yearsMonths = (n) => {
  const y = Math.floor(n / 12), m = n % 12;
  return [y ? `${y} year${y > 1 ? 's' : ''}` : '', m ? `${m} month${m > 1 ? 's' : ''}` : ''].filter(Boolean).join(' ');
};

/** A figure in one of its forms, for a script to quote: grouped, plain, lakh, paise, months, years, ratio, percent. */
export function say(id, form = 'grouped', root = ROOT) {
  const v = figure(id, root).value;
  const by = { grouped: () => grouped(v), plain: () => String(v), lakh: () => lakh(v), paise: () => grouped(v, 2), months: () => String(v),
    years: () => yearsMonths(v), ratio: () => v.toFixed(2), percent: () => `${v}%` };
  if (!by[form]) throw new Error(`no form "${form}" for ${id}`);
  return by[form]();
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NUM_BEFORE = '(?<![\\d.,])', NUM_AFTER = '(?!\\d|,\\d)';
/** A two-place figure also said without its trailing zero: '13.40' → '13.40' or '13.4'; '12.00' → '12'. */
const places = (t) => {
  const short = t.replace(/0+$/, '').replace(/\.$/, '');
  return short === t ? esc(t) : `(?:${esc(t)}|${esc(short)}(?![\\d]))`;
};

/**
 * Each form a value may take in a file, as regular expressions over one line. `as` says what the value is: rupees (a
 * whole amount), paise (with two places), months, ratio or percent. A ratio or percent is too short to stand alone, so
 * it counts only on a line that also matches the figure's `context` (its year, its case).
 */
export function formsOf(f, value = f.value) {
  const out = [];
  if (f.as === 'rupees') {
    out.push(`${NUM_BEFORE}${esc(grouped(value))}${NUM_AFTER}`);
    if (value >= 10000) out.push(`${NUM_BEFORE}${value}(?!\\d)`);
    if (value >= 1e5) out.push(`${NUM_BEFORE}${places(lakh(value))}\\s?(?:lakh|L\\b)`);
    if (value >= 1e7) out.push(`${NUM_BEFORE}${places(crore(value))}\\s?(?:crore|Cr\\b)`);
  } else if (f.as === 'paise') {
    out.push(`${NUM_BEFORE}${esc(grouped(value, 2))}(?!\\d)`, `${NUM_BEFORE}${esc(value.toFixed(2))}(?!\\d)`);
  } else if (f.as === 'months') {
    out.push(`${NUM_BEFORE}${value} (?:monthly |equal )?(?:instalments|EMIs|months)\\b`, `${NUM_BEFORE}${value} ×`, `door\\('${value}'\\)`);
    if (value % 12) out.push(`${NUM_BEFORE}${esc(yearsMonths(value)).replace(/(years?) /, '$1,? ')}\\b`);
  } else if (f.as === 'ratio') {
    out.push(`${NUM_BEFORE}${esc(value.toFixed(2))}(?![\\d%])`);
  } else if (f.as === 'percent') {
    out.push(`${NUM_BEFORE}${esc(String(value))}\\s?%`);
  }
  for (const x of f.forms ?? []) out.push(x.replace(/\{v\}/g, esc(String(value))));
  return out.map((s) => new RegExp(s));
}

/** The lines of a text that quote a value, each with its line number (from 1); a context, when set, must share the line. */
export function quotes(f, text, value = f.value) {
  const forms = formsOf(f, value), ctx = f.context ? new RegExp(f.context) : null, out = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (forms.some((r) => r.test(l)) && (!ctx || ctx.test(l))) out.push(i + 1);
  }
  return out;
}
