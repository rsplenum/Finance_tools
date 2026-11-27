/**
 * The four ways to take a tool's document, the same on all four tools (UXR5b, UXR1's P10): a PDF, an Excel copy, a Word
 * copy and Print, the same PDF opened to print (download.ts). The writers load when the buttons show, so each file is
 * made in the tap itself and phones allow the download. A paid tool's files wait behind the gate (PAY1, pay.ts): one
 * payment opens them all for that tool's paper; once paid, a tap makes the file at once as before.
 */
import type { Doc } from './doc/doc';
import { useEffect, useState } from 'preact/hooks';
import { isoDate, openPdf, save, warm, type FileKind } from './download';
import { BUTTON, FILLED } from './fields';
import { buy, DAYS, locked, paidUntil, PRICE_LINE, toolOf } from './pay';

const KINDS: [FileKind, string][] = [['pdf', 'Download PDF'], ['xlsx', 'Download Excel'], ['docx', 'Download Word']];

/** `doc` makes the document for today's date; `name`, its file's name. `pre` starts the test ids (none on the DSCR). */
/** Each file as a card (the report's check, Rahul's review of 16-11-2026, point 1): what it is, and who it is for. */
const CARDS: Record<FileKind | 'print', [string, string, string]> = {
  pdf: ['PDF', 'To hand to the lender', 'PDF'], xlsx: ['Excel', 'For your accountant: every table, to work on', 'XLS'],
  docx: ['Word', 'To edit the words before you send it', 'DOC'], print: ['Print', 'The PDF, opened to print', '⎙'],
};

export function Downloads({ pre, doc, name, quiet, cards }: { pre: string; doc: (today: string) => Doc | undefined; name: (kind: FileKind) => string;
  /** No filled button: the screen's one main action is elsewhere (the report when it misses a check, CHECK1). */
  quiet?: boolean;
  /** Each file a card with its use, the PDF first and marked as the one for the lender. */
  cards?: boolean }) {
  const id = (k: string) => (pre ? `${pre}-${k}` : k);
  useEffect(() => void warm(), []);
  const [shut, setShut] = useState(() => locked(pre)), [paying, setPaying] = useState(false), [err, setErr] = useState('');
  const pay = () => {
    if (paying) return;
    setPaying(true); setErr('');
    buy(pre, name('pdf').replace(/\.pdf$/i, '')).then((ok) => { if (ok) setShut(false); })
      .catch((e: Error) => setErr(e.message || 'The payment could not start. Try again.')).finally(() => setPaying(false));
  };
  const gate = shut ? <Gate pre={id('pay')} paying={paying} err={err} onPay={pay} /> : undefined;
  const now = () => new Date(), take = (kind: FileKind | 'print') => () => {
    if (shut) return pay();
    const d = now();
    if (kind === 'print') openPdf(doc(isoDate(d)), d); else save(doc(isoDate(d)), kind, name(kind), d);
  };
  if (cards) return <>{gate}<Paid pre={pre} shut={shut} /><ul class="dl-cards mt-3">
    {([...KINDS.map(([k]) => k), 'print'] as const).map((kind) => {
      const [title, use, tag] = CARDS[kind], main = kind === 'pdf' && !quiet;
      return <li key={kind}><button type="button" data-testid={id(kind === 'print' ? 'print' : `download-${kind}`)} data-main={main || undefined}
        class="dl-card" onClick={take(kind)}>
        <span class="dl-tag" data-kind={kind} aria-hidden="true">{tag}</span>
        <span class="min-w-0 flex-1"><span class="dl-title">{kind === 'print' ? 'Print' : `Download ${title}`}</span><span class="dl-use">{use}</span></span>
        <span class="dl-arrow" aria-hidden="true">{shut ? '🔒' : kind === 'print' ? '→' : '↓'}</span>
      </button></li>;
    })}
  </ul></>;
  return <>{gate}<Paid pre={pre} shut={shut} /><div class="mt-3 flex flex-wrap gap-2">
    {KINDS.map(([kind, label]) => <button key={kind} type="button" data-testid={id(`download-${kind}`)} class={kind === 'pdf' && !quiet && !shut ? FILLED : BUTTON}
      onClick={take(kind)}>{shut && <span aria-hidden="true">🔒 </span>}{label}</button>)}
    <button type="button" data-testid={id('print')} class={BUTTON} onClick={take('print')}>{shut && <span aria-hidden="true">🔒 </span>}Print</button>
  </div></>;
}

/** The gate: what the paper costs, what one payment opens, and the one button to pay (PAY1). */
function Gate({ pre, paying, err, onPay }: { pre: string; paying: boolean; err: string; onPay: () => void }) {
  return <section data-testid={pre} aria-labelledby={`${pre}-h`} class="mt-3 rounded-card border border-line bg-surface p-4">
    <p id={`${pre}-h`} class="text-base font-semibold text-ink">Your paper, ready to hand to the lender</p>
    <p class="mt-1 text-sm text-ink">The answer above stays free. One payment opens the PDF, Excel, Word and Print of this paper, on this device for {DAYS} days, so you can change a figure and download again.</p>
    <div class="mt-3 flex flex-wrap items-center gap-3">
      <button type="button" data-testid={`${pre}-button`} class={FILLED} disabled={paying} aria-busy={paying || undefined} onClick={onPay}>
        {paying ? 'Opening the payment…' : `Pay ${PRICE_LINE.split(',')[0]}`}</button>
      <span class="text-sm text-ink-muted">{PRICE_LINE} · UPI, card or net banking, by Razorpay · <a class="text-link underline" href="/refunds/">Refunds</a></span>
    </div>
    {err && <p role="alert" class="mt-2 text-sm text-bad">{err}</p>}
  </section>;
}

/** Once paid: until when the files stay open. */
function Paid({ pre, shut }: { pre: string; shut: boolean }) {
  const tool = toolOf(pre), until = !shut && tool ? paidUntil(tool) : undefined;
  if (!until) return null;
  const d = new Date(until);
  return <p data-testid={pre ? `${pre}-paid` : 'paid'} class="mt-3 text-sm text-ink">Paid. Your files stay open on this device until {[d.getDate(), d.getMonth() + 1, d.getFullYear()].map((n) => String(n).padStart(2, '0')).join('-')}.</p>;
}
