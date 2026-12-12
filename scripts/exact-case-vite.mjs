import { readdirSync } from 'node:fs';
import { dirname, extname, basename, resolve } from 'node:path';

const EXTS = ['.tsx', '.ts', '.jsx', '.js', '.mts', '.mjs'];

/**
 * Vite plugin ensuring extensionless relative imports prefer exact-case file stems on
 * case-insensitive filesystems (e.g. macOS APFS), preventing `./Worked` from resolving to `./worked.ts`.
 */
export function exactCaseResolve() {
  const dirs = new Map();
  const entries = (dir) => {
    let list = dirs.get(dir);
    if (!list) {
      try { list = readdirSync(dir); } catch { list = []; }
      dirs.set(dir, list);
    }
    return list;
  };
  return {
    name: 'exact-case-resolve',
    enforce: 'pre',
    resolveId(source, importer) {
      const qIdx = source.indexOf('?');
      let clean = qIdx >= 0 ? source.slice(0, qIdx) : source;
      if (!clean || clean.startsWith('\0')) return null;
      if (clean.startsWith('/@fs/')) clean = clean.slice(4);
      const ext = extname(clean);
      if (ext && !EXTS.includes(ext)) return null;
      let abs;
      if (clean.startsWith('.')) {
        if (!importer) return null;
        abs = resolve(dirname(importer.split('?')[0]), clean);
      } else if (clean.startsWith('/')) {
        abs = clean;
      } else {
        return null;
      }
      const dir = dirname(abs);
      const base = basename(abs);
      const files = entries(dir);
      if (ext && files.includes(base)) return null;
      const stem = ext ? basename(abs, ext) : base;
      for (const cand of EXTS) {
        const hit = `${stem}${cand}`;
        if (files.includes(hit)) return resolve(dir, hit) + (qIdx >= 0 ? source.slice(qIdx) : '');
      }
      return null;
    },
  };
}
