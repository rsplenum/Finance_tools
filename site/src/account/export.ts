/**
 * Everything in the workspace in one zip (SUBS7), as the person's own copy: a folder a client with its card, each project's
 * answers and versions, and each project's latest PDF; the firm's look; and the whole workspace as one JSON a later
 * import can read. Nothing in it is sealed: it is the person's, on their device. Pure: records in, bytes out.
 */
import type { ClientRecord, FileRecord, FirmRecord, PaperRecord, ProjectRecord, WorkRecord } from '../clients/store';
import { safeName, zip } from '../doc/zip';

const enc = new TextEncoder();
const json = (v: unknown) => enc.encode(`${JSON.stringify(v, null, 2)}\n`);

export function workspaceZip(records: WorkRecord[], when: Date): Uint8Array<ArrayBuffer> {
  const of = <R extends WorkRecord>(k: WorkRecord['kind']) => records.filter((r) => r.kind === k) as R[];
  const clients = of<ClientRecord>('client'), projects = of<ProjectRecord>('project'), papers = of<PaperRecord>('paper');
  const files = of<FileRecord>('file'), firm = of<FirmRecord>('firm')[0];
  const out: { name: string; data: Uint8Array }[] = [], used = new Set<string>();
  const unique = (base: string, ext: string) => {
    let n = `${base}${ext}`;
    for (let k = 2; used.has(n.toLowerCase()); k++) n = `${base} (${k})${ext}`;
    used.add(n.toLowerCase());
    return n;
  };
  const day = when.toISOString().slice(0, 10);
  out.push({ name: 'README.txt', data: enc.encode([
    `Your clients on Arthaganit, as kept on ${day}.`,
    '',
    'A folder a client: its card (client.json), each project\'s answers with every version of its report (one JSON a',
    'project), and each project\'s latest PDF as it was downloaded.',
    'firm.json: your firm\'s branding on every document. workspace.json: the whole workspace in one file, every record as kept.',
    '',
    'Nothing here is encrypted: this copy is yours. Keep it where you keep your clients\' documents.',
    '',
  ].join('\n')) });
  out.push({ name: 'workspace.json', data: json({ kept: when.toISOString(), records: records.map((r) => (r.kind === 'file' ? { ...r, body: { ...(r as FileRecord).body, pdf: `${(r as FileRecord).body.pdf.length} bytes, in its client's folder` } } : r)) }) });
  if (firm) out.push({ name: 'firm.json', data: json(firm.body) });
  for (const c of clients) {
    const dir = unique(safeName(c.body.name) || 'A client', '');
    out.push({ name: `${dir}/client.json`, data: json(c.body) });
    const names = new Set<string>();
    for (const p of projects.filter((x) => x.client === c.id)) {
      let base = safeName(p.body.name) || 'A project';
      for (let k = 2; names.has(base.toLowerCase()); k++) base = `${safeName(p.body.name) || 'A project'} (${k})`;
      names.add(base.toLowerCase());
      const versions = papers.filter((x) => x.body.project === p.id).sort((a, b) => a.body.v - b.body.v).map((x) => x.body);
      out.push({ name: `${dir}/${base}.json`, data: json({ ...p.body, versions }) });
      const f = files.find((x) => x.body.project === p.id);
      if (f) out.push({ name: `${dir}/${base} - No. ${safeName(f.body.no)} v${f.body.v}.pdf`, data: f.body.pdf });
    }
  }
  return zip(out, when);
}
