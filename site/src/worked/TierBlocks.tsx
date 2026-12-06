/**
 * The tiers drawn to scale (UX-19.7): a block for each tier, as wide as its instalments and as tall as its EMI, the EMI
 * written on it and the surplus a dashed line over it; a tier whose EMI was set is filled, one worked out is outlined.
 * The page and the paper (Paper.tsx) draw the same TierDrawing the PDF draws (doc/layout.ts); it words nothing itself.
 */
import { tierScale, type TierDrawing } from '../doc/doc';

export function TierBlocks({ d, heading = true }: { d: TierDrawing; heading?: boolean }) {
  const { height } = tierScale(d), pct = (v: number) => `${(height(v) * 100).toFixed(2)}%`;
  const spoken = d.rows.map((r) => `${r.label}: ${r.emiText}, ${r.countText}, ${r.set ? d.keys.set : d.keys.worked}${r.surplusText ? `, surplus ${r.surplusText}` : ''}`).join('; ');
  const anySurplus = d.rows.some((r) => r.surplus !== undefined), anySet = d.rows.some((r) => r.set), anyWorked = d.rows.some((r) => !r.set);
  return <figure class="tiers" data-testid="tier-blocks">
    {heading && <p class="sheet-heading tiers-title">{d.title}</p>}
    <div class="tiers-plot" role="img" aria-label={`${d.title}. ${spoken}`}>
      {d.rows.map((r) => <div key={r.label} class="tiers-col" style={{ flexGrow: r.count }}>
        <div class="tiers-area">
          <div class="tiers-block" data-set={r.set ? '' : undefined} style={{ height: pct(r.emi) }} />
          {/* Over the block's top, or over the surplus line where that runs just above it, so the line never strikes the figure. */}
          <span class="tiers-emi" style={{ bottom: pct(r.surplus !== undefined && r.surplus > r.emi && height(r.surplus) - height(r.emi) < 0.14 ? r.surplus : r.emi) }}>{r.emiText}</span>
          {r.surplus !== undefined && <i class="tiers-surplus" style={{ bottom: pct(r.surplus) }} />}
        </div>
        <p class="tiers-label"><b>{r.label}</b><span>{r.countText}</span></p>
      </div>)}
    </div>
    <p class="tiers-key" aria-hidden="true">
      {anySet && <span><i class="tiers-swatch" data-set="" />{d.keys.set}</span>}
      {anyWorked && <span><i class="tiers-swatch" />{d.keys.worked}</span>}
      {anySurplus && <span><i class="tiers-swatch-line" />{d.keys.surplus}</span>}
    </p>
  </figure>;
}
