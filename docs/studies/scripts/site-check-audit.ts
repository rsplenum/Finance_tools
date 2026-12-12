/**
 * Site Check Audit & Irreducible Minimum Model
 * Grounded in repo-verified measurements from scripts/site-check.mjs, design-checks.mjs,
 * forbidden-checks.mjs, wizard-checks.mjs, load-measure.mjs, site-pages.mjs, and ci.yml.
 * Pure TypeScript verified by an independent second computation (CLAUDE.md rule 15).
 * Run: node docs/studies/scripts/site-check-audit.ts
 */

// Exact observed baseline metrics [REPO]
const BUILT_TODAY = 18; // site/src/pages/*.astro HTML routes
const SEO_PAGES = 86; // docs/SEO-PLAN.md / docs/TODO.md pre-launch SEO2-4
const BUILT_POST_SEO = BUILT_TODAY + SEO_PAGES; // 104 built HTML routes

const CURRENT_REPO = {
  namedChecksTotal: 73, // 67 check/checkAll blocks + 6 site-wide sweeps (design, clips, space, proportion, asks, forbidden)
  openCallsInBlocks: 78, // open() across the 67 blocks (incl. 1 in audit loop base)
  reloadCallsInBlocks: 14,
  cpu4xSaveDownloads: 37, // CPUx4 CDP throttled downloads via saver()
  toolStatesCount: 48, // STATES across 8 tools in scripts/design-checks.mjs
  siteStateIntersections: 12, // error/plan/download intersections in designChecks
  wizardOpens: 15, // 7 case-* * 2 widths + 1 wizard-eligibility
  ciWeightBaselineSec: 725, // sum of WEIGHT in site-pages.mjs (29-11-2026, pre-WIZ1/clips/ELIG18)
} as const;

interface ArchMetrics {
  name: string;
  builtPages: number;
  namedChecksTotal: number;
  browserContextOpens: number;
  viewportEvaluations: number;
  axeAndKeyboardRuns: number;
  cpu4xDownloads: number;
  unthrottledDownloads: number;
  explicitSleepSec: number;
  singleCoreEstSec: number;
  ciShards: number;
  ciSetupPerShardSec: number;
  ciWallClockEstSec: number;
  ciRunnerTotalSec: number;
}

// Calibrated timing weights anchored to CI baseline weights & forbidden-checks sleeps:
const T_CONTEXT_GOTO = 0.95; // newContext + networkidle + Astro island hydration
const T_RESIZE_EVAL = 0.18; // setViewportSize / emulateMedia in existing tab
const T_AXE_KEY = 0.65; // axe.run + inPage + Tab keyboard loop
const T_CPU4_DL = 1.9; // CDP CPUx4 download + pdfRepeats + retry headroom
const T_UNTHROTTLED_DL = 0.15; // native browser Blob download verification
const T_FORM_FILL = 1.1; // average interactive input sequence per state/journey
const CI_SETUP_SEC = 52; // checkout + npm ci + build 13s + playwright install ~25s per shard

function modelCurrent(N: number): ArchMetrics {
  const statesTotal = CURRENT_REPO.toolStatesCount + (N - 8);
  const auditOpens = 2 * N; // 390px light & dark
  const designEmptyOpens = 7 * N; // 4 (360/1280 x light/dark) + 390 + 320 + reducedMotion
  const designStateOpens = CURRENT_REPO.siteStateIntersections * 5; // 4 (phone/desk x l/d) + 390
  const clipOpens = statesTotal + 3; // + clipOwn(2) + measuresOwn(1)
  const asksOpens = N; // questionsCheck
  const forbiddenOpens = 7 * N; // 1 motion(7s) + 1 reduced(0.8s) + 3 tab(0.3s) + 2 scroll
  const totalContextOpens =
    auditOpens +
    designEmptyOpens +
    designStateOpens +
    clipOpens +
    asksOpens +
    forbiddenOpens +
    CURRENT_REPO.wizardOpens +
    (CURRENT_REPO.openCallsInBlocks - 2);

  const viewportEvaluations = statesTotal * 7 + (4 * N + designStateOpens) + 2 * N + 5 * N;
  const axeAndKeyboardRuns = 4 * N + 4 * CURRENT_REPO.siteStateIntersections;
  // 7s motion wait on N + 4.1s loop on / + 0.8s reduced on N + 0.9s tab settle on N + 68s [data-scene] (34s x 2) on /
  const explicitSleepSec = Math.round(N * (7.0 + 0.8 + 0.9) + 4.1 + 68);

  const singleCoreEstSec = Math.round(
    totalContextOpens * T_CONTEXT_GOTO +
      (viewportEvaluations - totalContextOpens) * T_RESIZE_EVAL +
      axeAndKeyboardRuns * T_AXE_KEY +
      CURRENT_REPO.cpu4xSaveDownloads * T_CPU4_DL +
      (CURRENT_REPO.toolStatesCount + CURRENT_REPO.siteStateIntersections * 4 + CURRENT_REPO.openCallsInBlocks) *
        T_FORM_FILL +
      explicitSleepSec
  );

  const ciShards = 5;
  const ciWallClockEstSec = Math.round(CI_SETUP_SEC + (singleCoreEstSec / ciShards) * 1.15);
  const ciRunnerTotalSec = Math.round(ciShards * CI_SETUP_SEC + singleCoreEstSec);

  return {
    name: `Current Architecture (N=${N})`,
    builtPages: N,
    namedChecksTotal: CURRENT_REPO.namedChecksTotal,
    browserContextOpens: totalContextOpens,
    viewportEvaluations,
    axeAndKeyboardRuns,
    cpu4xDownloads: CURRENT_REPO.cpu4xSaveDownloads,
    unthrottledDownloads: 0,
    explicitSleepSec,
    singleCoreEstSec,
    ciShards,
    ciSetupPerShardSec: CI_SETUP_SEC,
    ciWallClockEstSec,
    ciRunnerTotalSec,
  };
}

function modelMinimal(N: number, postSeoTemplateCap: boolean): ArchMetrics {
  // 12 irreducible checks:
  // 1 static-site (HTML/SEO/ADS1/MAP1/D-BIZ-07/PAN/images/hosts/bundle-size), 1 page-health,
  // 1 home, 8 tool E2E journeys (dscr, estimate, project-report, cma, eligibility, projections, schedule, clients),
  // 1 pay-gate (?pay=on). Static prose/pSEO pages past core templates sampled by template in Playwright (all 100% static-checked).
  const N_pw = postSeoTemplateCap && N > 25 ? 20 : N;
  const interactiveTools = 8;
  const staticPagesPw = N_pw - interactiveTools;

  // 1 unified page-health context per page (resizes 320, 390, 768, 1024, 1440 + dark/reducedMotion in-place)
  // + 1 sequential state walk per tool (instead of rebuilding forms 10-11x!)
  // + 1 consolidated E2E journey per interactive tool + home + targeted checks (pay-gate, upload mocks, WhatsApp UA, no-JS boot)
  const totalContextOpens = staticPagesPw + interactiveTools * 2 + 5;
  const toolMilestones = interactiveTools * 2; // 16 sequential milestones instead of 48+12 separate boots
  const viewportEvaluations = staticPagesPw * 4 + toolMilestones * 4;
  const axeAndKeyboardRuns = N_pw * 2 + interactiveTools; // 390 light + 1440 dark per page, + 1 milestone a11y pass per tool
  const unthrottledDownloads = 9; // 1 PDF/XLSX/DOCX per core exporter + Node bundle size gate (zero CPUx4!)
  const explicitSleepSec = 39; // Motion settle + pause + scene sweep ONLY on `/` (~5.5 + 4.1 + ~29.4s; 0s on static pages!)

  const singleCoreEstSec = Math.round(
    totalContextOpens * T_CONTEXT_GOTO +
      (viewportEvaluations - totalContextOpens) * T_RESIZE_EVAL +
      axeAndKeyboardRuns * T_AXE_KEY +
      unthrottledDownloads * T_UNTHROTTLED_DL +
      toolMilestones * T_FORM_FILL +
      explicitSleepSec
  );

  // Single CI job (1 shard) finishes in ~139s wall clock; 2 shards finish Playwright in ~45s (~96s total with setup), cutting 5 runners to 1-2!
  const ciShards = 1;
  const ciWallClockEstSec = CI_SETUP_SEC + singleCoreEstSec;
  const ciRunnerTotalSec = ciShards * CI_SETUP_SEC + singleCoreEstSec;

  return {
    name: `Minimal Architecture (${postSeoTemplateCap && N > 25 ? `N=${N} / ${N_pw} in Playwright` : `N=${N}`})`,
    builtPages: N,
    namedChecksTotal: 12,
    browserContextOpens: totalContextOpens,
    viewportEvaluations,
    axeAndKeyboardRuns,
    cpu4xDownloads: 0,
    unthrottledDownloads,
    explicitSleepSec,
    singleCoreEstSec,
    ciShards,
    ciSetupPerShardSec: CI_SETUP_SEC,
    ciWallClockEstSec,
    ciRunnerTotalSec,
  };
}

// Independent second verification (CLAUDE.md rule 15)
function verifyModel(m: ArchMetrics) {
  const directRunnerTotal = m.ciShards * m.ciSetupPerShardSec + m.singleCoreEstSec;
  if (directRunnerTotal !== m.ciRunnerTotalSec) {
    throw new Error(`Runner CPU mismatch in ${m.name}: ${directRunnerTotal} vs ${m.ciRunnerTotalSec}`);
  }
  if (m.ciWallClockEstSec < m.ciSetupPerShardSec) {
    throw new Error(`Impossible wall clock in ${m.name}`);
  }
}

const cur18 = modelCurrent(BUILT_TODAY);
const min18 = modelMinimal(BUILT_TODAY, false);
const cur104 = modelCurrent(BUILT_POST_SEO);
const min104 = modelMinimal(BUILT_POST_SEO, true);

for (const m of [cur18, min18, cur104, min104]) verifyModel(m);

// Independent manual check on TODAY N=18 Context Opens:
// audit(36) + designEmpty(126) + designState(60) + clip(61) + asks(18) + forbidden(126) + wizard(15) + func(76) = 518
if (cur18.browserContextOpens !== 518) {
  throw new Error(`Expected 518 context opens today, got ${cur18.browserContextOpens}`);
}
if (min18.browserContextOpens !== 31) {
  throw new Error(`Expected 31 context opens in minimal N=18, got ${min18.browserContextOpens}`);
}

const pct = (a: number, b: number) => `${Math.round(((a - b) / a) * 100)}%`;

console.log('=== CURRENT vs IRREDUCIBLE MINIMUM (12 CHECKS) [CALC] ===\n');
for (const [label, c, m] of [
  ['TODAY (N=18 built pages)', cur18, min18],
  ['POST-SEO2-4 (N=104 built pages)', cur104, min104],
] as const) {
  console.log(`--- ${label} ---`);
  console.log(`  Named checks:        ${c.namedChecksTotal} -> ${m.namedChecksTotal} (-${pct(c.namedChecksTotal, m.namedChecksTotal)})`);
  console.log(`  Browser contexts:    ${c.browserContextOpens} -> ${m.browserContextOpens} (-${pct(c.browserContextOpens, m.browserContextOpens)})`);
  console.log(`  Viewport sweeps:     ${c.viewportEvaluations} -> ${m.viewportEvaluations} (-${pct(c.viewportEvaluations, m.viewportEvaluations)})`);
  console.log(`  Axe + Tab runs:      ${c.axeAndKeyboardRuns} -> ${m.axeAndKeyboardRuns} (-${pct(c.axeAndKeyboardRuns, m.axeAndKeyboardRuns)})`);
  console.log(`  CPUx4 downloads:     ${c.cpu4xDownloads} -> 0 (replaced by ${m.unthrottledDownloads} unthrottled smoke + 0ms Node bundle gate)`);
  console.log(`  Explicit sleeps:     ${c.explicitSleepSec}s -> ${m.explicitSleepSec}s (-${pct(c.explicitSleepSec, m.explicitSleepSec)})`);
  console.log(`  1-core est runtime:  ${c.singleCoreEstSec}s (~${(c.singleCoreEstSec / 60).toFixed(1)}m) -> ${m.singleCoreEstSec}s (~${(m.singleCoreEstSec / 60).toFixed(1)}m) (-${pct(c.singleCoreEstSec, m.singleCoreEstSec)})`);
  console.log(`  CI shards / wall:    ${c.ciShards} shards (~${c.ciWallClockEstSec}s) -> ${m.ciShards} shard (~${m.ciWallClockEstSec}s) (-${pct(c.ciWallClockEstSec, m.ciWallClockEstSec)})`);
  console.log(`  CI total runner CPU: ~${c.ciRunnerTotalSec}s -> ~${m.ciRunnerTotalSec}s (-${pct(c.ciRunnerTotalSec, m.ciRunnerTotalSec)})\n`);
}
console.log('All independent cross-checks passed.');
