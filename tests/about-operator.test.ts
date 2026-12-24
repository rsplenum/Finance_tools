import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OPERATED_BY, OPERATOR, RUN_BY, SITE_NAME } from '../site/src/site';
import { businessGuides } from '../site/src/guide/business-guides';
import { GUIDE_MONTH } from '../site/src/guide/cases';
import { herdRows } from '../site/src/report/dairy-page';

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });

describe('who runs the site, on About (Rahul, 19-12-2026, D-BIZ-79)', () => {
  it('names Neeti Pathak as the operator beside the reviewer, and no firm anywhere on the site', () => {
    expect(RUN_BY).toBe('Neeti Pathak');
    // UX-84.3 (Rahul, 24-12-2026): "Arthaganit is operated by Neeti Pathak."
    expect(OPERATED_BY).toBe('Arthaganit is operated by Neeti Pathak');
    expect(readFileSync('site/src/pages/about.astro', 'utf8')).toContain('>{OPERATED_BY}.</p>');
    expect(files('site/src').filter((f) => /Tripadi/i.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
  // UX-83.5 (Rahul, 24-12-2026): the name on the Razorpay account, word for word on the three pages a payment review reads.
  it('says the operator from the same two names on Terms, Contact and About', () => {
    expect(OPERATOR).toBe('Arthaganit, run by Neeti Pathak');
    // About's sentence and the line on Terms and Contact are built from the one site name and the one person.
    for (const said of [OPERATOR, OPERATED_BY]) { expect(said.startsWith(SITE_NAME)).toBe(true); expect(said.endsWith(RUN_BY)).toBe(true); }
    const pages = ['terms', 'contact', 'about'].map((p) => [p, readFileSync(`site/src/pages/${p}.astro`, 'utf8')] as const);
    expect(pages.filter(([, s]) => !/[{$]\{?OPERAT(OR|ED_BY)\}/.test(s)).map(([p]) => p), 'a page that does not read the one line').toEqual([]);
    // None spells the operator in words of its own.
    expect(pages.filter(([, s]) => /RUN_BY|run by|Neeti/.test(s)).map(([p]) => p), 'a page with an operator line of its own').toEqual([]);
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
