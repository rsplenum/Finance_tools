/**
 * `npm run preflight -- <file> [<file> …]` (KEEP1; Rahul, 05-12-2026: "we can scan the map file and find out which files
 * should be touched … What will make them fail?"). Before the first edit, one screen for the files a change will touch:
 *   1. the map: each part of docs/twins.json those files hold, with every other file on its row (change them together);
 *   2. the tests to run while working, in seconds (scripts/test-pick.mjs), and the command;
 *   3. the pages CI's site check will open for them (scripts/site-pages.mjs), and the line to check one page here;
 *   4. the traps: each line of docs/GOTCHAS.md naming one of the files.
 * It reads only; it never fails.
 */
import { existsSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pagesFor } from './site-pages.mjs';
import { pickTests } from './test-pick.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), 'utf8') : '');

export function preflight(files, { map = JSON.parse(read('docs/twins.json') || '{"parts":[]}'), gotchas = read('docs/GOTCHAS.md'), pages = ALL, pick = pickTests } = {}) {
  const out = [];
  const parts = map.parts.filter((p) => p.places.some((x) => files.includes(x.file)));
  out.push(parts.length ? 'The map: change these with them, in the same commit' : 'The map: no part of docs/twins.json is in these files');
  for (const p of parts) out.push(`  ${p.name}: ${[...new Set(p.places.map((x) => x.file))].filter((f) => !files.includes(f)).join(', ') || '(only these files)'}`);
  const t = pick(files);
  out.push(t.all ? `Tests: every test (${t.why}): npm test` : t.related.length ? `Tests, while working: npx vitest related --run ${t.related.join(' ')}` : 'Tests: none reaches these files');
  const reach = pagesFor(files, pages);
  out.push(reach.length ? `Pages CI's site check opens: ${reach.length === pages.length ? 'every page' : reach.join(' ')}; one here: npm run build && SITE_CHECK_PART=${reach[0]} node scripts/site-check.mjs` : 'Pages: none');
  const names = files.map((f) => basename(f)).filter((n) => n.length > 4);
  const traps = gotchas.split('\n').filter((l) => l.startsWith('- ') && (files.some((f) => l.includes(f)) || names.some((n) => l.includes(`\`${n}\``) || l.includes(`/${n}`))));
  out.push(traps.length ? `Traps (docs/GOTCHAS.md), ${traps.length}:` : 'Traps: none in docs/GOTCHAS.md');
  for (const l of traps) out.push(`  ${l.slice(2, 300)}${l.length > 302 ? '…' : ''}`);
  return out;
}
const ALL = ['/', '/dscr/', '/estimate/', '/project-report/', '/cma/', '/projections/', '/eligibility/', '/repayment-schedule/', '/clients/', '/privacy/', '/terms/', '/not-advice/', '/refunds/', '/contact/', '/about/', '/site-map/'];

function selfTest() {
  const map = { parts: [{ name: 'The answer', places: [{ file: 'a.tsx' }, { file: 'b.css' }, { file: 'a.tsx' }] }, { name: 'Other', places: [{ file: 'c.ts' }] }] };
  const gotchas = '- **x** (`a.tsx`): a trap\n- **y**: site/src/b.css\n- **z**: none';
  const got = preflight(['a.tsx'], { map, gotchas, pages: ['/', '/dscr/'], pick: () => ({ all: false, related: ['a.tsx'] }) });
  const want = ['The map: change these with them, in the same commit', '  The answer: b.css', 'Tests, while working: npx vitest related --run a.tsx'];
  const bad = [JSON.stringify(got.slice(0, 3)) === JSON.stringify(want), got.some((l) => l.includes('a trap')), !got.some((l) => l.includes('none'))].filter((x) => !x).length;
  console.log(`preflight self-test: ${3 - bad} of 3 cases, ${bad} violations`);
  return bad;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) process.exitCode = selfTest() ? 1 : 0;
  else if (!args.length) console.log('preflight: name the files the change will touch: npm run preflight -- engine/dscr.ts site/src/dscr/Dscr.tsx');
  else console.log(preflight(args).join('\n'));
}
