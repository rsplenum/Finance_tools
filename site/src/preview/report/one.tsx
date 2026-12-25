/**
 * The one Download button (UX-88.4): a tap makes the file chosen on "Your report", or, while the paper is shut, opens
 * its payment and hands the file over once it is paid. The price, the payment and what follows it are the live gate's
 * own (pay.ts); this is only its shortest screen, so nothing here decides what a paper costs or whether it is open.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { priceLine } from '../../../../engine/price';
import type { Doc } from '../../doc/doc';
import { unmarked } from '../../doc/firm';
import { day, NO_NAME, useFirm } from '../../Downloads';
import { isoDate, openPdf, save, warm, type FileKind } from '../../download';
import { track } from '../../events';
import { exampleFile, markExample, useExampleOn } from '../../LoadExample';
import { Cancelled, PAY_WAIT } from '../../PayReturn';
import { provisional, TOOL_OF } from '../../record';
import { countPaper, planHeld, refreshPlan } from '../../account/plan';
import { activeFor } from '../../clients/active';
import { paperName } from '../../../../worker/src/event-shape';
import { atDownloads, buy, checkingFor, dueFor, failedFor, firstTake, foundHere, gateOn, locked, nameOf, owed, paidSaid, paperKey, payProblem, priceFor, recover, toolOf, waitingFor, watchPayments } from '../../pay';

export type Way = FileKind | 'print';
export const WAYS: { id: Way; t: string }[] = [{ id: 'pdf', t: 'PDF' }, { id: 'xlsx', t: 'Excel' }, { id: 'docx', t: 'Word' }, { id: 'print', t: 'Print' }];
const PRE = 'rep';

export function OneDownload({ level, way, doc: made, name: named, children }: { level: string; way: Way; doc: (today: string, preview?: boolean) => Doc | undefined; name: (kind: FileKind) => string; children?: ComponentChildren }) {
  const example = !!useExampleOn(), firm = useFirm(), tool = toolOf(PRE), btn = useRef<HTMLButtonElement>(null);
  const [, seen] = useState(0), [paying, setPaying] = useState(false), [err, setErr] = useState(''), [took, setTook] = useState(false);
  useEffect(() => { void warm(); void refreshPlan(); }, []);
  useEffect(() => { const f = () => seen((n) => n + 1); addEventListener('paid', f); watchPayments(); atDownloads(1); return () => { removeEventListener('paid', f); atDownloads(-1); }; }, []);
  const name = (k: FileKind) => (example ? exampleFile(named(k)) : named(k)), file = name('pdf'), paper = paperKey(nameOf(file));
  useEffect(() => setErr(''), [paper]);
  const doc = (today: string, preview?: boolean) => {
    const d = made(today, preview), x = !d ? d : example ? markExample(d) : !preview && planHeld() ? unmarked(d) : d;
    return x && firm ? { ...x, firm } : x;
  };
  const shut = !example && locked(PRE, file, level), price = shut ? dueFor(PRE, file, level)?.price ?? priceFor(PRE, level) : undefined;
  const due = shut && !!tool && owed(tool, paper, level), wait = shut ? waitingFor(PRE, file, level) : undefined, holds = !!wait?.holds;
  const fail = shut && !wait && failedFor(PRE, file, level), closed = shut && checkingFor(PRE, file, level);
  const mine = !example && !shut && tool && gateOn() ? paidSaid(tool, paper).mine : undefined, late = !!mine && !took && foundHere(PRE).some((p) => p.paper === paper);

  const give = () => {
    const d = new Date(), x = doc(isoDate(d));
    if (way === 'print') openPdf(x, d); else save(x, way, name(way), d);
    setTook(true);
    const a = activeFor(TOOL_OF[PRE] ?? PRE), last = a?.last;
    if (a && last) { a.last = undefined; if (x && !example && !provisional(x)) a.filed?.(x, last); }
    if (tool && !example && firstTake(PRE, file, level)) track('paper', paperName('download', tool));
    if (!example) void countPaper();
  };
  const pay = () => {
    if (paying) return;
    if (!paper) return setErr(NO_NAME);
    setPaying(true); setErr('');
    // A payment on its way is only looked for again, never paid twice (the live gate's own rule).
    if (holds && !due) { void recover().finally(() => setPaying(false)); return; }
    // Paid: the file follows at once. A print opens a tab, which a browser allows only in a tap, so its button waits.
    buy(PRE, file, level).then((ok) => { if (ok && way !== 'print') give(); else if (ok) btn.current?.focus(); })
      .catch((e: unknown) => setErr(payProblem(e))).finally(() => setPaying(false));
  };
  const preview = () => {
    const d = new Date(), x = doc(isoDate(d), true);
    if (tool && !example) track('paper', paperName('preview', tool));
    if (x) openPdf({ ...x, preview: true, watermark: 'PREVIEW', mark: x.mark ? `Preview · ${x.mark}` : 'Preview' }, d, 'preview');
  };
  const say = !shut ? (way === 'print' ? 'Print' : 'Download') : paying ? (due || closed || holds ? PAY_WAIT.status : 'Opening the payment…') : due ? 'Open what you paid for' : holds ? PAY_WAIT.now : 'Pay and download';
  return <div class="mf-one" data-pay-at>
    <button ref={btn} type="button" class={`mf-get${holds && !due ? ' soft' : ''}`} data-testid={shut ? 'rep-pay-button' : `rep-${way === 'print' ? 'print' : `download-${way}`}`} disabled={paying} aria-busy={paying || undefined} onClick={shut ? pay : give}>{say}</button>
    {err && <p role="alert" class="bad">{err}</p>}
    {holds && !err && <div role="status"><p><strong>{wait!.state === 'checking' ? PAY_WAIT.checking : PAY_WAIT.waiting}</strong> {PAY_WAIT.rest}</p><div class="tw"><Cancelled key={`${wait!.paper}-${wait!.level ?? ''}`} pre={PRE} wait={wait!} id="rep-pay" /></div></div>}
    {fail && !err && <p role="status">{PAY_WAIT.failed}</p>}
    {price && !holds && <p class="num" data-testid="rep-pay-price">{priceLine(price)}, by Razorpay. <a href="/refunds/">Refunds</a> <button type="button" class="mf-free" onClick={preview}>See the free preview</button></p>}
    {late && <p role="status">{PAY_WAIT.confirmed}</p>}
    {mine && !late && <p>Paid for {mine.name}. Change a figure and download again, free, until {day(mine.until)}.</p>}
    {children}
  </div>;
}
