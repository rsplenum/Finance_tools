/**
 * Every ratio, year by year (RATIOS), at a glance: a row a ratio under its group, its name, how it reads in a word (a chip
 * whose tone is the verdict's: never green under a miss), the usual level where lenders set one, and what it means in a
 * line; then one small bar a year on the ratio's own scale with its figure under it. A benchmark ratio's bars stand on the
 * level scale (level-scale.ts), the level a firm line across them, a bar past the cap cut with a break (POL6); a year that misses it is told three ways, never by
 * colour alone: its bar and figure in the warning colour and an arrow beside the figure (↓ under a least, ↑ over a most).
 * A ratio whose every miss is by less than NEAR_PCT of its benchmark (D-POL-66) reads "Near", its near years in amber.
 * A ratio with no level draws each year against its largest, from a middle line when a year is below nil. A dash says
 * why under the row. Every figure and verdict is the engine's (engine/ratio-set.ts), as the papers print them; nothing is
 * worked out here but each bar's share of its box. Shared by the project report and the CMA (and PROJ1's projections).
 *
 * RATIOS fix 4: eighteen rows ran about 2,900 px on a phone. The block now leads with the verdict and the ratios a lender
 * holds a level for, the ones that miss first; the rest (margins, returns, days, break-even) sit under one closed fold.
 */
import { GROUPS, NEAR_PCT, ratioFigure, verdictWord, type RatioRow } from '../../../engine/ratio-set';
import { levelShare } from './level-scale';
import { keepYears } from '../fields';

const TONE: Record<RatioRow['verdict'], string> = {
  meets: 'bg-good-tint text-good', near: 'bg-warn-tint text-warn', short: 'bg-bad-tint text-bad',
  rising: 'bg-ink/6 text-ink', falling: 'bg-ink/6 text-ink', steady: 'bg-ink/6 text-ink', varies: 'bg-ink/6 text-ink', one: 'bg-ink/6 text-ink-muted',
};
const UNIT: Record<RatioRow['unit'], string> = { times: 'times', pct: '%', days: 'days' };

/** The benchmark in words ("benchmark 1.10 or more", RC-4), the page's and the papers' alike. */
const usual = (w: RatioRow) => (w.level === undefined ? '' : `benchmark ${ratioFigure(w, w.level, true)} or ${w.at === 'most' ? 'less' : 'more'}`);

/** Each bar's place in its box, as CSS: bottom and height in per cent. */
function barsOf(w: RatioRow) {
  const ns = w.years.map((y) => y.value).filter((v): v is number => v !== undefined);
  if (w.level !== undefined) {
    const { share, line, broken } = levelShare(w.level, ns.map((v) => Math.max(0, v)));
    return { line: line * 100, at: (v: number) => ({ bottom: 0, height: share(Math.max(0, v)) * 100 }), broken };
  }
  const most = Math.max(...ns.map(Math.abs), 0), base = ns.some((v) => v < 0) ? 50 : 0;
  return {
    line: base || undefined, broken: () => false,
    at: (v: number) => (most === 0 ? { bottom: base, height: 0 }
      : v >= 0 ? { bottom: base, height: (v / most) * (100 - base) } : { bottom: base + (v / most) * base, height: (-v / most) * base }),
  };
}

/** Those that miss, by name while they are few; never a count of the whole, which the answer above counts its own way
 * (RC1: "8 benchmarks" in the answer beside "All 7" here, the answer holding the average DSCR read once). */
const missNames = (rows: RatioRow[]) => rows.length > 2 ? `${rows.length} ratios` : rows.map((w) => w.label).join(' and ');

/** `wait`: why no ratio is read against a usual level yet (a fact still needed, CLAUDE.md 14), said where the count would be. */
export function RatioYears({ rows, id, title, lede, wait, testid = 'ratio-years' }: { rows: RatioRow[]; id: string; title: string; lede: string; wait?: string; testid?: string }) {
  if (!rows.length) return null;
  const fys = rows[0].years.map((y) => y.fy);
  // A near ratio still misses (D-POL-66): counted with those that fall short, after them.
  const missing = (w: RatioRow) => w.verdict === 'short' || w.verdict === 'near';
  const short = rows.filter(missing).length, read = rows.filter((w) => w.level !== undefined).length;
  const allNear = short > 0 && rows.filter(missing).every((w) => w.verdict === 'near');
  // The lead: the ratios read against a usual level, those that fall short first, then the near ones; the rest under one fold.
  const lead = [...rows.filter((w) => w.verdict === 'short'), ...rows.filter((w) => w.verdict === 'near'), ...rows.filter((w) => w.level !== undefined && !missing(w))];
  const rest = rows.filter((w) => !lead.includes(w));
  // A year no ratio reads against its level (the CMA's audited years) stands for the trend, its bars muted: the count
  // names the first year read, so "every year" never covers a year that was not judged.
  const judged = fys.filter((_, k) => rows.some((w) => w.years[k].read)), from = judged.length < fys.length && judged.length ? judged[0] : '';
  const fromYear = from && <> from {keepYears(from)}</>;
  return <section id={id} data-testid={testid} tabIndex={-1} aria-labelledby={`${id}-h`} class="mt-10">
    <h3 id={`${id}-h`} class="text-sub text-ink">{title}</h3>
    <p class="mt-1 text-ink">{lede}</p>
    {wait && !read && <p data-testid={`${testid}-wait`} class="mt-1 text-sm text-ink-muted">{wait}</p>}
    {read > 0 && <p data-testid={`${testid}-count`} class={`mt-1 text-sm font-medium ${allNear ? 'text-warn' : short ? 'text-bad' : 'text-ink-muted'}`}>
      {short ? `${missNames(lead.slice(0, short))} ${short === 1 ? 'misses its' : 'miss their'} benchmark${allNear ? ` by under ${NEAR_PCT}%` : ''} in a year or more` : 'Every ratio with a benchmark meets it in every year'}{fromYear}.
      {from && ' The years before are shown for the trend, not judged.'}</p>}
    {lead.length > 0 && <div data-testid={`${testid}-lead`} class="paper mt-3 rounded-card px-4 py-2 sm:px-5">
      <Groups rows={lead} fys={fys} judged={judged} testid={testid} />
    </div>}
    {rest.length > 0 && <details data-testid={`${testid}-more`} class="group paper mt-3 rounded-card">
      <summary class="flex min-h-11 cursor-pointer items-center gap-2 px-4 py-2 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span class="shrink-0 font-medium text-ink">{lead.length ? `All ratios: ${rest.length} more` : `All ${rest.length} ratios`}</span>
        <span class="min-w-0 text-sm text-ink-muted">{lead.length ? 'margins, returns, days and break-even' : ''}</span>
        <span class="ml-auto text-xs text-link underline underline-offset-4"><span class="group-open:hidden">Show</span><span class="hidden group-open:inline">Hide</span></span>
      </summary>
      <div class="px-4 pb-2 sm:px-5"><Groups rows={rest} fys={fys} judged={judged} testid={testid} /></div>
    </details>}
  </section>;
}

/** The rows under their groups, a group's years named once above its rows. */
function Groups({ rows, fys, judged, testid }: { rows: RatioRow[]; fys: string[]; judged: string[]; testid: string }) {
  const cols = { gridTemplateColumns: `repeat(${fys.length}, minmax(0, 1fr))` };
  return <>{GROUPS.map((g) => {
    const of = rows.filter((w) => w.group === g.id);
    if (!of.length) return null;
    return <div key={g.id} data-testid={`${testid}-${g.id}`} class="border-b border-line py-3 last:border-b-0">
      <div class="grid items-end gap-x-4 sm:grid-cols-[15rem_minmax(0,1fr)]">
        <h4 class="font-semibold text-ink">{g.label}<span class={`block text-sm font-normal text-ink-muted`}>{g.what}</span></h4>
        <div aria-hidden="true" class="mt-2 grid gap-x-1 sm:mt-0" style={cols}>
          {/* RC-10: seven years at 390 px leave no room for "2026-27" whole, so a phone shows "26-27" (the rows read each year whole). */}
          {fys.map((f) => <span key={f} class="text-center text-xs whitespace-nowrap text-ink-muted num"><span class="sm:hidden">{f.slice(2)}</span><span class="hidden sm:inline">{f}</span></span>)}
        </div>
      </div>
      <ul class="mt-1">
        {of.map((w) => {
          const b = barsOf(w), why = [...new Set(w.years.filter((y) => y.value === undefined).map((y) => y.none as string))];
          const arrow = w.at === 'most' ? '↑' : '↓', lv = usual(w), said = verdictWord(w.verdict);
          const spoken = `${w.label}: ${said}${lv ? `, ${lv}` : ''}. ${w.years.map((y) => `${y.fy}, ${y.value === undefined ? `none, ${y.none}` : ratioFigure(w, y.value)}${y.near ? `, misses by under ${NEAR_PCT}%` : y.below ? ', misses' : ''}${y.value !== undefined && !judged.includes(y.fy) && w.level !== undefined ? ', not judged' : ''}`).join('; ')}.`;
          return <li key={w.id} data-testid={`${testid}-${w.id}`} data-verdict={w.verdict} aria-label={spoken}
            class="grid gap-x-4 border-t border-line/60 py-2.5 first:border-t-0 sm:grid-cols-[15rem_minmax(0,1fr)]">
            <div aria-hidden="true">
              <div class="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 sm:block">
                <span class="text-ink">{w.label}{w.unit !== 'times' && <span class="text-ink-muted">, {UNIT[w.unit]}</span>}</span>
                <span class="flex items-baseline gap-2 sm:mt-0.5">
                  {/* "Meets" on every row said what the count over the rows says once (UX-32 §4, POL4: 17 times on the
                      projections): a met row carries no chip; a miss and a trend keep theirs. */}
                  {w.verdict !== 'meets' && <span data-testid={`${testid}-${w.id}-verdict`} class={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[w.verdict]}`}>{said}</span>}
                  {lv && <span class="text-xs text-ink-muted num">{lv}</span>}
                </span>
              </div>
              <p class="mt-0.5 text-xs leading-snug text-ink-muted">{w.what}</p>
            </div>
            <div aria-hidden="true" class="mt-2 sm:mt-0">
              <div class="grid gap-x-1" style={cols}>
                {w.years.map((y) => {
                  const bar = y.value === undefined ? undefined : b.at(y.value), muted = w.level !== undefined && !judged.includes(y.fy);
                  return <div key={y.fy} class="flex flex-col items-center">
                    {/* POL6 (UX-32 §5): a box tall enough that a ceiling ratio's low years read as bars, not slivers; a bar past the
                        scale's cap is cut with a break, so 6.95 and 45.15 never stand alike unmarked; the level a firm line ringed in the
                        sheet's colour, never a hairline. */}
                    <span class="relative block h-12 w-full max-w-10">
                      {bar && <span data-testid={y.value !== undefined && b.broken(y.value) ? `${testid}-${w.id}-${y.fy}-cut` : undefined} class={`absolute inset-x-1.5 overflow-hidden rounded-t-[3px] ${y.near ? 'bg-warn' : y.below ? 'bg-bad' : muted || (y.value !== undefined && y.value < 0) ? 'bg-ink-muted/60' : 'bg-accent'}`}
                        style={{ bottom: `${bar.bottom}%`, height: `${Math.max(bar.height, 3)}%` }}>{y.value !== undefined && b.broken(y.value) && <span class="absolute inset-x-0 top-2 h-1 -skew-y-[20deg] bg-canvas" />}</span>}
                      {b.line !== undefined && <span class={`absolute inset-x-0 rounded-full ${w.level !== undefined ? 'h-[3px] bg-ink shadow-[0_0_0_1.5px_var(--canvas)]' : 'h-0.5 bg-line'}`} style={{ bottom: `calc(${b.line}% - 1px)` }} />}
                    </span>
                    <span data-testid={`${testid}-${w.id}-${y.fy}`} class={`mt-1 text-xs whitespace-nowrap num ${y.near ? 'font-semibold text-warn' : y.below ? 'font-semibold text-bad' : y.value === undefined || muted ? 'text-ink-muted' : 'text-ink'}`}>
                      {y.below && <span>{arrow}</span>}{y.value === undefined ? '–' : ratioFigure(w, y.value, true)}</span>
                  </div>;
                })}
              </div>
              {why.length > 0 && <p class="mt-1 text-xs text-ink-muted">{why.map((n) => `– ${n}`).join('; ')}</p>}
            </div>
          </li>;
        })}
      </ul>
    </div>;
  })}</>;
}
