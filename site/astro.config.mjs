// Static site (D-TECH-01): Astro pages, Preact islands, Tailwind. Built to site/dist for Cloudflare Pages.
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';
import sitemap from './sitemap.mjs';

export default defineConfig({
  output: 'static',
  // The site's own domain (LAUNCH, D-BIZ-31): the site map and og:url name it.
  site: 'https://arthaganit.com',
  integrations: [preact(), sitemap()],
  vite: { plugins: [tailwindcss()] },
});
