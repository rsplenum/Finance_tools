// The map at the moment of an edit (TWIN1, HOOK1, MAP1; Rahul, 26-11-2026: "Check what a change touches before making
// it, not by failing checks"). Each line comes once a session, so it is read, not skimmed (TWIN1's trap).
// Before an Edit or Write (PreToolUse), what the text being changed is linked to, from the map (`docs/MAP.md`):
//   a part     the edit touches a part (docs/twins.json's parts): "<part> is also in: a, b, c".
//   a figure   the text being changed quotes a worked case's figure in any of its forms: every other file quoting it,
//              each with its kind and lines (typed, note, recording, history), so all change in one commit.
//   a rule     the edit is to a rule in engine/data/: the files reading it and what they reach, with their tests.
//   a sentence the text being changed holds a sentence a test, the site check or a film quotes: each quote and line.
// After it (PostToolUse):
//   a new copy a file under site/src now matches a part and is not on its row.
//   the skills a page (site/src/**/*.tsx) or a page model without show-dont-tell, smooth-flow and frontend-design (Rahul,
//   D-TECH-139: always, for UI/UX) loaded; engine/**
//              without money-maths-checks and loan-cash-model; a paper (site/src/doc/**, */document.ts) without
//              lender-documents. Loaded means a Skill call, a /command or a read of its SKILL.md in the transcript.
//   --self-test  its cases on sample inputs, run by `npm run verify`.
// It reads the hook's JSON on stdin, keeps what it said in a file in the temp directory keyed by the session, prints
// nothing unless it has something to say, never blocks and never fails the session: any error ends it silently.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anchor, figureKind, figureQuotes, forget, holdsWords, ruleLinks, shown, strip, wordLinks } from '../../scripts/twins.mjs';
import { figuresOf, quotes } from '../../scripts/figures.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MAP = 'docs/twins.json';
const SHOWN = 12; // places named in one line; the rest are counted and left to the map

const PAGE = /^site\/src\/.+\.tsx$|^site\/src\/.+\/(model|worked|plan-state)\.ts$|^site\/src\/[a-z-]+-model\.ts$/;
const PAPER = /^site\/src\/doc\/|^site\/src\/.+\/([a-z-]+-)?document\.ts$/;
const NEEDS = [
  { when: (f) => PAGE.test(f), skills: ['show-dont-tell', 'smooth-flow', 'frontend-design:frontend-design'], why: 'a page' },
  { when: (f) => f.startsWith('engine/'), skills: ['money-maths-checks', 'loan-cash-model'], why: 'the engine' },
  { when: (f) => PAPER.test(f), skills: ['lender-documents'], why: 'a paper' },
];

const short = (f) => f.replace(/^site\/src\//, '');
const regexes = (p) => p.signatures.map((s) => { try { return new RegExp(s); } catch { return null; } }).filter(Boolean);
const more = (all, named) => (all.length > named.length ? `, and ${all.length - named.length} more` : '');

/** The text the edit changes: an Edit's old and new text, or for a Write the file as it stands (null when it is new). */
function editedText(root, file, tool, input, side = 'both') {
  if (tool === 'Write') { try { return fs.readFileSync(path.join(root, file), 'utf8'); } catch { return null; } }
  const edits = Array.isArray(input.edits) ? input.edits : [input];
  return edits.map((e) => (side === 'old' ? e.old_string ?? '' : `${e.old_string ?? ''}\n${e.new_string ?? ''}`)).join('\n');
}

// ---- Before the edit -------------------------------------------------------------------------------------------------

// The parts this edit touches, with their other places.
function partLines(root, map, file, tool, input, told) {
  const text = tool === 'Write' ? null : strip(editedText(root, file, tool, input)), lines = [];
  for (const p of map.parts ?? []) {
    if (told.has(p.id) || !p.places?.some((x) => x.file === file)) continue;
    if (text !== null && !regexes(p).some((r) => r.test(text))) continue;
    const others = p.places.filter((x) => x.file !== file), named = others.slice(0, SHOWN);
    lines.push(`${p.name} is also in: ${named.map((x) => `${short(x.file)} (${x.kind}, ${x.where})`).join('; ')}${more(others, named)}. Fix every place on its row before calling the point done: docs/TWINS.md#${anchor(p.name)}.`);
    told.add(p.id);
  }
  return lines;
}

// The tools: the folders a page under site/src/pages imports from, the home aside (it shows the tools, it is not one).
function toolsOf(root) {
  const dirs = new Set(), walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.name.endsWith('.astro')) for (const m of fs.readFileSync(f, 'utf8').matchAll(/from '(?:\.\.\/)+([a-z-]+)\//g)) dirs.add(m[1]);
    }
  };
  try { walk(path.join(root, 'site/src/pages')); } catch { /* no pages */ }
  dirs.delete('home');
  return dirs;
}

// Before a session's first edit to a tool's page: the shared parts that tool is not on yet, each with its file, so a
// block it builds goes on the part, not into a new copy under other names that the signatures cannot see (Rahul,
// 28-11-2026: "read before making changes so that we don't redo the same work just at some other part again").
function toolLines(root, map, file, told) {
  const m = /^site\/src\/([a-z-]+)\/.+\.tsx$/.exec(file);
  if (!m || told.has(`tool:${m[1]}`) || !toolsOf(root).has(m[1])) return [];
  told.add(`tool:${m[1]}`);
  const inTool = (x) => x.file.startsWith(`site/src/${m[1]}/`);
  const absent = (map.parts ?? []).filter((p) => !p.scan && !p.places?.some(inTool) && !(p.skip ?? []).some(inTool))
    .map((p) => ({ p, home: p.places?.find((x) => x.kind === 'part' && !inTool(x)) })).filter((x) => x.home);
  if (!absent.length) return [];
  const say = absent.map(({ p, home }) => `${p.name} (${short(home.file)}${home.at ? ` ${home.at}` : ''})`);
  return [`The ${m[1]} tool is on none of these parts yet: ${say.join('; ')}. Before building one of these blocks here, read its row in docs/TWINS.md and build on the part (widen it if it cannot serve), never a new copy; then add the place to ${MAP} and run npm run twins.`];
}

// Before a session's first edit to the engine's code: the maths the engine already has, each with its file, so a new
// module imports it instead of working it again (Rahul, 28-11-2026: "reusing the deterministic engine and deterministic
// parts already built not creating separate engine for every module … so that we grow from strength to strength").
function engineLines(map, file, told) {
  if (!/^engine\/[^/]+\.ts$/.test(file) || told.has('engine')) return [];
  told.add('engine');
  const parts = (map.parts ?? []).filter((p) => p.scan === 'engine').map((p) => ({ p, homes: p.places.filter((x) => x.kind === 'part') }));
  if (!parts.length) return [];
  const built = parts.filter((x) => x.homes.length).map(({ p, homes }) => `${p.name} (${homes.map((h) => `${h.file}${h.at ? ` ${h.at}` : ''}`).join('; ')})`);
  const none = parts.filter((x) => !x.homes.length).map(({ p }) => p.name.toLowerCase());
  return [`The engine already has: ${built.join('; ')}. Import these, widening one if it cannot serve, never a new copy${none.length ? `; no shared part yet for ${none.join(', ')}: put one in engine/util.ts rather than another copy` : ''}. Loan maths carried across the tools: loan-cash-model, "Carry it across"; each row: docs/TWINS.md.`];
}

// The worked figures quoted in the text being changed, with every other file quoting them.
function figureLines(root, map, file, old, told) {
  if (!old || figureKind(map, file) === 'history') return [];
  const lines = [];
  for (const f of figuresOf(map)) {
    if (told.has(`fig:${f.id}`) || !quotes(f, old).length) continue;
    told.add(`fig:${f.id}`);
    const q = figureQuotes(f, { root, map }).filter((x) => x.file !== file && x.kind !== 'derived');
    const change = q.filter((x) => x.kind === 'typed' || x.kind === 'note'), named = change.slice(0, SHOWN);
    const history = q.filter((x) => x.kind === 'history').length, recording = q.filter((x) => x.kind === 'recording').map((x) => x.file);
    const parts = [named.length ? `is also in ${named.map((x) => `${x.file} (${x.kind}, line${x.lines.length > 1 ? 's' : ''} ${x.lines.join(', ')})`).join('; ')}${more(change, named)}` : 'is in no other file to change'];
    if (recording.length) parts.push(`recording: ${recording.join(', ')} (changes only with a retake)`);
    if (history) parts.push(`history keeps it in ${history} file${history > 1 ? 's' : ''} (leave those)`);
    const id = anchor(map.figures.cases.find((c) => c.id === f.case)?.name ?? '');
    lines.push(`${f.caseName}: ${f.name}, ${shown(f)}, ${parts.join('; ')}. If it moves, change every typed copy and note in this commit (npm run map:take keeps the old as was; npm run twins then names any left): docs/MAP.md#${id}.`);
  }
  return lines;
}

/** The top-level keys of a JSON text with where each starts, read without parsing so a half-edited file still works. */
function topKeys(text) {
  const keys = [];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      if (depth === 1 && /^\s*:/.test(text.slice(j + 1, j + 40))) keys.push({ key: text.slice(i + 1, j), at: i });
      i = j;
    } else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') depth--;
  }
  return keys;
}

// The rules in engine/data/ this edit changes, with the files reading each and what they reach.
function ruleLines(root, file, tool, input, told) {
  if (!/^engine\/data\/.+\.json$/.test(file)) return [];
  const r = ruleLinks(root).find((x) => x.file === file);
  if (!r || !r.readers.length) return [];
  let whole = '';
  try { whole = fs.readFileSync(path.join(root, file), 'utf8'); } catch { return []; }
  const keys = topKeys(whole), touched = new Set();
  const edits = tool === 'Write' ? [] : Array.isArray(input.edits) ? input.edits : [input];
  for (const e of edits) {
    const at = whole.indexOf(e.old_string ?? '\0');
    if (at < 0) continue;
    for (const k of keys) if (k.at < at + e.old_string.length && !keys.some((n) => n.at > k.at && n.at <= at)) touched.add(k.key);
  }
  const tests = (fs_) => fs_.filter((f) => f.startsWith('tests/'));
  const reach = (fs_) => {
    const n = new Map();
    for (const f of fs_.filter((x) => !x.startsWith('tests/'))) { const a = f.split('/').slice(0, f.startsWith('site/src/') ? 3 : 1).join('/'); n.set(a, (n.get(a) ?? 0) + 1); }
    const t = tests(fs_);
    return `${[...n].map(([a, k]) => `${a} (${k})`).join(', ')}${t.length ? `; run ${t.length > SHOWN ? `its ${t.length} tests` : t.join(', ')}` : ''}`;
  };
  const lines = [];
  const rules = tool === 'Write' || !touched.size ? [{ key: null, readers: r.readers.map((x) => x.file), reached: r.reached }] : r.rules.filter((x) => touched.has(x.key));
  for (const k of rules) {
    const id = `rule:${file}#${k.key ?? '*'}`;
    if (told.has(id)) continue;
    told.add(id);
    lines.push(`${file}${k.key ? ` \`${k.key}\`` : ''} is read by ${k.readers.join(', ') || 'no file by name'}; it reaches ${reach(k.reached) || 'no other file'}. A loan rule carries to every tool: loan-cash-model, "Carry it across". The map: docs/MAP.md#rules.`);
  }
  return lines;
}

// The sentences in the text being changed that a test, the site check or a film quotes.
function wordLines(root, file, tool, old, told) {
  if (!old || !holdsWords(file)) return [];
  const hit = wordLinks(root).filter((w) => w.sources.includes(file) && old.includes(w.text) && !told.has(`word:${w.text}`));
  if (!hit.length) return [];
  if (tool === 'Write') {
    const files = new Set(hit.flatMap((w) => w.quoted.map((q) => q.file)));
    for (const w of hit) told.add(`word:${w.text}`);
    return [`${hit.length} sentence${hit.length > 1 ? 's' : ''} in ${short(file)} ${hit.length > 1 ? 'are' : 'is'} quoted word for word in ${[...files].join(', ')}: a sentence changed here changes there too (docs/MAP.md#words).`];
  }
  const named = hit.slice(0, SHOWN);
  for (const w of hit) told.add(`word:${w.text}`);
  const say = named.map((w) => `"${w.text.length > 60 ? `${w.text.slice(0, 57)}…` : w.text}" in ${w.quoted.map((q) => `${q.file}:${q.line}`).join(', ')}`);
  return [`Sentences this edit changes are quoted word for word: ${say.join('; ')}${more(hit, named)}. Change each quote with the sentence (a quote in site/src/home/film.json moves only with a retake): docs/MAP.md#words.`];
}

// ---- After the edit --------------------------------------------------------------------------------------------------

// A file under site/src that now matches a part and is not on its row.
function newCopyLines(root, map, file, told) {
  let whole = null;
  const lines = [];
  for (const p of map.parts ?? []) {
    if (!file.startsWith(`${p.scan ?? 'site/src'}/`)) continue;
    // Keyed by the file: each new copy is its own miss, though the part was named before an earlier edit.
    if (told.has(`copy:${file}:${p.id}`) || p.places?.some((x) => x.file === file) || (p.skip ?? []).some((x) => x.file === file)) continue;
    whole ??= (() => { try { return strip(fs.readFileSync(path.join(root, file), 'utf8')); } catch { return ''; } })();
    if (regexes(p).some((r) => r.test(whole))) {
      lines.push(`${short(file)} now matches ${p.name} but is not on its row: add it to ${MAP} (shared or copy, with where) and run npm run twins.`);
      told.add(`copy:${file}:${p.id}`);
    }
  }
  return lines;
}

const loadedIn = (log, skill) => new RegExp(`"skill":"(?:[\\w-]+:)?${skill}"|<command-name>/?${skill}</command-name>|skills/${skill}/SKILL\\.md`).test(log);

// The skills this file wants that the session has not loaded and was not told about yet.
function skillLines(file, transcript, told) {
  const lines = [];
  let log = null;
  for (const n of NEEDS) {
    if (!n.when(file)) continue;
    const want = n.skills.filter((s) => !told.has(`skill:${s}`));
    if (!want.length) continue;
    log ??= (() => { try { return fs.readFileSync(transcript, 'utf8'); } catch { return ''; } })();
    const missing = want.filter((s) => !loadedIn(log, s));
    for (const s of want) told.add(`skill:${s}`);
    if (missing.length) lines.push(`This edits ${n.why} (${short(file)}) and ${missing.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} not loaded: load ${missing.length > 1 ? 'them' : 'it'} with the Skill tool before the next change.`);
  }
  return lines;
}

export function respond(input, { root, stateFile }) {
  const abs = input.tool_input?.file_path;
  if (!abs) return null;
  const file = path.relative(root, path.resolve(root, abs)).split(path.sep).join('/');
  if (file.startsWith('..')) return null;
  let state = { told: [] };
  try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { /* a new session */ }
  const told = new Set(state.told), tool = input.tool_name, ti = input.tool_input;
  let map = { parts: [] };
  try { map = JSON.parse(fs.readFileSync(path.join(root, MAP), 'utf8')); } catch { /* no map */ }
  let lines;
  if (input.hook_event_name === 'PreToolUse') {
    const old = editedText(root, file, tool, ti, 'old');
    lines = [...toolLines(root, map, file, told), ...engineLines(map, file, told), ...partLines(root, map, file, tool, ti, told), ...figureLines(root, map, file, old, told), ...ruleLines(root, file, tool, ti, told), ...wordLines(root, file, tool, old, told)];
  } else lines = [...newCopyLines(root, map, file, told), ...skillLines(file, input.transcript_path, told)];
  if (told.size !== state.told.length) fs.writeFileSync(stateFile, JSON.stringify({ told: [...told] }));
  return lines.length ? lines.join('\n') : null;
}

function selfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twins-hook-')), cases = [];
  const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); };
  // Made-up figures and words only, so this file quotes none of the real ones.
  put(MAP, JSON.stringify({ parts: [
    { id: 'v', name: 'The verdict', signatures: ['<Verdict\\b'], places: [
      { file: 'site/src/fields.tsx', kind: 'part', where: 'the part' }, { file: 'site/src/a/Page.tsx', kind: 'shared', where: 'tool A' },
      { file: 'site/src/b/Page.tsx', kind: 'copy', where: 'tool B' }] },
    { id: 'm', name: 'Motion', signatures: ['data-settle'], places: [{ file: 'site/src/look.ts', kind: 'part', where: 'the part' }] },
    { id: 'f', name: 'The loan factor', scan: 'engine', signatures: ['Math\\.pow\\(1 \\+ r'], places: [{ file: 'engine/loan.ts', kind: 'part', where: 'the part', at: 'annuity' }] },
    { id: 's', name: 'The search', scan: 'engine', signatures: ['\\(lo \\+ hi\\) / 2'], places: [] }],
  figures: { kinds: [{ file: 'docs/DECISIONS.md', kind: 'history', why: 'as taken' }, { file: 'site/src/home/film.json', kind: 'recording', why: 'the film' }],
    cases: [{ id: 'k', name: 'Case K', where: 'site/src/k.ts', about: 'A made-up case.', figures: [{ id: 'k.loan', name: 'the loan', as: 'rupees', value: 123456 }] }] } }));
  put('site/src/k.ts', 'export const K = 1;');
  put('site/src/a/words.ts', "export const W = { longer: 'Pay back over more years', loan: 'carries ₹1.23 lakh' };");
  put('tests/a.test.ts', "expect(text).toMatch(/^Pay back over more years\\./);\nexpect(1234.56 + 123456).toBe(124690.56);");
  put('scripts/site-check.mjs', "const want = 'carries ₹1,23,456';");
  put('docs/DECISIONS.md', 'D-1: the loan was ₹1.23 lakh.');
  put('site/src/home/film.json', '{"say": "It carries ₹1.23 lakh."}');
  put('engine/data/rate.json', '{\n  "title": "Rates",\n  "benchmark": { "average": 1.3 },\n  "cap": 5\n}\n');
  put('engine/money.ts', "import DATA from './data/rate.json';\nexport const B = DATA.benchmark.average;");
  put('engine/cap.ts', "import DATA from './data/rate.json';\nexport const C = DATA.cap;");
  put('site/src/a/model.ts', "import { B } from '../../../engine/money';\nexport const b = B;");
  put('tests/money.test.ts', "import { B } from '../engine/money';");
  put('site/src/c/New.tsx', 'export const X = () => <div data-settle />;');
  put('log-none.jsonl', '{"type":"user","message":{"content":"start"}}\n');
  put('log-both.jsonl', '{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"show-dont-tell"}}]}}\n'
    + '{"type":"user","message":{"content":"<command-name>/smooth-flow</command-name>"}}\n'
    + '{"type":"user","message":{"content":"<command-name>/frontend-design:frontend-design</command-name>"}}\n');
  let n = 0;
  const run = (o, log = 'log-none.jsonl', state = `s${n}`) => respond({ tool_name: 'Edit', transcript_path: path.join(dir, log), ...o },
    { root: dir, stateFile: path.join(dir, `${state}.json`) }) ?? '';
  const before = (o, state) => { forget(); return run({ hook_event_name: 'PreToolUse', ...o }, 'log-both.jsonl', state); };
  const check = (name, got, want) => cases.push({ name, ok: want(got), got });
  const edit = (file, old_string, new_string) => ({ tool_input: { file_path: path.join(dir, file), old_string, new_string } });

  n = 1;
  let out = before(edit('site/src/a/Page.tsx', 'x', '<Verdict text="Met" />'));
  check('before an edit to a part, its other places', out, (o) => o.includes('The verdict is also in: fields.tsx (part, the part); b/Page.tsx (copy, tool B)') && o.includes('#the-verdict'));
  check('the same part is named once a session', before(edit('site/src/a/Page.tsx', 'y', '<Verdict text="Missed" />')), (o) => o === '');
  check('an edit away from the part says nothing of it', before(edit('site/src/a/Page.tsx', 'a', 'b'), 's2'), (o) => o === '');
  out = before(edit('site/src/a/words.ts', "carries ₹1.23 lakh", 'carries ₹1.30 lakh'), 's3');
  check('a figure in the old text names its typed copy and line', out, (o) => o.includes("Case K: the loan, ₹1,23,456, is also in scripts/site-check.mjs (typed, line 1)"));
  check('and its test, typed in another form', out, (o) => o.includes('tests/a.test.ts (typed, line 2)'));
  check('the recording and history are named apart', out, (o) => o.includes('recording: site/src/home/film.json (changes only with a retake)') && o.includes('history keeps it in 1 file'));
  check('a figure is named once a session', before(edit('scripts/site-check.mjs', "'carries ₹1,23,456'", "'x'"), 's3'), (o) => !o.includes('Case K'));
  check('an edit to history says nothing of the figure', before(edit('docs/DECISIONS.md', '₹1.23 lakh', '₹1.24 lakh'), 's4'), (o) => o === '');
  out = before(edit('site/src/a/words.ts', "'Pay back over more years'", "'Pay back over longer'"), 's5');
  check('a quoted sentence names its quote and line', out, (o) => o.includes('"Pay back over more years" in tests/a.test.ts:1'));
  out = before(edit('engine/data/rate.json', '"average": 1.3', '"average": 1.35'), 's6');
  check('a rule names its reader and what it reaches, with tests', out, (o) => o.includes('engine/data/rate.json `benchmark` is read by engine/money.ts') && o.includes('site/src/a (1)') && o.includes('run tests/money.test.ts') && !o.includes('engine/cap.ts'));
  check('another rule in the same file names its own reader', before(edit('engine/data/rate.json', '"cap": 5', '"cap": 6'), 's6'), (o) => o.includes('`cap` is read by engine/cap.ts') && !o.includes('`benchmark`'));
  check('a Write names every part on the file', run({ hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: path.join(dir, 'site/src/b/Page.tsx'), content: '' } }, 'log-both.jsonl', 's7'), (o) => o.includes('The verdict is also in'));

  check('after an edit, a new file that matches a part is named', run(edit('site/src/c/New.tsx', '', 'data-settle'), 'log-both.jsonl', 's8'), (o) => o.includes('c/New.tsx now matches Motion but is not on its row'));
  out = run(edit('site/src/c/New.tsx', '', 'x'), 'log-none.jsonl', 's9');
  check('a page without its skills is reminded of all three', out, (o) => o.includes('show-dont-tell and smooth-flow and frontend-design:frontend-design are not loaded'));
  check('the skill reminder comes once a session', run(edit('site/src/a/Page.tsx', '', 'x'), 'log-none.jsonl', 's9'), (o) => !o.includes('not loaded'));
  check('a page with its skills loaded gets no skill line', run(edit('site/src/a/Page.tsx', 'x', 'y'), 'log-both.jsonl', 's10'), (o) => !o.includes('not loaded'));
  check('the engine wants the maths skills', run(edit('engine/dscr.ts', '', 'x'), 'log-none.jsonl', 's11'), (o) => o.includes('money-maths-checks and loan-cash-model are not loaded'));
  check('a paper wants lender-documents', run(edit('site/src/dscr/document.ts', '', 'x'), 'log-none.jsonl', 's12'), (o) => o.includes('lender-documents is not loaded'));
  check('a file outside the project says nothing', run(edit('../elsewhere.tsx', '', '<Verdict />'), 'log-none.jsonl', 's13'), (o) => o === '');
  check('docs say nothing after an edit', run(edit('docs/HANDOFF.md', '', 'x'), 'log-none.jsonl', 's14'), (o) => o === '');

  put('site/src/pages/c.astro', "---\nimport { New } from '../c/New';\nimport { H } from '../home/H';\n---\n<New />");
  out = before(edit('site/src/c/New.tsx', 'x', 'y'), 's15');
  check('before the first edit to a tool, the parts it is not on, with their files', out, (o) => o.includes('The c tool is on none of these parts yet: The verdict (fields.tsx); Motion (look.ts)') && o.includes('docs/TWINS.md'));
  check('the tool line comes once a session', before(edit('site/src/c/New.tsx', 'y', 'z'), 's15'), (o) => !o.includes('none of these parts'));
  check('the home is no tool', before(edit('site/src/home/H.tsx', 'x', 'y'), 's16'), (o) => !o.includes('none of these parts'));
  check('a tool is not told of the engine\'s parts', out, (o) => !o.includes('loan factor'));

  put('engine/loan.ts', 'export const annuity = (P, r, n) => P * r / (1 - Math.pow(1 + r, -n));');
  put('engine/elig.ts', 'export const x = 1;');
  out = before(edit('engine/elig.ts', 'x', 'y'), 's17');
  check('before the first edit to the engine, what it already has, with its file', out, (o) => o.includes('The engine already has: The loan factor (engine/loan.ts annuity)') && o.includes('no shared part yet for the search'));
  check('the engine line comes once a session', before(edit('engine/elig.ts', 'y', 'z'), 's17'), (o) => !o.includes('already has'));
  check('the engine\'s data is not its code', before(edit('engine/data/x.json', 'x', 'y'), 's18'), (o) => !o.includes('already has'));
  put('engine/elig.ts', 'export const f = (r, n) => (1 - Math.pow(1 + r, -n)) / r;');
  check('a new copy in the engine is named after the edit', run(edit('engine/elig.ts', '', 'x'), 'log-both.jsonl', 's19'), (o) => o.includes('engine/elig.ts now matches The loan factor'));

  fs.rmSync(dir, { recursive: true, force: true });
  forget();
  const bad = cases.filter((c) => !c.ok);
  for (const c of bad) console.log(`FAIL ${c.name}: ${JSON.stringify(c.got)}`);
  console.log(`twins hook self-test: ${cases.length - bad.length} of ${cases.length} cases, ${bad.length} failed`);
  return bad.length;
}

async function main() {
  if (process.argv.includes('--self-test')) { process.exitCode = selfTest() ? 1 : 0; return; }
  try {
    let raw = '';
    for await (const chunk of process.stdin) raw += chunk;
    const input = JSON.parse(raw), root = process.env.CLAUDE_PROJECT_DIR || input.cwd || path.resolve(HERE, '../..');
    const id = String(input.session_id || 'none').replace(/[^\w-]/g, '');
    const said = respond(input, { root, stateFile: path.join(os.tmpdir(), `twins-hook-${id}.json`) });
    if (said) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: input.hook_event_name === 'PreToolUse' ? 'PreToolUse' : 'PostToolUse', additionalContext: said } }));
  } catch { /* never fail the session */ }
}

main();
