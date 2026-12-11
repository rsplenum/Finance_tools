/**
 * The cover drawn from the business (COVER1, D-UX-437; REVIEW.md "The plan" 4): three covers of the report's own first
 * page, each drawn from what the business makes, never a figure on them. The borrower's words for what they make suggest
 * the trade (`tradeOf`, word lists, no AI yet); nothing reaches the paper until they tap a cover, and that tap is their
 * confirmation. Each cover is the whole first page (REV43b), composed from the business's name, so the three differ. The
 * trade read from the words comes first; the others wait behind "Another trade", so a phone shows a few buttons, not
 * nineteen. "No drawing" takes it off. Buttons, not boxes: no question is added to the page's count (rule 17).
 */
import { useState } from 'preact/hooks';
import { COVER_STYLES, TRADES, tradeOf, type CoverStyle, type Trade } from '../doc/cover-art';
import type { Block, Doc } from '../doc/doc';
import { Paper } from '../Paper';
import { BUTTON, HINT } from '../fields';
import { factsOf, type ReportState } from './model';

type Update = (f: (s: ReportState) => ReportState) => void;
const chip = (on: boolean, small = false) => `min-h-11 rounded-full border ${small ? 'px-3 text-sm' : 'px-4 text-base'} lg:min-h-10 ${on ? 'border-ink bg-ink font-medium text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`;

/** The words the trade is read from: what the business does, then what it sells. */
export const coverWords = (s: ReportState) => [factsOf(s).activity, ...s.products.map((p) => p.name)].map((t) => t.trim()).filter(Boolean);

export function CoverPick({ s, update, paper }: { s: ReportState; update: Update; paper: Doc }) {
  const words = coverWords(s), guess = tradeOf(words), [picked, setPicked] = useState<Trade | undefined>(undefined), [more, setMore] = useState(false);
  const trade: Trade = s.cover?.trade ?? picked ?? guess ?? 'general';
  const said = guess && words.find((w) => tradeOf([w]) === guess);
  const base = paper.parts.flatMap((p) => p.blocks).find((b): b is Extract<Block, { kind: 'cover' }> => b.kind === 'cover');
  if (!base) return null;
  const pickTrade = (t: Trade) => { setPicked(t); setMore(false); if (s.cover) update((x) => ({ ...x, cover: { ...x.cover!, trade: t } })); };
  const pickStyle = (style: CoverStyle) => update((x) => ({ ...x, cover: { style, trade } }));
  const sample = (style: CoverStyle, t: Trade): Doc => ({ ...paper, mark: undefined, parts: [{ name: `cover-${style}`, blocks: [{ ...base, mark: undefined, art: { style, trade: t } }] }] });

  return <section id="cover-pick" data-testid="cover-pick" class="mt-10" aria-labelledby="cover-pick-h">
    <h4 id="cover-pick-h" class="font-medium text-ink">A cover drawn from what you make</h4>
    <p class={HINT}>{said && trade === guess ? <>From “{said}”: {TRADES.find((x) => x.id === guess)!.label.toLowerCase()}. Not right? Pick another.</>
      : guess || trade !== 'general' ? 'Drawn from what the business makes.' : 'Nothing in your words names a trade yet, so these are drawn for any business. Pick what it makes for its own.'}</p>
    <div role="group" aria-label="What the business makes" class="mt-3 flex flex-wrap gap-2">
      {TRADES.filter((t) => more || t.id === trade || t.id === guess).map((t) => <button key={t.id} type="button" data-testid={`cover-trade-${t.id}`} aria-pressed={trade === t.id} class={chip(trade === t.id, more)} onClick={() => pickTrade(t.id)}>{t.label}</button>)}
      <button type="button" data-testid="cover-trade-more" aria-expanded={more} class={`${chip(false, more)} text-ink-muted`} onClick={() => setMore(!more)}>{more ? 'Fewer' : 'Another trade'}</button>
    </div>
    <>
      <div role="group" aria-label="Pick a cover" class="mt-4 grid max-w-3xl grid-cols-3 gap-3">
        {COVER_STYLES.map((c) => {
          const on = s.cover?.style === c.id && s.cover.trade === trade;
          return <button key={c.id} type="button" data-testid={`cover-style-${c.id}`} aria-pressed={on} onClick={() => pickStyle(c.id)}
            class={`group flex flex-col gap-2 rounded-control p-1.5 text-left outline-offset-2 ${on ? 'bg-ink/8 ring-2 ring-ink' : 'hover:bg-ink/6'}`}>
            <span class="cover-thumb" aria-hidden="true"><Paper doc={sample(c.id, trade)} label="" bare cut only={1} /></span>
            <span class="px-0.5 text-sm leading-snug"><span class="block font-medium text-ink">{c.label}</span><span class="block text-ink-muted">{c.hint}</span></span>
          </button>;
        })}
      </div>
      <p class={`${HINT} mt-3`} aria-live="polite">{s.cover
        ? <>On the cover: {COVER_STYLES.find((c) => c.id === s.cover!.style)!.label.toLowerCase()}, drawn from {TRADES.find((x) => x.id === s.cover!.trade)!.label.toLowerCase()}. <button type="button" data-testid="cover-none" class={`${BUTTON} ml-1 align-middle`} onClick={() => update((x) => { const { cover: _, ...rest } = x; return rest; })}>No drawing</button></>
        : 'Tap one to put it on the report; until then the cover is plain.'}</p>
    </>
  </section>;
}
