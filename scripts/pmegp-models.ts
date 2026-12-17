/**
 * The PMEGP portal's model project reports, catalogued, and the government's own profiles kept in the repo (Rahul,
 * 17-12-2026: "download the schemes pdf from this url and save them in repo", https://pmegp.msme.gov.in/Home/ProjectDetailList).
 * Run: node --experimental-strip-types scripts/pmegp-models.ts [--all-kvic | <words of a project's name> ...]
 *
 * The portal fills its table from /Home/GetAllProjectDocuments (JSON) and serves each file from
 * /Home/DownloadDocument?fileName=<DocPath>. This script downloads the KVIC and Coir Board profiles (the government's
 * own, short) into docs/inbox/pmegp-models/kvic/, then writes the whole list, with each row's address and the kept
 * file, to docs/inbox/pmegp-models/catalogue.json. Reports marked "Samadhan Projects" are a private firm's and stay out
 * of this public repo, as with the other firms' reports of 05-12-2026 (docs/inbox/model-project-reports.md); the
 * catalogue still lists them with their address. Some Coir Board files are Word documents named .pdf: they are kept as
 * .docx. One file at a time, with a pause, to spare the portal; a file already on disk is not fetched again.
 */
import { mkdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'https://pmegp.msme.gov.in';
const OUT = 'docs/inbox/pmegp-models';
const KVIC = join(OUT, 'kvic');

interface Row { PSRID: number; ProjectName: string; ProjectCost: number; DocPath: string; IsActive: boolean }

const group = (name: string): string => /\(([^()]*)\)\s*$/.exec(name)?.[1].trim() ?? '';
const isPrivate = (name: string): boolean => group(name) === 'Samadhan Projects';
const fileOf = (docPath: string): string => docPath.split('/').pop()!;
const docx = (name: string): string => name.replace(/\.pdf$/i, '.docx');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const url = (docPath: string): string => `${BASE}/Home/DownloadDocument?fileName=${encodeURIComponent(docPath)}`;

/** The kept file's path under OUT, if it is on disk (as .pdf, or as .docx when the portal's file is Word). */
function saved(name: string): string | null {
  for (const n of [name, docx(name)]) {
    const p = join(KVIC, n);
    if (existsSync(p) && statSync(p).size > 0) return `kvic/${n}`;
  }
  return null;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const res = await fetch(`${BASE}/Home/GetAllProjectDocuments`, { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
  if (!res.ok) throw new Error(`list: HTTP ${res.status}`);
  const body = (await res.json()) as { success: boolean; data: Row[] };
  if (!body.success) throw new Error('list: the portal said no');
  const rows = body.data.filter((r) => r.IsActive);
  mkdirSync(KVIC, { recursive: true });

  const words = args.filter((a) => !a.startsWith('--')).map((a) => a.toLowerCase());
  const want = rows.filter((r) => !isPrivate(r.ProjectName) &&
    (args.includes('--all-kvic') || words.some((w) => r.ProjectName.toLowerCase().includes(w))));
  let got = 0, bytes = 0;
  for (const r of want) {
    const name = fileOf(r.DocPath);
    if (saved(name)) continue;
    const f = await fetch(url(r.DocPath));
    const buf = Buffer.from(await f.arrayBuffer());
    const head = buf.subarray(0, 5).toString('latin1');
    const as = head === '%PDF-' ? name : head.startsWith('PK') ? docx(name) : '';
    if (!f.ok || !as) { console.log(`skip ${name}: HTTP ${f.status}, neither a PDF nor a Word file`); continue; }
    writeFileSync(join(KVIC, as), buf);
    got++; bytes += buf.length;
    await sleep(400);
  }
  console.log(`downloaded ${got} files, ${(bytes / 1048576).toFixed(1)} MB`);

  const catalogue = {
    title: 'PMEGP model project reports listed on the portal',
    source: `${BASE}/Home/ProjectDetailList (list from /Home/GetAllProjectDocuments)`,
    read: new Date().toISOString().slice(0, 10),
    note: 'Project cost in rupees as the portal lists it. "kept" is the file under this folder when the profile is the government\'s (KVIC or Coir Board); Samadhan Projects are a private firm\'s reports, listed with their address only (kept null).',
    count: rows.length,
    rows: rows.map((r) => ({
      id: r.PSRID,
      name: r.ProjectName.replace(/\s*\([^()]*\)\s*$/, '').trim(),
      group: group(r.ProjectName),
      cost: r.ProjectCost,
      url: url(r.DocPath),
      kept: isPrivate(r.ProjectName) ? null : saved(fileOf(r.DocPath)),
    })),
  };
  writeFileSync(join(OUT, 'catalogue.json'), JSON.stringify(catalogue, null, 1) + '\n');
  console.log(`catalogue: ${rows.length} rows, ${catalogue.rows.filter((r) => r.kept).length} kept`);
}

main().catch((e) => { console.error(e); process.exit(1); });
