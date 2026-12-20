/**
 * /llms.txt (SEO6, llmstxt.org): the site said plainly for AI assistants, written at each build by site/src/seo.ts from
 * site.ts, the page register (site/src/seo/catalog.ts), the samples and engine/data/price.json, so it changes when they do.
 */
import type { APIRoute } from 'astro';
import { llmsTxt } from '../seo';
import { llmsGroups } from '../seo/catalog';
import { samples } from '../home/samples';

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('llms.txt: set `site` in astro.config.mjs');
  const guides = llmsGroups();
  const files = Object.values(samples()).map((s) => ({ name: s.label, href: s.href }));
  return new Response(llmsTxt({ site: site.href, guides, samples: files }), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
