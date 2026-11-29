/** Serves site/dist the way Cloudflare Pages does, on a free local port: shared by the site check and the design review. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIST = fileURLToPath(new URL('../site/dist/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

/** Starts the server; resolves to its base address and the server, closed with `server.close()`. */
export async function serveDist() {
  const server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(DIST, p));
    try {
      if (!file.startsWith(DIST)) throw new Error('outside dist');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
      // As Cloudflare Pages does: a missing path gets the site's own 404 page, so a review of /404 reads the page (RC1).
      const page = await readFile(join(DIST, '404.html')).catch(() => 'not found');
      res.writeHead(404, { 'content-type': TYPES['.html'] }).end(page);
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { BASE: `http://127.0.0.1:${server.address().port}`, server };
}
