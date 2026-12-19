import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RUN_BY } from '../site/src/site';
import { businessGuides } from '../site/src/guide/business-guides';
import { GUIDE_MONTH } from '../site/src/guide/cases';
import { herdRows } from '../site/src/report/dairy-page';

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });

describe('who runs the site, on About (Rahul, 19-12-2026, D-BIZ-79)', () => {
  it('names Neeti Pathak as the operator beside the reviewer, and no firm anywhere on the site', () => {
    expect(RUN_BY).toBe('Neeti Pathak');
    expect(readFileSync('site/src/pages/about.astro', 'utf8')).toContain('{SITE_NAME} is run by {RUN_BY}; {MAKER.name} reviews the engine’s calculations.');
    expect(files('site/src').filter((f) => /Tripadi/i.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
});

describe('the dairy page’s intro and its table by herd size', () => {
  it('quote the same 10-buffalo loan, both read from the engine on the guide month', () => {
    const [y, m] = GUIDE_MONTH.split('-').map(Number);
    const row = herdRows(new Date(Date.UTC(y, m - 1, 1))).find((r) => r.herd === 10);
    expect(row?.loan).toBe('₹12,70,750'); // worked by hand in tests/dairy-herds.test.ts
    const g = businessGuides().find((x) => x.slug === 'dairy-farm');
    expect(g?.lead).toContain(`a ${row!.loan} loan`);
    expect(g?.description).toContain(`a ${row!.loan} loan, an EMI of ${row!.emi}`);
  });
});
