/**
 * Builds the reference page into one file, `dist/dscr.html`: the real engine and the page bundled by esbuild, the styles
 * inlined, fonts from Google Fonts. Run: npx tsx docs/design-reference/dscr-flow/build.ts
 */
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = await build({
  entryPoints: [join(here, 'app.tsx')], bundle: true, write: false, format: 'iife', minify: true, target: 'es2020',
  jsx: 'automatic', jsxImportSource: 'preact', resolveExtensions: ['.ts', '.tsx', '.js', '.json'], legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync(join(here, 'style.css'), 'utf8');
const html = readFileSync(join(here, 'page.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
mkdirSync(join(here, 'dist'), { recursive: true });
writeFileSync(join(here, 'dist', 'dscr.html'), html);
console.log(`dist/dscr.html ${(html.length / 1024).toFixed(0)} KB`);
