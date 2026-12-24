/**
 * The mixes of smaller changes (FIX1, D-UX-346, D-UX-351; CHECK1): the last part of "Make it work", after the single
 * ways. One quiet button gives up to three whole plans that pass every check, each a card of its moves as "was →
 * becomes" with "Use this", the same words as every way above it. When no single way works (`auto`) the mixes are
 * worked without the tap, since they are then the only answer. When none passes within the limits, one card, "The
 * nearest", says what stays short, each with a link to its box. Each plan is on Make it work's card (TWIN2); one whose
 * repayment was taken to whole years has the plan as found beside it (D-POL-24). The plans come from engine/solve.ts through model.ts;
 * nothing is worked here. The search runs the report some hundreds of times, so it starts after "Working it out…" has
 * painted, and shows only on the answers it was worked on.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { afterDraw, BUTTON, HINT } from '../fields';
import { W } from './words';
import { solvedOf, type FixCard, type FixView, type ReportState } from './model';
import { Ways, type WayPart } from '../MakeItWork';
import { DscrBars, ratio } from './Mend';
import type { LockId } from '../../../engine/mend';

/** The test ids of a plan's card, as the site check reads them. */
const FIX_ID: Partial<Record<WayPart, string>> = { card: 'plan', lines: 'moves', brings: 'brings', passes: 'passes', use: 'use', least: 'least', 'use-least': 'use-least' };
const FIX_TID = (part: WayPart, id: string) => (FIX_ID[part] ? `rep-fix-${FIX_ID[part]}-${id}` : undefined);

export function FixIt({ s, useFix, toField, auto, locks = [] }: { s: ReportState; useFix: (c: FixCard) => void; toField: (id: string) => (e: Event) => void;
  /** The sides the borrower holds (MEND1): the plans are worked without them. */
  locks?: LockId[];
  /** No single way makes it work: the mixes are worked at once, and nothing takes the focus as they arrive. */
  auto?: boolean }) {
  const on = useMemo(() => JSON.stringify([s, locks]), [s, locks]);
  const [got, setGot] = useState<{ on: string; v: FixView | undefined }>();
  const [asked, setAsked] = useState<string>();
  const wanted = auto || asked === on;
  useEffect(() => {
    if (!wanted || got?.on === on) return;
    // Where the tap left the focus: the plans take it only if it is still there when they are drawn.
    const from = document.activeElement;
    const t = setTimeout(() => {
      setGot({ on, v: solvedOf(s, locks) });
      if (!auto) afterDraw(() => document.querySelector<HTMLElement>('[data-testid="rep-fix-plans"]')?.focus(), 1, from);
    }, 50);
    return () => clearTimeout(t);
  }, [wanted, on]);
  const v = got?.on === on ? got : undefined;
  if (!v) return <div class="mt-4">
    {wanted ? <p data-testid="rep-fix-wait" role="status" class="text-sm text-ink">{W.fixWait}</p>
      : <><button type="button" data-testid="rep-fix" class={BUTTON} onClick={() => setAsked(on)}>{W.mixAsk}</button>
        <p class={HINT}>{W.mixLead}</p></>}
  </div>;
  const f = v.v;
  return <div data-testid="rep-fix-plans" tabIndex={-1} class="mt-4">
    {!f ? <p data-testid="rep-fix-none" class="text-sm text-ink">{W.fixNone}</p>
      : f.plans.length ? <>
        <h4 class="mt-8 text-sub text-ink">{W.plans}</h4>
        <Ways class="mend-plans mt-3 grid gap-3" ways={f.plans.map((c) => ({ ...c, c,
          art: <DscrBars small bars={c.bars} level={c.level} label={`With this plan, the DSCR by year: ${c.bars.map((b) => ratio(b.dscr, c.level)).join(', ')}`} /> }))} tid={FIX_TID} use={W.use} onUse={(w) => useFix(w.c)} onLeast={(w) => w.c.least && useFix(w.c.least.card)} />
      </> : <div data-testid="rep-fix-nearest" class="rounded-card border border-line bg-field px-4 py-3">
        <p class="font-medium text-ink">{W.fixNearest}</p>
        <p class="mt-1 text-sm text-ink">{W.fixNearestLead}</p>
        <ul class="mt-1 space-y-1 text-sm">{f.nearest?.still.map((t) => <li key={t.text} class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span class="text-bad">{t.text}</span>
          <a href={`#${t.field}`} class={BUTTON} onClick={toField(t.field)}>{t.box}</a>
        </li>)}</ul>
      </div>}
  </div>;
}
