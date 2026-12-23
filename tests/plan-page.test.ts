/**
 * The planning estimate's page (site/src/estimate/plan.ts) and its document (plan-document.ts), on fictional flats: a
 * 2BHK of 1,000 sq ft in Pune, whose rooms, measurements and rates are worked by hand in tests/architect.test.ts and
 * tests/library.test.ts. Every figure on the page is the engine's; these tests check that the page and the document
 * word them faithfully, and the files are read back by readers written by others (scripts/read-doc.mjs).
 */
import { describe, it, expect } from 'vitest';
import { figureIn, scaleOf } from '../site/src/money';
import { architect, levelRuns, strip, type ArchitectEstimate, type LevelRuns } from '../engine/architect';
import { NOTES, SOURCE, SPEND_SAVE } from '../engine/library';
import { inr } from '../engine/util';
import { unpriced } from './unpriced';
import { docText } from '../site/src/doc/doc';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { printable } from '../site/src/doc/face';
import { xlsxOf } from '../site/src/doc/xlsx';
import {
  EMPTY_PLAN, areaLabel, lakhs, roundRupees, floorsQuestion, drawerBrands, drawerView, inputOf, planNeeds, planPreview, withItem, withKind, withLevel, withPlotReset, withPlotSide, withAttached, withBalcony, withBathAdded, withBathTakenOut, withBedroomAdded, withExtra, withBedroomTakenOut, withBhk, withRoomLevel, withRoomReset, withRoomSide, withRoomWord, withSection, withSewer, withSlider, withUnit, type PlanState,
} from '../site/src/estimate/plan-model';
import { boxRules } from '../site/src/estimate/plan-state';
import { billDoc, billFileName, planDoc, planDocStatus, planFileName } from '../site/src/estimate/plan-document';
import { BRAND_NOTICE, BRAND_NOTICE_SHORT, SITE_NAME } from '../site/src/site';
import { voiceOf } from '../site/src/doc/voice';
import { docxLines, formulaParts, pdfPages, workbook } from '../scripts/read-doc.mjs';

const TODAY = '2026-10-03', MADE = new Date('2026-10-03T10:00:00Z');
const FLAT: PlanState = { ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'pune', area: '1,000', bhk: '2', level: 2 };
const view = (s: PlanState) => planPreview(s).view!;

describe('the six questions', () => {
  it('nothing answered: the six, in the order asked', () => {
    expect(planNeeds(EMPTY_PLAN)).toEqual(['What the work is: build a new house, add a floor or rooms, repair or renovate, interiors, a factory shed or a commercial building', 'Flat or house', 'Which city', 'The carpet area', 'How many bedrooms', 'Which level']);
    expect(planPreview({ ...FLAT, home: undefined }).needs).toEqual(['Flat or house']);
  });
  it('a carpet area not understood is asked again; one in sq m is the engine\'s too', () => {
    expect(planNeeds({ ...FLAT, area: 'nine hundred' })).toEqual(['The carpet area']);
    expect(inputOf({ ...FLAT, area: '92.9', unit: 'sqm' })).toMatchObject({ area: 92.9, areaUnit: 'sqm' });
    expect(view({ ...FLAT, area: '92.9', unit: 'sqm' }).area).toBe('92.9 sq m (999.97 sq ft)');
  });
  it('a ceiling height the engine does not take is not passed on, so the estimate stays and the field can be put right', () => {
    expect(inputOf({ ...FLAT, height: '3.1' }).heightM).toBe(3.1);
    for (const t of ['10', 'tall', '1.5']) {
      expect(inputOf({ ...FLAT, height: t }).heightM, t).toBeUndefined();
      expect(planPreview({ ...FLAT, height: t }).view, t).toBeDefined();
    }
  });
});

describe('the answer, worded from the engine', () => {
  const e = architect(inputOf(FLAT)) as ArchitectEstimate, v = view(FLAT);
  it('the answers in one line, the total and the cost a sq ft', () => {
    expect(v.summary.replace(/ /g, ' ')).toBe('Repair or renovate · Flat · Pune · 1,000 sq ft · 2 BHK · Standard');
    expect(v.total).toBe(inr(e.total));
    expect(v.perSqft).toBe(inr(e.perSqft));
    expect(v.words).toMatch(/^Rupees .* Only$/);
  });
  it('the five-level strip is the engine\'s, the package marked', () => {
    const s = strip(inputOf(FLAT)) as number[];
    expect(v.strip.map((x) => [x.name, x.n, x.current])).toEqual([
      ['Basic', s[0], false], ['Standard', s[1], true], ['Premium', s[2], false], ['Luxury', s[3], false], ['Bespoke', s[4], false],
    ]);
    expect(v.strip[1].n).toBe(e.total);
  });
  it('a card for every section; a renovation has eleven on and interiors eleven, Appliances, Smart home, Furniture and Soft furnishings among them (D-UX-19)', () => {
    expect(v.sections.length).toBe(18);
    expect(v.sections.filter((x) => x.on).length).toBe(11);
    const i = view(withKind(FLAT, 'interiors'));
    expect(i.sections.filter((x) => x.on).map((x) => x.name)).toEqual(['Civil and repairs', 'Walls and paint', 'Ceiling', 'Kitchen', 'Wardrobes and storage', 'Electrical', 'Lights and decoration', 'Appliances', 'Smart home and security', 'Furniture', 'Soft furnishings']);
    expect(i.split?.map((x) => x.label)).toEqual(['Fixed works', 'Movable items', 'Equipment']);
    // The documents say what the screen says (UX5, D-UX-87): the kind "Equipment", the section still "Appliances".
    const t = withKind(FLAT, 'interiors'), text = docText(planDoc(t, planPreview(t), TODAY)!);
    expect(text).toMatch(/^Equipment\b/m);
    expect(text).not.toMatch(/^Appliances\s+[\d,]+(?:\.\d+)?$/m);
  });
  it('the bar holds each section with an amount, the largest the full width', () => {
    expect(v.bar.map((x) => x.id)).toEqual(v.sections.filter((x) => x.on && x.n > 0).map((x) => x.id));
    expect(Math.max(...v.bar.map((x) => x.width))).toBe(100);
  });
  it('each line as the engine gives it, numbered under its section', () => {
    const floor = v.sections.find((x) => x.id === 'flooring')!;
    expect(floor.lines[0]).toMatchObject({ no: `${floor.no}.1`, room: 'Living and dining', qty: '303.03', unit: 'sq ft' });
    expect(v.sections.flatMap((x) => x.lines).length).toBe(e.lines.length);
  });
  it('a house: the same rooms inside, said so', () => {
    const h = view({ ...FLAT, home: 'house' });
    expect(h.total).toBe(v.total);
    expect(h.notes[0]).toMatch(/^A house: its rooms inside/);
  });
});

describe('sliders, items and brands', () => {
  it('a slider moves its section, says by how much against the package, and sets aside the items chosen in it', () => {
    const key = 'living:floor:floor-skirting';
    const mine = withItem(FLAT, key, 'fl-kota');
    const keys = view(mine).sections.find((x) => x.id === 'flooring')!.lines.map((l) => l.key);
    expect(view(mine).sections.find((x) => x.id === 'flooring')!.mixed).toBe(1);
    const up = withSlider(mine, 'flooring', 4, keys);
    expect(up.items[key]).toBeUndefined();
    expect(up.sliders.flooring).toBe(4);
    const f = view(up).sections.find((x) => x.id === 'flooring')!, base = view(FLAT).sections.find((x) => x.id === 'flooring')!;
    expect(f.levelName).toBe('Luxury');
    expect(f.over?.n).toBeCloseTo(f.n - base.n, 2);
    expect(f.over?.text).toBe(`₹${inr(f.n - base.n)} more than Standard`);
    expect(withSlider(up, 'flooring', 2, keys).sliders.flooring).toBeUndefined();
  });
  it('a new package sets every section to it again', () => {
    const s = withLevel({ ...FLAT, sliders: { flooring: 5 }, items: { a: 'b' }, brands: { a: 'c' } }, 3);
    expect([s.level, s.sliders, s.items, s.brands]).toEqual([3, {}, {}, {}]);
  });
  it('a brand chosen is named for its line; one the item does not carry is not', () => {
    const key = 'living:floor:floor-skirting';
    const line = (s: PlanState) => view(s).sections.flatMap((x) => x.lines).find((l) => l.key === key)!;
    expect(line(FLAT).brands).toBe('Kajaria, Somany, Simpolo, Johnson or equivalent');
    expect(line({ ...FLAT, brands: { [key]: 'Somany' } }).brands).toBe('Brand: Somany');
    expect(line({ ...FLAT, brands: { [key]: 'Nobody' } }).brands).toBe('Kajaria, Somany, Simpolo, Johnson or equivalent');
  });
  it('the brand notice only where a brand shows: no floor item names one, the open drawer does (D-BIZ-05)', () => {
    const v = view(FLAT), floors = v.sections.find((x) => x.id === 'flooring')!, d = drawerView(FLAT, v, 'living:floor:floor-skirting')!;
    expect(floors.brands).toBe(false);
    expect(drawerBrands(floors.lines.find((l) => l.key === d.key), d, {})).toBe(true);
    const debris = drawerView(FLAT, v, 'flat:debris:debris')!;
    expect(drawerBrands(v.sections.flatMap((x) => x.lines).find((l) => l.key === debris.key), debris, {})).toBe(false);
  });
  it('the drawer (L1): the choices at the line\'s level first under its name, its item marked and current; each other level\'s after, the cheapest level first, closed, each item once; how it was worked out', () => {
    const v = view(FLAT), d = drawerView(FLAT, v, 'living:floor:floor-skirting')!;
    expect(d.groups.map((g) => g.title)).toEqual(['At Standard: 8 choices, ₹ a sq ft', 'At Basic: 5', 'At Premium: 8', 'At Luxury: 6', 'At Bespoke: 4']);
    expect(d.groups.map((g) => g.open)).toEqual([true, false, false, false, false]);
    expect(d.groups[0].choices[0]).toMatchObject({ id: 'fl-gvt-800', mark: 'the level’s item', current: true });
    expect(d.groups[0].choices.slice(1).every((x) => x.mark === '' && !x.current)).toBe(true);
    expect(d.groups[1].choices[0]).toMatchObject({ id: 'fl-vit-dc-600', rate: '₹111.65', mark: 'the level’s item', current: false });
    expect(unpriced('fl-encaustic', () => drawerView(FLAT, view(FLAT), 'living:floor:floor-skirting'))?.groups[2].choices.find((x) => x.id === 'fl-encaustic')).toMatchObject({ rate: 'No rate yet', usable: false });
    const ids = d.groups.flatMap((g) => g.choices.map((x) => x.id));
    expect(ids.length).toBe(new Set(ids).size);
    expect(d.how.quantity).toMatch(/floor .* sq m, and skirting/);
    expect(d.how.amount).toMatch(/^303\.03 sq ft × ₹[\d,.]+ = ₹[\d,]+$/);
  });
  it('the drawer follows the line\'s own level, names the package\'s level where it differs, and opens the level holding an item of your own', () => {
    const key = 'living:floor:floor-skirting';
    const slid = withSlider(FLAT, 'flooring', 4, view(FLAT).sections.find((x) => x.id === 'flooring')!.lines.map((l) => l.key));
    expect(drawerView(slid, view(slid), key)!.groups.map((g) => g.title)).toEqual(['At Luxury: 6 choices, ₹ a sq ft', 'At Basic: 5', 'At Standard (the package): 8', 'At Premium: 8', 'At Bespoke: 4']);
    const kota = withItem(FLAT, key, 'fl-kota');
    const d = drawerView(kota, view(kota), key)!;
    expect(d.groups.map((g) => g.open)).toEqual([true, true, false, false, false]);
    expect(d.groups[1].choices.find((x) => x.id === 'fl-kota')?.current).toBe(true);
    const fixed = drawerView(FLAT, view(FLAT), 'flat:debris:debris')!;
    expect(fixed.groups.map((g) => g.title)).toEqual(['At Standard: 1 choice']);
    expect(fixed.groups[0].choices[0]).toMatchObject({ mark: 'every level', current: true });
  });
});

describe('L1 on the page: the level\'s range under the total', () => {
  it('from the cheapest priced choice at the level in every item to the dearest, with how many items offer a choice; "as a package" when the estimate is not the package', () => {
    const r = (levelRuns(inputOf(FLAT)) as LevelRuns).range, v = view(FLAT);
    expect(r.low < v.n.total && v.n.total < r.high).toBe(true);
    expect(v.range.text).toBe(`At Standard, the choices run from ₹${inr(r.low)} to ₹${inr(r.high)}: the cheapest in each item to the dearest. ${r.lines} of the ${r.of} items offer a choice.`);
    const slid = withSlider(FLAT, 'flooring', 4, v.sections.find((x) => x.id === 'flooring')!.lines.map((l) => l.key));
    expect(view(slid).range.text).toBe(v.range.text.replace('At Standard,', 'At Standard as a package,'));
  });
  it('says so when no item offers a choice at the level', () => {
    const all = view(FLAT).sections.map((x) => x.id), only = (id: string) => ({ ...FLAT, sections: Object.fromEntries(all.map((x) => [x, x === id])) });
    expect(view(only('plumbing')).range.text).toBe('At Standard, each of the 7 items has one choice.');
    expect(view(only('nothing')).range.text).toBe('');
  });
});

describe('UX8 on the page: the headline as precise as the estimate, one rule for figures (D-UX-106)', () => {
  it('rounds the headline to a tenth of a lakh, or a hundredth of a crore, and keeps the rupee under a lakh', () => {
    // The review's own case (docs/design-reviews/2026-10-18-tool-videos.md, finding 5): 21,38,356 is 21.38356 lakh.
    expect(roundRupees(2138356)).toBe('₹21.4 lakh');
    expect(roundRupees(1736582)).toBe('₹17.4 lakh');
    expect(roundRupees(2490247)).toBe('₹24.9 lakh');
    expect(roundRupees(12345678)).toBe('₹1.23 crore');
    expect(roundRupees(85000)).toBe('₹85,000');
    expect(lakhs(840271)).toBe('8.40');
  });
  it('draws the range with the total at its place: (total - low) / (high - low), and its ends rounded as the headline', () => {
    const r = (levelRuns(inputOf(FLAT)) as LevelRuns).range, v = view(FLAT);
    expect(v.headline).toBe(roundRupees(v.n.total));
    expect([v.rangeBar?.low, v.rangeBar?.high]).toEqual([roundRupees(r.low), roundRupees(r.high)]);
    expect(v.rangeBar?.at).toBeCloseTo(100 * (v.n.total - r.low) / (r.high - r.low), 9);
    expect(v.rangeBar?.text).toBe(`At Standard: the cheapest choice in each item to the dearest; ${r.lines} of the ${r.of} items offer one.`);
    // The cards follow the headline's unit and places, zeros kept so they line up (POL3): "₹77.8 lakh" over 77.8, never 77.77.
    expect(v.strip.map((x) => x.total)).toEqual(v.strip.map((x) => figureIn(x.n, scaleOf(v.n.total, 1))));
  });
});

describe('a new house on the page (D-UX-23)', () => {
  const HOUSE: PlanState = { ...EMPTY_PLAN, kind: 'build', floors: 2, city: 'pune', area: '2,000', bhk: '3', level: 1, doc: { owner: 'Asha Rao', property: 'Plot 12, Example Layout, Pune', lender: '', preparedBy: '' } };
  it('asks how many floors instead of flat or house, and the built-up area of all floors: still six questions', () => {
    expect(planNeeds({ ...EMPTY_PLAN, kind: 'build' })).toEqual(['How many floors', 'Which city', 'The built-up area of all floors', 'How many bedrooms', 'Which level']);
    expect(areaLabel('build')).toBe('Built-up area of all floors');
    expect(inputOf(HOUSE)).toMatchObject({ kind: 'build', property: 'house', floors: 2, area: 2000 });
  });
  it('the summary, the area typed and the cost a sq ft of it; twenty-two sections, the structure first and fourteen on', () => {
    const v = view(HOUSE);
    expect(v.summary.replace(/ /g, ' ')).toBe('Build a new house · G+1 · Pune · 2,000 sq ft · 3 BHK · Basic');
    expect([v.area, v.areaName, v.title]).toEqual(['2,000 sq ft (185.81 sq m)', 'Built-up area', 'Estimate of cost of construction']);
    expect(v.sections.map((x) => x.id)[0]).toBe('structure');
    expect([v.sections.length, v.sections.filter((x) => x.on).length]).toEqual([22, 14]);
    expect(view(FLAT).sections.length).toBe(18);
  });
  it('the document: titled for construction, the floors in the work, the built-up area, the cost a sq ft of it and the cement by hand; the house\'s assumptions stay on the page (D-DOC-36)', () => {
    const p = planPreview(HOUSE), lines = docText(planDoc(HOUSE, p, TODAY)!).split('\n');
    for (const want of ['Estimate of cost of construction', 'Work: Build a new house, G+1, 3 BHK', 'Built-up area: 2,000 sq ft (185.81 sq m)', `Cost per sq ft: ₹${p.view!.perSqft} of built-up area`])
      expect(lines, want).toContain(want);
    // 0.4 bags a sq ft × 2,121.0940 sq ft (the built-up area and the stair cabin) = 848.44 bags × ₹372.60 = 3,16,128.74 (architect.test.ts).
    expect(lines.find((l) => l.includes('OPC 53-grade cement'))).toMatch(/^1\.2 OPC 53-grade cement, 50 kg \|[ |]* 848 bag \| 372\.60 \| 3,16,129$/); // the quantity in whole units, half up (Rahul, 16-12-2026)
    expect(lines.some((l) => /What the estimate assumes|^Floor to floor:|^Ceiling height:/.test(l))).toBe(false);
  });
  it('E5: the stages on the page, each with its share and the share by its end, adding up to the total; in the document as Annex 2, pointed to from page 1', () => {
    const v = view(HOUSE), st = v.stages!;
    expect(st.map((x) => x.name)).toEqual(['Foundation and plinth', 'Ground floor roof slab', 'First floor roof slab', 'Walls and plaster', 'Finishing', 'Outside works and water']);
    expect(st.at(-1)?.upTo).toBe('100.0%');
    expect(st.reduce((t, x) => t + x.n, 0)).toBeCloseTo(v.n.total, 2);
    for (const x of st) expect(x.amount).toBe(inr(Math.round(x.n)));
    const lines = docText(planDoc(HOUSE, planPreview(HOUSE), TODAY)!).split('\n');
    for (const x of st) expect(lines, x.name).toContain(`${x.name} | ${x.amount} | ${x.share} | ${x.upTo}`);
    expect(lines).toContain(`Total estimated cost | ${v.total} | 100% | `);
    expect(lines).toContain('The stages of construction, for disbursement of the construction loan, are in Annex 2.');
    const annex = lines.indexOf('Annex 2. Stages of construction');
    expect(annex).toBeGreaterThan(lines.indexOf('Annex 1. Detailed estimate'));
    expect(lines.indexOf('Foundation and plinth | ' + st[0].amount + ' | ' + st[0].share + ' | ' + st[0].upTo)).toBeGreaterThan(annex);
    // UX-26.4: one line on what the stages are for; what each covers stays on the page.
    expect(lines.join(' ')).not.toMatch(/lender’s own schedule/);
    expect(lines).not.toContain(`${st[0].name}: ${st[0].what}.`);
    expect(view(FLAT).stages).toBeUndefined();
  });
  it('E5: the plot typed in ft, in the page\'s unit; one side alone or out of range is not passed on, and says why; back to the planned plot', () => {
    expect(view(HOUSE).plot).toEqual({ l: '', b: '', planned: { l: '50.12', b: '34.85' }, own: false });
    // UX-48.1: the plot, the lift and the steel are known from the floors and the area, so Expert's boxes show on the
    // first pass, before the bedrooms or the level are in; the same plot as the finished estimate's.
    const early = boxRules({ ...HOUSE, bhk: undefined, level: undefined });
    expect(early.plot).toEqual(view(HOUSE).plot);
    expect(early.house).toMatchObject({ lift: false, steel: '3.5', band: '3 to 4' });
    const half = withPlotSide(HOUSE, 'l', '40'), both = withPlotSide(half, 'b', '30');
    expect(inputOf(half).plot).toBeUndefined();
    expect(view(half).plot?.bad).toBe('One side is missing. Type both sides.');
    expect(inputOf(both).plot).toEqual({ l: 12.192, b: 9.144 });
    expect(view(both).plot?.own).toBe(true);
    expect(view(both).change?.text).toMatch(/^The plot to 40 × 30 ft: ₹[\d,]+ less$/);
    expect(view(withPlotSide(both, 'b', '5')).plot?.bad).toBe('Out of range. Type each side from 10 to 984 ft.');
    expect(withUnit(both, 'sqm').plot).toEqual({ l: '12.19', b: '9.14' });
    expect(inputOf(withPlotReset(both)).plot).toBeUndefined();
    expect(inputOf({ ...FLAT, plot: { l: '40', b: '30' } }).plot).toBeUndefined();
  });
  it('E5: the sewer in place of the septic tank, noted in What changed; only for a new house', () => {
    const w = withSewer(HOUSE, true);
    expect(inputOf(w).sewer).toBe(true);
    // The septic tank's 84,680 out (architect.test.ts); Pune's own sewer charge is still to be found, so it is said.
    expect(view(w).change?.text).toBe('The sewer in place of a septic tank: ₹84,680 less; the sewer connection is still to be priced');
    expect(view(withSewer({ ...HOUSE, city: 'chennai' }, true)).change?.text).toMatch(/^The sewer in place of a septic tank: ₹[\d,]+ less$/);
    expect(inputOf({ ...FLAT, sewer: true }).sewer).toBeUndefined();
  });
});

describe('E5b on the page: a floor added on a house', () => {
  const EXT: PlanState = { ...EMPTY_PLAN, kind: 'extend', floors: 1, city: 'pune', area: '1,000', bhk: '2', level: 1, doc: { owner: 'Asha Rao', property: 'House 7, Example Colony, Pune', lender: '', preparedBy: '' } };
  it('asks how many floors are being added, one or two, and the built-up area being added: still six questions; a third floor from a new house is cleared', () => {
    expect(planNeeds({ ...EMPTY_PLAN, kind: 'extend' })).toEqual(['How many floors are being added', 'Which city', 'The built-up area being added', 'How many bedrooms', 'Which level']);
    expect([areaLabel('extend'), floorsQuestion('extend').legend, floorsQuestion('extend').options.map((o) => o.label)]).toEqual(['Built-up area being added', 'Floors to add', ['One floor', 'Two floors']]);
    expect(inputOf(EXT)).toMatchObject({ kind: 'extend', property: 'house', floors: 1, area: 1000 });
    expect([withKind({ ...EXT, kind: 'build', floors: 3 }, 'extend').floors, withKind({ ...EXT, kind: 'build', floors: 2 }, 'extend').floors]).toEqual([undefined, 2]);
  });
  it('the summary, the title and the sections: no outside works, the structure first and thirteen on; no plot', () => {
    const v = view(EXT);
    expect(v.summary.replace(/\s/g, ' ')).toBe('Add a floor or rooms · One floor added · Pune · 1,000 sq ft · 2 BHK · Basic');
    expect([v.areaName, v.title, v.loan]).toEqual(['Built-up area', 'Estimate of cost of an extension', 'extension']);
    expect(v.sections.map((x) => x.id)[0]).toBe('structure');
    expect(v.sections.some((x) => x.id === 'outside')).toBe(false);
    expect([v.sections.length, v.sections.filter((x) => x.on).length]).toEqual([21, 13]);
    expect(v.plot).toBeUndefined();
  });
  it('the stages, the old terrace first and the overhead tank last, adding up to the total; the document titled for an extension, with its Annex 2', () => {
    const v = view(EXT), st = v.stages!;
    expect(st.map((x) => x.name)).toEqual(['Old terrace taken up', 'The new floor\'s roof slab', 'Walls and plaster', 'Finishing', 'Overhead tank']);
    expect(st.reduce((t, x) => t + x.n, 0)).toBeCloseTo(v.n.total, 2);
    const lines = docText(planDoc(EXT, planPreview(EXT), TODAY)!).split('\n');
    for (const want of ['Estimate of cost of an extension', 'The stages of construction, for disbursement of the extension loan, are in Annex 2.', 'Annex 2. Stages of construction'])
      expect(lines, want).toContain(want);
    expect(lines.join(' ')).not.toMatch(/lender’s own schedule/);
  });
});

describe('the planning estimate to download', () => {
  // At Basic, the living room's floor is 303.03 sq ft (architect.test.ts) of the tile priced at ₹111.65 in Pune
  // (library.test.ts): 303.03 × 111.65 = 33,833.30, shown as 33,833.
  const s: PlanState = { ...FLAT, level: 1, doc: { owner: 'Asha Rao', property: 'Flat 4, Example Towers, Pune', lender: '', preparedBy: '' } };
  const p = planPreview(s), doc = planDoc(s, p, TODAY)!, lines = docText(doc).split('\n');
  it('page 1: the title by the kind, the facts, the abstract by section and the total in figures and words, signed', () => {
    expect(lines.slice(3, 11)).toEqual([
      'Estimate of cost of renovation', 'Planning estimate, 03-10-2026.',
      'Owner: Asha Rao', 'Property: Flat 4, Example Towers, Pune', 'Work: Repair or renovate, flat, 2 BHK', 'Carpet area: 1,000 sq ft (92.9 sq m)', 'City: Pune', 'Level: Basic',
    ]);
    expect(lines).toContain(`Total estimated cost | ${p.view!.total}`);
    expect(lines).toContain(`In words: ${p.view!.words}`);
    expect(lines).toContain(`Cost per sq ft: ₹${p.view!.perSqft} of carpet area`);
    expect(planDocStatus(s, p)).toBe('All questions answered');
    expect(planFileName(s, p, 'pdf')).toBe('Planning estimate - Asha Rao.pdf');
  });
  // REP4: each item once, its quantity in every room added up, under the column of its unit; the rooms are the bill's.
  const tiles = p.view!.sections.flatMap((x) => x.lines).filter((l) => l.item.startsWith('Double-charge vitrified tiles') && l.key.endsWith(':floor:floor-skirting'));
  const tileSum = tiles.reduce((t, l) => t + Math.round(l.n.qty * 100), 0) / 100;
  it('Annex 1: each item once under its section, its quantity in its unit\'s column, rate and amount (UX-26.4, REP4); the floor tiles as worked by hand', () => {
    expect(lines).toContain('Item | Quantity (nos) | Quantity (sq ft) | Quantity (set) | Quantity (other) | Rate | Amount');
    // The living room's 303.03 sq ft (architect.test.ts) and the other rooms' added, by hand from the page's lines:
    // 934.45 sq ft × ₹111.65 = 93,445 + 10,886.34 = 1,04,331.34, shown as 1,04,331.
    expect([tiles[0].room, tiles[0].n.qty, tileSum]).toEqual(['Living and dining', 303.03, 934.45]);
    expect(lines.filter((l) => l.includes('Double-charge vitrified tiles'))).toEqual([expect.stringMatching(/^\d+\.\d+ Double-charge vitrified tiles, 600 × 600 mm |  \| 934 \|  \|  \| 111\.65 \| 1,04,331$/)]); // 934.45 sq ft printed whole, half up
    // The specification, the brands and the rooms are the bill of quantities'; the level is page 1's, said again only where a line differs.
    for (const x of ['Kajaria', 'or equivalent', '| Basic |', 'Whole flat', 'Living and dining:']) expect(docText(doc)).not.toContain(x);
    const items = p.view!.abstract.flatMap((x) => x.lines);
    expect(lines.filter((l) => /^\d+\.\d+ /.test(l)).length).toBe(items.length);
    expect(items.length).toBeLessThan(p.view!.sections.reduce((t, x) => t + x.lines.length, 0));
  });
  // The owner's Annex 2 of 03-10-2026 listed the assumptions; D-DOC-36 (Rahul, 14-12-2026) keeps them on the page.
  it('no annex of what the estimate assumes, no reasons and no sources (D-DOC-36)', () => {
    expect(lines.some((l) => /What the estimate assumes|^Ceiling height:|^Rooms:/.test(l))).toBe(false);
    expect(doc.parts.map((x) => x.name)).not.toContain('Assumptions');
    const text = docText(doc);
    for (const x of ['Annex 3', 'Class 2', 'http', '[1]', 'sources', 'the middle of each room']) expect(text).not.toContain(x);
  });
  it('leaves out the flags, the five levels and the change from the package (A15)', () => {
    const text = docText(doc);
    for (const x of ['not yet checked against them', 'Bespoke', 'more than', 'Each level as a package']) expect(text).not.toContain(x);
  });
  it('holds no figure the page did not show or the user did not type, and only letters the PDF prints', () => {
    const sources = [JSON.stringify(p), JSON.stringify(s), '03-10-2026', SITE_NAME].join('\n'), figures = docText(doc).match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
    expect(figures.length).toBeGreaterThan(200);
    // A rate column prints every rate to the paisa once one rate has paise (the paper-voice guard): 1,261 on the page is 1,261.00 there.
    expect(figures.filter((f) => !sources.includes(f) && !sources.includes(f.replace(/\.00$/, '')))).toEqual([]);
    expect(docText(doc).split('\n').filter((l) => !printable(l))).toEqual([]);
  });
  it('the PDF, the Excel copy and the Word copy read back the same', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE));
    expect(pages[0]).toContain(`Total estimated cost ${p.view!.total}`);
    expect(pages.some((x) => x.includes('Annex 1. Detailed estimate'))).toBe(true);
    expect(pages.some((x) => x.includes('What the estimate assumes'))).toBe(false);
    const bytes = xlsxOf(doc, MADE), book = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]); // the engine's figures as numbers, never a formula (D-DOC-21)
    expect(book.map((x) => x.sheet)).toEqual(['Estimate', 'Detailed estimate']);
    expect(book[0].data.find((r) => r[0] === 'Total estimated cost')?.filter((c) => c !== null)).toEqual(['Total estimated cost', p.view!.n.total]);
    const row = book[1].data.find((r) => typeof r[0] === 'string' && r[0].includes('Double-charge vitrified tiles'))?.filter((c) => c !== null);
    expect(row?.slice(1, 3)).toEqual([tileSum, 111.65]);
    expect(row?.[3]).toBeCloseTo(104331.34, 2);
    const { lines: word, messages } = await docxLines(docxOf(doc, MADE));
    expect(messages).toEqual([]);
    expect(word).toContain(`Total estimated cost | ${p.view!.total}`);
  });
  it('no brand named, no brand notice; a brand chosen is named on its line, with the notice word for word in Annex 1 and in each copy (D-BIZ-03, D-BIZ-05)', async () => {
    expect(docText(doc)).not.toContain(voiceOf(BRAND_NOTICE));
    const line = p.view!.sections.flatMap((x) => x.lines).find((l) => l.item.startsWith('Double-charge vitrified tiles') && l.room === 'Living and dining')!;
    const t: PlanState = { ...s, brands: { [line.key]: 'Kajaria' } }, d = planDoc(t, planPreview(t), TODAY)!;
    // The branded room's tiles are an item of their own, the brand on it: 303.03 sq ft.
    expect(docText(d).split('\n').find((l) => l.includes('Double-charge vitrified tiles') && l.includes('Kajaria'))).toMatch(/, Kajaria \|[ |]* 303 \|/); // 303.03 sq ft, printed whole
    expect(d.parts[1].blocks).toContainEqual({ kind: 'text', text: voiceOf(BRAND_NOTICE) });
    expect(d.parts.filter((x) => x.blocks.some((b) => b.kind === 'text' && b.text === voiceOf(BRAND_NOTICE))).map((x) => x.name)).toEqual(['Detailed estimate']);
    expect((await pdfPages(pdfOf(d, MADE))).join('\n').replace(/\s+/g, ' ')).toContain(voiceOf(BRAND_NOTICE));
    expect((await workbook(xlsxOf(d, MADE))).some((x) => x.data.some((r) => r.includes(voiceOf(BRAND_NOTICE))))).toBe(true);
    expect((await docxLines(docxOf(d, MADE))).lines).toContain(voiceOf(BRAND_NOTICE));
  });
  it('provisional while the owner\'s name is missing, and said on every page', async () => {
    const t = { ...s, doc: { ...s.doc, owner: '' } }, d = planDoc(t, planPreview(t), TODAY)!;
    expect(planDocStatus(t, planPreview(t))).toBe('1 detail for the cover page');
    for (const page of await pdfPages(pdfOf(d, MADE))) expect(page.split('\n')[0]).toMatch(/^Planning estimate( · [^\n]+)? Provisional$/); // the chapter after the title (PDF-REDESIGN §2)
  });
});

describe('the bill of quantities to download (E4a, D-UX-36)', () => {
  // The same flat at Basic: the living room's floor is 303.03 sq ft of double-charge vitrified tiles (architect.test.ts);
  // the bill's line for that tile is every room's quantity of it, added again here from the detailed estimate's lines.
  const s: PlanState = { ...FLAT, level: 1, doc: { owner: 'Asha Rao', property: 'Flat 4, Example Towers, Pune', lender: '', preparedBy: '' } };
  const p = planPreview(s), v = p.view!, doc = billDoc(s, p, TODAY)!, text = docText(doc), lines = text.split('\n');
  const tiles = v.sections.flatMap((x) => x.lines).filter((l) => l.item.startsWith('Double-charge vitrified tiles') && l.key.endsWith(':floor:floor-skirting'));
  const floor = lines.find((l) => /^\d+\.\d+ \| Double-charge vitrified tiles/.test(l))!;
  it('a line at the top asks for supply and fixing with wastage and whether GST is included; a table a unit, the unit in its head (REP4)', () => {
    expect(text).toContain('The contractor is requested to quote a rate for supplying and fixing each item, inclusive of wastage');
    expect(text).toContain('to state whether the rates include GST');
    expect(lines).toContain('No. | Item and specification | Location | Quantity (sq ft) | Rate | Amount | Make offered');
    expect(lines).toContain('No. | Item and specification | Quantity | Unit | Rate | Amount | Make offered');
    expect(billFileName(s, 'xlsx')).toBe('Bill of quantities - Asha Rao.xlsx');
  });
  it('one line for the floor tiles of the rooms that have them, said in a few words, its quantity their sum, with brands "such as"; rate and amount blank', () => {
    expect(tiles.length).toBeGreaterThan(1);
    expect(tiles[0].n.qty).toBe(303.03);
    const sum = tiles.reduce((t, l) => t + Math.round(l.n.qty * 100), 0) / 100;
    // Every room has them but the two bathrooms and the balcony: said so, not each room by name (REP4).
    expect(tiles.map((l) => l.room).filter((r) => /bath|balcony/i.test(r))).toEqual([]);
    expect(floor).toContain(`| Every room but the bathrooms and balcony | ${inr(Math.round(sum))} |  |  | `);
    expect(floor).toContain('Such as Kajaria, Somany, Johnson, Nitco or Orientbell');
    expect(lines.filter((l) => l.includes('| Double-charge vitrified tiles'))).toHaveLength(1);
  });
  it('none of our levels, rates or totals; section totals blank; only figures the page shows', () => {
    for (const x of ['| Basic |', 'Level', '111.65', '33,833', v.total]) expect(text).not.toContain(x);
    const tables = lines.filter((l) => /^ \| Total of table [A-Z] \|[ |]*$/.test(l));
    expect(tables.length).toBeGreaterThan(1);
    for (const x of [...tables.map((l) => l.split(' | ')[1]), 'Total of all tables', 'GST, if not included in the rates', 'Total quoted, including GST']) expect(lines).toContain(`${x} | `);
    const sources = [JSON.stringify(p), JSON.stringify(s), '03-10-2026', SITE_NAME].join('\n'), figures = text.match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
    expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
    expect(lines.filter((l) => !printable(l))).toEqual([]);
  });
  it('the PDF, the Excel copy and the Word copy read back the same', async () => {
    const pages = (await pdfPages(pdfOf(doc, MADE))).join('\n');
    expect(pages).toContain('Bill of quantities');
    expect(pages).toContain('Make offered');
    const bytes = xlsxOf(doc, MADE), book = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]); // the engine's figures as numbers, never a formula (D-DOC-21)
    expect(book.map((x) => x.sheet)).toEqual(['Bill of quantities']);
    const row = book[0].data.find((r) => typeof r[1] === 'string' && r[1].startsWith('Double-charge vitrified tiles'));
    expect(row?.[2]).toBe('Every room but the bathrooms and balcony');
    expect(row?.[3]).toBe(tiles.reduce((t, l) => t + Math.round(l.n.qty * 100), 0) / 100);
    const { lines: word, messages } = await docxLines(docxOf(doc, MADE));
    expect(messages).toEqual([]);
    expect(word.some((l) => l.includes('Double-charge vitrified tiles') && l.includes('Every room but the bathrooms'))).toBe(true);
  });
  it('the brand notice\'s first two sentences, as the bill names brands but none of our prices, in each copy (D-BIZ-05)', async () => {
    expect(text).toContain(voiceOf(BRAND_NOTICE_SHORT));
    expect(text).not.toContain(voiceOf(BRAND_NOTICE));
    expect((await pdfPages(pdfOf(doc, MADE))).join('\n').replace(/\s+/g, ' ')).toContain(voiceOf(BRAND_NOTICE_SHORT));
    expect((await workbook(xlsxOf(doc, MADE))).some((x) => x.data.some((r) => r.includes(voiceOf(BRAND_NOTICE_SHORT))))).toBe(true);
    expect((await docxLines(docxOf(doc, MADE))).lines).toContain(voiceOf(BRAND_NOTICE_SHORT));
  });
});

describe('E3 on the page: the rooms, What changed, Compare and the movable sections', () => {
  const e = architect(inputOf(FLAT)) as ArchitectEstimate;
  const total = (s: PlanState) => (architect(inputOf(s)) as ArchitectEstimate).total;
  const more = (s: PlanState) => { const by = Math.round((total(s) - e.total) * 100) / 100; return `₹${inr(Math.abs(by))} ${by > 0 ? 'more' : 'less'}`; };
  it('the rooms with their planned sizes in feet; a size typed in feet reaches the engine in metres, the longer side its length, and What changed says what it did', () => {
    const v = view(FLAT);
    expect(v.rooms.map((r) => r.id)).toEqual(['living', 'bedroom-1', 'bedroom-2', 'kitchen', 'bath-1', 'bath-2', 'passage', 'balcony']);
    expect(v.rooms[0]).toMatchObject({ name: 'Living and dining', size: '19.19 × 14.76 ft', area: '283 sq ft', typed: false, level: null, l: '', b: '', planned: { l: '19.19', b: '14.76' } });
    const half = withRoomSide(FLAT, 'living', 'l', '16', 'Living and dining'), sized = withRoomSide(half, 'living', 'b', '20', 'Living and dining');
    expect([inputOf(half).rooms, view(half).rooms[0].bad, view(half).change]).toEqual([undefined, 'One side is missing. Type both sides.', undefined]);
    expect(inputOf(sized).rooms).toEqual({ living: { l: 16 * 0.3048, b: 20 * 0.3048 } });
    const sv = view(sized);
    expect(sv.rooms[0]).toMatchObject({ size: '20 × 16 ft', area: '320 sq ft', typed: true, l: '16', b: '20' });
    expect(sv.roomsNote).toBe('With your sizes the rooms and the passage come to 987 sq ft, against the 950 sq ft the carpet area leaves for them after the inside walls: check the sizes, or the carpet area.');
    expect(sv.change).toEqual({ text: `Living and dining to 16 × 20 ft: ${more(sized)}`, n: Math.round((total(sized) - e.total) * 100) / 100, items: '' });
    expect(view(withRoomReset(sized, 'living', 'Living and dining')).rooms[0].typed).toBe(false);
  });
  it('a side out of range is not passed on and the field says why; a new unit turns the sides typed into it', () => {
    const tiny = withRoomSide(withRoomSide(FLAT, 'living', 'l', '0.5', 'L'), 'living', 'b', '12', 'L');
    expect([inputOf(tiny).rooms, view(tiny).rooms[0].bad]).toEqual([undefined, 'Out of range. Type each side from 1 to 98 ft.']);
    const sized = withRoomSide(withRoomSide(FLAT, 'living', 'l', '16', 'L'), 'living', 'b', '20', 'L');
    expect(withUnit(sized, 'sqm').rooms.living).toEqual({ l: '4.88', b: '6.1' });
    expect(view({ ...withUnit(sized, 'sqm'), area: '92.9' }).rooms[0].size).toBe('6.1 × 4.88 m');
  });
  it('a room\'s own level: the first bathroom at Luxury; its sections read Mixed; What changed names the items it brought in; a new package sets it aside', () => {
    const s = withRoomLevel(FLAT, 'bath-1', 4, 'Bathroom 1 (attached)'), v = view(s);
    expect(v.rooms.find((r) => r.id === 'bath-1')?.level).toBe(4);
    expect(v.sections.find((x) => x.id === 'bathrooms')?.mixedText).toBe('Mixed (1 room at its own level)');
    expect(view(withSlider(FLAT, 'electrical', 4, [])).sections.find((x) => x.id === 'electrical')?.mixed).toBe(0);
    expect(v.change?.text).toBe(`Bathroom 1 (attached) at Luxury: ${more(s)}`);
    expect(v.change?.items).toMatch(/^Matt porcelain slabs, 800 × 1600 mm · Porcelain slabs on the walls, 800 × 1600 mm · Imported sanitaryware · and \d+ more$/);
    expect(view(withLevel(s, 3)).rooms.find((r) => r.id === 'bath-1')?.level).toBeNull();
  });
  it('Compare: the sections that are on, the five levels across, the estimate\'s own level marked; Yours where the estimate differs from the package', () => {
    const v = view(FLAT), runs = levelRuns(inputOf(FLAT)) as LevelRuns;
    expect(v.compare.rows.find((r) => r.id === 'flooring')?.cells.map((c) => [c.n, c.mine])).toEqual(runs.sections.flooring.map((n, i) => [n, i === 1]));
    expect(v.compare.rows.some((r) => r.id === 'furniture')).toBe(false);
    expect([v.compare.totals.map((c) => c.n), v.compare.yours]).toEqual([runs.totals, undefined]);
    const up = withSlider(FLAT, 'flooring', 4, []), uv = view(up), floor = uv.compare.rows.find((r) => r.id === 'flooring');
    expect([floor?.cells.findIndex((c) => c.mine), floor?.yours, uv.compare.yours]).toEqual([3, undefined, `Yours: ₹${uv.total}`]);
    expect(uv.change?.text).toBe(`Flooring to Luxury: ${more(up)}`);
  });
  it('Furniture switched on for a renovation: What changed names the pieces; the line goes when the answers change', () => {
    const s = withSection(FLAT, 'furniture', true), v = view(s);
    expect(v.change).toEqual({ text: 'Furniture switched on: ₹1,88,974 more', n: 188974, items: '3-seater sofa, mid-range · 6-seater dining set · Queen bed with hydraulic storage · and 1 more' });
    expect(view({ ...s, city: 'mumbai' }).change).toBeUndefined();
  });
  it('interiors: the movable items apart on the page and in the abstract (D-UX-19)', () => {
    const i = withKind(FLAT, 'interiors'), p = planPreview(i), lines = docText(planDoc(i, p, TODAY)!).split('\n');
    expect(p.view?.split?.find((x) => x.label === 'Movable items')?.n).toBe(228409.06);
    expect(lines).toContain('Movable items | 2,28,409');
    expect(lines).toContain('9. Furniture | 1,88,974');
    expect(lines).toContain('10. Soft furnishings | 39,435');
  });
});

describe('R1 on the page: four size buttons on each room, the bar of shares and the knock-on', () => {
  const e = architect(inputOf(FLAT)) as ArchitectEstimate;
  const total = (s: PlanState) => (architect(inputOf(s)) as ArchitectEstimate).total;
  const more = (s: PlanState, from: PlanState) => { const by = Math.round((total(s) - total(from)) * 100) / 100; return `₹${inr(Math.abs(by))} ${by > 0 ? 'more' : 'less'}`; };
  it('every room Medium at first, the passage and the balcony without words; the bar shares the carpet area: 28, 21, 17, 10, 5, 5, the passage 10 and the walls 5', () => {
    const v = view(FLAT);
    expect(v.rooms.map((r) => [r.id, r.word])).toEqual([['living', 'medium'], ['bedroom-1', 'medium'], ['bedroom-2', 'medium'], ['kitchen', 'medium'], ['bath-1', 'medium'], ['bath-2', 'medium'], ['passage', null], ['balcony', null]]);
    expect(v.shares.map((x) => [x.name, x.share])).toEqual([
      ['Living and dining', '28%'], ['Main bedroom', '21%'], ['Bedroom 2', '17%'], ['Kitchen', '10%'], ['Bathroom 1 (attached)', '5%'], ['Bathroom 2', '5%'], ['Passage and foyer', '10%'], ['Inside walls', '5%'],
    ]);
    expect(v.shares.reduce((t, x) => t + x.width, 0)).toBeCloseTo(100, 9);
    e.shares.forEach((x, i) => expect(v.shares[i].width).toBeCloseTo(x.share * 100, 9));
  });
  it('a word reaches the engine and What changed names the knock-on: the living room Spacious, 200 to 220 of 600, the others 600 / 620 of their size, 3.2% smaller', () => {
    const s = withRoomWord(FLAT, 'living', 'spacious', 'Living and dining'), v = view(s);
    expect(inputOf(s).roomWords).toEqual({ living: 'spacious' });
    expect(v.rooms[0]).toMatchObject({ word: 'spacious', area: '302 sq ft', typed: false });
    expect(v.shares[0].share).toBe('30%');
    expect(v.change?.text).toBe(`Living and dining to Spacious: the other rooms 3.2% smaller, ${more(s, FLAT)}`);
    // Medium again is the plan's own: left out, and the others grow back by 620 / 600, 3.3% larger.
    const back = withRoomWord(s, 'living', 'medium', 'Living and dining');
    expect([inputOf(back).roomWords, view(back).change?.text]).toEqual([undefined, `Living and dining to Medium: the other rooms 3.3% larger, ${more(back, s)}`]);
    // A new package keeps the words: they are sizes, not levels.
    expect(inputOf(withLevel(s, 4)).roomWords).toEqual({ living: 'spacious' });
  });
  it('a word on a room of one\'s own size puts the size aside, and says so; a size typed leaves no word checked', () => {
    const sized = withRoomSide(withRoomSide(FLAT, 'living', 'l', '16', 'Living and dining'), 'living', 'b', '20', 'Living and dining');
    expect(view(sized).rooms[0]).toMatchObject({ typed: true, word: 'medium' });
    const s = withRoomWord(sized, 'living', 'above', 'Living and dining');
    expect([s.rooms.living, inputOf(s).rooms, view(s).rooms[0].typed]).toEqual([undefined, undefined, false]);
    expect(view(s).change?.text).toMatch(/^Living and dining to Above medium, in place of your size: the other rooms 1\.6% smaller, ₹[\d,]+ (more|less)$/);
    // Sizes typed past the carpet area keep the bar to its width; the note says why. The living room typed is 320 of 1,000
    // sq ft, 32%; the others keep 205.42 + 170 + 99.17 + 46.04 × 2 and the passage 100, so with it 986.67 sq ft, and the
    // walls' 50 make 1,036.67, 103.67%: the living room takes 32 / 1.036667 = 30.87% of the bar.
    const v = view(sized);
    expect(v.shares.reduce((t, x) => t + x.width, 0)).toBeCloseTo(100, 9);
    expect([v.shares[0].share, v.shares[0].width.toFixed(2)]).toEqual(['32%', '30.87']);
  });
  it('a room below the Code\'s minimum is named under its buttons and in what to check, never changed', () => {
    const tight = { ...FLAT, area: '600', roomWords: { living: 'spacious', 'bedroom-1': 'spacious', 'bedroom-2': 'compact', kitchen: 'spacious', 'bath-1': 'spacious', 'bath-2': 'spacious' } } as PlanState;
    const v = view(tight), bed = v.rooms.find((r) => r.id === 'bedroom-2');
    expect(bed?.below).toBe('Below the Code\'s 9.5 sq m (102 sq ft) for this room.');
    expect(v.flags.some((f) => f.startsWith('Bedroom 2 works out at') && f.endsWith('with the sizes picked, below the Code\'s 9.5 sq m: make it larger, or another room smaller.'))).toBe(true);
  });
});

const ADDED = [{ kind: 'pooja', name: 'Pooja room' }, { kind: 'study', name: 'Study' }, { kind: 'utility', name: 'Utility' }, { kind: 'store', name: 'Store room' }];
describe('R2 on the page: rooms by buttons', () => {
  const total = (s: PlanState) => (architect(inputOf(s)) as ArchitectEstimate).total;
  const by = (s: PlanState, from: PlanState) => { const x = Math.round((total(s) - total(from)) * 100) / 100; return `₹${inr(Math.abs(x))} ${x > 0 ? 'more' : 'less'}`; };
  it('the owner\'s example: a 1BHK whose bathroom is attached to the bedroom, and no balcony; ticking it off brings the plan back', () => {
    const one: PlanState = { ...FLAT, bhk: '1', area: '600' };
    const s = withAttached(one, 'bedroom-1', true, 'Bedroom');
    expect([s.baths, inputOf(s).baths, view(s).change?.text]).toEqual([['bedroom-1'], ['bedroom-1'], `The bathroom attached to Bedroom: ${by(s, one)}`]);
    const v = view(s);
    expect(v.rooms.find((r) => r.id === 'bedroom-1')).toMatchObject({ bedroom: true, attached: true, out: true });
    expect(v.rooms.find((r) => r.id === 'bath-1')).toMatchObject({ name: 'Bathroom (attached)', out: false });
    const none = withBalcony(s, false);
    expect([inputOf(none).balcony, view(none).rooms.some((r) => r.id === 'balcony'), view(none).add]).toEqual([false, false, { bedroom: true, bath: true, balcony: true, extras: ADDED }]);
    expect(view(none).change?.text).toBe(`The balcony taken out: ${by(none, s)}`);
    const back = withAttached(withBalcony(none, true), 'bedroom-1', false, 'Bedroom');
    expect([back.baths, back.balcony, view(back).change?.text]).toEqual([undefined, undefined, `Bedroom's bathroom made common: ${by(back, withBalcony(none, true))}`]);
  });
  it('+ Bathroom and its ×: a common bathroom more, the others sharing what is left; taken out again, the plan\'s own is back', () => {
    const s = withBathAdded(FLAT);
    expect([s.baths, view(s).rooms.filter((r) => r.id.startsWith('bath-')).map((r) => r.name)]).toEqual([['bedroom-1', null, null], ['Bathroom 1 (attached)', 'Bathroom 2', 'Bathroom 3']]);
    // 200 + 145 + 120 + 70 + 32.5 + 32.5 = 600, and a bathroom more at 32.5 makes 632.5: the others 600 / 632.5 of their
    // size, 5.1% smaller; taken out again, 632.5 / 600, 5.4% larger.
    expect(view(s).change?.text).toMatch(/^A bathroom added: the other rooms 5\.1% smaller, ₹[\d,]+ (more|less)$/);
    const out = withBathTakenOut(s, 'bath-3', 'Bathroom 3');
    expect([out.baths, view(out).change?.text]).toEqual([undefined, `Bathroom 3 taken out: the other rooms 5.4% larger, ${by(out, s)}`]);
  });
  it('× on a bathroom moves the later ones up, with their own words, sizes, levels and items; one bathroom is always kept', () => {
    const three: PlanState = { ...FLAT, bhk: '3', area: '1,200', roomWords: { 'bath-3': 'spacious' }, roomLevels: { 'bath-2': 4, 'bath-3': 5 }, items: { 'bath-3:wc:count': 'x' }, brands: { 'bath-2:wc:count': 'Jaquar' } };
    const s = withBathTakenOut(three, 'bath-2', 'Bathroom 2');
    expect([s.baths, s.roomWords, s.roomLevels, s.items, s.brands]).toEqual([['bedroom-1', null], { 'bath-2': 'spacious' }, { 'bath-2': 5 }, { 'bath-2:wc:count': 'x' }, {}]);
    const one: PlanState = { ...FLAT, bhk: '1' };
    expect(withBathTakenOut(one, 'bath-1', 'Bathroom')).toBe(one);
    expect(view(one).rooms.find((r) => r.id === 'bath-1')?.out).toBe(false);
  });
  it('+ Bedroom and its ×: the bedrooms answer follows; the later bedrooms move up with what is theirs, and a bathroom attached to the one taken out becomes common', () => {
    const up = withBedroomAdded(FLAT);
    expect([up.bhk, view(up).change?.text, view(up).summary]).toEqual(['3', `A bedroom added, now 3 BHK: ${by(up, FLAT)}`, view({ ...FLAT, bhk: '3' }).summary]);
    const three: PlanState = { ...up, roomWords: { 'bedroom-3': 'compact' }, baths: ['bedroom-1', 'bedroom-2', 'bedroom-3'], rooms: { 'bedroom-2': { l: '12', b: '10' } } };
    const s = withBedroomTakenOut(three, 'bedroom-2', 'Bedroom 2');
    expect([s.bhk, s.roomWords, s.baths, s.rooms]).toEqual(['2', { 'bedroom-2': 'compact' }, ['bedroom-1', null, 'bedroom-2'], {}]);
    expect(view(s).change?.text).toBe(`Bedroom 2 taken out, now 2 BHK: ${by(s, three)}`);
    expect(withBedroomAdded({ ...FLAT, bhk: '5' }).bhk).toBe('5');
    const rk = withBedroomTakenOut({ ...FLAT, bhk: '1' }, 'bedroom-1', 'Bedroom');
    expect([rk.bhk, view(rk).rooms.find((r) => r.id === 'bedroom-1')?.out]).toEqual(['1RK', false]);
  });
  it('a new count of bedrooms from the question keeps the bathrooms of one\'s own, made common where their bedroom is gone, and brings the plan\'s own when they were the plan\'s', () => {
    expect(withBhk({ ...FLAT, bhk: '3', baths: ['bedroom-3', null] }, '2').baths).toEqual([null, null]);
    expect(withBhk({ ...FLAT, baths: ['bedroom-1', null] }, '3').baths).toBeUndefined();
  });
});

describe('R2b on the page: + Pooja room, + Study, + Utility and + Store room, each with its ×', () => {
  const total = (s: PlanState) => (architect(inputOf(s)) as ArchitectEstimate).total;
  const by = (s: PlanState, from: PlanState) => { const x = Math.round((total(s) - total(from)) * 100) / 100; return `₹${inr(Math.abs(x))} ${x > 0 ? 'more' : 'less'}`; };
  it('the four buttons beside R2a\'s, in order; one added leaves the others, and its room can be taken out', () => {
    expect(view(FLAT).add.extras).toEqual(ADDED);
    // A 2BHK of 1,000 sq ft at Medium: 200 + 145 + 120 + 70 + 32.5 + 32.5 = 600, and a pooja room at 40 makes 640: the
    // others 600 / 640 of their size, 6.25% smaller, shown 6.2% as the shares are worked in sq m a hair below the half.
    const s = withExtra(FLAT, 'pooja', true);
    expect([s.extras, inputOf(s).extras, view(s).add.extras.map((x) => x.kind)]).toEqual([['pooja'], ['pooja'], ['study', 'utility', 'store']]);
    expect(view(s).change?.text).toBe(`Pooja room added: the other rooms 6.2% smaller, ${by(s, FLAT)}`);
    expect(view(s).rooms.find((r) => r.id === 'pooja')).toMatchObject({ name: 'Pooja room', out: true, bedroom: false });
    expect(view(s).shares.find((x) => x.id === 'pooja')?.kind).toBe('pooja');
  });
  it('added in any order, kept in the buttons\' order; the same room twice changes nothing', () => {
    const s = withExtra(withExtra(FLAT, 'store', true), 'study', true);
    expect([s.extras, withExtra(s, 'study', true)]).toEqual([['study', 'store'], s]);
  });
  it('× on an added room takes out what was kept by its id, and the last one out leaves no list', () => {
    // The pooja room Spacious at 50 and the utility at Medium 42: 600 + 50 + 42 = 692, and 642 without the pooja room, the
    // others 692 / 642 of their size, 7.8% larger.
    const s: PlanState = { ...withExtra(withExtra(FLAT, 'pooja', true), 'utility', true), roomWords: { pooja: 'spacious' }, roomLevels: { pooja: 4 }, items: { 'pooja:cladding:cladding': 'x', 'utility:utility-tap:one': 'y' } };
    const out = withExtra(s, 'pooja', false);
    expect([out.extras, out.roomWords, out.roomLevels, out.items, view(out).change?.text]).toEqual([['utility'], {}, {}, { 'utility:utility-tap:one': 'y' }, `Pooja room taken out: the other rooms 7.8% larger, ${by(out, s)}`]);
    expect('extras' in withExtra(out, 'utility', false)).toBe(false);
  });
});

describe('V1 on the page: short by default', () => {
  const interiors = view(withKind(FLAT, 'interiors'));
  it('the flags that can change the decision go with the answer and the rest one tap away, each largest first', () => {
    expect(interiors.flags).toEqual(['A 2 BHK is usually 650–850 sq ft of carpet area; yours is 1,000.']); // grouped on screen (UX4); the engine says 1000
    expect(interiors.notes.map((f) => f.slice(0, 26))).toEqual(['The furniture is a sofa an', 'The soft furnishings are c']);
  });
  it('the rates as reported in one line by the total, for the city or another place', () => {
    expect(interiors.ratesLine).toMatch(/^A planning estimate: rates at prevailing prices on \d\d-\d\d-\d{4} for Pune; \d+ of the \d+ rates checked against their source$/);
    expect(view({ ...FLAT, city: 'other' }).ratesLine).toMatch(/for another place, at the six cities’ average; \d+ of the \d+ rates checked against their source$/);
    expect([...interiors.flags, ...interiors.notes].some((f) => f.startsWith('Rates are as reported'))).toBe(false);
  });
  it('each section\'s amount in the package orders the list, steady while its slider moves', () => {
    const e = architect(inputOf(FLAT)) as ArchitectEstimate, runs = levelRuns(inputOf(FLAT)) as LevelRuns, v = view(FLAT);
    for (const x of v.sections.filter((y) => y.on)) expect(x.pkg, x.id).toBe(runs.sections[x.id][e.level - 1]);
    const floor = v.sections.find((x) => x.id === 'flooring')!;
    const moved = view(withSlider(FLAT, 'flooring', 4, floor.lines.map((l) => l.key))).sections.find((x) => x.id === 'flooring')!;
    expect([moved.n > floor.n, moved.pkg]).toEqual([true, floor.pkg]);
  });
});

describe('T1 on the page: a line\'s and a section\'s Why?, never in the answer or the documents (D-UX-34)', () => {
  // V1's two cases: a 2 BHK flat's interiors of 1,000 sq ft at Standard, and a G+1 3 BHK house of 2,000 sq ft at Luxury, in Pune.
  const FLAT_IN: PlanState = { ...EMPTY_PLAN, kind: 'interiors', home: 'flat', city: 'pune', area: '1,000', bhk: '2', level: 2 };
  const HOUSE: PlanState = { ...EMPTY_PLAN, kind: 'build', floors: 2, city: 'pune', area: '2,000', bhk: '3', level: 4, doc: { owner: 'Asha Rao', property: 'Plot 12, Example Layout, Pune', lender: '', preparedBy: '' } };
  const v = view(FLAT_IN), h = view(HOUSE);
  const section = (x: typeof v, id: string) => x.sections.find((y) => y.id === id)!;
  const notesOf = (family: string) => (['what', 'cost', 'check'] as const).map((k) => NOTES.get(family)![k]);
  it('a line whose family has notes: what it is, why it costs what it does, what to check, then their sources, each linked, prevailing prices never listed as one (E2, SRC1)', () => {
    const l = section(v, 'wardrobes').lines.find((x) => x.key === 'bedroom-1:wardrobe:wardrobe')!;
    expect(l.why!.items).toEqual(notesOf('wardrobe').map((n, i) => ({ label: ['What it is', 'Why it costs what it does', 'What to check'][i], text: n.text })));
    expect(l.why!.sources.map((x) => x.id)).toEqual([...new Set(notesOf('wardrobe').flatMap((n) => n.src))].filter((x) => x !== 'own' && SOURCE[x]?.class !== 'P'));
    expect(l.why!.sources.every((x) => x.url.startsWith('https://') && x.what.length > 0)).toBe(true);
    expect(l.why).toMatchObject({ own: true, reported: true });
    // The steel's check cites our own rule (ask the structural engineer), said apart from the sources.
    const steel = section(h, 'structure').lines.find((x) => x.key === 'flat:steel:struct:steel')!;
    expect(steel.why).toMatchObject({ own: true, reported: true });
    expect(steel.why!.sources.map((x) => x.id)).not.toContain('own');
  });
  it('every line of the top five families in both cases has a Why?; a line of a family with no notes yet has none', () => {
    for (const [x, input] of [[v, FLAT_IN], [h, HOUSE]] as const) {
      const family = new Map((architect(inputOf(input)) as ArchitectEstimate).lines.map((l) => [l.key, l.family]));
      for (const l of x.sections.flatMap((y) => y.lines)) expect(!!l.why, l.key).toBe(NOTES.has(family.get(l.key)!));
    }
    const counter = section(v, 'kitchen').lines.find((x) => x.key === 'kitchen:counter:counter-top')!;
    expect([counter.name.length > 0, NOTES.has('counter'), counter.why]).toEqual([true, false, undefined]);
  });
  it('a section with a rule says where to spend and where to save, on or off; one with none has no Why?', () => {
    const rule = (id: string) => SPEND_SAVE.filter((r) => r.section === id).map((r) => r.text);
    expect(section(v, 'walls').why!.items).toEqual([{ label: 'Save here', text: rule('walls')[0] }]);
    expect(section(v, 'electrical').why!.items.map((x) => x.label)).toEqual(['Spend on the wiring']);
    expect(section(v, 'decor').why!.items.map((x) => x.label)).toEqual(['Save on the light fittings']);
    expect(section(v, 'waterproofing')).toMatchObject({ on: false, why: { items: [{ label: 'Spend here', text: rule('waterproofing')[0] }], reported: true } });
    expect(section(h, 'structure').why!.items[0]).toEqual({ label: 'Spend here', text: rule('structure')[0] });
    // Our own rule alone: no source to list, and nothing as reported.
    expect(section(v, 'furniture').why).toMatchObject({ sources: [], own: true, reported: false });
    expect(section(v, 'kitchen').why).toBeUndefined();
  });
  it('the documents stay as they are: no note, label or rule in the PDF, the Excel or the Word', () => {
    const text = docText(planDoc(HOUSE, planPreview(HOUSE), TODAY)!);
    for (const n of [...NOTES.values()].flatMap((x) => [x.what, x.cost, x.check]).concat(SPEND_SAVE)) expect(text).not.toContain(n.text);
    expect(text).not.toMatch(/What it is|Why it costs|What to check|Where to spend/);
  });
});
