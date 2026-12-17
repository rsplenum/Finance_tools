/**
 * /llms.txt (SEO6, llmstxt.org): the site said plainly for AI assistants, written at each build by site/src/seo.ts from
 * site.ts, the guides, the samples and engine/data/price.json, so it changes when they do.
 */
import type { APIRoute } from 'astro';
import { llmsTxt } from '../seo';
import { dscrGuides } from '../guide/dscr-guides';
import { guidesUnder, pathOf } from '../guide/report-guides';
import { samples } from '../home/samples';

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('llms.txt: set `site` in astro.config.mjs');
  const guides = [
    { h: 'DSCR guides, each with a worked example', links: dscrGuides().map((g) => ({ name: g.question, href: `/dscr/${g.slug}/` })) },
    { h: 'Project report guides, each with a worked example', links: [...guidesUnder('report').map((g) => ({ name: g.question, href: pathOf(g) })),
      { name: 'Project report format for a bank loan', href: '/project-report/specimen/' }] },
    { h: 'CMA guides, each with a worked example', links: guidesUnder('cma').map((g) => ({ name: g.question, href: pathOf(g) })) },
    { h: 'Loan guides, each with a worked example', links: guidesUnder('schedule').map((g) => ({ name: g.question, href: pathOf(g) })) },
    { h: 'Eligibility guides, each with a worked example', links: guidesUnder('eligibility').map((g) => ({ name: g.question, href: pathOf(g) })) },
    { h: 'Construction cost guides, each with a worked example', links: guidesUnder('estimate').map((g) => ({ name: g.question, href: pathOf(g) })) },
  ];
  const files = Object.values(samples()).map((s) => ({ name: s.label, href: s.href }));
  return new Response(llmsTxt({ site: site.href, guides, samples: files }), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
