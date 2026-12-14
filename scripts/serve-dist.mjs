/** Serves site/dist the way Cloudflare Pages does, on a free local port: shared by the site check and the design review. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIST = fileURLToPath(new URL('../site/dist/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

/**
 * The headers dist/_headers gives a path, as Cloudflare Pages applies them: rules on a path (a trailing * matches the
 * rest), all that match, so the site check meets the CSP the site ships (ACCT2). Rules on a host are skipped.
 */
export function headersFor(text, path) {
  const out = {};
  let on = false;
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      const rule = line.trim();
      on = rule.startsWith('/') && (rule.endsWith('*') ? path.startsWith(rule.slice(0, -1)) : path === rule || path === `${rule}index.html`);
      continue;
    }
    // `! Name` detaches what an earlier rule set (ADS2: a guide page's own policy).
    if (on && line.trim().startsWith('! ')) { delete out[line.trim().slice(2).trim().toLowerCase()]; continue; }
    const i = line.indexOf(':');
    if (on && i > 0) out[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  return out;
}

/** Starts the server; resolves to its base address and the server, closed with `server.close()`. */
export async function serveDist() {
  const server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(DIST, p));
    const headers = headersFor(await readFile(join(DIST, '_headers'), 'utf8').catch(() => ''), p);
    try {
      if (!file.startsWith(DIST)) throw new Error('outside dist');
      const body = await readFile(file);
      res.writeHead(200, { ...headers, 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
      // As Cloudflare Pages does: a missing path gets the site's own 404 page, so a review of /404 reads the page (RC1).
      const page = await readFile(join(DIST, '404.html')).catch(() => 'not found');
      res.writeHead(404, { ...headers, 'content-type': TYPES['.html'] }).end(page);
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { BASE: `http://127.0.0.1:${server.address().port}`, server };
}
