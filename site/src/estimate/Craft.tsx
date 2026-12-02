/**
 * Each part of the work in its own craft (EST3, Rahul's E-3 point 2, reboot.studio taken as a principle, never a copy):
 * a part's word acts out its trade once as it comes into view (a door swings, paint is brushed on, a tube light flickers,
 * water rises, tiles drop into place) and its bar is laid in its own material (wood grain, stone, tile, brick, copper),
 * its length the engine's figure. About a second, once; none under reduced motion, where the page has no `js` mark; the
 * word is always whole ink, so no colour or opacity is ever half way (axe, GOTCHAS UX3). Nothing here works out a figure.
 * The materials and moves are in craft.css, which the estimate page loads. Rahul set aside DESIGN.md principle 13's "never add an animation to make it lively" for this block (E-3, 01-12-2026).
 */

/** How a word acts out its trade. Each is a whole-word move, so the word stays one piece of text for a screen reader. */
type Verb = 'pour' | 'lay' | 'fill' | 'drop' | 'pop' | 'brush' | 'lower' | 'shine' | 'slide' | 'swing' | 'plane' | 'flicker' | 'type' | 'sprout' | 'wave';
/** The material a part's bar is laid in: a token set in craft.css, light and dark. */
type Material = 'concrete' | 'brick' | 'water' | 'chrome' | 'tile' | 'mosaic' | 'paint' | 'gypsum' | 'stone' | 'steel' | 'laminate' | 'wood' | 'teak' | 'copper' | 'circuit' | 'grass' | 'fabric';

/** Each section of engine/data/architect.json, by its id; a part not listed is laid in concrete and poured. */
const CRAFT: Record<string, [Material, Verb]> = {
  structure: ['concrete', 'pour'],
  civil: ['brick', 'lay'],
  exterior: ['brick', 'lay'],
  waterproofing: ['water', 'fill'],
  water: ['water', 'fill'],
  plumbing: ['chrome', 'fill'],
  flooring: ['tile', 'drop'],
  bathrooms: ['mosaic', 'pop'],
  walls: ['paint', 'brush'],
  ceiling: ['gypsum', 'lower'],
  kitchen: ['stone', 'shine'],
  appliances: ['steel', 'shine'],
  wardrobes: ['laminate', 'slide'],
  doors: ['wood', 'swing'],
  furniture: ['teak', 'plane'],
  electrical: ['copper', 'flicker'],
  smart: ['circuit', 'type'],
  outside: ['grass', 'sprout'],
  furnishings: ['fabric', 'wave'],
};
const craftOf = (id: string) => CRAFT[id] ?? (['concrete', 'pour'] as const);

/** A part's word in its craft. The row or list it sits in carries `data-settle data-grow`, which starts it once in view. */
export function CraftWord({ id, name, class: cls = '' }: { id: string; name: string; class?: string }) {
  const [mat, verb] = craftOf(id);
  return <span data-craft={verb} data-mat={mat} class={`craft ${cls}`}>{name}</span>;
}

/** A part's bar in its material, `width` its share of the longest in per cent (the engine's figures, divided here only
 *  to draw); it grows from nothing with its word. Hidden from screen readers: the figure beside it says it. */
export function CraftBar({ id, width, class: cls = 'h-2.5' }: { id: string; width: number; class?: string }) {
  return <span aria-hidden="true" class={`block overflow-hidden rounded-full bg-ink/6 ${cls}`}>
    <span data-bar data-mat={craftOf(id)[0]} class="craft-fill block h-full rounded-full" style={{ width: `${Math.max(1.5, width).toFixed(1)}%` }} />
  </span>;
}

/** A small round of the material, for a list of parts with no figure (the first screen). */
export function CraftSwatch({ id }: { id: string }) {
  return <span aria-hidden="true" data-mat={craftOf(id)[0]} class="craft-fill craft-swatch inline-block size-[0.62em] shrink-0 rounded-full" />;
}

/** What the estimate prices, as the first screen shows it beside its title: each part in its craft, one after another,
 *  then still. No figure: the page opens empty (EMPTY1). */
export const SHOWN_PARTS: [string, string][] = [
  ['kitchen', 'Kitchen'], ['doors', 'Doors and windows'], ['flooring', 'Flooring'], ['walls', 'Walls and paint'], ['bathrooms', 'Bathrooms'],
  ['electrical', 'Electrical and lights'], ['ceiling', 'Ceiling'], ['wardrobes', 'Wardrobes and storage'], ['furniture', 'Furniture'], ['plumbing', 'Plumbing'],
];

export function CraftList({ label }: { label: string }) {
  return <figure data-testid="intro-crafts" class="m-0">
    <ul data-settle data-grow aria-label={label} class="flex flex-wrap gap-x-5 gap-y-1.5 lg:block lg:space-y-1">
      {SHOWN_PARTS.map(([id, name], i) => <li key={id} style={{ '--i': i }} class="flex items-center gap-2.5 font-display text-xl leading-tight font-semibold tracking-[-0.01em] text-ink lg:text-[2.25rem] lg:leading-[1.2]">
        <CraftSwatch id={id} /><CraftWord id={id} name={name} />
      </li>)}
    </ul>
    <figcaption class="mt-4 text-base text-ink-muted lg:mt-6">{label}</figcaption>
  </figure>;
}

/** A part at the five levels, Basic to Bespoke left to right, as five small columns on the part's own scale (E-3 point 4):
 *  the tallest is always its dearest level, so a Bespoke pick sits at the end, and the picked one is in ink. The engine's
 *  figures, divided here only to draw; hidden from screen readers, as the row or the table beside it says them. */
export function LevelMini({ cells, class: cls = 'h-7' }: { cells: { n: number; mine: boolean }[]; class?: string }) {
  const top = Math.max(1, ...cells.map((c) => c.n));
  return <span aria-hidden="true" data-testid="level-mini" class={`inline-flex shrink-0 items-end gap-[3px] ${cls}`}>
    {cells.map((c, i) => <span key={i} data-bar data-up class={`w-[7px] rounded-t-[2px] ${c.mine ? 'bg-ink' : 'bg-ink/25'}`}
      style={{ height: `${Math.max(8, (c.n / top) * 100).toFixed(1)}%`, '--i': i }} />)}
  </span>;
}
