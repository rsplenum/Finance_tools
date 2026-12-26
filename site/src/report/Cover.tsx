/**
 * The report's first page in the officer's notepad, and the drawings it can wear (REPORT37-W4, PR-31, over D-DOC-38).
 * Three covers of the report's own first page, each drawn from what the business makes, never a figure on them
 * (D-UX-437). The owner's words for what they make suggest the trade; nothing reaches the paper until they tap a cover.
 * On that tap the cover breaks into grains, flies from its small picture and lands on the page (flight.ts); the page
 * holds what it showed until it lands. What is on the page is what the PDF and the Word copy print.
 */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COVER_STYLES, TRADES, tradeOf, type CoverStyle, type Trade } from '../doc/cover-art';
import type { Block, Cover, Doc, Part } from '../doc/doc';
import { Paper } from '../Paper';
import { flyCover } from './flight';
import { factsOf, type ReportState } from './model';

export type CoverPicked = { style: CoverStyle; trade: Trade };
type CoverBlock = Extract<Block, { kind: 'cover' }>;

/** The trade the owner's own words name: what the business does, then what it sells. */
export const tradeIn = (s: ReportState): Trade => tradeOf([factsOf(s).activity, ...s.products.map((p) => p.name)].map((t) => t.trim()).filter(Boolean)) ?? 'general';

export function CoverPage({ doc, part, cover, guess, onCover }: { doc: Doc; part: Part; cover?: CoverPicked; guess: Trade; onCover: (c: CoverPicked | undefined) => void }) {
  const [asked, setAsked] = useState<Trade>(), trade = cover?.trade ?? asked ?? guess;
  const base = part.blocks.find((b): b is CoverBlock => b.kind === 'cover');
  const page = useRef<HTMLDivElement>(null), [flight, setFlight] = useState<{ from: HTMLElement; was?: CoverPicked; to: CoverPicked }>();
  useLayoutEffect(() => {
    const sheet = page.current?.querySelector<HTMLElement>('.sheet');
    if (!flight || !sheet || !base) return;
    return flyCover({ from: flight.from, sheet, art: flight.to, cover: base, land: () => setFlight(undefined) });
  }, [flight]);
  if (!base) return null;
  const drawn = (art: CoverPicked): Doc => ({ ...doc, mark: undefined, parts: [{ name: `cover-${art.style}`, blocks: [{ ...base, mark: undefined, art } as Cover & { kind: 'cover' }] }] });
  // The page holds what it wore until the grains land; the typeset cover is the report's own first page, its lines too.
  const worn = flight ? flight.was : cover, plain: Part = { ...part, blocks: part.blocks.map((b) => (b.kind === 'cover' ? { ...b, art: undefined } : b)) };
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
      <div role="group" aria-label="Cover" class="cover-pick-styles">{COVER_STYLES.map((c) => <button key={c.id} type="button" data-testid={`cover-style-${c.id}`} title={c.hint}
        aria-pressed={cover?.style === c.id} onClick={(e) => pick(c.id, e.currentTarget as HTMLElement)}>
        <span class="cover-thumb" aria-hidden="true"><Paper doc={drawn({ style: c.id, trade })} label="" bare cut only={1} /></span>{c.label}</button>)}</div>
    </div>
    <div class="pad-cover-room"><div ref={page} class="pad-cover-sheet" data-pad-cover data-flying={flight ? '' : undefined}>
      <Paper doc={worn ? drawn(worn) : { ...doc, parts: [plain] }} label="The cover" bare cut only={1} /></div></div>
  </div>;
}
