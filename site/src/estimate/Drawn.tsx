/**
 * What the estimate assumes, drawn (NEW4, Rahul 27-11-2026: "you have dimensions, you can communicate through sketches of
 * room by use of graphics"): the rooms as a plan, the height as a cut through the home, a new house on its plot, and a small
 * picture for each of the rest; each with one tap for its reasons and sources. Simple's "What we assumed" and
 * Professional's "What the estimate assumes" alike. The marks are drawing.ts's, every figure in them the engine's.
 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { SourceOf, type AssumedRow } from '../fields';
import { inr } from '../../../engine/util';
import { placed, type Drawing, type DrawnView, type Mark, type Paint } from './drawing';

const D = {
  rooms: 'The rooms', height: 'The height', plot: 'The plot',
  doors: (n: number) => `${n} door${n === 1 ? '' : 's'}`, windows: (n: number) => (n === 1 ? '1 window or vent' : `${n} windows and vents`),
  points: (n: number) => `${n} electrical point${n === 1 ? '' : 's'}`,
  baths: (n: string) => `${n} bathroom${n === '1' ? '' : 's'}`,
  planNote: 'Each room to one scale, at the size the estimate prices. How they join is a sketch, not your plan.',
  partNote: (what: string) => `${what} in colour, the rest of the home faint.`,
  heightNote: (house: boolean) => (house ? 'Drawn to scale; the tanks are symbols.' : 'Drawn to scale.'),
  plotNote: 'To scale from above, the front at the bottom.',
  why: 'Why, and the sources', hide: 'Hide',
  on: 'In', off: 'Left out',
  cheaper: '← cheaper', dearer: 'dearer →', average: 'Labour against the average of these cities, × 1 in the middle.',
  each: 'For each sq ft built',
};

/** A mark's paint as SVG attributes, in the page's tokens: light and dark alike. */
function paint(c: Paint, px: number): Record<string, string | number> {
  const stroke = (color: string, w: number, more: Record<string, string | number> = {}) => ({ fill: 'none', stroke: color, 'stroke-width': w, 'vector-effect': 'non-scaling-stroke', ...more });
  if (c.startsWith('room-')) {
    const k = c.slice(5), color = k === 'bad' ? 'var(--color-bad)' : ['balcony', 'stair'].includes(k) ? 'var(--color-share-passage)' : `var(--color-share-${k})`;
    return { fill: color, 'fill-opacity': k === 'bad' ? 0.1 : 0.18 };
  }
  switch (c) {
    case 'wall': return stroke('var(--color-ink)', 2.25, { 'stroke-linecap': 'square' });
    case 'line': return stroke('var(--color-ink-muted)', 1);
    case 'faint': return stroke('var(--color-ink-muted)', 0.9);
    case 'dash': return stroke('var(--color-bad)', 1.25, { 'stroke-dasharray': `${5 / px} ${3 / px}` });
    case 'bad': return stroke('var(--color-bad)', 1.5, { 'stroke-dasharray': `${5 / px} ${3 / px}` });
    case 'earth': return stroke('var(--color-ink-muted)', 0.9);
    case 'win': return { fill: 'var(--color-surface)', stroke: 'var(--color-ink)', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' };
    case 'dot': return { fill: 'var(--color-ink)' };
    case 'entry': return { fill: 'var(--color-ink)' };
    case 'slab': return { fill: 'var(--color-ink)', 'fill-opacity': 0.6 };
    case 'water': return { fill: 'var(--color-link)', 'fill-opacity': 0.16, stroke: 'var(--color-link)', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' };
    case 'person': return { fill: 'var(--color-ink-muted)', 'fill-opacity': 0.5 };
    case 'old': return { fill: 'var(--color-ink)', 'fill-opacity': 0.05 };
    case 'muted': return { fill: 'var(--color-ink-muted)' };
    case 'text': return { fill: 'var(--color-ink)' };
    case 'warn': return { fill: 'var(--color-bad)' };
    default: return {};
  }
}

function mark(m: Mark, i: number, px: number, hatch: string) {
  if (m.t === 'rect') return m.c === 'pave'
    ? <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} fill={`url(#${hatch})`} />
    : <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} {...paint(m.c, px)} />;
  if (m.t === 'path') return <path key={i} d={m.d} {...paint(m.c, px)} />;
  if (m.t === 'circle') return <circle key={i} cx={m.x} cy={m.y} r={m.r} {...paint(m.c, px)} />;
  // A halo in the page's colour keeps a label readable where a door's swing or a point crosses it.
  return <text key={i} x={m.x} y={m.y} font-size={m.s} text-anchor={m.a ?? 'start'} font-weight={m.b ? 600 : 400} {...paint(m.c, px)}
    stroke="var(--color-surface)" stroke-width={3} stroke-linejoin="round" paint-order="stroke" vector-effect="non-scaling-stroke">{m.text}</text>;
}

/** A drawing at its own scale, never larger: its text was set for it. */
export function Sketch({ d, id, class: cls }: { d: Drawing; id: string; class?: string }) {
  const hatch = `${id}-pave`, step = 0.45;
  return <svg data-testid={id} viewBox={`0 0 ${+d.w.toFixed(3)} ${+d.h.toFixed(3)}`} role="img" aria-label={d.label}
    class={`mx-auto h-auto w-full ${cls ?? 'block'}`} style={{ maxWidth: `${Math.round(d.w * d.px)}px` }}>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={step} height={step} patternTransform="rotate(45)">
      <path d={`M0 0L0 ${step}`} stroke="var(--color-ink-muted)" stroke-opacity="0.35" stroke-width={1 / d.px} /></pattern></defs>
    {d.marks.map((m, i) => mark(m, i, d.px, hatch))}
  </svg>;
}

/** One tap for a panel's reasons and sources: each assumption it draws, what it is and why, and where it is from. */
function WhyTap({ rows, testid }: { rows: AssumedRow[]; testid: string }) {
  const [open, setOpen] = useState(false), panel = `${testid}-panel`;
  if (!rows.length) return null;
  return <div class="mt-2 text-sm">
    <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)} data-testid={testid}
      class="inline-flex min-h-11 items-center text-link underline underline-offset-4">{open ? D.hide : D.why}<span class="sr-only">: {rows.map((r) => r.what).join(', ')}</span></button>
    <div id={panel} data-testid={panel} hidden={!open} class="space-y-3 border-l-2 border-line pl-3 text-ink-muted">
      {rows.map((r) => <div key={r.id} class="space-y-1">
        <p><span class="font-medium text-ink">{r.what}: {r.value}.</span> {r.reason}</p>
        <SourceOf r={r} />
      </div>)}
    </div>
  </div>;
}

function Panel(p: { testid: string; title: string; facts?: string; act?: ComponentChildren; note?: string; rows: AssumedRow[]; children: ComponentChildren; class?: string }) {
  return <section data-testid={p.testid} aria-labelledby={`${p.testid}-h`} class={`min-w-0 rounded-card border border-line bg-surface p-3 sm:p-4 ${p.class ?? ''}`}>
    <div class="flex flex-wrap items-baseline justify-between gap-x-3">
      <h3 id={`${p.testid}-h`} class="font-heading text-base font-semibold text-ink">{p.title}</h3>{p.act}
    </div>
    {p.facts && <p data-testid={`${p.testid}-facts`} class="text-sm text-ink">{p.facts}</p>}
    <div class="mt-3">{p.children}</div>
    {p.note && <p class="mt-2 text-xs text-ink-muted">{p.note}</p>}
    <WhyTap rows={p.rows} testid={`${p.testid}-why`} />
  </section>;
}

/** The plan's key: a door's swing, a window in its wall, a point; each with the estimate's count. */
function Key({ v, testid }: { v: DrawnView; testid: string }) {
  return <ul data-testid={testid} class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
    <li class="flex items-center gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><path d="M2 14V3M2 14H13A11 11 0 0 0 2 3" fill="none" stroke="var(--color-ink-muted)" stroke-width="1.2" /></svg>{D.doors(v.plan.doors)}</li>
    <li class="flex items-center gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><path d="M0 8H16" stroke="var(--color-ink)" stroke-width="2" /><rect x="3" y="5.5" width="10" height="5" fill="var(--color-surface)" stroke="var(--color-ink)" /><path d="M3 8H13" stroke="var(--color-ink-muted)" /></svg>{D.windows(v.plan.windows)}</li>
    <li class="flex items-center gap-1.5"><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4"><circle cx="8" cy="8" r="2.6" fill="var(--color-ink)" /></svg>{D.points(v.plan.points)}</li>
  </ul>;
}

/** The sections the work has, each in or left out. */
function SectionChips({ v }: { v: DrawnView }) {
  return <ul class="flex flex-wrap gap-1.5 text-xs">
    {v.sections.map((x) => <li key={x.name} class={`rounded-full border px-2 py-0.5 ${x.on ? 'border-ink/20 bg-ink/8 text-ink' : 'border-dashed border-line text-ink-muted line-through decoration-ink-muted/60'}`}>
      <span class="sr-only">{x.on ? D.on : D.off}: </span>{x.name}</li>)}
  </ul>;
}

/**
 * The city's factor on labour against the other cities the rates have a figure for, each a bar from their average: left
 * for cheaper, right for dearer, this city's in ink.
 */
function CityBars({ c }: { c: NonNullable<DrawnView['city']> }) {
  const most = Math.max(...c.cities.map((x) => Math.abs(x.factor - 1)), 0.01), w = (f: number) => (Math.abs(f - 1) / most) * 50;
  return <div>
    <div aria-hidden="true" class="mb-1 grid grid-cols-[5.5rem_1fr_3rem] gap-2 text-[11px] text-ink-muted"><span /><span class="flex justify-between"><span>{D.cheaper}</span><span>{D.dearer}</span></span><span /></div>
    <ul class="space-y-1 text-xs">
      {[...c.cities].sort((a, b) => a.factor - b.factor).map((x) => <li key={x.name} class="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-2">
        <span class={`truncate ${x.on ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{x.name}</span>
        <span aria-hidden="true" class="relative h-3">
          <span class="absolute inset-y-[-3px] left-1/2 w-px bg-ink-muted/50" />
          <span class={`absolute inset-y-0 rounded-sm ${x.on ? 'bg-ink' : 'bg-ink-muted/35'}`} style={x.factor < 1 ? { right: '50%', width: `${w(x.factor)}%` } : { left: '50%', width: `${w(x.factor)}%` }} />
        </span>
        <span class={`text-right tabular-nums ${x.on ? 'font-semibold text-ink' : 'text-ink-muted'}`}>× {x.factor.toFixed(3)}</span>
      </li>)}
    </ul>
    <p class="mt-1 text-[11px] text-ink-muted">{D.average}</p>
  </div>;
}

/** A new house's stages for its loan, each its share of the total, as one bar. */
function StageBar({ st }: { st: NonNullable<DrawnView['stages']> }) {
  const shades = ['bg-ink/75', 'bg-ink/55', 'bg-ink/40', 'bg-ink/28', 'bg-ink/18', 'bg-ink/12'];
  return <div>
    <div aria-hidden="true" class="flex h-3 gap-px overflow-hidden rounded-full">
      {st.map((x, i) => <span key={x.name + i} class={shades[Math.min(i, shades.length - 1)]} style={{ width: `${(x.share * 100).toFixed(2)}%` }} />)}
    </div>
    <ol class="mt-2 space-y-0.5 text-xs text-ink">
      {st.map((x, i) => <li key={x.name + i} class="flex items-center gap-1.5"><span aria-hidden="true" class={`size-2.5 shrink-0 rounded-sm ${shades[Math.min(i, shades.length - 1)]}`} />
        <span class="min-w-0 flex-1">{x.name}</span><span class="tabular-nums text-ink-muted">{inr(x.share * 100, 1)}%</span></li>)}
    </ol>
  </div>;
}

function Tile({ r, testid, children }: { r: AssumedRow; testid: string; children?: ComponentChildren }) {
  return <section data-testid={testid} class="min-w-0 rounded-card border border-line bg-surface p-3">
    <h3 class="text-sm font-medium text-ink-muted">{r.what}</h3>
    <p class="font-medium text-ink">{r.value}</p>
    {children && <div class="mt-2">{children}</div>}
    <WhyTap rows={[r]} testid={`${testid}-why`} />
  </section>;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The drawings and tiles. `rows` are the assumptions as the list had them; each lands in one panel or tile by what it is,
 * so none is lost. `act` puts a box's Change beside a panel's title and `extra` its fields under the drawing
 * (Professional's height, plot and sewer).
 */
export function Drawn(p: { v: DrawnView; rows: AssumedRow[]; testid: string; part?: string; act?: Partial<Record<'height' | 'plot', ComponentChildren>>; extra?: Partial<Record<'height' | 'plot', ComponentChildren>> }) {
  const { v, rows, testid: t } = p, by = (names: string[]) => rows.filter((r) => names.includes(r.what)), one = (what: string) => rows.find((r) => r.what === what);
  const at = placed(rows.map((r) => r.what), !!v.plot);
  const rooms = one('Rooms'), baths = one('Bathrooms'), house = one('The house') ?? one('The new floors'), outside = one('Outside works');
  // On a wide screen the plan takes two columns and two rows; a short tile goes under the height, so the plan's side is
  // filled; the plot, tall, takes two rows beside the rest, three to a row.
  const under = v.plot ? 'Rates' : 'City';
  const rest = by(at.tiles).sort((a, b) => Number(b.what === under) - Number(a.what === under));
  const tile = (r: AssumedRow) => <Tile key={r.id} r={r} testid={`${t}-tile-${slug(r.what)}`}>{picture(r)}</Tile>;
  const join = (xs: (string | undefined | false)[]) => xs.filter(Boolean).join(' · ');
  const picture = (r: AssumedRow) => r.what === 'Sections' ? <SectionChips v={v} />
    : r.what === 'City' && v.city ? <CityBars c={v.city} />
      : r.what === 'Stages' && v.stages ? <StageBar st={v.stages} />
        : r.what === 'Structure' && v.thumb ? <div><p class="text-xs text-ink-muted">{D.each}</p>
          <ul class="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-sm text-ink">{v.thumb.map((x) => <li key={x.what}><span class="tabular-nums font-medium">{x.n}</span> {x.unit && `${x.unit} `}{x.what}</li>)}</ul></div>
          : null;
  return <div data-drawn data-testid={t} class="@container">
    <div class="grid gap-3 @lg:grid-cols-2 @lg:items-start @3xl:grid-cols-3">
      <Panel testid={`${t}-plan`} title={D.rooms} rows={by(at.plan)} class="@lg:col-span-2 @3xl:row-span-2"
        facts={join([rooms?.value, baths && D.baths(baths.value)])} note={p.part ? `${D.partNote(p.part)} ${D.planNote}` : D.planNote}>
        <Sketch d={v.plan.narrow} id={`${t}-plan-narrow`} class="block @lg:hidden" />
        <Sketch d={v.plan.wide} id={`${t}-plan-wide`} class="hidden @lg:block" />
        <Key v={v} testid={`${t}-key`} />
      </Panel>
      <Panel testid={`${t}-height`} title={D.height} rows={by(at.height)} act={p.act?.height} note={D.heightNote(!!house)}
        facts={join([house?.value, v.words.height])}>
        <Sketch d={v.section} id={`${t}-section`} />
        {p.extra?.height}
      </Panel>
      {rest.slice(0, 1).map(tile)}
      {v.plot && <Panel testid={`${t}-plot`} title={D.plot} rows={by(at.plot)} act={p.act?.plot} note={D.plotNote} facts={join([v.words.plot, outside?.value])} class="@3xl:row-span-2">
        <Sketch d={v.plot} id={`${t}-plot-sketch`} />
        {p.extra?.plot}
      </Panel>}
      {rest.slice(1).map(tile)}
    </div>
  </div>;
}
