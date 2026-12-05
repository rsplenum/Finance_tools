// The session guard (D-TECH-62). Before this conversation starts another cloud session (create_session), it stops
// the call when the row in the new session's title already has a session:
//   - a branch for the row is on GitHub (`sec1`, `sec1-worker`, `num1-numbering`): a session claimed it;
//   - this container started a session for the same row in the last 12 hours;
//   - a session was started here in the last 3 hours: one row runs at a time (D-TECH-70).
// `[owner-ok]` in the title lets the call through when the owner asked for it. A title with no row (an errand) passes.
// Whatever the title, it also stops a session started without what it needs (`kit`): an effort on every session, at
// least its row's in docs/HANDOFF.md (Extra is xhigh), and for a film add_repo pre-approved to attach video-studio.
//   --self-test  its cases, run by `npm run verify`.
// It reads the hook's JSON on stdin and never fails the session: any error lets the call through silently.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const HOUR = 3600e3;
const LEDGER = path.join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), '.claude', 'sessions-started.json');

export function rowOf(title = '', prompt = '') {
  const m = /\b([A-Z]{2,8}\d+[a-z]?)\b/.exec(title) || /\b([A-Z]{2,8}\d+[a-z]?):/.exec(prompt);
  return m ? m[1] : null;
}

const RANK = { low: 0, medium: 1, high: 2, xhigh: 3, max: 4 };
const ADD_REPO = /^mcp__claude[-_]code[-_]remote__add_repo$/i;
const KIT = 'A session gets all it needs before it starts (Rahul, 27-11-2026): its row\'s effort, every tool it must call pre-approved in extra_allowed_tools, and its row\'s plan and the kit of docs/LANES.md in the prompt; three run at a time; it reports to this session and starts none of its own.';

/** Each handoff row's effort: `xhigh` for an Extra row, `high` for a high one (docs/HANDOFF.md, "the effort (high unless Extra)"). */
export function effortsOf(handoff = '') {
  const map = {};
  for (const line of handoff.split('\n')) {
    const cells = line.split('|');
    if (cells.length < 5 || !/\d/.test(cells[1])) continue;
    const want = /\bExtra\b/.test(cells[3]) ? 'xhigh' : /\bhigh\b/.test(cells[3]) ? 'high' : null;
    if (want) for (const id of cells[1].match(/\b[A-Z]{1,8}\d+[a-z]?\b/g) ?? []) map[id] = want;
  }
  return map;
}

/** What the new session lacks to do its work well, or null: an effort (its row's, for a row), and for a film the studio. */
export function kit({ title = '', prompt = '', effort, extra_allowed_tools: tools = [] }, efforts) {
  const named = title.match(/\b[A-Z]{1,8}\d+[a-z]?\b/g) ?? [rowOf(title, prompt)];
  const rows = [...new Set(named)].filter((r) => r && efforts[r]);
  const need = rows.reduce((top, r) => (RANK[efforts[r]] > RANK[top] ? efforts[r] : top), 'low');
  if (!(effort in RANK)) return `Set effort on every session: ${rows.length ? `${rows.join(', ')} need ${need} (docs/HANDOFF.md)` : 'choose it from how hard the task is'}. ${KIT}`;
  if (RANK[effort] < RANK[need]) return `${rows.join(', ')} need effort ${need}, not ${effort} (docs/HANDOFF.md). ${KIT}`;
  if (/\b(FILM|HERO)\d|video-studio/.test(`${title} ${prompt}`) && !tools.some((t) => ADD_REPO.test(t))) return `A film session attaches video-studio: put add_repo and register_repo_root in extra_allowed_tools. ${KIT}`;
  return null;
}

/** The reason to stop the call, or null to let it through. */
export function decide({ title = '', prompt = '' }, branches, ledger, now) {
  if (title.includes('[owner-ok]')) return null;
  const row = rowOf(title, prompt);
  if (!row) return null;
  const id = row.toLowerCase();
  const claimed = branches.filter((b) => b === id || b.startsWith(`${id}-`));
  const rule = 'One session per row, one at a time (D-TECH-62, D-TECH-70). Tell the owner, and add [owner-ok] to the title only on their word.';
  if (claimed.length) return `${row} already has a branch on GitHub (${claimed.join(', ')}): a session owns it. Send that session a message or read its PR instead. ${rule}`;
  if (ledger.some((e) => e.row === row && now - e.at < 12 * HOUR)) return `${row} already got a session from here in the last 12 hours. ${rule}`;
  if (ledger.some((e) => now - e.at < 3 * HOUR)) return `A session was started from here in the last 3 hours; start the next once it has finished. ${rule}`;
  return null;
}

function remoteBranches() {
  const out = execFileSync('git', ['ls-remote', '--heads', 'origin'], { encoding: 'utf8', timeout: 8000, stdio: ['ignore', 'pipe', 'ignore'] });
  return out.split('\n').map((l) => l.split('refs/heads/')[1]).filter(Boolean).map((b) => b.toLowerCase());
}

function readLedger() {
  try { return JSON.parse(fs.readFileSync(LEDGER, 'utf8')); } catch { return []; }
}

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  const input = JSON.parse(raw).tool_input ?? {};
  const ledger = readLedger();
  const now = Date.now();
  let handoff = '';
  for (const f of ['HANDOFF.md', 'TODO.md']) try { handoff += fs.readFileSync(path.join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), 'docs', f), 'utf8'); } catch {}
  const reason = kit(input, effortsOf(handoff)) || decide(input, remoteBranches(), ledger, now);
  if (reason) {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } }));
    return;
  }
  const row = rowOf(input.title, input.prompt);
  if (row) fs.writeFileSync(LEDGER, JSON.stringify([...ledger.filter((e) => now - e.at < 24 * HOUR), { row, at: now }]) + '\n');
}

const EFF = { LIB2: 'xhigh', ELIG1: 'high', FILM1f: 'high' };

function selfTest() {
  const now = Date.now();
  const cases = [
    ['a claimed row stops', decide({ title: 'SEC1: harden the Worker' }, ['main', 'sec1-worker'], [], now), true],
    ['a branch only alike passes', decide({ title: 'SEC1: harden the Worker' }, ['sec10-x', 'trust1-marks'], [], now), false],
    ['a row from the prompt', decide({ title: 'Indian numbering', prompt: 'Budget S. NUM1: Indian numbering.' }, ['num1-numbering'], [], now), true],
    ['the same row twice from here', decide({ title: 'NUM1: numbering' }, [], [{ row: 'NUM1', at: now - HOUR }], now), true],
    ['the same row a day later', decide({ title: 'NUM1: numbering' }, [], [{ row: 'NUM1', at: now - 13 * HOUR }], now), false],
    ['a second at once', decide({ title: 'MAP1: the site map' }, [], [{ row: 'A1', at: now - HOUR }], now), true],
    ['the next once the last is done', decide({ title: 'MAP1: the site map' }, [], [{ row: 'A1', at: now - 4 * HOUR }], now), false],
    ['the owner\'s word', decide({ title: 'SEC1 again [owner-ok]' }, ['sec1'], [], now), false],
    ['an errand without a row', decide({ title: 'fetch the RBI pages' }, ['sec1'], [], now), false],
    ['the handoff\'s efforts read', JSON.stringify(effortsOf('| # | Deliverable | Budget | Prompt |\n| LIB2, PAY1 | x | L, Extra each; PAY1 M | p |\n| FILM1f | x | M, high | p |')) === '{"LIB2":"xhigh","PAY1":"xhigh","FILM1f":"high"}' ? null : 'misread', false],
    ['a session without an effort stops', kit({ title: 'fetch the RBI pages' }, EFF), true],
    ['an Extra row at high stops', kit({ title: '[owner-ok] LIB2 review', effort: 'high' }, EFF), true],
    ['an Extra row at xhigh passes', kit({ title: '[owner-ok] LIB2 review', effort: 'xhigh' }, EFF), false],
    ['the hardest row named sets the effort', kit({ title: 'ELIG1, then LIB2', effort: 'high' }, EFF), true],
    ['a row from the prompt', kit({ title: 'the eligibility page', prompt: 'ELIG1: build it', effort: 'medium' }, EFF), true],
    ['an errand at its own effort passes', kit({ title: 'fetch the RBI pages', effort: 'low' }, EFF), false],
    ['a film without add_repo stops', kit({ title: 'FILM1f review', effort: 'high' }, EFF), true],
    ['a film with add_repo passes', kit({ title: 'FILM1f review', effort: 'high', extra_allowed_tools: ['mcp__claude-code-remote__add_repo'] }, EFF), false],
  ];
  const bad = cases.filter(([, got, stop]) => Boolean(got) !== stop);
  for (const [name, got] of bad) console.log(`FAIL ${name}: ${got}`);
  console.log(`session guard: ${cases.length - bad.length} of ${cases.length} cases`);
  process.exit(bad.length ? 1 : 0);
}

if (process.argv.includes('--self-test')) selfTest();
else main().catch(() => {});
