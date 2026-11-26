/**
 * The map of repeated parts (TWIN1, D-TECH-116; Rahul, 26-11-2026: "claude can just go through the architecture and find
 * other places where a fix, that just applied, is also applicable"). `docs/twins.json` lists each part that repeats across
 * the home, the tools in both modes and the papers, and every place it appears with its file: the part itself, shared
 * (it uses the part, so a fix in the part reaches it) or a copy (its own code doing the same job, so the fix is made there
 * too). This script keeps the map true and writes `docs/TWINS.md` from it, as rules-doc writes RULES.md:
 *   (none)       writes docs/TWINS.md and checks the map against site/src; exits 1 on a violation (in `npm run verify`).
 *   --check      CI: the same check, and fails when docs/TWINS.md is out of date; writes nothing.
 *   --draft      prints, for each part, the files that match it and are not on its row, with a guessed kind, to add.
 *   --self-test  its cases on a planted tree.
 * A part's signatures are regular expressions over a file with its comments taken out: its component or function names,
 * its class or data attribute, and its words on screen, since a copy shares no import with the part it copies. The check
 * is about places, never taste (CLAUDE.md 18): it says where a part is, not whether it looks right.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAP = 'docs/twins.json', DOC = 'docs/TWINS.md', SCANNED = 'site/src', EXT = /\.(tsx?|astro|css|mjs)$/;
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

/** For each part, the files that match one of its signatures, each with the first signature it matched. */
export function scan(map, root, files = filesOf(root)) {
  const code = new Map(files.map((f) => [f, strip(fs.readFileSync(path.join(root, f), 'utf8'))]));
  return new Map(map.parts.map((part) => {
    const sigs = sigsOf(part), hits = new Map();
    for (const [f, text] of code) { const s = sigs.find((r) => r.test(text)); if (s) hits.set(f, s.source); }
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
      else if (p.file.startsWith(`${SCANNED}/`) && !found.has(p.file)) bad.push(`${p.file}: on ${part.name}'s row but no longer matches its signatures: take it off, or mend the signature`);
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
  const bad = violations(map, ROOT), doc = markdown(map), file = path.join(ROOT, DOC);
  const stale = !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== doc;
  if (argv.includes('--check')) { if (stale) bad.push(`${DOC} is out of date: run npm run twins and commit it`); }
  else if (stale) fs.writeFileSync(file, doc);
  for (const v of bad) console.log(v);
  const places = map.parts.reduce((n, p) => n + p.places.length, 0);
  console.log(`twins map: ${count(map.parts.length, 'part')}, ${count(places, 'place')}, ${count(bad.length, 'violation')}`);
  return bad.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
