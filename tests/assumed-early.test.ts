import { describe, expect, it } from 'vitest';
import { architect, assumedSoFar, type ArchitectEstimate, type ArchitectInput } from '../engine/architect';

// MODE4b, mended first: the engine gave no assumption until all six answers were in, so Professional's boxes stood empty.
// Now each row that needs no missing fact shows from the first answer, in the whole estimate's own words.
const whole: ArchitectInput = { kind: 'renovate', property: 'flat', city: 'pune', area: 850, bhk: '2', level: 2 };
const whats = (i: Partial<ArchitectInput>) => assumedSoFar(i).map((a) => a.what);

describe('what the estimate assumes before all six answers', () => {
  it('nothing answered: the ceiling height and the rates, nothing that needs a fact', () => {
    expect(whats({})).toEqual(['Ceiling height', 'Rates']);
  });
  it('the work known: its sections, openings and points join; no rooms, plot or water until the area and bedrooms are in', () => {
    expect(whats({ kind: 'build' })).toEqual(['Ceiling height', 'Sections', 'Rates', 'Doors and windows', 'Electrical points']);
    expect(whats({ kind: 'build', city: 'pune' })).toContain('City');
    for (const x of ['Rooms', 'The plot', 'Water', 'The house']) expect(whats({ kind: 'build', city: 'pune', floors: 2 })).not.toContain(x);
  });
  it('each early row reads as the whole estimate’s own row', () => {
    const e = architect(whole) as ArchitectEstimate, early = assumedSoFar({ kind: 'renovate', property: 'flat', city: 'pune' });
    for (const a of early) expect(e.assumptions.find((b) => b.what === a.what)).toEqual(a);
  });
  it('all six in: the whole estimate’s list, unchanged', () => {
    expect(assumedSoFar(whole)).toEqual((architect(whole) as ArchitectEstimate).assumptions);
  });
  it('a height given is said as given before the rest', () => {
    expect(assumedSoFar({ heightM: 3.2 })[0]).toMatchObject({ brief: '3.20 m', reason: 'As you gave it.' });
  });
});
