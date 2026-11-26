// The film skills' door here (F-2 point 1). The studio's hook (rsplenum/video-studio
// `.claude/hooks/skills-first.mjs`, its cases in the studio's `npm test`) stops the first edit of a film's files in a
// session that has not loaded motion-craft, open-and-close and bold-variants. A session started in Finance_tools edits
// the studio under this repo's hooks, so this door runs the studio's own: the studio is the folder above the edited
// file that holds `studio.mjs`. A studio without the hook (an old branch) is let through.
//   --self-test  its cases, run by `npm run verify`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

/** The hook's stdout for this call: the studio hook's answer, or '' to let it through. */
export function run(raw) {
  const hook = JSON.parse(raw), file = hook.tool_input?.file_path;
  if (!file) return '';
  let dir = path.dirname(path.resolve(hook.cwd || process.cwd(), file));
  while (!fs.existsSync(path.join(dir, 'studio.mjs'))) {
    if (path.dirname(dir) === dir) return '';
    dir = path.dirname(dir);
  }
  const gate = path.join(dir, '.claude', 'hooks', 'skills-first.mjs');
  if (!fs.existsSync(gate)) return '';
  return spawnSync(process.execPath, [gate], { input: raw, encoding: 'utf8', timeout: 8000 }).stdout ?? '';
}

function selfTest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skills-door-'));
  const put = (p, t) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), t); };
  put('studio/studio.mjs', ''); put('old/studio.mjs', '');
  put('studio/.claude/hooks/skills-first.mjs', 'let r="";process.stdin.on("data",d=>r+=d).on("end",()=>process.stdout.write(JSON.parse(r).tool_input.file_path.includes("scenes")?"the studio hook":""))');
  const r = (file, cwd = root) => run(JSON.stringify({ tool_input: { file_path: file }, cwd }));
  const cases = [
    ['a scene in the studio goes to its hook', r(`${root}/studio/scenes/a/demos.mjs`), 'the studio hook'],
    ['a relative path from the studio goes to its hook', r('scenes/a/demos.mjs', `${root}/studio`), 'the studio hook'],
    ['the studio hook lets other files through', r(`${root}/studio/test/a.test.mjs`), ''],
    ['a studio without the hook lets it through', r(`${root}/old/scenes/a.mjs`), ''],
    ['a file of this repo is never the studio\'s', r(`${root}/site/src/a.tsx`), ''],
    ['no file, nothing to stop', run(JSON.stringify({ tool_input: {} })), ''],
  ];
  fs.rmSync(root, { recursive: true, force: true });
  const bad = cases.filter(([, got, want]) => got !== want);
  for (const [name, got] of bad) console.log(`FAIL ${name}: ${got || '(passed)'}`);
  console.log(`film skills door: ${cases.length - bad.length} of ${cases.length} cases`);
  process.exit(bad.length ? 1 : 0);
}

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  process.stdout.write(run(raw));
}

if (process.argv.includes('--self-test')) selfTest();
else main().catch(() => {});
