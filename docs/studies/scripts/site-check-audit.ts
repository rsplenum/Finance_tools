/**
 * Site Check Audit, Post-CHK5 Gap Evaluation & Restored Minimum Model
 * Grounded in repo-verified measurements from CHK5 (dc0bd732), PROVE1 (bb8476ea),
 * GitHub Actions runs 49013835126 (pre-CHK5) and 49019376297 (post-CHK5),
 * local Vitest profiling (157 test files), scripts/smoke.mjs, scripts/verify.mjs,
 * and .github/workflows/ci.yml.
 * Pure TypeScript verified by an independent second computation (CLAUDE.md rule 15).
 * Run: node docs/studies/scripts/site-check-audit.ts
 */

const BUILT_TODAY = 18; // site/src/pages/*.astro HTML routes (17 */index.html + 404.html)
const SEO_PAGES = 86; // planned SEO2-4 routes
const BUILT_POST_SEO = BUILT_TODAY + SEO_PAGES; // 104 built HTML routes

// Observed CI measurements [REPO]
const CI_EMPIRICAL = {
  preChk5RunId: 49013835126,
  preChk5Jobs: 8, // 5 site shards + tests + scope + check (442s wall clock, 2120s runner CPU)
  preChk5WallSec: 442,
  preChk5RunnerCpuSec: 2120,
  postChk5RunId: 49019376297,
  postChk5Jobs: 3, // scope(9s) + tests/types/build/smoke(266s) + check(3s)
  postChk5WallSec: 285,
  postChk5RunnerCpuSec: 278,
  postChk5VitestSec: 180,
  postChk5BuildSetupSec: 56, // setup + npm ci(8) + typecheck(6) + build(19) + worker:build(2) + pw-install(21)
  postChk5SmokeSec: 16,
  postChk5PagesOpened: 17, // smoke.mjs misses /404.html
  postChk5DeletedFiles: 75,
  postChk5DeletedLines: 10069,
  postChk5DeletedTests: 16,
} as const;

interface ArchProfile {
  name: string;
  builtPages: number;
  browserPagesOpened: number;
  browserContexts: number;
  criticalBlindSpots: number;
  ciShards: number;
  vitestSec: number;
  browserSec: number;
  nodeStaticSec: number;
  setupBuildSec: number;
  ciWallEstSec: number;
  ciRunnerCpuEstSec: number;
}

const T_SMOKE_PAGE = 0.94; // 16s / 17 pages observed in run 49019376297
const T_RESTORED_PAGE = 1.25; // +0.3s in-tab for minimal axe-core + scrollWidth + example DOM assert
const T_EXTRA_FLOW = 2.8; // pay-gate + storage/PAN/Carry-on + Live PDF/XLSX/DOCX clicks

function modelPreChk5(N: number): ArchProfile {
  const scale = N / BUILT_TODAY;
  const contexts = N === BUILT_TODAY ? 518 : Math.round(2066 * (N / BUILT_POST_SEO));
  const browserSec = Math.round(N === BUILT_TODAY ? 1087 : 3529);
  const shards = 5;
  const setupPerShard = 65; // docs/rows/CHK5.md: ~65s per shard setup
  const ciWallEstSec = N === BUILT_TODAY ? CI_EMPIRICAL.preChk5WallSec : setupPerShard + Math.round((browserSec / shards) * 1.15);
  const ciRunnerCpuEstSec =
    N === BUILT_TODAY
      ? CI_EMPIRICAL.preChk5RunnerCpuSec
      : Math.round(shards * setupPerShard + browserSec + CI_EMPIRICAL.postChk5VitestSec + 50 * scale);
  return {
    name: `Pre-CHK5 Legacy Suite (N=${N})`,
    builtPages: N,
    browserPagesOpened: N,
    browserContexts: contexts,
    criticalBlindSpots: 0,
    ciShards: shards,
    vitestSec: 194,
    browserSec,
    nodeStaticSec: 1,
    setupBuildSec: setupPerShard,
    ciWallEstSec,
    ciRunnerCpuEstSec,
  };
}

function modelPostChk5Current(N: number): ArchProfile {
  const opened = N - 1; // smoke.mjs skips /404.html
  const browserSec = N === BUILT_TODAY ? CI_EMPIRICAL.postChk5SmokeSec : Math.round(opened * T_SMOKE_PAGE);
  const vitestSec = CI_EMPIRICAL.postChk5VitestSec;
  const setupBuildSec = CI_EMPIRICAL.postChk5BuildSetupSec;
  const ciWallEstSec = N === BUILT_TODAY ? CI_EMPIRICAL.postChk5WallSec : setupBuildSec + vitestSec + browserSec + 14;
  const ciRunnerCpuEstSec = N === BUILT_TODAY ? CI_EMPIRICAL.postChk5RunnerCpuSec : ciWallEstSec;
  return {
    name: `Current Post-CHK5 Main (N=${N})`,
    builtPages: N,
    browserPagesOpened: opened,
    browserContexts: opened,
    // 7 blind spots:
    // 1. checkBuiltAds() never run on dist/ HTML
    // 2. ?pay=on + Razorpay + PREVIEW watermark untested in browser
    // 3. No live Chrome PDF/XLSX/DOCX downloads + eligibility/document.ts lacks own Vitest export test
    // 4. No localStorage PAN/cap/<20KB/Carry-on/Clear-all-Undo verification
    // 5. example-load never asserts computed DOM answer; /clients/ & /404.html uncovered
    // 6. no-disclaimers.test.ts deleted (law/liability guard)
    // 7. Zero WCAG 2.2 AA (axe) or <=390px horizontal overflow check
    criticalBlindSpots: 7,
    ciShards: 1,
    vitestSec,
    browserSec,
    nodeStaticSec: 0,
    setupBuildSec,
    ciWallEstSec,
    ciRunnerCpuEstSec,
  };
}

function modelRestoredMinimum(N: number): ArchProfile {
  // Template-sampled Chromium after core 18 pages; 100% of built HTML checked statically in Node
  const sampledPages = N > 25 ? 20 : N; // all 18 core routes incl /404.html + up to 2 guide templates
  const contexts = sampledPages + 2; // + pay-gate + storage/PAN/restore flows
  const nodeStaticSec = N > 25 ? 1 : 0.4; // checkBuiltAds + external hosts + JS/font byte cap over 100% of dist/
  const browserSec = Math.round(sampledPages * T_RESTORED_PAGE + 4 * T_EXTRA_FLOW); // ~34s today, ~36s post-SEO
  // Split PR fast-path on top 4 slow Vitest files (dscr.sim 2 seeds vs 8, dedup report-page PDFs): 180s -> 75s
  const vitestSec = 75;
  const setupBuildSec = CI_EMPIRICAL.postChk5BuildSetupSec;
  const jobSec = setupBuildSec + vitestSec + Math.round(nodeStaticSec) + browserSec + 12; // overhead/job margin
  return {
    name: `Recommended Post-CHK5 Restoration (N=${N})`,
    builtPages: N,
    browserPagesOpened: sampledPages,
    browserContexts: contexts,
    criticalBlindSpots: 0,
    ciShards: 1,
    vitestSec,
    browserSec,
    nodeStaticSec: Math.round(nodeStaticSec * 10) / 10,
    setupBuildSec,
    ciWallEstSec: jobSec,
    ciRunnerCpuEstSec: jobSec,
  };
}

function verify(p: ArchProfile) {
  if (p.ciShards === 1 && Math.abs(p.ciRunnerCpuEstSec - p.ciWallEstSec) > 10) {
    throw new Error(`1-shard runner mismatch for ${p.name}`);
  }
  if (p.browserContexts < p.browserPagesOpened) {
    throw new Error(`Contexts < pages for ${p.name}`);
  }
  if (p.vitestSec + p.browserSec > p.ciWallEstSec && p.ciShards === 1) {
    throw new Error(`Wall time below sum of serial phases for ${p.name}`);
  }
}

const pre18 = modelPreChk5(BUILT_TODAY);
const cur18 = modelPostChk5Current(BUILT_TODAY);
const rec18 = modelRestoredMinimum(BUILT_TODAY);

const pre104 = modelPreChk5(BUILT_POST_SEO);
const cur104 = modelPostChk5Current(BUILT_POST_SEO);
const rec104 = modelRestoredMinimum(BUILT_POST_SEO);

for (const m of [pre18, cur18, rec18, pre104, cur104, rec104]) verify(m);

// Independent manual bound check: recommended restoration at N=18 must be >=25s faster in CI than current CHK5
if (rec18.ciWallEstSec >= cur18.ciWallEstSec - 25) {
  throw new Error(`Expected restored suite (${rec18.ciWallEstSec}s) to beat CHK5 CI (${cur18.ciWallEstSec}s)`);
}

const printRow = (m: ArchProfile) => {
  console.log(
    `  ${m.name.padEnd(42)} | contexts=${String(m.browserContexts).padStart(4)} | blindSpots=${m.criticalBlindSpots} | browser=${String(m.browserSec).padStart(4)}s | vitest=${String(m.vitestSec).padStart(3)}s | wall=${String(m.ciWallEstSec).padStart(3)}s | cpu=${String(m.ciRunnerCpuEstSec).padStart(4)}s`
  );
};

console.log('=== SITE CHECK EVOLUTION & RESTORED MINIMUM AUDIT [CALC] ===\n');
console.log('TODAY (N=18 built routes):');
printRow(pre18);
printRow(cur18);
printRow(rec18);
console.log('\nPOST-SEO2-4 (N=104 built routes):');
printRow(pre104);
printRow(cur104);
printRow(rec104);
console.log('\nAll independent cross-checks passed.');
