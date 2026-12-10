/**
 * The cover engine (COVER1, REV43b; D-UX-437): a full-page cover drawn by code from what the business makes, in three
 * ways: `colour`, the trade's own colours; `line`, ink alone, so a black-and-white print loses nothing; `minimal`, the
 * paper's navy, one marigold touch and a lot of white. No figure is ever drawn: the cover never repeats At a glance.
 *
 * Three parts: the trade, read from the borrower's own words (`tradeOf`) and confirmed by their tap; its motifs, small
 * parametric drawings (cover-motifs.ts); and a composition that sets them over the whole A4 page (a pattern field under
 * a card, one large motif bleeding off an edge, a band down the side, a mosaic of tiles), seeded from the business's name,
 * so two businesses of one trade get different covers and each gets the same cover every time. Each composition keeps a
 * box clear for the words (`text`): the name, what it does, the report's title and its facts are set there, on paper.
 *
 * Pure geometry, as glance.ts: the marks in PDF points on A4, y down from the page's top, the same for the PDF
 * (layout.ts) and the page's paper (Paper.tsx, on a canvas), so the page shows the paper itself.
 */
import { Kit, PAGE, Pen, random, type Box, type Cmd, type Ink, type Item, type Motif, type Palette, type Shape } from './cover-pen';
import { KITS } from './cover-motifs';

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
  | 'chemicals' | 'wood' | 'building' | 'transport' | 'retail' | 'hotel' | 'services' | 'general';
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

// ---- The compositions ----

/** How the motifs are set on the page: a pattern field under a card; one large motif bleeding off an edge; a band down
 * the side; a mosaic of tiles across the top. */
export type Composition = 'field' | 'hero' | 'band' | 'grid';
export const COMPOSITIONS: Composition[] = ['field', 'hero', 'band', 'grid'];
const W = PAGE.w, H = PAGE.h;

/** A drawn cover: its marks, and the box its words are set in, kept clear of every mark but the paper under them. */
export interface Plan { composition: Composition; items: Item[]; text: Box }

const put = (k: Kit, m: Motif, x: number, y: number, size: number, rot = 0) => { k.p.save().at(x, y, rot, size / 100); m(k); k.p.restore(); };
const inside = (b: Box, x: number, y: number, r: number) => x - r > b.x && x + r < b.x + b.w && y - r > b.y && y + r < b.y + b.h;

interface Drawn { text: Box; card?: Box; frame?: Ink }
type Compose = (p: Pen, pal: Palette, m: Motif[]) => Drawn;

/** A pattern of the trade's motifs over the whole page, tone on tone, with a few in the accent; the words on a card. */
const field: Record<CoverStyle, Compose> = {
  colour(p, pal, m) {
    p.rect(0, 0, W, H).fill(pal.deep);
    const cardY = p.pick([300, 330, 360]), card = { x: 40, y: cardY, w: W - 80, h: H - 40 - cardY };
    lattice(p, m, p.pick([64, 72, 80]), p.pick([0.56, 0.62]), card, (i, j, every) => new Kit(p, 'mono', pal, pal.deep, (i + 3 * j) % every ? pal.tone : pal.accent));
    return { text: { x: card.x + 36, y: card.y + 40, w: card.w - 72, h: card.h - 76 }, card };
  },
  line(p, pal, m) {
    const cardY = p.pick([300, 330, 360]), card = { x: 40, y: cardY, w: W - 80, h: H - 40 - cardY };
    lattice(p, m, p.pick([80, 88]), 0.5, card, () => new Kit(p, 'line', pal, 'paper'));
    return { text: { x: card.x + 36, y: card.y + 40, w: card.w - 72, h: card.h - 76 }, card, frame: 'ink' };
  },
  minimal(p, pal, m) {
    // A dot grid, as on an engineer's paper, and one mark standing on it.
    const top = 252, gap = p.pick([12, 14, 16]);
    for (let y = gap; y < top - 6; y += gap) for (let x = 42; x <= W - 42 + 0.1; x += gap) p.circle(x, y, 0.9);
    p.fill('navy');
    const size = 104, x = p.pick([W - 42 - size / 2 - 14, 42 + size / 2 + 14]);
    p.rect(x - size / 2 - 10, 126 - size / 2 - 10, size + 20, size + 20).fill('paper');
    put(new Kit(p, 'plain', pal, 'paper'), m[0], x, 126, size);
    p.M(42, top + 16).L(W - 42, top + 16).strokePt('navy', 0.75);
    p.rect(42, top + 14.5, 48, 3).fill('marigold');
    return { text: { x: 42, y: top + 48, w: W - 84, h: H - top - 48 - 60 } };
  },
};

/** Rows of motifs, every other row set half a cell along; none drawn wholly under the card. */
function lattice(p: Pen, m: Motif[], cell: number, share: number, card: Box, kit: (i: number, j: number, every: number) => Kit) {
  const size = cell * share, turn = p.pick([0, 1, 2]), every = p.pick([5, 7]), shift = p.pick([1, 2]), dy = cell * 0.88;
  for (let j = 0, y = dy * 0.5; y < H + dy; j++, y += dy) {
    for (let i = 0, x = (j % 2 ? cell / 2 : 0) - cell / 2; x < W + cell; i++, x += cell) {
      if (inside(card, x, y, size / 2)) continue;
      const rot = turn === 1 ? (j % 2 ? Math.PI : 0) : turn === 2 ? ((i + j) % 2 ? 0.32 : -0.32) : 0;
      put(kit(i, j, every), m[(i + j * shift) % m.length], x, y, size, rot);
    }
  }
}

/** One motif, large, bleeding off the top and a side; a frieze of small ones at the foot. */
const hero: Record<CoverStyle, Compose> = {
  colour(p, pal, m) {
    const hh = p.pick([350, 372, 392]), right = p.pick([true, false]), size = p.pick([500, 560]);
    p.rect(0, 0, W, hh).fill(pal.pale);
    p.rect(0, 0, W, hh).clip(() => {
      const big = new Kit(p, 'colour', pal, pal.pale);
      put(big, m[0], right ? W * 0.64 : W * 0.36, hh * 0.5, size, p.pick([-0.1, 0, 0.1]));
      if (m.length > 1 && p.r() < 0.7) put(big, m[1], right ? 92 : W - 92, hh - 92, 128, p.pick([-0.2, 0.2]));
    });
    p.rect(0, hh, W, 5).fill(pal.accent);
    const fh = frieze(p, m, new Kit(p, 'mono', pal, pal.deep, pal.tone), pal.deep);
    return { text: { x: 42, y: hh + 48, w: W - 84, h: H - fh - hh - 48 - 28 } };
  },
  line(p, pal, m) {
    const hh = p.pick([350, 372, 392]), right = p.pick([true, false]), size = p.pick([480, 540]);
    p.rect(0, 0, W, hh).clip(() => { p.sketch = true; put(new Kit(p, 'line', pal, 'paper'), m[0], right ? W * 0.64 : W * 0.36, hh * 0.52, size, p.pick([-0.1, 0, 0.1])); p.sketch = false; });
    p.M(0, hh).L(W, hh).strokePt('ink', 1.4);
    p.M(0, hh + 4).L(W, hh + 4).strokePt('ink', 0.75);
    const fh = frieze(p, m, new Kit(p, 'line', pal, 'paper'));
    return { text: { x: 42, y: hh + 48, w: W - 84, h: H - fh - hh - 48 - 28 } };
  },
  minimal(p, pal, m) {
    const hh = 320, right = p.pick([true, false]);
    p.rect(0, 0, W, hh).clip(() => put(new Kit(p, 'plain', pal, 'paper'), m[0], right ? W * 0.7 : W * 0.3, 140, p.pick([400, 440]), p.pick([-0.12, 0.12])));
    p.M(42, hh).L(W - 42, hh).strokePt('navy', 0.75);
    p.rect(42, hh - 1.5, 48, 3).fill('marigold');
    return { text: { x: 42, y: hh + 40, w: W - 84, h: H - hh - 40 - 60 } };
  },
};

/** A strip of small motifs across the foot of the page; its height. */
function frieze(p: Pen, m: Motif[], k: Kit, ground?: Ink) {
  const fh = 34, y = H - fh / 2, step = 38;
  if (ground) p.rect(0, H - fh, W, fh).fill(ground);
  else { p.M(0, H - fh).L(W, H - fh).strokePt('ink', 0.75); }
  for (let i = 0, x = step / 2 + ((W % step) / 2); x < W; i++, x += step) put(k, m[i % m.length], x, y, ground ? 22 : 20);
  return fh;
}

/** A band down the side of the page, the motifs stacked in it; the words beside it. */
const band: Record<CoverStyle, Compose> = {
  colour(p, pal, m) {
    const cw = p.pick([172, 188, 204]), n = p.pick([4, 5]), pitch = H / n, size = Math.min(cw * 0.64, pitch * 0.6), lit = p.int(0, n - 1);
    p.rect(0, 0, cw, H).fill(pal.deep);
    p.rect(cw, 0, 6, H).fill(pal.accent);
    for (let i = 0; i < n; i++) put(new Kit(p, 'mono', pal, pal.deep, i === lit ? pal.accent : pal.tone), m[i % m.length], cw / 2, pitch * (i + 0.5), size);
    return { text: { x: cw + 46, y: 112, w: W - cw - 46 - 42, h: H - 112 - 60 } };
  },
  line(p, pal, m) {
    const cw = p.pick([172, 188, 204]), n = p.pick([4, 5]), pitch = H / n, size = Math.min(cw * 0.56, pitch * 0.54), k = new Kit(p, 'line', pal, 'paper'), hatched = p.int(0, n - 1);
    for (let i = 0; i < n; i++) {
      if (i === hatched) { p.rect(0, pitch * i, cw, pitch).clip(() => { for (let t = -H; t < cw + pitch; t += 5) p.M(t, pitch * i).L(t + pitch, pitch * (i + 1)); p.strokePt('ink', 0.75); }); p.circle(cw / 2, pitch * (i + 0.5), size * 0.62).fill('paper'); }
      put(k, m[i % m.length], cw / 2, pitch * (i + 0.5), size);
      if (i) { p.M(0, pitch * i).L(cw, pitch * i).strokePt('ink', 0.75); }
    }
    p.M(cw, 0).L(cw, H).strokePt('ink', 1.4);
    p.M(cw + 4, 0).L(cw + 4, H).strokePt('ink', 0.75);
    return { text: { x: cw + 46, y: 112, w: W - cw - 46 - 42, h: H - 112 - 60 } };
  },
  minimal(p, pal, m) {
    const bw = p.pick([10, 16, 24]), size = p.pick([60, 72, 84]);
    p.rect(0, 0, bw, H).fill('navy');
    p.rect(bw, 0, p.pick([2, 3, 4]), H).fill('marigold');
    put(new Kit(p, 'plain', pal, 'paper'), m[0], 78 + size / 2, 156 - size / 2, size, p.pick([0, 0, -0.15, 0.15]));
    return { text: { x: 78, y: 196, w: W - 78 - 42, h: H - 196 - 60 } };
  },
};

/** A mosaic across the top: tiles of the trade's colours, most holding a motif, one block of four holding a large one. */
const grid: Record<CoverStyle, Compose> = {
  colour(p, pal, m) {
    const t = W / 5, rows = 3, gh = t * rows, bc = p.int(0, 3), br = p.int(0, 1);
    const grounds: (keyof Palette)[] = ['deep', 'deep', 'deep', 'tone', 'tone', 'pale', 'pale', 'soft', 'accent'];
    let n = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < 5; c++) {
      if (c >= bc && c <= bc + 1 && r >= br && r <= br + 1) continue;
      const g = p.pick(grounds), x = c * t, y = r * t;
      p.rect(x, y, t + 0.3, t + 0.3).fill(pal[g]);
      if (p.r() < 0.28) continue;
      const kit = g === 'pale' ? new Kit(p, 'colour', pal, pal.pale) : new Kit(p, 'mono', pal, pal[g], g === 'deep' ? pal.tone : pal.deep);
      put(kit, m[n++ % m.length], x + t / 2, y + t / 2, t * 0.6, 0);
    }
    p.rect(bc * t, br * t, 2 * t, 2 * t).fill(pal.pale);
    p.rect(bc * t, br * t, 2 * t, 2 * t).clip(() => put(new Kit(p, 'colour', pal, pal.pale), m[n % m.length], (bc + 1) * t, (br + 1) * t, t * 1.42));
    return { text: { x: 42, y: gh + 48, w: W - 84, h: H - gh - 48 - 60 } };
  },
  line(p, pal, m) {
    const t = W / 5, rows = 3, gh = t * rows, bc = p.int(0, 3), br = p.int(0, 1), k = new Kit(p, 'line', pal, 'paper');
    let n = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < 5; c++) {
      if (c >= bc && c <= bc + 1 && r >= br && r <= br + 1) continue;
      const x = c * t, y = r * t, roll = p.r();
      if (roll < 0.22) { p.rect(x, y, t, t).clip(() => { for (let s = -t; s < t; s += 5) p.M(x + s, y).L(x + s + t, y + t); p.strokePt('ink', 0.75); }); continue; }
      if (roll < 0.34) continue;
      put(k, m[n++ % m.length], x + t / 2, y + t / 2, t * 0.52);
    }
    p.rect(bc * t, br * t, 2 * t, 2 * t).clip(() => { p.sketch = true; put(k, m[n % m.length], (bc + 1) * t, (br + 1) * t, t * 1.36); p.sketch = false; });
    for (let c = 1; c < 5; c++) { p.M(c * t, 0).L(c * t, gh); }
    for (let r = 1; r < rows; r++) p.M(0, r * t).L(W, r * t);
    p.strokePt('ink', 0.75);
    p.M(0, gh).L(W, gh).strokePt('ink', 1.4);
    return { text: { x: 42, y: gh + 48, w: W - 84, h: H - gh - 48 - 60 } };
  },
  minimal(p, pal, m) {
    // A row of the trade's marks across the head of the page, like a letterhead's.
    const k = new Kit(p, 'plain', pal, 'paper'), n = p.pick([3, 4, 5]), step = (W - 84) / n, size = p.pick([40, 46, 52]);
    for (let i = 0; i < n; i++) put(k, m[i % m.length], 42 + step * (i + 0.5), 96, size);
    p.M(42, 152).L(W - 42, 152).strokePt('navy', 0.75);
    p.rect(42, 150.5, 48, 3).fill('marigold');
    return { text: { x: 42, y: 188, w: W - 84, h: H - 188 - 60 } };
  },
};

const COMPOSE: Record<Composition, Record<CoverStyle, Compose>> = { field, hero, band, grid };

/** Which composition a business's cover takes in a style: seeded from its name, a different one in each style, so the
 * three covers offered differ, and the same every time. */
export const compositionOf = (style: CoverStyle, name = '') =>
  COMPOSITIONS[(Math.floor(random(`composition:${name.trim().toLowerCase()}`)() * 4) + COVER_STYLES.findIndex((c) => c.id === style)) % COMPOSITIONS.length];

const rect = (b: Box): Cmd[] => [['M', b.x, b.y], ['L', b.x + b.w, b.y], ['L', b.x + b.w, b.y + b.h], ['L', b.x, b.y + b.h], ['Z']];

/** The whole cover for a business: `name` seeds the composition and its details. The marks are clipped to the page; a
 * card's paper goes on last, its frame drawn along its edges, so nothing crosses the words. */
export function coverPlan(trade: Trade, style: CoverStyle, name = ''): Plan {
  const kit = KITS[trade] ?? KITS.general, seed = name.trim().toLowerCase(), composition = compositionOf(style, seed);
  const p = new Pen(`${trade}:${style}:${seed}`), lead = p.pick(kit.motifs.slice(0, 2)), motifs = [lead, ...p.shuffle(kit.motifs.filter((m) => m !== lead))];
  let drawn: Drawn = { text: { x: 42, y: 160, w: W - 84, h: H - 220 } };
  p.rect(0, 0, W, H).clip(() => { drawn = COMPOSE[composition][style](p, kit.pal, motifs); });
  const items: Item[] = p.out;
  const { card, frame } = drawn;
  if (card) {
    items.push({ d: rect(card), fill: 'paper' });
    if (frame) {
      const { x, y, w, h } = card, i = 4;
      const edges: [number, number, number, number, number][] = [[x, y, x + w, y, 1.2], [x + w, y, x + w, y + h, 1.2], [x + w, y + h, x, y + h, 1.2], [x, y + h, x, y, 1.2],
        [x + i, y + i, x + w - i, y + i, 0.75], [x + w - i, y + i, x + w - i, y + h - i, 0.75], [x + w - i, y + h - i, x + i, y + h - i, 0.75], [x + i, y + h - i, x + i, y + i, 0.75]];
      for (const [a, b, c, d, wd] of edges) items.push({ d: [['M', a, b], ['L', c, d]], stroke: frame, w: wd });
    }
  }
  return { composition, items, text: drawn.text };
}

/** The cover's drawing on the page. */
export const coverArt = (trade: Trade, style: CoverStyle, name = ''): Item[] => coverPlan(trade, style, name).items;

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

/** The drawing on a canvas whose top left is the page's (`ox`, `oy`) at `scale` pixels a point. */
export function paintArt(ctx: CanvasRenderingContext2D, items: Item[], scale: number, ox: number, oy: number, token: (t: Exclude<Ink, `#${string}`>) => string) {
  const css = (i: Ink) => (i.startsWith('#') ? i : token(i as Exclude<Ink, `#${string}`>));
  const path = (d: Cmd[]) => {
    ctx.beginPath();
    for (const c of d) {
      if (c[0] === 'M') ctx.moveTo((c[1] - ox) * scale, (c[2] - oy) * scale);
      else if (c[0] === 'L') ctx.lineTo((c[1] - ox) * scale, (c[2] - oy) * scale);
      else if (c[0] === 'C') ctx.bezierCurveTo((c[1] - ox) * scale, (c[2] - oy) * scale, (c[3] - ox) * scale, (c[4] - oy) * scale, (c[5] - ox) * scale, (c[6] - oy) * scale);
      else ctx.closePath();
    }
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const i of items) {
    if ('clip' in i) { ctx.save(); path(i.clip); ctx.clip(); paintArt(ctx, i.items, scale, ox, oy, token); ctx.restore(); continue; }
    path(i.d);
    if (i.fill) { ctx.fillStyle = css(i.fill); ctx.fill(); }
    if (i.stroke && i.w) { ctx.strokeStyle = css(i.stroke); ctx.lineWidth = i.w * scale; ctx.stroke(); }
  }
}
