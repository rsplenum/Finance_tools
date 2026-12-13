/**
 * The slop check (SLOP1, D-TECH-144; Rahul, 13-12-2026: "record it and enforce checks for it so that we dont accidently
 * build ai slop again in future"). It reads every built page's main text (site/dist, after `npm run build`) and fails on
 * the marks of text written by rote rather than for the reader, each a finding of ledger UX-50:
 *  1. the stock phrases of machine copy (seamless, unlock, empower, delve, hassle-free…), anywhere, title and description too;
 *  2. a page that compares us with, or runs down, the people who make these papers for a living: accountants and
 *     consultants are our users (D-BIZ-56); on Prices, any mention of a chartered accountant at all;
 *  3. formula headings: more than two on a page opening What, Why, How, Who, Where or When, or one built "X, never Y";
 *  4. a sentence of six words or more said twice on one page;
 *  5. a list of four or more rows that all end in the same three words or more;
 *  6. a paragraph over 120 words;
 *  7. "Rs." in a page's text, where the tools say ₹;
 *  8. the legal template's marks ("Last changed", "· Policies") on a page that is not a legal one;
 *  9. a stock phrase in the words the tools draw in the browser (the built scripts' strings of two words or more), which
 *     the pages' HTML does not hold: the tools' steps, answers and the PDF, Word and Excel copies made from them (UXR2).
 * `slopViolations` and `bundleViolations` are pure, for tests/slop.test.ts; run on its own (`npm run slop`) it reads site/dist. The skill
 * `no-slop` says what each rule guards and how to fix a finding: rewrite the words, never loosen the rule to pass.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The legal pages: the only ones that carry "Last changed" and "· Policies" (UX-50.1). */
export const LEGAL = ['/privacy/', '/terms/', '/not-advice/', '/refunds/', '/delivery/'];

/** Stock phrases of machine-written copy. Each says nothing a plain word would not (UX-50.4, docs/DESIGN.md "No AI slop"). */
export const STOCK = [
  'seamless', 'seamlessly', 'unlock', 'unlocks', 'empower', 'empowers', 'empowering', 'elevate', 'elevates', 'delve', 'leverage', 'leverages',
  'robust', 'cutting-edge', 'game-changer', 'game-changing', 'in today’s', "in today's", 'look no further', 'whether you’re', "whether you're",
  'at your fingertips', 'hassle-free', 'effortless', 'effortlessly', 'streamline', 'streamlines', 'supercharge', 'revolutionise', 'revolutionize',
  'revolutionary', 'harness', 'tailored', 'peace of mind', 'world-class', 'best-in-class', 'one-stop', 'state-of-the-art', 'next-level',
  'take it to the next level', 'we’ve got you covered', "we've got you covered", 'say goodbye to', 'unleash', 'embark', 'journey', 'navigate the',
  'in the realm of', 'a testament to', 'it’s worth noting', "it's worth noting", 'rest assured', 'designed with you in mind', 'like never before',
  'simply put', 'transform your', 'trusted by', 'join thousands',
  // The whole-site review's words (UXR2, ledger UX-51 C; Rahul, 13-12-2026: "Replace AI-SLOP words and phrases like
  // paper"): a loan document is a report, a statement, a schedule or a PDF; a made-up case is a sample.
  'paper', 'papers', 'fictional', 'covers every angle', 'zero guesswork', 'ready in minutes', 'worked out in the open',
  'lives at this address', 'not given yet', 'it sets the tax', 'to weigh it', 'a lender weighs', 'weighs every', 'weighing ways',
  'the most they can', 'start my own', 'may fall by', 'may fall to', 'may rise to', 'worth weighing',
];
const STOCK_RE = new RegExp(`(?<![\\p{L}-])(${STOCK.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}-])`, 'giu');
/** Paper the stuff a box is made of (a box maker's report: kraft paper, the paper dealer), plain words and never a document. */
const PAPER_STUFF = /\b(?:kraft|waste|buying|for|printing and)\s+paper\b|\bpaper\s+(?:dealers?|stores?|prices?|costs?|mills?|reels?|board)\b/i;
/** The first stock phrase in a text, or none. */
export const stockHit = (s) => {
  for (const m of s.matchAll(STOCK_RE)) {
    if (/^papers?$/i.test(m[1]) && PAPER_STUFF.test(s.slice(Math.max(0, m.index - 16), m.index + m[1].length + 9))) continue;
    return m[1];
  }
  return undefined;
};

/** A comparison with, or a dig at, accountants and consultants: our users (D-BIZ-56, UX-50.8). */
const DIG = /\bpay(?:ing)? someone\b|\bwait(?:ing)? (?:for )?days\b|\binstead of (?:a |an |your )?(?:CA|chartered accountant|accountant|consultant)s?\b|\bno need (?:for|of) (?:a |an )?(?:CA|chartered accountant|accountant|consultant)\b|\bwithout (?:a |an )?(?:CA|chartered accountant|accountant|consultant)\b|\bcheaper than\b|\bfraction of the (?:cost|price|fee)\b|\b(?:CA|accountant|consultant)['’]?s? fees?\b|\bsave (?:on|the) (?:CA|accountant|consultant)/i;
const CA = /\bCA\b|chartered accountant/i;

const FORMULA_START = /^(?:What|Why|How|Who|Where|When)\b/;
const CONTRAST = /,\s*never\b|,\s*not (?:what|a|an|the|just|only)\b/i;
/** Papers shown as pages (a lender document is held by the lender-documents checks, and repeats its contents by design). */
const PAPER = /^\/(?:project-report\/specimen|samples)\//;
/**
 * Findings known when the check began, each to be fixed in a row of its own (docs/TODO.md SLOP2), never added to: a new
 * finding fails, and so does one listed here once it is gone, so the list only shrinks. Keyed "path rule".
 */
export const KNOWN = new Set([
  '/projections/ list', // ten assumption rows each end "until you change it" (fields.tsx SHARED.ownRule): say it once above them
  '/projections/ wall', // a loan's repayment assumption, 131 words (engine/data/projections.json "shown"): split it
]);

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const text = (html) => decode(html.replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const all = (html, tag) => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'gi'))].map((m) => m[1]);
const wordsOf = (s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
const cut = (s, n = 70) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** The page's own part: <main>, with what is drawn or hidden from readers left out. */
export const mainOf = (html) => (html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? '').replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, ' ');

/** @param {{ path: string, html: string }[]} pages @returns {string[]} */
export function slopViolations(pages) {
  const v = [];
  const found = new Set();
  const flag = (path, rule, msg) => { const k = `${path} ${rule}`; found.add(k); if (!KNOWN.has(k)) v.push(msg); };
  for (const { path, html } of pages) {
    const main = mainOf(html), body = text(main);
    // A team page kept off the site (noindex: the engine's case runner) is not read by anyone we serve.
    if (!body || /<meta name="robots" content="noindex/i.test(html)) continue;
    const prose = !PAPER.test(path) && !/<(?:input|select|textarea)\b/i.test(main);
    const head = text((html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '') + ' ' + (html.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? ''));
    // 1. Stock phrases.
    for (const [where, s] of [['text', body], ['title or description', head]]) {
      const m = stockHit(s);
      if (m) v.push(`${path}: "${m}" in its ${where}: a stock phrase of machine copy; say the plain thing (UX-50.4, skill no-slop)`);
    }
    // 2. Accountants and consultants are users, never the competition.
    const dig = body.match(DIG);
    if (dig) v.push(`${path}: "${dig[0]}": never compare with or run down accountants and consultants, they are our users (D-BIZ-56, UX-50.8)`);
    if (path === '/pricing/' && CA.test(body)) v.push(`${path}: names a chartered accountant: Prices never compares with what a CA charges (D-BIZ-56, UX-50.8)`);
    // 3. Formula headings.
    const heads = ['h1', 'h2', 'h3'].flatMap((t) => all(main, t)).map(text).filter(Boolean);
    // A question is a step of the conversation (D-UX-429); a statement opening What/How… is the formula.
    const formula = heads.filter((h) => FORMULA_START.test(h) && !/\?/.test(h));
    if (formula.length > 2) v.push(`${path}: ${formula.length} headings open What/Why/How/Who/Where/When (${formula.map((h) => `"${cut(h, 40)}"`).join(', ')}): two at most; name the thing instead (UX-50.2)`);
    for (const h of heads) if (CONTRAST.test(h)) v.push(`${path}: heading "${cut(h)}" is built "X, never Y": say what it is (UX-50.2)`);
    // 4. A sentence said twice.
    const seen = new Map();
    // Only on pages of prose: a form's hints repeat field by field, and a paper repeats its contents by design.
    if (prose) for (const s of body.split(/(?<=[.!?])\s+/)) {
      const k = s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim();
      if (wordsOf(k).length < 6) continue;
      if (seen.has(k) && seen.get(k) === 1) v.push(`${path}: says "${cut(s)}" twice: say it once (UX-50.4)`);
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    // 5. A list whose rows all end alike.
    for (const list of [...all(main, 'ul'), ...all(main, 'ol')]) {
      const rows = all(list, 'li').map(text).map((r) => wordsOf(r.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ')));
      if (rows.length < 4) continue;
      const tail = rows[0].slice(-3).join(' ');
      if (rows[0].length >= 3 && rows.every((r) => r.length >= 3 && r.slice(-3).join(' ') === tail)) flag(path, 'list', `${path}: a list of ${rows.length} rows all ending "${tail}": say it once, above the list (UX-50.4)`);
    }
    // 6. A wall of text.
    for (const p of all(main, 'p').map(text)) {
      const n = wordsOf(p).length;
      if (n > 120) flag(path, 'wall', `${path}: a paragraph of ${n} words ("${cut(p, 50)}"): 120 at most; split it, or make it a list (UX-50.11)`);
    }
    // 7. The rupee sign.
    if (/\bRs\.\s?\d/.test(body)) v.push(`${path}: "Rs." in its text: write ₹, as the tools do (UX-50.7)`);
    // 8. The legal template's marks on a page that is not legal.
    if (!LEGAL.includes(path)) {
      if (/\bLast changed\b/.test(body)) v.push(`${path}: "Last changed" on a page that is not a legal one (UX-50.1)`);
      if (/· Policies\b/.test(body)) v.push(`${path}: "· Policies" on a page that is not a legal one (UX-50.1)`);
    }
  }
  for (const k of KNOWN) if (!found.has(k) && pages.some((p) => k.startsWith(`${p.path} `))) v.push(`${k.split(' ')[0]}: the known finding "${k}" is fixed: take it off KNOWN in scripts/slop.mjs`);
  return v;
}

/** A string of the built scripts that is a list of style classes, not words ("paper bg-white p-4"): half its parts or more look like a class. */
const classList = (parts) => parts.filter((p) => /[:[\]]|^-?[a-z0-9]+-[a-z0-9-/.[\]]*$|^[a-z]+$/.test(p) && !/^(?:a|the|of|to|in|on|and|or|is|it)$/.test(p)).length * 2 >= parts.length && parts.some((p) => /[-:[]/.test(p));
/**
 * 9. The words the tools draw in the browser: every string literal of two words or more in the built scripts, read for a
 * stock phrase. The lookarounds of STOCK_RE leave "client-papers-none" and paperNo alone; a list of style classes is skipped.
 * @param {{ file: string, js: string }[]} chunks @returns {string[]}
 */
export function bundleViolations(chunks) {
  const v = [];
  const seen = new Set();
  for (const { file, js } of chunks) {
    for (const m of js.matchAll(/"((?:[^"\\\n]|\\.){3,})"|'((?:[^'\\\n]|\\.){3,})'|`((?:[^`\\]|\\.){3,})`/g)) {
      const s = (m[1] ?? m[2] ?? m[3]).replace(/\\u2019/g, '’').replace(/\\(.)/g, '$1').replace(/\$\{[^}]*\}/g, ' x ');
      // A piece of code caught between two quotes is not words.
      if (/[;{}]|&&|\|\||==|=>/.test(s)) continue;
      const parts = s.trim().split(/\s+/);
      if (parts.length < 2 || classList(parts)) continue;
      const hit = stockHit(s);
      if (!hit) continue;
      const k = `${file} ${hit.toLowerCase()} ${cut(s, 60)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      v.push(`${file}: "${hit}" in "${cut(s)}": a stock phrase in a tool's words; say the plain thing (UX-51 C, skill no-slop)`);
    }
  }
  return v;
}

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = join(fileURLToPath(new URL('..', import.meta.url)), 'site', 'dist');
  const files = await htmlFiles(dist).catch(() => { console.error('slop: no site/dist; run `npm run build` first.'); process.exit(1); });
  const pages = await Promise.all(files.map(async (f) => ({ path: '/' + f.slice(dist.length + 1).split(sep).join('/').replace(/index\.html$/, ''), html: await readFile(f, 'utf8') })));
  const astro = join(dist, '_astro');
  const scripts = (await readdir(astro).catch(() => [])).filter((f) => f.endsWith('.js'));
  const chunks = await Promise.all(scripts.map(async (f) => ({ file: `_astro/${f}`, js: await readFile(join(astro, f), 'utf8') })));
  const v = [...slopViolations(pages), ...bundleViolations(chunks)];
  if (v.length) { console.error(`slop: ${v.length} finding${v.length === 1 ? '' : 's'} on ${pages.length} pages (skill no-slop says how to fix each):\n- ${v.join('\n- ')}`); process.exit(1); }
  console.log(`slop: ${pages.length} pages, none reads as machine copy.`);
}
