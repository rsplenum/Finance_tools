/**
 * The page register as JSON (CAT1, D-TECH-150), written at each build for site/sitemap.mjs and scripts/seo-guard.mjs to read.
 * sitemap.mjs moves it out of the build into site/.catalog-built.json, so it is never deployed.
 */
import type { APIRoute } from 'astro';
import { catalogJson } from '../seo/catalog';

export const GET: APIRoute = () => new Response(JSON.stringify(catalogJson()), { headers: { 'Content-Type': 'application/json' } });
