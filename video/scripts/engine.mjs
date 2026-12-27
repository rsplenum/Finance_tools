/**
 * The site's own modules, loaded as its build loads them, so the film reads the very report, workbook and ratios the site
 * hands out. Nothing here works a figure out.
 */
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const REPO = fileURLToPath(new URL('../../', import.meta.url));
export async function engine() {
  const { createServer } = await import(pathToFileURL(createRequire(`${REPO}package.json`).resolve('vite')).href);
  const vite = await createServer({ root: `${REPO}site`, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, esbuild: { jsx: 'automatic', jsxImportSource: 'preact' } });
  return { load: (path) => vite.ssrLoadModule(`${REPO}${path}`), close: () => vite.close() };
}
