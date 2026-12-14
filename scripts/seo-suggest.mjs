// SEO0: Google's autocomplete for India for every seed in docs/seo/SEEDS.md,
// each seed alone and with a to z after it, written as docs/seo/autocomplete-<date>.txt
// in the same form as autocomplete-2026-10-20.txt: one line per seed, the part after
// the seed for a suggestion that starts with it, "~" before one that does not.
// Run: node scripts/seo-suggest.mjs [yyyy-mm-dd]   (host suggestqueries.google.com)
import { readFileSync, writeFileSync } from 'node:fs';

// No bank is named in this repo (tests/no-bank-name.test.ts, D-BIZ-01): a suggestion that names one keeps its place as "a bank".
const NAMES = readFileSync('tests/no-bank-name.test.ts', 'utf8').match(/const NAMES = String\.raw`([^`]+)`/)[1];
const BANK = new RegExp(`\\b(${NAMES})\\b`, 'gi');
const redact = (text) => {
  let out = text;
  for (let last = ''; last !== out; ) { last = out; out = out.replace(BANK, 'a bank').replace(/\b(a )+a bank\b/gi, 'a bank'); }
  return out;
};
if (process.argv[2] === '--redact') {
  for (const file of process.argv.slice(3)) writeFileSync(file, redact(readFileSync(file, 'utf8')));
  process.exit(0);
}
const date = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const seeds = readFileSync('docs/seo/SEEDS.md', 'utf8')
  .split('\n')
  .filter((l) => l.startsWith('- '))
  .flatMap((l) => l.slice(2).split(','))
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function suggest(q) {
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&gl=in&hl=en&q=${encodeURIComponent(q)}`;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) {
        const text = new TextDecoder('utf-8').decode(await r.arrayBuffer());
        return JSON.parse(text)[1];
      }
    } catch {}
    await sleep(1000 * 2 ** i);
  }
  throw new Error(`no answer for "${q}"`);
}

const lines = [];
for (const seed of seeds) {
  const found = new Set();
  for (const tail of ['', ...'abcdefghijklmnopqrstuvwxyz']) {
    for (const s of await suggest(tail ? `${seed} ${tail}` : `${seed} `)) found.add(s.toLowerCase().trim());
    await sleep(120);
  }
  found.delete(seed);
  const parts = [...found].map((s) => (s.startsWith(`${seed} `) ? s.slice(seed.length + 1) : `~${s}`));
  lines.push(`## ${seed} (${parts.length}): ${parts.join(' | ')}`);
  process.stdout.write(`${seed}: ${parts.length}\n`);
}
const head = `# Google autocomplete, India (gl=in, hl=en), read ${date} by scripts/seo-suggest.mjs\n# Each seed of docs/seo/SEEDS.md alone and with a to z after it; "~" marks a suggestion that does not start with the seed.\n`;
writeFileSync(`docs/seo/autocomplete-${date}.txt`, redact(head + lines.join('\n') + '\n'));
