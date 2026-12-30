/**
 * The document's first page in the officer's notepad, and the covers it can wear (REPORT37-W4, PR-31; UX-118.1, as Rahul's
 * reference lays them out): what goes on the cover, then three small covers to choose from, beside the page on a wide pane
 * and over it on a phone. A project report's are drawn from what the business makes, a loan's from the loan (cover-loan.ts),
 * never a figure of the report's on them (D-UX-437). Nothing reaches the paper until one is tapped; the tapped cover flies
 * from its small picture to the page (cover-turn.ts). What is on the page is what the PDF and the Word copy print.
 */
import { Component } from 'preact';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { COVER_STYLES, TRADES, type CoverStyle, type Trade } from '../doc/cover-art';
import { isLoanArt } from '../doc/cover-loan';
import type { Block, Cover, Doc } from '../doc/doc';
import { SheetPage, Sheets, type Go } from '../doc/Sheets';
import { reportOf, type Report } from '../doc/sheets';
import { still } from '../still';
import { flyCover, whenIdle } from './cover-turn';
import type { CoverPicked } from './contract';

type CoverBlock = Extract<Block, { kind: 'cover' }>;
const keyOf = (c: CoverPicked | undefined) => (c ? `${c.trade}-${c.style}` : 'typeset');

/** The same page: one laid out again for the whole paper reads the same as the one drawn for the pick (a drawn cover alone, whose page says nothing of the paper's other pages; it prints neither the notes nor the contents, which take the page after it). */
const samePage = (a: Report, b: Report) => a.sheets[0] === b.sheets[0] || (a.accent === b.accent && a.watermark === b.watermark && !!artOf(a) && !!artOf(b) && saysOf(a) === saysOf(b));
const saysOf = (r: Report) => JSON.stringify(r.sheets[0], (k, v) => (k === 'notes' || k === 'contents' ? undefined : v));
const artOf = (r: Report) => { const f = r.sheets[0]?.frags[0]; return f?.k === 'art' && !!f.leaf; };
/** One cover on the page: drawn again only for another page, never because the desk was. */
class Face extends Component<{ r: Report; wide: boolean; go: Go; testid?: string }> {
  shouldComponentUpdate(n: { r: Report; wide: boolean }) { return !samePage(n.r, this.props.r) || n.wide !== this.props.wide; }
  render() { const { r, wide, go, testid } = this.props; return <SheetPage r={r} n={1} wide={wide} onGo={go} testid={testid} />; }
}

export function CoverPage({ doc, report, cover: given, guess, details, onCover, onGo }: { doc: Doc; report: Report; cover?: CoverPicked; guess: Trade; details?: ComponentChildren; onCover: (c: CoverPicked | undefined) => void; onGo?: Go }) {
  // A pick is worn here at once and handed to the tool when it lands: the tool works its whole page and paper out again
  // for it, which held the first frame of the flight. A touch anywhere, or leaving the page, hands it over before that.
  const [mine, setMine] = useState<{ c?: CoverPicked }>(), held = useRef<{ c?: CoverPicked }>(), tell = useRef(onCover), cover = mine ? mine.c : given;
  tell.current = onCover;
  const settle = () => { const h = held.current; if (!h) return; held.current = undefined; tell.current(h.c); setMine(undefined); };
  // Another cover tapped while one flies takes its place, so that tap hands nothing over and leaves at once too.
  const elsewhere = (e: Event) => { if (!picks.current?.contains(e.target as Node)) settle(); };
  useEffect(() => { addEventListener('pointerdown', elsewhere, true); addEventListener('keydown', elsewhere, true); return () => { removeEventListener('pointerdown', elsewhere, true); removeEventListener('keydown', elsewhere, true); settle(); }; }, []);
  const loan = isLoanArt(guess), [asked, setAsked] = useState<Trade>(), trade = loan ? guess : cover?.trade ?? asked ?? guess, worn = cover && { style: cover.style, trade };
  const base = doc.parts[0]?.blocks.find((b): b is CoverBlock => b.kind === 'cover');
  const picks = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null), go = useRef(onGo), turn = useRef<{ from?: DOMRect; back: boolean }>();
  go.current = onGo;
  const wide = typeof matchMedia !== 'undefined' && matchMedia('(width >= 64rem)').matches;
  const drawn = (art: CoverPicked): Doc => ({ ...doc, mark: undefined, parts: [{ name: `cover-${art.style}`, blocks: [{ ...base!, mark: undefined, art } as Cover & { kind: 'cover' }] }] });
  // The page wears the picked cover at once, before the paper's other pages are laid out with it.
  const own = keyOf(base?.art) === keyOf(worn);
  // The three small covers are laid out again only for other words or another trade, never on each render.
  const small = JSON.stringify([base && { ...base, art: undefined }, { ...doc, parts: undefined, mark: undefined }, trade]);
  const thumbs = useMemo(() => (base ? COVER_STYLES.map((c) => <Sheets doc={drawn({ style: c.id, trade })} label="" cut small only={1} />) : []), [small]);
  // Each cover's page, laid out once.
  const pages = useMemo(() => new Map<string, Report>(), [small, doc.mark]);
  const pageOf = (art: CoverPicked) => { const k = keyOf(art), r = pages.get(k) ?? reportOf({ ...drawn(art), mark: doc.mark, parts: [{ ...drawn(art).parts[0], name: doc.parts[0].name }] }, true); pages.set(k, r); return r; };
  const page1 = useMemo(() => (own || !base ? report : worn ? pageOf(worn) : reportOf({ ...doc, parts: [{ ...doc.parts[0], blocks: [{ ...base, art: undefined } as CoverBlock] }] }, true)), [own, report, keyOf(worn)]);
  // The three large covers are drawn out of sight while the page is idle, one at a time, so a tap has nothing left to draw
  // and the cover leaves at once (on a slow phone the drawing held it for most of a second).
  const [ahead, setAhead] = useState(0);
  useEffect(() => (base && ahead < COVER_STYLES.length && !still() ? whenIdle(() => setAhead(ahead + 1), 250) : undefined), [ahead, !base]);
  /** The cover the page wore, under the one that lands on it, or over the page as it flies back. */
  const [was, setWas] = useState<{ key: string; r: Report; back: boolean }>();
  const wear = (next: CoverPicked | undefined) => {
    const box = picks.current?.querySelector(`[data-testid="cover-style-${(next ?? worn)?.style}"] .cover-thumb`)?.getBoundingClientRect();
    if (!still()) { turn.current = { from: box, back: !next }; setWas({ key: keyOf(worn), r: page1, back: !next }); held.current = { c: next }; setMine({ c: next }); } else onCover(next);
  };
  const now = keyOf(worn);
  useLayoutEffect(() => {
    const t = turn.current, flies = page.current?.querySelector<HTMLElement>(':scope > [data-over]');
    turn.current = undefined;
    const landed = () => { setWas((w) => (w?.key === now ? w : undefined)); if (held.current && keyOf(held.current.c && { style: held.current.c.style, trade: held.current.c.trade }) === now) settle(); };
    if (t && flies) flyCover(flies, t.from, t.back, landed); else settle();
  }, [now]);
  if (!base) return null;
  const pick = (style: CoverStyle) => { if (worn?.style !== style) wear({ style, trade }); };
  // Every cover keeps its place in the page: the one worn, the one it covers or leaves, and those drawn ahead, out of sight.
  const old = was && was.key !== now ? was : undefined, faces = new Map<string, Report>();
  for (const c of COVER_STYLES.slice(0, ahead)) faces.set(keyOf({ style: c.id, trade }), pageOf({ style: c.id, trade }));
  if (old) faces.set(old.key, old.r);
  faces.set(now, page1);
  const over = old?.back ? old.key : now;
  const face = ([key, r]: [string, Report]) => <div key={key} class="cover-face" data-over={key === over ? '' : undefined} data-was={key === old?.key ? '' : undefined} data-ahead={key !== now && key !== old?.key ? '' : undefined}
    aria-hidden={key !== now || undefined} inert={key !== now && !artOf(r)}><Face r={r} wide={wide} go={(...a: Parameters<Go>) => go.current?.(...a)} testid="pad-part" /></div>;
  return <div class="pad-cover">
    <div class="cover-ask">
      {!loan && <label><span>Cover drawing</span>
        <select data-testid="cover-trade" value={trade} onChange={(e) => { const t = (e.currentTarget as HTMLSelectElement).value as Trade; setAsked(t); if (cover && cover.trade !== t) wear({ ...cover, trade: t }); }}>
          {TRADES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>}
      {details}
    </div>
    <div class="cover-pick" data-testid="cover-pick" ref={picks}>
      <h3 id="cover-pick-h">Choose a cover</h3>
      <div role="group" aria-labelledby="cover-pick-h" class="cover-pick-styles">{COVER_STYLES.map((c, i) => <button key={c.id} type="button" data-testid={`cover-style-${c.id}`} title={c.hint}
        aria-pressed={worn?.style === c.id} onClick={() => pick(c.id)}><span class="cover-thumb" aria-hidden="true">{thumbs[i]}</span><span class="sr-only">{c.label} cover</span></button>)}</div>
      {cover && <button type="button" class="pad-quiet-button" data-testid="cover-none" aria-label="Remove the drawing" onClick={() => wear(undefined)}>Remove</button>}
    </div>
    <div class="pad-cover-room"><div ref={page} class="pad-cover-sheet" data-pad-cover>{[...faces].map(face)}</div></div>
  </div>;
}
