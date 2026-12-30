#!/usr/bin/env node
/**
 * `npm run hygiene`: the copy-hygiene check of docs/copy/indian-credit-language-reference.md, section 5 (Rahul, 30-12-2026).
 * It holds these to `scripts/copy-rules.mjs` (units, named loans, circular English) and to the bank-agnostic guard:
 *   - every string a reader sees in `site/src`, `engine` and `worker/src`, built or not;
 *   - every built page and script in `site/dist` (after `npm run build`; it says so when there is none);
 *   - the finished sentences of docs/copy/deck.txt, with their figures in;
 *   - the skills and plugins (the bank guard and the words themselves live there, so only the names are read).
 * The issued reports are read by tests/copy-hygiene-papers.test.ts, which builds each one; tests/copy-hygiene.test.ts holds every callout to its three parts.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BANK } from './bank-names.mjs';
import { committeeHits, copyHits, namedLoanCode } from './copy-rules.mjs';
import { SOURCE, isWords, scriptStrings, sourceStrings } from './slop.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** A bank's own scheme names, kept as hashes: this repo is public, and to spell them here would publish them. */
const SCHEMES = new Set(['5de938fe4f14ba83', 'e4742190c8293559', 'f960e74fca0956eb', 'debdca2844ed06b2']);
const seen = new Map();
const hashed = (g, set) => { let h = seen.get(g); if (h === undefined) seen.set(g, h = createHash('sha256').update(`copy-hygiene:${g}`).digest('hex').slice(0, 16)); return set.has(h); };
/** A bank, one bank's scheme or an internal committee named in a string. */
export function bankHits(s, schemes = SCHEMES) {
  const out = committeeHits(s), m = s.match(BANK);
  if (m) out.push(`"${m[0]}": no bank is named; say a bank`);
  const w = s.match(/[A-Za-z][\w&]*/g) ?? [];
  w.forEach((a, i) => { for (const g of [a, w[i + 1] && `${a} ${w[i + 1]}`]) if (g && hashed(g.toLowerCase(), schemes)) out.push(`"${g}": a bank's own scheme name; say what the loan is`); });
  return out;
}
export const hygieneHits = (s) => [...new Set([...copyHits(s), ...bankHits(s)])];

const cut = (s) => (s.length > 130 ? `${s.slice(0, 130)}…` : s);
const tidy = (s) => s.replace(/\s+/g, ' ').trimEnd();
/** The words burned into a finished film: they change when the film is made again, not here. */
export const FILMED = /^site\/src\/(?:films\/|home\/film\.json)/;
export const sourceHygiene = (files) => files.filter(({ file }) => !FILMED.test(file)).flatMap(({ file, text }) => [
  ...[...new Set(sourceStrings(file, text).map(tidy))].filter((s) => isWords(s) || /^ a (?:month|year)\b/.test(s)).flatMap((s) => hygieneHits(s).map((h) => `${file}: ${h}, in "${cut(s)}"`)),
  ...(/\.(?:tsx?|astro)$/.test(file) ? namedLoanCode(text).map((h) => `${file}: ${h}`) : [])]);
const ENT = { amp: '&', nbsp: ' ', quot: '"', '#39': "'", lt: '<', gt: '>', rsquo: '’' };
/** A page's words, cut where a block ends and joined through <b> and <span>, so "<b>₹5,000</b> a month" is read whole. */
export const pageLines = (html) => [...html.matchAll(/\s(?:aria-label|title|alt|placeholder|content)="([^"]*)"/gi)].map((m) => m[1])
  .concat(html.replace(/<(script|style|template)\b[^>]*>[^]*?<\/\1>|<!--[^]*?-->/gi, '\n').replace(/<\/?(?:b|i|em|strong|span|a|abbr|small|sup|sub|mark)\b[^>]*>/gi, '').replace(/<[^>]*>/g, '\n').split('\n'))
  .map((l) => tidy(l.replace(/&(\w+|#\d+);/g, (m, k) => ENT[k] ?? m)).trim()).filter(Boolean);
export const pageHygiene = (path, html) => [...new Set(pageLines(html))].flatMap((l) => hygieneHits(l).map((h) => `${path}: ${h}, in "${cut(l)}"`));

const walk = (dir, end) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true, recursive: true }).filter((e) => e.isFile() && e.name.endsWith(end)).map((e) => join(e.parentPath, e.name)) : []);
/** Everything a reader sees. `built: false` leaves out site/dist, which may be older than the source (the tests). */
export function hygiene(root = ROOT, { built = true } = {}) {
  const tracked = spawnSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\n').filter((f) => f && existsSync(join(root, f)));
  const read = (f) => readFileSync(join(root, f), 'utf8');
  const source = tracked.filter((f) => SOURCE.test(f)), skills = tracked.filter((f) => /^(?:\.claude\/(?:skills|agents)|plugins)\/.*\.(?:md|mjs)$|^docs\/copy\/.*\.md$/.test(f));
  const dist = join(root, 'site', 'dist'), pages = built ? walk(dist, '.html') : [], scripts = built ? walk(join(dist, '_astro'), '.js') : [];
  const deck = read('docs/copy/deck.txt').split('\n');
  const hits = [
    ...sourceHygiene(source.map((file) => ({ file, text: read(file) }))),
    ...deck.flatMap((l, i) => hygieneHits(l).map((h) => `docs/copy/deck.txt:${i + 1}: ${h}, in "${cut(l.trim())}"`)),
    ...pages.flatMap((f) => pageHygiene(f.slice(dist.length), readFileSync(f, 'utf8'))),
    ...scripts.flatMap((f) => [...new Set(scriptStrings(readFileSync(f, 'utf8')).map(tidy))].filter(isWords).flatMap((s) => bankHits(s).map((h) => `${f.slice(dist.length)}: ${h}, in "${cut(s)}"`))),
    ...skills.flatMap((f) => read(f).split('\n').flatMap((l, i) => bankHits(l).map((h) => `${f}:${i + 1}: ${h}`))),
  ];
  return { hits: [...new Set(hits)], read: `${source.length} source files, ${deck.length} deck lines, ${pages.length} built pages, ${scripts.length} built scripts, ${skills.length} skill files` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { hits, read } = hygiene();
  console.log(hits.length ? `${hits.join('\n')}\nhygiene: ${hits.length} fault(s) in ${read}. Rewrite the words (docs/copy/indian-credit-language-reference.md); never loosen a rule for one.` : `hygiene: no fault in ${read}`);
  if (/ 0 built pages/.test(read)) console.log('hygiene: no site/dist, so no built page was read; run `npm run build` first.');
  process.exit(hits.length ? 1 : 0);
}
