/**
 * The firm's look on every paper (SUBS6), on the client book: its name, one address line, its colour and its logo, typed
 * once and kept on this device (`store.ts`), with the top of a paper drawn beside the form as the PDF draws it (`firm.ts`
 * holds the sizes, `pdf.ts` the band). The form refuses what a paper must never print (`firmProblems`): "architect", and a
 * PAN, GSTIN, Udyam or Aadhaar number. The logo is made a JPEG here, on a white ground, so all three writers embed it as it
 * is. And a client's papers in one zip: each project's latest PDF, kept at its download (`Downloads.tsx`).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { download } from '../download';
import { ADDRESS_SIZE, LOGO_GAP, LOGO_H, NAME_SIZE, blankFirm, firmProblems, logoBox, type Firm, type FirmField, type Logo } from '../doc/firm';
import { LEFT, PAGE_W, WIDTH } from '../doc/layout';
import { safeName as fileName, zip } from '../doc/zip';
import { BUTTON, FILLED, HINT, INPUT, LABEL, LINK_BUTTON } from '../fields';
import { Sheet } from '../worked/Sheet';
import { flagged } from '../account/local';
import { getFirm, listFiles, removeFirm, saveFirm, type FileRecord, type ProjectRecord } from './store';

/** The top of a paper, as the PDF draws it, in its points: the band, then a few grey lines for the paper's own words. */
export function PaperTop({ f, testid }: { f: Firm; testid?: string }) {
  const logo = f.logo && logoBox(f.logo), x = LEFT + (logo ? logo.w + LOGO_GAP : 0), name = f.name.trim() || 'Your firm’s name';
  const lines = [0.92, 0.78, 0.86, 0.55];
  return <svg data-testid={testid} viewBox={`0 0 ${PAGE_W} 132`} role="img" aria-label={`The top of a document: ${[name, f.address.trim()].filter(Boolean).join(', ')}`}
    class="block h-auto w-full rounded-card border border-line bg-white shadow-sm" style="font-family: 'IBM Plex Sans', system-ui, sans-serif">
    {logo && <image href={`data:image/jpeg;base64,${f.logo!.jpeg}`} x={LEFT} y={20 + (LOGO_H - logo.h) / 2} width={logo.w} height={logo.h} />}
    <text x={x} y={30} font-size={NAME_SIZE} font-weight="700" fill={f.colour}>{name}</text>
    {f.address.trim() && <text x={x} y={42} font-size={ADDRESS_SIZE} fill="#545454">{f.address.trim()}</text>}
    <text x={LEFT + WIDTH} y={42} font-size={8} fill="#545454" text-anchor="end">DSCR statement</text>
    <line x1={LEFT} x2={LEFT + WIDTH} y1={49} y2={49} stroke={f.colour} stroke-width={0.8} />
    {lines.map((w, i) => <rect key={i} x={LEFT} y={66 + i * 16} width={WIDTH * w} height={6} rx={3} fill="#e6e6e6" />)}
  </svg>;
}

/** A picture file as the logo: drawn on white (a JPEG has no see-through), no larger than the paper needs. */
async function logoOf(file: File): Promise<Logo> {
  if (file.size > 8_000_000) throw new Error('That file is over 8 MB: use a smaller picture of the logo.');
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url;
    await img.decode();
    const w0 = img.naturalWidth || 600, h0 = img.naturalHeight || 200, k = Math.min(1, 720 / w0, 240 / h0);
    const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
    return { jpeg: c.toDataURL('image/jpeg', 0.92).split(',')[1], w, h };
  } catch (e) {
    throw e instanceof Error && /8 MB/.test(e.message) ? e : new Error('That file could not be read as a picture: use a PNG or a JPEG of the logo.');
  } finally { URL.revokeObjectURL(url); }
}

/** The firm's look, on the client book: drawn as it goes on a paper, and changed in one sheet. */
export function YourFirm() {
  const [firm, setFirm] = useState<Firm | null>();
  const [form, setForm] = useState<{ f: Firm; tried: boolean; err?: string }>();
  const [gone, setGone] = useState<Firm>();
  const change = useRef<HTMLButtonElement>(null);
  useEffect(() => { getFirm().then((r) => setFirm(r?.body ?? null), () => setFirm(null)); }, []);
  if (firm === undefined) return null;
  const set = (f: Firm) => form && setForm({ ...form, f, err: undefined });
  const keep = async () => {
    if (!form) return;
    if (Object.keys(firmProblems(form.f)).length) return setForm({ ...form, tried: true });
    const f: Firm = { ...form.f, name: form.f.name.trim(), address: form.f.address.trim() };
    await saveFirm(f); setFirm(f); setForm(undefined); setGone(undefined);
  };
  const off = async () => { const r = await removeFirm(); setFirm(null); setForm(undefined); if (r) setGone(r.body); };
  const undo = async () => { if (!gone) return; await saveFirm(gone); setFirm(gone); setGone(undefined); requestAnimationFrame(() => change.current?.focus()); };
  return <section data-testid="firm" aria-labelledby="firm-h" class="mt-6 max-w-2xl">
    <h2 id="firm-h" class="font-medium text-ink">Your firm on every document</h2>
    {firm ? <div class="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
      <PaperTop f={firm} testid="firm-shown" />
      <button ref={change} type="button" data-testid="firm-change" class={BUTTON} onClick={() => setForm({ f: { ...firm }, tried: false })}>Change</button>
    </div> : <div class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
      <p class="text-sm text-ink-muted">Its name, address, colour and logo at the top of every page, in the PDF, Word and Excel alike.</p>
      <button type="button" data-testid="firm-add" class={BUTTON} onClick={() => setForm({ f: blankFirm(), tried: false })}>Add your firm</button>
    </div>}
    {gone && <p role="status" data-testid="firm-removed" class="mt-2 flex flex-wrap items-center gap-x-3 text-sm text-ink">
      <span>Your firm is off the documents.</span><button type="button" data-testid="firm-undo" class={LINK_BUTTON} onClick={undo}>Undo</button></p>}
    {form && <FirmForm form={form} set={set} fail={(err) => setForm({ ...form, err })} keep={keep} off={firm ? off : undefined} close={() => setForm(undefined)} />}
  </section>;
}

function FirmForm({ form, set, fail, keep, off, close }: { form: { f: Firm; tried: boolean; err?: string }; set: (f: Firm) => void; fail: (e: string) => void;
  keep: () => void; off?: () => void; close: () => void }) {
  const { f } = form, probs = firmProblems(f), file = useRef<HTMLInputElement>(null);
  // A box is marked once it holds something, or once Keep was tried; the name's absence only at Keep.
  const said = (k: FirmField) => (form.tried || (k === 'name' ? f.name.trim() : k === 'address' ? f.address.trim() : true) ? probs[k] : undefined);
  const box = (k: 'name' | 'address', label: string, hint: string) => {
    const e = said(k), id = `firm-${k}`;
    return <div>
      <label for={id} class={LABEL}>{label}</label>
      <input id={id} data-testid={id} type="text" autocomplete={k === 'name' ? 'organization' : 'street-address'} spellcheck={false} class={`mt-1 ${INPUT} ${e ? 'border-bad' : 'border-line'}`}
        value={f[k]} aria-invalid={!!e || undefined} aria-describedby={`${id}-said`} onInput={(ev) => set({ ...f, [k]: (ev.currentTarget as HTMLInputElement).value })} />
      <p id={`${id}-said`} data-testid={`${id}-said`} aria-live="polite" class={`mt-1 text-sm ${e ? 'text-bad' : 'text-ink-muted'}`}>{e ?? hint}</p>
    </div>;
  };
  const pick = async (ev: Event) => {
    const input = ev.currentTarget as HTMLInputElement, x = input.files?.[0];
    input.value = '';
    if (!x) return;
    try { set({ ...f, logo: await logoOf(x) }); } catch (e) { fail((e as Error).message); }
  };
  const ce = said('colour');
  return <Sheet title="Your firm on every document" testid="firm-form" onClose={close}>
    <div class="grid gap-5">
      <div>
        <PaperTop f={f} testid="firm-preview" />
        <p class={HINT}>The top of every page, as the PDF prints it. The Word copy carries the same; the Excel copy prints the name and address.</p>
      </div>
      <div class="grid content-start gap-4">
        {box('name', 'Firm’s name', 'As the letterhead says it.')}
        {box('address', 'Address, in one line', 'Optional: city, phone or email.')}
        <div>
          <label for="firm-colour" class={LABEL}>Its colour</label>
          <div class="mt-1 flex items-center gap-3">
            <input id="firm-colour" data-testid="firm-colour" type="color" class="h-11 w-16 cursor-pointer rounded-control border border-line bg-field p-1" value={f.colour}
              aria-invalid={!!ce || undefined} aria-describedby="firm-colour-said" onInput={(ev) => set({ ...f, colour: (ev.currentTarget as HTMLInputElement).value })} />
            <span class="font-mono text-sm text-ink-muted">{f.colour.toUpperCase()}</span>
          </div>
          <p id="firm-colour-said" data-testid="firm-colour-said" aria-live="polite" class={`mt-1 text-sm ${ce ? 'text-bad' : 'text-ink-muted'}`}>{ce ?? 'For the name and the line under it.'}</p>
        </div>
        <div>
          <p class={LABEL} id="firm-logo-l">Its logo</p>
          <div class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
            <input ref={file} id="firm-logo" data-testid="firm-logo" type="file" tabIndex={-1} accept="image/png,image/jpeg,image/webp,image/svg+xml" class="sr-only" aria-labelledby="firm-logo-l" onChange={pick} />
            <button type="button" data-testid="firm-logo-pick" class={BUTTON} onClick={() => file.current?.click()}>{f.logo ? 'Use another picture' : 'Choose a picture'}</button>
            {f.logo && <button type="button" data-testid="firm-logo-remove" class={LINK_BUTTON} onClick={() => { const { logo: _, ...rest } = f; set(rest); }}>No logo</button>}
          </div>
          <p data-testid="firm-logo-said" aria-live="polite" class={`mt-1 text-sm ${form.err ? 'text-bad' : 'text-ink-muted'}`}>{form.err ?? 'Optional: a PNG or JPEG. It sits on white, as tall as the name and address together.'}</p>
        </div>
        <p class={HINT}>{flagged() ? 'Kept with your clients, encrypted, on all your devices.' : 'Kept in this browser on this device only, like your clients.'}</p>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" data-testid="firm-keep" class={FILLED} onClick={keep}>Keep it</button>
          {off && <button type="button" data-testid="firm-off" class={LINK_BUTTON} onClick={off}>Remove it from the documents</button>}
        </div>
      </div>
    </div>
  </Sheet>;
}

/** A client's papers in one zip: each project's latest PDF, as it was downloaded; the projects with none yet, named. */
export function Papers({ client, name, work }: { client: string; name: string; work: ProjectRecord[] }) {
  const [files, setFiles] = useState<FileRecord[]>();
  useEffect(() => { let live = true; listFiles(client).then((fs) => live && setFiles(fs), () => live && setFiles([])); return () => { live = false; }; }, [client, work]);
  if (!files || !work.length) return null;
  const here = files.filter((x) => work.some((p) => p.id === x.body.project)), none = work.filter((p) => !here.some((x) => x.body.project === p.id));
  const take = () => {
    const used = new Set<string>();
    const entries = here.map((x) => {
      const base = fileName(`${x.body.name} - No. ${x.body.no} v${x.body.v}`) || 'Document';
      let n = `${base}.pdf`;
      for (let k = 2; used.has(n); k++) n = `${base} (${k}).pdf`;
      used.add(n);
      return { name: n, data: x.body.pdf };
    });
    const d = new Date();
    download(zip(entries, d), `${fileName(name) || 'Client'} documents ${d.toISOString().slice(0, 10)}.zip`, 'application/zip');
  };
  return <div data-testid="client-papers" class="mt-4">
    {here.length > 0 ? <button type="button" data-testid="client-papers-zip" class={BUTTON} onClick={take}>
      {here.length === 1 ? 'Its one PDF as a zip' : `All ${here.length} PDFs in one zip`}</button>
      : <p class={HINT}>No PDF downloaded for it yet: each tool’s latest PDF for this client gathers here, for one zip.</p>}
    {here.length > 0 && none.length > 0 && <p data-testid="client-papers-none" class={HINT}>Not in it yet, as no final copy is downloaded: {none.map((p) => p.body.name).join(', ')}.</p>}
  </div>;
}
