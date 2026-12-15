/**
 * FLOW1 (Rahul, 28-11-2026): "Every initial choice the user makes should dictate what down the line choices he should be
 * served with." The estimate's choice map (`site/src/estimate/choices.ts`), walked: the whole home's answers are typed
 * first, then one part is chosen, and nothing the part rules out is offered, counted, assumed, flagged or printed, the
 * paper too. Choosing back brings every answer back. Fictional cases only (rule 15): the repo's own 2BHK of 850 sq ft in
 * Pune at Standard (tests/architect-parts.test.ts), and its new house of 2,000 sq ft (tests/plan-page.test.ts).
 */
import { describe, it, expect } from 'vitest';
import { architect, type ArchitectEstimate, type ArchitectInput } from '../engine/architect';
import { EMPTY_PLAN, inputOf, planPreview, withKind, withPart, type PlanState } from '../site/src/estimate/plan-model';
import { ESTIMATE_CHOICES, fitted, ruledOut } from '../site/src/estimate/choices';
import { budgetView } from '../site/src/estimate/budget-view';
import { planDoc } from '../site/src/estimate/plan-document';
import { docText } from '../site/src/doc/doc';
import { E } from '../site/src/estimate/worked-words';

const TODAY = '2026-10-03';
const DOC = { owner: 'Asha Rao', property: 'Flat 4, Example Towers, Pune', lender: '', preparedBy: '' };
const S: PlanState = { ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'pune', area: '850', bhk: '2', level: 2, doc: DOC };
/** The whole renovation's own answers, typed before a part is chosen: every one of them sizes the kitchen's share. */
const STALE: PlanState = {
  ...S, extras: ['pooja', 'study'], balcony: false, baths: [null, null, null],
  roomWords: { 'bedroom-1': 'spacious', living: 'compact', 'bath-1': 'spacious' },
  rooms: { 'bedroom-2': { l: '12', b: '11' } }, roomLevels: { living: 4 },
};
const view = (s: PlanState) => planPreview(s).view!;
const paper = (s: PlanState) => docText(planDoc(s, planPreview(s), TODAY)!);
const assumed = (s: PlanState, what: string) => view(s).assumed.find((a) => a.what === what);
const run = (x: ArchitectInput) => { const e = architect(x); if (!('total' in e)) throw new Error(JSON.stringify(e)); return e as ArchitectEstimate; };
const OTHERS = /Bedroom|Living|Pooja|Study|Balcony|balcony|Passage|Main door|bedroom/;

describe('the kitchen on its own, chosen after the whole home was answered (FLOW1)', () => {
  const k = withPart(STALE, 'kitchen'), v = view(k);
  it('the whole home\'s answers would have moved the kitchen\'s figure: the guard that this walk is not empty', () => {
    const raw = run({ ...inputOf(S), part: 'kitchen', extras: STALE.extras, balcony: false, baths: STALE.baths, roomWords: STALE.roomWords, roomLevels: STALE.roomLevels });
    expect(raw.total).not.toBe(311526.51);
  });
  it('they are not counted: the kitchen costs what it does with no other answer given', () => {
    // As tests/architect-parts.test.ts works it by hand: 3,02,164.59 + 185.44 + 887.57 + 7,323.42 + 965.49 = 3,11,526.51.
    expect(v.n.total).toBe(311526.51);
    expect(inputOf(k)).toEqual(inputOf(withPart(S, 'kitchen')));
  });
  it('nothing of the whole home is offered: its own room only, no bar of shares, nothing to add', () => {
    expect(v.rooms.map((r) => r.name)).toEqual(['Kitchen']);
    expect(v.shares).toEqual([]);
    expect(v.add).toEqual({ bedroom: false, bath: false, balcony: false, extras: [] });
  });
  it('the assumptions speak of the kitchen only, each with the part\'s own reason', () => {
    const whats = v.assumed.map((a) => a.what);
    expect(whats).not.toContain('Bathrooms');
    expect(whats).toEqual(expect.arrayContaining(['Rooms', 'Doors and windows', 'Electrical points']));
    const rooms = assumed(k, 'Rooms')!, doors = assumed(k, 'Doors and windows')!, points = assumed(k, 'Electrical points')!;
    expect(rooms.shown).toMatch(/^Kitchen \d+ sq ft$/);
    expect(rooms.reason).toMatch(/^The kitchen at the middle of its reported size/);
    expect(doors.shown).not.toMatch(OTHERS);
    // engine/data/architect.json: the kitchen's opening 900 × 2100 mm; its window 1219 × 914 mm, 1219 / 304.8 = 4.0 ft and 914 / 304.8 = 3.0 ft.
    expect(doors.shown).toBe("The kitchen's opening 900 mm wide, 2100 mm high, with no door priced; a 4 × 3 ft window, its sill 1050 mm above the floor");
    // The data's rule for a kitchen: 1 light + 1 exhaust point + 3 sockets + 2 power points = 7.
    expect(points.shown).toBe('7 in the kitchen: 1 light, 1 exhaust point, 3 sockets, 2 power points');
    for (const a of v.assumed) expect(`${a.what}: ${a.shown}`).not.toMatch(OTHERS);
  });
  it('the checks speak of the kitchen only', () => {
    for (const f of [...v.flags, ...v.notes]) expect(JSON.stringify(f)).not.toMatch(/Bedroom|Living|Pooja|Study|With your sizes/);
  });
  it('the paper prints none of it', () => {
    const t = paper(k);
    expect(t).not.toMatch(/Bedroom|Living|Pooja|Study|Passage|How your carpet area is shared|Main door/);
    expect(t).not.toMatch(/^Bathrooms\b/m);
    // The kitchen's own assumptions stay on the page with the rest (D-DOC-36).
    expect(t).not.toContain("The kitchen's opening 900 mm wide");
  });
  it('the budget speaks of the kitchen, never the whole home', () => {
    expect(budgetView(k, '1,000')!.line).toBe(E.partNone.kitchen);
    const up = budgetView(k, '50 lakh')!.ways.find((w) => w.way === 'up');
    if (up) expect(up.why).toBe(E.way.partUpWhy.kitchen);
  });
  it('the map names what the kitchen rules out', () => {
    expect([...ruledOut(k)].sort()).toEqual(['assumed:bathrooms', 'assumed:home', 'balcony', 'baths', 'extras', 'floors', 'plot', 'rooms:others', 'shares']);
  });
});

describe('the bathrooms on their own, chosen after the whole home was answered (FLOW1)', () => {
  const b = withPart(STALE, 'bathrooms'), v = view(b);
  /** The same three bathrooms, the first one spacious, and nothing else of the home given. */
  const OWN = withPart({ ...S, baths: STALE.baths, roomWords: { 'bath-1': 'spacious' } }, 'bathrooms');
  it('the bathrooms\' own answers count, the rest of the home\'s do not', () => {
    const raw = run({ ...inputOf(S), part: 'bathrooms', extras: STALE.extras, balcony: false, baths: STALE.baths, roomWords: STALE.roomWords });
    expect(raw.total).not.toBe(view(OWN).n.total);
    expect(v.n.total).toBe(view(OWN).n.total);
    expect(v.rooms.map((r) => r.name)).toEqual(view(OWN).rooms.map((r) => r.name));
    expect(v.rooms).toHaveLength(3);
  });
  it('no bar of shares; the assumptions and the paper speak of the bathrooms only', () => {
    expect(v.shares).toEqual([]);
    expect(assumed(b, 'Bathrooms')!.shown).toBe('3, as you chose');
    expect(assumed(b, 'Rooms')!.reason).toMatch(/^Each bathroom where its size word puts it/);
    expect(assumed(b, 'Doors and windows')!.shown).toMatch(/^Each bathroom's door 750 mm wide, 2100 mm high; a 2 × 1.5 ft ventilator/);
    // The data's rule for a bathroom: 1 light + 1 exhaust point + 1 power point = 3 in each; 3 bathrooms × 3 = 9.
    expect(assumed(b, 'Electrical points')!.shown).toBe('3 in each bathroom: 1 light, 1 exhaust point, 1 power point; 9 in all');
    for (const a of v.assumed) expect(`${a.what}: ${a.shown}`).not.toMatch(OTHERS);
    for (const f of [...v.flags, ...v.notes]) expect(JSON.stringify(f)).not.toMatch(/Bedroom|Living|Pooja|Study|Kitchen|With your sizes/);
    expect(paper(b)).not.toMatch(/Bedroom|Living|Pooja|Study|Passage|How your carpet area is shared|Main door/);
  });
  it('the budget speaks of the bathrooms', () => {
    expect(budgetView(b, '1,000')!.line).toBe(E.partNone.bathrooms);
  });
});

describe('the painting on its own reaches every room (FLOW1)', () => {
  const p = withPart(STALE, 'paint');
  it('every room\'s answer still counts: painting rules out the wiring only', () => {
    expect(fitted(p)).toBe(p);
    expect([...ruledOut(p)].sort()).toEqual(['assumed:points', 'floors', 'plot']);
    const whats = view(p).assumed.map((a) => a.what);
    expect(whats).not.toContain('Electrical points');
    expect(whats).toEqual(expect.arrayContaining(['Rooms', 'Bathrooms', 'Doors and windows']));
    expect(assumed(p, 'Rooms')!.shown).toMatch(/Pooja room/);
    expect(paper(p)).not.toMatch(/Electrical points/);
    expect(budgetView(p, '1,000')!.line).toBe(E.partNone.paint);
  });
});

describe('fitted: the same case when nothing is ruled out, idempotent, never saved (FLOW1)', () => {
  const HOUSE: PlanState = { ...EMPTY_PLAN, kind: 'build', floors: 2, city: 'pune', area: '2,000', bhk: '3', level: 1, plot: { l: '40', b: '60' }, sewer: true, doc: DOC };
  it('a whole-home build and a whole renovation come back as they are', () => {
    expect(fitted(HOUSE)).toBe(HOUSE);
    expect(fitted(STALE)).toBe(STALE);
    expect(fitted(EMPTY_PLAN)).toBe(EMPTY_PLAN);
  });
  it('fitting twice is fitting once', () => {
    for (const s of [withPart(STALE, 'kitchen'), withPart(STALE, 'bathrooms'), withPart(STALE, 'paint'), { ...HOUSE, home: 'flat' as const }]) {
      const f = fitted(s);
      expect(fitted(f)).toBe(f);
    }
  });
  it('the saved case keeps every answer, so choosing back brings each back', () => {
    const k = withPart(STALE, 'kitchen'), back = withKind(k, 'renovate');
    expect(k).toMatchObject({ extras: STALE.extras, balcony: false, baths: STALE.baths, roomWords: STALE.roomWords, rooms: STALE.rooms, roomLevels: STALE.roomLevels });
    expect(view(back).n.total).toBe(view(STALE).n.total);
    expect(view(back).rooms.map((r) => r.name)).toEqual(view(STALE).rooms.map((r) => r.name));
    expect(view(back).shares.length).toBeGreaterThan(0);
  });
  it('a renovation counts no plot, sewer or floors typed for a new house; a new house no flat', () => {
    const r = withKind({ ...HOUSE, home: 'flat' }, 'renovate'), x = inputOf(r);
    expect(r.plot).toEqual({ l: '40', b: '60' });
    expect(x).not.toHaveProperty('plot');
    expect(x).not.toHaveProperty('sewer');
    expect(x).not.toHaveProperty('floors');
    expect(fitted({ ...HOUSE, home: 'flat' })).not.toHaveProperty('home');
  });
  it('every rule in the map holds for some case', () => {
    const cases = [withPart(S, 'kitchen'), withPart(S, 'bathrooms'), withPart(S, 'paint'), S, HOUSE, { ...HOUSE, kind: 'commercial' as const }];
    for (const c of ESTIMATE_CHOICES) expect(cases.some((s) => c.holds(s))).toBe(true);
  });
  it('a commercial building keeps its own plot, but not a sewer typed for a new house (EST10b)', () => {
    const x = fitted({ ...HOUSE, kind: 'commercial' });
    expect(x.plot).toEqual({ l: '40', b: '60' });
    expect(x.sewer).toBe(false);
  });
});
