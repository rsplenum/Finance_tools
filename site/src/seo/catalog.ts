/**
 * The one register of every page (CAT1, D-TECH-150, 20-12-2026): the live pages read from the sources that build them
 * (the tools in site.ts, the DSCR and report guides, the policies) and the planned pages of the Q4 FY 2026-27 shortlist
 * (`docs/seo/arthaganit-seo-topic-shortlist-2026-12.md`), each with its hub, its archetype and its batch. Every list a
 * reader or a crawler meets is drawn from here: each hub's list of guides, `/site-map/`, `/llms.txt`, the `noindex` of an
 * unlisted page (Base.astro) and `sitemap.xml` (site/sitemap.mjs reads `/seo-catalog.json`, written from this file at
 * build time and taken out of the deploy). The build fails a built page this register does not hold, and a live page the
 * build did not make, so no page is ever orphaned. `scripts/seo-guard.mjs` checks every live page's hub links to it.
 *
 * A planned page becomes live by building it and moving its entry from `PLANNED` to the source that builds it (a guide in
 * report-guides.ts or dscr-guides.ts, or a line in `PAGES` below); its `plan` stays, keyed by path.
 */
import { POLICIES, READY } from '../site';
import { dscrGuides } from '../guide/dscr-guides';
import { reportGuides, pathOf } from '../guide/report-guides';
import { INDUSTRIES } from '../../../engine/industries';

/** The three page shapes every new SEO page takes (D-BIZ-80), and the shapes of the pages that are not SEO pages. */
export type Archetype =
  /** Archetype 1: an industry's business case (IndustryWorkbench.astro, the dairy farm's layout). */
  | 'industry'
  /** Archetype 2: one rule or formula, worked on a compact workbench over its table (RuleWorkbench.astro). */
  | 'rule'
  /** Archetype 3: a format shown as it is, an Excel or a sample paper, with its file and the way into the tool (FormatShowcase.astro). */
  | 'format'
  /** A guide built before the three archetypes (SchemePage.astro, the DSCR guides): kept as it is until its row upgrades it. */
  | 'guide'
  | 'tool' | 'landing' | 'policy' | 'page';

/** The hubs: each lists its guides from this register, and each guide's breadcrumb names its hub. */
export const HUBS = {
  dscr: { path: '/dscr/', name: 'DSCR statement', group: 'DSCR guides' },
  report: { path: '/project-report/', name: 'Project report', group: 'Project report guides' },
  cma: { path: '/cma/', name: 'CMA data', group: 'CMA data guides' },
  projections: { path: '/projections/', name: 'Projections', group: 'Projections guides' },
  schedule: { path: '/repayment-schedule/', name: 'Loan repayment schedule', group: 'Loan guides' },
  eligibility: { path: '/eligibility/', name: 'Loan eligibility', group: 'Eligibility guides' },
  estimate: { path: '/estimate/', name: 'Construction estimate', group: 'Construction cost guides' },
  samples: { path: '/samples/', name: 'Sample documents', group: 'Samples' },
} as const;
export type HubKey = keyof typeof HUBS;

/** The groups of `/site-map/`, in its order. */
export const GROUPS = ['Home', 'Tools', 'For accountants', ...Object.values(HUBS).map((h) => h.group), 'Your work', 'Policies', 'Specimens'] as const;
export type Group = (typeof GROUPS)[number];

/** Where a page sits in the Q4 FY 2026-27 plan (`docs/SEO-TODO.md`): its batch, its search and its archetype. */
export interface Plan { batch: 1 | 2 | 3; keyword: string; archetype: 'industry' | 'rule' | 'format' | 'landing' }

export interface Entry {
  path: string;
  /** The link's words, on the hub, the site map and llms.txt. */
  name: string;
  /** The line under the link on the site map, where there is one. */
  line?: string;
  group: Group;
  /** The indexed page that must link it (`scripts/seo-guard.mjs`): its hub, or the home page for a tool or a policy. */
  parent: string;
  /** false: `noindex` and out of sitemap.xml (a sign-in or team page). */
  index: boolean;
  /** Listed on `/site-map/` (a team page is not; the account page is, for people who sign in). */
  onMap: boolean;
  status: 'live' | 'planned';
  archetype: Archetype;
  /** The page declares a reference table, whose rows must be in the HTML before any script (`scripts/seo-guard.mjs`). */
  refTable?: boolean;
  plan?: Plan;
}

/** The plan for pages that are live already (the dairy, the DSCR workbook) or planned below, by path. */
const PLAN: Record<string, Plan> = {
  // Batch 1: the paid formats CAs search for, the CMA's CC limit and the projected balance sheet (weeks 1 to 3).
  '/cma/excel/': { batch: 1, keyword: 'cma data format in excel with formula', archetype: 'format' },
  '/cma/cc-limit/': { batch: 1, keyword: 'cma data format for cc limit', archetype: 'rule' },
  '/project-report/excel/': { batch: 1, keyword: 'project report for bank loan in excel', archetype: 'format' },
  '/dscr/excel/': { batch: 1, keyword: 'dscr calculation excel sheet download', archetype: 'format' },
  '/samples/project-report/': { batch: 1, keyword: 'sample project report for bank loan pdf', archetype: 'format' },
  '/samples/cma-data/': { batch: 1, keyword: 'sample cma report for bank loan', archetype: 'format' },
  '/projections/balance-sheet-for-bank-loan/': { batch: 1, keyword: 'projected balance sheet for bank loan', archetype: 'rule' },
  '/for-cas/': { batch: 1, keyword: 'project report and cma software for ca', archetype: 'landing' },
  '/methodology/': { batch: 1, keyword: 'methodology', archetype: 'landing' },
  // Batch 2: the flagship industries and the seasonal projections (weeks 4 to 6).
  '/project-report/dairy-farm/': { batch: 2, keyword: 'dairy farm project report', archetype: 'industry' },
  '/project-report/poultry-farm/': { batch: 2, keyword: 'poultry farm project report', archetype: 'industry' },
  '/project-report/restaurant/': { batch: 2, keyword: 'restaurant project report for bank loan', archetype: 'industry' },
  '/project-report/hotel/': { batch: 2, keyword: 'hotel project report for bank loan', archetype: 'industry' },
  '/project-report/garments/': { batch: 2, keyword: 'readymade garments project report', archetype: 'industry' },
  '/project-report/kirana/': { batch: 2, keyword: 'kirana shop project report', archetype: 'industry' },
  '/project-report/bakery/': { batch: 2, keyword: 'bakery project report for bank loan', archetype: 'industry' },
  '/project-report/cold-storage/': { batch: 2, keyword: 'cold storage project report', archetype: 'industry' },
  '/projections/provisional-vs-projected/': { batch: 2, keyword: 'provisional balance sheet for bank loan', archetype: 'rule' },
  '/projections/cc-renewal/': { batch: 2, keyword: 'financial projections for cash credit renewal', archetype: 'rule' },
  // Batch 3: the other industries, the emerging sectors, and the DSCR, CMA and projections spokes (weeks 7 to 10).
  '/project-report/flour-mill/': { batch: 3, keyword: 'flour mill atta chakki project report', archetype: 'industry' },
  '/project-report/oil-mill/': { batch: 3, keyword: 'oil mill project report', archetype: 'industry' },
  '/project-report/medical-store/': { batch: 3, keyword: 'medical store project report', archetype: 'industry' },
  '/project-report/hospital-clinic/': { batch: 3, keyword: 'clinic nursing home project report', archetype: 'industry' },
  '/project-report/automobile-workshop/': { batch: 3, keyword: 'automobile workshop project report', archetype: 'industry' },
  '/project-report/fly-ash-bricks/': { batch: 3, keyword: 'fly ash bricks project report', archetype: 'industry' },
  '/project-report/rice-dal-mill/': { batch: 3, keyword: 'mini rice mill dal mill project report', archetype: 'industry' },
  '/project-report/beauty-parlour/': { batch: 3, keyword: 'beauty parlour project report', archetype: 'industry' },
  '/project-report/cbg-biomass-pellets/': { batch: 3, keyword: 'cbg plant biomass pellets project report', archetype: 'industry' },
  '/project-report/solar-rooftop-ev-charging/': { batch: 3, keyword: 'commercial solar ev charging project report', archetype: 'industry' },
  '/project-report/paper-plate-packaging/': { batch: 3, keyword: 'corrugated box paper plate project report', archetype: 'industry' },
  '/project-report/cattle-feed-masala/': { batch: 3, keyword: 'cattle feed masala making project report', archetype: 'industry' },
  '/project-report/cm-yuva/': { batch: 3, keyword: 'cm yuva project report excel format', archetype: 'rule' },
  '/dscr/how-to-improve-low-dscr/': { batch: 3, keyword: 'improve low dscr below 1.25', archetype: 'rule' },
  '/dscr/moratorium-and-part-year/': { batch: 3, keyword: 'dscr calculation during moratorium period', archetype: 'rule' },
  '/dscr/proprietorship-and-partnership/': { batch: 3, keyword: 'dscr for partnership firm proprietorship', archetype: 'rule' },
  '/dscr/vs-foir/': { batch: 3, keyword: 'dscr vs foir', archetype: 'rule' },
  '/cma/term-loan/': { batch: 3, keyword: 'cma data format for term loan', archetype: 'rule' },
  '/cma/trading-or-manufacturing/': { batch: 3, keyword: 'cma data for manufacturing trading company', archetype: 'rule' },
  '/cma/proprietorship-and-service/': { batch: 3, keyword: 'cma data for proprietorship service sector', archetype: 'rule' },
  '/cma/drawing-power-and-mpbf/': { batch: 3, keyword: 'drawing power calculation for cash credit', archetype: 'rule' },
  '/projections/profit-and-loss-and-cash-flow/': { batch: 3, keyword: 'projected profit and loss statement for bank loan', archetype: 'rule' },
  '/projections/bank-ratios-benchmark/': { batch: 3, keyword: 'tol tnw ratio bank loan ratios benchmark', archetype: 'rule' },
};

/** The shortlist's pages not built yet, by hub, with the words their hub will link them by. */
const PLANNED: { path: string; name: string; hub: HubKey | 'home' }[] = [
  { path: '/cma/term-loan/', name: 'CMA data for a term loan', hub: 'cma' },
  { path: '/cma/trading-or-manufacturing/', name: 'CMA data, trading or manufacturing', hub: 'cma' },
  { path: '/cma/proprietorship-and-service/', name: 'CMA data for a proprietorship or a service business', hub: 'cma' },
  { path: '/cma/drawing-power-and-mpbf/', name: 'Drawing power for cash credit', hub: 'cma' },
  { path: '/project-report/cm-yuva/', name: 'CM Yuva project report', hub: 'report' },
  ...['garments', 'kirana', 'bakery', 'cold-storage', 'flour-mill', 'oil-mill', 'medical-store', 'hospital-clinic',
    'automobile-workshop', 'fly-ash-bricks', 'rice-dal-mill', 'beauty-parlour', 'cbg-biomass-pellets', 'solar-rooftop-ev-charging', 'paper-plate-packaging', 'cattle-feed-masala']
    .map((s) => ({ path: `/project-report/${s}/`, name: `${s.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())} project report`, hub: 'report' as const })),
  { path: '/dscr/how-to-improve-low-dscr/', name: 'How to improve a low DSCR', hub: 'dscr' },
  { path: '/dscr/moratorium-and-part-year/', name: 'DSCR in a moratorium and a part year', hub: 'dscr' },
  { path: '/dscr/proprietorship-and-partnership/', name: 'DSCR for a proprietorship or a partnership', hub: 'dscr' },
  { path: '/dscr/vs-foir/', name: 'DSCR and FOIR', hub: 'dscr' },
  { path: '/projections/provisional-vs-projected/', name: 'Provisional and projected balance sheets', hub: 'projections' },
  { path: '/projections/cc-renewal/', name: 'Projections for a cash credit renewal', hub: 'projections' },
  { path: '/projections/profit-and-loss-and-cash-flow/', name: 'Projected profit and loss and cash flow', hub: 'projections' },
  { path: '/projections/bank-ratios-benchmark/', name: 'Bank loan ratios and their benchmarks', hub: 'projections' },
];

const hubOfGuide = { report: HUBS.report, schedule: HUBS.schedule, cma: HUBS.cma, eligibility: HUBS.eligibility, estimate: HUBS.estimate, projections: HUBS.projections } as const;

/** Pages built by a file of their own, not from a guide list. */
const PAGES: Omit<Entry, 'status' | 'plan'>[] = [
  { path: '/', name: 'Home page', line: 'DSCR statements, construction estimates, project reports and CMA data for a bank loan.', group: 'Home', parent: '/', index: true, onMap: true, archetype: 'page' },
  { path: '/site-map/', name: 'Site map', group: 'Home', parent: '/', index: true, onMap: false, archetype: 'page' },
  // TRUST (SEO8, SEO10): the two pages for the accountants who prepare clients' papers, linked from every footer.
  { path: '/for-cas/', name: 'For CAs, GST practitioners and DSAs', line: 'CMA data read from an audited PDF, client data kept in the browser, Excel and Word copies with the firm’s name.', group: 'For accountants', parent: '/', index: true, onMap: true, archetype: 'landing' },
  { path: '/methodology/', name: 'Methodology', line: 'Every rule file the engine reads, with its date and source, and how each figure is calculated twice.', group: 'For accountants', parent: '/', index: true, onMap: true, archetype: 'landing' },
  { path: '/project-report/specimen/', name: 'Project report format for a bank loan', line: 'The project report format for a bank loan, filled in for three sample businesses.', group: 'Specimens', parent: HUBS.report.path, index: true, onMap: true, archetype: 'format' },
  // B1-1: the CMA data's six forms and ratios for case K, with the workbook to download (Archetype 3).
  { path: '/cma/excel/', name: 'CMA data format in Excel', line: 'Forms I to VI and the ratios, filled in for a steel furniture maker, with the formula behind each total and the Excel workbook.', group: 'Specimens', parent: HUBS.cma.path, index: true, onMap: true, archetype: 'format', refTable: true },
  // B1-3: the project report's cost and finance, profit and loss and DSCR for its worked example, with the workbook (Archetype 3).
  { path: '/project-report/excel/', name: 'Project report in Excel for a bank loan', line: 'The cost and means of finance, the profit and loss and the DSCR, filled in for a roasted snack business, with the formula behind each total and the Excel workbook.', group: 'Specimens', parent: HUBS.report.path, index: true, onMap: true, archetype: 'format', refTable: true },
  // B1-4: the DSCR statement's profit, cash available, debt service and DSCR for an auto spares shop, with the workbook (Archetype 3).
  { path: '/dscr/excel/', name: 'DSCR calculation in Excel', line: 'Profit, cash available, debt service and DSCR year by year for an auto spares shop, the formula behind each total, the sheet cell by cell and the Excel workbook.', group: 'Specimens', parent: HUBS.dscr.path, index: true, onMap: true, archetype: 'format', refTable: true },
  // B1-5: the sample documents a borrower hands a bank, each a whole PDF for a made-up business (Archetype 3).
  { path: '/samples/', name: 'Sample loan documents', line: 'Each document a borrower hands a bank, as a whole PDF: the project report, the CMA data, the DSCR statement, the construction estimate, the loan eligibility report and the repayment schedule.', group: 'Specimens', parent: '/', index: true, onMap: true, archetype: 'page' },
  { path: '/samples/project-report/', name: 'Sample project report for a bank loan', line: 'A whole project report for a pouch-printing unit with a CGTMSE-guaranteed loan, page by page, with the PDF.', group: 'Specimens', parent: HUBS.samples.path, index: true, onMap: true, archetype: 'format', refTable: true },
  { path: '/samples/cma-data/', name: 'Sample CMA data for a bank loan', line: 'Forms I to VI for a steel furniture maker, each audited figure traced to its page and line, with the PDF.', group: 'Specimens', parent: HUBS.samples.path, index: true, onMap: true, archetype: 'format', refTable: true },
  { path: '/clients/', name: 'Your clients', line: 'Each client typed once and kept on this device; every tool opens already filled with it.', group: 'Your work', parent: '/site-map/', index: false, onMap: false, archetype: 'page' },
  { path: '/account/', name: 'Your account', line: 'Sign in with a passkey to keep your clients on all your devices; your plan, devices and payments in one place.', group: 'Your work', parent: '/site-map/', index: false, onMap: false, archetype: 'page' },
  { path: '/cases/', name: 'Cases', group: 'Your work', parent: '/', index: false, onMap: false, archetype: 'page' },
  // ANALYTICS1: Rahul's private counts, opened with the Worker's STATS_KEY; a team page, linked from nowhere.
  { path: '/counts/', name: 'Visitor counts', group: 'Your work', parent: '/', index: false, onMap: false, archetype: 'page' },
  // PAPER1: the tools on the Desk and Live Paper shell, for Rahul to try before any live route changes; linked from nowhere.
  { path: '/_preview/', name: 'Tool previews', group: 'Your work', parent: '/', index: false, onMap: false, archetype: 'page' },
  { path: '/_preview/eligibility/', name: 'Loan eligibility, preview', group: 'Your work', parent: '/', index: false, onMap: false, archetype: 'page' },
  { path: '/_preview/project-report/', name: 'Project report, preview', group: 'Your work', parent: '/', index: false, onMap: false, archetype: 'page' },
];

/** A tool the home page does not link, and the page that does: the home loan calculator sits with the salaried tools. */
const TOOL_PARENT: Record<string, string> = { '/home-loan/': '/eligibility/' };

let memo: Entry[] | undefined;
/** Every page, live and planned. */
/** The industry pages built on the contract (engine/industries.ts): each is an Archetype 1 page with a table by size. */
const INDUSTRY_PATHS = new Set(INDUSTRIES.map((p) => `/project-report/${p.slug}/`));

export function catalog(): Entry[] {
  if (memo) return memo;
  const live: Omit<Entry, 'status' | 'plan'>[] = [
    PAGES[0],
    ...READY.map((t) => ({ path: t.href, name: t.name, line: t.what, group: 'Tools' as const, parent: TOOL_PARENT[t.href] ?? '/', index: true, onMap: true, archetype: 'tool' as const })),
    ...dscrGuides().map((g) => ({ path: `/dscr/${g.slug}/`, name: g.question, group: HUBS.dscr.group, parent: HUBS.dscr.path, index: true, onMap: true, archetype: 'guide' as const })),
    ...reportGuides().map((g) => {
      const hub = hubOfGuide[g.hub];
      return { path: pathOf(g), name: g.question, group: hub.group, parent: hub.path, index: true, onMap: true, archetype: INDUSTRY_PATHS.has(g.at ?? '') ? 'industry' as const : g.bench ? 'rule' as const : 'guide' as const, refTable: Boolean(g.bench) || INDUSTRY_PATHS.has(g.at ?? '') };
    }),
    ...PAGES.slice(1),
    ...POLICIES.map((p) => ({ path: p.href, name: p.name, group: 'Policies' as const, parent: '/', index: true, onMap: true, archetype: 'policy' as const })),
  ];
  const planned = PLANNED.map((p) => {
    const hub = p.hub === 'home' ? undefined : HUBS[p.hub];
    const plan = PLAN[p.path];
    return { path: p.path, name: p.name, group: hub ? hub.group : 'For accountants' as const, parent: hub ? hub.path : '/', index: true, onMap: true, archetype: plan?.archetype ?? 'page', refTable: plan ? plan.archetype !== 'landing' : false };
  });
  memo = [
    ...live.map((e) => ({ ...e, status: 'live' as const, plan: PLAN[e.path] })),
    ...planned.map((e) => ({ ...e, status: 'planned' as const, plan: PLAN[e.path] })),
  ];
  return memo;
}

export const livePages = () => catalog().filter((e) => e.status === 'live');
/** The live, indexed pages a hub lists, in the register's order (its specimen first, then its guides). */
export const hubLinks = (hubPath: string) => livePages().filter((e) => e.parent === hubPath && e.index && e.path !== hubPath && e.group !== 'Tools')
  .sort((a, b) => Number(b.group === 'Specimens') - Number(a.group === 'Specimens'));
/** Whether a page is kept out of search (`noindex`, out of sitemap.xml). */
export const isUnlisted = (path: string) => catalog().some((e) => e.path === path && !e.index);

/** `/site-map/`'s groups, in order, live pages only; a group with no page is left out. */
export function siteMapGroups(): { h: Group; links: { href: string; name: string; line?: string }[] }[] {
  const on = livePages().filter((e) => e.onMap);
  return GROUPS.map((h) => ({ h, links: on.filter((e) => e.group === h).map((e) => ({ href: e.path, name: e.name, line: e.line })) })).filter((g) => g.links.length);
}

/** llms.txt's lists of guides: each hub's live guides, with the specimen under the project report. */
export function llmsGroups(): { h: string; links: { name: string; href: string }[] }[] {
  const words: Partial<Record<HubKey, string>> = { dscr: 'DSCR guides', report: 'Project report guides', cma: 'CMA guides', projections: 'Projections guides', schedule: 'Loan guides', eligibility: 'Eligibility guides', estimate: 'Construction cost guides', samples: 'Samples' };
  return (Object.keys(HUBS) as HubKey[]).map((k) => ({
    h: `${words[k]}, each with a worked example`,
    links: hubLinks(HUBS[k].path).map((e) => ({ name: e.name, href: e.path })).sort((a, b) => Number(a.href === '/project-report/specimen/') - Number(b.href === '/project-report/specimen/')),
  })).filter((g) => g.links.length);
}

/** What sitemap.mjs and the guard read from the build: the register, flattened. */
export const catalogJson = () => catalog().map(({ path, name, group, parent, index, status, archetype, refTable, plan }) => ({ path, name, group, parent, index, status, archetype, refTable: Boolean(refTable), batch: plan?.batch ?? null, keyword: plan?.keyword ?? null }));

/** Faults in the register itself: a path twice, a live page whose hub is not a live indexed page, a planned page with no plan, a bad path. */
export function catalogProblems(entries: Entry[] = catalog()): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const live = new Map(entries.filter((e) => e.status === 'live').map((e) => [e.path, e]));
  for (const e of entries) {
    if (seen.has(e.path)) out.push(`${e.path}: listed twice`);
    seen.add(e.path);
    if (!/^\/([a-z0-9_-]+\/)*$/.test(e.path)) out.push(`${e.path}: not a clean path ending in a slash`);
    if (e.status === 'live') {
      const p = live.get(e.parent);
      if (!p) out.push(`${e.path}: its hub ${e.parent} is not a live page`);
      else if (!p.index) out.push(`${e.path}: its hub ${e.parent} is unlisted`);
    }
    if (e.status === 'planned' && !e.plan) out.push(`${e.path}: planned with no batch or search (PLAN)`);
  }
  for (const path of Object.keys(PLAN)) if (!seen.has(path)) out.push(`${path}: in PLAN but neither live nor planned`);
  return out;
}
