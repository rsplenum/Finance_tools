// TypeScript only (D-TECH-120; Rahul, 29-11-2026: "Keep everything in typescript? No shortcuts." and "We decided
// that it's better to just keep typescript... why are they automatically generating python code"). Before a tool
// call (PreToolUse), it refuses:
//   a Bash command that runs or installs Python: python, python3, pip, pipx, uv, poetry, conda, jupyter, ipython,
//              by name or path, at the start of a line or after ; & | ( $( or `sh -c "`, or a .py run by path
//              (not after a backtick: Markdown in a doc being written quotes commands that way);
//   a write    an Edit, Write, MultiEdit or NotebookEdit of a Python file (.py, .pyw, .pyi, .ipynb, requirements*.txt,
//              pyproject.toml, Pipfile, setup.cfg), or of a file whose first line is a Python shebang; a shell
//              redirect, tee, cp or mv that makes a Python file.
// Single-quoted text and heredoc bodies are read as text (a grep pattern, a node -e script, a doc), an sh -c script
// as a command. Reading, searching, `git rm` and `git log` of a Python file pass, so an old one can still be read and removed.
//   --tracked    fails on a tracked Python file outside KEPT (and LEFT, empty since TS1, docs/rows/TS1.md); run by verify.
//   --self-test  its cases, run by `npm run verify`.
// It reads the hook's JSON on stdin, prints nothing unless it refuses, and any error lets the call through.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** The Python files still on main, each to be ported and deleted. Empty since TS1 (29-11-2026): the eligibility model
 *  became tests/eligibility-twin.ts (ELIG2), the two design reviews' build.py scripts/mockup-build.mjs. Never grows. */
export const LEFT = [];
/** The finance-expert skill as published, kept whole on Rahul's word (09-12-2026: "get the whole skill even the python
 *  files"): stored with the skill, never run here; running them is still refused. */
const FINANCE_EXPERT = ['scripts/audit_ledger.py', 'scripts/money_lint.py', 'tests/fixtures/lint_bad.py', 'tests/fixtures/lint_good.py']
  .map((f) => `.claude/skills/finance-expert/${f}`);
/** The one Python kept, on Rahul's word (29-11-2026: "Python's font tool (fontTools): Let's keep that but rest
 *  everything in typescript"): the font cut for the papers, with fontTools, in this file alone. */
export const KEPT = ['scripts/make-face.py', ...FINANCE_EXPERT];
const WHY = 'TypeScript only (D-TECH-120, CLAUDE.md rule 24): every script, check, second computation and tool is TypeScript or plain node, never Python; the one exception is cutting a font with fontTools in scripts/make-face.py.';
const ROUTES = 'Use node instead: a second computation in exact BigInt rationals (scripts/*.ts or *.mjs), OCR with tesseract.js, images with pngjs and pixelmatch, frames by seeking a <video> in Playwright. A font cut goes through scripts/make-face.py (a venv with only fonttools and brotli). No node route that works: say so to Rahul, never fall back to Python.';
const TOOL = String.raw`(?:python[\d.]*|pip[\d.]*|pipx|uvx?|poetry|conda|mamba|jupyter|ipython[\d.]*)`;
const PATH = String.raw`(?:["']?[\w./~\${}"'-]*/)?`;
const RUN = new RegExp(String.raw`(?:^|[;&|(\n]|\$\(|\b(?:sh|bash|zsh)\s+-c\s+['"]|\b(?:env|sudo|exec|time|nohup|xargs|command)\s+)\s*${PATH}(?:${TOOL}(?=$|[\s'";)|&])|[\w.-]+\.py(?=$|[\s'";)|&]))`, 'm');
/** The font cut's own commands, each a whole command between separators: a venv made, fonttools and brotli put in
 *  it and nothing else, make-face.py run, or fontTools' own tools by `python -m fontTools...`. */
const PKG = String.raw`(?:fonttools|brotli)(?:\[[\w,]+\])?`;
const FONT = new RegExp(String.raw`(^|[;&|(\n]|\$\()(\s*)${PATH}(?:${TOOL}["']?\s+(?:-I\s+)?(?:${PATH}make-face\.py\b|-m\s+venv\b|-m\s+fontTools\b)|${PATH}make-face\.py\b|pip[\d.]*["']?\s+install\s+(?:(?:-q|--quiet|-U|--upgrade)\s+)*${PKG}(?:\s+${PKG})*(?=\s*(?:$|[;&|)\n])))[^;&|\n)]*`, 'gm');
const font = (c) => c.replace(FONT, '$1$2:');
const FILE = /(?:\.(?:py|pyw|pyi|ipynb)|(?:^|\/)(?:requirements[\w.-]*\.txt|pyproject\.toml|Pipfile(?:\.lock)?|setup\.cfg))$/;
const SHEBANG = /^#!.*\bpython/;
const WRITES = /(?:>>?|\btee\s+(?:-a\s+)?)\s*['"]?[\w./~-]*\.(?:py|pyw|pyi|ipynb)\b|\b(?:cp|mv)\s+[^;&|\n]*\.(?:py|pyw|ipynb)['"]?(?=\s*(?:$|[;&|\n]))/m;
const HEREDOC = /<<-?\s*(['"]?)([\w-]+)\1([^\n]*)\n[\s\S]*?\n[ \t]*\2[ \t]*(?=\n|$)/g;

/** What the shell itself runs: the command with its single-quoted text and heredoc bodies taken out (a grep pattern,
 *  a node -e script, a doc written by cat say "python" without running it), and each sh -c script, read the same way. */
export function bare(command) {
  const inner = [...command.matchAll(/\b(?:sh|bash|zsh)\s+-c\s+(['"])([\s\S]*?)\1/g)].flatMap((m) => bare(m[2]));
  return [command.replace(HEREDOC, '<<$2$3').replace(/'[^']*'/g, "''"), ...inner];
}

const deny = (reason) => JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } });

/** The hook's stdout for this call: a refusal, or '' to let it through. */
export function run(raw) {
  const { tool_name: tool = '', tool_input: input = {} } = JSON.parse(raw);
  if (tool === 'Bash') {
    const command = String(input.command ?? '');
    const [outer, ...inner] = bare(command);
    if (WRITES.test(outer)) return deny(`${WHY} This command writes a Python file. ${ROUTES}`);
    return [outer, ...inner].some((c) => RUN.test(font(c))) ? deny(`${WHY} This command runs or installs Python. ${ROUTES}`) : '';
  }
  if (/^(?:Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) {
    const file = String(input.file_path ?? input.notebook_path ?? '');
    const text = String(input.content ?? input.new_string ?? '');
    if (KEPT.some((k) => file === k || file.endsWith(`/${k}`))) return '';
    if (FILE.test(file)) return deny(`${WHY} ${file} is a Python file. ${ROUTES}`);
    if (SHEBANG.test(text)) return deny(`${WHY} ${file} starts with a Python shebang. ${ROUTES}`);
  }
  return '';
}

/** Tracked Python files outside LEFT and KEPT. */
export function stray(files) {
  return files.filter((f) => FILE.test(f) && !LEFT.includes(f) && !KEPT.includes(f));
}

function tracked() {
  const out = spawnSync('git', ['-C', ROOT, 'ls-files'], { encoding: 'utf8' });
  if (out.status !== 0) { console.log('no python: git ls-files failed'); process.exit(1); }
  const bad = stray(out.stdout.split('\n').filter(Boolean));
  for (const f of bad) console.log(`FAIL ${f}: a Python file (D-TECH-120). Write it in TypeScript and delete it.`);
  console.log(`no python: ${bad.length ? `${bad.length} Python files` : 'none'} beyond the font cut kept${LEFT.length ? ` and ${LEFT.length} left to port` : ''}`);
  process.exit(bad.length ? 1 : 0);
}

function selfTest() {
  const bash = (command) => run(JSON.stringify({ tool_name: 'Bash', tool_input: { command } }));
  const put = (tool, input) => run(JSON.stringify({ tool_name: tool, tool_input: input }));
  const stop = [
    ['python3 runs', bash('python3 scripts/x.py')],
    ['python -c runs', bash('python -c "print(1)"')],
    ['a heredoc to python', bash("cd /tmp && python3 - <<'EOF'\nprint(1)\nEOF")],
    ['python by path', bash('/usr/bin/python3 -I a.py')],
    ['a venv python', bash('./venv/bin/python a.py')],
    ['pip install', bash('pip install pillow')],
    ['sudo pip3', bash('sudo pip3 install x')],
    ['a module run', bash('python3 -m http.server')],
    ['uv run', bash('uv run tool.py')],
    ['inside sh -c', bash('bash -c "python3 x.py"')],
    ['after a pipe', bash('node a.mjs | python3 -c "import sys"')],
    ['in $( )', bash('X=$(python3 -c "print(2)")')],
    ['by env', bash('env python3 a.py')],
    ['a .py run by path', bash('./scripts/model.py')],
    ['on a later line', bash('cd x\npython3 a.py')],
    ['a venv python by a variable', bash('"$S/venv/bin/python" x.py')],
    ['another package beside fonttools', bash('pip install fonttools numpy')],
    ['a second command after the font cut', bash('python3 -I scripts/make-face.py; python3 x.py')],
    ['python -c naming fontTools', bash('python3 -c "import fontTools"')],
    ['another .py beside the font cut', put('Write', { file_path: 'scripts/make-face2.py', content: '' })],
    ['jupyter', bash('jupyter nbconvert a.ipynb')],
    ['a .py written by a heredoc', bash("cat > /tmp/a.py <<'EOF'\nprint(1)\nEOF")],
    ['a .py appended to', bash('echo x >> s.py')],
    ['a .py by tee', bash('node a.mjs | tee out.py')],
    ['a .py by cp', bash('cp a.ts b.py')],
    ['inside sh -c in single quotes', bash("bash -c 'python3 x.py'")],
    ['a heredoc piped to python', bash('cat <<EOF | python3\nprint(1)\nEOF')],
    ['a .py written', put('Write', { file_path: '/tmp/scratch/check.py', content: 'print(1)' })],
    ['a .py edited', put('Edit', { file_path: 'scripts/model.py', old_string: 'a', new_string: 'b' })],
    ['a notebook', put('NotebookEdit', { notebook_path: 'a.ipynb', new_source: 'x' })],
    ['requirements', put('Write', { file_path: 'requirements.txt', content: 'fonttools' })],
    ['pyproject', put('Write', { file_path: 'tools/pyproject.toml', content: '' })],
    ['a shebang', put('Write', { file_path: 'scripts/check', content: '#!/usr/bin/env python3\nprint(1)' })],
  ];
  const pass = [
    ['a grep for the word', bash("grep -rn -i 'python' docs/ | head")],
    ['git rm of a .py', bash('git rm scripts/make-face.py')],
    ['git log of a .py', bash('git log --oneline -- scripts/model.py')],
    ['reading a .py', bash('git show HEAD~1:scripts/model.py | head -40')],
    ['an echo naming it', bash('echo "no python here"')],
    ['node', bash('node scripts/twins.mjs && npm run verify -- --quick')],
    ['a word ending in a tool name', bash('npm run typecheck; ./scripts/hipster.sh')],
    ['a doc quoting a command in backticks', bash("node -e 'edit(\"make a venv (\x60pip install fonttools\x60)\")'")],
    ['a grep alternation in quotes', bash("grep -n -i 'python\\|venv\\|pip ' docs/GOTCHAS.md")],
    ['an ERE in quotes', bash("grep -E 'python|pip' x")],
    ['a doc written by a heredoc', bash("cat > notes.md <<'EOF'\npython3 x.py\npip install y\nEOF")],
    ['a .py moved away', bash('git mv scripts/a.py /tmp/ && ls')],
    ['the font cut: a venv', bash('python3 -m venv "$S/fontenv"')],
    ['the font cut: fonttools and brotli in it', bash('"$S/fontenv/bin/pip" install -q fonttools brotli')],
    ['the font cut: pip install of fonttools[woff]', bash('pip install fonttools[woff]')],
    ['the font cut run', bash('cd /home/user/Finance_tools && "$S/fontenv/bin/python" -I scripts/make-face.py --check')],
    ['the font cut run by path', bash('./scripts/make-face.py')],
    ['fontTools by -m', bash('python3 -m fontTools.subset a.ttf --flavor=woff2')],
    ['the font cut edited', put('Edit', { file_path: '/home/user/Finance_tools/scripts/make-face.py', old_string: 'a', new_string: 'b' })],
    ['a TypeScript file', put('Write', { file_path: 'scripts/dscr8-hand.ts', content: '// the hand check' })],
    ['a doc naming Python', put('Edit', { file_path: 'docs/GOTCHAS.md', old_string: 'a', new_string: 'never Python (D-TECH-120)' })],
    ['a read', put('Read', { file_path: 'scripts/make-face.py' })],
  ];
  const strays = stray(['scripts/make-face.py', 'scripts/new.py', 'site/src/a.ts', 'x/requirements.txt']);
  const cases = [
    ...stop.map(([name, got]) => [`stops: ${name}`, /"permissionDecision":"deny"/.test(got)]),
    ...pass.map(([name, got]) => [`passes: ${name}`, got === '']),
    ['a tracked .py beyond LEFT and KEPT fails, the font cut passes', strays.join() === 'scripts/new.py,x/requirements.txt'],
    ['nothing is left to port (TS1)', LEFT.length === 0],
    ['the old ports fail if they come back', stray(['docs/design-reviews/2026-10-27-loop1/build.py', 'scripts/eligibility-model.py']).length === 2],
  ];
  const bad = cases.filter(([, ok]) => !ok);
  for (const [name] of bad) console.log(`FAIL ${name}`);
  console.log(`no python: ${cases.length - bad.length} of ${cases.length} cases`);
  process.exit(bad.length ? 1 : 0);
}

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  process.stdout.write(run(raw));
}

if (process.argv.includes('--self-test')) selfTest();
else if (process.argv.includes('--tracked')) tracked();
else main().catch(() => {});
