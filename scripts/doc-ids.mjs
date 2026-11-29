/**
 * The shared notes stay whole when sessions run side by side (MERGE1, D-TECH-122). `.gitattributes` lets git merge
 * `docs/DECISIONS.md`, `docs/GOTCHAS.md`, `docs/BUDGETS.md` and `docs/HANDOFF-ARCHIVE.md` line by line (`merge=union`):
 * two sessions that each add lines get both, with no conflict to resolve. What union cannot see, this check does:
 *   - a decision number taken twice (two sessions each took the next free one; D-POL-29, D-POL-30 and D-TECH-120 were
 *     on main twice by 29-11-2026), across `docs/DECISIONS.md` and the retired entries in `docs/archive/`;
 *   - a trap's title twice in `docs/GOTCHAS.md` (both sides edited one bullet, so union kept both versions);
 *   - a conflict marker left in any tracked file.
 * It names the fix: the number merged later takes the next free one, and its mentions change with it.
 *   node scripts/doc-ids.mjs              the check (verify's instant tier and CI)
 *   node scripts/doc-ids.mjs --self-test  its cases
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DECISIONS = ['docs/DECISIONS.md', 'docs/archive/DECISIONS-RETIRED.md'];
const GOTCHAS = 'docs/GOTCHAS.md';
// Built, not typed, so this file never carries a marker at the start of a line itself.
const MARK = new RegExp(`^(${'<'.repeat(7)}|${'>'.repeat(7)})( |$)`);

/** Every key a file names more than once, with the lines it sits on. `files` is [{ name, text }]. */
function repeats(files, pattern) {
  const seen = new Map();
  for (const { name, text } of files) {
    text.split('\n').forEach((line, i) => {
      const m = line.match(pattern);
      if (m) seen.set(m[1], [...(seen.get(m[1]) ?? []), `${name}:${i + 1}`]);
    });
  }
  return [...seen].filter(([, at]) => at.length > 1);
}

/** The problems in the notes, each one line with its fix; `decisions` and `gotchas` are [{ name, text }], `marked` the
 * "file:line" of each conflict marker found. */
export function problems({ decisions, gotchas, marked = [] }) {
  const out = [];
  const top = new Map();
  for (const { text } of decisions) {
    for (const m of text.matchAll(/^\| D-([A-Z]+)-(\d+) \|/gm)) top.set(m[1], Math.max(top.get(m[1]) ?? 0, Number(m[2])));
  }
  for (const [id, at] of repeats(decisions, /^\| (D-[A-Z]+-\d+) \|/)) {
    const kind = id.split('-')[1];
    out.push(`${id} is taken twice (${at.join(', ')}): two sessions took the same number. Keep the one merged first; give the other D-${kind}-${top.get(kind) + 1}, the next free one, and change its mentions with it (git grep ${id}).`);
  }
  for (const [title, at] of repeats(gotchas, /^- \*\*(.+?)\*\*/)) {
    out.push(`The trap "${title}" is in ${GOTCHAS} twice (${at.join(', ')}): both sides of a merge changed it. Keep one, with what each added.`);
  }
  for (const at of marked) out.push(`A conflict marker is left at ${at}: finish that merge by hand.`);
  return out;
}

function read(name) {
  return { name, text: existsSync(`${ROOT}${name}`) ? readFileSync(`${ROOT}${name}`, 'utf8') : '' };
}

function markers() {
  try {
    const found = execFileSync('git', ['grep', '-nIE', MARK.source], { cwd: ROOT, encoding: 'utf8' });
    return found.trim().split('\n').map((l) => l.split(':').slice(0, 2).join(':'));
  } catch (e) {
    if (e.status === 1) return []; // git grep found nothing
    throw e;
  }
}

function selfTest() {
  const dec = (rows) => [{ name: 'D.md', text: rows.map((r) => `| ${r} | 28-11-2026 | **x** |`).join('\n') }];
  const cases = [
    ['no repeats', problems({ decisions: dec(['D-POL-1', 'D-POL-2', 'D-TECH-1']), gotchas: [] }).length, 0],
    ['a number twice, the next free named', problems({ decisions: dec(['D-POL-29', 'D-POL-31', 'D-POL-29']), gotchas: [] })[0]?.includes('give the other D-POL-32'), true],
    ['a number in the archive and the doc', problems({ decisions: [...dec(['D-UX-5']), { name: 'R.md', text: '| D-UX-5 | 1-1-2026 | **y** |' }], gotchas: [] }).length, 1],
    ['a mention is not a row', problems({ decisions: dec(['D-POL-1']).map((d) => ({ ...d, text: `${d.text}\nsee D-POL-1 |` })), gotchas: [] }).length, 0],
    ['a trap twice', problems({ decisions: [], gotchas: [{ name: 'G.md', text: '- **A trap** (x): one\n- **B** two\n- **A trap** (x): one, edited' }] }).length, 1],
    ['a marker', problems({ decisions: [], gotchas: [], marked: ['docs/HANDOFF.md:2'] })[0], 'A conflict marker is left at docs/HANDOFF.md:2: finish that merge by hand.'],
    ['the marker pattern', [`${'<'.repeat(7)} HEAD`, `${'>'.repeat(7)} main`, '=======', '<<<< not one'].map((l) => MARK.test(l)).join(), 'true,true,false,false'],
  ];
  let bad = 0;
  for (const [name, got, want] of cases) {
    if (got !== want) { bad++; console.log(`FAIL ${name}: got ${got}, want ${want}`); }
  }
  console.log(`doc ids self-test: ${cases.length - bad} of ${cases.length} pass`);
  process.exit(bad ? 1 : 0);
}

if (process.argv.includes('--self-test')) selfTest();
else {
  const found = problems({ decisions: DECISIONS.map(read), gotchas: [read(GOTCHAS)], marked: markers() });
  for (const p of found) console.log(p);
  console.log(`doc ids: ${found.length} problems`);
  process.exit(found.length ? 1 : 0);
}
