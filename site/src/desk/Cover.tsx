/**
 * The document's first page in the officer's notepad, and the drawings it can wear (REPORT37-W4, PR-31, over D-DOC-38).
 * Three covers of the report's own first page, each drawn from what the business makes, never a figure on them
 * (D-UX-437). The owner's words for what they make suggest the trade; nothing reaches the paper until they tap a cover.
 * On that tap the cover breaks into grains, flies from its small picture and lands on the page (flight.ts); the page
 * holds what it showed until it lands. What is on the page is what the PDF and the Word copy print.
 */
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { COVER_STYLES, TRADES, type CoverStyle, type Trade } from '../doc/cover-art';
import type { Block, Cover, Doc } from '../doc/doc';
import { SheetPage, Sheets, type Go } from '../doc/Sheets';
import { reportOf, type Report } from '../doc/sheets';
import { flyCover } from './flight';
import type { CoverPicked } from './contract';

type CoverBlock = Extract<Block, { kind: 'cover' }>;

export function CoverPage({ doc, report, cover, guess, onCover, onGo }: { doc: Doc; report: Report; cover?: CoverPicked; guess: Trade; onCover: (c: CoverPicked | undefined) => void; onGo?: Go }) {
  const [asked, setAsked] = useState<Trade>(), trade = cover?.trade ?? asked ?? guess;
  const base = doc.parts[0]?.blocks.find((b): b is CoverBlock => b.kind === 'cover');
  const page = useRef<HTMLDivElement>(null), [flight, setFlight] = useState<{ from: HTMLElement; was?: CoverPicked; to: CoverPicked }>();
  useLayoutEffect(() => {
    const sheet = page.current?.querySelector<HTMLElement>('.sheet');
    if (!flight || !sheet || !base) return;
    return flyCover({ from: flight.from, sheet, art: flight.to, cover: base, land: () => setFlight(undefined) });
  }, [flight]);
  // The page holds what it wore until the grains land; the typeset cover is the report's own first page, its lines too.
  const worn = flight ? flight.was : cover, wide = typeof matchMedia !== 'undefined' && matchMedia('(width >= 64rem)').matches;
  const drawn = (art: CoverPicked): Doc => ({ ...doc, mark: undefined, parts: [{ name: `cover-${art.style}`, blocks: [{ ...base!, mark: undefined, art } as Cover & { kind: 'cover' }] }] });
  const own = JSON.stringify(base?.art) === JSON.stringify(worn);
  const page1 = useMemo(() => (own || !base ? report : reportOf(worn ? drawn(worn) : { ...doc, parts: doc.parts.map((x, i) => (i ? x : { ...x, blocks: x.blocks.map((b) => (b.kind === 'cover' ? { ...b, art: undefined } : b)) })) }, true)), [own, report, worn?.style, worn?.trade]);
  // The three small pictures are laid out again only for other words or another trade, never on each render.
  const small = JSON.stringify([base && { ...base, art: undefined }, { ...doc, parts: undefined, mark: undefined }, trade]);
  const thumbs = useMemo(() => (base ? COVER_STYLES.map((c) => drawn({ style: c.id, trade })) : []), [small]);
  if (!base) return null;
  const pick = (style: CoverStyle, at: HTMLElement) => {
    if (cover?.style === style && cover.trade === trade) return;
    const to = { style, trade }, from = at.querySelector<HTMLElement>('.sheet');
    if (from) setFlight({ from, was: cover, to });
    onCover(to);
  };
  return <div class="pad-cover">
    <div class="cover-pick" data-testid="cover-pick">
      <label><span>Cover drawing</span>
        <select data-testid="cover-trade" value={trade} onChange={(e) => { const t = (e.currentTarget as HTMLSelectElement).value as Trade; setAsked(t); setFlight(undefined); if (cover) onCover({ ...cover, trade: t }); }}>
          {TRADES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
      {cover && <button type="button" class="pad-quiet-button" data-testid="cover-none" aria-label="Remove the drawing" onClick={() => { setFlight(undefined); onCover(undefined); }}>Remove</button>}
      <div role="group" aria-label="Cover" class="cover-pick-styles">{COVER_STYLES.map((c, i) => <button key={c.id} type="button" data-testid={`cover-style-${c.id}`} title={c.hint}
        aria-pressed={cover?.style === c.id} onClick={(e) => pick(c.id, e.currentTarget as HTMLElement)}>
        <span class="cover-thumb" aria-hidden="true"><Sheets doc={thumbs[i]} label="" cut small only={1} /></span>{c.label}</button>)}</div>
    </div>
    <div class="pad-cover-room"><div ref={page} class="pad-cover-sheet" data-pad-cover data-flying={flight ? '' : undefined}>
      <SheetPage r={page1} n={1} wide={wide} onGo={onGo} testid="pad-part" /></div></div>
  </div>;
}
