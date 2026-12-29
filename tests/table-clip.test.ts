/** The limits on a guide's table (UX-102, scripts/table-clip.mjs): each rule fails on its bad case and passes on the good one. */
import { describe, expect, it } from 'vitest';
import { clipFaults, GUIDE, tableClips } from '../scripts/table-clip.mjs';

const wide = { over: 300, scrolls: true, cols: 7, box: 356, pin: 148 };
describe('no table on a guide cuts a figure (UX-102)', () => {
  it('a wide statement with a 148 px label passes', () => expect(clipFaults(wide)).toEqual([]));
  it('a label over 46% of its box fails', () => expect(clipFaults({ ...wide, pin: 167 }).join()).toContain('47% of the box'));
  it('less than 150 px of figures beside the label fails', () => expect(clipFaults({ ...wide, box: 270, pin: 121 }).join()).toContain('149 px of figures'));
  it('four columns that scroll fail, and so does any table past a box that cannot scroll', () => {
    expect(clipFaults({ ...wide, cols: 4, pin: 0 })).toHaveLength(1);
    expect(clipFaults({ ...wide, scrolls: false, over: 3 })).toHaveLength(1);
  });
  it('words that run over the next column fail', () => { expect(clipFaults({ ...wide, spill: 'Commercial banks and the largest NBFCs' }).join()).toContain('runs over the next column'); expect(clipFaults({ ...wide, spill: '' }).join()).not.toContain('next column'); });
  it('a label squeezed until its words break fails, though the table then scrolls well', () => expect(clipFaults({ ...wide, pin: 29, broken: 'depreciation' }).join()).toContain('"depreciation" is broken'));
  it('2 px of rounding passes, and a table that fits may keep a wide label', () => expect(clipFaults({ over: 2, scrolls: false, cols: 3, box: 356, pin: 300 })).toEqual([]));
  it('a table by year of six columns must fit whole, the DSCR with it (UX-105); one of seven may scroll', () => {
    expect(clipFaults({ ...wide, cols: 6, byYear: true }).join()).toContain('6 columns run 300 px past');
    expect(clipFaults({ ...wide, cols: 6, byYear: true, over: 1 })).toEqual([]);
    expect(clipFaults({ ...wide, cols: 7, byYear: true })).toEqual([]);
  });
  it('a column sliced by the edge fails, at any count of columns (UX-105)', () => expect(clipFaults({ ...wide, cut: 'DSCR' }).join()).toContain('"DSCR" is cut by the edge'));
  it('a table that runs past with no line to say so fails (UX-105)', () => {
    expect(clipFaults({ ...wide, cue: false }).join()).toContain('no line says to swipe');
    expect(clipFaults({ ...wide, over: 0, cue: false })).toEqual([]);
  });
  it('with the text widened a table by year may scroll, but never slice a column or hide its cue (UX-105)', async () => {
    const page = (m: object) => ({ evaluate: async () => [{ name: 'Years', ...wide, cols: 6, byYear: true, ...m }] });
    expect(await tableClips(page({}), true)).toEqual([]);
    expect((await tableClips(page({}))).join()).toContain('6 columns run 300 px past');
    expect((await tableClips(page({ cut: 'DSCR' }), true)).join()).toContain('is cut by the edge');
    expect((await tableClips(page({ cue: false }), true)).join()).toContain('no line says to swipe');
  });
  it('the guides are the pages under a tool, never the tool’s own page', () => {
    for (const p of ['/dscr/iscr/', '/project-report/pmegp/list/', '/samples/cma-data/', '/home-loan/', '/break-even/']) expect(GUIDE(p), p).toBe(true);
    for (const p of ['/', '/dscr/', '/cma/', '/about/', '/terms/']) expect(GUIDE(p), p).toBe(false);
  });
});
