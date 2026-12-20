/**
 * TRUST (SEO8, SEO10): the register on /methodology/ is read from engine/data/ at build, never typed, so it must hold
 * every rule file with its date and a readable name; the loan worked two ways agrees with a third computation done here
 * and with the outside worked figure (₹13,215.07 for ₹10,00,000 at 10% over 120 months: the PMT formula, worked by hand);
 * the statement read on /for-cas/ gives back the digits printed on its lines.
 */
import { readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RULE_FILES, totals } from '../site/src/trust/rules';
import { SAMPLE_LOAN, twice } from '../engine/twice';
import { readSample } from '../site/src/trust/read-sample';
import PRICE from '../engine/data/price.json';
import { PLANS } from '../site/src/prices';

const DATA = 'engine/data';
const walk = (d: string): string[] => readdirSync(d).flatMap((f: string): string[] => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : []; });

describe('the register of rule files', () => {
  it('lists every JSON file in engine/data, once, each in a group', () => {
    const files = walk(DATA).map((f) => f.slice(DATA.length + 1)).sort();
    expect(RULE_FILES.map((f) => f.path).sort()).toEqual(files);
    expect(RULE_FILES.filter((f) => f.group === 'other').map((f) => f.path)).toEqual([]);
    expect(totals().files).toBe(files.length);
  });
  it('gives each file a date and a name in plain words', () => {
    expect(RULE_FILES.filter((f) => !f.date).map((f) => f.path)).toEqual([]);
    for (const f of RULE_FILES) {
      expect(f.name, f.path).not.toMatch(/\b(?:D-[A-Z]+-\d+|[A-Z]{2,}\d+[a-z]?)\b|\.json|\.ts\b|\bpapers?\b/);
      expect(f.name.split(' ').length, f.path).toBeLessThanOrEqual(14);
    }
  });
});

describe('one loan worked two ways', () => {
  const t = twice();
  it('agrees with the PMT formula worked here and the hand-worked ₹13,215.07', () => {
    const r = SAMPLE_LOAN.ratePct / 1200, n = SAMPLE_LOAN.instalments, f = (1 + r) ** n;
    const pmt = (SAMPLE_LOAN.amount * r * f) / (f - 1);
    expect(t.instalment[0]).toBeCloseTo(pmt, 6);
    expect(t.instalment[1]).toBeCloseTo(pmt, 6);
    expect(Math.round(pmt * 100) / 100).toBe(13215.07);
  });
  it('parts by less than a paisa on any year, and repays the loan to nil', () => {
    expect(t.gap).toBeLessThan(0.005);
    expect(t.years.at(-1)!.closing[0]).toBeCloseTo(0, 2);
    const principal = t.years.reduce((s, y) => s + y.principal[1], 0);
    expect(principal).toBeCloseTo(SAMPLE_LOAN.amount, 2);
  });
});

describe('the statement read on /for-cas/', () => {
  it('gives back the digits printed on each line, in lakh, and ties every check', async () => {
    const s = await readSample();
    expect(s.unit).toBe('lakh');
    for (const f of s.figures) {
      const sum = f.at.reduce((a, x) => a + (x.raw.startsWith('(') ? -1 : 1) * Number(x.raw.replace(/[(),]/g, '')) * 100_000, 0);
      expect(f.value, f.head).toBeCloseTo(sum, 2);
      for (const x of f.at) expect(x.text).toContain(x.raw);
    }
    expect(s.ties).toBe(true);
  });
});

it('shows the Pro plan at the price in price.json', () => {
  expect(PLANS.find((p) => p.plan === 'pro')!.price).toBe(PRICE.plans.pro.rupees * 100);
});
