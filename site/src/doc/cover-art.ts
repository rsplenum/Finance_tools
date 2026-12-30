/**
 * The cover engine (COVER1, REV43b; D-UX-437): a full-page cover drawn by code from what the business makes, in three
 * ways: `colour`, the trade's own colours; `line`, ink alone, so a black-and-white print loses nothing; `minimal`, the
 * paper's navy, one marigold touch and a lot of white. No figure is ever drawn: the cover never repeats At a glance.
 *
 * Three parts: the trade, read from the borrower's own words (`tradeOf`) and confirmed by their tap; its motifs, small
 * parametric drawings (cover-motifs.ts); and a composition that sets them over the whole A4 page (a pattern field under
 * the words, one large motif over a pattern, a band down the side, a mosaic of tiles), seeded from the business's name,
 * so two businesses of one trade get different covers and each gets the same cover every time. Every composition runs to
 * the page's four edges, and the words are set into it, not on a card (Rahul, 16-12-2026, UX-63.6: "All covers have to be
 * full page and the owner name and other information is weaved in"): the drawing stops just short of each line, each fact
 * is led by one of the trade's marks, and in the band each fact is tied to the band by a line.
 *
 * Pure geometry, as glance.ts: the marks in PDF points on A4, y down from the page's top, the same for the PDF
 * (layout.ts) and the page's report (Sheets.tsx, in SVG), so the page shows the paper itself.
 */
import { Kit, PAGE, Pen, random, type Box, type Cmd, type Ink, type Item, type Motif, type Palette, type Shape } from './cover-pen';
import { KITS } from './cover-motifs';
import { isLoanArt, loanInks, loanPlan, type LoanArt } from './cover-loan';
import { textWidth, wrap, type Font } from './face';

export type { Box, Cmd, Ink, Item, Shape } from './cover-pen';
export type { Clip } from './cover-pen';

/** The three covers, in the order offered. */
export type CoverStyle = 'colour' | 'line' | 'minimal';
export const COVER_STYLES: { id: CoverStyle; label: string; hint: string }[] = [
  { id: 'colour', label: 'Colour', hint: 'What you make, in full colour' },
  { id: 'line', label: 'Line', hint: 'Drawn in ink: prints as well in black and white' },
  { id: 'minimal', label: 'Plain', hint: 'One quiet mark and the name' },
];

/** The trades drawn, each a set of motifs; `general` draws for any business the words do not place. A `weak` trade
 * (shops, services) names the business only when no trade of what it makes does: "wholesale of rice" is food. */
export type Trade = 'food' | 'bakery' | 'dairy' | 'farm' | 'textiles' | 'packaging' | 'printing' | 'plastics' | 'metal' | 'auto' | 'electrical'
  | 'chemicals' | 'wood' | 'building' | 'transport' | 'retail' | 'hotel' | 'services' | 'general' | LoanArt;
export const TRADES: { id: Trade; label: string; words?: RegExp; weak?: boolean }[] = [
  { id: 'food', label: 'Food and grain', words: /\b(food|agro|snack|namkeen|farsan|chips|wafer|flour|atta|besan|maida|chakki|(?:flour|rice|dal|atta|oil|spice|besan) ?mill|grain|wheat|rice|paddy|pulses\b|dal\b|dhal|lentil|gram\b|millet|spice|masala|chilli|chili|turmeric|haldi|papad|pickle|achar|namkin|poha|murmura|roast|cereal|ready ?to ?eat|noodle|pasta|jaggery|gur\b|sugar|dry ?fruit|nuts?\b|cashew|peanut|groundnut|soya|edible|oil ?expell|honey)\w*/i },
  { id: 'bakery', label: 'Bakery and sweets', words: /\b(baker(?:y|ies)?\b|biscuit|cookie|bread|buns?\b|cake|pastry|pastries|rusk|toast|khari|confection|sweets?\b|sweet ?(?:shop|mart|house)|mithai|halwai|chocolate|cand(?:y|ies))\w*/i },
  { id: 'dairy', label: 'Milk and dairy', words: /\b(dairy|dairies|milk|paneer|ghee|curd|dahi|butter|cheese|ice ?cream|khoa|khoya|lassi|yogh?urt|chilling ?(?:centre|center|plant))\w*/i },
  { id: 'farm', label: 'Farming and agriculture', words: /\b(agri|farm|crop|seeds?\b|nursery|nurseries|horticultur|floricultur|greenhouse|polyhouse|orchard|plantation|irrigat|drip ?irrigat|poultry|hatcher|goat|sheep|fisher(?:y|ies)|fish ?farm|aqua|prawn|shrimp|mushroom|organic|vermi|compost|cattle|harvest|cold ?storage|tea ?garden|bee ?keep|apiar)\w*/i },
  { id: 'textiles', label: 'Cloth and garments', words: /\b(textile|garment|apparel|cloth|fabric(?!at)|weav|loom|handloom|powerloom|power ?loom|spinning|yarn|thread|knit|hosiery|tailor|stitch|sewing|embroider|saree|sari|kurti|kurta|dress(?:es)?\b|dress ?material|shirt|uniform|denim|cotton|silk|wool|linen|dyeing|printing on fabric|readymade|boutique|bedsheet|towel|laundry|dry ?clean)\w*/i },
  { id: 'packaging', label: 'Boxes and packaging', words: /\b(corrugat|carton|box(?:es)?\b|packag|packing|paper ?bag|kraft|duplex board|paperboard|board ?box|mono ?carton|label|pouch|sack|bag making)\w*/i },
  { id: 'printing', label: 'Printing and paper', words: /\b(printing|printers?\b|press\b|offset|flexo|screen ?print|book ?bind|binding|stationer|publish|notebook|exercise ?book|photocop|xerox|flex ?board|signage)\w*/i },
  { id: 'plastics', label: 'Plastics and rubber', words: /\b(plastic|polymer|pvc|hdpe|ldpe|pet ?(?:bottle|jar|preform)|preform|injection ?mou?ld|blow ?mou?ld|moulded|molded|poly ?bag|polythene|polyethylene|polypropylene|pp ?(?:bag|woven)|woven ?sack|tarpaulin|rubber|foam|thermocol|acrylic|fib(?:re|er) ?glass)\w*/i },
  { id: 'metal', label: 'Metal and engineering', words: /\b(metal|steel|iron|alumin|brass|copper|fabricat|weld|machin|cnc|lathe|turning|forging|forge|casting|foundry|engineering|fastener|bolt|nut ?bolt|screw|gear|sheet ?metal|grill|gate|utensil|tool ?room|dies?\b|mould|mold|component|pipe|tube|wires?\b|wire ?drawing|rolling ?mill|re-?rolling|tmt\b)\w*/i },
  { id: 'auto', label: 'Vehicles and garages', words: /\b(automobile|automotive|auto ?(?:part|spare|garage|repair|workshop|service)|garage|motor ?(?:cycle|bike|vehicle|garage|works)|two ?wheeler|four ?wheeler|cars?\b|car ?(?:wash|care|repair|service|decor|accessor)|tyre|tire|vehicle|puncture|denting|spare ?part|bikes?\b)\w*/i },
  { id: 'electrical', label: 'Electrical and electronics', words: /\b(electric|electronic|solar|inverter|ups\b|transformer|generator|wiring|cable|switch ?gear|switches|panel ?board|led\b|lighting|lamp|bulb|batter(?:y|ies)|motor ?rewind|mobile|phone|computer|laptop|cctv|router|pcb|semiconductor|appliance|fans?\b|air ?condition|refrigerat|wireless)\w*/i },
  { id: 'chemicals', label: 'Medicines and chemicals', words: /\b(pharma|medicine|drug|tablet|capsule|syrup|ayurved|herbal|chemical|reagent|solvent|paint|pigment|dyes?\b|detergent|soap|cosmetic|perfume|fragrance|fertili[sz]|pesticide|insecticide|resin|adhesive|glue|sanitis|sanitiz|disinfect|phenyl|incense|agarbatti)\w*/i },
  { id: 'wood', label: 'Wood and furniture', words: /\b(wood|timber|furniture|carpent|ply(?:wood|board)|veneer|laminate|saw ?mill|sofa|cabinet|bamboo|joinery|modular ?kitchen|interior)\w*/i },
  { id: 'building', label: 'Building materials', words: /\b(construction|builders?\b|civil ?work|contractor|brick|cement|concrete|rmc\b|ready ?mix|tiles?\b|tiling|marble|granite|stone|aggregate|sand\b|gravel|paver|paving|block ?making|hollow ?block|fly ?ash|kiln|ceramic|sanitary ?ware|sanitaryware|hardware|scaffold|plaster|gypsum|quarry)\w*/i },
  { id: 'transport', label: 'Transport and logistics', words: /\b(transport|logistic|truck|lorry|lorries|tempo|fleet|cargo|freight|courier|parcel|cold ?chain|warehous|godown|tanker|taxi|cabs?\b|bus\b|buses|travel|tours?\b|packers ?(?:and|&) ?movers|movers|shipping|forwarding|e-?rickshaw|auto ?rickshaw|ambulance)\w*/i },
  { id: 'retail', label: 'Shops and trading', weak: true, words: /\b(shop|store|retail|kirana|grocer|supermarket|mart\b|trading|traders?\b|wholesale|distribut|dealers?\b|dealership|agenc(?:y|ies)|showroom|stockist|outlet|e-?commerce)\w*/i },
  { id: 'hotel', label: 'Hotels and restaurants', words: /\b(hotel|restaurant|dhaba|cafe|café|canteen|catering|caterer|resort|guest ?house|lodge|lodging|homestay|banquet|tiffin|mess\b|cloud ?kitchen|food ?court|eatery|bar\b|pub\b|juice ?(?:bar|centre|center|shop)|tea ?stall)\w*/i },
  { id: 'services', label: 'Clinics and services', weak: true, words: /\b(clinic|hospital|nursing ?home|diagnostic|patholog|dental|dentist|physio|health|medical|pharmacy|chemist|optical|optician|eye ?care|wellness|salon|parlou?r|spa\b|beauty|studio|photo|video|consult|software|it ?services|digital|coaching|tuition|school|academy|institute|training|education|events?\b|gym|fitness|repair|servic|office|design|advertis|marketing|security|cleaning|housekeeping)\w*/i },
  { id: 'general', label: 'Any other business' },
];
export const tradeLabel = (t: Trade) => TRADES.find((x) => x.id === t)?.label ?? t;

/** The trade the borrower's own words name, the first words that name one deciding (what the business does, then its
 * products); none when no trade fits. Within the words, the trade named first wins ("corrugated boxes for food" is
 * packaging), a longer name beating a shorter at the same place ("nut bolt" over "nut"), and a shop or a service only
 * when nothing made is named. Never a guess past the words: the borrower confirms it with a tap. */
export function tradeOf(words: string[]): Trade | undefined {
  for (const w of words) {
    const hits = TRADES.flatMap((t, order) => { const m = t.words?.exec(w); return m ? [{ id: t.id, at: m.index, len: m[0].length, weak: !!t.weak, order }] : []; });
    const strong = hits.some((h) => !h.weak) ? hits.filter((h) => !h.weak) : hits;
    strong.sort((a, b) => a.at - b.at || b.len - a.len || Number(a.id === 'food') - Number(b.id === 'food') || a.order - b.order);
    if (strong.length) return strong[0].id;
  }
  return undefined;
}

// ---- The words ----

/** What a cover says: the kind of document, the name, what the business does, its lines, its facts, any mark. */
export interface CoverWords { kicker: string; title: string; sub?: string; lines: string[]; facts: [string, string][]; mark?: { title: string; text: string };
  /** On a loan's cover (cover-loan.ts): the loan in a few words; `unnamed` where the title is the paper's own, for no name is given. */
  loan?: string; unnamed?: true }
/** A word's ink: a drawing's ink, or `muted`, the paper's own grey (on the page it turns with the theme). */
export type WordInk = Ink | 'muted';
/** One line of the cover's words, set where the drawing leaves room for it: `y` is the top of its line, in points down
 * from the page's top, as the marks are. The PDF and the page set the same lines at the same places. */
export interface Word { t: string; x: number; y: number; size: number; font: Font; ink: WordInk; spacing?: number;
  /** The letters edged in the ground's ink, then cut out of what the plan draws `through` them. */
  cut?: { ink: Ink; w: number } }

interface Inks { ground: Ink; kicker: WordInk; rule: Ink; title: WordInk; sub: WordInk; line: WordInk; key: WordInk; value: WordInk }
/** Where a composition sets the words: a column, from its top down for the name, from its foot up for the facts. */
interface Frame { x: number; w: number; top: number; bottom: number; inks: Inks }
/** The words set: each line, the room each takes (`slots`, stacked, never overlapping), where each fact's mark goes. */
interface Laid { words: Word[]; slots: Box[]; bullets: { x: number; y: number }[]; rows: { y: number; h: number }[]; mark?: Box; inks: Inks }

/** Ascent of the face, a share of its size: a line's top to its baseline (layout.ts and the page's spans alike). */
export const ASCENT = 0.87;
const BULLET = 18;

/** Set the words in a frame: the facts at its foot, each led by one of the trade's marks; the name at its top, its size
 * stepped down (40 to 18 pt) until it clears the facts. */
function setWords(c: CoverWords, f: Frame): Laid {
  const words: Word[] = [], slots: Box[] = [], bullets: { x: number; y: number }[] = [], rows: { y: number; h: number }[] = [];
  const { x, w, inks } = f, key = Math.min(104, Math.round(w * 0.3)), vw = w - BULLET - key;
  const facts = c.facts.map(([k, v]) => ({ k, v: wrap(v, 'R', 10, vw) }));
  const markLines = c.mark ? wrap(c.mark.text, 'R', 10, w - 24) : [];
  const markH = c.mark ? 18 + 13 * (1 + markLines.length) : 0;
  let y = f.bottom - (markH ? markH + 18 : 0) - facts.reduce((a, r) => a + r.v.length * 14 + 6, 0);
  const factsTop = y;
  for (const r of facts) {
    const h = r.v.length * 14 + 6, wide = Math.max(...r.v.map((t) => textWidth(t, 'R', 10)));
    bullets.push({ x: x + 6, y: y + 6.5 });
    words.push({ t: r.k, x: x + BULLET, y, size: 10, font: 'R', ink: inks.key });
    r.v.forEach((t, i) => words.push({ t, x: x + BULLET + key, y: y + i * 14, size: 10, font: 'R', ink: inks.value }));
    slots.push({ x: x - 8, y: y - 4, w: BULLET + key + wide + 16, h });
    rows.push({ y: y - 4, h });
    y += h;
  }
  let mark: Box | undefined;
  if (c.mark) {
    mark = { x, y: f.bottom - markH, w, h: markH };
    words.push({ t: c.mark.title, x: x + 12, y: mark.y + 10, size: 11, font: 'B', ink: inks.title });
    markLines.forEach((t, i) => words.push({ t, x: x + 12, y: mark!.y + 25 + i * 13, size: 10, font: 'R', ink: inks.value }));
    slots.push({ x: x - 8, y: mark.y - 8, w: w + 16, h: markH + 16 });
  }
  // The name and what it does, from the top: a long name steps its title down until it clears the facts by 36 pt.
  const sub = c.sub ? wrap(c.sub, 'R', 15, w) : [], lines = c.lines.flatMap((t) => wrap(t, 'R', 11, w));
  const pitch = (s: number) => Math.round(s * 37 / 30);
  const height = (s: number) => 34 + wrap(c.title, 'B', s, w).length * pitch(s) + (sub.length ? 6 + sub.length * 20 : 0) + (lines.length ? 16 + lines.length * 16 : 0);
  const size = [40, 34, 30, 26, 22, 18].find((s) => f.top + height(s) <= factsTop - 36) ?? 18;
  y = f.top;
  const kicker = c.kicker.toUpperCase();
  words.push({ t: kicker, x, y, size: 10, font: 'B', ink: inks.kicker, spacing: 2 });
  slots.push({ x: x - 8, y: y - 6, w: Math.max(54, textWidth(kicker, 'B', 10) + kicker.length * 2) + 16, h: 34 });
  y += 34;
  const block = (ts: string[], s: number, font: Font, ink: WordInk, step: number) => ts.forEach((t) => {
    words.push({ t, x, y, size: s, font, ink });
    slots.push({ x: x - 8, y: y - Math.round((step - s) / 2) - 2, w: textWidth(t, font, s) + 16, h: step });
    y += step;
  });
  block(wrap(c.title, 'B', size, w), size, 'B', inks.title, pitch(size));
  if (sub.length) { y += 6; block(sub, 15, 'R', inks.sub, 20); }
  if (lines.length) { y += 16; block(lines, 11, 'R', inks.line, 16); }
  return { words, slots, bullets, rows, mark, inks };
}

/** Whether a mark of radius `r` at (x, y) would touch any line of the words. */
const near = (slots: Box[], x: number, y: number, r: number) => slots.some((b) => x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h);

/** The ground under each line of the words, over a large drawing: the drawing stops at the words, as a stencil. */
const strips = (p: Pen, s: Laid, ground: Ink) => { for (const b of s.slots) p.rect(b.x, b.y, b.w, b.h).fill(ground); };

/** Each fact led by one of the trade's marks; the notice, if any, in a box ruled in the cover's own colours, on its ground. */
function lead(p: Pen, s: Laid, kit: Kit, m: Motif[]) {
  s.bullets.forEach((b, i) => put(kit, m[i % m.length], b.x, b.y, 13));
  if (s.mark) { const { x, y, w, h } = s.mark; p.rect(x, y, w, h).fill(s.inks.ground); p.rect(x, y, w, h).strokePt(s.inks.rule, 0.8); }
}

/** The kicker's short rule. */
const rule = (p: Pen, f: Frame) => p.rect(f.x, f.top + 18, 46, 2).fill(f.inks.rule);

// ---- The compositions ----

/** How the motifs are set on the page: a pattern field; one large motif over a pattern; a band down the side; a mosaic
 * of tiles. Every one runs to all four edges, and the words are set into it, the drawing stopping just short of each line. */
export type Composition = 'field' | 'hero' | 'band' | 'grid' | 'loan';
export const COMPOSITIONS: Exclude<Composition, 'loan'>[] = ['field', 'hero', 'band', 'grid'];
const W = PAGE.w, H = PAGE.h;

/** A drawn cover: its marks and its words. */
export interface Plan { composition: Composition; items: Item[]; words: Word[];
  /** Drawn inside the letters of the words that are `cut`; drawn over the words, a line that passes over the name. */
  through?: Item[]; over?: Item[] }

const put = (k: Kit, m: Motif, x: number, y: number, size: number, rot = 0) => { k.p.save().at(x, y, rot, size / 100); m(k); k.p.restore(); };

type Compose = (p: Pen, pal: Palette, m: Motif[], c: CoverWords) => Word[];

/** On a ground of the trade's deepest colour: words in its palest tint, an ivory on the browns. Every colour cover is this one
 * (UX-104.3): dark artwork, light words, the same on the screen in either theme and on the paper. */
const onDeep = (pal: Palette): Inks => ({ ground: pal.deep, kicker: pal.pale, rule: pal.accent, title: pal.pale, sub: pal.pale, line: pal.pale, key: pal.soft, value: pal.pale });
/** On paper: ink, the paper's grey, and the navy of the plain cover. */
const onWhite = (rule: Ink, kicker: WordInk = 'ink'): Inks => ({ ground: 'paper', kicker, rule, title: 'ink', sub: 'muted', line: 'ink', key: 'muted', value: 'ink' });

/** Rows of motifs over the whole page, every other row set half a cell along; none drawn where it would touch the words. */
function lattice(p: Pen, m: Motif[], cell: number, share: number, s: Laid, kit: (i: number, j: number, every: number) => Kit, from = 0) {
  const size = cell * share, turn = p.pick([0, 1, 2]), every = p.pick([5, 7]), shift = p.pick([1, 2]), dy = cell * 0.88;
  for (let j = 0, y = from + dy * 0.5; y < H + dy; j++, y += dy) {
    for (let i = 0, x = (j % 2 ? cell / 2 : 0) - cell / 2; x < W + cell; i++, x += cell) {
      if (near(s.slots, x, y, size / 2 + 3)) continue;
      const rot = turn === 1 ? (j % 2 ? Math.PI : 0) : turn === 2 ? ((i + j) % 2 ? 0.32 : -0.32) : 0;
      put(kit(i, j, every), m[(i + j * shift) % m.length], x, y, size, rot);
    }
  }
}

/** The trade's motifs as a pattern over the whole page, the words set into it. */
const field: Record<CoverStyle, Compose> = {
  colour(p, pal, m, c) {
    const f: Frame = { x: 52, w: W - 104, top: p.pick([300, 330, 360]), bottom: H - 56, inks: onDeep(pal) }, s = setWords(c, f);
    p.rect(0, 0, W, H).fill(pal.deep);
    lattice(p, m, p.pick([64, 72, 80]), p.pick([0.56, 0.62]), s, (i, j, every) => new Kit(p, 'mono', pal, pal.deep, (i + 3 * j) % every ? pal.tone : pal.accent));
    rule(p, f); lead(p, s, new Kit(p, 'mono', pal, pal.deep, pal.soft), m);
    return s.words;
  },
  line(p, pal, m, c) {
    const f: Frame = { x: 52, w: W - 104, top: p.pick([300, 330, 360]), bottom: H - 56, inks: onWhite('ink') }, s = setWords(c, f);
    lattice(p, m, p.pick([80, 88]), 0.5, s, () => new Kit(p, 'line', pal, 'paper'));
    rule(p, f); lead(p, s, new Kit(p, 'line', pal, 'paper'), m);
    return s.words;
  },
  minimal(p, pal, m, c) {
    // A dot grid over the page, as on an engineer's paper, cleared around each line; one mark standing on it.
    const f: Frame = { x: 56, w: W - 112, top: 300, bottom: H - 64, inks: onWhite('marigold', 'navy') }, s = setWords(c, f);
    const gap = p.pick([12, 14, 16]), size = 104, x = p.pick([W - 56 - size / 2 - 14, 56 + size / 2 + 14]);
    const held: Box[] = [...s.slots, { x: x - size / 2 - 10, y: 126 - size / 2 - 10, w: size + 20, h: size + 20 }];
    for (let y = gap; y < H - 4; y += gap) for (let gx = 28; gx <= W - 28 + 0.1; gx += gap) if (!near(held, gx, y, 2)) p.circle(gx, y, 0.9);
    p.fill('navy');
    put(new Kit(p, 'plain', pal, 'paper'), m[0], x, 126, size);
    rule(p, f); lead(p, s, new Kit(p, 'plain', pal, 'paper'), m);
    return s.words;
  },
};

/** One motif, large, bleeding off the top; under it the pattern runs on to the foot, the words set into it. */
const hero: Record<CoverStyle, Compose> = {
  colour(p, pal, m, c) {
    const hh = p.pick([300, 324, 348]), right = p.pick([true, false]), size = p.pick([500, 560]);
    const f: Frame = { x: 52, w: W - 104, top: hh + 44, bottom: H - 56, inks: onDeep(pal) }, s = setWords(c, f);
    p.rect(0, 0, W, H).fill(pal.deep);
    p.rect(0, 0, W, hh).fill(pal.pale);
    p.rect(0, 0, W, hh).clip(() => {
      const big = new Kit(p, 'colour', pal, pal.pale);
      put(big, m[0], right ? W * 0.64 : W * 0.36, hh * 0.5, size, p.pick([-0.1, 0, 0.1]));
      if (m.length > 1 && p.r() < 0.7) put(big, m[1], right ? 92 : W - 92, hh - 92, 128, p.pick([-0.2, 0.2]));
    });
    p.rect(0, hh, W, 5).fill(pal.accent);
    p.rect(0, hh + 5, W, H - hh - 5).clip(() => lattice(p, m, 60, 0.5, s, () => new Kit(p, 'mono', pal, pal.deep, pal.tone), hh + 5));
    rule(p, f); lead(p, s, new Kit(p, 'mono', pal, pal.deep, pal.soft), m);
    return s.words;
  },
  line(p, pal, m, c) {
    const hh = p.pick([300, 324, 348]), right = p.pick([true, false]), size = p.pick([480, 540]);
    const f: Frame = { x: 52, w: W - 104, top: hh + 44, bottom: H - 56, inks: onWhite('ink') }, s = setWords(c, f);
    p.rect(0, 0, W, hh).clip(() => { p.sketch = true; put(new Kit(p, 'line', pal, 'paper'), m[0], right ? W * 0.64 : W * 0.36, hh * 0.52, size, p.pick([-0.1, 0, 0.1])); p.sketch = false; });
    p.M(0, hh).L(W, hh).strokePt('ink', 1.4);
    p.M(0, hh + 4).L(W, hh + 4).strokePt('ink', 0.75);
    p.rect(0, hh + 6, W, H - hh - 6).clip(() => lattice(p, m, 64, 0.44, s, () => new Kit(p, 'line', pal, 'paper'), hh + 6));
    rule(p, f); lead(p, s, new Kit(p, 'line', pal, 'paper'), m);
    return s.words;
  },
  minimal(p, pal, m, c) {
    // One mark in fine line, as large as the page, behind the words; the lines of words cut it, as a stencil.
    const right = p.pick([true, false]);
    const f: Frame = { x: 56, w: W - 112, top: 360, bottom: H - 64, inks: onWhite('marigold', 'navy') }, s = setWords(c, f);
    put(new Kit(p, 'plain', pal, 'paper'), m[0], right ? W * 0.74 : W * 0.26, 250, p.pick([560, 620]), p.pick([-0.12, 0.12]));
    strips(p, s, 'paper');
    rule(p, f); lead(p, s, new Kit(p, 'plain', pal, 'paper'), m);
    return s.words;
  },
};

/** A band down the side of the page, the motifs stacked in it; beside it the words, each fact tied to the band by a line. */
const band: Record<CoverStyle, Compose> = {
  colour(p, pal, m, c) {
    const cw = p.pick([150, 166, 182]), n = p.pick([4, 5]), pitch = H / n, size = Math.min(cw * 0.64, pitch * 0.6), lit = p.int(0, n - 1);
    const f: Frame = { x: cw + 44, w: W - cw - 44 - 40, top: 112, bottom: H - 56, inks: onDeep(pal) }, s = setWords(c, f);
    p.rect(0, 0, W, H).fill(pal.deep);
    lattice(p, m, 56, 0.42, s, () => new Kit(p, 'mono', pal, pal.deep, pal.tone));
    p.rect(0, 0, cw, H).fill(pal.tone);
    p.rect(cw, 0, 6, H).fill(pal.accent);
    for (let i = 0; i < n; i++) put(new Kit(p, 'mono', pal, pal.tone, i === lit ? pal.accent : pal.deep), m[i % m.length], cw / 2, pitch * (i + 0.5), size);
    for (const b of s.bullets) p.M(cw + 6, b.y).L(b.x - 10, b.y).strokePt(pal.tone, 0.75);
    rule(p, f); lead(p, s, new Kit(p, 'mono', pal, pal.deep, pal.soft), m);
    return s.words;
  },
  line(p, pal, m, c) {
    const cw = p.pick([150, 166, 182]), n = p.pick([4, 5]), pitch = H / n, size = Math.min(cw * 0.56, pitch * 0.54), k = new Kit(p, 'line', pal, 'paper'), hatched = p.int(0, n - 1);
    const f: Frame = { x: cw + 44, w: W - cw - 44 - 40, top: 112, bottom: H - 56, inks: onWhite('ink') }, s = setWords(c, f);
    // Ruled across like a ledger's page, each rule stopping at the words.
    for (let y = 24; y < H; y += 24) {
      const cuts = s.slots.filter((b) => y > b.y - 2 && y < b.y + b.h + 2).sort((a, b) => a.x - b.x);
      let from = cw + 6;
      for (const b of cuts) { if (b.x - 4 > from) p.M(from, y).L(b.x - 4, y); from = Math.max(from, b.x + b.w + 4); }
      if (from < W) p.M(from, y).L(W, y);
    }
    p.strokePt('ink', 0.3);
    for (let i = 0; i < n; i++) {
      if (i === hatched) { p.rect(0, pitch * i, cw, pitch).clip(() => { for (let t = -H; t < cw + pitch; t += 5) p.M(t, pitch * i).L(t + pitch, pitch * (i + 1)); p.strokePt('ink', 0.75); }); p.circle(cw / 2, pitch * (i + 0.5), size * 0.62).fill('paper'); }
      put(k, m[i % m.length], cw / 2, pitch * (i + 0.5), size);
      if (i) { p.M(0, pitch * i).L(cw, pitch * i).strokePt('ink', 0.75); }
    }
    p.M(cw, 0).L(cw, H).strokePt('ink', 1.4);
    p.M(cw + 4, 0).L(cw + 4, H).strokePt('ink', 0.75);
    for (const b of s.bullets) p.M(cw + 4, b.y).L(b.x - 10, b.y).strokePt('ink', 0.75);
    rule(p, f); lead(p, s, k, m);
    return s.words;
  },
  minimal(p, pal, m, c) {
    const bw = p.pick([10, 16, 24]), size = p.pick([60, 72, 84]), x0 = bw + 54;
    const f: Frame = { x: x0, w: W - x0 - 44, top: 196, bottom: H - 64, inks: onWhite('marigold', 'navy') }, s = setWords(c, f);
    // Between the name and the facts, a second of the trade's marks, as large as the room, running off the page's edge.
    const above = Math.max(...s.slots.filter((b) => b.y < s.rows[0].y).map((b) => b.y + b.h)), room = s.rows[0].y - above - 40;
    if (room > 120) p.rect(bw + 3, 0, W - bw - 3, H).clip(() => put(new Kit(p, 'plain', pal, 'paper'), m[1 % m.length], W - room * 0.32, above + 20 + room / 2, room, p.pick([-0.14, 0.14])));
    p.rect(0, 0, bw, H).fill('navy');
    p.rect(bw, 0, 3, H).fill('marigold');
    p.rect(x0 - 8, 156 - size - 8, size + 16, size + 16).fill('paper');
    put(new Kit(p, 'plain', pal, 'paper'), m[0], x0 + size / 2, 156 - size / 2, size, p.pick([0, 0, -0.15, 0.15]));
    for (const b of s.bullets) p.M(bw + 3, b.y).L(b.x - 10, b.y).strokePt('navy', 0.5);
    rule(p, f); lead(p, s, new Kit(p, 'plain', pal, 'paper'), m);
    return s.words;
  },
};

/** A mosaic of tiles over the whole page, the trade's colours, most holding a motif; the words in whole rows of it. */
const grid: Record<CoverStyle, Compose> = {
  colour(p, pal, m, c) {
    const t = W / 5, rows = Math.ceil(H / t), bc = p.int(0, 3);
    const f: Frame = { x: 52, w: W - 104, top: 2 * t + 36, bottom: H - 48, inks: onDeep(pal) }, s = setWords(c, f);
    const said = (r: number) => s.slots.some((b) => b.y < (r + 1) * t && b.y + b.h > r * t);
    const grounds: (keyof Palette)[] = ['deep', 'deep', 'deep', 'tone', 'tone', 'pale', 'pale', 'soft', 'accent'];
    p.rect(0, 0, W, H).fill(pal.deep);
    let n = 0;
    for (let r = 0; r < rows; r++) {
      if (said(r)) continue;
      for (let col = 0; col < 5; col++) {
        if (r < 2 && col >= bc && col <= bc + 1) continue;
        const g = p.pick(grounds), x = col * t, y = r * t;
        p.rect(x, y, t + 0.3, t + 0.3).fill(pal[g]);
        if (p.r() < 0.28) continue;
        const kit = g === 'pale' ? new Kit(p, 'colour', pal, pal.pale) : new Kit(p, 'mono', pal, pal[g], g === 'deep' ? pal.tone : pal.deep);
        put(kit, m[n++ % m.length], x + t / 2, y + t / 2, t * 0.6, 0);
      }
    }
    p.rect(bc * t, 0, 2 * t, 2 * t).fill(pal.pale);
    p.rect(bc * t, 0, 2 * t, 2 * t).clip(() => put(new Kit(p, 'colour', pal, pal.pale), m[n % m.length], (bc + 1) * t, t, t * 1.42));
    rule(p, f); lead(p, s, new Kit(p, 'mono', pal, pal.deep, pal.soft), m);
    return s.words;
  },
  line(p, pal, m, c) {
    const t = W / 5, rows = Math.ceil(H / t), bc = p.int(0, 3), k = new Kit(p, 'line', pal, 'paper');
    const f: Frame = { x: 52, w: W - 104, top: 2 * t + 36, bottom: H - 48, inks: onWhite('ink') }, s = setWords(c, f);
    const said = (r: number) => s.slots.some((b) => b.y < (r + 1) * t && b.y + b.h > r * t);
    let n = 0;
    for (let r = 0; r < rows; r++) {
      if (said(r)) continue;
      for (let col = 0; col < 5; col++) {
        if (r < 2 && col >= bc && col <= bc + 1) continue;
        const x = col * t, y = r * t, roll = p.r();
        if (roll < 0.22) { p.rect(x, y, t, t).clip(() => { for (let d = -t; d < t; d += 5) p.M(x + d, y).L(x + d + t, y + t); p.strokePt('ink', 0.75); }); continue; }
        if (roll < 0.34) continue;
        put(k, m[n++ % m.length], x + t / 2, y + t / 2, t * 0.52);
      }
      for (let col = 1; col < 5; col++) if (r >= 2 || col <= bc || col >= bc + 2) p.M(col * t, r * t).L(col * t, Math.min(H, (r + 1) * t));
    }
    p.rect(bc * t, 0, 2 * t, 2 * t).clip(() => { p.sketch = true; put(k, m[n % m.length], (bc + 1) * t, t, t * 1.36); p.sketch = false; });
    for (let r = 1; r < rows; r++) if (!(said(r - 1) && said(r))) p.M(0, r * t).L(W, r * t);
    p.strokePt('ink', 0.75);
    rule(p, f); lead(p, s, k, m);
    return s.words;
  },
  minimal(p, pal, m, c) {
    // A row of the trade's marks across the head of the page, like a letterhead's, and again, smaller, at its foot.
    const k = new Kit(p, 'plain', pal, 'paper'), n = p.pick([3, 4, 5]), step = (W - 112) / n, size = p.pick([40, 46, 52]);
    const f: Frame = { x: 56, w: W - 112, top: 188, bottom: H - 112, inks: onWhite('marigold', 'navy') }, s = setWords(c, f);
    // Squared paper over the whole page, as an engineer's, each line stopping short of the words and the marks.
    const sq = p.pick([20, 24]), held: Box[] = [...s.slots, { x: 40, y: 56, w: W - 80, h: 86 }, { x: 40, y: H - 76, w: W - 80, h: 42 }];
    const cut = (a: number, b: number, at: number, across: boolean) => {
      const hits = held.filter((h) => (across ? at > h.y && at < h.y + h.h : at > h.x && at < h.x + h.w)).map((h) => (across ? [h.x, h.x + h.w] : [h.y, h.y + h.h])).sort((u, v) => u[0] - v[0]);
      let from = a;
      for (const [u, v] of hits) { if (u > from) (across ? p.M(from, at).L(u, at) : p.M(at, from).L(at, u)); from = Math.max(from, v); }
      if (from < b) (across ? p.M(from, at).L(b, at) : p.M(at, from).L(at, b));
    };
    for (let y = sq; y < H; y += sq) cut(0, W, y, true);
    for (let x = sq; x < W; x += sq) cut(0, H, x, false);
    p.strokePt('navy', 0.2);
    for (let i = 0; i < n; i++) put(k, m[i % m.length], 56 + step * (i + 0.5), 96, size);
    p.M(56, 152).L(W - 56, 152).strokePt('navy', 0.75);
    p.rect(56, 150.5, 48, 3).fill('marigold');
    const feet = 2 * n + 1, fs = (W - 112) / feet;
    for (let i = 0; i < feet; i++) put(k, m[(i + 1) % m.length], 56 + fs * (i + 0.5), H - 56, 18);
    p.M(56, H - 84).L(W - 56, H - 84).strokePt('navy', 0.75);
    lead(p, s, k, m);
    return s.words;
  },
};

const COMPOSE: Record<Exclude<Composition, 'loan'>, Record<CoverStyle, Compose>> = { field, hero, band, grid };

/** Which composition a business's cover takes in a style: seeded from its name, a different one in each style, so the
 * three covers offered differ, and the same every time. */
export const compositionOf = (style: CoverStyle, name = '') =>
  COMPOSITIONS[(Math.floor(random(`composition:${name.trim().toLowerCase()}`)() * 4) + COVER_STYLES.findIndex((c) => c.id === style)) % COMPOSITIONS.length];

/** The whole cover for a business: its name seeds the composition and its details; the words are set first, and the
 * drawing runs over the whole page around them. The marks are clipped to the page. */
export function coverPlan(trade: Trade, style: CoverStyle, c: CoverWords): Plan {
  if (isLoanArt(trade)) return loanPlan(trade, style, c);
  const kit = KITS[trade] ?? KITS.general, seed = c.title.trim().toLowerCase(), composition = compositionOf(style, seed);
  const p = new Pen(`${trade}:${style}:${seed}`), first = p.pick(kit.motifs.slice(0, 2)), motifs = [first, ...p.shuffle(kit.motifs.filter((m) => m !== first))];
  let words: Word[] = [];
  p.rect(0, 0, W, H).clip(() => { words = COMPOSE[composition][style](p, kit.pal, motifs, c); });
  return { composition, items: p.out, words };
}

/** The cover's drawing on the page. */
export const coverArt = (trade: Trade, style: CoverStyle, c: CoverWords): Item[] => coverPlan(trade, style, c).items;

/** The running mark on a colour cover ("Worked example: sample"): the cover's own ground and its light words, for the screen
 * and the PDF alike, never a white label on the artwork (UX-104.3). None on the line and plain covers: the paper is their ground. */
export const markOn = (art: { trade: Trade; style: CoverStyle } | undefined): { ground: string; words: string } | undefined => {
  if (art && isLoanArt(art.trade)) return loanInks(art.trade, art.style);
  if (art?.style !== 'colour') return undefined;
  const { deep, pale } = (KITS[art.trade] ?? KITS.general).pal;
  return { ground: deep, words: pale };
};

/** A cover with a ground of its own: its colours stand in either theme of the screen. */
export const ownColours = (art: { trade: Trade; style: CoverStyle } | undefined): boolean => !!art && (art.style === 'colour' || isLoanArt(art.trade));

/** Every ink a drawing uses: for the tests (the line cover is ink and paper alone). */
export const inksOf = (items: Item[]): Set<Ink> => new Set(items.flatMap((i) => ('clip' in i ? [...inksOf(i.items)] : [i.fill, i.stroke].filter((x): x is Ink => !!x))));
/** Every shape, clips opened. */
export const shapesOf = (items: Item[]): Shape[] => items.flatMap((i) => ('clip' in i ? shapesOf(i.items) : [i]));

/** An ink as red, green, blue and alpha from 0 to 1, a token by the paper's own `token`. */
export function rgba(ink: Ink, token: (t: Exclude<Ink, `#${string}`>) => [number, number, number, number]): [number, number, number, number] {
  if (!ink.startsWith('#')) return token(ink as Exclude<Ink, `#${string}`>);
  const h = ink.slice(1), v = (i: number) => parseInt(h.slice(i, i + 2), 16) / 255;
  return [v(0), v(2), v(4), h.length >= 8 ? v(6) : 1];
}
