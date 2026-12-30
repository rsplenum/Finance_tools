#!/usr/bin/env node
/**
 * The eligibility's notes as a borrower gets them: each sentence finished, with a made-up case's own figures in it
 * (`npm run notes`). A template with holes hides what is wrong with it: "banks size the EMIs after that" read well in the
 * code and said nothing on the page (Rahul, 30-12-2026, UX-114). Read these aloud before a word of them ships.
 */
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
try {
  const { finished } = await vite.ssrLoadModule('/tests/read/notes.ts');
  const only = process.argv[2];
  for (const [name, lines] of Object.entries(finished())) {
    if (only && !name.includes(only)) continue;
    console.log(`\n${name}`);
    for (const l of lines) console.log(`  ${l}`);
  }
} finally { await vite.close(); }
