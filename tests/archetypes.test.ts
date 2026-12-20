// The three page archetypes' contracts (D-BIZ-80): the industry page (engine/industries.ts, tested in industries.test.ts),
// the rule workbench's bench and the format page's showcase. Each check collects every fault, so one run names them all.
import { describe, it, expect } from 'vitest';
import { reportGuides, ruleBenchProblems, type RuleBench } from '../site/src/guide/report-guides';
import { formatProblems, type FormatShowcase } from '../site/src/guide/format-showcase';

const bench = (): RuleBench => ({
  head: 'Cover by loan size', text: 'Tap a row to set the workbench.', on: 'b',
  table: { caption: 'Cover', head: ['Loan', 'Fee'], rows: [
    { cells: ['₹5 lakh', '0.37%'], snap: { key: 'a', set: { loan: 500000 } } },
    { cells: ['₹20 lakh', '0.55%'], snap: { key: 'b', set: { loan: 2000000 } } },
  ] },
});

describe('the rule workbench (Archetype 2)', () => {
  it('every live page with a bench passes its contract', () => {
    const withBench = reportGuides().filter((g) => g.bench);
    expect(withBench.length).toBeGreaterThan(0);
    const bad = withBench.flatMap((g) => ruleBenchProblems(g.bench!).map((p) => `${g.slug}: ${p}`));
    expect(bad).toEqual([]);
  });
  it('names a row with no snap, a short row, a repeated key and an opening key no row has', () => {
    expect(ruleBenchProblems(bench())).toEqual([]);
    const b = bench();
    b.table.rows.push({ cells: ['₹50 lakh'] }, { cells: ['₹1 crore', '0.9%'], snap: { key: 'a', set: {} } });
    b.on = 'z';
    expect(ruleBenchProblems(b)).toEqual([
      'row 3 has 1 cells for 2 columns',
      'row 3 sets nothing in the workbench',
      'two rows on the key a',
      'the page opens on z, which no row has',
    ]);
  });
});

const showcase = (): FormatShowcase => ({
  preview: [{ caption: 'Form II, operating statement', head: ['Line', 'FY 2026-27'], rows: [['Sales', '₹48,00,000'], ['Net profit', '₹3,10,000']] }],
  download: { href: '/files/cma-data-asha-traders.xlsx', format: 'xlsx', label: 'Download the Excel sheet' },
  generator: { href: '/cma/', head: 'Make your own CMA data', cta: 'Make your CMA data', privacy: 'Your figures stay in this browser.', reader: { href: '/cma/?start=read', text: 'Read your audited PDF' } },
});

describe('the format page (Archetype 3)', () => {
  it('a full showcase passes', () => {
    expect(formatProblems(showcase())).toEqual([]);
  });
  it('names every fault at once', () => {
    const s = showcase();
    s.preview.push({ caption: '', head: ['A', 'B'], rows: [['x']] });
    s.download = { href: 'https://example.com/x.xlsx', format: 'pdf', label: '' };
    s.generator = { href: '/cma/', head: '', cta: '', privacy: 'Private.', reader: { href: 'https://example.com', text: 'x' } };
    expect(formatProblems(s)).toEqual([
      'preview 2 (no caption) has no caption',
      'preview 2 (no caption), row 1: 1 cells for 2 columns',
      'the file https://example.com/x.xlsx is not on this site',
      'the file https://example.com/x.xlsx is not a .pdf',
      'a specimen PDF needs its watermark',
      'the download has no label',
      'the box has no heading',
      'the tool has no button',
      'the privacy line must say the figures stay in the browser',
      'the reader https://example.com is not on this site',
    ]);
  });
  it('an empty preview is a fault', () => {
    expect(formatProblems({ ...showcase(), preview: [] })[0]).toMatch(/no preview table/);
  });
});
