/**
 * The four ways to take a tool's document, the same on all four tools (UXR5b, UXR1's P10): a PDF, an Excel copy, a Word
 * copy and Print, the same PDF opened to print (download.ts). The writers load when the buttons show, so each file is
 * made in the tap itself and phones allow the download. A paid tool's files wait behind the gate (PAY1, pay.ts): its
 * price plus GST and the sum to pay, from the engine; a free preview of the paper, watermarked; and one payment that
 * opens this borrower's paper on this device for its days. Once paid, a tap makes the file at once as before. Each paper
 * made carries its number and version (SUBS3, record.ts), kept under the client's project while the tool is for one.
 */
import { PAID_FILES, type Doc } from './doc/doc';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { planPriceOf, priceLine, rupeesOf, type PaperPrice } from '../../engine/price';
import { isoDate, openPdf, save, warm, type FileKind } from './download';
import { BUTTON, FILLED, LINK } from './fields';
import { atDownloads, buy, checkingFor, DAYS, dueFor, failedFor, firstTake, foundHere, gateOn, LIVE, locked, nameOf, owed, paidSaid, paperKey, payProblem, priceFor, recover, toolOf, waitingFor, watchPayments, type Waiting } from './pay';
import { Cancelled, PAY_WAIT } from './PayReturn';
import { Paywall } from './worked/Stack';
import { countPaper, planHeld, refreshPlan } from './account/plan';
import PRICE from '../../engine/data/price.json';
import { exampleFile, markExample, useExampleOn } from './LoadExample';
import { stamped, TOOL_OF, provisional } from './record';
import { activeFor } from './clients/active';
import { firmReady, unmarked, type Firm } from './doc/firm';
import { track } from './events';
import { paperName, type SentStep } from '../../worker/src/event-shape';

const KINDS: [FileKind, string][] = [['pdf', 'Download PDF'], ['xlsx', 'Download Excel'], ['docx', 'Download Word']];

/**
 * `doc` makes the document for today's date (`preview` for the free preview, which a tool keeps no record of); `name`, its
 * file's name. `pre` starts the test ids (none on the DSCR).
 */
/** Each file as a card (the report's check, Rahul's review of 16-11-2026, point 1): what it is, and who it is for. */
const CARDS: Record<FileKind | 'print', [string, string, string]> = {
  pdf: ['PDF', 'To print or share', 'PDF'], xlsx: ['Excel', 'For your accountant: every table, to work on', 'XLS'],
  docx: ['Word', 'To edit the words before you send it', 'DOC'], print: ['Print', 'The PDF, opened to print', '⎙'],
};

/** The firm's look (SUBS6), read once from the device's workspace: every download path lays it on its paper. */
export function useFirm() {
  const [firm, setFirm] = useState<Firm>();
  useEffect(() => { import('./clients/store').then((s) => s.getFirm()).then((r) => setFirm(firmReady(r?.body) ? r.body : undefined), () => {}); }, []);
  return firm;
}
/** A day as the site writes it: 27-12-2026. */
const day = (ms: number) => { const d = new Date(ms); return [d.getDate(), d.getMonth() + 1, d.getFullYear()].map((n) => String(n).padStart(2, '0')).join('-'); };
const NO_NAME = "Add the borrower's name first: one payment opens one borrower's document.";

export function Downloads({ pre, doc: made, name: named, quiet, cards, level, one }: { pre: string; level?: string; doc: (today: string, preview?: boolean) => Doc | undefined; name: (kind: FileKind) => string;
  /** No filled button: the screen's one main action is elsewhere (the report when it misses a check, CHECK1). */
  quiet?: boolean;
  /** Each file a card with its use, the PDF first and marked as the one for the lender. */
  cards?: boolean;
  /** One button alone, for the format chosen beside it: "Download", or "Pay … and download" (REPORT37-W4). */
  one?: FileKind | 'print' }) {
  const id = (k: string) => (pre ? `${pre}-${k}` : k);
  // While a worked example is loaded (LoadExample.tsx), every file is marked fictional on every page and sheet, named so,
  // and free: it cannot stand as a paper, as the free preview cannot.
  const sample = useExampleOn(), example = !!sample;
  // Every paper but the free preview and an example carries its number, version and date (SUBS3, site/src/record.ts);
  // the project report stamps its own, in its declaration as well (REC1).
  // The firm's look (SUBS6), read once from the device's workspace, goes on every paper, the preview and an example too:
  // after the stamp, so a new look is never a new version of the paper.
  const firm = useFirm();
  const doc = (today: string, preview?: boolean) => {
    const d = made(today, preview), x = !d ? d : example ? markExample(d, sample?.about) : preview || pre === 'rep' ? d : stamped(pre, d, named('pdf'), today);
    // A Pro or Enterprise plan held here: its papers carry no "Made with Arthaganit" (D-BIZ-40); the preview keeps it.
    const y = x && !preview && !example && planHeld() ? unmarked(x) : x;
    return y && firm ? { ...y, firm } : y;
  };
  /** A final paper for a client's project: its PDF kept as the project's latest, for the client's papers in one zip. */
  const filed = (x: Doc | undefined) => {
    const a = activeFor(TOOL_OF[pre] ?? pre), s = a?.last;
    if (!a || !s) return;
    a.last = undefined;
    if (x && !example && !provisional(x)) a.filed?.(x, s);
  };
  const name = (kind: FileKind) => (example ? exampleFile(named(kind)) : named(kind));
  useEffect(() => { void warm(); void refreshPlan(); }, []);
  // The gate reads the address and this browser's passes, so only once mounted: until then it stands as the file says
  // (shut when live), and the server's page and the first paint agree (GOTCHAS: hydration). A payment re-reads it.
  const [mounted, setMounted] = useState(false), [, seen] = useState(0), [paying, setPaying] = useState(false), [err, setErr] = useState('');
  // A payment left for a UPI app is looked for from here too (P1d), and the note of it elsewhere on the page gives way.
  useEffect(() => { setMounted(true); const f = () => seen((n) => n + 1); addEventListener('paid', f); watchPayments(); return () => removeEventListener('paid', f); }, []);
  const files = useRef<HTMLDivElement>(null);
  // Only while they are drawn: on the desk the files stay mounted behind another tab, and there the note is the buyer's way back.
  useEffect(() => {
    const box = files.current?.parentElement; if (!box) return;
    let on = false; const look = () => { const now = box.getClientRects().length > 0; if (now !== on) { on = now; atDownloads(now ? 1 : -1); } };
    look(); const w = new ResizeObserver(look); w.observe(box);
    return () => { w.disconnect(); if (on) atDownloads(-1); };
  }, []);
  const file = name('pdf'), tool = toolOf(pre), price = priceFor(pre, level), paper = paperKey(nameOf(file));
  // What this paper costs now: the difference, when a lower level of the same report is paid and open (D-BIZ-45).
  const owes = mounted && !example ? dueFor(pre, file, level) : undefined, plan = mounted && !example && price && gateOn() ? planHeld() : undefined;
  const shut = example ? false : mounted ? locked(pre, file, level) : LIVE && !!price;
  // This borrower's payment, or, only while this document is unpaid, the other borrowers' paid in this browser (UX-83.2).
  const { mine, others } = mounted && !example && tool && price && gateOn() ? paidSaid(tool, paper) : { mine: undefined, others: [] };
  // Paid, but the check did not come back: the gate's one button checks it again, with no second payment (pay.ts).
  const due = mounted && !example && !!tool && owed(tool, paper, level);
  // A payment for this paper on its way (the buyer came back from a UPI app to a reloaded page): the gate waits for it.
  const wait = mounted && !example && shut ? waitingFor(pre, file, level) : undefined, holds = !!wait?.holds;
  // The payment for this paper failed (UX-79.3b): the gate says so, and its pay button is back at once.
  const fail = mounted && !example && shut && !wait && failedFor(pre, file, level);
  // The payment window was shut a moment ago: the gate's button says the payment is being checked (UX-83.3a).
  const closed = mounted && !example && shut && checkingFor(pre, file, level);
  // The bank confirmed this paper's payment after the window was shut or the tab reloaded (UX-83.3b): said once, until a file is taken.
  const [took, setTook] = useState(false);
  const late = !!mine && !took && foundHere(pre).some((p) => p.paper === paper);
  useEffect(() => setErr(''), [paper]);
  // The preview beside these files asks for a payment only while they wait for one (UX-79.2).
  const tell = useContext(Paywall);
  useEffect(() => { tell?.(shut); }, [tell, shut]);

  const now = () => new Date();
  // A paid paper's funnel (ANALYTICS1): each step counted by its tool's name alone, never the borrower's or a figure.
  const step = (s: SentStep) => { if (tool && !example) track('paper', paperName(s, tool)); };
  const hand0 = useRef<(kind: FileKind | 'print', follows?: boolean) => void>(() => {});
  const pay = () => {
    if (paying) return;
    if (!paper) return setErr(NO_NAME);
    // A payment on its way is only looked for again: "Check now" never opens a second payment window, not even when
    // the look finds the first one failed (the gate then says so, and the buyer taps Pay).
    if (holds && !due) { setPaying(true); setErr(''); void recover().finally(() => setPaying(false)); return; }
    // "Checkout started" and "paid" are not counted from this page (ORDERS1): our server counts each order once, when
    // it opens it and when Razorpay holds its captured payment, whatever this browser sends or blocks.
    setPaying(true); setErr('');
    // The one button says "Pay … and download", so the paid file follows by itself; a print opens a window, which a browser allows only on a tap.
    buy(pre, file, level).then((ok) => { if (!ok) return; if (one && one !== 'print') hand0.current(one, true); else files.current?.querySelector('button')?.focus(); })
      .catch((e: unknown) => setErr(payProblem(e))).finally(() => setPaying(false));
  };
  // The free preview: the paper's first pages alone (`freeParts`, UX-83.1), each marked so it cannot stand as the paper,
  // opened like Print. The statements, the ratios and the schedules are not in the file at all.
  const preview = () => {
    const d = now(), x = doc(isoDate(d), true);
    step('preview');
    if (x) openPdf({ ...x, preview: true, watermark: 'PREVIEW', mark: x.mark ? `Preview · ${x.mark}` : 'Preview' }, d, 'preview');
  };
  /** `follows`: the file that comes by itself once paid; the line saying the bank confirmed it stays for the buyer to read. */
  const hand = (kind: FileKind | 'print', follows = false) => {
    const d = now();
    const x = doc(isoDate(d));
    if (kind === 'print') openPdf(x, d); else save(x, kind, name(kind), d);
    if (!follows) setTook(true);
    filed(x);
    if (example || firstTake(pre, file, level)) step('download');
    if (!example) void countPaper();
  };
  hand0.current = hand;
  const take = (kind: FileKind | 'print') => () => (shut ? pay() : hand(kind));
  const top = <>
    {shut && price && <Gate id={id('pay')} price={owes?.price ?? price} up={owes?.from} paying={paying} err={err} named={!!paper} due={due} wait={holds ? wait : undefined} failed={fail} closed={closed} pre={pre} one={!!one} onPay={pay} onPreview={preview} />}
    {!shut && !mine && plan && <p data-testid={id('plan')} class="mt-3 text-sm text-ink">
      Your {plan.what} plan opens this document, until {day(plan.until)}.{plan.until - Date.now() < Math.min(SOON, (planPriceOf(plan.plan)?.remind ?? 15) * 86_400_000) ? <> <a class={LINK} href="/account/">Renew it on your account</a>.</> : ''}</p>}
    {!shut && late && <p data-testid={id('confirmed')} role="status" class="mt-3 flex items-start gap-2 text-sm font-semibold text-ink">
      <span aria-hidden="true" class="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-good-tint text-[0.625rem] text-good">✓</span>{PAY_WAIT.confirmed}</p>}
    {!shut && mine && <p data-testid={id('paid')} data-pay-at class="mt-3 text-sm text-ink">Paid for {mine.name}. Change a figure and download again, free, until {day(mine.until)}.</p>}
    {others.length > 0 && <p data-testid={id('paid-others')} class="mt-2 text-sm text-ink-muted">
      Paid in this browser for {others.map((o) => `${o.name} (until ${day(o.until)})`).join(', ')}. A document for another borrower is a new payment.</p>}
  </>;
  // One button for the format chosen beside it (REPORT37-W4): shut, the gate's own pay button is that one.
  if (one) return <><div ref={files} data-flow-report>{!shut && <button type="button" data-pay-at={mine ? undefined : ''} data-testid={id(one === 'print' ? 'print' : `download-${one}`)} data-main class={FILLED} onClick={take(one)}>{one === 'print' ? 'Print' : 'Download'}</button>}</div>{top}</>;
  if (cards) return <>{top}<div ref={files} data-flow-report><ul class="dl-cards mt-3">
    {([...KINDS.map(([k]) => k), 'print'] as const).map((kind) => {
      const [title, use, tag] = CARDS[kind], main = kind === 'pdf' && !quiet && !shut;
      return <li key={kind}><button type="button" data-testid={id(kind === 'print' ? 'print' : `download-${kind}`)} data-main={main || undefined}
        class="dl-card" onClick={take(kind)}>
        <span class="dl-tag" data-kind={kind} aria-hidden="true">{tag}</span>
        <span class="min-w-0 flex-1"><span class="dl-title">{kind === 'print' ? 'Print' : `Download ${title}`}</span><span class="dl-use">{use}</span></span>
        <span class="dl-arrow" aria-hidden="true">{shut ? '🔒' : kind === 'print' ? '→' : '↓'}</span>
      </button></li>;
    })}
  </ul></div></>;
  return <>{top}<div ref={files} data-flow-report class="mt-3 flex flex-wrap gap-2">
    {KINDS.map(([kind, label]) => <button key={kind} type="button" data-testid={id(`download-${kind}`)} data-main={(kind === 'pdf' && !quiet && !shut) || undefined} class={kind === 'pdf' && !quiet && !shut ? FILLED : BUTTON}
      onClick={take(kind)}><span>{shut && <span aria-hidden="true">🔒 </span>}{label}</span></button>)}
    <button type="button" data-testid={id('print')} class={BUTTON} onClick={take('print')}><span>{shut && <span aria-hidden="true">🔒 </span>}Print</span></button>
  </div></>;
}

/**
 * The gate (PAY1): the price as Rahul has it shown, plus GST; the sum it comes to, as a small bill, before anyone pays
 * (show-dont-tell); while no GST is charged (GST1), the price alone, the sum, with no bill and "No GST added" said; what one payment opens; the one button to pay, and the free preview beside it.
 */
/** D-BIZ-39: a plan says it ends this many days before its end. */
const SOON = 15 * 86_400_000;
const LEVEL_WHAT = (PRICE.papers.report as { levels?: Record<string, { what: string }> }).levels ?? {};
function Gate({ id, pre, price, up, paying, err, named, due, wait, failed, closed, one, onPay, onPreview }: {
  /** The compact gate under the notepad's pages: the button first, the same facts in a line each. */
  one?: boolean; id: string; pre: string; price: PaperPrice; up?: { level: string; until: number }; paying: boolean; err: string; named: boolean; due: boolean;
  /** A payment for this paper on its way: the button checks it and opens no second payment. */
  wait?: Waiting;
  /** This paper's last payment failed: said once, calmly, with the pay button back beside it. */
  failed?: boolean;
  /** The payment window was shut a moment ago and the order is being asked about (UX-83.3a). */
  closed?: boolean;
  onPay: () => void; onPreview: () => void }) {
  const row = 'flex justify-between gap-6';
  return <section data-testid={id} data-pay-at data-one={one || undefined} aria-labelledby={`${id}-h`} class={one ? 'dl-one' : 'mt-3 rounded-card border border-line bg-surface p-4'}>
    {one ? <h3 id={`${id}-h`} class="sr-only">The final copy, for the bank: <span data-testid={`${id}-price`}>{priceLine(price)}</span></h3> : <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <p id={`${id}-h`} class="text-base font-semibold text-ink">The final copy, for the bank</p>
      <p data-testid={`${id}-price`} class="text-xl font-semibold num text-ink">{priceLine(price)}</p>
    </div>}
    {up ? <p data-testid={`${id}-up`} class="mt-1 text-sm text-ink">You paid for the {LEVEL_WHAT[up.level]?.what.split(', ').pop() ?? 'lower'} level of this report: this level costs only the difference, and opens until {day(up.until)}, when that payment ends.</p>
      : <p class="mt-1 text-sm text-ink">One payment opens this document's {PAID_FILES} in this browser for {DAYS} days: change a figure and download again, free.</p>}
    {price.charged && <dl data-testid={`${id}-sum`} class="mt-3 max-w-xs text-sm num">
      <div class={row}><dt class="text-ink-muted">{price.what}</dt><dd>₹{rupeesOf(price.price)}</dd></div>
      <div class={row}><dt class="text-ink-muted">GST at {price.pct}%</dt><dd>₹{rupeesOf(price.gst)}</dd></div>
      <div class={`${row} mt-1 border-t border-line pt-1 font-semibold text-ink`}><dt>To pay</dt><dd>₹{rupeesOf(price.total)}</dd></div>
    </dl>}
    {!named && <p class="mt-3 text-sm text-ink">{NO_NAME}</p>}
    {wait && !err && <div data-testid={`${id}-wait`} role="status" class="mt-3 flex items-start gap-3 rounded-control bg-field px-3 py-2.5">
      <span aria-hidden="true" class="mt-1 size-4 shrink-0 rounded-full border-2 border-ink/20 border-t-ink motion-safe:animate-spin" />
      <div class="min-w-0">
        <p class="text-sm font-semibold text-ink">{wait.state === 'checking' ? PAY_WAIT.checking : PAY_WAIT.waiting}</p>
        <p class="mt-0.5 text-sm text-ink-muted">{PAY_WAIT.rest}</p>
        <Cancelled key={`${wait.paper}-${wait.level ?? ''}`} pre={pre} wait={wait} id={id} />
      </div>
    </div>}
    {failed && !err && <p data-testid={`${id}-failed`} role="status" class="mt-3 rounded-control bg-field px-3 py-2.5 text-sm text-ink">{PAY_WAIT.failed}</p>}
    <div class="mt-3 flex flex-wrap items-center gap-2">
      {/* While a payment waits there is no pay button to tap twice (UX-79.3b): a soft one that only checks it again. */}
      {/* Every button that only checks is soft, while it waits and while it works: the filled one is to pay or to open (UX-83.3c). */}
      {wait && !due ? <button type="button" data-testid={`${id}-check`} class={BUTTON} disabled={paying} aria-busy={paying || undefined} onClick={onPay}>{paying ? PAY_WAIT.busy : PAY_WAIT.now}</button>
        : <button type="button" data-testid={`${id}-button`} data-checking={(paying && (due || closed)) || undefined} class={paying && (due || closed) ? BUTTON : FILLED} disabled={paying} aria-busy={paying || undefined} onClick={onPay}>
          {paying ? (due || closed ? PAY_WAIT.status : 'Opening the payment…') : due ? 'Open what you paid for' : one ? `Pay ${priceLine(price)} and download` : `Pay ${priceLine(price)}`}</button>}
      {/* Beside the notepad (`one`) the free pages are already on screen: one button, to pay. */}
      {!one && <button type="button" data-testid={`${id}-preview`} class={BUTTON} onClick={onPreview}>See the free preview</button>}
    </div>
    <p class="mt-2 text-sm text-ink-muted">{price.charged ? '' : 'No GST added · '}UPI, card or net banking, by Razorpay · <a class="text-link underline" href="/refunds/">Refunds</a></p>
    {err && <p role="alert" class="mt-2 text-sm text-bad">{err}</p>}
  </section>;
}
