// After an Edit or Write (PostToolUse), two reminders, each once a session (TWIN1, HOOK1):
//   the map   when the edit touches a part (docs/twins.json): "<part> is also in: a, b, c", so the fix reaches every
//             place on its row before the point is called done (take-a-review, step 4). An Edit counts when its old or
//             new text matches one of the part's signatures; a Write counts for every part on the file's rows. A file
//             under site/src that matches a part but is not on its row is named too, before `npm run twins` fails.
//   the skills  a page (site/src/**/*.tsx) or a page model without show-dont-tell and smooth-flow loaded; engine/**
//             without money-maths-checks and loan-cash-model; a paper (site/src/doc/**, */document.ts) without
//             lender-documents. Loaded means a Skill call, a /command or a read of its SKILL.md in the transcript.
//   --self-test  its cases on sample inputs, run by `npm run verify`.
// It reads the hook's JSON on stdin, keeps what it said in a file in the temp directory keyed by the session, prints
// nothing unless it has something to say, never blocks and never fails the session: any error ends it silently.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anchor, strip } from '../../scripts/twins.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MAP = 'docs/twins.json';
const SHOWN = 12; // places named in one line; the rest are counted and left to the map

const PAGE = /^site\/src\/.+\.tsx$|^site\/src\/.+\/(model|worked|plan-state)\.ts$|^site\/src\/[a-z-]+-model\.ts$/;
const PAPER = /^site\/src\/doc\/|^site\/src\/.+\/([a-z-]+-)?document\.ts$/;
const NEEDS = [
  { when: (f) => PAGE.test(f), skills: ['show-dont-tell', 'smooth-flow'], why: 'a page' },
  { when: (f) => f.startsWith('engine/'), skills: ['money-maths-checks', 'loan-cash-model'], why: 'the engine' },
  { when: (f) => PAPER.test(f), skills: ['lender-documents'], why: 'a paper' },
];

const short = (f) => f.replace(/^site\/src\//, '');
const regexes = (p) => p.signatures.map((s) => { try { return new RegExp(s); } catch { return null; } }).filter(Boolean);

function editedText(tool, input) {
  if (tool === 'Write') return null; // the whole file
  const edits = Array.isArray(input.edits) ? input.edits : [input];
  return strip(edits.map((e) => `${e.old_string ?? ''}\n${e.new_string ?? ''}`).join('\n'));
}

// The map's lines for this edit: the parts it touches that were not named yet this session.
function mapLines(root, file, tool, input, told) {
  let map;
  try { map = JSON.parse(fs.readFileSync(path.join(root, MAP), 'utf8')); } catch { return []; }
  const text = editedText(tool, input), lines = [];
  let whole = null;
  for (const p of map.parts ?? []) {
    if (told.has(p.id)) continue;
    const sigs = regexes(p), mine = p.places?.some((x) => x.file === file);
    const hit = text === null || sigs.some((r) => r.test(text));
    if (mine && hit) {
      const others = p.places.filter((x) => x.file !== file);
      const named = others.slice(0, SHOWN).map((x) => `${short(x.file)} (${x.kind}, ${x.where})`);
      const more = others.length > SHOWN ? `, and ${others.length - SHOWN} more` : '';
      lines.push(`${p.name} is also in: ${named.join('; ')}${more}. Fix every place on its row before calling the point done: docs/TWINS.md#${anchor(p.name)}.`);
      told.add(p.id);
    } else if (!mine && file.startsWith('site/src/') && !(p.skip ?? []).some((x) => x.file === file)) {
      whole ??= (() => { try { return strip(fs.readFileSync(path.join(root, file), 'utf8')); } catch { return ''; } })();
      if (sigs.some((r) => r.test(whole))) {
        lines.push(`${short(file)} now matches ${p.name} but is not on its row: add it to ${MAP} (shared or copy, with where) and run npm run twins.`);
        told.add(p.id);
      }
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
  const told = new Set(state.told);
  const lines = [...mapLines(root, file, input.tool_name, input.tool_input, told), ...skillLines(file, input.transcript_path, told)];
  if (told.size !== state.told.length) fs.writeFileSync(stateFile, JSON.stringify({ told: [...told] }));
  return lines.length ? lines.join('\n') : null;
}

function selfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twins-hook-')), cases = [];
  const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); };
  put(MAP, JSON.stringify({ parts: [
    { id: 'v', name: 'The verdict', signatures: ['<Verdict\\b'], places: [
      { file: 'site/src/fields.tsx', kind: 'part', where: 'the part' }, { file: 'site/src/a/Page.tsx', kind: 'shared', where: 'tool A' },
      { file: 'site/src/b/Page.tsx', kind: 'copy', where: 'tool B' }] },
    { id: 'm', name: 'Motion', signatures: ['data-settle'], places: [{ file: 'site/src/look.ts', kind: 'part', where: 'the part' }] }] }));
  put('site/src/c/New.tsx', 'export const X = () => <div data-settle />;');
  put('log-none.jsonl', '{"type":"user","message":{"content":"start"}}\n');
  put('log-both.jsonl', '{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"show-dont-tell"}}]}}\n'
    + '{"type":"user","message":{"content":"<command-name>/smooth-flow</command-name>"}}\n');
  let n = 0;
  const run = (o, log = 'log-none.jsonl', state = `s${n}`) => respond({ tool_name: 'Edit', transcript_path: path.join(dir, log), ...o },
    { root: dir, stateFile: path.join(dir, `${state}.json`) }) ?? '';
  const check = (name, got, want) => cases.push({ name, ok: want(got), got });
  const edit = (file, old_string, new_string) => ({ tool_input: { file_path: path.join(dir, file), old_string, new_string } });

  n = 1;
  let out = run(edit('site/src/a/Page.tsx', 'x', '<Verdict text="Met" />'), 'log-both.jsonl');
  check('an edit to a part names its other places', out, (o) => o.includes('The verdict is also in: fields.tsx (part, the part); b/Page.tsx (copy, tool B)') && o.includes('#the-verdict'));
  check('a page with both skills loaded gets no skill line', out, (o) => !o.includes('not loaded'));
  out = run(edit('site/src/a/Page.tsx', 'y', '<Verdict text="Missed" />'), 'log-both.jsonl');
  check('the same part is named once a session', out, (o) => o === '');
  n = 2;
  check('an edit away from the part says nothing of it', run(edit('site/src/a/Page.tsx', 'a', 'b'), 'log-both.jsonl'), (o) => o === '');
  check('a Write names every part on the file', run({ tool_name: 'Write', tool_input: { file_path: path.join(dir, 'site/src/b/Page.tsx'), content: '' } }, 'log-both.jsonl', 's3'), (o) => o.includes('The verdict is also in'));
  check('a new file that matches a part is named', run(edit('site/src/c/New.tsx', '', 'data-settle'), 'log-both.jsonl', 's4'), (o) => o.includes('c/New.tsx now matches Motion but is not on its row'));
  out = run(edit('site/src/c/New.tsx', '', 'x'), 'log-none.jsonl', 's5');
  check('a page without its skills is reminded of both', out, (o) => o.includes('show-dont-tell and smooth-flow are not loaded'));
  check('the skill reminder comes once a session', run(edit('site/src/a/Page.tsx', '', 'x'), 'log-none.jsonl', 's5'), (o) => !o.includes('not loaded'));
  check('the engine wants the maths skills', run(edit('engine/dscr.ts', '', 'x'), 'log-none.jsonl', 's6'), (o) => o.includes('money-maths-checks and loan-cash-model are not loaded'));
  check('a paper wants lender-documents', run(edit('site/src/dscr/document.ts', '', 'x'), 'log-none.jsonl', 's7'), (o) => o.includes('lender-documents is not loaded'));
  check('a file outside the project says nothing', run(edit('../elsewhere.tsx', '', '<Verdict />'), 'log-none.jsonl', 's8'), (o) => o === '');
  check('docs say nothing', run(edit('docs/HANDOFF.md', '', 'x'), 'log-none.jsonl', 's9'), (o) => o === '');

  fs.rmSync(dir, { recursive: true, force: true });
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
    if (said) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: said } }));
  } catch { /* never fail the session */ }
}

main();
