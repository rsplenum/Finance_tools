/**
 * The thin-page check (SEO2a, docs/SEO-PLAN.md "The five tests"). A guide page earns its place in search only when its
 * own case carries it; Google's scaled-content policy and AdSense's review both turn away pages made from one template
 * with the nouns swapped. It reads every built guide page (`data-guide-page`, site/dist, after `npm run build`) and fails:
 *  1. fewer than MIN_FIGS figures of the page's own case (`data-fig`): the case must change the answer;
 *  2. no calculator opened on the case (`data-calc`, every box filled, marked as the example): a working tool on the page.
 *     A format page (Archetype 3, `data-format`, D-BIZ-80) has no calculator by design: its working tool is the file of its
 *     case to download (`data-download`, an .xlsx or .pdf) and the button into the tool on the reader's own figures
 *     (`data-tool-button`), so it needs both in its place;
 *  3. a paragraph of eight words or more said on another guide page: the words come from the case, not the template;
 *  4. no breadcrumb (a `nav` named Breadcrumb and BreadcrumbList data), no canonical, or a guide its hub does not list;
 *  5. no source with a date (`data-source` holding a year);
 *  6. two guides of one hub that read alike once their figures are masked (rupees, percentages, years and other numbers each
 *     put as one placeholder, D-TECH-150): more than MAX_SIMILAR of their six-word runs shared means one template with the
 *     figures swapped, the doorway pattern Google's scaled-content policy names. The pairs nearest the line are printed.
 * `thinViolations` is pure, for tests/thin.test.ts; run on its own (`npm run thin`) it reads site/dist.
 * A failure is fixed by giving the page more of its own case, never by lowering MIN_FIGS.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MIN_FIGS = 5;
/** The most two guides of one hub may share of their six-word runs, figures masked (Jaccard). The guides as built on
 * 20-12-2026 peak at 0.40 (two DSCR guides, which share the statement's calculator); `npm run thin` prints the nearest pairs. A page
 * over the line says the template, not its case; raise the line only with Rahul's word. */
export const MAX_SIMILAR = 0.45;
/** Each kind of guide and the page that lists all of its guides (test 4's hub). */
export const HUBS = [
  { under: '/dscr/', hub: '/dscr/' },
  { under: '/project-report/', hub: '/project-report/' },
  { under: '/repayment-schedule/', hub: '/repayment-schedule/' },
  { under: '/cma/', hub: '/cma/' },
  { under: '/projections/', hub: '/projections/' },
  { under: '/break-even/', hub: '/project-report/' },
  { under: '/eligibility/', hub: '/eligibility/' },
  { under: '/estimate/', hub: '/estimate/' },
  { under: '/samples/', hub: '/samples/' },
];

const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const all = (h, t) => [...h.matchAll(new RegExp(`<${t}\\b[^>]*>([\\s\\S]*?)<\\/${t}>`, 'gi'))].map((m) => m[1]);

/** The words of a page's own content (its `main`, less scripts, styles, navigation and the footer), figures masked. */
export function maskedWords(html) {
  const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? html;
  const words = text(main.replace(/<(script|style|nav|footer|header|svg)\b[\s\S]*?<\/\1>/gi, ' '))
    .toLowerCase()
    .replace(/(₹|rs\.?\s?|inr\s?)\s*[\d,]+(\.\d+)?(\s*(lakh|crore|cr|l|k))?/g, ' #amt ')
    .replace(/[\d,]+(\.\d+)?\s*%/g, ' #pct ')
    .replace(/\b(19|20)\d\d(-\d\d)?\b/g, ' #yr ')
    .replace(/\d+([.,]\d+)*/g, ' #n ')
    .replace(/[^a-z#\s]/g, ' ');
  return words.split(/\s+/).filter(Boolean);
}
/** Jaccard of the two pages' six-word runs. */
export function similarity(a, b, n = 6) {
  const runs = (w) => new Set(w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(' ')));
  const x = runs(a), y = runs(b);
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const r of x) if (y.has(r)) both++;
  return both / (x.size + y.size - both);
}
/** Each pair of guides under one hub, with their masked similarity, highest first. */
export function siblingPairs(pages) {
  const guides = pages.filter((p) => /data-guide-page/.test(p.html)).map((p) => ({ ...p, hub: HUBS.find((h) => p.path.startsWith(h.under))?.hub, words: maskedWords(p.html) }));
  const out = [];
  for (let i = 0; i < guides.length; i++) for (let j = i + 1; j < guides.length; j++) {
    if (!guides[i].hub || guides[i].hub !== guides[j].hub) continue;
    out.push({ a: guides[i].path, b: guides[j].path, score: similarity(guides[i].words, guides[j].words) });
  }
  return out.sort((p, q) => q.score - p.score);
}

/** pages: { path, html }[] of every built page; returns one line per finding. */
export function thinViolations(pages) {
  const out = [];
  const guides = pages.filter((p) => /data-guide-page/.test(p.html));
  const seen = new Map();
  for (const { path, html } of guides) {
    const figs = (html.match(/\bdata-fig\b/g) ?? []).length;
    if (figs < MIN_FIGS) out.push(`${path}: ${figs} figures of its own case (data-fig), fewer than ${MIN_FIGS}: give it more of its case`);
    const calc = html.match(/<div\b[^>]*\bdata-calc\b[^>]*>[\s\S]*$/i)?.[0];
    if (/<article\b[^>]*\bdata-format\b/i.test(html)) {
      if (!/<a\b[^>]*\bdata-download\b[^>]*href="[^"]+\.(xlsx|pdf)"|<a\b[^>]*href="[^"]+\.(xlsx|pdf)"[^>]*\bdata-download\b/i.test(html)) out.push(`${path}: a format page with no file of its case to download (data-download, .xlsx or .pdf)`);
      if (!/\bdata-tool-button\b/.test(html)) out.push(`${path}: a format page with no button into its tool (data-tool-button)`);
    } else if (!calc) out.push(`${path}: no calculator on the page (data-calc)`);
    else {
      const boxes = [...calc.matchAll(/<input\b[^>]*>/gi)].map((m) => m[0]).filter((b) => !/\bdata-blank-rule\b/.test(b)); // a blank that stands for a stated rule, said under the box
      if (!boxes.length || boxes.some((b) => !/\bvalue="[^"]+"/.test(b))) out.push(`${path}: the calculator does not open filled with the case's figures`);
      // Said in the box, or in the line under the calculator's own heading (`data-live`), never in both; the box always says whose case it is.
      const live = html.match(/<p\b[^>]*\bdata-live\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '';
      const box = text(calc.slice(0, 2000));
      if (!/change any figure/i.test(box) && !(/(?:the example:|figures for )/i.test(box) && /change any figure/i.test(text(live)))) out.push(`${path}: the calculator is not marked as the example ("Change any figure")`);
    }
    const source = html.match(/<p\b[^>]*\bdata-source\b[^>]*>([\s\S]*?)<\/p>/i)?.[1];
    if (!source || !/\b20\d\d\b/.test(text(source))) out.push(`${path}: no source with a date (data-source)`);
    if (!/<nav\b[^>]*aria-label="Breadcrumb"/i.test(html) || !/"@type":"BreadcrumbList"/.test(html)) out.push(`${path}: no breadcrumb, on the page and as BreadcrumbList data`);
    if (!/<link rel="canonical"/.test(html)) out.push(`${path}: no canonical address`);
    const hub = HUBS.find((h) => path.startsWith(h.under) && path !== h.hub);
    const hubPage = hub && pages.find((p) => p.path === hub.hub);
    if (!hub || !hubPage) out.push(`${path}: no hub page lists the guides of its kind`);
    else if (!hubPage.html.includes(`href="${path}"`)) out.push(`${path}: its hub ${hub.hub} does not link it`);
    for (const p of all(html, 'p').map(text)) {
      if (p.split(' ').length < 8) continue;
      const first = seen.get(p);
      if (first && first !== path) out.push(`${path}: a paragraph also on ${first}: "${p.slice(0, 80)}…"; say it from this page's case`);
      else seen.set(p, path);
    }
  }
  for (const p of siblingPairs(pages)) if (p.score > MAX_SIMILAR) out.push(`${p.b}: reads like ${p.a} with the figures swapped (${(p.score * 100).toFixed(0)}% of six-word runs shared, figures masked; the line is ${MAX_SIMILAR * 100}%): say it from this page's case`);
  return out;
}

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = join(fileURLToPath(new URL('..', import.meta.url)), 'site', 'dist');
  const files = await htmlFiles(dist).catch(() => { console.error('thin: no site/dist; run `npm run build` first.'); process.exit(1); });
  const pages = await Promise.all(files.map(async (f) => ({ path: f.slice(dist.length).split(sep).join('/').replace(/index\.html$/, ''), html: await readFile(f, 'utf8') })));
  const guides = pages.filter((p) => /data-guide-page/.test(p.html)).length;
  const v = thinViolations(pages);
  if (!guides) { console.error('thin: no guide page built (data-guide-page)'); process.exit(1); }
  if (v.length) { console.error(`thin: ${v.length} finding${v.length === 1 ? '' : 's'} on ${guides} guide pages:\n- ${v.join('\n- ')}`); process.exit(1); }
  const near = siblingPairs(pages).slice(0, 3).map((p) => `${p.a} and ${p.b} ${(p.score * 100).toFixed(0)}%`).join('; ');
  console.log(`thin: ${guides} guide pages, each with its own case, a filled calculator, a breadcrumb, a hub and a dated source.\nthin: nearest siblings, figures masked (line ${MAX_SIMILAR * 100}%): ${near}.`);
}
