/**
 * The map of repeated parts (TWIN1, D-TECH-116; Rahul, 26-11-2026: "claude can just go through the architecture and find
 * other places where a fix, that just applied, is also applicable"). `docs/twins.json` lists each part that repeats across
 * the home, the tools in both modes and the papers, and every place it appears with its file: the part itself, shared
 * (it uses the part, so a fix in the part reaches it) or a copy (its own code doing the same job, so the fix is made there
 * too). This script keeps the map true and writes `docs/TWINS.md` from it, as rules-doc writes RULES.md:
 *   (none)       writes docs/TWINS.md and checks the map against site/src; exits 1 on a violation (in `npm run verify`).
 *   --check      CI: the same check, and fails when docs/TWINS.md or docs/MAP.md is committed; writes nothing.
 * The two pages are written on each machine (at session start, by verify) and never committed: committed, every pull
 * request that moved a place rewrote them, and any two open at once conflicted on them (27-11-2026).
 *   --draft      prints, for each part, the files that match it and are not on its row, with a guessed kind, to add.
 *   --self-test  its cases on a planted tree.
 * A part's signatures are regular expressions over a file with its comments taken out: its component or function names,
 * its class or data attribute, and its words on screen, since a copy shares no import with the part it copies. The check
 * is about places, never taste (CLAUDE.md 18): it says where a part is, not whether it looks right.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { figuresOf, formsOf, grouped, quotes } from './figures.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAP = 'docs/twins.json', DOC = 'docs/TWINS.md', PAGE = 'docs/MAP.md', SCANNED = 'site/src', EXT = /\.(tsx?|astro|css|mjs)$/;
const KINDS = { part: 'the part', shared: 'shared', copy: 'copy' };

/** Every file the check reads, relative to the root, in a stable order. */
export function filesOf(root, dir = SCANNED) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const p = `${d}/${e.name}`;
      if (e.isDirectory()) walk(p);
      else if (EXT.test(e.name)) out.push(p);
    }
  };
  if (fs.existsSync(path.join(root, dir))) walk(dir);
  return out.sort();
}

/** A file's code without its comments, so a part named in a comment is not a place. URLs (`https://`) are kept. */
export const strip = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:\\'"`])\/\/.*$/gm, '$1');

const sigsOf = (part) => part.signatures.map((s) => new RegExp(s));
/** The folder a part is looked for in: site/src for the screens and papers, engine/ for a part of the maths (`"scan": "engine"`). */
const dirOf = (part) => part.scan ?? SCANNED;

/** For each part, the files that match one of its signatures, each with the first signature it matched. */
export function scan(map, root, files = [...new Set(map.parts.map(dirOf))].flatMap((d) => filesOf(root, d))) {
  const code = new Map(files.map((f) => [f, strip(fs.readFileSync(path.join(root, f), 'utf8'))]));
  return new Map(map.parts.map((part) => {
    const sigs = sigsOf(part), hits = new Map(), dir = `${dirOf(part)}/`;
    for (const [f, text] of code) { if (!f.startsWith(dir)) continue; const s = sigs.find((r) => r.test(text)); if (s) hits.set(f, s.source); }
    return [part.id, hits];
  }));
}

/** What is wrong with the map, one line each naming the file and the part; empty when the map is true. */
export function violations(map, root) {
  const bad = [], ids = new Set();
  for (const part of map.parts) {
    if (ids.has(part.id)) bad.push(`${MAP}: the part "${part.id}" is listed twice`);
    ids.add(part.id);
    try { sigsOf(part); } catch (e) { bad.push(`${MAP}: ${part.name}: a signature is not a regular expression (${e.message})`); return bad; }
  }
  const hits = scan(map, root);
  for (const part of map.parts) {
    const found = hits.get(part.id), seen = new Set();
    for (const p of part.places) {
      if (!KINDS[p.kind]) bad.push(`${p.file}: on ${part.name}'s row with kind "${p.kind}"; use part, shared or copy`);
      if (!p.where) bad.push(`${p.file}: on ${part.name}'s row without "where" (the screen, mode or paper, in plain words)`);
    }
    for (const p of [...part.places, ...(part.skip ?? [])]) {
      if (seen.has(p.file)) bad.push(`${p.file}: listed twice on ${part.name}'s row`);
      seen.add(p.file);
      if (!fs.existsSync(path.join(root, p.file))) bad.push(`${p.file}: on ${part.name}'s row but the file is gone: take it off the row`);
      else if (p.file.startsWith(`${dirOf(part)}/`) && !found.has(p.file)) bad.push(`${p.file}: on ${part.name}'s row but no longer matches its signatures: take it off, or mend the signature`);
    }
    for (const [f, sig] of found) if (!seen.has(f)) bad.push(`${f}: matches ${part.name} (/${sig}/) but is not on its row in ${MAP}: add it as a place (shared or copy, with where) or a skip with its reason`);
  }
  return bad;
}

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const anchor = (s) => s.toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/ +/g, '-');
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|');

/** The copies worth merging first: the parts the reviews raised most, with the copies a fix must still visit by hand. */
export function ranked(map) {
  return map.parts
    .map((p) => ({ p, raised: (p.raised ?? []).length, copies: p.places.filter((x) => x.kind === 'copy').length }))
    .filter((r) => r.copies > 0 && r.p.merge)
    .sort((a, b) => b.raised - a.raised || b.copies - a.copies || a.p.name.localeCompare(b.p.name));
}

/** docs/TWINS.md, in plain words, from the map. */
export function markdown(map) {
  const out = [
    '# The map of repeated parts',
    '',
    `Generated from \`${MAP}\` by \`npm run twins\` (TWIN1); edit the JSON, never this file. The check in \`npm run verify\` and CI fails when a file under \`${SCANNED}/\` matches a part and is not on its row, or a row names a file that no longer matches.`,
    '',
    map.about,
    '',
    '**Kinds.** *The part* is the one shared piece of code. *Shared* uses it, so a fix in the part reaches it. *Copy* is its own code doing the same job, so a fix made elsewhere must be made there too. A file can hold several places (both modes, a page and its paper); *where* says which.',
    '',
    '## Copies to merge, ranked',
    '',
    'By how often Rahul\'s reviews raised the part (`docs/REVIEW-LEDGER.md`), then by how many copies a fix must visit by hand. Merging one makes a fix land everywhere at once; TWIN1 merges none.',
    '',
    '| Rank | Part | Raised | Copies | Merge |',
    '|---|---|---|---|---|',
    ...ranked(map).map((r, i) => `| ${i + 1} | [${r.p.name}](#${anchor(r.p.name)}) | ${r.raised} | ${r.copies} | ${cell(r.p.merge)} |`),
    '',
    '## The parts',
    '',
    '| Part | Places | Copies | Raised in |',
    '|---|---|---|---|',
    ...map.parts.map((p) => `| [${p.name}](#${anchor(p.name)}) | ${p.places.length} | ${p.places.filter((x) => x.kind === 'copy').length} | ${cell((p.raised ?? []).join(', ') || '–')} |`),
  ];
  for (const p of map.parts) {
    out.push('', `## ${p.name}`, '', p.what, '');
    if (p.raised?.length) out.push(`Raised in: ${p.raised.join(', ')}.`, '');
    if (p.see) out.push(`See also: ${p.see}`, '');
    out.push('| Where | File | Kind |', '|---|---|---|');
    for (const x of p.places) out.push(`| ${cell(x.where)} | \`${x.file}\`${x.at ? ` (${cell(x.at)})` : ''} | ${KINDS[x.kind] ?? x.kind} |`);
    if (p.skip?.length) out.push('', `Not places, though they match: ${p.skip.map((s) => `\`${s.file}\` (${s.why})`).join('; ')}.`);
    out.push('', `Signatures: ${p.signatures.map((s) => `\`${s.replace(/\|/g, '｜')}\``).join(', ')}.`);
  }
  return `${out.join('\n')}\n`;
}

const load = (root) => JSON.parse(fs.readFileSync(path.join(root, MAP), 'utf8'));

// ---------------------------------------------------------------------------------------------------------------------
// MAP1: every figure, rule and sentence, and every file that holds it (Rahul, 26-11-2026: "Check what a change touches
// before making it, not by failing checks"). The places are found by a sweep each run, never typed, so the map cannot
// fall behind the repo; `docs/MAP.md` is written from them, and CI fails when it is out of date (the same commit).

/** Where the sweep looks: every text file a change can reach. Generated pages and the third-party skill are left out. */
const SWEPT = ['CLAUDE.md', 'engine', 'site/src', 'site/public', 'worker/src', 'tests', 'scripts', 'docs', 'portable', '.claude/skills', '.claude/hooks'];
const TEXT = /\.(tsx?|astro|mjs|js|json|md|css|html|txt)$/;
const UNSWEPT = /(^|\/)(node_modules|dist)\/|^\.claude\/skills\/impeccable\/|^docs\/(TWINS|MAP|LIBRARY|RULES)\.md$|^docs\/twins\.json$/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const swept = new Map(), texts = new Map(), graphs = new Map(), wordsCache = new Map();
/** Forget what was read (the self-test changes its tree between cases). */
export const forget = () => { swept.clear(); texts.clear(); graphs.clear(); wordsCache.clear(); };

/** Every file the sweep reads, relative to the root, in a stable order. */
export function sweptFiles(root = ROOT) {
  if (swept.has(root)) return swept.get(root);
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const p = `${d}/${e.name}`;
      if (UNSWEPT.test(e.isDirectory() ? `${p}/` : p)) continue;
      if (e.isDirectory()) walk(p); else if (TEXT.test(e.name)) out.push(p);
    }
  };
  for (const s of SWEPT) {
    const abs = path.join(root, s);
    if (!fs.existsSync(abs)) continue;
    if (fs.statSync(abs).isDirectory()) walk(s); else out.push(s);
  }
  swept.set(root, out.sort());
  return out;
}

const textOf = (root, f) => {
  const k = `${root}\0${f}`;
  if (!texts.has(k)) { let t = ''; try { t = fs.readFileSync(path.join(root, f), 'utf8'); } catch { /* gone */ } texts.set(k, t); }
  return texts.get(k);
};
/** Comments blanked out, each line kept where it was, so a line number still points into the file. */
const blank = (text) => text.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:\\'"`])\/\/.*$/gm, '$1');
const lineAt = (text, i) => text.slice(0, i).split('\n').length;

// ---- Figures ---------------------------------------------------------------------------------------------------------

/** What a quote of a figure is; the map's `figures.kinds` names the files that are recording, history or note by path. */
export const FIGURE_KINDS = {
  typed: 'a copy typed into code, a test or a script: change it in the same commit as the figure',
  derived: 'reads the figure by its id from the map or works it from the engine: follows by itself',
  note: 'a plan, row, skill or lesson in words: change it where it says what is true now',
  recording: 'a film\'s transcript or its test: changes only with a retake of its video (D-UX-390)',
  history: 'keeps the old figure on purpose: never "fix" it',
};
const NOTES = /^(docs\/|CLAUDE\.md$|\.claude\/skills\/|portable\/)/;
const AS = ['rupees', 'paise', 'months', 'ratio', 'percent'];

export function figureKind(map, file) {
  const k = (map.figures?.kinds ?? []).find((x) => (x.file.endsWith('/') ? file.startsWith(x.file) : file === x.file));
  return k ? k.kind : NOTES.test(file) ? 'note' : 'typed';
}

/** A figure as a person reads it: ₹12,34,567; ₹12,345.67; 75 months; 1.25 (made-up figures, so this file quotes none). */
export const shown = (f, v = f.value) => ({ rupees: `₹${grouped(v)}`, paise: `₹${grouped(v, 2)}`, months: `${v} months`, ratio: Number(v).toFixed(2), percent: `${v}%` }[f.as] ?? String(v));

/**
 * Every file that quotes a figure, in any of its forms, each with its kind and line numbers; with `value`, the files that
 * still quote that value (an old one). A file that names the figure's id and quotes no value is derived.
 */
export function figureQuotes(f, { root = ROOT, map = load(root), value = f.value } = {}) {
  const forms = formsOf(f, value), id = new RegExp(`['"\`]${esc(f.id)}['"\`]`), out = [];
  for (const file of sweptFiles(root)) {
    const text = textOf(root, file);
    const quoted = forms.some((r) => r.test(text)) ? quotes(f, text, value) : [];
    if (quoted.length) out.push({ file, kind: figureKind(map, file), lines: quoted });
    else if (value === f.value && id.test(text)) out.push({ file, kind: 'derived', lines: text.split('\n').flatMap((l, i) => (id.test(l) ? [i + 1] : [])) });
  }
  return out;
}

/** What is wrong with the figures' rows, and every typed copy still holding a figure's old value (its `was`). */
export function figureViolations(map, root) {
  const bad = [], ids = new Set();
  for (const k of map.figures?.kinds ?? []) {
    if (!['recording', 'history', 'note'].includes(k.kind)) bad.push(`${MAP}: figures.kinds names ${k.file} as "${k.kind}"; use recording, history or note (typed and derived are found by the sweep)`);
    if (!k.why) bad.push(`${MAP}: figures.kinds names ${k.file} without "why"`);
  }
  for (const c of map.figures?.cases ?? []) if (!fs.existsSync(path.join(root, c.where ?? '-'))) bad.push(`${MAP}: case "${c.id}" lives in ${c.where}, and the file is gone`);
  for (const f of figuresOf(map)) {
    if (ids.has(f.id)) bad.push(`${MAP}: the figure "${f.id}" is listed twice`);
    ids.add(f.id);
    if (!f.id.startsWith(`${f.case}.`)) bad.push(`${MAP}: the figure "${f.id}" must start with its case's id, "${f.case}."`);
    if (!AS.includes(f.as)) bad.push(`${MAP}: ${f.id}: "as" is "${f.as}"; use ${AS.join(', ')}`);
    if (typeof f.value !== 'number' || !f.value) bad.push(`${MAP}: ${f.id} has no value: run npm run map:take`);
    if ((f.as === 'ratio' || f.as === 'percent') && !f.context) bad.push(`${MAP}: ${f.id} is a ${f.as}, too short to stand alone: give it a context (its year, its case) that shares its line`);
    for (const old of f.was ?? []) {
      for (const q of figureQuotes(f, { root, map, value: old })) {
        if (q.kind === 'typed') bad.push(`${q.file}:${q.lines.join(',')}: still says ${f.caseName}'s ${f.name} as it was, ${shown(f, old)}; the engine now gives ${shown(f)}: change it, or name the file in ${MAP}'s figures.kinds if it keeps the old figure on purpose`);
      }
    }
  }
  return bad;
}

// ---- Rules -----------------------------------------------------------------------------------------------------------

const META = new Set(['title', 'date', 'sure', 'reviewBy', 'status', 'source', 'about', 'note']);
const CODE = /^(engine|site\/src|worker\/src|tests|scripts)\/.+\.(tsx?|mjs|js|astro)$/;
const AREAS = [[/^site\/src\/dscr\//, 'the DSCR'], [/^site\/src\/report\//, 'the project report'], [/^site\/src\/cma\//, 'the CMA'],
  [/^site\/src\/estimate\//, 'the estimate'], [/^site\/src\/doc\//, 'the papers'], [/^site\/src\/home\//, 'home'], [/^site\/src\/pages\//, 'the pages'],
  [/^site\/src\//, 'shared parts'], [/^engine\//, 'the engine'], [/^worker\//, 'the server'], [/^tests\//, 'tests'], [/^scripts\//, 'scripts']];
export const areaOf = (f) => AREAS.find(([re]) => re.test(f))?.[1] ?? 'other';

/** Each code file's relative imports, resolved to files, with the name a data file is imported as; and data read by path. */
export function importsOf(root = ROOT) {
  if (graphs.has(root)) return graphs.get(root);
  const files = sweptFiles(root), known = new Set(files), g = new Map();
  const resolve = (from, spec) => {
    const base = path.posix.join(path.posix.dirname(from), spec);
    return [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, `${base}.js`, `${base}/index.ts`, `${base}/index.tsx`].find((c) => known.has(c)) ?? null;
  };
  for (const f of files.filter((x) => CODE.test(x))) {
    const text = blank(textOf(root, f)), deps = new Map();
    for (const m of text.matchAll(/\b(?:import|export)\s+(?:type\s+)?([\w*{}\s,$]+?)\s+from\s+['"](\.{1,2}\/[^'"]+)['"]|\bimport\s*\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)|\bimport\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const to = resolve(f, m[2] ?? m[3] ?? m[4]), head = (m[1] ?? '').trim();
      if (to) deps.set(to, /^\*\s+as\s+(\w+)/.exec(head)?.[1] ?? /^(\w+)/.exec(head)?.[1] ?? deps.get(to) ?? null);
    }
    for (const m of text.matchAll(/engine\/data\/[\w/.-]+\.json/g)) if (known.has(m[0]) && !deps.has(m[0])) deps.set(m[0], null);
    g.set(f, deps);
  }
  graphs.set(root, g);
  return g;
}

/** For each data file in engine/data: its rules (top-level keys), the files reading each, and every file those reach. */
export function ruleLinks(root = ROOT) {
  const g = importsOf(root), users = new Map();
  for (const [f, deps] of g) for (const d of deps.keys()) { if (!users.has(d)) users.set(d, new Set()); users.get(d).add(f); }
  const reach = (start) => {
    const seen = new Set(), todo = [start];
    while (todo.length) for (const u of users.get(todo.pop()) ?? []) if (!seen.has(u)) { seen.add(u); todo.push(u); }
    return seen;
  };
  return sweptFiles(root).filter((f) => /^engine\/data\/.+\.json$/.test(f)).map((file) => {
    let keys = [];
    try { const j = JSON.parse(textOf(root, file)); if (j && typeof j === 'object' && !Array.isArray(j)) keys = Object.keys(j).filter((k) => !META.has(k)); } catch { /* not JSON */ }
    const readers = [...(users.get(file) ?? [])].sort().map((r) => {
      const alias = g.get(r).get(file), text = blank(textOf(root, r));
      if (!alias) return { file: r, keys: null };
      const used = keys.filter((k) => new RegExp(`\\b${alias}(?:\\??\\.${esc(k)}\\b|\\[['"]${esc(k)}['"]\\])`).test(text));
      for (const m of text.matchAll(new RegExp(`\\{([^}]*)\\}\\s*=\\s*${alias}\\b`, 'g'))) for (const k of keys) if (new RegExp(`\\b${esc(k)}\\b`).test(m[1]) && !used.includes(k)) used.push(k);
      return { file: r, keys: used.length ? used : null };
    });
    const reachOf = new Map(readers.map((r) => [r.file, reach(r.file)]));
    const union = (rs) => { const u = new Set(); for (const r of rs) for (const x of reachOf.get(r.file)) u.add(x); for (const r of rs) u.delete(r.file); return [...u].sort(); };
    const whole = readers.filter((r) => !r.keys);
    const rules = keys.map((k) => { const by = [...readers.filter((r) => r.keys?.includes(k)), ...whole]; return { key: k, readers: by.map((r) => r.file), reached: union(by) }; });
    return { file, keys, readers, rules, reached: union(readers) };
  });
}

// ---- Words -----------------------------------------------------------------------------------------------------------

/** Files that quote a page's words to check them (tests, the site check, the film scripts, the film's transcript). */
const CHECKER = /^(tests\/.+\.(tsx?|mjs)|scripts\/(site-check|film1|film1-clip|video-figures|load-measure|design-review|look-report)\.mjs|scripts\/film\/.+\.mjs|site\/src\/home\/film\.json)$/;
/** Files that hold the words a user reads. */
const SOURCE = /^(site\/src|engine)\/.+\.(tsx?|astro|json)$/;
/** A file whose sentences the words map follows (the hook asks before an edit to one). */
export const holdsWords = (f) => SOURCE.test(f) && !CHECKER.test(f);
const wordsIn = (t) => t.match(/[a-z][a-z'’-]*/gi) ?? [];
/** Words a reader meets: three words or more, or a label of two that starts with a capital; never code, a path or a selector. */
const sentence = (t) => {
  const w = wordsIn(t);
  return /^[\p{L}\p{N}₹'‘“(]/u.test(t) && t.length >= (/^[a-z]/.test(t) ? 16 : 12) && (w.length >= 3 || (w.length === 2 && /^[A-Z]/.test(t)))
    && w.some((x) => x.length >= 4) && !/[<>{}=;\\|]|\.(tsx?|mjs|json|md)\b|\b(data|aria)-|https?:|\b(const|let|import|export|return|function|await|async)\b/.test(t);
};

/** A regular expression's runs of plain text: /^Used: Repay over longer, 7 years 10 months\./ → 'Used: Repay over longer, 7 years 10 months.' */
export function plainRuns(src) {
  const out = [];
  let cur = '';
  const cut = () => { out.push(cur); cur = ''; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') { const n = src[++i] ?? ''; if (/[dDwWsSbBnrtfv0-9pPuxck]/.test(n)) cut(); else cur += n; } else if (c === '[') {
      cut();
      while (i < src.length && src[i] !== ']') i += src[i] === '\\' ? 2 : 1;
    } else if ('?*+'.includes(c)) { cur = cur.slice(0, -1); cut(); } else if (c === '{' && /^\{\d+(,\d*)?\}/.test(src.slice(i))) {
      cur = cur.slice(0, -1); cut(); i = src.indexOf('}', i);
    } else if (c === '(') {
      cut();
      const m = /^\(\?(?::|=|!|<=|<!|<[A-Za-z]\w*>)/.exec(src.slice(i));
      if (m) i += m[0].length - 1;
    } else if (')|^$.'.includes(c)) cut();
    else cur += c;
  }
  cut();
  return out.map((s) => s.trim()).filter(sentence);
}

/** The quoted sentences in one checker: its strings and the plain runs of its regular expressions, each with its line. */
function quotedIn(root, file) {
  const raw = textOf(root, file), out = [];
  if (file.endsWith('.json')) {
    const lines = raw.split('\n');
    const walk = (v) => { if (typeof v === 'string') { if (sentence(v.trim())) { const at = lines.findIndex((l) => l.includes(JSON.stringify(v).slice(1, -1))); out.push({ text: v.trim(), ci: false, line: at + 1 }); } } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    try { walk(JSON.parse(raw)); } catch { /* not JSON */ }
    return out;
  }
  const text = blank(raw);
  const strings = [/'((?:\\.|[^'\\\n])*)'/g, /"((?:\\.|[^"\\\n])*)"/g, /`((?:\\.|[^`\\])*)`/g];
  for (const re of strings) {
    for (const m of text.matchAll(re)) {
      for (const part of m[1].split(/\$\{[^}]*\}|\\[nrt]/)) {
        const t = part.replace(/\\(.)/g, '$1').trim();
        if (sentence(t)) out.push({ text: t, ci: false, line: lineAt(text, m.index) });
      }
    }
  }
  const REGEX = /(^|[(,=:[!&|?{};]|\breturn)\s*\/((?![*/])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\n\\[])+)\/([dgimsuy]*)/gm;
  for (const m of text.matchAll(REGEX)) for (const t of plainRuns(m[2])) out.push({ text: t, ci: m[3].includes('i'), line: lineAt(text, m.index + m[1].length) });
  return out;
}

/**
 * Each sentence a user reads that a checker quotes word for word: its text, the source files that hold it and every quote
 * of it (file and line). A sentence is matched by plain text, so a quote built at run time from the page's own words is
 * derived and not on the list.
 */
export function wordLinks(root = ROOT) {
  if (wordsCache.has(root)) return wordsCache.get(root);
  const files = sweptFiles(root), sources = files.filter((f) => SOURCE.test(f) && !CHECKER.test(f)), index = new Map(), body = new Map();
  for (const f of sources) {
    const t = f.endsWith('.json') ? textOf(root, f) : blank(textOf(root, f)), lower = t.toLowerCase();
    body.set(f, { t, lower });
    for (const w of new Set(wordsIn(lower))) { if (!index.has(w)) index.set(w, []); index.get(w).push(f); }
  }
  const found = new Map();
  for (const file of files.filter((f) => CHECKER.test(f))) {
    for (const q0 of quotedIn(root, file)) {
      // A quote's closing stop is often the page's own template ('…months.' after a figure), so it matches without it.
      const q = { ...q0, text: q0.text.replace(/[.,:;]+$/, '') };
      const key = `${q.ci ? 'i' : 's'}\0${q.text}`;
      if (!found.has(key)) {
        const ws = wordsIn(q.text.toLowerCase()), inner = ws.length >= 3 ? ws.slice(1, -1) : ws;
        const lists = inner.map((w) => index.get(w) ?? []), rarest = lists.reduce((a, b) => (b.length < a.length ? b : a), lists[0] ?? []);
        const needle = q.ci ? q.text.toLowerCase() : q.text;
        found.set(key, { text: q.text, sources: rarest.filter((s) => (q.ci ? body.get(s).lower : body.get(s).t).includes(needle)), quoted: [] });
      }
      const w = found.get(key);
      if (w.sources.length && !w.quoted.some((x) => x.file === file && x.line === q.line)) w.quoted.push({ file, line: q.line });
    }
  }
  const out = [...found.values()].filter((w) => w.sources.length && !w.sources.every((s) => w.quoted.every((x) => x.file === s)))
    .sort((a, b) => a.sources[0].localeCompare(b.sources[0]) || a.text.localeCompare(b.text));
  wordsCache.set(root, out);
  return out;
}

// ---- The page --------------------------------------------------------------------------------------------------------

const code = (f) => `\`${f}\``;
const list = (fs_, most = 99) => (fs_.length > most ? `${fs_.slice(0, most).map(code).join(', ')} and ${fs_.length - most} more` : fs_.map(code).join(', '));
const byArea = (files) => {
  const n = new Map();
  for (const f of files) n.set(areaOf(f), (n.get(areaOf(f)) ?? 0) + 1);
  return [...n].map(([a, k]) => `${a} (${k})`).join(', ');
};

/** docs/MAP.md: every figure, rule and sentence and every file holding it, from the map and the sweep. */
export function mapPage(map, root = ROOT) {
  const figs = figuresOf(map), at = new Map(figs.map((f) => [f.id, figureQuotes(f, { root, map })]));
  const rules = ruleLinks(root), words = wordLinks(root);
  const out = [
    '# The map of every link',
    '',
    `Generated by \`npm run twins\` from \`${MAP}\` and a sweep of the repo (MAP1); edit the JSON, never this page. **Before changing a figure, a rule or a sentence a user reads, find it here and change every file on its row in the same commit, then run the checks once.** The hook names the row as you edit a file on it; \`tests/map.test.ts\` fails when the engine moves a figure and names every file quoting it; \`npm run twins\` fails on a typed copy left on an old figure; CI fails when this page is out of date. The parts of the screen that repeat: \`${DOC}\`.`,
    '',
    // No counts here: every pull request that adds a quoted sentence would rewrite these lines, and two open at once would conflict on them.
    '- [Figures](#figures): the figures of each worked case, and every file quoting each.',
    '- [Rules](#rules): the rules in the data files under `engine/data/`, and every file each reaches.',
    '- [Words](#words): the sentences a user reads that a test, the site check or a film quotes word for word.',
    '',
    '## Figures',
    '',
    map.figures?.about ?? '',
    '',
    `**Kinds.** ${Object.entries(FIGURE_KINDS).map(([k, w]) => `*${k}*: ${w}`).join('; ')}. By path: ${(map.figures?.kinds ?? []).map((k) => `${code(k.file)} ${k.kind} (${k.why})`).join('; ')}; any other file under \`docs/\`, the skills or CLAUDE.md is a note.`,
  ];
  for (const c of map.figures?.cases ?? []) {
    out.push('', `### ${c.name}`, '', `${c.about} Its inputs: ${code(c.where)}.`, '', '| Figure | Today | Typed copies | Notes | Recording | Derived | History |', '|---|---|---|---|---|---|---|');
    for (const f of figs.filter((x) => x.case === c.id)) {
      const q = at.get(f.id), of = (k) => q.filter((x) => x.kind === k).map((x) => x.file);
      const was = f.was?.length ? ` (was ${f.was.map((v) => shown(f, v)).join(', ')})` : '';
      out.push(`| ${cell(f.name)} | ${shown(f)}${was} | ${list(of('typed')) || '–'} | ${list(of('note')) || '–'} | ${list(of('recording')) || '–'} | ${list(of('derived')) || '–'} | ${of('history').length || '–'} |`);
    }
  }
  out.push('', '## Rules', '', 'Each rule in `engine/data/` (a value with its source and date, rule 13), the files that read it and every file those reach through their imports. A change to a rule reaches all of them: run their tests, and the site check on the pages named. The loan rules one tool\'s fix must carry to the others: the `loan-cash-model` skill, [Carry it across](../.claude/skills/loan-cash-model/SKILL.md#carry-it-across-do-this-every-time).');
  const tests = (fs_) => fs_.filter((f) => f.startsWith('tests/')).map((t) => t.replace(/^tests\//, '').replace(/\.test\.tsx?$/, ''));
  const reaches = (fs_) => { const t = tests(fs_), rest = fs_.filter((f) => !f.startsWith('tests/')); return `${byArea(rest) || '–'}${t.length ? `; tests: ${list(t, 12)}` : ''}`; };
  for (const r of rules) {
    out.push('', `### ${r.file.replace(/^engine\/data\//, '')}`, '');
    if (!r.readers.length) { out.push('Read by no file by name.'); continue; }
    const whole = r.readers.filter((x) => !x.keys);
    if (whole.length) out.push(`Read whole by ${list(whole.map((x) => x.file))}, so each rule below reaches what they reach.`, '');
    if (r.keys.length && r.readers.some((x) => x.keys)) {
      const all = r.reached.join();
      out.push(`Reaches ${reaches(r.reached)}.`, '', '| Rule | Read by | Reaches |', '|---|---|---|');
      for (const k of r.rules) out.push(`| \`${k.key}\` | ${list(k.readers.filter((f) => !whole.some((w) => w.file === f))) || 'only the files reading it whole'} | ${k.reached.join() === all ? 'all of the above' : reaches(k.reached)} |`);
    } else out.push(`Reaches ${reaches(r.reached)}.`);
  }
  out.push('', '## Words', '', 'Each sentence a user reads that a test, the site check, a film script or the film\'s transcript quotes word for word (a regular expression counts by its plain runs of text). Change the sentence and every quote of it together; a quote of the recording changes only with a retake. A check that builds its text from the page\'s own words follows by itself and is not listed.');
  const bySource = new Map();
  for (const w of words) for (const s of w.sources) { if (!bySource.has(s)) bySource.set(s, []); bySource.get(s).push(w); }
  for (const [s, ws] of [...bySource].sort((a, b) => a[0].localeCompare(b[0]))) {
    ws.sort((a, b) => a.text.localeCompare(b.text));
    const checkers = [...new Set(ws.flatMap((w) => w.quoted.map((q) => q.file)))].sort();
    out.push('', `### ${s}`, '', `${count(ws.length, 'sentence')}, quoted in ${list(checkers)}.`, '', '| Sentence | Quoted in |', '|---|---|');
    for (const w of ws) {
      const per = new Map();
      for (const q of w.quoted) per.set(q.file, [...(per.get(q.file) ?? []), q.line]);
      out.push(`| ${cell(w.text.length > 90 ? `${w.text.slice(0, 87)}…` : w.text)} | ${[...per].map(([f, l]) => `${code(f)}${l.length > 1 ? ` (${l.length})` : ''}`).join(', ')} |`);
    }
  }
  return `${out.join('\n')}\n`;
}

/** The places to add, with a guessed kind: the part's own file, a file importing it (shared), else a copy. */
function draft(map, root) {
  const hits = scan(map, root);
  for (const part of map.parts) {
    const listed = new Set([...part.places, ...(part.skip ?? [])].map((p) => p.file));
    const own = part.places.filter((p) => p.kind === 'part').map((p) => path.basename(p.file).replace(EXT, ''));
    const add = [...hits.get(part.id)].filter(([f]) => !listed.has(f));
    if (!add.length) continue;
    console.log(`== ${part.id}`);
    for (const [f, sig] of add) {
      const text = fs.readFileSync(path.join(root, f), 'utf8');
      const kind = own.some((o) => new RegExp(`from '[./]*/?${o}'`).test(text)) ? 'shared' : 'copy';
      console.log(`  { "file": "${f}", "kind": "${kind}", "where": "" },  /${sig}/`);
    }
  }
}

function selfTest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'twins-'));
  const put = (p, t) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), t); };
  const map = { about: 'A test map.', parts: [{ id: 'fix', name: 'Make it work', what: 'The fixes.', raised: ['PR-1 2', 'PR-2 3'], merge: 'One part.',
    signatures: ['\\bMakeItWork\\b', 'Make it work'],
    places: [{ file: 'site/src/MakeItWork.tsx', kind: 'part', where: 'every tool' }, { file: 'site/src/a/Page.tsx', kind: 'shared', where: 'A' }, { file: 'site/src/b/Page.tsx', kind: 'copy', where: 'B' }],
    skip: [{ file: 'site/src/b/words.ts', why: 'its words' }] }] };
  put('site/src/MakeItWork.tsx', 'export function MakeItWork() {}');
  put('site/src/a/Page.tsx', "import { MakeItWork } from '../MakeItWork';");
  put('site/src/b/Page.tsx', "const title = 'Make it work';");
  put('site/src/b/words.ts', "export const work = 'Make it work';");
  put('site/src/c/Note.tsx', '// Make it work is drawn elsewhere\n/* MakeItWork */ const url = "https://x.y/z";');
  const cases = [], run = () => violations(map, root);
  const check = (name, got, want) => cases.push({ name, got, ok: want instanceof RegExp ? want.test(got) : got === want });
  check('the planted tree with every place on the map passes', run().join('\n'), '');
  check('a part named only in a comment is not a place', run().some((v) => v.includes('c/Note.tsx')) ? 'listed' : '', '');
  put('site/src/d/Copy.tsx', "<h2>Make it work</h2>");
  check('a new copy not on the map fails with its file and part', run().join('\n'), /site\/src\/d\/Copy\.tsx: matches Make it work .* is not on its row/);
  fs.rmSync(path.join(root, 'site/src/d'), { recursive: true });
  put('site/src/b/Page.tsx', "const title = 'Fix it';");
  check('a row whose file no longer matches fails as stale', run().join('\n'), /site\/src\/b\/Page\.tsx: on Make it work's row but no longer matches/);
  fs.rmSync(path.join(root, 'site/src/b/Page.tsx'));
  check('a row whose file is gone fails', run().join('\n'), /site\/src\/b\/Page\.tsx: on Make it work's row but the file is gone/);
  put('site/src/b/Page.tsx', "const title = 'Make it work';");
  map.parts[0].places[2].kind = 'twin';
  check('a place of an unknown kind fails', run().join('\n'), /kind "twin"; use part, shared or copy/);
  map.parts[0].places[2].kind = 'copy';
  check('the ranking puts a part with copies and a merge proposal first', ranked(map).map((r) => `${r.p.id}:${r.raised}:${r.copies}`).join(), 'fix:2:1');
  check('the doc lists every place with its kind', /\| B \| `site\/src\/b\/Page\.tsx` \| copy \|/.test(markdown(map)) ? 'yes' : 'no', 'yes');

  // MAP1: figures, rules and words, on made-up figures so this file quotes none of the real ones.
  const loan = { id: 'k.loan', name: 'the loan', as: 'rupees', value: 123456 };
  map.figures = { kinds: [{ file: 'docs/DECISIONS.md', kind: 'history', why: 'as taken' }], cases: [{ id: 'k', name: 'Case K', where: 'site/src/b/words.ts', figures: [loan] }] };
  put('scripts/site-check.mjs', "const want = '1,23,456';\nconst lakh = '1.23lakh';");
  put('tests/k.test.ts', "expect(text).toMatch(/^Pay back over more years\\./);\nexpect(n).toBe(123456);");
  put('docs/DECISIONS.md', 'D-1: the loan was ₹1.23 lakh.');
  put('docs/rows/K.md', 'Case K carries ₹1,23,456.');
  put('scripts/reads.mjs', "say('k.loan');");
  forget();
  const kinds = () => Object.fromEntries(figureQuotes(figuresOf(map)[0], { root, map }).map((q) => [q.file, `${q.kind}:${q.lines.join(',')}`]));
  check('a figure is found typed, in each of its forms, with its lines', JSON.stringify(kinds()), /"scripts\/site-check\.mjs":"typed:1,2".*"tests\/k\.test\.ts":"typed:2"/);
  check('history and notes are told apart by path; an id read is derived', [kinds()['docs/DECISIONS.md'], kinds()['docs/rows/K.md'], kinds()['scripts/reads.mjs']].join(), 'history:1,note:1,derived:1');
  check('the figures as they stand pass', figureViolations(map, root).join('\n'), '');
  Object.assign(loan, { value: 130000, was: [123456] });
  forget();
  const moved = figureViolations(map, root).join('\n');
  check('a typed copy still on the old figure fails, with its file and lines', moved, /scripts\/site-check\.mjs:1,2: still says Case K's the loan as it was, ₹1,23,456; the engine now gives ₹1,30,000/);
  check('history and notes on the old figure never fail', /DECISIONS|rows\/K/.test(moved) ? 'failed' : '', '');
  Object.assign(loan, { value: 123456, was: undefined, as: 'ratio' });
  check('a ratio without a context fails', figureViolations(map, root).join('\n'), /k\.loan is a ratio, too short to stand alone/);
  Object.assign(loan, { as: 'rupees' });
  map.figures.cases.push({ id: 'j', name: 'Case J', where: 'site/src/gone.ts', figures: [{ id: 'k.loan', name: 'again', as: 'rupees', value: 1 }] });
  check('a figure listed twice, under the wrong case, in a file that is gone, fails', figureViolations(map, root).join('\n'), /lives in site\/src\/gone\.ts[\s\S]*listed twice[\s\S]*must start with its case's id, "j\."/);
  map.figures.cases.pop();

  put('engine/data/rate.json', JSON.stringify({ title: 'Rates', benchmark: { average: 1.3 }, cap: 5 }));
  put('engine/money.ts', "import DATA from './data/rate.json';\nexport const B = DATA.benchmark.average;");
  put('engine/all.ts', "import DATA from './data/rate.json';\nexport const all = DATA;");
  put('site/src/b/model.ts', "import { B } from '../../../engine/money';\nexport const b = B;");
  put('tests/money.test.ts', "import { b } from '../site/src/b/model';");
  forget();
  const rate = ruleLinks(root).find((r) => r.file === 'engine/data/rate.json'), rule = (k) => rate.rules.find((x) => x.key === k);
  check('a data file\'s rules leave out its title', rate.keys.join(), 'benchmark,cap');
  check('a rule is read by the file naming it and by a file reading it whole', rule('benchmark').readers.join(), 'engine/money.ts,engine/all.ts');
  check('a rule reaches every file importing its reader, tests too', rule('benchmark').reached.join(), 'site/src/b/model.ts,tests/money.test.ts');
  check('a rule no file names reaches only the whole readers', `${rule('cap').readers.join()}|${rule('cap').reached.join()}`, 'engine/all.ts|');

  put('site/src/b/words.ts', "export const W = { longer: 'Pay back over more years', short: 'Fix it', code: 'export const x = 1' };");
  forget();
  const words = wordLinks(root);
  check('a sentence a test quotes in a regular expression is found, its stop aside, with its line', JSON.stringify(words.map((w) => [w.text, w.sources, w.quoted])), JSON.stringify([['Pay back over more years', ['site/src/b/words.ts'], [{ file: 'tests/k.test.ts', line: 1 }]]]));
  check('the plain runs of a regular expression', plainRuns('^Used: Pay back over longer, \\d+ years?\\.$').join('|'), 'Used: Pay back over longer,');
  check('the map page names the figure, the rule and the sentence', ['| the loan | ₹1,23,456 |', '`benchmark`', 'Pay back over more years'].every((t) => mapPage(map, root).includes(t)) ? 'yes' : 'no', 'yes');
  forget();
  fs.rmSync(root, { recursive: true, force: true });
  const bad = cases.filter((c) => !c.ok);
  for (const c of bad) console.log(`FAIL ${c.name}: ${JSON.stringify(c.got).slice(0, 300)}`);
  console.log(`twins map self-test: ${cases.length - bad.length} of ${cases.length} cases, ${bad.length} violations`);
  return bad.length;
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest() ? 1 : 0;
  const map = load(ROOT);
  if (argv.includes('--draft')) { draft(map, ROOT); return 0; }
  const bad = [...violations(map, ROOT), ...figureViolations(map, ROOT)];
  if (argv.includes('--check')) {
    const tracked = spawnSync('git', ['ls-files', '--', DOC, PAGE], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
    for (const name of tracked) bad.push(`${name} is written on each machine, never committed: run git rm --cached ${name} and commit that`);
  } else for (const [name, doc] of [[DOC, markdown(map)], [PAGE, mapPage(map, ROOT)]]) {
    const file = path.join(ROOT, name);
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== doc) fs.writeFileSync(file, doc);
  }
  for (const v of bad) console.log(v);
  const places = map.parts.reduce((n, p) => n + p.places.length, 0);
  console.log(`twins map: ${count(map.parts.length, 'part')}, ${count(places, 'place')}, ${count(figuresOf(map).length, 'figure')}, ${count(bad.length, 'violation')}`);
  return bad.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
