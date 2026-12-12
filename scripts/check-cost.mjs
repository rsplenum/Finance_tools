// Tokens and time spent on checks across every Claude Code transcript of this project.
// Each assistant API call (deduped by message id) is one step; a step is "check" when a tool it calls runs or reads a check.
// Cost units: fresh input 1, cache write 1.25 (5 min) / 2 (1 h), cache read 0.1, output 5 (same as session-cost.mjs).
// Time: model time (previous line -> assistant line) + tool time (assistant line -> its tool_result); gaps over IDLE are
// the owner away and left out. A background check's wait: the gap before its <task-notification>, if the session was idle.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const DIR = process.argv[2];
const IDLE = 15 * 60e3;
const RUN = /\bnpm run (-s )?(verify|ship|test\b|typecheck|check:site|sim\b|test:docs|journeys|walk|rahul-walk|design-review|load\b|look\b|prove)|\bvitest\b|site-check\.mjs|design-checks|wizard-checks|\btsc\b.*--noEmit|node scripts\/(verify|ship|site-check|doc-ids|twins\.mjs --check|rules-doc\.mjs --check)|--self-test/;
const CI = /gh api[^\n]*(actions\/|check-runs|check-suites|\/jobs|\/logs|\/statuses|commits\/[^/\s]+\/status)/;
const READ = /site-check|verify-last|\.site-check|verify\.log|check\.log|vitest|ci-?log|job\d*\.log/i;
const CHECK_CODE = /^(tests\/|scripts\/(site-check|design-checks|wizard-checks|forbidden-checks|verify|ship|site-pages|test-pick)\.mjs|scripts\/load-baseline\.json|\.github\/workflows\/)/;

function kind(tu) {
  const i = tu.input ?? {};
  const cmd = i.command ?? '';
  if (tu.name === 'Bash') {
    if (CI.test(cmd)) return 'ci';
    if (RUN.test(cmd)) return 'run';
    if (/\b(tail|cat|grep|sed|head|less)\b/.test(cmd) && READ.test(cmd)) return 'run';
    if (/^\s*sleep\b|until .*sleep/.test(cmd)) return 'wait';
    return null;
  }
  if (tu.name === 'Monitor' || tu.name === 'ScheduleWakeup') return 'wait';
  if (tu.name === 'Read' && READ.test(i.file_path ?? '')) return 'run';
  if (/subscribe_pr_activity|TaskOutput|BashOutput/.test(tu.name)) return 'wait';
  if (tu.name === 'Edit' || tu.name === 'Write' || tu.name === 'MultiEdit') {
    const f = path.relative('/home/user/Finance_tools', i.file_path ?? '');
    if (CHECK_CODE.test(f)) return 'code';
  }
  return null;
}

const K = ['run', 'ci', 'wait', 'code', 'work'];
const zero = () => Object.fromEntries(K.map((k) => [k, { steps: 0, cost: 0, ms: 0, carry: 0 }]));
const total = { main: zero(), agent: zero() };
let idleMs = 0, sessions = 0, compactions = 0, waitBg = 0;
const perDay = {};

async function one(file, side) {
  const steps = new Map(); // message id -> step
  const order = [];
  const toolStep = new Map(); // tool_use_id -> step
  const bgTask = new Map(); // background task id -> kind
  let prevTs = null;
  const tally = total[side];
  for await (const line of readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity })) {
    let o; try { o = JSON.parse(line); } catch { continue; }
    const ts = Date.parse(o.timestamp) || null;
    if (o.type === 'system' && o.subtype === 'compact_boundary') { order.push({ compact: true }); compactions++; }
    if (o.type === 'assistant' && o.message?.id) {
      let s = steps.get(o.message.id);
      if (!s) {
        s = { kinds: new Set(), cost: 0, ms: 0, ts, result: 0 };
        const u = o.message.usage ?? {};
        const w1h = u.cache_creation?.ephemeral_1h_input_tokens ?? 0;
        const w5 = (u.cache_creation_input_tokens ?? 0) - w1h;
        s.cost = (u.input_tokens ?? 0) + 1.25 * w5 + 2 * w1h + 0.1 * (u.cache_read_input_tokens ?? 0) + 5 * (u.output_tokens ?? 0);
        if (prevTs && ts && ts - prevTs < IDLE) s.ms += ts - prevTs; else if (prevTs && ts) idleMs += ts - prevTs;
        steps.set(o.message.id, s); order.push(s);
      }
      for (const b of o.message.content ?? []) if (b.type === 'tool_use') {
        const k = kind(b); if (k) s.kinds.add(k);
        toolStep.set(b.id, s);
        if (b.input?.run_in_background) s.bg = k;
      }
    }
    if (o.type === 'user') {
      const c = o.message?.content;
      const text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((b) => (typeof b.content === 'string' ? b.content : b.text ?? JSON.stringify(b.content ?? ''))).join('') : '';
      if (Array.isArray(c)) for (const b of c) if (b.type === 'tool_result') {
        const s = toolStep.get(b.tool_use_id);
        if (s && ts && s.ts && ts - s.ts < IDLE * 4) s.ms += ts - s.ts;
        if (s) { s.result += (typeof b.content === 'string' ? b.content.length : JSON.stringify(b.content ?? '').length); const m = /background with ID: (\w+)/.exec(typeof b.content === 'string' ? b.content : JSON.stringify(b.content)); if (m && s.bg) bgTask.set(m[1], s.bg); }
      }
      const n = /<task-notification>[\s\S]*?<task-id>(\w+)<\/task-id>/.exec(text);
      if (n && bgTask.has(n[1]) && prevTs && ts && ts - prevTs > 30e3 && ts - prevTs < IDLE * 4) { tally[bgTask.get(n[1])].ms += ts - prevTs; waitBg += ts - prevTs; }
      if (/<event source="github"/.test(text) && prevTs && ts && ts - prevTs > 30e3 && ts - prevTs < IDLE * 4) { tally.ci.ms += ts - prevTs; }
    }
    if (ts) prevTs = ts;
  }
  // carry: a check's tool result stays in the context, re-read at 0.1 a token by every later step until a compaction
  for (let i = 0; i < order.length; i++) {
    const s = order[i]; if (s.compact) continue;
    const k = ['run', 'ci', 'wait', 'code'].find((x) => s.kinds.has(x)) ?? 'work';
    tally[k].steps++; tally[k].cost += s.cost; tally[k].ms += s.ms;
    if (k !== 'work' && k !== 'code' && s.result) {
      let later = 0; for (let j = i + 1; j < order.length && !order[j].compact; j++) later++;
      tally[k].carry += (s.result / 2.3) * 0.1 * later;
    }
    if (side === 'main' && s.ts) { const d = new Date(s.ts).toISOString().slice(0, 10); perDay[d] ??= { check: 0, all: 0 }; perDay[d].all += s.cost; if (k !== 'work') perDay[d].check += s.cost; }
  }
}

for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.jsonl'))) { sessions++; await one(path.join(DIR, f), 'main'); }
for (const d of fs.readdirSync(DIR)) {
  const sub = path.join(DIR, d, 'subagents');
  if (fs.existsSync(sub)) for (const f of fs.readdirSync(sub).filter((f) => f.endsWith('.jsonl'))) await one(path.join(sub, f), 'agent');
}
const show = (t) => {
  const all = K.reduce((a, k) => ({ steps: a.steps + t[k].steps, cost: a.cost + t[k].cost, ms: a.ms + t[k].ms }), { steps: 0, cost: 0, ms: 0 });
  for (const k of K) console.log(`  ${k.padEnd(5)} steps ${String(t[k].steps).padStart(6)} (${(100 * t[k].steps / all.steps).toFixed(1)}%)  cost ${(t[k].cost / 1e6).toFixed(1)}M (${(100 * t[k].cost / all.cost).toFixed(1)}%)  carry ${(t[k].carry / 1e6).toFixed(1)}M  hours ${(t[k].ms / 3.6e6).toFixed(1)} (${(100 * t[k].ms / all.ms).toFixed(1)}%)`);
  console.log(`  all   steps ${all.steps}  cost ${(all.cost / 1e6).toFixed(1)}M  hours ${(all.ms / 3.6e6).toFixed(1)}`);
};
console.log(`${sessions} sessions, ${compactions} compactions; idle gaps left out ${(idleMs / 3.6e6).toFixed(0)} h; background check waits ${(waitBg / 3.6e6).toFixed(1)} h`);
console.log('main conversations:'); show(total.main);
console.log('agents:'); show(total.agent);
console.log('per day, check share of main cost:', Object.entries(perDay).sort().map(([d, v]) => `${d.slice(5)} ${(100 * v.check / v.all).toFixed(0)}%`).join(', '));
