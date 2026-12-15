/**
 * Report: the real first page of the PDF, drawn by pdf.js from the very bytes the download hands over; the name the
 * report carries (checked against the letters the document face prints); and the download.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { printable } from '../../doc/face';

export interface ReportProps {
  /** Writes the file's bytes for this name; loaded only at this moment. */
  make: (name: string) => Promise<Uint8Array<ArrayBuffer>>;
  file: string;
  pages: string;
  onBack: () => void;
}

export function Report({ make, file, pages, onBack }: ReportProps) {
  const [name, setName] = useState(''), [busy, setBusy] = useState(false), [shown, setShown] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  // The bytes for the name in the box, made ahead, so the tap downloads with no wait (phones allow a download only in the tap).
  const made = useRef<{ name: string; bytes: Uint8Array<ArrayBuffer>; save: (b: Uint8Array<ArrayBuffer>, n: string) => void }>();
  const ok = printable(name);
  const bad = ok ? '' : [...new Set([...name].filter((c) => !printable(c)))].join(' ');
  useEffect(() => {
    if (!ok) return;
    let live = true;
    const t = setTimeout(async () => {
      const bytes = await make(name.trim()), { download } = await import('./report/pdf');
      made.current = { name: name.trim(), bytes, save: download };
      const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise, page = await doc.getPage(1);
      const c = canvas.current; if (!live || !c) return;
      const w = c.parentElement?.clientWidth ?? 600, vp = page.getViewport({ scale: 1 }), scale = (w / vp.width) * Math.min(2, window.devicePixelRatio || 1);
      const v = page.getViewport({ scale });
      c.width = Math.round(v.width); c.height = Math.round(v.height);
      await page.render({ canvasContext: c.getContext('2d') as CanvasRenderingContext2D, viewport: v, canvas: c } as never).promise;
      if (live) setShown(true);
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [name, ok]);
  const go = async () => {
    if (!ok) return;
    const m = made.current;
    if (m && m.name === name.trim()) { m.save(m.bytes, file); return; }
    setBusy(true);
    const { download } = await import('./report/pdf');
    download(await make(name.trim()), file);
    setBusy(false);
  };
  return (
    <div class="picker">
      <div>
        <button type="button" class="link" onClick={onBack}>Back to the answer</button>
        <h1 class="t28" style={{ marginTop: '8px' }}>Your report</h1>
        <p class="lead">{pages}</p>
        <div class="field">
          <label for="f-name">Whose name goes on it?</label>
          <p class="hint" id="f-name-hint">The business or the borrower, as the lender knows them</p>
          <div class="entry"><div class="box"><input id="f-name" value={name} autocomplete="organization" aria-describedby={`f-name-hint${ok ? '' : ' f-name-err'}`} aria-invalid={ok ? undefined : true}
            onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)} /></div></div>
          {!ok && <p class="err" id="f-name-err">The report cannot print {bad}. Write the name in English letters.</p>}
        </div>
        <div class="actions"><button type="button" class="primary" onClick={go} disabled={busy || !ok}>Download PDF</button></div>
      </div>
      <div class="preview" aria-label="Page 1 of the report">
        <canvas ref={canvas} role="img" aria-label="The report's first page" />
        {!shown && <p class="note">Drawing page 1…</p>}
      </div>
    </div>
  );
}
