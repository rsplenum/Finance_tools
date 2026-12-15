/**
 * SEO7: each tool's h1 opens with the tool in search words over its human question, and each page's description opens
 * with what the page makes, never the question. Read from the page sources, so a heading or description that drops the
 * search words fails here before it reaches a build.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CARDS } from '../site/src/tool-cards';

const PAGE = { report: 'project-report', dscr: 'dscr', cma: 'cma', estimate: 'estimate', projections: 'projections', eligibility: 'eligibility', schedule: 'repayment-schedule' } as const;
const descOf = (page: string) => readFileSync(`site/src/pages/${page}.astro`, 'utf8').match(/description="([^"]*)"/)![1];

describe('SEO7 headings and descriptions', () => {
  it('names each tool in its own search words, short, one line, none shared', () => {
    for (const c of CARDS) expect(c.search.split(' ').length, c.id).toBeLessThanOrEqual(7);
    expect(new Set(CARDS.map((c) => c.search)).size).toBe(CARDS.length);
  });

  it('opens each tool description with what it makes, the search words in its first words, never a question', () => {
    for (const c of CARDS) {
      const d = descOf(PAGE[c.id]);
      const head = d.split(':')[0].toLowerCase();
      expect(head, c.id).not.toContain('?');
      expect(head, c.id).toMatch(new RegExp(c.search.toLowerCase().split(' ').slice(0, 2).join('|')));
    }
  });

  it('opens the home description with what the site makes', () => {
    expect(descOf('index')).toMatch(/^Financial reports a bank asks for/);
  });

  it('draws every tool h1 through ToolTitle', () => {
    for (const f of ['dscr/Worked', 'cma/Front', 'report/Report', 'estimate/Worked', 'projections/Projections', 'eligibility/Eligibility', 'schedule/RepaySchedule']) {
      const src = readFileSync(`site/src/${f}.tsx`, 'utf8');
      expect(src, f).toContain('<ToolTitle tool=');
      expect(src, f).not.toMatch(/<h1 /);
    }
  });
});
