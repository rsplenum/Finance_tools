#!/usr/bin/env node
/**
 * Each tool's notes as a borrower gets them: each sentence finished, with a made-up case's own figures in it
 * (`npm run notes`: the eligibility; `npm run notes -- dscr`, `cma`, `report`, `projections` or `all`; a word after it picks
 * the cases). Each line that runs past 45 words is marked with its count. A template with holes hides what is wrong with it: "banks size the EMIs after that" read well in the
 * code and said nothing on the page (Rahul, 30-12-2026, UX-114). Read these aloud before a word of them ships.
 */
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
try {
  const [first, second] = process.argv.slice(2), { TOOLS } = await vite.ssrLoadModule('/tests/read/tools.ts');
  const { finished } = await vite.ssrLoadModule('/tests/read/notes.ts');
  const all = { eligibility: finished, ...TOOLS }, picked = first === 'all' ? Object.keys(all) : all[first] ? [first] : ['eligibility'];
  const only = first === 'all' || all[first] ? second : first;
  for (const tool of picked) {
    if (picked.length > 1) console.log(`\n=== ${tool}`);
    for (const [name, lines] of Object.entries(all[tool]())) {
      if (only && !name.includes(only)) continue;
      console.log(`\n${name}`);
      for (const l of lines) { const n = l.replace(/^\[[^\]]*\] /, '').split(/\s+/).length; console.log(`  ${n > 45 ? `(${n} words) ` : ''}${l}`); }
    }
  }
} finally { await vite.close(); }
