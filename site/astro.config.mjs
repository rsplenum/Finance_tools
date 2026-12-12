// Static site (D-TECH-01): Astro pages, Preact islands, Tailwind. Built to site/dist for Cloudflare Pages.
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';
import sitemap from './sitemap.mjs';
import ads from './ads.mjs';
import csp from './csp.mjs';
import { exactCaseResolve } from '../scripts/exact-case-vite.mjs';

export default defineConfig({
  output: 'static',
  // The site's own domain (LAUNCH, D-BIZ-31): the site map and og:url name it.
  site: 'https://arthaganit.com',
  // ads.txt once Rahul's AdSense publisher ID is set (ADS1, site/src/ads.json); the CSP into _headers (ACCT2).
  integrations: [preact(), sitemap(), ads(), csp()],
  vite: { plugins: [exactCaseResolve(), tailwindcss()] },
});
